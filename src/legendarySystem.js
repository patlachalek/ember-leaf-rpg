// 16 Exclusive Legendary, Mythical, Very-Rare & Rare Hidden Locations,
// Multi-Step Questlines, Clues, Conditions (Night/Weather/Abilities/Stones),
// and Chamber Puzzles (Sequences, Elemental Locks, Riddles, Keys).

import { SPECIES } from './data.js';

export const LEGENDARY_LOCATIONS = [
  {
    id: 'secret_sun_temple',
    name: 'ANCIENT SUN TEMPLE',
    theme: 'temple',
    bgmTrack: 'temple',
    speciesId: 'solarioth',
    tier: 'LEGENDARY',
    bossLevel: 15,
    hostMapId: 'town',
    portalX: 61,
    portalY: 16,
    puzzleType: 'sequence',
    puzzleClue: 'Temple Tablet: Ignite Pillars in SOLAR order -> WEST (1), EAST (2), NORTH (3)! Bring a Fire partner.',
    requirePartyType: 'Fire',
    requireFlag: 'sun_temple_clue',
    unlockHint: 'Read the Solar Chronicle in Sunleaf Library & bring a Fire-type partner!',
    questTitle: 'The Awakening of Solarioth',
    stepsText: [
      'Read Solar Chronicle in Sunleaf Library',
      'Find Ancient Sun Temple in NE Sunleaf Park',
      'Bring a Fire monster & solve Pillar Sequence (W->E->N)',
      'Defeat & Catch SOLARIOTH',
    ],
  },
  {
    id: 'secret_dragon_cave',
    name: 'FORGOTTEN DRAGON CAVE',
    theme: 'cave',
    bgmTrack: 'cave',
    speciesId: 'dragovorn',
    tier: 'LEGENDARY',
    bossLevel: 16,
    hostMapId: 'route1',
    portalX: 38,
    portalY: 10,
    puzzleType: 'sequence',
    puzzleClue: 'Dragon Wall: Strike Scales in reverse roar -> NORTH (1), EAST (2), WEST (3)!',
    requireFlag: 'dragon_book_read',
    requireItemCount: { id: 'dragonStone', count: 3, label: 'Dragon Stones' },
    unlockHint: 'The Ancient Dragon Quest: Read Sunleaf Library Codex & collect 3 Dragon Stones (Sunleaf, Aurelia, Emberforge)!',
    questTitle: 'The Ancient Dragon Quest',
    stepsText: [
      'Read Ancient Dragon Codex in Sunleaf Library',
      'Collect 3 Dragon Stones across Sunleaf, Aurelia & Emberforge',
      'Unlock Forgotten Dragon Cave on Route 1',
      'Solve Dragon Scale Sequence & Catch DRAGOVORN',
    ],
  },
  {
    id: 'secret_frost_peak',
    name: 'FROZEN CRYSTAL MOUNTAIN',
    theme: 'frost',
    bgmTrack: 'frost',
    speciesId: 'crystalis',
    tier: 'LEGENDARY',
    bossLevel: 15,
    hostMapId: 'city_frost',
    portalX: 48,
    portalY: 20,
    puzzleType: 'element_and_riddle',
    requirePartyType: 'Water',
    riddle: {
      prompt: 'FROST CRYSTAL: What freezes water yet bends light into 7 auroras?',
      options: ['Obsidian Rock', 'Pure Ice Prism', 'Copper Wire'],
      answerIdx: 1,
    },
    puzzleClue: 'Channel a Water/Ice partner and answer the Crystal Prism Riddle!',
    unlockHint: 'Requires a Water-type partner to open the Glacial Gate.',
    questTitle: 'Sovereign of Zero Crystals',
    stepsText: [
      'Reach Frostveil City & find Frozen Crystal Trail',
      'Bring a Water-type partner & solve Crystal Prism',
      'Defeat & Catch CRYSTALIS',
    ],
  },
  {
    id: 'secret_haunted_ruins',
    name: 'HAUNTED RUINS',
    theme: 'haunted',
    bgmTrack: 'haunted',
    speciesId: 'phantasmor',
    tier: 'VERY_RARE',
    bossLevel: 13,
    hostMapId: 'city_starlight',
    portalX: 16,
    portalY: 20,
    requireTime: 'NIGHT',
    puzzleType: 'sequence',
    puzzleClue: 'Spectral Whisper: Light Haunted Braziers EAST (1), WEST (2), NORTH (3)!',
    unlockHint: 'Haunted Ruins only open at NIGHT! Check your HUD clock.',
    questTitle: 'Midnight Specter Investigation',
    stepsText: [
      'Visit Starlight Observatory at NIGHT',
      'Enter Haunted Ruins & light Braziers (E->W->N)',
      'Defeat & Catch PHANTASMOR',
    ],
  },
  {
    id: 'secret_jungle_shrine',
    name: 'HIDDEN JUNGLE SANCTUARY',
    theme: 'jungle',
    bgmTrack: 'temple',
    speciesId: 'sylvanark',
    tier: 'LEGENDARY',
    bossLevel: 15,
    hostMapId: 'city_verdant',
    portalX: 48,
    portalY: 20,
    requirePartyType: 'Grass',
    puzzleType: 'sequence',
    puzzleClue: 'Vine Tablet: Awaken Roots NORTH (1), WEST (2), EAST (3)!',
    unlockHint: 'Dense jungle vines guard this shrine — bring a Grass-type partner!',
    questTitle: 'Heart of the Verdant Canopy',
    stepsText: [
      'Bring a Grass-type partner to Verdant Canopy Sanctuary',
      'Solve Vine Sequence (N->W->E)',
      'Defeat & Catch SYLVANARK',
    ],
  },
  {
    id: 'secret_magma_core',
    name: 'VOLCANIC UNDERGROUND CHAMBER',
    theme: 'volcanic',
    bgmTrack: 'cave',
    speciesId: 'pyroclasm',
    tier: 'VERY_RARE',
    bossLevel: 14,
    hostMapId: 'city_ember',
    portalX: 48,
    portalY: 20,
    requirePartyType: 'Fire',
    puzzleType: 'element_and_riddle',
    riddle: {
      prompt: 'CALDERA RUNE: Which storm empowers Fire attacks by +25%?',
      options: ['Tidal Surge', 'Ember Ash Storm', 'Mystic Mist'],
      answerIdx: 1,
    },
    puzzleClue: 'Ignite the Magma Valve with a Fire partner & solve Caldera Rune!',
    unlockHint: 'Scorching chamber requires a Fire-type partner in your team.',
    questTitle: 'Core of Emberforge Caldera',
    stepsText: [
      'Bring a Fire-type partner into Emberforge Underground',
      'Solve Caldera Magma Rune',
      'Defeat & Catch PYROCLASM',
    ],
  },
  {
    id: 'secret_ocean_abyss',
    name: 'DEEP OCEAN SHRINE',
    theme: 'ocean',
    bgmTrack: 'frost',
    speciesId: 'abyssalis',
    tier: 'MYTHICAL',
    bossLevel: 17,
    hostMapId: 'city_coral',
    portalX: 49,
    portalY: 12,
    requireBadges: 3,
    requireItemCount: { id: 'tideKey', count: 1, label: 'Abyssal Tide Key' },
    puzzleType: 'sequence',
    puzzleClue: 'Abyssal Conch: Sound Currents WEST (1), NORTH (2), EAST (3)!',
    unlockHint: 'Mythical Abyssalis requires 3 Badges & the Abyssal Tide Key hidden at Harborport Docks!',
    questTitle: 'Myth of the Deep Leviathan',
    stepsText: [
      'Find Abyssal Tide Key at Harborport Waterfront',
      'Earn 3 Gym Badges & dive into Deep Ocean Shrine (Coralbay)',
      'Solve Tide Sequence (W->N->E) & Catch ABYSSALIS',
    ],
  },
  {
    id: 'secret_abandoned_lab',
    name: 'ABANDONED RESEARCH LAB',
    theme: 'lab',
    bgmTrack: 'haunted',
    speciesId: 'mechavolt',
    tier: 'MYTHICAL',
    bossLevel: 17,
    hostMapId: 'city_volt',
    portalX: 48,
    portalY: 20,
    requirePartyType: 'Electric',
    requireItemCount: { id: 'labKeycard', count: 2, label: 'Lab Keycards' },
    puzzleType: 'element_and_riddle',
    riddle: {
      prompt: 'REACTOR LOCK: Which power boost hits Water-type foes for 2x damage?',
      options: ['Electric Surge', 'Fire Blaze', 'Normal Tackle'],
      answerIdx: 0,
    },
    puzzleClue: 'Overcharge the Plasma Terminal with an Electric partner & enter Override!',
    unlockHint: 'Find 2 Lab Keycards (Voltspire & Ironclad) + bring an Electric partner!',
    questTitle: 'Project Mechavolt Override',
    stepsText: [
      'Collect 2 Lab Keycards across Voltspire & Ironclad',
      'Bring an Electric partner to power Abandoned Lab',
      'Solve Reactor Lock & Catch MECHAVOLT',
    ],
  },
  {
    id: 'secret_sky_island',
    name: 'CELESTIAL SKY ISLAND',
    theme: 'sky',
    bgmTrack: 'cosmic',
    speciesId: 'aetherwing',
    tier: 'LEGENDARY',
    bossLevel: 16,
    hostMapId: 'city_zephyr',
    portalX: 48,
    portalY: 20,
    requireBadges: 4,
    puzzleType: 'sequence',
    puzzleClue: 'Sky Altar: Align Wind Vanes EAST (1), NORTH (2), WEST (3)!',
    unlockHint: 'Only trainers with 4+ Gym Badges can ride the updraft to Sky Island!',
    questTitle: 'Ascent to Sky Island',
    stepsText: [
      'Earn 4 Gym Badges to ride Zephyria Skybridge',
      'Align Wind Vanes (E->N->W)',
      'Defeat & Catch AETHERWING',
    ],
  },
  {
    id: 'secret_ancient_forest',
    name: 'ANCIENT SPIRIT FOREST',
    theme: 'jungle',
    bgmTrack: 'temple',
    speciesId: 'elderbloom',
    tier: 'RARE',
    bossLevel: 11,
    hostMapId: 'woods',
    portalX: 22,
    portalY: 14,
    puzzleType: 'sequence',
    puzzleClue: 'Mossy Stone: Touch Bark Spirals WEST (1), EAST (2), NORTH (3)!',
    unlockHint: 'Explore the deep clearing inside Emerald Woods.',
    questTitle: 'Keeper of the Ancient Bark',
    stepsText: [
      'Find Ancient Spirit Forest clearing in Emerald Woods',
      'Touch Mossy Spirals (W->E->N)',
      'Defeat & Catch ELDERBLOOM',
    ],
  },
  {
    id: 'secret_desert_pyramid',
    name: 'MYSTERIOUS DESERT PYRAMID',
    theme: 'pyramid',
    bgmTrack: 'cave',
    speciesId: 'pharaox',
    tier: 'VERY_RARE',
    bossLevel: 14,
    hostMapId: 'city_mirage',
    portalX: 48,
    portalY: 20,
    puzzleType: 'element_and_riddle',
    riddle: {
      prompt: 'SPHINX RIDDLE: What rises with gold light each dawn & sleeps beneath dunes at dusk?',
      options: ['The Sun', 'A Glacier', 'An Iron Anchor'],
      answerIdx: 0,
    },
    puzzleClue: 'Decipher the Sphinx Hieroglyph to unseal the inner sarcophagus!',
    unlockHint: 'Uncover the buried Pyramid gate on Mirage Oasis edge.',
    questTitle: 'Riddle of the Sand Pyramid',
    stepsText: [
      'Discover Desert Pyramid in Mirage Oasis City',
      'Solve Sphinx Hieroglyph Riddle',
      'Defeat & Catch PHARAOX',
    ],
  },
  {
    id: 'secret_sacred_lake',
    name: 'SACRED MIRROR LAKE',
    theme: 'ocean',
    bgmTrack: 'frost',
    speciesId: 'lumiereon',
    tier: 'VERY_RARE',
    bossLevel: 13,
    hostMapId: 'lake',
    portalX: 16,
    portalY: 16,
    puzzleType: 'sequence',
    puzzleClue: 'Mirror Ripple: Touch Moon Stones NORTH (1), WEST (2), EAST (3)!',
    unlockHint: 'Reach the Sacred Center Island of Azure Lake.',
    questTitle: 'Mirage on Sacred Lake',
    stepsText: [
      'Cross Azure Lake Island shrine',
      'Activate Moon Stones (N->W->E)',
      'Defeat & Catch LUMIEREON',
    ],
  },
  {
    id: 'secret_tidal_cavern',
    name: 'TIDAL REEF GROTTO',
    theme: 'ocean',
    bgmTrack: 'frost',
    speciesId: 'corallion',
    tier: 'RARE',
    bossLevel: 11,
    hostMapId: 'harbor',
    portalX: 66,
    portalY: 24,
    requirePartyType: 'Water',
    puzzleType: 'sequence',
    puzzleClue: 'Coral Song: Press Shells WEST (1), EAST (2), NORTH (3)!',
    unlockHint: 'Bring a Water-type partner to swim into Harborport Eastern Reef!',
    questTitle: 'Guardian of the Eastern Reef',
    stepsText: [
      'Bring a Water partner to Harborport East Gardens',
      'Press Coral Shells (W->E->N)',
      'Defeat & Catch CORALLION',
    ],
  },
  {
    id: 'secret_star_crag',
    name: 'STARLIT COSMIC SANCTUM',
    theme: 'cosmos',
    bgmTrack: 'cosmic',
    speciesId: 'astralyx',
    tier: 'MYTHICAL',
    bossLevel: 18,
    hostMapId: 'city_celestia',
    portalX: 48,
    portalY: 20,
    requireTime: 'NIGHT',
    requireFlag: 'crimson_syndicate_defeated',
    requireBadges: 6,
    puzzleType: 'sequence',
    puzzleClue: 'Cosmic Dial: Align Stars NORTH (1), EAST (2), WEST (3)!',
    unlockHint: 'Mythical Astralyx demands: 6+ Badges, defeat Director Malakor, AND visit at NIGHT!',
    questTitle: 'Astral Zenith Awakening',
    stepsText: [
      'Defeat Syndicate Crimson Director Malakor & earn 6 Badges',
      'Enter Starlit Sanctum at Celestia Apex during NIGHT',
      'Align Star Dials (N->E->W) & Catch ASTRALYX',
    ],
  },
  {
    id: 'secret_iron_catacomb',
    name: 'FORGE IRON CATACOMBS',
    theme: 'cave',
    bgmTrack: 'cave',
    speciesId: 'ferrodon',
    tier: 'RARE',
    bossLevel: 12,
    hostMapId: 'city_ironclad',
    portalX: 48,
    portalY: 20,
    puzzleType: 'element_and_riddle',
    riddle: {
      prompt: 'ANVIL INSCRIPTION: Which insect-type move strikes twice as hard against Grass?',
      options: ['Water Jet', 'X-Scissor', 'Thunder Claw'],
      answerIdx: 1,
    },
    puzzleClue: 'Solve the Forge Anvil Riddle to unlock the Steel Vault.',
    unlockHint: 'Explore the Foundry edge in Ironclad City.',
    questTitle: 'Secrets Beneath the Foundry',
    stepsText: [
      'Enter Forge Catacombs in Ironclad Foundry',
      'Solve Anvil Inscription Riddle',
      'Defeat & Catch FERRODON',
    ],
  },
  {
    id: 'secret_moon_pagoda',
    name: 'SAKURA MOON PAGODA',
    theme: 'haunted',
    bgmTrack: 'temple',
    speciesId: 'tsukikami',
    tier: 'VERY_RARE',
    bossLevel: 14,
    hostMapId: 'city_whisper',
    portalX: 48,
    portalY: 20,
    requireTime: 'NIGHT',
    puzzleType: 'sequence',
    puzzleClue: 'Moon Bell: Ring Chimes EAST (1), WEST (2), NORTH (3)!',
    unlockHint: 'The Moon Pagoda only manifests under NIGHT skies in Whisperwind Valley.',
    questTitle: 'Blossom Under the Crescent Moon',
    stepsText: [
      'Visit Whisperwind Valley Shrine at NIGHT',
      'Ring Moon Bells (E->W->N)',
      'Defeat & Catch TSUKIKAMI',
    ],
  },
];

