import { registerWorldCitiesAndInteriors } from './worldCities.js';
import { registerLegendaryLocationsAndClues } from './legendarySystem.js';

export const TILE_SIZE = 16;

// Tile legend:
// '.' = grass / floor (walkable)
// ',' = cobblestone road / indoor carpet (walkable)
// 'f' = flower patch (walkable)
// 'g' = tall grass (walkable, wild encounters)
// 'D' = indoor exit mat (walkable, warp)
// 'd' = building door (walkable, warp)
// '_' = one-way south ledge
// 'T' = tree (solid)
// '~' = water (solid)
// '#' = wall (solid)
// 'M' = machine / counter monitor (solid, interactable)
// 'B' = bookshelf / display rack (solid, interactable)
// 'S' = sign (solid, interactable)
// 'P' = pillar / statue (solid, interactable)
// 'L' = streetlamp (solid)
// 'F' = water fountain (solid, interactable)
// 'r' = lab roof (solid)
// 'h' = house roof (solid)
// 'G' = gym/stadium roof (solid)
// 'C' = hospital roof (solid)
// 'K' = shop roof (solid)
// 'c' = hall/cafe/library roof (solid)
// 'b' = hospital bed (solid, interactable)
// 'w' = building wall (solid)
// 'x' = decorative door (solid, interactable)
// '1','2','3' = starter pedestals (solid, interactable)
// 'H' = healing terminal / counter (solid, interactable)

export const SOLID_TILES = new Set([
  'T', '~', '#', 'M', 'B', 'S', 'P', 'L', 'F', 'r', 'h', 'G', 'C', 'K', 'c', 'b', 'w', 'x', '1', '2', '3', 'H',
]);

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

function finalizeRows(grid) {
  return grid.map((r) => r.join(''));
}

function buildLab() {
  const g = makeGrid(14, 12, '.');
  borderGrid(g, '#');
  paintRect(g, 1, 1, 2, 1, 'M');
  paintRect(g, 5, 1, 3, 1, 'B');
  paintRect(g, 11, 1, 2, 1, 'M');
  g[3][9] = '1';
  g[3][10] = '2';
  g[3][11] = '3';
  paintRect(g, 2, 7, 3, 1, 'B');
  paintRect(g, 9, 7, 3, 1, 'B');
  g[11][6] = 'D';
  g[11][7] = 'D';
  return finalizeRows(g);
}

function buildHospital() {
  const g = makeGrid(14, 12, '.');
  borderGrid(g, '#');
  paintRect(g, 5, 1, 4, 2, ',');
  g[2][6] = 'H';
  g[2][7] = 'H';
  paintRect(g, 6, 4, 2, 7, ',');
  g[4][11] = 'b';
  g[6][11] = 'b';
  g[8][11] = 'b';
  paintRect(g, 2, 4, 2, 1, 'B');
  paintRect(g, 2, 8, 2, 1, 'M');
  g[11][6] = 'D';
  g[11][7] = 'D';
  return finalizeRows(g);
}

function buildShop() {
  const g = makeGrid(14, 12, '.');
  borderGrid(g, '#');
  paintRect(g, 2, 2, 3, 1, 'M'); // shop counter
  paintRect(g, 6, 4, 2, 7, ',');
  paintRect(g, 2, 5, 10, 1, ',');
  paintRect(g, 9, 2, 3, 1, 'B');
  paintRect(g, 9, 6, 3, 1, 'B');
  paintRect(g, 2, 7, 3, 1, 'B');
  g[11][6] = 'D';
  g[11][7] = 'D';
  return finalizeRows(g);
}

function buildHall() {
  const g = makeGrid(14, 12, '.');
  borderGrid(g, '#');
  paintRect(g, 6, 2, 2, 9, ',');
  paintRect(g, 2, 2, 3, 1, 'B');
  paintRect(g, 9, 2, 3, 1, 'B');
  paintRect(g, 2, 7, 3, 1, 'B');
  paintRect(g, 9, 7, 3, 1, 'M');
  g[11][6] = 'D';
  g[11][7] = 'D';
  return finalizeRows(g);
}

function buildSunleafCity() {
  const g = makeGrid(84, 72, '.');
  borderGrid(g, 'T');

  // Grand road network
  paintRect(g, 41, 0, 2, 68, ',');   // North-South Grand Ave
  paintRect(g, 0, 35, 84, 2, ',');   // East-West Main Ave
  paintRect(g, 12, 14, 60, 2, ',');  // Upper Boulevard
  paintRect(g, 12, 54, 60, 2, ',');  // Lower Boulevard
  paintRect(g, 15, 14, 2, 42, ',');  // West Ring Road
  paintRect(g, 66, 14, 2, 42, ',');  // East Ring Road

  // Central Fountain Plaza
  paintRect(g, 36, 30, 12, 12, ',');
  paintRect(g, 38, 32, 8, 8, 'f');
  paintRect(g, 39, 33, 6, 6, ',');
  g[35][41] = 'F';
  g[31][37] = 'L';
  g[31][46] = 'L';
  g[40][37] = 'L';
  g[40][46] = 'L';

  // NW Academic & Lab District
  placeBuilding(g, 7, 7, 6, 5, 'h', 9, 'x');    // Player Manor
  placeBuilding(g, 20, 7, 7, 5, 'r', 23, 'd');   // Prof. Alder's Lab
  placeBuilding(g, 30, 7, 6, 5, 'c', 32, 'd');   // Sunleaf Library
  paintRect(g, 9, 12, 1, 2, ',');
  paintRect(g, 23, 12, 1, 2, ',');
  paintRect(g, 32, 12, 1, 2, ',');

  // SW Medical, Gym & Dojo District
  placeBuilding(g, 8, 46, 6, 5, 'c', 10, 'd');   // Battle Dojo
  placeBuilding(g, 18, 46, 7, 5, 'C', 21, 'd');  // Sunleaf Hospital
  placeBuilding(g, 28, 46, 7, 5, 'G', 31, 'd');  // Sunleaf Gym
  paintRect(g, 10, 51, 1, 3, ',');
  paintRect(g, 21, 51, 1, 3, ',');
  paintRect(g, 31, 51, 1, 3, ',');

  // SE Shopping Bazaar (3 Distinct Shops + Houses!)
  placeBuilding(g, 48, 46, 6, 5, 'K', 51, 'd');  // Poké-Mart
  placeBuilding(g, 57, 46, 6, 5, 'K', 60, 'd');  // Battle Gear Shop
  placeBuilding(g, 70, 46, 7, 5, 'c', 73, 'd');  // Sunleaf Cafe
  paintRect(g, 51, 51, 1, 3, ',');
  paintRect(g, 60, 51, 1, 3, ',');
  paintRect(g, 73, 51, 1, 3, ',');
  paintRect(g, 67, 51, 7, 1, ',');

  // Southern Residential Suburbs
  placeBuilding(g, 20, 59, 6, 5, 'h', 22, 'x');
  placeBuilding(g, 30, 59, 6, 5, 'h', 32, 'x');
  placeBuilding(g, 48, 59, 6, 5, 'h', 50, 'x');
  placeBuilding(g, 58, 59, 6, 5, 'h', 60, 'x');
  paintRect(g, 22, 56, 1, 3, ',');
  paintRect(g, 32, 56, 1, 3, ',');
  paintRect(g, 50, 56, 1, 3, ',');
  paintRect(g, 60, 56, 1, 3, ',');

  // NE Botanical City Park & Sanctuary Grass
  paintRect(g, 50, 5, 13, 6, '~');
  paintRect(g, 48, 11, 17, 2, 'f');
  paintRect(g, 49, 19, 14, 9, 'g');
  paintRect(g, 70, 18, 9, 12, 'g');
  placeBuilding(g, 70, 7, 6, 5, 'h', 72, 'x');
  paintRect(g, 72, 12, 1, 2, ',');

  // Streetlamps & Signs
  for (const [lx, ly] of [[18, 13], [38, 13], [62, 13], [18, 53], [62, 53], [14, 34], [69, 34]]) {
    g[ly][lx] = 'L';
  }
  g[13][22] = 'S';
  g[51][20] = 'S';
  g[51][30] = 'S';
  g[51][50] = 'S';
  g[51][59] = 'S';
  g[51][72] = 'S';
  g[33][39] = 'S';

  return finalizeRows(g);
}

