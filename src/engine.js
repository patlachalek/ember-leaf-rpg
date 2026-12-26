import { ITEMS, MOVES, SPECIES, TYPE_COLORS, createMonster } from './data.js';
import { MAPS, SOLID_TILES, TILE_SIZE } from './maps.js';
import { CITY_DIRECTORY } from './worldCities.js';
import {
  SCHOOL_LESSONS,
  SYNDICATE_CHAPTERS,
  generateCityTraffic,
  generateLivingNpcsForCity,
  getTimePhase,
  rollCityRandomEvent,
  tickCityTraffic,
  tickLivingNpcs,
} from './livingNpcs.js';
import { createSpriteCache, drawCharacter, drawPickupOrb, drawTile } from './sprites.js';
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
} from './battleLogic.js';
import {
  PERSONALITY_BY_ROLE,
  createDefaultAiMemory,
  getReputationTier,
  normalizeAiMemory,
  recordCaughtSpecies,
  recordNpcMemory,
  recordPlayerBattleAction,
  recordWorldEvent,
} from './aiMemory.js';
import {
  getWildStateIcon,
  spawnRoamingWilds,
  tickRoamingWilds,
} from './wildBehavior.js';
import {
  CITY_GATES,
  WEATHERS,
  createGateBoss,
  generateAiObstacle,
  pickDynamicWeather,
} from './aiDirector.js';
import {
  LEGENDARY_LOCATIONS,
  checkSecretEntranceRequirements,
} from './legendarySystem.js';
import {
  CITY_THEMES,
  SHOP_CATEGORIES,
  SHOP_SERVICE_LABELS,
  getCityTheme,
  getEffectiveItemPrice,
} from './shopCatalog.js';
import { getActivitiesForCity } from './cityActivities.js';

export const SCREEN_W = 720;
export const SCREEN_H = 480;
const WORLD_SCALE = 3;
const VIEW_W = 240;
const VIEW_H = 160;
const SAVE_KEY = 'emberleaf_save_v1';
const UI_FONT = '"Segoe UI", system-ui, -apple-system, sans-serif';

const DIR_DELTA = {
  up: { dx: 0, dy: -1 },
  down: { dx: 0, dy: 1 },
  left: { dx: -1, dy: 0 },
  right: { dx: 1, dy: 0 },
};

function drawRoundRect(ctx, x, y, w, h, r, fill, stroke, lineWidth = 1) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}

function drawGbaBox(ctx, x, y, w, h, fill = '#f8fafc', rim = '#475569') {
  drawRoundRect(ctx, x, y, w, h, 10, '#1e293b', null);
  drawRoundRect(ctx, x + 3, y + 3, w - 6, h - 6, 8, rim, null);
  drawRoundRect(ctx, x + 7, y + 7, w - 14, h - 14, 6, fill, null);
}

function hpColor(ratio) {
  if (ratio > 0.5) return '#38d36b';
  if (ratio > 0.22) return '#f4c542';
  return '#e64b4b';
}

export class EmberLeafGame {
  constructor(canvas, audio, net = null, renderer3d = null) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
    this.audio = audio;
    this.net = net;
    this.renderer3d = renderer3d;
    this.sprites = createSpriteCache();

    this.animTick = 0;
    this.heldDirs = [];
    this.heldKeys = new Set();
    this.justPressed = new Set();

    this.hasSave = this.checkSaveExists();
    this.titleCursor = 0;
    this.mode = 'TITLE';
    this.peers = new Map();

