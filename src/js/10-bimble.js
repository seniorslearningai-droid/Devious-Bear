// Planet Bimble: the fourth world, a peaceful planet seen from the side, like a picture book. There are no
// Zap-bots and no aliens. You run and jump around Bimble Meadow, where five portals lead to five places. In
// each one a friendly animal teaches you a trick and then sets you a challenge. Pass a challenge to win its
// badge and some star-bits; win all five and Bumble the bee gives you the Flower crown.
//   Hoot the owl:        the statue game. Freeze while she looks; crouch behind hay bales or in tall grass
//   Tortle the tortoise: tiptoe past the napping ducklings to tuck in Dot (sneaking is quiet)
//   Splash the frog:     reach the golden bell without the sprinklers soaking you (timing, like Klank's lasers)
//   Waddles the penguin: catch three fish with a borrowed rod (fishing)
//   Pip the bunny:       jump through the flower hoops and reach the finish flag before Pip does
// Bimble has its own little side-on engine (rooms, running and jumping, drawing). On Bimble your bear's S.x
// and S.y are its place in the room you're in: the ground is at y = 0 and up is minus. The owl and the
// sprinklers run on the shared clock, so everyone online sees the same thing.
const BIM_REWARD = 50, BIM_PRIZE = 100, RACE_SECS = 28, WAKE_R = 150, FISH_GOAL = 3;
const BIM_TEACH = ['hoot', 'tortle', 'splash', 'waddles', 'pip'];
// each challenge: its name, the badge it wins, and its colour
const BIM = {
  hoot:    { title: 'Statue game',      badge: 'Statue badge',    col: '#b38cff' },
  tortle:  { title: 'Tiptoe challenge', badge: 'Tiptoe badge',    col: '#5cc46a' },
  splash:  { title: 'Sprinkler dash',   badge: 'Sprinkler badge', col: '#4aa8de' },
  waddles: { title: 'Fishing lesson',   badge: 'Fishing badge',   col: '#ffb347' },
  pip:     { title: 'Ring race',        badge: 'Race badge',      col: '#ff8fb8' },
};
// running and jumping: run is times your walking speed (so hover boots and sneaking still count)
const BMP = { run: 1.3, jump: 760, grav: 1700, maxFall: 900, coyote: 0.1, buffer: 0.14, hw: 14, h: 62 };
const BM_JUMP = [' ', 'w', 'arrowup', 'z', 'k'];

// ---- the places ----
// Blocks are solid: ground, hills, hedges, hay bales, the bell's stage. Ledges (logs, clouds, the dock, lily
// pads) you can jump up through and stand on. Portals: where they stand and where they lead.
const bmGround = (x0, x1, top = 0, kind = 'ground') => ({ x: x0, y: top, w: x1 - x0, h: 700 - top, kind });
const BM_ROOMS = {
  hub: {
    name: 'Bimble Meadow', w: 2760, spawn: 340,
    hello: 'Whoosh! Back in Bimble Meadow.',
    blocks: [bmGround(0, 2760), bmGround(1060, 1150, -40, 'hill'), bmGround(2420, 2560, -50, 'hill')],
    ledges: [{ x: 1380, y: -110, w: 110, kind: 'log' }, { x: 2040, y: -100, w: 110, kind: 'log' }],
    portals: [{ x: 920, to: 'hoot' }, { x: 1250, to: 'tortle' }, { x: 1580, to: 'splash' }, { x: 1910, to: 'waddles' }, { x: 2250, to: 'pip' }],
    friends: [{ id: 'bumble', x: 470, y: 0 }],
    board: { x: 600, y: 0 },
    hive: { x: 690 },
    trees: [1400, 1740, 2080, 2650],
  },
  hoot: {
    name: 'Hoot\'s Field', w: 1800, start: 300,
    hello: 'Whoosh! Hoot\'s Field. Hoot the owl is perched at the far end.',
    blocks: [bmGround(0, 1800), bmGround(1560, 1800, -50, 'hill'),
      { x: 640, y: -56, w: 86, h: 56, kind: 'bale' }, { x: 1000, y: -56, w: 86, h: 56, kind: 'bale' }, { x: 1320, y: -56, w: 86, h: 56, kind: 'bale' }],
    grass: [{ x: 420, w: 150 }, { x: 800, w: 130 }, { x: 1150, w: 120 }],
    portals: [{ x: 90, to: 'hub' }, { x: 1745, y: -50, to: 'hub' }],
    friends: [{ id: 'hoot', x: 1640, y: -50 }],
    trees: [230, 1480],
  },
  tortle: {
    name: 'Duckling Nursery', w: 2800, start: 380,
    hello: 'Whoosh! The Duckling Nursery. Shh! Tortle the tortoise is right here.',
    blocks: [bmGround(0, 2800), { x: 1080, y: -46, w: 60, h: 46, kind: 'hedge' }, bmGround(1240, 1420, -60, 'hill'), { x: 1940, y: -46, w: 60, h: 46, kind: 'hedge' }],
    ledges: [{ x: 1690, y: -95, w: 130, kind: 'log' }],
    ducklings: [[700, 0], [880, 0], [1330, -60], [1580, 0], [1755, -95], [2140, 0], [2330, 0], [2490, 0]],
    basket: { x: 2650, y: 0 },
    sign: { x: 315, y: 0 },
    portals: [{ x: 90, to: 'hub' }, { x: 2740, to: 'hub' }],
    friends: [{ id: 'tortle', x: 225, y: 0 }],
    trees: [520, 1010, 1500, 2240, 2580],
  },
  splash: {
    name: 'Sprinkler Garden', w: 2600, start: 380,
    hello: 'Whoosh! The Sprinkler Garden. Splash the frog is right here.',
    blocks: [bmGround(0, 2600), { x: 2250, y: -40, w: 350, h: 40, kind: 'stage' }],
    // tall sprinklers go on and off ("on" seconds of every "per", shifted by "ph"); little fountains never stop
    jets: [{ x: 640, per: 3.2, on: 1.6, ph: 0 }, { x: 790, little: true }, { x: 940, per: 3.6, on: 1.8, ph: 1.2 }, { x: 1260, per: 3.0, on: 1.5, ph: 2.0 },
      { x: 1410, little: true }, { x: 1560, per: 3.4, on: 1.9, ph: 0.6 }, { x: 1880, per: 4.0, on: 2.2, ph: 2.6 }, { x: 2010, little: true },
      { x: 2140, per: 3.0, on: 1.6, ph: 1.0 }],
    bell: { x: 2420, y: -40 },
    portals: [{ x: 90, to: 'hub' }, { x: 2545, y: -40, to: 'hub' }],
    friends: [{ id: 'splash', x: 250, y: 0 }],
    trees: [190, 470],
  },
  waddles: {
    name: 'Lily Pond', w: 2000, start: 600,
    hello: 'Whoosh! The Lily Pond. Waddles the penguin is by the dock.',
    blocks: [bmGround(0, 720), bmGround(1560, 2000), bmGround(720, 1560, 300, 'mud')],
    ledges: [{ x: 640, y: 0, w: 400, kind: 'dock' }, { x: 1120, y: 22, w: 120, kind: 'pad' }, { x: 1310, y: 22, w: 120, kind: 'pad' }],
    water: { x0: 720, x1: 1560, y: 26 },
    fish: { x: 1000, bob: 1085 },
    igloo: { x: 250 },
    portals: [{ x: 90, to: 'hub' }, { x: 1930, to: 'hub' }],
    friends: [{ id: 'waddles', x: 520, y: 0 }],
    trees: [1680, 1820],
  },
  pip: {
    name: 'Bunny Hills', w: 3700, start: 380,
    hello: 'Whoosh! The Bunny Hills. Pip the bunny is ready to race!',
    blocks: [bmGround(0, 3700), bmGround(600, 900, -70, 'hill'), bmGround(1160, 1260, -60, 'hill'), bmGround(1260, 1500, -130, 'hill'), bmGround(2620, 2900, -90, 'hill')],
    ledges: [{ x: 1600, y: -200, w: 140, kind: 'cloud' }, { x: 1850, y: -270, w: 140, kind: 'cloud' }, { x: 2120, y: -190, w: 150, kind: 'cloud' }, { x: 3010, y: -170, w: 160, kind: 'log' }],
    hoops: [[520, -40], [750, -170], [1080, -120], [1380, -230], [1670, -300], [1920, -370], [2420, -40], [3090, -270]],
    finish: { x: 3450 },
    portals: [{ x: 90, to: 'hub' }, { x: 3620, to: 'hub' }],
    friends: [{ id: 'pip', x: 240, y: 0 }],
    trees: [2250, 3300],
  },
};
const BM_IDS = Object.keys(BM_ROOMS);

// room: where you are. ch: the challenge you're doing ('' for none). n: fish caught or hoops passed. t: the
// race clock. tries: how many goes it took. wake: when each duckling falls back asleep. ding: when you rang
// the bell. calm: after a slip-up, a moment to let go of the keys before anyone can catch you again.
// vx, vy, ground...: your bear's running and jumping. cx, cy: the camera.
const B = { room: 'hub', ch: '', n: 0, t: 0, tries: 0, wake: [], ding: -9, calm: 0, missed: -9,
  vx: 0, vy: 0, ground: true, coyote: 0, buffer: 0, cut: true, landed: false, touchJump: false, castX: 0, cx: 0, cy: 0, snap: true };
