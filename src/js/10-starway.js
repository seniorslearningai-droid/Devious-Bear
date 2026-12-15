// Portal star 1 and the Starway. Once the Star Lantern is lit, Nimbo gives you Portal star 1. Put it down in
// the middle of the Glowshroom Ring and a portal opens. Step through and you're on the Starway: a 3D
// side-scrolling platformer among the stars. Run and jump all the way to the portal on the far side.
//
// The Starway has its own little 3D renderer: every block is a box seen through a perspective camera
// that follows the bear, so you see the tops and sides of things as they scroll past.
// Levels are text maps, bottom row last. What each letter is:
//   #  rock            =  ice block           ~  cracked ice (breaks soon after you step on it)
//   B  bounce mushroom ^  crystal spikes      o  star-bit      z  Zap-bot (jump on it to bonk it)
//   F  checkpoint lantern   S  where you start   G  the portal home at the end
// Moving golden platforms are listed separately: they start at x, y and slide dx, dy and back.

const PORTAL = { x: 2770, y: 420 };   // the middle of the Glowshroom Ring on Frozzle, where the Moon shard was

const STARWAYS = {
  1: {
    name: 'The Starway',
    map: [
      '',
      '',
      '',
      '',
      '                                                   ooooo                                                                                              oo   oo                   oooo',
      '                                                  =======                                                                                                z                   o           G',
      '                                                                                                                                      ooo        o  ##########                ##################',
      '                oo              ooo                                 oo                                                      ooo          z          ##########              o ##################',
      '       oooo              oo                                    o          o                                            oo           #########    o  ##########                ##################',
      '                ##   ooo            oo              o o             ==          o  o  o           o o o o                          ##########       ##########  ooo           ##################',
      '   S           ####                     z      B          F   ===        ===                                 F         ^^   ^^^   ###########F      ########## F    z       BB##################',
      '#########################  #####   ##########################                             #######~~~~~~~~~~####################################     ############################################',
      '#########################  #####   ##########################                             #######          ####################################     ############################################',
      '#########################  #####   ##########################                             #######          ####################################     ############################################',
    ],
    movers: [
      { x: 77, y: 3.5, w: 3, dx: 9, dy: 0, secs: 5 },    // a golden platform across the big gap
      { x: 144, y: 2.5, w: 3, dx: 0, dy: 5, secs: 6 },   // a golden lift up to the high block
    ],
    // little tips that pop up the first time you get this far along
    hints: [
      [0, 'Run with ← → (or A and D) and jump with Space. Hold it to jump higher. Get to the portal on the far side!',
        'Use the stick to run and the Jump button to jump. Hold it to jump higher. Get to the portal on the far side!'],
      [33, 'Zap-bot ahead! Jump on top of it to bonk it.'],
      [44, 'Land on the glowing mushroom to bounce up high.'],
      [57, 'Lanterns are checkpoints. If you fall, you start again from the last one you passed.'],
      [76, 'Hop onto the golden platform. It carries you across!'],
      [94, 'Cracked ice breaks under your paws. Keep running!'],
      [116, 'Crystal spikes! Jump over them.'],
      [141, 'Ride the golden lift up to the top.'],
      [166, 'Bounce on the mushrooms by the wall to reach the portal!'],
    ],
  },
};

// how the bear moves, in blocks and seconds
const SWP = { run: 7, accel: 60, airAccel: 34, grav: 38, jump: 14.2, bounce: 21, stomp: 11, maxFall: 22,
  hw: 0.32, h: 1.3, coyote: 0.1, buffer: 0.13 };
const LANE = 1.2;                      // blocks reach this far in front of and behind the bear
const SW_TAN = Math.tan(26 * Math.PI / 180), SW_PITCH = 0.2;
const SW = { on: false };
const SWC = { x: 0, y: 0, z: -12, cx: 0, ty: 0, D: 12, f: 1, w2: 0, h2: 0, cp: 1, sp: 0 };

