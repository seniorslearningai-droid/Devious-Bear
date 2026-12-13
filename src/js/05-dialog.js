// Talking to friends: Zip's shop, Glorp's snack shack, Mossa's hints and Tik's repairs.
function openDialog(id) {
  R.dialog = id; R.fishing = null;
  S.talked[id] = (S.talked[id] || 0) + 1;
  tutEvent('talk:' + id);
  $('dlg').hidden = false;
  const f = FRIENDS.find(f => f.id === id);
  $('dlgName').textContent = f.name;
  const fc = $('face').getContext('2d');
  fc.clearRect(0, 0, 96, 96);
  fc.save(); fc.translate(48, 62); fc.scale(1.6, 1.6); drawFriend(fc, id, 0, 0); fc.restore();
  renderDialog();
}
function closeDialog() { R.dialog = null; $('dlg').hidden = true; save(); }

function say(text, opts) {
  $('dlgText').textContent = text;
  const box = $('dlgOpts'); box.innerHTML = '';
  [...opts, { label: 'Bye', fn: closeDialog }].forEach((o, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'opt' + (o.buy ? ' buy' : '');
    b.disabled = !!o.off;
    const left = document.createElement('span');
    left.textContent = o.label;
    if (o.sub) { const s = document.createElement('small'); s.textContent = o.sub; left.append(s); }
    b.append(left);
    if (o.price) { const p = document.createElement('span'); p.className = 'price'; p.textContent = o.price; b.append(p); }
    b.addEventListener('click', o.fn);
    box.append(b);
    if (i === 0) setTimeout(() => b.focus({ preventScroll: true }), 0);
  });
}

function renderDialog(extra) {
  const id = R.dialog;
  if (id === 'zip') {
    const first = S.talked.zip === 1 && !Object.keys(S.owned).length;
    say(extra || (first
      ? 'Whoa, a bear! From space! I\'m Zip. I build gadgets out of crashed-ship bits. You bring star-bits, I make you sneakier. Deal?'
      : `Fresh gadgets, still warm! You have ${S.coins} star-bits.`),
      GADGETS.map(g => ({
        label: g.name + (g.key && !matchMedia('(pointer:coarse)').matches ? `  (press ${g.key})` : ''), sub: g.about, buy: !S.owned[g.id] && S.coins >= g.cost,
        price: S.owned[g.id] ? 'Owned' : g.cost + ' bits', off: S.owned[g.id],
        fn: () => buy(g),
      })));
  } else if (id === 'glorp') {
    const total = S.pouch.reduce((s, k) => s + ITEMS[k].value, 0);
    say(extra || (S.pouch.length
      ? `Ooh, is that ${ITEMS[S.pouch[0]].name.toLowerCase()} I smell? I'll give you ${total} star-bits for the lot. Wobble wobble!`
      : 'Hello, fuzzy friend! Bring me picnic snacks, fish or sky crystals and I\'ll pay you in star-bits.'),
      [
        { label: S.pouch.length ? `Sell everything (${S.pouch.length} things)` : 'Nothing to sell yet', price: total ? total + ' bits' : '', off: !S.pouch.length, buy: !!S.pouch.length, fn: sell },
        { label: 'What sells best?', fn: () => renderDialog('Fancy village snacks like comet cake pay the most, but the stall keepers watch closely. Sky crystals from the caves and moon rays (they only bite at night) are worth a lot too.') },
        { label: 'Tell me about the Comet Carp', fn: () => renderDialog('The Comet Carp lives in Glow Lake. It ate something shiny that fell from your ship! It only comes up at night, so fish from the dock after dark.') },
      ]);
  } else if (id === 'mossa') {
    say(extra || hint(), [
      { label: 'Any other tips?', fn: () => renderDialog(TIPS[(S.talked.mossa + R.t | 0) % TIPS.length]) },
      { label: 'What do the gadgets do?', fn: () => renderDialog('The disguise fools the Zap-bots. Hover boots make you fast. Cloak fur makes you see-through for a moment. And a jet pack carries you over the goo river. Zip sells them all.') },
    ]);
  } else if (id === 'tik') tikDialog(extra);
}

function buy(g) {
  if (S.owned[g.id]) return;
  if (S.coins < g.cost) return renderDialog(`That one is ${g.cost} star-bits. You have ${S.coins}. Come back soon!`);
  S.coins -= g.cost; S.owned[g.id] = true; save();
  const how = { disguise: 'Press Q (or the Disguise button) to put it on.', cloak: 'Press Space (or the Cloak button) to vanish.', jet: 'Just walk into the goo river and you\'ll fly over it.', rod: 'Go to the dock on Glow Lake and press E.', boots: 'Zoom zoom!', pouch: 'Room for 8 things now.', magnet: 'Snacks will jump to you from further away.' }[g.id];
  renderDialog(`One ${g.name.toLowerCase()}, coming up! ${how}`);
}
function sell() {
  if (!S.pouch.length) return;
  const total = S.pouch.reduce((s, k) => s + ITEMS[k].value, 0);
  S.coins += total; S.pouch = []; tutEvent('sell'); save();
  renderDialog(`Mmm, thank you! Here are ${total} star-bits. You have ${S.coins} now.`);
}

