// Game state, saving, decor and small helpers.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (a, b, c, d) => Math.hypot(a - c, b - d);
const inRect = (x, y, r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
const $ = id => document.getElementById(id);
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// what gets saved
const fresh = () => ({
  coins: 0, owned: {}, pouch: [],
  parts: { engine: 'lost', crystal: 'lost', chip: 'lost' },   // lost, found, fixed
  x: 470, y: 1880, time: 60, shipFixed: false, flewHome: 0, talked: {}, tut: null,
});
let S = fresh();

function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) S = Object.assign(fresh(), JSON.parse(raw));
    return !!raw;
  } catch (e) { return false; }
}
function save() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {}
}
window.claude?.hot?.snapshot?.(() => S);

// things that are not saved: they reset when the page loads
const R = {
  t: 0, dir: 1, walk: 0, moving: false, sneak: false, sneakToggle: false,
  disguise: false, disguiseBlownUntil: 0, cloakUntil: 0, cloakReady: 0,
  fishing: null, dialog: null, caughtFlash: 0, flying: 0, playing: false,
  bots: [], walkers: [], picnics: [], stalls: [], crystals: [], trees: [], rocks: [],
};
const capacity = () => S.owned.pouch ? 8 : 3;
const speedOf = () => (S.owned.boots ? 230 : 150) * (R.sneak ? 0.55 : 1);
const isNight = () => { const p = (S.time % DAY_LEN) / DAY_LEN; return p > 0.62 && p < 0.97; };
const cloaked = () => R.t < R.cloakUntil;
const disguised = () => R.disguise && S.owned.disguise && R.t >= R.disguiseBlownUntil;

// dirt paths between places (drawn only)
const PATHS = [
  [[470, 1880], [520, 1500], [560, 1200]],
  [[600, 1300], [900, 1500], [1300, 1720]],
  [[560, 1200], [900, 900], [1150, 820], [1500, 700]],
  [[1650, 1900], [1950, 1870], [2150, 1858]],
  [[1850, 700], [2080, 700], [2150, 720]],
];

function makeWorld() {
  seed = 7;
  R.trees = []; R.rocks = [];
  const blocked = (x, y, pad) =>
    ZONES.some(z => z.name !== 'Crystal Caves' && x > z.x - pad && x < z.x + z.w + pad && y > z.y - pad && y < z.y + z.h + pad) ||
    GOO.some(g => x > g.x - pad && x < g.x + g.w + pad && y > g.y - pad && y < g.y + g.h + pad) ||
    ((x - LAKE.x) / (LAKE.rx + pad)) ** 2 + ((y - LAKE.y) / (LAKE.ry + pad)) ** 2 < 1 ||
    PATHS.some(p => p.some((q, i) => i && segDist(x, y, p[i - 1], q) < pad + 20));
  // a ring of big trees around the edge of the map
  for (let x = 40; x < W; x += 90) { R.trees.push(tree(x, 40 + rnd() * 30, 1.2)); R.trees.push(tree(x, H - 40 - rnd() * 30, 1.2)); }
  for (let y = 130; y < H - 100; y += 90) { R.trees.push(tree(40 + rnd() * 30, y, 1.2)); R.trees.push(tree(W - 40 - rnd() * 30, y, 1.2)); }
  // scattered trees and rocks outside the busy places
  for (let i = 0; i < 900 && R.trees.length < 220; i++) {
    const x = 120 + rnd() * (W - 240), y = 120 + rnd() * (H - 240);
    const inCave = x > 2290 && y < 1330;
    if (inCave) { if (rnd() < 0.5 && !blocked(x, y, 30) && !near(x, y, 110)) R.rocks.push({ x, y, s: 0.7 + rnd() * 0.7, cave: true }); continue; }
    if (blocked(x, y, 40) || near(x, y, 90)) continue;
    if (rnd() < 0.8) R.trees.push(tree(x, y, 0.8 + rnd() * 0.6)); else R.rocks.push({ x, y, s: 0.6 + rnd() * 0.6 });
  }
  // a few cosy trees inside the crash site and friend hollow
  [[230, 1770], [720, 2220], [740, 1760], [340, 1300], [880, 960], [330, 920]].forEach(([x, y]) => R.trees.push(tree(x, y, 1)));
  R.trees.sort((a, b) => a.y - b.y);
}
function tree(x, y, s) {
  const caps = ['#ff7b5c', '#ffb0d0', '#b49bff', '#ffc65c', '#ff8fa3'];
  return { x, y, s, r: 30 * s, cap: caps[Math.floor(rnd() * caps.length)], spots: rnd() };
}
function segDist(x, y, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy;
  const t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / l, 0, 1);
  return dist(x, y, a[0] + t * dx, a[1] + t * dy);
}
// keep decor away from things you need to reach
function near(x, y, d) {
  return [...FRIENDS, ...PICNICS, ...STALLS, ...CRYSTALS, PART_SPOTS.crystal, SHIP].some(p => dist(x, y, p.x, p.y) < d) ||
    HOUSES.some(h => x > h.x - d && x < h.x + h.w + d && y > h.y - d && y < h.y + h.h + d) ||
    GRASS.some(g => x > g.x - 30 && x < g.x + g.w + 30 && y > g.y - 30 && y < g.y + g.h + 30);
}

function makeActors() {
  R.bots = BOT_ROUTES.map((route, i) => ({
    route, leg: 1, x: route[0][0], y: route[0][1], a: 0, mode: 'patrol',
    lastX: 0, lastY: 0, lost: 0, wait: 0, hx: route[0][0], hy: route[0][1], id: i,
  }));
  R.walkers = WALKERS.map((route, i) => ({ route, leg: 1, x: route[0][0], y: route[0][1], a: 0, shout: 0, color: i ? '#ffd166' : '#a6e86a', eyes: i + 2 }));
  const alienColors = ['#b6a3ff', '#ffd166', '#7fd6ff', '#ff9ec7', '#a6e86a', '#ffb07a'];
  const look = i => ({ a: i * 1.7, want: i * 1.7, turn: 1 + i % 3, shout: 0, sleep: false });
  R.picnics = PICNICS.map((p, i) => ({ ...p, slots: p.menu.map(k => ({ k, back: 0 })), alien: { x: p.x + 50, y: p.y - 4, color: alienColors[i], eyes: 1 + (i % 3), ...look(i) } }));
  R.stalls = STALLS.map((s, i) => ({ ...s, slots: s.menu.map(k => ({ k, back: 0 })), alien: { x: s.x, y: s.y - 46, color: s.color === '#7b4dff' ? '#ffd166' : '#b6a3ff', eyes: 2, ...look(i + 3) } }));
  R.crystals = CRYSTALS.map(c => ({ ...c, back: 0 }));
}

// short message at the top of the screen
let toastTimer = 0;
function toast(msg, secs = 3) {
  const el = $('toast'); el.textContent = msg; el.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), secs * 1000);
}