// ---- the Portal star on Frozzle ----
function takeStar() {
  S.stars[1] = 'have'; save();
  toast('You got Portal star 1!', 3);
  renderDialog('Here you are! Take Portal star 1 to the middle of the Glowshroom Ring, up in the north-east, and press E to set it down. Watch out for the purple Zap-bots!');
}
function placeStar() {
  S.stars[1] = 'placed'; save();
  R.caughtFlash = 1.2;
  toast('You set Portal star 1 down. Whoosh! A swirling portal opens. Press E to step through.', 5);
}
function nimboStarText() {
  const st = S.stars[1], rec = S.starway[1];
  if (!st) return 'The Star Lantern is shining and Frozzle is cosy again. And look! Its light made something new: a magical Portal star. Set it down in the Glowshroom Ring and a portal will open. Who knows where it goes!';
  if (st === 'have') return 'Set Portal star 1 down in the middle of the Glowshroom Ring, up in the north-east. Then a portal will open.';
  if (rec && rec.done) return `You crossed the Starway! Your best time is ${swTime(rec.best)}. Can you beat it?`;
  return 'Your portal is open in the Glowshroom Ring! They say it leads to the Starway, a path of floating islands among the stars. Walk into the portal and press E.';
}
function portalTargets(list) {
  if (P.id !== 1) return;
  const st = S.stars[1];
  if (st === 'have') list.push({ x: PORTAL.x, y: PORTAL.y, r: 70, label: 'Place Portal star 1', go: placeStar });
  if (st === 'placed') list.push({ x: PORTAL.x, y: PORTAL.y, r: 70, label: 'Enter the portal', go: () => swEnter(1) });
}
function portalAdd(add) {
  if (P.id !== 1) return;
  if (S.stars[1] === 'have') add(PORTAL.y - 1, PORTAL.x, drawStarSpot);
  if (S.stars[1] === 'placed') add(PORTAL.y, PORTAL.x, drawPortalGate);
}
function portalGlows(glows) {
  if (P.id !== 1) return;
  if (S.stars[1] === 'placed') glows.push([PORTAL.x, PORTAL.y - 60, 160, 'rgba(170,130,255,.55)']);
  if (S.stars[1] === 'have') glows.push([PORTAL.x, PORTAL.y, 70, 'rgba(255,227,107,.35)']);
}
function starShape(c, x, y, r, fill, line, sx = 1) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r;
    c.lineTo(x + Math.cos(a) * rr * sx, y + Math.sin(a) * rr);
  }
  c.closePath(); c.fillStyle = fill; c.fill();
  if (line) { c.strokeStyle = line; c.lineWidth = Math.max(1, r * 0.14); c.lineJoin = 'round'; c.stroke(); }
}
// where the star goes: a ring of golden dots on the ground
function drawStarSpot(at = PORTAL) {
  const { x, y } = at, a = 0.45 + Math.sin(R.t * 3) * 0.25;
  ctx.fillStyle = `rgba(255,227,107,${a})`;
  for (let i = 0; i < 14; i++) { const t = i / 14 * Math.PI * 2 + R.t * 0.5; ctx.beginPath(); ctx.arc(x + Math.cos(t) * 38, y + Math.sin(t) * 13, 3, 0, 7); ctx.fill(); }
}
// the open portal: a stone base, a swirling ring and the Portal star shining on top. Portal 2's ring is orange
function drawPortalGate(at = PORTAL, n = 1) {
  const { x, y } = at, t = R.t, cx = x, cy = y - 64;
  shadow(x, y, 44, 12);
  ctx.fillStyle = '#4b4e78'; ctx.beginPath(); ctx.ellipse(x, y, 42, 13, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#7276a6'; ctx.beginPath(); ctx.ellipse(x, y - 5, 38, 10, 0, 0, 7); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.ellipse(cx, cy, 34, 54, 0, 0, 7); ctx.clip();
  ctx.fillStyle = '#1d1550'; ctx.fillRect(cx - 40, cy - 60, 80, 120);
  const cols = ['#7ff5ff', '#c39bff', '#ff9ef0', '#ffe36b'];
  ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (let k = 0; k < 4; k++) {
    ctx.strokeStyle = cols[k]; ctx.globalAlpha = 0.75; ctx.beginPath();
    for (let a = 0.3; a < 6.5; a += 0.25) { const ang = a + t * 2.2 + k * Math.PI / 2; ctx.lineTo(cx + Math.cos(ang) * a * 5.5, cy + Math.sin(ang) * a * 8.5); }
    ctx.stroke();
  }
  ctx.restore();
  ctx.lineWidth = 9; ctx.strokeStyle = n === 2 ? '#ff9b4a' : '#8f7bff'; ctx.beginPath(); ctx.ellipse(cx, cy, 36, 56, 0, 0, 7); ctx.stroke();
  ctx.lineWidth = 3; ctx.strokeStyle = n === 2 ? '#ffe0c2' : '#e4dbff'; ctx.beginPath(); ctx.ellipse(cx, cy, 36, 56, 0, 0, 7); ctx.stroke();
  starShape(ctx, cx, cy - 60 + Math.sin(t * 2) * 2, 13, '#ffe36b', '#b8860b');
  for (let i = 0; i < 6; i++) {   // sparkles drifting around the ring
    const a = t * 1.3 + i * 1.05, r = 46 + Math.sin(t * 2 + i) * 6;
    ctx.fillStyle = cols[i % 4]; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * r * 0.8, cy + Math.sin(a) * r * 1.1, 2.2, 0, 7); ctx.fill();
  }
}

// ---- in and out of the Starway ----
function swEnter(n) {
  const L = STARWAYS[n];
  if (R.dialog) closeDialog();
  chatMenu(false);
  const rows = L.map.slice().reverse();   // row 0 is the bottom
  const G = { w: Math.max(...rows.map(r => r.length)), h: rows.length, rows: [] };
  const bits = [], bots = [], lamps = [], spikes = [], shrooms = [];
  let start = { x: 2.5, y: 3 }, goal = null;
  rows.forEach((r, y) => {
    let row = '';
    for (let x = 0; x < G.w; x++) {
      const c = r[x] || ' ';
      if (c === 'o') bits.push({ x: x + 0.5, y: y + 0.5, got: false });
      else if (c === 'z') bots.push({ x: x + 0.5, y, dir: -1, st: 'walk', t: 0, id: bots.length });
      else if (c === 'F') lamps.push({ x, y, lit: false });
      else if (c === 'S') start = { x: x + 0.5, y };
      else if (c === 'G') goal = { x: x + 0.5, y };
      if (c === '^') spikes.push({ x, y });
      if (c === 'B') shrooms.push({ x, y, squash: -9 });
      row += '#=~B^'.includes(c) ? c : ' ';
    }
    G.rows.push(row);
  });
  Object.assign(SW, {
    on: true, n, L, G, bits, bots, lamps, spikes, shrooms, start, goal, check: { ...start }, safe: { ...start },
    movers: (L.movers || []).map(m => ({ ...m, x0: m.x, y0: m.y, mx: 0, my: 0 })),
    cracks: new Map(), parts: [], pops: [], hintsSeen: new Set(), hint: null,
    t: 0, clock: 0, got: 0, falls: 0, flash: 0.9, done: false, endT: 0, touchJump: false,
    p: { x: start.x, y: start.y, vx: 0, vy: 0, dir: 1, ground: true, on: null, coyote: 0, buffer: 0, walk: 0, inv: 0, cut: true, bounced: false },
    deco: swDeco(G.w),
  });
  R.playing = false;
  document.body.classList.add('sw');
  swCamera(0, true);
  toast(`Whoosh! You tumble through the portal onto ${L.name}.`, 3);
}
function swLeave(quiet) {
  if (!SW.on) return;
  SW.on = false;
  document.body.classList.remove('sw');
  S.x = PORTAL.x; S.y = PORTAL.y + 60; R.dir = 1;
  R.playing = true; R.caughtFlash = 0.8;
  save();
  if (!quiet) toast('You hop back out of the portal into the Glowshroom Ring.', 3);
}
function swFinish() {
  SW.done = true; SW.endT = 1.4;
  const rec = S.starway[SW.n] || (S.starway[SW.n] = {}), first = !rec.done, beat = rec.done && SW.clock < rec.best;
  rec.done = true; rec.best = Math.min(rec.best || 1e9, SW.clock);
  if (first) S.coins += 100;
  const cape = SW.n === 1 && !S.costumes.star;   // the Starway cape: only from crossing the Starway
  if (cape) S.costumes.star = true;
  SW.result = { first, beat, cape };
  save();
}
function swEnded() {
  const { first, beat, cape } = SW.result, rec = S.starway[SW.n];
  const got = SW.got ? `You picked up ${SW.got} star-bits on the way` : 'You crossed without picking up any star-bits';
  const times = beat ? ` That's a new best time!` : first ? '' : ` Your best is ${swTime(rec.best)}.`;
  swLeave(true);
  showCard('You crossed the Starway!',
    `You ran and jumped all the way to the far side in ${swTime(SW.clock)}.${times} ${got}${first ? ', and the portal gave you 100 more for crossing it the first time' : ''}. ` +
    (cape ? 'You also earned the Starway cape, a starry costume you can only get here! Put it on from the Menu, under Costume. ' : '') +
    'The portal sets you down in the Glowshroom Ring. Step through again any time and try to beat your best time!', 'Back to Frozzle');
}
const swTime = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// keys while you're on the Starway
const SW_JUMP = [' ', 'w', 'arrowup', 'z', 'k'];
function swKey(k, e) {
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (e.repeat) return;
  if (SW_JUMP.includes(k)) SW.p.buffer = SWP.buffer;
  if (k === 'escape') swLeave();
}
{
  const jb = $('tJump');
  jb.addEventListener('pointerdown', e => { e.preventDefault(); if (SW.on) { SW.p.buffer = SWP.buffer; SW.touchJump = true; } });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => jb.addEventListener(ev, () => { SW.touchJump = false; }));
  $('tLeave').addEventListener('click', () => swLeave());
}

