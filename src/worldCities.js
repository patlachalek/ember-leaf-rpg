// Modular 18-city continent generator with distinct layouts per city theme,
// 30+ enterable specialty shop categories, cafes, schools, homes, hospitals,
// gyms, Plaza Activity Hosts, and Syndicate Crimson underground hideouts.

import { CITY_THEMES, SHOP_CATEGORIES } from './shopCatalog.js';

function makeGrid(width, height, fill = '.') {
  return Array.from({ length: height }, () => Array(width).fill(fill));
}

function paintRect(grid, x, y, w, h, ch) {
  for (let row = y; row < y + h; row += 1) {
    if (row < 0 || row >= grid.length) continue;
    for (let col = x; col < x + w; col += 1) {
      if (col < 0 || col >= grid[0].length) continue;
      grid[row][col] = ch;
    }
  }
}

function borderGrid(grid, ch) {
  const h = grid.length;
  const w = grid[0].length;
  paintRect(grid, 0, 0, w, 1, ch);
  paintRect(grid, 0, h - 1, w, 1, ch);
  paintRect(grid, 0, 0, 1, h, ch);
  paintRect(grid, w - 1, 0, 1, h, ch);
}

function placeBuilding(grid, x, y, w, h, roofChar, doorX, doorChar = 'd') {
  const roofRows = Math.max(1, Math.floor(h / 2));
  paintRect(grid, x, y, w, roofRows, roofChar);
  paintRect(grid, x, y + roofRows, w, h - roofRows, 'w');
  if (doorX !== null) {
    grid[y + h - 1][doorX] = doorChar;
    grid[y + h][doorX] = ',';
  }
}

function toRows(grid) {
  return grid.map((r) => r.join(''));
}

// ---------- Interactive Building Interior Blueprints ----------

export function buildSchoolInterior() {
  const g = makeGrid(14, 12, '.');
  borderGrid(g, '#');
  paintRect(g, 2, 1, 10, 1, 'B');
  paintRect(g, 5, 2, 4, 2, ',');
  paintRect(g, 3, 5, 2, 1, 'M');
  paintRect(g, 9, 5, 2, 1, 'M');
  paintRect(g, 3, 8, 2, 1, 'M');
  paintRect(g, 9, 8, 2, 1, 'M');
  g[11][6] = 'D';
  g[11][7] = 'D';
  return toRows(g);
}

export function buildCafeInterior() {
  const g = makeGrid(14, 12, '.');
  borderGrid(g, '#');
  paintRect(g, 4, 2, 6, 1, 'M');
  paintRect(g, 1, 1, 2, 1, 'B');
  paintRect(g, 11, 1, 2, 1, 'B');
  paintRect(g, 2, 6, 2, 1, 'P');
  paintRect(g, 10, 6, 2, 1, 'P');
  paintRect(g, 6, 4, 2, 7, ',');
  g[11][6] = 'D';
  g[11][7] = 'D';
  return toRows(g);
}

export function buildHouseInterior() {
  const g = makeGrid(12, 10, '.');
  borderGrid(g, '#');
  paintRect(g, 1, 1, 3, 1, 'B');
  g[1][9] = 'b';
  g[1][10] = 'b';
  g[1][6] = 'M';
  paintRect(g, 4, 4, 4, 3, ',');
  g[9][5] = 'D';
  g[9][6] = 'D';
  return toRows(g);
}

export function buildCityHospitalInterior() {
  const g = makeGrid(14, 12, '.');
  borderGrid(g, '#');
  paintRect(g, 5, 1, 4, 2, ',');
  g[2][6] = 'H';
  g[2][7] = 'H';
  paintRect(g, 6, 4, 2, 7, ',');
  paintRect(g, 1, 1, 2, 1, 'M');
  paintRect(g, 3, 1, 1, 1, 'B');
  g[2][11] = 'b';
  g[4][11] = 'b';
  g[6][11] = 'b';
  g[11][6] = 'D';
  g[11][7] = 'D';
  return toRows(g);
}

export function buildCityShopInterior(group = 'pokemon') {
  const g = makeGrid(14, 12, '.');
  borderGrid(g, '#');
  if (group === 'lifestyle') {
    paintRect(g, 4, 2, 6, 1, 'M');
    paintRect(g, 1, 1, 2, 1, 'B');
    paintRect(g, 11, 1, 2, 1, 'B');
    paintRect(g, 2, 6, 2, 1, 'P');
    paintRect(g, 10, 6, 2, 1, 'P');
    paintRect(g, 6, 4, 2, 7, ',');
  } else if (group === 'entertainment') {
    paintRect(g, 4, 2, 5, 1, 'M');
    g[2][10] = 'H';
    paintRect(g, 2, 5, 2, 1, 'P');
    paintRect(g, 10, 5, 2, 1, 'P');
    paintRect(g, 2, 8, 2, 1, 'B');
    paintRect(g, 10, 8, 2, 1, 'B');
    paintRect(g, 6, 4, 2, 7, ',');
  } else if (group === 'special') {
    paintRect(g, 2, 2, 4, 1, 'M');
    paintRect(g, 9, 2, 3, 1, 'P');
    paintRect(g, 9, 6, 3, 1, 'B');
    paintRect(g, 2, 7, 3, 1, 'B');
    paintRect(g, 6, 4, 2, 7, ',');
  } else {
    paintRect(g, 2, 2, 4, 1, 'M');
    paintRect(g, 9, 2, 3, 1, 'B');
    paintRect(g, 9, 6, 3, 1, 'B');
    paintRect(g, 2, 7, 3, 1, 'B');
    paintRect(g, 6, 4, 2, 7, ',');
  }
  g[11][6] = 'D';
  g[11][7] = 'D';
  return toRows(g);
}

export function buildCityGymInterior() {
  const g = makeGrid(14, 14, '.');
  borderGrid(g, '#');
  paintRect(g, 6, 2, 2, 11, ',');
  for (const py of [2, 5, 8, 11]) {
    g[py][2] = 'P';
    g[py][11] = 'P';
  }
  g[13][6] = 'D';
  g[13][7] = 'D';
  return toRows(g);
}

export function buildSyndicateHideoutInterior(isVault = false) {
  const g = makeGrid(18, 16, '.');
  borderGrid(g, '#');
  paintRect(g, 8, 2, 2, 13, ',');
  paintRect(g, 3, 6, 12, 2, ',');
  paintRect(g, 1, 1, 4, 1, 'M');
  paintRect(g, 13, 1, 4, 1, 'M');
  paintRect(g, 4, 10, 3, 1, 'B');
  paintRect(g, 11, 10, 3, 1, 'B');
  g[3][4] = 'P';
  g[3][13] = 'P';
  if (isVault) {
    g[2][8] = 'H';
    g[2][9] = 'H';
  }
  g[15][8] = 'D';
  g[15][9] = 'D';
  return toRows(g);
}

// ---------- 18-City Directory & Metadata ----------