function buildSecretChamberRows() {
  const g = Array.from({ length: 16 }, () => Array(18).fill('.'));
  for (let x = 0; x < 18; x += 1) {
    g[0][x] = '#';
    g[15][x] = '#';
  }
  for (let y = 0; y < 16; y += 1) {
    g[y][0] = '#';
    g[y][17] = '#';
  }
  // Ornate central path + Inner Altar Sanctuary
  for (let y = 2; y < 15; y += 1) {
    g[y][8] = ',';
    g[y][9] = ',';
  }
  // Stone columns separating Puzzle Chamber (y 7..14) from Altar Sanctum (y 1..5)
  for (let x = 1; x <= 6; x += 1) g[6][x] = '#';
  for (let x = 11; x <= 16; x += 1) g[6][x] = '#';

  // 3 Puzzle Pillars (`P`) at West (4, 9), East (13, 9), North-Center (7, 7)
  g[9][4] = 'P';
  g[9][13] = 'P';
  g[7][8] = 'P'; // Note: offset pillar switch so path stays clear or handled via chamber barrier

  // Move 3rd switch to (11, 7) or (8, 7)? Wait: (8, 7) sits on the aisle!
  // Let's keep aisle 8..9 clear and place North Switch at (6, 8) and Clue Tablet at (4, 12) + Lore Book at (13, 12)!
  g[7][8] = '.';
  g[8][6] = 'P'; // Switch 3 ('NORTH') at (6, 8) right beside wall gate!
  g[12][4] = 'S'; // Ancient Puzzle Tablet
  g[12][13] = 'B'; // Ancient Lore Pedestal

  // Return Exit Portal
  g[15][8] = 'D';
  g[15][9] = 'D';
  return g.map((r) => r.join(''));
}

