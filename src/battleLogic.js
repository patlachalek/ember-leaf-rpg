import { MOVES, SPECIES, calcStat, createMonster, getTypeEffectiveness, xpForLevel } from './data.js';

export function stageMultiplier(stage) {
  const clamped = Math.max(-4, Math.min(4, stage));
  return clamped >= 0 ? (2 + clamped) / 2 : 2 / (2 - clamped);
}

export function calculateDamage(attacker, defender, move, options = {}) {
  const rng = options.rng ?? Math.random;
  if (move.power <= 0) {
    return { damage: 0, effectiveness: 1, crit: false };
  }

  const atkStage = options.atkStage ?? 0;
  const defStage = options.defStage ?? 0;
  const effectiveAtk = Math.max(1, Math.floor(attacker.atk * stageMultiplier(atkStage)));
  const effectiveDef = Math.max(1, Math.floor(defender.def * stageMultiplier(defStage)));

  const base = Math.floor((((2 * attacker.level) / 5 + 2) * move.power * (effectiveAtk / effectiveDef)) / 50) + 2;
  const stab = attacker.type === move.type ? 1.5 : 1;
  const effectiveness = getTypeEffectiveness(move.type, defender.type);
  const crit = rng() < 0.0625;
  const critMult = crit ? 1.5 : 1;
  const variance = 0.85 + rng() * 0.15;

  const raw = Math.floor(base * stab * effectiveness * critMult * variance);
  return {
    damage: Math.max(1, raw),
    effectiveness,
    crit,
  };
}

const TYPE_MOVE_PROGRESSION = {
  Fire: ['ember', 'flameWheel', 'flameBurst', 'fireFang', 'infernoRush', 'dragonBlaze', 'solarFlare'],
  Water: ['waterJet', 'aquaTail', 'bubblePulse', 'tidalWave', 'frostSurge', 'hydroCannon'],
  Grass: ['vineWhip', 'seedBomb', 'razorLeaf', 'leafBlade', 'petalStorm', 'solarBeam'],
  Electric: ['spark', 'shockWave', 'electroBall', 'voltCharge', 'thunderClaw', 'stormStrike'],
  Bug: ['bugBite', 'furyCutter', 'xScissor', 'swarmAssault', 'nectarBurst'],
  Normal: ['quickStrike', 'slash', 'hyperFang', 'crushClaw', 'megaImpact', 'gigaCharge'],
};

const ALL_PROGRESSION_MOVES = [
  'quickStrike',
  'slash',
  'hyperFang',
  'crushClaw',
  'megaImpact',
  'gigaCharge',
  'flameWheel',
  'aquaTail',
  'seedBomb',
  'shockWave',
  'xScissor',
  'leafBlade',
  'tidalWave',
  'fireFang',
  'voltCharge',
  'dragonBlaze',
  'frostSurge',
  'petalStorm',
  'thunderClaw',
  'swarmAssault',
  'solarFlare',
  'hydroCannon',
  'solarBeam',
  'stormStrike',
];

function applyLearnedMove(monster, moveId) {
  const moveObj = MOVES[moveId];
  if (!moveObj) return null;
  if (!Array.isArray(monster.learnedIds)) {
    monster.learnedIds = monster.moves.map((m) => m.id);
  }
  if (!monster.learnedIds.includes(moveId)) {
    monster.learnedIds.push(moveId);
  }
  const slotData = { id: moveObj.id, pp: moveObj.maxPp, maxPp: moveObj.maxPp };
  if (monster.moves.length < 4) {
    monster.moves.push(slotData);
  } else {
    // Replace the weakest attack slot so strong attacks are kept
    let weakestIdx = 0;
    let lowestPower = Infinity;
    for (let i = 0; i < monster.moves.length; i += 1) {
      const pwr = MOVES[monster.moves[i].id]?.power ?? 0;
      if (pwr < lowestPower) {
        lowestPower = pwr;
        weakestIdx = i;
      }
    }
    monster.moves[weakestIdx] = slotData;
  }
  return moveObj.name;
}

