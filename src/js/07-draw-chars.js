// Drawing characters and things: the bear, aliens, Zap-bots, friends, snacks, ship parts, shards and the decoy.
// pose: how a bear looks right now. Your own comes from the game; other players' come over the network.
function myPose() {
  return { dir: R.dir, moving: R.moving, walk: R.walk, sneak: R.sneak, disguise: disguised(), fur: S.fur || 0, costume: S.costume || '',
    boots: !!S.owned.boots, jet: !!S.owned.jet, flying: R.flying, shielded: R.shielded, ...mechPose() };
}
function drawBear(c, x, y, opts = {}) {
  const p = opts.pose || myPose(), F = FURS[p.fur] || FURS[0], dir = p.dir;
  const t = R.t, bob = p.moving ? Math.abs(Math.sin(p.walk)) * 3 : Math.sin(t * 2 + x) * 0.8;
  const step = p.moving ? Math.sin(p.walk) * 4 : 0, sq = p.sneak ? 0.85 : 1;
  c.save(); c.translate(x, y);
  if (opts.alpha) c.globalAlpha = opts.alpha;
  if (!opts.noShadow) { c.fillStyle = 'rgba(20,40,50,.25)'; c.beginPath(); c.ellipse(4, 2, 20, 8, 0, 0, 7); c.fill(); }
  if (p.boots) { c.fillStyle = 'rgba(111,245,232,.55)'; c.beginPath(); c.ellipse(0, 2, 16, 5, 0, 0, 7); c.fill(); c.translate(0, -5); }
  if (p.flying) {
    c.translate(0, -14);
    c.fillStyle = '#ffb347'; c.beginPath(); c.moveTo(-14 * dir, 0); c.lineTo(-10 * dir, 18 + Math.random() * 8); c.lineTo(-6 * dir, 0); c.fill();
  }
  c.scale(dir, sq);
  // feet
  c.fillStyle = F.feet;
  c.beginPath(); c.ellipse(-8 + step, -2, 7, 5, 0, 0, 7); c.ellipse(8 - step, -2, 7, 5, 0, 0, 7); c.fill();
  if (p.costume === 'mech') mechBoots(c, step);
  c.translate(0, -bob);
  if (p.jet) { c.fillStyle = '#8f9bb0'; rrect(c, -22, -40, 12, 24, 4); c.fill(); }
  if (p.costume === 'star') starCape(c, p, t);
  if (p.costume === 'mech') mechPack(c, p, t);
  // body
  c.fillStyle = F.body; c.beginPath(); c.ellipse(0, -20, 18, 18, 0, 0, 7); c.fill();
  c.fillStyle = F.belly; c.beginPath(); c.ellipse(3, -16, 10, 11, 0, 0, 7); c.fill();
  if (p.costume === 'star') starCollar(c);
  if (p.costume === 'mech') mechArmour(c, p, t);
  // head
  c.fillStyle = F.body; c.beginPath(); c.arc(6, -44, 15, 0, 7); c.fill();
  c.beginPath(); c.arc(-4, -57, 6, 0, 7); c.arc(15, -57, 6, 0, 7); c.fill();
  c.fillStyle = F.ear; c.beginPath(); c.arc(-4, -57, 3, 0, 7); c.arc(15, -57, 3, 0, 7); c.fill();
  c.fillStyle = F.muzzle; c.beginPath(); c.ellipse(15, -40, 8, 6, 0, 0, 7); c.fill();
  c.fillStyle = '#2a1a12'; c.beginPath(); c.arc(20, -42, 2.6, 0, 7); c.fill();
  c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.ellipse(0, -52, 7, 4, -0.4, 0, 7); c.fill();
  if (p.costume === 'star') starTiara(c, t);
  if (p.costume === 'crown') flowerCrown(c, t);
  if (p.costume === 'leafy') leafyHat(c, t);
  if (p.disguise) {
    c.fillStyle = '#d8f26a'; rrect(c, -2, -52, 22, 9, 4); c.fill();
    c.fillStyle = '#123f3e'; c.beginPath(); c.arc(5, -47.5, 2.5, 0, 7); c.arc(14, -47.5, 2.5, 0, 7); c.fill();
    c.strokeStyle = '#d8f26a'; c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(0, -56); c.quadraticCurveTo(-8, -72, -2, -78 + Math.sin(t * 5) * 2); c.moveTo(10, -58); c.quadraticCurveTo(14, -74, 20, -78 + Math.cos(t * 5) * 2); c.stroke();
    c.fillStyle = '#ff5fa2'; c.beginPath(); c.arc(-2, -78 + Math.sin(t * 5) * 2, 3.5, 0, 7); c.arc(20, -78 + Math.cos(t * 5) * 2, 3.5, 0, 7); c.fill();
  } else {
    c.fillStyle = '#2a1a12'; c.beginPath(); c.arc(10, -47, 2.4, 0, 7); c.fill();
  }
  if (p.costume === 'mech') mechHelmet(c, p, t);
  if (p.shielded) { // heat shield bubble over the lava
    c.fillStyle = 'rgba(170,230,255,.28)'; c.strokeStyle = 'rgba(220,245,255,.9)'; c.lineWidth = 2.5;
    c.beginPath(); c.ellipse(2, -30, 34, 40, 0, 0, 7); c.fill(); c.stroke();
  }
  if (p.costume === 'mech' && p.mechHit < 0.8) {   // the suit just took a hit: a ring of energy bursts out
    const k = p.mechHit / 0.8;
    c.strokeStyle = `rgba(127,245,255,${1 - k})`; c.lineWidth = 1 + 4 * (1 - k);
    c.beginPath(); c.ellipse(2, -30, 26 + k * 40, 32 + k * 44, 0, 0, 7); c.stroke();
  }
  c.restore();
}

