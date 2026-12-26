import { SoundFX } from './audio.js';
import { EmberLeafGame } from './engine.js';
import { MAPS } from './maps.js';
import { MultiplayerClient } from './net.js';
import { GameRenderer3D } from './renderer3d.js';

const glCanvas = document.getElementById('gl-canvas');
const canvas = document.getElementById('game-canvas');
const audio = new SoundFX();
const net = new MultiplayerClient();
const renderer3d = glCanvas ? new GameRenderer3D(glCanvas, 720, 480) : null;
const game = new EmberLeafGame(canvas, audio, net, renderer3d);

const PREVENT_SCROLL = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space']);

// Third-Person Mouse Orbit & Smooth Wheel Zoom on the 3D Viewport
if (glCanvas && renderer3d) {
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  glCanvas.addEventListener('pointerdown', (e) => {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
  });
  window.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    renderer3d.orbitCamera(-dx * 0.008, dy * 0.006);
  });
  window.addEventListener('pointerup', () => {
    dragging = false;
  });
  glCanvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      renderer3d.zoomCamera(e.deltaY * 0.004);
    },
    { passive: false },
  );
  glCanvas.addEventListener('contextmenu', (e) => e.preventDefault());
}

function isTypingInInput() {
  const el = document.activeElement;
  return el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA');
}

window.addEventListener('keydown', (e) => {
  if (isTypingInInput()) return;
  if (PREVENT_SCROLL.has(e.code)) {
    e.preventDefault();
  }
  game.onKeyDown(e.code);
});

window.addEventListener('keyup', (e) => {
  if (isTypingInInput()) return;
  game.onKeyUp(e.code);
});

for (const btn of document.querySelectorAll('[data-key]')) {
  const key = btn.dataset.key;
  const press = (e) => {
    e.preventDefault();
    game.onKeyDown(key);
  };
  const release = (e) => {
    e.preventDefault();
    game.onKeyUp(key);
  };
  btn.addEventListener('pointerdown', press);
  btn.addEventListener('pointerup', release);
  btn.addEventListener('pointerleave', release);
  btn.addEventListener('pointercancel', release);
}

const muteBtn = document.getElementById('btn-mute');
muteBtn.addEventListener('click', () => {
  const muted = audio.toggleMute();
  muteBtn.textContent = muted ? 'Sound: OFF' : 'Sound: ON';
  muteBtn.setAttribute('aria-pressed', String(muted));
});

const helpDialog = document.getElementById('help-dialog');
document.getElementById('btn-help').addEventListener('click', () => helpDialog.showModal());
document.getElementById('btn-close-help').addEventListener('click', () => helpDialog.close());

// Multiplayer UI wiring
const roomPill = document.getElementById('room-pill');
const connStatus = document.getElementById('conn-status');
const peersList = document.getElementById('peers-list');
const chatLog = document.getElementById('chat-log');
const chatForm = document.getElementById('chat-form');
const chatInput = document.getElementById('chat-input');

const authDialog = document.getElementById('auth-dialog');
const authPill = document.getElementById('btn-auth-pill');
const authTitle = document.getElementById('auth-title');
const authRoomNote = document.getElementById('auth-room-note');
const tabRegister = document.getElementById('tab-register');
const tabLogin = document.getElementById('tab-login');
const authForm = document.getElementById('auth-form');
const authUser = document.getElementById('auth-user');
const authPass = document.getElementById('auth-pass');
const authError = document.getElementById('auth-error');
const authSubmit = document.getElementById('auth-submit');
const btnOffline = document.getElementById('btn-offline');

const inviteDialog = document.getElementById('invite-dialog');
const inviteUrlInput = document.getElementById('invite-url');
const roomInput = document.getElementById('room-input');
const copyFeedback = document.getElementById('copy-feedback');

const pvpDialog = document.getElementById('pvp-dialog');
const pvpInviteText = document.getElementById('pvp-invite-text');
let pendingChallenger = null;

let authMode = 'register';

function addChatMessage(from, text, isSystem = false) {
  const row = document.createElement('div');
  row.className = isSystem ? 'chat-msg system' : 'chat-msg';
  if (isSystem) {
    row.textContent = text;
  } else {
    const strong = document.createElement('strong');
    strong.textContent = `${from}: `;
    row.append(strong, document.createTextNode(text));
  }
  chatLog.appendChild(row);
  chatLog.scrollTop = chatLog.scrollHeight;
}