// ---- the level: blocks, moving platforms, cracked ice ----
const swTile = (x, y) => (SW.G.rows[y] || '')[x] || ' ';
function swSolid(x, y) {
  const c = swTile(x, y);
  if (c === '~') { const k = SW.cracks.get(x + ',' + y); return !k || k.st !== 'gone'; }
  return c === '#' || c === '=' || c === 'B';
}
// every solid thing overlapping a box
function swBoxes(x0, y0, x1, y1) {
  const out = [];
  for (let ty = Math.floor(y0); ty <= Math.floor(y1 - 1e-6); ty++)
    for (let tx = Math.floor(x0); tx <= Math.floor(x1 - 1e-6); tx++)
      if (swSolid(tx, ty)) out.push({ x0: tx, y0: ty, x1: tx + 1, y1: ty + 1, c: swTile(tx, ty), tx, ty });
  for (const m of SW.movers) if (m.x < x1 && m.x + m.w > x0 && m.y < y1 && m.y + 0.5 > y0) out.push({ x0: m.x, y0: m.y, x1: m.x + m.w, y1: m.y + 0.5, c: 'm', m });
  return out;
}
const swOver = (b, p) => b.x0 < p.x + SWP.hw && b.x1 > p.x - SWP.hw && b.y0 < p.y + SWP.h && b.y1 > p.y;

function swStep(h) {
  const p = SW.p;
  SW.t += h;
  // golden platforms glide back and forth, carrying a bear that stands on them
  for (const m of SW.movers) {
    const f = 0.5 - 0.5 * Math.cos(SW.t * 2 * Math.PI / m.secs), nx = m.x0 + m.dx * f, ny = m.y0 + m.dy * f;
    m.mx = nx - m.x; m.my = ny - m.y; m.x = nx; m.y = ny;
  }
  if (p.on && p.on.m) { p.x += p.on.m.mx; p.y += p.on.m.my; }
  for (const m of SW.movers) {
    const b = { x0: m.x, y0: m.y, x1: m.x + m.w, y1: m.y + 0.5 };
    if (swOver(b, p)) { if (p.y + SWP.h / 2 > m.y + 0.25) { p.y = b.y1; p.vy = Math.max(p.vy, 0); } else p.y = b.y0 - SWP.h; }
  }
  // cracked ice: shakes, falls, comes back
  for (const [key, k] of SW.cracks) {
    k.t -= h;
    if (k.t > 0) continue;
    if (k.st === 'shake') { k.st = 'gone'; k.t = 3; k.fell = 0; }
    else SW.cracks.delete(key);
  }
  // running and jumping
  const ix = SW.done ? 0 : inputDir().x;
  const want = ix * SWP.run, a = (p.ground ? SWP.accel : SWP.airAccel) * h;
  p.vx += clamp(want - p.vx, -a, a);
  if (Math.abs(ix) > 0.2) p.dir = ix > 0 ? 1 : -1;
  p.coyote = p.ground ? SWP.coyote : p.coyote - h;
  p.buffer -= h;
  if (p.buffer > 0 && p.coyote > 0 && !SW.done) { p.vy = SWP.jump; p.buffer = 0; p.coyote = 0; p.cut = false; p.bounced = false; }
  const held = SW.touchJump || SW_JUMP.some(k => keys[k]);
  if (!held && !p.cut && !p.bounced && p.vy > 0) { p.vy *= 0.5; p.cut = true; }   // let go early for a little hop
  if (p.vy <= 0) p.bounced = false;
  p.vy = Math.max(p.vy - SWP.grav * h, -SWP.maxFall);
  // move across, then up or down, stopping at anything solid
  p.x += p.vx * h;
  for (const b of swBoxes(p.x - SWP.hw, p.y, p.x + SWP.hw, p.y + SWP.h)) {
    if (!swOver(b, p)) continue;
    if (p.vx > 0) p.x = b.x0 - SWP.hw - 1e-4; else if (p.vx < 0) p.x = b.x1 + SWP.hw + 1e-4;
    p.vx = 0;
  }
  p.x = clamp(p.x, 0.4, SW.G.w - 0.4);
  const dy = p.vy * h;
  p.y += dy; p.ground = false; p.on = null;
  for (const b of swBoxes(p.x - SWP.hw, p.y, p.x + SWP.hw, p.y + SWP.h)) {
    if (!swOver(b, p)) continue;
    if (dy <= 0) { p.y = b.y1; p.vy = 0; p.ground = true; p.on = b; }
    else { p.y = b.y0 - SWP.h - 1e-4; p.vy = 0; }
  }
  if (p.ground) {
    // what's under your paws: mushrooms bounce you, cracked ice starts to break
    for (let tx = Math.floor(p.x - SWP.hw); tx <= Math.floor(p.x + SWP.hw); tx++) {
      const ty = Math.round(p.y) - 1, c = swTile(tx, ty), key = tx + ',' + ty;
      if (c === '~' && !SW.cracks.has(key)) SW.cracks.set(key, { st: 'shake', t: 0.45 });
      if (c === 'B' && Math.abs(p.y - (ty + 1)) < 0.01) {
        p.vy = SWP.bounce; p.ground = false; p.on = null; p.bounced = true; p.coyote = 0;
        const s = SW.shrooms.find(s => s.x === tx && s.y === ty); if (s) s.squash = SW.t;
        swBurst(tx + 0.5, ty + 1, ['#ff9ef0', '#ffd3f6'], 10);
        break;
      }
    }
  }
  if (Math.abs(p.vx) > 0.5 && p.ground) p.walk += h * Math.abs(p.vx) * 1.6;
  if (p.ground && p.on && p.on.c !== 'm' && p.on.c !== '~') SW.safe = { x: p.x, y: p.y };   // solid ground that stays put
  p.inv -= h;
  // Zap-bots roll along and turn around at walls and edges
  for (const b of SW.bots) {
    if (b.st === 'pop') { b.t -= h; continue; }
    const nx = b.x + b.dir * 1.6 * h, ahead = Math.floor(nx + b.dir * 0.45);
    if (swSolid(ahead, b.y) || !swSolid(ahead, b.y - 1)) b.dir *= -1; else b.x = nx;
  }
}

