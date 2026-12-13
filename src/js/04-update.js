// Moving, Zap-bots, aliens, grabbing snacks, fishing and mining.
const BEAR_R = 16;
const fenceWalls = () => {
  const g = GARDEN, t = 10, half = (g.w - g.gate) / 2;
  return [
    { x: g.x, y: g.y, w: g.w, h: t }, { x: g.x, y: g.y, w: t, h: g.h }, { x: g.x + g.w - t, y: g.y, w: t, h: g.h },
    { x: g.x, y: g.y + g.h - t, w: half, h: t }, { x: g.x + g.w - half, y: g.y + g.h - t, w: half, h: t },
  ];
};
const FENCE = fenceWalls();
const onDock = (x, y) => inRect(x, y, DOCK);
const inLake = (x, y) => ((x - LAKE.x) / LAKE.rx) ** 2 + ((y - LAKE.y) / LAKE.ry) ** 2 < 1;
const inGoo = (x, y) => GOO.some(g => inRect(x, y, g));
const inGrass = (x, y) => GRASS.some(g => inRect(x, y, g));
const hidden = () => cloaked() || (R.sneak && inGrass(S.x, S.y));
const stallRect = s => ({ x: s.x - 60, y: s.y - 22, w: 120, h: 44 });
const hitRect = (x, y, r, b) => x > b.x - r && x < b.x + b.w + r && y > b.y - r && y < b.y + b.h + r;

function solid(x, y, r) {
  if (x < 30 || y < 30 || x > W - 30 || y > H - 30) return true;
  for (const t of R.trees) if (Math.abs(t.x - x) < 80 && Math.abs(t.y - y) < 80 && dist(x, y, t.x, t.y) < t.r * 0.5 + r) return true;
  for (const k of R.rocks) if (dist(x, y, k.x, k.y) < 20 * k.s + r) return true;
  for (const h of HOUSES) if (hitRect(x, y, r, h)) return true;
  for (const f of FENCE) if (hitRect(x, y, r * 0.6, f)) return true;
  for (const s of STALLS) if (hitRect(x, y, r * 0.6, stallRect(s))) return true;
  if (dist(x, y, SHIP.x, SHIP.y) < SHIP.r + r - 10) return true;
  if (inLake(x, y) && !onDock(x, y)) return true;
  if (!S.owned.jet && inGoo(x, y)) return true;
  return false;
}

function update(dt) {
  R.t += dt;
  S.time += dt;
  R.sneak = !!(keys.shift || R.sneakToggle);
  if (R.caughtFlash > 0) R.caughtFlash -= dt;

  // walk
  const d = R.dialog ? { x: 0, y: 0 } : inputDir();
  R.moving = Math.hypot(d.x, d.y) > 0.1;
  if (R.moving) {
    const sp = speedOf() * dt;
    const nx = S.x + d.x * sp, ny = S.y + d.y * sp;
    if (!solid(nx, S.y, BEAR_R)) S.x = nx;
    if (!solid(S.x, ny, BEAR_R)) S.y = ny;
    if (Math.abs(d.x) > 0.2) R.dir = d.x > 0 ? 1 : -1;
    R.walk += dt * (R.sneak ? 6 : 11);
    if (R.fishing && dist(S.x, S.y, FISH_SPOT.x, FISH_SPOT.y) > 40) { R.fishing = null; toast('You put the rod away.'); }
  }
  R.flying = S.owned.jet && inGoo(S.x, S.y);

  updateBots(dt);
  updateAliens(dt);
  updateFishing(dt);
  tutTick(dt);
}

