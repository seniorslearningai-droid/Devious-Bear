// Drawing the planet: ground, paths, river, lake, grass, buildings, trees, the Star Lantern and night light.
// Colours come from the planet's "look" in 01-data.js.
const cv = $('cv'), ctx = cv.getContext('2d');
const cam = { x: 0, y: 0, z: 1, w: 0, h: 0 };
let groundPat = null, grassBlades = [];

function resize() {
  const r = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
  cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
  cam.dpr = dpr; cam.w = r.width; cam.h = r.height;
  // close-up camera: about 620 by 465 world units fit on screen, whatever its size
  cam.z = clamp(Math.sqrt(r.width * r.height / (620 * 465)), 0.75, 2);
}
const resizer = new ResizeObserver(resize);
resizer.observe(cv);

function makeArt() {
  // speckled alien turf
  const [base, light, dark, dot] = P.look.ground;
  const p = document.createElement('canvas'); p.width = p.height = 160;
  const g = p.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, 160, 160);
  seed = 99;
  for (let i = 0; i < 60; i++) {
    g.fillStyle = rnd() < 0.5 ? light : dark;
    g.beginPath(); g.ellipse(rnd() * 160, rnd() * 160, 2 + rnd() * 5, 1.5 + rnd() * 2, 0, 0, 7); g.fill();
  }
  for (let i = 0; i < 6; i++) { g.fillStyle = dot; g.beginPath(); g.arc(rnd() * 160, rnd() * 160, 1.6, 0, 7); g.fill(); }
  groundPat = ctx.createPattern(p, 'repeat');
  grassBlades = GRASS.map(gr => { const b = []; for (let i = 0; i < gr.w * gr.h / 260; i++) b.push([gr.x + 6 + rnd() * (gr.w - 12), gr.y + 10 + rnd() * (gr.h - 12), 0.7 + rnd() * 0.6, rnd() * 6]); return b.sort((a, c) => a[1] - c[1]); });
}

function darkness() {
  const p = (S.time % DAY_LEN) / DAY_LEN;
  if (p < 0.55) return 0;
  if (p < 0.62) return (p - 0.55) / 0.07 * 0.55;
  if (p < 0.94) return 0.55;
  return 0.55 * (1 - (p - 0.94) / 0.06);
}
const visible = (x, y, m = 160) => x > cam.x - m && x < cam.x + cam.w / cam.z + m && y > cam.y - m && y < cam.y + cam.h / cam.z + m;
function rrect(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function shadow(x, y, rx, ry) { ctx.fillStyle = 'rgba(20,40,50,.22)'; ctx.beginPath(); ctx.ellipse(x + 6, y + 4, rx, ry, 0, 0, 7); ctx.fill(); }

function drawGround() {
  ctx.fillStyle = groundPat; ctx.fillRect(0, 0, W, H);
  for (const z of ZONES) {
    ctx.fillStyle = z.ground; rrect(ctx, z.x, z.y, z.w, z.h, 90); ctx.fill();
  }
  const L = P.look;
  // paving circles in the village or market
  ctx.fillStyle = L.pave;
  P.pave.forEach(([x, y, r]) => { ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.6, 0, 0, 7); ctx.fill(); });
  // cave or fire-field floor glints
  ctx.fillStyle = L.glint;
  for (const gl of P.glints) { seed = gl.seed; for (let i = 0; i < gl.n; i++) { ctx.beginPath(); ctx.ellipse(gl.x + rnd() * gl.w, gl.y + rnd() * gl.h, 20 + rnd() * 40, 10 + rnd() * 16, 0, 0, 7); ctx.fill(); } }
  // paths
  ctx.lineCap = ctx.lineJoin = 'round';
  for (const [w, col] of [[50, L.path[0]], [38, L.path[1]]]) {
    ctx.strokeStyle = col; ctx.lineWidth = w;
    for (const p of PATHS) { ctx.beginPath(); p.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); }
  }
  // inside the fence: flower beds in the Mayor's garden, stone tiles in Blorb's vault
  const g = GARDEN;
  ctx.fillStyle = L.bed; rrect(ctx, g.x + 10, g.y + 10, g.w - 20, g.h - 20, 20); ctx.fill();
  const spots = partsOn(P.id).map(k => PARTS[k]).filter(p => p.x != null);
  if (L.flowers.length) {
    seed = 3; for (let i = 0; i < 26; i++) { const x = g.x + 26 + rnd() * (g.w - 52), y = g.y + 26 + rnd() * (g.h - 60); if (spots.every(p => dist(x, y, p.x, p.y) > 40)) { ctx.fillStyle = L.flowers[i % L.flowers.length]; ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill(); } }
  } else {
    ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 2;
    for (let x = g.x + 50; x < g.x + g.w - 20; x += 40) { ctx.beginPath(); ctx.moveTo(x, g.y + 14); ctx.lineTo(x, g.y + g.h - 14); ctx.stroke(); }
    for (let y = g.y + 50; y < g.y + g.h - 20; y += 40) { ctx.beginPath(); ctx.moveTo(g.x + 14, y); ctx.lineTo(g.x + g.w - 14, y); ctx.stroke(); }
  }
  // glowing mushrooms (Frozzle's Glowshroom Ring)
  for (const [x, y, col] of P.shrooms || []) {
    if (!visible(x, y)) continue;
    ctx.fillStyle = '#e8e4ff'; ctx.fillRect(x - 3, y - 12, 6, 12);
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y - 12, 11, 8, 0, Math.PI, 0); ctx.fill();
  }
}

