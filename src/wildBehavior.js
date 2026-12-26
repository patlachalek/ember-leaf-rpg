// Intelligent Wild Pokémon Behavior System (Overworld State Machine / Utility AI)
// Behaviors: EXPLORE, FORAGE_FOOD, SEEK_WATER, SLEEP, SOCIALIZE, CURIOUS_APPROACH, FLEE, AGGRESSIVE

import { SPECIES } from './data.js';
import { SOLID_TILES } from './maps.js';
import { rollWildEncounter } from './battleLogic.js';

const SPECIES_PERSONALITY = {
  emberkit: 'FIERCE',
  ignisrex: 'FIERCE',
  stormlynx: 'FIERCE',
  tidefin: 'PLAYFUL',
  glacifin: 'CURIOUS',
  sproutling: 'LAZY',
  leafmite: 'TIMID',
  pipwing: 'TIMID',
  nibblerat: 'TIMID',
  voltkit: 'CURIOUS',
  luminamoth: 'CURIOUS',
};

const STATE_ICONS = {
  EXPLORING: '',
  FORAGING_FOOD: '🍎',
  SEEKING_WATER: '💧',
  SLEEPING: '💤',
  SOCIALIZING: '💕',
  CURIOUS_APPROACH: '✨',
  FLEEING: '❗',
  AGGRESSIVE: '⚔️',
};

const DIRS = [
  { dir: 'up', dx: 0, dy: -1 },
  { dir: 'down', dx: 0, dy: 1 },
  { dir: 'left', dx: -1, dy: 0 },
  { dir: 'right', dx: 1, dy: 0 },
];

function isWildWalkable(map, x, y) {
  if (x <= 1 || y <= 1 || x >= map.width - 2 || y >= map.height - 2) return false;
  const ch = map.rows[y][x];
  if (SOLID_TILES.has(ch) || ch === '_' || ch === 'd' || ch === 'D') return false;
  return ch === 'g' || ch === '.' || ch === 'f';
}

export function getWildStateIcon(state) {
  return STATE_ICONS[state] || '';
}

export function spawnRoamingWilds(map, aiMemory = null, count = 5) {
  if (!map || map.indoor || !map.encounters || map.encounters.length === 0) return [];

  const habitatSpots = [];
  const waterSpots = [];
  const foodSpots = [];

  for (let y = 2; y < map.height - 2; y += 1) {
    for (let x = 2; x < map.width - 2; x += 1) {
      const ch = map.rows[y][x];
      if (ch === 'g' || ch === 'f') habitatSpots.push({ x, y });
      if (ch === 'f') foodSpots.push({ x, y });
      if (ch === '~') waterSpots.push({ x, y });
    }
  }
  if (habitatSpots.length === 0) return [];

  const wilds = [];
  const used = new Set();
  for (let i = 0; i < count; i += 1) {
    const mon = rollWildEncounter(map.encounters);
    if (!mon) continue;
    const spot = habitatSpots[(i * 17 + Math.floor(Math.random() * habitatSpots.length)) % habitatSpots.length];
    const key = `${spot.x},${spot.y}`;
    if (used.has(key)) continue;
    used.add(key);

    const personality = SPECIES_PERSONALITY[mon.speciesId] || 'CURIOUS';
    const familiar = (aiMemory?.caughtSpeciesCount?.[mon.speciesId] || 0) > 0;
    wilds.push({
      id: `wild_${map.id}_${i}_${Date.now()}`,
      speciesId: mon.speciesId,
      name: SPECIES[mon.speciesId]?.name || mon.name,
      level: mon.level,
      rarity: mon.rarity,
      personality,
      familiar,
      x: spot.x,
      y: spot.y,
      renderX: spot.x,
      renderY: spot.y,
      dir: 'down',
      state: personality === 'LAZY' ? 'SLEEPING' : 'EXPLORING',
      moving: false,
      hunger: 30 + Math.floor(Math.random() * 50),
      thirst: 30 + Math.floor(Math.random() * 50),
      energy: 50 + Math.floor(Math.random() * 50),
      waitTicks: (i * 11) % 35,
      foodTargets: foodSpots,
      waterTargets: waterSpots,
    });
  }
  return wilds;
}

function findNearestTarget(targets, x, y) {
  if (!targets || targets.length === 0) return null;
  let best = null;
  let bestD = Infinity;
  for (let i = 0; i < targets.length; i += 3) {
    const t = targets[i];
    const d = Math.abs(t.x - x) + Math.abs(t.y - y);
    if (d < bestD) {
      bestD = d;
      best = t;
    }
  }
  return best;
}