// star-bits, Zap-bots, spikes, lanterns, the portal, falling off
function swChecks() {
  const p = SW.p, cy = p.y + SWP.h / 2;
  for (const b of SW.bits) {
    if (b.got || Math.abs(b.x - p.x) > 0.62 || b.y < p.y - 0.25 || b.y > p.y + SWP.h + 0.3) continue;
    b.got = true; SW.got++; S.coins++;
    swBurst(b.x, b.y, ['#ffe36b', '#fff6c8'], 6);
  }
  for (const b of SW.bots) {
    if (b.st !== 'walk' || Math.abs(b.x - p.x) > 0.4 + SWP.hw || p.y > b.y + 0.95 || p.y + SWP.h < b.y) continue;
    if (p.vy < 0 && p.y > b.y + 0.4) {   // landed on top: bonk!
      b.st = 'pop'; b.t = 0.6; p.vy = SWP.stomp; p.bounced = true; p.cut = true;
      SW.got += 3; S.coins += 3;
      SW.pops.push({ x: b.x, y: b.y + 1.4, text: '+3', t: 1 });
      swBurst(b.x, b.y + 0.5, ['#9fe6ff', '#ffffff', '#ffe65a'], 14);
    } else swHurt('Zap! A Zap-bot got you.');
  }
  for (const s of SW.spikes) if (s.x + 0.12 < p.x + SWP.hw && s.x + 0.88 > p.x - SWP.hw && p.y < s.y + 0.5 && p.y + SWP.h > s.y) swHurt('Ouch, crystal spikes!');
  for (const l of SW.lamps) if (!l.lit && p.x > l.x + 0.3 && Math.abs(p.y - l.y) < 4) {
    SW.lamps.forEach(o => { if (o.x <= l.x) o.lit = true; });
    SW.check = { x: l.x + 0.5, y: l.y };
    SW.pops.push({ x: l.x + 0.5, y: l.y + 2.6, text: 'Checkpoint!', t: 1.3 });
    swBurst(l.x + 0.5, l.y + 1.8, ['#ffe36b', '#fff'], 12);
  }
  if (SW.goal && !SW.done && dist(p.x, cy, SW.goal.x, SW.goal.y + 1.55) < 1.1) swFinish();
  if (p.y < -6) swHurt('Whoops! You fell off the Starway.', true);
  // tips, the first time you get somewhere
  for (const [x, text, touch] of SW.L.hints) if (p.x >= x && !SW.hintsSeen.has(x)) {
    SW.hintsSeen.add(x);
    SW.hint = { text: touch && matchMedia('(pointer:coarse)').matches ? touch : text, t: x ? 4.5 : 7 };
  }
}
// fall: you fell off, so the mech suit (if it saves you) puts you back where you last stood
function swHurt(msg, fall) {
  const p = SW.p;
  if (p.inv > 0 || SW.done) return;
  if (mechSave()) {
    if (fall) Object.assign(p, { x: SW.safe.x, y: SW.safe.y, vx: 0, vy: 0, on: null, ground: true });
    p.inv = 2;
    swBurst(p.x, p.y + 0.6, ['#7ff5ff', '#ffffff', '#ffd34a'], 16);
    return toast(msg + mechSavedText(fall), 3);
  }
  SW.flash = 0.6; SW.falls++;
  Object.assign(p, { x: SW.check.x, y: SW.check.y, vx: 0, vy: 0, inv: 1.3, on: null, ground: true, dir: 1 });
  toast(msg + ' Back to the last lantern.', 2.5);
}
function swBurst(x, y, cols, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = 1.5 + Math.random() * 3;
    SW.parts.push({ x, y, z: (Math.random() - 0.5) * 0.6, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 1.5, t: 0.6 + Math.random() * 0.4, c: cols[i % cols.length] });
  }
}

function swUpdate(dt) {
  R.t += dt;
  if (!SW.done) SW.clock += dt;
  const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n;
  for (let i = 0; i < n; i++) swStep(h);
  if (!SW.done) swChecks();
  else {   // the portal pulls you in
    const p = SW.p, k = 1 - Math.exp(-dt * 5);
    p.x += (SW.goal.x - p.x) * k; p.y += (SW.goal.y + 0.9 - p.y) * k; p.vx = p.vy = 0;
    SW.endT -= dt;
    if (SW.endT <= 0) return swEnded();
  }
  for (const q of SW.parts) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy -= 6 * dt; q.t -= dt; }
  SW.parts = SW.parts.filter(q => q.t > 0);
  for (const q of SW.pops) { q.y += dt * 1.2; q.t -= dt; }
  SW.pops = SW.pops.filter(q => q.t > 0);
  if (SW.hint) { SW.hint.t -= dt; if (SW.hint.t <= 0) SW.hint = null; }
  SW.flash = Math.max(0, SW.flash - dt);
  swCamera(dt);
}