function buildHarborCity() {
  const g = makeGrid(76, 64, '.');
  borderGrid(g, 'T');

  // Great Southern Ocean & 3 Piers
  paintRect(g, 1, 47, 74, 16, '~');
  paintRect(g, 14, 46, 4, 14, ',');
  paintRect(g, 36, 46, 4, 15, ',');
  paintRect(g, 58, 46, 4, 14, ',');

  // Harbor Road Grid (East exit -> Azure Lake)
  paintRect(g, 10, 31, 66, 2, ',');
  paintRect(g, 10, 16, 56, 2, ',');
  paintRect(g, 14, 16, 2, 30, ',');
  paintRect(g, 37, 16, 2, 30, ',');
  paintRect(g, 59, 16, 2, 30, ',');

  // Plaza Fountain
  paintRect(g, 34, 28, 8, 8, ',');
  g[31][37] = 'F';
  g[28][35] = 'L';
  g[28][40] = 'L';

  // Harbor Buildings
  placeBuilding(g, 17, 9, 7, 5, 'C', 20, 'd');   // Harborport Hospital
  placeBuilding(g, 29, 9, 6, 5, 'K', 32, 'd');   // Harbor Sea-Gear Shop
  placeBuilding(g, 42, 9, 6, 5, 'h', 44, 'x');   // Mariner Inn
  placeBuilding(g, 54, 9, 7, 5, 'c', 57, 'd');   // Harbor Lighthouse Hall
  for (const dx of [20, 32, 44, 57]) paintRect(g, dx, 14, 1, 2, ',');

  // Waterfront Villas & Parks
  placeBuilding(g, 20, 21, 6, 5, 'h', 22, 'x');
  placeBuilding(g, 44, 21, 6, 5, 'h', 46, 'x');
  placeBuilding(g, 20, 36, 6, 5, 'h', 22, 'x');
  paintRect(g, 44, 36, 12, 8, 'g');
  paintRect(g, 4, 20, 8, 8, 'g');
  paintRect(g, 64, 20, 8, 7, 'f');

  g[15][19] = 'S';
  g[15][31] = 'S';
  g[15][56] = 'S';
  g[45][35] = 'S';
  return finalizeRows(g);
}

function buildSkycrestCity() {
  const g = makeGrid(84, 72, '.');
  borderGrid(g, 'T');

  // Road Grid (West exit -> Emerald Woods)
  paintRect(g, 0, 35, 74, 2, ',');
  paintRect(g, 14, 18, 56, 2, ',');
  paintRect(g, 14, 52, 56, 2, ',');
  paintRect(g, 16, 18, 2, 36, ',');
  paintRect(g, 41, 16, 2, 40, ',');
  paintRect(g, 66, 18, 2, 36, ',');

  // Grand Championship Fountain Plaza
  paintRect(g, 36, 30, 12, 12, ',');
  g[35][41] = 'F';
  g[31][37] = 'L';
  g[31][46] = 'L';

  // Grand Tournament Stadium (top-center!)
  placeBuilding(g, 36, 7, 12, 7, 'G', 41, 'd');
  paintRect(g, 41, 14, 2, 3, ',');

  // City Buildings & Shops
  placeBuilding(g, 18, 44, 7, 5, 'C', 21, 'd');  // Skycrest Hospital
  placeBuilding(g, 48, 44, 7, 5, 'K', 51, 'd');  // Champion Ultra Mart
  placeBuilding(g, 60, 10, 7, 5, 'c', 63, 'd');  // Elite Guild Hall
  placeBuilding(g, 18, 10, 6, 5, 'h', 20, 'x');
  placeBuilding(g, 26, 10, 6, 5, 'h', 28, 'x');
  placeBuilding(g, 50, 10, 6, 5, 'h', 52, 'x');
  placeBuilding(g, 30, 44, 6, 5, 'h', 32, 'x');
  placeBuilding(g, 60, 44, 6, 5, 'h', 62, 'x');
  for (const [dx, dy, len] of [[21, 49, 3], [51, 49, 3], [32, 49, 3], [62, 49, 3], [63, 15, 3], [20, 15, 3], [28, 15, 3], [52, 15, 3]]) {
    paintRect(g, dx, dy, 1, len, ',');
  }

  // Royal Gardens & Wild Sanctuary
  paintRect(g, 22, 23, 12, 6, 'f');
  paintRect(g, 50, 23, 12, 6, '~');
  paintRect(g, 20, 58, 16, 9, 'g');
  paintRect(g, 48, 58, 16, 9, 'g');

  g[16][40] = 'S';
  g[50][20] = 'S';
  g[50][50] = 'S';
  g[16][62] = 'S';
  return finalizeRows(g);
}

function buildGym() {
  const g = makeGrid(14, 14, '.');
  borderGrid(g, '#');
  paintRect(g, 6, 2, 2, 11, ',');
  for (const py of [2, 5, 8, 11]) {
    g[py][2] = 'P';
    g[py][11] = 'P';
  }
  g[13][6] = 'D';
  g[13][7] = 'D';
  return finalizeRows(g);
}

function buildTournament() {
  const g = makeGrid(16, 16, '.');
  borderGrid(g, '#');
  paintRect(g, 6, 2, 4, 13, ',');
  paintRect(g, 4, 4, 8, 5, ',');
  for (const py of [2, 5, 8, 11, 13]) {
    g[py][2] = 'P';
    g[py][13] = 'P';
  }
  g[2][7] = 'H';
  g[2][8] = 'H';
  g[15][7] = 'D';
  g[15][8] = 'D';
  return finalizeRows(g);
}

function buildRoute1() {
  const g = makeGrid(44, 52, '.');
  borderGrid(g, 'T');

  paintRect(g, 21, 0, 2, 52, ',');
  paintRect(g, 10, 16, 12, 2, ',');
  paintRect(g, 22, 32, 12, 2, ',');

  paintRect(g, 4, 4, 14, 7, 'g');
  paintRect(g, 26, 4, 14, 7, 'g');
  paintRect(g, 4, 20, 14, 7, 'g');
  paintRect(g, 26, 20, 14, 7, 'g');
  paintRect(g, 4, 36, 14, 8, 'g');
  paintRect(g, 26, 36, 14, 8, 'g');

  paintRect(g, 4, 13, 16, 1, '_');
  paintRect(g, 24, 29, 16, 1, '_');
  paintRect(g, 4, 46, 16, 1, '_');

  paintRect(g, 16, 28, 3, 3, 'f');
  paintRect(g, 25, 13, 3, 3, 'f');
  g[47][20] = 'S';
  g[12][20] = 'S';
  return finalizeRows(g);
}

