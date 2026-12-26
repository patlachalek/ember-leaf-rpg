// 16 Exclusive Legendary, Mythical, Very Rare, and Rare Species.
// These species NEVER appear in ordinary wild encounters — only inside their
// dedicated secret 3D locations after solving puzzles & questlines.

function makeEmblemSprite24(patternSeed = 'phoenix') {
  // Generates a crisp 24x24 symmetric sprite silhouette using palette indices '0'..'7'
  const grid = Array.from({ length: 24 }, () => Array(24).fill('0'));
  const putSym = (x, y, ch) => {
    if (y >= 0 && y < 24 && x >= 0 && x < 24) {
      grid[y][x] = ch;
      grid[y][23 - x] = ch;
    }
  };

  // Crown / Horns top (rows 2..5)
  for (let x = 7; x <= 11; x += 1) putSym(x, 3, '5');
  putSym(6, 2, '5');
  putSym(8, 2, '6');

  // Head + Glowing Eyes (rows 4..10)
  for (let y = 4; y <= 10; y += 1) {
    const w = y < 6 ? 8 : 7;
    for (let x = w; x <= 11; x += 1) {
      putSym(x, y, x === w || y === 4 ? '1' : y === 5 ? '4' : '3');
    }
  }
  putSym(9, 7, '7');
  putSym(10, 7, '1');

  // Wings / Aura (rows 7..17, wide silhouette)
  const wingSpread = patternSeed === 'winged' || patternSeed === 'phoenix' || patternSeed === 'dragon';
  for (let y = 8; y <= 16; y += 1) {
    const startX = wingSpread ? Math.max(2, Math.abs(y - 12) + 2) : 6;
    for (let x = startX; x <= 11; x += 1) {
      const ch = x === startX ? '1' : x < 7 ? (y % 2 === 0 ? '5' : '4') : y > 13 ? '2' : '3';
      putSym(x, y, ch);
    }
  }

  // Lower body & Clawed Feet (rows 17..21)
  for (let y = 17; y <= 20; y += 1) {
    for (let x = 8; x <= 11; x += 1) {
      putSym(x, y, x === 8 || y === 20 ? '1' : '2');
    }
  }
  putSym(7, 21, '6');
  putSym(8, 21, '5');
  return grid.map((r) => r.join(''));
}

