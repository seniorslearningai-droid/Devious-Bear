// Planet Bimble: the fourth world, a peaceful meadow planet. No Zap-bots and no aliens: just friendly
// animals who each teach you a trick and then set you a challenge. Pass a challenge to win its badge and
// some star-bits; win all five and Bumble the bee gives you the Flower crown.
//   Hoot the owl:        the statue game. Freeze while she looks at you; tall grass hides you
//   Tortle the tortoise: tiptoe past the napping ducklings to tuck in Dot (sneaking is quiet)
//   Splash the frog:     reach the golden bell without the sprinklers soaking you (timing, like Klank's lasers)
//   Waddles the penguin: catch three fish with a borrowed rod (fishing)
//   Pip the bunny:       run through the flower hoops before the time runs out
// The owl and the sprinklers run on the shared clock, so everyone online sees the same thing.
// The places (start spots, ducklings, sprinklers, hoops) are in PLANETS[3] in 01-data.js.
const BIM_REWARD = 50, BIM_PRIZE = 100, RACE_SECS = 35, WAKE_R = 150, FISH_GOAL = 3, HOOT_CONE = 1;
const BIM_TEACH = ['hoot', 'tortle', 'splash', 'waddles', 'pip'];
// each challenge: its name, the badge it wins, where it happens (you leave that place: it's over) and its colour
const BIM = {
  hoot:    { title: 'Statue game',      badge: 'Statue badge',    zone: 'Hoot\'s Field',    col: '#b38cff' },
  tortle:  { title: 'Tiptoe challenge', badge: 'Tiptoe badge',    zone: 'Duckling Nursery', col: '#5cc46a' },
  splash:  { title: 'Sprinkler dash',   badge: 'Sprinkler badge', zone: 'Sprinkler Garden', col: '#4aa8de' },
  waddles: { title: 'Fishing lesson',   badge: 'Fishing badge',   zone: 'Lily Pond',        col: '#ffb347' },
  pip:     { title: 'Ring race',        badge: 'Race badge',      zone: 'Bunny Hills',      col: '#ff8fb8' },
};
// ch: the challenge you're doing ('' for none). n: fish caught or hoops passed. t: the race clock.
// tries: how many goes it took. wake: when each duckling falls back asleep. ding: when you rang the bell.
// calm: after a slip-up, a moment to let go of the keys before anyone can catch you again
const B = { ch: '', n: 0, t: 0, tries: 0, wake: [], ding: -9, calm: 0 };
const onBimble = () => P.id === 3;
const badges = () => BIM_TEACH.filter(id => S.bimble[id]).length;
const bimFishing = () => onBimble() && B.ch === 'waddles';
const bimbleStatus = () => `${badges()}/5`;
function bimReset() { B.ch = ''; B.n = 0; B.t = 0; B.wake = []; }
const sneakKey = () => touch() ? 'tap Sneak' : 'hold Shift';
const grabKey = () => touch() ? 'tap Grab' : 'press E';

// ---- Hoot's statue game ----
// every 8 seconds on the shared clock: Hoot counts with her back turned (3 to 5.5 seconds), ruffles her
// feathers as she turns (0.8 seconds: your warning), then looks at the field until the 8 seconds are up
function owlPhase(t = S.time) {
  const k = Math.floor(t / 8), u = t - k * 8, count = 3 + (k * 7919 % 11) / 4;
  if (u < count) return { ph: 'count', since: u };
  if (u < count + 0.8) return { ph: 'turn', since: u - count };
  return { ph: 'look', since: u - count - 0.8 };
}
// Hoot only sees what's in her light: down the field, HOOT_CONE either side of straight ahead
function hootSees(x, y) {
  const h = friendAt('hoot');
  return Math.abs(Math.atan2(x - h.x, y - h.y)) < HOOT_CONE;
}