// ---- the 3D camera ----
function swCamera(dt, snap) {
  const p = SW.p, aspect = cam.w / Math.max(1, cam.h);
  const half = aspect >= 1 ? 9 : 6;   // blocks to each side of the bear: fewer on a tall phone screen
  const D = clamp(half / (SW_TAN * aspect), 10.5, 30);
  const tx = clamp(p.x + p.dir * 1.6, 3, SW.G.w - 3), ty = Math.max(p.y, 0) + 1.3;
  const kx = snap ? 1 : 1 - Math.exp(-dt * 4), ky = snap ? 1 : 1 - Math.exp(-dt * 3);
  SWC.cx += (tx - SWC.cx) * kx; SWC.ty += (ty - SWC.ty) * ky;
  SWC.D = D; SWC.x = SWC.cx; SWC.y = SWC.ty + D * Math.tan(SW_PITCH); SWC.z = -D;
  SWC.cp = Math.cos(SW_PITCH); SWC.sp = Math.sin(SW_PITCH);
  SWC.w2 = cam.w / 2; SWC.h2 = cam.h / 2; SWC.f = cam.h / 2 / SW_TAN;
  SWC.half = half;
}
// where a point in the Starway lands on the screen: [x, y, how far away]
function swPj(x, y, z) {
  const dx = x - SWC.x, dy = y - SWC.y, dz = z - SWC.z;
  const zc = dz * SWC.cp - dy * SWC.sp, yc = dy * SWC.cp + dz * SWC.sp;
  if (zc < 0.3) return null;
  const s = SWC.f / zc;
  return [SWC.w2 + dx * s, SWC.h2 - yc * s, zc, s];
}
const SW_FOG = [44, 32, 98];
function swColor(c, k, zc) {
  const f = clamp((zc - SWC.D - 4) / 48, 0, 0.82);
  return `rgb(${(c[0] * k * (1 - f) + SW_FOG[0] * f) | 0},${(c[1] * k * (1 - f) + SW_FOG[1] * f) | 0},${(c[2] * k * (1 - f) + SW_FOG[2] * f) | 0})`;
}
// one flat face: projected, coloured and pushed onto a list to be painted later
function swFace(list, pts, c, k) {
  const s = [];
  let zs = 0, cx = 0, cy = 0, cz = 0;
  for (const q of pts) { const v = swPj(q[0], q[1], q[2]); if (!v) return; s.push(v[0], v[1]); zs += v[2]; cx += q[0]; cy += q[1]; cz += q[2]; }
  const n = pts.length; cx /= n; cy /= n; cz /= n;
  list.push({ d: (cx - SWC.x) ** 2 + (cy - SWC.y) ** 2 + (cz - SWC.z) ** 2, s, col: swColor(c, k, zs / n) });
}
// a box: only the faces the camera can see. mat: top, front and side colours. skip: faces hidden by neighbours
function swBox(back, front, x0, y0, z0, x1, y1, z1, mat, skip = {}) {
  if (SWC.y > y1 && !skip.t) swFace(back, [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], mat.top, 1);
  if (SWC.y < y0 && !skip.b) swFace(back, [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], mat.side, 0.6);
  if (SWC.x < x0 && !skip.l) swFace(back, [[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]], mat.side, 1);
  if (SWC.x > x1 && !skip.r) swFace(back, [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], mat.side, 1);
  swFace(front, [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], mat.front, 1);
}
function swPaint(list, sort) {
  if (sort) list.sort((a, b) => b.d - a.d);
  ctx.lineWidth = 1; ctx.lineJoin = 'round';
  for (const f of list) {
    const s = f.s;
    ctx.fillStyle = ctx.strokeStyle = f.col;
    ctx.beginPath(); ctx.moveTo(s[0], s[1]);
    for (let i = 2; i < s.length; i += 2) ctx.lineTo(s[i], s[i + 1]);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
}
// a soft round glow that fades out at the edge
function swGlow(x, y, r, rgb, a) {
  if (r < 1) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
}
const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const SW_MAT = {
  '#': { top: hexRgb('#8ff0d2'), front: hexRgb('#5b4c9e'), side: hexRgb('#43377e'), moss: hexRgb('#5fd4b4') },
  '=': { top: hexRgb('#e9f8ff'), front: hexRgb('#9fd6ff'), side: hexRgb('#79b4e6') },
  '~': { top: hexRgb('#f3fbff'), front: hexRgb('#c6e6fb'), side: hexRgb('#9ac2e2') },
  m: { top: hexRgb('#fff1b8'), front: hexRgb('#ffc94f'), side: hexRgb('#d9a03a') },
  island: { top: hexRgb('#7fe0c6'), front: hexRgb('#4c3f8c'), side: hexRgb('#3a2f70') },
  pillar: { top: hexRgb('#9b8be0'), front: hexRgb('#5a4b9a'), side: hexRgb('#463a80') },
  stem: { top: hexRgb('#f6efff'), front: hexRgb('#e6dcff'), side: hexRgb('#c8bbef') },
  capPink: { top: hexRgb('#ffb8ee'), front: hexRgb('#ff7ad9'), side: hexRgb('#e05cbf') },
  capCyan: { top: hexRgb('#c4fbff'), front: hexRgb('#6ee8f5'), side: hexRgb('#45c6d8') },
  pole: { top: hexRgb('#c9c2e8'), front: hexRgb('#8f87b8'), side: hexRgb('#6f6898') },
};

// floating islands and rock spires in the distance, made once per visit
function swDeco(w) {
  let sd = 11;
  const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const list = [];
  for (let x = -30; x < w + 30; x += 3 + r() * 4) {   // far islands
    const z = 16 + r() * 46, y = -7 + r() * 17, wd = 2 + r() * 5, ht = 0.8 + r() * 1.6, dp = 2 + r() * 4;
    list.push({ x0: x, y0: y, z0: z, x1: x + wd, y1: y + ht, z1: z + dp, mat: SW_MAT.island });
    list.push({ x0: x + wd * 0.2, y0: y - ht * 1.1, z0: z + dp * 0.2, x1: x + wd * 0.8, y1: y, z1: z + dp * 0.8, mat: SW_MAT.pillar });
    if (r() < 0.45) {
      const sx = x + wd * (0.3 + r() * 0.4), cap = r() < 0.5 ? SW_MAT.capPink : SW_MAT.capCyan, sh = 0.8 + r() * 1.5;
      list.push({ x0: sx - 0.15, y0: y + ht, z0: z + dp / 2 - 0.15, x1: sx + 0.15, y1: y + ht + sh, z1: z + dp / 2 + 0.15, mat: SW_MAT.stem });
      list.push({ x0: sx - 0.8, y0: y + ht + sh, z0: z + dp / 2 - 0.8, x1: sx + 0.8, y1: y + ht + sh + 0.45, z1: z + dp / 2 + 0.8, mat: cap, glow: cap === SW_MAT.capPink ? '255,122,217' : '110,232,245' });
    }
  }
  for (let x = -10; x < w + 10; x += 6 + r() * 6) {   // tall spires just behind the path
    const z = 4 + r() * 5, top = -5 + r() * 4.5, wd = 0.8 + r() * 1.4;   // below the path, so nobody mistakes them for blocks
    list.push({ x0: x, y0: -14, z0: z, x1: x + wd, y1: top, z1: z + wd, mat: SW_MAT.pillar, spire: true });
    if (r() < 0.6) {
      const cap = r() < 0.5 ? SW_MAT.capPink : SW_MAT.capCyan, c = x + wd / 2;
      list.push({ x0: c - 0.9, y0: top, z0: z + wd / 2 - 0.9, x1: c + 0.9, y1: top + 0.5, z1: z + wd / 2 + 0.9, mat: cap, glow: cap === SW_MAT.capPink ? '255,122,217' : '110,232,245' });
    }
  }
  const stars = [];
  for (let i = 0; i < 170; i++) stars.push({ x: r(), y: r(), s: 0.5 + r() * 1.6, d: 0.2 + r() * 0.8, tw: r() * 6 });
  return { list, stars };
}

// ---- drawing the Starway ----
function swRender() {
  const W2 = cam.w, H2 = cam.h;
  ctx.setTransform(cam.dpr, 0, 0, cam.dpr, 0, 0);
  // the sky: deep purple, twinkling stars and two planets
  const g = ctx.createLinearGradient(0, 0, 0, H2);
  g.addColorStop(0, '#0c0a2c'); g.addColorStop(0.55, '#271c5e'); g.addColorStop(1, '#4b2d7c');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W2, H2);
  const span = W2 + 300;
  for (const [i, st] of SW.deco.stars.entries()) {
    const x = ((st.x * span - SWC.x * 3 * st.d) % span + span) % span - 150, y = st.y * H2 * 0.95 - SWC.y * 2 * st.d;
    ctx.globalAlpha = 0.45 + 0.4 * Math.sin(R.t * 2 + st.tw + i);
    ctx.fillStyle = '#fff'; ctx.fillRect(x, y, st.s, st.s);
  }
  ctx.globalAlpha = 1;
  const pr = Math.min(W2, H2) * 0.1, px = W2 * 0.76 - SWC.x * 1.1, py = H2 * 0.24 - SWC.y * 1.5;
  ctx.fillStyle = '#bfe6ff'; ctx.beginPath(); ctx.arc(px, py, pr, 0, 7); ctx.fill();
  ctx.fillStyle = '#d9f2ff'; ctx.beginPath(); ctx.arc(px - pr * 0.25, py - pr * 0.25, pr * 0.55, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(220,240,255,.7)'; ctx.lineWidth = pr * 0.08; ctx.beginPath(); ctx.ellipse(px, py, pr * 1.7, pr * 0.35, -0.25, 0, 7); ctx.stroke();
  ctx.fillStyle = '#6fc7a0'; ctx.beginPath(); ctx.arc(W2 * 0.14, H2 * 0.34 - SWC.y * 0.8, pr * 0.4, 0, 7); ctx.fill();

  // far away: islands and spires, painted back to front
  const far = [], glows = [], aspect = W2 / Math.max(1, H2);
  for (const b of SW.deco.list) {
    const zc = b.z0 - SWC.z, reach = zc * SW_TAN * aspect + 3;
    if (b.x1 < SWC.x - reach || b.x0 > SWC.x + reach) continue;
    swBox(far, far, b.x0, b.y0, b.z0, b.x1, b.y1, b.z1, b.mat);
    if (b.glow) glows.push([(b.x0 + b.x1) / 2, b.y1, (b.z0 + b.z1) / 2, b.glow]);
  }
  swPaint(far, true);
  for (const [x, y, z, c] of glows) { const v = swPj(x, y, z); if (v) swGlow(v[0], v[1], v[3] * 1.5, c, 0.3); }

  // the path: first the tops and sides of every block, then the things on it, then the block fronts
  const back = [], front = [], things = [];
  const x0 = Math.floor(SWC.x - SWC.D * SW_TAN * aspect - 3), x1 = Math.ceil(SWC.x + SWC.D * SW_TAN * aspect + 3);
  const opaque = (x, y) => { const c = swTile(x, y); return c === '#' || c === '=' || (c === '~' && swSolid(x, y)); };
  for (let y = 0; y < SW.G.h; y++) for (let x = Math.max(0, x0); x <= Math.min(SW.G.w - 1, x1); x++) {
    const c = swTile(x, y);
    if (c === '#' || c === '=') {
      swBox(back, front, x, y, -LANE, x + 1, y + 1, LANE, SW_MAT[c], { t: opaque(x, y + 1), b: opaque(x, y - 1), l: opaque(x - 1, y), r: opaque(x + 1, y) });
      if (c === '#' && !opaque(x, y + 1)) swFace(front, [[x, y + 0.84, -LANE - 0.001], [x + 1, y + 0.84, -LANE - 0.001], [x + 1, y + 1, -LANE - 0.001], [x, y + 1, -LANE - 0.001]], SW_MAT['#'].moss, 1);
    } else if (c === '~') {
      const k = SW.cracks.get(x + ',' + y);
      let ox = 0, oy = 0;
      if (k && k.st === 'shake') ox = Math.sin(SW.t * 70 + x) * 0.05;
      if (k && k.st === 'gone') { const e = 3 - k.t; if (e > 0.7) continue; oy = -9 * e * e; }
      swBox(back, front, x + ox, y + oy, -LANE, x + 1 + ox, y + 1 + oy, LANE, SW_MAT['~'], k ? {} : { l: opaque(x - 1, y), r: opaque(x + 1, y) });
      const v1 = swPj(x + 0.2 + ox, y + 0.9 + oy, -LANE - 0.01), v2 = swPj(x + 0.45 + ox, y + 0.45 + oy, -LANE - 0.01), v3 = swPj(x + 0.8 + ox, y + 0.15 + oy, -LANE - 0.01);
      if (v1 && v2 && v3) front.push({ crack: [v1, v2, v3] });
    }
  }
  for (const m of SW.movers) swBox(back, front, m.x, m.y, -LANE, m.x + m.w, m.y + 0.5, LANE, SW_MAT.m);
  swPaint(back, true);

  const near = (x, y) => (x - SWC.x) ** 2 + (y - SWC.y) ** 2 + SWC.z ** 2;
  for (const s of SW.shrooms) if (s.x > x0 - 2 && s.x < x1 + 2) things.push({ d: near(s.x + 0.5, s.y + 0.5), draw: () => swShroom(s) });
  for (const s of SW.spikes) if (s.x > x0 && s.x < x1) things.push({ d: near(s.x + 0.5, s.y), draw: () => swSpikes(s) });
  for (const l of SW.lamps) if (l.x > x0 - 2 && l.x < x1 + 2) things.push({ d: near(l.x + 0.5, l.y + 1), draw: () => swLamp(l) });
  if (SW.goal) things.push({ d: near(SW.goal.x, SW.goal.y + 1.5), draw: swGoal });
  for (const b of SW.bits) if (!b.got && b.x > x0 && b.x < x1) things.push({ d: near(b.x, b.y), draw: () => swBit(b) });
  for (const b of SW.bots) if (b.st === 'walk' || b.t > 0) things.push({ d: near(b.x, b.y + 0.5), draw: () => swBot(b) });
  things.push({ d: near(SW.p.x, SW.p.y + 0.6) - 0.5, draw: swBear });
  things.sort((a, b) => b.d - a.d).forEach(t => t.draw());
  for (const q of SW.parts) { const v = swPj(q.x, q.y, q.z); if (v) { ctx.fillStyle = q.c; ctx.globalAlpha = Math.min(1, q.t * 2); ctx.beginPath(); ctx.arc(v[0], v[1], v[3] * 0.07, 0, 7); ctx.fill(); } }
  ctx.globalAlpha = 1;
  // block fronts last: they're nearest to you
  swPaint(front.filter(f => !f.crack), false);
  ctx.strokeStyle = 'rgba(90,130,170,.8)'; ctx.lineWidth = 1.5;
  for (const f of front) if (f.crack) { const [a, b, c] = f.crack; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.stroke(); }
  ctx.textAlign = 'center';
  for (const q of SW.pops) {
    const v = swPj(q.x, q.y, 0); if (!v) continue;
    ctx.globalAlpha = Math.min(1, q.t * 2); ctx.font = '400 20px "Lilita One", Nunito, sans-serif';
    ctx.lineWidth = 4; ctx.strokeStyle = '#2b1f63'; ctx.strokeText(q.text, v[0], v[1]); ctx.fillStyle = '#ffe36b'; ctx.fillText(q.text, v[0], v[1]);
  }
  ctx.globalAlpha = 1;
  swHud();
  if (SW.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${SW.flash / 0.9})`; ctx.fillRect(0, 0, W2, H2); }
  if (SW.done) { ctx.fillStyle = `rgba(255,255,255,${clamp(1 - SW.endT / 1.4, 0, 1) * 0.9})`; ctx.fillRect(0, 0, W2, H2); }
}

function swBear() {
  const p = SW.p;
  // a soft shadow on whatever is below
  let top = null;
  for (let ty = Math.floor(p.y - 0.01); ty >= 0 && top === null; ty--) if (swSolid(Math.floor(p.x), ty)) top = ty + 1;
  for (const m of SW.movers) if (p.x > m.x && p.x < m.x + m.w && m.y + 0.5 <= p.y + 0.01 && (top === null || m.y + 0.5 > top)) top = m.y + 0.5;
  if (top !== null && p.y - top < 8) {
    const r = 0.42 * (1 - (p.y - top) / 10), pts = [];
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, v = swPj(p.x + Math.cos(a) * r, top + 0.01, Math.sin(a) * r); if (!v) return; pts.push(v); }
    ctx.fillStyle = 'rgba(15,8,40,.35)'; ctx.beginPath(); pts.forEach((v, i) => ctx[i ? 'lineTo' : 'moveTo'](v[0], v[1])); ctx.fill();
  }
  const v = swPj(p.x, p.y, 0);
  if (!v) return;
  let k = v[3] * SWP.h / 62;
  if (SW.done) k *= clamp(SW.endT / 1.4, 0.05, 1);
  if (p.inv > 0 && Math.sin(R.t * 30) > 0) ctx.globalAlpha = 0.45;
  ctx.save(); ctx.translate(v[0], v[1]);
  if (!p.ground) ctx.scale(p.vy > 0 ? 0.93 : 1.03, p.vy > 0 ? 1.08 : 0.97);
  ctx.scale(k, k);
  drawBear(ctx, 0, 0, { noShadow: true, pose: { dir: p.dir, moving: p.ground && Math.abs(p.vx) > 0.5, walk: p.walk, sneak: false, disguise: false,
    fur: S.fur || 0, costume: S.costume || '', boots: false, jet: false, flying: false, shielded: false, ...mechPose() } });
  ctx.restore(); ctx.globalAlpha = 1;
}
function swBot(b) {
  const v = swPj(b.x, b.y, 0);
  if (!v) return;
  const k = v[3] * 0.95 / 48 * (b.st === 'pop' ? b.t / 0.6 : 1);
  ctx.save(); ctx.translate(v[0], v[1]); ctx.scale(k, k);
  drawBot({ x: 0, y: 0, a: b.dir > 0 ? 0 : Math.PI, mode: b.st === 'pop' ? 'stun' : 'patrol', id: b.id, seek: false });
  ctx.restore();
}
function swBit(b) {
  const v = swPj(b.x, b.y + Math.sin(R.t * 3 + b.x) * 0.08, 0);
  if (!v) return;
  const r = v[3] * 0.24;
  swGlow(v[0], v[1], r * 2.2, '255,220,110', 0.45);
  starShape(ctx, v[0], v[1], r, '#ffe36b', '#c7901c', Math.max(0.2, Math.abs(Math.cos(R.t * 3 + b.x))));
}
function swShroom(s) {
  const list = [], x = s.x, y = s.y, e = SW.t - s.squash, sq = e < 0.3 ? Math.sin(e / 0.3 * Math.PI) * 0.22 : 0;
  swBox(list, list, x + 0.32, y, -0.32, x + 0.68, y + 0.5, 0.32, SW_MAT.stem);
  swBox(list, list, x - 0.12, y + 0.5, -0.95, x + 1.12, y + 1 - sq, 0.95, SW_MAT.capPink);
  swPaint(list, true);
  const v = swPj(x + 0.5, y + 1, 0);
  if (v) swGlow(v[0], v[1], v[3] * 1.2, '255,122,217', 0.35 + Math.sin(R.t * 3) * 0.1);
}
// a patch of crystal spikes right across the path: three rows deep, so there's no way round
function swSpikes(s) {
  const tris = [];
  for (const [dz, row] of [[0.75, 0], [0, 1], [-0.75, 2]])
    [[0.22, 0.5], [0.5, 0.7], [0.78, 0.48]].forEach(([dx, ht], i) => {
      const cx = s.x + dx, cz = dz + (i - 1) * 0.08, b = 0.16, y = s.y, top = [cx, y + ht - row * 0.04, cz];
      const col = (i + row) % 2 ? hexRgb('#ff9ef0') : hexRgb('#7ff5ff');
      if (SWC.x < cx) swFace(tris, [[cx - b, y, cz - b], [cx - b, y, cz + b], top], col, 0.7);
      else swFace(tris, [[cx + b, y, cz - b], [cx + b, y, cz + b], top], col, 0.7);
      swFace(tris, [[cx - b, y, cz - b], [cx + b, y, cz - b], top], col, 1);
    });
  swPaint(tris, true);
}
function swLamp(l) {
  const list = [], x = l.x + 0.5, y = l.y;
  swBox(list, list, x - 0.06, y, -0.06, x + 0.06, y + 1.7, 0.06, SW_MAT.pole);
  const glow = l.lit ? hexRgb('#ffe36b') : hexRgb('#6d74b8');
  swBox(list, list, x - 0.22, y + 1.7, -0.22, x + 0.22, y + 2.1, 0.22, { top: glow, front: glow, side: glow.map(c => c * 0.8) });
  swPaint(list, true);
  if (l.lit) { const v = swPj(x, y + 1.9, 0); if (v) swGlow(v[0], v[1], v[3] * 1.1, '255,220,110', 0.5); }
}
// the way home: a big swirling ring with a golden star on top
function swGoal() {
  const G = SW.goal, cx = G.x, cy = G.y + 1.55, t = R.t, ring = (rx, ry) => {
    const pts = [];
    for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2, v = swPj(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, 0); if (!v) return null; pts.push(v); }
    return pts;
  };
  const outer = ring(1.15, 1.55), inner = ring(0.88, 1.28), c = swPj(cx, cy, 0);
  if (!outer || !inner || !c) return;
  const path = pts => { ctx.beginPath(); pts.forEach((v, i) => ctx[i ? 'lineTo' : 'moveTo'](v[0], v[1])); ctx.closePath(); };
  swGlow(c[0], c[1], c[3] * 2.6, '170,130,255', 0.45);
  path(outer); ctx.fillStyle = '#8f7bff'; ctx.fill();
  path(inner); ctx.fillStyle = '#1d1550'; ctx.fill();
  ctx.save(); path(inner); ctx.clip();
  const cols = ['#7ff5ff', '#c39bff', '#ff9ef0', '#ffe36b'];
  ctx.lineWidth = Math.max(2, c[3] * 0.09); ctx.lineCap = 'round';
  for (let k = 0; k < 4; k++) {
    ctx.strokeStyle = cols[k]; ctx.globalAlpha = 0.8; ctx.beginPath();
    for (let a = 0.3; a < 6.5; a += 0.25) { const ang = a + t * 2.2 + k * Math.PI / 2; ctx.lineTo(c[0] + Math.cos(ang) * a * c[3] * 0.14, c[1] + Math.sin(ang) * a * c[3] * 0.2); }
    ctx.stroke();
  }
  ctx.restore(); ctx.globalAlpha = 1;
  ctx.strokeStyle = '#e4dbff'; ctx.lineWidth = Math.max(1.5, c[3] * 0.05); path(outer); ctx.stroke();
  const st = swPj(cx, cy + 1.85 + Math.sin(t * 2) * 0.06, 0);
  if (st) starShape(ctx, st[0], st[1], st[3] * 0.38, '#ffe36b', '#b8860b');
}

function swHud() {
  const W2 = cam.w, H2 = cam.h, touch = matchMedia('(pointer:coarse)').matches;
  ctx.setTransform(cam.dpr, 0, 0, cam.dpr, 0, 0);
  // what you've done so far, and how far along you are
  const boxH = mechOn() ? 84 : 62;
  ctx.fillStyle = 'rgba(20,14,56,.78)'; rrect(ctx, 12, 12, 196, boxH, 14); ctx.fill();
  ctx.textAlign = 'left'; ctx.fillStyle = '#e4dbff'; ctx.font = '400 17px "Lilita One", Nunito, sans-serif';
  ctx.fillText(SW.L.name, 24, 35);
  mechHudLine(84);
  starShape(ctx, 32, 55, 8, '#ffe36b', '#c7901c');
  ctx.font = '800 15px Nunito, sans-serif'; ctx.fillStyle = '#fff7ea';
  ctx.fillText(String(SW.got), 46, 61);
  ctx.fillText(swTime(SW.clock), 92, 61);
  const prog = clamp(SW.p.x / (SW.goal ? SW.goal.x : SW.G.w), 0, 1);
  ctx.fillStyle = 'rgba(255,255,255,.18)'; rrect(ctx, 140, 54, 56, 6, 3); ctx.fill();
  ctx.fillStyle = '#7ff5ff'; rrect(ctx, 140, 54, 56 * prog, 6, 3); ctx.fill();
  if (!touch) { ctx.textAlign = 'right'; ctx.font = '700 13px Nunito, sans-serif'; ctx.fillStyle = 'rgba(228,219,255,.75)'; ctx.fillText('Esc: leave the Starway', W2 - 16, 30); }
  // a tip
  if (SW.hint) {
    const a = clamp(SW.hint.t * 2, 0, 1), maxW = Math.min(W2 - 32, 560);
    ctx.globalAlpha = a; ctx.font = '700 15px Nunito, sans-serif'; ctx.textAlign = 'center';
    const lines = swWrap(SW.hint.text, maxW - 36), bh = lines.length * 21 + 18;
    const y = touch ? 22 + boxH + bh / 2 : H2 - 46;   // on a phone: just under the box at the top
    ctx.fillStyle = 'rgba(20,14,56,.85)'; rrect(ctx, W2 / 2 - maxW / 2, y - bh / 2, maxW, bh, 14); ctx.fill();
    ctx.fillStyle = '#fff7ea'; lines.forEach((l, i) => ctx.fillText(l, W2 / 2, y - bh / 2 + 24 + i * 21));
    ctx.globalAlpha = 1;
  }
}
// the mech suit's extra life, as a line in the box at the top of the Starway and the Sky Forge
function mechHudLine(y) {
  if (!mechOn()) return;
  ctx.textAlign = 'left'; ctx.font = '800 13px Nunito, sans-serif';
  ctx.fillStyle = mechFixing() ? '#ff9a9a' : '#7ff5ff';
  ctx.fillText(mechFixing() ? `Mech repairing ${mechClock()}` : 'Mech: extra life ready', 24, y);
}
function swWrap(text, w) {
  const out = [];
  let line = '';
  for (const word of text.split(' ')) {
    const t = line ? line + ' ' + word : word;
    if (ctx.measureText(t).width > w && line) { out.push(line); line = word; } else line = t;
  }
  if (line) out.push(line);
  return out;
}
