// All four planets: layout, snacks, gadgets, friends, the things you hunt for and how tough the guards are.
// All positions are in world units. usePlanet() swaps the current planet's data into the names below.
const W = 3200, H = 2400;
const DAY_LEN = 240;            // seconds for a full day and night
const SAVE_KEY = 'zibbo-bear-save-v1';

// things you can carry in your pouch, and what Glorp and Pobble pay for them
const ITEMS = {
  berry:   { name: 'Zorp berries', value: 3,  color: '#7b4dff' },
  pie:     { name: 'Moon pie',     value: 5,  color: '#f2d27a' },
  taco:    { name: 'Glow taco',    value: 8,  color: '#ffb347' },
  jelly:   { name: 'Star jelly',   value: 12, color: '#ff5fa2' },
  cake:    { name: 'Comet cake',   value: 18, color: '#ffe8f6' },
  noodle:  { name: 'Nebula noodles', value: 15, color: '#ffd84d' },
  fish:    { name: 'Glow fish',    value: 10, color: '#7fe3ff' },
  eel:     { name: 'Spiral eel',   value: 16, color: '#b18cff' },
  ray:     { name: 'Moon ray',     value: 25, color: '#e9f2ff' },
  crystal: { name: 'Sky crystal',  value: 20, color: '#6ff5e8' },
  // Frozzle snacks are worth more
  fizz:    { name: 'Fizz pop',      value: 9,  color: '#b28cff' },
  pepper:  { name: 'Lava pepper',   value: 13, color: '#ff5c3a' },
  bun:     { name: 'Ember bun',     value: 17, color: '#ffb347' },
  melon:   { name: 'Moon melon',    value: 22, color: '#9be37a' },
  pudding: { name: 'Royal pudding', value: 30, color: '#fff1a8' },
  ember:   { name: 'Ember stone',   value: 26, color: '#ff8a3d' },
  // Klank snacks: robot food
  nutbar:  { name: 'Nut crunch bar', value: 14, color: '#c98a3e' },
  soda:    { name: 'Spark soda',     value: 12, color: '#6ff5e8' },
  gearpie: { name: 'Gear pie',       value: 26, color: '#ffb347' },
  bolt:    { name: 'Gold bolt',      value: 32, color: '#ffd34a' },
};

// fur colours you can pick for your bear (other players see it too)
const FURS = [
  { name: 'Brown',    body: '#8a5a3b', belly: '#c99a6b', feet: '#6b4329', ear: '#e3a98a', muzzle: '#d9ad7c' },
  { name: 'Honey',    body: '#c98a3e', belly: '#f0c987', feet: '#9a6528', ear: '#f3c39a', muzzle: '#f2d3a0' },
  { name: 'Cinnamon', body: '#a9532f', belly: '#d98e64', feet: '#7a3a20', ear: '#f0a586', muzzle: '#e2a27c' },
  { name: 'Black',    body: '#3b3036', belly: '#6f6068', feet: '#2a2226', ear: '#b88a9a', muzzle: '#9c8a7f' },
  { name: 'Polar',    body: '#f2f0ea', belly: '#ffffff', feet: '#cfcac0', ear: '#f3c4c4', muzzle: '#e6e0d4' },
  { name: 'Moon',     body: '#6f7fa8', belly: '#a9b6d6', feet: '#525f85', ear: '#e3b0c8', muzzle: '#b9c4e0' },
];
// costumes you can only earn, then put on from the menu. flag: how other players' games know you're wearing it.
// does: what it does while you wear it, if anything
const COSTUMES = [
  { id: 'star', name: 'Starway cape', flag: 'k', how: 'Cross the Starway through portal 1 to earn it.' },
  { id: 'mech', name: 'Mech suit', flag: 'M', how: 'Reach the Sky Forge through portal 2 to earn it. It gives you an extra life.',
    does: 'The Mech suit gives you an extra life: the next time you get caught or hurt, it takes the hit for you. Then it needs 2 minutes to repair.' },
  { id: 'crown', name: 'Flower crown', flag: 'w', how: 'Win all five badges on planet Bimble to earn it.',
    does: 'The Flower crown is a prize for winning every badge on Bimble. It doesn\'t do anything special: it just looks lovely.' },
];

// gadgets: Zip sells the first seven on Zibbo, Bix sells the last four on Frozzle. Klank has no shop
const GADGETS = [
  { id: 'disguise', shop: 'zip', name: 'Alien disguise', cost: 30,  key: 'Q',
    about: 'Goggles and wiggly antennae. Zap-bots and aliens think you are a local, unless they see you grab something.' },
  { id: 'pouch',    shop: 'zip', name: 'Big pouch',      cost: 40,  key: '',
    about: 'A stretchy space pouch. Carry 8 things instead of 3.' },
  { id: 'rod',      shop: 'zip', name: 'Plasma fishing rod', cost: 50, key: '',
    about: 'Fish from the dock at Glow Lake. Some fish only bite at night.' },
  { id: 'boots',    shop: 'zip', name: 'Hover boots',    cost: 60,  key: '',
    about: 'Float a little above the ground and move much faster.' },
  { id: 'magnet',   shop: 'zip', name: 'Snack magnet',   cost: 80,  key: '',
    about: 'Pull snacks to you from three times as far away.' },
  { id: 'cloak',    shop: 'zip', name: 'Cloak fur',      cost: 120, key: 'Space',
    about: 'Turn see-through for 6 seconds. Zap-bots lose track of you. Needs time to recharge.' },
  { id: 'jet',      shop: 'zip', name: 'Jet pack',       cost: 150, key: '',
    about: 'Fly over the pink goo river to reach the Crystal Caves.' },
  { id: 'paws',     shop: 'bix', name: 'Quiet paws',     cost: 140, key: '',
    about: 'Fluffy frost socks. Sneak almost as fast as you walk.' },
  { id: 'decoy',    shop: 'bix', name: 'Decoy balloon',  cost: 180, key: 'F',
    about: 'A bear-shaped balloon. Every Zap-bot and alien nearby stares at it for 7 seconds. Refills in 25 seconds.' },
  { id: 'shield',   shop: 'bix', name: 'Heat shield',    cost: 220, key: '',
    about: 'A frosty bubble that keeps you cool. Walk right across the lava river to the Fire Fields.' },
  { id: 'taser',    shop: 'bix', name: 'Bot taser',      cost: 300, key: 'R',
    about: 'Sneak up behind a Zap-bot and tase it. It freezes for 5 seconds. Only works from behind! Recharges in 20 seconds.' },
];