export const LEGENDARY_SPECIES = {
  solarioth: {
    id: 'solarioth',
    name: 'SOLARIOTH',
    type: 'Fire',
    rarity: 'LEGENDARY',
    exclusive: true,
    ability: 'Solar Core (+20% Fire DMG)',
    baseHp: 96,
    baseAtk: 108,
    baseDef: 88,
    baseSpd: 94,
    catchRate: 22,
    baseXp: 240,
    learnset: [
      { level: 1, move: 'flameBurst' },
      { level: 5, move: 'infernoRush' },
      { level: 10, move: 'solarFlare' },
    ],
    palette: { 1: '#1a0b06', 2: '#b45309', 3: '#f59e0b', 4: '#fde047', 5: '#ef4444', 6: '#ffffff', 7: '#38bdf8' },
    sprite: makeEmblemSprite24('winged'),
  },
  dragovorn: {
    id: 'dragovorn',
    name: 'DRAGOVORN',
    type: 'Fire',
    rarity: 'LEGENDARY',
    exclusive: true,
    ability: 'Dragon Scale (-15% DMG taken)',
    baseHp: 104,
    baseAtk: 112,
    baseDef: 98,
    baseSpd: 88,
    catchRate: 20,
    baseXp: 255,
    learnset: [
      { level: 1, move: 'fireFang' },
      { level: 6, move: 'crushClaw' },
      { level: 10, move: 'dragonBlaze' },
    ],
    palette: { 1: '#140808', 2: '#7f1d1d', 3: '#dc2626', 4: '#f97316', 5: '#facc15', 6: '#fef08a', 7: '#ffffff' },
    sprite: makeEmblemSprite24('dragon'),
  },
  crystalis: {
    id: 'crystalis',
    name: 'CRYSTALIS',
    type: 'Water',
    rarity: 'LEGENDARY',
    exclusive: true,
    ability: 'Frost Prism (High Defense)',
    baseHp: 100,
    baseAtk: 92,
    baseDef: 112,
    baseSpd: 86,
    catchRate: 22,
    baseXp: 245,
    learnset: [
      { level: 1, move: 'bubblePulse' },
      { level: 6, move: 'tidalWave' },
      { level: 10, move: 'frostSurge' },
    ],
    palette: { 1: '#0c1a2e', 2: '#0284c7', 3: '#38bdf8', 4: '#bae6fd', 5: '#e0f2fe', 6: '#a5f3fc', 7: '#ffffff' },
    sprite: makeEmblemSprite24('winged'),
  },
  phantasmor: {
    id: 'phantasmor',
    name: 'PHANTASMOR',
    type: 'Electric',
    rarity: 'VERY_RARE',
    exclusive: true,
    ability: 'Night Specter (Night Surge)',
    baseHp: 82,
    baseAtk: 96,
    baseDef: 76,
    baseSpd: 108,
    catchRate: 30,
    baseXp: 195,
    learnset: [
      { level: 1, move: 'shockWave' },
      { level: 5, move: 'electroBall' },
      { level: 9, move: 'thunderClaw' },
    ],
    palette: { 1: '#0f0720', 2: '#4c1d95', 3: '#7c3aed', 4: '#c4b5fd', 5: '#f43f5e', 6: '#fde047', 7: '#ffffff' },
    sprite: makeEmblemSprite24('winged'),
  },
  sylvanark: {
    id: 'sylvanark',
    name: 'SYLVANARK',
    type: 'Grass',
    rarity: 'LEGENDARY',
    exclusive: true,
    ability: 'Verdant Aura (Nature Power)',
    baseHp: 106,
    baseAtk: 95,
    baseDef: 102,
    baseSpd: 89,
    catchRate: 22,
    baseXp: 245,
    learnset: [
      { level: 1, move: 'razorLeaf' },
      { level: 6, move: 'leafBlade' },
      { level: 10, move: 'solarBeam' },
    ],
    palette: { 1: '#071c12', 2: '#15803d', 3: '#22c55e', 4: '#86efac', 5: '#facc15', 6: '#f472b6', 7: '#ffffff' },
    sprite: makeEmblemSprite24('body'),
  },
  pyroclasm: {
    id: 'pyroclasm',
    name: 'PYROCLASM',
    type: 'Fire',
    rarity: 'VERY_RARE',
    exclusive: true,
    ability: 'Magma Armor',
    baseHp: 90,
    baseAtk: 98,
    baseDef: 94,
    baseSpd: 72,
    catchRate: 28,
    baseXp: 200,
    learnset: [
      { level: 1, move: 'flameWheel' },
      { level: 5, move: 'flameBurst' },
      { level: 9, move: 'infernoRush' },
    ],
    palette: { 1: '#180c08', 2: '#9a3412', 3: '#ea580c', 4: '#fb923c', 5: '#fef08a', 6: '#ef4444', 7: '#ffffff' },
    sprite: makeEmblemSprite24('body'),
  },
  abyssalis: {
    id: 'abyssalis',
    name: 'ABYSSALIS',
    type: 'Water',
    rarity: 'MYTHICAL',
    exclusive: true,
    ability: 'Deep Pressure (Supreme Tide)',
    baseHp: 118,
    baseAtk: 115,
    baseDef: 110,
    baseSpd: 105,
    catchRate: 16,
    baseXp: 310,
    learnset: [
      { level: 1, move: 'tidalWave' },
      { level: 6, move: 'frostSurge' },
      { level: 10, move: 'hydroCannon' },
    ],
    palette: { 1: '#050d1e', 2: '#1e3a8a', 3: '#0284c7', 4: '#67e8f9', 5: '#facc15', 6: '#f8fafc', 7: '#38bdf8' },
    sprite: makeEmblemSprite24('dragon'),
  },
  mechavolt: {
    id: 'mechavolt',
    name: 'MECHAVOLT',
    type: 'Electric',
    rarity: 'MYTHICAL',
    exclusive: true,
    ability: 'Plasma Drive (+25% Crit/Spd)',
    baseHp: 110,
    baseAtk: 120,
    baseDef: 104,
    baseSpd: 118,
    catchRate: 16,
    baseXp: 320,
    learnset: [
      { level: 1, move: 'electroBall' },
      { level: 6, move: 'voltCharge' },
      { level: 10, move: 'stormStrike' },
    ],
    palette: { 1: '#090d16', 2: '#334155', 3: '#94a3b8', 4: '#e2e8f0', 5: '#facc15', 6: '#ef4444', 7: '#38bdf8' },
    sprite: makeEmblemSprite24('winged'),
  },
  aetherwing: {
    id: 'aetherwing',
    name: 'AETHERWING',
    type: 'Normal',
    rarity: 'LEGENDARY',
    exclusive: true,
    ability: 'Sky Gale (Swift Priority)',
    baseHp: 98,
    baseAtk: 104,
    baseDef: 92,
    baseSpd: 116,
    catchRate: 22,
    baseXp: 250,
    learnset: [
      { level: 1, move: 'slash' },
      { level: 6, move: 'crushClaw' },
      { level: 10, move: 'gigaCharge' },
    ],
    palette: { 1: '#172554', 2: '#38bdf8', 3: '#e0f2fe', 4: '#ffffff', 5: '#fde047', 6: '#93c5fd', 7: '#f43f5e' },
    sprite: makeEmblemSprite24('winged'),
  },
  elderbloom: {
    id: 'elderbloom',
    name: 'ELDERBLOOM',
    type: 'Grass',
    rarity: 'RARE',
    exclusive: true,
    ability: 'Ancient Bark',
    baseHp: 82,
    baseAtk: 78,
    baseDef: 84,
    baseSpd: 74,
    catchRate: 36,
    baseXp: 160,
    learnset: [
      { level: 1, move: 'seedBomb' },
      { level: 5, move: 'razorLeaf' },
      { level: 9, move: 'petalStorm' },
    ],
    palette: { 1: '#1b1108', 2: '#6b4226', 3: '#4ade80', 4: '#bbf7d0', 5: '#f472b6', 6: '#fde047', 7: '#ffffff' },
    sprite: makeEmblemSprite24('body'),
  },
  pharaox: {
    id: 'pharaox',
    name: 'PHARAOX',
    type: 'Normal',
    rarity: 'VERY_RARE',
    exclusive: true,
    ability: 'Sandstone Curse',
    baseHp: 92,
    baseAtk: 96,
    baseDef: 98,
    baseSpd: 82,
    catchRate: 28,
    baseXp: 205,
    learnset: [
      { level: 1, move: 'hyperFang' },
      { level: 6, move: 'crushClaw' },
      { level: 10, move: 'megaImpact' },
    ],
    palette: { 1: '#1c1204', 2: '#b45309', 3: '#eab308', 4: '#fef08a', 5: '#2563eb', 6: '#38bdf8', 7: '#ffffff' },
    sprite: makeEmblemSprite24('body'),
  },
  lumiereon: {
    id: 'lumiereon',
    name: 'LUMIEREON',
    type: 'Water',
    rarity: 'VERY_RARE',
    exclusive: true,
    ability: 'Mirror Veil',
    baseHp: 88,
    baseAtk: 92,
    baseDef: 90,
    baseSpd: 98,
    catchRate: 28,
    baseXp: 205,
    learnset: [
      { level: 1, move: 'aquaTail' },
      { level: 6, move: 'bubblePulse' },
      { level: 10, move: 'frostSurge' },
    ],
    palette: { 1: '#0c162b', 2: '#06b6d4', 3: '#67e8f9', 4: '#ecfeff', 5: '#f472b6', 6: '#fde047', 7: '#ffffff' },
    sprite: makeEmblemSprite24('winged'),
  },
  corallion: {
    id: 'corallion',
    name: 'CORALLION',
    type: 'Water',
    rarity: 'RARE',
    exclusive: true,
    ability: 'Reef Guard',
    baseHp: 80,
    baseAtk: 76,
    baseDef: 86,
    baseSpd: 78,
    catchRate: 36,
    baseXp: 165,
    learnset: [
      { level: 1, move: 'waterJet' },
      { level: 5, move: 'aquaTail' },
      { level: 9, move: 'tidalWave' },
    ],
    palette: { 1: '#1f0b18', 2: '#be185d', 3: '#f472b6', 4: '#38bdf8', 5: '#bae6fd', 6: '#fde047', 7: '#ffffff' },
    sprite: makeEmblemSprite24('body'),
  },
  astralyx: {
    id: 'astralyx',
    name: 'ASTRALYX',
    type: 'Electric',
    rarity: 'MYTHICAL',
    exclusive: true,
    ability: 'Cosmic Zenith (+20% All Stats Aura)',
    baseHp: 122,
    baseAtk: 124,
    baseDef: 112,
    baseSpd: 122,
    catchRate: 14,
    baseXp: 350,
    learnset: [
      { level: 1, move: 'thunderClaw' },
      { level: 6, move: 'megaImpact' },
      { level: 10, move: 'stormStrike' },
    ],
    palette: { 1: '#0b061d', 2: '#312e81', 3: '#6366f1', 4: '#c084fc', 5: '#fde047', 6: '#38bdf8', 7: '#ffffff' },
    sprite: makeEmblemSprite24('phoenix'),
  },
  ferrodon: {
    id: 'ferrodon',
    name: 'FERRODON',
    type: 'Bug',
    rarity: 'RARE',
    exclusive: true,
    ability: 'Steel Carapace',
    baseHp: 78,
    baseAtk: 84,
    baseDef: 92,
    baseSpd: 72,
    catchRate: 36,
    baseXp: 165,
    learnset: [
      { level: 1, move: 'furyCutter' },
      { level: 5, move: 'xScissor' },
      { level: 9, move: 'swarmAssault' },
    ],
    palette: { 1: '#0f172a', 2: '#475569', 3: '#94a3b8', 4: '#cbd5e1', 5: '#facc15', 6: '#84cc16', 7: '#ffffff' },
    sprite: makeEmblemSprite24('body'),
  },
  tsukikami: {
    id: 'tsukikami',
    name: 'TSUKIKAMI',
    type: 'Grass',
    rarity: 'VERY_RARE',
    exclusive: true,
    ability: 'Lunar Blessing',
    baseHp: 88,
    baseAtk: 90,
    baseDef: 86,
    baseSpd: 102,
    catchRate: 28,
    baseXp: 205,
    learnset: [
      { level: 1, move: 'seedBomb' },
      { level: 6, move: 'leafBlade' },
      { level: 10, move: 'petalStorm' },
    ],
    palette: { 1: '#1a0a1e', 2: '#86198f', 3: '#ec4899', 4: '#fbcfe8', 5: '#fde047', 6: '#4ade80', 7: '#ffffff' },
    sprite: makeEmblemSprite24('winged'),
  },
};
