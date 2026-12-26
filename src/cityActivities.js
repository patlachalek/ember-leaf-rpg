// 3-5 Unique Interactive Activities per City across all 18 Existing Cities
// Supports Fishing Competitions, Pokémon Races, Treasure Hunts, Cooking Contests,
// Photography Challenges, Local Festivals, Battle Gauntlets, & Gym Challenges.

export const CITY_ACTIVITIES = {
  town: [
    { id: 'town_gym', kind: 'info_quest', title: 'Sunleaf Solar Gym Challenge', desc: 'Defeat Leader Aria inside Sunleaf Gym (SW District).', rewardText: 'Solar Badge + $800' },
    { id: 'town_race', kind: 'poke_race', title: 'Grand Avenue Turbo Dash', desc: 'Sprint 400m down Sunleaf Grand Ave against local runners.', rewardMoney: 380, rewardItem: 'swiftFeather', difficulty: 45 },
    { id: 'town_cook', kind: 'cooking_contest', title: 'Heartland Berry Tart Bake-Off', desc: 'Craft a Golden Sun Tart with Sweet Puffin Bakery.', rewardMoney: 320, rewardItem: 'berryTart', prompt: 'Pick the star ingredient for Sunleaf Berry Tart:', options: ['Fresh Oran Berry', 'Motor Oil', 'Gravel Sand'], correctIdx: 0 },
    { id: 'town_hunt', kind: 'treasure_hunt', title: 'Botanical Park Relic Hunt', desc: 'Track hidden clues around Prof. Alder Lab & Botanical Pond.', rewardMoney: 450, rewardItem: 'ultraOrb' },
  ],
  harbor: [
    { id: 'harbor_fish', kind: 'fishing_comp', title: 'Grand Oceanic Angler Derby', desc: 'Cast from Harbor Piers! Catch high-tier Water monsters.', rewardMoney: 450, catchSpecies: 'glacifin', catchLevel: 8 },
    { id: 'harbor_cook', kind: 'cooking_contest', title: 'Coastal Seafood Chowder Contest', desc: 'Season the Golden Harvest Feast for the Fisherman Guild.', rewardMoney: 360, rewardItem: 'berryLatte', prompt: 'Which herb elevates Mariner Sea Chowder?', options: ['Charcoal Ash', 'Sea Kelp & Citrus', 'Iron Scrap'], correctIdx: 1 },
    { id: 'harbor_photo', kind: 'photo_challenge', title: 'Lighthouse Tidefin Snap', desc: 'Photograph Glacifin shimmering off the Harbor Lighthouse!', rewardMoney: 400, rewardItem: 'greatOrb', targetSpecies: 'tidefin' },
    { id: 'harbor_fest', kind: 'festival', title: 'Lantern Pier Regatta Festival', desc: 'Join Harbor lanterns parade and collect festival prizes!', rewardMoney: 420, rewardItem: 'waterStone' },
  ],
  skycrest: [
    { id: 'sky_tourney', kind: 'info_quest', title: 'Skycrest 3-Round Championship', desc: 'Enter Skycrest Stadium (N Center) & claim the Champion Trophy!', rewardText: 'Champion Trophy + $2000' },
    { id: 'sky_photo', kind: 'photo_challenge', title: 'Royal Garden Runway Shoot', desc: 'Capture elegance photos at Haute Couture Promenade!', rewardMoney: 520, rewardItem: 'crownCape', targetSpecies: 'pipwing' },
    { id: 'sky_race', kind: 'poke_race', title: 'Champion Marble Boulevard Sprint', desc: 'High-speed exhibition race before cheering Stadium fans.', rewardMoney: 560, rewardItem: 'powerHerb', difficulty: 62 },
    { id: 'sky_fest', kind: 'festival', title: 'Grand Crown Coronation Expo', desc: 'Celebrate seasonal champions at Aurelia Plaza Gardens.', rewardMoney: 500, rewardItem: 'maxRestore' },
  ],
  summit: [
    { id: 'sum_gym', kind: 'info_quest', title: 'Summit Storm Gym Trial', desc: 'Defeat Leader Vex atop Summit Outpost.', rewardText: 'Storm Badge + $1200' },
    { id: 'sum_hunt', kind: 'treasure_hunt', title: 'Alpine Ridge Ice-Relic Search', desc: 'Uncover mountaineer supply caches in snowy timber passes.', rewardMoney: 540, rewardItem: 'thunderStone' },
    { id: 'sum_photo', kind: 'photo_challenge', title: 'Thunderhead Stormlynx Lens', desc: 'Photograph Stormlynx prowling summit cliff ledges.', rewardMoney: 480, rewardItem: 'ultraOrb', targetSpecies: 'stormlynx' },
    { id: 'sum_race', kind: 'poke_race', title: 'Switchback Glacier Run', desc: 'Race brisk alpine winds down the mountain road!', rewardMoney: 490, rewardItem: 'hyperPotion', difficulty: 56 },
  ],
  city_meadow: [
    { id: 'mea_cook', kind: 'cooking_contest', title: 'Meadowbrook Organic Berry Jam', desc: 'Press Oran & Sitrus berries at Valley Fresh Grocery.', rewardMoney: 340, rewardItem: 'sitrusBerry', prompt: 'Best berry pair for fragrant Orchard Jam?', options: ['Pinecone & Mud', 'Oran & Sitrus Berries', 'Copper Wire'], correctIdx: 1 },
    { id: 'mea_race', kind: 'poke_race', title: 'Clover Ring Trail Derby', desc: 'Friendly speed dash around Meadowbrook flower gardens.', rewardMoney: 350, rewardItem: 'oranBerry', difficulty: 48 },
    { id: 'mea_hunt', kind: 'treasure_hunt', title: 'Wildflower Pollinator Search', desc: 'Locate 3 lost honeycombs near the Organic Berry Pavilion.', rewardMoney: 390, rewardItem: 'leafStone' },
    { id: 'mea_fest', kind: 'festival', title: 'Spring Blossom Harvest Fair', desc: 'Celebrate farm produce & adopt friendly festival rewards.', rewardMoney: 380, rewardItem: 'plushDoll' },
  ],
  city_verdant: [
    { id: 'ver_gym', kind: 'info_quest', title: 'Canopy Forest Gym Challenge', desc: 'Face Leader Sylvia amidst Verdant Canopy arches.', rewardText: 'Canopy Badge + $1100' },
    { id: 'ver_photo', kind: 'photo_challenge', title: 'Glowing Luminamoth Safari', desc: 'Snap bioluminescent Luminamoth wings in the Timber reserve!', rewardMoney: 460, rewardItem: 'leafStone', targetSpecies: 'luminamoth' },
    { id: 'ver_hunt', kind: 'treasure_hunt', title: 'Hollow Oak Relic Trail', desc: 'Search mossy tree trunks around the Evolution Stone Pavilion.', rewardMoney: 480, rewardItem: 'powerHerb' },
    { id: 'ver_cook', kind: 'cooking_contest', title: 'Forest Herb Tea Ceremony', desc: 'Brew revitalizing Emerald Matcha inside the Canopy Café.', rewardMoney: 400, rewardItem: 'berryLatte', prompt: 'Key leaf for soothing Emerald Tea?', options: ['Sunlit Mint & Berries', 'Volcanic Soot', 'Salted Ice'], correctIdx: 0 },
  ],
  city_whisper: [
    { id: 'whi_fish', kind: 'fishing_comp', title: 'Sakura Canal Koi Angling', desc: 'Peaceful river rod tournament beneath drifting pink blossoms.', rewardMoney: 420, catchSpecies: 'tidefin', catchLevel: 9 },
    { id: 'whi_fest', kind: 'festival', title: 'Crescent Lantern Blossom Matsuri', desc: 'Walk illuminated paper bridges and enjoy festive stalls.', rewardMoney: 460, rewardItem: 'silkScarf' },
    { id: 'whi_cook', kind: 'cooking_contest', title: 'Zen Tea & Mochi Craft', desc: 'Balance sweet sakura mochi before Temple Masters.', rewardMoney: 420, rewardItem: 'berryTart', prompt: 'What gives Sakura Mochi its floral aroma?', options: ['Pickled Cherry Leaf', 'Dry Gravel', 'Motor Grease'], correctIdx: 0 },
    { id: 'whi_photo', kind: 'photo_challenge', title: 'River Pagoda Mist Shot', desc: 'Photograph Pipwing gliding over the Temple Canal.', rewardMoney: 450, rewardItem: 'ancientCoin', targetSpecies: 'pipwing' },
  ],
  city_frost: [
    { id: 'fro_gym', kind: 'info_quest', title: 'Glacier Peak Gym Challenge', desc: 'Challenge Leader Boreas inside Frostveil Ice Gym.', rewardText: 'Glacier Badge + $1100' },
    { id: 'fro_cook', kind: 'cooking_contest', title: 'Frosty Gelato Churn Trial', desc: 'Swirl fresh snow-berry gelato with Scooper Pip!', rewardMoney: 440, rewardItem: 'casteliaCone', prompt: 'Secret to silky Frostveil Gelato?', options: ['Glacier Milk & Sitrus', 'Spicy Lava Ash', 'Chalk Dust'], correctIdx: 0 },
    { id: 'fro_race', kind: 'poke_race', title: 'Frozen Slope Sled Dash', desc: 'Race brisk snow drifts along Glacier Switchback Ave!', rewardMoney: 490, rewardItem: 'waterStone', difficulty: 58 },
    { id: 'fro_fish', kind: 'fishing_comp', title: 'Geothermal Ice-Hole Fishing', desc: 'Hook deep-water Glacifin beside steaming hot springs.', rewardMoney: 500, catchSpecies: 'glacifin', catchLevel: 10 },
  ],
  city_starlight: [
    { id: 'sta_photo', kind: 'photo_challenge', title: 'Nebula Meteorite Astrophotography', desc: 'Capture Stormlynx illuminated by cosmic observatory domes.', rewardMoney: 540, rewardItem: 'thunderStone', targetSpecies: 'stormlynx' },
    { id: 'sta_hunt', kind: 'treasure_hunt', title: 'Fallen Star-Shard Recovery', desc: 'Recover meteorite fragments around the Grand Museum lawns.', rewardMoney: 560, rewardItem: 'rareCandy' },
    { id: 'sta_fest', kind: 'festival', title: 'Midnight Constellation Night Market', desc: 'Trade comet curiosities beneath purple aurora lanterns.', rewardMoney: 520, rewardItem: 'maxRestore' },
    { id: 'sta_race', kind: 'poke_race', title: 'Meteor Ring Orbital Sprint', desc: 'Speed-test your Lead Pokémon on the neon star-loop!', rewardMoney: 510, rewardItem: 'swiftFeather', difficulty: 64 },
  ],
  city_coral: [
    { id: 'cor_fish', kind: 'fishing_comp', title: 'Tropical Coral Reef Fishing Open', desc: 'Cast lines into sparkling turquoise reefs for rare catches!', rewardMoney: 460, catchSpecies: 'glacifin', catchLevel: 9 },
    { id: 'cor_race', kind: 'poke_race', title: 'Boardwalk Sand Sprint', desc: 'Sprint wooden seaside piers faster than coastal surfers!', rewardMoney: 430, rewardItem: 'casteliaCone', difficulty: 52 },
    { id: 'cor_photo', kind: 'photo_challenge', title: 'Sunset Lagoon Wildlife Lens', desc: 'Photograph Tidefin diving beside coral boardwalks.', rewardMoney: 440, rewardItem: 'waterStone', targetSpecies: 'tidefin' },
    { id: 'cor_hunt', kind: 'treasure_hunt', title: 'Sunken Pearl Shell Hunt', desc: 'Explore golden tide beaches to claim pearl treasures.', rewardMoney: 480, rewardItem: 'plushDoll' },
  ],
  city_mirage: [
    { id: 'mir_hunt', kind: 'treasure_hunt', title: 'Sandstone Pharaoh Tomb Hunt', desc: 'Decode oasis market inscriptions for gilded relics.', rewardMoney: 540, rewardItem: 'ancientCoin' },
    { id: 'mir_cook', kind: 'cooking_contest', title: 'Spiced Date & Oasis Tea Bake', desc: 'Prepare saffron cookies for Bazaar merchants.', rewardMoney: 460, rewardItem: 'lavaCookie', prompt: 'Traditional Mirage Oasis Cookie spice?', options: ['Cardamom & Date Honey', 'Machine Oil', 'Ice Shavings'], correctIdx: 0 },
    { id: 'mir_fest', kind: 'festival', title: 'Golden Dunes Lantern Bazaar', desc: 'Haggle and celebrate across sandstone merchant stalls!', rewardMoney: 510, rewardItem: 'amberRelic' },
    { id: 'mir_photo', kind: 'photo_challenge', title: 'Dune Heatwave Ignisrex Capture', desc: 'Snap Ignisrex roaring across Mirage Oasis palms!', rewardMoney: 520, rewardItem: 'fireStone', targetSpecies: 'ignisrex' },
  ],
  city_volt: [
    { id: 'vol_gym', kind: 'info_quest', title: 'Voltspire Dynamo Gym Trial', desc: 'Defeat Leader Tesla amidst neon skyscraper transformers.', rewardText: 'Dynamo Badge + $1100' },
    { id: 'vol_race', kind: 'poke_race', title: 'Neon Circuit Hover-Circuit Time Trial', desc: 'Break the downtown track record with Cyber Runners!', rewardMoney: 580, rewardItem: 'turboBike', difficulty: 68 },
    { id: 'vol_fest', kind: 'festival', title: 'Holo-Arcade eSports Expo', desc: 'Win bonus chips and tech gadgets in Neon Plaza.', rewardMoney: 540, rewardItem: 'thunderStone' },
    { id: 'vol_hunt', kind: 'treasure_hunt', title: 'Microchip Prototype Search', desc: 'Sweep neon towers for stray prototype batteries.', rewardMoney: 520, rewardItem: 'ultraOrb' },
  ],
  city_ironclad: [
    { id: 'iro_gym', kind: 'info_quest', title: 'Ironclad Forge Gym Trial', desc: 'Best Leader Titan inside the Steam Foundry Gym.', rewardText: 'Forge Badge + $1100' },
    { id: 'iro_hunt', kind: 'treasure_hunt', title: 'Foundry Fossil Vein Dig', desc: 'Excavate steel yards beside cranes for buried fossils!', rewardMoney: 560, rewardItem: 'domeFossil' },
    { id: 'iro_race', kind: 'poke_race', title: 'Steel-Grid Endurance Sprint', desc: 'Prove titanium stamina across Ironclad industrial avenues.', rewardMoney: 530, rewardItem: 'ironPlate', difficulty: 65 },
    { id: 'iro_cook', kind: 'cooking_contest', title: 'Foundry Blacksmith BBQ Feast', desc: 'Grill hearty steak rations for busy construction crews.', rewardMoney: 480, rewardItem: 'lavaCookie', prompt: 'Best fuel for Foundry Smoke-Grill?', options: ['Aged Hickory Ember', 'Wet Seaweed', 'Plastic Scraps'], correctIdx: 0 },
  ],
  city_ember: [
    { id: 'emb_gym', kind: 'info_quest', title: 'Caldera Magma Gym Challenge', desc: 'Overcome Leader Pyra beside bubbling lava canals.', rewardText: 'Magma Badge + $1100' },
    { id: 'emb_cook', kind: 'cooking_contest', title: 'Volcanic Hearth Lava-Cookie Contest', desc: 'Bake crunchy thermal spice treats on basalt stones.', rewardMoney: 520, rewardItem: 'lavaCookie', prompt: 'Ideal baking stone temperature?', options: ['Geothermal Basalt Warmth', 'Freezing Blizzard', 'Unlit Damp Clay'], correctIdx: 0 },
    { id: 'emb_hunt', kind: 'treasure_hunt', title: 'Obsidian Fire-Gem Prospecting', desc: 'Search caldera rims for glowing Fire Stones.', rewardMoney: 580, rewardItem: 'fireStone' },
    { id: 'emb_photo', kind: 'photo_challenge', title: 'Lava Canal Ignisrex Eruption Lens', desc: 'Frame Ignisrex flames glowing against basalt spires.', rewardMoney: 560, rewardItem: 'hyperPotion', targetSpecies: 'ignisrex' },
  ],
  city_obsidian: [
    { id: 'obs_hq', kind: 'info_quest', title: 'Raid Syndicate Crimson Underground HQ', desc: 'Enter Obsidian Fortress (SE Gate) & stop Vespera and Malakor!', rewardText: 'Hero Title + $4400' },
    { id: 'obs_hunt', kind: 'treasure_hunt', title: 'Crimson Courier Drop Sweep', desc: 'Intercept Syndicate supply crates hidden in canyon alleys.', rewardMoney: 640, rewardItem: 'ultraOrb' },
    { id: 'obs_photo', kind: 'photo_challenge', title: 'Undercover Fortress Recon Photo', desc: 'Snap evidence of Rare Guardians kept near Crimson Rift!', rewardMoney: 620, rewardItem: 'maxRestore', targetSpecies: 'stormlynx' },
    { id: 'obs_race', kind: 'poke_race', title: 'Rift Ridge Escape Dash', desc: 'Outrun Sentinel drones along Obsidian Canyon parapets!', rewardMoney: 600, rewardItem: 'swiftFeather', difficulty: 72 },
  ],
  city_aurelia: [
    { id: 'aur_fest', kind: 'festival', title: 'Imperial Gold Promenade Gala', desc: 'Mingle with royal patrons for luxury collector awards.', rewardMoney: 650, rewardItem: 'crownCape' },
    { id: 'aur_cook', kind: 'cooking_contest', title: 'Grand Citadelle Sommelier Banquet', desc: 'Pair Sitrus tarts for the Golden Crown judges.', rewardMoney: 580, rewardItem: 'berryLatte', prompt: 'Signature pairing for Royal Citadelle Dessert?', options: ['Aged Sitrus & Vanilla Bean', 'Salted Mud', 'Rusty Nail'], correctIdx: 0 },
    { id: 'aur_photo', kind: 'photo_challenge', title: 'Marble Colonade Haute Shoot', desc: 'Capture museum & fountain splendor for Aurelia Gazette.', rewardMoney: 600, rewardItem: 'ancientCoin', targetSpecies: 'luminamoth' },
    { id: 'aur_hunt', kind: 'treasure_hunt', title: 'Royal Treasury Lost Seal', desc: 'Find 3 museum seal pieces hidden in Aurelia Courtyards.', rewardMoney: 660, rewardItem: 'sunCrown' },
  ],
  city_zephyr: [
    { id: 'zep_gym', kind: 'info_quest', title: 'Zephyria Horizon Gym Trial', desc: 'Challenge Leader Skye to earn the 8th Horizon Badge!', rewardText: 'Horizon Badge + $1100' },
    { id: 'zep_race', kind: 'poke_race', title: 'Skyport Runway Aero-Dash', desc: 'Race billowing cloud gusts across turbine decks!', rewardMoney: 620, rewardItem: 'swiftFeather', difficulty: 74 },
    { id: 'zep_photo', kind: 'photo_challenge', title: 'Cloudline Windmill Flight Snap', desc: 'Capture Stormlynx soaring beside towering aero-turbines.', rewardMoney: 590, rewardItem: 'silkScarf', targetSpecies: 'stormlynx' },
    { id: 'zep_fest', kind: 'festival', title: 'Kite & Airship Horizon Carnival', desc: 'Pilot ceremonial sky kites above the cliff terraces!', rewardMoney: 600, rewardItem: 'thunderStone' },
  ],
  city_celestia: [
    { id: 'cel_hunt', kind: 'treasure_hunt', title: 'Astral Monolith Alignment Hunt', desc: 'Collect floating crystal runes along Celestia terraces.', rewardMoney: 750, rewardItem: 'masterOrb' },
    { id: 'cel_photo', kind: 'photo_challenge', title: 'Apex Sanctum Aurora Shoot', desc: 'Photograph all four Apex Guardians shimmering in starlight.', rewardMoney: 720, rewardItem: 'rareCandy', targetSpecies: 'ignisrex' },
    { id: 'cel_fest', kind: 'festival', title: 'Celestial Zenith Convergence', desc: 'Join Astrologers for the continent peak illumination.', rewardMoney: 700, rewardItem: 'sunCrown' },
    { id: 'cel_cook', kind: 'cooking_contest', title: 'Ambrosia Starfruit Banquet', desc: 'Infuse rare celestial berries with mountain nectar.', rewardMoney: 680, rewardItem: 'maxRestore', prompt: 'Key nectar for Celestial Ambrosia?', options: ['Mountain Orchid & Sitrus', 'Volcanic Soot', 'Sea Salt'], correctIdx: 0 },
  ],
};

export function getActivitiesForCity(mapId) {
  return CITY_ACTIVITIES[mapId] || [];
}