// what you hunt for: three ship parts on Zibbo, then five Star Lantern shards on Frozzle.
// On Frozzle, anyone who sees you reach for a shard stops you (the "seen" message).
const PARTS = {
  engine:  { planet: 0, name: 'Star engine',  x: 1630, y: 245 },
  crystal: { planet: 0, name: 'Warp crystal', x: 2900, y: 700 },
  chip:    { planet: 0, name: 'Nav chip' },   // inside the Comet Carp: you catch it by fishing at night
  market:  { planet: 1, name: 'Market shard', x: 1700, y: 1135,
    seen: 'The stall keeper saw you reaching and snatched the shard back!' },
  pocket:  { planet: 1, name: 'Grumm\'s shard', walker: true,
    seen: 'Captain Grumm spun around and caught you reaching!' },
  night:   { planet: 1, name: 'Moon shard', x: 2770, y: 420, night: true,
    seen: 'Someone in the Glowshroom Ring saw you! The shard stays put.' },
  vault:   { planet: 1, name: 'Vault shard', x: 1700, y: 310,
    seen: 'The vault guards saw you reaching! The shard stays put.' },
  lava:    { planet: 1, name: 'Fire shard', x: 330, y: 640,
    seen: 'The Fire Fields guard saw you reaching! The shard stays put.' },
};
const partsOn = n => Object.keys(PARTS).filter(k => PARTS[k].planet === n);

