// Game state, saving, decor and small helpers.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (a, b, c, d) => Math.hypot(a - c, b - d);
const inRect = (x, y, r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
const $ = id => document.getElementById(id);
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// what gets saved. planet: 0 is Zibbo, 1 is Frozzle. seen2: been to Frozzle. won: the Star Lantern is lit.
// name, fur and online: what other players see, and whether you play online at all.
// offer: a snack you've offered another bear, set aside until they answer
// stars: portal stars ('have' or 'placed'). starway: each Starway level you've crossed, and your best time
// costumes: the costumes you've earned. costume: the one you're wearing ('' for none)
// seen3: been to Klank. klank: { done } once you've switched off the Overbot
// mechHeal: seconds until the mech suit's extra life is repaired (0: ready)
// seen4: been to Bimble. bimble: the badges you've won there (hoot, tortle...), crown, and raceBest
// seen5: been to Earth. earth: { done } once every lost thing is back home
const fresh = () => ({
  mushroomFix: true, coins: 0, owned: {}, pouch: [],
  parts: Object.fromEntries(Object.keys(PARTS).map(k => [k, 'lost'])),   // lost, found, fixed
  x: 470, y: 1880, time: 60, shipFixed: false, talked: {}, tut: null,
  planet: 0, seen2: false, won: false, name: '', fur: 0, online: true, offer: null, stars: {}, starway: {},
  costumes: {}, costume: '', seen3: false, klank: {}, mechHeal: 0, seen4: false, bimble: {}, seen5: false, earth: {},
});
let S = fresh();

// older saves only know the three ship parts, so fill in the rest
function restore(data) {
  S = Object.assign(fresh(), { mushroomFix: false }, data);
  S.parts = Object.assign(fresh().parts, data.parts);
  if (!PLANETS[S.planet]) S.planet = 0;
  if (!FURS[S.fur]) S.fur = 0;
  if (S.offer && !ITEMS[S.offer.give]) S.offer = null;
  if (S.starway[1] && S.starway[1].done) S.costumes = { ...S.costumes, star: true };   // crossed it before costumes existed
  if (S.starway[2] && S.starway[2].done) S.costumes = { ...S.costumes, mech: true };
  if (!S.costumes[S.costume]) S.costume = '';
}
function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) restore(JSON.parse(raw));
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
  fishing: null, dialog: null, caughtFlash: 0, mechSafe: 0, mechHit: -9, flying: false, shielded: false, playing: false,
  decoy: null, decoyReady: 0, taserReady: 0, tase: null, zapFx: null, riverHintAt: 0, chatOpen: false, trade: null,
  bots: [], walkers: [], picnics: [], stalls: [], crystals: [], trees: [], rocks: [],
};
const capacity = () => S.owned.pouch ? 8 : 3;
// a snack you've offered for trade keeps its place in the pouch, so it (or what you get for it) always fits
const pouchUsed = () => S.pouch.length + (S.offer ? 1 : 0);
const pouchFull = () => pouchUsed() >= capacity();
const speedOf = () => (S.owned.boots ? 230 : 150) * (R.sneak ? (S.owned.paws ? 0.85 : 0.55) : 1);
const isNight = () => { const p = (S.time % DAY_LEN) / DAY_LEN; return p > 0.62 && p < 0.97; };
const cloaked = () => R.t < R.cloakUntil;
const disguised = () => R.disguise && S.owned.disguise && R.t >= R.disguiseBlownUntil && !onEarth();   // no use on Earth

// set up a planet: its data, trees and rocks, ground art and everyone on it
function enterPlanet(n) {
  S.planet = n; usePlanet(n);
  makeWorld(); makeArt(); makeActors();
  R.fishing = null; R.decoy = null; klankReset(); bimReset();
  netJoin();   // online: move your bear to this planet
}

