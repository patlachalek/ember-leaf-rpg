// Living NPC Daily Schedules, Citizens with Partner Pokémon, Sitting Patrons,
// Street Traffic Vehicles, Random City Events, and School Lessons
import { SOLID_TILES } from './maps.js';
import { getCityTheme, SHOP_CATEGORIES } from './shopCatalog.js';

const DIRS = [
  { dir: 'up', dx: 0, dy: -1 },
  { dir: 'down', dx: 0, dy: 1 },
  { dir: 'left', dx: -1, dy: 0 },
  { dir: 'right', dx: 1, dy: 0 },
];

export function getTimePhase(worldTimeMinutes) {
  const m = ((worldTimeMinutes % 1440) + 1440) % 1440;
  const hour = Math.floor(m / 60);
  if (hour >= 5 && hour < 9) return { id: 'MORNING', label: 'MORNING', icon: '🌅', hour, m };
  if (hour >= 9 && hour < 17) return { id: 'DAY', label: 'DAY', icon: '☀️', hour, m };
  if (hour >= 17 && hour < 21) return { id: 'EVENING', label: 'EVENING', icon: '🌇', hour, m };
  return { id: 'NIGHT', label: 'NIGHT', icon: '🌙', hour, m };
}

export const SCHOOL_LESSONS = [
  {
    prompt: 'What bonus does matching Move Type + Monster Type give (STAB)?',
    options: ['1.5x Attack Power', '2.0x Defense', 'No Bonus'],
    answerIdx: 0,
    explanation: 'STAB boosts matching-type attacks by 1.5x power!',
  },
  {
    prompt: 'Which type hits Water-type monsters for 2x Super Effective damage?',
    options: ['Fire & Normal', 'Grass & Electric', 'Water & Bug'],
    answerIdx: 1,
    explanation: 'Grass and Electric both deal 2x damage to Water types!',
  },
  {
    prompt: 'How can you catch Rare monsters like Ignisrex more easily?',
    options: ['Lower their HP first + Great/Ultra Orb', 'Throw Orb at 100% HP only', 'Use Growl 5 times'],
    answerIdx: 0,
    explanation: 'Weakening HP + higher tier Orbs multiplies catch chance!',
  },
  {
    prompt: 'What happens during an Ember Ash Storm or Rain Weather?',
    options: ['Matching type moves gain +25% power', 'All monsters fall asleep', 'Shops close down'],
    answerIdx: 0,
    explanation: 'Dynamic weather empowers matching elemental moves by +25%!',
  },
  {
    prompt: 'Who is trying to steal Rare Guardians across the 18 cities?',
    options: ['Prof. Alder', 'Syndicate Crimson', 'Harbor Fishermen'],
    answerIdx: 1,
    explanation: 'Syndicate Crimson operates hidden bases under Obsidian Bastion!',
  },
];

export const SYNDICATE_CHAPTERS = [
  { flag: 'crimson_cleared_harbor', label: 'Drive Syndicate Crimson grunts away from Harbor & Towns' },
  { flag: 'cleared_crimson_city_volt', label: 'Thwart Syndicate Crimson grid raid at Voltspire Metro' },
  { flag: 'crimson_hideout_cleared', label: 'Infiltrate Obsidian Bastion Underground HQ & beat Vespera' },
  { flag: 'crimson_syndicate_defeated', label: 'Defeat Director Malakor in the Crimson Inner Vault' },
];

function isWalkableStreet(map, x, y) {
  if (x <= 1 || y <= 1 || x >= map.width - 2 || y >= map.height - 2) return false;
  const ch = map.rows[y][x];
  if (SOLID_TILES.has(ch) || ch === '_' || ch === 'd' || ch === 'D') return false;
  return ch === ',' || ch === '.' || ch === 'f';
}