// ---- Zap-bots ----
function botRange(b) {
  if (b.mode === 'chase') return 280;
  return (isNight() ? 125 : 180) * (R.sneak ? 0.62 : 1);
}
function botSees(b) {
  if (hidden()) return false;
  if (disguised() && b.mode !== 'chase') return false;
  const dd = dist(b.x, b.y, S.x, S.y);
  if (dd > botRange(b)) return false;
  if (b.mode === 'chase' || dd < 40) return true;
  let diff = Math.atan2(S.y - b.y, S.x - b.x) - b.a;
  diff = Math.atan2(Math.sin(diff), Math.cos(diff));
  return Math.abs(diff) < 0.62;
}
function steer(o, tx, ty, sp, dt) {
  const dx = tx - o.x, dy = ty - o.y, l = Math.hypot(dx, dy);
  if (l < 2) return true;
  const want = Math.atan2(dy, dx);
  let diff = Math.atan2(Math.sin(want - o.a), Math.cos(want - o.a));
  o.a += clamp(diff, -6 * dt, 6 * dt);
  const step = Math.min(l, sp * dt);
  o.x += dx / l * step; o.y += dy / l * step;
  return l <= sp * dt + 1;
}
function updateBots(dt) {
  for (const b of R.bots) {
    if (botSees(b)) {
      if (b.mode !== 'chase') { b.mode = 'chase'; if (!R.dialog) toast('A Zap-bot spotted you! Run, hide in tall grass, or use your cloak.', 2.5); }
      b.lastX = S.x; b.lastY = S.y; b.lost = 0;
    }
    if (b.mode === 'patrol') {
      const [tx, ty] = b.route[b.leg];
      if (steer(b, tx, ty, 62, dt)) b.leg = (b.leg + 1) % b.route.length;
    } else if (b.mode === 'chase') {
      if (b.lost === 0) steer(b, S.x, S.y, isNight() ? 158 : 168, dt);
      else steer(b, b.lastX, b.lastY, 150, dt);
      if (!botSees(b)) { b.lost += dt; if (b.lost > 2.5) { b.mode = 'search'; b.wait = 2.5; } }
      if (dist(b.x, b.y, S.x, S.y) < 26 && !hidden()) caught();
    } else if (b.mode === 'search') {
      b.a += dt * 2.4; b.wait -= dt;
      if (b.wait <= 0) {
        b.mode = 'return';
        let best = 0; b.route.forEach((p, i) => { if (dist(b.x, b.y, p[0], p[1]) < dist(b.x, b.y, b.route[best][0], b.route[best][1])) best = i; });
        b.leg = best;
      }
    } else if (b.mode === 'return') {
      const [tx, ty] = b.route[b.leg];
      if (steer(b, tx, ty, 90, dt)) { b.mode = 'patrol'; b.leg = (b.leg + 1) % b.route.length; }
    }
  }
}
function alarm(msg) {
  for (const b of R.bots) if (dist(b.x, b.y, S.x, S.y) < 650) { b.mode = 'chase'; b.lastX = S.x; b.lastY = S.y; b.lost = 0; }
  if (disguised()) { R.disguise = false; R.disguiseBlownUntil = R.t + 15; msg += ' Your disguise fell off!'; }
  toast(msg, 3);
}
function caught() {
  const lost = S.pouch.length;
  S.pouch = []; S.x = 470; S.y = 1880; R.fishing = null;
  R.bots.forEach(b => { b.mode = 'patrol'; b.x = b.route[0][0]; b.y = b.route[0][1]; b.leg = 1; });
  R.caughtFlash = 1.2;
  toast('Zap! A Zap-bot beamed you back to your ship' + (lost ? ' and your pouch spilled.' : '.'), 4);
  save();
}

// ---- aliens: picnickers, stall keepers and village walkers ----
function aliens() { return [...R.picnics.map(p => p.alien), ...R.stalls.map(s => s.alien), ...R.walkers]; }
// aliens look one way at a time (see the soft cone in front of them); picnickers nap at night
function alienSees(a, range) {
  if (hidden() || a.sleep) return false;
  if (dist(a.x, a.y, S.x, S.y) > range * (R.sneak ? 0.6 : 1) * (isNight() ? 0.75 : 1)) return false;
  let diff = Math.atan2(S.y - a.y, S.x - a.x) - a.a;
  return Math.abs(Math.atan2(Math.sin(diff), Math.cos(diff))) < 0.8;
}
function updateAliens(dt) {
  for (const w of R.walkers) {
    const [tx, ty] = w.route[w.leg];
    if (steer(w, tx, ty, 40, dt)) w.leg = (w.leg + 1) % w.route.length;
  }
  const lookers = [...R.picnics.map(p => p.alien), ...R.stalls.map(s => s.alien)];
  for (const a of lookers) {
    a.turn -= dt;
    if (a.turn <= 0) { a.want = Math.random() * Math.PI * 2; a.turn = 2.5 + Math.random() * 3.5; }
    const diff = Math.atan2(Math.sin(a.want - a.a), Math.cos(a.want - a.a));
    a.a += clamp(diff, -2 * dt, 2 * dt);
  }
  R.picnics.forEach(p => p.alien.sleep = isNight());
  for (const a of aliens()) {
    if (a.shout > 0) { a.shout -= dt; continue; }
    if (!disguised() && alienSees(a, 115)) { a.shout = 6; alarm('An alien shouted "A bear!" and called the Zap-bots.'); }
  }
}
function witnessed() {
  return aliens().some(a => alienSees(a, 190)) || R.bots.some(b => !hidden() && dist(b.x, b.y, S.x, S.y) < botRange(b));
}