export const CITY_DIRECTORY = [
  { id: 'town', name: 'SUNLEAF METROPOLIS', biome: 'town', region: 'Heartland', spawnX: 41, spawnY: 38, mapX: 0.45, mapY: 0.65, badge: 'solar', starterCity: true, tagline: 'Home of Prof. Alder & Solar Gym' },
  { id: 'harbor', name: 'HARBORPORT METROPOLIS', biome: 'coastal', region: 'West Coast', spawnX: 37, spawnY: 34, mapX: 0.22, mapY: 0.66, badge: null, tagline: 'Bustling oceanic port & lighthouse' },
  { id: 'skycrest', name: 'SKYCREST METROPOLIS', biome: 'royal', region: 'East Crown', spawnX: 41, spawnY: 38, mapX: 0.68, mapY: 0.64, badge: null, tagline: 'Grand Championship Arena city' },
  { id: 'summit', name: 'SUMMIT CREST CITY', biome: 'summit', region: 'Highlands', spawnX: 20, spawnY: 22, mapX: 0.45, mapY: 0.86, badge: 'storm', tagline: 'Alpine ridge & Storm Gym' },
  { id: 'city_meadow', name: 'MEADOWBROOK TOWN', biome: 'meadow', region: 'North Valley', spawnX: 31, spawnY: 28, mapX: 0.45, mapY: 0.46, badge: null, tagline: 'Pastoral gardens & Trainer Academy' },
  { id: 'city_verdant', name: 'VERDANT CANOPY CITY', biome: 'woods', region: 'Emerald Timber', spawnX: 31, spawnY: 28, mapX: 0.45, mapY: 0.3, badge: 'canopy', tagline: 'Eco forest city & Canopy Gym' },
  { id: 'city_whisper', name: 'WHISPERWIND VALLEY', biome: 'sakura', region: 'River Basin', spawnX: 31, spawnY: 28, mapX: 0.3, mapY: 0.45, badge: null, tagline: 'Sakura river groves & Zen Dojo' },
  { id: 'city_frost', name: 'FROSTVEIL CITY', biome: 'snow', region: 'Glacier Peaks', spawnX: 31, spawnY: 28, mapX: 0.45, mapY: 0.14, badge: 'glacier', tagline: 'Snowy peaks, hot springs & Glacier Gym' },
  { id: 'city_starlight', name: 'STARLIGHT OBSERVATORY', biome: 'night', region: 'Indigo Mesa', spawnX: 31, spawnY: 28, mapX: 0.28, mapY: 0.18, badge: null, tagline: 'Meteor observatory & night market' },
  { id: 'city_coral', name: 'CORALBAY HAVEN', biome: 'tropical', region: 'Coral Archipelago', spawnX: 31, spawnY: 28, mapX: 0.12, mapY: 0.52, badge: null, tagline: 'Tropical piers & dive resort' },
  { id: 'city_mirage', name: 'MIRAGE OASIS CITY', biome: 'desert', region: 'Sun Dunes', spawnX: 31, spawnY: 28, mapX: 0.14, mapY: 0.34, badge: null, tagline: 'Golden oasis bazaar & tea house' },
  { id: 'city_volt', name: 'VOLTSPIRE METRO', biome: 'cyber', region: 'Neon Circuit', spawnX: 31, spawnY: 28, mapX: 0.2, mapY: 0.2, badge: 'dynamo', tagline: 'High-tech power hub & Dynamo Gym' },
  { id: 'city_ironclad', name: 'IRONCLAD FOUNDRY', biome: 'industrial', region: 'Steel Yard', spawnX: 31, spawnY: 28, mapX: 0.6, mapY: 0.22, badge: 'steel', tagline: 'Steam foundry & Ironclad Gym' },
  { id: 'city_ember', name: 'EMBERFORGE CITY', biome: 'volcanic', region: 'Caldera Rim', spawnX: 31, spawnY: 28, mapX: 0.72, mapY: 0.46, badge: 'magma', tagline: 'Volcanic smithy & Magma Gym' },
  { id: 'city_obsidian', name: 'OBSIDIAN BASTION', biome: 'canyon', region: 'Crimson Rift', spawnX: 31, spawnY: 28, mapX: 0.84, mapY: 0.32, badge: null, tagline: 'Fortress guarding Syndicate Crimson HQ' },
  { id: 'city_aurelia', name: 'AURELIA CITADELLE', biome: 'royal', region: 'Golden Crown', spawnX: 31, spawnY: 28, mapX: 0.82, mapY: 0.62, badge: null, tagline: 'Marble capital of ancient halls' },
  { id: 'city_zephyr', name: 'ZEPHYRIA SKYPORT', biome: 'sky', region: 'Cloud Cliffs', spawnX: 31, spawnY: 28, mapX: 0.86, mapY: 0.46, badge: 'horizon', tagline: 'Cliffside wind turbines & Horizon Gym' },
  { id: 'city_celestia', name: 'CELESTIA APEX', biome: 'apex', region: 'Astral Summit', spawnX: 31, spawnY: 28, mapX: 0.74, mapY: 0.14, badge: null, tagline: 'Mythic sanctuary at continent peak' },
];