function drawWater() {
  // goo or lava river with drifting bubbles
  const look = P.look;
  for (const r of GOO) {
    ctx.fillStyle = look.river[0]; ctx.fillRect(r.x - 6, r.y, r.w + 12, r.h + 6);
    ctx.fillStyle = look.river[1]; ctx.fillRect(r.x, r.y, r.w, r.h);
  }
  ctx.fillStyle = look.river[2];
  for (let i = 0; i < 46; i++) {
    const r = GOO[i % GOO.length], along = r.w > r.h;   // bubbles drift along the river
    const k = (i * 97 + R.t * (along ? 26 : 34)) % (along ? r.w : r.h);
    const x = along ? r.x + k : r.x + 14 + (i * 37) % (r.w - 28), y = along ? r.y + 12 + (i * 23) % (r.h - 24) : r.y + k;
    if (visible(x, y)) { ctx.beginPath(); ctx.arc(x, y, 3 + (i % 4), 0, 7); ctx.fill(); }
  }
  // the lake
  const L = LAKE;
  ctx.fillStyle = look.shore; ctx.beginPath(); ctx.ellipse(L.x, L.y, L.rx + 22, L.ry + 22, 0, 0, 7); ctx.fill();
  const grad = ctx.createRadialGradient(L.x - 80, L.y - 60, 40, L.x, L.y, L.rx);
  grad.addColorStop(0, look.lake[0]); grad.addColorStop(1, look.lake[1]);
  ctx.fillStyle = grad; ctx.beginPath(); ctx.ellipse(L.x, L.y, L.rx, L.ry, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 3;
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + R.t * 0.05, x = L.x + Math.cos(a) * L.rx * 0.55, y = L.y + Math.sin(a * 1.3) * L.ry * 0.5;
    ctx.beginPath(); ctx.ellipse(x, y, 26 + (R.t * 8 + i * 9) % 20, 8, 0, 0, 7); ctx.stroke();
  }
  // glowing lily pads, or little ice floes
  P.pads.forEach(([x, y]) => {
    ctx.fillStyle = look.pad[0]; ctx.beginPath(); ctx.arc(x, y, 18, 0.3, 6.0); ctx.lineTo(x, y); ctx.fill();
    ctx.fillStyle = look.pad[1]; ctx.beginPath(); ctx.arc(x + 4, y - 3, 4, 0, 7); ctx.fill();
  });
  // dock
  const D = DOCK;
  ctx.fillStyle = '#7a4c2f'; ctx.fillRect(D.x, D.y + 6, D.w, D.h);
  ctx.fillStyle = '#b37a4f'; ctx.fillRect(D.x, D.y, D.w, D.h - 4);
  ctx.strokeStyle = '#8a5a39'; ctx.lineWidth = 2;
  for (let x = D.x + 18; x < D.x + D.w; x += 18) { ctx.beginPath(); ctx.moveTo(x, D.y); ctx.lineTo(x, D.y + D.h - 4); ctx.stroke(); }
}

