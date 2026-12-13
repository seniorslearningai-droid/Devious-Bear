// Drawing characters and things: the bear, aliens, Zap-bots, friends, snacks and ship parts.
function drawBear(c, x, y, opts = {}) {
  const t = R.t, bob = R.moving ? Math.abs(Math.sin(R.walk)) * 3 : Math.sin(t * 2) * 0.8;
  const step = R.moving ? Math.sin(R.walk) * 4 : 0, sq = R.sneak ? 0.85 : 1;
  c.save(); c.translate(x, y);
  if (opts.alpha) c.globalAlpha = opts.alpha;
  if (!opts.face) { c.fillStyle = 'rgba(20,40,50,.25)'; c.beginPath(); c.ellipse(4, 2, 20, 8, 0, 0, 7); c.fill(); }
  if (S.owned.boots && !opts.face) { c.fillStyle = 'rgba(111,245,232,.55)'; c.beginPath(); c.ellipse(0, 2, 16, 5, 0, 0, 7); c.fill(); c.translate(0, -5); }
  if (R.flying && !opts.face) {
    c.translate(0, -14);
    c.fillStyle = '#ffb347'; c.beginPath(); c.moveTo(-14 * R.dir, 0); c.lineTo(-10 * R.dir, 18 + Math.random() * 8); c.lineTo(-6 * R.dir, 0); c.fill();
  }
  c.scale(R.dir, sq);
  // feet
  c.fillStyle = '#6b4329';
  c.beginPath(); c.ellipse(-8 + step, -2, 7, 5, 0, 0, 7); c.ellipse(8 - step, -2, 7, 5, 0, 0, 7); c.fill();
  c.translate(0, -bob);
  if (S.owned.jet && !opts.face) { c.fillStyle = '#8f9bb0'; rrect(c, -22, -40, 12, 24, 4); c.fill(); }
  // body
  c.fillStyle = '#8a5a3b'; c.beginPath(); c.ellipse(0, -20, 18, 18, 0, 0, 7); c.fill();
  c.fillStyle = '#c99a6b'; c.beginPath(); c.ellipse(3, -16, 10, 11, 0, 0, 7); c.fill();
  // head
  c.fillStyle = '#8a5a3b'; c.beginPath(); c.arc(6, -44, 15, 0, 7); c.fill();
  c.beginPath(); c.arc(-4, -57, 6, 0, 7); c.arc(15, -57, 6, 0, 7); c.fill();
  c.fillStyle = '#e3a98a'; c.beginPath(); c.arc(-4, -57, 3, 0, 7); c.arc(15, -57, 3, 0, 7); c.fill();
  c.fillStyle = '#d9ad7c'; c.beginPath(); c.ellipse(15, -40, 8, 6, 0, 0, 7); c.fill();
  c.fillStyle = '#2a1a12'; c.beginPath(); c.arc(20, -42, 2.6, 0, 7); c.fill();
  c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.ellipse(0, -52, 7, 4, -0.4, 0, 7); c.fill();
  const dis = opts.face ? false : disguised();
  if (dis) {
    c.fillStyle = '#d8f26a'; rrect(c, -2, -52, 22, 9, 4); c.fill();
    c.fillStyle = '#123f3e'; c.beginPath(); c.arc(5, -47.5, 2.5, 0, 7); c.arc(14, -47.5, 2.5, 0, 7); c.fill();
    c.strokeStyle = '#d8f26a'; c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(0, -56); c.quadraticCurveTo(-8, -72, -2, -78 + Math.sin(t * 5) * 2); c.moveTo(10, -58); c.quadraticCurveTo(14, -74, 20, -78 + Math.cos(t * 5) * 2); c.stroke();
    c.fillStyle = '#ff5fa2'; c.beginPath(); c.arc(-2, -78 + Math.sin(t * 5) * 2, 3.5, 0, 7); c.arc(20, -78 + Math.cos(t * 5) * 2, 3.5, 0, 7); c.fill();
  } else {
    c.fillStyle = '#2a1a12'; c.beginPath(); c.arc(10, -47, 2.4, 0, 7); c.fill();
  }
  c.restore();
}