const NEW_CITY_CONFIGS = [
  {
    id: 'city_meadow',
    name: 'MEADOWBROOK TOWN',
    biome: 'meadow',
    exits: { south: 'town', north: 'city_verdant', west: 'city_whisper' },
    gym: null,
    wild: [
      { speciesId: 'sproutling', minLv: 4, maxLv: 7, weight: 28 },
      { speciesId: 'pipwing', minLv: 4, maxLv: 7, weight: 28 },
      { speciesId: 'voltkit', minLv: 5, maxLv: 7, weight: 24 },
      { speciesId: 'luminamoth', minLv: 6, maxLv: 8, weight: 10 },
    ],
    flavor: 'Farmers grow rare berries along Meadowbrook Creek.',
  },
  {
    id: 'city_verdant',
    name: 'VERDANT CANOPY CITY',
    biome: 'woods',
    exits: { south: 'city_meadow', north: 'city_frost' },
    gym: { badgeId: 'canopy', badgeName: 'CANOPY BADGE', leader: 'LEADER SYLVIA', ace: 'luminamoth', type: 'Grass', lv: 11 },
    wild: [
      { speciesId: 'leafmite', minLv: 6, maxLv: 9, weight: 28 },
      { speciesId: 'sproutling', minLv: 6, maxLv: 9, weight: 28 },
      { speciesId: 'luminamoth', minLv: 8, maxLv: 11, weight: 14 },
    ],
    flavor: 'Treehouse bridges link the Canopy Gym & School.',
  },
  {
    id: 'city_whisper',
    name: 'WHISPERWIND VALLEY',
    biome: 'sakura',
    exits: { east: 'city_meadow', north: 'city_starlight' },
    gym: null,
    wild: [
      { speciesId: 'pipwing', minLv: 6, maxLv: 9, weight: 30 },
      { speciesId: 'nibblerat', minLv: 6, maxLv: 9, weight: 26 },
      { speciesId: 'luminamoth', minLv: 7, maxLv: 10, weight: 14 },
    ],
    flavor: 'Sakura petals drift over the river dojo and tea cafe.',
  },
  {
    id: 'city_frost',
    name: 'FROSTVEIL CITY',
    biome: 'snow',
    exits: { south: 'city_verdant', west: 'city_starlight', east: 'city_ironclad' },
    gym: { badgeId: 'glacier', badgeName: 'GLACIER BADGE', leader: 'LEADER BOREAS', ace: 'glacifin', type: 'Water', lv: 12 },
    wild: [
      { speciesId: 'tidefin', minLv: 7, maxLv: 10, weight: 28 },
      { speciesId: 'glacifin', minLv: 8, maxLv: 11, weight: 20 },
      { speciesId: 'pipwing', minLv: 7, maxLv: 10, weight: 24 },
    ],
    flavor: 'Geothermal hot springs keep Frostveil Plaza warm year-round.',
  },
  {
    id: 'city_starlight',
    name: 'STARLIGHT OBSERVATORY',
    biome: 'night',
    exits: { east: 'city_frost', south: 'city_whisper', west: 'city_volt' },
    gym: null,
    wild: [
      { speciesId: 'nibblerat', minLv: 8, maxLv: 11, weight: 26 },
      { speciesId: 'voltkit', minLv: 8, maxLv: 11, weight: 26 },
      { speciesId: 'stormlynx', minLv: 9, maxLv: 12, weight: 14 },
    ],
    flavor: 'Astronomers study meteor shards under indigo starlight.',
  },
  {
    id: 'city_coral',
    name: 'CORALBAY HAVEN',
    biome: 'tropical',
    exits: { east: 'harbor', north: 'city_mirage' },
    gym: null,
    wild: [
      { speciesId: 'tidefin', minLv: 5, maxLv: 8, weight: 34 },
      { speciesId: 'glacifin', minLv: 7, maxLv: 10, weight: 14 },
      { speciesId: 'pipwing', minLv: 5, maxLv: 8, weight: 28 },
    ],
    flavor: 'Wooden boardwalks, coral reefs & seafood stalls.',
  },
  {
    id: 'city_mirage',
    name: 'MIRAGE OASIS CITY',
    biome: 'desert',
    exits: { south: 'city_coral', north: 'city_volt' },
    gym: null,
    wild: [
      { speciesId: 'emberkit', minLv: 7, maxLv: 10, weight: 26 },
      { speciesId: 'nibblerat', minLv: 7, maxLv: 10, weight: 26 },
      { speciesId: 'ignisrex', minLv: 9, maxLv: 12, weight: 12 },
    ],
    flavor: 'A crystal spring feeds the golden desert bazaar.',
  },
  {
    id: 'city_volt',
    name: 'VOLTSPIRE METRO',
    biome: 'cyber',
    exits: { south: 'city_mirage', east: 'city_starlight' },
    gym: { badgeId: 'dynamo', badgeName: 'DYNAMO BADGE', leader: 'LEADER TESLA', ace: 'stormlynx', type: 'Electric', lv: 13 },
    wild: [
      { speciesId: 'voltkit', minLv: 8, maxLv: 11, weight: 36 },
      { speciesId: 'stormlynx', minLv: 9, maxLv: 12, weight: 16 },
      { speciesId: 'nibblerat', minLv: 8, maxLv: 11, weight: 24 },
    ],
    flavor: 'Neon reactors power the city — Syndicate Crimson covets its grid!',
  },
  {
    id: 'city_ironclad',
    name: 'IRONCLAD FOUNDRY',
    biome: 'industrial',
    exits: { west: 'city_frost', east: 'city_obsidian' },
    gym: { badgeId: 'steel', badgeName: 'FORGE BADGE', leader: 'LEADER TITAN', ace: 'ignisrex', type: 'Fire', lv: 13 },
    wild: [
      { speciesId: 'voltkit', minLv: 9, maxLv: 12, weight: 26 },
      { speciesId: 'emberkit', minLv: 9, maxLv: 12, weight: 26 },
      { speciesId: 'ignisrex', minLv: 10, maxLv: 13, weight: 14 },
    ],
    flavor: 'Construction cranes and steam yards forge trainer gear.',
  },
  {
    id: 'city_ember',
    name: 'EMBERFORGE CITY',
    biome: 'volcanic',
    exits: { west: 'city_aurelia', north: 'city_obsidian' },
    gym: { badgeId: 'magma', badgeName: 'MAGMA BADGE', leader: 'LEADER PYRA', ace: 'ignisrex', type: 'Fire', lv: 14 },
    wild: [
      { speciesId: 'emberkit', minLv: 10, maxLv: 13, weight: 34 },
      { speciesId: 'ignisrex', minLv: 11, maxLv: 14, weight: 18 },
      { speciesId: 'nibblerat', minLv: 9, maxLv: 12, weight: 20 },
    ],
    flavor: 'Magma canals illuminate volcanic smithies and the Magma Gym.',
  },
  {
    id: 'city_obsidian',
    name: 'OBSIDIAN BASTION',
    biome: 'canyon',
    exits: { west: 'city_ironclad', south: 'city_ember', north: 'city_celestia', east: 'city_zephyr' },
    gym: null,
    hasHideout: true,
    wild: [
      { speciesId: 'ignisrex', minLv: 11, maxLv: 14, weight: 18 },
      { speciesId: 'stormlynx', minLv: 11, maxLv: 14, weight: 18 },
      { speciesId: 'glacifin', minLv: 11, maxLv: 14, weight: 18 },
    ],
    flavor: 'Rumored secret entrance to Syndicate Crimson Underground HQ!',
  },
  {
    id: 'city_aurelia',
    name: 'AURELIA CITADELLE',
    biome: 'royal',
    exits: { west: 'skycrest', east: 'city_ember', north: 'city_zephyr' },
    gym: null,
    wild: [
      { speciesId: 'pipwing', minLv: 9, maxLv: 12, weight: 26 },
      { speciesId: 'luminamoth', minLv: 10, maxLv: 13, weight: 20 },
      { speciesId: 'glacifin', minLv: 10, maxLv: 13, weight: 16 },
    ],
    flavor: 'Royal plazas, dragon conservatory & grand market promenade.',
  },
  {
    id: 'city_zephyr',
    name: 'ZEPHYRIA SKYPORT',
    biome: 'sky',
    exits: { south: 'city_aurelia', west: 'city_obsidian', north: 'city_celestia' },
    gym: { badgeId: 'horizon', badgeName: 'HORIZON BADGE', leader: 'LEADER SKYE', ace: 'stormlynx', type: 'Electric', lv: 15 },
    wild: [
      { speciesId: 'pipwing', minLv: 10, maxLv: 14, weight: 32 },
      { speciesId: 'stormlynx', minLv: 11, maxLv: 14, weight: 18 },
      { speciesId: 'luminamoth', minLv: 11, maxLv: 14, weight: 18 },
    ],
    flavor: 'Sky-high cliffs, wind mills & Horizon Flight Gym.',
  },
  {
    id: 'city_celestia',
    name: 'CELESTIA APEX',
    biome: 'apex',
    exits: { south: 'city_zephyr', west: 'city_obsidian' },
    gym: null,
    wild: [
      { speciesId: 'ignisrex', minLv: 13, maxLv: 16, weight: 25 },
      { speciesId: 'glacifin', minLv: 13, maxLv: 16, weight: 25 },
      { speciesId: 'stormlynx', minLv: 13, maxLv: 16, weight: 25 },
      { speciesId: 'luminamoth', minLv: 13, maxLv: 16, weight: 25 },
    ],
    flavor: 'Mythic Astral Sanctuary where all 4 Rare Apex guardians roam.',
  },
];

const EXISTING_EXIT_TARGETS = {
  town: { x: 15, y: 1, dir: 'down' },
  harbor: { x: 1, y: 31, dir: 'right' },
  skycrest: { x: 82, y: 35, dir: 'left' },
};

function getCityEntranceCoord(cityId, fromDir) {
  if (EXISTING_EXIT_TARGETS[cityId]) return EXISTING_EXIT_TARGETS[cityId];
  if (fromDir === 'south') return { x: 31, y: 52, dir: 'up' };
  if (fromDir === 'north') return { x: 31, y: 1, dir: 'down' };
  if (fromDir === 'west') return { x: 1, y: 26, dir: 'right' };
  return { x: 62, y: 26, dir: 'left' };
}

