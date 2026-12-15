// Planet Earth: quiet countryside around the village of Willowbrook (the map is in 01-data.js).
// Humans have never seen a bear from space, and none of them may spot you. When a human looks at you,
// a ? fills up over their head; once they're sure it's a bear (!) you run all the way back to your ship.
// Rebel robots who ran away from Klank hide in the old quarry. They borrowed five things from the village:
// carry each one back home, one at a time, and don't let anyone see you take it or put it down. Get caught
// while you carry one and the robots take it back. By day lots of humans are out; at night most of them go
// to bed, but more robots come out.

function onEarth() { return P.id === 4; }
function earthDone() { return !!(S.earth && S.earth.done); }
function botWord() { return onEarth() ? 'rebel robot' : 'Zap-bot'; }
// a night-shift robot sleeps at its dock all day
function botOff(b) { return !!b.night && !isNight(); }
// a human who is out by day goes home at night; the night watchman only comes out after dark
function awayNow(w) { return w.day ? isNight() : w.nightOnly ? !isNight() : false; }
// the lost thing in your paws, if any
function carrying() { return partsOn(4).find(k => S.parts[k] === 'found'); }

const EARTH_PRIZE = 500;
const NOTICE_SECS = 0.9;   // how long a human has to look at you to be sure you're a bear

// ---- humans ----
// how far a human sees: not as far when you sneak or at night, but the night watchman has a torch
function humanRange(a, range) {
  return range * (R.sneak ? 0.6 : 1) * (isNight() ? (a.kind === 'torch' ? 1.15 : 0.75) : 1);
}
function humanCone(a) { return a.kind === 'torch' ? 0.55 : P.diff.alienCone; }
// reaching: you're grabbing or putting something down, so your paw shows even from inside a bush (cloak fur still hides you)
function humanSees(a, range, reaching) {
  if ((reaching ? cloaked() : hidden()) || a.sleep || awayNow(a)) return false;
  if (dist(a.x, a.y, S.x, S.y) > humanRange(a, range)) return false;
  const d = Math.atan2(S.y - a.y, S.x - a.x) - a.a;
  return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) < humanCone(a);
}
// every frame, for each human: the ? fills while they look at you (faster up close), and drains when they can't
function humanWatch(a, dt) {
  if (a.shout > 0) a.shout -= dt;
  if (!R.playing || !humanSees(a, P.diff.alien)) { a.notice = Math.max(0, (a.notice || 0) - dt * 0.6); return; }
  const close = dist(a.x, a.y, S.x, S.y) < humanRange(a, P.diff.alien) * 0.5;
  a.notice = (a.notice || 0) + dt / NOTICE_SECS * (close ? 2 : 1) * (S.costume === 'leafy' ? 0.7 : 1);
  if (a.notice >= 1) humanSpotted(a);
}
const HUMAN_WHO = { farmer: 'Farmer Hobb', post: 'The postie', dog: 'A dog walker', hiker: 'A hiker', torch: 'The night watchman', keeper: 'The stall keeper', picnic: 'A picnicker' };
const HUMAN_CRY = ['"Is that a BEAR?!"', '"A bear! A real live bear!"', '"Quick, somebody get a camera!"', '"Goodness me, a BEAR!"'];
function humanSpotted(a) {
  a.notice = 0; a.shout = 6;
  if (R.t < R.mechSafe) return;   // the mech suit just saved you: a moment to get away
  const who = HUMAN_WHO[a.kind] || 'A human', cry = HUMAN_CRY[(R.t * 7 | 0) % HUMAN_CRY.length];
  caught(`${who} spotted you! ${cry} You ran all the way back to your ship before anyone could take a photo.`,
    `${who} spotted you, but your mech suit puffed out a cloud of smoke, and now they think they imagined it.`);
  aliens().forEach(h => h.notice = 0);   // everyone loses track of you as you dash off
}

// ---- the five lost things ----
// caught while you carry one: the robots take it back to where it was
function earthCaught() {
  const k = onEarth() && carrying();
  if (!k) return '';
  S.parts[k] = 'lost';
  return ` You dropped the ${PARTS[k].name.toLowerCase()}, and the rebel robots took it back.`;
}
// a robot's light is on you (from behind it can't see you, even up close)
function robotSees(b, reaching) {
  if (botOff(b) || b.mode === 'decoy' || b.mode === 'stun' || (reaching ? cloaked() : hidden())) return false;
  if (dist(b.x, b.y, S.x, S.y) > botRange(b)) return false;
  if (b.mode === 'chase') return true;
  const d = Math.atan2(S.y - b.y, S.x - b.x) - b.a;
  return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) < P.diff.cone;
}
// is anyone watching as you reach for something? Hiding in a bush doesn't help: they'd see your paw.
// Humans who see you get suspicious (their ? jumps up); robots chase you.
// msg: what to say if a robot saw, humanMsg: if only humans did. Says whether anyone saw
function earthSeen(msg, humanMsg) {
  const humans = aliens().filter(a => humanSees(a, P.diff.witness, true)), bot = R.bots.some(b => robotSees(b, true));
  if (!humans.length && !bot) return false;
  humans.forEach(a => a.notice = Math.max(a.notice || 0, 0.65));
  if (bot) alarm(msg); else toast(humanMsg, 3);
  return true;
}
function earthTake(k) {
  const pt = PARTS[k], held = carrying();
  if (held) return toast(`Your paws are full! Take the ${PARTS[held].name.toLowerCase()} back to ${PARTS[held].home.name} first.`, 3.5);
  if (earthSeen(pt.seen, `Wait! A human is looking this way. Take the ${pt.name.toLowerCase()} when nobody is watching.`)) return;
  S.parts[k] = 'found';
  toast(`You've got the ${pt.name.toLowerCase()}! Now sneak it back to ${pt.home.name} without anyone seeing you.`, 4.5);
  save();
}
const EARTH_BACK = {
  teapot: 'Granny Rose will find her teapot on the doorstep and wonder how it got there!',
  gnome: 'The gnome is back in the garden at Ivy Cottage, smiling as if nothing happened.',
  lantern: 'Farmer Hobb\'s lantern hangs by the barn door again.',
  kite: 'Tilly will find her kite leaning on Willow House in the morning!',
  hat: 'The scarecrow has its hat back. It looks very proud.',
};
function earthReturn(k) {
  const pt = PARTS[k];
  if (earthSeen(`A rebel robot saw you at ${pt.home.name}!`, `Wait! A human is looking this way. Put the ${pt.name.toLowerCase()} back when nobody is watching.`)) return;
  S.parts[k] = 'fixed';
  const left = partsOn(4).filter(j => S.parts[j] !== 'fixed').length;
  if (!left) return earthWin();
  toast(`Nobody saw a thing! ${EARTH_BACK[k]} ${left} more to go.`, 4.5);
  save();
}
function earthWin() {
  const first = !earthDone();
  S.earth = { ...S.earth, done: true };
  if (first) { S.coins += EARTH_PRIZE; S.costumes = { ...S.costumes, leafy: true }; }
  R.bots.forEach(b => { if (b.mode === 'chase' && b.target === myId()) { b.mode = 'return'; b.leg = nearestLeg(b); b.target = ''; } });
  save();
  showCard('Willowbrook is back to normal!', 'Everything the robots borrowed is back home, and not one human saw a bear from space. ' +
    'That night, Bramble slips a note into the Rebel Camp: "The Overbot is fast asleep. You are free!" The rebel robots cheer so loudly that the ducks wake up. ' +
    'They promise to always ASK before they borrow anything, and they fix Farmer Hobb\'s fences at night to say sorry. ' +
    (first ? `Bramble gives you ${EARTH_PRIZE} star-bits and a Leafy hat she wove from willow leaves. Put it on from the menu: humans take longer to notice you while you wear it.` : ''), 'Hooray!');
}
// E near a robot carrying a lost thing, or at the home of the thing in your paws
function earthTargets(list) {
  if (!onEarth()) return;
  R.bots.forEach(b => { if (b.carries && S.parts[b.carries] === 'lost') list.push({ x: b.x, y: b.y, r: 55, label: 'Swipe the ' + PARTS[b.carries].name, go: () => findPart(b.carries) }); });
  const k = carrying();
  if (k) { const h = PARTS[k].home; list.push({ x: h.x, y: h.y, r: 60, label: `Put the ${PARTS[k].name} back`, go: () => earthReturn(k) }); }
}

