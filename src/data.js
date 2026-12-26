import { LEGENDARY_SPECIES } from './legendaryData.js';

export const TYPE_COLORS = {
  Normal: '#a8a878',
  Fire: '#f08030',
  Water: '#6890f0',
  Grass: '#78c850',
  Electric: '#f8d030',
  Bug: '#a8b820',
};

export const TYPE_CHART = {
  Normal: {},
  Fire: { Grass: 2, Bug: 2, Water: 0.5, Fire: 0.5 },
  Water: { Fire: 2, Grass: 0.5, Water: 0.5 },
  Grass: { Water: 2, Fire: 0.5, Grass: 0.5, Bug: 0.5 },
  Electric: { Water: 2, Grass: 0.5, Electric: 0.5 },
  Bug: { Grass: 2, Fire: 0.5 },
};

export function getTypeEffectiveness(moveType, targetType) {
  const row = TYPE_CHART[moveType];
  if (!row) return 1;
  return row[targetType] ?? 1;
}

export const MOVES = {
  tackle: { id: 'tackle', name: 'TACKLE', type: 'Normal', power: 40, accuracy: 100, maxPp: 35 },
  scratch: { id: 'scratch', name: 'SCRATCH', type: 'Normal', power: 40, accuracy: 100, maxPp: 35 },
  quickStrike: { id: 'quickStrike', name: 'QUICK DASH', type: 'Normal', power: 45, accuracy: 100, maxPp: 30 },
  slash: { id: 'slash', name: 'SLASH', type: 'Normal', power: 58, accuracy: 100, maxPp: 20 },
  hyperFang: { id: 'hyperFang', name: 'HYPER FANG', type: 'Normal', power: 68, accuracy: 95, maxPp: 15 },
  crushClaw: { id: 'crushClaw', name: 'CRUSH CLAW', type: 'Normal', power: 75, accuracy: 95, maxPp: 12 },
  megaImpact: { id: 'megaImpact', name: 'MEGA IMPACT', type: 'Normal', power: 92, accuracy: 90, maxPp: 8 },
  gigaCharge: { id: 'gigaCharge', name: 'GIGA CHARGE', type: 'Normal', power: 105, accuracy: 90, maxPp: 5 },

  ember: { id: 'ember', name: 'EMBER', type: 'Fire', power: 45, accuracy: 100, maxPp: 25 },
  flameWheel: { id: 'flameWheel', name: 'FLAME WHEEL', type: 'Fire', power: 55, accuracy: 100, maxPp: 20 },
  flameBurst: { id: 'flameBurst', name: 'FLAME BURST', type: 'Fire', power: 65, accuracy: 95, maxPp: 15 },
  fireFang: { id: 'fireFang', name: 'FIRE FANG', type: 'Fire', power: 72, accuracy: 95, maxPp: 15 },
  infernoRush: { id: 'infernoRush', name: 'INFERNO RUSH', type: 'Fire', power: 82, accuracy: 95, maxPp: 10 },
  dragonBlaze: { id: 'dragonBlaze', name: 'DRAGON BLAZE', type: 'Fire', power: 90, accuracy: 95, maxPp: 10 },
  solarFlare: { id: 'solarFlare', name: 'SOLAR FLARE', type: 'Fire', power: 105, accuracy: 90, maxPp: 6 },

  waterJet: { id: 'waterJet', name: 'WATER JET', type: 'Water', power: 45, accuracy: 100, maxPp: 25 },
  aquaTail: { id: 'aquaTail', name: 'AQUA TAIL', type: 'Water', power: 58, accuracy: 95, maxPp: 20 },
  bubblePulse: { id: 'bubblePulse', name: 'BUBBLE PULSE', type: 'Water', power: 65, accuracy: 95, maxPp: 15 },
  tidalWave: { id: 'tidalWave', name: 'TIDAL WAVE', type: 'Water', power: 76, accuracy: 95, maxPp: 12 },
  frostSurge: { id: 'frostSurge', name: 'FROST SURGE', type: 'Water', power: 86, accuracy: 95, maxPp: 10 },
  hydroCannon: { id: 'hydroCannon', name: 'HYDRO CANNON', type: 'Water', power: 102, accuracy: 90, maxPp: 6 },

  vineWhip: { id: 'vineWhip', name: 'VINE LASH', type: 'Grass', power: 45, accuracy: 100, maxPp: 25 },
  seedBomb: { id: 'seedBomb', name: 'SEED BOMB', type: 'Grass', power: 56, accuracy: 100, maxPp: 20 },
  razorLeaf: { id: 'razorLeaf', name: 'RAZOR LEAF', type: 'Grass', power: 65, accuracy: 95, maxPp: 15 },
  leafBlade: { id: 'leafBlade', name: 'LEAF BLADE', type: 'Grass', power: 78, accuracy: 95, maxPp: 12 },
  petalStorm: { id: 'petalStorm', name: 'PETAL STORM', type: 'Grass', power: 88, accuracy: 95, maxPp: 10 },
  solarBeam: { id: 'solarBeam', name: 'SOLAR BEAM', type: 'Grass', power: 105, accuracy: 90, maxPp: 6 },

  spark: { id: 'spark', name: 'SPARK', type: 'Electric', power: 45, accuracy: 100, maxPp: 25 },
  shockWave: { id: 'shockWave', name: 'SHOCK WAVE', type: 'Electric', power: 58, accuracy: 100, maxPp: 20 },
  electroBall: { id: 'electroBall', name: 'ELECTRO BALL', type: 'Electric', power: 68, accuracy: 95, maxPp: 15 },
  voltCharge: { id: 'voltCharge', name: 'VOLT CHARGE', type: 'Electric', power: 78, accuracy: 95, maxPp: 12 },
  thunderClaw: { id: 'thunderClaw', name: 'THUNDER CLAW', type: 'Electric', power: 88, accuracy: 95, maxPp: 10 },
  stormStrike: { id: 'stormStrike', name: 'STORM STRIKE', type: 'Electric', power: 105, accuracy: 90, maxPp: 6 },

  bugBite: { id: 'bugBite', name: 'BUG BITE', type: 'Bug', power: 45, accuracy: 100, maxPp: 25 },
  furyCutter: { id: 'furyCutter', name: 'FURY CUTTER', type: 'Bug', power: 56, accuracy: 100, maxPp: 20 },
  xScissor: { id: 'xScissor', name: 'X-SCISSOR', type: 'Bug', power: 72, accuracy: 95, maxPp: 15 },
  swarmAssault: { id: 'swarmAssault', name: 'SWARM ASSAULT', type: 'Bug', power: 86, accuracy: 95, maxPp: 10 },
  nectarBurst: { id: 'nectarBurst', name: 'NECTAR BURST', type: 'Bug', power: 96, accuracy: 90, maxPp: 8 },

  growl: { id: 'growl', name: 'GROWL', type: 'Normal', power: 0, accuracy: 100, maxPp: 40, statChange: { target: 'foe', stat: 'atk', delta: -1 } },
  tailWag: { id: 'tailWag', name: 'TAIL WAG', type: 'Normal', power: 0, accuracy: 100, maxPp: 30, statChange: { target: 'foe', stat: 'def', delta: -1 } },
};

