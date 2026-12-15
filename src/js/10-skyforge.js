// Portal star 2 and the Sky Forge. Once the Overbot is asleep, Sprocket gives you Portal star 2. Put it down
// in the Rust Ruins on Klank and a portal opens to the Sky Forge: a real 3D platformer, where you run in every
// direction across floating metal islands high above the clouds. Reach the forge at the far end and it
// builds you a mech suit.
//
// Friends can play it together, and everyone in the Sky Forge sees everyone else, but each bear has its own
// run: your own camera, your own star-bits (one a friend picks up is still there for you) and your own
// lanterns to start again from. A Zap-bot bonked by anyone is broken for everyone, so it can't hurt your
// friends. Working together helps but is never needed: big buttons make bridges and open the gate for every
// bear, and you can stand on a friend's head to reach a high ledge. Alone, a button stays down for a few
// seconds after you step off it, so you can run for it.
//
// The level is a grid of square columns (x across, z away from you, y up), built by sfLevel() below. The
// camera always looks the same way, along z, and follows the bear. Platforms, Zap-bots and spinning arms
// move with the shared clock, so they're in the same place on every screen.

const PORTAL2 = { x: 2600, y: 2000 };   // the middle of the Rust Ruins on Klank
// how the bear moves, in blocks and seconds
const SFP = { run: 6.6, accel: 50, airAccel: 30, grav: 38, jump: 14, bounce: 21.5, stomp: 11, maxFall: 24,
  r: 0.3, h: 1.3, step: 0.35, coyote: 0.1, buffer: 0.13 };
const SF_W = 15;                         // columns across
const SF_JUMP = [' ', 'j', 'k', 'z'];    // W and the up arrow walk you forward here, so they don't jump
const SF = { on: false, others: new Map() };
const SFC = { x: 7.5, y: 9, z: -9, gy: 2, f: 1, w2: 0, h2: 0, cp: 1, sp: 0 };
const SFN = { ref: null, unsub: null, lastSent: 0, lastKey: '', conn: false };

// ---- Portal star 2 on Klank ----
function takeStar2() {
  S.stars[2] = 'have'; save();
  toast('You got Portal star 2!', 3);
  renderDialog('Here! Take Portal star 2 to the middle of the Rust Ruins, south-east of the Bolt Works, and press E to set it down. The Zap-bots there are still awake, so be sneaky!');
}
function placeStar2() {
  S.stars[2] = 'placed'; save();
  R.caughtFlash = 1.2;
  toast('You set Portal star 2 down. Whoosh! A portal opens. Press E to step through.', 5);
}
// a friend on Klank who opened their portal: you can go through it too
const friendPortal = () => [...NET.others.values()].some(o => o.look && o.look.slice(2).includes('p'));
const portal2Open = () => S.stars[2] === 'placed' || friendPortal();
function sprocketStarText() {
  const st = S.stars[2], rec = S.starway[2];
  if (!st) return 'Squeak! You did it! The Overbot is snoring and the Bolt Works is quiet. And look what I found inside its head: a Portal star! Take it, it\'s yours.';
  if (st === 'have') return 'Set Portal star 2 down in the middle of the Rust Ruins, south-east of the Bolt Works. Then a portal will open.';
  if (rec && rec.done) return `You reached the Sky Forge! Your best time is ${swTime(rec.best)}. Does your mech suit fit?`;
  return 'Your portal in the Rust Ruins leads to the Sky Forge, high above the clouds. Whoever reaches the forge gets a mech suit! Bring friends: some things up there are easier with two bears.';
}
function portal2Targets(list) {
  if (P.id !== 2) return;
  if (S.stars[2] === 'have') list.push({ x: PORTAL2.x, y: PORTAL2.y, r: 70, label: 'Place Portal star 2', go: placeStar2 });
  else if (portal2Open()) list.push({ x: PORTAL2.x, y: PORTAL2.y, r: 70, label: S.stars[2] ? 'Enter the portal' : 'Enter your friend\'s portal', go: sfEnter });
}
function portal2Add(add) {
  if (P.id !== 2) return;
  if (S.stars[2] === 'have') add(PORTAL2.y - 1, PORTAL2.x, () => drawStarSpot(PORTAL2));
  else if (portal2Open()) add(PORTAL2.y, PORTAL2.x, () => drawPortalGate(PORTAL2, 2));
}
function portal2Glows(glows) {
  if (P.id !== 2) return;
  if (S.stars[2] === 'have') glows.push([PORTAL2.x, PORTAL2.y, 70, 'rgba(255,227,107,.35)']);
  else if (portal2Open()) glows.push([PORTAL2.x, PORTAL2.y - 60, 160, 'rgba(255,160,80,.55)']);
}

