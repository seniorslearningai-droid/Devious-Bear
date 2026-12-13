// Drawing each frame, the top bar, the game loop and starting up.
function render() {
  const vw = cam.w / cam.z, vh = cam.h / cam.z;
  cam.x = vw >= W ? (W - vw) / 2 : clamp(S.x - vw / 2, 0, W - vw);
  cam.y = vh >= H ? (H - vh) / 2 : clamp(S.y - 30 - vh / 2, 0, H - vh);
  ctx.setTransform(cam.dpr, 0, 0, cam.dpr, 0, 0);
  ctx.fillStyle = '#2f7f73'; ctx.fillRect(0, 0, cam.w, cam.h);
  ctx.setTransform(cam.dpr * cam.z, 0, 0, cam.dpr * cam.z, -cam.x * cam.z * cam.dpr, -cam.y * cam.z * cam.dpr);

  drawGround(); drawWater(); drawGrass(); drawFence();
  R.picnics.forEach(p => visible(p.x, p.y) && drawPicnic(p));
  ctx.font = '400 30px "Lilita One", Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(18,63,62,.45)';
  ZONES.forEach(z => ctx.fillText(z.name, z.x + z.w / 2, z.ly || z.y + 46));
  ctx.fillText('Glow Lake', LAKE.x + 60, LAKE.y + LAKE.ry + 58);
  R.bots.forEach(drawBotCone);

  // everything that stands up, drawn back to front
  const list = [];
  const add = (y, x, fn) => { if (visible(x, y)) list.push([y, fn]); };
  R.trees.forEach(t => add(t.y, t.x, () => drawTree(t)));
  R.rocks.forEach(k => add(k.y, k.x, () => drawRock(k)));
  HOUSES.forEach(h => add(h.y + h.h, h.x + h.w / 2, () => drawHouse(h)));
  R.stalls.forEach(s => { add(s.y + 22, s.x, () => drawStall(s)); add(s.alien.y, s.x, () => drawAlien(s.alien, true)); });
  R.picnics.forEach(p => add(p.alien.y, p.alien.x, () => drawAlien(p.alien, true)));
  R.walkers.forEach(w => add(w.y, w.x, () => drawAlien(w)));
  R.crystals.forEach(c => add(c.y, c.x, () => drawCrystal(c)));
  for (const k in PART_SPOTS) if (S.parts[k] === 'lost') add(PART_SPOTS[k].y, PART_SPOTS[k].x, () => drawPart(k));
  add(SHIP.y + 20, SHIP.x, drawShip);
  FRIENDS.forEach(f => add(f.y, f.x, () => { shadow(f.x, f.y, 18, 6); drawFriend(ctx, f.id, f.x, f.y); }));
  R.bots.forEach(b => add(b.y + 1, b.x, () => drawBot(b)));
  const alpha = cloaked() ? 0.28 + Math.sin(R.t * 12) * 0.06 : hidden() ? 0.55 : 1;
  add(S.y, S.x, () => drawBear(ctx, S.x, S.y, { alpha }));
  list.sort((a, b) => a[0] - b[0]).forEach(e => e[1]());

  // fishing bobber
  if (R.fishing) {
    const bx = FISH_SPOT.x + 60, by = FISH_SPOT.y + Math.sin(R.t * 4) * 2, bite = R.fishing.phase === 'bite';
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(S.x + 24, S.y - 50); ctx.quadraticCurveTo(bx - 10, by - 50, bx, by); ctx.stroke();
    ctx.fillStyle = bite ? '#d8f26a' : '#ff5c5c'; ctx.beginPath(); ctx.arc(bx, by + (bite ? 4 : 0), bite ? 9 : 6, 0, 7); ctx.fill();
    if (bite) { ctx.strokeStyle = '#d8f26a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(bx, by, 18 + (R.t * 40) % 14, 0, 7); ctx.stroke(); }
  }

  // night time, with glowing things
  const glows = [];
  if (darkness()) {
    R.crystals.forEach(c => R.t >= c.back && glows.push([c.x, c.y - 20, 70, 'rgba(111,245,232,.55)']));
    R.picnics.forEach(p => glows.push([p.x, p.y, 90, 'rgba(255,200,120,.35)']));
    R.stalls.forEach(s => glows.push([s.x, s.y - 30, 110, 'rgba(255,200,120,.4)']));
    HOUSES.forEach(h => glows.push([h.x + h.w / 2, h.y + h.h / 2, 100, 'rgba(255,230,150,.35)']));
    for (let y = 60; y < 1400; y += 180) glows.push([GOO[0].x + 60, y, 110, 'rgba(255,90,170,.3)']);
    glows.push([LAKE.x, LAKE.y, 380, 'rgba(70,200,230,.3)'], [SHIP.x, SHIP.y, 120, 'rgba(180,220,255,.3)'], [S.x, S.y - 30, 110, 'rgba(255,240,200,.28)']);
    FRIENDS.forEach(f => glows.push([f.x, f.y - 20, 70, 'rgba(255,240,200,.3)']));
    R.bots.forEach(b => glows.push([b.x, b.y - 30, 60, b.mode === 'chase' ? 'rgba(255,80,80,.5)' : 'rgba(255,230,90,.45)']));
    for (const k in PART_SPOTS) if (S.parts[k] === 'lost') glows.push([PART_SPOTS[k].x, PART_SPOTS[k].y - 20, 90, 'rgba(216,242,106,.5)']);
  }
  drawNight(glows);
  if (darkness()) { // keep the Zap-bot light easy to see after dark
    ctx.setTransform(cam.dpr * cam.z, 0, 0, cam.dpr * cam.z, -cam.x * cam.z * cam.dpr, -cam.y * cam.z * cam.dpr);
    ctx.globalAlpha = 0.6; R.bots.forEach(drawBotCone); ctx.globalAlpha = 1;
  }

  // what E will do here
  ctx.setTransform(cam.dpr, 0, 0, cam.dpr, 0, 0);
  const t = R.playing && !R.dialog && !R.fishing && nearestTarget();
  if (t) {
    const sx = (t.x - cam.x) * cam.z, sy = (t.y - cam.y) * cam.z - 70 * cam.z;
    ctx.font = '800 14px Nunito, sans-serif'; ctx.textAlign = 'center';
    const tw = ctx.measureText(t.label).width + 40;
    ctx.fillStyle = 'rgba(15,59,58,.9)'; rrect(ctx, sx - tw / 2, sy - 16, tw, 30, 15); ctx.fill();
    ctx.fillStyle = '#ff7b5c'; ctx.beginPath(); ctx.arc(sx - tw / 2 + 15, sy - 1, 10, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff7ea'; ctx.fillText('E', sx - tw / 2 + 15, sy + 4); ctx.fillText(t.label, sx + 10, sy + 4);
  }
  if (R.playing) tutArrow();
  if (R.caughtFlash > 0) { ctx.fillStyle = `rgba(255,255,255,${R.caughtFlash / 1.2})`; ctx.fillRect(0, 0, cam.w, cam.h); }
}

let lastHud = '';
function hud() {
  tutPanel();
  const p = (S.time % DAY_LEN) / DAY_LEN;
  const time = p < 0.55 ? 'Day' : p < 0.62 ? 'Dusk' : p < 0.94 ? 'Night' : 'Dawn';
  const parts = Object.values(S.parts).filter(v => v === 'fixed').length;
  const gad = GADGETS.filter(g => S.owned[g.id]).map(g => {
    if (g.id === 'disguise') return `<span class="gad${disguised() ? ' on' : ''}">Disguise ${disguised() ? 'on' : R.t < R.disguiseBlownUntil ? 'fixing' : 'off'} (Q)</span>`;
    if (g.id === 'cloak') return `<span class="gad${cloaked() ? ' on' : R.t < R.cloakReady ? ' wait' : ''}">Cloak ${cloaked() ? 'on' : R.t < R.cloakReady ? Math.ceil(R.cloakReady - R.t) + 's' : 'ready'} (Space)</span>`;
    return `<span class="gad">${g.name}</span>`;
  }).join('') + (R.sneak ? '<span class="gad on">Sneaking</span>' : '');
  const key = [S.coins, S.pouch.length, capacity(), parts, time, gad].join('|');
  if (key === lastHud) return;
  lastHud = key;
  $('sCoins').textContent = S.coins;
  $('sPouch').textContent = `${S.pouch.length}/${capacity()}`;
  $('sParts').textContent = `${parts}/3`;
  $('sTime').textContent = time;
  $('gadgets').innerHTML = gad;
  $('tDis').hidden = !S.owned.disguise; $('tCloak').hidden = !S.owned.cloak;
  $('tDis').classList.toggle('on', disguised());
}

let last = performance.now(), saveTick = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (R.playing) {
    update(dt);
    saveTick += dt; if (saveTick > 10) { saveTick = 0; save(); }
  } else R.t += dt;
  if (cam.w) render();
  hud();
  requestAnimationFrame(frame);
}

function play() {
  $('title').hidden = true; R.playing = true;
  if (S.tut == null && !S.talked.mossa) toast('Walk over to Mossa the snail and press E to say hello.', 5);
}
// title card buttons: a new player picks tutorial or not; a returning player can continue or replay it
let newPlayer = true;
function titleButtons(isNew) {
  newPlayer = isNew;
  $('bPlay').textContent = isNew ? 'Play with tutorial' : 'Continue';
  $('bTut').textContent = isNew ? 'Skip tutorial' : 'Play the tutorial';
  $('bNew').hidden = isNew;
}
function start(data) {
  const had = data && data.parts ? (S = Object.assign(fresh(), data), true) : load();
  makeWorld(); makeArt(); makeActors(); resize();
  titleButtons(!had);
  $('bPlay').addEventListener('click', () => { if (newPlayer) tutStart(); play(); });
  $('bTut').addEventListener('click', () => { if (newPlayer) S.tut = null; else tutStart(); play(); });
  $('tutSkip').addEventListener('click', tutEnd);
  let sure = false;
  $('bNew').addEventListener('click', () => {
    if (!sure) { sure = true; $('bNew').textContent = 'Click again to erase your save'; return; }
    S = fresh(); save(); makeActors(); sure = false; $('bNew').textContent = 'New game'; titleButtons(true);
  });
  $('bMenu').addEventListener('click', () => {
    if (R.dialog) closeDialog();
    R.playing = false; titleButtons(false); $('title').hidden = false; save();
  });
  $('bStay').addEventListener('click', () => { $('ending').hidden = true; R.playing = true; });
  addEventListener('pagehide', save);
  requestAnimationFrame(frame);
}
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
