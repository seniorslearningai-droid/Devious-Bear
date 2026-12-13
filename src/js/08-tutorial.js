// Step-by-step tutorial. Each step shows a hint and an arrow, and ends when you do the thing it asks.
// S.tut is the current step number while the tutorial runs, or null when it is off. It only runs on Zibbo.
const touch = () => matchMedia('(pointer:coarse)').matches;
const friendAt = id => FRIENDS.find(f => f.id === id);
const nearestOf = list => list.reduce((b, p) => dist(S.x, S.y, p.x, p.y) < dist(S.x, S.y, b.x, b.y) ? p : b);
const MEADOW = PLANETS[0].zones.find(z => z.name === 'Picnic Meadow');

const TUT = [
  { done: 'move',
    text: () => touch() ? 'Drag the stick in the bottom corner to walk around.' : 'Walk around with the WASD keys or the arrow keys.' },
  { done: 'talk:mossa', at: () => friendAt('mossa'),
    text: () => `This is Mossa, a wise old snail. Walk over and ${touch() ? 'tap Grab / Talk' : 'press E'} to say hello.` },
  { done: 'sneak',
    text: () => touch()
      ? 'Tap Sneak, then walk. Sneaking is slower, but aliens and Zap-bots can\'t see you from as far away. Tap Sneak again to stop.'
      : 'Hold Shift while you walk to sneak. Sneaking is slower, but aliens and Zap-bots can\'t see you from as far away.' },
  { done: 'meadow', at: () => ({ x: MEADOW.x + MEADOW.w / 2 - 150, y: MEADOW.y + 160 }),
    text: () => 'Follow the arrow to the Picnic Meadow. That\'s where the aliens have their picnics.' },
  { done: 'grab', at: () => nearestOf(R.picnics),
    text: () => `Each alien looks one way at a time. Their soft white cone shows where. Sneak up from behind, stand next to a snack and ${touch() ? 'tap Grab' : 'press E'}.` },
  { done: 'hide', at: () => { const g = nearestOf(GRASS.map(g => ({ x: g.x + g.w / 2, y: g.y + g.h / 2 }))); return { x: g.x, y: g.y + 20 }; },
    text: () => 'Zap-bots shine a yellow light. If one sees you, it chases you. Sneak into tall glowing grass and nobody can see you. Try it now.' },
  { done: 'sell', at: () => S.pouch.length ? friendAt('glorp') : nearestOf(R.picnics),
    text: () => S.pouch.length
      ? 'Take your snack to Glorp the jelly in Friend Hollow and sell it for star-bits.'
      : 'Your pouch is empty. Grab another snack first, then sell it to Glorp.' },
  { done: 'talk:zip', at: () => friendAt('zip'),
    text: () => 'Zip the space otter sells alien gadgets. Go and see what Zip has. The alien disguise is a great first buy.' },
  { final: true,
    text: () => 'You\'re ready! Grab snacks, buy gadgets and find 3 ship parts so Tik can fix your ship. Ask Mossa whenever you\'re stuck.' },
];

let tutMoved = 0, tutTimer = 0, tutShown = '';
function tutStart() { S.tut = 0; tutMoved = tutTimer = 0; tutShown = ''; }
function tutEnd() { S.tut = null; $('tut').hidden = true; save(); }
function tutStep() { return S.tut == null || P.id !== 0 ? null : TUT[S.tut]; }
function tutEvent(name) {
  const st = tutStep();
  if (!st || st.done !== name) return;
  S.tut++; tutMoved = tutTimer = 0; save();
}
// checks for the steps that are about where you are or how you move
function tutTick(dt) {
  const st = tutStep(); if (!st) return;
  if (st.done === 'move' && R.moving) { tutMoved += speedOf() * dt; if (tutMoved > 160) tutEvent('move'); }
  if (st.done === 'sneak' && R.sneak && R.moving) { tutTimer += dt; if (tutTimer > 1) tutEvent('sneak'); }
  if (st.done === 'meadow' && inRect(S.x, S.y, MEADOW)) tutEvent('meadow');
  if (st.done === 'hide' && R.sneak && inGrass(S.x, S.y)) { tutTimer += dt; if (tutTimer > 0.6) tutEvent('hide'); }
}
// the hint box
function tutPanel() {
  const st = tutStep(), box = $('tut');
  const show = !!st && R.playing && !R.dialog;
  box.hidden = !show;
  if (!show) return;
  const text = st.text();
  const key = S.tut + text;
  if (key === tutShown) return;
  tutShown = key;
  $('tutStep').textContent = st.final ? 'Tutorial done' : `Tutorial: step ${S.tut + 1} of ${TUT.length - 1}`;
  $('tutText').textContent = text;
  $('tutSkip').textContent = st.final ? 'Start playing' : 'Skip tutorial';
}
// a bouncing arrow over the place to go, or at the edge of the screen pointing the way
function tutArrow() {
  const st = tutStep(); if (!st || !st.at || R.dialog) return;
  const t = st.at();
  let sx = (t.x - cam.x) * cam.z, sy = (t.y - cam.y) * cam.z - 60 * cam.z;
  const m = 44, inside = sx > m && sx < cam.w - m && sy > m + 40 && sy < cam.h - m;
  let ang = Math.PI / 2;
  if (!inside) {
    const cx = cam.w / 2, cy = cam.h / 2;
    ang = Math.atan2(sy - cy, sx - cx);
    const k = Math.min((cam.w / 2 - m) / Math.abs(Math.cos(ang) || 1e-6), (cam.h / 2 - m - 20) / Math.abs(Math.sin(ang) || 1e-6));
    sx = cx + Math.cos(ang) * k; sy = cy + 20 + Math.sin(ang) * k;
  }
  const bounce = Math.sin(R.t * 6) * 6;
  ctx.save();
  ctx.translate(sx, sy); ctx.rotate(ang - Math.PI / 2); ctx.translate(0, bounce - (inside ? 0 : 6));
  ctx.beginPath(); ctx.moveTo(0, 18); ctx.lineTo(-18, -4); ctx.lineTo(-7, -4); ctx.lineTo(-7, -24); ctx.lineTo(7, -24); ctx.lineTo(7, -4); ctx.lineTo(18, -4); ctx.closePath();
  ctx.fillStyle = '#d8f26a'; ctx.strokeStyle = '#123f3e'; ctx.lineWidth = 4; ctx.lineJoin = 'round';
  ctx.stroke(); ctx.fill();
  ctx.restore();
}