// ---- the level ----
function sfLevel() {
  const D = 153, H = [], M = [];
  for (let z = 0; z < D; z++) { H.push(new Array(SF_W).fill(null)); M.push(new Array(SF_W).fill(0)); }
  const L = { D, H, M, bits: [], bots: [], lamps: [], pads: [], plates: [], doors: [], movers: [], arms: [], fires: [], hints: [] };
  // a block of columns, all reaching up to height h. m: 0 steel, 1 copper, 2 iron wall, 3 furnace
  const fill = (x0, z0, x1, z1, h, m = 0) => { for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { H[z][x] = h; M[z][x] = m; } };
  const bit = (x, z, y, big) => L.bits.push({ x: x + 0.5, z: z + 0.5, y, big });   // y left out: just above the ground there
  const lamp = (x, z) => L.lamps.push({ x: x + 0.5, z: z + 0.5 });
  const cells = (x0, z0, x1, z1) => { const out = []; for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) out.push([x, z]); return out; };

  // the landing island and some stepping stones
  fill(4, 0, 10, 7, 2); lamp(5, 1);
  L.start = { x: 7.5, y: 2, z: 2.5 };
  bit(7, 4); bit(7, 5); bit(7, 6);
  fill(6, 10, 8, 11, 2); fill(9, 13, 10, 14, 3); fill(5, 16, 6, 17, 3); fill(8, 19, 9, 20, 4); fill(5, 22, 9, 24, 4);
  bit(7, 8, 3.4); bit(7, 9, 3.4); bit(9, 13); bit(5, 16); bit(8, 19); bit(7, 23);
  // a plaza with two Zap-bots and some copper crates
  fill(2, 25, 12, 37, 4); lamp(3, 26);
  fill(4, 32, 4, 32, 5, 1); fill(10, 27, 10, 27, 5, 1); fill(9, 36, 9, 36, 5, 1);
  for (let x = 5; x <= 9; x++) bit(x, 28);
  bit(4, 32); bit(10, 27); bit(9, 36);
  L.bots.push({ x0: 2.6, z0: 30.5, x1: 12.4, z1: 30.5, y: 4, secs: 5, ph: 0 }, { x0: 12.4, z0: 34.5, x1: 2.6, z1: 34.5, y: 4, secs: 4.4, ph: 0.3 });
  // a golden platform across the sky, then a golden lift up to a high ledge
  L.movers.push({ x0: 6, z0: 38, w: 3, d: 2, top0: 4, dx: 0, dy: 0, dz: 8, secs: 7, ph: 0 });
  fill(5, 48, 8, 50, 4);
  L.movers.push({ x0: 9, z0: 48, w: 2, d: 3, top0: 4, dx: 0, dy: 3.5, dz: 0, secs: 6, ph: 0.25 });
  bit(7, 41, 4.8); bit(7, 44, 4.8); bit(9, 52, 8.4);
  fill(3, 53, 12, 58, 7); lamp(11, 55);
  // the first button: it makes a bridge. There's a button on the far side too, to bring the bridge back
  L.plates.push({ id: 'a', x: 3, z: 54, hold: 4, col: '#4fd8f0' }, { id: 'b', x: 12, z: 72, hold: 4, col: '#4fd8f0' });
  L.doors.push({ kind: 'bridge', cells: cells(7, 59, 8, 68), h: 7, plates: ['a', 'b'], all: false });
  bit(7, 60, 7.7); bit(8, 62, 7.7); bit(7, 64, 7.7); bit(8, 66, 7.7);
  fill(3, 69, 12, 74, 7); lamp(4, 72);
  // two spinning arms to jump over
  fill(3, 75, 11, 98, 7);
  fill(7, 80, 7, 80, 9, 1); fill(7, 90, 7, 90, 9, 1);
  L.arms.push({ x: 7.5, z: 80.5, y: 7, r: 4.6, spd: 1.35, ph: 0 }, { x: 7.5, z: 90.5, y: 7, r: 4.6, spd: -1.6, ph: 0.8 });
  bit(7, 85); bit(3, 80); bit(11, 80); bit(3, 90); bit(11, 90);
  lamp(10, 95);
  // springs up a tall wall, and a ledge you can only reach standing on a friend's head
  L.pads.push({ x: 5, z: 97 }, { x: 9, z: 97 });
  fill(3, 99, 11, 102, 11, 2); fill(3, 103, 11, 106, 11); lamp(7, 104);
  fill(12, 103, 13, 104, 14.5, 1);
  bit(12, 103, 15.2, true); bit(13, 103, 15.2, true); bit(12, 104, 15.2, true); bit(13, 104, 15.2, true);
  // the gate: it opens while BOTH buttons are down
  fill(1, 107, 13, 120, 11);
  fill(1, 111, 1, 111, 12, 1); fill(13, 111, 13, 111, 12, 1);
  L.plates.push({ id: 'c', x: 1, z: 111, hold: 7, col: '#ff9b4a' }, { id: 'd', x: 13, z: 111, hold: 7, col: '#ff9b4a' });
  fill(1, 115, 5, 115, 17, 2); fill(9, 115, 13, 115, 17, 2);
  L.doors.push({ kind: 'gate', cells: cells(6, 115, 8, 115), h: 11, up: 6, plates: ['c', 'd'], all: true });
  bit(6, 109); bit(7, 109); bit(8, 109); bit(7, 119);
  lamp(7, 118);
  // a sliding platform to an island, steps up, and the forge
  L.movers.push({ x0: 9, z0: 121, w: 3, d: 3, top0: 11, dx: -8, dy: 0, dz: 0, secs: 7, ph: 0 });
  fill(1, 127, 4, 130, 11); lamp(4, 128);
  L.bots.push({ x0: 1.5, z0: 129.5, x1: 3.5, z1: 129.5, y: 11, secs: 3, ph: 0 });
  fill(5, 132, 6, 133, 12); fill(8, 135, 9, 136, 13); fill(11, 138, 12, 139, 14);
  bit(5, 132); bit(8, 135); bit(11, 138);
  fill(3, 141, 13, 152, 14);
  fill(3, 148, 4, 149, 19, 3); fill(12, 148, 13, 149, 19, 3); fill(7, 152, 9, 152, 15, 1);
  L.fires.push({ x: 4, z: 149, y: 19 }, { x: 13, z: 149, y: 19 });
  L.bots.push({ x0: 4.5, z0: 144.5, x1: 12.5, z1: 144.5, y: 14, secs: 4.5, ph: 0.5 });
  for (let x = 6; x <= 10; x++) bit(x, 146);
  L.goal = { x: 8.5, y: 14, z: 149.5 };

  // little tips that pop up the first time you get this far
  L.hints = [
    [0, 'Run with WASD or the arrow keys: here you can go in every direction! Jump with Space. Reach the forge at the far end.',
      'Use the stick to run in every direction and the Jump button to jump. Reach the forge at the far end.'],
    [9, 'Watch your shadow: it shows where you will land.'],
    [25, 'Zap-bots! Jump on top of one to bonk it. A bonked bot stays broken, for your friends too.'],
    [38, 'Hop onto the golden platform. It carries you across.'],
    [47, 'Ride the golden lift up to the high ledge.'],
    [53, 'Step on the big button and a bridge appears for a few seconds. A friend can hold it down for you!'],
    [75, 'Spinning arms! Jump over them as they sweep past.'],
    [96, 'Bounce on a spring to get up the wall.'],
    [103, 'That copper ledge is too high to jump to. With a friend, stand on their head for a boost!'],
    [107, 'The gate opens while BOTH orange buttons are down. With a friend, stand on one each. Alone? Press one, then run to the other!'],
    [121, 'Ride the platform to the left, then jump to the island.'],
    [141, 'The Sky Forge! Walk into the glowing ring.'],
  ];

  // what's under and around each column, worked out once
  for (const b of L.bits) if (b.y === undefined) b.y = (H[Math.floor(b.z)][Math.floor(b.x)] ?? 0) + 0.7;
  for (const l of L.lamps) l.y = H[Math.floor(l.z)][Math.floor(l.x)];
  for (const pl of L.plates) pl.y = H[pl.z][pl.x];
  for (const p of L.pads) p.y = H[p.z][p.x];
  L.doorAt = new Map(); L.padAt = new Set(); L.plateBy = {};
  L.doors.forEach((d, i) => d.cells.forEach(([x, z]) => L.doorAt.set(z * SF_W + x, i)));
  L.pads.forEach(p => L.padAt.add(p.z * SF_W + p.x));
  L.plates.forEach(p => { L.plateBy[p.id] = p; });
  const top = (x, z) => (x < 0 || x >= SF_W || z < 0 || z >= D) ? null : H[z][x];
  L.B = H.map((row, z) => row.map((t, x) => {
    if (t === null) return null;
    let low = t;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = top(x + dx, z + dz); if (n !== null) low = Math.min(low, n); }
    return low - 2.5;   // a thick slab, reaching a little below its lowest neighbour
  }));
  // faces that a neighbour hides completely: 1 left, 2 right, 4 front
  const covers = (x, z, t, b) => { const n = top(x, z); return n !== null && n >= t && L.B[z][x] <= b; };
  L.hide = H.map((row, z) => row.map((t, x) => t === null ? 0
    : (covers(x - 1, z, t, L.B[z][x]) ? 1 : 0) | (covers(x + 1, z, t, L.B[z][x]) ? 2 : 0) | (covers(x, z - 1, t, L.B[z][x]) ? 4 : 0)));
  return L;
}

// ---- in and out of the Sky Forge ----
function sfEnter() {
  if (R.dialog) closeDialog();
  chatMenu(false);
  if (!SF.L) SF.L = sfLevel();
  const L = SF.L, st = L.start;
  L.bits.forEach(b => { b.got = false; });
  L.bots.forEach(b => { b.dead = false; b.mine = false; });
  L.lamps.forEach((l, i) => { l.lit = i === 0; });
  L.plates.forEach(p => { p.until = 0; p.down = false; });
  sfMovers(sfNow());
  Object.assign(SF, {
    on: true, t: 0, clock: 0, got: 0, falls: 0, flash: 0.9, done: false, endT: 0, touchJump: false, lastT: null,
    parts: [], pops: [], hintsSeen: new Set(), hint: null, check: 0, result: null, inside: new Set(), safe: { ...st },
    p: { x: st.x, y: st.y, z: st.z, vx: 0, vy: 0, vz: 0, dir: 1, ground: true, on: null, coyote: 0, buffer: 0, walk: 0, inv: 0, cut: true, bounced: false },
  });
  SF.others.clear();
  R.playing = false;
  document.body.classList.add('sw', 'sf');
  SFC.gy = st.y;
  sfCamera(0, true);
  sfNetJoin();
  toast('Whoosh! You tumble through the portal into the Sky Forge.', 3);
}
function sfLeave(quiet) {
  if (!SF.on) return;
  SF.on = false;
  sfNetLeave();
  chatMenu(false);
  document.body.classList.remove('sw', 'sf');
  S.x = PORTAL2.x; S.y = PORTAL2.y + 60; R.dir = 1;
  R.playing = true; R.caughtFlash = 0.8;
  save();
  if (!quiet) toast('You hop back out of the portal into the Rust Ruins.', 3);
}
function sfFinish() {
  SF.done = true; SF.endT = 1.6;
  const rec = S.starway[2] || (S.starway[2] = {}), first = !rec.done, beat = rec.done && SF.clock < rec.best;
  rec.done = true; rec.best = Math.min(rec.best || 1e9, SF.clock);
  if (first) S.coins += 150;
  const mech = !S.costumes.mech;   // the mech suit: only from reaching the Sky Forge
  if (mech) S.costumes.mech = true;
  SF.result = { first, beat, mech };
  save();
}
function sfEnded() {
  const { first, beat, mech } = SF.result, rec = S.starway[2];
  const got = SF.got ? `You picked up ${SF.got} star-bits on the way` : 'You made it without picking up any star-bits';
  const times = beat ? ' That\'s a new best time!' : first ? '' : ` Your best is ${swTime(rec.best)}.`;
  sfLeave(true);
  showCard('You reached the Sky Forge!',
    `You ran, jumped and bounced all the way to the forge in ${swTime(SF.clock)}.${times} ${got}${first ? ', and the forge gave you 150 more for getting there the first time' : ''}. ` +
    (mech ? 'Then the forge roared, sparks flew everywhere, and out came a gleaming Mech suit, just your size! While you wear it, you have an extra life: ' +
      'the next time you get caught or hurt, the suit takes the hit, then it needs 2 minutes to repair. Put it on from the Menu, under Costume. ' : '') +
    'The portal sets you down in the Rust Ruins. Step through again any time, and bring a friend!', 'Back to Klank');
}

