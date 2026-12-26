import test from 'node:test';
import assert from 'node:assert/strict';

import { ITEMS, MOVES, SPECIES, createMonster, getTypeEffectiveness } from '../src/data.js';
import { MAPS, SOLID_TILES } from '../src/maps.js';
import {
  LEGENDARY_LOCATIONS,
  checkSecretEntranceRequirements,
} from '../src/legendarySystem.js';
import {
  SHOP_CATEGORIES,
  getCityTheme,
  getEffectiveItemPrice,
} from '../src/shopCatalog.js';
import { getActivitiesForCity } from '../src/cityActivities.js';
import { CITY_DIRECTORY } from '../src/worldCities.js';
import {
  generateCityTraffic,
  tickCityTraffic,
  SCHOOL_LESSONS,
  generateLivingNpcsForCity,
  getTimePhase,
  tickLivingNpcs,
} from '../src/livingNpcs.js';
import {
  attemptCapture,
  awardExperience,
  calculateDamage,
  chooseBestReplacementIdx,
  chooseEnemyMove,
  decideEnemyTurn,
  healParty,
  levelUpMonster,
  rollWildEncounter,
} from '../src/battleLogic.js';
import {
  createDefaultAiMemory,
  getReputationTier,
  recordCaughtSpecies,
  recordNpcMemory,
  recordWorldEvent,
} from '../src/aiMemory.js';
import { spawnRoamingWilds, tickRoamingWilds } from '../src/wildBehavior.js';
import {
  generateCompanionReply,
  generateDynamicAiMission,
  generateNpcReply,
} from '../serverAiService.js';
import {
  CITY_GATES,
  createGateBoss,
  generateAiObstacle,
  pickDynamicWeather,
} from '../src/aiDirector.js';
import {
  hashPassword,
  resolvePvpRound,
  sanitizeRoomCode,
  sanitizeUsername,
  verifyPassword,
} from '../serverLogic.js';

test('all species have valid 24x24 pixel sprites and valid learnset moves', () => {
  for (const [id, sp] of Object.entries(SPECIES)) {
    assert.equal(sp.sprite.length, 24, `${id} sprite should have 24 rows`);
    for (const row of sp.sprite) {
      assert.equal(row.length, 24, `${id} sprite row should have 24 cols`);
    }
    for (const entry of sp.learnset) {
      assert.ok(MOVES[entry.move], `${id} references unknown move ${entry.move}`);
    }
  }
});

test('all 23 maps (mega cities, shops, halls, hospitals, gyms, tournament, routes) have valid warps and NPCs', () => {
  for (const id of [
    'lab', 'town', 'harbor', 'skycrest',
    'hospital1', 'hospital2', 'hospital3',
    'shop_mart', 'shop_gear', 'shop_harbor', 'shop_skycrest',
    'library_sunleaf', 'dojo_sunleaf', 'cafe_sunleaf', 'lighthouse', 'guild_skycrest',
    'tournament', 'gym1', 'gym2',
    'route1', 'woods', 'lake', 'summit',
  ]) {
    assert.ok(MAPS[id], `missing map ${id}`);
  }
  assert.ok(MAPS.town.width * MAPS.town.height >= 6000);
  assert.ok(MAPS.skycrest.width * MAPS.skycrest.height >= 6000);
  assert.equal(SPECIES.ignisrex.rarity, 'RARE');
  assert.equal(SPECIES.glacifin.rarity, 'RARE');
  assert.equal(SPECIES.stormlynx.rarity, 'RARE');
  assert.equal(SPECIES.luminamoth.rarity, 'RARE');

  for (const [mapId, map] of Object.entries(MAPS)) {
    assert.equal(map.rows.length, map.height, `${mapId} height mismatch`);
    for (const row of map.rows) {
      assert.equal(row.length, map.width, `${mapId} row width mismatch`);
    }
    for (const warp of map.warps) {
      const dest = MAPS[warp.toMap];
      assert.ok(dest, `${mapId} warp points to missing map ${warp.toMap}`);
      const destTile = dest.rows[warp.toY][warp.toX];
      assert.equal(SOLID_TILES.has(destTile), false, `${mapId} warp lands on solid tile '${destTile}'`);
    }
    for (const npc of map.npcs) {
      const tile = map.rows[npc.y][npc.x];
      assert.equal(SOLID_TILES.has(tile), false, `NPC ${npc.id} stands on solid tile '${tile}'`);
    }
  }
});

