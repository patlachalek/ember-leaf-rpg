import crypto from 'node:crypto';
import { MOVES } from './src/data.js';
import { calculateDamage, stageMultiplier } from './src/battleLogic.js';

export function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  const [salt, hashHex] = String(storedHash || '').split(':');
  if (!salt || !hashHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const stored = Buffer.from(hashHex, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

export function sanitizeUsername(raw) {
  const trimmed = String(raw || '').trim();
  if (!/^[a-zA-Z0-9_]{3,16}$/.test(trimmed)) return null;
  return trimmed;
}

export function sanitizeRoomCode(raw) {
  const cleaned = String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 20);
  return cleaned || 'SUNLEAF-1';
}

export function resolvePvpRound(match, actionA, actionB, rng = Math.random) {
  const pA = match.players[0];
  const pB = match.players[1];
  const monA = pA.party[pA.activeIdx];
  const monB = pB.party[pB.activeIdx];

  const events = [];

  const applyPlayerAction = (actor, target, actorAction, actorName, targetName) => {
    const actorMon = actor.party[actor.activeIdx];
    const targetMon = target.party[target.activeIdx];
    if (actorMon.hp <= 0) return;

    if (actorAction.type === 'SWITCH') {
      const nextIdx = actorAction.partyIndex;
      if (Number.isInteger(nextIdx) && actor.party[nextIdx] && actor.party[nextIdx].hp > 0) {
        actor.activeIdx = nextIdx;
        actor.stages = { atk: 0, def: 0 };
        events.push({
          kind: 'SWITCH',
          who: actor.username,
          newIdx: nextIdx,
          text: `${actorName} sent out ${actor.party[nextIdx].name}!`,
        });
      }
      return;
    }

    if (actorAction.type === 'POTION') {
      const healed = Math.min(20, actorMon.maxHp - actorMon.hp);
      actorMon.hp += healed;
      events.push({
        kind: 'HEAL',
        who: actor.username,
        hp: actorMon.hp,
        text: `${actorName} used POTION on ${actorMon.name}! (+${healed} HP)`,
      });
      return;
    }

    if (actorAction.type === 'MOVE') {
      const move = MOVES[actorAction.moveId] || MOVES.tackle;
      if (move.statChange) {
        const stat = move.statChange.stat;
        target.stages[stat] = Math.max(-4, (target.stages[stat] || 0) - 1);
        events.push({
          kind: 'STAT',
          attacker: actor.username,
          target: target.username,
          moveType: move.type,
          text: `${actorName}'s ${actorMon.name} used ${move.name}! ${targetName}'s ${targetMon.name}'s ${stat.toUpperCase()} fell!`,
        });
        return;
      }

      const { damage, effectiveness, crit } = calculateDamage(actorMon, targetMon, move, {
        atkStage: actor.stages.atk,
        defStage: target.stages.def,
        rng,
      });
      targetMon.hp = Math.max(0, targetMon.hp - damage);
      const parts = [`${actorName}'s ${actorMon.name} used ${move.name}!`];
      if (crit) parts.push('A critical hit!');
      if (effectiveness > 1) parts.push("It's super effective!");
      else if (effectiveness < 1) parts.push("It's not very effective...");

      events.push({
        kind: 'ATTACK',
        attacker: actor.username,
        target: target.username,
        moveType: move.type,
        damage,
        effectiveness,
        targetHp: targetMon.hp,
        text: parts.join(' '),
      });
    }
  };

  // Priority: SWITCH / POTION go before MOVE; otherwise higher Speed (with stage factor) goes first
  const priority = (act) => (act.type === 'MOVE' ? 0 : 1);
  const priA = priority(actionA);
  const priB = priority(actionB);

  let aFirst = true;
  if (priA !== priB) {
    aFirst = priA > priB;
  } else {
    const spdA = monA.spd * stageMultiplier(0);
    const spdB = monB.spd * stageMultiplier(0);
    aFirst = spdA === spdB ? rng() < 0.5 : spdA > spdB;
  }

  if (aFirst) {
    applyPlayerAction(pA, pB, actionA, pA.username, pB.username);
    if (pB.party[pB.activeIdx].hp > 0) {
      applyPlayerAction(pB, pA, actionB, pB.username, pA.username);
    }
  } else {
    applyPlayerAction(pB, pA, actionB, pB.username, pA.username);
    if (pA.party[pA.activeIdx].hp > 0) {
      applyPlayerAction(pA, pB, actionA, pA.username, pB.username);
    }
  }

  // Handle fainting & automatic next healthy monster or match winner
  let winner = null;
  for (const [player, opponent] of [
    [pA, pB],
    [pB, pA],
  ]) {
    const active = player.party[player.activeIdx];
    if (active.hp <= 0) {
      events.push({
        kind: 'FAINT',
        who: player.username,
        text: `${player.username}'s ${active.name} fainted!`,
      });
      const nextIdx = player.party.findIndex((m) => m.hp > 0);
      if (nextIdx === -1) {
        winner = opponent.username;
      } else {
        player.activeIdx = nextIdx;
        player.stages = { atk: 0, def: 0 };
        events.push({
          kind: 'SWITCH',
          who: player.username,
          newIdx: nextIdx,
          text: `${player.username} sent out ${player.party[nextIdx].name}!`,
        });
      }
    }
  }

  return { events, winner };
}