// keys in the Sky Forge
function sfKey(k, e) {
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (e.repeat) return;
  if (R.chatOpen) {
    if (/^[1-9]$/.test(k)) return sayChat(+k - 1);
    if (k === 'escape' || k === 't') return chatMenu(false);
  }
  if (SF_JUMP.includes(k)) SF.p.buffer = SFP.buffer;
  if (k === 't') chatMenu();
  if (k === 'escape') sfLeave();
}
{
  const jb = $('tJump');
  jb.addEventListener('pointerdown', () => { if (SF.on) { SF.p.buffer = SFP.buffer; SF.touchJump = true; } });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => jb.addEventListener(ev, () => { SF.touchJump = false; }));
  $('tLeave').addEventListener('click', () => sfLeave());
}

// ---- what moves with the clock ----
// online everyone uses the same clock, so the platforms, bots and arms are in the same place on every screen
const sfNow = () => netOnline() ? netNow() / 1000 : SF.t || 0;
const sfWave = (T, secs, ph) => 0.5 - 0.5 * Math.cos((T / secs + ph) * Math.PI * 2);   // 0 to 1 and back, smoothly
function sfMovers(T) {
  for (const m of SF.L.movers) {
    const f = sfWave(T, m.secs, m.ph), nx = m.x0 + m.dx * f, ny = m.top0 + m.dy * f, nz = m.z0 + m.dz * f;
    if (m.x === undefined) { m.x = nx; m.top = ny; m.z = nz; }
    m.mx = nx - m.x; m.my = ny - m.top; m.mz = nz - m.z; m.x = nx; m.top = ny; m.z = nz;
  }
}
function sfBots(T) {
  for (const b of SF.L.bots) {
    const f = sfWave(T, b.secs, b.ph), g = sfWave(T + 0.05, b.secs, b.ph);
    b.x = b.x0 + (b.x1 - b.x0) * f; b.z = b.z0 + (b.z1 - b.z0) * f;
    const vx = (b.x1 - b.x0) * (g - f), vz = (b.z1 - b.z0) * (g - f);
    if (Math.abs(vx) + Math.abs(vz) > 1e-4) b.a = Math.atan2(-vz, vx);   // which way it looks on the screen
  }
}
const sfArmAngle = (a, T) => T * a.spd + a.ph;

// ---- the ground: columns, bridges and the gate ----
function sfDoorOpen(d) {
  const ps = d.plates.map(id => SF.L.plateBy[id]), on = p => R.t < p.until;
  return d.all ? ps.every(on) : ps.some(on);
}
// how long a door has before it shuts (Infinity while its buttons are held down)
function sfDoorLeft(d) {
  const left = d.plates.map(id => { const p = SF.L.plateBy[id]; return p.down ? Infinity : Math.max(0, p.until - R.t); });
  return d.all ? Math.min(...left) : Math.max(...left);
}
// the top of the column at a cell, or null for empty sky
function sfTop(cx, cz) {
  const L = SF.L;
  if (cx < 0 || cx >= SF_W || cz < 0 || cz >= L.D) return null;
  const i = L.doorAt.get(cz * SF_W + cx);
  if (i !== undefined) {
    const d = L.doors[i], open = sfDoorOpen(d);
    if (d.kind === 'bridge') return open ? d.h : null;
    return open || SF.inside.has(cz * SF_W + cx) ? d.h : d.h + d.up;   // a gate shutting on you doesn't trap you
  }
  return L.H[cz][cx];
}
// the highest column under a bear standing at x, z
function sfFloorUnder(x, z) {
  const r = SFP.r;
  let top = null;
  for (let cz = Math.floor(z - r); cz <= Math.floor(z + r); cz++)
    for (let cx = Math.floor(x - r); cx <= Math.floor(x + r); cx++) {
      const t = sfTop(cx, cz);
      if (t !== null && (top === null || t > top)) top = t;
    }
  return top;
}
const sfOverXZ = (m, p) => m.x < p.x + SFP.r && m.x + m.w > p.x - SFP.r && m.z < p.z + SFP.r && m.z + m.d > p.z - SFP.r;

// move along one axis, stopping at walls; a little step (or a ledge you nearly reached) you climb onto
function sfSlide(p, ax, d) {
  if (!d) return;
  p[ax] += d;
  const top = sfFloorUnder(p.x, p.z);
  if (top === null || top <= p.y + 0.02) return;
  if (top - p.y <= SFP.step) { p.y = top; if (p.vy < 0) p.vy = 0; return; }
  const edge = d > 0 ? Math.floor(p[ax] + SFP.r) - SFP.r - 1e-4 : Math.floor(p[ax] - SFP.r) + 1 + SFP.r + 1e-4;
  p[ax] = edge; p['v' + ax] = 0;
}

function sfStep(h, T) {
  const p = SF.p, L = SF.L;
  SF.t += h;
  sfMovers(T);
  if (p.on && p.on.m) { p.x += p.on.m.mx; p.y += p.on.m.my; p.z += p.on.m.mz; }
  // the cells you're in now: a gate shutting there lets you through
  SF.inside.clear();
  for (let cz = Math.floor(p.z - SFP.r); cz <= Math.floor(p.z + SFP.r); cz++)
    for (let cx = Math.floor(p.x - SFP.r); cx <= Math.floor(p.x + SFP.r); cx++) SF.inside.add(cz * SF_W + cx);
  // running: up is away from you, down is towards you
  const d = SF.done ? { x: 0, y: 0 } : inputDir();
  const wx = d.x * SFP.run, wz = -d.y * SFP.run, a = (p.ground ? SFP.accel : SFP.airAccel) * h;
  let ex = wx - p.vx, ez = wz - p.vz;
  const el = Math.hypot(ex, ez);
  if (el > a) { ex *= a / el; ez *= a / el; }
  p.vx += ex; p.vz += ez;
  if (Math.abs(d.x) > 0.2) p.dir = d.x > 0 ? 1 : -1;
  // jumping: the same feel as the Starway
  p.coyote = p.ground ? SFP.coyote : p.coyote - h;
  p.buffer -= h;
  if (p.buffer > 0 && p.coyote > 0 && !SF.done) { p.vy = SFP.jump; p.buffer = 0; p.coyote = 0; p.cut = false; p.bounced = false; p.ground = false; p.on = null; }
  const held = SF.touchJump || SF_JUMP.some(k => keys[k]);
  if (!held && !p.cut && !p.bounced && p.vy > 0) { p.vy *= 0.5; p.cut = true; }   // let go early for a little hop
  if (p.vy <= 0) p.bounced = false;
  p.vy = Math.max(p.vy - SFP.grav * h, -SFP.maxFall);
  sfSlide(p, 'x', p.vx * h);
  sfSlide(p, 'z', p.vz * h);
  const y0 = p.y;
  p.y += p.vy * h;
  p.ground = false; p.on = null;
  const floor = sfFloorUnder(p.x, p.z);
  if (floor !== null && p.vy <= 0 && p.y <= floor) { p.y = floor; p.vy = 0; p.ground = true; }
  // golden platforms
  for (const m of L.movers) {
    if (!sfOverXZ(m, p)) continue;
    if (p.vy <= 0 && p.y <= m.top && y0 >= m.top - 0.08 - Math.max(0, m.my)) { p.y = m.top; p.vy = 0; p.ground = true; p.on = { m }; }
    else if (p.y < m.top && p.y + SFP.h > m.top - 0.45) {   // bumped into it from the side or below
      if (p.y + SFP.h / 2 > m.top - 0.2) { p.y = m.top; p.vy = Math.max(0, p.vy); p.ground = true; p.on = { m }; }
      else { p.y = m.top - 0.45 - SFP.h; p.vy = Math.min(p.vy, 0); }
    }
  }
  // a friend's head
  for (const o of SF.others.values()) {
    if (Math.abs(o.x - p.x) > 0.5 || Math.abs(o.z - p.z) > 0.5) continue;
    const top = o.y + SFP.h;
    if (p.vy <= 0 && p.y <= top && y0 >= top - 0.15) { p.y = top; p.vy = 0; p.ground = true; p.on = { bear: o }; }
  }
  // springs
  if (p.ground && !p.on) {
    for (let cz = Math.floor(p.z - SFP.r); cz <= Math.floor(p.z + SFP.r); cz++)
      for (let cx = Math.floor(p.x - SFP.r); cx <= Math.floor(p.x + SFP.r); cx++) {
        if (!L.padAt.has(cz * SF_W + cx) || Math.abs(p.y - L.H[cz][cx]) > 0.01) continue;
        p.vy = SFP.bounce; p.ground = false; p.bounced = true; p.coyote = 0;
        const pad = L.pads.find(q => q.x === cx && q.z === cz); if (pad) pad.squash = SF.t;
        sfBurst(cx + 0.5, p.y + 0.3, cz + 0.5, ['#ff7ad9', '#ffd3f6'], 10);
        cz = Infinity; break;
      }
  }
  const sp = Math.hypot(p.vx, p.vz);
  if (sp > 0.5 && p.ground) p.walk += h * sp * 1.6;
  // the last spot of solid ground under you that won't move or vanish: where the mech suit's rockets take you
  const cx = Math.floor(p.x), cz = Math.floor(p.z);
  if (p.ground && !p.on && !L.doorAt.has(cz * SF_W + cx) && L.H[cz] && L.H[cz][cx] === p.y) SF.safe = { x: p.x, y: p.y, z: p.z };
  p.inv -= h;
}