export function registerLegendaryLocationsAndClues(MAPS) {
  const chamberRows = buildSecretChamberRows();

  // Add Secret Quest Books & Clue Pedestals in Sunleaf Library (`(3,2)` & `(10,2)` bookshelves + Scholar Ora!)
  if (MAPS.library_sunleaf) {
    MAPS.library_sunleaf.signs.push(
      {
        x: 3,
        y: 2,
        onInteract: 'clue_flag',
        flag: 'dragon_book_read',
        clueText: 'Ancient Dragon Codex: Collect 3 Dragon Stones in Sunleaf Plaza, Aurelia Citadelle & Emberforge, then climb Route 1!',
        text: [
          'ANCIENT DRAGON CODEX: Dragovorn',
          'sleeps inside Route 1 Dragon Cave!',
          'Gather 3 DRAGON STONES from Sunleaf,',
          'Aurelia Citadelle & Emberforge!',
        ],
      },
      {
        x: 10,
        y: 2,
        onInteract: 'clue_flag',
        flag: 'sun_temple_clue',
        clueText: 'Solar Chronicle: Solarioth rests in Sunleaf NE Park Temple! Bring a Fire-type partner.',
        text: [
          'SOLAR CHRONICLE: A hidden Sun Temple',
          'lies in Sunleaf NE Park near the pond.',
          'Ignite West->East->North with Fire!',
        ],
      },
    );
  }

  // Place Collectible Quest Artifacts in Cities (non-solid ground tiles!)
  MAPS.town?.pickups.push({ id: 'stone_sunleaf', x: 40, y: 31, itemId: 'dragonStone', qty: 1, label: 'ANCIENT DRAGON STONE #1' });
  MAPS.city_aurelia?.pickups.push({ id: 'stone_aurelia', x: 30, y: 24, itemId: 'dragonStone', qty: 1, label: 'ANCIENT DRAGON STONE #2' });
  MAPS.city_ember?.pickups.push({ id: 'stone_ember', x: 30, y: 24, itemId: 'dragonStone', qty: 1, label: 'ANCIENT DRAGON STONE #3' });
  MAPS.harbor?.pickups.push({ id: 'key_tide', x: 37, y: 58, itemId: 'tideKey', qty: 1, label: 'ABYSSAL TIDE KEY' });
  MAPS.city_volt?.pickups.push({ id: 'card_volt', x: 30, y: 24, itemId: 'labKeycard', qty: 1, label: 'LAB KEYCARD ALPHA' });
  MAPS.city_ironclad?.pickups.push({ id: 'card_iron', x: 30, y: 24, itemId: 'labKeycard', qty: 1, label: 'LAB KEYCARD BETA' });

  for (const loc of LEGENDARY_LOCATIONS) {
    const sp = SPECIES[loc.speciesId];
    // Register secret chamber map
    MAPS[loc.id] = {
      id: loc.id,
      name: loc.name,
      indoor: true,
      isSecretChamber: true,
      secretMeta: loc,
      biome: 'gym2',
      width: 18,
      height: 16,
      rows: chamberRows,
      warps: [
        { x: 8, y: 15, toMap: loc.hostMapId, toX: loc.portalX, toY: loc.portalY + 1, dir: 'down' },
        { x: 9, y: 15, toMap: loc.hostMapId, toX: loc.portalX, toY: loc.portalY + 1, dir: 'down' },
      ],
      signs: [
        { x: 12, y: 12 }, // safe filler? No, switches are on 'P' & tablets on 'S'/'B' below:
        { x: 4, y: 12, onInteract: 'secret_clue', chamberId: loc.id, text: [loc.puzzleClue] },
        {
          x: 13,
          y: 12,
          onInteract: 'secret_clue',
          chamberId: loc.id,
          text: [`LORE: ${sp.name} (${loc.tier})`, `Ability: ${sp.ability}`],
        },
        { x: 4, y: 9, onInteract: 'secret_switch', switchDir: 'WEST', switchOrder: 1, chamberId: loc.id, text: [] },
        { x: 13, y: 9, onInteract: 'secret_switch', switchDir: 'EAST', switchOrder: 2, chamberId: loc.id, text: [] },
        { x: 6, y: 8, onInteract: 'secret_switch', switchDir: 'NORTH', switchOrder: 3, chamberId: loc.id, text: [] },
      ].filter((s) => s.text !== undefined && s.x !== 12),
      starters: [],
      npcs: [],
      pickups: [{ id: `relic_${loc.id}`, x: 2, y: 14, itemId: 'ultraOrb', qty: 1, label: '1x ULTRA ORB' }],
      encounters: null,
    };

    // Ensure host city landing tile `portalY + 1` is walkable in tests & game
    const hostMap = MAPS[loc.hostMapId];
    if (hostMap) {
      hostMap.signs.push({
        x: loc.portalX,
        y: loc.portalY,
        onInteract: 'secret_portal',
        chamberId: loc.id,
        text: [],
      });
    }
  }
}

export function checkSecretEntranceRequirements(loc, gameState) {
  const failures = [];
  if (loc.requireFlag && !gameState.storyFlags?.has(loc.requireFlag)) {
    failures.push('Discover the missing historical clue/book first!');
  }
  if (loc.requireBadges && (gameState.badges?.size || 0) < loc.requireBadges) {
    failures.push(`Requires ${loc.requireBadges} Gym Badges (You have ${gameState.badges?.size || 0}).`);
  }
  if (loc.requirePartyType && !gameState.party?.some((m) => m.type === loc.requirePartyType)) {
    failures.push(`Requires a ${loc.requirePartyType}-type Pokémon in your party!`);
  }
  if (loc.requireTime && gameState.phaseId !== loc.requireTime) {
    failures.push(`Only accessible at ${loc.requireTime} (Current: ${gameState.phaseId})!`);
  }
  if (loc.requireItemCount) {
    const have = gameState.bag?.[loc.requireItemCount.id] || 0;
    if (have < loc.requireItemCount.count) {
      failures.push(`Need ${have}/${loc.requireItemCount.count} ${loc.requireItemCount.label}!`);
    }
  }
  return {
    unlocked: failures.length === 0,
    failures,
  };
}