test('type effectiveness and STAB damage calculation work as expected', () => {
  assert.equal(getTypeEffectiveness('Fire', 'Grass'), 2);
  assert.equal(getTypeEffectiveness('Water', 'Fire'), 2);
  assert.equal(getTypeEffectiveness('Grass', 'Water'), 2);
  assert.equal(getTypeEffectiveness('Fire', 'Water'), 0.5);

  const emberkit = createMonster('emberkit', 5);
  const sproutling = createMonster('sproutling', 5);
  const tidefin = createMonster('tidefin', 5);

  const superEff = calculateDamage(emberkit, sproutling, MOVES.ember, { rng: () => 0.5 });
  const resisted = calculateDamage(emberkit, tidefin, MOVES.ember, { rng: () => 0.5 });

  assert.equal(superEff.effectiveness, 2);
  assert.equal(resisted.effectiveness, 0.5);
  assert.ok(superEff.damage > resisted.damage);
});

test('experience gain levels up monsters and teaches new moves', () => {
  const emberkit = createMonster('emberkit', 4);
  assert.equal(emberkit.moves.some((m) => m.id === 'ember'), false);

  const foe = createMonster('voltkit', 10);
  const result = awardExperience(emberkit, foe, true);

  assert.ok(result.gainedXp > 0);
  assert.ok(emberkit.level >= 5);
  assert.ok(emberkit.moves.some((m) => m.id === 'ember'));
});

test('wild encounter rolling, capture, and healing work cleanly', () => {
  const wild = rollWildEncounter(MAPS.route1.encounters, () => 0.1);
  assert.ok(wild);
  assert.ok(SPECIES[wild.speciesId]);

  wild.hp = 1;
  const capture = attemptCapture(wild, 1.3, () => 0.05);
  assert.equal(capture.caught, true);

  wild.moves[0].pp = 0;
  healParty([wild]);
  assert.equal(wild.hp, wild.maxHp);
  assert.equal(wild.moves[0].pp, wild.moves[0].maxPp);
});

test('account password hashing and username/room sanitization work securely', () => {
  const hash = hashPassword('secret123');
  assert.equal(verifyPassword('secret123', hash), true);
  assert.equal(verifyPassword('wrongpass', hash), false);

  assert.equal(sanitizeUsername('Ash_01'), 'Ash_01');
  assert.equal(sanitizeUsername('ab'), null);
  assert.equal(sanitizeUsername('bad name!'), null);
  assert.equal(sanitizeRoomCode('  my room#1  '), 'MYROOM1');
});

test('PvP round resolver handles turn order, damage, fainting, and winner', () => {
  const strong = createMonster('emberkit', 12);
  const weak = createMonster('leafmite', 2);
  weak.hp = 1;

  const match = {
    players: [
      { username: 'Alice', party: [strong], activeIdx: 0, stages: { atk: 0, def: 0 } },
      { username: 'Bob', party: [weak], activeIdx: 0, stages: { atk: 0, def: 0 } },
    ],
  };

  const res = resolvePvpRound(
    match,
    { type: 'MOVE', moveId: 'ember' },
    { type: 'MOVE', moveId: 'tackle' },
    () => 0.5,
  );

  assert.equal(res.winner, 'Alice');
  assert.ok(res.events.some((e) => e.kind === 'ATTACK'));
  assert.ok(res.events.some((e) => e.kind === 'FAINT' && e.who === 'Bob'));
});

test('Smart Battle AI favors super-effective STAB moves and AI Director builds valid obstacles & gates', () => {
  const emberkit = createMonster('emberkit', 6);
  const sproutling = createMonster('sproutling', 6);
  const picked = chooseEnemyMove(emberkit, () => 0.1, sproutling);
  assert.equal(picked.id, 'ember');

  for (const gate of CITY_GATES) {
    const map = MAPS[gate.mapId];
    assert.ok(map, `gate ${gate.id} missing map`);
    assert.ok(gate.x >= 0 && gate.x + gate.width <= map.width);
    assert.ok(gate.y >= 0 && gate.y + gate.height <= map.height);
    const boss = createGateBoss(gate, 7);
    assert.ok(boss.level >= 8);
  }

  for (const r of [0.1, 0.5, 0.9]) {
    const obs = generateAiObstacle({ mapId: 'route1', playerLevel: 7, rng: () => r });
    assert.equal(obs.mapId, 'route1');
    assert.ok(['alpha_boss', 'ambush', 'riddle_barrier'].includes(obs.kind));
  }

  const w = pickDynamicWeather('summit');
  assert.equal(w.id, 'ember_storm');
});