function makeWorld() {
  seed = P.seed;
  R.trees = []; R.rocks = [];
  const blocked = (x, y, pad) =>
    ZONES.some(z => !z.rocky && !z.wood && x > z.x - pad && x < z.x + z.w + pad && y > z.y - pad && y < z.y + z.h + pad) ||
    GOO.some(g => x > g.x - pad && x < g.x + g.w + pad && y > g.y - pad && y < g.y + g.h + pad) ||
    ((x - LAKE.x) / (LAKE.rx + pad)) ** 2 + ((y - LAKE.y) / (LAKE.ry + pad)) ** 2 < 1 ||
    PATHS.some(p => p.some((q, i) => i && segDist(x, y, p[i - 1], q) < pad + 20)) ||
    hitRect(x, y, pad, GARDEN);   // nothing grows inside the garden, vault or camp walls
  // a ring of big trees around the edge of the map
  for (let x = 40; x < W; x += 90) { R.trees.push(tree(x, 40 + rnd() * 30, 1.2)); R.trees.push(tree(x, H - 40 - rnd() * 30, 1.2)); }
  for (let y = 130; y < H - 100; y += 90) { R.trees.push(tree(40 + rnd() * 30, y, 1.2)); R.trees.push(tree(W - 40 - rnd() * 30, y, 1.2)); }
  // scattered trees and rocks outside the busy places
  for (let i = 0; i < 900 && R.trees.length < 220; i++) {
    const x = 120 + rnd() * (W - 240), y = 120 + rnd() * (H - 240);
    const inCave = inRect(x, y, P.rocky);
    if (inCave) { if (rnd() < 0.5 && !blocked(x, y, 30) && !near(x, y, 110)) R.rocks.push({ x, y, s: 0.7 + rnd() * 0.7, cave: true }); continue; }
    if (blocked(x, y, 40) || near(x, y, 90)) continue;
    if (rnd() < 0.8) R.trees.push(tree(x, y, 0.8 + rnd() * 0.6)); else R.rocks.push({ x, y, s: 0.6 + rnd() * 0.6 });
  }
  // a few cosy trees inside the crash site and friend hollow
  P.cosy.forEach(([x, y]) => R.trees.push(tree(x, y, 1)));
  R.trees.sort((a, b) => a.y - b.y);
}
function tree(x, y, s) {
  const caps = P.look.caps;
  return { x, y, s, r: 30 * s, cap: caps[Math.floor(rnd() * caps.length)], spots: rnd() };
}
function segDist(x, y, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy;
  const t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / l, 0, 1);
  return dist(x, y, a[0] + t * dx, a[1] + t * dy);
}
// keep decor away from things you need to reach
function near(x, y, d) {
  const spots = partsOn(P.id).map(k => PARTS[k]).filter(p => p.x != null);
  return [...FRIENDS, ...PICNICS, ...STALLS, ...CRYSTALS, ...spots, SHIP].some(p => dist(x, y, p.x, p.y) < d) ||
    HOUSES.some(h => x > h.x - d && x < h.x + h.w + d && y > h.y - d && y < h.y + h.h + d) ||
    GRASS.some(g => x > g.x - 30 && x < g.x + g.w + 30 && y > g.y - 30 && y < g.y + g.h + 30) ||
    (P.willows || []).some(w => dist(x, y, w.x, w.y) < w.r + 50) ||
    [P.scarecrow, P.lookout].some(p => p && dist(x, y, p.x, p.y) < d + 50);
}

function makeActors() {
  // Earth's rebel robots can also work nights only (night, sleeping at dock by day), stand and turn (spin), or carry a lost thing
  R.bots = BOT_ROUTES.map(({ r: route, seek, night, dock, spin, carries, slow }, i) => ({
    route, seek: !!seek, leg: 1, x: (night ? dock : route[0])[0], y: (night ? dock : route[0])[1], a: 0, mode: 'patrol',
    lastX: 0, lastY: 0, lost: 0, wait: 0, id: i, target: '', night: !!night, dock, spin: spin || 0, carries, slow: slow || 1,
  }));
  R.pulled = new Set();   // decoy balloons the bots have already turned to
  const guard = P.diff.guards;
  // kind, day and nightOnly: Earth's humans (a farmer, a hiker...), who are only out by day or only at night. v: for their looks
  R.walkers = WALKERS.map((w, i) => ({ route: w.r, leg: 1, x: w.r[0][0], y: w.r[0][1], a: 0, shout: 0, color: w.color, eyes: w.eyes, guard, big: !!w.big, carries: w.carries,
    kind: w.kind, day: !!w.day, nightOnly: !!w.night, v: i, notice: 0 }));
  const look = i => ({ a: i * 1.7, want: i * 1.7, turn: 1 + i % 3, shout: 0, sleep: false, guard, v: i, notice: 0 });
  // every snack spot and crystal has a name, so online players can tell each other when one is taken
  R.picnics = PICNICS.map((p, i) => ({ ...p, slots: p.menu.map((k, j) => ({ k, back: 0, key: `p${i}-${j}` })), alien: { x: p.x + 50, y: p.y - 4, color: P.alienColors[i % P.alienColors.length], eyes: 1 + (i % 3), kind: 'picnic', ...look(i) } }));
  R.stalls = STALLS.map((s, i) => ({ ...s, slots: s.menu.map((k, j) => ({ k, back: 0, key: `s${i}-${j}` })), alien: { x: s.x, y: s.y - 46, color: s.keeper || '#b6a3ff', eyes: 2, kind: 'keeper', ...look(i + 3) } }));
  R.crystals = CRYSTALS.map((c, i) => ({ ...c, back: 0, key: `c${i}` }));
}

// short message at the top of the screen
let toastTimer = 0;
function toast(msg, secs = 3) {
  const el = $('toast'); el.textContent = msg; el.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), secs * 1000);
}