// ---- Bramble the badger: she knows everything that happens around here, and she loves snacks ----
function brambleDialog(extra) {
  const total = S.pouch.reduce((s, k) => s + ITEMS[k].value, 0);
  const first = S.talked.bramble === 1 && !earthDone() && !carrying() && !partsOn(4).some(k => S.parts[k] === 'fixed');
  const text = first ? 'Psst! Down here, by the roots! I\'m Bramble. You\'re a bear... from SPACE? Goodness me. Listen: a gang of runaway robots is hiding in the old quarry. ' +
      'They escaped from planet Klank, and they think the Overbot is still hunting them. Every night they "borrow" things from the village, and the humans are getting very puzzled. ' +
      'Could you sneak five things back home, one at a time? Don\'t let a single human see you, or there\'ll be cameras and crowds everywhere! ' + earthHint()
    : S.pouch.length && !extra ? `Ooh, ${ITEMS[S.pouch[0]].name.toLowerCase()}! I\'ll give you ${total} star-bits for everything in your pouch.`
    : earthHint();
  say(extra || text, [
    { label: S.pouch.length ? `Sell everything (${S.pouch.length} things)` : 'Nothing to sell yet', price: total ? total + ' bits' : '', off: !S.pouch.length, buy: !!S.pouch.length, fn: sell },
    { label: 'What should I do next?', fn: () => renderDialog(earthHint()) },
    { label: 'Any tips?', fn: () => renderDialog(TIPS5[(S.talked.bramble + R.t | 0) % TIPS5.length]) },
    { label: 'Who are the rebel robots?', fn: () => renderDialog('They used to work in the Bolt Works on Klank. Before you switched off the Overbot, they ran away and hid here on Earth. ' +
      'Nobody has told them the Overbot is asleep, so they think every stranger is an Overbot spy, you too! They borrow things to make their camp cosy: a teapot, a lantern, even a scarecrow\'s hat to hide under.') },
  ]);
}
// what to do next: the thing in your paws first, then the easiest lost thing still out there
function earthHint() {
  if (earthDone()) return 'Willowbrook is back to normal, and the robots know they\'re safe now. You\'re the sneakiest bear on Earth! Bring me snacks and fossils any time.';
  const k = carrying();
  const where = {
    teapot: 'Rose Cottage is the cottage with the red roof, on the left side of the village up north.',
    gnome: 'Ivy Cottage is the cottage with the green roof, at the bottom left of the village up north.',
    lantern: 'The barn is the big red one at Hilltop Farm, up in the north-east.',
    kite: 'Willow House has a blue roof, on the right side of the village up north.',
    hat: 'The real scarecrow stands in the field just below the cornfields at Hilltop Farm.',
  };
  if (k) return `Take the ${PARTS[k].name.toLowerCase()} back to ${PARTS[k].home.name}. ${where[k]} Make sure nobody sees you put it down!`;
  const done = partsOn(4).filter(j => S.parts[j] === 'fixed').length;
  const next = ['kite', 'gnome', 'hat', 'teapot', 'lantern'].find(j => S.parts[j] === 'lost');
  return (done ? `You've put back ${done} of 5. ` : '') + {
    kite: 'Tilly\'s kite is stuck in a bush beside the Millpond, south of Buttercup Meadow. Picnickers are watching, so wait until they look away, or come back at night when they doze off. It belongs at Willow House in the village.',
    gnome: 'A rebel robot carries the garden gnome round and round Bluebell Wood, up north from here. The gnome is heavy, so it rolls slowly. Sneak up behind it (sneak, or it will hear your paws!) and press E. The gnome lives at Ivy Cottage.',
    hat: 'See the scarecrow in the corn at Hilltop Farm? It\'s really a robot wearing the scarecrow\'s hat! It turns round and round. Creep through the corn (sneak, and nobody can see you there), wait until it turns its back, and swipe the hat. Then pop it back on the real scarecrow.',
    teapot: 'Granny Rose\'s teapot is in the Rebel Camp, inside the old quarry across the brook. Cross at a bridge, or fly over with a jet pack. Purple robots guard the camp. The teapot belongs at Rose Cottage.',
    lantern: 'Farmer Hobb\'s lantern only comes out at night, at the robots\' lookout tent in Bluebell Wood. Take it all the way back to the barn at Hilltop Farm. More robots are out at night, so be careful!',
  }[next];
}
const TIPS5 = [
  'A human doesn\'t spot you straight away. A ? fills up over their head while they look at you. Get out of sight before it turns into a !',
  'Sneak (Shift) inside a bush, a cornfield or under a willow tree, and nobody can see you, not even a robot. But when you reach out to grab something, anyone looking your way sees your paw!',
  'Your alien disguise is no use on Earth. Humans have never seen an alien, so you\'d just look like a bear in silly goggles!',
  'By day lots of humans are out. At night most of them go to bed, but more rebel robots come out. The night watchman carries a torch, so he sees further in the dark.',
  'Rebel robots came from Klank, so they hear footsteps just like Zap-bots. Sneak when one is close. Their light is blue: stay out of it.',
  'You can only carry one lost thing at a time. If you get caught, the robots take it back to where it was.',
  'Fossils from the quarry sell for a lot. So do honey jars from the village stalls, but the stall keepers watch them closely.',
  'A decoy balloon makes humans and robots stare at it. Cloak fur makes you see-through for a moment.',
];