function tikDialog(extra) {
  const found = Object.keys(PARTS).filter(k => S.parts[k] === 'found');
  const fixed = Object.keys(PARTS).filter(k => S.parts[k] === 'fixed');
  const list = Object.keys(PARTS).map(k => `${PARTS[k].name}: ${S.parts[k] === 'fixed' ? 'fixed' : S.parts[k] === 'found' ? 'in your paws' : 'missing'}`).join('. ');
  const opts = [];
  if (found.length) opts.push({ label: `Give Tik the ${found.map(k => PARTS[k].name).join(' and ')}`, buy: true, fn: install });
  if (S.shipFixed) opts.push({ label: 'Fly home', sub: 'Take the ship for a spin', buy: true, fn: flyHome });
  say(extra || (S.shipFixed
    ? 'Beep boop! The ship is ready whenever you are. Or stay. Zibbo likes you.'
    : `Beep! Repair report. ${list}. ${fixed.length + found.length < 3 ? 'Ask Mossa where to look.' : ''}`), opts);
}
function install() {
  for (const k in PARTS) if (S.parts[k] === 'found') S.parts[k] = 'fixed';
  const done = Object.values(S.parts).every(v => v === 'fixed');
  if (done && !S.shipFixed) {
    S.shipFixed = true; save(); closeDialog();
    $('endText').textContent = 'Tik tightens the last bolt and the engine hums. You can fly home any time by talking to Tik, or stay and keep exploring Zibbo with your friends.';
    $('ending').hidden = false; R.playing = false;
    return;
  }
  save();
  tikDialog('Whirr, clank, ding! Installed. ' + (done ? '' : 'Just ' + Object.values(S.parts).filter(v => v !== 'fixed').length + ' more to go.'));
}
function flyHome() {
  S.flewHome++; save(); closeDialog();
  $('endText').textContent = S.flewHome > 1
    ? 'Another loop around the two moons! Zip, Glorp, Mossa and Tik wave from below as you glide back down.'
    : 'You blast off past the two moons and look back at Zibbo glowing below. Then you remember Glorp\'s snack shack, Zip\'s gadgets and Mossa\'s stories. You turn the ship around. Zibbo is home now.';
  $('ending').hidden = false; R.playing = false;
}

function hint() {
  const o = S.owned, p = S.parts;
  if (S.shipFixed) return 'Your ship is fixed, little bear. Fly home if you like, but the picnics will miss you.';
  if (Object.values(p).includes('found')) return 'You have a ship part! Take it to Tik at your ship, just over there.';
  if (S.pouch.length && S.coins < 30) return 'Glorp in Friend Hollow, just north of here, will buy those for star-bits.';
  if (!o.disguise && S.coins < 30) return 'Your ship needs three parts, but first you need star-bits. Picnic Meadow is east. The aliens there look one way at a time: sneak up behind them (hold Shift) and press E to grab a snack. Stay out of the Zap-bots\' yellow light!';
  if (!o.disguise) return 'You have enough for Zip\'s alien disguise! With it on, the Zap-bots leave you alone, as long as nobody sees you grab anything.';
  if (p.engine === 'lost') return 'The Star engine fell into the Mayor\'s garden in Zib Village, up north. Put on your disguise and slip in through the gate at the bottom of the fence. Grab it when the guards look away.';
  if (!o.rod) return 'The Comet Carp in Glow Lake swallowed your Nav chip. Buy a plasma fishing rod from Zip (50 star-bits) and fish from the dock.';
  if (p.chip === 'lost') return 'The Comet Carp only bites at night. Fish from the dock on Glow Lake after dark. Be patient!';
  if (!o.jet) return 'The Warp crystal is in the Crystal Caves, past the pink goo river. Only a jet pack gets you across: 150 star-bits. Fishing and village snacks pay well.';
  if (p.crystal === 'lost') return 'Fly over the goo river to the Crystal Caves, in the north-east. A Zap-bot guards the Warp crystal, so cloak fur or hover boots will help.';
  return 'Take your time and enjoy Zibbo.';
}
const TIPS = [
  'Tall glow-grass is the best hiding spot. Sneak inside it and nobody can see you, not even a Zap-bot.',
  'At night the picnic aliens fall asleep, and the Zap-bots can\'t see as far.',
  'A Zap-bot that loses you will look around for a moment and then float back to its route.',
  'Village stall snacks are worth the most, but stall keepers look around a lot.',
  'If a Zap-bot catches you, your pouch spills. Sell your snacks often!',
  'With the snack magnet you can grab snacks from much further away, out of the aliens\' sight.',
];