// every bear in the Sky Forge: you and your friends
const sfBears = () => [SF.p, ...SF.others.values()];
// buttons: down while any bear stands on one, and they stay down a few seconds after
function sfPlates() {
  for (const pl of SF.L.plates) {
    pl.down = sfBears().some(b => Math.floor(b.x) === pl.x && Math.floor(b.z) === pl.z && Math.abs(b.y - pl.y) < 0.35);
    if (pl.down) pl.until = R.t + pl.hold;
  }
}

// star-bits, Zap-bots, spinning arms, lanterns, the forge, falling off
function sfChecks(T) {
  const p = SF.p, L = SF.L;
  for (const b of L.bits) {
    if (b.got || Math.hypot(b.x - p.x, b.z - p.z) > 0.6 || b.y < p.y - 0.3 || b.y > p.y + SFP.h + 0.3) continue;
    const n = b.big ? 5 : 1;
    b.got = true; SF.got += n; S.coins += n;
    if (b.big) SF.pops.push({ x: b.x, y: b.y + 0.8, z: b.z, text: '+5', t: 1 });
    sfBurst(b.x, b.y, b.z, ['#ffe36b', '#fff6c8'], b.big ? 12 : 6);
  }
  for (const b of L.bots) {
    if (b.dead || Math.hypot(b.x - p.x, b.z - p.z) > 0.75 || p.y > b.y + 0.95 || p.y + SFP.h < b.y) continue;
    if (p.vy < 0 && p.y > b.y + 0.4) {   // landed on top: bonk! It's broken for the rest of the run, and for your friends
      b.dead = true; b.mine = true; p.vy = SFP.stomp; p.bounced = true; p.cut = true; p.ground = false;
      SF.got += 3; S.coins += 3;
      SF.pops.push({ x: b.x, y: b.y + 1.4, z: b.z, text: '+3', t: 1 });
      sfBurst(b.x, b.y + 0.5, b.z, ['#9fe6ff', '#ffffff', '#ffe65a'], 14);
    } else sfHurt('Zap! A Zap-bot got you.');
  }
  for (const a of L.arms) {
    if (p.y > a.y + 0.85 || p.y + SFP.h < a.y + 0.2) continue;
    const ang = sfArmAngle(a, T), cx = Math.cos(ang), cz = Math.sin(ang);
    const t = clamp((p.x - a.x) * cx + (p.z - a.z) * cz, -a.r, a.r);
    if (Math.hypot(a.x + cx * t - p.x, a.z + cz * t - p.z) < SFP.r + 0.25) sfHurt('Bonk! A spinning arm hit you.');
  }
  // lanterns: each bear lights its own as it goes past, and starts again from the last one it lit
  L.lamps.forEach((l, i) => {
    if (l.lit || p.z <= l.z - 0.5 || Math.abs(p.y - l.y) >= 3.5) return;
    l.lit = true;
    if (i > SF.check) SF.check = i;
    SF.pops.push({ x: l.x, y: l.y + 2.7, z: l.z, text: 'Checkpoint!', t: 1.4 }); sfBurst(l.x, l.y + 1.9, l.z, ['#ffe36b', '#fff'], 12);
  });
  const G = L.goal;
  if (!SF.done && Math.hypot(p.x - G.x, p.z - G.z) < 1.2 && p.y > G.y - 0.5 && p.y < G.y + 3) sfFinish();
  if (p.y < -7) sfHurt('Whoops! You fell into the clouds.', true);
  // tips, the first time you get somewhere
  for (const [z, text, touch] of L.hints) if (p.z >= z && !SF.hintsSeen.has(z)) {
    SF.hintsSeen.add(z);
    SF.hint = { text: touch && matchMedia('(pointer:coarse)').matches ? touch : text, t: z ? 5 : 7 };
  }
}
// fall: you fell off, so the mech suit (if it saves you) puts you back where you last stood
function sfHurt(msg, fall) {
  const p = SF.p, l = SF.L.lamps[SF.check];
  if (p.inv > 0 || SF.done) return;
  if (mechSave()) {
    if (fall) { Object.assign(p, { ...SF.safe, vx: 0, vy: 0, vz: 0, on: null, ground: true }); SFC.gy = p.y; sfCamera(0, true); }
    p.inv = 2;
    sfBurst(p.x, p.y + 0.7, p.z, ['#7ff5ff', '#ffffff', '#ffd34a'], 16);
    return toast(msg + mechSavedText(fall), 3);
  }
  SF.flash = 0.6; SF.falls++;
  Object.assign(p, { x: l.x, y: l.y, z: l.z - 0.9, vx: 0, vy: 0, vz: 0, inv: 1.3, on: null, ground: true, dir: 1 });
  SFC.gy = l.y; sfCamera(0, true);
  toast(msg + ' Back to the last lantern.', 2.5);
}
function sfBurst(x, y, z, cols, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = 1.5 + Math.random() * 3;
    SF.parts.push({ x, y, z, vx: Math.cos(a) * v, vy: 1.5 + Math.random() * 3, vz: Math.sin(a) * v, t: 0.6 + Math.random() * 0.4, c: cols[i % cols.length] });
  }
}

function sfUpdate(dt) {
  R.t += dt;
  if (!SF.done) SF.clock += dt;
  sfOthersTick(dt);
  const p = SF.p;
  if (p.on && p.on.bear) { const o = p.on.bear; p.x += o.mx; p.y += o.my; p.z += o.mz; }   // riding on a friend
  let T1 = sfNow(), T0 = SF.lastT === null ? T1 - dt : SF.lastT;
  if (Math.abs(T1 - T0) > 0.25) T0 = T1 - dt;   // the clock jumped (just went online): don't fling the platforms
  SF.lastT = T1;
  sfPlates();
  const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n;
  for (let i = 0; i < n; i++) sfStep(h, T0 + (T1 - T0) * (i + 1) / n);
  sfBots(T1);
  if (!SF.done) sfChecks(T1);
  else {   // the forge ring pulls you in
    const G = SF.L.goal, k = 1 - Math.exp(-dt * 5);
    p.x += (G.x - p.x) * k; p.y += (G.y + 0.9 - p.y) * k; p.z += (G.z - p.z) * k; p.vx = p.vy = p.vz = 0;
    SF.endT -= dt;
    if (SF.endT <= 0) return sfEnded();
  }
  for (const q of SF.parts) { q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.vy -= 6 * dt; q.t -= dt; }
  SF.parts = SF.parts.filter(q => q.t > 0);
  for (const q of SF.pops) { q.y += dt * 1.2; q.t -= dt; }
  SF.pops = SF.pops.filter(q => q.t > 0);
  if (SF.hint) { SF.hint.t -= dt; if (SF.hint.t <= 0) SF.hint = null; }
  SF.flash = Math.max(0, SF.flash - dt);
  sfCamera(dt);
  sfNetTick();
}