// ---- Splash's sprinklers ----
const sprayOn = (s, t = S.time) => wrap(t + s.ph, s.per) < s.on;
const spraySoon = s => !sprayOn(s) && sprayOn(s, S.time + 0.7);   // it dribbles just before it sprays
const sprayHits = (s, x, y) => sprayOn(s) && Math.abs(y - s.y) < 34 && x > s.x0 - 8 && x < s.x1 + 8;

// ---- starting, slipping up, winning ----
const BIM_GO = {
  hoot: () => 'Walk up to Hoot while her back is turned. When she turns around: FREEZE! Or hide in the tall grass, or stay out of her light.',
  tortle: () => `Tiptoe through the nursery and tuck in Dot, in the basket at the far end. ${sneakKey()[0].toUpperCase() + sneakKey().slice(1)} to sneak!`,
  splash: () => 'Get to the golden bell at the top without getting wet. Wait for a gap, then dash!',
  waddles: () => `Walk to the end of the dock and ${grabKey()} to cast. When the bobber flashes, ${grabKey()} again!`,
  pip: () => `Run through the glowing hoops in order, then back to me. You have ${RACE_SECS} seconds. Go go go!`,
};
function bimStart(id) {
  closeDialog();
  Object.assign(B, { ch: id, n: 0, t: 0, tries: 1, calm: R.t + 1 });
  const st = P.starts[id];
  if (st) { S.x = st.x; S.y = st.y; R.caughtFlash = 0.5; }
  R.fishing = null;
  toast(BIM_GO[id](), 5);
}
// you slipped up: back to the start for another go
function bimOops(msg) {
  const st = P.starts[B.ch];
  B.tries++; B.calm = R.t + 1.5;
  S.x = st.x; S.y = st.y; R.caughtFlash = 0.5;
  toast(msg, 4);
}
function bimQuit(msg) { B.ch = ''; R.fishing = null; toast(msg, 4.5); }
const BIM_WIN = {
  hoot: n => `Tag! "Hoo-hoo, you got me!" laughs Hoot. ${n > 1 ? `It took you ${n} goes.` : 'First go!'} Remember: aliens and Zap-bots look one way at a time too, and nobody can see a bear sneaking in tall grass.`,
  tortle: () => 'You tucked Dot in without a single quack. "Quiet as a feather," whispers Tortle. On Klank the Zap-bots hear footsteps too, so sneak whenever one is close.',
  splash: () => 'Ding ding! You rang the golden bell and stayed perfectly dry. "Ribbit-tastic!" says Splash. The laser beams on Klank blink on and off just like those sprinklers.',
  waddles: () => 'Three fish for the chicks\' supper! "You\'re a natural," says Waddles. With your own rod from Zip you can fish on any planet, and some fish only bite at night.',
  pip: (n, secs, best) => `You zoomed through every hoop in ${swTime(secs)}!${best ? ' That\'s your best time yet.' : ''} "Whoa, nearly as fast as me!" says Pip.`,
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
    (all ? ' That\'s all five badges! Go and see Bumble, next to your ship: there\'s a prize waiting.' : first ? ` You have ${badges()} of 5 badges.` : ''), 'Yay!');
}
// Waddles' fishing lesson: you borrow a rod, and the fish go into Waddles' bucket, not your pouch
function bimCaught() {
  B.n++;
  if (B.n >= FISH_GOAL) return bimWin('waddles');
  toast(`You caught a fish! Waddles pops it in her bucket. That's ${B.n} of ${FISH_GOAL}. ${grabKey()[0].toUpperCase() + grabKey().slice(1)} to cast again.`, 3.5);
}

