// Moving, Zap-bots, aliens, grabbing snacks, fishing and mining.
const BEAR_R = 16;
const onDock = (x, y) => inRect(x, y, DOCK);
const inLake = (x, y) => ((x - LAKE.x) / LAKE.rx) ** 2 + ((y - LAKE.y) / LAKE.ry) ** 2 < 1;
const inGoo = (x, y) => GOO.some(g => inRect(x, y, g));
// tall grass, bushes and cornfields, or under a weeping willow (Earth)
const inGrass = (x, y) => GRASS.some(g => inRect(x, y, g)) || (P.willows || []).some(w => dist(x, y, w.x, w.y) < w.r * 0.8);
const hidden = () => cloaked() || (R.sneak && inGrass(S.x, S.y));
const stallRect = s => ({ x: s.x - 60, y: s.y - 22, w: 120, h: 44 });
// a river needs a gadget to cross (P.riverNeeds), unless the planet has none
const riverStops = () => P.riverNeeds && !S.owned[P.riverNeeds];
const onBridge = (x, y) => (P.bridges || []).some(b => inRect(x, y, b));   // Earth's brook has little bridges
const hitRect = (x, y, r, b) => x > b.x - r && x < b.x + b.w + r && y > b.y - r && y < b.y + b.h + r;

// Zibbo and Frozzle grow mushrooms. Let bears walk between overlapping stems.
const mushroomWorld = () => P.id === 0 || P.id === 1;

function solid(x, y, r) {
  if (x < 30 || y < 30 || x > W - 30 || y > H - 30) return true;
  if (!mushroomWorld()) for (const t of R.trees) if (Math.abs(t.x - x) < 80 && Math.abs(t.y - y) < 80 && dist(x, y, t.x, t.y) < t.r * 0.5 + r) return true;
  for (const k of R.rocks) if (dist(x, y, k.x, k.y) < 20 * k.s + r) return true;
  for (const h of HOUSES) if (hitRect(x, y, r, h)) return true;
  for (const f of FENCE) if (hitRect(x, y, r * 0.6, f)) return true;
  for (const w of WALLS) if (hitRect(x, y, r * 0.8, w)) return true;
  if (P.core && dist(x, y, P.core.x, P.core.y) < 46 + r) return true;
  for (const s of STALLS) if (hitRect(x, y, r * 0.6, stallRect(s))) return true;
  if (dist(x, y, SHIP.x, SHIP.y) < SHIP.r + r - 10) return true;
  if (inLake(x, y) && !onDock(x, y)) return true;
  if (riverStops() && inGoo(x, y) && !onBridge(x, y)) return true;
  return false;
}

// Once per old save, walk out of tight clusters without crossing solid terrain.
function freeFromMushrooms() {
  if (!mushroomWorld()) return;
  const nearStem = (x, y, pad) => R.trees.some(t => dist(x, y, t.x, t.y) < t.r * 0.5 + BEAR_R + pad);
  if (!nearStem(S.x, S.y, 24)) return;
  const clustered = R.trees.filter(t => dist(S.x, S.y, t.x, t.y) < t.r * 0.5 + BEAR_R + 24).length > 1;
  if (!clustered && !nearStem(S.x, S.y, 0) && !solid(S.x, S.y, BEAR_R + 24)) return;
  const directions = Array.from({ length: 16 }, (_, i) => ({
    x: Math.cos(i * Math.PI / 8), y: Math.sin(i * Math.PI / 8),
  }));
  for (let step = 4; step <= 160; step += 4) {
    for (const d of directions) {
      if (d.blocked) continue;
      const x = S.x + step * d.x, y = S.y + step * d.y;
      if (solid(x, y, BEAR_R) || inGoo(x, y) || inLake(x, y)) { d.blocked = true; continue; }
      if (nearStem(x, y, 24) || solid(x, y, BEAR_R + 12)) continue;
      S.x = x; S.y = y;
      return;
    }
  }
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
    // bumped into the river without the right gadget: say what would help
    if (riverStops() && inGoo(S.x + d.x * 24, S.y + d.y * 24) && !onBridge(S.x + d.x * 24, S.y + d.y * 24) && R.t > R.riverHintAt) { R.riverHintAt = R.t + 6; toast(P.riverHint, 3.5); }
    if (Math.abs(d.x) > 0.2) R.dir = d.x > 0 ? 1 : -1;
    R.walk += dt * (R.sneak ? 6 : 11);
    if (R.fishing && dist(S.x, S.y, FISH_SPOT.x, FISH_SPOT.y) > 40) { R.fishing = null; toast('You put the rod away.'); }
  }
  const onRiver = inGoo(S.x, S.y) && !onBridge(S.x, S.y);
  R.flying = onRiver && P.riverNeeds === 'jet';
  R.shielded = onRiver && P.riverNeeds === 'shield';
  if (R.decoy && R.t > R.decoy.until) R.decoy = null;   // the bots looking at it notice in updateBots

  updateBots(dt);
  updateAliens(dt);
  klankTick(dt);   // Klank: lasers, cameras, hacking the Overbot and the lockdown
  updateFishing(dt);
  tutTick(dt);
}