export function learnMoveOnLevelUp(monster) {
  const sp = SPECIES[monster.speciesId];
  if (!sp) return null;
  if (!Array.isArray(monster.learnedIds)) {
    monster.learnedIds = monster.moves.map((m) => m.id);
  }

  // 1. Check species explicit learnset for this exact level first
  const explicit = sp.learnset.find(
    (e) => e.level === monster.level && !monster.moves.some((m) => m.id === e.move),
  );
  if (explicit && MOVES[explicit.move]) {
    return applyLearnedMove(monster, explicit.move);
  }

  // 2. Otherwise teach the next unlearned attack matching type progression, then coverage
  const spType = sp.type || 'Normal';
  const candidates = [
    ...(TYPE_MOVE_PROGRESSION[spType] || []),
    ...ALL_PROGRESSION_MOVES,
  ];

  const unseen = candidates.find(
    (id) => MOVES[id] && !monster.learnedIds.includes(id) && !monster.moves.some((m) => m.id === id),
  );
  if (unseen) {
    return applyLearnedMove(monster, unseen);
  }

  // 3. Fallback at very high levels: rotate strong unequipped moves
  const alt = [...ALL_PROGRESSION_MOVES]
    .reverse()
    .find((id) => MOVES[id] && !monster.moves.some((m) => m.id === id));
  return alt ? applyLearnedMove(monster, alt) : null;
}

export function levelUpMonster(monster) {
  const sp = SPECIES[monster.speciesId];
  monster.level += 1;
  const prevMaxHp = monster.maxHp;
  const newMaxHp = calcStat(sp.baseHp, monster.level, true);
  monster.maxHp = newMaxHp;
  monster.hp = Math.min(newMaxHp, monster.hp + Math.max(1, newMaxHp - prevMaxHp));
  monster.atk = calcStat(sp.baseAtk, monster.level);
  monster.def = calcStat(sp.baseDef, monster.level);
  monster.spd = calcStat(sp.baseSpd, monster.level);
  monster.nextLevelXp = xpForLevel(monster.level + 1);
  if (monster.xp < xpForLevel(monster.level)) {
    monster.xp = xpForLevel(monster.level);
  }

  const learnedMove = learnMoveOnLevelUp(monster);
  return { level: monster.level, learnedMove };
}

export function awardExperience(monster, defeatedFoe, isTrainer = false) {
  const sp = SPECIES[defeatedFoe.speciesId];
  const trainerBonus = isTrainer ? 1.5 : 1;
  const gainedXp = Math.max(
    8,
    Math.floor(((sp.baseXp * defeatedFoe.level) / 5) * trainerBonus),
  );

  monster.xp += gainedXp;
  const levelsGained = [];
  const learnedMoves = [];

  while (monster.xp >= monster.nextLevelXp && monster.level < 50) {
    const res = levelUpMonster(monster);
    levelsGained.push(res.level);
    if (res.learnedMove) {
      learnedMoves.push(res.learnedMove);
    }
  }

  return { gainedXp, levelsGained, learnedMoves };
}

export function attemptCapture(target, orbMultiplier = 1.3, rng = Math.random) {
  const sp = SPECIES[target.speciesId];
  const hpFactor = (3 * target.maxHp - 2 * target.hp) / (3 * target.maxHp);
  const catchScore = Math.min(0.95, Math.max(0.08, (sp.catchRate / 255) * orbMultiplier * hpFactor * 1.4));
  const caught = rng() < catchScore;
  const shakes = caught ? 3 : Math.min(2, Math.floor(rng() * 3));
  return { caught, shakes, catchScore };
}

export function rollWildEncounter(encounters, rng = Math.random) {
  if (!encounters || encounters.length === 0) return null;
  const totalWeight = encounters.reduce((sum, e) => sum + e.weight, 0);
  let roll = rng() * totalWeight;
  for (const entry of encounters) {
    roll -= entry.weight;
    if (roll <= 0) {
      const span = entry.maxLv - entry.minLv + 1;
      const level = entry.minLv + Math.floor(rng() * span);
      return createMonster(entry.speciesId, level);
    }
  }
  const fallback = encounters[0];
  return createMonster(fallback.speciesId, fallback.minLv);
}

export function scoreMatchup(mon, playerMon, battlePattern = null) {
  if (!mon || mon.hp <= 0 || !playerMon) return -Infinity;
  let bestOffense = 20;
  for (const slot of mon.moves) {
    if (slot.pp <= 0) continue;
    const m = MOVES[slot.id];
    if (!m || m.power <= 0) continue;
    const eff = getTypeEffectiveness(m.type, playerMon.type);
    const stab = mon.type === m.type ? 1.5 : 1;
    bestOffense = Math.max(bestOffense, m.power * eff * stab);
  }
  const incomingTypeThreat = getTypeEffectiveness(playerMon.type, mon.type);
  let patternThreat = 1;
  if (battlePattern?.lastMoveTypes?.length) {
    for (const t of battlePattern.lastMoveTypes) {
      patternThreat = Math.max(patternThreat, getTypeEffectiveness(t, mon.type));
    }
  }
  const hpFactor = mon.hp / Math.max(1, mon.maxHp);
  return bestOffense * hpFactor - incomingTypeThreat * 35 - patternThreat * 15;
}