function buildGeneratedCityRows(cfg, extraShops = []) {
  const w = 64;
  const h = 54;
  const g = makeGrid(w, h, '.');
  borderGrid(g, 'T');

  const theme = CITY_THEMES[cfg.id] || CITY_THEMES.city_meadow;
  const layout = theme.layoutStyle;

  // Distinct Street Networks by City Theme
  if (layout === 'metro_grid' || layout === 'factory_yard' || layout === 'luxury_promenade') {
    paintRect(g, 8, 13, 48, 2, ',');
    paintRect(g, 8, 39, 48, 2, ',');
    paintRect(g, 10, 13, 2, 28, ',');
    paintRect(g, 52, 13, 2, 28, ',');
    paintRect(g, 31, 13, 2, 28, ',');
    paintRect(g, 10, 26, 44, 2, ',');
    paintRect(g, 18, 14, 2, 26, ','); // Extra avenue
    paintRect(g, 43, 14, 2, 26, ',');
  } else if (layout === 'temple_canal' || layout === 'caldera_ring' || layout === 'tropical_lagoon') {
    paintRect(g, 7, 13, 50, 2, ',');
    paintRect(g, 7, 39, 50, 2, ',');
    paintRect(g, 10, 13, 2, 28, ',');
    paintRect(g, 52, 13, 2, 28, ',');
    paintRect(g, 31, 13, 2, 28, ',');
    paintRect(g, 10, 26, 44, 2, ',');
    // Waterfront / Canal channels along East & South Promenade
    paintRect(g, 56, 7, 5, 16, '~');
    paintRect(g, 56, 30, 5, 15, '~');
    if (layout === 'tropical_lagoon') paintRect(g, 4, 4, 7, 12, '~');
  } else if (layout === 'oasis_bazaar' || layout === 'mountain_switchback' || layout === 'observatory_plaza') {
    paintRect(g, 8, 13, 48, 2, ',');
    paintRect(g, 8, 39, 48, 2, ',');
    paintRect(g, 10, 13, 2, 28, ',');
    paintRect(g, 52, 13, 2, 28, ',');
    paintRect(g, 31, 13, 2, 28, ',');
    paintRect(g, 10, 26, 44, 2, ',');
    // Winding Bazaar / Observatory Diagonal Walkways
    for (let s = 0; s < 8; s += 1) {
      paintRect(g, 20 + s, 21 + Math.floor(s / 2), 2, 2, ',');
    }
  } else {
    // Botanical Rings / Forest Maze / Fortress Keep / Sky Terraces
    paintRect(g, 8, 13, 48, 2, ',');
    paintRect(g, 8, 39, 48, 2, ',');
    paintRect(g, 10, 13, 2, 28, ',');
    paintRect(g, 52, 13, 2, 28, ',');
    paintRect(g, 31, 13, 2, 28, ',');
    paintRect(g, 10, 26, 44, 2, ',');
  }

  // Highway Exits (guaranteed open roads to N/S/E/W)
  if (cfg.exits.north) paintRect(g, 31, 0, 2, 14, ',');
  if (cfg.exits.south) paintRect(g, 31, 40, 2, 14, ',');
  if (cfg.exits.west) paintRect(g, 0, 26, 11, 2, ',');
  if (cfg.exits.east) paintRect(g, 53, 26, 11, 2, ',');

  // Central Plaza & Theme Monument
  paintRect(g, 26, 22, 12, 10, ',');
  paintRect(g, 28, 23, 8, 8, 'f');
  paintRect(g, 29, 24, 6, 6, ',');
  g[26][31] = layout === 'temple_canal' || layout === 'astral_temple' ? 'P' : 'F';
  g[23][28] = 'L';
  g[23][35] = 'L';
  g[30][28] = 'L';
  g[30][35] = 'L';

  // Civic District (NW): Hospital, School, Gym or Research Landmark
  placeBuilding(g, 13, 6, 7, 5, 'C', 16, 'd');
  placeBuilding(g, 22, 6, 7, 5, 'c', 25, 'd');
  paintRect(g, 16, 11, 1, 2, ',');
  paintRect(g, 25, 11, 1, 2, ',');

  if (cfg.gym) {
    placeBuilding(g, 35, 6, 8, 5, 'G', 38, 'd');
  } else {
    placeBuilding(g, 35, 6, 8, 5, 'r', 38, 'd');
  }
  paintRect(g, 38, 11, 1, 2, ',');

  // Primary Shopping Boulevard (SW): Shop #1 + Shop #2 (Themed Categories!)
  placeBuilding(g, 13, 32, 6, 5, 'K', 16, 'd');
  placeBuilding(g, 21, 32, 6, 5, 'c', 24, 'd');
  paintRect(g, 16, 37, 1, 2, ',');
  paintRect(g, 24, 37, 1, 2, ',');

  // Additional Enterable Specialty Shops & Entertainment Hubs along South & Upper East Avenues!
  const bonusSlots = [
    { x: 36, y: 43, doorX: 38, roof: 'K' },
    { x: 45, y: 43, doorX: 47, roof: 'c' },
    { x: 21, y: 43, doorX: 23, roof: 'K' },
  ];
  for (let i = 0; i < extraShops.length; i += 1) {
    const slot = bonusSlots[i];
    if (!slot) break;
    placeBuilding(g, slot.x, slot.y, 6, 5, slot.roof, slot.doorX, 'd');
    paintRect(g, slot.doorX, slot.y - 2, 1, 2, ',');
    paintRect(g, slot.doorX, slot.y + 5, 1, 2, ',');
  }
  // Residential Home #1
  placeBuilding(g, 13, 43, 6, 5, 'h', 15, 'd');
  paintRect(g, 15, 41, 1, 2, ',');
  paintRect(g, 15, 48, 1, 2, ',');
  // Unclaimed bonus slot becomes Residential Home #2
  if (extraShops.length === 0) {
    placeBuilding(g, 36, 43, 6, 5, 'h', 38, 'd');
    paintRect(g, 38, 41, 1, 2, ',');
  }

  // Distinct Environmental Zones (Water features, Wild Tall Grass, Botanical Parks)
  paintRect(g, 45, 6, 9, 5, '~');
  if (layout === 'forest_maze' || layout === 'garden_rings') {
    paintRect(g, 35, 31, 14, 7, 'g');
    paintRect(g, 14, 17, 10, 7, 'g');
    paintRect(g, 4, 16, 4, 10, 'T');
  } else {
    paintRect(g, 36, 31, 13, 7, 'g');
    paintRect(g, 14, 17, 9, 7, 'g');
  }
  paintRect(g, 45, 16, 6, 5, 'f');

  if (cfg.hasHideout) {
    placeBuilding(g, 45, 32, 6, 5, 'G', 47, 'd');
    paintRect(g, 47, 37, 1, 2, ',');
  }

  // Streetlamps & Signs
  for (const [lx, ly] of [[14, 12], [29, 12], [44, 12], [14, 38], [48, 38]]) {
    g[ly][lx] = 'L';
  }
  g[12][15] = 'S';
  g[12][24] = 'S';
  g[12][37] = 'S';
  g[38][15] = 'S';
  g[38][23] = 'S';

  // Ensure key Legendary portals & Dragon Stone pickups sit on walkable tiles across ALL layouts
  for (const [ax, ay] of [[31, 28], [30, 25], [42, 25], [48, 20], [48, 21], [16, 20], [16, 21], [49, 12], [49, 13], [30, 24]]) {
    if (SOLID_CHARS_SET.has(g[ay]?.[ax])) {
      g[ay][ax] = '.';
    }
  }

  return toRows(g);
}

const SOLID_CHARS_SET = new Set([
  'T', '~', '#', 'M', 'B', 'S', 'P', 'L', 'F', 'r', 'h', 'G', 'C', 'K', 'c', 'b', 'w', 'x', '1', '2', '3', 'H',
]);

function makeSpecialtyShopMap(shopMapId, hostCityId, hostCityName, exitX, exitY, catId, priceMult = 1.0) {
  const cat = SHOP_CATEGORIES[catId] || SHOP_CATEGORIES.pokeball_shop;
  return {
    id: shopMapId,
    name: `${hostCityName.split(' ')[0]} ${cat.title}`,
    indoor: true,
    biome: 'shop',
    shopCategory: cat.id,
    width: 14,
    height: 12,
    rows: buildCityShopInterior(cat.group),
    warps: [
      { x: 6, y: 11, toMap: hostCityId, toX: exitX, toY: exitY, dir: 'down' },
      { x: 7, y: 11, toMap: hostCityId, toX: exitX, toY: exitY, dir: 'down' },
    ],
    signs: [
      { x: 9, y: 2, text: [cat.title, cat.greeting] },
      { x: 10, y: 6, text: [`PRICING TIER: ${Math.round(priceMult * 100)}%`, 'Earn Badges to unlock Rare & Master Goods!'] },
    ],
    starters: [],
    npcs: [
      {
        id: `${shopMapId}_clerk`,
        name: cat.clerkName,
        sprite: cat.clerkRole,
        x: 4,
        y: 3,
        dir: 'down',
        onInteract: 'shop',
        shopCategory: cat.id,
        shopInventory: cat.items,
        serviceType: cat.serviceType || null,
        tmCatalog: cat.tmCatalog || null,
        requireBadges: cat.requireBadges || 0,
        priceMult,
      },
    ],
    pickups: [],
    encounters: null,
  };
}