// the mech suit: shiny steel armour with a glowing core, a big robot arm, thruster vents and a glass helmet
// with an antenna. Only earned by reaching the Sky Forge through portal 2. It's an extra life: ready, the core glows
// blue and the antenna green. In repair mode (p.mechHurt) the core blinks red, the arm sparks, the pack smokes
// and the helmet glass is cracked.
function mechBoots(c, step) {
  for (const fx of [-8 + step, 8 - step]) {
    c.fillStyle = '#6c7a96'; rrect(c, fx - 8, -9, 16, 11, 4); c.fill();
    c.fillStyle = '#b8c4d8'; rrect(c, fx - 7, -9, 14, 4, 2); c.fill();
    c.fillStyle = '#ffd34a'; c.fillRect(fx - 6, -3, 12, 2);
  }
}
function mechPack(c, p, t) {
  c.fillStyle = '#56627e'; rrect(c, -29, -44, 14, 30, 5); c.fill();
  c.fillStyle = '#ffd34a'; c.fillRect(-27, -38, 10, 3);
  c.fillStyle = '#3c4660'; rrect(c, -27, -16, 5, 6, 2); c.fill(); rrect(c, -21, -16, 5, 6, 2); c.fill();
  if (p.mechHurt) {   // repair mode: no flames, just puffs of smoke
    for (let i = 0; i < 3; i++) {
      const k = (t * 0.7 + i / 3) % 1;
      c.fillStyle = `rgba(120,124,140,${0.55 * (1 - k)})`;
      c.beginPath(); c.arc(-22 - k * 6, -46 - k * 26, 3 + k * 6, 0, 7); c.fill();
    }
    return;
  }
  const f = p.moving ? 7 + Math.sin(t * 30) * 2 : 3 + Math.sin(t * 8);   // little blue thruster flames
  c.fillStyle = 'rgba(111,245,232,.85)';
  for (const vx of [-24.5, -18.5]) { c.beginPath(); c.moveTo(vx - 2.5, -10); c.lineTo(vx, -10 + f); c.lineTo(vx + 2.5, -10); c.fill(); }
}
function mechArmour(c, p, t) {
  c.fillStyle = '#aebbd0'; rrect(c, -13, -35, 29, 28, 10); c.fill();
  c.strokeStyle = '#6c7a96'; c.lineWidth = 2; c.stroke();
  c.fillStyle = '#8d9ab3'; rrect(c, -13, -13, 29, 6, 3); c.fill();   // a belt
  c.fillStyle = '#123f3e'; c.beginPath(); c.arc(5, -23, 6, 0, 7); c.fill();   // the core, softly glowing
  const redOn = p.mechHurt && Math.sin(t * 9) > 0;
  if (redOn) { c.fillStyle = 'rgba(255,70,70,.35)'; c.beginPath(); c.arc(5, -23, 10, 0, 7); c.fill(); }   // a red warning glow
  c.fillStyle = p.mechHurt ? (redOn ? '#ff4f4f' : '#7a2430') : `rgba(111,245,232,${0.7 + 0.3 * Math.sin(t * 4)})`;
  c.beginPath(); c.arc(5, -23, 4, 0, 7); c.fill();
  if (p.mechHurt) {   // a crack across the chest plate
    c.strokeStyle = '#4a5570'; c.lineWidth = 1.6; c.lineCap = 'round';
    c.beginPath(); c.moveTo(14, -33); c.lineTo(10.5, -29); c.lineTo(14, -26); c.lineTo(11.5, -20); c.stroke();
  }
  c.fillStyle = '#ffd34a';
  [[-9, -31], [12, -31], [-9, -16], [12, -16]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 1.6, 0, 7); c.fill(); });
  // the robot arm, swinging as you walk
  const sw = p.moving ? Math.sin(p.walk) * 0.45 : Math.sin(t * 2) * 0.06;
  c.save(); c.translate(-2, -30); c.rotate(-0.35 + sw);
  c.fillStyle = '#8d9ab3'; c.beginPath(); c.arc(0, 0, 7, 0, 7); c.fill();   // shoulder
  c.fillStyle = '#6c7a96'; rrect(c, -3.5, 0, 7, 13, 3); c.fill();
  c.translate(0, 13); c.rotate(-0.7);
  c.fillStyle = '#56627e'; c.beginPath(); c.arc(0, 0, 4, 0, 7); c.fill();   // elbow
  c.fillStyle = '#aebbd0'; rrect(c, -4.5, 0, 9, 12, 3); c.fill();
  c.fillStyle = '#56627e'; c.beginPath(); c.arc(0, 14, 5.5, 0, 7); c.fill();   // fist
  c.fillStyle = '#ffd34a'; c.fillRect(-4, 10.5, 8, 2);
  c.restore();
  if (p.mechHurt && Math.sin(t * 11) + Math.sin(t * 17) > 1.1) {   // sparks fizzing at the shoulder
    c.strokeStyle = '#ffe65a'; c.lineWidth = 1.6; c.lineCap = 'round';
    for (let i = 0; i < 4; i++) { const a = i * 1.7 + t * 23; c.beginPath(); c.moveTo(-2, -32); c.lineTo(-2 + Math.cos(a) * 10, -32 + Math.sin(a) * 10); c.stroke(); }
  }
}
function mechHelmet(c, p, t) {
  c.fillStyle = '#6c7a96'; rrect(c, -10, -34, 32, 6, 3); c.fill();   // the collar
  c.fillStyle = 'rgba(170,230,255,.25)'; c.strokeStyle = '#dff6ff'; c.lineWidth = 2.5;
  c.beginPath(); c.arc(6, -47, 22, 0, 7); c.fill(); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 3; c.lineCap = 'round';
  c.beginPath(); c.arc(6, -47, 17, -2.7, -2.0); c.stroke();
  if (p.mechHurt) {   // cracked glass
    c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(22, -60); c.lineTo(16, -53); c.lineTo(19, -49); c.lineTo(13, -43); c.moveTo(16, -53); c.lineTo(10, -56); c.stroke();
  }
  c.strokeStyle = '#6c7a96'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-6, -66); c.lineTo(-11, -77); c.stroke();
  // the antenna light: slow green while the extra life is ready, fast red while the suit repairs itself
  c.fillStyle = p.mechHurt ? (Math.sin(t * 12) > 0 ? '#ff4040' : '#ffb0b0') : (Math.sin(t * 3) > 0 ? '#4dff8f' : '#c8ffd9');
  c.beginPath(); c.arc(-11, -78, 3.2, 0, 7); c.fill();
}

// the Starway cape: midnight blue with twinkling gold stars, swishing out behind you as you walk,
// a collar round your neck, a gold star clasp and a little tiara. Only earned by crossing the Starway.
function starCape(c, p, t) {
  const sw = p.moving ? Math.sin(p.walk * 1.2) * 4 : Math.sin(t * 2) * 1.5;   // how far the hem swishes
  c.fillStyle = '#262a78';
  c.beginPath(); c.moveTo(6, -38);
  c.bezierCurveTo(-16, -44, -30, -28, -38 + sw, 0);
  c.quadraticCurveTo(-30, 5, -22 + sw * 0.5, 0); c.quadraticCurveTo(-14, 5, -6, 0);   // a wavy hem
  c.lineTo(6, -20); c.closePath(); c.fill();
  c.strokeStyle = '#7b6cff'; c.lineWidth = 2.5; c.lineJoin = 'round';   // the lilac lining along the edge
  c.beginPath(); c.moveTo(-6, -38); c.bezierCurveTo(-22, -38, -30, -26, -38 + sw, 0); c.stroke();
  [[-31, -6, 2.2], [-26, -17, 1.7], [-22, -6, 1.5], [-21, -28, 1.4]].forEach(([x, y, r], i) => {
    c.save(); c.globalAlpha *= 0.6 + 0.4 * Math.sin(t * 3 + i * 1.7);   // the stars twinkle
    starShape(c, x + sw * (y + 38) / 38, y, r * 2, '#ffe36b');
    c.restore();
  });
}
function starCollar(c) {
  c.fillStyle = '#262a78';
  c.beginPath(); c.moveTo(-13, -37); c.quadraticCurveTo(3, -25, 20, -31);
  c.lineTo(19, -37); c.quadraticCurveTo(3, -31, -10, -41); c.closePath(); c.fill();
}
// Bimble's prize: a ring of leaves and flowers resting between the ears
function flowerCrown(c, t) {
  c.strokeStyle = '#4fa36b'; c.lineWidth = 3.5; c.lineCap = 'round';
  c.beginPath(); c.arc(6, -44, 15.5, -2.75, -0.4); c.stroke();
  const cols = ['#ff8fb8', '#fff6ec', '#ffe36b', '#b49bff', '#ff8fb8', '#fff6ec'];
  for (let i = 0; i < 6; i++) {
    const a = -2.7 + i * 0.44, x = 6 + Math.cos(a) * 15.5, y = -44 + Math.sin(a) * 15.5 + (i % 2 ? 0 : Math.sin(t * 2 + i) * 0.5);
    c.fillStyle = cols[i];
    for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(x + Math.cos(k * 1.26) * 2.6, y + Math.sin(k * 1.26) * 2.6, 2.2, 0, 7); c.fill(); }
    c.fillStyle = '#ffd34a'; c.beginPath(); c.arc(x, y, 1.6, 0, 7); c.fill();
  }
}
// Earth's prize: a wide hat woven from willow leaves
function leafyHat(c, t) {
  c.fillStyle = '#5c9c3f'; c.beginPath(); c.ellipse(6, -57, 22, 5.5, -0.08, 0, 7); c.fill();
  c.fillStyle = '#6fae4a'; c.beginPath(); c.ellipse(5, -62, 12, 9, -0.08, Math.PI, 0); c.fill(); c.fillRect(-7, -62, 24, 4);
  for (let i = 0; i < 7; i++) {
    const x = -13 + i * 6.3, y = -56 + Math.sin(i * 1.7) * 1.5, sw = Math.sin(t * 2 + i) * 0.15;
    c.fillStyle = i % 2 ? '#8fc25a' : '#4f8c34';
    c.beginPath(); c.ellipse(x, y + 3, 2.6, 6, 0.3 + sw + (i - 3) * 0.12, 0, 7); c.fill();
  }
  c.fillStyle = '#ff8fb8'; c.beginPath(); c.arc(13, -63, 2.6, 0, 7); c.fill();
  c.fillStyle = '#ffe36b'; c.beginPath(); c.arc(13, -63, 1.1, 0, 7); c.fill();
}
function starTiara(c, t) {
  starShape(c, 15, -29, 4.5, '#ffe36b', '#b8860b');   // the clasp holding the cape on
  c.strokeStyle = '#ffd34a'; c.lineWidth = 3; c.lineCap = 'round';
  c.beginPath(); c.arc(6, -44, 14.5, -2.45, -0.75); c.stroke();
  starShape(c, 5, -64 + Math.sin(t * 2.5) * 0.8, 7, '#ffe36b', '#b8860b');
}