    this.resetWorldState();
  }

  resetWorldState() {
    this.mapId = 'lab';
    this.player = {
      x: 6,
      y: 6,
      dir: 'up',
      moving: false,
      hop: false,
      fromX: 6,
      fromY: 6,
      moveProgress: 0,
      stepCount: 0,
    };
    this.follower = { x: 6, y: 7, fromX: 6, fromY: 7, dir: 'up' };
    this.party = [];
    this.pcBox = [];
    this.bag = { potion: 3, orb: 5 };
    this.money = 300;
    this.collectedPickups = new Set();
    this.defeatedTrainers = new Set();
    this.badges = new Set();
    this.storyFlags = new Set();
    this.discoveredCities = new Set(['town']);
    this.seenIntro = false;

    this.dialogue = null;
    this.starterPrompt = null;
    this.shopState = null;
    this.pcState = null;
    this.healPrompt = null;
    this.riddlePrompt = null;
    this.schoolQuiz = null;
    this.chamberSwitches = {};
    this.discoveredClues = [];
    this.completedActivities = new Set();
    this.cityTraffic = [];
    this.bikeActive = false;
    this.activityCursor = 0;
    this.cookingPrompt = null;
    this.legendaryRiddle = null;
    this.legendCapturePrompt = null;
    this.journalCursor = 0;
    this.aiObstacles = [];
    this.livingNpcs = [];
    this.roamingWilds = [];
    this.aiMemory = createDefaultAiMemory();
    this.lastInteractedNpc = null;
    this.onAiUpdate = null;
    this.worldTime = 560; // Start 9:20 AM Day
    this.worldMapCursor = 0;
    this.weather = WEATHERS[0];
    this.partyCursor = 0;
    this.partySwapSource = null;
    this.transition = null;
    this.battle = null;
    this.overworldParticles = [];
    this.zoneBanner = { text: MAPS.lab.name, timer: 90 };
  }

  checkSaveExists() {
    try {
      return typeof localStorage !== 'undefined' && Boolean(localStorage.getItem(SAVE_KEY));
    } catch {
      return false;
    }
  }

  exportSave() {
    return {
      mapId: this.mapId,
      x: this.player.x,
      y: this.player.y,
      dir: this.player.dir,
      party: this.party,
      pcBox: this.pcBox,
      bag: this.bag,
      money: this.money,
      collectedPickups: [...this.collectedPickups],
      defeatedTrainers: [...this.defeatedTrainers],
      badges: [...this.badges],
      storyFlags: [...this.storyFlags],
      discoveredCities: [...this.discoveredCities],
      chamberSwitches: this.chamberSwitches,
      discoveredClues: this.discoveredClues,
      completedActivities: [...this.completedActivities],
      bikeActive: this.bikeActive,
      worldTime: this.worldTime,
      aiMemory: this.aiMemory,
      seenIntro: this.seenIntro,
    };
  }

  importSave(data) {
    if (!data) return false;
    this.mapId = MAPS[data.mapId] ? data.mapId : 'lab';
    this.player.x = data.x ?? 6;
    this.player.y = data.y ?? 6;
    this.player.fromX = this.player.x;
    this.player.fromY = this.player.y;
    this.player.dir = data.dir ?? 'up';
    this.player.moving = false;
    this.follower = {
      x: this.player.x,
      y: this.player.y,
      fromX: this.player.x,
      fromY: this.player.y,
      dir: this.player.dir,
    };
    this.party = Array.isArray(data.party) ? data.party : [];
    this.pcBox = Array.isArray(data.pcBox) ? data.pcBox : [];
    this.bag = data.bag ?? { potion: 3, orb: 5 };
    this.money = data.money ?? 300;
    this.collectedPickups = new Set(data.collectedPickups ?? []);
    this.defeatedTrainers = new Set(data.defeatedTrainers ?? []);
    this.badges = new Set(data.badges ?? []);
    this.storyFlags = new Set(data.storyFlags ?? []);
    this.discoveredCities = new Set(data.discoveredCities ?? ['town']);
    if (CITY_DIRECTORY.some((c) => c.id === this.mapId)) this.discoveredCities.add(this.mapId);
    this.chamberSwitches = data.chamberSwitches && typeof data.chamberSwitches === 'object' ? { ...data.chamberSwitches } : {};
    this.discoveredClues = Array.isArray(data.discoveredClues) ? [...data.discoveredClues] : [];
    this.completedActivities = new Set(Array.isArray(data.completedActivities) ? data.completedActivities : []);
    this.bikeActive = Boolean(data.bikeActive && (this.bag?.turboBike || 0) > 0);
    this.cityTraffic = generateCityTraffic(MAPS[this.mapId]);
    this.worldTime = Number.isFinite(data.worldTime) ? data.worldTime : 560;
    this.aiMemory = normalizeAiMemory(data.aiMemory);
    if (this.net?.username) this.aiMemory.playerName = this.net.username;
    this.livingNpcs = generateLivingNpcsForCity(MAPS[this.mapId]);
    this.roamingWilds = spawnRoamingWilds(MAPS[this.mapId], this.aiMemory);
    this.seenIntro = Boolean(data.seenIntro);
    this.zoneBanner = { text: MAPS[this.mapId].name, timer: 90 };
    this.mode = 'OVERWORLD';
    if (this.party.length === 0 && this.mapId === 'lab' && !this.seenIntro) {
      this.seenIntro = true;
      this.openDialogue([
        'PROF. ALDER: Welcome to my lab!',
        'Today you choose your partner.',
        'Check the 3 orbs on the table',
        'to pick EMBERKIT, TIDEFIN,',
        'or SPROUTLING!',
      ]);
    }
    this.syncNetState(true);
    return true;
  }

  setPeers(peerList) {
    const myName = this.net?.username?.toLowerCase();
    const nextKeys = new Set();
    for (const p of peerList || []) {
      const key = p.username.toLowerCase();
      if (key === myName) continue;
      nextKeys.add(key);
      const existing = this.peers.get(key);
      if (existing && existing.mapId === p.mapId) {
        existing.targetX = p.x;
        existing.targetY = p.y;
        existing.dir = p.dir;
        existing.leadSpecies = p.leadSpecies;
        existing.leadLevel = p.leadLevel;
        existing.badges = p.badges || [];
        existing.inBattle = p.inBattle;
      } else {
        this.peers.set(key, {
          username: p.username,
          mapId: p.mapId,
          renderX: p.x,
          renderY: p.y,
          targetX: p.x,
          targetY: p.y,
          prevX: p.x,
          prevY: p.y,
          dir: p.dir,
          leadSpecies: p.leadSpecies,
          leadLevel: p.leadLevel,
          badges: p.badges || [],
          inBattle: p.inBattle,
        });
      }
    }
    for (const key of this.peers.keys()) {
      if (!nextKeys.has(key)) this.peers.delete(key);
    }
  }

  syncNetState(force = false) {
    if (!this.net || !this.net.token) return;
    const lead = this.party[0];
    this.net.sendState(
      {
        mapId: this.mapId,
        x: this.player.x,
        y: this.player.y,
        dir: this.player.dir,
        leadSpecies: lead?.speciesId || null,
        leadLevel: lead?.level || 0,
        badges: [...this.badges],
      },
      force,
    );
  }

  saveGame() {
    try {
      const payload = this.exportSave();
      if (this.net && this.net.token) {
        this.net.saveCloud(payload);
      }
      if (typeof localStorage === 'undefined' || this.party.length === 0) return;
      localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
      this.hasSave = true;
    } catch {
      // Ignore storage quota errors
    }
  }

  loadGame() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      return this.importSave(JSON.parse(raw));
    } catch {
      return false;
    }
  }

  onKeyDown(code) {
    this.audio.unlock();
    this.heldKeys.add(code);
    const dirMap = {
      ArrowUp: 'up',
      KeyW: 'up',
      ArrowDown: 'down',
      KeyS: 'down',
      ArrowLeft: 'left',
      KeyA: 'left',
      ArrowRight: 'right',
      KeyD: 'right',
    };
    const dir = dirMap[code];
    if (dir && !this.heldDirs.includes(dir)) {
      this.heldDirs.push(dir);
    }
    this.justPressed.add(code);
  }

  onKeyUp(code) {
    this.heldKeys.delete(code);
    const dirMap = {
      ArrowUp: 'up',
      KeyW: 'up',
      ArrowDown: 'down',
      KeyS: 'down',
      ArrowLeft: 'left',
      KeyA: 'left',
      ArrowRight: 'right',
      KeyD: 'right',
    };
    const dir = dirMap[code];
    if (dir) {
      this.heldDirs = this.heldDirs.filter((d) => d !== dir);
    }
  }

  consumeAction(type) {
    const sets = {
      a: ['KeyZ', 'Enter', 'Space'],
      b: ['KeyX', 'Escape'],
      party: ['KeyP', 'KeyM'],
      quests: ['KeyQ'],
      journal: ['KeyY'],
      activities: ['KeyV'],
      bike: ['KeyB'],
      ai: ['KeyG'],
      worldmap: ['KeyT'],
      snapcam: ['KeyC'],
      up: ['ArrowUp', 'KeyW'],
      down: ['ArrowDown', 'KeyS'],
      left: ['ArrowLeft', 'KeyA'],
      right: ['ArrowRight', 'KeyD'],
    };
    const keys = sets[type] || [];
    for (const k of keys) {
      if (this.justPressed.has(k)) {
        this.justPressed.delete(k);
        return true;
      }
    }
    return false;
  }

  openDialogue(lines, onComplete = null) {
    this.dialogue = {
      pages: [],
      index: 0,
      onComplete,
    };
    for (let i = 0; i < lines.length; i += 2) {
      this.dialogue.pages.push([lines[i], lines[i + 1] || '']);
    }
    this.mode = 'DIALOGUE';
  }

  startTransition(callback) {
    this.transition = { timer: 0, duration: 24, swapped: false, callback };
    this.mode = 'TRANSITION';
  }

  update() {
    this.animTick += 1;
    if (this.zoneBanner && this.zoneBanner.timer > 0) {
      this.zoneBanner.timer -= 1;
    }

    switch (this.mode) {
      case 'TITLE':
        this.updateTitle();
        break;
      case 'TRANSITION':
        this.updateTransition();
        break;
      case 'DIALOGUE':
        this.updateDialogue();
        break;
      case 'STARTER_CONFIRM':
        this.updateStarterConfirm();
        break;
      case 'PARTY':
        this.updatePartyMenu();
        break;
      case 'QUESTS':
        if (this.consumeAction('b') || this.consumeAction('quests') || this.consumeAction('a')) {
          this.audio.blip();
          this.mode = 'OVERWORLD';
        }
        break;
      case 'LEGENDARY_JOURNAL':
        this.updateLegendaryJournal();
        break;
      case 'CITY_ACTIVITIES':
        this.updateCityActivities();
        break;
      case 'COOKING_CONTEST':
        this.updateCookingContest();
        break;
      case 'CHAMBER_RIDDLE':
        this.updateChamberRiddle();
        break;
      case 'LEGEND_CAPTURE_CHALLENGE':
        this.updateLegendCaptureChallenge();
        break;
      case 'WORLD_MAP':
        this.updateWorldMap();
        break;
      case 'SHOP':
        this.updateShop();
        break;
      case 'PC_STORAGE':
        this.updatePcStorage();
        break;
      case 'HEAL_CONFIRM':
        this.updateHealConfirm();
        break;
      case 'RIDDLE':
        this.updateRiddle();
        break;
      case 'SCHOOL_QUIZ':
        this.updateSchoolQuiz();
        break;
      case 'BATTLE':
        this.updateBattle();
        break;
      case 'OVERWORLD':
      default:
        this.updateOverworld();
        break;
    }

    this.justPressed.clear();
  }

  updateTitle() {
    if (this.hasSave && (this.consumeAction('up') || this.consumeAction('down'))) {
      this.titleCursor = 1 - this.titleCursor;
      this.audio.blip();
    }
    if (this.consumeAction('a')) {
      this.audio.confirm();
      if (this.hasSave && this.titleCursor === 0) {
        this.loadGame();
        this.mode = 'OVERWORLD';
      } else {
        this.resetWorldState();
        this.mode = 'OVERWORLD';
        this.seenIntro = true;
        this.openDialogue([
          "PROF. ALDER: Welcome to my lab!",
          'Today you choose your partner.',
          'Check the 3 orbs on the table',
          'to pick EMBERKIT, TIDEFIN,',
          'or SPROUTLING!',
        ]);
      }
    }
  }

  updateTransition() {
    const t = this.transition;
    t.timer += 1;
    if (!t.swapped && t.timer >= t.duration / 2) {
      t.swapped = true;
      t.callback();
    }
    if (t.timer >= t.duration) {
      this.transition = null;
      if (this.mode === 'TRANSITION') {
        this.mode = 'OVERWORLD';
      }
    }
  }

  updateDialogue() {
    if (this.consumeAction('a') || this.consumeAction('b')) {
      this.audio.blip();
      this.dialogue.index += 1;
      if (this.dialogue.index >= this.dialogue.pages.length) {
        const cb = this.dialogue.onComplete;
        this.dialogue = null;
        this.mode = 'OVERWORLD';
        if (cb) cb();
      }
    }
  }

  updateStarterConfirm() {
    if (this.consumeAction('left') || this.consumeAction('right') || this.consumeAction('up') || this.consumeAction('down')) {
      this.starterPrompt.cursor = 1 - this.starterPrompt.cursor;
      this.audio.blip();
    }
    if (this.consumeAction('b')) {
      this.audio.blip();
      this.starterPrompt = null;
      this.mode = 'OVERWORLD';
      return;
    }
    if (this.consumeAction('a')) {
      if (this.starterPrompt.cursor === 1) {
        this.audio.blip();
        this.starterPrompt = null;
        this.mode = 'OVERWORLD';
        return;
      }
      const spId = this.starterPrompt.speciesId;
      this.starterPrompt = null;
      const starter = createMonster(spId, 5);
      this.party.push(starter);
      this.follower = {
        x: this.player.x,
        y: this.player.y,
        fromX: this.player.x,
        fromY: this.player.y,
        dir: this.player.dir,
      };
      this.audio.levelUp();
      this.saveGame();
      this.openDialogue([
        `You chose ${starter.name}!`,
        'Prof. Alder handed you 5 ORBs!',
        'Head south through the door',
        'to explore Sunleaf & Route 1!',
      ]);
    }
  }

  updatePartyMenu() {
    if (this.consumeAction('b') || this.consumeAction('party')) {
      this.audio.blip();
      this.partySwapSource = null;
      this.mode = 'OVERWORLD';
      return;
    }
    if (this.party.length === 0) return;
    if (this.consumeAction('up')) {
      this.partyCursor = (this.partyCursor - 1 + this.party.length) % this.party.length;
      this.audio.blip();
    } else if (this.consumeAction('down')) {
      this.partyCursor = (this.partyCursor + 1) % this.party.length;
      this.audio.blip();
    } else if (this.consumeAction('a')) {
      this.audio.confirm();
      if (this.partySwapSource === null) {
        this.partySwapSource = this.partyCursor;
      } else {
        const tmp = this.party[this.partySwapSource];
        this.party[this.partySwapSource] = this.party[this.partyCursor];
        this.party[this.partyCursor] = tmp;
        this.partySwapSource = null;
        this.saveGame();
      }
    } else if (this.justPressed.has('KeyE')) {
      this.justPressed.delete('KeyE');
      if ((this.bag.rareCandy || 0) > 0 && this.party[this.partyCursor]) {
        const mon = this.party[this.partyCursor];
        if (mon.level >= 50) {
          this.audio.bump();
          return;
        }
        this.bag.rareCandy -= 1;
        const { level, learnedMove } = levelUpMonster(mon);
        this.audio.levelUp();
        this.saveGame();
        this.openDialogue([
          `${mon.name} leveled up to Lv.${level}!`,
          learnedMove ? `${mon.name} learned ${learnedMove}!` : 'Stats grew stronger!',
        ]);
      } else {
        this.audio.bump();
      }
    } else if (this.justPressed.has('KeyF')) {
      this.justPressed.delete('KeyF');
      this.useBoosterOrStoneOnParty(this.party[this.partyCursor]);
    }
  }

  useBoosterOrStoneOnParty(mon) {
    if (!mon) return;
    const usableOrder = [
      'fireStone', 'waterStone', 'leafStone', 'thunderStone', 'sunCrown',
      'powerHerb', 'ironPlate', 'swiftFeather', 'silkScarf', 'plushDoll',
      'maxRestore', 'hyperPotion', 'superPotion', 'berryLatte', 'lavaCookie', 'casteliaCone', 'berryTart', 'sitrusBerry', 'oranBerry', 'freshWater', 'potion',
    ];
    for (const id of usableOrder) {
      if ((this.bag[id] || 0) <= 0) continue;
      const it = ITEMS[id];
      if (!it) continue;
      if (it.stoneType) {
        if (it.stoneType !== 'ANY' && mon.type !== it.stoneType) continue;
        this.bag[id] -= 1;
        if (this.bag[id] <= 0) delete this.bag[id];
        const lvRes = mon.level < 50 ? levelUpMonster(mon) : { level: mon.level, learnedMove: null };
        mon.atk += 3;
        mon.def += 2;
        mon.spd += 2;
        this.audio.levelUp();
        this.saveGame();
        this.openDialogue([
          `${it.name} empowered ${mon.name} to Lv.${lvRes.level}!`,
          lvRes.learnedMove ? `Learned ${lvRes.learnedMove} & stats surged!` : 'Permanent stats surged!',
        ]);
        return;
      }
      if (it.permStat) {
        this.bag[id] -= 1;
        if (this.bag[id] <= 0) delete this.bag[id];
        if (it.permStat === 'maxHp') {
          mon.maxHp += it.permAmt;
          mon.hp += it.permAmt;
        } else {
          mon[it.permStat] += it.permAmt;
        }
        this.audio.levelUp();
        this.saveGame();
        this.openDialogue([`${it.name} boosted ${mon.name}'s ${it.permStat.toUpperCase()} +${it.permAmt}!`]);
        return;
      }
      if (it.heal && mon.hp < mon.maxHp) {
        this.bag[id] -= 1;
        if (this.bag[id] <= 0) delete this.bag[id];
        mon.hp = Math.min(mon.maxHp, mon.hp + it.heal);
        if (it.fullPp) {
          for (const mv of mon.moves) mv.pp = mv.maxPp;
        }
        this.audio.heal();
        this.saveGame();
        this.openDialogue([`${mon.name} enjoyed ${it.name}! HP ${mon.hp}/${mon.maxHp}`]);
        return;
      }
    }
    this.audio.bump();
  }

  updateShop() {
    const s = this.shopState;
    if (!s) {
      this.mode = 'OVERWORLD';
      return;
    }
    if (!s.tab) s.tab = 'BUY';
    const tabs = s.serviceType ? ['BUY', 'SELL', 'SERVICE'] : ['BUY', 'SELL'];
    if (this.consumeAction('b')) {
      this.audio.blip();
      this.shopState = null;
      this.mode = 'OVERWORLD';
      return;
    }
    const sellList = Object.keys(this.bag).filter((id) => (this.bag[id] || 0) > 0 && ITEMS[id] && ITEMS[id].price > 0);
    const serviceList = s.serviceType === 'tm_tutor'
      ? (s.tmCatalog || [])
      : s.serviceType
        ? [{ id: s.serviceType, label: SHOP_SERVICE_LABELS[s.serviceType] || 'Special Shop Service' }]
        : [];
    const activeList = s.tab === 'BUY' ? s.items : s.tab === 'SELL' ? sellList : serviceList;

    if (this.consumeAction('left') || this.consumeAction('right')) {
      const nextIdx = (tabs.indexOf(s.tab) + (this.justPressed.has('KeyA') || this.justPressed.has('ArrowLeft') ? tabs.length - 1 : 1)) % tabs.length;
      s.tab = tabs[nextIdx];
      s.cursor = 0;
      s.notice =
        s.tab === 'SELL'
          ? 'Select any item to SELL for 50% value (Relics sell high!).'
          : s.tab === 'SERVICE'
            ? 'Activate special shop services here!'
            : '';
      this.audio.blip();
      return;
    }
    if (activeList.length === 0) return;
    if (this.consumeAction('up')) {
      s.cursor = (s.cursor - 1 + activeList.length) % activeList.length;
      s.notice = '';
      this.audio.blip();
    } else if (this.consumeAction('down')) {
      s.cursor = (s.cursor + 1) % activeList.length;
      s.notice = '';
      this.audio.blip();
    } else if (this.consumeAction('a')) {
      if (s.tab === 'SERVICE') {
        this.executeShopService(s, activeList[s.cursor]);
        return;
      }
      const itemId = activeList[s.cursor];
      const item = ITEMS[itemId];
      if (!item) return;
      if (s.tab === 'BUY') {
        const reqB = item.requireBadges || 0;
        if (this.badges.size < reqB) {
          s.notice = `Locked! Earn ${reqB} Gym Badges to unlock ${item.name}.`;
          this.audio.bump();
          return;
        }
        const unitPrice = getEffectiveItemPrice(itemId, s.hostMapId || this.mapId, s.priceMult || 1.0);
        if (this.money < unitPrice) {
          s.notice = `Need $${unitPrice}! Battle trainers or complete City Activities (V).`;
          this.audio.bump();
          return;
        }
        this.money -= unitPrice;
        this.bag[itemId] = (this.bag[itemId] || 0) + 1;
        if (itemId === 'turboBike') {
          this.bikeActive = true;
          s.notice = `Bought TURBO BIKE! Press B in cities to ride 1.7x faster!`;
        } else if (item.permStat || item.stoneType) {
          s.notice = `Bought 1x ${item.name}! Open Party (P) & press F to apply!`;
        } else {
          s.notice = `Bought 1x ${item.name} for $${unitPrice}!`;
        }
      } else {
        const rawHalf = Math.max(25, Math.floor(item.price / 2));
        const sellVal = item.sellBonus ? Math.floor(item.price * 0.9) : rawHalf;
        this.bag[itemId] -= 1;
        if (this.bag[itemId] <= 0) delete this.bag[itemId];
        this.money += sellVal;
        s.notice = `Sold 1x ${item.name} for +$${sellVal}!`;
        s.cursor = Math.max(0, Math.min(s.cursor, Object.keys(this.bag).filter((k) => (this.bag[k] || 0) > 0 && ITEMS[k] && ITEMS[k].price > 0).length - 1));
      }
      this.audio.confirm();
      this.saveGame();
    }
  }

  updateWorldMap() {
    if (this.consumeAction('b') || this.consumeAction('worldmap')) {
      this.audio.blip();
      this.mode = 'OVERWORLD';
      return;
    }
    const n = CITY_DIRECTORY.length;
    if (this.consumeAction('down') || this.consumeAction('right')) {
      this.worldMapCursor = (this.worldMapCursor + 1) % n;
      this.audio.blip();
    } else if (this.consumeAction('up') || this.consumeAction('left')) {
      this.worldMapCursor = (this.worldMapCursor - 1 + n) % n;
      this.audio.blip();
    } else if (this.consumeAction('a')) {
      const city = CITY_DIRECTORY[this.worldMapCursor];
      if (!city) return;
      if (this.party.length === 0) {
        this.audio.bump();
        this.mode = 'OVERWORLD';
        this.openDialogue(['Pick your starter partner in Prof.', "Alder's Lab before Fast Traveling!"]);
        return;
      }
      const unlocked = this.discoveredCities.has(city.id) || this.badges.has('storm') || this.badges.size >= 2;
      if (!unlocked) {
        this.audio.bump();
        this.openDialogue([`${city.name} is undiscovered!`, 'Explore roads or earn 2 Badges to unlock Fast Travel.']);
        return;
      }
      this.audio.confirm();
      this.startTransition(() => {
        this.mapId = city.id;
        this.discoveredCities.add(city.id);
        this.player.x = city.spawnX;
        this.player.y = city.spawnY;
        this.player.fromX = city.spawnX;
        this.player.fromY = city.spawnY;
        this.player.dir = 'up';
        this.follower = { x: city.spawnX, y: city.spawnY, fromX: city.spawnX, fromY: city.spawnY, dir: 'up' };
        this.livingNpcs = generateLivingNpcsForCity(MAPS[city.id]);
        this.cityTraffic = generateCityTraffic(MAPS[city.id]);
        this.roamingWilds = spawnRoamingWilds(MAPS[city.id], this.aiMemory);
        this.zoneBanner = { text: MAPS[city.id].name, timer: 90 };
        this.weather = pickDynamicWeather(city.id);
        this.audio.startBgm(getCityTheme(city.id).bgmTrack || 'metro');
        this.renderer3d?.snapCameraForMap(city.spawnX, city.spawnY);
        this.saveGame();
        this.syncNetState(true);
      });
    }
  }

  updateSchoolQuiz() {
    const q = this.schoolQuiz;
    if (!q) {
      this.mode = 'OVERWORLD';
      return;
    }
    if (this.consumeAction('b')) {
      this.audio.blip();
      this.schoolQuiz = null;
      this.mode = 'OVERWORLD';
      return;
    }
    if (this.consumeAction('up')) {
      q.cursor = (q.cursor - 1 + q.lesson.options.length) % q.lesson.options.length;
      this.audio.blip();
    } else if (this.consumeAction('down')) {
      q.cursor = (q.cursor + 1) % q.lesson.options.length;
      this.audio.blip();
    } else if (this.consumeAction('a')) {
      const correct = q.cursor === q.lesson.answerIdx;
      const lesson = q.lesson;
      const teacher = q.teacherName;
      this.schoolQuiz = null;
      if (correct) {
        this.money += 220;
        this.bag.greatOrb = (this.bag.greatOrb || 0) + 1;
        this.audio.levelUp();
        this.saveGame();
        this.openDialogue([
          `${teacher}: A+ CORRECT! (+$220 & +1 GREAT ORB)`,
          lesson.explanation,
        ]);
      } else {
        this.audio.blip();
        this.openDialogue([
          `${teacher}: Good try! Remember:`,
          lesson.explanation,
        ]);
      }
    }
  }

  getCameraAdjustedDir(rawDir) {
    if (!this.renderer3d) return rawDir;
    const yaw = this.renderer3d.getCameraYaw();
    const sectors = ['up', 'left', 'down', 'right'];
    const idx = sectors.indexOf(rawDir);
    if (idx === -1) return rawDir;
    // Rotate input by nearest 90° camera quadrant so Up always moves forward on screen!
    const quarter = Math.round(yaw / (Math.PI / 2));
    const shifted = ((idx + quarter) % 4 + 4) % 4;
    return sectors[shifted];
  }

  updateOverworld() {
    // Advance Day-Night clock (~24h every ~3 mins) & tick Living City Citizens + Roaming Wild AI
    this.worldTime = (this.worldTime + 0.14) % 1440;
    const map = MAPS[this.mapId];
    const phase = getTimePhase(this.worldTime);
    if (!map.indoor) {
      if (this.livingNpcs.length === 0 || !this.livingNpcs[0]?.id?.startsWith(`${this.mapId}_`)) {
        this.livingNpcs = generateLivingNpcsForCity(map);
      }
      tickLivingNpcs(this.livingNpcs, map, this.player, phase, this.animTick);

      if (map.encounters && (this.roamingWilds.length === 0 || !this.roamingWilds[0]?.id?.startsWith(`wild_${this.mapId}_`))) {
        this.roamingWilds = spawnRoamingWilds(map, this.aiMemory);
      } else if (!map.encounters && this.roamingWilds.length > 0) {
        this.roamingWilds = [];
      }
      if (this.cityTraffic.length === 0 || !this.cityTraffic[0]?.id?.startsWith(`${this.mapId}_`)) {
        this.cityTraffic = generateCityTraffic(map);
      }
      tickCityTraffic(this.cityTraffic);
      tickRoamingWilds(this.roamingWilds, map, this.player, phase, this.weather, this.aiMemory, this.animTick);

      // Aggressive wild ambush if charging within 1 tile of player!
      if (!this.player.moving && this.party.some((m) => m.hp > 0)) {
        const chaser = this.roamingWilds.find(
          (w) => w.state === 'AGGRESSIVE' && !w.moving && Math.abs(w.x - this.player.x) + Math.abs(w.y - this.player.y) === 1,
        );
        if (chaser) {
          this.roamingWilds = this.roamingWilds.filter((w) => w.id !== chaser.id);
          const mon = createMonster(chaser.speciesId, chaser.level);
          this.openDialogue(
            [`Wild ${chaser.name} (${chaser.personality})`, 'spotted you and charged aggressively!'],
            () => this.startWildBattle(mon),
          );
          return;
        }
      }
    } else {
      if (this.livingNpcs.length > 0) this.livingNpcs = [];
      if (this.roamingWilds.length > 0) this.roamingWilds = [];
      if (this.cityTraffic.length > 0) this.cityTraffic = [];
    }

    // Third-person keyboard camera controls (J/L orbit, -/= zoom, C snap behind)
    if (this.renderer3d) {
      if (this.heldKeys.has('KeyJ')) this.renderer3d.orbitCamera(-0.045, 0);
      if (this.heldKeys.has('KeyL')) this.renderer3d.orbitCamera(0.045, 0);
      if (this.heldKeys.has('Minus') || this.heldKeys.has('NumpadSubtract')) this.renderer3d.zoomCamera(0.14);
      if (this.heldKeys.has('Equal') || this.heldKeys.has('NumpadAdd')) this.renderer3d.zoomCamera(-0.14);
      if (this.consumeAction('snapcam')) {
        this.renderer3d.snapCameraBehindPlayer(this.player.dir);
      }
    }

    // Smoothly interpolate online peer positions
    for (const peer of this.peers.values()) {
      if (Math.abs(peer.targetX - peer.renderX) > 0.05 || Math.abs(peer.targetY - peer.renderY) > 0.05) {
        if (Math.hypot(peer.targetX - peer.renderX, peer.targetY - peer.renderY) > 0.6) {
          peer.prevX = Math.round(peer.renderX);
          peer.prevY = Math.round(peer.renderY);
        }
        peer.renderX += (peer.targetX - peer.renderX) * 0.28;
        peer.renderY += (peer.targetY - peer.renderY) * 0.28;
      } else {
        peer.renderX = peer.targetX;
        peer.renderY = peer.targetY;
      }
    }

    // Update overworld particles
    this.overworldParticles = this.overworldParticles.filter((pt) => {
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.vy += pt.gravity ?? 0.04;
      pt.life -= 1;
      return pt.life > 0;
    });

    const p = this.player;
    const isSprinting = this.heldKeys.has('ShiftLeft') || this.heldKeys.has('ShiftRight');
    const isBiking = this.bikeActive && !map.indoor && (this.bag.turboBike || 0) > 0;

    if (p.moving) {
      p.moveProgress += p.hop ? 0.1 : isBiking ? 0.25 : isSprinting ? 0.23 : 0.145;
      if (p.moveProgress >= 1) {
        const wasHop = p.hop;
        p.moving = false;
        p.hop = false;
        p.moveProgress = 0;
        p.fromX = p.x;
        p.fromY = p.y;
        p.stepCount += 1;
        if (wasHop) {
          this.spawnWorldParticles(p.x * TILE_SIZE + 8, p.y * TILE_SIZE + 14, '#e5cf99', 5);
        }
        this.onStepComplete();
      }
      return;
    }

    if (this.consumeAction('party')) {
      this.audio.blip();
      this.partyCursor = 0;
      this.partySwapSource = null;
      this.mode = 'PARTY';
      return;
    }

    if (this.consumeAction('quests')) {
      this.audio.blip();
      this.mode = 'QUESTS';
      return;
    }

    if (this.consumeAction('journal')) {
      this.audio.blip();
      this.journalCursor = 0;
      this.mode = 'LEGENDARY_JOURNAL';
      return;
    }

    if (this.consumeAction('activities')) {
      this.audio.blip();
      this.activityCursor = 0;
      this.mode = 'CITY_ACTIVITIES';
      return;
    }

    if (this.consumeAction('bike')) {
      if ((this.bag.turboBike || 0) > 0) {
        this.bikeActive = !this.bikeActive;
        this.audio.confirm();
      } else {
        this.audio.bump();
        this.openDialogue(['No TURBO BIKE yet!', 'Buy one at Bike Shops (Sunleaf, Voltspire, Zephyria)!']);
      }
      return;
    }

    if (this.consumeAction('worldmap')) {
      this.audio.blip();
      const idx = CITY_DIRECTORY.findIndex((c) => c.id === this.mapId);
      if (idx >= 0) this.worldMapCursor = idx;
      this.mode = 'WORLD_MAP';
      return;
    }

    if (this.consumeAction('ai')) {
      this.triggerAiChallenge();
      return;
    }

    if (this.consumeAction('a')) {
      this.interactAhead();
      return;
    }

    const rawDir = this.heldDirs[this.heldDirs.length - 1];
    if (!rawDir) return;
    const activeDir = this.getCameraAdjustedDir(rawDir);

    p.dir = activeDir;
    const { dx, dy } = DIR_DELTA[activeDir];
    const nx = p.x + dx;
    const ny = p.y + dy;

    if (nx < 0 || ny < 0 || nx >= map.width || ny >= map.height) {
      return;
    }

    const warp = map.warps.find((w) => w.x === nx && w.y === ny);
    if (warp && warp.requireStarter && this.party.length === 0) {
      this.audio.bump();
      this.openDialogue([
        "PROF. ALDER: Hold on!",
        'Pick a partner from the table',
        'before stepping outside!',
      ]);
      return;
    }

    const tile = map.rows[ny][nx];

    // One-way ledge hop south
    if (tile === '_') {
      if (activeDir === 'down') {
        const landY = ny + 1;
        if (landY < map.height && !this.isBlocked(map, nx, landY)) {
          this.follower.fromX = this.follower.x;
          this.follower.fromY = this.follower.y;
          this.follower.x = p.x;
          this.follower.y = p.y;
          this.follower.dir = activeDir;
          p.moving = true;
          p.hop = true;
          p.fromX = p.x;
          p.fromY = p.y;
          p.x = nx;
          p.y = landY;
          p.moveProgress = 0;
          this.audio.hop();
          return;
        }
      }
      this.audio.bump();
      return;
    }

    if (this.isBlocked(map, nx, ny)) {
      this.audio.bump();
      return;
    }

    this.follower.fromX = this.follower.x;
    this.follower.fromY = this.follower.y;
    this.follower.x = p.x;
    this.follower.y = p.y;
    this.follower.dir = activeDir;

    p.moving = true;
    p.hop = false;
    p.fromX = p.x;
    p.fromY = p.y;
    p.x = nx;
    p.y = ny;
    p.moveProgress = 0;
    this.syncNetState(false);
  }

  triggerAiChallenge() {
    if (this.party.length === 0) {
      this.audio.bump();
      this.openDialogue(['AI DIRECTOR NOVA: Pick a starter', 'partner before triggering trials!']);
      return;
    }
    const leadLv = Math.max(...this.party.map((m) => m.level));
    const targetMap = MAPS[this.mapId].indoor ? 'route1' : this.mapId;
    if (this.net && this.net.token && this.net.connected) {
      this.net.requestAiEvent(targetMap, leadLv).catch(() => {
        const obs = generateAiObstacle({ mapId: targetMap, playerLevel: leadLv });
        this.receiveAiEvent({ obstacle: obs, weather: pickDynamicWeather(targetMap) });
      });
    } else {
      const obs = generateAiObstacle({ mapId: targetMap, playerLevel: leadLv });
      this.receiveAiEvent({ obstacle: obs, weather: pickDynamicWeather(targetMap) });
    }
  }

  receiveAiEvent({ by = null, obstacle, weather }) {
    if (weather) this.weather = weather;
    if (obstacle) {
      const sameMap = this.aiObstacles.filter((o) => o.mapId === obstacle.mapId);
      if (sameMap.length >= 2) {
        const dropId = sameMap[0].id;
        this.aiObstacles = this.aiObstacles.filter((o) => o.id !== dropId);
      }
      this.aiObstacles.push(obstacle);
      this.audio.encounter();
      if (this.mode === 'OVERWORLD') {
        const prefix = by ? `AI (${by})` : 'AI DIRECTOR NOVA';
        this.openDialogue([
          `${prefix}: ${obstacle.title} spawned`,
          `in ${MAPS[obstacle.mapId]?.name || obstacle.mapId}! (${this.weather.name})`,
        ]);
      }
    }
  }

  updateRiddle() {
    const r = this.riddlePrompt;
    if (!r) {
      this.mode = 'OVERWORLD';
      return;
    }
    if (this.consumeAction('b')) {
      this.audio.blip();
      this.riddlePrompt = null;
      this.mode = 'OVERWORLD';
      return;
    }
    if (this.consumeAction('up')) {
      r.cursor = (r.cursor - 1 + r.riddle.options.length) % r.riddle.options.length;
      this.audio.blip();
    } else if (this.consumeAction('down')) {
      r.cursor = (r.cursor + 1) % r.riddle.options.length;
      this.audio.blip();
    } else if (this.consumeAction('a')) {
      const obs = r.obstacle;
      const correct = r.cursor === r.riddle.answerIdx;
      this.riddlePrompt = null;
      if (correct) {
        this.aiObstacles = this.aiObstacles.filter((o) => o.id !== obs.id);
        this.money += obs.rewardMoney || 260;
        this.bag.orb = (this.bag.orb || 0) + 1;
        this.audio.catchSuccess();
        this.saveGame();
        this.openDialogue([
          'CORRECT! The AI Energy Seal',
          `shattered! (+$${obs.rewardMoney || 260}, +1 ORB)`,
        ]);
      } else {
        this.audio.encounter();
        this.openDialogue(
          ['WRONG ANSWER! The AI Seal', 'triggered a Guard Ambush!'],
          () => {
            this.startTrainerBattle({
              id: obs.id,
              name: 'AI SEAL GUARDIAN',
              trainer: {
                defeatLine: 'Seal integrity broken!',
                rewardMoney: obs.rewardMoney || 260,
                rewardItems: { orb: 1 },
                clearAiObstacleId: obs.id,
                party: obs.fallbackParty,
              },
            });
          },
        );
      }
    }
  }

  isBlocked(map, x, y) {
    const tile = map.rows[y][x];
    if (SOLID_TILES.has(tile) || tile === '_') return true;
    if (map.npcs.some((n) => n.x === x && n.y === y)) return true;
    if (this.livingNpcs.some((c) => Math.round(c.x) === x && Math.round(c.y) === y)) return true;
    if (map.pickups.some((item) => item.x === x && item.y === y && !this.collectedPickups.has(item.id))) {
      return true;
    }
    for (const gate of CITY_GATES) {
      if (
        gate.mapId === map.id &&
        !this.storyFlags.has(gate.requiredFlag) &&
        x >= gate.x &&
        x < gate.x + gate.width &&
        y >= gate.y &&
        y < gate.y + gate.height
      ) {
        return true;
      }
    }
    if (this.aiObstacles.some((o) => o.mapId === map.id && o.x === x && o.y === y)) {
      return true;
    }
    if (map.isSecretChamber) {
      if (!this.storyFlags.has(`puzzle_${map.id}`) && y === 6 && x >= 7 && x <= 10) {
        return true;
      }
      const spId = map.secretMeta?.speciesId;
      if (spId && !this.storyFlags.has(`caught_legend_${spId}`) && y === 3 && (x === 8 || x === 9)) {
        return true;
      }
    }
    return false;
  }

  onStepComplete() {
    const map = MAPS[this.mapId];
    const p = this.player;

    // Warp check
    const warp = map.warps.find((w) => w.x === p.x && w.y === p.y);
    if (warp) {
      this.audio.blip();
      const destMap = MAPS[warp.toMap];
      if (destMap?.biome === 'hospital' || MAPS[this.mapId]?.biome === 'hospital') {
        this.audio.doorSlide();
      }
      this.startTransition(() => {
        this.mapId = warp.toMap;
        if (CITY_DIRECTORY.some((c) => c.id === warp.toMap)) {
          this.discoveredCities.add(warp.toMap);
        }
        if (destMap?.biome === 'hospital') {
          this.audio.startBgm('center');
        } else if (destMap?.isSecretChamber) {
          this.audio.startBgm(destMap.secretMeta?.bgmTrack || 'temple');
        } else if (!destMap?.indoor && CITY_THEMES[warp.toMap]) {
          this.audio.startBgm(getCityTheme(warp.toMap).bgmTrack || 'metro');
        } else {
          this.audio.stopBgm();
        }
        this.player.x = warp.toX;
        this.player.y = warp.toY;
        this.player.fromX = warp.toX;
        this.player.fromY = warp.toY;
        this.player.dir = warp.dir;
        this.follower = {
          x: warp.toX,
          y: warp.toY,
          fromX: warp.toX,
          fromY: warp.toY,
          dir: warp.dir,
        };
        this.livingNpcs = generateLivingNpcsForCity(MAPS[warp.toMap]);
        this.cityTraffic = generateCityTraffic(MAPS[warp.toMap]);
        this.roamingWilds = spawnRoamingWilds(MAPS[warp.toMap], this.aiMemory);
        this.zoneBanner = { text: MAPS[warp.toMap].name, timer: 90 };
        this.weather = pickDynamicWeather(warp.toMap);
        this.renderer3d?.snapCameraForMap(warp.toX, warp.toY);
        if (destMap?.isSecretChamber) {
          this.renderer3d?.triggerCinematicFocus(8.5, 3.0, 75);
        }
        if (
          this.party.length > 0 &&
          ['route1', 'lake', 'woods', 'summit'].includes(warp.toMap) &&
          !this.aiObstacles.some((o) => o.mapId === warp.toMap)
        ) {
          const leadLv = Math.max(...this.party.map((m) => m.level));
          this.aiObstacles.push(generateAiObstacle({ mapId: warp.toMap, playerLevel: leadLv }));
        }
        this.saveGame();
        this.syncNetState(true);
      });
      return;
    }

    // Footstep sound when completing a walkable tile step
    this.audio.step();

    const stepPortal = map.signs?.find((s) => s.onInteract === 'secret_portal' && s.x === p.x && s.y === p.y);
    if (stepPortal) {
      this.tryEnterSecretChamber(stepPortal.chamberId);
      return;
    }

    // Random City Open-World Event (every 85 steps in an outdoor city with a party)
    if (!map.indoor && this.party.some((m) => m.hp > 0) && p.stepCount > 0 && p.stepCount % 85 === 0) {
      const leadLv = Math.max(5, ...this.party.map((m) => m.level));
      const ev = rollCityRandomEvent(map, leadLv, getTimePhase(this.worldTime));
      if (ev.kind === 'dropped_loot') {
        this.bag[ev.itemId] = (this.bag[ev.itemId] || 0) + ev.qty;
        this.audio.levelUp();
        this.saveGame();
        this.openDialogue(ev.lines);
        return;
      }
      if (ev.kind === 'wild_surge') {
        const mon = createMonster(ev.speciesId, ev.level);
        this.openDialogue(ev.lines, () => this.startWildBattle(mon));
        return;
      }
      if (ev.kind === 'crimson_scout') {
        this.audio.encounter();
        this.openDialogue(ev.lines, () => this.startTrainerBattle(ev.trainer));
        return;
      }
    }

    // Trainer line-of-sight check (Scout Leo looks down 3 tiles)
    for (const npc of map.npcs) {
      if (npc.trainer && !this.defeatedTrainers.has(npc.id)) {
        if (npc.dir === 'down' && p.x === npc.x && p.y > npc.y && p.y <= npc.y + 3) {
          this.audio.encounter();
          this.openDialogue(npc.trainer.intro, () => this.startTrainerBattle(npc));
          return;
        }
      }
    }

    // Wild encounter in tall grass
    const tile = map.rows[p.y][p.x];
    if (tile === 'g') {
      this.spawnWorldParticles(p.x * TILE_SIZE + 8, p.y * TILE_SIZE + 10, '#70e000', 4);
    }
    if (tile === 'g' && map.encounters && this.party.some((m) => m.hp > 0)) {
      if (Math.random() < 0.16) {
        const wild = rollWildEncounter(map.encounters);
        if (wild) {
          this.startWildBattle(wild);
        }
      }
    }
  }

  spawnWorldParticles(wx, wy, color, count) {
    for (let i = 0; i < count; i += 1) {
      this.overworldParticles.push({
        x: wx + (Math.random() - 0.5) * 8,
        y: wy,
        vx: (Math.random() - 0.5) * 0.7,
        vy: -0.6 - Math.random() * 0.7,
        gravity: 0.05,
        color,
        life: 16 + Math.floor(Math.random() * 8),
      });
    }
  }

  interactAhead() {
    const map = MAPS[this.mapId];
    const { dx, dy } = DIR_DELTA[this.player.dir];
    const tx = this.player.x + dx;
    const ty = this.player.y + dy;
    if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return;

    // Locked City-to-City Adventure Gates
    const gate = CITY_GATES.find(
      (g) =>
        g.mapId === map.id &&
        !this.storyFlags.has(g.requiredFlag) &&
        tx >= g.x &&
        tx < g.x + g.width &&
        ty >= g.y &&
        ty < g.y + g.height,
    );
    if (gate) {
      if (gate.requiresBadge && !this.badges.has(gate.requiresBadge)) {
        this.audio.bump();
        this.openDialogue([`${gate.title} IS LOCKED!`, gate.hint]);
        return;
      }
      const leadLv = Math.max(5, ...this.party.map((m) => m.level));
      const bossMon = createGateBoss(gate, leadLv);
      this.audio.encounter();
      this.openDialogue(
        [
          `${gate.title}: A Gate Warden`,
          `${bossMon.name} (Lv.${bossMon.level}) blocks the road!`,
          'Defeat or catch it to pass!',
        ],
        () => {
          this.startWildBattle(bossMon, { unlockGateFlag: gate.requiredFlag, gateTitle: gate.title });
        },
      );
      return;
    }

    // Dynamic AI Obstacles
    const obs = this.aiObstacles.find((o) => o.mapId === map.id && o.x === tx && o.y === ty);
    if (obs) {
      if (obs.kind === 'riddle_barrier') {
        this.audio.confirm();
        this.riddlePrompt = { obstacle: obs, riddle: obs.riddle, cursor: 0 };
        this.mode = 'RIDDLE';
        return;
      }
      if (obs.kind === 'alpha_boss') {
        const bossMon = createMonster(obs.speciesId, obs.level);
        this.audio.encounter();
        this.openDialogue(obs.dialogue, () => {
          this.startWildBattle(bossMon, { clearAiObstacleId: obs.id, rewardMoney: obs.rewardMoney });
        });
        return;
      }
      if (obs.kind === 'ambush') {
        this.audio.encounter();
        this.openDialogue(obs.dialogue, () => {
          this.startTrainerBattle({
            id: obs.id,
            name: obs.title,
            trainer: {
              defeatLine: 'AI Ambush cleared! Path is open!',
              rewardMoney: obs.rewardMoney || 420,
              rewardItems: { superPotion: 1 },
              clearAiObstacleId: obs.id,
              party: obs.party,
            },
          });
        });
        return;
      }
    }

    // Pickups
    const pickup = map.pickups.find(
      (item) => item.x === tx && item.y === ty && !this.collectedPickups.has(item.id),
    );
    if (pickup) {
      this.collectedPickups.add(pickup.id);
      this.bag[pickup.itemId] = (this.bag[pickup.itemId] || 0) + pickup.qty;
      this.audio.levelUp();
      this.saveGame();
      this.openDialogue([`Found ${pickup.label}!`, 'Placed it inside your BAG.']);
      return;
    }

    // Secret Chamber Guardian Boss interaction ahead
    if (
      map.isSecretChamber &&
      (ty === 3 || ty === 2) &&
      (tx === 8 || tx === 9) &&
      map.secretMeta &&
      !this.storyFlags.has(`caught_legend_${map.secretMeta.speciesId}`)
    ) {
      this.interactWithLegendaryBoss(map.secretMeta);
      return;
    }

    // Starter orbs
    const starter = map.starters.find((s) => s.x === tx && s.y === ty);
    if (starter) {
      if (this.party.length > 0) {
        this.audio.blip();
        this.openDialogue(['The remaining orbs rest quietly', 'on Prof. Alder’s table.']);
        return;
      }
      this.audio.confirm();
      this.starterPrompt = { speciesId: starter.speciesId, cursor: 0 };
      this.mode = 'STARTER_CONFIRM';
      return;
    }

    // Interact with intelligent Roaming Wild Pokémon ahead
    const wildSpot = this.roamingWilds.find((w) => Math.round(w.x) === tx && Math.round(w.y) === ty);
    if (wildSpot && this.party.some((m) => m.hp > 0)) {
      this.roamingWilds = this.roamingWilds.filter((w) => w.id !== wildSpot.id);
      const mon = createMonster(wildSpot.speciesId, wildSpot.level);
      const note = wildSpot.state === 'SLEEPING'
        ? `${wildSpot.name} was fast asleep — easy ambush!`
        : wildSpot.familiar
          ? `${wildSpot.name} remembers you kindly!`
          : `${wildSpot.name} (${wildSpot.personality}) challenges you!`;
      this.openDialogue([note], () => this.startWildBattle(mon));
      return;
    }

    // NPCs
    const npc = map.npcs.find((n) => n.x === tx && n.y === ty);
    if (npc) {
      this.audio.confirm();
      this.rememberInteraction(npc.id, npc.name, npc.sprite, map.name, 'talked');
      if (npc.onInteract === 'professor') {
        if (this.party.length === 0) {
          this.openDialogue([
            'PROF. ALDER: Pick one of the 3',
            'orbs on the table to my right!',
          ]);
        } else {
          const lead = this.party[0];
          this.openDialogue([
            `PROF. ALDER: ${lead.name} looks`,
            'happy with you already!',
            'Catch wild monsters on Route 1',
            'and challenge Scout Leo!',
          ]);
        }
        return;
      }
      if (npc.onInteract === 'heal') {
        if (this.party.length === 0) {
          this.openDialogue([
            `${npc.name}: Visit Prof. Alder`,
            'first to get your partner!',
          ]);
          return;
        }
        this.healPrompt = { nurseName: npc.name, cursor: 0 };
        this.mode = 'HEAL_CONFIRM';
        return;
      }
      if (npc.onInteract === 'hospital_quest') {
        if (this.storyFlags.has('hospital_quest_done')) {
          this.openDialogue([
            'DR. ELI: That rescued Voltkit',
            'is healthy and back in the wild!',
            'Thanks again for your kindness!',
          ]);
        } else {
          this.storyFlags.add('hospital_quest_done');
          this.bag.orb = (this.bag.orb || 0) + 2;
          this.money += 200;
          this.audio.levelUp();
          this.saveGame();
          this.openDialogue([
            'DR. ELI: Thank goodness you came!',
            'We found an exhausted Voltkit on',
            'Route 1! Help me soothe it...',
            'Voltkit recovered! Take $200',
            'and 2 CAPTURE ORBs as thanks!',
          ]);
        }
        return;
      }
      if (npc.onInteract === 'story_marina') {
        if (this.storyFlags.has('marina_gift')) {
          this.openDialogue([
            'CAPTAIN MARINA: Legends say a',
            'Rare Glacifin swims near Azure',
            'Lake Island. Catch one!',
          ]);
        } else {
          this.storyFlags.add('marina_gift');
          this.bag.orb = (this.bag.orb || 0) + 3;
          this.bag.potion = (this.bag.potion || 0) + 2;
          this.audio.catchSuccess();
          this.saveGame();
          this.openDialogue([
            'CAPTAIN MARINA: Welcome to',
            'Harborport City, young trainer!',
            'Team Eclipse stirred up Azure Lake.',
            'Take 3 ORBs & 2 POTIONs and',
            'protect our coastal waters!',
          ]);
        }
        return;
      }
      if (npc.onInteract === 'shop') {
        const reqBadges = npc.requireBadges || 0;
        if (this.badges.size < reqBadges) {
          this.audio.bump();
          this.openDialogue([
            `${npc.name}: Welcome to ${map.name}!`,
            `VIP Stock unlocks after ${reqBadges} Gym Badges (You have ${this.badges.size}).`,
          ]);
          return;
        }
        const hostId = map.warps?.[0]?.toMap || this.mapId;
        this.shopState = {
          clerkName: npc.name,
          shopName: map.name,
          shopCategory: npc.shopCategory || map.shopCategory || 'pokeball_shop',
          hostMapId: hostId,
          priceMult: npc.priceMult || getCityTheme(hostId).priceMult || 1.0,
          serviceType: npc.serviceType || null,
          tmCatalog: npc.tmCatalog || null,
          items: npc.shopInventory || ['potion', 'orb'],
          tab: 'BUY',
          cursor: 0,
          notice: SHOP_CATEGORIES[npc.shopCategory]?.greeting || '',
        };
        this.mode = 'SHOP';
        return;
      }
      if (npc.onInteract === 'activity_board') {
        this.audio.confirm();
        this.activityCursor = 0;
        this.mode = 'CITY_ACTIVITIES';
        return;
      }
      if (npc.onInteract === 'school_lesson') {
        const lesson = SCHOOL_LESSONS[Math.floor(Math.random() * SCHOOL_LESSONS.length)];
        this.schoolQuiz = {
          teacherName: npc.name,
          schoolCity: npc.schoolCity || map.name,
          lesson,
          cursor: 0,
        };
        this.mode = 'SCHOOL_QUIZ';
        return;
      }
      if (npc.onInteract === 'cafe_meal') {
        if (this.party.length === 0) {
          this.openDialogue([`${npc.name}: Welcome to the Cafe!`, 'Grab a starter partner first for a meal!']);
          return;
        }
        if (this.money >= 60) {
          this.money -= 60;
          healParty(this.party);
          this.bag.potion = (this.bag.potion || 0) + 1;
          this.audio.heal();
          this.saveGame();
          this.openDialogue([
            `${npc.name}: Served Gourmet Berry Latte (-$60)!`,
            'Party HP & PP 100% restored + 1 POTION packed!',
          ]);
        } else {
          healParty(this.party);
          this.audio.heal();
          this.openDialogue([`${npc.name}: On the house for a hero!`, 'Party HP & PP restored!']);
        }
        return;
      }
      if (npc.onInteract === 'city_quest') {
        const flag = `cleared_crimson_${npc.cityId}`;
        const rewardFlag = `mayor_reward_${npc.cityId}`;
        if (this.storyFlags.has(flag) && !this.storyFlags.has(rewardFlag)) {
          this.storyFlags.add(rewardFlag);
          this.money += 450;
          this.bag.rareCandy = (this.bag.rareCandy || 0) + 1;
          this.audio.levelUp();
          this.saveGame();
          this.openDialogue([
            `${npc.name}: Thank you for stopping`,
            'Syndicate Crimson! Take $450 & 1 RARE CANDY!',
          ]);
        } else if (this.storyFlags.has(rewardFlag)) {
          this.openDialogue([`${npc.name}: ${npc.cityName} is peaceful thanks`, 'to you! Explore all 18 Cities (Press T)!']);
        } else {
          this.openDialogue([
            `${npc.name}: Welcome to ${npc.cityName}!`,
            'Help drive away the Crimson Operative nearby!',
          ]);
        }
        return;
      }
      if (npc.onInteract === 'tournament_start') {
        if (this.party.length === 0 || !this.party.some((m) => m.hp > 0)) {
          this.openDialogue(['DIRECTOR VAUGHN: Heal your team', 'at the Stadium Medic first!']);
          return;
        }
        this.openDialogue(
          [
            'DIRECTOR VAUGHN: Welcome to the',
            'SKYCREST GRAND TOURNAMENT!',
            '3 straight battles: Rival Zane,',
            'Tamer Lyra, & Champion Orion!',
            'Your team heals after each win!',
          ],
          () => this.startTournamentRound(0),
        );
        return;
      }
      if (npc.trainer) {
        if (this.defeatedTrainers.has(npc.id)) {
          this.openDialogue(npc.trainer.afterDialogue);
        } else {
          this.audio.encounter();
          this.openDialogue(npc.trainer.intro, () => this.startTrainerBattle(npc));
        }
        return;
      }
      if (npc.dialogue) {
        if (npc.id === 'librarian_ora') {
          this.storyFlags.add('dragon_book_read');
          this.storyFlags.add('sun_temple_clue');
          this.addDiscoveredClue('Ora: Ancient Dragon Cave lies off Route 1 (collect 3 Dragon Stones) & Sun Temple in NE Sunleaf!');
          this.saveGame();
        }
        this.openDialogue(npc.dialogue);
      }
      return;
    }

    // Living Scheduled Citizens ahead
    const citizen = this.livingNpcs.find((c) => Math.round(c.x) === tx && Math.round(c.y) === ty);
    if (citizen) {
      this.audio.blip();
      this.rememberInteraction(citizen.id, citizen.name, citizen.sprite, map.name, 'citizen chat');
      this.checkMissionProgress('citizen_talk', { mapId: map.id });
      const mem = this.aiMemory.npcMemories[citizen.id];
      const baseLines = citizen.dialogueFn(getTimePhase(this.worldTime));
      if (mem && mem.talks > 1) {
        const repTier = getReputationTier(this.aiMemory.reputation);
        baseLines.push(`(Remembers you! Rank: ${repTier} • Rep ${this.aiMemory.reputation})`);
      }
      this.openDialogue(baseLines);
      return;
    }

    // Signs, PC Storage Terminals, Lounge Sofas, Reception Counters & Lab Objects
    const sign = map.signs.find((s) => s.x === tx && s.y === ty);
    if (sign) {
      if (sign.onInteract === 'nurse_counter') {
        const nurse = map.npcs.find((n) => n.onInteract === 'heal');
        if (nurse) {
          if (this.party.length === 0) {
            this.openDialogue([`${nurse.name}: Welcome to the Pokemon Center!`, 'Visit Prof. Alder first to pick a partner!']);
            return;
          }
          this.audio.confirm();
          this.rememberInteraction(nurse.id, nurse.name, nurse.sprite, map.name, 'reception counter');
          this.healPrompt = { nurseName: nurse.name, cursor: 0 };
          this.mode = 'HEAL_CONFIRM';
          return;
        }
      }
      if (sign.onInteract === 'pc_storage') {
        this.audio.confirm();
        this.pcState = { tab: 'DEPOSIT', cursor: 0, notice: '' };
        this.mode = 'PC_STORAGE';
        return;
      }
      if (sign.onInteract === 'bench_rest') {
        this.audio.heal();
        if (this.party.length > 0) healParty(this.party);
        this.saveGame();
        this.openDialogue(sign.text);
        return;
      }
      if (sign.onInteract === 'clue_flag') {
        this.audio.levelUp();
        if (sign.flag) this.storyFlags.add(sign.flag);
        if (sign.clueText) this.addDiscoveredClue(sign.clueText);
        this.saveGame();
        this.openDialogue(sign.text);
        return;
      }
      if (sign.onInteract === 'secret_portal') {
        this.tryEnterSecretChamber(sign.chamberId);
        return;
      }
      if (sign.onInteract === 'secret_clue') {
        this.audio.blip();
        const meta = map.secretMeta;
        if (meta) this.addDiscoveredClue(`${meta.name}: ${meta.puzzleClue}`);
        this.saveGame();
        this.openDialogue(sign.text);
        return;
      }
      if (sign.onInteract === 'secret_switch') {
        this.handleChamberSwitch(map.secretMeta, sign.switchDir);
        return;
      }
      this.audio.blip();
      this.openDialogue(sign.text);
      return;
    }

    // Challenge online friend standing right in front of you!
    for (const peer of this.peers.values()) {
      if (peer.mapId === this.mapId && Math.round(peer.targetX) === tx && Math.round(peer.targetY) === ty) {
        if (this.net && this.party.some((m) => m.hp > 0)) {
          this.audio.confirm();
          this.net
            .challengePlayer(peer.username)
            .then(() => {
              this.openDialogue([`Sent a Battle Invite to`, `${peer.username}! Waiting...`]);
            })
            .catch((err) => {
              this.openDialogue([err.message || 'Could not challenge friend.']);
            });
        }
        return;
      }
    }
  }

  startWildBattle(wildMon, extraMeta = {}) {
    const activeIdx = this.party.findIndex((m) => m.hp > 0);
    if (activeIdx === -1) return;
    this.audio.encounter();
    this.battle = {
      isTrainer: false,
      trainerNpc: null,
      isLegendaryBoss: Boolean(extraMeta.isLegendaryBoss),
      legendaryLoc: extraMeta.legendaryLoc || null,
      legendarySpeciesId: extraMeta.legendarySpeciesId || null,
      unlockGateFlag: extraMeta.unlockGateFlag || null,
      gateTitle: extraMeta.gateTitle || null,
      clearAiObstacleId: extraMeta.clearAiObstacleId || null,
      rewardMoney: extraMeta.rewardMoney || 0,
      enemyParty: [wildMon],
      enemyIdx: 0,
      playerIdx: activeIdx,
      playerDispHp: this.party[activeIdx].hp,
      enemyDispHp: wildMon.hp,
      playerStages: { atk: 0, def: 0 },
      enemyStages: { atk: 0, def: 0 },
      phase: 'MESSAGE',
      menuCursor: 0,
      moveCursor: 0,
      bagCursor: 0,
      partyCursor: activeIdx,
      messages: extraMeta.customMessages || [
        wildMon.rarity === 'RARE' ? `WHOA! A RARE ${wildMon.name} appeared!` : `A wild ${wildMon.name} appeared!`,
        `Go! ${this.party[activeIdx].name}!`,
      ],
      afterMessagePhase: 'MAIN_MENU',
      pendingEvents: [],
      shakeTarget: null,
      shakeTimer: 0,
      particles: [],
      orbFlash: 0,
    };
    this.mode = 'BATTLE';
  }

  startPvpBattle({ matchId, you, foe }) {
    this.audio.encounter();
    this.pvpSavedParty = structuredClone(this.party);
    this.party = structuredClone(you.party);
    const activeIdx = you.activeIdx ?? 0;
    const foeIdx = foe.activeIdx ?? 0;
    this.battle = {
      isPvp: true,
      matchId,
      foeName: foe.username,
      isTrainer: true,
      trainerNpc: { name: foe.username },
      enemyParty: structuredClone(foe.party),
      enemyIdx: foeIdx,
      playerIdx: activeIdx,
      playerDispHp: this.party[activeIdx].hp,
      enemyDispHp: foe.party[foeIdx].hp,
      playerStages: { atk: 0, def: 0 },
      enemyStages: { atk: 0, def: 0 },
      phase: 'MESSAGE',
      menuCursor: 0,
      moveCursor: 0,
      bagCursor: 0,
      partyCursor: activeIdx,
      messages: [
        `LINK BATTLE vs ${foe.username}!`,
        `${foe.username} sent out ${foe.party[foeIdx].name}!`,
        `Go! ${this.party[activeIdx].name}!`,
      ],
      afterMessagePhase: 'MAIN_MENU',
      pendingEvents: [],
      shakeTarget: null,
      shakeTimer: 0,
      particles: [],
      orbFlash: 0,
    };
    this.mode = 'BATTLE';
  }

  handlePvpTurn({ events, you, foe, winner }) {
    if (!this.battle || !this.battle.isPvp) return;
    const b = this.battle;
    this.party = you.party;
    b.playerIdx = you.activeIdx;
    b.enemyParty = foe.party;
    b.enemyIdx = foe.activeIdx;

    for (const ev of events) {
      if (ev.kind === 'ATTACK') {
        const targetSide = ev.target.toLowerCase() === this.net?.username?.toLowerCase() ? 'player' : 'enemy';
        const attackerSide = targetSide === 'player' ? 'enemy' : 'player';
        b.shakeTarget = targetSide;
        b.shakeTimer = 14;
        this.renderer3d?.triggerAttackAnimation({ attackerSide, moveType: ev.moveType, isStatus: false });
        this.spawnBattleParticles(targetSide, ev.moveType);
        this.audio.hit(ev.effectiveness);
      } else if (ev.kind === 'STAT') {
        const targetSide = ev.target.toLowerCase() === this.net?.username?.toLowerCase() ? 'player' : 'enemy';
        const attackerSide = targetSide === 'player' ? 'enemy' : 'player';
        this.renderer3d?.triggerAttackAnimation({ attackerSide, moveType: ev.moveType, isStatus: true });
      } else if (ev.kind === 'HEAL') {
        this.audio.heal();
      }
    }

    b.messages = events.length > 0 ? events.map((e) => e.text) : ['Turn resolved!'];
    b.phase = 'MESSAGE';
    if (winner) {
      b.pendingEvents = [
        () => this.handlePvpEnd({ winner, reason: `${winner} won the Link Battle!` }),
      ];
    } else {
      b.afterMessagePhase = 'MAIN_MENU';
    }
  }

  handlePvpEnd({ winner, reason }) {
    if (!this.battle || !this.battle.isPvp) return;
    const b = this.battle;
    const won = winner && winner.toLowerCase() === this.net?.username?.toLowerCase();
    if (won) {
      this.money += 150;
      this.audio.catchSuccess();
    } else {
      this.audio.blip();
    }
    b.messages = [reason || `Battle ended! Winner: ${winner}`, won ? 'Won $150 Link Battle prize!' : 'Good match!'];
    b.phase = 'MESSAGE';
    b.pendingEvents = [
      () => {
        if (this.pvpSavedParty) {
          this.party = this.pvpSavedParty;
          this.pvpSavedParty = null;
        }
        this.battle = null;
        this.mode = 'OVERWORLD';
        this.saveGame();
      },
    ];
  }

  startTournamentRound(roundIdx) {
    const bracket = [
      {
        id: 'tourney_r1',
        name: 'ROUND 1: RIVAL ZANE',
        trainer: {
          defeatLine: 'ZANE: Go win the whole thing!',
          rewardMoney: 300,
          rewardItems: {},
          party: [
            { speciesId: 'pipwing', level: 7 },
            { speciesId: 'voltkit', level: 8 },
            { speciesId: 'emberkit', level: 9 },
          ],
        },
      },
      {
        id: 'tourney_r2',
        name: 'SEMIFINAL: TAMER LYRA',
        trainer: {
          defeatLine: 'LYRA: Unbelievable Rare mastery!',
          rewardMoney: 500,
          rewardItems: {},
          party: [
            { speciesId: 'luminamoth', level: 10 },
            { speciesId: 'glacifin', level: 10 },
          ],
        },
      },
      {
        id: 'tourney_r3',
        name: 'FINAL: CHAMPION ORION',
        trainer: {
          defeatLine: 'ORION: A new Grand Champion rises!',
          rewardMoney: 2000,
          rewardItems: { potion: 5, orb: 5 },
          storyFlag: 'champion_trophy',
          party: [
            { speciesId: 'stormlynx', level: 11 },
            { speciesId: 'glacifin', level: 12 },
            { speciesId: 'ignisrex', level: 13 },
          ],
        },
      },
    ];
    const npc = bracket[roundIdx];
    if (!npc) return;
    this.startTrainerBattle(npc);
    if (this.battle) {
      this.battle.tournamentRound = roundIdx;
    }
  }

  startTrainerBattle(npc) {
    const activeIdx = this.party.findIndex((m) => m.hp > 0);
    if (activeIdx === -1) return;
    const enemyParty = npc.trainer.party.map((entry) => createMonster(entry.speciesId, entry.level));
    const isBoss =
      npc.sprite === 'leader' ||
      npc.sprite === 'eclipse' ||
      /LEADER|COMMANDER|DIRECTOR|CHAMPION/i.test(npc.name);
    const startIdx = chooseBestReplacementIdx(enemyParty, this.party[activeIdx], -1, this.aiMemory.battlePattern);
    const firstIdx = startIdx >= 0 ? startIdx : 0;
    this.battle = {
      isTrainer: true,
      isBoss,
      enemyPotionsLeft: isBoss ? 2 : enemyParty.length >= 2 ? 1 : 0,
      lastEnemyMoveId: null,
      trainerNpc: npc,
      enemyParty,
      enemyIdx: firstIdx,
      playerIdx: activeIdx,
      playerDispHp: this.party[activeIdx].hp,
      enemyDispHp: enemyParty[firstIdx].hp,
      playerStages: { atk: 0, def: 0 },
      enemyStages: { atk: 0, def: 0 },
      phase: 'MESSAGE',
      menuCursor: 0,
      moveCursor: 0,
      bagCursor: 0,
      partyCursor: activeIdx,
      messages: [
        `${npc.name} wants to battle!`,
        `${npc.name} strategically led with ${enemyParty[firstIdx].name}!`,
        `Go! ${this.party[activeIdx].name}!`,
      ],
      afterMessagePhase: 'MAIN_MENU',
      pendingEvents: [],
      shakeTarget: null,
      shakeTimer: 0,
      particles: [],
      orbFlash: 0,
    };
    this.mode = 'BATTLE';
  }

  updateBattle() {
    const b = this.battle;
    const playerMon = this.party[b.playerIdx];
    const enemyMon = b.enemyParty[b.enemyIdx];

    if (b.shakeTimer > 0) {
      b.shakeTimer -= 1;
      if (b.shakeTimer === 0) b.shakeTarget = null;
    }
    if (b.orbFlash > 0) b.orbFlash -= 1;
    b.particles = b.particles.filter((pt) => {
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.life -= 1;
      return pt.life > 0;
    });

    // Smooth HP bar animation
    if (b.playerDispHp !== playerMon.hp) {
      const diff = playerMon.hp - b.playerDispHp;
      b.playerDispHp += Math.sign(diff) * Math.max(0.4, Math.abs(diff) * 0.25);
      if (Math.abs(playerMon.hp - b.playerDispHp) < 0.5) b.playerDispHp = playerMon.hp;
    }
    if (b.enemyDispHp !== enemyMon.hp) {
      const diff = enemyMon.hp - b.enemyDispHp;
      b.enemyDispHp += Math.sign(diff) * Math.max(0.4, Math.abs(diff) * 0.25);
      if (Math.abs(enemyMon.hp - b.enemyDispHp) < 0.5) b.enemyDispHp = enemyMon.hp;
    }

    if (b.phase === 'WAITING_PEER') {
      return;
    }

    if (b.phase === 'MESSAGE') {
      if (this.consumeAction('a') || this.consumeAction('b')) {
        this.audio.blip();
        b.messages.shift();
        if (b.messages.length === 0) {
          if (b.pendingEvents.length > 0) {
            const nextEvent = b.pendingEvents.shift();
            nextEvent();
          } else {
            b.phase = b.afterMessagePhase;
          }
        }
      }
      return;
    }

    if (b.phase === 'MAIN_MENU') {
      if (this.consumeAction('left') || this.consumeAction('right')) {
        b.menuCursor ^= 1;
        this.audio.blip();
      } else if (this.consumeAction('up') || this.consumeAction('down')) {
        b.menuCursor ^= 2;
        this.audio.blip();
      } else if (this.consumeAction('a')) {
        this.audio.confirm();
        if (b.menuCursor === 0) {
          b.moveCursor = 0;
          b.phase = 'FIGHT_MENU';
        } else if (b.menuCursor === 1) {
          b.bagCursor = 0;
          b.phase = 'BAG_MENU';
        } else if (b.menuCursor === 2) {
          b.partyCursor = b.playerIdx;
          b.phase = 'PARTY_MENU';
        } else {
          this.tryRunFromBattle();
        }
      }
      return;
    }

    if (b.phase === 'FIGHT_MENU') {
      const moveCount = playerMon.moves.length;
      if (this.consumeAction('b')) {
        this.audio.blip();
        b.phase = 'MAIN_MENU';
        return;
      }
      if (this.consumeAction('left') || this.consumeAction('right')) {
        const next = b.moveCursor ^ 1;
        if (next < moveCount) b.moveCursor = next;
        this.audio.blip();
      } else if (this.consumeAction('up') || this.consumeAction('down')) {
        const next = b.moveCursor ^ 2;
        if (next < moveCount) b.moveCursor = next;
        this.audio.blip();
      } else if (this.consumeAction('a')) {
        const slot = playerMon.moves[b.moveCursor];
        if (!slot || slot.pp <= 0) {
          this.audio.bump();
          return;
        }
        slot.pp -= 1;
        this.audio.confirm();
        this.executeBattleTurn({ type: 'MOVE', move: MOVES[slot.id] });
      }
      return;
    }

    if (b.phase === 'BAG_MENU') {
      const bagOrder = ['potion', 'superPotion', 'hyperPotion', 'orb', 'greatOrb', 'ultraOrb'];
      if (this.consumeAction('b')) {
        this.audio.blip();
        b.phase = 'MAIN_MENU';
        return;
      }
      if (this.consumeAction('left') || this.consumeAction('right')) {
        b.bagCursor = b.bagCursor < 3 ? b.bagCursor + 3 : b.bagCursor - 3;
        this.audio.blip();
      } else if (this.consumeAction('up')) {
        b.bagCursor = (b.bagCursor - 1 + bagOrder.length) % bagOrder.length;
        this.audio.blip();
      } else if (this.consumeAction('down')) {
        b.bagCursor = (b.bagCursor + 1) % bagOrder.length;
        this.audio.blip();
      } else if (this.consumeAction('a')) {
        const itemId = bagOrder[b.bagCursor];
        const item = ITEMS[itemId];
        if (!item || (this.bag[itemId] || 0) <= 0) {
          this.audio.bump();
          return;
        }
        if (item.heal) {
          if (playerMon.hp >= playerMon.maxHp) {
            this.audio.bump();
            return;
          }
          this.bag[itemId] -= 1;
          this.audio.heal();
          this.executeBattleTurn({ type: 'POTION', itemId });
          return;
        }
        if (b.isPvp || b.isTrainer) {
          this.audio.bump();
          b.messages = ["Can't catch another Trainer's", 'monster!'];
          b.phase = 'MESSAGE';
          b.afterMessagePhase = 'BAG_MENU';
          return;
        }
        if (this.party.length >= 6) {
          this.audio.bump();
          b.messages = ['Your party is full (max 6)!'];
          b.phase = 'MESSAGE';
          b.afterMessagePhase = 'BAG_MENU';
          return;
        }
        this.bag[itemId] -= 1;
        this.audio.confirm();
        this.executeOrbThrow(itemId);
      }
      return;
    }

    if (b.phase === 'PARTY_MENU' || b.phase === 'FORCED_SWITCH') {
      if (b.phase === 'PARTY_MENU' && this.consumeAction('b')) {
        this.audio.blip();
        b.phase = 'MAIN_MENU';
        return;
      }
      if (this.consumeAction('up')) {
        b.partyCursor = (b.partyCursor - 1 + this.party.length) % this.party.length;
        this.audio.blip();
      } else if (this.consumeAction('down')) {
        b.partyCursor = (b.partyCursor + 1) % this.party.length;
        this.audio.blip();
      } else if (this.consumeAction('a')) {
        const chosen = this.party[b.partyCursor];
        if (chosen.hp <= 0 || b.partyCursor === b.playerIdx) {
          this.audio.bump();
          return;
        }
        const forced = b.phase === 'FORCED_SWITCH';
        b.playerIdx = b.partyCursor;
        b.playerDispHp = chosen.hp;
        b.playerStages = { atk: 0, def: 0 };
        this.audio.confirm();
        if (forced) {
          b.messages = [`Go! ${chosen.name}!`];
          b.phase = 'MESSAGE';
          b.afterMessagePhase = 'MAIN_MENU';
        } else {
          this.executeBattleTurn({ type: 'SWITCH', switchedName: chosen.name });
        }
      }
    }
  }

  tryRunFromBattle() {
    const b = this.battle;
    if (b.isPvp) {
      this.audio.blip();
      b.phase = 'WAITING_PEER';
      this.net?.sendPvpAction(b.matchId, { type: 'FORFEIT' }).catch(() => {});
      return;
    }
    if (b.isTrainer) {
      this.audio.bump();
      b.messages = ["No! There's no running from", 'a Trainer battle!'];
      b.phase = 'MESSAGE';
      b.afterMessagePhase = 'MAIN_MENU';
      return;
    }
    this.audio.hop();
    b.messages = ['Got away safely!'];
    b.phase = 'MESSAGE';
    b.pendingEvents = [
      () => {
        this.battle = null;
        this.mode = 'OVERWORLD';
        this.saveGame();
      },
    ];
  }

  executeOrbThrow(itemId = 'orb') {
    const b = this.battle;
    const foe = b.enemyParty[b.enemyIdx];
    const orbItem = ITEMS[itemId] || ITEMS.orb;
    b.orbFlash = 26;
    this.renderer3d?.triggerOrbCaptureAnimation();
    this.spawnBattleParticles('enemy', 'Normal');
    const result = attemptCapture(foe, orbItem.catchMultiplier);
    if (result.caught) {
      this.audio.catchSuccess();
      const extraMsgs = [];
      if (this.party.length >= 6) {
        this.pcBox.push(foe);
        extraMsgs.push(`${foe.name} was sent to PC BOX 1!`);
      } else {
        this.party.push(foe);
      }
      recordCaughtSpecies(this.aiMemory, foe.speciesId);
      const missionDone = this.checkMissionProgress('catch', { mapId: this.mapId, speciesId: foe.speciesId });
      if (missionDone) extraMsgs.push(`MISSION CLEAR: ${missionDone}!`);
      if (b.isLegendaryBoss && b.legendarySpeciesId) {
        this.storyFlags.add(`encountered_legend_${b.legendarySpeciesId}`);
        this.storyFlags.add(`caught_legend_${b.legendarySpeciesId}`);
        this.money += 1200;
        recordWorldEvent(this.aiMemory, `Captured Legendary ${foe.name}!`, 35);
        extraMsgs.push(`LEGENDARY CAPTURED! (+$1200 & +35 Rep)`);
      }
      if (b.unlockGateFlag) {
        this.storyFlags.add(b.unlockGateFlag);
        extraMsgs.push(`${b.gateTitle} UNLOCKED!`);
      }
      if (b.clearAiObstacleId) {
        this.aiObstacles = this.aiObstacles.filter((o) => o.id !== b.clearAiObstacleId);
        this.money += b.rewardMoney || 300;
        extraMsgs.push(`AI Obstacle cleared! (+$${b.rewardMoney || 300})`);
      }
      b.messages = [
        `You threw a ${orbItem.name}!`,
        `Gotcha! ${foe.name} was caught!`,
        ...extraMsgs,
      ];
      b.phase = 'MESSAGE';
      b.pendingEvents = [
        () => {
          this.battle = null;
          this.mode = 'OVERWORLD';
          this.saveGame();
        },
      ];
    } else {
      b.messages = [
        `You threw a ${orbItem.name}!`,
        `Oh no! ${foe.name} broke free!`,
      ];
      b.phase = 'MESSAGE';
      b.pendingEvents = [
        () => {
          const enemyMove = chooseEnemyMove(foe, Math.random, this.party[b.playerIdx]);
          this.applyAttack(foe, this.party[b.playerIdx], enemyMove, 'player', b.enemyStages, b.playerStages);
          b.phase = 'MESSAGE';
          b.pendingEvents.push(() => this.checkPostTurnFaint());
        },
      ];
    }
  }

  executeBattleTurn(playerAction) {
    const b = this.battle;
    if (b.isPvp) {
      b.phase = 'WAITING_PEER';
      const payload =
        playerAction.type === 'MOVE'
          ? { type: 'MOVE', moveId: playerAction.move.id }
          : playerAction.type === 'SWITCH'
            ? { type: 'SWITCH', partyIndex: b.playerIdx }
            : { type: 'POTION' };
      this.net?.sendPvpAction(b.matchId, payload).catch((err) => {
        b.messages = [err.message || 'Connection error!'];
        b.phase = 'MESSAGE';
        b.afterMessagePhase = 'MAIN_MENU';
      });
      return;
    }
    const playerMon = this.party[b.playerIdx];
    const enemyMon = b.enemyParty[b.enemyIdx];
    recordPlayerBattleAction(this.aiMemory, playerAction);
    const enemyDecision = decideEnemyTurn({
      enemyMon,
      playerMon,
      enemyParty: b.enemyParty,
      enemyIdx: b.enemyIdx,
      isTrainer: b.isTrainer,
      isBoss: Boolean(b.isBoss),
      potionsLeft: b.enemyPotionsLeft || 0,
      lastUsedMoveId: b.lastEnemyMoveId,
      battlePattern: this.aiMemory.battlePattern,
    });

    b.pendingEvents = [];

    const playerStep = () => {
      const curEnemy = b.enemyParty[b.enemyIdx];
      if (playerAction.type === 'POTION') {
        const pItem = ITEMS[playerAction.itemId] || ITEMS.potion;
        const healed = Math.min(pItem.heal, playerMon.maxHp - playerMon.hp);
        playerMon.hp += healed;
        b.messages = [`Used ${pItem.name} on ${playerMon.name}!`, `Restored ${healed} HP!`];
        return;
      }
      if (playerAction.type === 'SWITCH') {
        b.messages = [`Go! ${playerAction.switchedName}!`];
        return;
      }
      this.applyAttack(playerMon, curEnemy, playerAction.move, 'enemy', b.playerStages, b.enemyStages);
    };

    const enemyStep = () => {
      const curEnemy = b.enemyParty[b.enemyIdx];
      if (curEnemy.hp <= 0 || playerMon.hp <= 0) return;
      if (enemyDecision.type === 'HEAL') {
        b.enemyPotionsLeft = Math.max(0, (b.enemyPotionsLeft || 1) - 1);
        const restored = Math.min(enemyDecision.healAmount, curEnemy.maxHp - curEnemy.hp);
        curEnemy.hp += restored;
        this.audio.heal();
        b.messages = [`${b.trainerNpc.name} used ${enemyDecision.itemName}!`, `${curEnemy.name} recovered ${restored} HP!`];
        return;
      }
      if (enemyDecision.type === 'SWITCH') {
        b.enemyIdx = enemyDecision.switchIdx;
        const nextFoe = b.enemyParty[b.enemyIdx];
        b.enemyDispHp = nextFoe.hp;
        b.enemyStages = { atk: 0, def: 0 };
        this.audio.blip();
        b.messages = [`${b.trainerNpc.name} withdrew ${curEnemy.name}!`, `Sent out ${nextFoe.name} as a counter!`];
        return;
      }
      b.lastEnemyMoveId = enemyDecision.move.id;
      this.applyAttack(curEnemy, playerMon, enemyDecision.move, 'player', b.enemyStages, b.playerStages);
    };

    const enemyActsFirst = enemyDecision.type === 'HEAL' || enemyDecision.type === 'SWITCH';
    const playerGoesFirst =
      !enemyActsFirst && (playerAction.type !== 'MOVE' || playerMon.spd >= enemyMon.spd);

    if (playerGoesFirst) {
      playerStep();
      b.phase = 'MESSAGE';
      b.pendingEvents.push(() => {
        if (enemyMon.hp <= 0) {
          this.handleEnemyFainted();
          return;
        }
        enemyStep();
        b.phase = 'MESSAGE';
        b.pendingEvents.push(() => this.checkPostTurnFaint());
      });
    } else {
      enemyStep();
      b.phase = 'MESSAGE';
      b.pendingEvents.push(() => {
        if (playerMon.hp <= 0) {
          this.handlePlayerFainted();
          return;
        }
        playerStep();
        b.phase = 'MESSAGE';
        b.pendingEvents.push(() => this.checkPostTurnFaint());
      });
    }
  }

  applyAttack(attacker, defender, move, targetSide, atkStages, defStages) {
    const b = this.battle;
    const prefix = targetSide === 'player' ? 'Foe ' : '';
    const attackerSide = targetSide === 'player' ? 'enemy' : 'player';
    const lines = [`${prefix}${attacker.name} used ${move.name}!`];

    if (move.statChange) {
      const stat = move.statChange.stat;
      defStages[stat] = Math.max(-4, (defStages[stat] || 0) - 1);
      lines.push(`${defender.name}'s ${stat.toUpperCase()} fell!`);
      this.renderer3d?.triggerAttackAnimation({ attackerSide, moveType: move.type, isStatus: true });
      this.audio.blip();
    } else {
      let { damage, effectiveness, crit } = calculateDamage(attacker, defender, move, {
        atkStage: atkStages.atk,
        defStage: defStages.def,
      });
      const weatherBoost = this.weather?.boostType && this.weather.boostType === move.type;
      if (weatherBoost) {
        damage = Math.max(1, Math.round(damage * 1.25));
      }
      defender.hp = Math.max(0, defender.hp - damage);
      b.shakeTarget = targetSide;
      b.shakeTimer = 14;
      this.renderer3d?.triggerAttackAnimation({ attackerSide, moveType: move.type, isStatus: false });
      this.spawnBattleParticles(targetSide, move.type);
      this.audio.hit(effectiveness);

      if (crit) lines.push('A critical hit!');
      if (weatherBoost) lines.push(`${this.weather.name} boosted it!`);
      if (effectiveness > 1) lines.push("It's super effective!");
      else if (effectiveness < 1) lines.push("It's not very effective...");
    }

    b.messages = lines;
  }

  spawnBattleParticles(targetSide, moveType) {
    if (!this.battle) return;
    const cx = targetSide === 'enemy' ? 534 : 174;
    const cy = targetSide === 'enemy' ? 114 : 252;
    const paletteMap = {
      Fire: ['#ff4d4d', '#ff9f43', '#ffe066'],
      Water: ['#38bdf8', '#90e0ef', '#ffffff'],
      Grass: ['#52b788', '#95d5b2', '#70e000'],
      Electric: ['#ffd60a', '#fff3b0', '#ffffff'],
      Bug: ['#9ef01a', '#ffbe0b', '#ffffff'],
      Normal: ['#ffffff', '#fde68a', '#cbd5e1'],
    };
    const colors = paletteMap[moveType] || paletteMap.Normal;
    for (let i = 0; i < 16; i += 1) {
      const angle = (Math.PI * 2 * i) / 16 + Math.random() * 0.4;
      const speed = 2.6 + Math.random() * 4.2;
      this.battle.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: i % 2 === 0 ? 8 : 5,
        color: colors[i % colors.length],
        life: 16 + Math.floor(Math.random() * 8),
      });
    }
  }

  checkPostTurnFaint() {
    const b = this.battle;
    const playerMon = this.party[b.playerIdx];
    const enemyMon = b.enemyParty[b.enemyIdx];
    if (enemyMon.hp <= 0) {
      this.handleEnemyFainted();
    } else if (playerMon.hp <= 0) {
      this.handlePlayerFainted();
    } else {
      b.phase = 'MAIN_MENU';
    }
  }

  handleEnemyFainted() {
    const b = this.battle;
    const playerMon = this.party[b.playerIdx];
    const enemyMon = b.enemyParty[b.enemyIdx];

    const xpRes = awardExperience(playerMon, enemyMon, b.isTrainer);
    const msgs = [`Foe ${enemyMon.name} fainted!`, `${playerMon.name} gained ${xpRes.gainedXp} XP!`];

    if (xpRes.levelsGained.length > 0) {
      this.audio.levelUp();
      msgs.push(`${playerMon.name} grew to Lv.${playerMon.level}!`);
    }
    for (const moveName of xpRes.learnedMoves) {
      msgs.push(`${playerMon.name} learned ${moveName}!`);
    }

    b.messages = msgs;
    b.phase = 'MESSAGE';
    b.pendingEvents = [
      () => {
        if (!b.isTrainer && enemyMon) {
          this.checkMissionProgress('catch', { mapId: this.mapId, speciesId: enemyMon.speciesId });
          this.checkMissionProgress('battle_win', { mapId: this.mapId });
        }
        const nextFoeIdx = chooseBestReplacementIdx(b.enemyParty, this.party[b.playerIdx], b.enemyIdx, this.aiMemory.battlePattern);
        if (nextFoeIdx !== -1) {
          b.enemyIdx = nextFoeIdx;
          const nextFoe = b.enemyParty[b.enemyIdx];
          b.enemyDispHp = nextFoe.hp;
          b.enemyStages = { atk: 0, def: 0 };
          b.messages = [`${b.trainerNpc.name} countered with ${nextFoe.name}!`];
          b.phase = 'MESSAGE';
          b.afterMessagePhase = 'MAIN_MENU';
          return;
        }
        if (b.isTrainer && b.trainerNpc) {
          this.defeatedTrainers.add(b.trainerNpc.id);
          this.money += b.trainerNpc.trainer.rewardMoney;
          for (const [itemId, qty] of Object.entries(b.trainerNpc.trainer.rewardItems || {})) {
            this.bag[itemId] = (this.bag[itemId] || 0) + qty;
          }
          const badgeMsg = [];
          if (b.trainerNpc.trainer.badgeId && !this.badges.has(b.trainerNpc.trainer.badgeId)) {
            this.badges.add(b.trainerNpc.trainer.badgeId);
            badgeMsg.push(`Earned the ${b.trainerNpc.trainer.badgeName}!`);
            recordWorldEvent(this.aiMemory, `Won ${b.trainerNpc.trainer.badgeName} in ${MAPS[this.mapId].name}`, 12);
          }
          if (/CRIMSON|VESPERA|MALAKOR|ECLIPSE/i.test(b.trainerNpc.name)) {
            this.aiMemory.crimsonDefeats = (this.aiMemory.crimsonDefeats || 0) + 1;
            recordWorldEvent(this.aiMemory, `Defeated ${b.trainerNpc.name} in ${MAPS[this.mapId].name}`, 10);
            const mDone = this.checkMissionProgress('crimson_defeat', { mapId: this.mapId });
            if (mDone) badgeMsg.push(`MISSION CLEAR: ${mDone}!`);
          } else {
            recordWorldEvent(this.aiMemory, null, 3);
            const mDone = this.checkMissionProgress('battle_win', { mapId: this.mapId });
            if (mDone) badgeMsg.push(`MISSION CLEAR: ${mDone}!`);
          }
          if (b.trainerNpc.trainer.storyFlag) {
            this.storyFlags.add(b.trainerNpc.trainer.storyFlag);
          }
          if (b.trainerNpc.trainer.clearAiObstacleId) {
            this.aiObstacles = this.aiObstacles.filter((o) => o.id !== b.trainerNpc.trainer.clearAiObstacleId);
          }

          if (Number.isInteger(b.tournamentRound) && b.tournamentRound < 2) {
            const nextRound = b.tournamentRound + 1;
            healParty(this.party);
            this.audio.heal();
            b.messages = [
              b.trainerNpc.trainer.defeatLine,
              `Team healed! Advancing to Round ${nextRound + 1}!`,
            ];
            b.phase = 'MESSAGE';
            b.pendingEvents = [() => this.startTournamentRound(nextRound)];
            return;
          }

          if (b.tournamentRound === 2) {
            badgeMsg.push('Won the CHAMPION TROPHY!');
          }

          this.audio.catchSuccess();
          b.messages = [
            b.trainerNpc.trainer.defeatLine,
            ...badgeMsg,
            `Won $${b.trainerNpc.trainer.rewardMoney}!`,
          ];
          b.phase = 'MESSAGE';
          b.pendingEvents = [
            () => {
              this.battle = null;
              this.mode = 'OVERWORLD';
              this.saveGame();
            },
          ];
          return;
        }
        if (b.isLegendaryBoss && b.legendaryLoc) {
          this.storyFlags.add(`encountered_legend_${b.legendarySpeciesId}`);
          this.audio.catchSuccess();
          this.legendCapturePrompt = {
            loc: b.legendaryLoc,
            mon: enemyMon,
            cursor: 0,
            notice: '',
          };
          this.battle = null;
          this.mode = 'LEGEND_CAPTURE_CHALLENGE';
          this.saveGame();
          return;
        }
        if (b.unlockGateFlag) {
          this.storyFlags.add(b.unlockGateFlag);
          this.openDialogue([`${b.gateTitle} UNLOCKED!`, 'The road to the next city is open!']);
        }
        if (b.clearAiObstacleId) {
          this.aiObstacles = this.aiObstacles.filter((o) => o.id !== b.clearAiObstacleId);
          this.money += b.rewardMoney || 350;
          this.bag.greatOrb = (this.bag.greatOrb || 0) + 1;
        }
        this.battle = null;
        this.mode = 'OVERWORLD';
        this.saveGame();
      },
    ];
  }

  handlePlayerFainted() {
    const b = this.battle;
    const fainted = this.party[b.playerIdx];
    const nextHealthy = this.party.findIndex((m) => m.hp > 0);
    if (nextHealthy === -1) {
      b.messages = [
        `${fainted.name} fainted!`,
        'You hurried back to Nurse Maya...',
      ];
      b.phase = 'MESSAGE';
      b.pendingEvents = [
        () => {
          healParty(this.party);
          this.battle = null;
          this.mapId = 'hospital1';
          this.player.x = 10;
          this.player.y = 9;
          this.player.fromX = 10;
          this.player.fromY = 9;
          this.player.dir = 'up';
          this.follower = { x: 10, y: 9, fromX: 10, fromY: 9, dir: 'up' };
          this.zoneBanner = { text: MAPS.hospital1.name, timer: 90 };
          this.renderer3d?.snapCameraForMap(10, 9);
          this.audio.startBgm('center');
          this.audio.heal();
          this.saveGame();
          this.openDialogue([
            'NURSE MAYA: Welcome to the',
            'Pokemon Center! Your team is healed!',
          ]);
        },
      ];
      return;
    }

    b.messages = [`${fainted.name} fainted!`, 'Choose your next monster.'];
    b.partyCursor = nextHealthy;
    b.phase = 'MESSAGE';
    b.afterMessagePhase = 'FORCED_SWITCH';
  }

  render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, SCREEN_W, SCREEN_H);

    if (this.mode === 'TITLE') {
      this.renderTitle(ctx);
      return;
    }

    if (this.mode === 'BATTLE') {
      this.renderBattle(ctx);
      return;
    }

    if (this.mode === 'PARTY') {
      this.renderPartyScreen(ctx);
      return;
    }

    if (this.mode === 'QUESTS') {
      this.renderQuestsScreen(ctx);
      return;
    }

    if (this.mode === 'LEGENDARY_JOURNAL') {
      this.renderLegendaryJournalScreen(ctx);
      return;
    }

    if (this.mode === 'CITY_ACTIVITIES') {
      this.renderCityActivitiesScreen(ctx);
      return;
    }

    if (this.mode === 'WORLD_MAP') {
      this.renderWorldMapScreen(ctx);
      return;
    }

    if (this.mode === 'SHOP') {
      this.renderShopScreen(ctx);
      return;
    }

    if (this.mode === 'PC_STORAGE') {
      this.renderPcStorageScreen(ctx);
      return;
    }

    this.renderOverworld(ctx);

    if (this.mode === 'DIALOGUE' && this.dialogue) {
      this.renderDialogueBox(ctx, this.dialogue.pages[this.dialogue.index]);
    } else if (this.mode === 'STARTER_CONFIRM' && this.starterPrompt) {
      this.renderStarterModal(ctx);
    } else if (this.mode === 'RIDDLE' && this.riddlePrompt) {
      this.renderRiddleModal(ctx);
    } else if (this.mode === 'SCHOOL_QUIZ' && this.schoolQuiz) {
      this.renderSchoolQuizModal(ctx);
    } else if (this.mode === 'HEAL_CONFIRM' && this.healPrompt) {
      this.renderHealConfirmModal(ctx);
    } else if (this.mode === 'CHAMBER_RIDDLE' && this.legendaryRiddle) {
      this.renderChamberRiddleModal(ctx);
    } else if (this.mode === 'LEGEND_CAPTURE_CHALLENGE' && this.legendCapturePrompt) {
      this.renderLegendCaptureModal(ctx);
    } else if (this.mode === 'COOKING_CONTEST' && this.cookingPrompt) {
      this.renderCookingContestModal(ctx);
    }

    if (this.mode === 'TRANSITION' && this.transition) {
      const half = this.transition.duration / 2;
      const alpha =
        this.transition.timer <= half
          ? this.transition.timer / half
          : 1 - (this.transition.timer - half) / half;
      ctx.fillStyle = `rgba(0, 0, 0, ${Math.min(1, Math.max(0, alpha))})`;
      ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
    }
  }

  renderTitle(ctx) {
    ctx.imageSmoothingEnabled = true;
    const grad = ctx.createLinearGradient(0, 0, 0, SCREEN_H);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(0.52, '#1e3a5f');
    grad.addColorStop(0.84, '#245c44');
    grad.addColorStop(1, '#163829');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

    // Twinkling stars
    for (let i = 0; i < 24; i += 1) {
      const sx = (i * 97 + 29) % SCREEN_W;
      const sy = (i * 53 + 18) % 180;
      const twinkle = (Math.floor(this.animTick / 16) + i) % 3 === 0;
      ctx.fillStyle = twinkle ? '#fef08a' : 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.arc(sx, sy, twinkle ? 2.5 : 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Spotlight pedestals for the starter trio
    const trio = [
      { id: 'emberkit', label: 'EMBERKIT', pill: '#e4573e', x: 76, y: 126, glow: 'rgba(242, 100, 48, 0.42)' },
      { id: 'sproutling', label: 'SPROUTLING', pill: '#3ea86b', x: 292, y: 118, glow: 'rgba(82, 183, 136, 0.42)' },
      { id: 'tidefin', label: 'TIDEFIN', pill: '#3b82f6', x: 508, y: 126, glow: 'rgba(72, 149, 239, 0.42)' },
    ];
    trio.forEach((item, idx) => {
      const bob = Math.sin(this.animTick * 0.06 + idx * 1.4) * 4;
      ctx.fillStyle = item.glow;
      ctx.beginPath();
      ctx.ellipse(item.x + 68, item.y + 132, 62, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.drawImage(this.sprites.monsters[item.id].front, item.x, item.y + bob, 136, 136);

      drawRoundRect(ctx, item.x + 14, item.y + 144, 108, 24, 12, 'rgba(15, 23, 42, 0.78)', item.pill, 1.5);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#f8fafc';
      ctx.font = `700 13px ${UI_FONT}`;
      ctx.fillText(item.label, item.x + 68, item.y + 161);
    });

    // Title emblem with shadow
    ctx.textAlign = 'center';
    ctx.font = `900 54px ${UI_FONT}`;
    ctx.fillStyle = 'rgba(9, 13, 22, 0.75)';
    ctx.fillText('EMBERLEAF', SCREEN_W / 2 + 4, 78);
    ctx.fillStyle = '#ff6b4a';
    ctx.fillText('EMBERLEAF', SCREEN_W / 2, 74);

    ctx.fillStyle = '#d8f3dc';
    ctx.font = `700 16px ${UI_FONT}`;
    ctx.fillText('3D MULTIPLAYER MONSTER RPG', SCREEN_W / 2, 104);

    if (this.hasSave) {
      drawGbaBox(ctx, 220, 326, 280, 108, '#f8fafc', '#334155');
      ctx.textAlign = 'left';
      ctx.fillStyle = '#0f172a';
      ctx.font = `800 22px ${UI_FONT}`;
      ctx.fillText(`${this.titleCursor === 0 ? '▶' : '  '} CONTINUE`, 262, 368);
      ctx.fillText(`${this.titleCursor === 1 ? '▶' : '  '} NEW GAME`, 262, 408);
    } else {
      drawGbaBox(ctx, 180, 344, 360, 68, '#f8fafc', '#334155');
      ctx.fillStyle = Math.floor(this.animTick / 25) % 2 === 0 ? '#0f172a' : '#dc2626';
      ctx.font = `800 20px ${UI_FONT}`;
      ctx.fillText('PRESS Z OR ENTER TO START', SCREEN_W / 2, 386);
    }
    ctx.textAlign = 'left';
  }

  renderOverworld(ctx) {
    const map = MAPS[this.mapId];
    const p = this.player;
    const t = p.moving ? p.moveProgress : 0;
    const interpX = (p.fromX + (p.x - p.fromX) * t) * TILE_SIZE;
    const interpY = (p.fromY + (p.y - p.fromY) * t) * TILE_SIZE;
    const hopOffset = p.hop ? Math.sin(t * Math.PI) * 7 : 0;

    const camX = Math.round(interpX + 8 - VIEW_W / 2);
    const camY = Math.round(interpY + 8 - VIEW_H / 2);

    if (this.renderer3d) {
      this.renderer3d.renderOverworld({
        map,
        player: p,
        follower: this.follower,
        leadSpeciesId: this.party[0]?.speciesId || null,
        peers: this.peers,
        livingNpcs: this.livingNpcs,
        cityTraffic: this.cityTraffic,
        bikeActive: this.bikeActive && !map.indoor && (this.bag.turboBike || 0) > 0,
        roamingWilds: this.roamingWilds,
        collectedPickups: this.collectedPickups,
        animTick: this.animTick,
        isDialogue: this.mode === 'DIALOGUE',
        storyFlags: this.storyFlags,
        aiObstacles: this.aiObstacles,
        weather: this.weather,
        worldTime: this.worldTime,
        chamberSwitchCount: this.chamberSwitches[this.mapId] || 0,
        onDoorSlide: () => this.audio.doorSlide(),
      });

      ctx.imageSmoothingEnabled = true;

      // Floating Context Prompt when facing any interactive NPC, PC, Counter, Bed or Bench
      const promptInfo = this.getPromptAhead();
      if (promptInfo && this.mode === 'OVERWORLD') {
        const pw = Math.max(175, promptInfo.label.length * 7.5 + 28);
        drawRoundRect(ctx, SCREEN_W / 2 - pw / 2, SCREEN_H - 54, pw, 30, 15, 'rgba(15, 23, 42, 0.9)', '#38bdf8', 2);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#f8fafc';
        ctx.font = `800 12px ${UI_FONT}`;
        ctx.fillText(promptInfo.label, SCREEN_W / 2, SCREEN_H - 35);
        ctx.textAlign = 'left';
      }

      // Project floating mood/behavior tags above Intelligent Roaming Wild Pokémon
      for (const w of this.roamingWilds) {
        const icon = getWildStateIcon(w.state);
        if (!icon) continue;
        const proj = this.renderer3d.projectToScreen(w.renderX, 1.45, w.renderY);
        if (!proj.visible) continue;
        drawRoundRect(ctx, proj.x - 14, proj.y - 11, 28, 18, 6, 'rgba(15, 23, 42, 0.78)', '#94a3b8', 1);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffffff';
        ctx.font = `700 11px ${UI_FONT}`;
        ctx.fillText(icon, proj.x, proj.y + 2);
        ctx.textAlign = 'left';
      }

      // Project floating labels for locked City Gates & dynamic AI Obstacles
      for (const gate of CITY_GATES) {
        if (gate.mapId !== this.mapId || this.storyFlags.has(gate.requiredFlag)) continue;
        const proj = this.renderer3d.projectToScreen(gate.x + (gate.width - 1) * 0.5, 1.9, gate.y);
        if (!proj.visible) continue;
        drawRoundRect(ctx, proj.x - 56, proj.y - 12, 112, 20, 6, 'rgba(220, 38, 38, 0.92)', '#fef08a', 1.5);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffffff';
        ctx.font = `800 10px ${UI_FONT}`;
        ctx.fillText(`🔒 ${gate.title}`, proj.x, proj.y + 2);
        ctx.textAlign = 'left';
      }
      for (const obs of this.aiObstacles) {
        if (obs.mapId !== this.mapId) continue;
        const proj = this.renderer3d.projectToScreen(obs.x, 2.05, obs.y);
        if (!proj.visible) continue;
        drawRoundRect(ctx, proj.x - 54, proj.y - 12, 108, 20, 6, 'rgba(126, 34, 206, 0.9)', '#facc15', 1.5);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffffff';
        ctx.font = `800 10px ${UI_FONT}`;
        ctx.fillText(`⚡ ${obs.title}`, proj.x, proj.y + 2);
        ctx.textAlign = 'left';
      }

      // Project floating nametags for online friends in 3D space
      for (const peer of this.peers.values()) {
        if (peer.mapId !== this.mapId) continue;
        const proj = this.renderer3d.projectToScreen(peer.renderX, 2.05, peer.renderY);
        if (!proj.visible) continue;
        const tag = peer.badges?.length ? `${peer.username} ★${peer.badges.length}` : peer.username;
        ctx.font = `700 12px ${UI_FONT}`;
        const tw = ctx.measureText(tag).width + 14;
        drawRoundRect(ctx, proj.x - tw / 2, proj.y - 16, tw, 20, 6, 'rgba(15, 23, 42, 0.86)', '#60a5fa', 1.5);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#f8fafc';
        ctx.fillText(tag, proj.x, proj.y - 2);
        ctx.textAlign = 'left';
      }

      // Project floating FIRE / WATER / GRASS labels over starter orbs in lab
      if (this.mapId === 'lab' && this.party.length === 0) {
        const badges = [
          { x: 9, z: 3, label: 'FIRE', color: '#ef4444' },
          { x: 10, z: 3, label: 'WATER', color: '#3b82f6' },
          { x: 11, z: 3, label: 'GRASS', color: '#22c55e' },
        ];
        for (const bd of badges) {
          const proj = this.renderer3d.projectToScreen(bd.x, 1.65 + Math.sin(this.animTick * 0.1) * 0.08, bd.z);
          if (!proj.visible) continue;
          drawRoundRect(ctx, proj.x - 26, proj.y - 12, 52, 20, 6, bd.color, '#0f172a', 2);
          ctx.textAlign = 'center';
          ctx.fillStyle = '#ffffff';
          ctx.font = `800 11px ${UI_FONT}`;
          ctx.fillText(bd.label, proj.x, proj.y + 2);
        }
        ctx.textAlign = 'left';
      }
    } else {
      ctx.fillStyle = map.indoor ? '#1a202c' : '#1b4332';
      ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

      ctx.save();
      ctx.scale(WORLD_SCALE, WORLD_SCALE);
      ctx.imageSmoothingEnabled = false;

      for (let row = 0; row < map.height; row += 1) {
        for (let col = 0; col < map.width; col += 1) {
          const sx = col * TILE_SIZE - camX;
          const sy = row * TILE_SIZE - camY;
          if (sx < -TILE_SIZE || sy < -TILE_SIZE || sx > VIEW_W || sy > VIEW_H) continue;
          drawTile(ctx, map.rows[row][col], sx, sy, this.animTick, map, col, row);
        }
      }

      for (const item of map.pickups) {
        if (this.collectedPickups.has(item.id)) continue;
        drawPickupOrb(ctx, item.x * TILE_SIZE - camX, item.y * TILE_SIZE - camY);
      }

      const actors = [
        ...map.npcs.map((n) => ({
          kind: 'char',
          role: n.sprite,
          dir: n.dir,
          stepFrame: 0,
          px: n.x * TILE_SIZE - camX,
          py: n.y * TILE_SIZE - camY,
        })),
        {
          kind: 'char',
          role: 'player',
          dir: p.dir,
          stepFrame: p.moving ? (Math.floor(p.moveProgress * 4) % 2 === 0 ? 1 : 3) : 0,
          px: Math.round(interpX - camX),
          py: Math.round(interpY - camY - hopOffset),
        },
      ];
      actors.sort((a, b) => a.py - b.py);
      for (const actor of actors) {
        drawCharacter(ctx, actor.role, actor.dir, actor.stepFrame, actor.px, actor.py);
      }
      ctx.restore();
      ctx.imageSmoothingEnabled = true;
    }

    // Zone banner & AI Weather/Director Pill
    if (this.zoneBanner && this.zoneBanner.timer > 0) {
      drawGbaBox(ctx, 16, 16, 300, 48, '#f8fafc', '#3b82f6');
      ctx.fillStyle = '#0f172a';
      ctx.font = `800 18px ${UI_FONT}`;
      ctx.fillText(this.zoneBanner.text, 34, 46);
    }
    if (!map.indoor && this.mode === 'OVERWORLD') {
      const obsCount = this.aiObstacles.filter((o) => o.mapId === this.mapId).length;
      const phase = getTimePhase(this.worldTime);
      const aiText = `${phase.icon} ${phase.label} • ${this.weather.name} • Cities ${this.discoveredCities.size}/18${obsCount ? ` • ${obsCount} Trial` : ''}`;
      const pillY = this.zoneBanner?.timer > 0 ? 70 : 16;
      drawRoundRect(ctx, 16, pillY, 372, 26, 8, 'rgba(15, 23, 42, 0.86)', '#a855f7', 1.5);
      ctx.fillStyle = '#f3e8ff';
      ctx.font = `700 11px ${UI_FONT}`;
      ctx.fillText(aiText, 26, pillY + 17);
    }

    // Mini party badge top-right with crisp creature icon
    if (this.party.length > 0 && this.mode === 'OVERWORLD') {
      const lead = this.party[0];
      drawRoundRect(ctx, SCREEN_W - 242, 16, 226, 48, 10, 'rgba(15, 23, 42, 0.9)', '#94a3b8', 2);
      ctx.drawImage(this.sprites.monsters[lead.speciesId].icon, SCREEN_W - 236, 19, 42, 42);
      ctx.fillStyle = '#f8fafc';
      ctx.font = `700 15px ${UI_FONT}`;
      ctx.fillText(`${lead.name}  Lv${lead.level}`, SCREEN_W - 188, 46);
    }

    // Live City / Route Mini-Map Radar (bottom-right outdoors)
    if (!map.indoor && this.mode === 'OVERWORLD') {
      this.renderMiniMap(ctx, map);
    }
  }

  renderMiniMap(ctx, map) {
    const mw = 132;
    const mh = Math.max(76, Math.round((map.height / map.width) * mw));
    const mx = SCREEN_W - mw - 14;
    const my = SCREEN_H - mh - 14;
    drawRoundRect(ctx, mx - 4, my - 18, mw + 8, mh + 22, 8, 'rgba(15, 23, 42, 0.85)', '#64748b', 2);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = `800 9px ${UI_FONT}`;
    ctx.fillText(`MAP (${this.player.x},${this.player.y})`, mx + 4, my - 5);

    const cw = mw / map.width;
    const chh = mh / map.height;
    for (let r = 0; r < map.height; r += 1) {
      for (let c = 0; c < map.width; c += 1) {
        const ch = map.rows[r][c];
        let col = '#4a9e42';
        if (ch === ',' || ch === 'd') col = '#e5cf99';
        else if (ch === '~') col = '#38bdf8';
        else if (ch === 'T') col = '#1b4332';
        else if (ch === 'g') col = '#70e000';
        else if (ch === 'C') col = '#ef4444';
        else if (ch === 'G') col = '#facc15';
        else if (ch === 'K') col = '#3b82f6';
        else if (ch === 'r' || ch === 'h' || ch === 'c' || ch === 'w') col = '#94a3b8';
        ctx.fillStyle = col;
        ctx.fillRect(mx + c * cw, my + r * chh, Math.ceil(cw), Math.ceil(chh));
      }
    }

    // Online friends dots
    for (const peer of this.peers.values()) {
      if (peer.mapId !== this.mapId) continue;
      ctx.fillStyle = '#60a5fa';
      ctx.fillRect(mx + peer.renderX * cw - 2, my + peer.renderY * chh - 2, 5, 5);
    }

    // Player dot
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(mx + this.player.x * cw - 2.5, my + this.player.y * chh - 2.5, 6, 6);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(mx + this.player.x * cw - 1.5, my + this.player.y * chh - 1.5, 4, 4);
  }

  renderDialogueBox(ctx, lines) {
    ctx.imageSmoothingEnabled = true;
    drawGbaBox(ctx, 18, 338, SCREEN_W - 36, 124, '#f8fafc', '#0f766e');
    ctx.fillStyle = '#0f172a';
    ctx.font = `700 22px ${UI_FONT}`;
    ctx.fillText(lines[0] || '', 42, 386);
    ctx.fillText(lines[1] || '', 42, 424);

    if (Math.floor(this.animTick / 18) % 2 === 0) {
      ctx.fillStyle = '#e63946';
      ctx.fillText('▼', SCREEN_W - 56, 434);
    }
  }

  renderStarterModal(ctx) {
    ctx.imageSmoothingEnabled = true;
    const sp = SPECIES[this.starterPrompt.speciesId];
    drawGbaBox(ctx, 74, 34, 572, 286, '#f8fafc', '#334155');
    ctx.fillStyle = 'rgba(148, 163, 184, 0.32)';
    ctx.beginPath();
    ctx.ellipse(186, 250, 68, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(this.sprites.monsters[sp.id].front, 108, 86, 156, 156);

    ctx.fillStyle = '#0f172a';
    ctx.font = `800 28px ${UI_FONT}`;
    ctx.fillText(sp.name, 294, 96);

    drawRoundRect(ctx, 294, 112, 116, 30, 8, TYPE_COLORS[sp.type], '#1e293b', 2);
    ctx.fillStyle = '#111827';
    ctx.font = `800 15px ${UI_FONT}`;
    ctx.fillText(sp.type.toUpperCase(), 312, 132);

    ctx.fillStyle = '#334155';
    ctx.font = `600 19px ${UI_FONT}`;
    ctx.fillText(`HP ${sp.baseHp}    ATK ${sp.baseAtk}`, 294, 180);
    ctx.fillText(`DEF ${sp.baseDef}   SPD ${sp.baseSpd}`, 294, 212);

    const yesPrefix = this.starterPrompt.cursor === 0 ? '▶' : '  ';
    const noPrefix = this.starterPrompt.cursor === 1 ? '▶' : '  ';
    ctx.fillStyle = '#0f172a';
    ctx.font = `800 22px ${UI_FONT}`;
    ctx.fillText(`${yesPrefix} PICK`, 294, 274);
    ctx.fillText(`${noPrefix} BACK`, 442, 274);

    this.renderDialogueBox(ctx, [`Choose ${sp.name}, the ${sp.type} type partner?`, '']);
  }

  renderRiddleModal(ctx) {
    ctx.imageSmoothingEnabled = true;
    const r = this.riddlePrompt;
    drawGbaBox(ctx, 64, 54, 592, 264, '#f8fafc', '#7e22ce');
    ctx.fillStyle = '#581c87';
    ctx.font = `900 20px ${UI_FONT}`;
    ctx.fillText('AI GAME MASTER SEAL — ANSWER TO PASS', 92, 96);

    ctx.fillStyle = '#0f172a';
    ctx.font = `700 18px ${UI_FONT}`;
    ctx.fillText(r.riddle.prompt.slice(0, 52), 92, 134);
    if (r.riddle.prompt.length > 52) {
      ctx.fillText(r.riddle.prompt.slice(52), 92, 160);
    }

    r.riddle.options.forEach((opt, idx) => {
      const y = 184 + idx * 40;
      const sel = idx === r.cursor;
      drawRoundRect(ctx, 92, y, 536, 34, 8, sel ? '#f3e8ff' : '#e2e8f0', sel ? '#7e22ce' : '#94a3b8', 2);
      ctx.fillStyle = sel ? '#581c87' : '#0f172a';
      ctx.font = `800 17px ${UI_FONT}`;
      ctx.fillText(`${sel ? '▶ ' : '  '}${opt}`, 110, y + 23);
    });
  }

  renderPartyScreen(ctx) {
    ctx.imageSmoothingEnabled = true;
    ctx.fillStyle = '#1e3a5f';
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

    ctx.fillStyle = '#f8fafc';
    ctx.font = `800 18px ${UI_FONT}`;
    const badgeNames = [];
    if (this.badges.has('solar')) badgeNames.push('SOLAR');
    if (this.badges.has('storm')) badgeNames.push('STORM');
    const badgeText = badgeNames.length ? `BADGES: ${badgeNames.join(', ')}` : 'BADGES: 0/2';
    ctx.fillText(`PARTY (${this.party.length}/6)   ${badgeText}   $${this.money}`, 24, 38);

    if (this.party.length === 0) {
      drawGbaBox(ctx, 80, 140, 560, 120, '#f8fafc', '#334155');
      ctx.fillStyle = '#0f172a';
      ctx.font = `700 22px ${UI_FONT}`;
      ctx.fillText('No monsters yet!', 116, 190);
      ctx.fillText("Pick a starter from Prof. Alder's table.", 116, 226);
    } else {
      this.party.forEach((mon, idx) => {
        const y = 58 + idx * 62;
        const selected = idx === this.partyCursor;
        const swapped = idx === this.partySwapSource;
        const bg = swapped ? '#fde68a' : selected ? '#ffffff' : '#dbeafe';
        drawRoundRect(ctx, 22, y, SCREEN_W - 44, 54, 10, bg, selected ? '#e63946' : '#1e293b', 3);
        ctx.drawImage(this.sprites.monsters[mon.speciesId].icon, 32, y + 4, 46, 46);

        ctx.fillStyle = '#0f172a';
        ctx.font = `800 19px ${UI_FONT}`;
        ctx.fillText(`${idx === 0 ? '★ ' : ''}${mon.name}`, 92, y + 33);
        ctx.fillText(`Lv.${mon.level}`, 268, y + 33);

        const ratio = mon.hp / mon.maxHp;
        ctx.fillStyle = '#334155';
        ctx.fillRect(356, y + 20, 180, 14);
        ctx.fillStyle = hpColor(ratio);
        ctx.fillRect(356, y + 20, Math.round(180 * ratio), 14);

        ctx.fillStyle = '#0f172a';
        ctx.font = `700 18px ${UI_FONT}`;
        ctx.fillText(`${mon.hp}/${mon.maxHp}`, 554, y + 33);
      });
    }

    ctx.fillStyle = '#cbd5e1';
    ctx.font = `600 15px ${UI_FONT}`;
    const candyQty = this.bag.rareCandy || 0;
    ctx.fillText(`A: Swap   E: Rare Candy (${candyQty})   F: Use Stone/Booster/Food   B/P: Close`, 24, 458);
  }

  renderShopScreen(ctx) {
    ctx.imageSmoothingEnabled = true;
    const s = this.shopState;
    const tab = s.tab || 'BUY';
    ctx.fillStyle = '#172554';
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

    ctx.fillStyle = '#f8fafc';
    ctx.font = `900 17px ${UI_FONT}`;
    ctx.fillText(`${s.shopName.slice(0, 26)}`, 22, 36);

    // BUY / SELL / SERVICE tabs
    const tabs = s.serviceType ? ['BUY', 'SELL', 'SERVICE'] : ['BUY', 'SELL'];
    tabs.forEach((tName, tIdx) => {
      const tx = 296 + tIdx * 82;
      const fill = tab === tName ? (tName === 'BUY' ? '#3b82f6' : tName === 'SELL' ? '#10b981' : '#f59e0b') : '#1e293b';
      drawRoundRect(ctx, tx, 14, 76, 28, 7, fill, '#93c5fd', 2);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.font = `800 11px ${UI_FONT}`;
      ctx.fillText(tName, tx + 38, 32);
    });
    ctx.textAlign = 'left';

    ctx.fillStyle = '#fde047';
    ctx.font = `800 18px ${UI_FONT}`;
    ctx.fillText(`$${this.money}`, SCREEN_W - 110, 36);

    const sellList = Object.keys(this.bag).filter((id) => (this.bag[id] || 0) > 0 && ITEMS[id] && ITEMS[id].price > 0);
    const serviceList = s.serviceType === 'tm_tutor'
      ? (s.tmCatalog || [])
      : s.serviceType
        ? [{ id: s.serviceType, label: SHOP_SERVICE_LABELS[s.serviceType] || 'Special Shop Service' }]
        : [];
    const list = tab === 'BUY' ? s.items : tab === 'SELL' ? sellList : serviceList;

    if (list.length === 0) {
      drawGbaBox(ctx, 40, 110, SCREEN_W - 80, 90, '#f8fafc', '#64748b');
      ctx.fillStyle = '#0f172a';
      ctx.font = `700 18px ${UI_FONT}`;
      ctx.fillText('Nothing here yet! Buy items in the BUY tab.', 70, 162);
    } else if (tab === 'SERVICE') {
      list.slice(0, 5).forEach((svc, idx) => {
        const y = 62 + idx * 62;
        const selected = idx === s.cursor;
        drawRoundRect(ctx, 24, y, SCREEN_W - 48, 52, 10, selected ? '#ffffff' : '#fef3c7', selected ? '#f59e0b' : '#1e293b', 3);
        ctx.fillStyle = '#0f172a';
        ctx.font = `800 17px ${UI_FONT}`;
        const label = svc.moveId ? `TM: TEACH ${MOVES[svc.moveId]?.name || svc.moveId} (${MOVES[svc.moveId]?.type})` : svc.label;
        ctx.fillText(`${selected ? '▶ ' : '  '}${label}`, 38, y + 32);
        if (svc.price) {
          ctx.fillStyle = svc.requireBadges && this.badges.size < svc.requireBadges ? '#dc2626' : '#047857';
          ctx.fillText(
            svc.requireBadges && this.badges.size < svc.requireBadges ? `🔒${svc.requireBadges} Badges` : `$${svc.price}`,
            SCREEN_W - 150,
            y + 32,
          );
        }
      });
    } else {
      const shopStart = Math.max(0, Math.min(list.length - 5, s.cursor - 2));
      list.slice(shopStart, shopStart + 5).forEach((itemId, offset) => {
        const idx = shopStart + offset;
        const it = ITEMS[itemId];
        if (!it) return;
        const y = 62 + offset * 62;
        const selected = idx === s.cursor;
        const price = tab === 'BUY'
          ? getEffectiveItemPrice(itemId, s.hostMapId || this.mapId, s.priceMult || 1.0)
          : (it.sellBonus ? Math.floor(it.price * 0.9) : Math.max(25, Math.floor(it.price / 2)));
        const locked = tab === 'BUY' && it.requireBadges && this.badges.size < it.requireBadges;
        drawRoundRect(ctx, 24, y, SCREEN_W - 48, 52, 10, selected ? '#ffffff' : '#dbeafe', selected ? '#ef4444' : '#1e293b', 3);
        ctx.fillStyle = locked ? '#94a3b8' : '#0f172a';
        ctx.font = `800 17px ${UI_FONT}`;
        ctx.fillText(`${selected ? '▶ ' : '  '}${it.name}`, 36, y + 32);

        ctx.fillStyle = '#334155';
        ctx.font = `600 13px ${UI_FONT}`;
        ctx.fillText(it.description.slice(0, 34), 248, y + 32);

        ctx.fillStyle = locked ? '#dc2626' : tab === 'BUY' ? '#0f172a' : '#047857';
        ctx.font = `800 16px ${UI_FONT}`;
        ctx.fillText(locked ? `🔒${it.requireBadges}B` : `${tab === 'SELL' ? '+' : ''}$${price}`, 526, y + 32);
        ctx.fillStyle = '#475569';
        ctx.font = `700 14px ${UI_FONT}`;
        ctx.fillText(`Bag:${this.bag[itemId] || 0}`, 616, y + 32);
      });
    }

    drawGbaBox(ctx, 24, 384, SCREEN_W - 48, 74, '#f8fafc', '#3b82f6');
    ctx.fillStyle = '#0f172a';
    ctx.font = `700 15px ${UI_FONT}`;
    const footerDef = `${s.clerkName}: Left/Right toggles ${tabs.join('/')} • A confirms • B leaves`;
    ctx.fillText((s.notice || footerDef).slice(0, 74), 40, 427);
  }

  renderSchoolQuizModal(ctx) {
    ctx.imageSmoothingEnabled = true;
    const q = this.schoolQuiz;
    drawGbaBox(ctx, 64, 54, 592, 264, '#f8fafc', '#0284c7');
    ctx.fillStyle = '#0369a1';
    ctx.font = `900 19px ${UI_FONT}`;
    ctx.fillText(`${q.schoolCity} POKEMON SCHOOL — ${q.teacherName}`, 90, 94);

    ctx.fillStyle = '#0f172a';
    ctx.font = `700 17px ${UI_FONT}`;
    ctx.fillText(q.lesson.prompt.slice(0, 56), 90, 132);
    if (q.lesson.prompt.length > 56) {
      ctx.fillText(q.lesson.prompt.slice(56), 90, 156);
    }

    q.lesson.options.forEach((opt, idx) => {
      const y = 182 + idx * 40;
      const sel = idx === q.cursor;
      drawRoundRect(ctx, 90, y, 536, 34, 8, sel ? '#e0f2fe' : '#e2e8f0', sel ? '#0284c7' : '#94a3b8', 2);
      ctx.fillStyle = sel ? '#0369a1' : '#0f172a';
      ctx.font = `800 16px ${UI_FONT}`;
      ctx.fillText(`${sel ? '▶ ' : '  '}${opt}`, 108, y + 23);
    });
  }

  renderWorldMapScreen(ctx) {
    ctx.imageSmoothingEnabled = true;
    ctx.fillStyle = '#0c192c';
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

    ctx.fillStyle = '#f8fafc';
    ctx.font = `900 20px ${UI_FONT}`;
    ctx.fillText(`WORLD MAP & FAST TRAVEL (${this.discoveredCities.size}/18 CITIES)`, 22, 34);

    // Continent visual panel (Left) + City List/Info (Right)
    drawRoundRect(ctx, 20, 50, 404, 374, 12, '#132a46', '#38bdf8', 2);
    // Stylized sea & green continent landmass
    ctx.fillStyle = '#2d6a4f';
    ctx.beginPath();
    ctx.roundRect(42, 72, 360, 330, 38);
    ctx.fill();

    // Draw connecting highway lines
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < CITY_DIRECTORY.length - 1; i += 1) {
      const a = CITY_DIRECTORY[i];
      const b = CITY_DIRECTORY[i + 1];
      ctx.beginPath();
      ctx.moveTo(42 + a.mapX * 356, 72 + a.mapY * 324);
      ctx.lineTo(42 + b.mapX * 356, 72 + b.mapY * 324);
      ctx.stroke();
    }

    CITY_DIRECTORY.forEach((city, idx) => {
      const cx = 42 + city.mapX * 356;
      const cy = 72 + city.mapY * 324;
      const unlocked = this.discoveredCities.has(city.id) || this.badges.has('storm') || this.badges.size >= 2;
      const selected = idx === this.worldMapCursor;
      const isHere = city.id === this.mapId;

      ctx.beginPath();
      ctx.arc(cx, cy, selected ? 9 : 6, 0, Math.PI * 2);
      ctx.fillStyle = isHere ? '#facc15' : unlocked ? '#38bdf8' : '#64748b';
      ctx.fill();
      ctx.lineWidth = selected ? 3 : 1.5;
      ctx.strokeStyle = selected ? '#ef4444' : '#0f172a';
      ctx.stroke();

      if (selected || isHere) {
        ctx.fillStyle = '#ffffff';
        ctx.font = `800 10px ${UI_FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText(city.name.split(' ')[0], cx, cy - 12);
        ctx.textAlign = 'left';
      }
    });

    // Right panel: selected city card + quick list
    const selCity = CITY_DIRECTORY[this.worldMapCursor];
    const unlocked = this.discoveredCities.has(selCity.id) || this.badges.has('storm') || this.badges.size >= 2;
    drawRoundRect(ctx, 438, 50, 262, 134, 10, '#f8fafc', '#38bdf8', 2.5);
    ctx.fillStyle = '#0f172a';
    ctx.font = `900 15px ${UI_FONT}`;
    ctx.fillText(selCity.name, 452, 76);
    ctx.fillStyle = '#2563eb';
    ctx.font = `700 12px ${UI_FONT}`;
    ctx.fillText(`Region: ${selCity.region} • Biome: ${selCity.biome}`, 452, 98);
    ctx.fillStyle = '#334155';
    ctx.font = `600 12px ${UI_FONT}`;
    ctx.fillText(selCity.tagline.slice(0, 34), 452, 120);
    ctx.fillStyle = unlocked ? '#16a34a' : '#dc2626';
    ctx.font = `800 13px ${UI_FONT}`;
    ctx.fillText(unlocked ? '▶ PRESS A (ENTER) TO FLY HERE' : '🔒 VISIT ROAD OR EARN 2 BADGES', 452, 152);
    if (selCity.badge) {
      ctx.fillStyle = this.badges.has(selCity.badge) ? '#16a34a' : '#b45309';
      ctx.fillText(`Gym Badge: ${selCity.badge.toUpperCase()} ${this.badges.has(selCity.badge) ? '✓' : ''}`, 452, 172);
    }

    // Scrollable mini city index
    drawRoundRect(ctx, 438, 194, 262, 230, 10, '#1e293b', '#475569', 2);
    const startIdx = Math.max(0, Math.min(CITY_DIRECTORY.length - 8, this.worldMapCursor - 3));
    CITY_DIRECTORY.slice(startIdx, startIdx + 8).forEach((c, offset) => {
      const i = startIdx + offset;
      const y = 204 + offset * 27;
      const active = i === this.worldMapCursor;
      drawRoundRect(ctx, 448, y, 242, 24, 5, active ? '#3b82f6' : 'transparent', null);
      ctx.fillStyle = active ? '#ffffff' : this.discoveredCities.has(c.id) ? '#bae6fd' : '#94a3b8';
      ctx.font = `700 12px ${UI_FONT}`;
      ctx.fillText(`${i + 1}. ${c.name}`, 456, y + 16);
    });

    ctx.fillStyle = '#cbd5e1';
    ctx.font = `600 14px ${UI_FONT}`;
    ctx.fillText('Arrows: Select City   A: Fast Travel   B / T: Close', 22, 456);
  }

  renderQuestsScreen(ctx) {
    ctx.imageSmoothingEnabled = true;
    ctx.fillStyle = '#131d33';
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

    ctx.fillStyle = '#f8fafc';
    ctx.font = `900 20px ${UI_FONT}`;
    ctx.fillText(`OPEN-WORLD JOURNAL  (Badges ${this.badges.size}/8 • Cities ${this.discoveredCities.size}/18)`, 24, 38);

    const chapters = [
      {
        title: 'Ch.1: First Spark & Sunleaf Solar Badge',
        desc: 'Pick starter in Lab & defeat Leader Aria in Sunleaf Gym',
        done: this.badges.has('solar'),
      },
      {
        title: 'Ch.2: 8-Gym Continental League & Summit Storm',
        desc: 'Conquer Sunleaf, Summit, Canopy, Glacier, Dynamo, Steel, Magma & Horizon Gyms',
        done: this.badges.size >= 4,
      },
      {
        title: 'Ch.3: Syndicate Crimson Investigation',
        desc: 'Clear Syndicate Crimson at Voltspire & find Hidden HQ under Obsidian Bastion',
        done: this.storyFlags.has('crimson_hideout_cleared'),
      },
      {
        title: 'Ch.4: Crimson Vault Showdown (Director Malakor)',
        desc: 'Storm Syndicate Vault & defeat Supreme Director Malakor',
        done: this.storyFlags.has('crimson_syndicate_defeated'),
      },
      {
        title: 'Ch.5: Skycrest Grand Championship',
        desc: 'Travel to Skycrest Stadium & win the 3-Round Champion Trophy',
        done: this.storyFlags.has('champion_trophy'),
      },
    ];

    chapters.forEach((ch, idx) => {
      const y = 62 + idx * 72;
      const bg = ch.done ? '#dcfce7' : '#f8fafc';
      const border = ch.done ? '#16a34a' : '#3b82f6';
      drawRoundRect(ctx, 24, y, SCREEN_W - 48, 60, 10, bg, border, 2.5);
      ctx.fillStyle = '#0f172a';
      ctx.font = `800 16px ${UI_FONT}`;
      ctx.fillText(ch.title, 42, y + 24);
      ctx.fillStyle = '#334155';
      ctx.font = `600 13px ${UI_FONT}`;
      ctx.fillText(ch.desc, 42, y + 46);

      drawRoundRect(ctx, SCREEN_W - 148, y + 15, 104, 28, 8, ch.done ? '#16a34a' : '#f59e0b', null);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.font = `800 13px ${UI_FONT}`;
      ctx.fillText(ch.done ? 'DONE ✓' : 'ACTIVE', SCREEN_W - 96, y + 34);
      ctx.textAlign = 'left';
    });

    const trophyText = this.storyFlags.has('champion_trophy') ? '★ GRAND CHAMPION' : `Syndicate Progress: ${SYNDICATE_CHAPTERS.filter((s) => this.storyFlags.has(s.flag)).length}/4`;
    ctx.fillStyle = '#fde047';
    ctx.font = `700 15px ${UI_FONT}`;
    ctx.fillText(`${trophyText}     Press B / Q to close`, 24, 456);
  }

  renderBattle(ctx) {
    ctx.imageSmoothingEnabled = true;
    const b = this.battle;
    const playerMon = this.party[b.playerIdx];
    const enemyMon = b.enemyParty[b.enemyIdx];

    if (this.renderer3d) {
      this.renderer3d.renderBattle({
        playerSpeciesId: playerMon.speciesId,
        enemySpeciesId: enemyMon.speciesId,
        playerAlive: playerMon.hp > 0 || b.shakeTimer > 0,
        enemyAlive: enemyMon.hp > 0 || b.shakeTimer > 0,
        animTick: this.animTick,
      });
    } else {
      const grad = ctx.createLinearGradient(0, 0, 0, 336);
      grad.addColorStop(0, '#9be0ec');
      grad.addColorStop(0.5, '#e8f7ee');
      grad.addColorStop(0.55, '#b6e2a1');
      grad.addColorStop(1, '#dcecc8');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, SCREEN_W, 336);
      ctx.drawImage(this.sprites.monsters[enemyMon.speciesId].front, 462, 34, 144, 144);
      ctx.drawImage(this.sprites.monsters[playerMon.speciesId].back, 102, 168, 144, 144);
    }

    // Battle elemental hit particles
    for (const pt of b.particles) {
      ctx.fillStyle = pt.color;
      ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
    }

    // Enemy HUD (Top-Left)
    drawRoundRect(ctx, 28, 28, 326, 94, 10, 'rgba(15,23,42,0.22)', null);
    drawRoundRect(ctx, 22, 22, 326, 94, 10, '#f8f5e6', '#2b2d42', 3);
    ctx.fillStyle = '#111827';
    ctx.font = `800 20px ${UI_FONT}`;
    ctx.fillText(enemyMon.name, 40, 52);
    ctx.fillText(`Lv.${enemyMon.level}`, 266, 52);

    drawRoundRect(ctx, 40, 66, 86, 24, 6, TYPE_COLORS[enemyMon.type], '#2b2d42', 2);
    ctx.fillStyle = '#111827';
    ctx.font = `800 12px ${UI_FONT}`;
    ctx.fillText(enemyMon.type.toUpperCase(), 50, 83);

    const enemyRatio = Math.max(0, b.enemyDispHp / enemyMon.maxHp);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(142, 71, 186, 16);
    ctx.fillStyle = hpColor(enemyRatio);
    ctx.fillRect(145, 74, Math.round(180 * enemyRatio), 10);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(145, 74, Math.round(180 * enemyRatio), 3);

    if (enemyMon.rarity === 'RARE' || SPECIES[enemyMon.speciesId]?.rarity === 'RARE') {
      drawRoundRect(ctx, 138, 96, 68, 16, 4, '#facc15', '#78350f', 1.5);
      ctx.fillStyle = '#451a03';
      ctx.font = `900 10px ${UI_FONT}`;
      ctx.fillText('★ RARE', 148, 108);
    }
    if (b.isTrainer) {
      ctx.fillStyle = '#e63946';
      ctx.font = `800 13px ${UI_FONT}`;
      ctx.fillText(`FOE ${b.enemyIdx + 1}/${b.enemyParty.length}`, 260, 108);
    }

    // Player HUD (Bottom-Right above menu)
    drawRoundRect(ctx, 374, 206, 326, 114, 10, 'rgba(15,23,42,0.22)', null);
    drawRoundRect(ctx, 368, 200, 326, 114, 10, '#f8f5e6', '#2b2d42', 3);
    ctx.fillStyle = '#111827';
    ctx.font = `800 20px ${UI_FONT}`;
    ctx.fillText(playerMon.name, 386, 230);
    ctx.fillText(`Lv.${playerMon.level}`, 614, 230);

    const playerRatio = Math.max(0, b.playerDispHp / playerMon.maxHp);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(434, 246, 242, 16);
    ctx.fillStyle = hpColor(playerRatio);
    ctx.fillRect(437, 249, Math.round(236 * playerRatio), 10);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(437, 249, Math.round(236 * playerRatio), 3);

    ctx.fillStyle = '#111827';
    ctx.font = `800 16px ${UI_FONT}`;
    ctx.fillText('HP', 388, 260);
    ctx.fillText(`${Math.max(0, Math.round(b.playerDispHp))} / ${playerMon.maxHp}`, 584, 286);

    // XP bar
    const prevXp = playerMon.level ** 3;
    const xpSpan = Math.max(1, playerMon.nextLevelXp - prevXp);
    const xpRatio = Math.min(1, Math.max(0, (playerMon.xp - prevXp) / xpSpan));
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(434, 296, 242, 8);
    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(434, 296, Math.round(242 * xpRatio), 8);

    // Bottom Battle Panel
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 336, SCREEN_W, 144);

    if (b.phase === 'WAITING_PEER') {
      return;
    }

    if (b.phase === 'MESSAGE') {
      drawGbaBox(ctx, 12, 344, SCREEN_W - 24, 124, '#f8fafc', '#0f766e');
      const raw = b.messages[0] || '';
      ctx.fillStyle = '#0f172a';
      ctx.font = `700 22px ${UI_FONT}`;
      ctx.fillText(raw.slice(0, 46), 34, 392);
      if (raw.length > 46) {
        ctx.fillText(raw.slice(46), 34, 428);
      }
      if (Math.floor(this.animTick / 16) % 2 === 0) {
        ctx.fillStyle = '#e63946';
        ctx.fillText('▼', SCREEN_W - 52, 438);
      }
      return;
    }

    if (b.phase === 'MAIN_MENU') {
      drawGbaBox(ctx, 12, 344, 386, 124, '#f8fafc', '#0f766e');
      ctx.fillStyle = '#0f172a';
      ctx.font = `700 22px ${UI_FONT}`;
      ctx.fillText('What will', 34, 392);
      ctx.fillText(`${playerMon.name} do?`, 34, 428);

      drawGbaBox(ctx, 408, 344, 300, 124, '#ffffff', '#334155');
      const opts = ['FIGHT', 'BAG', 'PARTY', 'RUN'];
      ctx.font = `800 20px ${UI_FONT}`;
      opts.forEach((label, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const ox = 432 + col * 140;
        const oy = 392 + row * 44;
        ctx.fillStyle = b.menuCursor === idx ? '#d62828' : '#0f172a';
        ctx.fillText(`${b.menuCursor === idx ? '▶' : '  '}${label}`, ox, oy);
      });
      return;
    }

    if (b.phase === 'FIGHT_MENU') {
      drawGbaBox(ctx, 12, 344, 466, 124, '#ffffff', '#475569');
      ctx.font = `800 18px ${UI_FONT}`;
      playerMon.moves.forEach((slot, idx) => {
        const m = MOVES[slot.id];
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const mx = 32 + col * 222;
        const my = 392 + row * 44;
        ctx.fillStyle = b.moveCursor === idx ? '#d62828' : '#0f172a';
        ctx.fillText(`${b.moveCursor === idx ? '▶' : '  '}${m.name}`, mx, my);
      });

      const activeSlot = playerMon.moves[b.moveCursor];
      const activeMove = MOVES[activeSlot.id];
      drawGbaBox(ctx, 488, 344, 220, 124, '#f8fafc', '#475569');
      ctx.fillStyle = '#0f172a';
      ctx.font = `800 18px ${UI_FONT}`;
      ctx.fillText(`PP  ${activeSlot.pp}/${activeSlot.maxPp}`, 512, 386);
      ctx.fillText(activeMove.type.toUpperCase(), 512, 416);
      ctx.fillText(activeMove.power > 0 ? `PWR ${activeMove.power}` : 'STATUS', 512, 446);
      return;
    }

    if (b.phase === 'BAG_MENU') {
      drawGbaBox(ctx, 12, 344, SCREEN_W - 24, 124, '#ffffff', '#475569');
      ctx.font = `800 16px ${UI_FONT}`;
      const bagOrder = ['potion', 'superPotion', 'hyperPotion', 'orb', 'greatOrb', 'ultraOrb'];
      bagOrder.forEach((id, idx) => {
        const it = ITEMS[id];
        const col = idx < 3 ? 0 : 1;
        const row = idx % 3;
        const ix = 30 + col * 340;
        const iy = 382 + row * 32;
        ctx.fillStyle = b.bagCursor === idx ? '#d62828' : (this.bag[id] || 0) > 0 ? '#0f172a' : '#94a3b8';
        ctx.fillText(`${b.bagCursor === idx ? '▶' : '  '}${it.name} x${this.bag[id] || 0}`, ix, iy);
      });
      return;
    }

    if (b.phase === 'PARTY_MENU' || b.phase === 'FORCED_SWITCH') {
      drawGbaBox(ctx, 12, 344, SCREEN_W - 24, 124, '#ffffff', '#475569');
      const mon = this.party[b.partyCursor];
      ctx.fillStyle = '#0f172a';
      ctx.font = `800 20px ${UI_FONT}`;
      ctx.fillText(`SWITCH (${b.partyCursor + 1}/${this.party.length}): ${mon.name}  Lv.${mon.level}`, 34, 392);
      ctx.fillText(`HP ${mon.hp}/${mon.maxHp}   [${mon.type}]`, 34, 436);
      ctx.fillStyle = '#475569';
      ctx.font = `700 18px ${UI_FONT}`;
      ctx.fillText('▲▼  A: Send Out', 514, 436);
    }
  }

  rememberInteraction(id, name, role, cityName, note) {
    const personality = PERSONALITY_BY_ROLE[role] || 'friendly, observant';
    recordNpcMemory(this.aiMemory, id, note, 1);
    this.lastInteractedNpc = { id, name, role, personality, cityName };
    this.onAiUpdate?.();
  }

  checkMissionProgress(eventType, meta = {}) {
    const missions = this.aiMemory.activeMissions || [];
    if (missions.length === 0) return null;
    let completedTitle = null;
    const remaining = [];

    for (const m of missions) {
      let hit = false;
      if (m.kind === 'investigate_crimson' && eventType === 'crimson_defeat' && (!meta.mapId || m.mapId === meta.mapId)) {
        hit = true;
      } else if (m.kind === 'catch_species' && eventType === 'catch' && (!m.targetSpecies || m.targetSpecies === meta.speciesId)) {
        hit = true;
      } else if (m.kind === 'help_citizen' && (eventType === 'citizen_talk' || eventType === 'battle_win') && m.mapId === meta.mapId) {
        hit = true;
      }

      if (hit) {
        m.progress = (m.progress || 0) + 1;
      }
      if (m.progress >= (m.targetCount || 1) && !completedTitle) {
        completedTitle = m.title;
        this.money += m.rewardMoney || 300;
        if (m.rewardItem) {
          this.bag[m.rewardItem] = (this.bag[m.rewardItem] || 0) + 1;
        }
        recordWorldEvent(this.aiMemory, `Completed Mission: ${m.title}`, 8);
        this.aiMemory.completedMissions = [...(this.aiMemory.completedMissions || []), { id: m.id, kind: m.kind, title: m.title }].slice(-20);
        this.audio.catchSuccess();
      } else {
        remaining.push(m);
      }
    }

    this.aiMemory.activeMissions = remaining;
    if (completedTitle) {
      this.saveGame();
      this.onAiUpdate?.();
    }
    return completedTitle;
  }

  buildAiContext() {
    const map = MAPS[this.mapId];
    return {
      playerName: this.net?.username || this.aiMemory.playerName || 'Trainer',
      mapId: this.mapId,
      mapName: map?.name || 'Sunleaf',
      badges: [...this.badges],
      discoveredCount: this.discoveredCities.size,
      reputation: this.aiMemory.reputation || 0,
      crimsonDefeats: this.aiMemory.crimsonDefeats || 0,
      weather: this.weather?.name || 'CLEAR SKIES',
      recentEvents: this.aiMemory.recentEvents || [],
      activeMissions: this.aiMemory.activeMissions || [],
      party: this.party.map((m) => ({ name: m.name, type: m.type, level: m.level, hp: m.hp, maxHp: m.maxHp })),
    };
  }

  async askCompanion(question) {
    const q = String(question || '').trim();
    if (!q) return null;
    const context = this.buildAiContext();
    let res = null;
    try {
      if (this.net) {
        res = await this.net.askCompanion({ question: q, context });
      }
    } catch {}
    if (!res || !res.answer) {
      res = {
        answer: `Nova: Currently in ${context.mapName} (${context.badges.length}/8 Badges, ${context.discoveredCount}/18 Cities). Try battling or catching ${this.party.length ? 'to level up attacks!' : 'a starter in Prof. Alder Lab!'}`,
        tip: 'Start the Node server (node server.js) for full live LLM AI responses!',
      };
    }
    this.aiMemory.companionHistory = [
      ...(this.aiMemory.companionHistory || []),
      { q, a: res.answer, tip: res.tip || '', ts: Date.now() },
    ].slice(-10);
    this.saveGame();
    this.onAiUpdate?.();
    return res;
  }

  async askActiveNpc(message) {
    const npc = this.lastInteractedNpc || {
      id: `guide_${this.mapId}`,
      name: `${MAPS[this.mapId]?.name?.split(' ')[0] || 'CITY'} CITIZEN`,
      role: 'trainer',
      personality: 'friendly, helpful',
      cityName: MAPS[this.mapId]?.name || 'Sunleaf Metropolis',
    };
    const msg = String(message || '').trim() || 'What is happening around town?';
    const context = {
      ...this.buildAiContext(),
      npcMemory: this.aiMemory.npcMemories[npc.id] || { talks: 0, trust: 0, rememberedNotes: [] },
    };
    let res = null;
    try {
      if (this.net) {
        res = await this.net.askNpcChat({
          npcName: npc.name,
          npcRole: npc.role,
          personality: npc.personality,
          cityName: npc.cityName,
          playerMessage: msg,
          context,
        });
      }
    } catch {}
    if (!res || !res.reply) {
      res = {
        reply: `${npc.name}: Nice chatting, ${context.playerName}! Watch out for Syndicate Crimson around ${npc.cityName}!`,
        mood: 'friendly',
        reactionDelta: 1,
        memoryNote: msg.slice(0, 48),
      };
    }
    recordNpcMemory(this.aiMemory, npc.id, res.memoryNote, res.reactionDelta);
    if (res.reactionDelta) {
      recordWorldEvent(this.aiMemory, null, res.reactionDelta);
    }
    this.lastInteractedNpc = { ...npc, lastReply: res.reply, mood: res.mood };
    this.saveGame();
    this.onAiUpdate?.();
    return res;
  }

  async requestDynamicMission() {
    const leadLv = this.party.length ? Math.max(...this.party.map((m) => m.level)) : 5;
    const targetCity = MAPS[this.mapId]?.indoor ? 'town' : this.mapId;
    let mission = null;
    try {
      if (this.net) {
        const res = await this.net.requestMission({
          mapId: targetCity,
          playerLevel: leadLv,
          badges: [...this.badges],
          completedMissions: this.aiMemory.completedMissions || [],
        });
        mission = res?.mission || null;
      }
    } catch {}
    if (!mission) {
      mission = {
        id: `mission_local_${Date.now()}`,
        mapId: targetCity,
        mapName: MAPS[targetCity]?.name || 'Sunleaf Metropolis',
        kind: 'catch_species',
        title: 'SCOUT WILD MONSTERS',
        description: `Catch or battle a wild monster near ${MAPS[targetCity]?.name || 'town'}!`,
        targetSpecies: null,
        targetCount: 1,
        progress: 0,
        difficulty: 'NORMAL',
        rewardMoney: 300,
        rewardItem: 'greatOrb',
      };
    }
    const existing = this.aiMemory.activeMissions || [];
    this.aiMemory.activeMissions = [...existing.slice(-2), mission];
    this.audio.confirm();
    this.saveGame();
    this.onAiUpdate?.();
    return mission;
  }

  getPromptAhead() {
    const map = MAPS[this.mapId];
    if (!map) return null;
    const { dx, dy } = DIR_DELTA[this.player.dir];
    const tx = this.player.x + dx;
    const ty = this.player.y + dy;
    if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return null;

    const npc = map.npcs.find((n) => n.x === tx && n.y === ty);
    if (npc) {
      if (npc.onInteract === 'heal') return { label: `💖 [Z] Talk to ${npc.name} / Heal` };
      if (npc.onInteract === 'shop') return { label: `🛒 [Z] ${map.name} — Shop / Services` };
      if (npc.onInteract === 'activity_board') return { label: `🏆 [Z] ${npc.name} — City Events & Contests` };
      return { label: `💬 [Z] Talk to ${npc.name}` };
    }
    const citizen = this.livingNpcs.find((c) => Math.round(c.x) === tx && Math.round(c.y) === ty);
    if (citizen) return { label: `💬 [Z] Chat with ${citizen.name}` };

    const wildSpot = this.roamingWilds.find((w) => Math.round(w.x) === tx && Math.round(w.y) === ty);
    if (wildSpot) return { label: `⚡ [Z] Approach Wild ${wildSpot.name}` };

    if (
      map.isSecretChamber &&
      (ty === 3 || ty === 2) &&
      (tx === 8 || tx === 9) &&
      map.secretMeta &&
      !this.storyFlags.has(`caught_legend_${map.secretMeta.speciesId}`)
    ) {
      const sp = SPECIES[map.secretMeta.speciesId];
      return { label: `✨ [Z] Challenge ${map.secretMeta.tier} ${sp?.name || 'Guardian'}` };
    }

    const sign = map.signs.find((s) => s.x === tx && s.y === ty);
    if (sign) {
      if (sign.onInteract === 'nurse_counter') return { label: '💖 [Z] Reception Counter — Heal Team' };
      if (sign.onInteract === 'pc_storage') return { label: '💻 [Z] Open Pokemon PC Storage & Save' };
      if (sign.onInteract === 'bench_rest') return { label: '🛏️ [Z] Rest & Heal Party' };
      if (sign.onInteract === 'secret_portal') return { label: '🌀 [Z] Enter Hidden Sanctum Portal' };
      if (sign.onInteract === 'secret_switch') return { label: `🔮 [Z] Activate ${sign.switchDir} Pillar Switch` };
      if (sign.onInteract === 'secret_clue' || sign.onInteract === 'clue_flag') return { label: '📜 [Z] Read Ancient Clue' };
      return { label: '🪧 [Z] Inspect Sign' };
    }
    return null;
  }

  updateHealConfirm() {
    const h = this.healPrompt;
    if (!h) {
      this.mode = 'OVERWORLD';
      return;
    }
    if (this.consumeAction('left') || this.consumeAction('right') || this.consumeAction('up') || this.consumeAction('down')) {
      h.cursor = 1 - h.cursor;
      this.audio.blip();
    } else if (this.consumeAction('b')) {
      this.audio.blip();
      this.healPrompt = null;
      this.mode = 'OVERWORLD';
    } else if (this.consumeAction('a')) {
      const nurse = h.nurseName;
      const yes = h.cursor === 0;
      this.healPrompt = null;
      if (!yes) {
        this.audio.blip();
        this.openDialogue([`${nurse}: We hope to see you again!`]);
        return;
      }
      healParty(this.party);
      this.renderer3d?.triggerCenterHealAnimation();
      this.audio.heal();
      this.saveGame();
      this.openDialogue([
        `${nurse}: Placing your Orbs on the`,
        'Healing Machine... 100% HP & PP restored!',
        'We hope to see you again!',
      ]);
    }
  }

  renderHealConfirmModal(ctx) {
    ctx.imageSmoothingEnabled = true;
    const h = this.healPrompt;
    drawGbaBox(ctx, 130, 142, 460, 168, '#fff1f2', '#e11d48');
    ctx.fillStyle = '#9f1239';
    ctx.font = `900 18px ${UI_FONT}`;
    ctx.fillText(`${h.nurseName} — POKEMON CENTER`, 156, 180);

    ctx.fillStyle = '#0f172a';
    ctx.font = `700 16px ${UI_FONT}`;
    ctx.fillText('Welcome! Shall I heal your Pokemon team?', 156, 212);

    const opts = ['YES, HEAL TEAM', 'NOT NOW'];
    opts.forEach((lbl, idx) => {
      const ox = 160 + idx * 210;
      const sel = h.cursor === idx;
      drawRoundRect(ctx, ox, 240, 190, 42, 10, sel ? '#e11d48' : '#e2e8f0', '#9f1239', 2);
      ctx.textAlign = 'center';
      ctx.fillStyle = sel ? '#ffffff' : '#0f172a';
      ctx.font = `800 14px ${UI_FONT}`;
      ctx.fillText(`${sel ? '▶ ' : ''}${lbl}`, ox + 95, 266);
    });
    ctx.textAlign = 'left';
  }

  updatePcStorage() {
    const pc = this.pcState;
    if (!pc) {
      this.mode = 'OVERWORLD';
      return;
    }
    if (this.consumeAction('b')) {
      this.audio.blip();
      this.pcState = null;
      this.mode = 'OVERWORLD';
      return;
    }
    const tabs = ['DEPOSIT', 'WITHDRAW', 'SAVE'];
    const curTabIdx = tabs.indexOf(pc.tab || 'DEPOSIT');
    if (this.consumeAction('right')) {
      pc.tab = tabs[(curTabIdx + 1) % 3];
      pc.cursor = 0;
      pc.notice = '';
      this.audio.blip();
      return;
    }
    if (this.consumeAction('left')) {
      pc.tab = tabs[(curTabIdx + 2) % 3];
      pc.cursor = 0;
      pc.notice = '';
      this.audio.blip();
      return;
    }
    const list = pc.tab === 'DEPOSIT' ? this.party : pc.tab === 'WITHDRAW' ? this.pcBox : [];
    if (this.consumeAction('up') && list.length > 0) {
      pc.cursor = (pc.cursor - 1 + list.length) % list.length;
      pc.notice = '';
      this.audio.blip();
    } else if (this.consumeAction('down') && list.length > 0) {
      pc.cursor = (pc.cursor + 1) % list.length;
      pc.notice = '';
      this.audio.blip();
    } else if (this.consumeAction('a')) {
      if (pc.tab === 'SAVE') {
        this.saveGame();
        this.audio.catchSuccess();
        pc.notice = `Saved ${this.party.length} party & ${this.pcBox.length} PC Pokemon!`;
        return;
      }
      if (pc.tab === 'DEPOSIT') {
        if (this.party.length <= 1) {
          this.audio.bump();
          pc.notice = 'You must keep at least 1 Pokemon in your Party!';
          return;
        }
        const mon = this.party.splice(pc.cursor, 1)[0];
        this.pcBox.push(mon);
        pc.cursor = Math.max(0, Math.min(pc.cursor, this.party.length - 1));
        pc.notice = `Deposited ${mon.name} into Box 1!`;
        this.audio.confirm();
        this.saveGame();
      } else if (pc.tab === 'WITHDRAW') {
        if (this.pcBox.length === 0) {
          this.audio.bump();
          return;
        }
        if (this.party.length >= 6) {
          this.audio.bump();
          pc.notice = 'Party is full (max 6)! Deposit one first.';
          return;
        }
        const mon = this.pcBox.splice(pc.cursor, 1)[0];
        this.party.push(mon);
        pc.cursor = Math.max(0, Math.min(pc.cursor, this.pcBox.length - 1));
        pc.notice = `Withdrew ${mon.name} to your Party!`;
        this.audio.confirm();
        this.saveGame();
      }
    }
  }

  renderPcStorageScreen(ctx) {
    ctx.imageSmoothingEnabled = true;
    const pc = this.pcState;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

    ctx.fillStyle = '#38bdf8';
    ctx.font = `900 20px ${UI_FONT}`;
    ctx.fillText(`POKEMON CENTER PC SYSTEM`, 24, 38);

    const tabs = ['DEPOSIT', 'WITHDRAW', 'SAVE'];
    tabs.forEach((t, idx) => {
      const tx = 340 + idx * 120;
      const active = pc.tab === t;
      drawRoundRect(ctx, tx, 16, 110, 28, 7, active ? '#0284c7' : '#1e293b', '#38bdf8', 2);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.font = `800 12px ${UI_FONT}`;
      ctx.fillText(t, tx + 55, 35);
    });
    ctx.textAlign = 'left';

    if (pc.tab === 'SAVE') {
      drawGbaBox(ctx, 80, 120, 560, 180, '#f8fafc', '#0284c7');
      ctx.fillStyle = '#0f172a';
      ctx.font = `800 20px ${UI_FONT}`;
      ctx.fillText('SAVE ADVENTURE PROGRESS TO CLOUD & DISK', 114, 178);
      ctx.font = `600 15px ${UI_FONT}`;
      ctx.fillStyle = '#334155';
      ctx.fillText(`Party: ${this.party.length}/6   •   PC Box 1: ${this.pcBox.length} stored   •   Badges: ${this.badges.size}/8`, 114, 214);
      ctx.fillStyle = '#0284c7';
      ctx.font = `800 17px ${UI_FONT}`;
      ctx.fillText('▶ PRESS A (Z / ENTER) TO SAVE GAME NOW', 114, 260);
    } else {
      const list = pc.tab === 'DEPOSIT' ? this.party : this.pcBox;
      if (list.length === 0) {
        drawGbaBox(ctx, 60, 120, 600, 110, '#f8fafc', '#64748b');
        ctx.fillStyle = '#0f172a';
        ctx.font = `700 18px ${UI_FONT}`;
        ctx.fillText(pc.tab === 'DEPOSIT' ? 'No Pokemon in party.' : 'PC Box 1 is empty! Catch or Deposit Pokemon.', 90, 182);
      } else {
        const start = Math.max(0, Math.min(list.length - 5, pc.cursor - 2));
        list.slice(start, start + 5).forEach((mon, offset) => {
          const i = start + offset;
          const y = 64 + offset * 62;
          const sel = i === pc.cursor;
          drawRoundRect(ctx, 24, y, SCREEN_W - 48, 52, 10, sel ? '#ffffff' : '#dbeafe', sel ? '#ef4444' : '#1e293b', 3);
          ctx.drawImage(this.sprites.monsters[mon.speciesId].icon, 34, y + 5, 42, 42);
          ctx.fillStyle = '#0f172a';
          ctx.font = `800 18px ${UI_FONT}`;
          ctx.fillText(`${sel ? '▶ ' : '  '}${mon.name}`, 88, y + 32);
          ctx.fillText(`Lv.${mon.level}   [${mon.type}]`, 290, y + 32);
          ctx.fillText(`HP ${mon.hp}/${mon.maxHp}`, 520, y + 32);
        });
      }
    }

    drawGbaBox(ctx, 24, 384, SCREEN_W - 48, 74, '#f8fafc', '#0284c7');
    ctx.fillStyle = '#0f172a';
    ctx.font = `700 16px ${UI_FONT}`;
    ctx.fillText(pc.notice || 'Left/Right: Switch Tab (DEPOSIT / WITHDRAW / SAVE) • A: Confirm • B: Exit', 42, 427);
  }

  addDiscoveredClue(clueText) {
    if (!clueText || this.discoveredClues.includes(clueText)) return;
    this.discoveredClues.push(clueText);
  }

  tryEnterSecretChamber(chamberId) {
    const loc = LEGENDARY_LOCATIONS.find((l) => l.id === chamberId);
    const destMap = MAPS[chamberId];
    if (!loc || !destMap) return;
    this.storyFlags.add(`discovered_loc_${loc.id}`);
    this.addDiscoveredClue(`${loc.name}: ${loc.unlockHint}`);
    const phaseId = getTimePhase(this.worldTime).id;
    const req = checkSecretEntranceRequirements(loc, {
      storyFlags: this.storyFlags,
      badges: this.badges,
      party: this.party,
      bag: this.bag,
      phaseId,
    });
    if (!req.unlocked) {
      this.audio.bump();
      this.saveGame();
      this.openDialogue([
        `SEALED PORTAL: ${loc.name}`,
        req.failures[0] || loc.unlockHint,
        ...(req.failures[1] ? [req.failures[1]] : []),
      ]);
      return;
    }
    this.storyFlags.add(`unlocked_loc_${loc.id}`);
    this.audio.doorSlide();
    this.startTransition(() => {
      this.mapId = loc.id;
      this.audio.startBgm(loc.bgmTrack || 'temple');
      this.player.x = 8;
      this.player.y = 14;
      this.player.fromX = 8;
      this.player.fromY = 14;
      this.player.dir = 'up';
      this.livingNpcs = [];
      this.roamingWilds = [];
      this.zoneBanner = { text: `${loc.name} (${loc.tier})`, timer: 110 };
      this.renderer3d?.snapCameraForMap(8, 14);
      this.renderer3d?.triggerCinematicFocus(8.5, 3.0, 80);
      this.saveGame();
    });
  }

  handleChamberSwitch(loc, switchDir) {
    if (!loc) return;
    if (this.storyFlags.has(`puzzle_${loc.id}`)) {
      this.audio.blip();
      this.openDialogue(['The Sanctum Seal is already broken!', 'Proceed North to the Altar!']);
      return;
    }
    if (loc.requirePartyType && !this.party.some((m) => m.type === loc.requirePartyType)) {
      this.audio.bump();
      this.openDialogue([
        'The Pillar hums but stays dormant...',
        `Hint: Bring a ${loc.requirePartyType}-type Pokémon!`,
      ]);
      return;
    }
    if (loc.puzzleType === 'element_and_riddle' && loc.riddle) {
      this.audio.confirm();
      this.legendaryRiddle = { loc, cursor: 0 };
      this.mode = 'CHAMBER_RIDDLE';
      return;
    }
    const matches = loc.puzzleClue.match(/\b(WEST|EAST|NORTH)\b/g);
    const seq = matches && matches.length >= 3 ? matches.slice(0, 3) : ['WEST', 'EAST', 'NORTH'];
    const curIdx = this.chamberSwitches[loc.id] || 0;
    if (switchDir === seq[curIdx]) {
      const nextIdx = curIdx + 1;
      this.chamberSwitches[loc.id] = nextIdx;
      this.audio.confirm();
      if (nextIdx >= seq.length) {
        this.storyFlags.add(`puzzle_${loc.id}`);
        this.audio.catchSuccess();
        this.renderer3d?.triggerCinematicFocus(8.5, 3.0, 80);
        this.saveGame();
        this.openDialogue([
          `${seq.join(' -> ')} Resonance Complete!`,
          'INNER SANCTUM UNSEALED! Approach the Guardian!',
        ]);
      } else {
        this.saveGame();
        this.openDialogue([
          `${switchDir} Pillar ignited (${nextIdx}/${seq.length})!`,
          'Check the tablet for the next pillar!',
        ]);
      }
    } else {
      this.chamberSwitches[loc.id] = 0;
      this.audio.bump();
      this.saveGame();
      this.openDialogue([
        `Wrong sequence at ${switchDir} Pillar!`,
        `Pillars reset (0/3). Read the Temple Tablet at South-West.`,
      ]);
    }
  }

  updateChamberRiddle() {
    const lr = this.legendaryRiddle;
    if (!lr) {
      this.mode = 'OVERWORLD';
      return;
    }
    const opts = lr.loc.riddle.options;
    if (this.consumeAction('b')) {
      this.audio.blip();
      this.legendaryRiddle = null;
      this.mode = 'OVERWORLD';
      return;
    }
    if (this.consumeAction('up')) {
      lr.cursor = (lr.cursor - 1 + opts.length) % opts.length;
      this.audio.blip();
    } else if (this.consumeAction('down')) {
      lr.cursor = (lr.cursor + 1) % opts.length;
      this.audio.blip();
    } else if (this.consumeAction('a')) {
      if (lr.cursor === lr.loc.riddle.answerIdx) {
        this.storyFlags.add(`puzzle_${lr.loc.id}`);
        this.chamberSwitches[lr.loc.id] = 3;
        this.audio.catchSuccess();
        this.renderer3d?.triggerCinematicFocus(8.5, 3.0, 80);
        this.legendaryRiddle = null;
        this.saveGame();
        this.openDialogue([
          'ANCIENT WISDOM PROVEN!',
          'The Inner Sanctum barrier shattered!',
        ]);
      } else {
        this.audio.bump();
        this.legendaryRiddle = null;
        this.openDialogue([
          'The inscription rejects that answer!',
          'Think carefully and inspect the pillar again.',
        ]);
      }
    }
  }

  renderChamberRiddleModal(ctx) {
    const lr = this.legendaryRiddle;
    if (!lr) return;
    ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
    drawGbaBox(ctx, 52, 82, SCREEN_W - 104, 300, '#0f172a', '#facc15');
    ctx.fillStyle = '#facc15';
    ctx.font = `900 18px ${UI_FONT}`;
    ctx.fillText(`ANCIENT TRIAL — ${lr.loc.name}`, 78, 120);
    ctx.fillStyle = '#f8fafc';
    ctx.font = `700 15px ${UI_FONT}`;
    ctx.fillText(lr.loc.riddle.prompt.slice(0, 62), 78, 158);
    if (lr.loc.riddle.prompt.length > 62) {
      ctx.fillText(lr.loc.riddle.prompt.slice(62), 78, 180);
    }
    lr.loc.riddle.options.forEach((opt, idx) => {
      const y = 208 + idx * 46;
      const sel = idx === lr.cursor;
      drawRoundRect(ctx, 78, y, SCREEN_W - 156, 36, 8, sel ? '#38bdf8' : '#1e293b', '#94a3b8', 1.5);
      ctx.fillStyle = sel ? '#0f172a' : '#e2e8f0';
      ctx.font = `800 16px ${UI_FONT}`;
      ctx.fillText(`${sel ? '▶ ' : '   '}${opt}`, 94, y + 24);
    });
  }

  interactWithLegendaryBoss(loc) {
    if (!this.party.some((m) => m.hp > 0)) {
      this.openDialogue(['Heal your Pokémon first before', `challenging ${SPECIES[loc.speciesId].name}!`]);
      return;
    }
    const sp = SPECIES[loc.speciesId];
    this.storyFlags.add(`encountered_legend_${loc.speciesId}`);
    this.audio.encounter();
    this.renderer3d?.triggerCinematicFocus(8.5, 3.0, 90);
    this.openDialogue(
      [
        `[${loc.tier} AWAKENING] ${sp.name} rises!`,
        `Signature Ability: ${sp.ability}!`,
        'Defeat it first, then prove worthy to catch it!',
      ],
      () => this.startLegendaryBossBattle(loc),
    );
  }

  startLegendaryBossBattle(loc) {
    const bossMon = createMonster(loc.speciesId, loc.bossLevel);
    bossMon.maxHp = Math.round(bossMon.maxHp * 1.45);
    bossMon.hp = bossMon.maxHp;
    const activeName = this.party[this.party.findIndex((m) => m.hp > 0)]?.name || 'Partner';
    this.startWildBattle(bossMon, {
      isLegendaryBoss: true,
      legendaryLoc: loc,
      legendarySpeciesId: loc.speciesId,
      customMessages: [
        `${loc.tier} BOSS ${bossMon.name} (Lv.${bossMon.level}) unleashed its aura!`,
        `Ability [${bossMon.ability}] radiates power!`,
        `Go! ${activeName}!`,
      ],
    });
  }

  updateLegendCaptureChallenge() {
    const cp = this.legendCapturePrompt;
    if (!cp) {
      this.mode = 'OVERWORLD';
      return;
    }
    if (this.consumeAction('up') || this.consumeAction('down')) {
      cp.cursor = 1 - cp.cursor;
      this.audio.blip();
    } else if (this.consumeAction('b')) {
      this.audio.blip();
      this.legendCapturePrompt = null;
      this.mode = 'OVERWORLD';
      this.openDialogue([`${cp.mon.name} returned to the altar to rest.`, 'Challenge again anytime!']);
    } else if (this.consumeAction('a')) {
      if (cp.cursor === 1) {
        this.audio.blip();
        this.legendCapturePrompt = null;
        this.mode = 'OVERWORLD';
        this.openDialogue([`${cp.mon.name} awaits your return at the altar!`]);
        return;
      }
      const orbOrder = ['masterOrb', 'ultraOrb', 'greatOrb', 'orb'];
      const chosenKey = orbOrder.find((k) => (this.bag[k] || 0) > 0);
      if (!chosenKey) {
        this.audio.bump();
        cp.notice = 'No Orbs left! Check South-West altar for Ultra Orb or Mart.';
        return;
      }
      this.bag[chosenKey] -= 1;
      const orbMult = ITEMS[chosenKey]?.catchMultiplier || 1;
      const weakBoss = { ...cp.mon, hp: 1, maxHp: cp.mon.maxHp, rarity: 'COMMON' };
      const res = attemptCapture(weakBoss, orbMult * 1.45);
      if (res.caught) {
        const freshMon = createMonster(cp.loc.speciesId, cp.loc.bossLevel);
        this.audio.catchSuccess();
        this.storyFlags.add(`caught_legend_${cp.loc.speciesId}`);
        this.money += 1200;
        recordCaughtSpecies(this.aiMemory, cp.loc.speciesId);
        recordWorldEvent(this.aiMemory, `Captured ${cp.loc.tier} ${freshMon.name}!`, 35);
        let destMsg = 'Added directly to your Party!';
        if (this.party.length >= 6) {
          this.pcBox.push(freshMon);
          destMsg = 'Party full — sent safely to PC BOX 1!';
        } else {
          this.party.push(freshMon);
        }
        this.legendCapturePrompt = null;
        this.saveGame();
        this.openDialogue([
          `GOTCHA! ${freshMon.name} joined your legend!`,
          destMsg,
          `Reward: +$1200 & +35 Reputation!`,
        ]);
      } else {
        this.audio.bump();
        cp.notice = `${cp.mon.name} resisted the ${ITEMS[chosenKey].name}! Throw another Orb!`;
      }
    }
  }

  renderLegendCaptureModal(ctx) {
    const cp = this.legendCapturePrompt;
    if (!cp) return;
    ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
    drawGbaBox(ctx, 72, 92, SCREEN_W - 144, 290, '#0f172a', '#a855f7');
    ctx.fillStyle = '#facc15';
    ctx.font = `900 18px ${UI_FONT}`;
    ctx.fillText(`GUARDIAN DEFEATED! — ${cp.mon.name}`, 98, 132);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = `700 14px ${UI_FONT}`;
    ctx.fillText(`${cp.loc.tier} • Ability: ${cp.mon.ability}`, 98, 160);
    ctx.fillText(cp.notice || 'The guardian is weakened! Choose a Capture Orb to claim it:', 98, 188);

    const bestOrb = ['masterOrb', 'ultraOrb', 'greatOrb', 'orb'].find((k) => (this.bag[k] || 0) > 0);
    const orbLabel = bestOrb
      ? `THROW ${ITEMS[bestOrb].name.toUpperCase()} (${this.bag[bestOrb]} left)`
      : 'NO ORBS IN BAG (Grab Ultra Orb SW or Visit Mart)';
    const choices = [orbLabel, 'STEP BACK FOR NOW (Re-challenge later)'];
    choices.forEach((lbl, idx) => {
      const y = 224 + idx * 54;
      const sel = idx === cp.cursor;
      drawRoundRect(ctx, 98, y, SCREEN_W - 196, 42, 9, sel ? '#7c3aed' : '#1e293b', '#c084fc', 2);
      ctx.fillStyle = '#ffffff';
      ctx.font = `800 15px ${UI_FONT}`;
      ctx.fillText(`${sel ? '▶ ' : '   '}${lbl}`, 114, y + 27);
    });
  }

  updateLegendaryJournal() {
    const n = LEGENDARY_LOCATIONS.length;
    if (this.consumeAction('b') || this.consumeAction('journal')) {
      this.audio.blip();
      this.mode = 'OVERWORLD';
      return;
    }
    if (this.consumeAction('down')) {
      this.journalCursor = (this.journalCursor + 1) % n;
      this.audio.blip();
    } else if (this.consumeAction('up')) {
      this.journalCursor = (this.journalCursor - 1 + n) % n;
      this.audio.blip();
    }
  }

  renderLegendaryJournalScreen(ctx) {
    ctx.imageSmoothingEnabled = true;
    ctx.fillStyle = '#090d1a';
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

    const caughtCount = LEGENDARY_LOCATIONS.filter((l) => this.storyFlags.has(`caught_legend_${l.speciesId}`)).length;
    const encCount = LEGENDARY_LOCATIONS.filter((l) => this.storyFlags.has(`encountered_legend_${l.speciesId}`)).length;
    const unlCount = LEGENDARY_LOCATIONS.filter((l) => this.storyFlags.has(`unlocked_loc_${l.id}`)).length;

    ctx.fillStyle = '#facc15';
    ctx.font = `900 19px ${UI_FONT}`;
    ctx.fillText(
      `LEGENDARY QUEST JOURNAL (${caughtCount}/${LEGENDARY_LOCATIONS.length} Caught • ${encCount} Met • ${unlCount} Unlocked)`,
      20,
      36,
    );

    // Left list of 16 Sanctum Quests (undiscovered stay veiled!)
    const start = Math.max(0, Math.min(LEGENDARY_LOCATIONS.length - 8, this.journalCursor - 3));
    LEGENDARY_LOCATIONS.slice(start, start + 8).forEach((loc, off) => {
      const idx = start + off;
      const y = 52 + off * 46;
      const sel = idx === this.journalCursor;
      const known =
        this.storyFlags.has(`discovered_loc_${loc.id}`) ||
        this.storyFlags.has(`unlocked_loc_${loc.id}`) ||
        this.storyFlags.has(`encountered_legend_${loc.speciesId}`) ||
        this.storyFlags.has(`caught_legend_${loc.speciesId}`) ||
        (loc.requireFlag && this.storyFlags.has(loc.requireFlag));
      const caught = this.storyFlags.has(`caught_legend_${loc.speciesId}`);
      drawRoundRect(
        ctx,
        18,
        y,
        304,
        40,
        8,
        sel ? '#1e293b' : '#111827',
        caught ? '#22c55e' : sel ? '#facc15' : '#334155',
        sel ? 2.5 : 1.5,
      );
      ctx.fillStyle = caught ? '#4ade80' : known ? '#e2e8f0' : '#64748b';
      ctx.font = `800 12px ${UI_FONT}`;
      const badge = caught ? '★' : known ? '◆' : '?';
      ctx.fillText(`${badge} ${known ? loc.questTitle.slice(0, 29) : `Uncharted ${loc.tier} Myth #${idx + 1}`}`, 28, y + 17);
      ctx.fillStyle = '#94a3b8';
      ctx.font = `700 10px ${UI_FONT}`;
      ctx.fillText(
        caught
          ? `CAPTURED: ${SPECIES[loc.speciesId].name}`
          : known
            ? `${loc.name} (${loc.tier})`
            : `Clue hidden in ${MAPS[loc.hostMapId]?.name || 'Far Cities'}`,
        28,
        y + 33,
      );
    });

    // Right details card for selected quest
    const loc = LEGENDARY_LOCATIONS[this.journalCursor];
    const unlocked = this.storyFlags.has(`unlocked_loc_${loc.id}`);
    const known =
      unlocked ||
      this.storyFlags.has(`discovered_loc_${loc.id}`) ||
      this.storyFlags.has(`encountered_legend_${loc.speciesId}`) ||
      this.storyFlags.has(`caught_legend_${loc.speciesId}`) ||
      (loc.requireFlag && this.storyFlags.has(loc.requireFlag));
    const encountered = this.storyFlags.has(`encountered_legend_${loc.speciesId}`);
    const caught = this.storyFlags.has(`caught_legend_${loc.speciesId}`);
    const solved = this.storyFlags.has(`puzzle_${loc.id}`);
    const sp = SPECIES[loc.speciesId];

    drawRoundRect(ctx, 336, 52, 366, 370, 12, '#0f172a', '#38bdf8', 2);
    ctx.fillStyle = '#38bdf8';
    ctx.font = `900 15px ${UI_FONT}`;
    ctx.fillText(known ? loc.name : 'MYSTERIOUS UNCHARTED SANCTUM', 354, 80);

    ctx.fillStyle = '#facc15';
    ctx.font = `800 12px ${UI_FONT}`;
    ctx.fillText(
      `Rarity: ${loc.tier}  •  Guardian: ${encountered || caught ? sp.name : '???'}  •  Puzzle: ${solved ? 'SOLVED' : `${this.chamberSwitches[loc.id] || 0}/3`}`,
      354,
      102,
    );

    ctx.fillStyle = '#cbd5e1';
    ctx.font = `700 12px ${UI_FONT}`;
    const hostCity = MAPS[loc.hostMapId]?.name || loc.hostMapId;
    ctx.fillText(known ? `Region Hint: ${hostCity}` : `Region Hint: Search ${hostCity}`, 354, 126);

    ctx.fillStyle = '#93c5fd';
    ctx.font = `800 12px ${UI_FONT}`;
    ctx.fillText('REQUIRED ITEMS & KEYS:', 354, 152);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = `700 11px ${UI_FONT}`;
    ctx.fillText(
      `Dragon Stones: ${this.bag.dragonStone || 0}/3  •  Tide Key: ${this.bag.tideKey || 0}  •  Lab Card: ${this.bag.labKeycard || 0}`,
      354,
      170,
    );

    ctx.fillStyle = '#fde68a';
    ctx.font = `800 12px ${UI_FONT}`;
    ctx.fillText(known ? 'QUEST STEPS:' : 'HOW TO UNCOVER CLUES:', 354, 198);
    ctx.fillStyle = '#f8fafc';
    ctx.font = `600 11px ${UI_FONT}`;
    if (known) {
      loc.stepsText.slice(0, 4).forEach((st, i) => {
        ctx.fillText(`• ${st.slice(0, 50)}`, 354, 218 + i * 20);
      });
    } else {
      ctx.fillText(`• Visit Sunleaf Library books & talk to local citizens.`, 354, 218);
      ctx.fillText(`• Explore ${hostCity} to uncover the portal seal.`, 354, 238);
    }

    ctx.fillStyle = '#4ade80';
    ctx.font = `800 12px ${UI_FONT}`;
    ctx.fillText(`DISCOVERED CLUES (${this.discoveredClues.length}):`, 354, 312);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = `600 11px ${UI_FONT}`;
    const recent = this.discoveredClues.slice(-4);
    if (recent.length === 0) {
      ctx.fillText('No clues recorded yet. Read Library books & city signs!', 354, 332);
    } else {
      recent.forEach((c, i) => {
        ctx.fillText(`▸ ${c.slice(0, 52)}`, 354, 332 + i * 18);
      });
    }

    ctx.fillStyle = '#94a3b8';
    ctx.font = `700 13px ${UI_FONT}`;
    ctx.fillText('Up/Down: Browse All 16 Legends   •   Y / B / Esc: Close Journal', 20, 456);
  }

  executeShopService(s, svc) {
    if (!svc) return;
    const lead = this.party[0];
    if (s.serviceType === 'tm_tutor' && svc.moveId) {
      if (!lead) {
        s.notice = 'Need a party monster first!';
        this.audio.bump();
        return;
      }
      if (svc.requireBadges && this.badges.size < svc.requireBadges) {
        s.notice = `Requires ${svc.requireBadges} Badges for Master TM ${MOVES[svc.moveId]?.name}!`;
        this.audio.bump();
        return;
      }
      if (this.money < svc.price) {
        s.notice = `Need $${svc.price} to learn ${MOVES[svc.moveId]?.name}!`;
        this.audio.bump();
        return;
      }
      if (lead.moves.some((m) => m.id === svc.moveId)) {
        s.notice = `${lead.name} already knows ${MOVES[svc.moveId]?.name}!`;
        this.audio.bump();
        return;
      }
      const m = MOVES[svc.moveId];
      if (!m) return;
      this.money -= svc.price;
      const learned = { id: m.id, pp: m.maxPp, maxPp: m.maxPp };
      if (lead.moves.length >= 4) lead.moves.splice(0, 1);
      lead.moves.push(learned);
      this.audio.levelUp();
      s.notice = `${lead.name} mastered TM ${m.name}!`;
      this.saveGame();
      return;
    }

    if (s.serviceType === 'cafe_heal') {
      if (!lead) return;
      if (this.money < 90) { s.notice = 'Need $90 for Gourmet Meal!'; this.audio.bump(); return; }
      this.money -= 90;
      healParty(this.party);
      recordWorldEvent(this.aiMemory, `Dined at ${s.shopName}`, 3);
      this.audio.heal();
      s.notice = 'Full Team HP & PP restored +3 Reputation!';
      this.saveGame();
    } else if (s.serviceType === 'hotel_rest') {
      if (this.money < 120) { s.notice = 'Need $120 for Luxury Suite!'; this.audio.bump(); return; }
      this.money -= 120;
      healParty(this.party);
      this.worldTime = 540; // Wake refreshed at 9:00 AM
      this.audio.heal();
      s.notice = 'Refreshed at Dawn! Team 100% healed & rested!';
      this.saveGame();
    } else if (s.serviceType === 'salon_groom') {
      if (!lead) return;
      if (this.money < 180) { s.notice = 'Need $180 for Deluxe Salon Styling!'; this.audio.bump(); return; }
      this.money -= 180;
      lead.maxHp += 5;
      lead.hp += 5;
      lead.atk += 2;
      recordWorldEvent(this.aiMemory, `Groomed ${lead.name} at Salon`, 5);
      this.audio.catchSuccess();
      s.notice = `${lead.name} glows! +5 MaxHP, +2 ATK & +5 Rep!`;
      this.saveGame();
    } else if (s.serviceType === 'daycare_train') {
      if (!lead || lead.level >= 50) { s.notice = 'Need healthy Lead under Lv.50!'; this.audio.bump(); return; }
      if (this.money < 250) { s.notice = 'Need $250 for Daycare Tutoring!'; this.audio.bump(); return; }
      this.money -= 250;
      const { level, learnedMove } = levelUpMonster(lead);
      healParty([lead]);
      this.audio.levelUp();
      s.notice = `${lead.name} grew to Lv.${level}${learnedMove ? ` + learned ${learnedMove}` : ''}!`;
      this.saveGame();
    } else if (s.serviceType === 'breed_egg') {
      if (this.money < 400) { s.notice = 'Need $400 for Nursery Mystery Egg!'; this.audio.bump(); return; }
      this.money -= 400;
      const pool = ['emberkit', 'tidefin', 'sproutling', 'voltkit', 'luminamoth'];
      const pick = pool[Math.floor(Math.random() * pool.length)];
      const hatch = createMonster(pick, 5);
      if (this.party.length < 6) this.party.push(hatch);
      else this.pcBox.push(hatch);
      recordCaughtSpecies(this.aiMemory, pick);
      this.audio.catchSuccess();
      s.notice = `Hatched Lv.5 ${hatch.name}! Added to ${this.party.length < 6 ? 'Party' : 'PC Box'}!`;
      this.saveGame();
    } else if (s.serviceType === 'fossil_revive') {
      if ((this.bag.amberRelic || 0) > 0 || (this.bag.domeFossil || 0) > 0) {
        const useKey = (this.bag.amberRelic || 0) > 0 ? 'amberRelic' : 'domeFossil';
        this.bag[useKey] -= 1;
        if (this.bag[useKey] <= 0) delete this.bag[useKey];
        const revived = createMonster(useKey === 'amberRelic' ? 'ignisrex' : 'glacifin', 10);
        if (this.party.length < 6) this.party.push(revived);
        else this.pcBox.push(revived);
        recordCaughtSpecies(this.aiMemory, revived.speciesId);
        this.audio.catchSuccess();
        s.notice = `REVIVED Lv.10 ${revived.name} from your fossil!`;
        this.saveGame();
      } else {
        this.money += 150;
        this.audio.confirm();
        s.notice = 'Museum Curator Tip (+$150)! Bring Dome Fossil or Old Amber to revive!';
      }
    } else if (s.serviceType === 'arcade_spin') {
      if (this.money < 100) { s.notice = 'Need $100 per Arcade Spin!'; this.audio.bump(); return; }
      this.money -= 100;
      const r = Math.random();
      if (r < 0.25) {
        this.bag.rareCandy = (this.bag.rareCandy || 0) + 1;
        this.audio.catchSuccess();
        s.notice = 'JACKPOT! Won 1x RARE CANDY!';
      } else if (r < 0.6) {
        this.bag.ultraOrb = (this.bag.ultraOrb || 0) + 1;
        this.audio.levelUp();
        s.notice = 'BIG WIN! Won 1x ULTRA ORB!';
      } else {
        this.money += 180;
        this.audio.confirm();
        s.notice = 'PRIZE COIN! Won +$180 Payout!';
      }
      this.saveGame();
    } else if (s.serviceType === 'wonder_trade') {
      if (this.party.length < 2) {
        s.notice = 'Need at least 2 Pokemon in Party to Wonder Trade the last slot!';
        this.audio.bump();
        return;
      }
      const traded = this.party.pop();
      const regionalPool = ['glacifin', 'stormlynx', 'luminamoth', 'ignisrex'];
      const gotId = regionalPool[Math.floor(Math.random() * regionalPool.length)];
      const gotMon = createMonster(gotId, Math.max(8, traded.level));
      this.party.push(gotMon);
      recordCaughtSpecies(this.aiMemory, gotId);
      this.audio.catchSuccess();
      s.notice = `Traded ${traded.name} -> Received Lv.${gotMon.level} ${gotMon.name}!`;
      this.saveGame();
    } else if (s.serviceType === 'arena_spar') {
      if (!lead || !this.party.some((m) => m.hp > 0)) {
        s.notice = 'Need healthy Pokemon to spar!';
        this.audio.bump();
        return;
      }
      this.shopState = null;
      this.startTrainerBattle({
        id: `arena_${Date.now()}`,
        name: 'ARENA MASTER KAI',
        sprite: 'leader',
        trainer: {
          intro: ['Show me your tactical synergy!'],
          defeatLine: 'Brilliant Sparring! Take the $600 purse!',
          afterDialogue: ['Come back anytime to spar!'],
          rewardMoney: 600,
          rewardItems: { hyperPotion: 1 },
          party: [
            { speciesId: 'voltkit', level: Math.max(8, lead.level - 1) },
            { speciesId: 'stormlynx', level: Math.max(9, lead.level) },
          ],
        },
      });
    }
  }

  updateCityActivities() {
    const acts = getActivitiesForCity(this.mapId);
    if (this.consumeAction('b') || this.consumeAction('activities')) {
      this.audio.blip();
      this.mode = 'OVERWORLD';
      return;
    }
    if (acts.length === 0) return;
    if (this.consumeAction('down')) {
      this.activityCursor = (this.activityCursor + 1) % acts.length;
      this.audio.blip();
    } else if (this.consumeAction('up')) {
      this.activityCursor = (this.activityCursor - 1 + acts.length) % acts.length;
      this.audio.blip();
    } else if (this.consumeAction('a')) {
      const act = acts[this.activityCursor];
      if (act) this.launchCityActivity(act);
    }
  }

  launchCityActivity(act) {
    if (act.kind === 'info_quest') {
      this.openDialogue([act.title, act.desc, `Reward: ${act.rewardText}`]);
      return;
    }
    if (this.completedActivities.has(act.id)) {
      this.audio.blip();
      this.openDialogue([`${act.title} — Already Cleared!`, 'Try another activity or visit other 18 cities!']);
      return;
    }
    if (act.kind === 'cooking_contest') {
      this.audio.confirm();
      this.cookingPrompt = { act, cursor: 0 };
      this.mode = 'COOKING_CONTEST';
      return;
    }
    if (act.kind === 'fishing_comp') {
      const hasRod = (this.bag.proRod || 0) > 0;
      const lv = act.catchLevel + (hasRod ? 2 : 0);
      const mon = createMonster(act.catchSpecies || 'tidefin', lv);
      this.completedActivities.add(act.id);
      this.money += act.rewardMoney || 420;
      recordCaughtSpecies(this.aiMemory, mon.speciesId);
      recordWorldEvent(this.aiMemory, `Won ${act.title}`, 10);
      let boxMsg = 'Added prize catch to your Party!';
      if (this.party.length >= 6) { this.pcBox.push(mon); boxMsg = 'Sent prize catch to PC Box 1!'; }
      else this.party.push(mon);
      this.audio.catchSuccess();
      this.saveGame();
      this.openDialogue([
        `REEL CATCH! Caught Lv.${mon.level} ${mon.name}!`,
        boxMsg,
        `Contest Prize: +$${act.rewardMoney || 420} & +10 Reputation!`,
      ]);
      return;
    }
    if (act.kind === 'poke_race') {
      const lead = this.party[0];
      if (!lead) { this.openDialogue(['Grab a starter Pokemon first before entering Races!']); return; }
      const score = lead.spd + ((this.bag.turboBike || 0) > 0 ? 18 : 0) + Math.floor(Math.random() * 20);
      if (score >= (act.difficulty || 50)) {
        this.completedActivities.add(act.id);
        this.money += act.rewardMoney || 400;
        if (act.rewardItem) this.bag[act.rewardItem] = (this.bag[act.rewardItem] || 0) + 1;
        recordWorldEvent(this.aiMemory, `Won ${act.title}`, 10);
        this.audio.catchSuccess();
        this.saveGame();
        this.openDialogue([
          `1ST PLACE! ${lead.name} blazed the track (Score ${score})!`,
          `Won +$${act.rewardMoney || 400} & ${ITEMS[act.rewardItem]?.name || 'Prize'}!`,
        ]);
      } else {
        this.audio.bump();
        this.openDialogue([
          `Close Race (Score ${score}/${act.difficulty})!`,
          'Boost Speed with Swift Feathers or buy a Turbo Bike to win!',
        ]);
      }
      return;
    }
    // treasure_hunt, photo_challenge, festival
    this.completedActivities.add(act.id);
    const bonus = (this.bag.explorerKit || 0) > 0 && act.kind === 'treasure_hunt' ? 150 : 0;
    this.money += (act.rewardMoney || 450) + bonus;
    if (act.rewardItem) this.bag[act.rewardItem] = (this.bag[act.rewardItem] || 0) + 1;
    recordWorldEvent(this.aiMemory, `Completed ${act.title}`, 12);
    this.audio.catchSuccess();
    this.saveGame();
    this.openDialogue([
      `CITY EVENT COMPLETE: ${act.title}!`,
      `Earned +$${(act.rewardMoney || 450) + bonus} & ${ITEMS[act.rewardItem]?.name || 'Special Gift'} (+12 Rep)!`,
    ]);
  }

  updateCookingContest() {
    const cp = this.cookingPrompt;
    if (!cp) { this.mode = 'OVERWORLD'; return; }
    const opts = cp.act.options;
    if (this.consumeAction('b')) {
      this.audio.blip();
      this.cookingPrompt = null;
      this.mode = 'CITY_ACTIVITIES';
      return;
    }
    if (this.consumeAction('up')) {
      cp.cursor = (cp.cursor - 1 + opts.length) % opts.length;
      this.audio.blip();
    } else if (this.consumeAction('down')) {
      cp.cursor = (cp.cursor + 1) % opts.length;
      this.audio.blip();
    } else if (this.consumeAction('a')) {
      if (cp.cursor === cp.act.correctIdx) {
        this.completedActivities.add(cp.act.id);
        this.money += cp.act.rewardMoney || 360;
        if (cp.act.rewardItem) this.bag[cp.act.rewardItem] = (this.bag[cp.act.rewardItem] || 0) + 1;
        recordWorldEvent(this.aiMemory, `Won ${cp.act.title}`, 10);
        this.audio.catchSuccess();
        this.cookingPrompt = null;
        this.saveGame();
        this.openDialogue([
          `5-STAR DISH! The judges loved it!`,
          `Won +$${cp.act.rewardMoney || 360} & ${ITEMS[cp.act.rewardItem]?.name || 'Treats'}!`,
        ]);
      } else {
        this.audio.bump();
        this.cookingPrompt = null;
        this.openDialogue(['Not quite delicious! Think about fresh natural ingredients and try again!']);
      }
    }
  }

  renderCookingContestModal(ctx) {
    const cp = this.cookingPrompt;
    if (!cp) return;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
    drawGbaBox(ctx, 56, 76, SCREEN_W - 112, 310, '#fffbeb', '#d97706');
    ctx.fillStyle = '#b45309';
    ctx.font = `900 18px ${UI_FONT}`;
    ctx.fillText(`CULINARY CONTEST: ${cp.act.title}`, 82, 114);
    ctx.fillStyle = '#0f172a';
    ctx.font = `700 16px ${UI_FONT}`;
    ctx.fillText(cp.act.prompt, 82, 152);
    cp.act.options.forEach((opt, i) => {
      const y = 186 + i * 50;
      const sel = i === cp.cursor;
      drawRoundRect(ctx, 82, y, SCREEN_W - 164, 38, 8, sel ? '#f59e0b' : '#fde68a', '#78350f', 2);
      ctx.fillStyle = sel ? '#ffffff' : '#451a03';
      ctx.font = `800 16px ${UI_FONT}`;
      ctx.fillText(`${sel ? '▶ ' : '   '}${opt}`, 98, y + 25);
    });
  }

  renderCityActivitiesScreen(ctx) {
    ctx.imageSmoothingEnabled = true;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
    const mapName = MAPS[this.mapId]?.name || this.mapId;
    const acts = getActivitiesForCity(this.mapId);
    const theme = getCityTheme(this.mapId);

    ctx.fillStyle = '#38bdf8';
    ctx.font = `900 18px ${UI_FONT}`;
    ctx.fillText(`${mapName} — ACTIVITIES & ECONOMY (${Math.round((theme.priceMult || 1) * 100)}% Shop Tier)`, 22, 36);

    if (acts.length === 0) {
      drawGbaBox(ctx, 50, 120, SCREEN_W - 100, 130, '#1e293b', '#38bdf8');
      ctx.fillStyle = '#f8fafc';
      ctx.font = `700 17px ${UI_FONT}`;
      ctx.fillText('Step outdoors into any of the 18 Cities to join city events!', 84, 192);
    } else {
      acts.forEach((act, idx) => {
        const y = 58 + idx * 90;
        const sel = idx === this.activityCursor;
        const done = this.completedActivities.has(act.id);
        drawRoundRect(ctx, 22, y, SCREEN_W - 44, 78, 10, sel ? '#1e293b' : '#111827', done ? '#22c55e' : sel ? '#facc15' : '#334155', sel ? 2.5 : 1.5);
        ctx.fillStyle = done ? '#4ade80' : '#f8fafc';
        ctx.font = `900 16px ${UI_FONT}`;
        ctx.fillText(`${sel ? '▶ ' : '  '}${act.title}`, 38, y + 28);
        ctx.fillStyle = '#cbd5e1';
        ctx.font = `600 13px ${UI_FONT}`;
        ctx.fillText(act.desc, 38, y + 52);

        drawRoundRect(ctx, SCREEN_W - 156, y + 18, 114, 34, 8, done ? '#16a34a' : '#2563eb', null);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffffff';
        ctx.font = `800 13px ${UI_FONT}`;
        ctx.fillText(done ? 'DONE ✓' : 'PLAY / INFO', SCREEN_W - 99, y + 40);
        ctx.textAlign = 'left';
      });
    }

    ctx.fillStyle = '#94a3b8';
    ctx.font = `700 14px ${UI_FONT}`;
    ctx.fillText(`Completed Global Events: ${this.completedActivities.size}/72   •   Up/Down: Choose   •   A: Start   •   V/B: Close`, 22, 456);
  }
}
