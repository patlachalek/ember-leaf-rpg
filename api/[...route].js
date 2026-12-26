import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  hashPassword,
  resolvePvpRound,
  sanitizeRoomCode,
  sanitizeUsername,
  verifyPassword,
} from '../serverLogic.js';
import { generateAiObstacle, pickDynamicWeather } from '../src/aiDirector.js';
import {
  generateCompanionReply,
  generateDynamicAiMission,
  generateNpcReply,
} from '../serverAiService.js';

const KV_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '';
const KV_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '';
const HAS_KV = Boolean(KV_URL && KV_TOKEN);
const TOKEN_SECRET = process.env.EMBERLEAF_SECRET || 'emberleaf-vercel-secret-key-2026';
const TMP_STORE_FILE = path.join(os.tmpdir(), 'emberleaf_vercel_state.json');

const memFallback = {
  users: {},
  rooms: {},
  inboxes: {},
  matches: {},
};

function readTmpStore() {
  try {
    if (fs.existsSync(TMP_STORE_FILE)) {
      return JSON.parse(fs.readFileSync(TMP_STORE_FILE, 'utf8'));
    }
  } catch {}
  return structuredClone(memFallback);
}

function writeTmpStore(data) {
  try {
    fs.writeFileSync(TMP_STORE_FILE, JSON.stringify(data));
  } catch {}
}

async function kvGet(key) {
  if (!HAS_KV) {
    const store = readTmpStore();
    return store[key] ?? null;
  }
  const res = await fetch(`${KV_URL}/get/${encodeURIComponent(key)}`, {
    headers: { Authorization: `Bearer ${KV_TOKEN}` },
  });
  if (!res.ok) return null;
  const json = await res.json().catch(() => ({}));
  if (!json.result) return null;
  try {
    return typeof json.result === 'string' ? JSON.parse(json.result) : json.result;
  } catch {
    return json.result;
  }
}

async function kvSet(key, val, exSeconds = 0) {
  if (!HAS_KV) {
    const store = readTmpStore();
    store[key] = val;
    writeTmpStore(store);
    return true;
  }
  const pathUrl = exSeconds > 0
    ? `${KV_URL}/set/${encodeURIComponent(key)}?EX=${exSeconds}`
    : `${KV_URL}/set/${encodeURIComponent(key)}`;
  await fetch(pathUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${KV_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(JSON.stringify(val)),
  });
  return true;
}

function signToken(usernameKey, username) {
  const payload = Buffer.from(JSON.stringify({ k: usernameKey, u: username, ts: Date.now() })).toString('base64url');
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token) {
  const parts = String(token || '').split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest('base64url');
  try {
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data?.k || !data?.u) return null;
    return { usernameKey: data.k, username: data.u };
  } catch {
    return null;
  }
}

function getAuthSession(req) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!token) return null;
  return verifyToken(token);
}

function createInitialSave() {
  return {
    mapId: 'lab',
    x: 5,
    y: 5,
    dir: 'up',
    party: [],
    bag: { potion: 3, orb: 5 },
    money: 300,
    collectedPickups: [],
    defeatedTrainers: [],
    badges: [],
    seenIntro: false,
  };
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (c) => { raw += c; });
    req.on('end', () => {
      try { resolve(raw ? JSON.parse(raw) : {}); } catch { resolve({}); }
    });
    req.on('error', () => resolve({}));
  });
}

function sendJson(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}

async function pushUserEvent(usernameKey, eventName, data) {
  const key = `inbox:${usernameKey}`;
  const inbox = (await kvGet(key)) || [];
  inbox.push({ event: eventName, data, ts: Date.now() });
  await kvSet(key, inbox.slice(-25), 300);
}

function prunePeers(peersObj) {
  const cutoff = Date.now() - 15_000;
  const out = {};
  for (const [k, v] of Object.entries(peersObj || {})) {
    if ((v.lastSeen || 0) >= cutoff) out[k] = v;
  }
  return out;
}

