// Talking to friends. Zibbo: Zip's shop, Glorp's snack shack, Mossa's hints. Frozzle: Bix's gizmos,
// Pobble's cocoa hut and Nimbo's Star Lantern. Klank: Sprocket (see 10-klank.js). Bimble's friendly
// animals are in 10-bimble.js, and Earth's Bramble the badger in 10-earth.js. Tik repairs the ship;
// once it works you fly it between planets.
function openDialog(id) {
  R.dialog = id; R.fishing = null;
  if (id !== 'trade') { S.talked[id] = (S.talked[id] || 0) + 1; tutEvent('talk:' + id); }
  $('dlg').hidden = false;
  $('dlgName').textContent = id === 'ship' ? 'Your ship' : id === 'trade' ? R.trade.name : FRIENDS.find(f => f.id === id).name;
  const fc = $('face').getContext('2d');
  fc.clearRect(0, 0, 96, 96);
  if (id === 'trade') tradeFace(fc);
  else { fc.save(); fc.translate(48, 62); fc.scale(1.6, 1.6); drawFriend(fc, id, 0, 0); fc.restore(); }
  renderDialog();
}
function closeDialog() { R.dialog = null; $('dlg').hidden = true; save(); }

function moveDialogFocus(step) {
  const choices = [...$('dlgOpts').querySelectorAll('button:enabled')];
  if (!choices.length) return;
  const current = choices.indexOf(document.activeElement);
  const next = current < 0 ? (step > 0 ? 0 : choices.length - 1)
    : (current + step + choices.length) % choices.length;
  choices[next].focus();
}

function say(text, opts) {
  $('dlgText').textContent = text;
  const box = $('dlgOpts'); box.innerHTML = '';
  [...opts, { label: 'Bye', fn: closeDialog }].forEach(o => {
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
  });
  box.querySelector("button:enabled")?.focus();
}

function renderDialog(extra) {
  const id = R.dialog;
  if (id === 'zip' || id === 'bix') shopDialog(id, extra);
  else if (id === 'glorp' || id === 'pobble') buyerDialog(id, extra);
  else if (id === 'mossa') {
    say(extra || hint(), [
      { label: 'Any other tips?', fn: () => renderDialog(TIPS[(S.talked.mossa + R.t | 0) % TIPS.length]) },
      { label: 'What do the gadgets do?', fn: () => renderDialog('The disguise fools the Zap-bots. Hover boots make you fast. Cloak fur makes you see-through for a moment. And a jet pack carries you over the goo river. Zip sells them all.') },
    ]);
  } else if (id === 'nimbo') nimboDialog(extra);
  else if (id === 'sprocket') sprocketDialog(extra);
  else if (id === 'bramble') brambleDialog(extra);
  else if (id === 'bumble' || BIM[id]) bimbleDialog(id, extra);
  else if (id === 'tik') tikDialog(extra);
  else if (id === 'ship') shipDialog(extra);
  else if (id === 'trade') tradeDialog(extra);
}

// Zip and Bix sell gadgets
function shopDialog(id, extra) {
  const list = GADGETS.filter(g => g.shop === id);
  const first = S.talked[id] === 1 && !list.some(g => S.owned[g.id]);
  const hello = id === 'zip'
    ? (first ? 'Whoa, a bear! From space! I\'m Zip. I build gadgets out of crashed-ship bits. You bring star-bits, I make you sneakier. Deal?'
      : `Fresh gadgets, still warm! You have ${S.coins} star-bits.`)
    : (first ? 'Bzzt! A bear on Frozzle! I\'m Bix. Boss Blorb\'s guards are the toughest in the galaxy, so you\'ll want my gizmos. They\'re not cheap, though!'
      : `Frosty gizmos, fresh off the bench! You have ${S.coins} star-bits.`);
  say(extra || hello, list.map(g => ({
    label: g.name + (g.key && !matchMedia('(pointer:coarse)').matches ? `  (press ${g.key})` : ''), sub: g.about, buy: !S.owned[g.id] && S.coins >= g.cost,
    price: S.owned[g.id] ? 'Owned' : g.cost + ' bits', off: S.owned[g.id],
    fn: () => buy(g),
  })));
}
function buy(g) {
  if (S.owned[g.id]) return;
  if (S.coins < g.cost) return renderDialog(`That one is ${g.cost} star-bits. You have ${S.coins}. Come back soon!`);
  S.coins -= g.cost; S.owned[g.id] = true; save();
  const how = {
    disguise: 'Press Q (or the Disguise button) to put it on.', cloak: 'Press Space (or the Cloak button) to vanish.',
    jet: 'Just walk into the goo river and you\'ll fly over it.', rod: 'Go to the dock on the lake and press E.',
    boots: 'Zoom zoom!', pouch: 'Room for 8 things now.', magnet: 'Snacks will jump to you from further away.',
    paws: 'Sneak, sneak, sneak!', decoy: 'Press F (or the Decoy button) to let it go.',
    taser: 'Sneak up behind a Zap-bot and press R (or the Taser button). Never from the front: it sees you coming!',
    shield: 'Walk into the lava river and the bubble keeps you cool.',
  }[g.id];
  renderDialog(`One ${g.name.toLowerCase()}, coming up! ${how}`);
}

