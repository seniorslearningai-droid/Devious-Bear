// Planet Klank: the robot planet, where every Zap-bot is built. The third and hardest world.
// There's nothing to collect here. You beat Klank in three steps:
//   1. get into the Core, the walled room in the middle of the Bolt Works,
//   2. hack the Overbot: stand at its console, unseen, until the hack bar fills up,
//   3. LOCKDOWN: run back to your ship before the timer runs out. Every few seconds the Overbot tells
//      every Zap-bot near you where you are. Get zapped (or too slow) and the Overbot reboots: hack it again.
// New dangers on Klank: laser beams that blink on and off, security cameras that sweep back and forth
// (they see through disguises), and Zap-bots that hear you walk (sneak when one is close).
const HACK_SECS = 12, ESCAPE_SECS = 60, PING_SECS = 5;
// hack: how far the hack has got (0 to 1). hacking: plugged in right now. escape: when the lockdown ends
const K = { hack: 0, hacking: false, escape: 0, ping: 0, camShout: [], heardAt: 0, hintN: 0 };
const onKlank = () => P.id === 2;
const klankDone = () => !!(S.klank && S.klank.done);
function klankReset() { K.hack = 0; K.hacking = false; K.escape = 0; K.camShout = []; }

// ---- laser beams ----
// each one is on for l.on seconds out of every l.per, on the shared clock, so everyone online sees the
// same beams. Once you've beaten Klank they're off for you. In the lockdown your hack has scrambled
// them: the Core's own lasers are off, and the Bolt Works doors flicker fast (on 0.6s, off 0.9s).
const wrap = (t, per) => (t % per + per) % per;
function laserOn(l, t = S.time) {
  if (klankDone()) return false;
  if (K.escape) return l.y1 < 600 ? false : wrap(t + l.ph, 1.5) < 0.6;
  return wrap(t + l.ph, l.per) < l.on;
}
const laserSoon = l => !laserOn(l) && laserOn(l, S.time + 0.7);   // it flickers just before it switches on
function laserTick() {
  for (const l of P.lasers || []) {
    if (laserOn(l) && segDist(S.x, S.y, [l.x1, l.y1], [l.x2, l.y2]) < 14) {
      return caught('Bzzt! A laser beam zapped you back to your ship.');
    }
  }
}

// ---- security cameras ----
// they swing back and forth, see further than a bot and through any disguise, but not through cloak fur
// or a cable tangle. A decoy balloon nearby makes them stare at it.
const camAngle = c => c.a + c.swing * Math.sin(S.time * Math.PI * 2 / c.per + c.ph);
function camLook(c) { const d = staring(c); return d ? Math.atan2(d.y - c.y, d.x - c.x) : camAngle(c); }
const camRange = () => P.diff.cam * (isNight() ? 0.8 : 1);
const camsOn = () => !klankDone();
function camSees(c) {
  if (!camsOn() || hidden() || staring(c)) return false;
  if (dist(c.x, c.y, S.x, S.y) > camRange()) return false;
  const d = Math.atan2(S.y - c.y, S.x - c.x) - camLook(c);
  return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) < P.diff.camCone;
}
function camTick() {
  (P.cams || []).forEach((c, i) => {
    if ((K.camShout[i] || 0) > R.t || !camSees(c)) return;
    K.camShout[i] = R.t + 6;
    alarm('A security camera spotted you! The Zap-bots are on their way.');
  });
}

// ---- Zap-bots that hear you ----
// called from updateBots: a bot close to a bear that walks (instead of sneaking) turns to look
function botHears(b, bears) {
  if (!P.diff.hear || (b.mode !== 'patrol' && b.mode !== 'return') || botOff(b)) return;
  const e = bears.find(e => e.loud && dist(b.x, b.y, e.x, e.y) < P.diff.hear);
  if (!e) return;
  b.mode = 'search'; b.wait = 1.8; b.face = Math.atan2(e.y - b.y, e.x - b.x); b.faceT = 1.2;
  if (e.me && R.t > K.heardAt) { K.heardAt = R.t + 8; toast(onEarth() ? 'A rebel robot heard your paws! Sneak (Shift) when a robot is close.' : 'A Zap-bot heard your paws! On Klank, sneak (Shift) when a bot is close.', 3); }
}