export function chooseBestReplacementIdx(enemyParty, playerMon, currentIdx = -1, battlePattern = null) {
  let bestIdx = -1;
  let bestScore = -Infinity;
  for (let i = 0; i < enemyParty.length; i += 1) {
    if (i === currentIdx || enemyParty[i].hp <= 0) continue;
    const sc = scoreMatchup(enemyParty[i], playerMon, battlePattern);
    if (sc > bestScore) {
      bestScore = sc;
      bestIdx = i;
    }
  }
  return bestIdx;
}

export function chooseEnemyMove(foe, rng = Math.random, playerMon = null, options = {}) {
  const usable = foe.moves.filter((m) => m.pp > 0);
  if (usable.length === 0) return MOVES.tackle;
  if (!playerMon) {
    const pick = usable[Math.floor(rng() * usable.length)];
    return MOVES[pick.id];
  }

  const { lastUsedMoveId = null, battlePattern = null, isBoss = false } = options;
  const aggroRatio = battlePattern ? battlePattern.attackCount / Math.max(1, battlePattern.attackCount + battlePattern.statusCount) : 0.7;

  // Tactical AI: score each move by effectiveness, STAB, finisher bonus, pattern adaptation & variety
  let best = usable[0];
  let bestScore = -Infinity;
  for (const slot of usable) {
    const m = MOVES[slot.id];
    let score = 0;
    if (m.power > 0) {
      const eff = getTypeEffectiveness(m.type, playerMon.type);
      const stab = foe.type === m.type ? 1.5 : 1;
      score = m.power * eff * stab;
      // Finisher bonus when player is low HP
      if (playerMon.hp <= playerMon.maxHp * 0.35 && eff >= 1) {
        score += 28;
      }
    } else if (m.statChange) {
      // Adapt: if player spams attacks (>80% attacks) & foe is healthy, debuff atk/def!
      const healthy = foe.hp > foe.maxHp * 0.65;
      score = healthy ? (aggroRatio > 0.75 && isBoss ? 68 : 42) : 8;
    }
    // Discourage mindless identical move spam when multiple good moves exist
    if (lastUsedMoveId && slot.id === lastUsedMoveId && usable.length > 1) {
      score -= isBoss ? 14 : 8;
    }
    score += rng() * (isBoss ? 8 : 12);
    if (score > bestScore) {
      bestScore = score;
      best = slot;
    }
  }
  return MOVES[best.id];
}

export function decideEnemyTurn({
  enemyMon,
  playerMon,
  enemyParty = [],
  enemyIdx = 0,
  isTrainer = false,
  isBoss = false,
  potionsLeft = 0,
  lastUsedMoveId = null,
  battlePattern = null,
  rng = Math.random,
}) {
  // 1. Strategic Healing when Boss/Trainer HP is critical (< 35%)
  const hpRatio = enemyMon.hp / Math.max(1, enemyMon.maxHp);
  if (isTrainer && potionsLeft > 0 && hpRatio > 0.06 && hpRatio < (isBoss ? 0.36 : 0.28)) {
    if (rng() < (isBoss ? 0.85 : 0.65)) {
      return {
        type: 'HEAL',
        healAmount: isBoss ? 80 : 50,
        itemName: isBoss ? 'HYPER POTION' : 'SUPER POTION',
      };
    }
  }

  // 2. Strategic Switching if active foe has severe type disadvantage and a better bench counter exists
  if (isTrainer && enemyParty.length > 1 && hpRatio > 0.25) {
    const threat = getTypeEffectiveness(playerMon.type, enemyMon.type);
    const curScore = scoreMatchup(enemyMon, playerMon, battlePattern);
    const bestReserveIdx = chooseBestReplacementIdx(enemyParty, playerMon, enemyIdx, battlePattern);
    if (bestReserveIdx !== -1 && threat >= 2) {
      const reserveScore = scoreMatchup(enemyParty[bestReserveIdx], playerMon, battlePattern);
      if (reserveScore > curScore * 1.35 && rng() < (isBoss ? 0.72 : 0.45)) {
        return { type: 'SWITCH', switchIdx: bestReserveIdx };
      }
    }
  }

  // 3. Adaptive tactical move
  const move = chooseEnemyMove(enemyMon, rng, playerMon, { lastUsedMoveId, battlePattern, isBoss });
  return { type: 'MOVE', move };
}

export function healParty(party) {
  for (const mon of party) {
    mon.hp = mon.maxHp;
    for (const move of mon.moves) {
      move.pp = move.maxPp;
    }
  }
}