// ---- Zap-bots ----
// Online, one player's game moves the Zap-bots and aliens for everyone on the planet (see 09-online.js),
// and a bot chases whichever bear it sees. Purple "seek" bots see through the disguise; bots staring
// at a decoy balloon see nothing else.
function botRange(b) {
  if (b.mode === 'chase') return P.diff.chaseSee;
  return (isNight() ? P.diff.seeNight : P.diff.see) * (R.sneak ? 0.62 : 1);
}
// can this bot see this bear? e is a bear from simBears(): where it is and how it's hiding
function botSeesBear(b, e) {
  if (e.hid || b.mode === 'decoy' || b.mode === 'stun' || botOff(b)) return false;
  const onIt = b.mode === 'chase' && b.target === e.id;
  if (e.dis && !onIt && !b.seek) return false;
  const dd = dist(b.x, b.y, e.x, e.y);
  if (dd > (onIt ? P.diff.chaseSee : (isNight() ? P.diff.seeNight : P.diff.see) * (e.sneak ? 0.62 : 1))) return false;
  if (onIt || dd < 40) return true;
  let diff = Math.atan2(e.y - b.y, e.x - b.x) - b.a;
  diff = Math.atan2(Math.sin(diff), Math.cos(diff));
  return Math.abs(diff) < P.diff.cone;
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
function nearestLeg(b) {
  let best = 0;
  b.route.forEach((p, i) => { if (dist(b.x, b.y, p[0], p[1]) < dist(b.x, b.y, b.route[best][0], b.route[best][1])) best = i; });
  return best;
}
function spotted() { if (!R.dialog) toast(`A ${botWord()} spotted you! Run, hide in ${onEarth() ? 'a bush' : 'tall grass'}, or use your cloak.`, 2.5); }
function updateBots(dt) {
  if (!simHost()) return followBots(dt);   // another player's game is moving the bots
  const D = P.diff, bears = simBears(), ds = decoys();
  // a new decoy balloon turns every bot near it; when it pops they look around
  for (const d of ds) if (!R.pulled.has(d.key)) {
    R.pulled.add(d.key);
    for (const b of R.bots) if (b.mode !== 'stun' && dist(b.x, b.y, d.x, d.y) < 450) { b.mode = 'decoy'; b.decoy = d.key; }
  }
  for (const b of R.bots) if (b.mode === 'decoy' && !ds.some(d => d.key === b.decoy)) { b.mode = 'search'; b.wait = 1.5; }
  for (const b of R.bots) {
    // a tased bot stays frozen, then looks around, still a bit dizzy
    if (b.mode === 'stun') { b.stun -= dt; if (b.stun <= 0) { b.mode = 'search'; b.wait = 2; } continue; }
    // Earth: a night-shift robot sleeps at its dock all day
    if (botOff(b)) { b.mode = 'patrol'; b.target = ''; b.leg = 1 % b.route.length; steer(b, b.dock[0], b.dock[1], D.back, dt); continue; }
    // keep after the bear it's chasing while it can see it, otherwise go for the nearest bear it sees
    const sees = bears.filter(e => botSeesBear(b, e));
    const seen = sees.find(e => b.mode === 'chase' && e.id === b.target) ||
      sees.sort((p, q) => dist(b.x, b.y, p.x, p.y) - dist(b.x, b.y, q.x, q.y))[0];
    if (seen) {
      if (b.mode !== 'chase' || b.target !== seen.id) { b.mode = 'chase'; b.target = seen.id; if (seen.me) spotted(); }
      b.lastX = seen.x; b.lastY = seen.y; b.lost = 0;
    } else botHears(b, bears);   // Klank: a bear walking close by makes it turn and look
    if (b.mode === 'patrol' && b.spin) {   // stands at its post, slowly turning round and round
      const [tx, ty] = b.route[0];
      if (dist(b.x, b.y, tx, ty) > 3) steer(b, tx, ty, D.patrol, dt); else b.a += b.spin * dt;
    } else if (b.mode === 'patrol') {
      const [tx, ty] = b.route[b.leg];
      if (steer(b, tx, ty, D.patrol * b.slow, dt)) b.leg = (b.leg + 1) % b.route.length;
    } else if (b.mode === 'chase') {
      const e = bears.find(e => e.id === b.target);
      if (b.lost === 0 && e) steer(b, e.x, e.y, isNight() ? D.chaseNight : D.chase, dt);
      else steer(b, b.lastX, b.lastY, D.chaseNight - 8, dt);
      if (!seen) { b.lost += dt; if (b.lost > D.lose) { b.mode = 'search'; b.wait = D.lose; } }
      if (e && !e.hid && dist(b.x, b.y, e.x, e.y) < 26) zap(e);
    } else if (b.mode === 'search') {
      if (b.faceT > 0) {   // it heard something: look that way first
        b.faceT -= dt; b.a += clamp(Math.atan2(Math.sin(b.face - b.a), Math.cos(b.face - b.a)), -8 * dt, 8 * dt);
      } else b.a += dt * 2.4;
      b.wait -= dt;
      if (b.wait <= 0) { b.mode = 'return'; b.leg = nearestLeg(b); }
    } else if (b.mode === 'return') {
      const [tx, ty] = b.route[b.leg];
      if (steer(b, tx, ty, D.back, dt)) { b.mode = 'patrol'; b.leg = (b.leg + 1) % b.route.length; }
    } else if (b.mode === 'decoy') {
      const B = ds.find(d => d.key === b.decoy);
      if (!B) { b.mode = 'search'; b.wait = 1; continue; }
      if (dist(b.x, b.y, B.x, B.y) > 80) steer(b, B.x, B.y, D.back, dt);
      else { const want = Math.atan2(B.y - b.y, B.x - b.x); b.a += clamp(Math.atan2(Math.sin(want - b.a), Math.cos(want - b.a)), -6 * dt, 6 * dt); }
    }
  }
}
// a bot caught a bear. Playing alone, every bot goes home; online, only the bots chasing that bear
// do, and the bear's own game beams it back to its ship
function zap(e) {
  if (!shared()) return caught();
  for (const b of R.bots) if (b.mode === 'chase' && b.target === e.id) { b.mode = 'return'; b.leg = nearestLeg(b); b.target = ''; }
  NET.zappedAt.set(e.id, Date.now());
  if (e.me) caught(); else netZap(e.uid);
}
// a bot got tased: it freezes. Online, the game that moves the bots is told, so it freezes for everyone
function stun(b) {
  if (shared() && !simHost()) { netTase(R.bots.indexOf(b)); b.held = R.t + 1; }   // held: stays frozen here until that game hears
  b.mode = 'stun'; b.stun = TASE_SECS; b.target = '';
}
function alarm(msg) {
  if (shared() && !simHost()) netAlarm();   // ask the game that moves the bots to send them
  else for (const b of R.bots) if (b.mode !== 'stun' && !botOff(b) && dist(b.x, b.y, S.x, S.y) < 650) { b.mode = 'chase'; b.target = myId(); b.lastX = S.x; b.lastY = S.y; b.lost = 0; }
  if (disguised()) { R.disguise = false; R.disguiseBlownUntil = R.t + 15; msg += ' Your disguise fell off!'; }
  toast(msg, 3);
}
// ---- the mech suit's extra life ----
// While you wear the mech suit, the next thing that would catch or hurt you hits the suit instead.
// Then the suit is in repair mode (a red core, sparks and smoke) until it heals, MECH_HEAL seconds of play later.
const MECH_HEAL = 120;
const mechOn = () => S.costume === 'mech';
const mechReady = () => mechOn() && !(S.mechHeal > 0);
const mechFixing = () => mechOn() && S.mechHeal > 0;
const mechPose = () => ({ mechHurt: mechFixing(), mechHit: R.t - R.mechHit });
const mechClock = () => swTime(Math.ceil(S.mechHeal));
// something is about to catch you: if the extra life is ready, the suit takes the hit (true)
function mechSave() {
  if (!mechReady()) return false;
  S.mechHeal = MECH_HEAL; R.mechHit = R.t;
  save();
  return true;
}
const mechSavedText = fall => (fall ? ' Your mech suit\'s rockets flew you back up!' : ' Your mech suit took the hit!') +
  ` It needs ${Math.round(MECH_HEAL / 60)} minutes to repair.`;
function mechTick(dt) {
  if (!(S.mechHeal > 0)) return;
  S.mechHeal = Math.max(0, S.mechHeal - dt);
  if (S.mechHeal) return;
  save();
  if (mechOn()) toast('Your mech suit is repaired: you have an extra life again!', 3.5);
}

// msg: what zapped you, if it wasn't a Zap-bot (a laser on Klank, a human on Earth). mechMsg: what to say if the mech suit saves you
function caught(msg, mechMsg) {
  if (R.t < R.mechSafe) return;   // the mech suit just took a hit for you: a moment to get away
  if (mechSave()) {
    R.mechSafe = R.t + 3;
    // nothing else changes: you keep your pouch, and a Klank hack goes on. The jolt knocks out the Zap-bot
    // that got you for a few seconds, and any others chasing you lose you, so you can get away
    const near = R.bots.filter(b => b.mode !== 'stun' && dist(b.x, b.y, S.x, S.y) < 140).sort((a, b) => dist(a.x, a.y, S.x, S.y) - dist(b.x, b.y, S.x, S.y))[0];
    if (near) stun(near);
    R.bots.forEach(b => { if (b.mode === 'chase' && (!shared() || b.target === myId())) { b.mode = 'return'; b.leg = nearestLeg(b); b.target = ''; } });
    toast((mechMsg || (msg ? 'Bzzt! A laser hit you.' : onEarth() ? 'Clonk! A rebel robot grabbed you.' : 'Zap! A Zap-bot got you.')) + mechSavedText() +
      (near ? ` The jolt knocked the ${botWord()} out for a moment: run!` : ''), 5);
    return;
  }
  const lost = S.pouch.length, klank = klankCaught(), earth = earthCaught();
  S.pouch = []; S.x = P.spawn.x; S.y = P.spawn.y; R.fishing = null;
  if (!shared()) R.bots.forEach(b => { b.mode = 'patrol'; b.x = b.route[0][0]; b.y = b.route[0][1]; b.leg = 1; });
  R.caughtFlash = 1.2;
  toast((msg || (onEarth() ? 'Clonk! A rebel robot thinks you\'re a spy for the Overbot, and it rolled you all the way back to your ship.'
    : 'Zap! A Zap-bot beamed you back to your ship.')) + (lost ? ' Your pouch spilled.' : '') + klank + earth, 4.5);
  save();
}

// ---- aliens: picnickers, stall keepers and village walkers ----
function aliens() { return [...R.picnics.map(p => p.alien), ...R.stalls.map(s => s.alien), ...R.walkers.filter(w => !awayNow(w))]; }
const lookers = () => [...R.picnics.map(p => p.alien), ...R.stalls.map(s => s.alien)];
// aliens look one way at a time (see the soft cone in front of them); picnickers nap at night
function alienSees(a, range) {
  if (onEarth()) return humanSees(a, range);   // humans: see 10-earth.js
  if (hidden() || a.sleep) return false;
  if (dist(a.x, a.y, S.x, S.y) > range * (R.sneak ? 0.6 : 1) * (isNight() ? 0.75 : 1)) return false;
  let diff = Math.atan2(S.y - a.y, S.x - a.x) - a.a;
  return Math.abs(Math.atan2(Math.sin(diff), Math.cos(diff))) < P.diff.alienCone;
}
// a decoy balloon close by (anyone's) gets everyone's attention
const staring = a => decoys().find(d => dist(a.x, a.y, d.x, d.y) < 450);
function updateAliens(dt) {
  if (simHost()) {
    for (const w of R.walkers) {
      const d = staring(w);
      if (d) { w.a = Math.atan2(d.y - w.y, d.x - w.x); continue; }
      const [tx, ty] = w.route[w.leg];
      if (steer(w, tx, ty, P.diff.walk, dt)) w.leg = (w.leg + 1) % w.route.length;
    }
    for (const a of lookers()) {
      a.turn -= dt;
      const d = staring(a);
      if (d) a.want = Math.atan2(d.y - a.y, d.x - a.x);
      else if (a.turn <= 0) { a.want = Math.random() * Math.PI * 2; a.turn = 2.5 + Math.random() * 3.5; }
      const diff = Math.atan2(Math.sin(a.want - a.a), Math.cos(a.want - a.a));
      a.a += clamp(diff, -2 * dt, 2 * dt);
    }
  } else followAliens(dt);
  R.picnics.forEach(p => p.alien.sleep = P.diff.sleep && isNight());
  for (const a of aliens()) {
    if (onEarth()) { humanWatch(a, dt); continue; }   // a human needs a moment to be sure it's a bear
    if (a.shout > 0) { a.shout -= dt; continue; }
    if (!disguised() && alienSees(a, P.diff.alien)) { a.shout = 6; alarm('An alien shouted "A bear!" and called the Zap-bots.'); }
  }
}
function witnessed() {
  return aliens().some(a => alienSees(a, P.diff.witness)) ||
    R.bots.some(b => b.mode !== 'decoy' && b.mode !== 'stun' && !botOff(b) && !hidden() && dist(b.x, b.y, S.x, S.y) < botRange(b));
}

// ---- E: grab, talk, fish, mine ----
function targets() {
  const list = [], reach = S.owned.magnet ? 150 : 55;
  FRIENDS.forEach(f => list.push({ x: f.x, y: f.y, r: 70, label: 'Talk to ' + f.name, go: () => openDialog(f.id) }));
  // the broken ship sends you to Tik; once it is fixed you climb in and fly
  list.push(S.shipFixed
    ? { x: SHIP.x, y: SHIP.y, r: SHIP.r + 40, label: 'Climb into your ship', go: () => openDialog('ship') }
    : { x: SHIP.x, y: SHIP.y, r: SHIP.r + 40, label: 'Ship repairs', go: () => openDialog('tik') });
  const snack = (owner, i, sx, sy, wait) => {
    const sl = owner.slots[i];
    if (R.t >= sl.back) list.push({ x: sx, y: sy, r: reach, label: 'Grab ' + ITEMS[sl.k].name, go: () => grab(sl, wait) });
  };
  R.picnics.forEach(p => p.slots.forEach((_, i) => snack(p, i, p.x - 22 + i * 44, p.y, 45)));
  R.stalls.forEach(s => s.slots.forEach((_, i) => snack(s, i, s.x - 28 + i * 56, s.y, 70)));
  const dig = { ember: 'Dig up an ember stone', bolt: 'Pry loose a gold bolt', fossil: 'Dig up a fossil' }[P.mine] || 'Mine crystal';
  R.crystals.forEach(c => { if (R.t >= c.back) list.push({ x: c.x, y: c.y, r: 75, label: dig, go: () => mine(c) }); });
  for (const k of partsOn(P.id)) {
    const p = PARTS[k];
    if (S.parts[k] !== 'lost' || p.x == null || (p.night && !isNight())) continue;
    list.push({ x: p.x, y: p.y, r: 65, label: 'Take the ' + p.name, go: () => findPart(k) });
  }
  // Captain Grumm carries a shard: sneak up from behind
  R.walkers.forEach(w => { if (w.carries && S.parts[w.carries] === 'lost') list.push({ x: w.x, y: w.y, r: 50, label: 'Swipe ' + PARTS[w.carries].name, go: () => findPart(w.carries) }); });
  list.push({ x: FISH_SPOT.x, y: FISH_SPOT.y, r: 60, label: 'Fish', go: fish });
  portalTargets(list);  // Portal star 1 and its portal in the Glowshroom Ring
  portal2Targets(list); // Portal star 2 and its portal in the Rust Ruins
  coreTargets(list);    // the Overbot's console on Klank
  earthTargets(list);   // Earth: robots carrying lost things, and the homes they go back to
  tradeTargets(list);   // other players' bears, to trade with
  return list;
}
function nearestTarget() {
  let best = null, bd = 1e9;
  for (const t of targets()) { const d = dist(S.x, S.y, t.x, t.y); if (d < t.r && d < bd) { bd = d; best = t; } }
  return best;
}
function act() {
  if (R.fishing) return reel();
  const t = onBimble() ? bmNearest() : nearestTarget();   // Bimble is side-on, with its own things to do
  if (t) t.go();
}
function addItem(k) {
  if (pouchFull()) { toast(`Your pouch is full. Sell snacks to ${['Glorp in Friend Hollow', 'Pobble in Glim Camp', 'Sprocket in Sprocket\'s Den', 'friends on another planet: nobody on Bimble buys snacks', 'Bramble the badger, just north of your ship'][P.id]}.`); return false; }
  S.pouch.push(k); return true;
}
function grab(slot, wait) {
  if (!addItem(slot.k)) return;
  slot.back = R.t + wait; netTaken(slot, wait);   // gone for everyone online too
  const name = ITEMS[slot.k].name;
  // on Earth a human who sees you grab it gets suspicious, and a robot chases you
  const seen = onEarth() ? earthSeen(`You grabbed the ${name.toLowerCase()}, but a rebel robot saw you!`, `You grabbed the ${name.toLowerCase()}, but a human looked up! Get out of sight, quick.`) : witnessed();
  if (seen && !onEarth()) alarm(`You grabbed ${name}, but someone saw you!`);
  else if (!seen) toast(`Got ${name}! (${pouchUsed()}/${capacity()})`, 2);
  tutEvent('grab');
  save();
}
function mine(c) {
  if (!addItem(P.mine)) return;
  c.back = R.t + 90; netTaken(c, 90);
  toast({ ember: 'You dug up a warm ember stone. Pobble pays well for these.', bolt: 'You pried loose a shiny gold bolt. Sprocket pays well for these.',
    fossil: 'You dug up a fossil: a curly shell from millions of years ago! Bramble pays well for these.' }[P.mine] ||
    'You chipped off a sky crystal. Glorp pays well for these.', 2.5);
  save();
}
function findPart(k) {
  if (onEarth()) return earthTake(k);   // Earth: carry it back home, one at a time
  const pt = PARTS[k];
  // on Frozzle, anyone who sees you reach for a shard stops you
  if (P.diff.stealthParts && witnessed()) {
    R.walkers.forEach(w => { if (w.carries === k) w.shout = 6; });
    return alarm(pt.seen);
  }
  S.parts[k] = 'found';
  toast(`You found the ${pt.name}! Bring it to ${pt.planet ? 'Nimbo in Glim Camp' : 'Tik at your ship'}.`, 4);
  if (k === 'engine' && witnessed()) alarm('The Mayor\'s Zap-bots saw you take the engine!');
  save();
}

// fishing: wait for the bobber to glow, then press E
function fish() {
  if (bimFishing()) {
    R.fishing = { phase: 'wait', t: 1.5 + Math.random() * 2.5 };
    return toast(`You cast your line. ${grabKey()[0].toUpperCase() + grabKey().slice(1)} when the bobber flashes green!`, 2.5);
  }
  if (!S.owned.rod) return toast('You need a plasma fishing rod. Zip sells one for 50 star-bits.');
  if (pouchFull()) return toast('Your pouch is full. Sell to Glorp first.');
  R.fishing = { phase: 'wait', t: 1.5 + Math.random() * 3 };
  toast('You cast your line. Press E (or Grab) when the bobber flashes!', 2.5);
}
function updateFishing(dt) {
  const f = R.fishing; if (!f) return;
  f.t -= dt;
  if (f.phase === 'wait' && f.t <= 0) { f.phase = 'bite'; f.t = 0.9; }
  else if (f.phase === 'bite' && f.t <= 0) { R.fishing = null; toast(bimFishing() ? `Too slow, it got away! ${grabKey()[0].toUpperCase() + grabKey().slice(1)} to cast again.` : 'It got away! Press E to cast again.', 2.5); }
}
function reel() {
  const f = R.fishing; R.fishing = null;
  if (f.phase !== 'bite') return toast(bimFishing() ? 'Too soon! The fish swam off. Wait for the bobber to flash green, then cast again.' : 'Too soon! The fish swam off.', 2.5);
  if (bimFishing()) return bimCaught();
  if (P.id === 0 && isNight() && S.parts.chip === 'lost' && Math.random() < 0.3) {
    S.parts.chip = 'found'; save();
    return toast('You caught the Comet Carp! It burped up the Nav chip. Bring it to Tik!', 4.5);
  }
  const r = Math.random();
  const k = onEarth() ? (r < (isNight() ? 0.4 : 0.7) ? 'trout' : 'perch')
    : isNight() ? (r < 0.45 ? 'fish' : r < 0.8 ? 'eel' : 'ray') : (r < 0.7 ? 'fish' : 'eel');
  if (addItem(k)) toast(`You caught a ${ITEMS[k].name}!`, 2);
  save();
}