function drawAlien(a, sitting) {
  const { x, y } = a, bob = Math.sin(R.t * 3 + x) * 1.5;
  if (!a.sleep && !sitting) shadow(x, y, 14, 5);
  // looking cone, so you can tell where they are watching
  if (!a.sleep && !disguised() && a.a !== undefined) {
    ctx.fillStyle = a.shout > 0 ? 'rgba(255,90,90,.16)' : 'rgba(255,255,255,.12)';
    ctx.beginPath(); ctx.moveTo(x, y - 14); ctx.arc(x, y - 14, 115 * (R.sneak ? 0.6 : 1) * (isNight() ? 0.75 : 1), a.a - 0.8, a.a + 0.8); ctx.fill();
  }
  ctx.save(); ctx.translate(x, y + (sitting ? 0 : bob));
  ctx.fillStyle = a.color; ctx.beginPath(); ctx.ellipse(0, -16, 15, 18, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.beginPath(); ctx.ellipse(-5, -24, 5, 7, -0.3, 0, 7); ctx.fill();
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

function drawBotCone(b) {
  if (!visible(b.x, b.y, 300)) return;
  const r = botRange(b), chase = b.mode === 'chase';
  ctx.fillStyle = chase ? 'rgba(255,80,80,.22)' : disguised() ? 'rgba(160,255,200,.12)' : 'rgba(255,230,90,.28)';
  ctx.beginPath(); ctx.moveTo(b.x, b.y);
  if (chase) ctx.arc(b.x, b.y, r, 0, 7); else ctx.arc(b.x, b.y, r, b.a - 0.62, b.a + 0.62);
  ctx.fill();
}
function drawBot(b) {
  const hov = Math.sin(R.t * 3 + b.id) * 3, y = b.y - 26 + hov;
  shadow(b.x - 4, b.y, 18, 6);
  ctx.fillStyle = '#7d8aa0'; ctx.beginPath(); ctx.ellipse(b.x, y + 4, 24, 9, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#c9d3df'; ctx.beginPath(); ctx.ellipse(b.x, y, 24, 9, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#e8eef5'; ctx.beginPath(); ctx.ellipse(b.x, y - 4, 14, 14, 0, Math.PI, 0); ctx.fill();
  const col = b.mode === 'chase' ? '#ff5050' : b.mode === 'search' ? '#ffb347' : '#ffe65a';
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(b.x + Math.cos(b.a) * 6, y - 8 + Math.sin(b.a) * 2, 5, 0, 7); ctx.fill();
  ctx.strokeStyle = '#7d8aa0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(b.x, y - 18); ctx.lineTo(b.x, y - 26); ctx.stroke();
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(b.x, y - 27, 3, 0, 7); ctx.fill();
  if (b.mode === 'search') { ctx.fillStyle = '#ffb347'; ctx.font = '900 22px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('?', b.x, y - 34); }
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
  else { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, 0, 10, 6, 0, 0, 7); ctx.fill(); }
  ctx.restore();
}
function drawPicnic(p) {
  shadow(p.x, p.y + 20, 60, 10);
  ctx.save(); ctx.translate(p.x, p.y);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { ctx.fillStyle = (i + j) % 2 ? '#fff6ec' : '#ff7b5c'; ctx.fillRect(-55 + i * 22, -24 + j * 16, 22, 16); }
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
  shadow(c.x, c.y, 26, 8);
  if (R.t < c.back) { ctx.fillStyle = '#4a7f9a'; ctx.beginPath(); ctx.ellipse(c.x, c.y - 4, 14, 6, 0, 0, 7); ctx.fill(); return; }
  [[-12, 26, '#46d7cf'], [0, 44, '#6ff5e8'], [12, 30, '#a8fff6']].forEach(([dx, h, col]) => {
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(c.x + dx - 8, c.y); ctx.lineTo(c.x + dx, c.y - h); ctx.lineTo(c.x + dx + 8, c.y); ctx.fill();
  });
}
function drawPart(k) {
  const p = PART_SPOTS[k], f = Math.sin(R.t * 3) * 4;
  shadow(p.x, p.y, 22, 7);
  ctx.fillStyle = 'rgba(216,242,106,.25)'; ctx.beginPath(); ctx.arc(p.x, p.y - 20, 32 + f, 0, 7); ctx.fill();
  if (k === 'engine') {
    ctx.fillStyle = '#ff9a4d'; rrect(ctx, p.x - 16, p.y - 36 + f, 32, 30, 8); ctx.fill();
    ctx.fillStyle = '#6ff5e8'; ctx.beginPath(); ctx.arc(p.x, p.y - 21 + f, 8, 0, 7); ctx.fill();
  } else {
    ctx.fillStyle = '#ff5fa2'; ctx.beginPath(); ctx.moveTo(p.x, p.y - 56 + f); ctx.lineTo(p.x + 14, p.y - 22 + f); ctx.lineTo(p.x, p.y - 6 + f); ctx.lineTo(p.x - 14, p.y - 22 + f); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.moveTo(p.x, p.y - 50 + f); ctx.lineTo(p.x + 6, p.y - 24 + f); ctx.lineTo(p.x, p.y - 26 + f); ctx.fill();
  }
}