export function generateLivingNpcsForCity(map) {
  if (!map || map.indoor || !map.rows) return [];
  const citizens = [];
  const roadTiles = [];
  const parkTiles = [];
  const shoreTiles = [];

  for (let y = 2; y < map.height - 2; y += 2) {
    for (let x = 2; x < map.width - 2; x += 2) {
      const ch = map.rows[y][x];
      if (ch === ',') {
        roadTiles.push({ x, y });
      } else if (ch === 'f' || ch === '.') {
        parkTiles.push({ x, y });
      }
      if (!SOLID_TILES.has(ch) && ch !== '_') {
        for (const d of DIRS) {
          const wx = x + d.dx;
          const wy = y + d.dy;
          if (map.rows[wy]?.[wx] === '~') {
            shoreTiles.push({ x, y, dir: d.dir });
            break;
          }
        }
      }
    }
  }

  const pickAt = (arr, idx) => (arr.length ? arr[idx % arr.length] : null);
  const used = new Set(map.npcs.map((n) => `${n.x},${n.y}`));

  const addCitizen = (id, name, sprite, spot, mode, dialogueFn, partnerSpeciesId = null, pose = 'walk') => {
    if (!spot) return;
    const key = `${spot.x},${spot.y}`;
    if (used.has(key)) return;
    used.add(key);
    citizens.push({
      id: `${map.id}_${id}`,
      name,
      sprite,
      x: spot.x,
      y: spot.y,
      renderX: spot.x,
      renderY: spot.y,
      dir: spot.dir || 'down',
      mode, // 'stationary', 'patrol', 'jogger', 'cleaner'
      pose, // 'walk' or 'sit'
      partnerSpeciesId,
      moving: false,
      waitTicks: (citizens.length * 13) % 45,
      homeX: spot.x,
      homeY: spot.y,
      dialogueFn,
    });
  };

  const theme = getCityTheme(map.id);
  const localShops = (theme.shopLineup || []).map((c) => SHOP_CATEGORIES[c]?.title).filter(Boolean);
  const shopHint = localShops.length > 0 ? `Check out ${localShops.slice(0, 2).join(' & ')}!` : 'Visit our specialty shops!';
  const partnerPool = ['emberkit', 'tidefin', 'sproutling', 'voltkit', 'pipwing', 'leafmite'];

  // Fishermen near lakes/rivers/coast
  for (let i = 0; i < 2; i += 1) {
    const sh = pickAt(shoreTiles, i * 3 + 1);
    addCitizen(`fish_${i}`, i === 0 ? 'FISHERMAN FINN' : 'ANGLER REED', 'fisherman', sh, 'stationary', (phase) => [
      `ANGLER (${phase.label}): Water-type Tidefin`,
      `and Rare Glacifin bite well at ${phase.label}!`,
    ]);
  }

  // Police Officers patrolling roads
  for (let i = 0; i < 2; i += 1) {
    const rd = pickAt(roadTiles, Math.floor((roadTiles.length * (i + 1)) / 4));
    addCitizen(`police_${i}`, `OFFICER ${i === 0 ? 'CHASE' : 'MARA'}`, 'police', rd, 'patrol', (phase) => [
      phase.id === 'NIGHT'
        ? 'OFFICER: Night patrol active! Watch out for'
        : `OFFICER: Keeping ${map.name} safe!`,
      phase.id === 'NIGHT'
        ? 'Syndicate Crimson agents sneaking in alleys.'
        : 'Visited the Pokemon School and Hospital yet?',
    ]);
  }

  // Street Cleaners
  for (let i = 0; i < 2; i += 1) {
    const rd = pickAt(roadTiles, Math.floor((roadTiles.length * (i + 2)) / 5));
    addCitizen(`clean_${i}`, `SWEEPER ${i === 0 ? 'OTTO' : 'LIN'}`, 'cleaner', rd, 'cleaner', (phase) => [
      phase.id === 'NIGHT'
        ? 'SWEEPER: Wrapping up street cleanup for tonight!'
        : `SWEEPER: Sweeping ${map.name}'s avenues clean!`,
      'Clean streets bring more Rare wild sightings!',
    ]);
  }

  // Construction Workers near plazas/edges
  for (let i = 0; i < 2; i += 1) {
    const pk = pickAt(parkTiles, Math.floor((parkTiles.length * (i + 1)) / 6));
    addCitizen(`build_${i}`, `BUILDER ${i === 0 ? 'REX' : 'COLE'}`, 'construction', pk, 'stationary', () => [
      `BUILDER: Expanding ${map.name}'s skyline`,
      'and tuning new road connections!',
    ]);
  }

  // Joggers & Park Relaxers
  for (let i = 0; i < 3; i += 1) {
    const spot = pickAt(roadTiles, Math.floor((roadTiles.length * (i + 3)) / 7));
    addCitizen(`jog_${i}`, i === 0 ? 'JOGGER MAYA' : i === 1 ? 'RUNNER ZACK' : 'STROLLER NINA', 'jogger', spot, i < 2 ? 'jogger' : 'patrol', (phase) => [
      phase.id === 'MORNING'
        ? 'JOGGER: Best morning jog weather around town!'
        : phase.id === 'EVENING'
          ? 'CITIZEN: Heading to the local Cafe for dinner!'
          : 'CITIZEN: Love exploring all 18 cities!',
      `Try Fast Travel (T) once you discover cities.`,
    ]);
  }

  // Town Villagers chatting (with Walking Partner Pokémon!)
  for (let i = 0; i < 4; i += 1) {
    const spot = pickAt(parkTiles, Math.floor((parkTiles.length * (i + 2)) / 5));
    const partnerId = partnerPool[(i + map.id.length) % partnerPool.length];
    addCitizen(
      `folk_${i}`,
      i % 2 === 0 ? 'TRAINER MAYUMI' : 'EXPLORER DREW',
      i % 2 === 0 ? 'lass' : 'trainer',
      spot,
      i === 3 ? 'stationary' : 'patrol',
      (phase) => [
        `${map.name} (${phase.label}): ${shopHint}`,
        phase.id === 'NIGHT'
          ? 'Starlight patrols are out — try pressing V for City Activities!'
          : 'Press V anytime for Festivals, Races & Treasure Hunts!',
      ],
      partnerId,
      i === 3 ? 'sit' : 'walk',
    );
  }

  return citizens;
}