// Glorp and Pobble buy whatever is in your pouch
function buyerDialog(id, extra) {
  const total = S.pouch.reduce((s, k) => s + ITEMS[k].value, 0);
  const zib = id === 'glorp', what = S.pouch.length ? ITEMS[S.pouch[0]].name.toLowerCase() : '';
  const text = zib
    ? (S.pouch.length ? `Ooh, is that ${what} I smell? I'll give you ${total} star-bits for the lot. Wobble wobble!`
      : 'Hello, fuzzy friend! Bring me picnic snacks, fish or sky crystals and I\'ll pay you in star-bits.')
    : (S.pouch.length ? `Brrr, is that ${what}? Yummy! I'll give you ${total} star-bits for the lot.`
      : 'Hello, fluffy friend! I\'m Pobble. I make cocoa for the whole camp, and I buy snacks, fish and ember stones. Bring me anything tasty!');
  const talk = zib ? [
    { label: 'What sells best?', fn: () => renderDialog('Fancy village snacks like comet cake pay the most, but the stall keepers watch closely. Sky crystals from the caves and moon rays (they only bite at night) are worth a lot too.') },
    { label: 'Tell me about the Comet Carp', fn: () => renderDialog('The Comet Carp lives in Glow Lake. It ate something shiny that fell from your ship! It only comes up at night, so fish from the dock after dark.') },
  ] : [
    { label: 'What sells best?', fn: () => renderDialog('Royal pudding from the Frost Market pays the most, and moon melons are good too. Ember stones from the Fire Fields sell well, if you can get across the lava.') },
    { label: 'Who is Boss Blorb?', fn: () => renderDialog('Boss Blorb is the grumpy boss of the fort up north. Blorb\'s guards smashed Nimbo\'s Star Lantern and hid the shards, and now every night is colder than the last. Brrr!') },
  ];
  say(extra || text, [
    { label: S.pouch.length ? `Sell everything (${S.pouch.length} things)` : 'Nothing to sell yet', price: total ? total + ' bits' : '', off: !S.pouch.length, buy: !!S.pouch.length, fn: sell },
    ...talk,
  ]);
}
function sell() {
  if (!S.pouch.length) return;
  const total = S.pouch.reduce((s, k) => s + ITEMS[k].value, 0);
  S.coins += total; S.pouch = []; tutEvent('sell'); save();
  renderDialog(`Mmm, thank you! Here are ${total} star-bits. You have ${S.coins} now.`);
}