function drawAlien(a, sitting) {
  if (onEarth()) return drawHuman(a, sitting);   // Earth has humans instead (10-earth.js)
  const { x, y } = a, bob = Math.sin(R.t * 3 + x) * 1.5;
  if (!a.sleep && !sitting) shadow(x, y, 14, 5);
  // looking cone, so you can tell where they are watching
  if (!a.sleep && !disguised() && a.a !== undefined) {
    const D = P.diff;
    ctx.fillStyle = a.shout > 0 ? 'rgba(255,90,90,.16)' : P.look.alienCone;
    ctx.beginPath(); ctx.moveTo(x, y - 14); ctx.arc(x, y - 14, D.alien * (R.sneak ? 0.6 : 1) * (isNight() ? 0.75 : 1), a.a - D.alienCone, a.a + D.alienCone); ctx.fill();
  }
  ctx.save(); ctx.translate(x, y + (sitting ? 0 : bob));
  if (a.big) ctx.scale(1.25, 1.25);
  ctx.fillStyle = a.color; ctx.beginPath(); ctx.ellipse(0, -16, 15, 18, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.beginPath(); ctx.ellipse(-5, -24, 5, 7, -0.3, 0, 7); ctx.fill();
  if (a.guard) { // Frozzle guards wear helmets
    ctx.fillStyle = '#53618a'; ctx.beginPath(); ctx.ellipse(0, -27, 15, 9, 0, Math.PI, 0); ctx.fill(); ctx.fillRect(-15, -28, 30, 4);
    ctx.fillStyle = '#9aa8c8'; ctx.beginPath(); ctx.moveTo(-4, -35); ctx.lineTo(0, -43); ctx.lineTo(4, -35); ctx.fill();
  }
  if (a.carries && S.parts[a.carries] === 'lost') drawShard(ctx, -15, -12, 9);
  const lx = Math.cos(a.a || 0) * 3, ly = Math.sin(a.a || 0) * 2;
  for (let i = 0; i < a.eyes; i++) {
    const ex = (i - (a.eyes - 1) / 2) * 10, ey = -40 - (i % 2) * 5;
    ctx.strokeStyle = a.color; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(ex * 0.5, -30); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex, ey, 6, 0, 7); ctx.fill();
    if (a.sleep) { ctx.strokeStyle = '#2a1a12'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(ex - 4, ey); ctx.lineTo(ex + 4, ey); ctx.stroke(); }
    else { ctx.fillStyle = '#2a1a12'; ctx.beginPath(); ctx.arc(ex + lx, ey + ly, 2.8, 0, 7); ctx.fill(); }
  }
  ctx.restore();
  ctx.textAlign = 'center';
  if (a.sleep) { ctx.fillStyle = '#fff'; ctx.font = '800 14px Nunito, sans-serif'; ctx.fillText('z', x + 18, y - 52 - (R.t * 8) % 12); }
  if (a.shout > 4) { ctx.fillStyle = '#ff5c5c'; ctx.font = '900 26px Nunito, sans-serif'; ctx.fillText('!', x, y - 58); }
}

// yellow light: a normal Zap-bot. Purple light: a seeker that sees through your disguise
// Earth's rebel robots shine blue, and the ones asleep at their dock see nothing
function drawBotCone(b) {
  if (b.mode === 'stun' || botOff(b) || !visible(b.x, b.y, 300)) return;
  const r = botRange(b), chase = b.mode === 'chase', cone = P.diff.cone;
  ctx.fillStyle = chase ? 'rgba(255,80,80,.22)' : b.mode === 'decoy' ? 'rgba(255,158,199,.16)'
    : b.seek ? 'rgba(190,120,255,.3)' : onEarth() ? 'rgba(110,215,255,.26)' : disguised() ? 'rgba(160,255,200,.12)' : 'rgba(255,230,90,.28)';
  ctx.beginPath(); ctx.moveTo(b.x, b.y);
  if (chase) ctx.arc(b.x, b.y, r, 0, 7); else ctx.arc(b.x, b.y, r, b.a - cone, b.a + cone);
  ctx.fill();
}
function drawBot(b) {
  if (onEarth()) return drawRebel(b);   // a rebel robot (10-earth.js)
  const stunned = b.mode === 'stun', hov = stunned ? 7 : Math.sin(R.t * 3 + b.id) * 3, y = b.y - 26 + hov;
  shadow(b.x - 4, b.y, 18, 6);
  ctx.fillStyle = b.seek ? '#6a52a0' : '#7d8aa0'; ctx.beginPath(); ctx.ellipse(b.x, y + 4, 24, 9, 0, 0, 7); ctx.fill();
  ctx.fillStyle = b.seek ? '#a993dc' : '#c9d3df'; ctx.beginPath(); ctx.ellipse(b.x, y, 24, 9, 0, 0, 7); ctx.fill();
  ctx.fillStyle = b.seek ? '#d9ccf5' : '#e8eef5'; ctx.beginPath(); ctx.ellipse(b.x, y - 4, 14, 14, 0, Math.PI, 0); ctx.fill();
  const col = stunned ? (Math.sin(R.t * 25) > 0 ? '#9fe6ff' : '#4a5a6e') : b.mode === 'chase' ? '#ff5050' : b.mode === 'search' ? '#ffb347' : b.mode === 'decoy' ? '#ff9ec7' : b.seek ? '#d29bff' : '#ffe65a';
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(b.x + Math.cos(b.a) * 6, y - 8 + Math.sin(b.a) * 2, 5, 0, 7); ctx.fill();
  ctx.strokeStyle = '#7d8aa0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(b.x, y - 18); ctx.lineTo(b.x, y - 26); ctx.stroke();
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(b.x, y - 27, 3, 0, 7); ctx.fill();
  if (b.mode === 'search') { ctx.fillStyle = '#ffb347'; ctx.font = '900 22px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('?', b.x, y - 34); }
  if (stunned) sparks(b.x, y - 4, 3, b.id);
}
// little blue lightning bolts crackling around a tased bot
function sparks(x, y, n, seed) {
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  for (let k = 0; k < n; k++) {
    if (Math.sin(R.t * 19 + k * 2.3 + seed) < -0.2) continue;   // flicker
    const a = R.t * 5 + k * (Math.PI * 2 / n) + seed;
    ctx.beginPath();
    for (let j = 0; j <= 3; j++) {
      const r = 18 + j * 8, w = j % 2 ? Math.sin(R.t * 37 + k * 5 + j) * 0.3 : 0;
      ctx[j ? 'lineTo' : 'moveTo'](x + Math.cos(a + w) * r * 1.25, y + Math.sin(a + w) * r * 0.75);
    }
    bolt();
  }
}
// a crackly line: dark blue glow under a bright white core, so it shows on snow and on grass
function bolt() {
  ctx.strokeStyle = '#2a6fd6'; ctx.lineWidth = 5; ctx.stroke();
  ctx.strokeStyle = '#f4fdff'; ctx.lineWidth = 2; ctx.stroke();
}
// the taser's bolt, from your paw to the bot
function drawTaseFx() {
  const f = R.zapFx;
  if (!f || R.t > f.until) return;
  const x1 = S.x + R.dir * 14, y1 = S.y - 30, x2 = f.b.x, y2 = f.b.y - 26;
  ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x1, y1);
  for (let j = 1; j < 6; j++) {
    const t = j / 6, off = Math.sin(R.t * 60 + j * 3) * 7;
    ctx.lineTo(x1 + (x2 - x1) * t - (y2 - y1) / 60 * off, y1 + (y2 - y1) * t + (x2 - x1) / 60 * off);
  }
  ctx.lineTo(x2, y2); bolt();
}