export const SPECIES = {
  emberkit: {
    id: 'emberkit',
    name: 'EMBERKIT',
    type: 'Fire',
    baseHp: 44,
    baseAtk: 54,
    baseDef: 43,
    baseSpd: 60,
    catchRate: 45,
    baseXp: 64,
    learnset: [
      { level: 1, move: 'scratch' },
      { level: 1, move: 'growl' },
      { level: 5, move: 'ember' },
      { level: 9, move: 'flameBurst' },
    ],
    palette: {
      1: '#1a1016', // crisp dark outline
      2: '#c23616', // deep red-orange shadow
      3: '#f26430', // vibrant orange body
      4: '#ff9f43', // bright orange highlight
      5: '#ffe066', // yellow flame & belly highlight
      6: '#fff3d6', // cream belly
      7: '#ffffff', // eye shine
      8: '#ff3838', // flame core red
    },
    // 24x24 Fire-Lizard (upright dino posture + blazing tail flame)
    sprite: [
      '000001111000000000000000',
      '000114443110000000000000',
      '001443333331000000000000',
      '014333333333100000000000',
      '013337113333100000000005',
      '133331113333310000000058',
      '133337113333310000000585',
      '133333333344310000005885',
      '013333333333100000005850',
      '001233311111000000001510',
      '000136663310000000013310',
      '001366666331000000134310',
      '013366666633100001333100',
      '014166666632100013321000',
      '001016666622100133210000',
      '000013666322111332100000',
      '000013333222233221000000',
      '000001322222222110000000',
      '000001331001332100000000',
      '000013310000133100000000',
      '000012100000012100000000',
      '000177100000017710000000',
      '000011000000001100000000',
      '000000000000000000000000',
    ],
  },
  tidefin: {
    id: 'tidefin',
    name: 'TIDEFIN',
    type: 'Water',
    baseHp: 48,
    baseAtk: 48,
    baseDef: 56,
    baseSpd: 48,
    catchRate: 45,
    baseXp: 64,
    learnset: [
      { level: 1, move: 'tackle' },
      { level: 1, move: 'tailWag' },
      { level: 5, move: 'waterJet' },
      { level: 9, move: 'bubblePulse' },
    ],
    palette: {
      1: '#0f172a', // dark outline
      2: '#2563eb', // deep aqua shadow
      3: '#38bdf8', // bright sky-aqua body
      4: '#90e0ef', // highlight cyan
      5: '#f4d35e', // amber belly/shell rim
      6: '#8d5524', // brown turtle shell
      7: '#ffffff', // eye shine
      8: '#b56e38', // shell highlight
    },
    // 24x24 Water-Turtle (round head, shell back, curled aqua wave tail)
    sprite: [
      '000001111110000000000000',
      '000114444331000000000000',
      '001443333333100000000000',
      '014333333333310000000000',
      '013371133371110000000000',
      '133311133311110000000000',
      '133371133333310000000000',
      '013333333332100000000000',
      '001233333311000000000000',
      '000111111168100000111100',
      '001335555168610001443310',
      '013355555188610014332231',
      '134155555166610133211231',
      '131015555168610132100131',
      '010015555166611331001310',
      '000012555166613310013100',
      '000001222166133111331000',
      '000001332111333332110000',
      '000013321013322111000000',
      '000133210001331000000000',
      '000122100001221000000000',
      '001771000001771000000000',
      '000110000000110000000000',
      '000000000000000000000000',
    ],
  },
  sproutling: {
    id: 'sproutling',
    name: 'SPROUTLING',
    type: 'Grass',
    baseHp: 50,
    baseAtk: 49,
    baseDef: 53,
    baseSpd: 47,
    catchRate: 45,
    baseXp: 64,
    learnset: [
      { level: 1, move: 'tackle' },
      { level: 1, move: 'growl' },
      { level: 5, move: 'vineWhip' },
      { level: 9, move: 'razorLeaf' },
    ],
    palette: {
      1: '#0e2217', // dark outline
      2: '#2d6a4f', // deep bulb green
      3: '#52b788', // mid mint-teal body
      4: '#95d5b2', // bright highlight
      5: '#1b4332', // dark patches
      6: '#e63946', // crimson eyes
      7: '#ffffff', // eye shine
      8: '#74c69d', // bulb midtone
    },
    // 24x24 Quadruped Grass-Dino with large leafy bulb on back
    sprite: [
      '000000000000011111000000',
      '000000000000148882100000',
      '000000000001488822210000',
      '000000000014882222221000',
      '001100001118822222221000',
      '013411113418222222221000',
      '134333333312222222210000',
      '133333333331222222100000',
      '133761333761333331000000',
      '133161333161355333100000',
      '133333333333355333100000',
      '013333111333333332100000',
      '001333333333333322100000',
      '001355333333553322100000',
      '001355333333553321000000',
      '001333333333333321000000',
      '001332111111133210000000',
      '001321000000133210000000',
      '001321000000133210000000',
      '001221000000122100000000',
      '001771000000177100000000',
      '000110000000011000000000',
      '000000000000000000000000',
      '000000000000000000000000',
    ],
  },
  pipwing: {
    id: 'pipwing',
    name: 'PIPWING',
    type: 'Normal',
    baseHp: 40,
    baseAtk: 45,
    baseDef: 40,
    baseSpd: 56,
    catchRate: 210,
    baseXp: 52,
    learnset: [
      { level: 1, move: 'tackle' },
      { level: 4, move: 'quickStrike' },
    ],
    palette: {
      1: '#231914', // outline
      2: '#8d5b3c', // dark wing brown
      3: '#c68b59', // mid brown
      4: '#f5e1c8', // cream belly & face mask
      5: '#f4a261', // orange beak & talons
      6: '#e76f51', // crest accent
      7: '#ffffff', // eye shine
      8: '#5c3a21', // tail feather shadow
    },
    // 24x24 GBA-style Bird (crest, beak, cream face mask, folded wing, talons)
    sprite: [
      '000000001116100000000000',
      '000000016633100000000000',
      '000000133333310000000000',
      '000001333443331000000000',
      '000013344714331000000000',
      '000155544114331000000000',
      '000015544444331000000000',
      '000001134443333100000000',
      '000001444432223100000000',
      '000014444322332310000000',
      '000014444323332310000000',
      '000014444322332310000000',
      '000001444332223181000000',
      '000001444433331881000000',
      '000000144433318810000000',
      '000000011333181100000000',
      '000000001511510000000000',
      '000000001510151000000000',
      '000000015510155100000000',
      '000000001100011000000000',
      '000000000000000000000000',
      '000000000000000000000000',
      '000000000000000000000000',
      '000000000000000000000000',
    ],
  },
  nibblerat: {
    id: 'nibblerat',
    name: 'NIBBLERAT',
    type: 'Normal',
    baseHp: 35,
    baseAtk: 54,
    baseDef: 36,
    baseSpd: 68,
    catchRate: 220,
    baseXp: 50,
    learnset: [
      { level: 1, move: 'tackle' },
      { level: 4, move: 'quickStrike' },
    ],
    palette: {
      1: '#1d1427', // outline
      2: '#6b3fa0', // deep purple shadow
      3: '#9b5de5', // mid purple
      4: '#c77dff', // light purple highlight
      5: '#f4a261', // inner ear / nose pink-tan
      6: '#f5e8ff', // cream belly & whiskers
      7: '#ffffff', // big front tooth & eye shine
      8: '#e63946', // eye iris
    },
    // 24x24 Purple Mouse (round ears, whiskers, big tooth, curled tail)
    sprite: [
      '001110000001110000000000',
      '013551000015531000000000',
      '013553111135531000011100',
      '001334433344310000144310',
      '001333333333310001431331',
      '013378133318731001310131',
      '013311135311131000100131',
      '166133377733316100000131',
      '001333377733331000001331',
      '001233666663321000013310',
      '013336666666333100133100',
      '013226666666223111321000',
      '001226666666222333210000',
      '000122666662222221100000',
      '000132122212321110000000',
      '001661011101661000000000',
      '000110000000110000000000',
      '000000000000000000000000',
      '000000000000000000000000',
      '000000000000000000000000',
      '000000000000000000000000',
      '000000000000000000000000',
      '000000000000000000000000',
      '000000000000000000000000',
    ],
  },
  leafmite: {
    id: 'leafmite',
    name: 'LEAFMITE',
    type: 'Bug',
    baseHp: 42,
    baseAtk: 38,
    baseDef: 45,
    baseSpd: 40,
    catchRate: 225,
    baseXp: 48,
    learnset: [
      { level: 1, move: 'tackle' },
      { level: 3, move: 'bugBite' },
    ],
    palette: {
      1: '#142414', // outline
      2: '#2d9900', // deep green shadow
      3: '#70e000', // bright leaf green
      4: '#b5f552', // highlight
      5: '#ff6b6b', // Y-antenna coral-red
      6: '#fef08a', // rings & belly
      7: '#ffffff', // eye shine
      8: '#f59e0b', // tiny feet
    },
    // 24x24 Leaf Caterpillar (Y-horn, big ringed eyes, curved segmented body)
    sprite: [
      '001510001510000000000000',
      '000151015100000000000000',
      '000015551000000000000000',
      '000134443100000000000000',
      '001343334310000000000000',
      '013611331163100000000000',
      '013671331763100000000000',
      '013333333333100000000000',
      '001333223331000000000000',
      '000166666610000000000000',
      '001366666631000000000000',
      '013322662233100000000000',
      '018133333318100000000000',
      '001016666133310000000000',
      '000013333134331000000000',
      '000018133316331000000000',
      '000001013333321100000000',
      '000000018133213310000000',
      '000000001012113431000000',
      '000000000001001221000000',
      '000000000000000110000000',
      '000000000000000000000000',
      '000000000000000000000000',
      '000000000000000000000000',
    ],
  },
  voltkit: {
    id: 'voltkit',
    name: 'VOLTKIT',
    type: 'Electric',
    baseHp: 38,
    baseAtk: 55,
    baseDef: 40,
    baseSpd: 80,
    catchRate: 160,
    baseXp: 72,
    learnset: [
      { level: 1, move: 'quickStrike' },
      { level: 4, move: 'spark' },
    ],
    palette: {
      1: '#231b04', // outline
      2: '#e09f00', // amber shadow
      3: '#ffd60a', // electric yellow
      4: '#fff3b0', // cream highlight
      5: '#ef233c', // bright red electric cheeks
      6: '#ffffff', // eye shine
      7: '#7f4f24', // tail base & back stripes
    },
    // 24x24 Electric Mouse (black-tipped ears, red cheeks, jagged lightning tail)
    sprite: [
      '011000000000110000000000',
      '011100000001110000000000',
      '011310000013110000001111',
      '001331000133100000014331',
      '001343111343100000143331',
      '013433333333310001333110',
      '013361133116310013311000',
      '013311133111310013100000',
      '155333313333551013311000',
      '155333444333551133310000',
      '013333444333317731100000',
      '001333333333177110000000',
      '001333444333171000000000',
      '013334444433310000000000',
      '013234444432310000000000',
      '001233333332100000000000',
      '000123333321000000000000',
      '000132111231000000000000',
      '001431000134100000000000',
      '001110000011100000000000',
      '000000000000000000000000',
      '000000000000000000000000',
      '000000000000000000000000',
      '000000000000000000000000',
    ],
  },
  ignisrex: {
    id: 'ignisrex',
    name: 'IGNISREX',
    type: 'Fire',
    rarity: 'RARE',
    baseHp: 66,
    baseAtk: 78,
    baseDef: 62,
    baseSpd: 74,
    catchRate: 45,
    baseXp: 120,
    learnset: [
      { level: 1, move: 'ember' },
      { level: 4, move: 'flameBurst' },
      { level: 7, move: 'dragonBlaze' },
    ],
    palette: {
      1: '#1a0b0e',
      2: '#991b1b',
      3: '#dc2626',
      4: '#facc15',
      5: '#fef08a',
      6: '#ffedd5',
      7: '#ffffff',
    },
    sprite: [
      '000410000001400000000000',
      '001431000013410000000000',
      '001333111133310000000045',
      '013333333333331000000454',
      '013741333314731000004540',
      '013111333311131000013310',
      '121333344333312100133100',
      '142136666663124101331000',
      '142136666663124113310000',
      '011336666663311332100000',
      '001326666662333221000000',
      '001322333322222100000000',
      '000132222222321000000000',
      '000133100013310000000000',
      '001771000001771000000000',
      '000110000000110000000000',
      '000000000000000000000000',
      '000000000000000000000000',
      '000000000000000000000000',
      '000000000000000000000000',
      '000000000000000000000000',
      '000000000000000000000000',
      '000000000000000000000000',
      '000000000000000000000000',
    ],
  },
  glacifin: {
    id: 'glacifin',
    name: 'GLACIFIN',
    type: 'Water',
    rarity: 'RARE',
    baseHp: 72,
    baseAtk: 68,
    baseDef: 74,
    baseSpd: 70,
    catchRate: 45,
    baseXp: 120,
    learnset: [
      { level: 1, move: 'waterJet' },
      { level: 4, move: 'bubblePulse' },
      { level: 7, move: 'frostSurge' },
    ],
    palette: {
      1: '#0c1b33',
      2: '#1d4ed8',
      3: '#38bdf8',
      4: '#bae6fd',
      5: '#e0f2fe',
      6: '#f472b6',
      7: '#ffffff',
    },
    sprite: [
      '000001454100000000000000',
      '000014555410000000000000',
      '000133444331000000000000',
      '001337131733100000000000',
      '001331161133100000001140',
      '000133555331000000014541',
      '001433555334100000134410',
      '014323555323410001334100',
      '001223353322100013321000',
      '000122333221111133210000',
      '000132222233333322100000',
      '001432111233322211000000',
      '000110000011111000000000',
      '000000000000000000000000',
      '000000000000000000000000',
      '000000000000000000000000',
      '000000000000000000000000',
      '000000000000000000000000',
      '000000000000000000000000',
      '000000000000000000000000',
      '000000000000000000000000',
      '000000000000000000000000',
      '000000000000000000000000',
      '000000000000000000000000',
    ],
  },
  stormlynx: {
    id: 'stormlynx',
    name: 'STORMLYNX',
    type: 'Electric',
    rarity: 'RARE',
    baseHp: 62,
    baseAtk: 76,
    baseDef: 58,
    baseSpd: 92,
    catchRate: 45,
    baseXp: 120,
    learnset: [
      { level: 1, move: 'quickStrike' },
      { level: 4, move: 'spark' },
      { level: 7, move: 'thunderClaw' },
    ],
    palette: {
      1: '#0f172a',
      2: '#1e3a8a',
      3: '#3b82f6',
      4: '#facc15',
      5: '#fef08a',
      6: '#38bdf8',
      7: '#ffffff',
    },
    sprite: [
      '011000000000110000000000',
      '014100000001410000000000',
      '013411111114310000000450',
      '001334444433100000004540',
      '014376131673410000014100',
      '014311131113410000141000',
      '001333454333100001310000',
      '001443333344100013310000',
      '001233444332111132100000',
      '001233444332233321000000',
      '001223333322222110000000',
      '001321000123110000000000',
      '001410000014100000000000',
      '000100000001000000000000',
      '000000000000000000000000',
      '000000000000000000000000',
      '000000000000000000000000',
      '000000000000000000000000',
      '000000000000000000000000',
      '000000000000000000000000',
      '000000000000000000000000',
      '000000000000000000000000',
      '000000000000000000000000',
      '000000000000000000000000',
    ],
  },
  luminamoth: {
    id: 'luminamoth',
    name: 'LUMINAMOTH',
    type: 'Grass',
    rarity: 'RARE',
    baseHp: 68,
    baseAtk: 70,
    baseDef: 68,
    baseSpd: 78,
    catchRate: 45,
    baseXp: 120,
    learnset: [
      { level: 1, move: 'vineWhip' },
      { level: 4, move: 'razorLeaf' },
      { level: 7, move: 'petalStorm' },
    ],
    palette: {
      1: '#102a1d',
      2: '#059669',
      3: '#34d399',
      4: '#a7f3d0',
      5: '#fde047',
      6: '#f472b6',
      7: '#ffffff',
    },
    sprite: [
      '000510000001500000000000',
      '001510111101510000000000',
      '014411333311441000000000',
      '143313711731334100000000',
      '135613111131653100000000',
      '133313366331333100000000',
      '012312344321321000000000',
      '001212344321210000000000',
      '013212233221231000000000',
      '014311222211341000000000',
      '001100111100110000000000',
      '000000000000000000000000',
      '000000000000000000000000',
      '000000000000000000000000',
      '000000000000000000000000',
      '000000000000000000000000',
      '000000000000000000000000',
      '000000000000000000000000',
      '000000000000000000000000',
      '000000000000000000000000',
      '000000000000000000000000',
      '000000000000000000000000',
      '000000000000000000000000',
      '000000000000000000000000',
    ],
  },
  ...LEGENDARY_SPECIES,
};