test('18 Open-World cities, interiors, Syndicate Crimson HQ, and living NPC schedules work cleanly', () => {
  assert.equal(CITY_DIRECTORY.length, 18);
  for (const city of CITY_DIRECTORY) {
    const map = MAPS[city.id];
    assert.ok(map, `missing city map ${city.id}`);
    assert.equal(map.indoor, false);
    const spawnTile = map.rows[city.spawnY][city.spawnX];
    assert.equal(SOLID_TILES.has(spawnTile), false, `${city.id} fast travel spawn blocked by ${spawnTile}`);

    const citizens = generateLivingNpcsForCity(map);
    assert.ok(citizens.length >= 6, `${city.id} should populate living NPCs`);
    const phase = getTimePhase(600);
    tickLivingNpcs(citizens, map, { x: city.spawnX, y: city.spawnY }, phase, 1);
    for (const c of citizens) {
      assert.equal(SOLID_TILES.has(map.rows[c.y][c.x]), false, `living NPC ${c.id} on solid tile`);
      assert.ok(c.dialogueFn(phase).length >= 1);
    }
  }

  assert.ok(MAPS.syndicate_hideout);
  assert.ok(MAPS.syndicate_vault);
  assert.ok(SCHOOL_LESSONS.length >= 4);
  assert.equal(getTimePhase(1320).id, 'NIGHT');
  assert.equal(getTimePhase(420).id, 'MORNING');
});

test('monsters learn a brand-new attack on every single level up', () => {
  for (const spId of ['emberkit', 'tidefin', 'sproutling', 'voltkit']) {
    const mon = createMonster(spId, 4);
    const seen = new Set();
    for (let lv = 5; lv <= 14; lv += 1) {
      const res = levelUpMonster(mon);
      assert.equal(res.level, lv);
      assert.ok(res.learnedMove, `${spId} should learn a new attack at Lv.${lv}`);
      assert.equal(seen.has(res.learnedMove), false, `${spId} repeated ${res.learnedMove} at Lv.${lv}`);
      seen.add(res.learnedMove);
      assert.ok(mon.moves.length <= 4);
    }
    assert.equal(seen.size, 10);
  }
});

