// Drawing each frame, the top bar, the game loop and starting up.
function render() {
  const vw = cam.w / cam.z, vh = cam.h / cam.z;
  cam.x = vw >= W ? (W - vw) / 2 : clamp(S.x - vw / 2, 0, W - vw);
  cam.y = vh >= H ? (H - vh) / 2 : clamp(S.y - 30 - vh / 2, 0, H - vh);
  ctx.setTransform(cam.dpr, 0, 0, cam.dpr, 0, 0);
  ctx.fillStyle = P.look.void; ctx.fillRect(0, 0, cam.w, cam.h);
  ctx.setTransform(cam.dpr * cam.z, 0, 0, cam.dpr * cam.z, -cam.x * cam.z * cam.dpr, -cam.y * cam.z * cam.dpr);

  drawGround(); drawBelts(); drawWater(); drawGrass(); drawFence(); drawWalls(); drawEarthGround();
  R.picnics.forEach(p => visible(p.x, p.y) && drawPicnic(p));
  ctx.font = '400 30px "Lilita One", Nunito, sans-serif'; ctx.textAlign = 'center';
  ZONES.forEach(z => { ctx.fillStyle = z.ink || P.look.label; ctx.fillText(z.name, z.x + z.w / 2, z.ly || z.y + 46); });
  ctx.fillStyle = P.look.label; ctx.fillText(LAKE.name, LAKE.x + 60, LAKE.y + LAKE.ry + 58);
  R.bots.forEach(drawBotCone);
  if (P.cams) P.cams.forEach(drawCamCone);

  // everything that stands up, drawn back to front
  const list = [];
  const add = (y, x, fn) => { if (visible(x, y)) list.push([y, fn]); };
  R.trees.forEach(t => add(t.y, t.x, () => {
    if (!mushroomWorld() || t.y <= S.y || t.y - S.y > 84 * t.s || Math.abs(t.x - S.x) > 38 * t.s + 20) return drawTree(t);
    ctx.save(); ctx.globalAlpha *= 0.32; drawTree(t); ctx.restore();
  }));
  R.rocks.forEach(k => add(k.y, k.x, () => drawRock(k)));
  HOUSES.forEach(h => add(h.y + h.h, h.x + h.w / 2, () => drawHouse(h)));
  R.stalls.forEach(s => { add(s.y + 22, s.x, () => drawStall(s)); add(s.alien.y, s.x, () => drawAlien(s.alien, true)); });
  R.picnics.forEach(p => add(p.alien.y, p.alien.x, () => drawAlien(p.alien, true)));
  R.walkers.forEach(w => add(w.y, w.x, () => drawAlien(w)));
  R.crystals.forEach(c => add(c.y, c.x, () => drawCrystal(c)));
  const spots = partsOn(P.id).filter(k => S.parts[k] === 'lost' && PARTS[k].x != null && (!PARTS[k].night || isNight()));
  spots.forEach(k => add(PARTS[k].y, PARTS[k].x, () => drawPart(k)));
  add(SHIP.y + 20, SHIP.x, drawShip);
  if (P.lantern) add(P.lantern.y, P.lantern.x, drawLantern);
  portalAdd(add);
  portal2Add(add);
  klankAdd(add);   // Klank's lasers, cameras and the Overbot
  earthAdd(add);   // Earth's willows, scarecrow and lookout, and the lost thing in your paws
  if (R.decoy) add(R.decoy.y, R.decoy.x, () => drawDecoy(R.decoy));
  FRIENDS.forEach(f => add(f.y, f.x, () => { shadow(f.x, f.y, 18, 6); drawFriend(ctx, f.id, f.x, f.y); }));
  R.bots.forEach(b => add(b.y + 1, b.x, () => drawBot(b)));
  netAddBears(add);
  const alpha = cloaked() ? 0.28 + Math.sin(R.t * 12) * 0.06 : hidden() ? 0.55 : R.t < R.mechSafe && Math.sin(R.t * 30) > 0 ? 0.45 : 1;
  add(S.y, S.x, () => drawBear(ctx, S.x, S.y, { alpha }));
  list.sort((a, b) => a[0] - b[0]).forEach(e => e[1]());
  drawTaseFx();

  // fishing bobber
  if (R.fishing) {
    const bx = FISH_SPOT.x + FISH_SPOT.bob, by = FISH_SPOT.y + Math.sin(R.t * 4) * 2, bite = R.fishing.phase === 'bite';
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(S.x + Math.sign(FISH_SPOT.bob) * 24, S.y - 50); ctx.quadraticCurveTo(bx - 10, by - 50, bx, by); ctx.stroke();
    ctx.fillStyle = bite ? '#d8f26a' : '#ff5c5c'; ctx.beginPath(); ctx.arc(bx, by + (bite ? 4 : 0), bite ? 9 : 6, 0, 7); ctx.fill();
    if (bite) { ctx.strokeStyle = '#d8f26a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(bx, by, 18 + (R.t * 40) % 14, 0, 7); ctx.stroke(); }
  }

  // night time, with glowing things
  const glows = [];
  if (darkness()) {
    const L = P.look;
    R.crystals.forEach(c => R.t >= c.back && glows.push([c.x, c.y - 20, 70, L.crystalGlow]));
    R.picnics.forEach(p => glows.push([p.x, p.y, 90, 'rgba(255,200,120,.35)']));
    R.stalls.forEach(s => glows.push([s.x, s.y - 30, 110, 'rgba(255,200,120,.4)']));
    HOUSES.forEach(h => glows.push([h.x + h.w / 2, h.y + h.h / 2, 100, 'rgba(255,230,150,.35)']));
    for (const r of GOO) {   // a glow every so often along the river
      if (r.h > r.w) for (let y = 60; y < r.h; y += 180) glows.push([r.x + r.w / 2, r.y + y, 110, L.riverGlow]);
      else if (P.id) for (let x = 60; x < r.w; x += 180) glows.push([r.x + x, r.y + r.h / 2, 100, L.riverGlow]);
    }
    glows.push([LAKE.x, LAKE.y, 380, L.lakeGlow], [SHIP.x, SHIP.y, 120, 'rgba(180,220,255,.3)'], [S.x, S.y - 30, 110, 'rgba(255,240,200,.28)']);
    (P.shrooms || []).forEach(([x, y, col]) => glows.push([x, y - 12, 50, col === '#7ff5ff' ? 'rgba(127,245,255,.5)' : 'rgba(255,158,240,.5)']));
    if (P.lantern) {
      const lit = partsOn(1).filter(k => S.parts[k] === 'fixed').length;
      if (S.won) glows.push([P.lantern.x, P.lantern.y - 110, 380, 'rgba(255,196,100,.32)']);
      else if (lit) glows.push([P.lantern.x, P.lantern.y - 110, 50 + lit * 25, 'rgba(255,227,107,.5)']);
    }
    FRIENDS.forEach(f => glows.push([f.x, f.y - 20, 70, 'rgba(255,240,200,.3)']));
    portalGlows(glows);
    portal2Glows(glows);
    klankGlows(glows);
    earthGlows(glows);
    R.bots.forEach(b => glows.push([b.x, b.y - 30, 60, b.mode === 'chase' ? 'rgba(255,80,80,.5)' : 'rgba(255,230,90,.45)']));
    spots.forEach(k => glows.push([PARTS[k].x, PARTS[k].y - 20, 90, 'rgba(216,242,106,.5)']));
  }
  drawNight(glows);
  if (darkness()) { // keep the Zap-bot light easy to see after dark
    ctx.setTransform(cam.dpr * cam.z, 0, 0, cam.dpr * cam.z, -cam.x * cam.z * cam.dpr, -cam.y * cam.z * cam.dpr);
    ctx.globalAlpha = 0.6; R.bots.forEach(drawBotCone); if (P.cams) P.cams.forEach(drawCamCone); ctx.globalAlpha = 1;
  }
  ctx.setTransform(cam.dpr * cam.z, 0, 0, cam.dpr * cam.z, -cam.x * cam.z * cam.dpr, -cam.y * cam.z * cam.dpr);
  netLabels();

  drawActLabel(R.playing && !R.dialog && !R.fishing && nearestTarget());
  if (R.playing) { tutArrow(); netEdgeMarkers(); earthArrow(); }
  drawLockdown();
  if (R.caughtFlash > 0) {   // the whole screen flashes white
    ctx.setTransform(cam.dpr, 0, 0, cam.dpr, 0, 0);
    ctx.fillStyle = `rgba(255,255,255,${R.caughtFlash / 1.2})`; ctx.fillRect(0, 0, cam.w, cam.h);
  }
}

// what E will do here: a label above the thing (t.top: how high above it, if it's tall)
function drawActLabel(t) {
  if (!t) return;
  ctx.setTransform(cam.dpr, 0, 0, cam.dpr, 0, 0);
  const sx = (t.x - cam.x) * cam.z, sy = (t.y - cam.y) * cam.z - (t.top || 70) * cam.z;
  ctx.font = '800 14px Nunito, sans-serif'; ctx.textAlign = 'center';
  const tw = ctx.measureText(t.label).width + 40;
  ctx.fillStyle = 'rgba(15,59,58,.9)'; rrect(ctx, sx - tw / 2, sy - 16, tw, 30, 15); ctx.fill();
  ctx.fillStyle = '#ff7b5c'; ctx.beginPath(); ctx.arc(sx - tw / 2 + 15, sy - 1, 10, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff7ea'; ctx.fillText('E', sx - tw / 2 + 15, sy + 4); ctx.fillText(t.label, sx + 10, sy + 4);
}

let lastHud = '';
function hud() {
  tutPanel();
  const p = (S.time % DAY_LEN) / DAY_LEN;
  const time = p < 0.55 ? 'Day' : p < 0.62 ? 'Dusk' : p < 0.94 ? 'Night' : 'Dawn';
  const ks = partsOn(P.id), parts = ks.filter(k => S.parts[k] === 'fixed').length;
  const goal = onKlank() ? klankStatus() : onBimble() ? bimbleStatus() : `${parts}/${ks.length}`;   // Klank has a mission, Bimble has badges
  const held = onEarth() && carrying();
  // chips for the gadgets you switch on yourself
  const gad = GADGETS.filter(g => S.owned[g.id] && g.key && !onBimble() && !(onEarth() && g.id === 'disguise')).map(g => {   // no disguise on Earth
    if (g.id === 'disguise') return `<span class="gad${disguised() ? ' on' : ''}">Disguise ${disguised() ? 'on' : R.t < R.disguiseBlownUntil ? 'fixing' : 'off'} (Q)</span>`;
    if (g.id === 'cloak') return `<span class="gad${cloaked() ? ' on' : R.t < R.cloakReady ? ' wait' : ''}">Cloak ${cloaked() ? 'on' : R.t < R.cloakReady ? Math.ceil(R.cloakReady - R.t) + 's' : 'ready'} (Space)</span>`;
    if (g.id === 'taser') return `<span class="gad${R.t < R.taserReady ? ' wait' : ''}">Taser ${R.t < R.taserReady ? Math.ceil(R.taserReady - R.t) + 's' : 'ready'} (R)</span>`;
    if (g.id === 'decoy') return `<span class="gad${R.decoy ? ' on' : R.t < R.decoyReady ? ' wait' : ''}">Decoy ${R.decoy ? 'out' : R.t < R.decoyReady ? Math.ceil(R.decoyReady - R.t) + 's' : 'ready'} (F)</span>`;
    return '';
  }).join('') + (R.sneak ? '<span class="gad on">Sneaking</span>' : '') + (held ? `<span class="gad on">Carrying: ${PARTS[held].name}</span>` : '') + (S.stars[1] === 'have' ? '<span class="gad on">Portal star 1</span>' : '') +
    (S.stars[2] === 'have' ? '<span class="gad on">Portal star 2</span>' : '') +
    (!mechOn() ? '' : mechFixing() ? `<span class="gad wait">Mech repairing ${mechClock()}</span>` : '<span class="gad on">Mech: extra life</span>');
  const online = !S.online || NET.status === 'off' ? '' : NET.status === 'error' ? 'off' : netOnline() ? String(NET.others.size + 1) : '...';
  const key = [S.coins, pouchUsed(), capacity(), P.id, goal, time, gad, online].join('|');
  if (key === lastHud) return;
  lastHud = key;
  $('sCoins').textContent = S.coins;
  $('sPouch').textContent = `${pouchUsed()}/${capacity()}`;
  $('sParts').textContent = goal;
  $('sParts').dataset.label = ['Ship parts', 'Lantern shards', 'Mission', 'Badges', 'Returned'][P.id];
  $('sParts').dataset.short = [' parts', ' shards', '', ' badges', ' home'][P.id];
  $('sParts').title = ['Ship parts', 'Star Lantern shards', 'Your mission: switch off the Overbot', 'Bimble badges', 'Lost things you\'ve put back home'][P.id];
  $('sTime').textContent = time;
  $('gadgets').innerHTML = gad;
  $('tDis').hidden = !S.owned.disguise || onEarth(); $('tCloak').hidden = !S.owned.cloak; $('tDecoy').hidden = !S.owned.decoy; $('tTaser').hidden = !S.owned.taser;
  $('sOnline').hidden = !online; $('sOnline').textContent = online;
  $('sOnline').title = online === 'off' ? 'Online play isn\'t working right now' : 'Bears playing on this planet, you included';
  $('tChat').hidden = !netOnline();
  $('tDis').classList.toggle('on', disguised());
}

let last = performance.now(), saveTick = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (SW.on || SF.on || R.playing) mechTick(dt);   // the mech suit repairs itself while you play
  if (SW.on) swUpdate(dt);   // through the portal, on the Starway
  else if (SF.on) sfUpdate(dt);   // through portal 2, in the Sky Forge
  else if (R.playing) {
    onBimble() ? bmUpdate(dt) : update(dt);   // Bimble is side-on, with running and jumping
    saveTick += dt; if (saveTick > 10) { saveTick = 0; save(); }
  } else R.t += dt;
  netTick(dt);
  if (cam.w) SW.on ? swRender() : SF.on ? sfRender() : onBimble() ? bmRender() : render();
  hud();
  requestAnimationFrame(frame);
}

function play() {
  $('title').hidden = true; R.playing = true;
  if (S.tut == null && P.id === 0 && !S.talked.mossa) toast('Walk over to Mossa the snail and press E to say hello.', 5);
  if (P.id === 1 && !S.talked.nimbo) toast('Find Nimbo the cloud-whale in Glim Camp, just north of the ship.', 5);
  else if (P.id === 1 && S.won && !S.stars[1]) toast('Nimbo has something magical for you in Glim Camp.', 5);
  else if (S.won && !S.seen3 && P.id !== 2) toast('Your ship\'s radio is picking up a call for help from planet Klank!', 5);
  else if (klankDone() && !S.seen5 && P.id !== 2 && P.id !== 4) toast('Your ship\'s radio is picking up a faint beep-beep from a blue planet called Earth...', 5);
  if (P.id === 2 && !S.talked.sprocket) toast('Find Sprocket, the little cleaning robot, just north of your ship.', 5);
  else if (P.id === 2 && klankDone() && !S.stars[2]) toast('Sprocket has a present for you, just north of your ship.', 5);
  if (onEarth() && !S.talked.bramble) toast('Find Bramble the badger, just north of your ship. Don\'t let any humans see you!', 5);
  else if (onEarth() && carrying()) toast(`You're still carrying the ${PARTS[carrying()].name.toLowerCase()}. Follow the arrow to its home.`, 5);
  if (onBimble() && !S.talked.bumble) toast('Say hello to Bumble the bee, just to the right of your ship.', 5);
  else if (onBimble() && badges() === BIM_TEACH.length && !S.bimble.crown) toast('Bumble has a prize for you, just to the right of your ship!', 5);
}
// title card buttons: a new player picks tutorial or not; a returning player can continue or replay it
let newPlayer = true;
function titleButtons(isNew) {
  newPlayer = isNew;
  $('bPlay').textContent = isNew ? 'Play with tutorial' : 'Continue';
  $('bTut').textContent = isNew ? 'Skip tutorial' : 'Play the tutorial';
  $('bNew').hidden = isNew;
  $('bTut').hidden = !isNew && P.id !== 0;   // the tutorial lives on Zibbo
}
function start(data) {
  const had = data && data.parts ? (restore(data), true) : load();
  enterPlanet(S.planet);
  if (!S.mushroomFix) {
    freeFromMushrooms();
    S.mushroomFix = true;
    save();
  }
  resize();
  titleButtons(!had);
  whoSetup();
  $('bPlay').addEventListener('click', () => { whoRead(); if (newPlayer) tutStart(); play(); });
  $('bTut').addEventListener('click', () => { whoRead(); if (newPlayer) S.tut = null; else tutStart(); play(); });
  $('tutSkip').addEventListener('click', tutEnd);
  let sure = false;
  $('bNew').addEventListener('click', () => {
    if (!sure) { sure = true; $('bNew').textContent = 'Click again to erase your save'; return; }
    // Prevent pagehide from restoring the erased save. Reload to reset runtime state too.
    removeEventListener('pagehide', save);
    S = fresh();
    try { localStorage.removeItem(SAVE_KEY); } catch { save(); }
    location.reload();
  });
  $('bMenu').addEventListener('click', () => {
    swLeave(true); sfLeave(true);
    if (R.dialog) closeDialog();
    chatMenu(false);
    R.playing = false; titleButtons(false); whoSetup(); $('title').hidden = false; save();
  });
  $('bStay').addEventListener('click', () => { $('ending').hidden = true; R.playing = true; });
  addEventListener('pagehide', save);
  requestAnimationFrame(frame);
}
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