// ---- playing together ----
// Each bear in the Sky Forge has a record at players/s2: x and y are where it is on the ground (x, z here),
// and the look says which way it faces, its fur, costume, its height, its checkpoint and the Zap-bots it
// has broken, like "r0mk;7.00;2;01" (it broke bots 0 and 1).
function sfLook() {
  const p = SF.p, moving = p.ground && Math.hypot(p.vx, p.vz) > 0.5;
  return (p.dir < 0 ? 'l' : 'r') + (S.fur || 0) + (moving ? 'm' : '') + (p.ground ? '' : 'a') +
    (COSTUMES.find(k => k.id === S.costume)?.flag || '') + (mechFixing() ? 'x' : '') + ';' + p.y.toFixed(2) + ';' + SF.check + ';' +
    SF.L.bots.map((b, i) => b.mine ? i : '').join('');
}
// a friend broke a Zap-bot: it's broken here too, so it can't hurt you
function sfBotsBroken(o, list) {
  for (const c of String(list || '')) {
    const b = SF.L.bots[+c];
    if (!b || b.dead) continue;
    b.dead = true;
    SF.pops.push({ x: b.x, y: b.y + 1.4, z: b.z, text: o.name + ' bonked it!', t: 1.4 });
    sfBurst(b.x, b.y + 0.5, b.z, ['#9fe6ff', '#ffffff', '#ffe65a'], 14);
  }
}
function sfNetJoin() {
  if (!netOnline() || SFN.ref) return;
  const D = NET.api;
  SFN.ref = D.ref(NET.db, `players/s2/${NET.uid}`);
  D.onDisconnect(SFN.ref).remove();   // Firebase removes your bear if you close the game
  SFN.conn = true; SFN.lastKey = '';
  SFN.unsub = D.onValue(D.ref(NET.db, 'players/s2'), s => sfNetRead(s.val() || {}), () => {});
  sfNetSend(true);
}
function sfNetLeave() {
  if (SFN.unsub) { SFN.unsub(); SFN.unsub = null; }
  if (SFN.ref) { NET.api.remove(SFN.ref).catch(() => {}); SFN.ref = null; }
  SF.others.clear();
}
function sfNetTick() {
  if (!SFN.ref) return sfNetJoin();
  if (NET.connected && !SFN.conn) { NET.api.onDisconnect(SFN.ref).remove(); SFN.lastKey = ''; }   // back online: show up again
  SFN.conn = NET.connected;
  sfNetSend(false);
}
// about 10 times a second while you move, and every 5 seconds to say you're still here
function sfNetSend(force) {
  if (!SFN.ref || !NET.connected) return;
  const p = SF.p, x = Math.round(p.x * 100) / 100, z = Math.round(p.z * 100) / 100, look = sfLook();
  const key = [x, z, look, NET.sayAt, myName()].join('|'), now = performance.now();
  if (!force && now - SFN.lastSent < (key === SFN.lastKey ? 5000 : 100)) return;
  SFN.lastKey = key; SFN.lastSent = now;
  NET.api.set(SFN.ref, { name: myName(), x, y: z, look, say: NET.say, sayAt: NET.sayAt, t: NET.api.serverTimestamp() })
    .catch(e => console.warn('Could not send your bear to the Sky Forge.', e));
}
function sfNetRead(all) {
  const now = netNow(), seen = new Set();
  for (const uid in all) {
    const d = all[uid];
    if (uid === NET.uid || !d || typeof d.x !== 'number' || typeof d.y !== 'number') continue;
    if (typeof d.t === 'number' && now - d.t > 20000) continue;   // left without saying goodbye
    const parts = String(d.look || '').split(';'), y = parseFloat(parts[1]);
    if (!Number.isFinite(y)) continue;
    seen.add(uid);
    let o = SF.others.get(uid);
    if (!o) SF.others.set(uid, o = { x: d.x, y, z: d.y, walk: 0, sayAt: 0, sayUntil: 0, mx: 0, my: 0, mz: 0 });
    o.tx = d.x; o.ty = y; o.tz = d.y; o.flags = parts[0] || 'r0';
    o.name = String(d.name || 'Bear').slice(0, 16);
    if (/^\d{1,9}$/.test(parts[3] || '')) sfBotsBroken(o, parts[3]);
    if (CHAT.includes(d.say) && d.sayAt !== o.sayAt) {
      o.sayAt = d.sayAt;
      const age = (now - d.sayAt) / 1000;
      if (age < 5) { o.say = d.say; o.sayUntil = R.t + 5 - Math.max(0, age); }
    }
  }
  for (const uid of [...SF.others.keys()]) if (!seen.has(uid)) SF.others.delete(uid);
}
// glide the other bears smoothly to where they are
function sfOthersTick(dt) {
  const k = 1 - Math.exp(-dt * 14);
  for (const o of SF.others.values()) {
    const ox = o.x, oy = o.y, oz = o.z;
    if (Math.hypot(o.tx - o.x, o.tz - o.z) > 6 || Math.abs(o.ty - o.y) > 6) { o.x = o.tx; o.y = o.ty; o.z = o.tz; }
    else { o.x += (o.tx - o.x) * k; o.y += (o.ty - o.y) * k; o.z += (o.tz - o.z) * k; }
    o.mx = o.x - ox; o.my = o.y - oy; o.mz = o.z - oz;
    const f = o.flags, moving = f.includes('m');
    if (moving) o.walk += dt * 11;
    o.pose = { dir: f[0] === 'l' ? -1 : 1, fur: +f[1] || 0, moving, walk: o.walk, sneak: false, disguise: false,
      boots: false, jet: false, flying: false, shielded: false, air: f.includes('a'),
      costume: (COSTUMES.find(c => f.slice(2).includes(c.flag)) || {}).id || '', mechHurt: f.slice(2).includes('x') };
  }
}

// ---- the camera: always looking away from you along the level, a little from above ----
function sfCamera(dt, snap) {
  const p = SF.p, tall = cam.w < cam.h * 0.7;   // a phone held upright: further back, to see the whole path
  const back = tall ? 10 : 7.5, up = tall ? 8 : 6, tan = tall ? 0.78 : 0.6;
  // the camera rises with the ground you stand on, not with every jump
  if (p.ground || p.y < SFC.gy) SFC.gy += (p.y - SFC.gy) * (snap ? 1 : 1 - Math.exp(-dt * 5));
  const k = snap ? 1 : 1 - Math.exp(-dt * 6);
  const tx = 7.5 + (p.x - 7.5) * (tall ? 0.9 : 0.7);
  SFC.x += (tx - SFC.x) * k;
  SFC.y += (SFC.gy + up - SFC.y) * k;
  SFC.z += (p.z - back - SFC.z) * k;
  const pitch = Math.atan2(up - 0.8, back + 3);
  SFC.cp = Math.cos(pitch); SFC.sp = Math.sin(pitch);
  SFC.w2 = cam.w / 2; SFC.h2 = cam.h / 2; SFC.f = cam.h / 2 / tan;
}
// where a point lands on the screen: [x, y, how far away, how big things are there]
function sfPj(x, y, z) {
  const dx = x - SFC.x, dy = y - SFC.y, dz = z - SFC.z;
  const zc = dz * SFC.cp - dy * SFC.sp, yc = dy * SFC.cp + dz * SFC.sp;
  if (zc < 0.25) return null;
  const s = SFC.f / zc;
  return [SFC.w2 + dx * s, SFC.h2 - yc * s, zc, s];
}