export default async function handler(req, res) {
  const fullUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = fullUrl.pathname;

  try {
    if (req.method === 'GET' && pathname === '/api/health') {
      return sendJson(res, 200, { ok: true, mode: 'vercel', sharedMultiplayerReady: HAS_KV });
    }

    if (req.method === 'GET' && pathname === '/api/events') {
      return sendJson(res, 501, { serverless: true, error: 'Use /api/poll on serverless' });
    }

    if (req.method === 'POST' && pathname === '/api/register') {
      const body = await readJsonBody(req);
      const username = sanitizeUsername(body.username);
      const password = String(body.password || '');
      if (!username) return sendJson(res, 400, { error: 'Username must be 3-16 letters, numbers, or _' });
      if (password.length < 4) return sendJson(res, 400, { error: 'Password must be at least 4 characters.' });
      const key = username.toLowerCase();
      const existing = await kvGet(`user:${key}`);
      if (existing) return sendJson(res, 409, { error: 'Username is already taken.' });

      const save = createInitialSave();
      const userObj = { username, passwordHash: hashPassword(password), save, createdAt: new Date().toISOString() };
      await kvSet(`user:${key}`, userObj);
      const token = signToken(key, username);
      return sendJson(res, 201, { token, username, save });
    }

    if (req.method === 'POST' && pathname === '/api/login') {
      const body = await readJsonBody(req);
      const username = sanitizeUsername(body.username);
      const password = String(body.password || '');
      if (!username) return sendJson(res, 400, { error: 'Invalid username format.' });
      const key = username.toLowerCase();
      const user = await kvGet(`user:${key}`);
      if (!user || !verifyPassword(password, user.passwordHash)) {
        return sendJson(res, 401, { error: 'Wrong username or password.' });
      }
      const token = signToken(key, user.username);
      return sendJson(res, 200, { token, username: user.username, save: user.save });
    }

    if (req.method === 'GET' && pathname === '/api/me') {
      const sess = getAuthSession(req);
      if (!sess) return sendJson(res, 401, { error: 'Not authenticated' });
      const user = await kvGet(`user:${sess.usernameKey}`);
      if (!user) return sendJson(res, 401, { error: 'Account not found' });
      return sendJson(res, 200, { username: user.username, save: user.save });
    }

    if (req.method === 'POST' && pathname === '/api/save') {
      const sess = getAuthSession(req);
      if (!sess) return sendJson(res, 401, { error: 'Not authenticated' });
      const user = await kvGet(`user:${sess.usernameKey}`);
      if (!user) return sendJson(res, 401, { error: 'Account not found' });
      const body = await readJsonBody(req);
      if (body?.save) {
        user.save = body.save;
        await kvSet(`user:${sess.usernameKey}`, user);
      }
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === 'GET' && pathname === '/api/poll') {
      const sess = getAuthSession(req);
      if (!sess) return sendJson(res, 401, { error: 'Unauthorized' });
      const room = sanitizeRoomCode(fullUrl.searchParams.get('room'));
      const since = Number(fullUrl.searchParams.get('since') || 0);

      const user = await kvGet(`user:${sess.usernameKey}`);
      const save = user?.save || createInitialSave();
      const lead = save.party?.[0];

      const roomKey = `room:${room}`;
      const roomData = (await kvGet(roomKey)) || { peers: {}, chats: [], aiEvents: [] };
      const peers = prunePeers(roomData.peers);
      const existingSelf = peers[sess.usernameKey] || {};
      peers[sess.usernameKey] = {
        username: sess.username,
        mapId: existingSelf.mapId || save.mapId || 'lab',
        x: existingSelf.x ?? save.x ?? 5,
        y: existingSelf.y ?? save.y ?? 5,
        dir: existingSelf.dir || save.dir || 'up',
        leadSpecies: existingSelf.leadSpecies || lead?.speciesId || null,
        leadLevel: existingSelf.leadLevel || lead?.level || 0,
        badges: existingSelf.badges || save.badges || [],
        inBattle: Boolean(existingSelf.matchId),
        matchId: existingSelf.matchId || null,
        lastSeen: Date.now(),
      };
      roomData.peers = peers;
      await kvSet(roomKey, roomData, 120);
      await kvSet(`userroom:${sess.usernameKey}`, { room }, 120);

      const inboxKey = `inbox:${sess.usernameKey}`;
      const inbox = (await kvGet(inboxKey)) || [];
      if (inbox.length > 0) await kvSet(inboxKey, [], 120);

      const newChats = (roomData.chats || []).filter((c) => c.ts > since);
      const newAi = (roomData.aiEvents || []).filter((a) => a.ts > since);

      return sendJson(res, 200, {
        username: sess.username,
        room,
        now: Date.now(),
        peers: Object.values(peers).map(({ matchId, lastSeen, ...rest }) => ({ ...rest, inBattle: Boolean(matchId) })),
        chats: newChats,
        aiEvents: newAi,
        events: inbox,
      });
    }

    if (req.method === 'POST' && pathname === '/api/state') {
      const sess = getAuthSession(req);
      if (!sess) return sendJson(res, 401, { error: 'Unauthorized' });
      const ur = await kvGet(`userroom:${sess.usernameKey}`);
      const room = sanitizeRoomCode(ur?.room);
      const body = await readJsonBody(req);
      const roomKey = `room:${room}`;
      const roomData = (await kvGet(roomKey)) || { peers: {}, chats: [], aiEvents: [] };
      const peers = prunePeers(roomData.peers);
      const cur = peers[sess.usernameKey] || { username: sess.username };
      peers[sess.usernameKey] = {
        ...cur,
        username: sess.username,
        mapId: String(body.mapId || cur.mapId || 'lab'),
        x: Number.isFinite(body.x) ? body.x : cur.x ?? 5,
        y: Number.isFinite(body.y) ? body.y : cur.y ?? 5,
        dir: String(body.dir || cur.dir || 'up'),
        leadSpecies: body.leadSpecies ?? cur.leadSpecies ?? null,
        leadLevel: body.leadLevel ?? cur.leadLevel ?? 0,
        badges: Array.isArray(body.badges) ? body.badges : (cur.badges || []),
        lastSeen: Date.now(),
      };
      roomData.peers = peers;
      await kvSet(roomKey, roomData, 120);
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === 'POST' && pathname === '/api/chat') {
      const sess = getAuthSession(req);
      if (!sess) return sendJson(res, 401, { error: 'Unauthorized' });
      const ur = await kvGet(`userroom:${sess.usernameKey}`);
      const room = sanitizeRoomCode(ur?.room);
      const body = await readJsonBody(req);
      const text = String(body.text || '').trim().slice(0, 140);
      if (!text) return sendJson(res, 400, { error: 'Empty message' });
      const roomKey = `room:${room}`;
      const roomData = (await kvGet(roomKey)) || { peers: {}, chats: [], aiEvents: [] };
      roomData.chats = [...(roomData.chats || []), { from: sess.username, text, ts: Date.now() }].slice(-25);
      await kvSet(roomKey, roomData, 120);
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === 'POST' && pathname === '/api/pvp/challenge') {
      const sess = getAuthSession(req);
      if (!sess) return sendJson(res, 401, { error: 'Unauthorized' });
      const ur = await kvGet(`userroom:${sess.usernameKey}`);
      const room = sanitizeRoomCode(ur?.room);
      const roomData = (await kvGet(`room:${room}`)) || { peers: {} };
      const body = await readJsonBody(req);
      const targetKey = String(body.target || '').trim().toLowerCase();
      const target = roomData.peers?.[targetKey];
      if (!target) return sendJson(res, 404, { error: 'Friend is not online in this room.' });
      if (targetKey === sess.usernameKey) return sendJson(res, 400, { error: 'Cannot challenge yourself.' });
      const userObj = await kvGet(`user:${sess.usernameKey}`);
      if (!userObj?.save?.party?.some((m) => m.hp > 0)) {
        return sendJson(res, 400, { error: 'Pick a starter and heal your team first!' });
      }
      await pushUserEvent(targetKey, 'pvp_invite', { from: sess.username });
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === 'POST' && pathname === '/api/pvp/respond') {
      const sess = getAuthSession(req);
      if (!sess) return sendJson(res, 401, { error: 'Unauthorized' });
      const body = await readJsonBody(req);
      const challengerKey = String(body.from || '').trim().toLowerCase();
      const challengerUser = await kvGet(`user:${challengerKey}`);
      const accepterUser = await kvGet(`user:${sess.usernameKey}`);
      if (!challengerUser || !accepterUser) return sendJson(res, 404, { error: 'Challenger unavailable.' });
      if (!body.accept) {
        await pushUserEvent(challengerKey, 'pvp_declined', { by: sess.username });
        return sendJson(res, 200, { ok: true });
      }
      const partyA = structuredClone(challengerUser.save?.party || []);
      const partyB = structuredClone(accepterUser.save?.party || []);
      for (const m of [...partyA, ...partyB]) m.hp = m.maxHp;
      if (partyA.length === 0 || partyB.length === 0) {
        return sendJson(res, 400, { error: 'Both trainers need at least 1 monster!' });
      }
      const ur = await kvGet(`userroom:${sess.usernameKey}`);
      const room = sanitizeRoomCode(ur?.room);
      const matchId = crypto.randomBytes(8).toString('hex');
      const match = {
        id: matchId,
        room,
        players: [
          { username: challengerUser.username, party: partyA, activeIdx: 0, stages: { atk: 0, def: 0 } },
          { username: accepterUser.username, party: partyB, activeIdx: 0, stages: { atk: 0, def: 0 } },
        ],
        pendingActions: {},
      };
      await kvSet(`match:${matchId}`, match, 600);
      await pushUserEvent(challengerKey, 'pvp_start', { matchId, you: match.players[0], foe: match.players[1] });
      await pushUserEvent(sess.usernameKey, 'pvp_start', { matchId, you: match.players[1], foe: match.players[0] });
      return sendJson(res, 200, { ok: true, matchId });
    }

    if (req.method === 'POST' && pathname === '/api/pvp/action') {
      const sess = getAuthSession(req);
      if (!sess) return sendJson(res, 401, { error: 'Unauthorized' });
      const body = await readJsonBody(req);
      const match = await kvGet(`match:${body.matchId}`);
      if (!match) return sendJson(res, 404, { error: 'Match not found' });
      const pIdx = match.players.findIndex((p) => p.username.toLowerCase() === sess.usernameKey);
      if (pIdx === -1) return sendJson(res, 403, { error: 'Not in this match' });

      if (body.action?.type === 'FORFEIT') {
        const winner = match.players[1 - pIdx].username;
        for (const p of match.players) {
          await pushUserEvent(p.username.toLowerCase(), 'pvp_end', { winner, reason: `${sess.username} forfeited!` });
        }
        return sendJson(res, 200, { ok: true });
      }

      match.pendingActions[pIdx] = body.action;
      if (match.pendingActions[0] && match.pendingActions[1]) {
        const act0 = match.pendingActions[0];
        const act1 = match.pendingActions[1];
        match.pendingActions = {};
        const { events, winner } = resolvePvpRound(match, act0, act1);
        await kvSet(`match:${match.id}`, match, 600);
        await pushUserEvent(match.players[0].username.toLowerCase(), 'pvp_turn', { events, you: match.players[0], foe: match.players[1], winner });
        await pushUserEvent(match.players[1].username.toLowerCase(), 'pvp_turn', { events, you: match.players[1], foe: match.players[0], winner });
      } else {
        await kvSet(`match:${match.id}`, match, 600);
      }
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === 'POST' && pathname === '/api/ai/generate') {
      const sess = getAuthSession(req);
      if (!sess) return sendJson(res, 401, { error: 'Unauthorized' });
      const body = await readJsonBody(req);
      const mapId = String(body.mapId || 'route1');
      const playerLevel = Number(body.playerLevel) || 6;
      const obstacle = generateAiObstacle({ mapId, playerLevel });
      const weather = pickDynamicWeather(mapId);
      const ur = await kvGet(`userroom:${sess.usernameKey}`);
      const room = sanitizeRoomCode(ur?.room || body.room);
      const roomKey = `room:${room}`;
      const roomData = (await kvGet(roomKey)) || { peers: {}, chats: [], aiEvents: [] };
      roomData.aiEvents = [...(roomData.aiEvents || []), { by: sess.username, obstacle, weather, ts: Date.now() }].slice(-10);
      await kvSet(roomKey, roomData, 120);
      return sendJson(res, 200, { ok: true, obstacle, weather });
    }

    if (req.method === 'POST' && pathname === '/api/ai/npc-chat') {
      const sess = getAuthSession(req);
      const body = await readJsonBody(req);
      const result = await generateNpcReply({
        npcName: String(body.npcName || 'Citizen'),
        npcRole: String(body.npcRole || 'trainer'),
        personality: String(body.personality || 'curious & kind'),
        cityName: String(body.cityName || 'Sunleaf Metropolis'),
        playerMessage: String(body.playerMessage || 'Hello!'),
        context: { ...(body.context || {}), playerName: body.context?.playerName || sess?.username || 'Trainer' },
      });
      return sendJson(res, 200, { ok: true, ...result });
    }

    if (req.method === 'POST' && pathname === '/api/ai/companion') {
      const sess = getAuthSession(req);
      const body = await readJsonBody(req);
      const result = await generateCompanionReply({
        question: String(body.question || 'What should I do next?'),
        context: { ...(body.context || {}), playerName: body.context?.playerName || sess?.username || 'Trainer' },
      });
      return sendJson(res, 200, { ok: true, ...result });
    }

    if (req.method === 'POST' && pathname === '/api/ai/mission') {
      const body = await readJsonBody(req);
      const mission = await generateDynamicAiMission({
        mapId: String(body.mapId || 'town'),
        playerLevel: Number(body.playerLevel) || 5,
        badges: Array.isArray(body.badges) ? body.badges : [],
        completedMissions: Array.isArray(body.completedMissions) ? body.completedMissions : [],
      });
      return sendJson(res, 200, { ok: true, mission });
    }

    return sendJson(res, 404, { error: 'API route not found' });
  } catch (err) {
    return sendJson(res, 500, { error: err.message || 'Serverless error' });
  }
}