// ---- the Overbot's core ----
function coreTargets(list) {
  if (!P.core) return;
  const c = P.core.console;
  if (klankDone()) list.push({ x: c.x, y: c.y, r: 60, label: 'Peek at the Overbot', go: () => toast('Zzz... The Overbot is fast asleep. The Bolt Works is quiet now.', 3) });
  else if (!K.escape) list.push({ x: c.x, y: c.y, r: 60, label: K.hacking ? `Hacking... ${hackPct()}%` : K.hack > 0 ? `Keep hacking (${hackPct()}%)` : 'Hack the Overbot', go: startHack });
}
const hackPct = () => Math.floor(K.hack * 100);
function startHack() {
  if (K.hacking) return;
  K.hacking = true;
  toast(K.hack > 0 ? `Back to work: ${hackPct()}% hacked. Stay close, and don't let anyone see you!`
    : `You plug into the console. The hack takes ${HACK_SECS} seconds. Stay close, and don't let anyone see you!`, 3.5);
}
// is anybody watching you hack? A disguise doesn't help: nobody fiddles with the Overbot by accident
function hackSeen() {
  if (hidden()) return false;
  const me = { id: myId(), me: true, x: S.x, y: S.y, sneak: R.sneak, dis: false, hid: false };
  return R.bots.some(b => botSeesBear(b, me)) || (P.cams || []).some(camSees) ||
    aliens().some(a => alienSees(a, P.diff.witness));
}
function hackTick(dt) {
  if (!K.hacking) return;
  const c = P.core.console;
  if (dist(S.x, S.y, c.x, c.y) > 75) {
    K.hacking = false;
    return toast(`You stepped away from the console. The hack stops at ${hackPct()}%.`, 3);
  }
  if (hackSeen()) {
    K.hacking = false; K.hack = Math.max(0, K.hack - 0.35);
    return alarm(`Someone saw you hacking! The Overbot kicked you out, back to ${hackPct()}%.`);
  }
  K.hack = Math.min(1, K.hack + dt / HACK_SECS);
  if (K.hack >= 1) startEscape();
}
function startEscape() {
  K.hacking = false; K.escape = R.t + ESCAPE_SECS; K.ping = R.t + 1.5;
  R.caughtFlash = 0.5;
  toast(`Hacked! LOCKDOWN! The Overbot is sending every Zap-bot after you. Run back to your ship in ${ESCAPE_SECS} seconds!`, 5);
}
// in the lockdown, every few seconds the Overbot tells the bots near you where you are, unless you're hiding
function lockdownPing() {
  if (hidden()) return;
  if (shared() && !simHost()) return netAlarm();   // the game that moves the bots sends them
  for (const b of R.bots) {
    if (b.mode === 'stun' || b.mode === 'decoy' || dist(b.x, b.y, S.x, S.y) > 650) continue;   // as far as an alarm reaches online
    b.mode = 'chase'; b.target = myId(); b.lastX = S.x; b.lastY = S.y; b.lost = 0;
  }
}
function escapeTick() {
  if (!K.escape) return;
  if (dist(S.x, S.y, SHIP.x, SHIP.y) < SHIP.r + 60) return klankWin();
  if (R.t > K.escape) {
    klankReset();
    return toast('Too slow! The Overbot rebooted itself and locked you out. Sneak back in and hack it again.', 5);
  }
  if (R.t > K.ping) { K.ping = R.t + PING_SECS; lockdownPing(); }
}
// zapped by a bot or a laser: if you were hacking or escaping, the Overbot gets away
function klankCaught() {
  if (!onKlank()) return '';
  K.hacking = false;
  if (!K.escape) return '';
  klankReset();
  return ' The Overbot rebooted itself, so you\'ll have to hack it again.';
}
function klankWin() {
  const first = !klankDone();
  K.escape = 0; K.hack = 0;
  S.klank = { ...S.klank, done: true };
  if (first) S.coins += 400;
  R.bots.forEach(b => { if (b.mode === 'chase' && b.target === myId()) { b.mode = 'return'; b.leg = nearestLeg(b); b.target = ''; } });
  save();
  showCard('You beat Klank!', 'You dive into your ship just as the sirens stop. Deep in the Bolt Works, the Overbot yawns, beeps once and falls fast asleep. ' +
    'No more Zap-bots will be built here: tomorrow the factory starts making ice-cream machines instead. ' +
    (first ? 'Sprocket sends you 400 star-bits to say thank you. ' : '') +
    'The lasers and cameras on Klank are switched off for you now. You are the sneakiest bear in the galaxy! ' +
    (S.stars[2] ? '' : 'Go and see Sprocket: there\'s a present waiting for you.'), 'Hooray!');
}
function klankTick(dt) {
  if (!onKlank()) return;
  laserTick(); camTick(); hackTick(dt); escapeTick();
}
// the mission, for the top bar
function klankStatus() {
  if (klankDone()) return 'Done!';
  if (K.escape) return `Run! ${Math.max(0, Math.ceil(K.escape - R.t))}s`;
  if (K.hack > 0) return `Hack ${hackPct()}%`;
  return 'Find the core';
}

