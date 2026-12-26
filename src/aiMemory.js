// Persistent AI Memory, Reputation, NPC Personalities, and Player Battle Pattern Tracking

export const PERSONALITY_BY_ROLE = {
  professor: 'wise, analytical, encouraging',
  nurse: 'warm, caring, attentive',
  doctor: 'calm, observant, compassionate',
  shopkeeper: 'cheerful, entrepreneurial, gossipy',
  leader: 'confident, honorable, strategic',
  eclipse: 'arrogant, secretive, ruthless',
  police: 'vigilant, disciplined, protective',
  fisherman: 'patient, laid-back, storytelling',
  cleaner: 'observant, hardworking, perceptive',
  construction: 'energetic, practical, proud',
  jogger: 'upbeat, sporty, restless',
  lass: 'friendly, curious, expressive',
  trainer: 'competitive, spirited, observant',
};

export function createDefaultAiMemory() {
  return {
    playerName: 'Trainer',
    reputation: 0,
    crimsonDefeats: 0,
    npcMemories: {},       // npcId -> { talks, lastTopic, trust, rememberedNotes: [] }
    recentEvents: [],      // latest world achievements/events (max 8)
    companionHistory: [],  // last 12 Q&A turns
    activeMissions: [],    // active dynamic AI missions
    completedMissions: [], // completed mission summaries
    caughtSpeciesCount: {},// speciesId -> count (for wild recognition)
    battlePattern: {
      attackCount: 0,
      statusCount: 0,
      switchCount: 0,
      lastMoveTypes: [],
    },
  };
}

export function normalizeAiMemory(raw) {
  const base = createDefaultAiMemory();
  if (!raw || typeof raw !== 'object') return base;
  return {
    ...base,
    ...raw,
    npcMemories: raw.npcMemories && typeof raw.npcMemories === 'object' ? raw.npcMemories : {},
    recentEvents: Array.isArray(raw.recentEvents) ? raw.recentEvents.slice(0, 8) : [],
    companionHistory: Array.isArray(raw.companionHistory) ? raw.companionHistory.slice(-12) : [],
    activeMissions: Array.isArray(raw.activeMissions) ? raw.activeMissions : [],
    completedMissions: Array.isArray(raw.completedMissions) ? raw.completedMissions.slice(-20) : [],
    caughtSpeciesCount: raw.caughtSpeciesCount && typeof raw.caughtSpeciesCount === 'object' ? raw.caughtSpeciesCount : {},
    battlePattern: {
      ...base.battlePattern,
      ...(raw.battlePattern || {}),
    },
  };
}

export function getReputationTier(rep) {
  if (rep >= 60) return 'LEGEND';
  if (rep >= 30) return 'HERO';
  if (rep >= 12) return 'TRUSTED';
  if (rep >= 0) return 'NEWCOMER';
  return 'SUSPECT';
}

export function recordWorldEvent(memory, text, repDelta = 0) {
  if (!memory) return;
  if (text) {
    memory.recentEvents = [text, ...memory.recentEvents.filter((e) => e !== text)].slice(0, 8);
  }
  if (repDelta) {
    memory.reputation = Math.max(-50, Math.min(100, (memory.reputation || 0) + repDelta));
  }
}

export function recordNpcMemory(memory, npcId, note, reactionDelta = 1) {
  if (!memory || !npcId) return;
  const cur = memory.npcMemories[npcId] || { talks: 0, trust: 0, rememberedNotes: [] };
  cur.talks += 1;
  cur.trust = Math.max(-10, Math.min(30, cur.trust + (reactionDelta || 0)));
  if (note) {
    const clean = String(note).trim().slice(0, 48);
    if (clean && cur.rememberedNotes[cur.rememberedNotes.length - 1] !== clean) {
      cur.rememberedNotes = [...cur.rememberedNotes, clean].slice(-4);
    }
    cur.lastTopic = clean;
  }
  memory.npcMemories[npcId] = cur;
}

export function recordCaughtSpecies(memory, speciesId) {
  if (!memory || !speciesId) return;
  memory.caughtSpeciesCount[speciesId] = (memory.caughtSpeciesCount[speciesId] || 0) + 1;
}

export function recordPlayerBattleAction(memory, action) {
  if (!memory || !action) return;
  const bp = memory.battlePattern;
  if (action.type === 'SWITCH') {
    bp.switchCount += 1;
  } else if (action.type === 'MOVE' && action.move) {
    if (action.move.power > 0) {
      bp.attackCount += 1;
      bp.lastMoveTypes = [...(bp.lastMoveTypes || []), action.move.type].slice(-6);
    } else {
      bp.statusCount += 1;
    }
  }
}
