// Centralized server-side AI service: secure Gemini LLM integration with
// timeouts, structured JSON output, prompt optimization, and rich game-aware fallbacks.

import { SPECIES } from './src/data.js';
import { MAPS } from './src/maps.js';
import { CITY_DIRECTORY } from './src/worldCities.js';

const AI_CACHE = new Map();
const MAX_CACHE = 120;

function getCache(key) {
  const hit = AI_CACHE.get(key);
  if (!hit) return null;
  if (Date.now() - hit.ts > 90_000) {
    AI_CACHE.delete(key);
    return null;
  }
  return hit.value;
}

function setCache(key, value) {
  if (AI_CACHE.size >= MAX_CACHE) {
    const oldestKey = AI_CACHE.keys().next().value;
    AI_CACHE.delete(oldestKey);
  }
  AI_CACHE.set(key, { value, ts: Date.now() });
}

export async function callGeminiJson({ systemPrompt, userPrompt, timeoutMs = 4500 }) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const cacheKey = `${systemPrompt.slice(0, 60)}::${userPrompt}`;
  const cached = getCache(cacheKey);
  if (cached) return cached;

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: ctrl.signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ parts: [{ text: userPrompt }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.7,
            maxOutputTokens: 280,
          },
        }),
      },
    );
    if (!res.ok) return null;
    const json = await res.json();
    const raw = json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    setCache(cacheKey, parsed);
    return parsed;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function findSpeciesLocations(speciesNameOrId) {
  const needle = speciesNameOrId.toLowerCase();
  const matchedSp = Object.values(SPECIES).find(
    (s) => s.id.toLowerCase() === needle || s.name.toLowerCase() === needle,
  );
  if (!matchedSp) return null;
  const spots = [];
  for (const m of Object.values(MAPS)) {
    if (m.encounters?.some((e) => e.speciesId === matchedSp.id)) {
      spots.push(m.name);
    }
  }
  return { species: matchedSp, locations: spots };
}

function fallbackNpcReply({ npcName, npcRole, personality, cityName, playerMessage, context }) {
  const msg = String(playerMessage || '').trim().toLowerCase();
  const rep = Number(context?.reputation || 0);
  const badges = context?.badges || [];
  const pastNotes = context?.npcMemory?.rememberedNotes || [];
  const knownBefore = (context?.npcMemory?.talks || 0) > 0;
  const playerName = context?.playerName || 'Trainer';
  const weatherName = context?.weather || 'Clear Skies';
  const recentEvent = context?.recentEvents?.[0] || null;

  let reply = '';
  let reactionDelta = 1;
  let mood = rep >= 25 ? 'admiring' : rep < 0 ? 'wary' : 'friendly';

  if (npcRole === 'eclipse' || npcRole === 'leader' && npcName.includes('MALAKOR')) {
    mood = badges.length >= 3 ? 'nervous' : 'hostile';
    if (msg.includes('base') || msg.includes('hideout') || msg.includes('where')) {
      reply = `${npcName}: Hmph! You expect me to leak Obsidian Bastion's hidden HQ? Stay out of Syndicate Crimson's way, ${playerName}!`;
    } else if (rep >= 30 || context?.crimsonDefeats >= 2) {
      reply = `${npcName}: Tch... word of your ${badges.length} badges reached Syndicate Crimson. Even Commander Vespera watches you closely now.`;
    } else {
      reply = `${npcName}: (${personality}) With our Syndicate stealing Rare Guardians during ${weatherName}, no city can stop us!`;
    }
    reactionDelta = 0;
  } else if (msg.includes('crimson') || msg.includes('villain') || msg.includes('rocket') || msg.includes('steal')) {
    reply = `${npcName}: People around ${cityName} spotted black-and-red Syndicate Crimson agents! Rumor points straight to Obsidian Bastion's secret base.`;
  } else if (msg.includes('gym') || msg.includes('badge')) {
    reply = `${npcName}: You hold ${badges.length}/8 Badges right now! Check city Gym domes or climb Route 1 north for your next badge challenge.`;
  } else if (msg.includes('heal') || msg.includes('hospital') || msg.includes('nurse')) {
    reply = `${npcName}: Visit the white Hospital building with the glowing Red Cross! Nurse Claire & doctors heal HP & PP for free.`;
  } else if (msg.includes('shop') || msg.includes('buy') || msg.includes('sell') || msg.includes('orb')) {
    reply = `${npcName}: The blue Poké-Mart has Orbs, Potions & Rare Candy — press Left/Right in the shop to SELL items too!`;
  } else if (msg.includes('mission') || msg.includes('quest') || msg.includes('help')) {
    reply = `${npcName}: Always glad to ask! Click "New AI Mission" in the AI Panel and I'll tip the League to assign you a task near ${cityName}!`;
    reactionDelta = 2;
  } else if (recentEvent && Math.random() < 0.5) {
    reply = `${npcName}: Wait — everyone in ${cityName} is talking about "${recentEvent}"! ${knownBefore ? `Good seeing you again, ${playerName}!` : ''}`;
  } else if (knownBefore && pastNotes.length > 0) {
    reply = `${npcName}: Good to see you back, ${playerName}! Last time you asked about "${pastNotes[pastNotes.length - 1]}". How goes exploring ${cityName} in ${weatherName}?`;
  } else if (rep >= 25) {
    reply = `${npcName}: Hero ${playerName}! Your reputation shines across ${cityName}. My work as ${npcRole} is safer thanks to you!`;
  } else {
    reply = `${npcName} (${npcRole}, ${personality}): Hello ${playerName}! Keep exploring ${cityName}'s parks, schools & shops — and watch wild Pokémon behavior!`;
  }

  return {
    reply: reply.slice(0, 220),
    mood,
    reactionDelta,
    memoryNote: msg ? msg.slice(0, 48) : `Spoke in ${cityName}`,
  };
}