export function registerWorldCitiesAndInteriors(MAPS) {
  // 1. Enrich Starter Mega Cities (Sunleaf, Harborport, Skycrest, Summit) with Specialty Shops + Activity Hosts
  const addNorthGateAndShopsToTown = () => {
    const grid = MAPS.town.rows.map((r) => r.split(''));
    paintRect(grid, 41, 0, 2, 15, ',');
    paintRect(grid, 15, 0, 2, 15, ','); // NW Highway North -> Meadowbrook & 14 North Cities!
    grid[11][9] = 'd'; // Player Manor
    grid[63][22] = 'd'; // Sunleaf School
    grid[63][50] = 'd'; // Bakery enterable door!
    grid[63][60] = 'd'; // Daycare enterable door!
    paintRect(grid, 50, 64, 1, 2, ',');
    paintRect(grid, 60, 64, 1, 2, ',');
    // Tag South-Center residential row as walkable approach
    paintRect(grid, 46, 64, 18, 1, ',');
    MAPS.town.rows = toRows(grid);
    MAPS.town.warps.push(
      { x: 15, y: 0, toMap: 'city_meadow', toX: 31, toY: 52, dir: 'up' },
      { x: 16, y: 0, toMap: 'city_meadow', toX: 32, toY: 52, dir: 'up' },
      { x: 9, y: 11, toMap: 'house_sunleaf_player', toX: 5, toY: 8, dir: 'up' },
      { x: 22, y: 63, toMap: 'school_sunleaf', toX: 6, toY: 10, dir: 'up' },
      { x: 50, y: 63, toMap: 'shop_town_bakery', toX: 6, toY: 10, dir: 'up' },
      { x: 60, y: 63, toMap: 'shop_town_daycare', toX: 6, toY: 10, dir: 'up' },
    );
    MAPS.town.signs.push({ x: 14, y: 13, text: ['NORTH-WEST VALLEY HIGHWAY', 'Walk North (x15) -> Meadowbrook & 14 Northern Cities!'] });
    // Tag existing Sunleaf shops with distinct categories & add Plaza Activity Host
    if (MAPS.shop_mart?.npcs?.[0]) {
      MAPS.shop_mart.shopCategory = 'pokeball_shop';
      MAPS.shop_mart.npcs[0].shopCategory = 'pokeball_shop';
      MAPS.shop_mart.npcs[0].shopInventory = SHOP_CATEGORIES.pokeball_shop.items;
    }
    if (MAPS.shop_gear?.npcs?.[0]) {
      MAPS.shop_gear.shopCategory = 'medicine_shop';
      MAPS.shop_gear.npcs[0].shopCategory = 'medicine_shop';
      MAPS.shop_gear.npcs[0].shopInventory = SHOP_CATEGORIES.medicine_shop.items;
    }
    if (MAPS.cafe_sunleaf?.npcs?.[0]) {
      MAPS.cafe_sunleaf.shopCategory = 'bike_shop';
      MAPS.cafe_sunleaf.npcs[0].onInteract = 'shop';
      MAPS.cafe_sunleaf.npcs[0].shopCategory = 'bike_shop';
      MAPS.cafe_sunleaf.npcs[0].shopInventory = SHOP_CATEGORIES.bike_shop.items;
      MAPS.cafe_sunleaf.npcs[0].name = SHOP_CATEGORIES.bike_shop.clerkName;
    }
    MAPS.shop_town_bakery = makeSpecialtyShopMap('shop_town_bakery', 'town', 'SUNLEAF', 50, 64, 'bakery', 1.0);
    MAPS.shop_town_daycare = makeSpecialtyShopMap('shop_town_daycare', 'town', 'SUNLEAF', 60, 64, 'daycare', 1.0);
    MAPS.town.npcs.push({
      id: 'activity_host_town',
      name: 'FESTIVAL GUIDE PIPPA',
      sprite: 'lass',
      x: 40,
      y: 34,
      dir: 'down',
      onInteract: 'activity_board',
    });
  };
  addNorthGateAndShopsToTown();

  // Harborport Upgrades: Fishing Shop, Restaurant, Ice Cream Shop, Wonder Trading Center + Activity Host
  {
    const g = MAPS.harbor.rows.map((r) => r.split(''));
    paintRect(g, 0, 31, 12, 2, ',');
    g[13][44] = 'd'; // Mariner Bistro -> Seafood Restaurant
    g[25][22] = 'd'; // Coral Cottage -> Frosty Cone Ice Cream
    g[25][46] = 'd'; // Harbor Villa -> Global Wonder Trade Hub
    paintRect(g, 22, 26, 1, 2, ',');
    paintRect(g, 46, 26, 1, 2, ',');
    MAPS.harbor.rows = toRows(g);
    MAPS.harbor.warps.push(
      { x: 0, y: 31, toMap: 'city_coral', toX: 62, toY: 26, dir: 'left' },
      { x: 0, y: 32, toMap: 'city_coral', toX: 62, toY: 27, dir: 'left' },
      { x: 44, y: 13, toMap: 'cafe_harbor', toX: 6, toY: 10, dir: 'up' },
      { x: 22, y: 25, toMap: 'shop_harbor_ice', toX: 6, toY: 10, dir: 'up' },
      { x: 46, y: 25, toMap: 'shop_harbor_trade', toX: 6, toY: 10, dir: 'up' },
    );
    if (MAPS.shop_harbor?.npcs?.[0]) {
      MAPS.shop_harbor.shopCategory = 'fishing_shop';
      MAPS.shop_harbor.npcs[0].shopCategory = 'fishing_shop';
      MAPS.shop_harbor.npcs[0].shopInventory = SHOP_CATEGORIES.fishing_shop.items;
    }
    MAPS.shop_harbor_ice = makeSpecialtyShopMap('shop_harbor_ice', 'harbor', 'HARBORPORT', 22, 26, 'icecream_shop', 0.92);
    MAPS.shop_harbor_trade = makeSpecialtyShopMap('shop_harbor_trade', 'harbor', 'HARBORPORT', 46, 26, 'trading_center', 0.92);
    MAPS.harbor.npcs.push({
      id: 'activity_host_harbor',
      name: 'HARBOR MASTER KAI',
      sprite: 'fisherman',
      x: 36,
      y: 32,
      dir: 'down',
      onInteract: 'activity_board',
    });
  }

  // Skycrest Upgrades: Ultra Ball Armory, Haute Fashion Boutique, Grand Hotel, Battle Arena + Activity Host
  {
    const g = MAPS.skycrest.rows.map((r) => r.split(''));
    paintRect(g, 68, 35, 16, 2, ',');
    g[14][20] = 'd'; // School
    g[48][32] = 'd'; // Haute Fashion Boutique
    g[48][62] = 'd'; // Grand Skycrest Hotel
    g[14][52] = 'd'; // Battle Arena
    MAPS.skycrest.rows = toRows(g);
    MAPS.skycrest.warps.push(
      { x: 83, y: 35, toMap: 'city_aurelia', toX: 1, toY: 26, dir: 'right' },
      { x: 83, y: 36, toMap: 'city_aurelia', toX: 1, toY: 27, dir: 'right' },
      { x: 20, y: 14, toMap: 'school_skycrest', toX: 6, toY: 10, dir: 'up' },
      { x: 32, y: 48, toMap: 'shop_skycrest_fashion', toX: 6, toY: 10, dir: 'up' },
      { x: 62, y: 48, toMap: 'shop_skycrest_hotel', toX: 6, toY: 10, dir: 'up' },
      { x: 52, y: 14, toMap: 'shop_skycrest_arena', toX: 6, toY: 10, dir: 'up' },
    );
    if (MAPS.shop_skycrest?.npcs?.[0]) {
      MAPS.shop_skycrest.shopCategory = 'ultraball_shop';
      MAPS.shop_skycrest.npcs[0].shopCategory = 'ultraball_shop';
      MAPS.shop_skycrest.npcs[0].shopInventory = SHOP_CATEGORIES.ultraball_shop.items;
    }
    MAPS.shop_skycrest_fashion = makeSpecialtyShopMap('shop_skycrest_fashion', 'skycrest', 'SKYCREST', 32, 49, 'fashion_boutique', 1.15);
    MAPS.shop_skycrest_hotel = makeSpecialtyShopMap('shop_skycrest_hotel', 'skycrest', 'SKYCREST', 62, 49, 'hotel', 1.15);
    MAPS.shop_skycrest_arena = makeSpecialtyShopMap('shop_skycrest_arena', 'skycrest', 'SKYCREST', 52, 15, 'battle_arena', 1.15);
    MAPS.skycrest.npcs.push({
      id: 'activity_host_skycrest',
      name: 'GALA HOST SERENA',
      sprite: 'lass',
      x: 40,
      y: 34,
      dir: 'down',
      onInteract: 'activity_board',
    });
  }

  // Summit Outpost Upgrades: Expedition Shop + Combat Gear Shop + Activity Host
  {
    const g = MAPS.summit.rows.map((r) => r.split(''));
    placeBuilding(g, 33, 5, 6, 4, 'K', 35, 'd'); // Expedition Adventure Shop
    paintRect(g, 35, 9, 1, 9, ',');
    MAPS.summit.rows = toRows(g);
    MAPS.summit.warps.push({ x: 35, y: 8, toMap: 'shop_summit_adv', toX: 6, toY: 10, dir: 'up' });
    MAPS.shop_summit_adv = makeSpecialtyShopMap('shop_summit_adv', 'summit', 'SUMMIT CREST', 35, 9, 'adventure_shop', 1.05);
    MAPS.summit.npcs.push({
      id: 'activity_host_summit',
      name: 'RANGER ALPINE',
      sprite: 'trainer',
      x: 20,
      y: 20,
      dir: 'down',
      onInteract: 'activity_board',
    });
  }

  // Starter-town bonus interiors
  MAPS.house_sunleaf_player = {
    id: 'house_sunleaf_player',
    name: "TRAINER'S HOME",
    indoor: true,
    biome: 'lab',
    width: 12,
    height: 10,
    rows: buildHouseInterior(),
    warps: [
      { x: 5, y: 9, toMap: 'town', toX: 9, toY: 12, dir: 'down' },
      { x: 6, y: 9, toMap: 'town', toX: 9, toY: 12, dir: 'down' },
    ],
    signs: [{ x: 6, y: 1, text: ['HOME CONSOLE', 'Save your journey anytime & invite friends!'] }],
    starters: [],
    npcs: [
      { id: 'mom_sunleaf', name: 'MOM', sprite: 'lass', x: 3, y: 5, dir: 'right', onInteract: 'heal' },
    ],
    pickups: [{ id: 'home_candy_gift', x: 8, y: 3, itemId: 'rareCandy', qty: 1, label: '1x RARE CANDY' }],
    encounters: null,
  };

  MAPS.school_sunleaf = {
    id: 'school_sunleaf',
    name: 'SUNLEAF TRAINER SCHOOL',
    indoor: true,
    biome: 'lab',
    width: 14,
    height: 12,
    rows: buildSchoolInterior(),
    warps: [
      { x: 6, y: 11, toMap: 'town', toX: 22, toY: 64, dir: 'down' },
      { x: 7, y: 11, toMap: 'town', toX: 22, toY: 64, dir: 'down' },
    ],
    signs: [{ x: 6, y: 1, text: ['CHALKBOARD TIP', 'Fire > Grass, Water > Fire, Grass > Water, Electric > Water!'] }],
    starters: [],
    npcs: [
      { id: 'teacher_sunleaf', name: 'PROF. MAPLE', sprite: 'professor', x: 6, y: 3, dir: 'down', onInteract: 'school_lesson', schoolCity: 'SUNLEAF' },
      { id: 'student_sunleaf', name: 'STUDENT TONY', sprite: 'trainer', x: 4, y: 6, dir: 'up', dialogue: ['TONY: Class taught us about STAB', 'same-type attack bonuses!'] },
    ],
    pickups: [],
    encounters: null,
  };

  MAPS.cafe_harbor = {
    ...makeSpecialtyShopMap('cafe_harbor', 'harbor', 'MARINER SEA', 44, 14, 'restaurant', 0.92),
  };

  MAPS.school_skycrest = {
    id: 'school_skycrest',
    name: 'SKYCREST BATTLE ACADEMY',
    indoor: true,
    biome: 'lab',
    width: 14,
    height: 12,
    rows: buildSchoolInterior(),
    warps: [
      { x: 6, y: 11, toMap: 'skycrest', toX: 20, toY: 15, dir: 'down' },
      { x: 7, y: 11, toMap: 'skycrest', toX: 20, toY: 15, dir: 'down' },
    ],
    signs: [],
    starters: [],
    npcs: [
      { id: 'teacher_skycrest', name: 'DEAN CORIN', sprite: 'leader', x: 6, y: 3, dir: 'down', onInteract: 'school_lesson', schoolCity: 'SKYCREST' },
    ],
    pickups: [],
    encounters: null,
  };

  // 2. Generate all 14 Full Cities + Distinct Road Layouts + 4-5 Specialty Shops per City!
  for (const cfg of NEW_CITY_CONFIGS) {
    const cid = cfg.id;
    const theme = CITY_THEMES[cid] || CITY_THEMES.city_meadow;
    const lineup = theme.shopLineup || ['pokeball_shop', 'medicine_shop'];
    const shop1Cat = lineup[0] || 'pokeball_shop';
    const shop2Cat = lineup[1] || 'pokemon_cafe';
    const extraLineup = lineup.slice(2); // Up to 3 extra enterable shops in South Commercial!

    const hospId = `hosp_${cid}`;
    const shopId = `shop_${cid}`;
    const shop2Id = `cafe_${cid}`;
    const schoolId = `school_${cid}`;
    const home1Id = `home1_${cid}`;
    const gymId = cfg.gym ? `gym_${cid}` : null;

    const warps = [
      { x: 16, y: 10, toMap: hospId, toX: 6, toY: 10, dir: 'up' },
      { x: 25, y: 10, toMap: schoolId, toX: 6, toY: 10, dir: 'up' },
      { x: 16, y: 36, toMap: shopId, toX: 6, toY: 10, dir: 'up' },
      { x: 24, y: 36, toMap: shop2Id, toX: 6, toY: 10, dir: 'up' },
      { x: 15, y: 47, toMap: home1Id, toX: 5, toY: 8, dir: 'up' },
    ];
    if (gymId) {
      warps.push({ x: 38, y: 10, toMap: gymId, toX: 6, toY: 12, dir: 'up' });
    } else {
      warps.push({ x: 38, y: 10, toMap: schoolId, toX: 6, toY: 10, dir: 'up' });
    }
    if (cfg.hasHideout) {
      warps.push({ x: 47, y: 36, toMap: 'syndicate_hideout', toX: 8, toY: 14, dir: 'up' });
    }

    const bonusDoors = [
      { doorX: 38, doorY: 47, exitY: 48 },
      { doorX: 47, doorY: 47, exitY: 48 },
      { doorX: 23, doorY: 47, exitY: 48 },
    ];
    extraLineup.forEach((catId, idx) => {
      const slot = bonusDoors[idx];
      if (!slot) return;
      const exShopId = `shop_${cid}_ex${idx}`;
      warps.push({ x: slot.doorX, y: slot.doorY, toMap: exShopId, toX: 6, toY: 10, dir: 'up' });
      MAPS[exShopId] = makeSpecialtyShopMap(exShopId, cid, cfg.name, slot.doorX, slot.exitY, catId, theme.priceMult);
    });

    // Highway Edge Warps (N / S / E / W)
    if (cfg.exits.north) {
      const dest = getCityEntranceCoord(cfg.exits.north, 'south');
      warps.push(
        { x: 31, y: 0, toMap: cfg.exits.north, toX: dest.x, toY: dest.y, dir: 'up' },
        { x: 32, y: 0, toMap: cfg.exits.north, toX: dest.x, toY: dest.y, dir: 'up' },
      );
    }
    if (cfg.exits.south) {
      const dest = getCityEntranceCoord(cfg.exits.south, 'north');
      warps.push(
        { x: 31, y: 53, toMap: cfg.exits.south, toX: dest.x, toY: dest.y, dir: 'down' },
        { x: 32, y: 53, toMap: cfg.exits.south, toX: dest.x, toY: dest.y, dir: 'down' },
      );
    }
    if (cfg.exits.west) {
      const dest = getCityEntranceCoord(cfg.exits.west, 'east');
      warps.push(
        { x: 0, y: 26, toMap: cfg.exits.west, toX: dest.x, toY: dest.y, dir: 'left' },
        { x: 0, y: 27, toMap: cfg.exits.west, toX: dest.x, toY: dest.y, dir: 'left' },
      );
    }
    if (cfg.exits.east) {
      const dest = getCityEntranceCoord(cfg.exits.east, 'west');
      warps.push(
        { x: 63, y: 26, toMap: cfg.exits.east, toX: dest.x, toY: dest.y, dir: 'right' },
        { x: 63, y: 27, toMap: cfg.exits.east, toX: dest.x, toY: dest.y, dir: 'right' },
      );
    }

    const cat1 = SHOP_CATEGORIES[shop1Cat];
    const cat2 = SHOP_CATEGORIES[shop2Cat];

    const npcs = [
      {
        id: `guide_${cid}`,
        name: `${cfg.name.split(' ')[0]} MAYOR`,
        sprite: 'professor',
        x: 30,
        y: 25,
        dir: 'down',
        onInteract: 'city_quest',
        cityId: cid,
        cityName: cfg.name,
        dialogue: [`Welcome to ${cfg.name}!`, cfg.flavor],
      },
      {
        id: `activity_host_${cid}`,
        name: 'ACTIVITY DIRECTOR',
        sprite: 'jogger',
        x: 29,
        y: 27,
        dir: 'up',
        onInteract: 'activity_board',
      },
      {
        id: `grunt_${cid}`,
        name: 'CRIMSON OPERATIVE',
        sprite: 'eclipse',
        x: 42,
        y: 25,
        dir: 'left',
        trainer: {
          intro: ['SYNDICATE CRIMSON claims this', `district of ${cfg.name}!`],
          defeatLine: 'GRUNT: Syndicate Crimson will hear of this!',
          afterDialogue: ['Our Commander plans a massive strike at Obsidian Bastion...'],
          rewardMoney: 380,
          rewardItems: { superPotion: 1 },
          storyFlag: `cleared_crimson_${cid}`,
          party: [
            { speciesId: cfg.wild[0]?.speciesId || 'nibblerat', level: Math.max(6, (cfg.wild[0]?.minLv || 6)) },
            { speciesId: 'voltkit', level: Math.max(7, (cfg.wild[0]?.maxLv || 8)) },
          ],
        },
      },
    ];

    MAPS[cid] = {
      id: cid,
      name: cfg.name,
      indoor: false,
      biome: cfg.biome,
      width: 64,
      height: 54,
      rows: buildGeneratedCityRows(cfg, extraLineup),
      warps,
      signs: [
        { x: 15, y: 12, text: [`${cfg.name} HOSPITAL`, '24/7 Care & Medical Staff inside!'] },
        { x: 24, y: 12, text: [`${cfg.name} POKEMON SCHOOL`, 'Attend classes & earn bonus rewards!'] },
        { x: 37, y: 12, text: [cfg.gym ? `${cfg.name} GYM — ${cfg.gym.leader}` : `${cfg.name} RESEARCH HALL`, cfg.flavor] },
        { x: 15, y: 38, text: [cat1.title, cat1.greeting] },
        { x: 23, y: 38, text: [cat2.title, cat2.greeting] },
      ],
      starters: [],
      npcs,
      pickups: [
        { id: `hidden_${cid}_1`, x: 48, y: 18, itemId: 'greatOrb', qty: 2, label: '2x GREAT ORB' },
        { id: `hidden_${cid}_2`, x: 6, y: 45, itemId: 'superPotion', qty: 2, label: '2x SUPER POTION' },
      ],
      encounters: cfg.wild,
    };

    // Interiors for this city
    MAPS[hospId] = {
      id: hospId,
      name: `${cfg.name} HOSPITAL`,
      indoor: true,
      biome: 'hospital',
      width: 14,
      height: 12,
      rows: buildCityHospitalInterior(),
      warps: [
        { x: 6, y: 11, toMap: cid, toX: 16, toY: 11, dir: 'down' },
        { x: 7, y: 11, toMap: cid, toX: 16, toY: 11, dir: 'down' },
      ],
      signs: [],
      starters: [],
      npcs: [
        { id: `${hospId}_nurse`, name: 'NURSE CLAIRE', sprite: 'nurse', x: 6, y: 3, dir: 'down', onInteract: 'heal' },
        { id: `${hospId}_doc`, name: 'DR. REED', sprite: 'doctor', x: 3, y: 5, dir: 'right', dialogue: [`DR. REED: ${cfg.name} Hospital is always open!`, cfg.flavor] },
      ],
      pickups: [],
      encounters: null,
    };

    MAPS[shopId] = makeSpecialtyShopMap(shopId, cid, cfg.name, 16, 37, shop1Cat, theme.priceMult);
    MAPS[shop2Id] = makeSpecialtyShopMap(shop2Id, cid, cfg.name, 24, 37, shop2Cat, theme.priceMult);

    MAPS[schoolId] = {
      id: schoolId,
      name: `${cfg.name} SCHOOL`,
      indoor: true,
      biome: 'lab',
      width: 14,
      height: 12,
      rows: buildSchoolInterior(),
      warps: [
        { x: 6, y: 11, toMap: cid, toX: 25, toY: 11, dir: 'down' },
        { x: 7, y: 11, toMap: cid, toX: 25, toY: 11, dir: 'down' },
      ],
      signs: [],
      starters: [],
      npcs: [
        { id: `${schoolId}_teacher`, name: 'TEACHER ARIA', sprite: 'professor', x: 6, y: 3, dir: 'down', onInteract: 'school_lesson', schoolCity: cfg.name },
        { id: `${schoolId}_stud`, name: 'STUDENT KAI', sprite: 'trainer', x: 4, y: 6, dir: 'up', dialogue: [`KAI: Studying hard at ${cfg.name} School!`, 'Want to hear a quiz? Talk to Teacher Aria!'] },
      ],
      pickups: [],
      encounters: null,
    };

    MAPS[home1Id] = {
      id: home1Id,
      name: `${cfg.name} RESIDENCE`,
      indoor: true,
      biome: 'lab',
      width: 12,
      height: 10,
      rows: buildHouseInterior(),
      warps: [
        { x: 5, y: 9, toMap: cid, toX: 15, toY: 48, dir: 'down' },
        { x: 6, y: 9, toMap: cid, toX: 15, toY: 48, dir: 'down' },
      ],
      signs: [],
      starters: [],
      npcs: [
        { id: `${home1Id}_res`, name: 'RESIDENT NORA', sprite: 'lass', x: 3, y: 5, dir: 'right', dialogue: [`NORA: We love living in ${cfg.name}!`, 'Press V anytime to view city events & contests!'] },
      ],
      pickups: [],
      encounters: null,
    };

    if (gymId) {
      const gCfg = cfg.gym;
      MAPS[gymId] = {
        id: gymId,
        name: `${cfg.name} GYM`,
        indoor: true,
        biome: 'gym1',
        width: 14,
        height: 14,
        rows: buildCityGymInterior(),
        warps: [
          { x: 6, y: 13, toMap: cid, toX: 38, toY: 11, dir: 'down' },
          { x: 7, y: 13, toMap: cid, toX: 38, toY: 11, dir: 'down' },
        ],
        signs: [{ x: 2, y: 11, text: [`${cfg.name} GYM`, `Defeat ${gCfg.leader} for the ${gCfg.badgeName}!`] }],
        starters: [],
        npcs: [
          {
            id: `${gymId}_ace`,
            name: 'GYM ACE',
            sprite: 'trainer',
            x: 8,
            y: 8,
            dir: 'left',
            trainer: {
              intro: [`Prove your strength before facing ${gCfg.leader}!`],
              defeatLine: 'Well fought! Go challenge our Leader!',
              afterDialogue: [`${gCfg.leader} awaits ahead!`],
              rewardMoney: 420,
              rewardItems: { superPotion: 1 },
              party: [{ speciesId: cfg.wild[0]?.speciesId || 'voltkit', level: gCfg.lv - 2 }],
            },
          },
          {
            id: `${gymId}_leader`,
            name: gCfg.leader,
            sprite: 'leader',
            x: 6,
            y: 2,
            dir: 'down',
            trainer: {
              intro: [`I am ${gCfg.leader} of ${cfg.name}!`, `Mastery of ${gCfg.type} awaits!`],
              defeatLine: `Superb! Take the ${gCfg.badgeName}!`,
              afterDialogue: ['Collect all 8 Badges and stop Syndicate Crimson!'],
              badgeId: gCfg.badgeId,
              badgeName: gCfg.badgeName,
              rewardMoney: 1100,
              rewardItems: { hyperPotion: 2, ultraOrb: 2 },
              party: [
                { speciesId: cfg.wild[0]?.speciesId || 'voltkit', level: gCfg.lv - 1 },
                { speciesId: gCfg.ace, level: gCfg.lv },
              ],
            },
          },
        ],
        pickups: [],
        encounters: null,
      };
    }
  }

  // 3. Syndicate Crimson Secret Underground Base & Final Vault
  MAPS.syndicate_hideout = {
    id: 'syndicate_hideout',
    name: 'SYNDICATE CRIMSON HIDEOUT',
    indoor: true,
    biome: 'gym2',
    width: 18,
    height: 16,
    rows: buildSyndicateHideoutInterior(false),
    warps: [
      { x: 8, y: 15, toMap: 'city_obsidian', toX: 47, toY: 37, dir: 'down' },
      { x: 9, y: 15, toMap: 'city_obsidian', toX: 47, toY: 37, dir: 'down' },
      { x: 8, y: 1, toMap: 'syndicate_vault', toX: 8, toY: 14, dir: 'up' },
      { x: 9, y: 1, toMap: 'syndicate_vault', toX: 9, toY: 14, dir: 'up' },
    ],
    signs: [{ x: 1, y: 1, text: ['SYNDICATE CRIMSON TERMINAL', 'Operation: Capture Rare Guardians of all 18 Cities!'] }],
    starters: [],
    npcs: [
      {
        id: 'crimson_commander_vespera',
        name: 'COMMANDER VESPERA',
        sprite: 'eclipse',
        x: 8,
        y: 5,
        dir: 'down',
        trainer: {
          intro: ['VESPERA: How did a kid find', 'Syndicate Crimson Underground HQ?!'],
          defeatLine: 'VESPERA: Impossible! Director Malakor is inside the Vault!',
          afterDialogue: ['The Vault door behind me is unlocked...'],
          rewardMoney: 1400,
          rewardItems: { hyperPotion: 2, ultraOrb: 2 },
          storyFlag: 'crimson_hideout_cleared',
          party: [
            { speciesId: 'stormlynx', level: 13 },
            { speciesId: 'glacifin', level: 14 },
          ],
        },
      },
    ],
    pickups: [{ id: 'hideout_rare_candy', x: 14, y: 10, itemId: 'rareCandy', qty: 2, label: '2x RARE CANDY' }],
    encounters: null,
  };

  MAPS.syndicate_vault = {
    id: 'syndicate_vault',
    name: 'CRIMSON INNER VAULT',
    indoor: true,
    biome: 'gym2',
    width: 18,
    height: 16,
    rows: buildSyndicateHideoutInterior(true),
    warps: [
      { x: 8, y: 15, toMap: 'syndicate_hideout', toX: 8, toY: 2, dir: 'down' },
      { x: 9, y: 15, toMap: 'syndicate_hideout', toX: 9, toY: 2, dir: 'down' },
    ],
    signs: [],
    starters: [],
    npcs: [
      {
        id: 'crimson_director_malakor',
        name: 'DIRECTOR MALAKOR',
        sprite: 'leader',
        x: 8,
        y: 4,
        dir: 'down',
        trainer: {
          intro: [
            'MALAKOR: Welcome to the Vault!',
            'With the Rare Guardians, Syndicate',
            'Crimson shall rule the 18 Cities!',
          ],
          defeatLine: 'MALAKOR: No! Our entire syndicate plan is shattered!',
          afterDialogue: ['You saved all 18 cities from Syndicate Crimson!'],
          rewardMoney: 3000,
          rewardItems: { ultraOrb: 5, rareCandy: 2 },
          storyFlag: 'crimson_syndicate_defeated',
          party: [
            { speciesId: 'glacifin', level: 15 },
            { speciesId: 'stormlynx', level: 15 },
            { speciesId: 'ignisrex', level: 16 },
          ],
        },
      },
    ],
    pickups: [{ id: 'vault_ultra_orb', x: 3, y: 10, itemId: 'ultraOrb', qty: 4, label: '4x ULTRA ORB' }],
    encounters: null,
  };

  upgradeAllPokemonCenters(MAPS);
}

