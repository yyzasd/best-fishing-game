// species.js — the fish, the fishing spots and the tackle shop catalogue.
// Every name, colour and number here is invented for Tideledger. A species
// carries its own body plan (length, depth, fin, pattern) so the renderer
// can draw it recognisably without a single image file.

export const RARITY = [
  { name: 'Common',    stars: 1, color: '#b8c7d1' },
  { name: 'Uncommon',  stars: 2, color: '#7fd08c' },
  { name: 'Rare',      stars: 3, color: '#5fb6e8' },
  { name: 'Epic',      stars: 4, color: '#c792ea' },
  { name: 'Legendary', stars: 5, color: '#ffc857' },
];

// pattern: 'plain' | 'stripes' | 'spots' | 'bands' | 'glow'
// fight: how the fish behaves on the line — surge rhythm the player reads.
//   calm   steady pull, forgiving
//   dart   short fast runs, rests between
//   heavy  slow, huge tension spikes
//   sly    fakes calm, then bolts
//   royal  long surges, barely rests
export const SPECIES = [
  { id: 'minnow',   name: 'Glass Minnow',     rarity: 0, value: 6,   kg: [0.05, 0.3],  strength: 0.25, fight: 'calm',
    body: '#cfe8ef', belly: '#f4fbfc', fin: '#9fc9d6', pattern: 'plain',   len: 0.55, depth: 0.34,
    spots: [0, 1], zones: [0, 1], blurb: 'Nearly see-through. The reeds are full of them.' },
  { id: 'perch',    name: 'Reed Perch',       rarity: 0, value: 14,  kg: [0.3, 1.1],   strength: 0.4,  fight: 'dart',
    body: '#7fae56', belly: '#e8e3b0', fin: '#d98a3d', pattern: 'stripes', len: 0.8,  depth: 0.52,
    spots: [0, 1], zones: [0, 1, 2], blurb: 'Stripes like dock shadows. Fights above its weight.' },
  { id: 'dace',     name: 'Copper Dace',      rarity: 0, value: 18,  kg: [0.4, 1.4],   strength: 0.45, fight: 'dart',
    body: '#c97e4a', belly: '#f2d7ae', fin: '#a85a2e', pattern: 'spots',   len: 0.85, depth: 0.4,
    spots: [0, 1, 2], zones: [1, 2], blurb: 'Polished-coin scales; the harbour cats know the sound.' },
  { id: 'trout',    name: 'Brine Trout',      rarity: 1, value: 34,  kg: [0.8, 2.6],   strength: 0.6,  fight: 'dart',
    body: '#5e8f7b', belly: '#e6dcc3', fin: '#c96f5a', pattern: 'spots',   len: 1.0,  depth: 0.44,
    spots: [0, 2], zones: [1, 2], blurb: 'Salt in its blood, river in its memory.' },
  { id: 'bream',    name: 'Sunscale Bream',   rarity: 1, value: 42,  kg: [1.0, 3.2],   strength: 0.55, fight: 'calm',
    body: '#d9a83c', belly: '#f6e3a1', fin: '#b57f22', pattern: 'plain',   len: 0.95, depth: 0.66,
    spots: [0, 1], zones: [1, 2], blurb: 'A slow gold coin that swims. Best at noon.' },
  { id: 'mackerel', name: 'Harbour Mackerel', rarity: 1, value: 38,  kg: [0.7, 2.2],   strength: 0.7,  fight: 'dart',
    body: '#3f7f9e', belly: '#e8f2f2', fin: '#2c5a73', pattern: 'bands',   len: 1.05, depth: 0.38,
    spots: [1, 2], zones: [1, 2], blurb: 'Runs in silver rivers under the pier.' },
  { id: 'eel',      name: 'Velvet Eel',       rarity: 2, value: 78,  kg: [1.2, 4.0],   strength: 0.8,  fight: 'sly',
    body: '#4a4360', belly: '#8d84ad', fin: '#332e47', pattern: 'plain',   len: 1.5,  depth: 0.26,
    spots: [2, 3], zones: [2], blurb: 'It pretends to give up. It never gives up.' },
  { id: 'koi',      name: 'Lantern Koi',      rarity: 2, value: 95,  kg: [1.5, 5.0],   strength: 0.65, fight: 'calm',
    body: '#e8e0d0', belly: '#faf5ea', fin: '#d96f3d', pattern: 'spots',   len: 1.1,  depth: 0.5,
    spots: [0, 3], zones: [1, 2], blurb: 'Someone\'s escaped garden lantern, still glowing.' },
  { id: 'cod',      name: 'Kelp Cod',         rarity: 2, value: 88,  kg: [2.0, 6.5],   strength: 0.95, fight: 'heavy',
    body: '#6b7a4a', belly: '#cfd3a8', fin: '#4c5734', pattern: 'spots',   len: 1.2,  depth: 0.55,
    spots: [2], zones: [1, 2], blurb: 'A green boulder with opinions about your line.' },
  { id: 'snapper',  name: 'Ember Snapper',    rarity: 3, value: 165, kg: [2.5, 7.5],   strength: 1.15, fight: 'heavy',
    body: '#c64b3a', belly: '#f2b28a', fin: '#8f2f22', pattern: 'bands',   len: 1.25, depth: 0.58,
    spots: [1, 2], zones: [2], blurb: 'Sunset-coloured and furious about it.' },
  { id: 'moonfin',  name: 'Moonfin',          rarity: 3, value: 190, kg: [1.8, 5.5],   strength: 1.0,  fight: 'sly',
    body: '#aebfe0', belly: '#eef2fb', fin: '#7d94c4', pattern: 'glow',    len: 1.15, depth: 0.62,
    spots: [3], zones: [1, 2], blurb: 'Only surfaces when the cove mirrors the moon.' },
  { id: 'sturgeon', name: 'Gilded Sturgeon',  rarity: 3, value: 240, kg: [5.0, 14.0],  strength: 1.35, fight: 'heavy',
    body: '#8a7a4a', belly: '#d8c690', fin: '#66582f', pattern: 'bands',   len: 1.6,  depth: 0.42,
    spots: [2, 3], zones: [2], blurb: 'Older than the pier. The ledger has a page for it.' },
  { id: 'lantern',  name: 'Abyss Lanternfish', rarity: 4, value: 330, kg: [2.0, 6.0],  strength: 1.2,  fight: 'sly',
    body: '#2e3a5c', belly: '#54648f', fin: '#1f2947', pattern: 'glow',    len: 1.0,  depth: 0.6,
    spots: [2, 3], zones: [2], blurb: 'Carries its own harbour light into the dark.' },
  { id: 'leviathan', name: 'The Pale Leviathan', rarity: 4, value: 620, kg: [18.0, 40.0], strength: 1.7, fight: 'royal',
    body: '#d9dee2', belly: '#f4f6f7', fin: '#9fb2ba', pattern: 'plain',   len: 2.1,  depth: 0.5,
    spots: [3], zones: [2], blurb: 'The page every angler leaves blank, just in case.' },
];