// ---- drawing: humans ----
const SKIN = ['#f6d3b3', '#e0ac7e', '#c68a5a', '#8d5a3b', '#f1c27d', '#5c3a24'];
const HAIR = ['#3b2a1e', '#d9a441', '#7a3b1e', '#1e1a18', '#b0b0b0', '#a0522d'];
function drawHuman(a, sitting) {
  if (awayNow(a)) return;
  const { x, y } = a, face = Math.cos(a.a || 0) < 0 ? -1 : 1, v = a.v || 0;
  const step = sitting || a.sleep ? 0 : Math.sin(R.t * 9 + v * 2);
  if (!a.sleep && a.a !== undefined) {   // where they're looking: orange while they're getting suspicious
    const r = humanRange(a, P.diff.alien), cn = humanCone(a);
    ctx.fillStyle = a.shout > 0 ? 'rgba(255,90,90,.2)' : a.notice > 0.05 ? 'rgba(255,150,50,.28)'
      : a.kind === 'torch' && isNight() ? 'rgba(255,240,170,.34)' : P.look.alienCone;
    ctx.beginPath(); ctx.moveTo(x, y - 14); ctx.arc(x, y - 14, r, a.a - cn, a.a + cn); ctx.fill();
  }
  if (a.kind === 'dog') drawDog(x - 30 * face, y + 6, face, step, x - 12 * face, y - 22);
  if (!sitting) shadow(x, y, 13, 5);
  const skin = SKIN[v % SKIN.length], hair = HAIR[(v * 3 + 1) % HAIR.length];
  ctx.save(); ctx.translate(x, y + (sitting ? 8 : 0)); ctx.scale(face, 1);
  // legs and shoes
  ctx.fillStyle = a.kind === 'farmer' ? '#3e5f9a' : a.kind === 'torch' ? '#2a2f40' : '#4a5a7a';
  if (sitting) { rrect(ctx, -4, -13, 20, 8, 4); ctx.fill(); ctx.fillStyle = '#3a2a20'; ctx.beginPath(); ctx.arc(17, -9, 4, 0, 7); ctx.fill(); }
  else {
    rrect(ctx, -7 + step * 2, -17, 6, 16, 2); ctx.fill(); rrect(ctx, 1 - step * 2, -17, 6, 16, 2); ctx.fill();
    ctx.fillStyle = '#3a2a20'; rrect(ctx, -8 + step * 2, -3, 9, 4, 2); ctx.fill(); rrect(ctx, 0 - step * 2, -3, 9, 4, 2); ctx.fill();
  }
  if (a.kind === 'hiker') { ctx.fillStyle = '#7a5434'; rrect(ctx, -17, -38, 10, 22, 3); ctx.fill(); ctx.fillStyle = '#5e3f25'; ctx.fillRect(-17, -30, 10, 3); }
  // body
  ctx.fillStyle = a.color; rrect(ctx, -10, -39, 20, 25, 7); ctx.fill();
  if (a.kind === 'farmer') {   // dungarees
    ctx.fillStyle = '#3e5f9a'; rrect(ctx, -8, -29, 16, 15, 3); ctx.fill(); ctx.fillRect(-7, -38, 3, 10); ctx.fillRect(4, -38, 3, 10);
  }
  if (a.kind === 'keeper') { ctx.fillStyle = '#fff6ec'; rrect(ctx, -5, -33, 14, 19, 3); ctx.fill(); }   // apron
  if (a.kind === 'post') {     // a postbag on a strap
    ctx.strokeStyle = '#7a4a2a'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-8, -38); ctx.lineTo(8, -20); ctx.stroke();
    ctx.fillStyle = '#9a6a3a'; rrect(ctx, 2, -24, 13, 11, 3); ctx.fill();
  }
  // arms swinging
  ctx.fillStyle = a.color;
  if (sitting) { rrect(ctx, 6, -34, 14, 5, 2.5); ctx.fill(); }
  else { rrect(ctx, -13, -37 + step * 2, 5, 15, 2.5); ctx.fill(); rrect(ctx, 8, -37 - step * 2, 5, 15, 2.5); ctx.fill(); }
  ctx.fillStyle = skin;
  if (sitting) { ctx.beginPath(); ctx.arc(21, -31, 3, 0, 7); ctx.fill(); }
  else { ctx.beginPath(); ctx.arc(-10.5, -21 + step * 2, 3, 0, 7); ctx.arc(10.5, -21 - step * 2, 3, 0, 7); ctx.fill(); }
  if (a.kind === 'torch') {   // a torch in the front hand, shining after dark
    ctx.fillStyle = '#4a4f5a'; rrect(ctx, 9, -25 - step * 2, 10, 5, 2); ctx.fill();
    ctx.fillStyle = isNight() ? '#fff3b0' : '#c9ced8'; ctx.beginPath(); ctx.arc(19, -22.5 - step * 2, 3, 0, 7); ctx.fill();
  }
  // head and hair
  ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(1, -48, 10, 0, 7); ctx.fill();
  ctx.fillStyle = hair; ctx.beginPath(); ctx.arc(-1, -51, 10, Math.PI * 0.9, Math.PI * 2.05); ctx.fill();
  if (v % 3 === 1) { rrect(ctx, -11, -52, 6, 17, 3); ctx.fill(); }   // long hair
  // eyes and a smile
  ctx.fillStyle = '#2a1a12'; ctx.strokeStyle = '#2a1a12'; ctx.lineWidth = 1.5;
  if (a.sleep) { ctx.beginPath(); ctx.moveTo(2, -48); ctx.lineTo(5, -48); ctx.moveTo(7, -48); ctx.lineTo(10, -48); ctx.stroke(); }
  else { ctx.beginPath(); ctx.arc(4, -48, 1.6, 0, 7); ctx.arc(9, -48, 1.6, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(7, -44, 2.5, 0.2, 2.6); ctx.stroke(); }
  // hats
  if (a.kind === 'farmer') {   // a straw hat
    ctx.fillStyle = '#e8c860'; ctx.beginPath(); ctx.ellipse(1, -55, 17, 4.5, 0, 0, 7); ctx.fill();
    rrect(ctx, -8, -66, 18, 12, 5); ctx.fill(); ctx.fillStyle = '#c0392b'; ctx.fillRect(-8, -58, 18, 3);
  } else if (a.kind === 'post') {
    ctx.fillStyle = '#d64545'; ctx.beginPath(); ctx.arc(1, -53, 10.5, Math.PI, 0); ctx.fill(); rrect(ctx, 7, -55, 10, 3.5, 1.5); ctx.fill();
  } else if (a.kind === 'hiker') {   // a bobble hat
    ctx.fillStyle = '#e0903a'; ctx.beginPath(); ctx.arc(1, -53, 10.5, Math.PI, 0); ctx.fill(); ctx.fillRect(-10, -54, 22, 4);
    ctx.fillStyle = '#fff6ec'; ctx.beginPath(); ctx.arc(1, -64, 4, 0, 7); ctx.fill();
  } else if (a.kind === 'torch') {   // a flat cap
    ctx.fillStyle = '#2a2f40'; ctx.beginPath(); ctx.ellipse(2, -56, 12, 5, 0, Math.PI, 0); ctx.fill(); rrect(ctx, 6, -57, 11, 3.5, 1.5); ctx.fill();
  } else if (a.kind === 'picnic' && v % 2 === 0) {   // a sun hat
    ctx.fillStyle = '#f6e7b0'; ctx.beginPath(); ctx.ellipse(1, -55, 16, 4, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(1, -56, 9, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#ff8fb8'; ctx.fillRect(-8, -58, 18, 2.5);
  }
  ctx.restore();
  // how sure they are that they saw a bear: a ? that fills up, then a !
  const hy = y - 80 + (sitting ? 8 : 0);
  ctx.textAlign = 'center';
  if (a.shout > 4) { ctx.fillStyle = '#ff5c5c'; ctx.font = '900 28px Nunito, sans-serif'; ctx.fillText('!', x, hy + 8); }
  else if (a.notice > 0.03) {
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, hy, 12, 0, 7); ctx.fill();
    ctx.strokeStyle = a.notice > 0.6 ? '#ff5c5c' : '#ff9a3d'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(x, hy, 12, -Math.PI / 2, -Math.PI / 2 + Math.min(1, a.notice) * Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#d6532a'; ctx.font = '900 16px Nunito, sans-serif'; ctx.fillText('?', x, hy + 6);
  }
  if (a.sleep) { ctx.fillStyle = '#fff'; ctx.font = '800 14px Nunito, sans-serif'; ctx.fillText('z', x + 16, y - 50 - (R.t * 8) % 12); }
}
// the dog walker's little dog, on a lead
function drawDog(x, y, face, step, hx, hy) {
  ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x + 10 * face, y - 14); ctx.quadraticCurveTo((x + hx) / 2, y - 4, hx, hy); ctx.stroke();
  shadow(x, y, 12, 4);
  ctx.save(); ctx.translate(x, y); ctx.scale(face, 1);
  ctx.fillStyle = '#8a5a3b';
  rrect(ctx, -9 + step * 1.5, -8, 4, 8, 2); ctx.fill(); rrect(ctx, 5 - step * 1.5, -8, 4, 8, 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, -10, 12, 6, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(11, -16, 6, 0, 7); ctx.fill();
  ctx.fillStyle = '#5e3f25'; ctx.beginPath(); ctx.ellipse(8, -18, 3, 6, 0.5, 0, 7); ctx.fill();   // floppy ear
  ctx.strokeStyle = '#8a5a3b'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-11, -12); ctx.lineTo(-17, -19 + Math.sin(R.t * 14) * 3); ctx.stroke();   // wagging tail
  ctx.fillStyle = '#1e1a18'; ctx.beginPath(); ctx.arc(16.5, -15, 1.8, 0, 7); ctx.arc(12, -18, 1.3, 0, 7); ctx.fill();
  ctx.restore();
}

// ---- drawing: rebel robots ----
// patched-up rusty boxes on treads, with one big round lens, a green bandana and a little rebel flag:
// the Overbot's red eye, crossed out
function drawRebel(b) {
  const off = botOff(b), stunned = b.mode === 'stun', face = Math.cos(b.a) < 0 ? -1 : 1;
  const bob = off || stunned ? 0 : Math.sin(R.t * 7 + b.id) * 1.2;
  const col = off ? '#4a4f5a' : stunned ? (Math.sin(R.t * 25) > 0 ? '#9fe6ff' : '#4a5a6e') : b.mode === 'chase' ? '#ff5050' : b.mode === 'search' ? '#ffb347'
    : b.mode === 'decoy' ? '#ff9ec7' : b.seek ? '#d29bff' : '#7fe0ff';
  shadow(b.x - 2, b.y, 19, 6);
  ctx.save(); ctx.translate(b.x, b.y + (off ? 4 : 0));
  // treads
  ctx.fillStyle = '#3a3532'; rrect(ctx, -18, -11, 36, 11, 5); ctx.fill();
  ctx.fillStyle = '#6b625a';
  for (let i = -12; i <= 12; i += 8) { ctx.beginPath(); ctx.arc(i, -5.5, 3, 0, 7); ctx.fill(); }
  ctx.translate(0, bob);
  if (off) ctx.rotate(0.12 * face);   // slumped over, asleep
  // body: a patched box
  ctx.fillStyle = b.seek ? '#8a6aa0' : '#c07a3e'; rrect(ctx, -15, -41, 30, 31, 6); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.14)'; ctx.fillRect(5, -41, 10, 31);
  ctx.fillStyle = '#8a9a6a'; ctx.fillRect(-12 * face - (face < 0 ? 9 : 0), -26, 9, 9);   // a patch
  ctx.fillStyle = '#7a4a2a'; ctx.beginPath(); ctx.arc(7, -17, 2.5, 0, 7); ctx.arc(-4, -34, 2, 0, 7); ctx.fill();   // rust spots
  ctx.fillStyle = '#e8e0d0'; [[-11, -37], [11, -37], [-11, -14], [11, -14]].forEach(([px, py]) => { ctx.beginPath(); ctx.arc(px, py, 1.3, 0, 7); ctx.fill(); });
  // the gnome rides in its arms
  if (b.carries === 'gnome' && S.parts.gnome === 'lost') drawEarthThing('gnome', 13 * face, -18, 0.62);
  // head: a dome with one big lens
  ctx.fillStyle = '#9aa1ab'; ctx.beginPath(); ctx.arc(0, -46, 12, Math.PI, 0); ctx.fill(); ctx.fillRect(-12, -47, 24, 6);
  ctx.fillStyle = '#2a2d3a'; ctx.beginPath(); ctx.arc(5 * face, -46, 7.5, 0, 7); ctx.fill();
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(5 * face + Math.cos(b.a) * 1.5, -46 + Math.sin(b.a) * 1, 4.8, 0, 7); ctx.fill();
  if (!off) { ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.arc(3.5 * face, -48, 1.5, 0, 7); ctx.fill(); }
  // bandana
  ctx.fillStyle = '#3f9a5a'; rrect(ctx, -14, -42, 28, 5, 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-12 * face, -40); ctx.lineTo(-22 * face, -36 + Math.sin(R.t * 10 + b.id) * 2); ctx.lineTo(-12 * face, -37); ctx.fill();
  ctx.fillStyle = '#fff'; [-8, 0, 8].forEach(dx => { ctx.beginPath(); ctx.arc(dx, -39.5, 1, 0, 7); ctx.fill(); });
  // the scarecrow robot wears the scarecrow's straw hat (and some straw)
  if (b.carries === 'hat' && S.parts.hat === 'lost') {
    ctx.strokeStyle = '#e8c860'; ctx.lineWidth = 2;
    for (const dx of [-14, -10, 10, 14]) { ctx.beginPath(); ctx.moveTo(dx, -30); ctx.lineTo(dx * 1.5, -24); ctx.stroke(); }
    drawEarthThing('hat', 0, -54, 0.9);
  } else {
    // bent antenna with the rebel flag
    ctx.strokeStyle = '#6b625a'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-5 * face, -57); ctx.lineTo(-7 * face, -68); ctx.lineTo(-3 * face, -75); ctx.stroke();
    const wave = Math.sin(R.t * 6 + b.id) * 1.5;
    ctx.fillStyle = '#fff6ec'; ctx.beginPath(); ctx.moveTo(-3 * face, -76); ctx.lineTo(-3 * face - 15 * face, -75 + wave); ctx.lineTo(-3 * face - 15 * face, -66 + wave); ctx.lineTo(-3 * face, -67); ctx.fill();
    const fx = -10.5 * face, fy = -71 + wave / 2;
    ctx.fillStyle = '#e8434b'; ctx.beginPath(); ctx.arc(fx, fy, 3, 0, 7); ctx.fill();
    ctx.strokeStyle = '#2a2d3a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(fx - 4, fy + 4); ctx.lineTo(fx + 4, fy - 4); ctx.stroke();
  }
  ctx.restore();
  ctx.textAlign = 'center';
  if (off) { ctx.fillStyle = '#fff'; ctx.font = '800 14px Nunito, sans-serif'; ctx.fillText('z', b.x + 16, b.y - 58 - (R.t * 8) % 12); }
  if (b.mode === 'search' && !off) { ctx.fillStyle = '#ffb347'; ctx.font = '900 22px Nunito, sans-serif'; ctx.fillText('?', b.x, b.y - 84); }
  if (stunned) sparks(b.x, b.y - 30, 3, b.id);
}