test('Advanced AI: Boss Battle AI, Wild Pokemon Behavior, Companion, NPC Memory & Dynamic Missions', async () => {
  // 1. Intelligent Battle AI: healing + strategic type counter switching
  const ember = createMonster('emberkit', 10);
  const storm = createMonster('stormlynx', 12);
  const playerWater = createMonster('tidefin', 10);

  // Low HP Boss chooses HEAL
  ember.hp = Math.floor(ember.maxHp * 0.2);
  const healAct = decideEnemyTurn({
    enemyMon: ember,
    playerMon: playerWater,
    enemyParty: [ember, storm],
    enemyIdx: 0,
    isTrainer: true,
    isBoss: true,
    potionsLeft: 2,
    rng: () => 0.1,
  });
  assert.equal(healAct.type, 'HEAL');

  // Disadvantaged active monster switches to Stormlynx counter
  ember.hp = ember.maxHp;
  const switchAct = decideEnemyTurn({
    enemyMon: ember,
    playerMon: playerWater,
    enemyParty: [ember, storm],
    enemyIdx: 0,
    isTrainer: true,
    isBoss: true,
    potionsLeft: 0,
    rng: () => 0.1,
  });
  assert.equal(switchAct.type, 'SWITCH');
  assert.equal(switchAct.switchIdx, 1);
  assert.equal(chooseBestReplacementIdx([ember, storm], playerWater, 0), 1);

  // 2. Wild Pokemon behaviors & AI Memory recognition
  const mem = createDefaultAiMemory();
  recordCaughtSpecies(mem, 'voltkit');
  recordNpcMemory(mem, 'guide_town', 'Badges', 5);
  recordWorldEvent(mem, 'Won Solar Badge', 35);
  assert.equal(getReputationTier(mem.reputation), 'HERO');
  assert.equal(mem.npcMemories.guide_town.talks, 1);

  const wilds = spawnRoamingWilds(MAPS.route1, mem, 4);
  assert.ok(wilds.length >= 2);
  tickRoamingWilds(wilds, MAPS.route1, { x: 21, y: 20 }, { id: 'DAY', label: 'DAY' }, { id: 'clear' }, mem, 60);

  // 3. Server AI Companion, NPC Chat & Dynamic Missions
  const compWater = await generateCompanionReply({
    question: 'Which Pokemon should I use against a Water-type?',
    context: { mapName: 'Sunleaf', party: [storm], badges: ['solar'] },
  });
  assert.ok(compWater.answer.includes('Electric') || compWater.answer.includes('Grass'));

  const compLoc = await generateCompanionReply({
    question: 'Where can I find Glacifin?',
    context: { mapName: 'Sunleaf', party: [], badges: [] },
  });
  assert.ok(compLoc.answer.includes('GLACIFIN'));

  const npcRes = await generateNpcReply({
    npcName: 'PROF. ALDER',
    npcRole: 'professor',
    personality: 'wise',
    cityName: 'Sunleaf Metropolis',
    playerMessage: 'How is my reputation?',
    context: { reputation: mem.reputation, badges: ['solar'], npcMemory: mem.npcMemories.guide_town },
  });
  assert.ok(npcRes.reply.length > 10);

  const mission = await generateDynamicAiMission({ mapId: 'harbor', playerLevel: 9, badges: ['solar'] });
  assert.equal(mission.mapId, 'harbor');
  assert.ok(mission.title.length > 3);
  assert.ok(mission.rewardMoney >= 250);
});

test('All Pokemon Centers use 22x18 layout with Nurse, Mart Kiosk, PC Storage & valid Warps', () => {
  const centers = Object.values(MAPS).filter((m) => m.biome === 'hospital');
  assert.ok(centers.length >= 17);
  for (const c of centers) {
    assert.equal(c.width, 22, `${c.id} width should be 22`);
    assert.equal(c.height, 18, `${c.id} height should be 18`);
    assert.equal(c.rows[7][10], 'H');
    assert.equal(c.rows[2][5], 'M');
    assert.equal(c.rows[17][10], 'D');
    assert.ok(c.npcs.some((n) => n.onInteract === 'heal' && n.x === 10 && n.y === 6));
    assert.ok(c.npcs.some((n) => n.onInteract === 'shop' && n.x === 3 && n.y === 8));
    assert.ok(c.signs.some((s) => s.onInteract === 'pc_storage'));
    assert.ok(c.signs.some((s) => s.onInteract === 'nurse_counter'));
  }
});

test('16 Exclusive Legendary Locations have secret chambers, passive abilities & never spawn in wild grass', () => {
  assert.equal(LEGENDARY_LOCATIONS.length, 16);
  const exclusiveIds = new Set(LEGENDARY_LOCATIONS.map((l) => l.speciesId));
  assert.equal(exclusiveIds.size, 16);

  // Never in normal wild encounters
  for (const map of Object.values(MAPS)) {
    if (!map.encounters) continue;
    for (const table of Object.values(map.encounters)) {
      if (!Array.isArray(table)) continue;
      for (const entry of table) {
        assert.equal(exclusiveIds.has(entry.speciesId), false, `${entry.speciesId} must NOT appear in ${map.id} wild grass`);
      }
    }
  }

  for (const loc of LEGENDARY_LOCATIONS) {
    const sp = SPECIES[loc.speciesId];
    assert.ok(sp && sp.exclusive && sp.ability, `${loc.speciesId} needs exclusive flag & ability`);
    const chamber = MAPS[loc.id];
    assert.ok(chamber && chamber.isSecretChamber, `${loc.id} map missing`);
    assert.equal(chamber.width, 18);
    assert.equal(chamber.height, 16);
    const ret = chamber.warps[0];
    const host = MAPS[ret.toMap];
    assert.ok(host, `${loc.id} missing hostMap ${ret.toMap}`);
    assert.equal(SOLID_TILES.has(host.rows[ret.toY][ret.toX]), false, `${loc.id} return tile blocked in ${ret.toMap}`);
    if (loc.puzzleType === 'sequence') {
      const seq = loc.puzzleClue.match(/\b(WEST|EAST|NORTH)\b/g);
      assert.ok(seq && seq.length >= 3, `${loc.id} clue must encode 3 switch directions`);
    }
  }
});