const onBimble = () => P.id === 3;
const bmRoom = () => BM_ROOMS[B.room] || BM_ROOMS.hub;
const bmFriend = id => bmRoom().friends.find(f => f.id === id);
const badges = () => BIM_TEACH.filter(id => S.bimble[id]).length;
const bimFishing = () => onBimble() && B.ch === 'waddles';
const bimbleStatus = () => `${badges()}/5`;
const sneakKey = () => touch() ? 'tap Sneak' : 'hold Shift';
const grabKey = () => touch() ? 'tap Grab' : 'press E';
const jumpKey = () => touch() ? 'tap Jump' : 'press Space';
const capital = s => s[0].toUpperCase() + s.slice(1);
// the room another player is in: the number after the ";" in their look
const bmRoomOf = o => BM_IDS[+String(o.look || '').split(';')[1]] || 'hub';
const bmOthers = () => [...NET.others.values()].filter(o => o.pose && bmRoomOf(o) === B.room);

// arriving on Bimble (or loading a game there): always in Bimble Meadow, next to the ship
function bimReset() {
  Object.assign(B, { room: 'hub', ch: '', n: 0, t: 0, wake: [], vx: 0, vy: 0, ground: true, buffer: 0, coyote: 0, cut: true, snap: true });
  document.body.classList.toggle('bm', onBimble());
  if (onBimble()) { S.x = BM_ROOMS.hub.spawn; S.y = 0; }
}
// hop through a portal into another room
function bmGo(to, from) {
  if (B.ch) { B.ch = ''; B.n = 0; }
  R.fishing = null;
  B.room = to;
  const Rm = bmRoom(), p = to === 'hub' ? Rm.portals.find(q => q.to === from) || Rm.portals[0] : Rm.portals[0];
  S.x = p.x + 70; S.y = p.y || 0; R.dir = 1;
  Object.assign(B, { vx: 0, vy: 0, ground: true, buffer: 0, snap: true, wake: [] });
  R.caughtFlash = 0.6;
  toast(Rm.hello, 3.5);
}
// keys on Bimble: jump instead of the cloak, and the gadgets aren't needed
function bmKey(k) {
  if (BM_JUMP.includes(k)) { B.buffer = BMP.buffer; return true; }
  if (['q', 'f', 'r'].includes(k)) { toast('Nobody is chasing you on Bimble, so there\'s no need for gadgets here.'); return true; }
  return false;
}
{
  const jb = $('tJump');
  jb.addEventListener('pointerdown', e => { if (onBimble() && R.playing && !SW.on && !SF.on) { e.preventDefault(); B.buffer = BMP.buffer; B.touchJump = true; } });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => jb.addEventListener(ev, () => { B.touchJump = false; }));
}

// ---- the clock: Hoot's statue game and Splash's sprinklers ----
// every 8 seconds: Hoot counts with her back turned (3 to 5.5 seconds), ruffles her feathers as she turns
// (0.8 seconds: your warning), then looks until the 8 seconds are up
function owlPhase(t = S.time) {
  const k = Math.floor(t / 8), u = t - k * 8, count = 3 + (k * 7919 % 11) / 4;
  if (u < count) return { ph: 'count', since: u };
  if (u < count + 0.8) return { ph: 'turn', since: u - count };
  return { ph: 'look', since: u - count - 0.8 };
}
const sprayOn = (s, t = S.time) => s.little || wrap(t + s.ph, s.per) < s.on;
const spraySoon = s => !sprayOn(s) && sprayOn(s, S.time + 0.7);   // it dribbles just before it sprays
const jetTop = j => j.little ? -58 : -330;
const jetHits = j => sprayOn(j) && Math.abs(S.x - j.x) < 15 + BMP.hw && S.y > jetTop(j) && S.y - BMP.h < 0;

// ---- running and jumping ----
const bmOver = b => S.x + BMP.hw > b.x && S.x - BMP.hw < b.x + b.w && S.y > b.y && S.y - BMP.h < b.y + b.h;
function bmStep(h) {
  const Rm = bmRoom(), hw = BMP.hw;
  const ix = R.dialog ? 0 : inputDir().x, want = ix * speedOf() * BMP.run, a = (B.ground ? 2400 : 1500) * h;
  B.vx += clamp(want - B.vx, -a, a);
  if (Math.abs(ix) > 0.2) R.dir = ix > 0 ? 1 : -1;
  B.coyote = B.ground ? BMP.coyote : B.coyote - h;
  B.buffer -= h;
  if (B.buffer > 0 && B.coyote > 0 && !R.dialog) { B.vy = -BMP.jump; B.buffer = 0; B.coyote = 0; B.cut = false; B.ground = false; }
  const held = B.touchJump || BM_JUMP.some(k => keys[k]);
  if (!held && !B.cut && B.vy < 0) { B.vy *= 0.5; B.cut = true; }   // let go early for a little hop
  B.vy = Math.min(B.vy + BMP.grav * h, BMP.maxFall);
  // across, then up or down, stopping at anything solid
  const px = S.x;
  S.x += B.vx * h;
  for (const b of Rm.blocks) if (bmOver(b)) { S.x = B.vx > 0 ? b.x - hw - 0.01 : b.x + b.w + hw + 0.01; B.vx = 0; }
  S.x = clamp(S.x, 20, Rm.w - 20);
  const was = B.ground, py = S.y;
  S.y += B.vy * h; B.ground = false;
  for (const b of Rm.blocks) if (bmOver(b)) { if (B.vy >= 0) { S.y = b.y; B.ground = true; } else S.y = b.y + b.h + BMP.h; B.vy = 0; }
  if (B.vy >= 0) for (const l of Rm.ledges || []) if (S.x + hw > l.x && S.x - hw < l.x + l.w && py <= l.y + 0.01 && S.y >= l.y) { S.y = l.y; B.vy = 0; B.ground = true; }
  if (!was && B.ground) B.landed = true;
  // Pip's hoops: jump through the next one
  const hp = B.ch === 'pip' && Rm.hoops && Rm.hoops[B.n];
  if (hp && (px - hp[0]) * (S.x - hp[0]) <= 0 && Math.abs(S.y - 32 - hp[1]) < 34) {
    B.n++;
    toast(B.n < Rm.hoops.length ? `Hoop ${B.n}!` : 'All 8 hoops! Now run to the finish flag!', 1.5);
  }
}
function bmUpdate(dt) {
  R.t += dt;
  S.time += dt;
  R.sneak = !!(keys.shift || R.sneakToggle || keys.s || keys.arrowdown);
  if (R.caughtFlash > 0) R.caughtFlash -= dt;
  B.landed = false;
  const n = Math.max(1, Math.ceil(dt * 120));
  for (let i = 0; i < n; i++) bmStep(dt / n);
  R.moving = B.ground && Math.abs(B.vx) > 20;
  if (R.moving) R.walk += dt * (R.sneak ? 6 : 11);
  const Rm = bmRoom(), wt = Rm.water;
  // fell in the pond: Waddles fishes you out
  if (wt && S.x > wt.x0 && S.x < wt.x1 && S.y > wt.y + 24) {
    S.x = Rm.start; S.y = 0; B.vx = B.vy = 0; R.fishing = null; R.caughtFlash = 0.5;
    toast('Splash! You fell in the pond. Waddles helps you out and dries you off with a towel.', 3.5);
  }
  if (S.y > 600) { S.x = Rm.start || Rm.spawn; S.y = 0; B.vx = B.vy = 0; }
  if (R.fishing && Math.abs(S.x - B.castX) > 40) { R.fishing = null; toast('You put the rod away.'); }
  updateFishing(dt);
  bimbleTick(dt);
  bmCamera(dt);
}
// the camera follows your bear, keeping the ground low on the screen (above the touch buttons on a phone)
// Bimble shows more of the world than the top-down planets: at least 700 wide and 460 tall
const bmZoom = () => clamp(Math.min(cam.w / 700, cam.h / 460), 0.7, 1.6);
function bmCamera(dt, snap) {
  const Rm = bmRoom(), z = bmZoom(), vw = cam.w / z, vh = cam.h / z;
  const pad = (touch() ? 240 : 80) / z;
  const tx = Rm.w <= vw ? (Rm.w - vw) / 2 : clamp(S.x + R.dir * 50 - vw / 2, 0, Rm.w - vw);
  const ty = Math.min(pad - vh, S.y - 70 - vh * 0.3);
  const k = snap ? 1 : 1 - Math.exp(-dt * 5);
  B.cx += (tx - B.cx) * k; B.cy += (ty - B.cy) * k;
}
// the highest thing under a spot: where a shadow lands
function bmFloor(x, y) {
  const Rm = bmRoom();
  let best = 999;
  for (const b of [...Rm.blocks, ...(Rm.ledges || [])]) if (x > b.x && x < b.x + b.w && b.y >= y - 1 && b.y < best) best = b.y;
  return best;
}