export function generateCityTraffic(map) {
  if (!map || map.indoor || !map.rows) return [];
  const theme = getCityTheme(map.id);
  const kind = theme.trafficKind || 'bicycle';
  const scanTarget = (targetChar, minLen) => {
    const out = [];
    for (let y = 4; y < map.height - 4; y += 3) {
      let runStart = -1;
      let runLen = 0;
      for (let x = 3; x < map.width - 3; x += 1) {
        if (map.rows[y][x] === targetChar) {
          if (runStart === -1) runStart = x;
          runLen += 1;
        } else {
          if (runLen >= minLen) {
            out.push({ y, minX: runStart + 1, maxX: x - 2 });
          }
          runStart = -1;
          runLen = 0;
        }
      }
      if (runLen >= minLen) {
        out.push({ y, minX: runStart + 1, maxX: map.width - 5 });
      }
    }
    return out;
  };
  let lanes = kind === 'boat' ? scanTarget('~', 6) : scanTarget(',', 12);
  let resolvedKind = kind;
  if (lanes.length === 0) {
    lanes = scanTarget(',', 10);
    resolvedKind = 'bicycle';
  }

  return lanes.slice(0, 4).map((ln, idx) => ({
    id: `${map.id}_veh_${idx}`,
    kind: resolvedKind,
    y: ln.y,
    minX: ln.minX,
    maxX: ln.maxX,
    x: idx % 2 === 0 ? ln.minX : ln.maxX,
    dir: idx % 2 === 0 ? 1 : -1,
    speed: resolvedKind === 'drone' ? 0.085 : resolvedKind === 'car' ? 0.07 : 0.045,
    colorHex: [0xef4444, 0x3b82f6, 0xfacc15, 0x10b981][idx % 4],
  }));
}

export function tickCityTraffic(vehicles) {
  if (!vehicles || vehicles.length === 0) return;
  for (const v of vehicles) {
    v.x += v.dir * v.speed;
    if (v.x >= v.maxX) {
      v.x = v.maxX;
      v.dir = -1;
    } else if (v.x <= v.minX) {
      v.x = v.minX;
      v.dir = 1;
    }
  }
}