// Tik stays at the crash site on Zibbo and fixes the ship
function tikDialog(extra) {
  const ks = partsOn(0);
  const found = ks.filter(k => S.parts[k] === 'found');
  const fixed = ks.filter(k => S.parts[k] === 'fixed');
  const list = ks.map(k => `${PARTS[k].name}: ${S.parts[k] === 'fixed' ? 'fixed' : S.parts[k] === 'found' ? 'in your paws' : 'missing'}`).join('. ');
  const opts = [];
  if (found.length) opts.push({ label: `Give Tik the ${found.map(k => PARTS[k].name).join(' and ')}`, buy: true, fn: install });
  say(extra || (S.shipFixed
    ? (S.seen2 ? 'Beep boop! The ship is running smoothly. I\'ll keep the crash site tidy while you fly around.'
      : 'Beep boop! The ship works! The radio hears a call for help from an icy planet called Frozzle. Climb into the ship whenever you\'re ready to fly there.')
    : `Beep! Repair report. ${list}. ${fixed.length + found.length < 3 ? 'Ask Mossa where to look.' : ''}`), opts);
}
// the fixed ship: fly to another planet. Klank's call for help only comes once the Star Lantern is lit,
// and Earth's once the Overbot is switched off
function shipDialog(extra) {
  const trips = [
    { label: 'Fly to Zibbo', sub: 'Visit Zip, Glorp, Mossa and Tik', buy: true, fn: () => travel(0) },
    { label: 'Fly to planet Frozzle', sub: S.seen2 ? 'Back to the icy planet' : 'Tougher guards and five lost lantern shards', buy: true, fn: () => travel(1) },
    S.won ? { label: 'Fly to planet Klank', sub: S.seen3 ? 'Back to the robot planet' : 'The robot planet, where Zap-bots are built. The hardest of all!', buy: true, fn: () => travel(2) }
      : { label: 'Planet Klank', sub: 'Light the Star Lantern on Frozzle first', off: true, fn: () => {} },
    { label: 'Fly to planet Bimble', sub: S.seen4 ? 'Back to the peaceful planet' : 'A peaceful planet with no Zap-bots, where friendly animals teach you tricks', buy: true, fn: () => travel(3) },
    klankDone() ? { label: 'Fly to planet Earth', sub: S.seen5 ? 'Back to the countryside' : 'A blue planet where runaway robots hide. Don\'t let the humans see you!', buy: true, fn: () => travel(4) }
      : { label: 'Planet Earth', sub: 'Switch off the Overbot on Klank first', off: true, fn: () => {} },
  ].filter((_, i) => i !== P.id);
  say(extra || 'The engine hums and the lights blink. Your ship is ready to fly. Where to?', trips);
}
function install() {
  const ks = partsOn(0);
  ks.forEach(k => { if (S.parts[k] === 'found') S.parts[k] = 'fixed'; });
  const left = ks.filter(k => S.parts[k] !== 'fixed').length;
  if (!left && !S.shipFixed) {
    S.shipFixed = true; save(); closeDialog();
    showCard('The ship is fixed!', 'Tik tightens the last bolt and the engine hums. Then the radio crackles: someone on the icy planet Frozzle needs help! Climb into your ship when you\'re ready to fly there. The guards on Frozzle are much tougher, so stock up on gadgets first.');
    return;
  }
  save();
  tikDialog('Whirr, clank, ding! Installed. ' + (left ? `Just ${left} more to go.` : ''));
}
function travel(to) {
  closeDialog();
  if (S.tut != null) tutEnd();
  enterPlanet(to);
  S.x = P.spawn.x; S.y = P.spawn.y;
  R.caughtFlash = 1.2;
  if (to === 1 && !S.seen2) {
    S.seen2 = true;
    showCard('Planet Frozzle', 'Brrr! You land your ship on an icy planet with a bubbling lava river. The Zap-bots here fly faster than you can walk, and the purple ones see right through your disguise. The aliens never sleep, and they see further too. Find Nimbo the cloud-whale in Glim Camp, just north of the ship.', 'Let\'s go');
  } else if (to === 2 && !S.seen3) {
    S.seen3 = true;
    showCard('Planet Klank', 'Clank, whirr, beep! You land on a planet of factories, where the Overbot builds every Zap-bot in the galaxy. ' +
      'This is the hardest planet of all. The bots here are faster still, and they HEAR you: walk near one and it turns to look, so sneak. ' +
      'Laser beams blink on and off, and security cameras see right through disguises. There\'s nothing to collect: your mission is to switch off the Overbot. ' +
      'Find Sprocket, a little runaway cleaning robot, just north of your ship.', 'Let\'s go');
  } else if (to === 3 && !S.seen4) {
    S.seen4 = true;
    showCard('Planet Bimble', 'Bzzz! You land in Bimble Meadow, a sunny picture-book world where you see everything from the side. There are no Zap-bots here, and no aliens: just friendly animals who love to teach. ' +
      `Run left and right, and ${touch() ? 'tap Jump' : 'press Space (or W)'} to jump. Five portals lead to five places, each with a friend who will teach you a trick and give you a challenge. ` +
      'Pass a challenge to win a badge. Bumble the bee is waiting for you, just to the right of your ship.', 'Let\'s go');
  } else if (to === 4 && !S.seen5) {
    S.seen5 = true;
    showCard('Planet Earth', 'You land in a quiet patch of countryside near a little village called Willowbrook. Humans live here, and they have never seen a bear from space. Don\'t let them spot you! ' +
      'When a human looks at you, a ? fills up over their head. If it turns into a !, they\'ve seen a bear, and you have to run back to your ship. ' +
      `Hide in bushes, cornfields and under willow trees (${touch() ? 'tap Sneak' : 'sneak with Shift'}), and watch out for the rebel robots who ran away from Klank: they hear your paws. Your alien disguise won\'t fool anyone here. ` +
      'Find Bramble the badger, just north of your ship.', 'Let\'s go');
  } else toast(['Whoosh! Back on cosy Zibbo.', 'Whoosh! Back on chilly Frozzle.', 'Whoosh! Back on clanky Klank. Sneak carefully!', 'Whoosh! Back on peaceful Bimble.', 'Whoosh! Back on Earth. Don\'t let the humans see you!'][to], 3);
  save();
}
// a big card over the game: the ship is fixed, a new planet, you won
function showCard(title, text, button = 'Keep exploring') {
  $('endTitle').textContent = title; $('endText').textContent = text; $('bStay').textContent = button;
  $('ending').hidden = false; R.playing = false;
  setTimeout(() => $('bStay').focus({ preventScroll: true }), 0);
}