// ---- what E (or Grab) does here ----
function bmTargets() {
  const Rm = bmRoom(), list = [];
  if (B.room === 'hub') {
    list.push({ x: SHIP.x, y: 0, r: 110, top: 100, label: 'Get in your ship', go: () => openDialog('ship') });
    list.push({ x: Rm.board.x, y: 0, r: 55, top: 110, label: 'Read the badge board', go: () => toast(BIM_TEACH.map(id => `${BIM[id].badge}: ${S.bimble[id] ? 'won!' : 'not yet'}`).join('. ') + '.', 5) });
  }
  for (const f of Rm.friends) if (!(B.ch === 'pip' && f.id === 'pip')) list.push({ x: f.x, y: f.y, r: 75, label: 'Talk to ' + friendAt(f.id).name, go: () => openDialog(f.id) });
  for (const p of Rm.portals) list.push({ x: p.x, y: p.y || 0, r: 50, top: 205, label: p.to === 'hub' ? 'Hop back to Bimble Meadow' : 'Hop into ' + BM_ROOMS[p.to].name, go: () => bmGo(p.to, B.room) });
  if (Rm.fish && (bimFishing() || S.owned.rod)) list.push({ x: Rm.fish.x, y: 0, r: 45, label: 'Fish', go: () => { B.castX = S.x; fish(); } });
  if (tradeReady()) for (const [uid, o] of NET.others) if (bmRoomOf(o) === B.room) list.push({ x: o.x, y: o.y, r: 70, label: 'Trade with ' + o.name, go: () => openTrade(uid) });
  return list;
}
function bmNearest() {
  let best = null, bd = 1e9;
  for (const t of bmTargets()) { const d = dist(S.x, S.y, t.x, t.y); if (d < t.r && d < bd) { bd = d; best = t; } }
  return best;
}

// ---- starting, slipping up, winning ----
const BIM_GO = {
  hoot: () => 'Run to Hoot while her back is turned. When she turns around: FREEZE! Or crouch behind a hay bale, or sneak into the tall grass.',
  tortle: () => `Tiptoe past the ducklings and tuck in Dot, in her basket at the far end. ${capital(sneakKey())} to sneak!`,
  splash: () => 'Get to the golden bell without getting wet. Wait for a gap, then dash! Hop over the little fountains.',
  waddles: () => `Walk to the end of the dock and ${grabKey()} to cast. When the bobber flashes, ${grabKey()} again!`,
  pip: () => 'Ready, steady, GO! Jump through the 8 glowing hoops and reach the finish flag before Pip does!',
};
function bimStart(id) {
  closeDialog();
  Object.assign(B, { ch: id, n: 0, t: 0, tries: 1, calm: R.t + 1, wake: [], missed: -9 });
  const Rm = BM_ROOMS[id];
  if (id !== 'waddles') { S.x = Rm.start; S.y = 0; B.vx = B.vy = 0; R.dir = 1; R.caughtFlash = 0.5; }
  R.fishing = null;
  toast(BIM_GO[id](), 5);
}
// you slipped up: back to the start for another go
function bimOops(msg) {
  B.tries++; B.calm = R.t + 1.5;
  S.x = bmRoom().start; S.y = 0; B.vx = B.vy = 0; R.dir = 1; R.caughtFlash = 0.5;
  toast(msg, 4);
}
function bimQuit(msg) { B.ch = ''; R.fishing = null; toast(msg, 4.5); }
const BIM_WIN = {
  hoot: n => `Tag! "Hoo-hoo, you got me!" laughs Hoot. ${n > 1 ? `It took you ${n} goes.` : 'First go!'} Remember: Zap-bots and aliens can't see you behind things, or in tall grass when you sneak, either.`,
  tortle: () => 'You tucked Dot in without a single quack. "Quiet as a feather," whispers Tortle. On Klank the Zap-bots hear footsteps too, so sneak whenever one is close.',
  splash: () => 'Ding ding! You rang the golden bell and stayed perfectly dry. "Ribbit-tastic!" says Splash. The laser beams on Klank blink on and off just like those sprinklers.',
  waddles: () => 'Three fish for the chicks\' supper! "You\'re a natural," says Waddles. With your own rod from Zip you can fish on any planet, and some fish only bite at night.',
  pip: (n, secs, best) => `You beat Pip to the finish flag in ${swTime(secs)}!${best ? ' That\'s your best time yet.' : ''} "Whoa, nobody's ever beaten me before!" gasps Pip.`,
};
function bimWin(id) {
  const first = !S.bimble[id], secs = B.t;
  S.bimble = { ...S.bimble, [id]: true };
  let best = false;
  if (id === 'pip' && !(S.bimble.raceBest <= secs)) { S.bimble.raceBest = secs; best = !first; }
  if (id === 'splash') B.ding = R.t;
  if (first) S.coins += BIM_REWARD;
  B.ch = ''; R.fishing = null;
  save();
  const name = friendAt(id).name, all = badges() === BIM_TEACH.length && !S.bimble.crown;
  showCard(`You passed the ${BIM[id].title}!`, BIM_WIN[id](B.tries, secs, best) +
    (first ? ` ${name} gives you the ${BIM[id].badge} and ${BIM_REWARD} star-bits.` : '') +
    (all ? ' That\'s all five badges! Hop back to Bimble Meadow and see Bumble: there\'s a prize waiting.' : first ? ` You have ${badges()} of 5 badges.` : ''), 'Yay!');
}
// Waddles' fishing lesson: you borrow a rod, and the fish go into Waddles' bucket, not your pouch
function bimCaught() {
  B.n++;
  if (B.n >= FISH_GOAL) return bimWin('waddles');
  toast(`You caught a fish! Waddles pops it in her bucket. That's ${B.n} of ${FISH_GOAL}. ${capital(grabKey())} to cast again.`, 3.5);
}
// can Hoot see you? Not if you sneak in tall grass, or crouch behind a hay bale (she looks over the top)
const bmInGrass = () => (bmRoom().grass || []).some(g => S.x > g.x && S.x < g.x + g.w);
const hootEye = () => { const h = BM_ROOMS.hoot.friends[0]; return { x: h.x - 4, y: h.y - 36 }; };
function hootSees() {
  if (R.sneak && bmInGrass()) return false;
  const e = hootEye(), hx = S.x, hy = S.y - (R.sneak ? 46 : 58), n = Math.ceil(Math.abs(e.x - hx) / 8);
  return !BM_ROOMS.hoot.blocks.some(b => {
    if (b.kind !== 'bale') return false;
    for (let i = 0; i <= n; i++) { const x = e.x + (hx - e.x) * i / n, y = e.y + (hy - e.y) * i / n; if (x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h) return true; }
    return false;
  });
}
// every frame on Bimble
function bimbleTick(dt) {
  const Rm = bmRoom();
  // a duckling wakes up for a moment when a bear thumps past, or lands with a thump, without sneaking
  const loud = R.playing && !R.sneak && (R.moving || B.landed);
  (Rm.ducklings || []).forEach(([x, y], i) => {
    if (!loud || Math.abs(S.x - x) > WAKE_R || Math.abs(S.y - y) > 140 || B.ch === 'tortle') return;
    if (!(B.wake[i] > R.t)) B.wake[i] = R.t + 2.2;
  });
  if (!B.ch || !R.playing || R.dialog) return;
  if (B.ch === 'tortle') {
    if (R.t > B.calm && loud) {
      const i = Rm.ducklings.findIndex(([x, y]) => Math.abs(S.x - x) < WAKE_R && Math.abs(S.y - y) < 140);
      if (i >= 0) { B.wake[i] = R.t + 2.2; return bimOops(`Quack! You woke a duckling. Back to the start: ${sneakKey()} to tiptoe past them, even when you jump.`); }
    }
    if (dist(S.x, S.y, Rm.basket.x, Rm.basket.y) < 70) bimWin('tortle');
  } else if (B.ch === 'hoot') {
    const o = owlPhase(), h = bmFriend('hoot');
    if (dist(S.x, S.y, h.x, h.y) < 115) return bimWin('hoot');
    const moving = Math.abs(B.vx) > 20 || !B.ground;
    if (o.ph === 'look' && o.since > 0.3 && moving && R.t > B.calm && hootSees())
      bimOops('Hoot saw you move! Back to the start line. Freeze when she turns around, or hide first.');
  } else if (B.ch === 'splash') {
    if (R.t > B.calm && Rm.jets.some(jetHits)) bimOops('Splash! You got soaked. Back to the start. Watch for the dribble: it comes just before the spray.');
    else if (dist(S.x, S.y, Rm.bell.x, Rm.bell.y) < 70) bimWin('splash');
  } else if (B.ch === 'pip') {
    B.t += dt;
    if (S.x >= Rm.finish.x) {
      if (B.n >= Rm.hoops.length) return bimWin('pip');
      if (R.t > B.missed) { B.missed = R.t + 4; toast(`You missed hoop ${B.n + 1}! Go back and jump through it.`, 3); }
    }
    if (B.t > RACE_SECS) bimQuit(`Pip got to the finish flag first! ${B.n >= Rm.hoops.length ? 'You got through every hoop, so nearly!' : `You got through ${B.n} of ${Rm.hoops.length} hoops.`} Talk to Pip to race again.`);
  }
}