// ---- E: grab, talk, fish, mine ----
function targets() {
  const list = [], reach = S.owned.magnet ? 150 : 55;
  FRIENDS.forEach(f => list.push({ x: f.x, y: f.y, r: 70, label: 'Talk to ' + f.name, go: () => openDialog(f.id) }));
  list.push({ x: SHIP.x, y: SHIP.y, r: SHIP.r + 40, label: 'Ship repairs', go: () => openDialog('tik') });
  const snack = (owner, i, sx, sy, wait) => {
    const sl = owner.slots[i];
    if (R.t >= sl.back) list.push({ x: sx, y: sy, r: reach, label: 'Grab ' + ITEMS[sl.k].name, go: () => grab(sl, wait) });
  };
  R.picnics.forEach(p => p.slots.forEach((_, i) => snack(p, i, p.x - 22 + i * 44, p.y, 45)));
  R.stalls.forEach(s => s.slots.forEach((_, i) => snack(s, i, s.x - 28 + i * 56, s.y, 70)));
  R.crystals.forEach(c => { if (R.t >= c.back) list.push({ x: c.x, y: c.y, r: 75, label: 'Mine crystal', go: () => mine(c) }); });
  for (const k in PART_SPOTS) if (S.parts[k] === 'lost') { const p = PART_SPOTS[k]; list.push({ x: p.x, y: p.y, r: 65, label: 'Take the ' + PARTS[k].name, go: () => findPart(k) }); }
  list.push({ x: FISH_SPOT.x, y: FISH_SPOT.y, r: 60, label: 'Fish', go: fish });
  return list;
}
function nearestTarget() {
  let best = null, bd = 1e9;
  for (const t of targets()) { const d = dist(S.x, S.y, t.x, t.y); if (d < t.r && d < bd) { bd = d; best = t; } }
  return best;
}
function act() {
  if (R.fishing) return reel();
  const t = nearestTarget();
  if (t) t.go();
}
function addItem(k) {
  if (S.pouch.length >= capacity()) { toast('Your pouch is full. Sell snacks to Glorp in Friend Hollow.'); return false; }
  S.pouch.push(k); return true;
}
function grab(slot, wait) {
  if (!addItem(slot.k)) return;
  slot.back = R.t + wait;
  const seen = witnessed();
  if (seen) alarm(`You grabbed ${ITEMS[slot.k].name}, but someone saw you!`);
  else toast(`Got ${ITEMS[slot.k].name}! (${S.pouch.length}/${capacity()})`, 2);
  tutEvent('grab');
  save();
}
function mine(c) {
  if (!addItem('crystal')) return;
  c.back = R.t + 90;
  toast('You chipped off a sky crystal. Glorp pays well for these.', 2.5); save();
}
function findPart(k) {
  S.parts[k] = 'found';
  toast(`You found the ${PARTS[k].name}! Bring it to Tik at your ship.`, 4);
  if (k === 'engine' && witnessed()) alarm('The Mayor\'s Zap-bots saw you take the engine!');
  save();
}

// fishing: wait for the bobber to glow, then press E
function fish() {
  if (!S.owned.rod) return toast('You need a plasma fishing rod. Zip sells one for 50 star-bits.');
  if (S.pouch.length >= capacity()) return toast('Your pouch is full. Sell to Glorp first.');
  R.fishing = { phase: 'wait', t: 1.5 + Math.random() * 3 };
  toast('You cast your line. Press E (or Grab) when the bobber flashes!', 2.5);
}
function updateFishing(dt) {
  const f = R.fishing; if (!f) return;
  f.t -= dt;
  if (f.phase === 'wait' && f.t <= 0) { f.phase = 'bite'; f.t = 0.9; }
  else if (f.phase === 'bite' && f.t <= 0) { R.fishing = null; toast('It got away! Press E to cast again.', 2); }
}
function reel() {
  const f = R.fishing; R.fishing = null;
  if (f.phase !== 'bite') return toast('Too soon! The fish swam off.', 2);
  if (isNight() && S.parts.chip === 'lost' && Math.random() < 0.3) {
    S.parts.chip = 'found'; save();
    return toast('You caught the Comet Carp! It burped up the Nav chip. Bring it to Tik!', 4.5);
  }
  const r = Math.random();
  const k = isNight() ? (r < 0.45 ? 'fish' : r < 0.8 ? 'eel' : 'ray') : (r < 0.7 ? 'fish' : 'eel');
  if (addItem(k)) toast(`You caught a ${ITEMS[k].name}!`, 2);
  save();
}