function updateRoomUi() {
  roomPill.textContent = `ROOM: ${net.room}`;
  authRoomNote.textContent = `Room: ${net.room} — Create an account or log in to explore & battle friends.`;
  inviteUrlInput.value = net.getInviteUrl();
  roomInput.value = net.room;
}

function setAuthTab(mode) {
  authMode = mode;
  tabRegister.classList.toggle('active-tab', mode === 'register');
  tabLogin.classList.toggle('active-tab', mode === 'login');
  authTitle.textContent = mode === 'register' ? 'Create Trainer Account' : 'Trainer Login';
  authSubmit.textContent = mode === 'register' ? 'Create & Play' : 'Login & Play';
  authError.hidden = true;
}

tabRegister.addEventListener('click', () => setAuthTab('register'));
tabLogin.addEventListener('click', () => setAuthTab('login'));

authPill.addEventListener('click', () => {
  if (net.username) {
    net.logout();
    authPill.textContent = 'Login / Sign Up';
    connStatus.textContent = 'Offline';
    connStatus.className = 'status-dot offline';
    addChatMessage('', 'Signed out.', true);
    authDialog.showModal();
  } else {
    authDialog.showModal();
  }
});

btnOffline.addEventListener('click', () => authDialog.close());

authForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  authError.hidden = true;
  const username = authUser.value.trim();
  const password = authPass.value;
  try {
    const data =
      authMode === 'register'
        ? await net.register(username, password)
        : await net.login(username, password);
    authPill.textContent = `${data.username} (Sign Out)`;
    authDialog.close();
    game.importSave(data.save);
    addChatMessage('', `Welcome, ${data.username}! Joined room ${net.room}.`, true);
  } catch (err) {
    authError.textContent = err.message;
    authError.hidden = false;
  }
});

document.getElementById('btn-invite').addEventListener('click', () => {
  updateRoomUi();
  copyFeedback.textContent = '';
  inviteDialog.showModal();
});
document.getElementById('btn-close-invite').addEventListener('click', () => inviteDialog.close());
document.getElementById('btn-copy-invite').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(inviteUrlInput.value);
    copyFeedback.textContent = 'Invite link copied! Send it to your friend.';
  } catch {
    inviteUrlInput.select();
    copyFeedback.textContent = 'Press Ctrl+C to copy the link above.';
  }
});
document.getElementById('btn-change-room').addEventListener('click', () => {
  net.setRoom(roomInput.value);
  updateRoomUi();
  game.syncNetState(true);
  copyFeedback.textContent = `Switched to room ${net.room}!`;
});

chatForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const msg = chatInput.value.trim();
  if (!msg) return;
  if (!net.token) {
    addChatMessage('', 'Log in first to chat with friends!', true);
    return;
  }
  chatInput.value = '';
  try {
    await net.sendChat(msg);
  } catch (err) {
    addChatMessage('', err.message, true);
  }
});

document.getElementById('btn-accept-pvp').addEventListener('click', async () => {
  pvpDialog.close();
  if (!pendingChallenger) return;
  const from = pendingChallenger;
  pendingChallenger = null;
  try {
    await net.respondChallenge(from, true);
  } catch (err) {
    addChatMessage('', err.message, true);
  }
});

document.getElementById('btn-decline-pvp').addEventListener('click', async () => {
  pvpDialog.close();
  if (!pendingChallenger) return;
  const from = pendingChallenger;
  pendingChallenger = null;
  await net.respondChallenge(from, false).catch(() => {});
});

net.on('connected', () => {
  connStatus.textContent = 'Online';
  connStatus.className = 'status-dot online';
  game.syncNetState(true);
});

net.on('disconnected', () => {
  connStatus.textContent = 'Reconnecting';
  connStatus.className = 'status-dot offline';
});