// ---- talking: Bumble, and the five teachers ----
const BIM_LESSON = {
  hoot: () => 'Hoo-hoo! I\'m Hoot, and I LOVE playing statues. I count with my back to you while you run towards me. When I turn around, FREEZE! If I see you move, even a jump, back to the start you go. ' +
    `My secret: I can't see through hay bales. Crouch down behind one (${sneakKey()} to sneak) and I'll never spot you. Sneaking in the tall grass hides you too. Zap-bots can't see through things either!`,
  tortle: () => 'Shh, not so loud! I\'m Tortle, and these are my ducklings, having their nap. Big bear feet go thump, thump, thump, ' +
    `but when you sneak (${sneakKey()}) you're as quiet as a feather. Landing from a jump goes THUMP too, unless you're sneaking. ` +
    'The littlest one, Dot, has kicked off her blanket in her basket at the far end. Can you tiptoe all the way there and tuck her in, without waking anyone?',
  splash: () => 'Ribbit! I\'m Splash. The sprinklers in my garden go on and off, on and off. Can you get to the golden bell at the far end without getting wet? ' +
    `Watch closely: a sprinkler dribbles just before it sprays. Wait for a gap, then dash! The little fountains never stop, so ${jumpKey()} to hop over them. The laser beams on Klank blink just like this.`,
  waddles: () => `Hello there! I'm Waddles. Shall I teach you to fish? ${S.owned.rod ? 'Bring your own rod.' : 'You can borrow my spare rod.'} ` +
    `Walk to the end of the dock and ${grabKey()} to cast. Then wait... wait... When the bobber flashes green, ${grabKey()} again, quick! ` +
    'Too soon and the fish swims off, too slow and it gets away. Catch 3 fish for my chicks\' supper! And mind you don\'t fall in.',
  pip: () => 'Hi hi hi! I\'m Pip, the fastest bunny on Bimble! Race me to the finish flag! On the way, jump through all 8 of my flower hoops, in order. If I get to the flag first, I win! ' +
    `The next hoop glows, and an arrow points the way. Hold ${touch() ? 'Jump' : 'Space'} for a big jump. Hover boots from Zip make you super speedy!`,
};
const BIM_AGAIN = {
  hoot: () => 'Hoo-hoo! Another game of statues?',
  tortle: () => 'Dot is fast asleep, all tucked in. Thank you! Would you like to tiptoe through again?',
  splash: () => 'Ribbit! The sprinklers are ready when you are.',
  waddles: () => 'Hello again! My chicks loved those fish. Fancy another lesson?',
  pip: () => `Your best time is ${swTime(S.bimble.raceBest || 0)}. Can you beat me even faster?`,
};
const BIM_TIP = {
  hoot: 'Watch my feathers! They ruffle just before I turn around. That\'s your moment to stop. The dark patch behind each hay bale is where I can\'t see a crouching bear.',
  tortle: 'The dotted lines around the ducklings show how far they can hear you. Quiet paws from Bix, on Frozzle, let you sneak almost as fast as you walk.',
  splash: 'Stand still in a dry spot between two sprinklers, and wait until the next one stops. Then go!',
  waddles: 'You can hop across the lily pads to the far side of the pond. And some fish only bite at night: on Zibbo, the Comet Carp only comes up after dark!',
  pip: 'Tap jump for a little hop and hold it for a big one. Run up the hills and across the clouds to reach the high hoops. Hover boots make you even faster!',
};
const BIM_WHERE = {
  hoot: 'Hoot the owl plays statues in Hoot\'s Field: hop into the first portal.',
  tortle: 'Tortle the tortoise looks after the ducklings in the Duckling Nursery: the second portal.',
  splash: 'Splash the frog lives in the Sprinkler Garden: the third portal.',
  waddles: 'Waddles the penguin fishes at the Lily Pond: the fourth portal.',
  pip: 'Pip the bunny races in the Bunny Hills: the fifth portal.',
};
function bimbleDialog(id, extra) {
  if (id === 'bumble') return bumbleDialog(extra);
  const T = BIM[id], done = S.bimble[id];
  const opts = B.ch === id
    ? [{ label: `Stop the ${T.title}`, fn: () => { closeDialog(); bimQuit(`You stopped the ${T.title}.`); } }]
    : [{ label: `${done ? 'Play' : 'Start'} the ${T.title}`, sub: done ? 'Just for fun' : `Win the ${T.badge} and ${BIM_REWARD} star-bits`, buy: true, fn: () => bimStart(id) }];
  opts.push({ label: 'Teach me again', fn: () => renderDialog(BIM_LESSON[id]()) }, { label: 'Any tips?', fn: () => renderDialog(BIM_TIP[id]) });
  say(extra || (B.ch === id ? 'You can do it! Keep going.' : done ? BIM_AGAIN[id]() : BIM_LESSON[id]()), opts);
}
function bumbleDialog(extra) {
  const n = badges(), prize = n === BIM_TEACH.length && !S.bimble.crown, next = BIM_TEACH.find(k => !S.bimble[k]);
  const opts = [];
  if (prize) opts.push({ label: 'Take your prize', sub: 'For winning all five badges', buy: true, fn: bimPrize });
  opts.push({ label: 'Where is everyone?', fn: () => renderDialog(BIM_TEACH.map(k => BIM_WHERE[k] + (S.bimble[k] ? ' (Badge won!)' : '')).join(' ')) });
  opts.push({ label: 'How do I jump?', fn: () => renderDialog(`Bzzz! ${capital(jumpKey())} to jump (or W, or the up arrow). Hold it for a big jump. ${capital(sneakKey())} to sneak, and ${grabKey()} at a portal to hop in.`) });
  opts.push({ label: 'Why are there no Zap-bots here?', fn: () => renderDialog('The Overbot never found Bimble! We\'re too small and too far away. So we spend our days teaching each other tricks and having picnics. Bzzz!') });
  const text = S.talked.bumble === 1 && !n
    ? 'Bzzz! Welcome to Bimble! I\'m Bumble. There are no Zap-bots here, ever: just friends who love to teach. See those five portals? Each one leads to a friend with a lesson and a challenge for you. ' +
      `Pass a challenge to win a badge and ${BIM_REWARD} star-bits. Win all five badges and I'll give you something very special! ${BIM_WHERE.hoot}`
    : prize ? 'Bzzz bzzz! All five badges! You\'re a Bimble champion! I have something for you.'
    : S.bimble.crown ? 'Bzzz! Hello again, champion! Every friend on Bimble is still talking about you.'
    : `You have ${n} of 5 badges. ${BIM_WHERE[next]}`;
  say(extra || text, opts);
}
function bimPrize() {
  if (S.bimble.crown) return;
  S.bimble = { ...S.bimble, crown: true }; S.costumes = { ...S.costumes, crown: true }; S.coins += BIM_PRIZE;
  save(); closeDialog();
  showCard('Bimble champion!', 'Bumble buzzes three happy loops around your head, and every friend on Bimble cheers. Then Bumble hands you a crown woven from Bimble flowers: the Flower crown! ' +
    `Put it on from the Menu, under Costume. And here are ${BIM_PRIZE} star-bits too. Come back and play any time!`, 'Thank you!');
}