function drawGrass() {
  GRASS.forEach((gr, gi) => {
    if (!visible(gr.x + gr.w / 2, gr.y + gr.h / 2, 300)) return;
    const [bed, blade, tip] = P.look.grass;
    ctx.fillStyle = bed; rrect(ctx, gr.x, gr.y, gr.w, gr.h, 30); ctx.fill();
    for (const [x, y, s, ph] of grassBlades[gi]) {
      const sway = Math.sin(R.t * 1.6 + ph) * 3;
      ctx.fillStyle = blade;
      ctx.beginPath(); ctx.moveTo(x - 4 * s, y); ctx.quadraticCurveTo(x + sway, y - 20 * s, x + sway * 1.5, y - 30 * s); ctx.quadraticCurveTo(x + 2, y - 14 * s, x + 4 * s, y); ctx.fill();
      ctx.fillStyle = tip; ctx.beginPath(); ctx.arc(x + sway * 1.5, y - 30 * s, 2.2, 0, 7); ctx.fill();
    }
  });
}

function drawTree(t) {
  if (P.look.tree === 'gear') return drawGearTree(t);
  if (P.look.tree === 'blossom') return drawBlossomTree(t);
  const s = t.s;
  shadow(t.x, t.y, 36 * s, 14 * s);
  ctx.fillStyle = '#f4e6c8'; rrect(ctx, t.x - 8 * s, t.y - 46 * s, 16 * s, 48 * s, 6 * s); ctx.fill();
  ctx.fillStyle = '#d8c39e'; ctx.fillRect(t.x + 2 * s, t.y - 44 * s, 6 * s, 44 * s);
  ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(t.x, t.y - 46 * s, 36 * s, 14 * s, 0, 0, 7); ctx.fill();
  ctx.fillStyle = t.cap; ctx.beginPath(); ctx.ellipse(t.x, t.y - 52 * s, 38 * s, 26 * s, 0, Math.PI, 0); ctx.ellipse(t.x, t.y - 52 * s, 38 * s, 9 * s, 0, 0, Math.PI); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(t.x - 12 * s, t.y - 66 * s, 14 * s, 6 * s, -0.4, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff6ec';
  [[-18, -58, 5], [10, -68, 6], [20, -54, 4], [-4, -74, 3]].forEach(([dx, dy, r], i) => { if ((t.spots * 10 + i) % 3 > 0.6) { ctx.beginPath(); ctx.arc(t.x + dx * s, t.y + dy * s, r * s, 0, 7); ctx.fill(); } });
}
// Bimble's trees: puffy blossom trees with flowers dotted all over
function drawBlossomTree(t) {
  const s = t.s, sway = Math.sin(R.t * 1.2 + t.spots * 9) * 1.5 * s;
  shadow(t.x, t.y, 34 * s, 13 * s);
  ctx.fillStyle = '#9a6b45'; rrect(ctx, t.x - 7 * s, t.y - 44 * s, 14 * s, 46 * s, 5 * s); ctx.fill();
  ctx.fillStyle = '#7d5434'; ctx.fillRect(t.x + 1 * s, t.y - 42 * s, 5 * s, 42 * s);
  ctx.fillStyle = t.cap; ctx.beginPath();
  for (const [dx, dy, r] of [[-20, -56, 20], [18, -58, 21], [0, -76, 24], [-4, -52, 20]]) { ctx.moveTo(t.x + dx * s + sway + r * s, t.y + dy * s); ctx.arc(t.x + dx * s + sway, t.y + dy * s, r * s, 0, 7); }
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(t.x - 10 * s + sway, t.y - 86 * s, 11 * s, 6 * s, -0.4, 0, 7); ctx.fill();
  [[-24, -60], [14, -70], [24, -52], [-6, -84], [2, -60], [-14, -74]].forEach(([dx, dy], i) => {
    if ((t.spots * 10 + i) % 3 < 0.8) return;
    ctx.fillStyle = i % 2 ? '#fff6ec' : '#ff8fb8'; ctx.beginPath(); ctx.arc(t.x + dx * s + sway, t.y + dy * s, 3.4 * s, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffe36b'; ctx.beginPath(); ctx.arc(t.x + dx * s + sway, t.y + dy * s, 1.3 * s, 0, 7); ctx.fill();
  });
}
// Bimble's hedges: a long row of round, leafy bushes with little flowers
function drawHedge(h) {
  const long = Math.max(h.w, h.h), along = h.w >= h.h, n = Math.max(1, Math.round(long / 34));
  ctx.fillStyle = 'rgba(20,40,50,.2)'; rrect(ctx, h.x + 4, h.y + h.h - 10, h.w, 16, 8); ctx.fill();
  for (const [col, up, r] of [['#3f8f4f', 0, 1], ['#5fae6b', 8, 0.82]]) {
    ctx.fillStyle = col; ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const k = (i + 0.5) / n, x = along ? h.x + k * h.w : h.x + h.w / 2, y = (along ? h.y + h.h / 2 : h.y + k * h.h) - 14 - up;
      const rr = (along ? h.h * 0.62 : h.w * 0.62) * r + (i * 7 % 3);
      ctx.moveTo(x + rr, y); ctx.arc(x, y, rr, 0, 7);
    }
    ctx.fill();
  }
  for (let i = 0; i < n; i += 2) {
    const k = (i + 0.5) / n, x = along ? h.x + k * h.w : h.x + h.w / 2, y = (along ? h.y + h.h / 2 : h.y + k * h.h) - 26;
    ctx.fillStyle = ['#ff8fb8', '#fff6ec', '#ffe36b'][i % 3]; ctx.beginPath(); ctx.arc(x + (i % 4 ? 6 : -6), y, 3, 0, 7); ctx.fill();
  }
}
// Klank's "trees": metal posts with a big gear on top that turns slowly
function drawGearTree(t) {
  const s = t.s, gx = t.x, gy = t.y - 58 * s, r = 26 * s, spin = R.t * 0.4 * (t.spots > 0.5 ? 1 : -1) + t.spots * 6;
  shadow(t.x, t.y, 30 * s, 11 * s);
  ctx.fillStyle = '#5b6178'; rrect(ctx, t.x - 6 * s, t.y - 50 * s, 12 * s, 52 * s, 4 * s); ctx.fill();
  ctx.fillStyle = '#3f4358'; ctx.fillRect(t.x + 1 * s, t.y - 48 * s, 5 * s, 48 * s);
  ctx.fillStyle = t.cap; ctx.beginPath();
  for (let i = 0; i < 20; i++) {   // ten teeth
    const a = spin + i * Math.PI / 10, rr = i % 2 ? r : r * 1.22;
    ctx.lineTo(gx + Math.cos(a - 0.12) * rr, gy + Math.sin(a - 0.12) * rr * 0.7);
    ctx.lineTo(gx + Math.cos(a + 0.12) * rr, gy + Math.sin(a + 0.12) * rr * 0.7);
  }
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(gx, gy, r * 0.45, r * 0.32, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.beginPath(); ctx.ellipse(gx - r * 0.4, gy - r * 0.3, r * 0.35, r * 0.15, -0.3, 0, 7); ctx.fill();
  ctx.fillStyle = Math.sin(R.t * 2 + t.spots * 9) > 0.6 ? '#ffd34a' : '#8a7a3a'; ctx.beginPath(); ctx.arc(gx, gy, 3.5 * s, 0, 7); ctx.fill();
}
function drawRock(k) {
  const [dark, light, spike] = k.cave ? P.look.caveRock : P.look.rock;
  shadow(k.x, k.y, 24 * k.s, 10 * k.s);
  ctx.fillStyle = dark;
  ctx.beginPath(); ctx.ellipse(k.x, k.y - 8 * k.s, 24 * k.s, 18 * k.s, 0, 0, 7); ctx.fill();
  ctx.fillStyle = light; ctx.beginPath(); ctx.ellipse(k.x - 6 * k.s, k.y - 14 * k.s, 12 * k.s, 8 * k.s, -0.3, 0, 7); ctx.fill();
  if (k.cave) { ctx.fillStyle = spike; ctx.beginPath(); ctx.moveTo(k.x + 8 * k.s, k.y - 10 * k.s); ctx.lineTo(k.x + 14 * k.s, k.y - 34 * k.s); ctx.lineTo(k.x + 20 * k.s, k.y - 8 * k.s); ctx.fill(); }
}
function drawHouse(h) {
  if (h.kind === 'hedge') return drawHedge(h);
  shadow(h.x + h.w / 2, h.y + h.h - 4, h.w * 0.55, 16);
  if (h.kind === 'dome') {
    const cx = h.x + h.w / 2, by = h.y + h.h;
    ctx.fillStyle = h.color; ctx.beginPath(); ctx.ellipse(cx, by, h.w / 2, h.h, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(cx - h.w * 0.18, by - h.h * 0.7, h.w * 0.16, h.h * 0.14, -0.5, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.14)'; ctx.beginPath(); ctx.ellipse(cx, by, h.w / 2, h.h, 0, -0.9, 0); ctx.lineTo(cx, by); ctx.fill();
    ctx.fillStyle = '#3a2f5c'; rrect(ctx, cx - 14, by - 36, 28, 36, [14, 14, 0, 0]); ctx.fill();
    ctx.fillStyle = '#fff4a8'; ctx.beginPath(); ctx.arc(cx + h.w * 0.25, by - h.h * 0.5, 9, 0, 7); ctx.fill();
    return;
  }
  // shop: walls, slab roof, door and sign
  ctx.fillStyle = '#f6ead4'; ctx.fillRect(h.x + 8, h.y + 40, h.w - 16, h.h - 40);
  ctx.fillStyle = '#e2d1b2'; ctx.fillRect(h.x + h.w - 30, h.y + 40, 22, h.h - 40);
  ctx.fillStyle = h.color; rrect(ctx, h.x - 6, h.y, h.w + 12, 50, 14); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(h.x + 4, h.y + 6, h.w - 8, 8);
  ctx.fillStyle = '#5a3a2a'; rrect(ctx, h.x + h.w / 2 - 16, h.y + h.h - 46, 32, 46, [10, 10, 0, 0]); ctx.fill();
  ctx.fillStyle = '#7fd6ff'; ctx.fillRect(h.x + 20, h.y + 62, 30, 24); ctx.fillRect(h.x + h.w - 52, h.y + 62, 24, 24);
  ctx.fillStyle = '#123f3e'; ctx.font = '800 15px Nunito, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(h.label, h.x + h.w / 2, h.y + 32);
}
function drawFence() {
  ctx.fillStyle = P.look.fence[0];
  for (const f of FENCE) { ctx.fillRect(f.x, f.y, f.w, f.h); }
  ctx.fillStyle = P.look.fence[1];
  for (const f of FENCE) for (let i = 0; i <= Math.max(f.w, f.h); i += 30) { const x = f.w > f.h ? f.x + i : f.x + f.w / 2, y = f.w > f.h ? f.y + f.h / 2 : f.y + i; ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.fill(); }
  ctx.fillStyle = P.look.fenceInk || '#123f3e'; ctx.font = '800 14px Nunito, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(GARDEN.label, GARDEN.x + GARDEN.w / 2, GARDEN.y + GARDEN.h + 26);
}
// Nimbo's Star Lantern: one light for each shard you bring back
function drawLantern() {
  const L = P.lantern, lit = partsOn(1).filter(k => S.parts[k] === 'fixed').length;
  shadow(L.x, L.y, 22, 7);
  ctx.fillStyle = '#5a4a7a'; ctx.fillRect(L.x - 4, L.y - 92, 8, 92);
  ctx.fillStyle = '#3a3050'; rrect(ctx, L.x - 22, L.y - 134, 44, 46, 10); ctx.fill();
  ctx.fillStyle = S.won ? `rgba(255,246,176,${0.85 + Math.sin(R.t * 3) * 0.15})` : '#2b2f55'; rrect(ctx, L.x - 16, L.y - 128, 32, 34, 7); ctx.fill();
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + i * Math.PI * 2 / 5, x = L.x + Math.cos(a) * 9, y = L.y - 111 + Math.sin(a) * 9;
    ctx.fillStyle = i < lit ? '#ffe36b' : 'rgba(255,255,255,.2)'; ctx.beginPath(); ctx.arc(x, y, 3.6, 0, 7); ctx.fill();
  }
  ctx.fillStyle = '#3a3050'; ctx.beginPath(); ctx.moveTo(L.x - 28, L.y - 132); ctx.lineTo(L.x, L.y - 152); ctx.lineTo(L.x + 28, L.y - 132); ctx.fill();
  ctx.fillStyle = '#123f3e'; ctx.font = '800 14px Nunito, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('Star Lantern', L.x, L.y + 24);
}
function drawShip() {
  const { x, y } = SHIP;
  shadow(x, y + 20, 90, 24);
  ctx.save(); ctx.translate(x, y); ctx.rotate(S.shipFixed ? 0 : -0.25);
  ctx.fillStyle = '#9aa7b8'; ctx.beginPath(); ctx.ellipse(0, 10, 92, 30, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#d5dde8'; ctx.beginPath(); ctx.ellipse(0, 4, 92, 24, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#7fd6ff'; ctx.beginPath(); ctx.ellipse(0, -8, 40, 34, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.ellipse(-14, -28, 10, 6, -0.5, 0, 7); ctx.fill();
  for (let i = -2; i <= 2; i++) { ctx.fillStyle = S.shipFixed && Math.sin(R.t * 4 + i) > 0 ? '#d8f26a' : '#5c6878'; ctx.beginPath(); ctx.arc(i * 32, 18, 6, 0, 7); ctx.fill(); }
  ctx.restore();
  if (!S.shipFixed) for (let i = 0; i < 4; i++) {
    const k = (R.t * 0.4 + i / 4) % 1;
    ctx.fillStyle = `rgba(120,120,140,${0.5 * (1 - k)})`; ctx.beginPath(); ctx.arc(x + 60 + k * 30, y - 20 - k * 90, 10 + k * 18, 0, 7); ctx.fill();
  }
}

function drawNight(list) {
  const d = darkness(); if (!d) return;
  ctx.setTransform(cam.dpr, 0, 0, cam.dpr, 0, 0);
  ctx.fillStyle = `rgba(14,22,70,${d})`; ctx.fillRect(0, 0, cam.w, cam.h);
  ctx.globalCompositeOperation = 'lighter';
  for (const [x, y, r, col] of list) {
    if (!visible(x, y, r)) continue;
    const sx = (x - cam.x) * cam.z, sy = (y - cam.y) * cam.z, sr = r * cam.z;
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr);
    g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
  }
  ctx.globalCompositeOperation = 'source-over';
}