// Nimbo: the Star Lantern and its five shards
function nimboDialog(extra) {
  const ks = partsOn(1);
  const found = ks.filter(k => S.parts[k] === 'found');
  const fixed = ks.filter(k => S.parts[k] === 'fixed');
  const opts = [];
  if (found.length) opts.push({ label: `Give Nimbo the ${found.map(k => PARTS[k].name).join(' and ')}`, buy: true, fn: giveShards });
  if (S.won && !S.stars[1]) opts.push({ label: 'Take Portal star 1', sub: 'A magical star made by the Star Lantern', buy: true, fn: takeStar });
  opts.push({ label: 'Any tips?', fn: () => renderDialog(TIPS2[(S.talked.nimbo + R.t | 0) % TIPS2.length]) });
  opts.push({ label: 'What happened to the lantern?', fn: () => renderDialog('The Star Lantern keeps Frozzle warm. Boss Blorb thought it was too bright for napping, so Blorb\'s guards smashed it and hid the five shards all over the planet. Every night since has been colder than the last.') });
  const first = S.talked.nimbo === 1 && !fixed.length;
  say(extra || (S.won ? nimboStarText()
    : first ? 'Oh! A bear! I\'m Nimbo. I look after the Star Lantern that keeps Frozzle warm, but it was smashed and its five shards were hidden all over the planet. Could you find them? ' + hint2()
    : `The Star Lantern has ${fixed.length} of 5 shards. ${hint2()}`), opts);
}
function giveShards() {
  const ks = partsOn(1);
  ks.forEach(k => { if (S.parts[k] === 'found') S.parts[k] = 'fixed'; });
  const left = ks.filter(k => S.parts[k] !== 'fixed').length;
  if (!left && !S.won) {
    S.won = true; save(); closeDialog();
    showCard('You won!', 'Nimbo clicks the last shard into place and the Star Lantern blazes. Warm light spreads across Frozzle, the frost melts off every roof, and even Boss Blorb comes out to warm up. Talk to Nimbo again: the lantern has made something magical for you. And listen: your ship\'s radio is crackling. Someone on the robot planet Klank needs help!');
    return;
  }
  save();
  nimboDialog(`Click! The shard glows inside the Star Lantern. ${left} more to go. ${hint2()}`);
}