net.on('peers', ({ peers }) => {
  game.setPeers(peers);
  peersList.innerHTML = '';
  if (!peers || peers.length === 0) {
    const li = document.createElement('li');
    li.className = 'muted-empty';
    li.textContent = 'No trainers online yet.';
    peersList.appendChild(li);
    return;
  }

  for (const peer of peers) {
    const isMe = peer.username.toLowerCase() === net.username?.toLowerCase();
    const li = document.createElement('li');
    li.className = 'peer-item';

    const meta = document.createElement('div');
    meta.className = 'peer-meta';
    const nameEl = document.createElement('span');
    nameEl.className = 'peer-name';
    const badgeStr = peer.badges?.length ? ` ★${peer.badges.length}` : '';
    nameEl.textContent = `${peer.username}${isMe ? ' (You)' : ''}${badgeStr}`;

    const locEl = document.createElement('span');
    locEl.className = 'peer-loc';
    const mapName = MAPS[peer.mapId]?.name || peer.mapId;
    locEl.textContent = peer.inBattle ? `${mapName} • In PvP` : mapName;

    meta.append(nameEl, locEl);
    li.appendChild(meta);

    if (!isMe) {
      const fightBtn = document.createElement('button');
      fightBtn.type = 'button';
      fightBtn.className = 'pill-btn accent-pill';
      fightBtn.textContent = 'Fight';
      fightBtn.disabled = Boolean(peer.inBattle);
      fightBtn.addEventListener('click', async () => {
        try {
          await net.challengePlayer(peer.username);
          addChatMessage('', `Challenged ${peer.username} to a Link Battle!`, true);
        } catch (err) {
          addChatMessage('', err.message, true);
        }
      });
      li.appendChild(fightBtn);
    }
    peersList.appendChild(li);
  }
});

net.on('chat', ({ from, text }) => addChatMessage(from, text));

net.on('pvp_invite', ({ from }) => {
  pendingChallenger = from;
  pvpInviteText.textContent = `${from} wants to battle your team!`;
  audio.encounter();
  pvpDialog.showModal();
});

net.on('pvp_declined', ({ by }) => {
  addChatMessage('', `${by} declined the battle invite.`, true);
});

net.on('pvp_start', (payload) => {
  pvpDialog.close();
  game.startPvpBattle(payload);
});

net.on('pvp_turn', (payload) => game.handlePvpTurn(payload));
net.on('pvp_end', (payload) => game.handlePvpEnd(payload));
net.on('ai_event', (payload) => {
  game.receiveAiEvent(payload);
  if (payload?.obstacle) {
    addChatMessage(
      '',
      `AI NOVA: ${payload.obstacle.title} appeared in ${MAPS[payload.obstacle.mapId]?.name || payload.obstacle.mapId}!`,
      true,
    );
  }
});

updateRoomUi();

// Sidebar AI Companion, Living NPC Chat, Memory & Missions UI Wiring
const sideTabs = [
  { btn: document.getElementById('side-tab-ai'), pane: document.getElementById('pane-ai') },
  { btn: document.getElementById('side-tab-npc'), pane: document.getElementById('pane-npc') },
  { btn: document.getElementById('side-tab-mp'), pane: document.getElementById('pane-mp') },
];
sideTabs.forEach((tab) => {
  tab.btn?.addEventListener('click', () => {
    sideTabs.forEach((t) => {
      t.btn?.classList.toggle('active-tab', t === tab);
      if (t.pane) t.pane.hidden = t !== tab;
    });
  });
});

const repPill = document.getElementById('rep-pill');
const companionLog = document.getElementById('ai-companion-log');
const companionForm = document.getElementById('ai-companion-form');
const companionInput = document.getElementById('ai-companion-input');
const companionSend = document.getElementById('ai-companion-send');

const activeNpcTitle = document.getElementById('active-npc-title');
const activeNpcMood = document.getElementById('active-npc-mood');
const activeNpcMeta = document.getElementById('active-npc-meta');
const npcChatLog = document.getElementById('npc-chat-log');
const npcChatForm = document.getElementById('npc-chat-form');
const npcChatInput = document.getElementById('npc-chat-input');
const npcChatSend = document.getElementById('npc-chat-send');
const missionsList = document.getElementById('missions-list');
const btnGenMission = document.getElementById('btn-gen-mission');