// ---- drawing ----
const sfRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const sfMat = (top, top2, front, side, edge) => ({ top: sfRgb(top), top2: sfRgb(top2), front: sfRgb(front), side: sfRgb(side), edge: sfRgb(edge) });
const SF_MAT = {
  0: sfMat('#c6d2e8', '#b6c4de', '#7383a6', '#5e6d92', '#94a3c4'),   // steel
  1: sfMat('#f4b97f', '#eaa96c', '#b9703f', '#9a5b34', '#cc8a55'),   // copper
  2: sfMat('#a7b0cf', '#9ca6c6', '#6b7699', '#5a6487', '#7d87a8'),   // iron walls
  3: sfMat('#ffd27a', '#ffc861', '#d8642c', '#b84f22', '#ff9b4a'),   // furnaces
  gold: sfMat('#fff1b8', '#ffe79a', '#ffc94f', '#d9a03a', '#e6b44a'),
  bridge: sfMat('#b9f7ff', '#a6f2ff', '#4fd8f0', '#3cb8d0', '#e8fdff'),
  gate: sfMat('#ffb38a', '#ffb38a', '#ff6a3d', '#e0552e', '#ffd0b8'),
  arm: sfMat('#ffd34a', '#ffd34a', '#c99a1c', '#a8800f', '#8a6a10'),
  pad: sfMat('#ff9ee8', '#ff9ee8', '#ff5fc8', '#e04aaf', '#ffd3f6'),
  pole: sfMat('#c9c2e8', '#c9c2e8', '#8f87b8', '#6f6898', '#8f87b8'),
};
const SF_FOG = [222, 190, 214];
function sfColor(c, k, zc) {
  const f = clamp((zc - 20) / 52, 0, 0.78);
  return `rgb(${(c[0] * k * (1 - f) + SF_FOG[0] * f) | 0},${(c[1] * k * (1 - f) + SF_FOG[1] * f) | 0},${(c[2] * k * (1 - f) + SF_FOG[2] * f) | 0})`;
}
// one flat face. e: the colour of its edges (left out: the same as the face)
function sfPoly(pts, c, k, e) {
  ctx.beginPath();
  let zs = 0;
  for (let i = 0; i < pts.length; i++) {
    const v = sfPj(pts[i][0], pts[i][1], pts[i][2]);
    if (!v) return;
    zs += v[2];
    if (i) ctx.lineTo(v[0], v[1]); else ctx.moveTo(v[0], v[1]);
  }
  ctx.closePath();
  const zc = zs / pts.length;
  ctx.fillStyle = sfColor(c, k, zc); ctx.fill();
  ctx.strokeStyle = e ? sfColor(e, 1, zc) : ctx.fillStyle; ctx.stroke();
}
// a box: only the faces the camera can see. hide: faces a neighbour covers (1 left, 2 right, 4 front)
function sfBox(x0, y0, z0, x1, y1, z1, m, hide = 0, top = m.top) {
  if (SFC.x < x0 && !(hide & 1)) sfPoly([[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]], m.side, 1);
  if (SFC.x > x1 && !(hide & 2)) sfPoly([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], m.side, 1);
  if (SFC.z < z0 && !(hide & 4)) sfPoly([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], m.front, 1);
  if (SFC.y > y1) sfPoly([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], top, 1, m.edge);
}
// a box turned to angle a around the up axis (the spinning arms). ends: draw the two short faces too
function sfTurnedBox(cx, cz, len, wid, y0, y1, a, m, ends = true) {
  const ux = Math.cos(a) * len / 2, uz = Math.sin(a) * len / 2, vx = -Math.sin(a) * wid / 2, vz = Math.cos(a) * wid / 2;
  const c = [[cx - ux - vx, cz - uz - vz], [cx + ux - vx, cz + uz - vz], [cx + ux + vx, cz + uz + vz], [cx - ux + vx, cz - uz + vz]];
  for (let i = 0; i < 4; i++) {
    if (!ends && i % 2) continue;   // a piece in the middle of an arm: its neighbours hide its ends
    const A = c[i], B = c[(i + 1) % 4], nx = B[1] - A[1], nz = A[0] - B[0];   // pointing out of the box
    const mx = (A[0] + B[0]) / 2 - cx, mz = (A[1] + B[1]) / 2 - cz;
    const sx = nx * mx + nz * mz > 0 ? 1 : -1;
    if ((nx * sx) * (SFC.x - (A[0] + B[0]) / 2) + (nz * sx) * (SFC.z - (A[1] + B[1]) / 2) > 0)
      sfPoly([[A[0], y0, A[1]], [B[0], y0, B[1]], [B[0], y1, B[1]], [A[0], y1, A[1]]], i % 2 ? m.side : m.front, 1);
  }
  if (SFC.y > y1) sfPoly(c.map(q => [q[0], y1, q[1]]), m.top, 1, m.edge);
}
function sfGlow(x, y, r, rgb, a) {
  if (r < 1) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
}

