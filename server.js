import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  hashPassword,
  resolvePvpRound,
  sanitizeRoomCode,
  sanitizeUsername,
  verifyPassword,
} from './serverLogic.js';
import { generateAiObstacle, pickDynamicWeather } from './src/aiDirector.js';
import {
  generateCompanionReply,
  generateDynamicAiMission,
  generateNpcReply,
} from './serverAiService.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.HOST || '0.0.0.0';
const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
};

function ensureDb() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify({ users: {} }, null, 2));
  }
}

function loadDb() {
  ensureDb();
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  } catch {
    return { users: {} };
  }
}

function saveDb(db) {
  ensureDb();
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

const db = loadDb();
const sessions = new Map(); // token -> { usernameKey, username }
const clients = new Map(); // usernameKey -> { res, username, room, mapId, x, y, dir, leadSpecies, leadLevel, badges }
const pvpMatches = new Map(); // matchId -> { id, room, players: [{ username, party, activeIdx, stages }], pendingActions: {} }

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 512_000) {
        reject(new Error('Body too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(data));
}

function sendSse(res, eventName, data) {
  res.write(`event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`);
}

function getAuthSession(req) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!token) return null;
  return sessions.get(token) || null;
}

function getRoomPeers(room) {
  const list = [];
  for (const client of clients.values()) {
    if (client.room === room) {
      list.push({
        username: client.username,
        mapId: client.mapId,
        x: client.x,
        y: client.y,
        dir: client.dir,
        leadSpecies: client.leadSpecies,
        leadLevel: client.leadLevel,
        badges: client.badges || [],
        inBattle: Boolean(client.matchId),
      });
    }
  }
  return list;
}

function broadcastRoom(room, eventName, data) {
  for (const client of clients.values()) {
    if (client.room === room) {
      sendSse(client.res, eventName, data);
    }
  }
}