// ---- Sprocket: a little cleaning robot who ran away from the Bolt Works ----
function sprocketDialog(extra) {
  const total = S.pouch.reduce((s, k) => s + ITEMS[k].value, 0);
  const first = S.talked.sprocket === 1 && !klankDone();
  const text = klankDone() ? sprocketStarText()
    : first ? 'Psst! Down here! I\'m Sprocket. I used to sweep the floors in the Bolt Works, where the Overbot builds every Zap-bot in the galaxy. ' +
      'Will you help me switch it off? There\'s nothing to find: you have to sneak into its Core, hack it, and get out alive. ' + klankHint(0)
    : S.pouch.length ? `Ooh, ${ITEMS[S.pouch[0]].name.toLowerCase()}! I\'ll swap you ${total} star-bits for everything in your pouch.`
    : klankHint(K.hintN);
  say(extra || text, [
    ...(klankDone() && !S.stars[2] ? [{ label: 'Take Portal star 2', sub: 'Sprocket found it inside the Overbot', buy: true, fn: takeStar2 }] : []),
    { label: S.pouch.length ? `Sell everything (${S.pouch.length} things)` : 'Nothing to sell yet', price: total ? total + ' bits' : '', off: !S.pouch.length, buy: !!S.pouch.length, fn: sell },
    { label: klankDone() ? 'Where does Portal star 2 go?' : 'How do I switch off the Overbot?', fn: () => renderDialog(klankHint(K.hintN++)) },
    { label: 'Any tips?', fn: () => renderDialog(TIPS3[(S.talked.sprocket + R.t | 0) % TIPS3.length]) },
    { label: 'Who is the Overbot?', fn: () => renderDialog('The Overbot is a giant computer with one big red eye. It builds Zap-bots and sends them to every planet to guard the snacks. It never sleeps, it never blinks, and it HATES bears. Squeak!') },
    ...(klankDone() ? [{ label: 'Did any other robots get away?', fn: () => renderDialog('Some did! Before you came, a gang of robots ran away from the Bolt Works. They call themselves the rebels. ' +
      'I heard they flew all the way to a blue planet called Earth, and they\'re hiding there still. Nobody has told them the Overbot is asleep! Your ship can fly there now. But be careful: Earth is full of humans, and they must never see you.') }] : []),
  ]);
}
// what to do next. Once you're ready, asking again goes through the plan: get in, hack, get out
function klankHint(n) {
  const o = S.owned;
  if (klankDone()) return sprocketStarText();
  if (K.escape) return 'RUN! Back to your ship, quick!';
  if (K.hack > 0) return `The hack is ${hackPct()}% done. Get back to the console in the Core and finish it. Make sure nobody is looking!`;
  if (!o.boots) return 'First, get hover boots from Zip on Zibbo. When the alarm goes off you\'ll need to outrun the Zap-bots here, and a walking bear can\'t.';
  if (!(o.decoy || o.cloak || o.taser)) return 'Inside the Core, a purple Zap-bot circles the Overbot and a camera watches the console. You\'ll want cloak fur from Zip, or a decoy balloon or bot taser from Bix, before you try.';
  return [
    'Step 1: get in. The Core is in the middle of the Bolt Works, the walled factory up north. Go through one of the two doors in its bottom wall: they have laser beams that blink on and off. Wait until a beam switches off, then dash through. Inside, the Core has two more lasers.',
    'Step 2: hack. At the Overbot\'s console, press E. The hack takes 12 seconds and nobody may see you, not even a camera, or you lose some of it. A purple bot circles the Overbot: a decoy, cloak fur or the taser buys you time.',
    'Step 3: get out! When the hack is done, the alarm goes off. Run back to your ship within 60 seconds. The Core\'s lasers switch off, but the door lasers flicker fast. If anything zaps you on the way, the Overbot reboots and you start again.',
  ][(n || 0) % 3];
}
const TIPS3 = [
  'Zap-bots on Klank hear footsteps! Walk near one and it turns to look. Sneak (Shift) whenever a bot is close.',
  'Security cameras sweep back and forth. They see through disguises, but not through cloak fur, and they can\'t see into cable tangles.',
  'A decoy balloon makes the cameras stare at it too. Pop one at the console and you get a few safe seconds.',
  'Laser beams flicker just before they switch on. Wait for one to go dark, then run!',
  'In the lockdown, the Overbot can\'t find you while you hide in a cable tangle or under cloak fur.',
  'The purple Zap-bot inside the Core goes round and round. A bot taser from behind freezes it for 5 seconds.',
  'Gold bolts from the Scrap Heaps sell for a lot. Hover boots float you over the sparky sludge.',
];