test('Legendary requirement gating blocks shortcuts & unlocks when quest conditions are met', () => {
  const dragonLoc = LEGENDARY_LOCATIONS.find((l) => l.id === 'secret_dragon_cave');
  const blocked = checkSecretEntranceRequirements(dragonLoc, {
    storyFlags: new Set(),
    badges: new Set(),
    party: [],
    bag: { dragonStone: 1 },
    phaseId: 'DAY',
  });
  assert.equal(blocked.unlocked, false);
  assert.ok(blocked.failures.length >= 2);

  const unlocked = checkSecretEntranceRequirements(dragonLoc, {
    storyFlags: new Set(['dragon_book_read']),
    badges: new Set(),
    party: [],
    bag: { dragonStone: 3 },
    phaseId: 'DAY',
  });
  assert.equal(unlocked.unlocked, true);

  const starLoc = LEGENDARY_LOCATIONS.find((l) => l.id === 'secret_star_crag');
  const dayBlocked = checkSecretEntranceRequirements(starLoc, {
    storyFlags: new Set(['crimson_syndicate_defeated']),
    badges: new Set(['a', 'b', 'c', 'd', 'e', 'f']),
    party: [],
    bag: {},
    phaseId: 'DAY',
  });
  assert.equal(dayBlocked.unlocked, false);

  const nightUnlocked = checkSecretEntranceRequirements(starLoc, {
    storyFlags: new Set(['crimson_syndicate_defeated']),
    badges: new Set(['a', 'b', 'c', 'd', 'e', 'f']),
    party: [],
    bag: {},
    phaseId: 'NIGHT',
  });
  assert.equal(nightUnlocked.unlocked, true);
});

test('All 30 shop categories are enterable in cities with valid stock, dynamic pricing & 72 city activities', () => {
  const placedCats = new Set();
  for (const map of Object.values(MAPS)) {
    if (map.shopCategory) {
      placedCats.add(map.shopCategory);
      const clerk = map.npcs.find((n) => n.onInteract === 'shop');
      assert.ok(clerk, `${map.id} missing shopkeeper NPC`);
      for (const itemId of clerk.shopInventory || []) {
        assert.ok(ITEMS[itemId], `${map.id} stocks missing item ${itemId}`);
      }
    }
  }

  for (const catId of Object.keys(SHOP_CATEGORIES)) {
    assert.ok(placedCats.has(catId), `Shop category '${catId}' should be placed in at least one enterable city building`);
  }
  assert.ok(placedCats.size >= 30, `Expected >=30 shop categories, found ${placedCats.size}`);

  const cheapOrb = getEffectiveItemPrice('orb', 'city_meadow', 0.88);
  const luxOrb = getEffectiveItemPrice('orb', 'city_celestia', 1.2);
  assert.ok(luxOrb > cheapOrb);

  let totalActivities = 0;
  for (const city of CITY_DIRECTORY) {
    const theme = getCityTheme(city.id);
    assert.ok(theme && theme.archStyle && theme.bgmTrack && theme.roadStyle && theme.treeStyle);
    const acts = getActivitiesForCity(city.id);
    assert.equal(acts.length, 4, `${city.id} should have 4 unique activities`);
    totalActivities += acts.length;

    const map = MAPS[city.id];
    const traffic = generateCityTraffic(map);
    assert.ok(traffic.length >= 1, `${city.id} should have traffic lanes`);
    tickCityTraffic(traffic);
    const npcs = generateLivingNpcsForCity(map);
    assert.ok(npcs.some((n) => Boolean(n.partnerSpeciesId)), `${city.id} should spawn partner-walking NPCs`);
  }
  assert.equal(totalActivities, 72);
});