const PLANETS = [
  // ---------------- Zibbo: the crash planet, gentle guards ----------------
  {
    id: 0, name: 'Zibbo', seed: 7,
    spawn: { x: 470, y: 1880 },
    // regions, drawn as ground patches; also used for labels
    zones: [
      { name: 'Crash Site',    x: 160,  y: 1720, w: 620, h: 560, ground: '#4fae7c' },
      { name: 'Friend Hollow', x: 300,  y: 880,  w: 620, h: 460, ground: '#5bbf8a' },
      { name: 'Picnic Meadow', x: 950,  y: 1420, w: 900, h: 760, ground: '#8fd17a' },
      { name: 'Zib Village',   x: 1080, y: 120,  w: 920, h: 720, ground: '#f0d7ae', ly: 810 },
      { name: 'Crystal Caves', x: 2290, y: 60,   w: 860, h: 1250, ground: '#3b3566', rocky: true },
    ],
    rocky: { x: 2290, y: 0, w: 910, h: 1330 },      // only rocks grow here, no trees
    // the goo river and its moat wrap around the caves: you need the jet pack to cross
    river: [{ x: 2150, y: 0, w: 120, h: 1420 }, { x: 2270, y: 1330, w: 930, h: 90 }],
    riverNeeds: 'jet',
    riverHint: 'The pink goo is too sticky to walk through. Zip sells a jet pack that flies right over it.',
    lake: { x: 2580, y: 1860, rx: 420, ry: 290, name: 'Glow Lake' },
    dock: { x: 2120, y: 1835, w: 150, h: 46 },
    fishSpot: { x: 2245, y: 1858, bob: 60 },
    pads: [[2760, 1720], [2880, 1960], [2470, 2020], [2650, 1660]],
    // tall glow-grass: sneak in it and nothing can see you
    grass: [
      { x: 880, y: 1480, w: 130, h: 220 }, { x: 1760, y: 1780, w: 170, h: 170 },
      { x: 1180, y: 2140, w: 280, h: 110 }, { x: 1120, y: 700, w: 150, h: 170 },
      { x: 1930, y: 300, w: 140, h: 220 }, { x: 1470, y: 1240, w: 220, h: 120 },
      { x: 2330, y: 1450, w: 180, h: 100 }, { x: 2900, y: 1150, w: 160, h: 120 },
    ],
    // buildings: rectangles you cannot walk through
    houses: [
      { kind: 'shop',  x: 400,  y: 960,  w: 190, h: 130, color: '#ff8f6b', label: 'Zip\'s Gadgets' },
      { kind: 'shop',  x: 660,  y: 1030, w: 170, h: 120, color: '#ffd166', label: 'Glorp\'s Snack Shack' },
      { kind: 'dome',  x: 1160, y: 300,  w: 130, h: 110, color: '#b6a3ff' },
      { kind: 'dome',  x: 1300, y: 180,  w: 120, h: 100, color: '#7fd6ff' },
      { kind: 'dome',  x: 1840, y: 170,  w: 130, h: 110, color: '#ff9ec7' },
      { kind: 'dome',  x: 1860, y: 620,  w: 120, h: 100, color: '#b6a3ff' },
      { kind: 'dome',  x: 1150, y: 560,  w: 120, h: 100, color: '#ffc47a' },
    ],
    // a fence with a gap (the gate) at the bottom middle
    garden: { x: 1480, y: 150, w: 300, h: 210, gate: 70, label: 'Mayor\'s garden' },
    ship: { x: 330, y: 1960, r: 78 },
    friends: [
      { id: 'zip',   name: 'Zip',   x: 495, y: 1125 },   // three-eyed space otter, sells gadgets
      { id: 'glorp', name: 'Glorp', x: 745, y: 1185 },   // wobbly jelly, buys snacks
      { id: 'mossa', name: 'Mossa', x: 600, y: 1830 },   // old snail, gives advice
      { id: 'tik',   name: 'Tik',   x: 470, y: 2060 },   // repair robot at your ship
    ],
    // picnic blankets; each has two snack spots and an alien camper
    picnics: [
      { x: 1120, y: 1620, menu: ['berry', 'pie'] },
      { x: 1400, y: 1540, menu: ['pie', 'taco'] },
      { x: 1640, y: 1660, menu: ['taco', 'jelly'] },
      { x: 1260, y: 1880, menu: ['berry', 'taco'] },
      { x: 1560, y: 1960, menu: ['jelly', 'pie'] },
      { x: 1060, y: 2020, menu: ['berry', 'berry'] },
    ],
    // market stalls: fancier snacks, more watchers
    stalls: [
      { x: 1420, y: 560, menu: ['cake', 'noodle'], color: '#ff7b5c' },
      { x: 1600, y: 600, menu: ['noodle', 'jelly'], color: '#7b4dff', keeper: '#ffd166' },
      { x: 1780, y: 560, menu: ['cake', 'taco'],   color: '#2fb5a3' },
    ],
    crystals: [
      { x: 2480, y: 300 }, { x: 2820, y: 420 }, { x: 2650, y: 960 },
      { x: 2980, y: 1060 }, { x: 2440, y: 1120 }, { x: 3020, y: 230 },
    ],
    mine: 'crystal',
    // Zap-bot patrol routes (they hover, so they float over trees). seek: sees through disguises
    bots: [
      { r: [[1020, 1520], [1720, 1520], [1720, 2080], [1020, 2080]] },
      { r: [[1360, 1460], [1360, 2120]] },
      { r: [[1340, 520], [1880, 520], [1880, 760], [1340, 760]] },
      { r: [[1450, 120], [1810, 120], [1810, 400], [1450, 400]] },
      { r: [[1810, 400], [1450, 400], [1450, 120], [1810, 120]] },
      { r: [[2560, 560], [3080, 560], [3080, 880], [2560, 880]] },
    ],
    // aliens walking around (they shout if they see a bear)
    walkers: [
      { r: [[1250, 460], [1700, 460]], color: '#a6e86a', eyes: 2 },
      { r: [[1510, 820], [1510, 440], [1980, 440]], color: '#ffd166', eyes: 3 },
    ],
    // dirt paths between places (drawn only)
    paths: [
      [[470, 1880], [520, 1500], [560, 1200]],
      [[600, 1300], [900, 1500], [1300, 1720]],
      [[560, 1200], [900, 900], [1150, 820], [1500, 700]],
      [[1650, 1900], [1950, 1870], [2150, 1858]],
      [[1850, 700], [2080, 700], [2150, 720]],
    ],
    pave: [[1400, 470, 120], [1700, 470, 110], [1560, 760, 90]],
    glints: [{ x: 2320, y: 100, w: 820, h: 1180, n: 40, seed: 5 }],
    cosy: [[230, 1770], [720, 2220], [740, 1760], [340, 1300], [880, 960], [330, 920]],
    alienColors: ['#b6a3ff', '#ffd166', '#7fd6ff', '#ff9ec7', '#a6e86a', '#ffb07a'],
    // how sharp the guards are
    diff: {
      see: 180, seeNight: 125, cone: 0.62, chaseSee: 280,      // Zap-bot eyesight
      patrol: 62, back: 90, chase: 168, chaseNight: 158, lose: 2.5,  // Zap-bot speeds; seconds to give up
      alien: 115, alienCone: 0.8, witness: 190, walk: 40,       // alien eyesight and walking speed
      sleep: true, guards: false, stealthParts: false,           // picnickers nap at night; no helmets
    },
    look: {
      void: '#2f7f73', ground: ['#3e9e8f', '#46ab9b', '#378f82', '#ffd6f0'],
      caps: ['#ff7b5c', '#ffb0d0', '#b49bff', '#ffc65c', '#ff8fa3'],
      path: ['#d9b486', '#ecd2a4'], pave: '#e6c898', glint: '#4a4380',
      river: ['#c93a8a', '#e0479e', '#ff8cc6'], riverGlow: 'rgba(255,90,170,.3)',
      shore: '#e6d3a3', lake: ['#2b74c9', '#3fc3d8'], lakeGlow: 'rgba(70,200,230,.3)', pad: ['#9be37a', '#fff4a8'],
      grass: ['#2f8a6e', '#5fd39b', '#c9ff9e'],
      rock: ['#9c93b8', '#c3bbd9'], caveRock: ['#58508f', '#7a71b8', '#6ff5e8'],
      fence: ['#b98a5e', '#e0b07e'], bed: '#7fcf6a', flowers: ['#ffe36b', '#ff8fa3', '#b49bff'],
      blanket: ['#ff7b5c', '#fff6ec'], crystal: ['#46d7cf', '#6ff5e8', '#a8fff6'], crystalGlow: 'rgba(111,245,232,.55)',
      alienCone: 'rgba(255,255,255,.12)', label: 'rgba(18,63,62,.45)',
    },
  },

  // ---------------- Frozzle: the icy planet, tougher guards ----------------
  {
    id: 1, name: 'Frozzle', seed: 11,
    spawn: { x: 2740, y: 2000 },
    zones: [
      { name: 'Landing Pad',     x: 2540, y: 1780, w: 600, h: 560, ground: '#d7ebf3' },
      { name: 'Glim Camp',       x: 2340, y: 1060, w: 780, h: 600, ground: '#e3eef7' },
      { name: 'Frost Market',    x: 1240, y: 880,  w: 920, h: 640, ground: '#ebe4f7', ly: 1505 },
      { name: 'Icicle Camp',     x: 1140, y: 1680, w: 1160, h: 620, ground: '#d0e7f1' },
      { name: 'Blorb\'s Fort',   x: 1240, y: 70,   w: 920, h: 640, ground: '#c9d3ec' },
      { name: 'Fire Fields',     x: 50,   y: 50,   w: 870, h: 1270, ground: '#5e3d3a', rocky: true, ink: 'rgba(255,220,200,.5)' },
      { name: 'Glowshroom Ring', x: 2420, y: 90,   w: 700, h: 640, ground: '#33406f', ink: 'rgba(220,230,255,.5)' },
    ],
    rocky: { x: 0, y: 0, w: 930, h: 1330 },
    // the lava river and its moat wrap around the Fire Fields: you need the heat shield to cross
    river: [{ x: 930, y: 0, w: 120, h: 1420 }, { x: 0, y: 1330, w: 930, h: 90 }],
    riverNeeds: 'shield',
    riverHint: 'Too hot! Even a jet pack would melt over lava. Bix sells a heat shield.',
    lake: { x: 520, y: 1890, rx: 380, ry: 260, name: 'Fizz Lake' },
    dock: { x: 800, y: 1867, w: 150, h: 46 },
    fishSpot: { x: 830, y: 1890, bob: -60 },
    pads: [[400, 1780], [300, 1980], [640, 2060], [560, 1720]],
    // frost ferns: they hide you just like glow-grass
    grass: [
      { x: 1150, y: 1540, w: 150, h: 110 }, { x: 2170, y: 1880, w: 110, h: 200 },
      { x: 1530, y: 1950, w: 150, h: 80 },  { x: 2180, y: 1000, w: 120, h: 170 },
      { x: 1380, y: 600, w: 130, h: 110 },  { x: 2560, y: 760, w: 170, h: 110 },
      { x: 380, y: 940, w: 170, h: 110 },   { x: 1980, y: 600, w: 120, h: 90 },
    ],
    houses: [
      { kind: 'shop', x: 2420, y: 1140, w: 190, h: 130, color: '#5bb8e8', label: 'Bix\'s Gizmos' },
      { kind: 'shop', x: 2760, y: 1170, w: 170, h: 120, color: '#c98b4a', label: 'Pobble\'s Cocoa' },
      { kind: 'dome', x: 1290, y: 200, w: 130, h: 110, color: '#e8f4ff' },
      { kind: 'dome', x: 1300, y: 470, w: 120, h: 100, color: '#cfe3ff' },
      { kind: 'dome', x: 1960, y: 190, w: 130, h: 110, color: '#e8f4ff' },
      { kind: 'dome', x: 1980, y: 470, w: 120, h: 100, color: '#d9d0ff' },
    ],
    garden: { x: 1530, y: 200, w: 340, h: 240, gate: 80, label: 'Boss Blorb\'s vault' },
    ship: { x: 2880, y: 2080, r: 78 },
    friends: [
      { id: 'nimbo',  name: 'Nimbo',  x: 2700, y: 1520 },  // cloud-whale who looks after the Star Lantern
      { id: 'bix',    name: 'Bix',    x: 2515, y: 1305 },  // frost beetle, sells gizmos
      { id: 'pobble', name: 'Pobble', x: 2845, y: 1320 },  // fluffy snow-mite, buys snacks
    ],
    lantern: { x: 2800, y: 1500 },
    picnics: [
      { x: 1300, y: 1840, menu: ['fizz', 'pepper'] },
      { x: 1620, y: 1790, menu: ['pepper', 'bun'] },
      { x: 1960, y: 1840, menu: ['fizz', 'bun'] },
      { x: 1380, y: 2120, menu: ['fizz', 'fizz'] },
      { x: 1760, y: 2100, menu: ['bun', 'pepper'] },
      { x: 2080, y: 2160, menu: ['pepper', 'fizz'] },
      { x: 2590, y: 300,  menu: ['bun', 'melon'] },     // night owls in the Glowshroom Ring
      { x: 2950, y: 530,  menu: ['pepper', 'melon'] },
    ],
    stalls: [
      { x: 1450, y: 1080, menu: ['bun', 'melon'],       color: '#5bb8e8' },
      { x: 1700, y: 1050, menu: ['pudding', 'melon'],   color: '#8e7cc3', keeper: '#ffd166' },
      { x: 1950, y: 1080, menu: ['pudding', 'bun'],     color: '#ff7b5c' },
      { x: 1500, y: 1340, menu: ['pepper', 'melon'],    color: '#2fb5a3' },
      { x: 1900, y: 1340, menu: ['pudding', 'pepper'],  color: '#ffd166', keeper: '#7fd6ff' },
    ],
    crystals: [
      { x: 260, y: 300 }, { x: 640, y: 260 }, { x: 520, y: 820 },
      { x: 200, y: 1080 }, { x: 760, y: 1120 }, { x: 780, y: 560 },
    ],
    mine: 'ember',
    bots: [
      { r: [[1190, 1730], [2250, 1730], [2250, 2250], [1190, 2250]] },          // Icicle Camp
      { r: [[1800, 1700], [1800, 2270]] },
      { r: [[2250, 1990], [1190, 1990]], seek: true },
      { r: [[1290, 940], [2110, 940], [2110, 1470], [1290, 1470]] },            // Frost Market
      { r: [[1290, 1210], [2110, 1210]] },
      { r: [[1500, 170], [1900, 170], [1900, 470], [1500, 470]], seek: true },  // the vault
      { r: [[1900, 470], [1500, 470], [1500, 170], [1900, 170]], seek: true },
      { r: [[150, 500], [720, 500], [720, 860], [150, 860]], seek: true },      // Fire Fields
      { r: [[2500, 180], [3060, 180], [3060, 660], [2500, 660]], seek: true },  // Glowshroom Ring
      { r: [[3060, 660], [2500, 660], [2500, 180], [3060, 180]] },
    ],
    walkers: [
      { r: [[1250, 1560], [2200, 1560], [2200, 760], [1240, 760]], color: '#ff9ec7', eyes: 3, big: true, carries: 'pocket' },  // Captain Grumm
      { r: [[1330, 1210], [2070, 1210]], color: '#a6e86a', eyes: 2 },
      { r: [[1450, 640], [1950, 640]], color: '#7fd6ff', eyes: 2 },
    ],
    paths: [
      [[2740, 2000], [2700, 1800], [2690, 1600]],
      [[2420, 1420], [2250, 1330], [2100, 1250]],
      [[1700, 1500], [1700, 1700]],
      [[1700, 900], [1700, 680], [1700, 460]],
      [[2600, 1100], [2620, 900], [2700, 680]],
      [[1250, 1300], [1100, 1550], [1000, 1800], [940, 1890]],
    ],
    pave: [[1700, 1220, 230], [1700, 560, 140]],
    glints: [{ x: 70, y: 70, w: 800, h: 1200, n: 36, seed: 5 }],
    cosy: [[2600, 1870], [3060, 1880], [2400, 1620], [3070, 1120], [3060, 2280]],
    // a small ring of glowing mushrooms around the Moon shard
    shrooms: Array.from({ length: 10 }, (_, i) => [2770 + Math.cos(i * 0.628) * 110, 420 + Math.sin(i * 0.628) * 70, i % 2 ? '#7ff5ff' : '#ff9ef0']),
    alienColors: ['#ff9ec7', '#7fd6ff', '#ffb07a', '#b6a3ff', '#a6e86a', '#ffd166', '#7fd6ff', '#ff9ec7'],
    diff: {
      see: 215, seeNight: 150, cone: 0.72, chaseSee: 300,
      patrol: 78, back: 110, chase: 192, chaseNight: 180, lose: 3.5,   // faster than a walking bear!
      alien: 145, alienCone: 0.95, witness: 230, walk: 50,
      sleep: false, guards: true, stealthParts: true,                   // aliens never sleep and wear helmets
    },
    look: {
      void: '#6f9fb8', ground: ['#a9cfe0', '#b7d9e8', '#9cc4d6', '#ffffff'],
      caps: ['#6fa8dc', '#8e7cc3', '#4a90c2', '#a1c4e8', '#7b68b5'],
      path: ['#c4dbe8', '#eef6fb'], pave: '#f4f8fc', glint: '#734a40',
      river: ['#b8320c', '#f26b1d', '#ffd23f'], riverGlow: 'rgba(255,140,40,.45)',
      shore: '#eef6fa', lake: ['#6d4bd8', '#b28cff'], lakeGlow: 'rgba(180,140,255,.3)', pad: ['#f4fbff', '#bfe8ff'],
      grass: ['#4f86a8', '#bfe8ff', '#ffffff'],
      rock: ['#8fa3bf', '#c3d3e6'], caveRock: ['#4a3030', '#6a4038', '#ff9a3d'],
      fence: ['#6b7a99', '#9aa8c8'], bed: '#b8c6e0', flowers: [],
      blanket: ['#5b8fd6', '#eef6fb'], crystal: ['#ff7a3d', '#ffb347', '#ffe08a'], crystalGlow: 'rgba(255,160,60,.55)',
      alienCone: 'rgba(60,50,140,.14)', label: 'rgba(30,50,100,.42)',
    },
  },

  // ---------------- Klank: the robot planet where Zap-bots are built. The hardest of all ----------------
  // No shards or parts to find here: break into the Bolt Works, hack the Overbot's core, then get back
  // to your ship before the lockdown catches you (see 10-klank.js). Lasers blink on and off, cameras
  // sweep back and forth, and the bots hear you walking.
  {
    id: 2, name: 'Klank', seed: 23,
    spawn: { x: 560, y: 1990 },
    zones: [
      { name: 'Landing Pad',     x: 120,  y: 1800, w: 640, h: 520, ground: '#6b7088' },
      { name: 'Sprocket\'s Den', x: 120,  y: 1160, w: 640, h: 540, ground: '#737a92' },
      { name: 'Snack Depot',     x: 140,  y: 120,  w: 900, h: 880, ground: '#626882' },
      { name: 'Bolt Works',      x: 1200, y: 60,   w: 960, h: 820, ground: '#3f4358', ink: 'rgba(255,220,120,.5)', ly: 860 },
      { name: 'Assembly Yard',   x: 1150, y: 1060, w: 1000, h: 740, ground: '#585d74', ly: 1780 },
      { name: 'Scrap Heaps',     x: 2420, y: 60,   w: 750, h: 1250, ground: '#4a4038', rocky: true, ink: 'rgba(255,220,180,.5)' },
      { name: 'Rust Ruins',      x: 2330, y: 1520, w: 820, h: 800, ground: '#6e5f5a' },
    ],
    rocky: { x: 2400, y: 0, w: 800, h: 1330 },
    // a river of sparky sludge wraps around the Scrap Heaps: hover boots float over it
    river: [{ x: 2280, y: 0, w: 120, h: 1420 }, { x: 2400, y: 1330, w: 800, h: 90 }],
    riverNeeds: 'boots',
    riverHint: 'That sparky sludge would glue your paws down! Hover boots from Zip float right over it.',
    lake: { x: 1650, y: 2060, rx: 350, ry: 210, name: 'Coolant Lake' },
    dock: { x: 1190, y: 2040, w: 150, h: 46 },
    fishSpot: { x: 1320, y: 2063, bob: 60 },
    pads: [[1800, 1940], [1950, 2120], [1520, 2180], [1700, 1900]],
    // cable tangles: they hide you like glow-grass. Fewer of them here
    grass: [
      { x: 820, y: 1020, w: 140, h: 110 }, { x: 1020, y: 1250, w: 110, h: 150 },
      { x: 1250, y: 620, w: 120, h: 90 },  { x: 1990, y: 640, w: 120, h: 90 },
      { x: 1980, y: 1560, w: 140, h: 100 }, { x: 880, y: 1700, w: 120, h: 130 },
      { x: 2600, y: 1700, w: 140, h: 110 },
    ],
    houses: [
      { kind: 'shop', x: 300,  y: 1250, w: 210, h: 130, color: '#ffd34a', label: 'Sprocket\'s Swaps' },
      { kind: 'dome', x: 1240, y: 130,  w: 130, h: 110, color: '#7d8aa0' },
      { kind: 'dome', x: 1990, y: 130,  w: 130, h: 110, color: '#7d8aa0' },
      { kind: 'dome', x: 2480, y: 1680, w: 130, h: 110, color: '#b8755a' },
      { kind: 'dome', x: 2900, y: 2060, w: 120, h: 100, color: '#b8755a' },
      { kind: 'dome', x: 260,  y: 250,  w: 120, h: 100, color: '#9aa8c8' },
    ],
    // the Core: the Overbot's room, walled in, with one gate at the bottom
    garden: { x: 1450, y: 200, w: 460, h: 300, gate: 90, label: 'The Core' },
    core: { x: 1680, y: 290, console: { x: 1680, y: 365 } },
    // the Bolt Works wall: solid, with a laser door on each side of the bottom
    walls: [
      { x: 1180, y: 0, w: 18, h: 902 }, { x: 2164, y: 0, w: 18, h: 902 },
      { x: 1180, y: 884, w: 110, h: 18 }, { x: 1390, y: 884, w: 560, h: 18 }, { x: 2050, y: 884, w: 132, h: 18 },
    ],
    // laser beams: on for "on" seconds out of every "per", shifted by "ph". They zap you like a Zap-bot does
    lasers: [
      { x1: 1290, y1: 893, x2: 1390, y2: 893, per: 4.2, on: 2.5, ph: 0 },     // west door
      { x1: 1950, y1: 893, x2: 2050, y2: 893, per: 3.6, on: 2.2, ph: 1.3 },   // east door
      { x1: 1635, y1: 494, x2: 1725, y2: 494, per: 4.0, on: 2.5, ph: 2.1 },   // the Core's gate
      { x1: 1460, y1: 425, x2: 1900, y2: 425, per: 5.0, on: 2.2, ph: 0.7 },   // inside the Core
    ],
    // security cameras: a: where they point, swing: how far they sweep each way, per: seconds for a sweep
    cams: [
      { x: 1215, y: 560,  a: 0,            swing: 0.85, per: 7, ph: 0 },
      { x: 2148, y: 560,  a: Math.PI,      swing: 0.85, per: 8, ph: 2 },
      { x: 1442, y: 512,  a: 1.75,         swing: 0.6,  per: 6, ph: 1 },
      { x: 1890, y: 218,  a: 2.62,         swing: 0.55, per: 5, ph: 0.5 },
      { x: 1650, y: 1075, a: Math.PI / 2,  swing: 1.1,  per: 9, ph: 3 },
      { x: 1030, y: 560,  a: Math.PI,      swing: 0.9,  per: 8, ph: 4 },
    ],
    // conveyor belts in the Assembly Yard (just for looks)
    belts: [{ x: 1300, y: 1180, w: 700, h: 40 }, { x: 1300, y: 1660, w: 700, h: 40 }],
    ship: { x: 330, y: 2100, r: 78 },
    friends: [
      { id: 'sprocket', name: 'Sprocket', x: 430, y: 1420 },   // a little cleaning robot who ran away from the Bolt Works
    ],
    picnics: [
      { x: 330,  y: 520, menu: ['nutbar', 'soda'] },
      { x: 760,  y: 380, menu: ['soda', 'gearpie'] },
      { x: 420,  y: 800, menu: ['nutbar', 'nutbar'] },
      { x: 860,  y: 760, menu: ['gearpie', 'nutbar'] },
      { x: 2780, y: 1900, menu: ['soda', 'gearpie'] },
    ],
    stalls: [
      { x: 1450, y: 1330, menu: ['gearpie', 'soda'],   color: '#ffd34a' },
      { x: 1880, y: 1330, menu: ['nutbar', 'gearpie'], color: '#ff5c5c', keeper: '#7fd6ff' },
    ],
    crystals: [
      { x: 2520, y: 260 }, { x: 2900, y: 380 }, { x: 2680, y: 760 },
      { x: 3040, y: 980 }, { x: 2540, y: 1120 }, { x: 3060, y: 200 },
    ],
    mine: 'bolt',
    bots: [
      { r: [[220, 200], [1000, 200], [1000, 920], [220, 920]] },                    // Snack Depot
      { r: [[600, 180], [600, 960]], seek: true },
      { r: [[1180, 1080], [2120, 1080], [2120, 1800], [1180, 1800]] },              // Assembly Yard
      { r: [[2120, 1460], [1180, 1460]], seek: true },
      { r: [[1650, 1110], [1650, 1780]] },
      { r: [[1400, 150], [1960, 150], [1960, 590], [1400, 590]], seek: true },      // around the Core
      { r: [[1960, 590], [1400, 590], [1400, 150], [1960, 150]], seek: true },
      { r: [[1240, 760], [2120, 760]] },
      { r: [[1500, 250], [1860, 250], [1860, 390], [1500, 390]], seek: true },      // inside the Core
      { r: [[2480, 300], [3100, 300], [3100, 1200], [2480, 1200]], seek: true },    // Scrap Heaps
      { r: [[2360, 1580], [3120, 1580], [3120, 2280], [2360, 2280]] },              // Rust Ruins
    ],
    walkers: [
      { r: [[1180, 990], [2170, 990]], color: '#9aa8c8', eyes: 1, big: true },      // marches past the Bolt Works doors
      { r: [[200, 600], [1000, 600]], color: '#ffd34a', eyes: 2 },
    ],
    paths: [
      [[560, 1990], [520, 1700], [460, 1470]],
      [[600, 1420], [900, 1360], [1180, 1300]],
      [[1340, 1080], [1340, 900]], [[2000, 1080], [2000, 900]],
      [[440, 1180], [500, 980]],
      [[1680, 520], [1680, 880]],
    ],
    pave: [[1680, 690, 170], [1650, 1450, 200]],
    glints: [{ x: 2440, y: 80, w: 720, h: 1220, n: 40, seed: 9 }],
    cosy: [[180, 1860], [720, 2260], [700, 1780]],
    alienColors: ['#9aa8c8', '#ffd34a', '#7fd6ff', '#ff9ec7', '#a6e86a'],
    diff: {
      see: 240, seeNight: 170, cone: 0.8, chaseSee: 320,
      patrol: 86, back: 120, chase: 200, chaseNight: 190, lose: 4,     // faster again, and slower to give up
      alien: 160, alienCone: 1.0, witness: 250, walk: 55,
      sleep: false, guards: true, stealthParts: true,
      hear: 125,                                   // a bot this close hears you walk (sneak to stay quiet)
      cam: 260, camCone: 0.42,                     // security cameras: how far and how wide they see
    },
    look: {
      void: '#2b2d3a', ground: ['#5b5f73', '#666b80', '#4f5366', '#ffd34a'],
      caps: ['#9aa8c8', '#ffd34a', '#7fd6ff', '#ff8f6b', '#b49bff'], tree: 'gear',
      path: ['#3f4358', '#8b91a8'], pave: '#8b91a8', glint: '#6b5a48',
      river: ['#3a1f6e', '#6a3fd0', '#d2b8ff'], riverGlow: 'rgba(180,120,255,.45)',
      shore: '#9aa1b8', lake: ['#127a86', '#4fe0d0'], lakeGlow: 'rgba(80,230,210,.3)', pad: ['#c9ced8', '#ffd34a'],
      grass: ['#2a2d3d', '#5b6a8a', '#ffd34a'],
      rock: ['#7d8aa0', '#b0bccc'], caveRock: ['#4a4038', '#6b5a48', '#ffb347'],
      fence: ['#4b5068', '#ff5c5c'], fenceInk: '#ffd34a', bed: '#2a2d3d', flowers: [],
      blanket: ['#ffd34a', '#3a3d4f'], crystal: ['#c9a227', '#ffd34a', '#fff1a8'], crystalGlow: 'rgba(255,211,74,.55)',
      alienCone: 'rgba(30,30,60,.16)', label: 'rgba(255,255,255,.35)',
    },
  },

  // ---------------- Bimble: a peaceful meadow planet. No Zap-bots and no aliens at all ----------------
  // Friendly animals each teach you a trick, then set you a challenge (see 10-bimble.js). The places
  // below are where those challenges happen: Hoot's Field, the Duckling Nursery, the Sprinkler Garden,
  // the Lily Pond and the Bunny Hills.
  {
    id: 3, name: 'Bimble', seed: 31,
    spawn: { x: 1600, y: 2000 },
    zones: [
      { name: 'Landing Meadow',   x: 1250, y: 1700, w: 780,  h: 640,  ground: '#b8e8a6' },
      { name: 'Hoot\'s Field',    x: 130,  y: 1180, w: 1000, h: 1120, ground: '#d3eb9e' },
      { name: 'Duckling Nursery', x: 40,   y: 40,   w: 1150, h: 1040,  ground: '#a9dfb0' },
      { name: 'Sprinkler Garden', x: 1300, y: 80,   w: 660,  h: 920,  ground: '#c2ead0' },
      { name: 'Bunny Hills',      x: 2150, y: 100,  w: 960,  h: 1350, ground: '#b0e098' },
      { name: 'Lily Pond',        x: 2080, y: 1500, w: 1040, h: 830,  ground: '#bde8b0', ly: 2300 },
    ],
    rocky: { x: 0, y: 0, w: 0, h: 0 },
    // a shallow brook: you just paddle across it
    river: [{ x: 2000, y: 0, w: 70, h: 1460 }],
    riverNeeds: '',
    lake: { x: 2640, y: 1880, rx: 380, ry: 250, name: '' },
    dock: { x: 2190, y: 1857, w: 150, h: 46 },
    fishSpot: { x: 2315, y: 1880, bob: 60 },
    pads: [[2760, 1760], [2880, 1990], [2500, 2020], [2700, 1700], [2950, 1830]],
    // tall flower-grass: sneak in it and nobody can see you (handy in Hoot's statue game)
    grass: [
      { x: 260, y: 1960, w: 160, h: 110 }, { x: 760, y: 1880, w: 170, h: 110 }, { x: 470, y: 1690, w: 170, h: 110 },
      { x: 820, y: 1520, w: 150, h: 100 }, { x: 290, y: 1460, w: 140, h: 110 }, { x: 1860, y: 2190, w: 120, h: 90 },
    ],
    houses: [
      // the Duckling Nursery's hedges make a zig-zag path, so you have to pass every sleeping duckling
      { kind: 'hedge', x: 30, y: 1040, w: 1000, h: 40 },
      { kind: 'hedge', x: 300, y: 730, w: 890, h: 40 },
      { kind: 'hedge', x: 30, y: 450, w: 960, h: 40 },
      ...[60, 160, 260, 360, 460, 560, 660].map(y => ({ kind: 'hedge', x: 1150, y, w: 40, h: 100 })),
      { kind: 'dome', x: 150,  y: 130,  w: 110, h: 90,  color: '#c9e8a0' },   // Tortle's house, at the far end of the nursery
      { kind: 'dome', x: 1290, y: 1740, w: 110, h: 90,  color: '#ffd6a5' },   // Bumble's hive
      { kind: 'dome', x: 2190, y: 1190, w: 110, h: 90,  color: '#ffe5ec' },   // Pip's burrow
      { kind: 'dome', x: 2920, y: 2180, w: 120, h: 100, color: '#cfe8ff' },   // Waddles' igloo
    ],
    // Splash's Sprinkler Garden: the gate is at the bottom, the golden bell at the top
    garden: { x: 1360, y: 140, w: 540, h: 720, gate: 110, label: '' },
    ship: { x: 1430, y: 2140, r: 78 },
    friends: [
      { id: 'bumble',  name: 'Bumble',  x: 1800, y: 1990 },   // a fuzzy bee who welcomes you and keeps the badge board
      { id: 'hoot',    name: 'Hoot',    x: 630,  y: 1300 },   // an owl who loves playing statues
      { id: 'tortle',  name: 'Tortle',  x: 1240, y: 900 },    // an old tortoise who looks after the ducklings
      { id: 'splash',  name: 'Splash',  x: 1780, y: 950 },    // a frog with a garden full of sprinklers
      { id: 'waddles', name: 'Waddles', x: 2140, y: 1990 },   // a penguin who fishes from the dock
      { id: 'pip',     name: 'Pip',     x: 2320, y: 1380 },   // the fastest bunny on Bimble
    ],
    picnics: [], stalls: [], crystals: [], bots: [], walkers: [],
    // the challenges: where each one starts, Hoot's start line, the ducklings (and Dot's basket at the end),
    // the sprinkler rows (on for "on" seconds of every "per", shifted by "ph"), the bell, and Pip's hoops
    starts: { hoot: { x: 630, y: 2240 }, tortle: { x: 1100, y: 960 }, splash: { x: 1630, y: 925 }, pip: { x: 2400, y: 1395 } },
    startLine: { x0: 200, x1: 1060, y: 2200 },
    ducklings: [[820, 905], [460, 905], [260, 610], [620, 610], [930, 610], [930, 330], [760, 170], [560, 330]],
    basket: { x: 320, y: 265 },
    sign: { x: 1215, y: 1010 },
    sprinklers: [
      { x0: 1370, x1: 1890, y: 770, per: 3.4, on: 1.7, ph: 0 },
      { x0: 1370, x1: 1630, y: 660, per: 3.0, on: 1.6, ph: 0.8 }, { x0: 1630, x1: 1890, y: 660, per: 3.0, on: 1.6, ph: 2.3 },
      { x0: 1370, x1: 1890, y: 550, per: 4.0, on: 2.0, ph: 1.5 },
      { x0: 1370, x1: 1630, y: 440, per: 3.6, on: 1.8, ph: 2.6 }, { x0: 1630, x1: 1890, y: 440, per: 3.6, on: 1.8, ph: 0.8 },
      { x0: 1370, x1: 1890, y: 330, per: 3.2, on: 1.5, ph: 0.4 },
    ],
    bell: { x: 1630, y: 225 },
    hoops: [[2600, 1250], [2900, 1180], [3020, 960], [2720, 720], [3000, 420], [2640, 250], [2300, 420], [2520, 820], [2420, 1290]],
    board: { x: 1690, y: 1840 },
    paths: [
      [[1600, 2000], [1800, 1990]],
      [[1560, 1960], [1300, 1850], [1140, 1720]],
      [[1640, 1720], [1640, 1300], [1630, 960]],
      [[1600, 1700], [1250, 1300], [1110, 1100], [1110, 980]],
      [[1880, 1940], [2100, 1900], [2190, 1880]],
      [[1760, 1720], [2050, 1520], [2320, 1430]],
    ],
    pave: [[1630, 960, 70], [2390, 1400, 80]],
    glints: [{ x: 2180, y: 130, w: 900, h: 1250, n: 16, seed: 4 }],
    cosy: [[1290, 2290], [1990, 2290], [1990, 1730]],
    alienColors: [],
    diff: {   // nobody here is guarding anything; these only keep the shared code happy
      see: 180, seeNight: 125, cone: 0.62, chaseSee: 280, patrol: 62, back: 90, chase: 168, chaseNight: 158, lose: 2.5,
      alien: 115, alienCone: 0.8, witness: 190, walk: 40, sleep: true, guards: false, stealthParts: false,
    },
    look: {
      void: '#7cc49a', ground: ['#94d996', '#a3e2a2', '#86cc8b', '#fff3b0'],
      caps: ['#ffb7d5', '#ffd6e8', '#fff0f5', '#ffc4a3', '#e7c6ff'], tree: 'blossom',
      path: ['#e2c592', '#f6e6c4'], pave: '#f4e2bf', glint: '#bfeaa6',
      river: ['#5fb8e8', '#8fd3f5', '#e8f8ff'], riverGlow: 'rgba(140,210,255,.3)',
      shore: '#f3e3b5', lake: ['#4aa8de', '#8ee0f0'], lakeGlow: 'rgba(120,210,240,.3)', pad: ['#7ed37e', '#ffd6e8'],
      grass: ['#5fae6b', '#9be38f', '#ffe36b'],
      rock: ['#c9c3b0', '#e6e0cc'], caveRock: ['#c9c3b0', '#e6e0cc', '#ffffff'],
      fence: ['#c99a6b', '#f0c987'], bed: '#a8e0a3', flowers: ['#ffe36b', '#ff8fa3', '#b49bff', '#ffffff'],
      blanket: ['#ff8fa3', '#fff6ec'], crystal: ['#ffb7d5', '#ffd6e8', '#fff0f5'], crystalGlow: 'rgba(255,183,213,.5)',
      alienCone: 'rgba(255,255,255,.12)', label: 'rgba(40,90,60,.45)',
    },
  },
];