function buildWoods() {
  const g = makeGrid(46, 42, '.');
  borderGrid(g, 'T');
  paintRect(g, 0, 18, 46, 2, ',');
  paintRect(g, 21, 7, 2, 28, ',');
  paintRect(g, 8, 7, 30, 2, ',');
  paintRect(g, 8, 33, 30, 2, ',');

  paintRect(g, 6, 10, 6, 6, 'T');
  paintRect(g, 6, 24, 6, 6, 'T');
  paintRect(g, 34, 10, 6, 6, 'T');
  paintRect(g, 34, 24, 6, 6, 'T');

  paintRect(g, 14, 10, 6, 6, 'g');
  paintRect(g, 26, 10, 6, 6, 'g');
  paintRect(g, 14, 24, 6, 6, 'g');
  paintRect(g, 26, 24, 6, 6, 'g');
  paintRect(g, 36, 17, 6, 6, 'f');

  g[17][19] = 'S';
  g[17][42] = 'S';
  return finalizeRows(g);
}

function buildLake() {
  const g = makeGrid(46, 42, '.');
  borderGrid(g, 'T');
  paintRect(g, 0, 18, 46, 2, ',');

  paintRect(g, 6, 6, 26, 11, '~');
  paintRect(g, 6, 21, 26, 13, '~');
  paintRect(g, 15, 18, 18, 2, ',');
  paintRect(g, 13, 13, 8, 12, '.'); // grand central island
  paintRect(g, 14, 14, 6, 10, 'g');

  paintRect(g, 35, 6, 8, 9, 'g');
  paintRect(g, 35, 24, 8, 10, 'g');
  paintRect(g, 3, 35, 12, 4, 'g');

  g[17][34] = 'S';
  g[17][3] = 'S';
  return finalizeRows(g);
}

function buildSummit() {
  const g = makeGrid(42, 36, '.');
  borderGrid(g, 'T');
  paintRect(g, 20, 18, 2, 18, ',');
  paintRect(g, 8, 18, 24, 2, ',');

  placeBuilding(g, 24, 5, 7, 5, 'G', 27, 'd'); // Summit Gym
  paintRect(g, 27, 10, 1, 8, ',');

  g[16][9] = 'H';
  paintRect(g, 4, 6, 7, 6, '~');
  paintRect(g, 5, 23, 12, 8, 'g');
  paintRect(g, 25, 23, 12, 8, 'g');
  paintRect(g, 14, 6, 8, 8, 'g');
  g[17][24] = 'S';
  return finalizeRows(g);
}