export function buildPokemonCenterLayout() {
  const g = makeGrid(22, 18, '.');
  borderGrid(g, '#');
  paintRect(g, 9, 8, 4, 9, ',');
  paintRect(g, 5, 3, 12, 1, ',');
  paintRect(g, 2, 2, 2, 2, '#');
  paintRect(g, 18, 2, 2, 2, '#');
  g[1][7] = 'B';
  g[1][14] = 'B';
  paintRect(g, 9, 1, 4, 1, 'M');
  g[2][5] = 'M';
  g[2][16] = 'M';
  paintRect(g, 8, 5, 6, 1, '#');
  g[6][8] = '#';
  g[6][13] = '#';
  g[7][8] = '#';
  g[7][9] = '#';
  g[7][10] = 'H';
  g[7][11] = 'H';
  g[7][12] = '#';
  g[7][13] = '#';
  g[7][2] = '#';
  g[8][2] = '#';
  g[11][2] = 'b';
  g[13][2] = 'b';
  g[15][2] = 'b';
  g[6][18] = 'M';
  g[10][19] = '#';
  g[11][19] = '#';
  g[13][19] = '#';
  g[14][19] = '#';
  g[6][1] = 'P';
  g[6][20] = 'P';
  g[15][7] = 'P';
  g[15][14] = 'P';
  g[17][10] = 'D';
  g[17][11] = 'D';
  return toRows(g);
}

