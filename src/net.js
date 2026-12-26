const TOKEN_KEY = 'emberleaf_token_v1';

export class MultiplayerClient {
  constructor() {
    this.token = this.loadToken();
    this.username = null;
    this.room = this.parseInitialRoom();
    this.eventSource = null;
    this.pollTimer = null;
    this.usePolling = false;
    this.lastPollSince = Date.now();
    this.connected = false;
    this.lastStateSentAt = 0;
    this.listeners = new Map();
  }

  loadToken() {
    try {
      return localStorage.getItem(TOKEN_KEY) || '';
    } catch {
      return '';
    }
  }

  saveToken(token) {
    this.token = token;
    try {
      if (token) localStorage.setItem(TOKEN_KEY, token);
      else localStorage.removeItem(TOKEN_KEY);
    } catch {}
  }

  parseInitialRoom() {
    try {
      const params = new URLSearchParams(window.location.search);
      const room = (params.get('room') || '').trim().toUpperCase();
      return room || 'SUNLEAF-1';
    } catch {
      return 'SUNLEAF-1';
    }
  }

  setRoom(roomCode) {
    const cleaned = String(roomCode || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '') || 'SUNLEAF-1';
    this.room = cleaned;
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('room', cleaned);
      window.history.replaceState({}, '', url.toString());
    } catch {}
    if (this.token) {
      this.connect(cleaned);
    }
    return cleaned;
  }

  getInviteUrl() {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('room', this.room);
      return url.toString();
    } catch {
      return `?room=${this.room}`;
    }
  }

  on(event, fn) {
    if (!this.listeners.has(event)) this.listeners.set(event, []);
    this.listeners.get(event).push(fn);
  }

  emit(event, payload) {
    const fns = this.listeners.get(event) || [];
    for (const fn of fns) fn(payload);
  }

  async api(path, method = 'GET', body = null) {
    const headers = { 'Content-Type': 'application/json' };
    if (this.token) headers.Authorization = `Bearer ${this.token}`;
    const res = await fetch(path, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data;
  }

  async register(username, password) {
    const data = await this.api('/api/register', 'POST', { username, password });
    this.saveToken(data.token);
    this.username = data.username;
    this.connect(this.room);
    return data;
  }

  async login(username, password) {
    const data = await this.api('/api/login', 'POST', { username, password });
    this.saveToken(data.token);
    this.username = data.username;
    this.connect(this.room);
    return data;
  }

  async restoreSession() {
    if (!this.token) return null;
    try {
      const data = await this.api('/api/me', 'GET');
      this.username = data.username;
      this.connect(this.room);
      return data;
    } catch {
      this.saveToken('');
      return null;
    }
  }

  logout() {
    this.saveToken('');
    this.username = null;
    this.connected = false;
    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
    }
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
    this.emit('peers', { peers: [] });
  }

  startPolling(room = this.room) {
    this.usePolling = true;
    if (this.pollTimer) clearInterval(this.pollTimer);
    const tickPoll = async () => {
      if (!this.token) return;
      try {
        const data = await this.api(
          `/api/poll?room=${encodeURIComponent(this.room)}&since=${this.lastPollSince}`,
          'GET',
        );
        if (!this.connected) {
          this.connected = true;
          this.emit('connected', { username: data.username, room: data.room });
        }
        if (data.now) this.lastPollSince = data.now;
        this.emit('peers', { peers: data.peers || [] });
        for (const msg of data.chats || []) this.emit('chat', msg);
        for (const ai of data.aiEvents || []) this.emit('ai_event', ai);
        for (const ev of data.events || []) this.emit(ev.event, ev.data);
      } catch {
        this.connected = false;
        this.emit('disconnected', {});
      }
    };
    tickPoll();
    this.pollTimer = setInterval(tickPoll, 1100);
  }

  connect(room = this.room) {
    if (!this.token) return;
    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
    }
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
    fetch('/api/health')
      .then((r) => r.json())
      .then((h) => {
        if (h?.mode === 'vercel' || typeof EventSource === 'undefined') {
          this.startPolling(room);
          return;
        }
        this.openSse(room);
      })
      .catch(() => this.openSse(room));
  }

  openSse(room = this.room) {
    if (typeof EventSource === 'undefined') {
      this.startPolling(room);
      return;
    }
    const url = `/api/events?token=${encodeURIComponent(this.token)}&room=${encodeURIComponent(room)}`;
    const es = new EventSource(url);
    this.eventSource = es;

    es.addEventListener('connected', (e) => {
      this.usePolling = false;
      this.connected = true;
      this.emit('connected', JSON.parse(e.data));
    });
    es.addEventListener('peers', (e) => this.emit('peers', JSON.parse(e.data)));
    es.addEventListener('chat', (e) => this.emit('chat', JSON.parse(e.data)));
    es.addEventListener('pvp_invite', (e) => this.emit('pvp_invite', JSON.parse(e.data)));
    es.addEventListener('pvp_declined', (e) => this.emit('pvp_declined', JSON.parse(e.data)));
    es.addEventListener('pvp_start', (e) => this.emit('pvp_start', JSON.parse(e.data)));
    es.addEventListener('pvp_turn', (e) => this.emit('pvp_turn', JSON.parse(e.data)));
    es.addEventListener('pvp_end', (e) => this.emit('pvp_end', JSON.parse(e.data)));
    es.addEventListener('ai_event', (e) => this.emit('ai_event', JSON.parse(e.data)));
    es.onerror = () => {
      if (!this.connected) {
        es.close();
        this.eventSource = null;
        this.startPolling(room);
        return;
      }
      this.connected = false;
      this.emit('disconnected', {});
    };
  }

  async saveCloud(save) {
    if (!this.token) return;
    try {
      await this.api('/api/save', 'POST', { save });
    } catch {}
  }

  sendState(state, force = false) {
    if (!this.token || !this.connected) return;
    const now = performance.now();
    const minInterval = this.usePolling ? 450 : 80;
    if (!force && now - this.lastStateSentAt < minInterval) return;
    this.lastStateSentAt = now;
    this.api('/api/state', 'POST', state).catch(() => {});
  }

  sendChat(text) {
    return this.api('/api/chat', 'POST', { text });
  }

  challengePlayer(target) {
    return this.api('/api/pvp/challenge', 'POST', { target });
  }

  respondChallenge(from, accept) {
    return this.api('/api/pvp/respond', 'POST', { from, accept });
  }

  sendPvpAction(matchId, action) {
    return this.api('/api/pvp/action', 'POST', { matchId, action });
  }

  requestAiEvent(mapId, playerLevel) {
    return this.api('/api/ai/generate', 'POST', { mapId, playerLevel });
  }

  askNpcChat(payload) {
    return this.api('/api/ai/npc-chat', 'POST', payload);
  }

  askCompanion(payload) {
    return this.api('/api/ai/companion', 'POST', payload);
  }

  requestMission(payload) {
    return this.api('/api/ai/mission', 'POST', payload);
  }
}