// every frame on Bimble
function bimbleTick(dt) {
  if (!onBimble()) return;
  // a duckling wakes up for a moment when a bear thumps past without sneaking
  const loud = R.playing && R.moving && !R.sneak;
  for (let i = 0; i < P.ducklings.length; i++) {
    const [x, y] = P.ducklings[i];
    if (!loud || dist(S.x, S.y, x, y) > WAKE_R) continue;
    if (B.ch !== 'tortle') { if (!(B.wake[i] > R.t)) B.wake[i] = R.t + 2.2; continue; }
    if (R.t < B.calm) continue;
    B.wake[i] = R.t + 2.2;
    return bimOops(`Quack! You woke a duckling. Back to the gate: ${sneakKey()} to tiptoe past them.`);
  }
  if (!B.ch || !R.playing || R.dialog) return;
  const z = ZONES.find(q => q.name === BIM[B.ch].zone);
  if (!hitRect(S.x, S.y, 40, z)) return bimQuit(`You left the ${z.name}, so the ${BIM[B.ch].title} is over. Talk to ${friendAt(B.ch).name} to try again.`);
  if (B.ch === 'hoot') {
    const o = owlPhase(), h = friendAt('hoot');
    if (dist(S.x, S.y, h.x, h.y) < 80) return bimWin('hoot');
    // a moment to stop once she's looking, and sneaking in tall grass hides you
    if (o.ph === 'look' && o.since > 0.3 && R.moving && !hidden() && hootSees(S.x, S.y) && R.t > B.calm) bimOops('Hoot saw you move! Back to the start line. Freeze when she turns around, or sneak in the tall grass.');
  } else if (B.ch === 'tortle') {
    if (dist(S.x, S.y, P.basket.x, P.basket.y) < 70) bimWin('tortle');
  } else if (B.ch === 'splash') {
    if (R.t > B.calm && P.sprinklers.some(s => sprayHits(s, S.x, S.y))) bimOops('Splash! You got soaked. Back to the gate. Watch for the dribble: it comes just before the spray.');
    else if (dist(S.x, S.y, P.bell.x, P.bell.y) < 60) bimWin('splash');
  } else if (B.ch === 'pip') {
    B.t += dt;
    const h = P.hoops[B.n];
    if (h && dist(S.x, S.y, h[0], h[1]) < 48 && ++B.n >= P.hoops.length) return bimWin('pip');
    if (B.t > RACE_SECS) bimQuit(`Out of time! ${B.n >= P.hoops.length - 1 ? 'So close: you just needed to get back to Pip.' : `You got through ${B.n} of ${P.hoops.length - 1} hoops.`} Talk to Pip to race again.`);
  }
}
function bimbleTargets(list) {
  if (!onBimble()) return;
  list.push({ x: P.board.x, y: P.board.y, r: 60, label: 'Read the badge board', go: () => toast(BIM_TEACH.map(id => `${BIM[id].badge}: ${S.bimble[id] ? 'won!' : 'not yet'}`).join('. ') + '.', 5) });
}