export function upgradeAllPokemonCenters(MAPS) {
  const rows = buildPokemonCenterLayout();
  const centerIds = new Set(Object.values(MAPS).filter((m) => m.biome === 'hospital').map((m) => m.id));

  for (const map of Object.values(MAPS)) {
    for (const w of map.warps || []) {
      if (centerIds.has(w.toMap)) {
        w.toX = 10;
        w.toY = 16;
        w.dir = 'up';
      }
    }
  }

  for (const id of centerIds) {
    const m = MAPS[id];
    const oldExit = m.warps[0] || { toMap: 'town', toX: 21, toY: 51, dir: 'down' };
    m.width = 22;
    m.height = 18;
    m.rows = rows;
    m.warps = [
      { x: 10, y: 17, toMap: oldExit.toMap, toX: oldExit.toX, toY: oldExit.toY, dir: 'down' },
      { x: 11, y: 17, toMap: oldExit.toMap, toX: oldExit.toX, toY: oldExit.toY, dir: 'down' },
    ];

    const guestSpots = [
      { x: 16, y: 7, dir: 'right' },
      { x: 16, y: 12, dir: 'left' },
      { x: 6, y: 12, dir: 'right' },
    ];
    let gIdx = 0;
    const upgradedNpcs = [];
    for (const npc of m.npcs || []) {
      if (npc.onInteract === 'heal') {
        upgradedNpcs.push({ ...npc, x: 10, y: 6, dir: 'down' });
      } else {
        const sp = guestSpots[gIdx % guestSpots.length];
        gIdx += 1;
        upgradedNpcs.push({ ...npc, x: sp.x, y: sp.y, dir: sp.dir });
      }
    }
    upgradedNpcs.push({
      id: `${id}_mart_clerk`,
      name: 'CENTER MART',
      sprite: 'shopkeeper',
      x: 3,
      y: 8,
      dir: 'right',
      onInteract: 'shop',
      shopCategory: 'medicine_shop',
      shopInventory: ['potion', 'superPotion', 'hyperPotion', 'orb', 'greatOrb'],
    });
    m.npcs = upgradedNpcs;

    m.signs = [
      { x: 5, y: 2, onInteract: 'pc_storage', text: ['PC STORAGE SYSTEM', 'Opening Pokemon Box & Save Terminal!'] },
      { x: 16, y: 2, onInteract: 'pc_storage', text: ['PC STORAGE SYSTEM', 'Opening Pokemon Box & Save Terminal!'] },
      { x: 18, y: 6, onInteract: 'pc_storage', text: ['RESEARCH PC', 'Opening Pokemon Box & Save Terminal!'] },
      { x: 19, y: 10, onInteract: 'bench_rest', text: ['Warm lounge sofa! Your team rests and restores HP!'] },
      { x: 19, y: 11, onInteract: 'bench_rest', text: ['Warm lounge sofa! Your team rests and restores HP!'] },
      { x: 19, y: 13, onInteract: 'bench_rest', text: ['Comfortable Center bench!'] },
      { x: 19, y: 14, onInteract: 'bench_rest', text: ['Comfortable Center bench!'] },
      { x: 2, y: 11, onInteract: 'bench_rest', text: ['Recovery Bed: Rested & restored HP/PP!'] },
      { x: 2, y: 13, onInteract: 'bench_rest', text: ['Recovery Bed: Rested & restored HP/PP!'] },
      { x: 2, y: 15, onInteract: 'bench_rest', text: ['Recovery Bed: Rested & restored HP/PP!'] },
      { x: 2, y: 3, text: ['2F WIRELESS CLUB STAIRS', 'Invite friends anytime using the Invite button!'] },
      { x: 3, y: 3, text: ['2F WIRELESS CLUB STAIRS', 'Invite friends anytime using the Invite button!'] },
      { x: 18, y: 3, text: ['2F TRADE & BATTLE GALLERY', 'Online trainers gather on Room channels!'] },
      { x: 19, y: 3, text: ['2F TRADE & BATTLE GALLERY', 'Online trainers gather on Room channels!'] },
      { x: 10, y: 7, onInteract: 'nurse_counter', text: [] },
      { x: 11, y: 7, onInteract: 'nurse_counter', text: [] },
    ];
  }
}