function drawFriend(c, id, x, y) {
  c.save(); c.translate(x, y);
  const t = R.t;
  if (id === 'zip') { // three-eyed space otter with goggles on her head
    c.fillStyle = '#6f8fb0'; c.beginPath(); c.ellipse(0, -18, 13, 20, 0, 0, 7); c.fill();
    c.strokeStyle = '#6f8fb0'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(-8, -4); c.quadraticCurveTo(-26, 0, -22 + Math.sin(t * 3) * 3, -16); c.stroke();
    c.fillStyle = '#c8dcef'; c.beginPath(); c.ellipse(0, -14, 8, 12, 0, 0, 7); c.fill();
    c.fillStyle = '#6f8fb0'; c.beginPath(); c.arc(0, -42, 13, 0, 7); c.fill();
    c.fillStyle = '#c8dcef'; c.beginPath(); c.ellipse(0, -37, 8, 6, 0, 0, 7); c.fill();
    [-6, 0, 6].forEach((ex, i) => { c.fillStyle = '#fff'; c.beginPath(); c.arc(ex, -46 - (i === 1 ? 4 : 0), 3.4, 0, 7); c.fill(); c.fillStyle = '#1a1a2e'; c.beginPath(); c.arc(ex + 0.6, -46 - (i === 1 ? 4 : 0), 1.8, 0, 7); c.fill(); });
    c.fillStyle = '#ff7b5c'; rrect(c, -12, -58, 24, 6, 3); c.fill();
    c.fillStyle = '#2a1a12'; c.beginPath(); c.arc(0, -38, 2, 0, 7); c.fill();
  } else if (id === 'glorp') { // wobbly jelly with an apron
    const w = 1 + Math.sin(t * 4) * 0.05;
    c.fillStyle = 'rgba(255,140,90,.85)'; c.beginPath(); c.ellipse(0, -22, 20 * w, 24 / w, 0, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.ellipse(-7, -34, 6, 8, -0.4, 0, 7); c.fill();
    c.fillStyle = '#fff6ec'; rrect(c, -10, -20, 20, 18, 4); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(-6, -30, 5, 0, 7); c.arc(7, -31, 6, 0, 7); c.fill();
    c.fillStyle = '#1a1a2e'; c.beginPath(); c.arc(-5, -30, 2.4, 0, 7); c.arc(8, -31, 2.8, 0, 7); c.fill();
    c.strokeStyle = '#a83c1c'; c.lineWidth = 2; c.beginPath(); c.arc(1, -24, 5, 0.2, 2.9); c.stroke();
  } else if (id === 'mossa') { // old snail with a glowing mossy shell
    c.fillStyle = '#c9b48a'; c.beginPath(); c.ellipse(4, -5, 26, 7, 0, 0, 7); c.fill();
    c.strokeStyle = '#c9b48a'; c.lineWidth = 4; c.beginPath(); c.moveTo(22, -8); c.lineTo(26, -30); c.moveTo(28, -8); c.lineTo(34, -28); c.stroke();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(26, -31, 4, 0, 7); c.arc(34, -29, 4, 0, 7); c.fill();
    c.fillStyle = '#1a1a2e'; c.beginPath(); c.arc(27, -31, 2, 0, 7); c.arc(35, -29, 2, 0, 7); c.fill();
    c.fillStyle = '#4fa36b'; c.beginPath(); c.arc(-2, -24, 19, 0, 7); c.fill();
    c.strokeStyle = '#2f7a4b'; c.lineWidth = 3; c.beginPath(); c.arc(-2, -24, 12, 0, 5); c.arc(-2, -24, 5, 0, 5); c.stroke();
    c.fillStyle = '#c9ff9e'; [[-12, -38], [6, -40], [-16, -20], [10, -14]].forEach(([a, b]) => { c.beginPath(); c.arc(a, b, 2.5, 0, 7); c.fill(); });
  } else if (id === 'tik') { // little orange repair robot on one wheel
    c.fillStyle = '#3a3f4b'; c.beginPath(); c.arc(0, -8, 8, 0, 7); c.fill();
    c.fillStyle = '#ff9a4d'; rrect(c, -14, -40, 28, 30, 6); c.fill();
    c.fillStyle = '#ffc58f'; c.fillRect(-14, -40, 28, 6);
    c.fillStyle = '#1a2a3a'; rrect(c, -10, -34, 20, 12, 4); c.fill();
    c.fillStyle = '#6ff5e8'; c.beginPath(); c.arc(-4, -28, 2.5, 0, 7); c.arc(4, -28, 2.5, 0, 7); c.fill();
    c.strokeStyle = '#8f9bb0'; c.lineWidth = 3; c.beginPath(); c.moveTo(14, -24); c.lineTo(24, -30 + Math.sin(t * 6) * 4); c.stroke();
    c.beginPath(); c.moveTo(0, -40); c.lineTo(0, -50); c.stroke();
    c.fillStyle = Math.sin(t * 5) > 0 ? '#d8f26a' : '#ff5c5c'; c.beginPath(); c.arc(0, -52, 3, 0, 7); c.fill();
  } else if (id === 'ship') { // your ship, for the dialog picture
    c.fillStyle = '#9aa7b8'; c.beginPath(); c.ellipse(0, -12, 30, 10, 0, 0, 7); c.fill();
    c.fillStyle = '#d5dde8'; c.beginPath(); c.ellipse(0, -14, 30, 8, 0, Math.PI, 0); c.fill();
    c.fillStyle = '#7fd6ff'; c.beginPath(); c.ellipse(0, -18, 14, 13, 0, Math.PI, 0); c.fill();
    for (let i = -1; i <= 1; i++) { c.fillStyle = Math.sin(t * 4 + i) > 0 ? '#d8f26a' : '#5c6878'; c.beginPath(); c.arc(i * 12, -8, 2.5, 0, 7); c.fill(); }
  } else if (id === 'nimbo') { // a little cloud-whale that floats above the snow
    const f = Math.sin(t * 2) * 3;
    c.translate(0, f - 6);
    c.fillStyle = '#e9f2ff';
    [[-12, -26, 13], [2, -32, 15], [14, -24, 11], [0, -18, 14]].forEach(([a, b, r]) => { c.beginPath(); c.arc(a, b, r, 0, 7); c.fill(); });
    c.beginPath(); c.moveTo(-22, -24); c.quadraticCurveTo(-34, -34, -36, -22); c.quadraticCurveTo(-34, -16, -22, -18); c.fill();
    c.fillStyle = '#bcd6f5'; c.beginPath(); c.ellipse(2, -14, 14, 5, 0, 0, Math.PI); c.fill();
    c.fillStyle = '#1a1a2e'; c.beginPath(); c.arc(8, -28, 2.6, 0, 7); c.arc(18, -27, 2.2, 0, 7); c.fill();
    c.fillStyle = '#ffb0d0'; c.beginPath(); c.arc(14, -21, 3, 0, 7); c.fill();
    c.fillStyle = '#bfe8ff'; for (let i = 0; i < 3; i++) { const k = (t * 0.8 + i / 3) % 1; c.globalAlpha = 1 - k; c.beginPath(); c.arc(2 + Math.sin(i * 2) * 4, -46 - k * 16, 2.5, 0, 7); c.fill(); }
    c.globalAlpha = 1;
  } else if (id === 'bramble') { // a badger with a striped face and a red scarf (Earth)
    c.fillStyle = '#3a3634'; c.beginPath(); c.ellipse(-12, -3, 5, 4, 0, 0, 7); c.ellipse(10, -3, 5, 4, 0, 0, 7); c.fill();
    c.fillStyle = '#76706b'; c.beginPath(); c.ellipse(-2, -15, 21, 14, 0, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.ellipse(-8, -22, 9, 4, -0.2, 0, 7); c.fill();
    c.strokeStyle = '#76706b'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(-21, -16); c.lineTo(-27, -20 + Math.sin(t * 3) * 2); c.stroke();
    c.fillStyle = '#e8434b'; rrect(c, 6, -27, 16, 6, 3); c.fill();   // scarf
    c.beginPath(); c.moveTo(8, -24); c.lineTo(4, -12); c.lineTo(10, -14); c.fill();
    // a long pointed white face, with a black stripe from the nose over the eye to the ear
    c.fillStyle = '#f4f1ea'; c.beginPath(); c.moveTo(4, -40); c.quadraticCurveTo(12, -50, 22, -38); c.lineTo(31, -27); c.quadraticCurveTo(18, -20, 6, -27); c.closePath(); c.fill();
    c.fillStyle = '#2a2624'; c.beginPath(); c.moveTo(6, -42); c.quadraticCurveTo(16, -43, 29, -29); c.lineTo(26, -27); c.quadraticCurveTo(15, -35, 5, -35); c.closePath(); c.fill();
    c.beginPath(); c.ellipse(6, -40, 4, 5, -0.4, 0, 7); c.fill();   // a small ear
    c.fillStyle = '#f4f1ea'; c.beginPath(); c.ellipse(5.5, -42.5, 2, 1.4, -0.4, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(17, -35, 2, 0, 7); c.fill();
    c.fillStyle = '#1a1a2e'; c.beginPath(); c.arc(17.6, -35, 1.1, 0, 7); c.fill();
    c.beginPath(); c.arc(30.5, -27.5, 2.8, 0, 7); c.fill();   // nose
  } else if (id === 'bix') { // frost beetle tinkerer with big goggles
    c.fillStyle = '#2d5f6e'; [-10, 0, 10].forEach(dx => { c.fillRect(dx - 1.5, -8, 3, 8); });
    c.fillStyle = '#4fb3a9'; c.beginPath(); c.ellipse(0, -18, 17, 14, 0, 0, 7); c.fill();
    c.strokeStyle = '#2d7f78'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -31); c.lineTo(0, -5); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(-7, -24, 5, 3, -0.4, 0, 7); c.fill();
    c.fillStyle = '#2d6f7a'; c.beginPath(); c.arc(0, -36, 10, 0, 7); c.fill();
    c.strokeStyle = '#2d6f7a'; c.lineWidth = 2; c.beginPath(); c.moveTo(-4, -44); c.lineTo(-9, -54); c.moveTo(4, -44); c.lineTo(9, -54); c.stroke();
    c.fillStyle = '#d8f26a'; c.beginPath(); c.arc(-9, -55, 2.5, 0, 7); c.arc(9, -55, 2.5, 0, 7); c.fill();
    c.fillStyle = '#d8f26a'; c.beginPath(); c.arc(-5, -37, 5.5, 0, 7); c.arc(5, -37, 5.5, 0, 7); c.fill();
    c.fillStyle = '#bfe8ff'; c.beginPath(); c.arc(-5, -37, 3.6, 0, 7); c.arc(5, -37, 3.6, 0, 7); c.fill();
    c.fillStyle = '#1a1a2e'; c.beginPath(); c.arc(-4, -37, 1.6, 0, 7); c.arc(6, -37, 1.6, 0, 7); c.fill();
    c.strokeStyle = '#9aa8c8'; c.lineWidth = 3; c.beginPath(); c.moveTo(14, -20); c.lineTo(24, -28 + Math.sin(t * 5) * 3); c.stroke();
  } else if (id === 'sprocket') { // a little runaway cleaning robot on treads, with a mop
    c.strokeStyle = '#c98a3e'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(24, -42); c.lineTo(27, -6); c.stroke();
    c.fillStyle = '#f2f0ea'; for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(21 + i * 2.4, -3 + Math.sin(t * 6 + i) * 0.8, 2, 5, 0.2, 0, 7); c.fill(); }
    c.fillStyle = '#3a3f4b'; rrect(c, -16, -9, 32, 9, 4); c.fill();
    c.fillStyle = '#6b7088'; [-10, 0, 10].forEach(dx => { c.beginPath(); c.arc(dx, -4.5, 3, 0, 7); c.fill(); });
    c.fillStyle = '#ffd34a'; c.beginPath(); c.ellipse(0, -25, 16, 17, 0, 0, 7); c.fill();
    c.fillStyle = '#e0b52e'; c.beginPath(); c.ellipse(0, -17, 16, 9, 0, 0, Math.PI); c.fill();
    c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(-7, -34, 5, 3, -0.5, 0, 7); c.fill();
    c.fillStyle = '#1a2a3a'; c.beginPath(); c.arc(0, -28, 9, 0, 7); c.fill();
    c.fillStyle = '#6ff5e8'; c.beginPath(); c.arc(1 + Math.sin(t * 1.3) * 1.5, -28, 4.5, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(3, -31, 1.6, 0, 7); c.fill();
    c.strokeStyle = '#8f9bb0'; c.lineWidth = 3; c.beginPath(); c.moveTo(13, -24); c.lineTo(24, -26 + Math.sin(t * 4) * 2); c.stroke();
    c.lineWidth = 2; c.beginPath(); c.moveTo(0, -42); c.lineTo(0, -50); c.stroke();
    c.fillStyle = Math.sin(t * 3) > 0 ? '#ff5fa2' : '#ff9ec7'; c.beginPath(); c.arc(0, -52, 3.2, 0, 7); c.fill();
  } else if (id === 'pobble') { // fluffy snow-mite with a scarf and a mug of cocoa
    c.fillStyle = '#ffffff';
    for (let i = 0; i < 10; i++) { const a = i * 0.628; c.beginPath(); c.arc(Math.cos(a) * 14, -22 + Math.sin(a) * 14, 7, 0, 7); c.fill(); }
    c.beginPath(); c.arc(0, -22, 15, 0, 7); c.fill();
    c.fillStyle = '#ff5c5c'; rrect(c, -15, -14, 30, 6, 3); c.fill(); c.fillRect(6, -10, 6, 10);
    c.fillStyle = '#fff'; c.beginPath(); c.arc(0, -28, 7, 0, 7); c.fill();
    c.fillStyle = '#1a1a2e'; c.beginPath(); c.arc(1, -28, 3.6, 0, 7); c.fill();
    c.fillStyle = '#ffb0d0'; c.beginPath(); c.arc(-8, -21, 2.5, 0, 7); c.arc(9, -21, 2.5, 0, 7); c.fill();
    c.fillStyle = '#8a5a3b'; rrect(c, -26, -20, 10, 11, 3); c.fill();
    c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.arc(-21, -26 - (t * 10) % 8, 2, 0, 7); c.fill();
  } else if (id === 'bumble') { // Bimble: a round fuzzy bee who hovers and buzzes
    c.translate(0, -12 + Math.sin(t * 4) * 3);
    const flap = Math.abs(Math.sin(t * 30));
    c.fillStyle = 'rgba(220,245,255,.75)';
    c.beginPath(); c.ellipse(-7, -38, 8, 12 * flap + 3, -0.5, 0, 7); c.ellipse(7, -38, 8, 12 * flap + 3, 0.5, 0, 7); c.fill();
    c.fillStyle = '#ffd34a'; c.beginPath(); c.ellipse(0, -22, 17, 16, 0, 0, 7); c.fill();
    c.save(); c.beginPath(); c.ellipse(0, -22, 17, 16, 0, 0, 7); c.clip();
    c.fillStyle = '#3a2a1a'; c.fillRect(-20, -20, 40, 5); c.fillRect(-20, -10, 40, 5); c.restore();
    c.fillStyle = '#3a2a1a'; c.beginPath(); c.moveTo(-3, -6); c.lineTo(0, 1); c.lineTo(3, -6); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(-6, -28, 4.5, 0, 7); c.arc(6, -28, 4.5, 0, 7); c.fill();
    c.fillStyle = '#1a1a2e'; c.beginPath(); c.arc(-5, -28, 2.4, 0, 7); c.arc(7, -28, 2.4, 0, 7); c.fill();
    c.fillStyle = '#ff9ec7'; c.beginPath(); c.arc(-11, -23, 2.5, 0, 7); c.arc(11, -23, 2.5, 0, 7); c.fill();
    c.strokeStyle = '#3a2a1a'; c.lineWidth = 1.6; c.beginPath(); c.arc(0, -25, 3.5, 0.3, 2.8); c.stroke();
    c.beginPath(); c.moveTo(-5, -37); c.quadraticCurveTo(-8, -46, -12, -48); c.moveTo(5, -37); c.quadraticCurveTo(8, -46, 12, -48); c.stroke();
    c.fillStyle = '#3a2a1a'; c.beginPath(); c.arc(-12, -48, 2.4, 0, 7); c.arc(12, -48, 2.4, 0, 7); c.fill();
  } else if (id === 'hoot') { // a round owl. In the statue game she turns her back while she counts
    const o = B.ch === 'hoot' && c === ctx ? owlPhase() : { ph: 'look' }, back = o.ph === 'count';
    const ruffle = o.ph === 'turn' ? Math.sin(t * 40) * 2.5 : 0;
    c.fillStyle = '#e0a24a'; c.beginPath(); c.ellipse(-6, -1, 5, 3, 0, 0, 7); c.ellipse(6, -1, 5, 3, 0, 0, 7); c.fill();
    c.fillStyle = '#8b6bb8'; c.beginPath(); c.ellipse(0, -24, 19 + ruffle, 23, 0, 0, 7); c.fill();
    c.beginPath(); c.moveTo(-15, -40); c.lineTo(-17, -54); c.lineTo(-6, -44); c.moveTo(15, -40); c.lineTo(17, -54); c.lineTo(6, -44); c.fill();
    if (back) {   // her back: folded wings and feathery lines
      c.fillStyle = '#6f52a0'; c.beginPath(); c.ellipse(-9, -20, 9, 17, 0.15, 0, 7); c.ellipse(9, -20, 9, 17, -0.15, 0, 7); c.fill();
      c.strokeStyle = '#b49bff'; c.lineWidth = 1.5;
      for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(0, -34 + i * 6, 6, 0.4, Math.PI - 0.4); c.stroke(); }
    } else {
      c.fillStyle = '#d9c8f5'; c.beginPath(); c.ellipse(0, -16, 11, 13, 0, 0, 7); c.fill();
      c.strokeStyle = '#b49bff'; c.lineWidth = 1.4;
      for (const [x, y] of [[-4, -18], [4, -18], [0, -12], [-4, -7], [4, -7]]) { c.beginPath(); c.arc(x, y, 3, 0.3, Math.PI - 0.3); c.stroke(); }
      c.fillStyle = '#fff'; c.beginPath(); c.arc(-7, -34, 7, 0, 7); c.arc(7, -34, 7, 0, 7); c.fill();
      const blink = Math.sin(t * 0.9) > 0.97;
      c.fillStyle = '#ffd34a'; c.beginPath(); c.arc(-7, -34, blink ? 1 : 4.2, 0, 7); c.arc(7, -34, blink ? 1 : 4.2, 0, 7); c.fill();
      c.fillStyle = '#1a1a2e'; c.beginPath(); c.arc(-7, -34, blink ? 0.5 : 2.3, 0, 7); c.arc(7, -34, blink ? 0.5 : 2.3, 0, 7); c.fill();
      c.fillStyle = '#ff9a3d'; c.beginPath(); c.moveTo(-3, -28); c.lineTo(3, -28); c.lineTo(0, -23); c.fill();
    }
  } else if (id === 'tortle') { // an old tortoise with a white beard and little round glasses
    const nod = Math.sin(t * 1.2) * 1.5;
    c.fillStyle = '#9ccf7e'; c.beginPath(); c.ellipse(-14, -3, 6, 4, 0, 0, 7); c.ellipse(12, -3, 6, 4, 0, 0, 7); c.fill();
    c.beginPath(); c.ellipse(20, -16 + nod, 8, 7, 0, 0, 7); c.fill();   // head, peeking out to the right
    c.fillStyle = '#5e9e4a'; c.beginPath(); c.ellipse(-2, -14, 22, 17, 0, Math.PI, 0); c.ellipse(-2, -14, 22, 5, 0, 0, Math.PI); c.fill();
    c.strokeStyle = '#3f7a33'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(-10, -14); c.lineTo(-7, -26); c.lineTo(3, -26); c.lineTo(6, -14); c.moveTo(-7, -26); c.lineTo(-14, -18); c.moveTo(3, -26); c.lineTo(10, -20); c.stroke();
    c.fillStyle = '#c9e8a0'; rrect(c, -24, -15, 44, 5, 2.5); c.fill();
    c.fillStyle = '#fff6ec'; c.beginPath(); c.moveTo(21, -11 + nod); c.lineTo(25, -11 + nod); c.lineTo(23, -4 + nod); c.fill();
    c.strokeStyle = '#5a3a2a'; c.lineWidth = 1.4; c.beginPath(); c.arc(22, -18 + nod, 3.2, 0, 7); c.stroke();
    c.fillStyle = '#1a1a2e'; c.beginPath(); c.arc(22.5, -18 + nod, 1.4, 0, 7); c.fill();
  } else if (id === 'splash') { // a bright green frog who loves the sprinklers
    const hop = Math.max(0, Math.sin(t * 2.2)) ** 8 * 8;
    c.translate(0, -hop);
    c.fillStyle = '#4fb84f'; c.beginPath(); c.ellipse(-12, -3, 9, 5, 0, 0, 7); c.ellipse(12, -3, 9, 5, 0, 0, 7); c.fill();
    c.fillStyle = '#6cd36c'; c.beginPath(); c.ellipse(0, -16, 19, 15, 0, 0, 7); c.fill();
    c.fillStyle = '#d8f5c0'; c.beginPath(); c.ellipse(0, -11, 11, 8, 0, 0, 7); c.fill();
    c.fillStyle = '#6cd36c'; c.beginPath(); c.arc(-9, -30, 7, 0, 7); c.arc(9, -30, 7, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(-9, -31, 5, 0, 7); c.arc(9, -31, 5, 0, 7); c.fill();
    c.fillStyle = '#1a1a2e'; c.beginPath(); c.arc(-8, -31, 2.6, 0, 7); c.arc(10, -31, 2.6, 0, 7); c.fill();
    c.strokeStyle = '#2f7a2f'; c.lineWidth = 2; c.beginPath(); c.arc(0, -22, 9, 0.35, Math.PI - 0.35); c.stroke();
    c.fillStyle = '#ff9ec7'; c.beginPath(); c.arc(-13, -19, 2.6, 0, 7); c.arc(13, -19, 2.6, 0, 7); c.fill();
    c.fillStyle = 'rgba(160,220,255,.8)'; c.beginPath(); c.arc(16, -40 - (t * 12) % 10, 2.2, 0, 7); c.fill();   // a little splash of water
  } else if (id === 'waddles') { // a penguin in a bobble hat, with a fishing rod
    const sway = Math.sin(t * 2.5) * 0.06;
    c.rotate(sway);
    c.fillStyle = '#ff9a3d'; c.beginPath(); c.ellipse(-6, -1, 6, 3, 0, 0, 7); c.ellipse(6, -1, 6, 3, 0, 0, 7); c.fill();
    c.fillStyle = '#2b2f45'; c.beginPath(); c.ellipse(0, -22, 15, 22, 0, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.ellipse(1, -18, 10, 16, 0, 0, 7); c.fill();
    c.fillStyle = '#2b2f45'; c.beginPath(); c.ellipse(-14, -20, 4, 11, 0.3, 0, 7); c.fill();
    c.strokeStyle = '#9a6b45'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(12, -18); c.lineTo(30, -46); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 1; c.beginPath(); c.moveTo(30, -46); c.quadraticCurveTo(36, -30, 34, -14 + Math.sin(t * 3) * 2); c.stroke();
    c.fillStyle = '#2b2f45'; c.beginPath(); c.ellipse(13, -20, 4, 9, -0.4, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(-4, -34, 3.4, 0, 7); c.arc(5, -34, 3.4, 0, 7); c.fill();
    c.fillStyle = '#1a1a2e'; c.beginPath(); c.arc(-3.4, -34, 1.8, 0, 7); c.arc(5.6, -34, 1.8, 0, 7); c.fill();
    c.fillStyle = '#ff9a3d'; c.beginPath(); c.moveTo(-3, -29); c.lineTo(4, -29); c.lineTo(0.5, -24); c.fill();
    c.fillStyle = '#4aa8de'; c.beginPath(); c.ellipse(0, -42, 13, 6, 0, Math.PI, 0); c.fill();
    c.fillStyle = '#fff'; rrect(c, -13, -43, 26, 4, 2); c.fill(); c.beginPath(); c.arc(0, -50, 4, 0, 7); c.fill();
  } else if (id === 'pip') { // a speedy bunny who can't keep still
    const hop = Math.abs(Math.sin(t * 5)) * 6, twitch = Math.sin(t * 9) * 0.12;
    c.fillStyle = 'rgba(20,40,50,.12)'; c.beginPath(); c.ellipse(0, 0, 12 - hop, 4, 0, 0, 7); c.fill();
    c.translate(0, -hop);
    c.fillStyle = '#fff6ec'; c.beginPath(); c.ellipse(-9, -2, 8, 4, 0, 0, 7); c.ellipse(9, -2, 8, 4, 0, 0, 7); c.fill();
    c.beginPath(); c.ellipse(0, -17, 14, 14, 0, 0, 7); c.fill();
    c.beginPath(); c.arc(-13, -13, 5, 0, 7); c.fill();   // fluffy tail
    c.save(); c.translate(-4, -38); c.rotate(-0.2 + twitch); c.fillStyle = '#fff6ec'; c.beginPath(); c.ellipse(0, -14, 5, 15, 0, 0, 7); c.fill();
    c.fillStyle = '#ffb0d0'; c.beginPath(); c.ellipse(0, -14, 2.4, 11, 0, 0, 7); c.fill(); c.restore();
    c.save(); c.translate(6, -38); c.rotate(0.25 - twitch); c.fillStyle = '#fff6ec'; c.beginPath(); c.ellipse(0, -14, 5, 15, 0, 0, 7); c.fill();
    c.fillStyle = '#ffb0d0'; c.beginPath(); c.ellipse(0, -14, 2.4, 11, 0, 0, 7); c.fill(); c.restore();
    c.fillStyle = '#fff6ec'; c.beginPath(); c.arc(2, -36, 11, 0, 7); c.fill();
    c.fillStyle = '#1a1a2e'; c.beginPath(); c.arc(-2, -38, 2.2, 0, 7); c.arc(7, -38, 2.2, 0, 7); c.fill();
    c.fillStyle = '#ff8fb8'; c.beginPath(); c.arc(2.5, -33, 2, 0, 7); c.fill();
    c.fillStyle = '#ff5c8a'; rrect(c, -9, -27, 22, 5, 2.5); c.fill();   // a racing scarf
    c.beginPath(); c.moveTo(-8, -26); c.lineTo(-18, -22 + Math.sin(t * 12) * 3); c.lineTo(-8, -22); c.fill();
  }
  c.restore();
}

function drawSnack(k, x, y, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const col = ITEMS[k].color;
  if (k === 'berry') { ctx.fillStyle = col; [[-5, 0], [5, 0], [0, -6], [0, 4]].forEach(([a, b]) => { ctx.beginPath(); ctx.arc(a, b, 5, 0, 7); ctx.fill(); }); }
  else if (k === 'pie') { ctx.fillStyle = '#c98b4a'; ctx.beginPath(); ctx.arc(0, 0, 10, 0, 7); ctx.fill(); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, -1, 7, 0, 7); ctx.fill(); }
  else if (k === 'taco') { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 4, 11, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#7fe36b'; ctx.fillRect(-8, 0, 16, 3); }
  else if (k === 'jelly') { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, 0, 10, 8 + Math.sin(R.t * 6) * 1.5, 0, Math.PI, 0); ctx.fill(); ctx.fillRect(-10, 0, 20, 3); }
  else if (k === 'cake') { ctx.fillStyle = '#ff9ec7'; ctx.fillRect(-10, -4, 20, 10); ctx.fillStyle = col; ctx.fillRect(-10, -9, 20, 6); ctx.fillStyle = '#ff5c5c'; ctx.beginPath(); ctx.arc(0, -12, 3, 0, 7); ctx.fill(); }
  else if (k === 'noodle') { ctx.fillStyle = '#7b4dff'; ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI); ctx.fill(); ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, 0, 10, 4, 0, 0, 7); ctx.fill(); }
  else if (k === 'fizz') { ctx.fillStyle = col; rrect(ctx, -5, -10, 10, 18, 3); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(-2, -14, 4, 5); ctx.beginPath(); ctx.arc(3, -16 - (R.t * 12) % 6, 1.6, 0, 7); ctx.fill(); }
  else if (k === 'pepper') { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, 0, 11, 5, 0.4, 0, 7); ctx.fill(); ctx.fillStyle = '#7fe36b'; ctx.fillRect(-12, -7, 4, 4); }
  else if (k === 'bun') { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, 0, 11, 8, 0, Math.PI, 0); ctx.fill(); ctx.fillRect(-11, 0, 22, 4); ctx.fillStyle = '#ff5c3a'; ctx.beginPath(); ctx.arc(0, -4, 2.5, 0, 7); ctx.fill(); }
  else if (k === 'melon') { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, 10, 0, 7); ctx.fill(); ctx.strokeStyle = '#5fae4a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-6, -7); ctx.quadraticCurveTo(0, 0, -6, 7); ctx.moveTo(4, -9); ctx.quadraticCurveTo(10, 0, 4, 9); ctx.stroke(); }
  else if (k === 'pudding') { ctx.fillStyle = '#c98b4a'; ctx.beginPath(); ctx.moveTo(-11, 5); ctx.lineTo(-8, -8); ctx.lineTo(8, -8); ctx.lineTo(11, 5); ctx.fill(); ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, -8, 8, 4, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#ff5c5c'; ctx.beginPath(); ctx.arc(0, -12, 3, 0, 7); ctx.fill(); }
  else if (k === 'nutbar') { ctx.fillStyle = col; rrect(ctx, -12, -5, 24, 10, 4); ctx.fill(); ctx.fillStyle = '#7a4c2f'; [-6, 0, 6].forEach(a => { ctx.beginPath(); ctx.arc(a, 0, 2, 0, 7); ctx.fill(); }); }
  else if (k === 'soda') { ctx.fillStyle = col; rrect(ctx, -6, -11, 12, 19, 4); ctx.fill(); ctx.fillStyle = '#c9ced8'; ctx.fillRect(-6, -11, 12, 3); ctx.fillStyle = '#ffd34a'; ctx.beginPath(); ctx.moveTo(1, -6); ctx.lineTo(-3, 0); ctx.lineTo(1, 0); ctx.lineTo(-1, 5); ctx.lineTo(4, -2); ctx.lineTo(0, -2); ctx.fill(); }
  else if (k === 'gearpie') { ctx.fillStyle = '#c98b4a'; ctx.beginPath(); ctx.arc(0, 0, 11, 0, 7); ctx.fill(); ctx.fillStyle = col; ctx.beginPath(); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, r = i % 2 ? 5 : 7.5; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r - 1); } ctx.fill(); ctx.fillStyle = '#c98b4a'; ctx.beginPath(); ctx.arc(0, -1, 2.2, 0, 7); ctx.fill(); }
  else if (k === 'bolt') { ctx.fillStyle = '#c9a227'; ctx.fillRect(-3, -2, 6, 13); ctx.fillStyle = col; ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; ctx.lineTo(Math.cos(a) * 8, -5 + Math.sin(a) * 5); } ctx.fill(); }
  // Earth snacks
  else if (k === 'sandwich') { ctx.fillStyle = '#f2d39a'; ctx.beginPath(); ctx.moveTo(-11, 6); ctx.lineTo(0, -10); ctx.lineTo(11, 6); ctx.fill(); ctx.fillStyle = '#c0392b'; ctx.fillRect(-9, 1, 18, 2.5); ctx.strokeStyle = '#c99a5a'; ctx.lineWidth = 1.5; ctx.stroke(); }
  else if (k === 'apple') { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(-3, 0, 7, 0, 7); ctx.arc(3, 0, 7, 0, 7); ctx.fill(); ctx.fillStyle = '#6a4630'; ctx.fillRect(-1, -11, 2, 5); ctx.fillStyle = '#5aa04f'; ctx.beginPath(); ctx.ellipse(4, -9, 4, 2, -0.5, 0, 7); ctx.fill(); }
  else if (k === 'lemonade') { ctx.fillStyle = 'rgba(255,255,255,.7)'; rrect(ctx, -6, -11, 12, 19, 3); ctx.fill(); ctx.fillStyle = col; ctx.fillRect(-5, -5, 10, 12); ctx.strokeStyle = '#ff5c8a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(5, -16); ctx.stroke(); }
  else if (k === 'cupcake') { ctx.fillStyle = '#7fd6ff'; ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(-6, 9); ctx.lineTo(6, 9); ctx.lineTo(8, 0); ctx.fill(); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(-4, -2, 5, 0, 7); ctx.arc(4, -2, 5, 0, 7); ctx.arc(0, -6, 5, 0, 7); ctx.fill(); ctx.fillStyle = '#e8434b'; ctx.beginPath(); ctx.arc(0, -12, 2.6, 0, 7); ctx.fill(); }
  else if (k === 'applepie') { ctx.fillStyle = '#b5773a'; ctx.beginPath(); ctx.arc(0, 0, 11, 0, 7); ctx.fill(); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, -1, 8.5, 0, 7); ctx.fill(); ctx.strokeStyle = '#b5773a'; ctx.lineWidth = 2; ctx.beginPath(); for (const d of [-4, 0, 4]) { ctx.moveTo(d, -9); ctx.lineTo(d, 7); ctx.moveTo(-8, d - 1); ctx.lineTo(8, d - 1); } ctx.stroke(); }
  else if (k === 'honey') { ctx.fillStyle = col; rrect(ctx, -8, -8, 16, 17, 5); ctx.fill(); ctx.fillStyle = '#e8e0d0'; ctx.fillRect(-7, -12, 14, 5); ctx.fillStyle = '#fff6ec'; rrect(ctx, -5, -2, 10, 7, 2); ctx.fill(); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(3, -7, 2.5, 0, Math.PI); ctx.fill(); }
  else if (k === 'trout' || k === 'perch') { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(-1, 0, 10, 5, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(14, -5); ctx.lineTo(14, 5); ctx.fill(); ctx.fillStyle = '#1a1a2e'; ctx.beginPath(); ctx.arc(-6, -1, 1.4, 0, 7); ctx.fill(); }
  else { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, 0, 10, 6, 0, 0, 7); ctx.fill(); }
  ctx.restore();
}
function drawPicnic(p) {
  shadow(p.x, p.y + 20, 60, 10);
  ctx.save(); ctx.translate(p.x, p.y);
  const [a, b] = P.look.blanket;
  for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { ctx.fillStyle = (i + j) % 2 ? b : a; ctx.fillRect(-55 + i * 22, -24 + j * 16, 22, 16); }
  ctx.restore();
  p.slots.forEach((sl, i) => { if (R.t >= sl.back) drawSnack(sl.k, p.x - 22 + i * 44, p.y); });
}
function drawStall(s) {
  const r = stallRect(s);
  shadow(s.x, r.y + r.h, 64, 10);
  ctx.fillStyle = '#b37a4f'; ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.fillStyle = '#d9a372'; ctx.fillRect(r.x, r.y, r.w, 10);
  ctx.fillStyle = '#8a5a39'; ctx.fillRect(r.x - 4, r.y - 100, 5, 102); ctx.fillRect(r.x + r.w - 1, r.y - 100, 5, 102);
  for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? '#fff6ec' : s.color; ctx.fillRect(r.x - 6 + i * 22, r.y - 122, 22, 24); }
  s.slots.forEach((sl, i) => { if (R.t >= sl.back) drawSnack(sl.k, s.x - 28 + i * 56, s.y); });
}
function drawCrystal(c) {
  if (onEarth()) return drawFossil(c);
  shadow(c.x, c.y, 26, 8);
  if (R.t < c.back) { ctx.fillStyle = '#4a7f9a'; ctx.beginPath(); ctx.ellipse(c.x, c.y - 4, 14, 6, 0, 0, 7); ctx.fill(); return; }
  const [c1, c2, c3] = P.look.crystal;
  [[-12, 26, c1], [0, 44, c2], [12, 30, c3]].forEach(([dx, h, col]) => {
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(c.x + dx - 8, c.y); ctx.lineTo(c.x + dx, c.y - h); ctx.lineTo(c.x + dx + 8, c.y); ctx.fill();
  });
}
// a golden four-pointed shard of the Star Lantern
function drawShard(c, x, y, s) {
  c.fillStyle = '#ffe36b'; c.beginPath();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, r = i % 2 ? 0.38 * s : s; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
  c.closePath(); c.fill();
  c.fillStyle = '#fffbe0'; c.beginPath(); c.arc(x, y, s * 0.25, 0, 7); c.fill();
}
function drawPart(k) {
  const p = PARTS[k], f = Math.sin(R.t * 3) * 4;
  shadow(p.x, p.y, 22, 7);
  ctx.fillStyle = 'rgba(216,242,106,.25)'; ctx.beginPath(); ctx.arc(p.x, p.y - 20, 32 + f, 0, 7); ctx.fill();
  if (p.planet === 1) drawShard(ctx, p.x, p.y - 26 + f, 18);
  else if (p.planet === 4) drawEarthThing(k, p.x, p.y - 26 + f, 1.1);
  else if (k === 'engine') {
    ctx.fillStyle = '#ff9a4d'; rrect(ctx, p.x - 16, p.y - 36 + f, 32, 30, 8); ctx.fill();
    ctx.fillStyle = '#6ff5e8'; ctx.beginPath(); ctx.arc(p.x, p.y - 21 + f, 8, 0, 7); ctx.fill();
  } else {
    ctx.fillStyle = '#ff5fa2'; ctx.beginPath(); ctx.moveTo(p.x, p.y - 56 + f); ctx.lineTo(p.x + 14, p.y - 22 + f); ctx.lineTo(p.x, p.y - 6 + f); ctx.lineTo(p.x - 14, p.y - 22 + f); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.moveTo(p.x, p.y - 50 + f); ctx.lineTo(p.x + 6, p.y - 24 + f); ctx.lineTo(p.x, p.y - 26 + f); ctx.fill();
  }
}