// ---- talking: Bumble, and the five teachers ----
const BIM_LESSON = {
  hoot: () => 'Hoo-hoo! I\'m Hoot, and I LOVE playing statues. I count with my back to you while you creep up on me. When I turn around, FREEZE! If I see you move in my light, back to the start line you go. ' +
    `My secret: tall grass. Sneak inside it (${sneakKey()}) and nobody can see you, not even me. Aliens and Zap-bots look one way at a time too, so always watch where they're looking!`,
  tortle: () => 'Shh, not so loud! I\'m Tortle, and these are my ducklings, having their nap. Big bear feet go thump, thump, thump, ' +
    `but when you sneak (${sneakKey()}) you're as quiet as a feather. The littlest one, Dot, has kicked off her blanket in her basket at the far end. ` +
    'Can you tiptoe all the way there and tuck her in, without waking anyone? The Zap-bots on Klank hear footsteps too, so this is good practice.',
  splash: () => 'Ribbit! I\'m Splash. The sprinklers in my garden go on and off, on and off. Can you get from the gate to the golden bell at the top without getting wet? ' +
    'Watch closely: a sprinkler dribbles just before it sprays. Wait for a gap, then dash! The laser beams on Klank blink just like this.',
  waddles: () => `Hello there! I'm Waddles. Shall I teach you to fish? ${S.owned.rod ? 'Bring your own rod.' : 'You can borrow my spare rod.'} ` +
    `Walk to the end of the dock and ${grabKey()} to cast. Then wait... wait... When the bobber flashes green, ${grabKey()} again, quick! ` +
    'Too soon and the fish swims off, too slow and it gets away. Catch 3 fish for my chicks\' supper!',
  pip: () => `Hi hi hi! I'm Pip, the fastest bunny on Bimble! Race me! Run through my flower hoops in order, then back here, all in ${RACE_SECS} seconds. ` +
    'The next hoop glows, and an arrow points the way. Run straight from hoop to hoop. Hover boots from Zip make you super speedy!',
};
const BIM_AGAIN = {
  hoot: () => 'Hoo-hoo! Another game of statues?',
  tortle: () => 'Dot is fast asleep, all tucked in. Thank you! Would you like to tiptoe through again?',
  splash: () => 'Ribbit! The sprinklers are ready when you are.',
  waddles: () => 'Hello again! My chicks loved those fish. Fancy another lesson?',
  pip: () => `Your best time is ${swTime(S.bimble.raceBest || 0)}. Can you beat it?`,
};
const BIM_TIP = {
  hoot: 'Watch my feathers! They ruffle just before I turn around. That\'s your moment to stop. And I can only see where my light shines...',
  tortle: 'The dotted circles around the ducklings show how far they can hear you. Quiet paws from Bix, on Frozzle, let you sneak almost as fast as you walk.',
  splash: 'Some rows have two sprinklers, one on each side. If one side is spraying, try the other side!',
  waddles: 'Some fish only bite at night. On Zibbo, the Comet Carp only comes up after dark!',
  pip: 'Don\'t go round the hoops: cut straight through them. And if you have hover boots, you\'ll fly!',
};
const BIM_WHERE = {
  hoot: 'Hoot the owl plays statues at the top of Hoot\'s Field, to the west.',
  tortle: 'Tortle the tortoise looks after the ducklings at the Duckling Nursery gate, to the north-west.',
  splash: 'Splash the frog sits by the gate of the Sprinkler Garden, to the north.',
  waddles: 'Waddles the penguin fishes from the dock on the Lily Pond, to the east.',
  pip: 'Pip the bunny races in the Bunny Hills, to the north-east.',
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
  opts.push({ label: 'Why are there no Zap-bots here?', fn: () => renderDialog('The Overbot never found Bimble! We\'re too small and too far away. So we spend our days teaching each other tricks and having picnics. Bzzz!') });
  const text = S.talked.bumble === 1 && !n
    ? 'Bzzz! Welcome to Bimble! I\'m Bumble. There are no Zap-bots here, ever: just friends who love to teach. Five of my friends each have a lesson and a challenge for you. ' +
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
// on the ground: Hoot's start line and where she's looking, how far the ducklings hear, and the sprinkler water
function bimbleGround() {
  if (!onBimble()) return;
  const L = P.startLine;
  ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 6; ctx.setLineDash([22, 14]);
  ctx.beginPath(); ctx.moveTo(L.x0, L.y); ctx.lineTo(L.x1, L.y); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(40,90,60,.55)'; ctx.font = '400 26px "Lilita One", Nunito, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('START', (L.x0 + L.x1) / 2, L.y + 40);
  if (B.ch === 'hoot') {
    const o = owlPhase(), h = friendAt('hoot');
    if (o.ph !== 'count') {
      ctx.fillStyle = o.ph === 'look' ? 'rgba(255,236,140,.22)' : `rgba(255,236,140,${Math.sin(R.t * 20) > 0 ? 0.14 : 0.04})`;
      ctx.beginPath(); ctx.moveTo(h.x, h.y); ctx.arc(h.x, h.y, 1060, Math.PI / 2 - HOOT_CONE, Math.PI / 2 + HOOT_CONE); ctx.closePath(); ctx.fill();
    }
  }
  if (B.ch === 'tortle') {
    ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 3; ctx.setLineDash([10, 10]);
    for (const [x, y] of P.ducklings) if (visible(x, y, WAKE_R)) { ctx.beginPath(); ctx.arc(x, y - 8, WAKE_R, 0, 7); ctx.stroke(); }
    ctx.setLineDash([]);
  }
  for (const s of P.sprinklers) {
    if (!visible((s.x0 + s.x1) / 2, s.y, 400)) continue;
    const len = s.x1 - s.x0;
    if (sprayOn(s)) {
      ctx.fillStyle = 'rgba(150,215,255,.6)'; rrect(ctx, s.x0, s.y - 26, len, 52, 22); ctx.fill();
      ctx.fillStyle = 'rgba(235,250,255,.9)';
      for (let i = 0; i < 28; i++) {   // droplets arcing out from both ends
        const k = (R.t * 1.5 + i / 28) % 1, x = i % 2 ? s.x0 + k * len : s.x1 - k * len;
        ctx.beginPath(); ctx.arc(x, s.y - Math.sin(k * Math.PI) * 32 + (i * 7 % 5 - 2) * 5, 2.6, 0, 7); ctx.fill();
      }
    } else {
      ctx.strokeStyle = 'rgba(60,130,190,.35)'; ctx.lineWidth = 2.5; ctx.setLineDash([8, 10]);   // a dotted line: where the water lands
      rrect(ctx, s.x0, s.y - 26, len, 52, 22); ctx.stroke(); ctx.setLineDash([]);
      if (spraySoon(s)) {
        ctx.fillStyle = 'rgba(120,200,255,.8)';
        for (const [ex, d] of [[s.x0, 1], [s.x1, -1]]) for (let i = 0; i < 3; i++) {
          const k = (R.t * 3 + i / 3) % 1;
          ctx.beginPath(); ctx.arc(ex + d * (8 + k * 20), s.y - 12 + k * 16, 2.6, 0, 7); ctx.fill();
        }
      }
    }
    for (const ex of [s.x0, s.x1]) {   // the sprinkler heads
      ctx.fillStyle = '#8a8f99'; ctx.fillRect(ex - 3, s.y - 12, 6, 14);
      ctx.fillStyle = sprayOn(s) ? '#7fd6ff' : '#4a7fa8'; ctx.beginPath(); ctx.arc(ex, s.y - 13, 5, 0, 7); ctx.fill();
    }
  }
}
// things that stand up: ducklings, Dot's basket, the sign, the bell, the hoops and the badge board
function bimbleAdd(add) {
  if (!onBimble()) return;
  P.ducklings.forEach((d, i) => add(d[1], d[0], () => drawDuckling(d, i)));
  add(P.basket.y, P.basket.x, drawBasket);
  add(P.sign.y, P.sign.x, drawNurserySign);
  add(P.bell.y, P.bell.x, drawBell);
  P.hoops.forEach((h, i) => add(h[1], h[0], () => drawHoop(h, i)));
  add(P.board.y, P.board.x, drawBoard);
}
function bimbleGlows(glows) {
  if (!onBimble()) return;
  glows.push([P.bell.x, P.bell.y - 60, 90, 'rgba(255,227,107,.45)'], [P.board.x, P.board.y - 70, 70, 'rgba(255,240,200,.35)']);
  const h = B.ch === 'pip' && P.hoops[B.n];
  if (h) glows.push([h[0], h[1] - 44, 90, 'rgba(255,227,107,.55)']);
}
function bubble(text, x, y) {   // a little speech bubble
  ctx.font = '800 13px Nunito, sans-serif'; ctx.textAlign = 'center';
  const w = ctx.measureText(text).width + 16;
  ctx.fillStyle = '#fff'; rrect(ctx, x - w / 2, y - 14, w, 22, 11); ctx.fill();
  ctx.fillStyle = '#1a1a2e'; ctx.fillText(text, x, y + 2);
}
function drawDuckling([x, y], i) {
  const awake = B.wake[i] > R.t, hop = awake ? Math.abs(Math.sin(R.t * 14)) * 4 : 0;
  shadow(x, y, 18, 6);
  ctx.fillStyle = '#b98a5e'; ctx.beginPath(); ctx.ellipse(x, y - 4, 20, 9, 0, 0, 7); ctx.fill();   // the nest
  ctx.fillStyle = '#d9b486'; ctx.beginPath(); ctx.ellipse(x, y - 7, 15, 6, 0, 0, 7); ctx.fill();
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
function drawBasket() {
  const { x, y } = P.basket, tucked = S.bimble.tortle && B.ch !== 'tortle';
  shadow(x, y, 26, 7);
  ctx.fillStyle = '#c98a4a'; rrect(ctx, x - 24, y - 22, 48, 22, 8); ctx.fill();
  ctx.strokeStyle = '#a86a32'; ctx.lineWidth = 2;
  for (let i = -16; i <= 16; i += 8) { ctx.beginPath(); ctx.moveTo(x + i, y - 20); ctx.lineTo(x + i, y - 2); ctx.stroke(); }
  ctx.fillStyle = '#ffe36b'; ctx.beginPath(); ctx.arc(x - 4, y - 26, 7, 0, 7); ctx.fill();
  ctx.fillStyle = '#ff9a3d'; ctx.beginPath(); ctx.ellipse(x + 3, y - 25, 3.5, 2, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#1a1a2e'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x - 3, y - 27, 1.6, 0.2, Math.PI - 0.2); ctx.stroke();
  ctx.fillStyle = '#ff8fa3';   // the blanket: kicked off, or tucked right up
  if (tucked) { rrect(ctx, x - 22, y - 24, 44, 10, 5); ctx.fill(); }
  else { ctx.beginPath(); ctx.ellipse(x + 30, y - 4, 14, 6, 0.3, 0, 7); ctx.fill(); }
  ctx.fillStyle = 'rgba(40,90,60,.6)'; ctx.font = '800 13px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('Dot', x, y + 18);
}
function drawNurserySign() {
  const { x, y } = P.sign;
  ctx.fillStyle = '#9a6b45'; ctx.fillRect(x - 3, y - 40, 6, 40);
  ctx.fillStyle = '#e9c48f'; rrect(ctx, x - 56, y - 70, 112, 34, 8); ctx.fill();
  ctx.fillStyle = '#5a3a2a'; ctx.font = '800 12px Nunito, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('Shh! Ducklings', x, y - 56); ctx.fillText('napping', x, y - 42);
}
function drawBell() {
  const { x, y } = P.bell, k = R.t - B.ding, swing = k < 2 ? Math.sin(k * 16) * 0.5 * (1 - k / 2) : 0;
  shadow(x, y, 26, 7);
  ctx.fillStyle = '#b98a5e'; ctx.fillRect(x - 25, y - 64, 6, 64); ctx.fillRect(x + 19, y - 64, 6, 64);
  ctx.fillStyle = '#9a6b45'; rrect(ctx, x - 30, y - 70, 60, 9, 4); ctx.fill();
  ctx.save(); ctx.translate(x, y - 62); ctx.rotate(swing);
  ctx.fillStyle = '#ffd34a'; ctx.beginPath(); ctx.moveTo(-13, 26); ctx.quadraticCurveTo(-13, 3, 0, 3); ctx.quadraticCurveTo(13, 3, 13, 26); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e0a92a'; ctx.beginPath(); ctx.arc(0, 28, 4, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.ellipse(-5, 12, 2.5, 6, 0.2, 0, 7); ctx.fill();
  ctx.restore();
}
function drawHoop([x, y], i) {
  const racing = B.ch === 'pip', next = racing && i === B.n, last = i === P.hoops.length - 1;
  ctx.globalAlpha = racing && i < B.n ? 0.35 : 1;
  shadow(x, y, 30, 7);
  ctx.fillStyle = '#b98a5e'; ctx.fillRect(x - 33, y - 40, 5, 40); ctx.fillRect(x + 28, y - 40, 5, 40);
  const cy = y - 46 + (next ? Math.sin(R.t * 4) * 3 : 0);
  ctx.strokeStyle = next ? '#ffe36b' : last ? '#ff8fb8' : '#6cc46f'; ctx.lineWidth = next ? 7 : 5;
  ctx.beginPath(); ctx.arc(x, cy, 30, 0, 7); ctx.stroke();
  for (let j = 0; j < 8; j++) {   // flowers all the way round
    const a = j * Math.PI / 4 + 0.3;
    ctx.fillStyle = ['#ff8fa3', '#fff', '#b49bff', '#ffe36b'][(j + i) % 4]; ctx.beginPath(); ctx.arc(x + Math.cos(a) * 30, cy + Math.sin(a) * 30, 4.5, 0, 7); ctx.fill();
  }
  ctx.fillStyle = next ? '#fff7ea' : 'rgba(40,90,60,.7)'; ctx.font = `800 ${last ? 13 : 16}px Nunito, sans-serif`; ctx.textAlign = 'center';
  ctx.fillText(last ? 'Finish' : String(i + 1), x, cy + 5);
  ctx.globalAlpha = 1;
}
function drawBoard() {
  const { x, y } = P.board;
  shadow(x, y, 40, 8);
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
  if (!onBimble() || !B.ch || !R.playing) return;
  ctx.setTransform(cam.dpr, 0, 0, cam.dpr, 0, 0);
  let text = '', col = '#fff7ea';
  if (B.ch === 'hoot') {
    const o = owlPhase();
    text = o.ph === 'count' ? `Hoot is counting... ${Math.floor(o.since) + 1}! Go!` : o.ph === 'turn' ? 'Hoot is turning around!' : 'FREEZE!';
    col = o.ph === 'count' ? '#d8f26a' : o.ph === 'turn' ? '#ffb0b0' : '#ffd34a';
  } else if (B.ch === 'tortle') {
    text = R.sneak ? 'Sneaking: quiet as a feather' : R.moving ? `Thump, thump! ${sneakKey()[0].toUpperCase() + sneakKey().slice(1)} to sneak` : 'Shh... tiptoe to Dot';
    col = R.sneak ? '#d8f26a' : R.moving ? '#ffb0b0' : col;
  } else if (B.ch === 'splash') text = 'Get to the golden bell, and stay dry!';
  else if (B.ch === 'waddles') text = `Fish caught: ${B.n} of ${FISH_GOAL}`;
  else if (B.ch === 'pip') {
    const left = Math.max(0, Math.ceil(RACE_SECS - B.t));
    text = `${B.n >= P.hoops.length - 1 ? 'Back to Pip!' : `Hoop ${B.n + 1} of ${P.hoops.length - 1}`}   ${left}s`;
    if (left <= 10) col = '#ffd34a';
  }
  ctx.font = `400 ${cam.w < 500 ? 18 : 22}px "Lilita One", Nunito, sans-serif`; ctx.textAlign = 'center';
  const tw = ctx.measureText(text).width + 36;
  const top = Math.max(14, $('gadgets').getBoundingClientRect().bottom - cv.getBoundingClientRect().top + 8);   // below the gadget buttons
  ctx.fillStyle = 'rgba(30,70,50,.82)'; rrect(ctx, cam.w / 2 - tw / 2, top, tw, 40, 20); ctx.fill();
  ctx.fillStyle = col; ctx.fillText(text, cam.w / 2, top + 28);
  const h = B.ch === 'pip' && P.hoops[B.n];
  if (h && dist(S.x, S.y, h[0], h[1]) > 150) {
    const a = Math.atan2(h[1] - S.y, h[0] - S.x), sx = (S.x - cam.x) * cam.z + Math.cos(a) * 64, sy = (S.y - 30 - cam.y) * cam.z + Math.sin(a) * 64;
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(a);
    ctx.fillStyle = '#ffe36b'; ctx.strokeStyle = 'rgba(30,70,50,.85)'; ctx.lineWidth = 3; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(-9, -12); ctx.lineTo(-3, 0); ctx.lineTo(-9, 12); ctx.closePath(); ctx.stroke(); ctx.fill();
    ctx.restore();
  }
}
