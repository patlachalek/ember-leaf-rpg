import { SPECIES, createMonster } from './data.js';

export const WEATHERS = [
  { id: 'clear', name: 'CLEAR SKIES', skyColor: 0x87ceeb, boostType: null, desc: 'Normal travel conditions.' },
  { id: 'ember_storm', name: 'EMBER ASH STORM', skyColor: 0xd97742, boostType: 'Fire', desc: 'Fire moves +25% power!' },
  { id: 'thunder_gale', name: 'THUNDER TEMPEST', skyColor: 0x475569, boostType: 'Electric', desc: 'Electric moves +25% power!' },
  { id: 'mystic_mist', name: 'MYSTIC MIST', skyColor: 0x5eead4, boostType: 'Grass', desc: 'Grass moves +25% & Rare foes stir!' },
  { id: 'tidal_surge', name: 'TIDAL SURGE', skyColor: 0x38bdf8, boostType: 'Water', desc: 'Water moves +25% power!' },
];

const RIDDLE_POOL = [
  {
    prompt: 'AI SEAL RIDDLE: Which type hits BOTH Grass & Bug for 2x?',
    options: ['Fire', 'Water', 'Electric'],
    answerIdx: 0,
  },
  {
    prompt: 'AI SEAL RIDDLE: Which Rare beast guards Azure Lake Island?',
    options: ['Ignisrex', 'Glacifin', 'Luminamoth'],
    answerIdx: 1,
  },
  {
    prompt: 'AI SEAL RIDDLE: Which type resists Water AND hits Water for 2x?',
    options: ['Fire', 'Grass', 'Normal'],
    answerIdx: 1,
  },
  {
    prompt: 'AI SEAL RIDDLE: Which Orb has the highest 2.8x catch rate?',
    options: ['Great Orb', 'Capture Orb', 'Ultra Orb'],
    answerIdx: 2,
  },
  {
    prompt: 'AI SEAL RIDDLE: Which Rare creature roosts on Summit Outpost?',
    options: ['Ignisrex', 'Glacifin', 'Tidefin'],
    answerIdx: 0,
  },
];

// City-to-city checkpoint coordinates on routes
export const CITY_GATES = [
  {
    id: 'gate_lake_harbor',
    mapId: 'lake',
    x: 2,
    y: 18,
    width: 1,
    height: 2,
    title: 'AZURE SEA LOCK',
    requiredFlag: 'gate_lake_harbor_open',
    hint: 'Defeat the AI Guardian & Eclipse Drake on Azure Lake to unlock Harborport!',
    bossSpecies: 'glacifin',
    baseLevel: 7,
  },
  {
    id: 'gate_woods_skycrest',
    mapId: 'woods',
    x: 43,
    y: 18,
    width: 1,
    height: 2,
    title: 'EMERALD SEAL',
    requiredFlag: 'gate_woods_skycrest_open',
    hint: 'Clear the AI Riddle/Boss & Eclipse Nyx in Emerald Woods to reach Skycrest!',
    bossSpecies: 'luminamoth',
    baseLevel: 8,
  },
  {
    id: 'gate_route1_summit',
    mapId: 'route1',
    x: 21,
    y: 2,
    width: 2,
    height: 1,
    title: 'SUMMIT PASS GATE',
    requiredFlag: 'gate_route1_summit_open',
    requiresBadge: 'solar',
    hint: 'Earn the SOLAR BADGE in Sunleaf Gym & defeat the Summit Gate Warden!',
    bossSpecies: 'stormlynx',
    baseLevel: 8,
  },
];

const BOUNTY_NAMES = [
  'AI HUNTER KRONOS',
  'CYBER RANGER VEXA',
  'ECLIPSE SENTINEL',
  'APEX WARDEN ZERO',
  'SHADOW TAMER Riven',
];

export function generateAiObstacle({ mapId, playerLevel = 5, rng = Math.random }) {
  const lv = Math.max(4, Math.min(18, playerLevel + Math.floor(rng() * 3)));
  const roll = rng();

  const spotsByMap = {
    route1: [
      { x: 21, y: 38 },
      { x: 21, y: 24 },
      { x: 22, y: 12 },
    ],
    lake: [
      { x: 28, y: 18 },
      { x: 16, y: 18 },
      { x: 6, y: 18 },
    ],
    woods: [
      { x: 14, y: 18 },
      { x: 22, y: 12 },
      { x: 34, y: 18 },
    ],
    summit: [
      { x: 20, y: 24 },
      { x: 21, y: 18 },
    ],
    town: [
      { x: 41, y: 18 },
      { x: 56, y: 35 },
    ],
  };

  const candidates = spotsByMap[mapId] || [{ x: 21, y: 24 }];
  const spot = candidates[Math.floor(rng() * candidates.length)];
  const id = `ai_obs_${mapId}_${Date.now()}_${Math.floor(rng() * 999)}`;

  if (roll < 0.34) {
    // AI Alpha Boss Obstacle
    const rarePool = ['ignisrex', 'glacifin', 'stormlynx', 'luminamoth'];
    const speciesId = rarePool[Math.floor(rng() * rarePool.length)];
    const sp = SPECIES[speciesId];
    return {
      id,
      kind: 'alpha_boss',
      mapId,
      x: spot.x,
      y: spot.y,
      title: `APEX ${sp.name}`,
      speciesId,
      level: lv + 1,
      dialogue: [
        `AI DIRECTOR: A wild APEX ${sp.name}`,
        `(Lv.${lv + 1}) is blocking this route!`,
      ],
      rewardMoney: 350,
    };
  }

  if (roll < 0.68) {
    // AI Ambush Hunter
    const hunterName = BOUNTY_NAMES[Math.floor(rng() * BOUNTY_NAMES.length)];
    const allIds = Object.keys(SPECIES);
    const sp1 = allIds[Math.floor(rng() * allIds.length)];
    const sp2 = allIds[Math.floor(rng() * allIds.length)];
    return {
      id,
      kind: 'ambush',
      mapId,
      x: spot.x,
      y: spot.y,
      title: hunterName,
      level: lv,
      party: [
        { speciesId: sp1, level: lv },
        { speciesId: sp2, level: Math.min(20, lv + 1) },
      ],
      dialogue: [
        `${hunterName}: The AI Director sent`,
        'me to test your journey! Battle me!',
      ],
      rewardMoney: 420,
    };
  }

  // AI Energy Barrier with Riddle (or forced battle if wrong!)
  const riddle = RIDDLE_POOL[Math.floor(rng() * RIDDLE_POOL.length)];
  const fallbackSpecies = ['voltkit', 'emberkit', 'tidefin', 'sproutling'][Math.floor(rng() * 4)];
  return {
    id,
    kind: 'riddle_barrier',
    mapId,
    x: spot.x,
    y: spot.y,
    title: 'AI ENERGY SEAL',
    riddle,
    fallbackParty: [{ speciesId: fallbackSpecies, level: lv }],
    rewardMoney: 260,
  };
}

export function pickDynamicWeather(mapId, rng = Math.random) {
  if (mapId === 'summit') return WEATHERS[1];
  if (mapId === 'lake' || mapId === 'harbor') return rng() < 0.6 ? WEATHERS[4] : WEATHERS[0];
  if (mapId === 'woods') return rng() < 0.65 ? WEATHERS[3] : WEATHERS[0];
  return WEATHERS[Math.floor(rng() * WEATHERS.length)];
}

export function createGateBoss(gate, playerLevel = 6) {
  const lv = Math.max(gate.baseLevel, playerLevel + 1);
  return createMonster(gate.bossSpecies, lv);
}