// the decoy balloon: a bear head on a string, flickering just before it pops
function drawDecoy(D) {
  const left = D.until - R.t, y = D.y - 72 + Math.sin(R.t * 3) * 4;
  shadow(D.x, D.y, 10, 4);
  ctx.fillStyle = '#5a3a2a'; ctx.fillRect(D.x - 5, D.y - 7, 10, 7);
  ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(D.x, D.y - 7); ctx.quadraticCurveTo(D.x + 10, D.y - 36, D.x, y + 18); ctx.stroke();
  if (left < 1.5) ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(R.t * 14));
  ctx.fillStyle = '#c98a5e';
  ctx.beginPath(); ctx.arc(D.x - 13, y - 14, 7, 0, 7); ctx.arc(D.x + 13, y - 14, 7, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(D.x, y, 19, 0, 7); ctx.fill();
  ctx.fillStyle = '#e8c39e'; ctx.beginPath(); ctx.ellipse(D.x, y + 6, 8, 6, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#2a1a12'; ctx.beginPath(); ctx.arc(D.x - 7, y - 4, 2.4, 0, 7); ctx.arc(D.x + 7, y - 4, 2.4, 0, 7); ctx.arc(D.x, y + 4, 2.4, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.beginPath(); ctx.ellipse(D.x - 8, y - 10, 5, 3, -0.5, 0, 7); ctx.fill();
  ctx.globalAlpha = 1;
}