export function tickRoamingWilds(wilds, map, player, phase, weather, aiMemory, animTick) {
  if (!wilds || wilds.length === 0 || !map) return;
  const familiarSpecies = aiMemory?.caughtSpeciesCount || {};

  for (let i = 0; i < wilds.length; i += 1) {
    const w = wilds[i];
    const distToPlayer = Math.abs(w.x - player.x) + Math.abs(w.y - player.y);

    // Distance LOD throttle
    if (distToPlayer > 36) {
      w.moving = false;
      continue;
    }

    // Update biological needs & recognition
    w.familiar = (familiarSpecies[w.speciesId] || 0) > 0;
    if (animTick % 60 === i % 60) {
      w.hunger = Math.max(0, w.hunger - 3);
      w.thirst = Math.max(0, w.thirst - 3);
      w.energy = w.state === 'SLEEPING' ? Math.min(100, w.energy + 12) : Math.max(0, w.energy - 2);
    }

    // Interpolate current tile movement
    if (w.moving) {
      const spd = w.state === 'FLEEING' ? 0.11 : w.state === 'AGGRESSIVE' ? 0.095 : 0.05;
      const dx = w.x - w.renderX;
      const dy = w.y - w.renderY;
      const d = Math.hypot(dx, dy);
      if (d <= spd + 0.005) {
        w.renderX = w.x;
        w.renderY = w.y;
        w.moving = false;
        w.waitTicks = w.state === 'FLEEING' || w.state === 'AGGRESSIVE' ? 6 : 24 + ((i * 13) % 30);
        if (map.rows[w.y]?.[w.x] === 'f') w.hunger = 100;
        if (DIRS.some((dir) => map.rows[w.y + dir.dy]?.[w.x + dir.dx] === '~')) w.thirst = 100;
      } else {
        w.renderX += (dx / d) * spd;
        w.renderY += (dy / d) * spd;
      }
      continue;
    }

    // Utility-based Behavior State Evaluation
    const stormAngry = weather?.boostType && SPECIES[w.speciesId]?.type === weather.boostType;
    if (w.energy < 18 || (phase?.id === 'NIGHT' && w.personality === 'LAZY' && distToPlayer > 3)) {
      w.state = 'SLEEPING';
    } else if (distToPlayer <= 4 && w.personality === 'TIMID' && !w.familiar) {
      w.state = 'FLEEING';
    } else if (distToPlayer <= 4 && (w.personality === 'FIERCE' || stormAngry || w.rarity === 'RARE') && !w.familiar) {
      w.state = 'AGGRESSIVE';
    } else if (distToPlayer <= 5 && w.familiar && (w.personality === 'PLAYFUL' || w.personality === 'CURIOUS')) {
      w.state = 'CURIOUS_APPROACH';
    } else if (w.thirst < 28 && w.waterTargets.length > 0) {
      w.state = 'SEEKING_WATER';
    } else if (w.hunger < 28 && w.foodTargets.length > 0) {
      w.state = 'FORAGING_FOOD';
    } else {
      const friend = wilds.find((o) => o !== w && Math.abs(o.x - w.x) + Math.abs(o.y - w.y) <= 3);
      w.state = friend ? 'SOCIALIZING' : 'EXPLORING';
    }

    if (w.state === 'SLEEPING') {
      if (distToPlayer <= 2 && w.energy > 35) {
        w.state = w.personality === 'TIMID' ? 'FLEEING' : 'EXPLORING';
      } else {
        continue;
      }
    }

    if (w.waitTicks > 0) {
      w.waitTicks -= 1;
      continue;
    }

    // Choose step direction driven by current behavior state
    let goal = null;
    let moveAway = false;
    if (w.state === 'FLEEING') {
      goal = player;
      moveAway = true;
    } else if (w.state === 'AGGRESSIVE' || w.state === 'CURIOUS_APPROACH') {
      goal = player;
    } else if (w.state === 'FORAGING_FOOD') {
      goal = findNearestTarget(w.foodTargets, w.x, w.y);
    } else if (w.state === 'SEEKING_WATER') {
      goal = findNearestTarget(w.waterTargets, w.x, w.y);
    }

    const candidates = [...DIRS];
    if (goal) {
      candidates.sort((a, b) => {
        const da = Math.abs(w.x + a.dx - goal.x) + Math.abs(w.y + a.dy - goal.y);
        const db = Math.abs(w.x + b.dx - goal.x) + Math.abs(w.y + b.dy - goal.y);
        return moveAway ? db - da : da - db;
      });
    } else {
      candidates.sort(() => Math.random() - 0.5);
    }

    for (const d of candidates) {
      const nx = w.x + d.dx;
      const ny = w.y + d.dy;
      if (!isWildWalkable(map, nx, ny)) continue;
      if (nx === player.x && ny === player.y) continue;
      if (wilds.some((o) => o !== w && Math.round(o.x) === nx && Math.round(o.y) === ny)) continue;
      w.x = nx;
      w.y = ny;
      w.dir = d.dir;
      w.moving = true;
      break;
    }
    if (!w.moving) w.waitTicks = 24;
  }
}