// the current planet's data, under the names the rest of the game uses
let P, ZONES, GOO, LAKE, DOCK, FISH_SPOT, GRASS, HOUSES, GARDEN, SHIP, FRIENDS,
  PICNICS, STALLS, CRYSTALS, BOT_ROUTES, WALKERS, PATHS, FENCE = [], WALLS = [];
function usePlanet(i) {
  P = PLANETS[i];
  ({ zones: ZONES, river: GOO, lake: LAKE, dock: DOCK, fishSpot: FISH_SPOT, grass: GRASS, houses: HOUSES,
    garden: GARDEN, ship: SHIP, friends: FRIENDS, picnics: PICNICS, stalls: STALLS, crystals: CRYSTALS,
    bots: BOT_ROUTES, walkers: WALKERS, paths: PATHS } = P);
  FENCE = fenceWalls();
  WALLS = P.walls || [];   // Klank's Bolt Works wall
}
// the garden or vault fence: walls with a gap (the gate) at the bottom middle
function fenceWalls() {
  const g = GARDEN, t = 10, half = (g.w - g.gate) / 2;
  return [
    { x: g.x, y: g.y, w: g.w, h: t }, { x: g.x, y: g.y, w: t, h: g.h }, { x: g.x + g.w - t, y: g.y, w: t, h: g.h },
    { x: g.x, y: g.y + g.h - t, w: half, h: t }, { x: g.x + g.w - half, y: g.y + g.h - t, w: half, h: t },
  ];
}
usePlanet(0);