// ---- drawing ----
// the Bolt Works wall: steel with a hazard stripe along the top
function drawWalls() {
  for (const w of WALLS) {
    ctx.fillStyle = 'rgba(10,12,20,.35)'; ctx.fillRect(w.x + 6, w.y + 6, w.w, w.h);
    ctx.fillStyle = '#4b5068'; ctx.fillRect(w.x, w.y, w.w, w.h);
    ctx.fillStyle = '#7d8aa0'; ctx.fillRect(w.x, w.y, w.w, Math.min(5, w.h));
    if (w.w > w.h) for (let x = w.x + 4; x < w.x + w.w - 10; x += 24) { ctx.fillStyle = '#ffd34a'; ctx.fillRect(x, w.y + 7, 12, 6); }
  }
}
// conveyor belts with chevrons rolling along
function drawBelts() {
  for (const b of P.belts || []) {
    if (!visible(b.x + b.w / 2, b.y, b.w)) continue;
    ctx.fillStyle = '#2a2d3d'; rrect(ctx, b.x, b.y, b.w, b.h, 12); ctx.fill();
    ctx.strokeStyle = '#5b6178'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (let x = b.x + 20 + (R.t * 40) % 40; x < b.x + b.w - 16; x += 40) {
      ctx.beginPath(); ctx.moveTo(x - 8, b.y + 10); ctx.lineTo(x, b.y + b.h / 2); ctx.lineTo(x - 8, b.y + b.h - 10); ctx.stroke();
    }
  }
}
function drawCamCone(c, i) {
  if (!camsOn() || !visible(c.x, c.y, 300)) return;
  const a = camLook(c), shout = (K.camShout[i] || 0) > R.t + 3;
  ctx.fillStyle = shout ? 'rgba(255,80,80,.24)' : staring(c) ? 'rgba(255,158,199,.14)' : 'rgba(110,190,255,.2)';
  ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.arc(c.x, c.y, camRange(), a - P.diff.camCone, a + P.diff.camCone); ctx.fill();
}
function drawCam(c, i) {
  const a = camLook(c), on = camsOn(), hx = c.x, hy = c.y - 44;
  shadow(c.x, c.y, 10, 4);
  ctx.fillStyle = '#5b6178'; ctx.fillRect(c.x - 3, hy, 6, 44);
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(Math.cos(a) < 0 ? Math.PI : 0); ctx.scale(1, 0.8);
  ctx.fillStyle = '#c9ced8'; rrect(ctx, -10, -9, 22, 16, 4); ctx.fill();
  ctx.fillStyle = '#2a2d3d'; ctx.beginPath(); ctx.arc(14, -1, 6, 0, 7); ctx.fill();
  ctx.fillStyle = !on ? '#4a5a6e' : (K.camShout[i] || 0) > R.t + 3 ? '#ff3b3b' : Math.sin(R.t * 4 + i) > 0 ? '#ff5c5c' : '#7a2a2a';
  ctx.beginPath(); ctx.arc(-4, -3, 2.5, 0, 7); ctx.fill();
  ctx.restore();
}
function drawLaser(l) {
  const on = laserOn(l), soon = laserSoon(l);
  for (const [x, y] of [[l.x1, l.y1], [l.x2, l.y2]]) {   // the two posts
    ctx.fillStyle = '#3a3d4f'; rrect(ctx, x - 6, y - 30, 12, 34, 4); ctx.fill();
    ctx.fillStyle = on ? '#ff3b3b' : soon ? (Math.sin(R.t * 30) > 0 ? '#ff3b3b' : '#5b2a2a') : '#5b2a2a';
    ctx.beginPath(); ctx.arc(x, y - 22, 4, 0, 7); ctx.fill();
  }
  ctx.lineCap = 'round';
  if (on) {
    const wob = Math.sin(R.t * 40) * 0.8;
    ctx.strokeStyle = 'rgba(255,60,60,.35)'; ctx.lineWidth = 12 + wob;
    ctx.beginPath(); ctx.moveTo(l.x1, l.y1 - 14); ctx.lineTo(l.x2, l.y2 - 14); ctx.stroke();
    ctx.strokeStyle = '#ffd6d6'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(l.x1, l.y1 - 14); ctx.lineTo(l.x2, l.y2 - 14); ctx.stroke();
  } else {
    ctx.strokeStyle = soon && Math.sin(R.t * 30) > 0 ? 'rgba(255,80,80,.7)' : 'rgba(255,80,80,.25)'; ctx.lineWidth = 2;
    ctx.setLineDash([6, 10]);
    ctx.beginPath(); ctx.moveTo(l.x1, l.y1 - 14); ctx.lineTo(l.x2, l.y2 - 14); ctx.stroke();
    ctx.setLineDash([]);
  }
}
// the Overbot: a big steel computer with one red eye that follows you around the room
function drawCore() {
  const { x, y } = P.core, done = klankDone(), alarmed = K.escape > 0, t = R.t;
  shadow(x, y + 22, 72, 18);
  ctx.fillStyle = '#2a2d3d'; ctx.beginPath(); ctx.ellipse(x, y + 18, 66, 20, 0, 0, 7); ctx.fill();
  // antennas
  ctx.strokeStyle = '#7d8aa0'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x - 26, y - 108); ctx.lineTo(x - 34, y - 138); ctx.moveTo(x + 26, y - 108); ctx.lineTo(x + 34, y - 138); ctx.stroke();
  for (const [ax, k] of [[x - 34, 0], [x + 34, 1]]) {
    ctx.fillStyle = done ? '#a6e86a' : Math.sin(t * (alarmed ? 14 : 3) + k * 3) > 0 ? '#ff3b3b' : '#6a2a2a';
    ctx.beginPath(); ctx.arc(ax, y - 140, 5, 0, 7); ctx.fill();
  }
  // body
  ctx.fillStyle = '#4b5068'; rrect(ctx, x - 48, y - 112, 96, 130, 24); ctx.fill();
  ctx.fillStyle = '#5f6580'; rrect(ctx, x - 48, y - 112, 96, 22, [24, 24, 0, 0]); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(x + 22, y - 90, 26, 104);
  // vents
  ctx.fillStyle = '#2a2d3d';
  for (let i = 0; i < 3; i++) { rrect(ctx, x - 30, y - 14 + i * 9, 60, 4, 2); ctx.fill(); }
  // the face: a round screen with one eye
  ctx.fillStyle = '#12141f'; ctx.beginPath(); ctx.arc(x, y - 58, 32, 0, 7); ctx.fill();
  if (done) {
    ctx.strokeStyle = '#a6e86a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(x, y - 66, 13, 0.35, Math.PI - 0.35); ctx.stroke();   // a closed, sleepy eye
    ctx.fillStyle = '#fff'; ctx.font = '800 16px Nunito, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('z', x + 40, y - 96 - (t * 8) % 14); ctx.fillText('Z', x + 52, y - 112 - (t * 8 + 7) % 14);
  } else {
    const ex = x, ey = y - 58, a = Math.atan2(S.y - 30 - ey, S.x - ex), d = Math.min(9, dist(S.x, S.y, ex, ey) / 25);
    const g = ctx.createRadialGradient(ex, ey, 2, ex, ey, 30);
    g.addColorStop(0, alarmed ? 'rgba(255,60,60,.9)' : 'rgba(255,90,70,.6)'); g.addColorStop(1, 'rgba(255,60,60,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(ex, ey, 30, 0, 7); ctx.fill();
    ctx.fillStyle = alarmed ? '#ff3b3b' : '#ff6a4d'; ctx.beginPath(); ctx.arc(ex + Math.cos(a) * d, ey + Math.sin(a) * d, 13, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff6ec'; ctx.beginPath(); ctx.arc(ex + Math.cos(a) * d - 4, ey + Math.sin(a) * d - 4, 3.5, 0, 7); ctx.fill();
  }
  // the hack bar goes round the screen
  if (K.hack > 0 && !done) {
    ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(x, y - 58, 39, 0, 7); ctx.stroke();
    ctx.strokeStyle = '#d8f26a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(x, y - 58, 39, -Math.PI / 2, -Math.PI / 2 + K.hack * Math.PI * 2); ctx.stroke();
  }
  // the console in front, with blinking buttons
  ctx.fillStyle = '#7d8aa0'; rrect(ctx, x - 34, y + 22, 68, 18, 6); ctx.fill();
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = ['#ff5c5c', '#ffd34a', '#a6e86a', '#7fd6ff', '#ff9ec7'][i];
    ctx.globalAlpha = done ? 0.35 : 0.55 + 0.45 * Math.sin(t * 5 + i * 1.3);
    ctx.beginPath(); ctx.arc(x - 24 + i * 12, y + 31, 3.5, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // sparks between your paws and the console while you hack
  if (K.hacking) {
    ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(S.x + R.dir * 12, S.y - 26);
    for (let j = 1; j < 5; j++) ctx.lineTo(S.x + (x - S.x) * j / 5 + Math.sin(t * 50 + j) * 5, S.y - 26 + (y + 30 - S.y + 26) * j / 5 + Math.cos(t * 43 + j) * 4);
    ctx.lineTo(x, y + 30); bolt();
  }
}
function klankAdd(add) {
  if (!onKlank()) return;
  (P.lasers || []).forEach(l => add(Math.max(l.y1, l.y2) + 2, (l.x1 + l.x2) / 2, () => drawLaser(l)));
  (P.cams || []).forEach((c, i) => add(c.y, c.x, () => drawCam(c, i)));
  add(P.core.y + 24, P.core.x, drawCore);
}
function klankGlows(glows) {
  if (!onKlank()) return;
  (P.lasers || []).forEach(l => { if (laserOn(l)) for (let k = 0; k <= 4; k++) glows.push([l.x1 + (l.x2 - l.x1) * k / 4, l.y1 - 14 + (l.y2 - l.y1) * k / 4, 60, 'rgba(255,60,60,.4)']); });
  if (camsOn()) (P.cams || []).forEach(c => glows.push([c.x, c.y - 44, 40, 'rgba(255,90,90,.4)']));
  glows.push([P.core.x, P.core.y - 58, 120, klankDone() ? 'rgba(166,232,106,.35)' : 'rgba(255,70,60,.45)']);
}
// the lockdown: the screen edges flash red and a big countdown sits at the top
function drawLockdown() {
  if (!K.escape) return;
  ctx.setTransform(cam.dpr, 0, 0, cam.dpr, 0, 0);
  const pulse = 0.22 + 0.12 * Math.sin(R.t * 8), r = Math.hypot(cam.w, cam.h) / 2;
  const g = ctx.createRadialGradient(cam.w / 2, cam.h / 2, r * 0.55, cam.w / 2, cam.h / 2, r);
  g.addColorStop(0, 'rgba(255,40,40,0)'); g.addColorStop(1, `rgba(255,40,40,${pulse})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, cam.w, cam.h);
  const left = Math.max(0, Math.ceil(K.escape - R.t));
  ctx.font = `400 ${cam.w < 500 ? 22 : 30}px "Lilita One", Nunito, sans-serif`; ctx.textAlign = 'center';
  const text = `LOCKDOWN! Run to your ship: ${left}`, tw = ctx.measureText(text).width + 36;
  const top = Math.max(14, $('gadgets').getBoundingClientRect().bottom - cv.getBoundingClientRect().top + 8);   // below the gadget buttons
  ctx.fillStyle = 'rgba(60,10,20,.78)'; rrect(ctx, cam.w / 2 - tw / 2, top, tw, 46, 23); ctx.fill();
  ctx.fillStyle = left <= 10 && Math.sin(R.t * 10) > 0 ? '#ffd34a' : '#fff7ea'; ctx.fillText(text, cam.w / 2, top + 34);
}