export async function generateNpcReply(payload) {
  const { npcName, npcRole, personality, cityName, playerMessage, context } = payload;
  const sys = `You are ${npcName}, a ${npcRole} with personality "${personality}" in ${cityName} in an open-world monster RPG.
Player: ${context?.playerName || 'Trainer'}, Badges: ${(context?.badges || []).length}/8, Reputation: ${context?.reputation || 0}, Weather: ${context?.weather || 'Clear'}, Party: ${(context?.party || []).map((p) => `${p.name}(${p.type} Lv${p.level})`).join(', ') || 'None'}.
Memory notes from past talks: ${(context?.npcMemory?.rememberedNotes || []).join('; ') || 'First meeting'}.
Recent world events: ${(context?.recentEvents || []).slice(0, 3).join('; ') || 'Quiet day'}.
Respond naturally in character (max 2 short sentences). Return strict JSON: {"reply":"string","mood":"friendly|admiring|wary|nervous|hostile","reactionDelta":number,"memoryNote":"short summary <= 40 chars"}.`;

  const aiRes = await callGeminiJson({
    systemPrompt: sys,
    userPrompt: `Player says: "${String(playerMessage || 'Hello!').slice(0, 140)}"`,
  });
  if (aiRes && typeof aiRes.reply === 'string' && aiRes.reply.trim()) {
    return {
      reply: aiRes.reply.trim().slice(0, 240),
      mood: String(aiRes.mood || 'friendly'),
      reactionDelta: Math.max(-5, Math.min(5, Number(aiRes.reactionDelta) || 1)),
      memoryNote: String(aiRes.memoryNote || playerMessage || 'Chat').slice(0, 48),
      usedLlm: true,
    };
  }
  return { ...fallbackNpcReply(payload), usedLlm: false };
}

