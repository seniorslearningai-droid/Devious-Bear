// World layout, snacks, gadgets and friends. All positions are in world units.
const W = 3200, H = 2400;
const DAY_LEN = 240;            // seconds for a full day and night
const SAVE_KEY = 'zibbo-bear-save-v1';

// things you can carry in your pouch, and what Glorp pays for them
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
};

// alien gadgets sold at Zip's shop
const GADGETS = [
  { id: 'disguise', name: 'Alien disguise', cost: 30,  key: 'Q',
    about: 'Goggles and wiggly antennae. Zap-bots and aliens think you are a local, unless they see you grab something.' },
  { id: 'pouch',    name: 'Big pouch',      cost: 40,  key: '',
    about: 'A stretchy space pouch. Carry 8 things instead of 3.' },
  { id: 'rod',      name: 'Plasma fishing rod', cost: 50, key: '',
    about: 'Fish from the dock at Glow Lake. Some fish only bite at night.' },
  { id: 'boots',    name: 'Hover boots',    cost: 60,  key: '',
    about: 'Float a little above the ground and move much faster.' },
  { id: 'magnet',   name: 'Snack magnet',   cost: 80,  key: '',
    about: 'Pull snacks to you from three times as far away.' },
  { id: 'cloak',    name: 'Cloak fur',      cost: 120, key: 'Space',
    about: 'Turn see-through for 6 seconds. Zap-bots lose track of you. Needs time to recharge.' },
  { id: 'jet',      name: 'Jet pack',       cost: 150, key: '',
    about: 'Fly over the pink goo river to reach the Crystal Caves.' },
];

const PARTS = {
  engine:  { name: 'Star engine',  where: 'the Mayor\'s garden in Zib Village' },
  crystal: { name: 'Warp crystal', where: 'the Crystal Caves, across the goo river' },
  chip:    { name: 'Nav chip',     where: 'the belly of the Comet Carp in Glow Lake' },
};

// regions, drawn as ground patches; also used for labels
const ZONES = [
  { name: 'Crash Site',    x: 160,  y: 1720, w: 620, h: 560, ground: '#4fae7c' },
  { name: 'Friend Hollow', x: 300,  y: 880,  w: 620, h: 460, ground: '#5bbf8a' },
  { name: 'Picnic Meadow', x: 950,  y: 1420, w: 900, h: 760, ground: '#8fd17a' },
  { name: 'Zib Village',   x: 1080, y: 120,  w: 920, h: 720, ground: '#f0d7ae', ly: 810 },
  { name: 'Crystal Caves', x: 2290, y: 60,   w: 860, h: 1250, ground: '#3b3566' },
];

// the goo river and its moat wrap around the caves: you need the jet pack to cross
const GOO = [{ x: 2150, y: 0, w: 120, h: 1420 }, { x: 2270, y: 1330, w: 930, h: 90 }];
// Glow Lake (an ellipse) and its dock
const LAKE = { x: 2580, y: 1860, rx: 420, ry: 290 };
const DOCK = { x: 2120, y: 1835, w: 150, h: 46 };
const FISH_SPOT = { x: 2245, y: 1858 };

// tall glow-grass: sneak in it and nothing can see you
const GRASS = [
  { x: 880, y: 1480, w: 130, h: 220 }, { x: 1760, y: 1780, w: 170, h: 170 },
  { x: 1180, y: 2140, w: 280, h: 110 }, { x: 1120, y: 700, w: 150, h: 170 },
  { x: 1930, y: 300, w: 140, h: 220 }, { x: 1470, y: 1240, w: 220, h: 120 },
  { x: 2330, y: 1450, w: 180, h: 100 }, { x: 2900, y: 1150, w: 160, h: 120 },
];

// buildings: rectangles you cannot walk through
const HOUSES = [
  { kind: 'shop',  x: 400,  y: 960,  w: 190, h: 130, color: '#ff8f6b', label: 'Zip\'s Gadgets' },
  { kind: 'shop',  x: 660,  y: 1030, w: 170, h: 120, color: '#ffd166', label: 'Glorp\'s Snack Shack' },
  { kind: 'dome',  x: 1160, y: 300,  w: 130, h: 110, color: '#b6a3ff' },
  { kind: 'dome',  x: 1300, y: 180,  w: 120, h: 100, color: '#7fd6ff' },
  { kind: 'dome',  x: 1840, y: 170,  w: 130, h: 110, color: '#ff9ec7' },
  { kind: 'dome',  x: 1860, y: 620,  w: 120, h: 100, color: '#b6a3ff' },
  { kind: 'dome',  x: 1150, y: 560,  w: 120, h: 100, color: '#ffc47a' },
];
// the Mayor's garden fence: walls with a gap (the gate) at the bottom middle
const GARDEN = { x: 1480, y: 150, w: 300, h: 210, gate: 70 };

const SHIP = { x: 330, y: 1960, r: 78 };

// friends you can talk to
const FRIENDS = [
  { id: 'zip',   name: 'Zip',   x: 495, y: 1125, about: 'A three-eyed space otter who sells gadgets' },
  { id: 'glorp', name: 'Glorp', x: 745, y: 1185, about: 'A wobbly jelly who buys snacks and fish' },
  { id: 'mossa', name: 'Mossa', x: 600, y: 1830, about: 'An old snail with a glowing mossy shell who gives advice' },
  { id: 'tik',   name: 'Tik',   x: 470, y: 2060, about: 'A little repair robot fixing your ship' },
];

// picnic blankets in the meadow; each has two snack spots and an alien camper
const PICNICS = [
  { x: 1120, y: 1620, menu: ['berry', 'pie'] },
  { x: 1400, y: 1540, menu: ['pie', 'taco'] },
  { x: 1640, y: 1660, menu: ['taco', 'jelly'] },
  { x: 1260, y: 1880, menu: ['berry', 'taco'] },
  { x: 1560, y: 1960, menu: ['jelly', 'pie'] },
  { x: 1060, y: 2020, menu: ['berry', 'berry'] },
];
// market stalls in the village: fancier snacks, more watchers
const STALLS = [
  { x: 1420, y: 560, menu: ['cake', 'noodle'], color: '#ff7b5c' },
  { x: 1600, y: 600, menu: ['noodle', 'jelly'], color: '#7b4dff' },
  { x: 1780, y: 560, menu: ['cake', 'taco'],   color: '#2fb5a3' },
];
// crystals to mine in the caves
const CRYSTALS = [
  { x: 2480, y: 300 }, { x: 2820, y: 420 }, { x: 2650, y: 960 },
  { x: 2980, y: 1060 }, { x: 2440, y: 1120 }, { x: 3020, y: 230 },
];
// where each ship part lies before you find it (the chip comes from fishing)
const PART_SPOTS = { engine: { x: 1630, y: 245 }, crystal: { x: 2900, y: 700 } };

// Zap-bot patrol routes (they hover, so they float over trees)
const BOT_ROUTES = [
  [[1020, 1520], [1720, 1520], [1720, 2080], [1020, 2080]],
  [[1360, 1460], [1360, 2120]],
  [[1340, 520], [1880, 520], [1880, 760], [1340, 760]],
  [[1450, 120], [1810, 120], [1810, 400], [1450, 400]],
  [[1810, 400], [1450, 400], [1450, 120], [1810, 120]],
  [[2560, 560], [3080, 560], [3080, 880], [2560, 880]],
];

// aliens walking around the village (they shout if they see a bear)
const WALKERS = [
  [[1250, 460], [1700, 460]],
  [[1510, 820], [1510, 440], [1980, 440]],
];