function hint() {
  const o = S.owned, p = S.parts;
  if (S.klank.done && !(S.starway[2] && S.starway[2].done)) return 'You switched off the Overbot on Klank! Sprocket says the Overbot was hiding a Portal star. I wonder where its portal goes?';
  if (S.klank.done) return 'You switched off the Overbot on Klank and reached the Sky Forge! You\'re the sneakiest bear in the galaxy, little one.';
  if (S.won) return 'You lit the Star Lantern on Frozzle! Now there\'s a call for help from planet Klank, where the Zap-bots are built. It\'s the hardest planet of all: take every gadget you can get, especially hover boots.';
  if (S.shipFixed) return 'Your ship is fixed! Climb in and fly to the icy planet Frozzle, where someone needs help. Its guards are much tougher, so hover boots and cloak fur from Zip will help a lot.';
  if (partsOn(0).some(k => p[k] === 'found')) return 'You have a ship part! Take it to Tik at your ship, just over there.';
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
  'Once your ship is fixed, you can fly to planet Bimble to practise. There are no Zap-bots there, and the friendly animals teach you all sorts of tricks.',
  'A Zap-bot that loses you will look around for a moment and then float back to its route.',
  'Village stall snacks are worth the most, but stall keepers look around a lot.',
  'If a Zap-bot catches you, your pouch spills. Sell your snacks often!',
  'With the snack magnet you can grab snacks from much further away, out of the aliens\' sight.',
];

// Nimbo's advice on Frozzle: one shard at a time, easiest first
function hint2() {
  const o = S.owned, p = S.parts;
  if (S.won) return 'Frozzle is warm again, all thanks to you.';
  if (partsOn(1).some(k => p[k] === 'found')) return 'Is that a shard in your paws? Give it to me and I\'ll fit it into the lantern!';
  if (S.coins < 60 && !o.decoy) return 'You\'ll need star-bits for Bix\'s gizmos. The Icicle Camp, west of your ship, has snacks, but these aliens never sleep and see far. Sell to Pobble, right here in Glim Camp.';
  if (p.market === 'lost') return 'One shard sits in front of a stall in the middle of the Frost Market. Wait until the stall keeper looks away, then sneak in. If anyone sees you reach for it, it gets snatched back.';
  if (p.pocket === 'lost') return 'Captain Grumm, the big guard in the helmet, carries a shard. Grumm marches around the Frost Market and below the fort. Sneak up from behind and press E.';
  if (p.night === 'lost') return 'The Moon shard only shows up at night, in the middle of the Glowshroom Ring in the north-east. The night owls there stay awake, so watch where they look.';
  if (p.vault === 'lost') return 'Boss Blorb keeps a shard in the vault up north. Purple Zap-bots guard it, and they see right through disguises. Cloak fur from Zip, or a decoy balloon or bot taser from Bix, will help you slip in.';
  if (!o.shield) return 'The last shard is in the Fire Fields, across the lava river to the west. Only Bix\'s heat shield gets you across: 220 star-bits.';
  if (p.lava === 'lost') return 'Walk across the lava with your heat shield. The Fire shard is deep in the Fire Fields, and a purple Zap-bot guards it. Ember stones there sell for a lot.';
  return 'Keep looking, little bear!';
}
const TIPS2 = [
  'Purple Zap-bots see right through your disguise. The yellow ones are still fooled by it.',
  'Frozzle aliens never sleep, but at night they can\'t see as far.',
  'A decoy balloon makes every Zap-bot and alien nearby stare at it. Perfect for sneaking past!',
  'Zap-bots here fly faster than a walking bear. Hover boots, frost ferns or cloak fur will get you away.',
  'Frost ferns hide you just like glow-grass on Zibbo. Sneak inside one and nobody can see you.',
  'Quiet paws from Bix let you sneak almost as fast as you walk.',
  'Bix\'s bot taser freezes a Zap-bot for 5 seconds, but only if you sneak up behind it.',
];