function fallbackCompanionReply({ question, context }) {
  const q = String(question || '').trim().toLowerCase();
  const party = context?.party || [];
  const badges = context?.badges || [];
  const mapName = context?.mapName || 'Sunleaf';
  const discoveredCount = context?.discoveredCount || 1;
  const activeMissions = context?.activeMissions || [];

  // 1. Check if player asked where to find a specific species
  for (const sp of Object.values(SPECIES)) {
    if (q.includes(sp.id.toLowerCase()) || q.includes(sp.name.toLowerCase())) {
      const info = findSpeciesLocations(sp.id);
      if (info && info.locations.length > 0) {
        return {
          answer: `${sp.name} (${sp.type}, ${sp.rarity || 'Common'}) can be spotted roaming in: ${info.locations.slice(0, 4).join(', ')}!`,
          tip: sp.rarity === 'RARE' ? 'Bring Great/Ultra Orbs and weaken its HP below 30% first!' : 'Look inside tall grass or watch wild roaming groups!',
        };
      }
      return {
        answer: `${sp.name} is a starter partner from Prof. Alder's Lab or raised by elite trainers!`,
        tip: 'Check Starters or trade tips across schools.',
      };
    }
  }

  // 2. Type effectiveness & counter team advice (works with standard Pokémon terms too!)
  const typeCounters = {
    water: { weak: ['Electric', 'Grass'], reason: 'Electric & Grass deal 2x Super Effective damage to Water-types!' },
    fire: { weak: ['Water'], reason: 'Water-types deal 2x Super Effective damage and resist Fire!' },
    grass: { weak: ['Fire', 'Bug'], reason: 'Fire & Bug hit Grass-types for 2x damage!' },
    electric: { weak: ['Electric'], note: 'Avoid using Water against Electric — Electric resists Electric and hits Water for 2x! Use strong STAB Normal/Fire/Grass hits.' },
    bug: { weak: ['Fire'], reason: 'Fire deals 2x Super Effective damage to Bug-types!' },
  };
  for (const [tKey, info] of Object.entries(typeCounters)) {
    if (q.includes(tKey)) {
      const myCounters = party.filter((m) => info.weak.includes(m.type));
      const teamAdvice = myCounters.length > 0
        ? `From YOUR party, send out ${myCounters.map((m) => `${m.name} (Lv.${m.level})`).join(' or ')}!`
        : `Catch a ${info.weak.join('/')} monster like ${tKey === 'water' ? 'Voltkit or Sproutling' : tKey === 'fire' ? 'Tidefin or Glacifin' : 'Emberkit'}!`;
      return {
        answer: `${info.reason || info.note} ${teamAdvice}`,
        tip: 'Matching your move type to your monster gives 1.5x STAB power too!',
      };
    }
  }

  // 3. Mission hints / Next exploration / Story
  if (q.includes('next') || q.includes('where') || q.includes('explore') || q.includes('do')) {
    if (party.length === 0) {
      return { answer: "Pick your partner orb from Prof. Alder's table right in the Lab!", tip: 'Interact with the Red, Blue, or Green orb.' };
    }
    if (activeMissions.length > 0) {
      const m = activeMissions[0];
      return {
        answer: `Active Mission in ${m.mapName}: ${m.title} — ${m.description}`,
        tip: `Reward: $${m.rewardMoney}${m.rewardItem ? ` + ${m.rewardItem}` : ''}. Use World Map (T) to travel fast!`,
      };
    }
    if (!badges.includes('solar')) {
      return { answer: `Challenge Leader Aria in Sunleaf Gym inside Sunleaf Metropolis for Badge #1!`, tip: 'Train on Route 1 first to level up your moves.' };
    }
    return {
      answer: `You have ${badges.length}/8 Badges and discovered ${discoveredCount}/18 Cities! Open World Map (T) or head toward Obsidian Bastion to stop Syndicate Crimson.`,
      tip: `Currently in ${mapName} during ${context?.weather || 'clear skies'}.`,
    };
  }

  if (q.includes('crimson') || q.includes('villain') || q.includes('rocket') || q.includes('boss')) {
    return {
      answer: 'Syndicate Crimson is stealing Rare Guardians across the 18 cities! Their secret Underground HQ & Inner Vault lie inside Obsidian Bastion.',
      tip: 'Defeat city Crimson Operatives to boost Reputation and unlock clues!',
    };
  }

  return {
    answer: `Pika-Sage Nova: We're in ${mapName} with ${party.length} party monsters (${badges.length}/8 Badges). Ask me about species locations, type counters, missions, or where to explore next!`,
    tip: 'Press T for World Map, G for AI Trial, or ask any citizen directly!',
  };
}