// ---- drawing ----
const worldView = () => ctx.setTransform(cam.dpr * cam.z, 0, 0, cam.dpr * cam.z, -cam.x * cam.z * cam.dpr, -cam.y * cam.z * cam.dpr);
const bmSeen = (x0, x1) => x1 > cam.x - 60 && x0 < cam.x + cam.w / cam.z + 60;
function bmRender() {
  const Rm = bmRoom(), z0 = cam.z;
  if (B.snap) { bmCamera(0, true); B.snap = false; }
  cam.x = B.cx; cam.y = B.cy; cam.z = bmZoom();
  bmSky();
  worldView();
  bmBack(Rm);
  if (Rm.water) bmFishes(Rm);
  Rm.blocks.forEach(b => bmSeen(b.x, b.x + b.w) && bmBlock(b));
  (Rm.ledges || []).forEach(l => l.kind !== 'pad' && bmSeen(l.x, l.x + l.w) && bmLedge(l));
  if (Rm.water) bmWater(Rm);
  (Rm.ledges || []).forEach(l => l.kind === 'pad' && bmSeen(l.x, l.x + l.w) && bmLedge(l));
  bmThings(Rm);
  Rm.portals.forEach(p => bmSeen(p.x - 60, p.x + 60) && bmPortal(p));
  if (B.room === 'hub') { drawShip(); drawBoard(Rm.board.x, Rm.board.y); }
  for (const f of Rm.friends) if (!(B.ch === 'pip' && f.id === 'pip') && bmSeen(f.x - 40, f.x + 40)) { shadow(f.x, f.y, 18, 6); drawFriend(ctx, f.id, f.x, f.y); }
  if (B.ch === 'pip' && B.room === 'pip') bmPipRunner(Rm);
  if (B.room === 'hoot') bmHootLight(Rm);
  for (const o of bmOthers()) bmBear(o.x, o.y, { pose: o.pose, alpha: o.pose.ghost ? 0.35 : 1 });
  const alpha = cloaked() ? 0.28 + Math.sin(R.t * 12) * 0.06 : R.sneak && bmInGrass() ? 0.55 : R.t < R.mechSafe && Math.sin(R.t * 30) > 0 ? 0.45 : 1;
  bmBear(S.x, S.y, { alpha }, B.ground);
  (Rm.grass || []).forEach(g => bmSeen(g.x, g.x + g.w) && bmTallGrass(g));   // in front of the bears, so you hide in it
  if (R.fishing && Rm.fish) bmBobber(Rm);
  drawNight(bmGlows(Rm));
  worldView();
  if (netOnline()) netLabels(bmOthers());
  drawActLabel(R.playing && !R.dialog && !R.fishing && bmNearest());
  if (R.playing) netEdgeMarkers(bmOthers());
  drawBimbleHud();
  if (R.caughtFlash > 0) { ctx.fillStyle = `rgba(255,255,255,${R.caughtFlash / 1.2})`; ctx.fillRect(0, 0, cam.w, cam.h); }
  cam.z = z0;   // the other planets keep their own zoom
}
// a bear, with its shadow on whatever is under it
function bmBear(x, y, opts, grounded) {
  const fy = grounded ? y : bmFloor(x, y), up = clamp((fy - y) / 200, 0, 1);
  if (fy < 900) { ctx.fillStyle = `rgba(20,40,50,${0.25 * (1 - up)})`; ctx.beginPath(); ctx.ellipse(x + 4, fy + 2, 20 * (1 - up * 0.5), 6, 0, 0, 7); ctx.fill(); }
  drawBear(ctx, x, y, { ...opts, noShadow: true });
}
// the sky, the sun or moon, drifting clouds, and two rows of faraway hills that move slower than you
function bmSky() {
  ctx.setTransform(cam.dpr, 0, 0, cam.dpr, 0, 0);
  const p = (S.time % DAY_LEN) / DAY_LEN, dark = darkness();
  const warm = p > 0.5 && p < 0.66 ? Math.sin((p - 0.5) / 0.16 * Math.PI) : p > 0.9 ? Math.sin((p - 0.9) / 0.1 * Math.PI) : 0;
  const g = ctx.createLinearGradient(0, 0, 0, cam.h);
  g.addColorStop(0, bmMix('#6fc0f2', '#f2937a', warm)); g.addColorStop(1, bmMix('#d6f2ff', '#ffe3b3', warm));
  ctx.fillStyle = g; ctx.fillRect(0, 0, cam.w, cam.h);
  if (dark > 0.2) {   // stars
    ctx.fillStyle = `rgba(255,255,240,${Math.min(1, dark * 1.6)})`;
    for (let i = 0; i < 50; i++) { const x = (i * 397 + 50) % cam.w, y = (i * 211) % (cam.h * 0.6); ctx.beginPath(); ctx.arc(x, y, i % 3 ? 1.2 : 2, 0, 7); ctx.fill(); }
  }
  const sx = cam.w * 0.8, sy = 70;
  ctx.fillStyle = dark > 0.3 ? '#fff6d8' : '#fff3a0';
  ctx.beginPath(); ctx.arc(sx, sy, 30, 0, 7); ctx.fill();
  if (dark > 0.3) { ctx.fillStyle = bmMix('#6fc0f2', '#f2937a', warm); ctx.beginPath(); ctx.arc(sx + 12, sy - 8, 26, 0, 7); ctx.fill(); }
  else { ctx.fillStyle = 'rgba(255,243,160,.25)'; ctx.beginPath(); ctx.arc(sx, sy, 46, 0, 7); ctx.fill(); }
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  for (let i = 0; i < 6; i++) {
    const span = cam.w + 300, x = ((i * 431 - cam.x * cam.z * 0.12 + R.t * 9) % span + span) % span - 150, y = 50 + (i * 67) % 150;
    for (const [dx, dy, r] of [[0, 0, 22], [24, -10, 28], [52, 0, 22], [26, 8, 20]]) { ctx.beginPath(); ctx.arc(x + dx, y + dy, r, 0, 7); ctx.fill(); }
  }
  const gy = -cam.y * cam.z, mid = cam.h * 0.45;
  bmHills(0.25, mid + (gy - mid) * 0.55, 95, '#b7e3aa', 1);
  bmHills(0.5, mid + (gy - mid) * 0.8, 60, '#9cd696', 2.3);
}
function bmHills(par, base, amp, col, k) {
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, cam.h);
  for (let sx = 0; sx <= cam.w + 8; sx += 8) {
    const u = sx / cam.z + cam.x * par;
    ctx.lineTo(sx, base - amp * cam.z * (0.6 + 0.25 * Math.sin(u / 180 + k) + 0.15 * Math.sin(u / 67 + k * 2)));
  }
  ctx.lineTo(cam.w, cam.h); ctx.fill();
}
function bmMix(a, b, k) {
  const A = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16)), C = [1, 3, 5].map(i => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${A.map((v, i) => Math.round(v + (C[i] - v) * k)).join(',')})`;
}
// trees, houses and signs behind everything
function bmBack(Rm) {
  for (const x of Rm.trees || []) if (bmSeen(x - 80, x + 80)) {
    const s = 0.9 + (x * 7 % 5) / 10;
    drawBlossomTree({ x, y: bmFloor(x, -999), s, cap: P.look.caps[x % P.look.caps.length], spots: (x % 97) / 97 });
  }
  if (Rm.hive) drawHouse({ kind: 'dome', x: Rm.hive.x, y: -90, w: 110, h: 90, color: '#ffd6a5' });
  if (Rm.igloo) drawHouse({ kind: 'dome', x: Rm.igloo.x, y: -100, w: 130, h: 100, color: '#cfe8ff' });
  if (B.room === 'splash') {   // the garden fence
    ctx.fillStyle = '#e8c48f';
    ctx.fillRect(330, -58, 1880, 8); ctx.fillRect(330, -30, 1880, 8);
    for (let x = 340; x < 2210; x += 60) { ctx.fillStyle = '#d6ac70'; rrect(ctx, x, -76, 14, 76, [7, 7, 0, 0]); ctx.fill(); }
  }
  if (B.room === 'hub') bmSign(70, 0, 'Bimble Meadow');
  if (Rm.sign) drawNurserySign(Rm.sign.x, Rm.sign.y);
}
function bmSign(x, y, text, up = -70) {
  ctx.fillStyle = '#9a6b45'; ctx.fillRect(x - 3, y + up + 20, 6, -up - 20);
  ctx.font = '400 17px "Lilita One", Nunito, sans-serif'; ctx.textAlign = 'center';
  const w = ctx.measureText(text).width + 26;
  ctx.fillStyle = '#e9c48f'; rrect(ctx, x - w / 2, y + up - 8, w, 32, 9); ctx.fill();
  ctx.fillStyle = '#5a3a2a'; ctx.fillText(text, x, y + up + 14);
}
// ground and hills: dirt with a grassy top, tufts and flowers. Also hedges, hay bales and the bell's stage
function bmBlock(b) {
  if (b.kind === 'bale') return bmBale(b);
  if (b.kind === 'hedge') return bmHedge(b);
  if (b.kind === 'stage') return bmStage(b);
  const bottom = Math.min(b.y + b.h, cam.y + cam.h / cam.z + 10), hill = b.kind === 'hill';
  const x0 = Math.max(b.x, cam.x - 60), x1 = Math.min(b.x + b.w, cam.x + cam.w / cam.z + 60);
  if (b.kind === 'mud') { ctx.fillStyle = '#6b5a45'; ctx.fillRect(x0, b.y, x1 - x0, bottom - b.y); return; }
  ctx.fillStyle = '#b98a5e'; rrect(ctx, b.x, b.y, b.w, bottom - b.y, hill ? [26, 26, 0, 0] : 0); ctx.fill();
  ctx.fillStyle = '#a47650';
  for (let x = b.x + 20 + Math.max(0, Math.floor((x0 - b.x - 20) / 47)) * 47; x < x1 - 10; x += 47)
    for (let y = b.y + 42; y < bottom; y += 53) { ctx.beginPath(); ctx.ellipse(x + (y * 7 % 23), y, 7, 4, 0, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#62b956'; rrect(ctx, b.x - 2, b.y - 4, b.w + 4, 20, hill ? [24, 24, 8, 8] : 8); ctx.fill();
  ctx.fillStyle = '#8fdc78'; rrect(ctx, b.x - 2, b.y - 4, b.w + 4, 9, hill ? [24, 24, 0, 0] : [8, 8, 0, 0]); ctx.fill();
  for (let x = b.x + 14 + Math.max(0, Math.floor((x0 - b.x - 14) / 26)) * 26; x < Math.min(x1, b.x + b.w - 8); x += 26) {
    const k = (x * 7 + b.y) % 9;
    if (k < 2) {   // a flower
      ctx.strokeStyle = '#4f9a48'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, b.y); ctx.lineTo(x, b.y - 12); ctx.stroke();
      ctx.fillStyle = ['#ff8fb8', '#fff6ec', '#ffe36b', '#b49bff'][x % 4]; ctx.beginPath(); ctx.arc(x, b.y - 14, 4, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffd34a'; ctx.beginPath(); ctx.arc(x, b.y - 14, 1.6, 0, 7); ctx.fill();
    } else if (k < 6) {   // a tuft of grass
      ctx.strokeStyle = '#4f9a48'; ctx.lineWidth = 2; ctx.beginPath();
      ctx.moveTo(x - 4, b.y); ctx.lineTo(x - 6, b.y - 8); ctx.moveTo(x, b.y); ctx.lineTo(x, b.y - 11); ctx.moveTo(x + 4, b.y); ctx.lineTo(x + 6, b.y - 8); ctx.stroke();
    }
  }
}
function bmBale(b) {
  ctx.fillStyle = 'rgba(20,40,50,.18)'; ctx.beginPath(); ctx.ellipse(b.x + b.w / 2 + 6, b.y + b.h, b.w * 0.55, 7, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#f0c35a'; rrect(ctx, b.x, b.y, b.w, b.h, 12); ctx.fill();
  ctx.strokeStyle = '#d9a23a'; ctx.lineWidth = 2;
  for (let y = b.y + 12; y < b.y + b.h - 4; y += 9) { ctx.beginPath(); ctx.moveTo(b.x + 6, y); ctx.lineTo(b.x + b.w - 6, y + 2); ctx.stroke(); }
  ctx.fillStyle = '#b5772f'; ctx.fillRect(b.x + b.w * 0.27, b.y, 5, b.h); ctx.fillRect(b.x + b.w * 0.68, b.y, 5, b.h);
  ctx.fillStyle = 'rgba(255,255,255,.3)'; rrect(ctx, b.x + 8, b.y + 4, b.w - 16, 5, 3); ctx.fill();
}
function bmHedge(b) {
  ctx.fillStyle = '#3f8f4f'; rrect(ctx, b.x, b.y + 10, b.w, b.h - 10, 8); ctx.fill();
  for (const [col, r] of [['#3f8f4f', 1], ['#5fae6b', 0.7]]) {
    ctx.fillStyle = col; ctx.beginPath();
    for (let i = 0; i < 3; i++) { const x = b.x + b.w * (i + 0.5) / 3, y = b.y + 14 - (i === 1 ? 4 : 0), rr = b.w / 3.2 * r + 4; ctx.moveTo(x + rr, y); ctx.arc(x, y, rr, 0, 7); }
    ctx.fill();
  }
  ctx.fillStyle = '#ff8fb8'; ctx.beginPath(); ctx.arc(b.x + b.w * 0.3, b.y + 8, 3, 0, 7); ctx.arc(b.x + b.w * 0.75, b.y + 20, 3, 0, 7); ctx.fill();
}
function bmStage(b) {
  ctx.fillStyle = '#a8774a'; ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.strokeStyle = '#8a5a3b'; ctx.lineWidth = 2;
  for (let x = b.x + 25; x < b.x + b.w; x += 25) { ctx.beginPath(); ctx.moveTo(x, b.y + 10); ctx.lineTo(x, b.y + b.h); ctx.stroke(); }
  ctx.fillStyle = '#d9b486'; rrect(ctx, b.x - 6, b.y - 4, b.w + 12, 14, 5); ctx.fill();
}
// logs, clouds, the dock and lily pads: you can jump up through them and stand on top
function bmLedge(l) {
  const { x, y, w } = l;
  if (l.kind === 'log') {
    ctx.fillStyle = '#9a6b45'; rrect(ctx, x, y, w, 18, 9); ctx.fill();
    ctx.strokeStyle = '#7d5434'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 18, y + 7); ctx.lineTo(x + w * 0.6, y + 7); ctx.moveTo(x + w * 0.3, y + 12); ctx.lineTo(x + w - 20, y + 12); ctx.stroke();
    ctx.fillStyle = '#d9b486'; ctx.beginPath(); ctx.ellipse(x + w - 6, y + 9, 6, 9, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#b98a5e'; ctx.beginPath(); ctx.ellipse(x + w - 6, y + 9, 3, 5, 0, 0, 7); ctx.stroke();
  } else if (l.kind === 'cloud') {
    ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.beginPath();
    for (let i = 0; i <= 4; i++) { const cx = x + 14 + (w - 28) * i / 4, r = i % 2 ? 20 : 15; ctx.moveTo(cx + r, y + 10); ctx.arc(cx, y + 10, r, 0, 7); }
    ctx.fill();
    ctx.fillStyle = '#dbe9f7'; rrect(ctx, x + 6, y + 16, w - 12, 10, 5); ctx.fill();
  } else if (l.kind === 'dock') {
    ctx.fillStyle = '#8a5a3b';
    for (let px = x + 30; px < x + w; px += 90) ctx.fillRect(px, y + 10, 10, 160);
    ctx.fillStyle = '#c99a6b'; ctx.fillRect(x, y, w, 12);
    ctx.strokeStyle = '#a8774a'; ctx.lineWidth = 2;
    for (let px = x + 30; px < x + w; px += 30) { ctx.beginPath(); ctx.moveTo(px, y); ctx.lineTo(px, y + 12); ctx.stroke(); }
  } else if (l.kind === 'pad') {
    const bob = Math.sin(R.t * 2 + x) * 1.5;
    ctx.fillStyle = '#5fbf6a'; ctx.beginPath(); ctx.ellipse(x + w / 2, y + 4 + bob, w / 2, 8, 0, 0.25, Math.PI * 2 - 0.05); ctx.lineTo(x + w / 2, y + 4 + bob); ctx.fill();
    ctx.fillStyle = '#ff9ec7'; ctx.beginPath(); ctx.arc(x + w * 0.65, y - 1 + bob, 5, 0, 7); ctx.fill();
  }
}
// the Lily Pond's water, with fish swimming underneath
function bmFishes(Rm) {
  const { x0, x1, y } = Rm.water;
  for (let i = 0; i < 5; i++) {
    const span = x1 - x0 - 60, dir = i % 2 ? 1 : -1, k = ((R.t * (25 + i * 6) + i * 170) % span + span) % span;
    const fx = dir > 0 ? x0 + 30 + k : x1 - 30 - k, fy = y + 50 + i * 38;
    ctx.fillStyle = ['#ffb347', '#ff8fa3', '#ffe36b'][i % 3];
    ctx.beginPath(); ctx.ellipse(fx, fy, 15, 7, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(fx - dir * 12, fy); ctx.lineTo(fx - dir * 24, fy - 7); ctx.lineTo(fx - dir * 24, fy + 7); ctx.fill();
  }
}
function bmWater(Rm) {
  const { x0, x1, y } = Rm.water;
  ctx.fillStyle = 'rgba(74,168,222,.72)'; ctx.fillRect(x0, y, x1 - x0, 300 - y);
  ctx.strokeStyle = 'rgba(230,248,255,.85)'; ctx.lineWidth = 3; ctx.beginPath();
  for (let x = x0; x <= x1; x += 10) ctx.lineTo(x, y + Math.sin(x / 30 + R.t * 2) * 2);
  ctx.stroke();
}
// the challenges' things: the start line, sprinklers, ducklings, Dot, the bell, the hoops and the finish
function bmThings(Rm) {
  if (Rm.start && B.room !== 'waddles') bmFlagPost(Rm.start - 40, 'START', '#fff7ea');
  (Rm.jets || []).forEach(j => bmSeen(j.x - 40, j.x + 40) && bmJet(j));
  if (Rm.ducklings) {
    if (B.ch === 'tortle') {   // how far each duckling can hear you
      ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2.5; ctx.setLineDash([8, 9]);
      for (const [x, y] of Rm.ducklings) if (bmSeen(x - WAKE_R, x + WAKE_R)) { ctx.beginPath(); ctx.ellipse(x, y, WAKE_R, 110, 0, Math.PI, 0); ctx.stroke(); }
      ctx.setLineDash([]);
    }
    Rm.ducklings.forEach((d, i) => bmSeen(d[0] - 40, d[0] + 40) && drawDuckling(d, i));
    drawBasket(Rm.basket.x, Rm.basket.y);
  }
  if (Rm.bell) drawBell(Rm.bell.x, Rm.bell.y);
  if (Rm.hoops) {
    Rm.hoops.forEach((h, i) => bmSeen(h[0] - 40, h[0] + 40) && bmHoop(h, i));
    bmFlagPost(Rm.finish.x, 'FINISH', '#ffe36b', true);
  }
}
function bmFlagPost(x, text, col, checks) {
  ctx.fillStyle = '#9a6b45'; ctx.fillRect(x - 3, -110, 6, 110);
  if (checks) {
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) { ctx.fillStyle = (r + c) % 2 ? '#1a1a2e' : '#fff7ea'; ctx.fillRect(x + 3 + c * 9, -110 + r * 9 + Math.sin(R.t * 4 + c) * 1.5, 9, 9); }
  } else { ctx.fillStyle = '#ff8fb8'; ctx.beginPath(); ctx.moveTo(x + 3, -110); ctx.lineTo(x + 46, -96); ctx.lineTo(x + 3, -82); ctx.fill(); }
  ctx.font = '400 16px "Lilita One", Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(40,90,60,.8)'; ctx.lineWidth = 4; ctx.strokeText(text, x, -122); ctx.fillStyle = col; ctx.fillText(text, x, -122);
}
function bmJet(j) {
  const { x } = j, on = sprayOn(j), top = jetTop(j), wob = Math.sin(R.t * 18 + x) * 3;
  if (on) {
    const g = ctx.createLinearGradient(0, top, 0, 0);
    g.addColorStop(0, 'rgba(170,225,255,.1)'); g.addColorStop(0.25, 'rgba(150,215,255,.75)'); g.addColorStop(1, 'rgba(110,195,250,.85)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 6, -14);
    ctx.lineTo(x - 15 - wob, top + 24); ctx.quadraticCurveTo(x, top - 14, x + 15 + wob, top + 24); ctx.lineTo(x + 6, -14); ctx.fill();
    ctx.fillStyle = 'rgba(235,250,255,.95)';
    for (let i = 0; i < 12; i++) {   // drops falling off the top
      const k = (R.t * 1.3 + i / 12) % 1, side = i % 2 ? 1 : -1;
      ctx.beginPath(); ctx.arc(x + side * (10 + k * 34), top + 20 + k * k * (-top - 20), 2.6, 0, 7); ctx.fill();
    }
  } else {
    ctx.strokeStyle = 'rgba(60,130,190,.4)'; ctx.lineWidth = 2.5; ctx.setLineDash([8, 10]);   // where the water goes
    ctx.beginPath(); ctx.moveTo(x - 15, -16); ctx.lineTo(x - 15, top + 24); ctx.moveTo(x + 15, -16); ctx.lineTo(x + 15, top + 24); ctx.stroke(); ctx.setLineDash([]);
    if (spraySoon(j)) {
      ctx.fillStyle = 'rgba(120,200,255,.85)';
      for (let i = 0; i < 4; i++) { const k = (R.t * 3 + i / 4) % 1; ctx.beginPath(); ctx.arc(x + (i - 1.5) * 5, -18 - k * 22, 2.8, 0, 7); ctx.fill(); }
    }
  }
  ctx.fillStyle = '#8a8f99'; rrect(ctx, x - 8, -14, 16, 16, 4); ctx.fill();
  ctx.fillStyle = on ? '#7fd6ff' : '#4a7fa8'; rrect(ctx, x - 11, -19, 22, 7, 3); ctx.fill();
}
// a flower hoop in the air: jump through it. The next one glows
function bmHoop([x, y], i) {
  const next = B.ch === 'pip' && i === B.n, done = B.ch === 'pip' && i < B.n;
  ctx.globalAlpha = done ? 0.35 : 1;
  if (y > -60) { ctx.fillStyle = '#b98a5e'; ctx.fillRect(x - 3, y + 34, 6, -y - 34); }
  const cy = y + (next ? Math.sin(R.t * 4) * 3 : 0);
  ctx.strokeStyle = next ? '#ffe36b' : '#6cc46f'; ctx.lineWidth = next ? 8 : 6;
  ctx.beginPath(); ctx.ellipse(x, cy, 15, 36, 0, 0, 7); ctx.stroke();
  for (let j = 0; j < 8; j++) {
    const a = j * Math.PI / 4 + 0.3;
    ctx.fillStyle = ['#ff8fa3', '#fff', '#b49bff', '#ffe36b'][(j + i) % 4]; ctx.beginPath(); ctx.arc(x + Math.cos(a) * 15, cy + Math.sin(a) * 36, 4, 0, 7); ctx.fill();
  }
  ctx.font = '800 15px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(40,90,60,.85)'; ctx.lineWidth = 4; ctx.strokeText(String(i + 1), x, cy - 46);
  ctx.fillStyle = next ? '#ffe36b' : '#fff7ea'; ctx.fillText(String(i + 1), x, cy - 46);
  ctx.globalAlpha = 1;
}
// Pip, racing along the course: Pip reaches the finish flag just as the time runs out
function bmPipRunner(Rm) {
  const pts = [[Rm.start, 0], ...Rm.hoops.map(([x, y]) => [x, y + 32]), [Rm.finish.x + 30, 0]];
  const len = pts.slice(1).map((p, i) => dist(p[0], p[1], pts[i][0], pts[i][1])), total = len.reduce((a, b) => a + b, 0);
  let d = clamp(B.t / RACE_SECS, 0, 1) * total, i = 0;
  while (i < len.length - 1 && d > len[i]) { d -= len[i]; i++; }
  const k = len[i] ? d / len[i] : 0, x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k;
  drawFriend(ctx, 'pip', x, y - Math.abs(Math.sin(R.t * 7)) * 12);
}
// Hoot's light while she looks, and the dark patch behind each hay bale where a crouching bear is hidden
function bmHootLight(Rm) {
  if (B.ch !== 'hoot') return;
  const o = owlPhase();
  if (o.ph === 'count') return;
  const e = hootEye(), a = o.ph === 'look' ? 0.2 : Math.sin(R.t * 20) > 0 ? 0.14 : 0.04;
  ctx.fillStyle = `rgba(255,236,140,${a})`;
  ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(cam.x - 60, e.y - 300); ctx.lineTo(cam.x - 60, 20); ctx.lineTo(e.x - 40, 20); ctx.closePath(); ctx.fill();
  // stand with your feet in the dark patch and sneak, and your head is below Hoot's line of sight
  ctx.fillStyle = 'rgba(70,50,110,.25)';
  for (const b of Rm.blocks) {
    if (b.kind !== 'bale') continue;
    const s = (b.y - e.y) / (e.x - b.x), reach = (-46 - b.y) / s - BMP.hw;
    ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - reach, b.y + s * reach); ctx.lineTo(b.x - reach, 0); ctx.lineTo(b.x, 0); ctx.closePath(); ctx.fill();
  }
}
function bmTallGrass(g) {
  for (let x = g.x + 6; x < g.x + g.w; x += 9) {
    const h = 62 + (x * 13 % 19), sway = Math.sin(R.t * 1.6 + x / 40) * 4;
    ctx.fillStyle = (x / 9 | 0) % 2 ? '#5fae6b' : '#7fcf7a';
    ctx.beginPath(); ctx.moveTo(x - 6, 2); ctx.quadraticCurveTo(x - 2, -h * 0.6, x + sway, -h); ctx.quadraticCurveTo(x + 2, -h * 0.5, x + 6, 2); ctx.fill();
    if (x % 4 < 1) { ctx.fillStyle = '#ffe36b'; ctx.beginPath(); ctx.arc(x + sway, -h - 2, 3, 0, 7); ctx.fill(); }
  }
}
function bmBobber(Rm) {
  const bx = Rm.fish.bob, by = Rm.water.y + Math.sin(R.t * 4) * 2, bite = R.fishing.phase === 'bite';
  ctx.strokeStyle = '#7d5434'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(S.x + 8, S.y - 30); ctx.lineTo(S.x + 40, S.y - 78); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(S.x + 40, S.y - 78); ctx.quadraticCurveTo(bx - 20, S.y - 70, bx, by); ctx.stroke();
  ctx.fillStyle = bite ? '#d8f26a' : '#ff5c5c'; ctx.beginPath(); ctx.arc(bx, by + (bite ? 4 : 0), bite ? 9 : 6, 0, 7); ctx.fill();
  if (bite) { ctx.strokeStyle = '#d8f26a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(bx, by + 4, 16 + (R.t * 40) % 14, 5 + (R.t * 12) % 4, 0, 0, 7); ctx.stroke(); }
}
// a portal: a swirling ring in the colour of the place it leads to, with who's there on a sign above
function bmPortal(p) {
  const x = p.x, y = p.y || 0, home = p.to === 'hub', col = home ? '#7fcf6a' : BIM[p.to].col, t = R.t, cy = y - 66;
  ctx.fillStyle = '#8e8aa8'; rrect(ctx, x - 42, y - 12, 84, 14, 7); ctx.fill();
  ctx.fillStyle = '#b3afcc'; rrect(ctx, x - 42, y - 12, 84, 6, 3); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.ellipse(x, cy, 32, 52, 0, 0, 7); ctx.clip();
  ctx.fillStyle = '#1d1550'; ctx.fillRect(x - 40, cy - 60, 80, 120);
  ctx.lineWidth = 4; ctx.lineCap = 'round';
  [col, '#fff7ea', col, '#ffe36b'].forEach((c, k) => {
    ctx.strokeStyle = c; ctx.globalAlpha = 0.75; ctx.beginPath();
    for (let a = 0.3; a < 6.5; a += 0.25) { const ang = a + t * 2.2 + k * Math.PI / 2; ctx.lineTo(x + Math.cos(ang) * a * 5, cy + Math.sin(ang) * a * 8); }
    ctx.stroke();
  });
  ctx.restore();
  ctx.lineWidth = 8; ctx.strokeStyle = col; ctx.beginPath(); ctx.ellipse(x, cy, 34, 54, 0, 0, 7); ctx.stroke();
  ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.ellipse(x, cy, 34, 54, 0, 0, 7); ctx.stroke();
  const sy = y - 150;
  ctx.fillStyle = '#fff7ea'; ctx.beginPath(); ctx.arc(x, sy, 25, 0, 7); ctx.fill();
  ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.stroke();
  ctx.save(); ctx.beginPath(); ctx.arc(x, sy, 23, 0, 7); ctx.clip();
  ctx.translate(x, sy + 17); ctx.scale(0.55, 0.55); drawFriend(ctx, home ? 'bumble' : p.to, 0, 0); ctx.restore();
  const name = home ? 'Bimble Meadow' : BM_ROOMS[p.to].name;
  ctx.font = '400 15px "Lilita One", Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(40,90,60,.85)'; ctx.lineWidth = 4; ctx.strokeText(name, x, sy - 33); ctx.fillStyle = '#fff7ea'; ctx.fillText(name, x, sy - 33);
  if (!home && S.bimble[p.to]) starShape(ctx, x + 24, sy - 18, 9, '#ffe36b', '#b8860b');
}
function bmGlows(Rm) {
  if (!darkness()) return [];
  const g = [[S.x, S.y - 30, 110, 'rgba(255,240,200,.28)']];
  Rm.portals.forEach(p => g.push([p.x, (p.y || 0) - 66, 100, 'rgba(210,170,255,.5)']));
  Rm.friends.forEach(f => g.push([f.x, f.y - 20, 70, 'rgba(255,240,200,.3)']));
  if (B.room === 'hub') g.push([SHIP.x, SHIP.y, 120, 'rgba(180,220,255,.3)'], [Rm.board.x, -70, 70, 'rgba(255,240,200,.35)']);
  if (Rm.bell) g.push([Rm.bell.x, Rm.bell.y - 60, 90, 'rgba(255,227,107,.45)']);
  const h = B.ch === 'pip' && Rm.hoops && Rm.hoops[B.n];
  if (h) g.push([h[0], h[1], 90, 'rgba(255,227,107,.55)']);
  return g;
}
function bubble(text, x, y) {   // a little speech bubble
  ctx.font = '800 13px Nunito, sans-serif'; ctx.textAlign = 'center';
  const w = ctx.measureText(text).width + 16;
  ctx.fillStyle = '#fff'; rrect(ctx, x - w / 2, y - 14, w, 22, 11); ctx.fill();
  ctx.fillStyle = '#1a1a2e'; ctx.fillText(text, x, y + 2);
}
function drawDuckling([x, y], i) {
  const awake = B.wake[i] > R.t, hop = awake ? Math.abs(Math.sin(R.t * 14)) * 4 : 0;
  ctx.fillStyle = '#b98a5e'; ctx.beginPath(); ctx.ellipse(x, y - 4, 20, 8, 0, 0, 7); ctx.fill();   // the nest
  ctx.fillStyle = '#d9b486'; ctx.beginPath(); ctx.ellipse(x, y - 7, 15, 5, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffe36b'; ctx.beginPath(); ctx.ellipse(x, y - 13 - hop, 10, 8, 0, 0, 7); ctx.fill();
  const hx = x + (awake ? 7 : 6), hy = awake ? y - 24 - hop : y - 15;   // asleep: head tucked down
  ctx.beginPath(); ctx.arc(hx, hy, 6, 0, 7); ctx.fill();
  ctx.fillStyle = '#ff9a3d'; ctx.beginPath(); ctx.ellipse(hx + 6, hy + 1, 3.5, 2, 0, 0, 7); ctx.fill();
  if (awake) {
    ctx.fillStyle = '#1a1a2e'; ctx.beginPath(); ctx.arc(hx + 2, hy - 1.5, 1.6, 0, 7); ctx.fill();
    ctx.fillStyle = '#f5cf3a'; ctx.beginPath(); ctx.ellipse(x - 8, y - 15 - hop, 6, 3, Math.sin(R.t * 24) * 0.8, 0, 7); ctx.fill();
    bubble('Quack!', x, y - 48);
  } else {
    ctx.strokeStyle = '#1a1a2e'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(hx + 2, hy - 1, 1.6, 0.2, Math.PI - 0.2); ctx.stroke();
    const k = (R.t * 0.5 + i * 0.37) % 1;
    ctx.fillStyle = `rgba(60,80,130,${1 - k})`; ctx.font = `800 ${10 + k * 6}px Nunito, sans-serif`; ctx.textAlign = 'center';
    ctx.fillText('z', x + 10 + k * 8, y - 26 - k * 18);
  }
}
// Dot, the littlest duckling, in her basket at the far end of the nursery
function drawBasket(x, y) {
  const tucked = S.bimble.tortle && B.ch !== 'tortle';
  ctx.fillStyle = '#c98a4a'; rrect(ctx, x - 24, y - 22, 48, 22, 8); ctx.fill();
  ctx.strokeStyle = '#a86a32'; ctx.lineWidth = 2;
  for (let i = -16; i <= 16; i += 8) { ctx.beginPath(); ctx.moveTo(x + i, y - 20); ctx.lineTo(x + i, y - 2); ctx.stroke(); }
  ctx.fillStyle = '#ffe36b'; ctx.beginPath(); ctx.arc(x - 4, y - 26, 7, 0, 7); ctx.fill();
  ctx.fillStyle = '#ff9a3d'; ctx.beginPath(); ctx.ellipse(x + 3, y - 25, 3.5, 2, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#1a1a2e'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x - 3, y - 27, 1.6, 0.2, Math.PI - 0.2); ctx.stroke();
  ctx.fillStyle = '#ff8fa3';   // the blanket: kicked off, or tucked right up
  if (tucked) { rrect(ctx, x - 22, y - 24, 44, 10, 5); ctx.fill(); }
  else { ctx.beginPath(); ctx.ellipse(x + 34, y - 4, 14, 5, 0.2, 0, 7); ctx.fill(); }
  ctx.fillStyle = 'rgba(40,90,60,.75)'; ctx.font = '800 13px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('Dot', x, y - 42);
}
function drawNurserySign(x, y) {
  ctx.fillStyle = '#9a6b45'; ctx.fillRect(x - 3, y - 40, 6, 40);
  ctx.fillStyle = '#e9c48f'; rrect(ctx, x - 56, y - 70, 112, 34, 8); ctx.fill();
  ctx.fillStyle = '#5a3a2a'; ctx.font = '800 12px Nunito, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('Shh! Ducklings', x, y - 56); ctx.fillText('napping', x, y - 42);
}
function drawBell(x, y) {
  const k = R.t - B.ding, swing = k < 2 ? Math.sin(k * 16) * 0.5 * (1 - k / 2) : 0;
  ctx.fillStyle = '#b98a5e'; ctx.fillRect(x - 25, y - 64, 6, 64); ctx.fillRect(x + 19, y - 64, 6, 64);
  ctx.fillStyle = '#9a6b45'; rrect(ctx, x - 30, y - 70, 60, 9, 4); ctx.fill();
  ctx.save(); ctx.translate(x, y - 62); ctx.rotate(swing);
  ctx.fillStyle = '#ffd34a'; ctx.beginPath(); ctx.moveTo(-13, 26); ctx.quadraticCurveTo(-13, 3, 0, 3); ctx.quadraticCurveTo(13, 3, 13, 26); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e0a92a'; ctx.beginPath(); ctx.arc(0, 28, 4, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.ellipse(-5, 12, 2.5, 6, 0.2, 0, 7); ctx.fill();
  ctx.restore();
}
function drawBoard(x, y) {
  ctx.fillStyle = '#9a6b45'; ctx.fillRect(x - 4, y - 50, 8, 50);
  ctx.fillStyle = '#c99a6b'; rrect(ctx, x - 64, y - 96, 128, 52, 10); ctx.fill();
  ctx.fillStyle = '#fff7ea'; ctx.font = '800 12px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('Badges', x, y - 80);
  BIM_TEACH.forEach((id, i) => {
    const bx = x - 48 + i * 24, by = y - 61, got = S.bimble[id];
    ctx.fillStyle = got ? BIM[id].col : 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.arc(bx, by, 9, 0, 7); ctx.fill();
    if (got) starShape(ctx, bx, by, 5, '#fff7ea', 'rgba(0,0,0,0)');
  });
}
// at the top during a challenge: what to do right now. In the race, an arrow points to the next hoop
function drawBimbleHud() {
  if (!B.ch || !R.playing) return;
  ctx.setTransform(cam.dpr, 0, 0, cam.dpr, 0, 0);
  const Rm = bmRoom();
  let text = '', col = '#fff7ea';
  if (B.ch === 'hoot') {
    const o = owlPhase();
    text = o.ph === 'count' ? `Hoot is counting... ${Math.floor(o.since) + 1}! Go!` : o.ph === 'turn' ? 'Hoot is turning around!' : 'FREEZE!';
    col = o.ph === 'count' ? '#d8f26a' : o.ph === 'turn' ? '#ffb0b0' : '#ffd34a';
  } else if (B.ch === 'tortle') {
    text = R.sneak ? 'Sneaking: quiet as a feather' : R.moving ? `Thump, thump! ${capital(sneakKey())} to sneak` : 'Shh... tiptoe to Dot';
    col = R.sneak ? '#d8f26a' : R.moving ? '#ffb0b0' : col;
  } else if (B.ch === 'splash') text = 'Get to the golden bell, and stay dry!';
  else if (B.ch === 'waddles') text = `Fish caught: ${B.n} of ${FISH_GOAL}`;
  else if (B.ch === 'pip') {
    const left = Math.max(0, Math.ceil(RACE_SECS - B.t));
    text = `${B.n >= Rm.hoops.length ? 'Run to the finish flag!' : `Hoop ${B.n + 1} of ${Rm.hoops.length}`}   ${left}s`;
    if (left <= 10) col = '#ffd34a';
  }
  ctx.font = `400 ${cam.w < 500 ? 18 : 22}px "Lilita One", Nunito, sans-serif`; ctx.textAlign = 'center';
  const tw = ctx.measureText(text).width + 36;
  const top = Math.max(14, $('gadgets').getBoundingClientRect().bottom - cv.getBoundingClientRect().top + 8);   // below the gadget buttons
  ctx.fillStyle = 'rgba(30,70,50,.82)'; rrect(ctx, cam.w / 2 - tw / 2, top, tw, 40, 20); ctx.fill();
  ctx.fillStyle = col; ctx.fillText(text, cam.w / 2, top + 28);
  if (B.ch !== 'pip' || B.room !== 'pip') return;
  const h = Rm.hoops[B.n] || [Rm.finish.x, -60];
  if (dist(S.x, S.y - 32, h[0], h[1]) < 150) return;
  const a = Math.atan2(h[1] - (S.y - 32), h[0] - S.x), sx = (S.x - cam.x) * cam.z + Math.cos(a) * 64, sy = (S.y - 32 - cam.y) * cam.z + Math.sin(a) * 64;
  ctx.save(); ctx.translate(sx, sy); ctx.rotate(a);
  ctx.fillStyle = '#ffe36b'; ctx.strokeStyle = 'rgba(30,70,50,.85)'; ctx.lineWidth = 3; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(-9, -12); ctx.lineTo(-3, 0); ctx.lineTo(-9, 12); ctx.closePath(); ctx.stroke(); ctx.fill();
  ctx.restore();
}