// ---- drawing: the countryside ----
function drawCottage(h) {
  shadow(h.x + h.w / 2, h.y + h.h - 4, h.w * 0.55, 16);
  const top = h.y + 55, bot = h.y + h.h, cx = h.x + h.w / 2;
  ctx.fillStyle = '#f4ead6'; ctx.fillRect(h.x + 10, top, h.w - 20, bot - top);
  ctx.fillStyle = '#e2d4b8'; ctx.fillRect(h.x + h.w - 34, top, 24, bot - top);
  // chimney with a curl of smoke
  ctx.fillStyle = '#a8584a'; ctx.fillRect(h.x + h.w - 62, h.y - 16, 18, 40);
  for (let i = 0; i < 3; i++) {
    const k = (R.t * 0.35 + i / 3) % 1;
    ctx.fillStyle = `rgba(240,240,240,${0.5 * (1 - k)})`; ctx.beginPath(); ctx.arc(h.x + h.w - 53 + k * 14, h.y - 22 - k * 50, 6 + k * 8, 0, 7); ctx.fill();
  }
  // roof
  ctx.fillStyle = h.color; ctx.beginPath(); ctx.moveTo(h.x - 6, top + 8); ctx.lineTo(h.x + 30, h.y); ctx.lineTo(h.x + h.w - 30, h.y); ctx.lineTo(h.x + h.w + 6, top + 8); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.15)'; ctx.lineWidth = 2;
  for (let yy = h.y + 14; yy < top + 6; yy += 13) { ctx.beginPath(); ctx.moveTo(h.x + 2, yy); ctx.lineTo(h.x + h.w - 2, yy); ctx.stroke(); }
  // windows with flower boxes, and a round-topped door
  for (const wx of [h.x + 24, h.x + h.w - 56]) {
    ctx.fillStyle = '#9fd8f0'; ctx.fillRect(wx, top + 14, 30, 24);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.strokeRect(wx, top + 14, 30, 24);
    ctx.beginPath(); ctx.moveTo(wx + 15, top + 14); ctx.lineTo(wx + 15, top + 38); ctx.stroke();
    ctx.fillStyle = '#8a5a39'; ctx.fillRect(wx - 2, top + 38, 34, 6);
    ['#ff8fb8', '#ffe36b', '#e8434b'].forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(wx + 6 + i * 10, top + 37, 3.5, 0, 7); ctx.fill(); });
  }
  ctx.fillStyle = '#6a4630'; rrect(ctx, cx - 15, bot - 44, 30, 44, [15, 15, 0, 0]); ctx.fill();
  ctx.fillStyle = '#ffd34a'; ctx.beginPath(); ctx.arc(cx + 8, bot - 20, 2.5, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff8e8'; ctx.font = '800 15px Nunito, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(h.label, cx, h.y + 36);
}
function drawBarn(h) {
  shadow(h.x + h.w / 2, h.y + h.h - 4, h.w * 0.6, 18);
  const top = h.y + 60, bot = h.y + h.h, cx = h.x + h.w / 2;
  ctx.fillStyle = h.color; ctx.fillRect(h.x + 6, top, h.w - 12, bot - top);
  ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(h.x + h.w - 40, top, 34, bot - top);
  // a big curved roof
  ctx.fillStyle = '#6e2a20'; ctx.beginPath(); ctx.moveTo(h.x - 8, top + 6); ctx.lineTo(h.x + 20, h.y + 20); ctx.lineTo(cx, h.y); ctx.lineTo(h.x + h.w - 20, h.y + 20); ctx.lineTo(h.x + h.w + 8, top + 6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff6ec'; ctx.fillRect(h.x - 8, top + 2, h.w + 16, 5);
  // hayloft
  ctx.fillStyle = '#3a2a20'; ctx.fillRect(cx - 16, h.y + 24, 32, 24); ctx.fillStyle = '#e8c860'; ctx.fillRect(cx - 14, h.y + 38, 28, 10);
  // big doors with white crosses
  ctx.fillStyle = '#8a2f22'; ctx.fillRect(cx - 40, bot - 76, 80, 76);
  ctx.strokeStyle = '#fff6ec'; ctx.lineWidth = 4; ctx.strokeRect(cx - 40, bot - 76, 80, 76);
  ctx.beginPath(); ctx.moveTo(cx, bot - 76); ctx.lineTo(cx, bot);
  ctx.moveTo(cx - 40, bot - 76); ctx.lineTo(cx, bot); ctx.moveTo(cx, bot - 76); ctx.lineTo(cx - 40, bot);
  ctx.moveTo(cx, bot - 76); ctx.lineTo(cx + 40, bot); ctx.moveTo(cx + 40, bot - 76); ctx.lineTo(cx, bot); ctx.stroke();
  // a weather vane rooster on top
  ctx.strokeStyle = '#3a3532'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx, h.y); ctx.lineTo(cx, h.y - 20); ctx.stroke();
  ctx.fillStyle = '#3a3532'; ctx.beginPath(); ctx.ellipse(cx, h.y - 24, 9, 5, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(cx + 8, h.y - 28, 4, 0, 7); ctx.fill();
}
// Earth's trees: round leafy oaks, and a few with red apples
function drawOakTree(t) {
  const s = t.s, sway = Math.sin(R.t * 1.1 + t.spots * 9) * 1.2 * s;
  shadow(t.x, t.y, 36 * s, 13 * s);
  ctx.fillStyle = '#7a5434'; rrect(ctx, t.x - 7 * s, t.y - 48 * s, 14 * s, 50 * s, 5 * s); ctx.fill();
  ctx.fillStyle = '#5e3f25'; ctx.fillRect(t.x + 1 * s, t.y - 46 * s, 5 * s, 46 * s);
  const blobs = [[-22, -60, 21], [20, -62, 21], [0, -82, 25], [0, -58, 22], [-13, -76, 18], [14, -78, 18]];
  ctx.fillStyle = t.cap; ctx.beginPath();
  for (const [dx, dy, r] of blobs) { ctx.moveTo(t.x + dx * s + sway + r * s, t.y + dy * s); ctx.arc(t.x + dx * s + sway, t.y + dy * s, r * s, 0, 7); }
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.beginPath(); ctx.ellipse(t.x + sway, t.y - 50 * s, 34 * s, 10 * s, 0, 0, Math.PI); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.beginPath(); ctx.ellipse(t.x - 10 * s + sway, t.y - 92 * s, 12 * s, 6 * s, -0.4, 0, 7); ctx.fill();
  if (t.spots > 0.78) [[-20, -62], [12, -72], [22, -56], [-4, -88], [-10, -70]].forEach(([dx, dy]) => {
    ctx.fillStyle = '#e8434b'; ctx.beginPath(); ctx.arc(t.x + dx * s + sway, t.y + dy * s, 3.6 * s, 0, 7); ctx.fill();
  });
}
// a weeping willow: you can walk underneath, and its branches hide you. See-through while you're under it
function drawWillow(w) {
  const r = w.r, under = dist(S.x, S.y, w.x, w.y) < r * 0.8, top = w.y - 96;
  ctx.save(); if (under) ctx.globalAlpha = 0.42;
  shadow(w.x, w.y, r * 0.95, r * 0.32);
  ctx.fillStyle = '#6b4a2e'; rrect(ctx, w.x - 7, top + 10, 14, w.y - top - 10, 5); ctx.fill();
  ctx.fillStyle = '#7fb04a'; ctx.beginPath(); ctx.ellipse(w.x, top + 10, r * 0.95, r * 0.5, 0, Math.PI, 0); ctx.fill();
  ctx.lineCap = 'round'; ctx.lineWidth = 6;
  for (let dx = -r; dx <= r; dx += 9) {
    const k = dx / r, sway = Math.sin(R.t * 1.4 + dx * 0.15 + w.x) * 4, from = top + 10 - Math.sqrt(Math.max(0, 1 - k * k)) * r * 0.45;
    ctx.strokeStyle = (dx / 9 | 0) % 2 ? '#6fa63e' : '#8fc25a';
    ctx.beginPath(); ctx.moveTo(w.x + dx * 0.95, from); ctx.quadraticCurveTo(w.x + dx + sway * 0.5, (from + w.y) / 2, w.x + dx * 1.02 + sway, w.y - 6 - k * k * 22); ctx.stroke();
  }
  ctx.restore();
}
// bushes (round leafy clumps with berries) and cornfields: drawn on the ground, like tall grass elsewhere
function drawBushes() {
  GRASS.forEach((g, gi) => {
    if (!visible(g.x + g.w / 2, g.y + g.h / 2, 300)) return;
    if (g.corn) return drawCorn(g, gi);
    const [dark, mid, berry] = P.look.grass;
    seed = 400 + gi;
    shadow(g.x + g.w / 2, g.y + g.h - 6, g.w * 0.55, 12);
    ctx.fillStyle = dark; rrect(ctx, g.x, g.y + 10, g.w, g.h - 10, 30); ctx.fill();
    const n = Math.max(5, Math.round(g.w * g.h / 800)), balls = [];
    for (let i = 0; i < n; i++) balls.push([g.x + 16 + rnd() * (g.w - 32), g.y + 14 + rnd() * (g.h - 30), 15 + rnd() * 9]);
    balls.sort((a, b) => a[1] - b[1]).forEach(([bx, by, r], i) => {
      ctx.fillStyle = i % 2 ? mid : '#4a8c42'; ctx.beginPath(); ctx.arc(bx, by, r, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.beginPath(); ctx.arc(bx - r * 0.3, by - r * 0.35, r * 0.4, 0, 7); ctx.fill();
      if (i % 3 === 0) { ctx.fillStyle = berry; ctx.beginPath(); ctx.arc(bx + r * 0.3, by + r * 0.2, 3, 0, 7); ctx.arc(bx + r * 0.5, by - r * 0.1, 2.6, 0, 7); ctx.fill(); }
    });
  });
}
function drawCorn(g, gi) {
  ctx.fillStyle = '#9a7a4a'; rrect(ctx, g.x, g.y, g.w, g.h, 14); ctx.fill();
  // all the stalks in one stroke, all the leaves in another, all the cobs in one fill: lots of corn, drawn quickly
  seed = 700 + gi;
  const stalks = new Path2D(), leaves = new Path2D(), cobs = new Path2D();
  for (let yy = g.y + 26; yy < g.y + g.h + 4; yy += 22) for (let xx = g.x + 10; xx < g.x + g.w - 4; xx += 14) {
    const sway = Math.sin(R.t * 1.5 + xx * 0.05 + yy * 0.02) * 2.5, h = 30 + rnd() * 10, cob = rnd() < 0.45;
    stalks.moveTo(xx, yy); stalks.quadraticCurveTo(xx + sway * 0.4, yy - h / 2, xx + sway, yy - h);
    leaves.moveTo(xx, yy - h * 0.4); leaves.quadraticCurveTo(xx + 8, yy - h * 0.55, xx + 10 + sway, yy - h * 0.4);
    if (cob) { const cx = xx - 3 + sway * 0.6, cy = yy - h * 0.62; cobs.moveTo(cx + 2.6, cy); cobs.ellipse(cx, cy, 2.6, 5.5, -0.3, 0, 7); }
  }
  ctx.strokeStyle = '#6a9a3a'; ctx.lineWidth = 3; ctx.stroke(stalks);
  ctx.strokeStyle = '#8fc25a'; ctx.lineWidth = 2.5; ctx.stroke(leaves);
  ctx.fillStyle = '#f2c94c'; ctx.fill(cobs);
}
// little wooden bridges over the brook, planks across the way you walk
function drawBridges() {
  for (const b of P.bridges || []) {
    if (!visible(b.x + b.w / 2, b.y + b.h / 2, 200)) continue;
    const along = b.w > b.h;   // you walk along x
    ctx.fillStyle = 'rgba(20,40,50,.25)'; ctx.fillRect(b.x + 4, b.y + 6, b.w, b.h);
    ctx.fillStyle = '#a87a4e'; ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.strokeStyle = '#7a5434'; ctx.lineWidth = 2;
    if (along) for (let x = b.x + 12; x < b.x + b.w; x += 12) { ctx.beginPath(); ctx.moveTo(x, b.y); ctx.lineTo(x, b.y + b.h); ctx.stroke(); }
    else for (let y = b.y + 12; y < b.y + b.h; y += 12) { ctx.beginPath(); ctx.moveTo(b.x, y); ctx.lineTo(b.x + b.w, y); ctx.stroke(); }
    ctx.fillStyle = '#6b4a2e';   // rails
    if (along) { ctx.fillRect(b.x - 4, b.y - 4, b.w + 8, 7); ctx.fillRect(b.x - 4, b.y + b.h - 3, b.w + 8, 7); }
    else { ctx.fillRect(b.x - 4, b.y - 4, 7, b.h + 8); ctx.fillRect(b.x + b.w - 3, b.y - 4, 7, b.h + 8); }
  }
}
// a fossil to dig up in the quarry: a curly shell in a stone
function drawFossil(c) {
  shadow(c.x, c.y, 24, 8);
  if (R.t < c.back) { ctx.fillStyle = '#7a6a58'; ctx.beginPath(); ctx.ellipse(c.x, c.y - 3, 16, 6, 0, 0, 7); ctx.fill(); return; }
  const [stone, light, shine] = P.look.crystal;
  ctx.fillStyle = '#b0a592'; ctx.beginPath(); ctx.ellipse(c.x, c.y - 12, 26, 18, 0, 0, 7); ctx.fill();
  ctx.fillStyle = stone; ctx.beginPath(); ctx.arc(c.x, c.y - 14, 12, 0, 7); ctx.fill();
  ctx.strokeStyle = '#8a7a62'; ctx.lineWidth = 2.5; ctx.beginPath();
  for (let i = 0; i < 40; i++) { const a = i * 0.32, r = 1 + i * 0.27; ctx.lineTo(c.x + Math.cos(a) * r, c.y - 14 + Math.sin(a) * r); }
  ctx.stroke();
  ctx.fillStyle = shine; ctx.beginPath(); ctx.arc(c.x - 6, c.y - 20, 3, 0, 7); ctx.fill();
  ctx.fillStyle = light; ctx.globalAlpha = 0.5 + 0.5 * Math.sin(R.t * 3 + c.x); ctx.beginPath(); ctx.arc(c.x + 14, c.y - 24, 2, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
}
// the five lost things (s: size)
function drawEarthThing(k, x, y, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (k === 'teapot') {
    ctx.fillStyle = '#f4f4f8'; ctx.beginPath(); ctx.ellipse(0, 0, 15, 12, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#f4f4f8'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(13, -2); ctx.quadraticCurveTo(22, -4, 24, -12); ctx.stroke();
    ctx.beginPath(); ctx.arc(-16, 0, 6, 1.6, 4.7); ctx.stroke();
    ctx.fillStyle = '#4a7ac9'; ctx.fillRect(-14, -3, 28, 4); ctx.beginPath(); ctx.arc(-5, 5, 2.5, 0, 7); ctx.arc(5, 5, 2.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#e6e6ee'; ctx.beginPath(); ctx.ellipse(0, -11, 8, 3, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#4a7ac9'; ctx.beginPath(); ctx.arc(0, -15, 3, 0, 7); ctx.fill();
  } else if (k === 'gnome') {
    ctx.fillStyle = '#3e6fb8'; ctx.beginPath(); ctx.moveTo(-11, 12); ctx.lineTo(-8, -6); ctx.lineTo(8, -6); ctx.lineTo(11, 12); ctx.fill();
    ctx.fillStyle = '#3a2a20'; ctx.fillRect(-10, 10, 8, 4); ctx.fillRect(2, 10, 8, 4);
    ctx.fillStyle = '#f2c9a0'; ctx.beginPath(); ctx.arc(0, -10, 7, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-7, -9); ctx.lineTo(0, 6); ctx.lineTo(7, -9); ctx.fill();
    ctx.fillStyle = '#e8434b'; ctx.beginPath(); ctx.arc(1, -9, 2.2, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-9, -13); ctx.lineTo(3, -34); ctx.lineTo(9, -13); ctx.fill();
  } else if (k === 'lantern') {
    const lit = isNight() ? 0.9 + Math.sin(R.t * 6) * 0.1 : 0.6;
    ctx.strokeStyle = '#3a3532'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, -16, 8, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#3a3532'; rrect(ctx, -10, -16, 20, 5, 2); ctx.fill(); rrect(ctx, -11, 8, 22, 5, 2); ctx.fill();
    ctx.fillStyle = `rgba(255,214,90,${lit})`; rrect(ctx, -8, -11, 16, 19, 4); ctx.fill();
    ctx.fillStyle = '#fff6c0'; ctx.beginPath(); ctx.ellipse(0, 0, 3, 5, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#3a3532'; ctx.lineWidth = 1.5; ctx.strokeRect(-8, -11, 16, 19);
  } else if (k === 'kite') {
    ctx.strokeStyle = '#7a5434'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(0, 18); ctx.quadraticCurveTo(10, 28, 2, 38); ctx.stroke();
    [[4, 26, '#ffe36b'], [5, 34, '#4a7ac9']].forEach(([bx, by, c]) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(bx - 5, by - 3); ctx.lineTo(bx, by); ctx.lineTo(bx - 5, by + 3); ctx.moveTo(bx + 5, by - 3); ctx.lineTo(bx, by); ctx.lineTo(bx + 5, by + 3); ctx.fill(); });
    ctx.fillStyle = '#e8434b'; ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(14, -2); ctx.lineTo(0, 18); ctx.lineTo(-14, -2); ctx.fill();
    ctx.fillStyle = '#ffe36b'; ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(14, -2); ctx.lineTo(0, -2); ctx.fill(); ctx.beginPath(); ctx.moveTo(0, 18); ctx.lineTo(-14, -2); ctx.lineTo(0, -2); ctx.fill();
    ctx.strokeStyle = '#7a5434'; ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(0, 18); ctx.moveTo(-14, -2); ctx.lineTo(14, -2); ctx.stroke();
  } else if (k === 'hat') {
    ctx.fillStyle = '#e8c860'; ctx.beginPath(); ctx.ellipse(0, 4, 22, 6, 0, 0, 7); ctx.fill();
    rrect(ctx, -11, -12, 22, 16, 7); ctx.fill();
    ctx.fillStyle = '#c0392b'; ctx.fillRect(-11, -2, 22, 4);
    ctx.strokeStyle = '#c9a83f'; ctx.lineWidth = 1; for (let i = -9; i <= 9; i += 6) { ctx.beginPath(); ctx.moveTo(i, -11); ctx.lineTo(i + 2, -3); ctx.stroke(); }
  }
  ctx.restore();
}
// the real scarecrow in the field below the corn, waiting for its hat
function drawScarecrow() {
  const { x, y } = P.scarecrow, sway = Math.sin(R.t * 1.3) * 0.04;
  shadow(x, y, 18, 6);
  ctx.save(); ctx.translate(x, y); ctx.rotate(sway);
  ctx.fillStyle = '#7a5434'; ctx.fillRect(-3, -70, 6, 72); ctx.fillRect(-30, -52, 60, 5);
  ctx.fillStyle = '#5f86c9'; rrect(ctx, -16, -56, 32, 30, 6); ctx.fill();   // an old coat
  ctx.fillStyle = '#d9665e'; ctx.fillRect(-12, -44, 8, 8);
  ctx.strokeStyle = '#e8c860'; ctx.lineWidth = 2;
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(29 * s, -50); ctx.lineTo((34 + i * 2) * s, -56 + i * 6); ctx.stroke(); }
  ctx.fillStyle = '#d8b98a'; ctx.beginPath(); ctx.arc(0, -68, 12, 0, 7); ctx.fill();   // a sack for a head
  ctx.fillStyle = '#3a2a20'; ctx.beginPath(); ctx.arc(-4, -70, 1.8, 0, 7); ctx.arc(4, -70, 1.8, 0, 7); ctx.fill();
  ctx.strokeStyle = '#3a2a20'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-5, -63); for (let i = -4; i <= 5; i += 3) ctx.lineTo(i, -63 + (i % 2 ? 1.5 : -1)); ctx.stroke();
  ctx.restore();
  if (S.parts.hat === 'fixed') drawEarthThing('hat', x, y - 82, 0.95);
}
// the robots' lookout in Bluebell Wood: a patched tent with a junk antenna and the rebel flag
function drawLookout() {
  const { x, y } = P.lookout;
  shadow(x, y + 4, 70, 14);
  ctx.fillStyle = '#6a7a4a'; ctx.beginPath(); ctx.moveTo(x - 64, y); ctx.lineTo(x, y - 78); ctx.lineTo(x + 64, y); ctx.fill();
  ctx.fillStyle = '#8a6a48'; ctx.beginPath(); ctx.moveTo(x - 10, y - 40); ctx.lineTo(x + 18, y - 58); ctx.lineTo(x + 26, y - 30); ctx.lineTo(x + 2, y - 22); ctx.fill();   // a patch
  ctx.fillStyle = '#2a2d22'; ctx.beginPath(); ctx.moveTo(x - 18, y); ctx.lineTo(x, y - 40); ctx.lineTo(x + 18, y); ctx.fill();
  ctx.fillStyle = '#9a7a4a'; ctx.fillRect(x + 58, y - 22, 26, 22); ctx.fillRect(x + 66, y - 40, 20, 18);   // crates
  ctx.strokeStyle = '#7a4a2a'; ctx.lineWidth = 1.5; ctx.strokeRect(x + 58, y - 22, 26, 22); ctx.strokeRect(x + 66, y - 40, 20, 18);
  ctx.strokeStyle = '#6b625a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 50, y); ctx.lineTo(x - 46, y - 110); ctx.stroke();
  ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 58, y - 92); ctx.lineTo(x - 34, y - 98); ctx.moveTo(x - 56, y - 80); ctx.lineTo(x - 36, y - 84); ctx.stroke();
  const wave = Math.sin(R.t * 4) * 2;
  ctx.fillStyle = '#fff6ec'; ctx.beginPath(); ctx.moveTo(x - 46, y - 110); ctx.lineTo(x - 18, y - 108 + wave); ctx.lineTo(x - 18, y - 92 + wave); ctx.lineTo(x - 46, y - 94); ctx.fill();
  ctx.fillStyle = '#e8434b'; ctx.beginPath(); ctx.arc(x - 32, y - 101 + wave / 2, 5, 0, 7); ctx.fill();
  ctx.strokeStyle = '#2a2d3a'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x - 39, y - 94); ctx.lineTo(x - 25, y - 108 + wave); ctx.stroke();
  ctx.fillStyle = P.look.label; ctx.font = '800 14px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('Lookout', x, y + 26);
}
// on the ground: the bridges, and a ring where the thing in your paws goes back
function drawEarthGround() {
  if (!onEarth()) return;
  drawBridges();
  const k = carrying();
  if (!k) return;
  const h = PARTS[k].home, p = Math.sin(R.t * 4) * 4;
  ctx.fillStyle = 'rgba(216,242,106,.25)'; ctx.beginPath(); ctx.ellipse(h.x, h.y, 38 + p, 16 + p / 2, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
  ctx.beginPath(); ctx.ellipse(h.x, h.y, 38 + p, 16 + p / 2, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]);
}
// things that stand up: willows, the scarecrow, the lookout, and the thing in your paws
function earthAdd(add) {
  if (!onEarth()) return;
  P.willows.forEach(w => add(w.y + w.r * 0.35, w.x, () => drawWillow(w)));
  add(P.scarecrow.y, P.scarecrow.x, drawScarecrow);
  add(P.lookout.y, P.lookout.x, drawLookout);
  const k = carrying();
  if (k && !cloaked()) add(S.y + 0.5, S.x, () => drawEarthThing(k, S.x + R.dir * 20, S.y - 34 - Math.abs(Math.sin(R.walk)) * 2, 0.75));
}
function earthGlows(glows) {
  if (!onEarth()) return;
  if (S.parts.lantern === 'lost' && isNight()) glows.push([PARTS.lantern.x, PARTS.lantern.y - 20, 160, 'rgba(255,200,90,.55)']);
  if (carrying() === 'lantern') glows.push([S.x, S.y - 34, 150, 'rgba(255,200,90,.5)']);
  for (const w of R.walkers) if (w.kind === 'torch' && !awayNow(w)) glows.push([w.x + Math.cos(w.a) * 90, w.y - 14 + Math.sin(w.a) * 90, 120, 'rgba(255,240,170,.45)']);
}
// an arrow at the edge of the screen, pointing to where the thing in your paws goes back
function earthArrow() {
  const k = onEarth() && carrying();
  if (!k) return;
  const h = PARTS[k].home, sx = (h.x - cam.x) * cam.z, sy = (h.y - cam.y) * cam.z;
  if (sx > 30 && sx < cam.w - 30 && sy > 60 && sy < cam.h - 40) return;   // you can see it
  ctx.setTransform(cam.dpr, 0, 0, cam.dpr, 0, 0);
  const a = Math.atan2(sy - cam.h / 2, sx - cam.w / 2), cx = clamp(sx, 44, cam.w - 44), cy = clamp(sy, 90, cam.h - 60);
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(a);
  ctx.fillStyle = 'rgba(15,59,58,.9)'; ctx.beginPath(); ctx.moveTo(22, 0); ctx.lineTo(-10, -15); ctx.lineTo(-10, 15); ctx.fill();
  ctx.fillStyle = '#d8f26a'; ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-5, -10); ctx.lineTo(-5, 10); ctx.fill();
  ctx.restore();
  ctx.font = '800 13px Nunito, sans-serif'; ctx.textAlign = 'center';
  const label = PARTS[k].home.name[0].toUpperCase() + PARTS[k].home.name.slice(1), tw = ctx.measureText(label).width + 16;
  const lx = clamp(cx - Math.cos(a) * 34, tw / 2 + 4, cam.w - tw / 2 - 4), ly = cy - Math.sin(a) * 30;
  ctx.fillStyle = 'rgba(15,59,58,.9)'; rrect(ctx, lx - tw / 2, ly - 11, tw, 22, 11); ctx.fill();
  ctx.fillStyle = '#fff7ea'; ctx.fillText(label, lx, ly + 4);
}