export const ITEMS = {
  potion: { id: 'potion', name: 'POTION', category: 'medicine', price: 100, heal: 20, description: 'Restores 20 HP.' },
  superPotion: { id: 'superPotion', name: 'SUPER POTION', category: 'medicine', price: 250, heal: 50, description: 'Restores 50 HP.' },
  hyperPotion: { id: 'hyperPotion', name: 'HYPER POTION', category: 'medicine', price: 500, heal: 120, description: 'Restores 120 HP.' },
  maxRestore: { id: 'maxRestore', name: 'MAX ELIXIR', category: 'medicine', price: 950, heal: 999, fullPp: true, description: 'Full HP & PP restore!' },
  orb: { id: 'orb', name: 'CAPTURE ORB', category: 'ball', price: 150, catchMultiplier: 1.3, description: 'Catches wild monsters.' },
  greatOrb: { id: 'greatOrb', name: 'GREAT ORB', category: 'ball', price: 350, catchMultiplier: 2.0, description: 'High catch rate orb.' },
  ultraOrb: { id: 'ultraOrb', name: 'ULTRA ORB', category: 'ball', price: 650, catchMultiplier: 2.8, description: 'Best orb for Rare foes!' },
  masterOrb: { id: 'masterOrb', name: 'MASTER SEAL ORB', category: 'ball', price: 2400, catchMultiplier: 8.5, requireBadges: 4, description: 'Apex catch orb (4 Badges)!' },
  rareCandy: { id: 'rareCandy', name: 'RARE CANDY', category: 'special', price: 900, levelUp: true, description: 'Raises lead Lv by 1!' },

  // Evolution Stones & Battle Boosters
  fireStone: { id: 'fireStone', name: 'FIRE STONE', category: 'stone', price: 750, stoneType: 'Fire', description: 'Empowers Fire Lead +1 Lv & +4 Atk!' },
  waterStone: { id: 'waterStone', name: 'WATER STONE', category: 'stone', price: 750, stoneType: 'Water', description: 'Empowers Water Lead +1 Lv & +4 Def!' },
  leafStone: { id: 'leafStone', name: 'LEAF STONE', category: 'stone', price: 750, stoneType: 'Grass', description: 'Empowers Grass Lead +1 Lv & +4 HP!' },
  thunderStone: { id: 'thunderStone', name: 'THUNDER STONE', category: 'stone', price: 750, stoneType: 'Electric', description: 'Empowers Electric Lead +1 Lv & +4 Spd!' },
  sunCrown: { id: 'sunCrown', name: 'SOLAR CROWN', category: 'stone', price: 1400, stoneType: 'ANY', requireBadges: 3, description: 'Royal Crest: +1 Lv & +3 All Stats!' },
  powerHerb: { id: 'powerHerb', name: 'POWER HERB', category: 'battle', price: 420, permStat: 'atk', permAmt: 3, description: 'Permanently boosts Lead ATK +3!' },
  ironPlate: { id: 'ironPlate', name: 'IRON SHIELD', category: 'battle', price: 420, permStat: 'def', permAmt: 3, description: 'Permanently boosts Lead DEF +3!' },
  swiftFeather: { id: 'swiftFeather', name: 'SWIFT FEATHER', category: 'battle', price: 420, permStat: 'spd', permAmt: 3, description: 'Permanently boosts Lead SPD +3!' },
  silkScarf: { id: 'silkScarf', name: 'SILK RIBBON', category: 'accessory', price: 520, permStat: 'atk', permAmt: 4, description: 'Stylish gear! Boosts Lead ATK +4!' },

  // Food, Bakery, Ice Cream, Grocery & Berries
  freshWater: { id: 'freshWater', name: 'SPRING WATER', category: 'food', price: 65, heal: 30, description: 'Crisp spring drink. Heals 30 HP.' },
  oranBerry: { id: 'oranBerry', name: 'ORAN BERRY', category: 'berry', price: 75, heal: 35, description: 'Juicy fruit that heals 35 HP.' },
  sitrusBerry: { id: 'sitrusBerry', name: 'SITRUS BERRY', category: 'berry', price: 210, heal: 85, description: 'Rich orchard berry. Heals 85 HP.' },
  berryTart: { id: 'berryTart', name: 'BAKERY TART', category: 'food', price: 140, heal: 60, description: 'Warm artisan tart. Heals 60 HP.' },
  lavaCookie: { id: 'lavaCookie', name: 'SPICED COOKIE', category: 'food', price: 180, heal: 75, description: 'Crispy ember specialty. Heals 75 HP.' },
  casteliaCone: { id: 'casteliaCone', name: 'FROST GELATO', category: 'food', price: 160, heal: 65, description: 'Sweet gelato cone. Heals 65 HP.' },
  berryLatte: { id: 'berryLatte', name: 'BISTRO LATTE', category: 'food', price: 240, heal: 110, fullPp: true, description: 'Gourmet drink! +110 HP & Full PP.' },

  // Fashion, Gifts, Fossils, Antiques & Field Gear
  trainerJacket: { id: 'trainerJacket', name: 'PRO JACKET', category: 'fashion', price: 550, styleColor: '#e63946', description: 'Sharp crimson outerwear!' },
  crownCape: { id: 'crownCape', name: 'ROYAL CAPE', category: 'fashion', price: 1200, styleColor: '#6d28d9', requireBadges: 2, description: 'Prestige violet coat (+Rep!).' },
  plushDoll: { id: 'plushDoll', name: 'PIKACHU PLUSH', category: 'gift', price: 320, permStat: 'maxHp', permAmt: 6, description: 'Beloved gift! Raises Lead MaxHP +6.' },
  domeFossil: { id: 'domeFossil', name: 'DOME FOSSIL', category: 'relic', price: 850, sellBonus: true, description: 'Revivable at Pokemon Museum!' },
  amberRelic: { id: 'amberRelic', name: 'OLD AMBER', category: 'relic', price: 1100, sellBonus: true, description: 'Ancient resin! Revive at Museum!' },
  ancientCoin: { id: 'ancientCoin', name: 'RELIC GOLD COIN', category: 'relic', price: 600, sellBonus: true, description: 'Valuable collector coin!' },
  proRod: { id: 'proRod', name: 'PRO ANGLER ROD', category: 'gear', price: 480, keyTool: true, description: 'Unlocks Pro Fishing Contests!' },
  explorerKit: { id: 'explorerKit', name: 'EXPLORER KIT', category: 'gear', price: 520, keyTool: true, description: 'Expedition sonar for Treasure Hunts!' },
  turboBike: { id: 'turboBike', name: 'TURBO BIKE', category: 'gear', price: 800, keyTool: true, description: 'Press B/Click Bike: 1.5x City Speed!' },

  // Quest Key Items (Found via Exploration)
  dragonStone: { id: 'dragonStone', name: 'DRAGON STONE', price: 0, keyItem: true, description: 'Relic for the Ancient Dragon Cave.' },
  tideKey: { id: 'tideKey', name: 'ABYSSAL TIDE KEY', price: 0, keyItem: true, description: 'Unlocks Deep Ocean Shrine.' },
  labKeycard: { id: 'labKeycard', name: 'LAB KEYCARD', price: 0, keyItem: true, description: 'Opens Abandoned Research Lab.' },
};

export function calcStat(base, level, isHp = false) {
  if (isHp) {
    return Math.floor(((base * 2) * level) / 100) + level + 10;
  }
  return Math.floor(((base * 2) * level) / 100) + 5;
}

export function xpForLevel(level) {
  return level * level * level;
}

export function createMonster(speciesId, level = 5) {
  const sp = SPECIES[speciesId];
  const maxHp = calcStat(sp.baseHp, level, true);
  const moves = sp.learnset
    .filter((entry) => entry.level <= level)
    .slice(-4)
    .map((entry) => {
      const m = MOVES[entry.move];
      return { id: m.id, pp: m.maxPp, maxPp: m.maxPp };
    });

  return {
    speciesId,
    name: sp.name,
    type: sp.type,
    rarity: sp.rarity || 'COMMON',
    exclusive: Boolean(sp.exclusive),
    ability: sp.ability || null,
    level,
    hp: maxHp,
    maxHp,
    atk: calcStat(sp.baseAtk, level),
    def: calcStat(sp.baseDef, level),
    spd: calcStat(sp.baseSpd, level),
    xp: xpForLevel(level),
    nextLevelXp: xpForLevel(level + 1),
    moves,
  };
}