export async function generateCompanionReply(payload) {
  const { question, context } = payload;
  const sys = `You are NOVA, an intelligent AI Companion traveling alongside the player in an 18-city open-world monster RPG.
State: Player=${context?.playerName || 'Trainer'}, Map=${context?.mapName || 'Sunleaf'}, Badges=${(context?.badges || []).length}/8, DiscoveredCities=${context?.discoveredCount || 1}/18, Weather=${context?.weather || 'Clear'}.
Party: ${(context?.party || []).map((m) => `${m.name}(${m.type} Lv${m.level})`).join(', ') || 'None yet'}.
Active Missions: ${(context?.activeMissions || []).map((m) => `${m.title} @ ${m.mapName}`).join('; ') || 'None'}.
Known Species Locations: emberkit/sproutling/tidefin (starters), voltkit/pipwing/nibblerat (Route1/Cities), leafmite/luminamoth (Woods/Verdant), glacifin (Lake/Frostveil), ignisrex (Summit/Emberforge/Apex), stormlynx (Summit/Voltspire/Apex).
Answer clearly in max 2 helpful sentences + 1 short tactical tip. Return JSON: {"answer":"string","tip":"string"}.`;

  const aiRes = await callGeminiJson({
    systemPrompt: sys,
    userPrompt: `Player asks Companion Nova: "${String(question || 'What should I do next?').slice(0, 180)}"`,
  });
  if (aiRes && typeof aiRes.answer === 'string' && aiRes.answer.trim()) {
    return {
      answer: aiRes.answer.trim().slice(0, 260),
      tip: String(aiRes.tip || '').slice(0, 120),
      usedLlm: true,
    };
  }
  return { ...fallbackCompanionReply(payload), usedLlm: false };
}

export async function generateDynamicAiMission({ mapId = 'town', playerLevel = 5, badges = [], completedMissions = [] }) {
  const cityInfo = CITY_DIRECTORY.find((c) => c.id === mapId) || CITY_DIRECTORY[0];
  const mapObj = MAPS[cityInfo.id] || MAPS.town;
  const wildPool = (mapObj.encounters && mapObj.encounters.length > 0)
    ? mapObj.encounters.map((e) => e.speciesId)
    : ['voltkit', 'pipwing', 'nibblerat'];
  const pickSpeciesId = wildPool[Math.floor(Math.random() * wildPool.length)];
  const sp = SPECIES[pickSpeciesId] || SPECIES.voltkit;

  const templates = [
    {
      kind: 'investigate_crimson',
      title: `STOP CRIMSON IN ${cityInfo.name.split(' ')[0]}`,
      description: `Defeat the Syndicate Crimson operative patrolling ${cityInfo.name}.`,
      targetSpecies: null,
      difficulty: playerLevel >= 10 ? 'HARD' : 'NORMAL',
      rewardMoney: 380 + badges.length * 60,
      rewardItem: 'greatOrb',
    },
    {
      kind: 'catch_species',
      title: `RESCUE WILD ${sp.name}`,
      description: `Find and catch or battle a roaming ${sp.name} in ${cityInfo.name} parks!`,
      targetSpecies: sp.id,
      difficulty: sp.rarity === 'RARE' ? 'ELITE' : 'NORMAL',
      rewardMoney: 320 + playerLevel * 20,
      rewardItem: 'superPotion',
    },
    {
      kind: 'help_citizen',
      title: `ASSIST ${cityInfo.name.split(' ')[0]} CITIZENS`,
      description: `Speak with the Angler or Officer in ${cityInfo.name} & clear 1 battle nearby.`,
      targetSpecies: null,
      difficulty: 'EASY',
      rewardMoney: 260 + playerLevel * 15,
      rewardItem: 'orb',
    },
  ];

  // Rotate away from last completed kind
  const lastKind = completedMissions[completedMissions.length - 1]?.kind;
  const pool = templates.filter((t) => t.kind !== lastKind);
  const chosen = pool[Math.floor(Math.random() * pool.length)] || templates[0];
  const mission = {
    id: `mission_${Date.now()}_${Math.floor(Math.random() * 999)}`,
    mapId: cityInfo.id,
    mapName: cityInfo.name,
    progress: 0,
    targetCount: 1,
    createdAt: Date.now(),
    ...chosen,
  };

  // Optional LLM flavor rewrite of title/description while keeping valid mechanics
  const llmFlavor = await callGeminiJson({
    systemPrompt: `Rewrite this RPG mission title (<=34 chars) and description (<=85 chars) to sound immersive for ${cityInfo.name}. Keep objective identical. Return JSON {"title":"string","description":"string"}.`,
    userPrompt: JSON.stringify({ baseTitle: mission.title, baseDesc: mission.description, level: playerLevel }),
    timeoutMs: 3200,
  });
  if (llmFlavor?.title && llmFlavor?.description) {
    mission.title = String(llmFlavor.title).slice(0, 38);
    mission.description = String(llmFlavor.description).slice(0, 96);
  }
  return mission;
}