export function tickLivingNpcs(citizens, map, player, phase, animTick) {
  if (!citizens || citizens.length === 0 || !map) return;
  for (let i = 0; i < citizens.length; i += 1) {
    const c = citizens[i];
    // Distance throttle: skip AI update if far away (> 30 tiles from player)
    const dist = Math.abs(c.x - player.x) + Math.abs(c.y - player.y);
    if (dist > 34) {
      c.moving = false;
      continue;
    }

    if (c.moving) {
      const spd = c.mode === 'jogger' ? 0.085 : c.mode === 'police' && phase.id === 'NIGHT' ? 0.065 : 0.045;
      const dx = c.x - c.renderX;
      const dy = c.y - c.renderY;
      const d = Math.hypot(dx, dy);
      if (d <= spd + 0.005) {
        c.renderX = c.x;
        c.renderY = c.y;
        c.moving = false;
        c.waitTicks = c.mode === 'jogger' ? 12 : 42 + ((i * 19 + animTick) % 50);
      } else {
        c.renderX += (dx / d) * spd;
        c.renderY += (dy / d) * spd;
      }
      continue;
    }

    if (c.mode === 'stationary') continue;

    if (c.waitTicks > 0) {
      c.waitTicks -= 1;
      continue;
    }

    // Choose a valid neighbor within 6 tiles of home spot
    const order = [...DIRS].sort(() => Math.random() - 0.5);
    let moved = false;
    for (const d of order) {
      const nx = c.x + d.dx;
      const ny = c.y + d.dy;
      if (Math.abs(nx - c.homeX) > 6 || Math.abs(ny - c.homeY) > 6) continue;
      if (!isWalkableStreet(map, nx, ny)) continue;
      if (nx === player.x && ny === player.y) continue;
      if (map.npcs.some((n) => n.x === nx && n.y === ny)) continue;
      if (citizens.some((o) => o !== c && Math.round(o.x) === nx && Math.round(o.y) === ny)) continue;
      c.x = nx;
      c.y = ny;
      c.dir = d.dir;
      c.moving = true;
      moved = true;
      break;
    }
    if (!moved) c.waitTicks = 30;
  }
}

export function rollCityRandomEvent(map, playerLevel = 6, phase) {
  const roll = Math.random();
  if (roll < 0.35) {
    return {
      kind: 'crimson_scout',
      title: 'SYNDICATE CRIMSON RAID',
      lines: [
        'RANDOM EVENT: A Syndicate Crimson scout',
        `ambushed you near ${map.name} Plaza!`,
      ],
      trainer: {
        id: `event_crimson_${Date.now()}`,
        name: 'CRIMSON RAIDER',
        trainer: {
          defeatLine: 'GRUNT: Retreat! This trainer is too strong!',
          rewardMoney: 320 + playerLevel * 15,
          rewardItems: { greatOrb: 1 },
          party: [
            { speciesId: 'nibblerat', level: Math.max(5, playerLevel - 1) },
            { speciesId: 'voltkit', level: Math.max(6, playerLevel) },
          ],
        },
      },
    };
  }
  if (roll < 0.7) {
    const gift = phase.id === 'NIGHT' ? 'ultraOrb' : 'superPotion';
    const label = gift === 'ultraOrb' ? '1x ULTRA ORB' : '1x SUPER POTION';
    return {
      kind: 'dropped_loot',
      title: 'CITY SUPPLY DROP',
      itemId: gift,
      qty: 1,
      lines: [
        `RANDOM EVENT (${phase.label}): Found a`,
        `lost courier pouch containing ${label}!`,
      ],
    };
  }
  return {
    kind: 'wild_surge',
    title: 'RARE MONSTER SIGHTING',
    speciesId: ['ignisrex', 'glacifin', 'stormlynx', 'luminamoth'][Math.floor(Math.random() * 4)],
    level: Math.max(6, playerLevel),
    lines: [
      'RANDOM EVENT: Citizens spotted a Rare',
      'monster wandering into town!',
    ],
  };
}