// Four spots. `sky`/`sea` are [top, horizon] / [surface, deep] gradient
// stops for midday; the day cycle tints them toward dawn and dusk.
// `bite` scales how fast fish find the bait; `rich` scales rarity odds.
export const SPOTS = [
  { id: 'reeds',  name: 'Reed Shallows', key: '1', unlockBoat: 0, bite: 1.25, rich: 0.7,
    sky: ['#7ec8e3', '#dff3e8'], sea: ['#3f9e8f', '#14524e'], hill: '#5d8a6a', note: 'Fast bites, humble fish. Learn the line here.' },
  { id: 'pier',   name: 'Harbour Pier',  key: '2', unlockBoat: 0, bite: 1.0,  rich: 1.0,
    sky: ['#6fb3e0', '#fdeecb'], sea: ['#2e7fb8', '#123f63'], hill: '#7a8aa0', note: 'Mackerel rivers and the odd ember in the deep.' },
  { id: 'kelp',   name: 'Kelp Deep',     key: '3', unlockBoat: 1, bite: 0.8,  rich: 1.6,
    sky: ['#5f8fc4', '#f2d9b8'], sea: ['#1f6f7a', '#0a2e3d'], hill: '#3d5a52', note: 'Needs a boat. Cod, eels and old gold below.' },
  { id: 'cove',   name: 'Moonlit Cove',  key: '4', unlockBoat: 2, bite: 0.7,  rich: 2.2,
    sky: ['#2c3e6e', '#8fa3cc'], sea: ['#1d4e6e', '#081c30'], hill: '#26324e', note: 'Needs the lantern boat. What glows, pays.' },
];

// Tackle: five lines of gear, three upgrades each. Prices in coins; the
// effect text is what the shop shows, the numbers live in game.js.
export const GEAR = [
  { id: 'rod',    name: 'Rod',    icon: '╱', costs: [60, 140, 280],
    levels: ['Bamboo pole', 'Cane rod', 'Carbon rod', 'Tideglass rod'],
    effect: 'Stronger line: tension can run hotter before it snaps.' },
  { id: 'reel',   name: 'Reel',   icon: '◎', costs: [50, 120, 240],
    levels: ['Hand spool', 'Brass reel', 'Swift reel', 'Harbour winch'],
    effect: 'Reels faster, so big fish tire before you do.' },
  { id: 'bait',   name: 'Bait',   icon: '✦', costs: [45, 110, 220],
    levels: ['Bread crumbs', 'Worm tin', 'Silver lures', 'Moon-moth bait'],
    effect: 'Bites come sooner and rarer fish take an interest.' },
  { id: 'boat',   name: 'Boat',   icon: '⛵', costs: [90, 210],
    levels: ['The old dock', 'Rowboat', 'Lantern boat'],
    effect: 'Opens Kelp Deep, then the Moonlit Cove.' },
  { id: 'cooler', name: 'Cooler', icon: '▣', costs: [70, 160, 300],
    levels: ['Wet sack', 'Ice box', 'Harbour cooler', 'Ledger chest'],
    effect: 'Every catch sells for more; combos pay extra.' },
];

export const DAY_SECONDS = 240;      // one working day, dawn to dusk
export const QUOTA_COINS = 1600;     // what the harbour ledger demands
export const ZONE_NAMES = ['Shallows', 'Mid-water', 'The Deep'];