// the sky: a sunset above, and a sea of clouds far below
function sfSky(W2, H2) {
  const hz = clamp(SFC.h2 - SFC.f * SFC.sp / SFC.cp, -H2, H2);   // the horizon
  const g = ctx.createLinearGradient(0, hz - H2 * 0.5, 0, hz);
  g.addColorStop(0, '#3a3a8e'); g.addColorStop(0.6, '#a77cc6'); g.addColorStop(1, '#ffc49a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W2, Math.max(0, hz) + 1);
  const sea = ctx.createLinearGradient(0, hz, 0, H2);
  sea.addColorStop(0, '#ffd9bf'); sea.addColorStop(0.35, '#f2cde0'); sea.addColorStop(1, '#d9c8f2');
  ctx.fillStyle = sea; ctx.fillRect(0, hz, W2, H2 - hz);
  sfGlow(W2 * 0.7, hz - 4, Math.min(W2, H2) * 0.28, '255,226,170', 0.75);
  ctx.fillStyle = '#fff1c9'; ctx.beginPath(); ctx.arc(W2 * 0.7, hz - 4, Math.min(W2, H2) * 0.06, Math.PI, 0); ctx.fill();
  // puffs of cloud on a grid far below, so they slide past as you go
  const z0 = Math.floor(SFC.z / 6) * 6;
  for (let gz = z0 + 66; gz >= z0; gz -= 6) for (let gx = -30; gx <= 42; gx += 6) {
    const hsh = Math.sin(gx * 12.9898 + gz * 78.233) * 43758.5453, r1 = hsh - Math.floor(hsh), r2 = (r1 * 7.13) % 1;
    const v = sfPj(gx + r1 * 5, -8, gz + r2 * 5);
    if (!v) continue;
    const r = (1.6 + r2 * 2.4) * v[3];
    if (r < 2) continue;
    ctx.fillStyle = r1 < 0.5 ? 'rgba(255,255,255,.55)' : 'rgba(255,226,240,.5)';
    ctx.beginPath(); ctx.ellipse(v[0], v[1], r, r * 0.42, 0, 0, 7); ctx.fill();
  }
}

function sfRender() {
  const W2 = cam.w, H2 = cam.h, L = SF.L;
  ctx.setTransform(cam.dpr, 0, 0, cam.dpr, 0, 0);
  sfSky(W2, H2);
  ctx.lineWidth = 1; ctx.lineJoin = 'round';
  // everything is painted far to near, row by row; in a row, from the sides in towards the camera
  const z0 = Math.max(0, Math.floor(SFC.z + 1)), z1 = Math.min(L.D - 1, Math.floor(SFC.z + 54));
  const rows = new Map();
  const put = (x, z, layer, y, draw) => {
    const r = Math.floor(z);
    if (r < z0 || r > z1) return;
    let a = rows.get(r);
    if (!a) rows.set(r, a = []);
    a.push({ xd: Math.abs(Math.floor(x) + 0.5 - SFC.x), layer, y, draw });
  };
  sfThings(put);
  for (let z = z1; z >= z0; z--) {
    const row = rows.get(z) || [];
    for (let x = 0; x < SF_W; x++) if (L.H[z][x] !== null) row.push({ xd: Math.abs(x + 0.5 - SFC.x), layer: 0, y: 0, x });
    row.sort((a, b) => b.xd - a.xd || a.layer - b.layer || a.y - b.y);
    for (const it of row) {
      if (it.draw) it.draw();
      else { const m = SF_MAT[L.M[z][it.x]]; sfBox(it.x, L.B[z][it.x], z, it.x + 1, L.H[z][it.x], z + 1, m, L.hide[z][it.x], (it.x + z) & 1 ? m.top2 : m.top); }
    }
  }
  for (const q of SF.parts) { const v = sfPj(q.x, q.y, q.z); if (v) { ctx.fillStyle = q.c; ctx.globalAlpha = Math.min(1, q.t * 2); ctx.beginPath(); ctx.arc(v[0], v[1], Math.max(1.5, v[3] * 0.07), 0, 7); ctx.fill(); } }
  ctx.globalAlpha = 1;
  sfLabels();
  ctx.textAlign = 'center';
  for (const q of SF.pops) {
    const v = sfPj(q.x, q.y, q.z); if (!v) continue;
    ctx.globalAlpha = Math.min(1, q.t * 2); ctx.font = '400 20px "Lilita One", Nunito, sans-serif';
    ctx.lineWidth = 4; ctx.strokeStyle = '#3a2a6b'; ctx.strokeText(q.text, v[0], v[1]); ctx.fillStyle = '#ffe36b'; ctx.fillText(q.text, v[0], v[1]);
  }
  ctx.globalAlpha = 1; ctx.lineWidth = 1;
  sfHud();
  if (SF.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${SF.flash / 0.9})`; ctx.fillRect(0, 0, W2, H2); }
  if (SF.done) { ctx.fillStyle = `rgba(255,236,200,${clamp(1 - SF.endT / 1.6, 0, 1) * 0.9})`; ctx.fillRect(0, 0, W2, H2); }
}

// everything that isn't a plain column, each put in the row it stands in
function sfThings(put) {
  const L = SF.L, T = sfNow(), p = SF.p;
  L.doors.forEach(d => {
    const open = sfDoorOpen(d), left = sfDoorLeft(d), blink = open && left < 1.5 && Math.sin(R.t * 18) > 0;
    for (const [x, z] of d.cells) {
      if (d.kind === 'bridge') put(x + 0.5, z + 0.5, 0, 0, () => {
        ctx.globalAlpha = !open ? 0.16 : blink ? 0.45 : 0.9;
        sfBox(x, d.h - 0.3, z, x + 1, d.h, z + 1, SF_MAT.bridge, 0, (x + z) & 1 ? SF_MAT.bridge.top2 : SF_MAT.bridge.top);
        ctx.globalAlpha = 1;
      });
      else if (!open) put(x + 0.5, z + 0.5, 2, d.h, () => sfGateBars(x, z, d));
    }
  });
  for (const pl of L.plates) put(pl.x + 0.5, pl.z + 0.5, 1, pl.y, () => sfPlate(pl));
  for (const pd of L.pads) put(pd.x + 0.5, pd.z + 0.5, 1, pd.y, () => sfPad(pd));
  for (const l of L.lamps) put(l.x, l.z, 2, l.y, () => sfLamp(l));
  for (const m of L.movers)
    for (let i = 0; i < m.w; i++) for (let j = 0; j < m.d; j++) {
      const x = m.x + i, z = m.z + j, hide = (i > 0 ? 1 : 0) | (i < m.w - 1 ? 2 : 0) | (j > 0 ? 4 : 0);
      put(x + 0.5, z + 0.5, 0, m.top, () => sfBox(x, m.top - 0.45, z, x + 1, m.top, z + 1, SF_MAT.gold, hide, (i + j) & 1 ? SF_MAT.gold.top2 : SF_MAT.gold.top));
    }
  for (const a of L.arms) {
    const ang = sfArmAngle(a, T), cx = Math.cos(ang), cz = Math.sin(ang);
    // in short pieces, so each one is painted in the row it's over
    for (let t = -a.r + 0.25; t < a.r; t += 0.5) {
      const x = a.x + cx * t, z = a.z + cz * t, tip = Math.abs(t) > a.r - 0.5;
      if (Math.abs(t) < 0.5) continue;   // the hub covers the middle
      put(x, z, 2, a.y, () => sfTurnedBox(x, z, 0.52, 0.5, a.y + 0.2, a.y + 0.85, ang, SF_MAT.arm, tip));
    }
    put(a.x, a.z, 2, a.y + 2, () => sfTurnedBox(a.x, a.z, 1.2, 1.2, a.y + 2, a.y + 2.35, ang, SF_MAT.arm));
  }
  for (const b of L.bots) if (!b.dead) put(b.x, b.z, 3, b.y, () => sfBot(b));
  for (const b of L.bits) if (!b.got) put(b.x, b.z, 3, b.y, () => sfBit(b));
  for (const f of L.fires) put(f.x - 0.5, f.z - 0.5, 2, f.y, () => sfFire(f));
  put(L.goal.x, L.goal.z, 3, L.goal.y, sfGoal);
  // bears, and their shadows on whatever is below them
  for (const o of SF.others.values()) if (o.pose) {
    sfShadowPut(put, o.x, o.y, o.z);
    put(o.x, o.z, 4, o.y, () => sfBearAt(o.x, o.y, o.z, o.pose, o.pose.air ? 0.97 : 1));
  }
  sfShadowPut(put, p.x, p.y, p.z);
  put(p.x, p.z, 4, p.y + 0.01, () => {
    if (p.inv > 0 && Math.sin(R.t * 30) > 0) ctx.globalAlpha = 0.45;
    const pose = { dir: p.dir, moving: p.ground && Math.hypot(p.vx, p.vz) > 0.5, walk: p.walk, sneak: false, disguise: false,
      fur: S.fur || 0, costume: S.costume || '', boots: false, jet: false, flying: false, shielded: false, ...mechPose() };
    sfBearAt(p.x, p.y, p.z, pose, p.ground ? 1 : p.vy > 0 ? 0.93 : 1.03, SF.done ? clamp(SF.endT / 1.6, 0.05, 1) : 1);
    ctx.globalAlpha = 1;
  });
}
// the top of whatever is under a point: a column, a bridge or a golden platform
function sfSurface(x, y, z) {
  let top = sfTop(Math.floor(x), Math.floor(z));
  if (top !== null && top > y + 0.05) top = null;
  for (const m of SF.L.movers) if (x > m.x && x < m.x + m.w && z > m.z && z < m.z + m.d && m.top <= y + 0.05 && (top === null || m.top > top)) top = m.top;
  return top;
}
function sfShadowPut(put, x, y, z) {
  const top = sfSurface(x, y, z);
  if (top === null || y - top > 9) return;
  put(x, z, 1, top, () => {
    const r = 0.38 * (1 - (y - top) / 12);
    ctx.beginPath();
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, v = sfPj(x + Math.cos(a) * r, top + 0.02, z + Math.sin(a) * r); if (!v) return; i ? ctx.lineTo(v[0], v[1]) : ctx.moveTo(v[0], v[1]); }
    ctx.fillStyle = 'rgba(40,20,70,.38)'; ctx.fill();
  });
}
function sfBearAt(x, y, z, pose, squash = 1, shrink = 1) {
  const v = sfPj(x, y, z);
  if (!v) return;
  const k = v[3] * SFP.h / 62 * shrink;
  ctx.save(); ctx.translate(v[0], v[1]);
  if (squash !== 1) ctx.scale(2 - squash, squash);
  ctx.scale(k, k);
  drawBear(ctx, 0, 0, { noShadow: true, pose });
  ctx.restore();
}
function sfBot(b) {
  const v = sfPj(b.x, b.y, b.z);
  if (!v) return;
  const k = v[3] * 0.95 / 48;
  ctx.save(); ctx.translate(v[0], v[1]); ctx.scale(k, k);
  drawBot({ x: 0, y: 0, a: b.a || 0, mode: 'patrol', id: 7, seek: false });
  ctx.restore();
}
function sfBit(b) {
  const v = sfPj(b.x, b.y + Math.sin(R.t * 3 + b.x + b.z) * 0.08, b.z);
  if (!v) return;
  const r = v[3] * (b.big ? 0.38 : 0.24);
  sfGlow(v[0], v[1], r * 2.2, '255,220,110', 0.45);
  starShape(ctx, v[0], v[1], r, b.big ? '#fff1a0' : '#ffe36b', '#c7901c', Math.max(0.2, Math.abs(Math.cos(R.t * 3 + b.x))));
}
function sfLamp(l) {
  sfBox(l.x - 0.06, l.y, l.z - 0.06, l.x + 0.06, l.y + 1.7, l.z + 0.06, SF_MAT.pole);
  const c = l.lit ? '#ffe36b' : '#7b7fb8', m = sfMat(c, c, c, c, c);
  sfBox(l.x - 0.22, l.y + 1.7, l.z - 0.22, l.x + 0.22, l.y + 2.1, l.z + 0.22, m);
  if (l.lit) { const v = sfPj(l.x, l.y + 1.9, l.z); if (v) sfGlow(v[0], v[1], v[3] * 1.1, '255,220,110', 0.5); }
}
// a big button: it sinks while a bear stands on it, and a ring shows how long it stays down after
function sfPlate(pl) {
  const x = pl.x, z = pl.z, y = pl.y, on = R.t < pl.until, c = sfRgb(pl.col);
  const ht = pl.down ? 0.06 : 0.2, m = { top: on ? c.map(v => Math.min(255, v + 60)) : c, front: c.map(v => v * 0.75), side: c.map(v => v * 0.6), edge: c.map(v => v * 0.5) };
  sfBox(x + 0.12, y, z + 0.12, x + 0.88, y + ht, z + 0.88, m);
  if (on) { const v = sfPj(x + 0.5, y + ht, z + 0.5); if (v) sfGlow(v[0], v[1], v[3] * 0.9, pl.col === '#4fd8f0' ? '120,230,255' : '255,170,90', 0.45); }
  if (on && !pl.down) {   // the ring runs out as the button pops back up
    const f = (pl.until - R.t) / pl.hold;
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) { const a = -Math.PI / 2 + f * Math.PI * 2 * i / 24, v = sfPj(x + 0.5 + Math.cos(a) * 0.48, y + ht + 0.02, z + 0.5 + Math.sin(a) * 0.48); if (!v) return; i ? ctx.lineTo(v[0], v[1]) : ctx.moveTo(v[0], v[1]); }
    ctx.lineWidth = 3; ctx.strokeStyle = '#fff7ea'; ctx.stroke(); ctx.lineWidth = 1;
  }
}
function sfPad(pd) {
  const e = SF.t - (pd.squash ?? -9), sq = e < 0.3 ? Math.sin(e / 0.3 * Math.PI) * 0.12 : 0, x = pd.x, z = pd.z, y = pd.y;
  sfBox(x + 0.3, y, z + 0.3, x + 0.7, y + 0.18, z + 0.7, SF_MAT.pole);
  sfBox(x + 0.12, y + 0.18, z + 0.12, x + 0.88, y + 0.34 - sq, z + 0.88, SF_MAT.pad);
  const v = sfPj(x + 0.5, y + 0.3, z + 0.5);
  if (v) sfGlow(v[0], v[1], v[3] * 0.9, '255,122,217', 0.35 + Math.sin(R.t * 3) * 0.1);
}
// the gate: shimmering orange bars
function sfGateBars(x, z, d) {
  ctx.globalAlpha = 0.55 + Math.sin(R.t * 6 + x) * 0.1;
  for (const bx of [0.18, 0.5, 0.82]) sfBox(x + bx - 0.07, d.h, z + 0.42, x + bx + 0.07, d.h + d.up, z + 0.58, SF_MAT.gate);
  ctx.globalAlpha = 1;
  const v = sfPj(x + 0.5, d.h + 1.5, z + 0.5);
  if (v) sfGlow(v[0], v[1], v[3] * 1.4, '255,120,60', 0.25);
}
function sfFire(f) {
  const v = sfPj(f.x, f.y, f.z);
  if (!v) return;
  const s = v[3];
  sfGlow(v[0], v[1], s * 2.4, '255,150,60', 0.55);
  for (let i = 0; i < 5; i++) {
    const fx = v[0] + (i - 2) * s * 0.3, hgt = s * (0.8 + 0.5 * Math.abs(Math.sin(R.t * 7 + i * 1.7)));
    ctx.fillStyle = i % 2 ? '#ffd34a' : '#ff7a2f';
    ctx.beginPath(); ctx.moveTo(fx - s * 0.18, v[1]); ctx.quadraticCurveTo(fx, v[1] - hgt * 1.3, fx + s * 0.18, v[1]); ctx.fill();
  }
}
// the forge's way home: a big glowing ring
function sfGoal() {
  const G = SF.L.goal, cx = G.x, cy = G.y + 1.6, cz = G.z, t = R.t, ring = (rx, ry) => {
    const pts = [];
    for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2, v = sfPj(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, cz); if (!v) return null; pts.push(v); }
    return pts;
  };
  const outer = ring(1.15, 1.55), inner = ring(0.88, 1.28), c = sfPj(cx, cy, cz);
  if (!outer || !inner || !c) return;
  const path = pts => { ctx.beginPath(); pts.forEach((v, i) => ctx[i ? 'lineTo' : 'moveTo'](v[0], v[1])); ctx.closePath(); };
  sfGlow(c[0], c[1], c[3] * 2.8, '255,170,90', 0.5);
  path(outer); ctx.fillStyle = '#ff9b4a'; ctx.fill();
  path(inner); ctx.fillStyle = '#4a1d2e'; ctx.fill();
  ctx.save(); path(inner); ctx.clip();
  const cols = ['#ffe36b', '#ff9b4a', '#ff7ad9', '#fff1c9'];
  ctx.lineWidth = Math.max(2, c[3] * 0.09); ctx.lineCap = 'round';
  for (let k = 0; k < 4; k++) {
    ctx.strokeStyle = cols[k]; ctx.globalAlpha = 0.8; ctx.beginPath();
    for (let a = 0.3; a < 6.5; a += 0.25) { const ang = a + t * 2.2 + k * Math.PI / 2; ctx.lineTo(c[0] + Math.cos(ang) * a * c[3] * 0.14, c[1] + Math.sin(ang) * a * c[3] * 0.2); }
    ctx.stroke();
  }
  ctx.restore(); ctx.globalAlpha = 1;
  ctx.strokeStyle = '#ffe0c2'; ctx.lineWidth = Math.max(1.5, c[3] * 0.05); path(outer); ctx.stroke(); ctx.lineWidth = 1;
  const st = sfPj(cx, cy + 1.85 + Math.sin(t * 2) * 0.06, cz);
  if (st) starShape(ctx, st[0], st[1], st[3] * 0.38, '#ffe36b', '#b8860b');
}
// names and chat bubbles over the bears
function sfLabels() {
  if (!netOnline()) return;
  const p = SF.p;
  sfLabel(p.x, p.y, p.z, myName(), true, R.t < NET.sayUntil ? NET.say : '');
  for (const o of SF.others.values()) sfLabel(o.x, o.y, o.z, o.name, false, R.t < o.sayUntil ? o.say : '');
}
function sfLabel(x, y, z, name, me, say) {
  const v = sfPj(x, y + 2.05, z);
  if (!v || v[0] < -50 || v[0] > cam.w + 50) return;
  ctx.font = '800 13px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(40,24,80,.85)'; ctx.strokeText(name, v[0], v[1]);
  ctx.fillStyle = me ? '#d8f26a' : '#fff7ea'; ctx.fillText(name, v[0], v[1]);
  ctx.lineWidth = 1;
  if (!say) return;
  ctx.font = '800 15px Nunito, sans-serif';
  const w = ctx.measureText(say).width + 24, by = v[1] - 34;
  ctx.fillStyle = '#fff7ea'; rrect(ctx, v[0] - w / 2, by - 18, w, 30, 12); ctx.fill();
  ctx.beginPath(); ctx.moveTo(v[0] - 7, by + 11); ctx.lineTo(v[0], by + 20); ctx.lineTo(v[0] + 7, by + 11); ctx.fill();
  ctx.fillStyle = '#123f3e'; ctx.fillText(say, v[0], by + 2);
}
function sfHud() {
  const W2 = cam.w, H2 = cam.h, touch = matchMedia('(pointer:coarse)').matches;
  ctx.setTransform(cam.dpr, 0, 0, cam.dpr, 0, 0);
  const friends = SF.others.size, boxH = 62 + (friends ? 22 : 0) + (mechOn() ? 22 : 0);
  ctx.fillStyle = 'rgba(40,24,80,.78)'; rrect(ctx, 12, 12, 196, boxH, 14); ctx.fill();
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffe0c2'; ctx.font = '400 17px "Lilita One", Nunito, sans-serif';
  ctx.fillText('The Sky Forge', 24, 35);
  starShape(ctx, 32, 55, 8, '#ffe36b', '#c7901c');
  ctx.font = '800 15px Nunito, sans-serif'; ctx.fillStyle = '#fff7ea';
  ctx.fillText(String(SF.got), 46, 61);
  ctx.fillText(swTime(SF.clock), 92, 61);
  const prog = clamp(SF.p.z / SF.L.goal.z, 0, 1);
  ctx.fillStyle = 'rgba(255,255,255,.18)'; rrect(ctx, 140, 54, 56, 6, 3); ctx.fill();
  ctx.fillStyle = '#ff9b4a'; rrect(ctx, 140, 54, 56 * prog, 6, 3); ctx.fill();
  if (friends) { ctx.font = '800 13px Nunito, sans-serif'; ctx.fillStyle = '#d8f26a'; ctx.fillText(`${friends + 1} bears here`, 24, 84); }
  mechHudLine(friends ? 106 : 84);
  if (!touch) {
    const keysText = 'Esc: leave the Sky Forge' + (netOnline() ? '   T: chat' : '');
    ctx.textAlign = 'right'; ctx.font = '700 13px Nunito, sans-serif'; ctx.lineJoin = 'round';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(40,24,80,.7)'; ctx.strokeText(keysText, W2 - 16, 30);
    ctx.fillStyle = '#fff7ea'; ctx.fillText(keysText, W2 - 16, 30); ctx.lineWidth = 1;
  }
  if (SF.hint) {
    const a = clamp(SF.hint.t * 2, 0, 1), maxW = Math.min(W2 - 32, 560);
    ctx.globalAlpha = a; ctx.font = '700 15px Nunito, sans-serif'; ctx.textAlign = 'center';
    const lines = swWrap(SF.hint.text, maxW - 36), bh = lines.length * 21 + 18;
    const y = touch ? 22 + boxH + bh / 2 : H2 - 46;   // on a phone: just under the box at the top
    ctx.fillStyle = 'rgba(40,24,80,.85)'; rrect(ctx, W2 / 2 - maxW / 2, y - bh / 2, maxW, bh, 14); ctx.fill();
    ctx.fillStyle = '#fff7ea'; lines.forEach((l, i) => ctx.fillText(l, W2 / 2, y - bh / 2 + 24 + i * 21));
    ctx.globalAlpha = 1;
  }
}