function sendToUser(username, eventName, data) {
  const client = clients.get(username.toLowerCase());
  if (client) sendSse(client.res, eventName, data);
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

function serveStatic(req, res, urlPath) {
  const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
  const fullPath = path.normalize(path.join(__dirname, rel));
  if (!fullPath.startsWith(__dirname)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }
  if (!fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }
  const ext = path.extname(fullPath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
  fs.createReadStream(fullPath).pipe(res);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;

  try {
    if (req.method === 'GET' && pathname === '/api/health') {
      return sendJson(res, 200, { ok: true, mode: 'node-sse', sharedMultiplayerReady: true });
    }
    if (req.method === 'POST' && pathname === '/api/register') {
      const body = await readJsonBody(req);
      const username = sanitizeUsername(body.username);
      const password = String(body.password || '');
      if (!username) {
        return sendJson(res, 400, { error: 'Username must be 3-16 letters, numbers, or _' });
      }
      if (password.length < 4) {
        return sendJson(res, 400, { error: 'Password must be at least 4 characters.' });
      }
      const key = username.toLowerCase();
      if (db.users[key]) {
        return sendJson(res, 409, { error: 'Username is already taken.' });
      }
      const save = createInitialSave();
      db.users[key] = {
        username,
        passwordHash: hashPassword(password),
        save,
        createdAt: new Date().toISOString(),
      };
      saveDb(db);
      const token = crypto.randomBytes(24).toString('hex');
      sessions.set(token, { usernameKey: key, username });
      return sendJson(res, 201, { token, username, save });
    }

    if (req.method === 'POST' && pathname === '/api/login') {
      const body = await readJsonBody(req);
      const username = sanitizeUsername(body.username);
      const password = String(body.password || '');
      if (!username) {
        return sendJson(res, 400, { error: 'Invalid username format.' });
      }
      const key = username.toLowerCase();
      const user = db.users[key];
      if (!user || !verifyPassword(password, user.passwordHash)) {
        return sendJson(res, 401, { error: 'Wrong username or password.' });
      }
      const token = crypto.randomBytes(24).toString('hex');
      sessions.set(token, { usernameKey: key, username: user.username });
      return sendJson(res, 200, { token, username: user.username, save: user.save });
    }

    if (req.method === 'GET' && pathname === '/api/me') {
      const sess = getAuthSession(req);
      if (!sess || !db.users[sess.usernameKey]) {
        return sendJson(res, 401, { error: 'Not authenticated' });
      }
      const user = db.users[sess.usernameKey];
      return sendJson(res, 200, { username: user.username, save: user.save });
    }

    if (req.method === 'POST' && pathname === '/api/save') {
      const sess = getAuthSession(req);
      if (!sess || !db.users[sess.usernameKey]) {
        return sendJson(res, 401, { error: 'Not authenticated' });
      }
      const body = await readJsonBody(req);
      if (body && body.save) {
        db.users[sess.usernameKey].save = body.save;
        saveDb(db);
      }
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === 'GET' && pathname === '/api/events') {
      const token = url.searchParams.get('token') || '';
      const sess = sessions.get(token);
      if (!sess || !db.users[sess.usernameKey]) {
        res.writeHead(401);
        res.end('Unauthorized');
        return;
      }
      const room = sanitizeRoomCode(url.searchParams.get('room'));
      const userSave = db.users[sess.usernameKey].save || createInitialSave();
      const lead = userSave.party?.[0];

      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      });

      const old = clients.get(sess.usernameKey);
      if (old) {
        try { old.res.end(); } catch {}
      }

      const clientState = {
        res,
        username: sess.username,
        room,
        mapId: userSave.mapId || 'lab',
        x: userSave.x ?? 5,
        y: userSave.y ?? 5,
        dir: userSave.dir || 'up',
        leadSpecies: lead?.speciesId || null,
        leadLevel: lead?.level || 0,
        badges: userSave.badges || [],
        matchId: null,
      };
      clients.set(sess.usernameKey, clientState);

      sendSse(res, 'connected', { username: sess.username, room });
      broadcastRoom(room, 'peers', { peers: getRoomPeers(room) });

      const heartbeat = setInterval(() => {
        try {
          res.write(': ping\n\n');
        } catch {
          clearInterval(heartbeat);
        }
      }, 20000);

      req.on('close', () => {
        clearInterval(heartbeat);
        const current = clients.get(sess.usernameKey);
        if (current && current.res === res) {
          if (current.matchId) {
            const match = pvpMatches.get(current.matchId);
            if (match) {
              const other = match.players.find((p) => p.username.toLowerCase() !== sess.usernameKey);
              if (other) {
                const otherClient = clients.get(other.username.toLowerCase());
                if (otherClient) otherClient.matchId = null;
                sendToUser(other.username, 'pvp_end', {
                  winner: other.username,
                  reason: `${sess.username} disconnected.`,
                });
              }
              pvpMatches.delete(current.matchId);
            }
          }
          clients.delete(sess.usernameKey);
          broadcastRoom(room, 'peers', { peers: getRoomPeers(room) });
        }
      });
      return;
    }

    if (req.method === 'POST' && pathname === '/api/state') {
      const sess = getAuthSession(req);
      if (!sess) return sendJson(res, 401, { error: 'Unauthorized' });
      const client = clients.get(sess.usernameKey);
      if (!client) return sendJson(res, 404, { error: 'Not connected to room' });
      const body = await readJsonBody(req);
      client.mapId = String(body.mapId || client.mapId);
      client.x = Number.isFinite(body.x) ? body.x : client.x;
      client.y = Number.isFinite(body.y) ? body.y : client.y;
      client.dir = String(body.dir || client.dir);
      client.leadSpecies = body.leadSpecies ?? client.leadSpecies;
      client.leadLevel = body.leadLevel ?? client.leadLevel;
      client.badges = Array.isArray(body.badges) ? body.badges : client.badges;
      broadcastRoom(client.room, 'peers', { peers: getRoomPeers(client.room) });
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === 'POST' && pathname === '/api/chat') {
      const sess = getAuthSession(req);
      if (!sess) return sendJson(res, 401, { error: 'Unauthorized' });
      const client = clients.get(sess.usernameKey);
      if (!client) return sendJson(res, 404, { error: 'Not connected' });
      const body = await readJsonBody(req);
      const text = String(body.text || '').trim().slice(0, 140);
      if (!text) return sendJson(res, 400, { error: 'Empty message' });
      broadcastRoom(client.room, 'chat', {
        from: client.username,
        text,
        ts: Date.now(),
      });
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === 'POST' && pathname === '/api/ai/generate') {
      const sess = getAuthSession(req);
      if (!sess) return sendJson(res, 401, { error: 'Unauthorized' });
      const client = clients.get(sess.usernameKey);
      const body = await readJsonBody(req);
      const mapId = String(body.mapId || client?.mapId || 'route1');
      const playerLevel = Number(body.playerLevel) || 6;
      const obstacle = generateAiObstacle({ mapId, playerLevel });
      const weather = pickDynamicWeather(mapId);

      // Optional live Gemini flavor hook if GEMINI_API_KEY is configured
      if (process.env.GEMINI_API_KEY) {
        try {
          const gRes = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                contents: [{ parts: [{ text: `Write a short 1-sentence RPG Boss/Obstacle taunt for a ${obstacle.title} blocking ${mapId} during ${weather.name}. Plain text only.` }] }],
              }),
            },
          );
          if (gRes.ok) {
            const gJson = await gRes.json();
            const line = gJson?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
            if (line) obstacle.dialogue = [line.slice(0, 44), line.slice(44, 88)].filter(Boolean);
          }
        } catch {}
      }

      const targetRoom = client?.room || sanitizeRoomCode(body.room || 'global');
      if (targetRoom) {
        broadcastRoom(targetRoom, 'ai_event', {
          by: sess.username,
          obstacle,
          weather,
        });
      }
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
        context: {
          ...(body.context || {}),
          playerName: body.context?.playerName || sess?.username || 'Trainer',
        },
      });
      return sendJson(res, 200, { ok: true, ...result });
    }

    if (req.method === 'POST' && pathname === '/api/ai/companion') {
      const sess = getAuthSession(req);
      const body = await readJsonBody(req);
      const result = await generateCompanionReply({
        question: String(body.question || 'What should I do next?'),
        context: {
          ...(body.context || {}),
          playerName: body.context?.playerName || sess?.username || 'Trainer',
        },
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

    if (req.method === 'POST' && pathname === '/api/pvp/challenge') {
      const sess = getAuthSession(req);
      if (!sess) return sendJson(res, 401, { error: 'Unauthorized' });
      const fromClient = clients.get(sess.usernameKey);
      const body = await readJsonBody(req);
      const targetName = String(body.target || '').trim();
      const targetClient = clients.get(targetName.toLowerCase());
      if (!fromClient || !targetClient || targetClient.room !== fromClient.room) {
        return sendJson(res, 404, { error: 'Friend is not online in this room.' });
      }
      if (targetClient.username === fromClient.username) {
        return sendJson(res, 400, { error: 'Cannot challenge yourself.' });
      }
      if (fromClient.matchId || targetClient.matchId) {
        return sendJson(res, 409, { error: 'One of the trainers is already in a PvP battle.' });
      }
      const userParty = db.users[sess.usernameKey]?.save?.party || [];
      if (!userParty.some((m) => m.hp > 0)) {
        return sendJson(res, 400, { error: 'Pick a starter and heal your team first!' });
      }
      sendToUser(targetClient.username, 'pvp_invite', { from: fromClient.username });
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === 'POST' && pathname === '/api/pvp/respond') {
      const sess = getAuthSession(req);
      if (!sess) return sendJson(res, 401, { error: 'Unauthorized' });
      const accepter = clients.get(sess.usernameKey);
      const body = await readJsonBody(req);
      const challengerName = String(body.from || '').trim();
      const challenger = clients.get(challengerName.toLowerCase());
      if (!accepter || !challenger) {
        return sendJson(res, 404, { error: 'Challenger went offline.' });
      }
      if (!body.accept) {
        sendToUser(challenger.username, 'pvp_declined', { by: accepter.username });
        return sendJson(res, 200, { ok: true });
      }
      const partyA = structuredClone(db.users[challenger.username.toLowerCase()]?.save?.party || []);
      const partyB = structuredClone(db.users[accepter.username.toLowerCase()]?.save?.party || []);
      for (const mon of [...partyA, ...partyB]) {
        mon.hp = mon.maxHp;
      }
      if (partyA.length === 0 || partyB.length === 0) {
        return sendJson(res, 400, { error: 'Both trainers need at least 1 monster!' });
      }

      const matchId = crypto.randomBytes(8).toString('hex');
      const match = {
        id: matchId,
        room: accepter.room,
        players: [
          { username: challenger.username, party: partyA, activeIdx: 0, stages: { atk: 0, def: 0 } },
          { username: accepter.username, party: partyB, activeIdx: 0, stages: { atk: 0, def: 0 } },
        ],
        pendingActions: {},
      };
      pvpMatches.set(matchId, match);
      challenger.matchId = matchId;
      accepter.matchId = matchId;

      sendToUser(challenger.username, 'pvp_start', {
        matchId,
        you: match.players[0],
        foe: match.players[1],
      });
      sendToUser(accepter.username, 'pvp_start', {
        matchId,
        you: match.players[1],
        foe: match.players[0],
      });
      broadcastRoom(accepter.room, 'peers', { peers: getRoomPeers(accepter.room) });
      return sendJson(res, 200, { ok: true, matchId });
    }

    if (req.method === 'POST' && pathname === '/api/pvp/action') {
      const sess = getAuthSession(req);
      if (!sess) return sendJson(res, 401, { error: 'Unauthorized' });
      const body = await readJsonBody(req);
      const match = pvpMatches.get(body.matchId);
      if (!match) return sendJson(res, 404, { error: 'Match not found' });

      const pIdx = match.players.findIndex((p) => p.username.toLowerCase() === sess.usernameKey);
      if (pIdx === -1) return sendJson(res, 403, { error: 'Not in this match' });

      if (body.action?.type === 'FORFEIT') {
        const winner = match.players[1 - pIdx].username;
        for (const p of match.players) {
          const cl = clients.get(p.username.toLowerCase());
          if (cl) cl.matchId = null;
          sendToUser(p.username, 'pvp_end', { winner, reason: `${sess.username} forfeited!` });
        }
        pvpMatches.delete(match.id);
        broadcastRoom(match.room, 'peers', { peers: getRoomPeers(match.room) });
        return sendJson(res, 200, { ok: true });
      }

      match.pendingActions[pIdx] = body.action;
      if (match.pendingActions[0] && match.pendingActions[1]) {
        const act0 = match.pendingActions[0];
        const act1 = match.pendingActions[1];
        match.pendingActions = {};
        const { events, winner } = resolvePvpRound(match, act0, act1);

        sendToUser(match.players[0].username, 'pvp_turn', {
          events,
          you: match.players[0],
          foe: match.players[1],
          winner,
        });
        sendToUser(match.players[1].username, 'pvp_turn', {
          events,
          you: match.players[1],
          foe: match.players[0],
          winner,
        });

        if (winner) {
          for (const p of match.players) {
            const cl = clients.get(p.username.toLowerCase());
            if (cl) cl.matchId = null;
          }
          pvpMatches.delete(match.id);
          broadcastRoom(match.room, 'peers', { peers: getRoomPeers(match.room) });
        }
      }
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === 'GET') {
      return serveStatic(req, res, pathname);
    }

    res.writeHead(405);
    res.end('Method Not Allowed');
  } catch (err) {
    sendJson(res, 500, { error: err.message || 'Server error' });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`EmberLeaf multiplayer server running at http://localhost:${PORT}`);
});