export const MAPS = {
  lab: {
    id: 'lab',
    name: "PROF. ALDER'S LAB",
    indoor: true,
    biome: 'lab',
    width: 14,
    height: 12,
    rows: buildLab(),
    warps: [
      { x: 6, y: 11, toMap: 'town', toX: 23, toY: 12, dir: 'down', requireStarter: true },
      { x: 7, y: 11, toMap: 'town', toX: 23, toY: 12, dir: 'down', requireStarter: true },
    ],
    signs: [
      { x: 1, y: 1, text: ['3D Habitat Terminal tracking', 'Rare creatures across 3 Cities!'] },
      { x: 2, y: 1, text: ['3D Habitat Terminal tracking', 'Rare creatures across 3 Cities!'] },
      { x: 5, y: 1, text: ['Field journals on Ignisrex,', 'Glacifin, Stormlynx & Luminamoth!'] },
      { x: 6, y: 1, text: ['Field journals on Ignisrex,', 'Glacifin, Stormlynx & Luminamoth!'] },
      { x: 7, y: 1, text: ['Field journals on Ignisrex,', 'Glacifin, Stormlynx & Luminamoth!'] },
      { x: 11, y: 1, text: ['Healing synthesizer.', 'Walk out to explore Sunleaf City!'] },
      { x: 12, y: 1, text: ['Healing synthesizer.', 'Walk out to explore Sunleaf City!'] },
    ],
    starters: [
      { x: 9, y: 3, speciesId: 'emberkit', label: 'Fire-type EMBERKIT' },
      { x: 10, y: 3, speciesId: 'tidefin', label: 'Water-type TIDEFIN' },
      { x: 11, y: 3, speciesId: 'sproutling', label: 'Grass-type SPROUTLING' },
    ],
    npcs: [
      { id: 'prof_alder', name: 'PROF. ALDER', sprite: 'professor', x: 6, y: 3, dir: 'down', onInteract: 'professor' },
    ],
    pickups: [],
    encounters: null,
  },

  hospital1: {
    id: 'hospital1',
    name: 'SUNLEAF HOSPITAL',
    indoor: true,
    biome: 'hospital',
    width: 14,
    height: 12,
    rows: buildHospital(),
    warps: [
      { x: 6, y: 11, toMap: 'town', toX: 21, toY: 51, dir: 'down' },
      { x: 7, y: 11, toMap: 'town', toX: 21, toY: 51, dir: 'down' },
    ],
    signs: [
      { x: 11, y: 4, text: ['Clean hospital recovery bed.'] },
      { x: 11, y: 6, text: ['Clean hospital recovery bed.'] },
      { x: 11, y: 8, text: ['Clean hospital recovery bed.'] },
      { x: 2, y: 4, text: ['Medical Guide: Hospitals restore 100% HP & PP!'] },
    ],
    starters: [],
    npcs: [
      { id: 'hosp1_nurse', name: 'NURSE MAYA', sprite: 'nurse', x: 6, y: 3, dir: 'down', onInteract: 'heal' },
      { id: 'hosp1_doc', name: 'DR. ELI', sprite: 'doctor', x: 4, y: 6, dir: 'right', onInteract: 'hospital_quest' },
    ],
    pickups: [],
    encounters: null,
  },

  hospital2: {
    id: 'hospital2',
    name: 'HARBORPORT HOSPITAL',
    indoor: true,
    biome: 'hospital',
    width: 14,
    height: 12,
    rows: buildHospital(),
    warps: [
      { x: 6, y: 11, toMap: 'harbor', toX: 20, toY: 14, dir: 'down' },
      { x: 7, y: 11, toMap: 'harbor', toX: 20, toY: 14, dir: 'down' },
    ],
    signs: [{ x: 11, y: 4, text: ['Harborport sea-breeze recovery bed.'] }],
    starters: [],
    npcs: [
      { id: 'hosp2_nurse', name: 'NURSE CLAIRE', sprite: 'nurse', x: 6, y: 3, dir: 'down', onInteract: 'heal' },
      {
        id: 'hosp2_patient',
        name: 'SAILOR BEN',
        sprite: 'trainer',
        x: 9,
        y: 7,
        dir: 'left',
        dialogue: ['My Tidefin recovered in no time!'],
      },
    ],
    pickups: [],
    encounters: null,
  },

  hospital3: {
    id: 'hospital3',
    name: 'SKYCREST HOSPITAL',
    indoor: true,
    biome: 'hospital',
    width: 14,
    height: 12,
    rows: buildHospital(),
    warps: [
      { x: 6, y: 11, toMap: 'skycrest', toX: 21, toY: 49, dir: 'down' },
      { x: 7, y: 11, toMap: 'skycrest', toX: 21, toY: 49, dir: 'down' },
    ],
    signs: [{ x: 11, y: 4, text: ['Tournament competitors rest here!'] }],
    starters: [],
    npcs: [
      { id: 'hosp3_nurse', name: 'NURSE JOYA', sprite: 'nurse', x: 6, y: 3, dir: 'down', onInteract: 'heal' },
      {
        id: 'hosp3_vet',
        name: 'PRO TRAINER REX',
        sprite: 'trainer',
        x: 4,
        y: 7,
        dir: 'right',
        dialogue: ['Stock up at Champion Ultra Mart before the Tournament!'],
      },
    ],
    pickups: [],
    encounters: null,
  },

  shop_mart: {
    id: 'shop_mart',
    name: 'SUNLEAF POKE-MART',
    indoor: true,
    biome: 'shop',
    width: 14,
    height: 12,
    rows: buildShop(),
    warps: [
      { x: 6, y: 11, toMap: 'town', toX: 51, toY: 51, dir: 'down' },
      { x: 7, y: 11, toMap: 'town', toX: 51, toY: 51, dir: 'down' },
    ],
    signs: [
      { x: 9, y: 2, text: ['Fresh Potions & Capture Orbs on sale!'] },
      { x: 2, y: 7, text: ['Tip: Weaken wild foes before throwing Orbs!'] },
    ],
    starters: [],
    npcs: [
      {
        id: 'mart_clerk',
        name: 'CLERK SAMMY',
        sprite: 'shopkeeper',
        x: 3,
        y: 3,
        dir: 'down',
        onInteract: 'shop',
        shopInventory: ['potion', 'superPotion', 'orb', 'greatOrb'],
      },
    ],
    pickups: [],
    encounters: null,
  },

  shop_gear: {
    id: 'shop_gear',
    name: 'BATTLE GEAR & RARE SHOP',
    indoor: true,
    biome: 'shop',
    width: 14,
    height: 12,
    rows: buildShop(),
    warps: [
      { x: 6, y: 11, toMap: 'town', toX: 60, toY: 51, dir: 'down' },
      { x: 7, y: 11, toMap: 'town', toX: 60, toY: 51, dir: 'down' },
    ],
    signs: [{ x: 9, y: 2, text: ['Ultra Orbs & Rare Candy sold here!'] }],
    starters: [],
    npcs: [
      {
        id: 'gear_clerk',
        name: 'MERCHANT VERA',
        sprite: 'shopkeeper',
        x: 3,
        y: 3,
        dir: 'down',
        onInteract: 'shop',
        shopInventory: ['superPotion', 'hyperPotion', 'greatOrb', 'ultraOrb', 'rareCandy'],
      },
    ],
    pickups: [],
    encounters: null,
  },

  shop_harbor: {
    id: 'shop_harbor',
    name: 'HARBOR SEA-GEAR SHOP',
    indoor: true,
    biome: 'shop',
    width: 14,
    height: 12,
    rows: buildShop(),
    warps: [
      { x: 6, y: 11, toMap: 'harbor', toX: 32, toY: 14, dir: 'down' },
      { x: 7, y: 11, toMap: 'harbor', toX: 32, toY: 14, dir: 'down' },
    ],
    signs: [{ x: 9, y: 2, text: ['Best Great & Ultra Orbs for Azure Lake!'] }],
    starters: [],
    npcs: [
      {
        id: 'harbor_clerk',
        name: 'SAILOR MERCHANT',
        sprite: 'shopkeeper',
        x: 3,
        y: 3,
        dir: 'down',
        onInteract: 'shop',
        shopInventory: ['superPotion', 'hyperPotion', 'orb', 'greatOrb', 'ultraOrb'],
      },
    ],
    pickups: [],
    encounters: null,
  },

  shop_skycrest: {
    id: 'shop_skycrest',
    name: 'CHAMPION ULTRA MART',
    indoor: true,
    biome: 'shop',
    width: 14,
    height: 12,
    rows: buildShop(),
    warps: [
      { x: 6, y: 11, toMap: 'skycrest', toX: 51, toY: 49, dir: 'down' },
      { x: 7, y: 11, toMap: 'skycrest', toX: 51, toY: 49, dir: 'down' },
    ],
    signs: [{ x: 9, y: 2, text: ['Championship supplies & Rare Candies!'] }],
    starters: [],
    npcs: [
      {
        id: 'skycrest_clerk',
        name: 'ELITE CLERK',
        sprite: 'shopkeeper',
        x: 3,
        y: 3,
        dir: 'down',
        onInteract: 'shop',
        shopInventory: ['hyperPotion', 'greatOrb', 'ultraOrb', 'rareCandy'],
      },
    ],
    pickups: [],
    encounters: null,
  },

  library_sunleaf: {
    id: 'library_sunleaf',
    name: 'SUNLEAF GRAND LIBRARY',
    indoor: true,
    biome: 'lab',
    width: 14,
    height: 12,
    rows: buildHall(),
    warps: [
      { x: 6, y: 11, toMap: 'town', toX: 32, toY: 12, dir: 'down' },
      { x: 7, y: 11, toMap: 'town', toX: 32, toY: 12, dir: 'down' },
    ],
    signs: [
      { x: 2, y: 2, text: ['Legend Vol. 1: IGNISREX roosts', 'high on Summit Outpost peaks!'] },
      { x: 9, y: 2, text: ['Legend Vol. 2: GLACIFIN guards', 'the island of Azure Lake!'] },
      { x: 2, y: 7, text: ['Legend Vol. 3: LUMINAMOTH glows', 'deep inside Emerald Woods!'] },
      { x: 9, y: 7, text: ['Legend Vol. 4: STORMLYNX races', 'along Grand Route 1!'] },
    ],
    starters: [],
    npcs: [
      {
        id: 'librarian_ora',
        name: 'SCHOLAR ORA',
        sprite: 'professor',
        x: 7,
        y: 4,
        dir: 'down',
        dialogue: [
          'Check the 4 bookshelves for',
          'exact locations of all 4 Rare',
          'monsters in the region!',
        ],
      },
    ],
    pickups: [{ id: 'lib_candy', x: 11, y: 5, itemId: 'rareCandy', qty: 1, label: '1x RARE CANDY' }],
    encounters: null,
  },

  dojo_sunleaf: {
    id: 'dojo_sunleaf',
    name: 'SUNLEAF BATTLE DOJO',
    indoor: true,
    biome: 'gym1',
    width: 14,
    height: 12,
    rows: buildHall(),
    warps: [
      { x: 6, y: 11, toMap: 'town', toX: 10, toY: 51, dir: 'down' },
      { x: 7, y: 11, toMap: 'town', toX: 10, toY: 51, dir: 'down' },
    ],
    signs: [{ x: 2, y: 2, text: ['DOJO TRAINING: Earn prize money', 'for Shops & Great Orbs!'] }],
    starters: [],
    npcs: [
      {
        id: 'dojo_ken',
        name: 'MASTER KEN',
        sprite: 'leader',
        x: 6,
        y: 4,
        dir: 'down',
        trainer: {
          intro: ['Welcome to the Battle Dojo!', 'Test your skills for prize cash!'],
          defeatLine: 'Well trained! Visit the Shops east!',
          afterDialogue: ['Spend your prize money at Poké-Mart & Gear Shop!'],
          rewardMoney: 500,
          rewardItems: { superPotion: 2 },
          party: [
            { speciesId: 'nibblerat', level: 6 },
            { speciesId: 'sproutling', level: 7 },
          ],
        },
      },
    ],
    pickups: [],
    encounters: null,
  },

  cafe_sunleaf: {
    id: 'cafe_sunleaf',
    name: 'SUNLEAF CAFE & LOUNGE',
    indoor: true,
    biome: 'lab',
    width: 14,
    height: 12,
    rows: buildHall(),
    warps: [
      { x: 6, y: 11, toMap: 'town', toX: 73, toY: 51, dir: 'down' },
      { x: 7, y: 11, toMap: 'town', toX: 73, toY: 51, dir: 'down' },
    ],
    signs: [{ x: 9, y: 7, text: ['Menu: Berry Mocha & Rare Candy!'] }],
    starters: [],
    npcs: [
      {
        id: 'cafe_barista',
        name: 'BARISTA LUNA',
        sprite: 'lass',
        x: 5,
        y: 4,
        dir: 'down',
        dialogue: [
          'Trainers from Harborport and',
          'Skycrest stop by here!',
          'Try Ultra Orbs on Rare foes!',
        ],
      },
    ],
    pickups: [],
    encounters: null,
  },

  lighthouse: {
    id: 'lighthouse',
    name: 'HARBOR LIGHTHOUSE',
    indoor: true,
    biome: 'lab',
    width: 14,
    height: 12,
    rows: buildHall(),
    warps: [
      { x: 6, y: 11, toMap: 'harbor', toX: 57, toY: 14, dir: 'down' },
      { x: 7, y: 11, toMap: 'harbor', toX: 57, toY: 14, dir: 'down' },
    ],
    signs: [{ x: 9, y: 7, text: ['Beacon light guiding ships across Azure Sea!'] }],
    starters: [],
    npcs: [
      {
        id: 'lighthouse_keeper',
        name: 'KEEPER MARCUS',
        sprite: 'professor',
        x: 6,
        y: 4,
        dir: 'down',
        dialogue: [
          'From the top of this lighthouse',
          'you can spot Glacifin shimmering',
          'over Azure Lake!',
        ],
      },
    ],
    pickups: [{ id: 'light_ultra_orb', x: 10, y: 5, itemId: 'ultraOrb', qty: 2, label: '2x ULTRA ORB' }],
    encounters: null,
  },

  guild_skycrest: {
    id: 'guild_skycrest',
    name: 'ELITE TRAINER GUILD',
    indoor: true,
    biome: 'gym2',
    width: 14,
    height: 12,
    rows: buildHall(),
    warps: [
      { x: 6, y: 11, toMap: 'skycrest', toX: 63, toY: 15, dir: 'down' },
      { x: 7, y: 11, toMap: 'skycrest', toX: 63, toY: 15, dir: 'down' },
    ],
    signs: [{ x: 2, y: 2, text: ['Guild Records: Only Champions defeat Orion!'] }],
    starters: [],
    npcs: [
      {
        id: 'guild_ace',
        name: 'GUILD MASTER SOL',
        sprite: 'leader',
        x: 6,
        y: 4,
        dir: 'down',
        trainer: {
          intro: ['Show the Guild your Tournament readiness!'],
          defeatLine: 'Magnificent! You are ready for Orion!',
          afterDialogue: ['Head into Champion Stadium now!'],
          rewardMoney: 800,
          rewardItems: { ultraOrb: 2, hyperPotion: 2 },
          party: [
            { speciesId: 'stormlynx', level: 10 },
            { speciesId: 'ignisrex', level: 10 },
          ],
        },
      },
    ],
    pickups: [],
    encounters: null,
  },

  town: {
    id: 'town',
    name: 'SUNLEAF METROPOLIS',
    indoor: false,
    biome: 'town',
    width: 84,
    height: 72,
    rows: buildSunleafCity(),
    warps: [
      { x: 23, y: 11, toMap: 'lab', toX: 6, toY: 10, dir: 'up' },
      { x: 32, y: 11, toMap: 'library_sunleaf', toX: 6, toY: 10, dir: 'up' },
      { x: 10, y: 50, toMap: 'dojo_sunleaf', toX: 6, toY: 10, dir: 'up' },
      { x: 21, y: 50, toMap: 'hospital1', toX: 6, toY: 10, dir: 'up' },
      { x: 31, y: 50, toMap: 'gym1', toX: 6, toY: 12, dir: 'up' },
      { x: 51, y: 50, toMap: 'shop_mart', toX: 6, toY: 10, dir: 'up' },
      { x: 60, y: 50, toMap: 'shop_gear', toX: 6, toY: 10, dir: 'up' },
      { x: 73, y: 50, toMap: 'cafe_sunleaf', toX: 6, toY: 10, dir: 'up' },
      { x: 41, y: 0, toMap: 'route1', toX: 21, toY: 50, dir: 'up' },
      { x: 42, y: 0, toMap: 'route1', toX: 22, toY: 50, dir: 'up' },
      { x: 0, y: 35, toMap: 'lake', toX: 44, toY: 18, dir: 'left' },
      { x: 0, y: 36, toMap: 'lake', toX: 44, toY: 19, dir: 'left' },
      { x: 83, y: 35, toMap: 'woods', toX: 1, toY: 18, dir: 'right' },
      { x: 83, y: 36, toMap: 'woods', toX: 1, toY: 19, dir: 'right' },
    ],
    signs: [
      { x: 22, y: 13, text: ["PROF. ALDER'S 3D LAB", 'Next door east: Sunleaf Grand Library!'] },
      { x: 20, y: 51, text: ['SUNLEAF HOSPITAL (24/7)', 'Walk inside to heal & meet Dr. Eli!'] },
      { x: 30, y: 51, text: ['SUNLEAF GYM — LEADER ARIA', 'Earn the SOLAR BADGE!'] },
      { x: 50, y: 51, text: ['SUNLEAF POKE-MART', 'Potions, Super Potions, & Great Orbs!'] },
      { x: 59, y: 51, text: ['BATTLE GEAR & RARE SHOP', 'Hyper Potions, Ultra Orbs & Rare Candy!'] },
      { x: 72, y: 51, text: ['SUNLEAF CAFE & LOUNGE', 'Relax & chat with travelers!'] },
      { x: 39, y: 33, text: ['SUNLEAF CENTRAL PLAZA', 'North: Route 1 | West: Lake | East: Woods'] },
    ],
    starters: [],
    npcs: [
      {
        id: 'town_girl',
        name: 'GUIDE CLARA',
        sprite: 'lass',
        x: 43,
        y: 34,
        dir: 'down',
        dialogue: [
          'Welcome to Sunleaf Metropolis!',
          'Explore the Library, Dojo, 3 Shops,',
          'Hospital, Gym, and NE Botanical Park!',
          'Check the mini-map in the corner!',
        ],
      },
      {
        id: 'town_park_trainer',
        name: 'SCOUT EVAN',
        sprite: 'trainer',
        x: 54,
        y: 17,
        dir: 'down',
        trainer: {
          intro: ['I guard the Botanical Park grass!', 'Ready for a city battle?'],
          defeatLine: 'Great strategy!',
          afterDialogue: ['Try catching Voltkit in the park grass!'],
          rewardMoney: 300,
          rewardItems: { greatOrb: 1 },
          party: [
            { speciesId: 'pipwing', level: 4 },
            { speciesId: 'voltkit', level: 5 },
          ],
        },
      },
    ],
    pickups: [
      { id: 'town_gift_orb', x: 75, y: 20, itemId: 'greatOrb', qty: 2, label: '2x GREAT ORB' },
      { id: 'town_park_pot', x: 55, y: 26, itemId: 'superPotion', qty: 2, label: '2x SUPER POTION' },
      { id: 'town_suburb_orb', x: 37, y: 61, itemId: 'orb', qty: 4, label: '4x CAPTURE ORB' },
      { id: 'town_west_pot', x: 5, y: 26, itemId: 'potion', qty: 3, label: '3x POTION' },
    ],
    encounters: [
      { speciesId: 'pipwing', minLv: 3, maxLv: 5, weight: 32 },
      { speciesId: 'nibblerat', minLv: 3, maxLv: 5, weight: 28 },
      { speciesId: 'leafmite', minLv: 3, maxLv: 5, weight: 25 },
      { speciesId: 'voltkit', minLv: 4, maxLv: 6, weight: 15 },
    ],
  },

  harbor: {
    id: 'harbor',
    name: 'HARBORPORT METROPOLIS',
    indoor: false,
    biome: 'lake',
    width: 76,
    height: 64,
    rows: buildHarborCity(),
    warps: [
      { x: 75, y: 31, toMap: 'lake', toX: 1, toY: 18, dir: 'right' },
      { x: 75, y: 32, toMap: 'lake', toX: 1, toY: 19, dir: 'right' },
      { x: 20, y: 13, toMap: 'hospital2', toX: 6, toY: 10, dir: 'up' },
      { x: 32, y: 13, toMap: 'shop_harbor', toX: 6, toY: 10, dir: 'up' },
      { x: 57, y: 13, toMap: 'lighthouse', toX: 6, toY: 10, dir: 'up' },
    ],
    signs: [
      { x: 19, y: 15, text: ['HARBORPORT HOSPITAL', 'Walk inside for free healing!'] },
      { x: 31, y: 15, text: ['HARBOR SEA-GEAR SHOP', 'Ultra Orbs & Hyper Potions inside!'] },
      { x: 56, y: 15, text: ['HARBOR LIGHTHOUSE', 'Discover sea legends inside!'] },
      { x: 35, y: 45, text: ['HARBORPORT PIERS — South Docks'] },
    ],
    starters: [],
    npcs: [
      { id: 'harbor_marina', name: 'CAPTAIN MARINA', sprite: 'leader', x: 38, y: 56, dir: 'up', onInteract: 'story_marina' },
      {
        id: 'harbor_zane',
        name: 'RIVAL ZANE',
        sprite: 'trainer',
        x: 38,
        y: 31,
        dir: 'right',
        trainer: {
          intro: ["ZANE: Harborport is massive!", "Let's battle before Skycrest!"],
          defeatLine: 'Whoa! You really leveled up!',
          afterDialogue: ['ZANE: Meet me at Skycrest Stadium!'],
          storyFlag: 'rival_harbor_beaten',
          rewardMoney: 550,
          rewardItems: { superPotion: 2, greatOrb: 2 },
          party: [
            { speciesId: 'pipwing', level: 7 },
            { speciesId: 'glacifin', level: 8 },
          ],
        },
      },
    ],
    pickups: [
      { id: 'harbor_pier_pot', x: 15, y: 57, itemId: 'hyperPotion', qty: 2, label: '2x HYPER POTION' },
      { id: 'harbor_grass_orb', x: 59, y: 57, itemId: 'ultraOrb', qty: 2, label: '2x ULTRA ORB' },
    ],
    encounters: [
      { speciesId: 'tidefin', minLv: 6, maxLv: 8, weight: 30 },
      { speciesId: 'pipwing', minLv: 5, maxLv: 8, weight: 28 },
      { speciesId: 'voltkit', minLv: 6, maxLv: 8, weight: 28 },
      { speciesId: 'glacifin', minLv: 7, maxLv: 9, weight: 14 },
    ],
  },

  skycrest: {
    id: 'skycrest',
    name: 'SKYCREST METROPOLIS',
    indoor: false,
    biome: 'town',
    width: 84,
    height: 72,
    rows: buildSkycrestCity(),
    warps: [
      { x: 0, y: 35, toMap: 'woods', toX: 44, toY: 18, dir: 'left' },
      { x: 0, y: 36, toMap: 'woods', toX: 44, toY: 19, dir: 'left' },
      { x: 21, y: 48, toMap: 'hospital3', toX: 6, toY: 10, dir: 'up' },
      { x: 51, y: 48, toMap: 'shop_skycrest', toX: 6, toY: 10, dir: 'up' },
      { x: 63, y: 14, toMap: 'guild_skycrest', toX: 6, toY: 10, dir: 'up' },
      { x: 41, y: 13, toMap: 'tournament', toX: 7, toY: 14, dir: 'up' },
    ],
    signs: [
      { x: 40, y: 16, text: ['SKYCREST CHAMPION STADIUM', 'Win the 3-Round Grand Tournament!'] },
      { x: 20, y: 50, text: ['SKYCREST HOSPITAL'] },
      { x: 50, y: 50, text: ['CHAMPION ULTRA MART', 'Rare Candy & Ultra Orbs sold inside!'] },
      { x: 62, y: 16, text: ['ELITE TRAINER GUILD HALL'] },
    ],
    starters: [],
    npcs: [
      {
        id: 'skycrest_fan',
        name: 'CHAMPION FAN',
        sprite: 'lass',
        x: 43,
        y: 28,
        dir: 'down',
        dialogue: [
          'Skycrest Metropolis is huge!',
          'Visit Champion Ultra Mart for',
          'Rare Candies before facing Orion!',
        ],
      },
    ],
    pickups: [
      { id: 'skycrest_gift_orb', x: 72, y: 48, itemId: 'ultraOrb', qty: 3, label: '3x ULTRA ORB' },
      { id: 'skycrest_park_candy', x: 28, y: 62, itemId: 'rareCandy', qty: 1, label: '1x RARE CANDY' },
    ],
    encounters: [
      { speciesId: 'voltkit', minLv: 7, maxLv: 10, weight: 30 },
      { speciesId: 'pipwing', minLv: 7, maxLv: 10, weight: 25 },
      { speciesId: 'nibblerat', minLv: 7, maxLv: 10, weight: 25 },
      { speciesId: 'stormlynx', minLv: 8, maxLv: 10, weight: 10 },
      { speciesId: 'luminamoth', minLv: 8, maxLv: 10, weight: 10 },
    ],
  },

  tournament: {
    id: 'tournament',
    name: 'CHAMPION STADIUM',
    indoor: true,
    biome: 'gym2',
    width: 16,
    height: 16,
    rows: buildTournament(),
    warps: [
      { x: 7, y: 15, toMap: 'skycrest', toX: 41, toY: 14, dir: 'down' },
      { x: 8, y: 15, toMap: 'skycrest', toX: 41, toY: 14, dir: 'down' },
    ],
    signs: [
      { x: 2, y: 11, text: ['TOURNAMENT HALL OF FAME', '3 Rounds: Zane -> Lyra -> Champion Orion'] },
      { x: 13, y: 11, text: ['Team heals automatically between rounds!'] },
    ],
    starters: [],
    npcs: [
      { id: 'tourney_host', name: 'DIRECTOR VAUGHN', sprite: 'professor', x: 7, y: 5, dir: 'down', onInteract: 'tournament_start' },
      { id: 'tourney_nurse', name: 'STADIUM MEDIC', sprite: 'nurse', x: 4, y: 10, dir: 'right', onInteract: 'heal' },
    ],
    pickups: [],
    encounters: null,
  },

  gym1: {
    id: 'gym1',
    name: 'SUNLEAF GYM',
    indoor: true,
    biome: 'gym1',
    width: 14,
    height: 14,
    rows: buildGym(),
    warps: [
      { x: 6, y: 13, toMap: 'town', toX: 31, toY: 51, dir: 'down' },
      { x: 7, y: 13, toMap: 'town', toX: 31, toY: 51, dir: 'down' },
    ],
    signs: [
      { x: 2, y: 11, text: ['SUNLEAF GYM STATUE', 'Leader ARIA specializes in Fire & Volt!'] },
      { x: 11, y: 11, text: ['SUNLEAF GYM STATUE', 'Defeat ARIA for the SOLAR BADGE!'] },
    ],
    starters: [],
    npcs: [
      {
        id: 'gym1_kai',
        name: 'JUNIOR KAI',
        sprite: 'trainer',
        x: 5,
        y: 8,
        dir: 'right',
        trainer: {
          intro: ['Welcome to Sunleaf Gym!', 'Let us see your 3D battle spirit!'],
          defeatLine: 'Nice moves! Leader Aria is ahead!',
          afterDialogue: ['Leader Aria awaits at the throne!'],
          rewardMoney: 220,
          rewardItems: { potion: 1 },
          party: [
            { speciesId: 'pipwing', level: 6 },
            { speciesId: 'emberkit', level: 7 },
          ],
        },
      },
      {
        id: 'leader_aria',
        name: 'LEADER ARIA',
        sprite: 'leader',
        x: 6,
        y: 2,
        dir: 'down',
        trainer: {
          intro: ["I'm ARIA, Sunleaf Gym Leader!", 'Show me your bond!'],
          defeatLine: 'Brilliant! You earned the SOLAR BADGE!',
          afterDialogue: ['Take on Summit Gym far to the north!'],
          badgeId: 'solar',
          badgeName: 'SOLAR BADGE',
          rewardMoney: 600,
          rewardItems: { superPotion: 3, greatOrb: 3 },
          party: [
            { speciesId: 'emberkit', level: 8 },
            { speciesId: 'voltkit', level: 9 },
          ],
        },
      },
    ],
    pickups: [],
    encounters: null,
  },

  route1: {
    id: 'route1',
    name: 'GRAND ROUTE 1',
    indoor: false,
    biome: 'route1',
    width: 44,
    height: 52,
    rows: buildRoute1(),
    warps: [
      { x: 21, y: 51, toMap: 'town', toX: 41, toY: 1, dir: 'down' },
      { x: 22, y: 51, toMap: 'town', toX: 42, toY: 1, dir: 'down' },
      { x: 21, y: 0, toMap: 'summit', toX: 20, toY: 34, dir: 'up' },
      { x: 22, y: 0, toMap: 'summit', toX: 21, toY: 34, dir: 'up' },
    ],
    signs: [
      { x: 20, y: 47, text: ['GRAND ROUTE 1 — NORTH TO SUMMIT PEAK', 'Look out for Rare STORMLYNX!'] },
      { x: 20, y: 12, text: ['SUMMIT OUTPOST JUST AHEAD!'] },
    ],
    starters: [],
    npcs: [
      {
        id: 'trainer_leo',
        name: 'SCOUT LEO',
        sprite: 'trainer',
        x: 21,
        y: 34,
        dir: 'down',
        trainer: {
          intro: ['Hey! Our eyes met!', 'Let us have a Trainer battle!'],
          defeatLine: 'Whoa! Your partner is strong!',
          afterDialogue: ['Keep heading north — rarer monsters await!'],
          rewardMoney: 250,
          rewardItems: { potion: 2, orb: 3 },
          party: [
            { speciesId: 'nibblerat', level: 4 },
            { speciesId: 'voltkit', level: 5 },
          ],
        },
      },
      {
        id: 'route_kira',
        name: 'RANGER KIRA',
        sprite: 'lass',
        x: 22,
        y: 17,
        dir: 'left',
        trainer: {
          intro: ['I patrol Grand Route 1!', 'Can your team handle my speed?'],
          defeatLine: 'Fast and sharp! Well fought!',
          afterDialogue: ['Sometimes a golden Stormlynx dashes through here!'],
          rewardMoney: 340,
          rewardItems: { greatOrb: 2 },
          party: [
            { speciesId: 'pipwing', level: 6 },
            { speciesId: 'stormlynx', level: 7 },
          ],
        },
      },
    ],
    pickups: [
      { id: 'route1_orb_cache', x: 8, y: 31, itemId: 'orb', qty: 4, label: '4x CAPTURE ORB' },
      { id: 'route1_potion_cache', x: 35, y: 17, itemId: 'superPotion', qty: 2, label: '2x SUPER POTION' },
      { id: 'route1_north_orb', x: 36, y: 3, itemId: 'greatOrb', qty: 3, label: '3x GREAT ORB' },
    ],
    encounters: [
      { speciesId: 'pipwing', minLv: 3, maxLv: 6, weight: 28 },
      { speciesId: 'nibblerat', minLv: 3, maxLv: 6, weight: 26 },
      { speciesId: 'leafmite', minLv: 3, maxLv: 6, weight: 24 },
      { speciesId: 'voltkit', minLv: 4, maxLv: 7, weight: 15 },
      { speciesId: 'stormlynx', minLv: 6, maxLv: 8, weight: 7 },
    ],
  },

  woods: {
    id: 'woods',
    name: 'EMERALD WOODS',
    indoor: false,
    biome: 'woods',
    width: 46,
    height: 42,
    rows: buildWoods(),
    warps: [
      { x: 0, y: 18, toMap: 'town', toX: 82, toY: 35, dir: 'left' },
      { x: 0, y: 19, toMap: 'town', toX: 82, toY: 36, dir: 'left' },
      { x: 45, y: 18, toMap: 'skycrest', toX: 1, toY: 35, dir: 'right' },
      { x: 45, y: 19, toMap: 'skycrest', toX: 1, toY: 36, dir: 'right' },
    ],
    signs: [
      { x: 19, y: 17, text: ['EMERALD WOODS:', 'Rare LUMINAMOTH dwells here!'] },
      { x: 42, y: 17, text: ['EAST EXIT -> SKYCREST METROPOLIS'] },
    ],
    starters: [],
    npcs: [
      {
        id: 'woods_sam',
        name: 'CATCHER SAM',
        sprite: 'trainer',
        x: 22,
        y: 25,
        dir: 'left',
        trainer: {
          intro: ['My forest bugs are unstoppable!', 'Battle me!'],
          defeatLine: 'My bugs got squashed!',
          afterDialogue: ['Try catching Luminamoth in the east clearing!'],
          rewardMoney: 280,
          rewardItems: { greatOrb: 2 },
          party: [
            { speciesId: 'leafmite', level: 5 },
            { speciesId: 'sproutling', level: 6 },
          ],
        },
      },
      {
        id: 'eclipse_nyx',
        name: 'ECLIPSE NYX',
        sprite: 'eclipse',
        x: 36,
        y: 19,
        dir: 'left',
        trainer: {
          intro: ['NYX: Team Eclipse claims these', 'woods and its Rare Luminamoth!'],
          defeatLine: 'Tch! Team Eclipse retreats for now!',
          afterDialogue: ['NYX: Skycrest Metropolis is straight east!'],
          storyFlag: 'eclipse_woods_cleared',
          rewardMoney: 550,
          rewardItems: { ultraOrb: 2, superPotion: 2 },
          party: [
            { speciesId: 'nibblerat', level: 7 },
            { speciesId: 'luminamoth', level: 8 },
          ],
        },
      },
    ],
    pickups: [
      { id: 'woods_potion_1', x: 38, y: 20, itemId: 'superPotion', qty: 3, label: '3x SUPER POTION' },
      { id: 'woods_orb_1', x: 39, y: 5, itemId: 'greatOrb', qty: 4, label: '4x GREAT ORB' },
    ],
    encounters: [
      { speciesId: 'leafmite', minLv: 4, maxLv: 7, weight: 32 },
      { speciesId: 'pipwing', minLv: 4, maxLv: 7, weight: 25 },
      { speciesId: 'sproutling', minLv: 5, maxLv: 7, weight: 20 },
      { speciesId: 'voltkit', minLv: 5, maxLv: 7, weight: 13 },
      { speciesId: 'luminamoth', minLv: 6, maxLv: 9, weight: 10 },
    ],
  },

  lake: {
    id: 'lake',
    name: 'AZURE LAKE',
    indoor: false,
    biome: 'lake',
    width: 46,
    height: 42,
    rows: buildLake(),
    warps: [
      { x: 45, y: 18, toMap: 'town', toX: 1, toY: 35, dir: 'right' },
      { x: 45, y: 19, toMap: 'town', toX: 1, toY: 36, dir: 'right' },
      { x: 0, y: 18, toMap: 'harbor', toX: 74, toY: 31, dir: 'left' },
      { x: 0, y: 19, toMap: 'harbor', toX: 74, toY: 32, dir: 'left' },
    ],
    signs: [
      { x: 34, y: 17, text: ['AZURE LAKE:', 'Cross the bridge to Island Grass for Rare GLACIFIN!'] },
      { x: 3, y: 17, text: ['WEST EXIT -> HARBORPORT METROPOLIS'] },
    ],
    starters: [],
    npcs: [
      {
        id: 'lake_cole',
        name: 'ANGLER COLE',
        sprite: 'trainer',
        x: 30,
        y: 18,
        dir: 'right',
        trainer: {
          intro: ['No crossing my bridge without a battle!'],
          defeatLine: 'Splashdown! Go right across!',
          afterDialogue: ['The island grass hides rare Glacifin!'],
          rewardMoney: 320,
          rewardItems: { greatOrb: 2, superPotion: 2 },
          party: [
            { speciesId: 'tidefin', level: 6 },
            { speciesId: 'glacifin', level: 7 },
          ],
        },
      },
      {
        id: 'eclipse_drake',
        name: 'ECLIPSE DRAKE',
        sprite: 'eclipse',
        x: 10,
        y: 18,
        dir: 'right',
        trainer: {
          intro: ['DRAKE: Team Eclipse is draining', 'Azure Lake to trap Glacifin!'],
          defeatLine: 'No way! You foiled our lake raid!',
          afterDialogue: ['DRAKE: The lake is peaceful again...'],
          storyFlag: 'eclipse_lake_cleared',
          rewardMoney: 550,
          rewardItems: { ultraOrb: 2, superPotion: 2 },
          party: [
            { speciesId: 'voltkit', level: 7 },
            { speciesId: 'glacifin', level: 8 },
          ],
        },
      },
    ],
    pickups: [
      { id: 'lake_island_orb', x: 16, y: 24, itemId: 'greatOrb', qty: 4, label: '4x GREAT ORB' },
      { id: 'lake_shore_pot', x: 6, y: 36, itemId: 'superPotion', qty: 3, label: '3x SUPER POTION' },
    ],
    encounters: [
      { speciesId: 'tidefin', minLv: 5, maxLv: 8, weight: 28 },
      { speciesId: 'pipwing', minLv: 4, maxLv: 7, weight: 26 },
      { speciesId: 'nibblerat', minLv: 4, maxLv: 7, weight: 22 },
      { speciesId: 'voltkit', minLv: 5, maxLv: 8, weight: 14 },
      { speciesId: 'glacifin', minLv: 7, maxLv: 9, weight: 10 },
    ],
  },

  summit: {
    id: 'summit',
    name: 'SUMMIT OUTPOST',
    indoor: false,
    biome: 'summit',
    width: 42,
    height: 36,
    rows: buildSummit(),
    warps: [
      { x: 20, y: 35, toMap: 'route1', toX: 21, toY: 1, dir: 'down' },
      { x: 21, y: 35, toMap: 'route1', toX: 22, toY: 1, dir: 'down' },
      { x: 27, y: 9, toMap: 'gym2', toX: 6, toY: 12, dir: 'up' },
    ],
    signs: [{ x: 24, y: 17, text: ['SUMMIT GYM — LEADER VEX', 'Earn the STORM BADGE!'] }],
    starters: [],
    npcs: [{ id: 'summit_healer', name: 'NURSE ELENA', sprite: 'nurse', x: 10, y: 16, dir: 'down', onInteract: 'heal' }],
    pickups: [{ id: 'summit_orb_cache', x: 35, y: 15, itemId: 'ultraOrb', qty: 3, label: '3x ULTRA ORB' }],
    encounters: [
      { speciesId: 'voltkit', minLv: 7, maxLv: 10, weight: 26 },
      { speciesId: 'pipwing', minLv: 7, maxLv: 10, weight: 20 },
      { speciesId: 'nibblerat', minLv: 7, maxLv: 10, weight: 20 },
      { speciesId: 'leafmite', minLv: 7, maxLv: 9, weight: 18 },
      { speciesId: 'ignisrex', minLv: 8, maxLv: 11, weight: 9 },
      { speciesId: 'stormlynx', minLv: 8, maxLv: 11, weight: 7 },
    ],
  },

  gym2: {
    id: 'gym2',
    name: 'SUMMIT GYM',
    indoor: true,
    biome: 'gym2',
    width: 14,
    height: 14,
    rows: buildGym(),
    warps: [
      { x: 6, y: 13, toMap: 'summit', toX: 27, toY: 10, dir: 'down' },
      { x: 7, y: 13, toMap: 'summit', toX: 27, toY: 10, dir: 'down' },
    ],
    signs: [
      { x: 2, y: 11, text: ['SUMMIT GYM STATUE', 'Leader VEX commands Storm & Dragon power!'] },
      { x: 11, y: 11, text: ['SUMMIT GYM STATUE', 'Rare monsters shine brightest here!'] },
    ],
    starters: [],
    npcs: [
      {
        id: 'gym2_mira',
        name: 'ACE MIRA',
        sprite: 'lass',
        x: 8,
        y: 8,
        dir: 'left',
        trainer: {
          intro: ['Summit Gym is elite!', 'Show me your badges!'],
          defeatLine: 'Amazing! Leader Vex is right ahead!',
          afterDialogue: ['Leader Vex even has a Rare Ignisrex!'],
          rewardMoney: 420,
          rewardItems: { superPotion: 2 },
          party: [
            { speciesId: 'glacifin', level: 9 },
            { speciesId: 'luminamoth', level: 10 },
          ],
        },
      },
      {
        id: 'leader_vex',
        name: 'LEADER VEX',
        sprite: 'leader',
        x: 6,
        y: 2,
        dir: 'down',
        trainer: {
          intro: ["I'm VEX, Summit Gym Leader!", 'Feel the fury of my Rare team!'],
          defeatLine: 'Incredible! Take the STORM BADGE!',
          afterDialogue: ['Head to Skycrest Metropolis for the Grand Tournament!'],
          badgeId: 'storm',
          badgeName: 'STORM BADGE',
          rewardMoney: 1200,
          rewardItems: { hyperPotion: 3, ultraOrb: 3 },
          party: [
            { speciesId: 'stormlynx', level: 10 },
            { speciesId: 'glacifin', level: 11 },
            { speciesId: 'ignisrex', level: 12 },
          ],
        },
      },
    ],
    pickups: [],
    encounters: null,
  },
};

registerWorldCitiesAndInteriors(MAPS);
registerLegendaryLocationsAndClues(MAPS);