function renderAiSidebar() {
  const mem = game.aiMemory;
  const rep = mem?.reputation || 0;
  const rank = rep >= 60 ? 'LEGEND' : rep >= 30 ? 'HERO' : rep >= 12 ? 'TRUSTED' : rep >= 0 ? 'NEWCOMER' : 'SUSPECT';
  if (repPill) repPill.textContent = `REP: ${rep} (${rank})`;

  if (companionLog && mem?.companionHistory?.length) {
    companionLog.innerHTML = '';
    for (const h of mem.companionHistory) {
      const u = document.createElement('div');
      u.className = 'chat-msg';
      const s = document.createElement('strong');
      s.textContent = 'You: ';
      u.append(s, document.createTextNode(h.q));
      const a = document.createElement('div');
      a.className = 'chat-msg system';
      a.textContent = `Nova: ${h.a}${h.tip ? ` (${h.tip})` : ''}`;
      companionLog.append(u, a);
    }
    companionLog.scrollTop = companionLog.scrollHeight;
  }

  const npc = game.lastInteractedNpc;
  if (npc && activeNpcTitle) {
    const npcMem = mem?.npcMemories?.[npc.id];
    activeNpcTitle.textContent = npc.name;
    if (activeNpcMood) activeNpcMood.textContent = (npc.mood || 'FRIENDLY').toUpperCase();
    if (activeNpcMeta) {
      activeNpcMeta.textContent = `${npc.role} (${npc.personality}) • Memory: ${npcMem?.talks || 1} talks`;
    }
  }

  if (missionsList) {
    missionsList.innerHTML = '';
    const active = mem?.activeMissions || [];
    if (active.length === 0) {
      const li = document.createElement('li');
      li.className = 'muted-empty';
      li.textContent = 'No active missions yet. Click "+ New Mission"!';
      missionsList.appendChild(li);
    } else {
      for (const m of active) {
        const li = document.createElement('li');
        li.className = 'mission-card';
        const title = document.createElement('strong');
        title.textContent = `[${m.difficulty || 'NORMAL'}] ${m.title}`;
        const desc = document.createElement('span');
        desc.textContent = m.description;
        const meta = document.createElement('span');
        meta.className = 'mission-meta';
        meta.textContent = `${m.mapName} • Reward: $${m.rewardMoney}${m.rewardItem ? ` + ${m.rewardItem}` : ''}`;
        li.append(title, desc, meta);
        missionsList.appendChild(li);
      }
    }
  }
}

game.onAiUpdate = renderAiSidebar;
renderAiSidebar();

async function submitCompanionQuestion(qText) {
  if (!qText) return;
  if (companionSend) {
    companionSend.disabled = true;
    companionSend.textContent = '...';
  }
  try {
    await game.askCompanion(qText);
  } finally {
    if (companionSend) {
      companionSend.disabled = false;
      companionSend.textContent = 'Ask';
    }
  }
}

companionForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const q = companionInput.value.trim();
  if (!q) return;
  companionInput.value = '';
  await submitCompanionQuestion(q);
});

for (const chip of document.querySelectorAll('[data-aiq]')) {
  chip.addEventListener('click', () => submitCompanionQuestion(chip.dataset.aiq));
}

npcChatForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const msg = npcChatInput.value.trim();
  if (!msg) return;
  npcChatInput.value = '';
  if (npcChatSend) {
    npcChatSend.disabled = true;
    npcChatSend.textContent = '...';
  }
  try {
    const res = await game.askActiveNpc(msg);
    if (npcChatLog && res) {
      const u = document.createElement('div');
      u.className = 'chat-msg';
      const st = document.createElement('strong');
      st.textContent = 'You: ';
      u.append(st, document.createTextNode(msg));
      const r = document.createElement('div');
      r.className = 'chat-msg system';
      r.textContent = res.reply;
      npcChatLog.append(u, r);
      npcChatLog.scrollTop = npcChatLog.scrollHeight;
    }
  } finally {
    if (npcChatSend) {
      npcChatSend.disabled = false;
      npcChatSend.textContent = 'Talk';
    }
  }
});

btnGenMission?.addEventListener('click', async () => {
  btnGenMission.disabled = true;
  btnGenMission.textContent = 'Creating...';
  try {
    await game.requestDynamicMission();
  } finally {
    btnGenMission.disabled = false;
    btnGenMission.textContent = '+ New Mission';
  }
});

net.restoreSession().then((data) => {
  if (data) {
    authPill.textContent = `${data.username} (Sign Out)`;
    game.importSave(data.save);
    addChatMessage('', `Signed in as ${data.username} in room ${net.room}.`, true);
  } else if (window.location.protocol.startsWith('http')) {
    authDialog.showModal();
  }
});

// Fixed-timestep 60fps loop
let lastTime = performance.now();
let accumulator = 0;
const STEP = 1000 / 60;

function frame(now) {
  accumulator += Math.min(100, now - lastTime);
  lastTime = now;

  while (accumulator >= STEP) {
    game.update();
    accumulator -= STEP;
  }

  game.render();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
