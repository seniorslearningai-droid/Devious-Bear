// Playing together through Firebase: you see the other bears on your planet, with their names,
// fur colours and quick-chat bubbles, and you can trade snacks. Everyone on a planet shares one
// world: the same Zap-bots and aliens, and a snack one bear grabs is gone for everybody. Everyone
// online shares one clock too, so day and night come at the same time for all. Star-bits, gadgets
// and ship parts stay each player's own. The database rules are in database.rules.json.
const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyAx7mSUNxBn97bIktN8NZ8gremJ1POmgZE',
  authDomain: 'devious-bear.firebaseapp.com',
  databaseURL: 'https://devious-bear-default-rtdb.firebaseio.com',
  projectId: 'devious-bear',
  storageBucket: 'devious-bear.firebasestorage.app',
  messagingSenderId: '50253622525',
  appId: '1:50253622525:web:7ba66e75dd5cde9e16e294',
};
const FB_SDK = 'https://www.gstatic.com/firebasejs/12.19.0/';
// chat is only these phrases, so nobody can type anything unkind
const CHAT = ['Hi!', 'Over here!', 'Follow me!', 'Watch out!', 'Help!', 'Nice one!', 'Let\'s go!', 'Bye!'];

const NET = {
  status: 'off',          // off, connecting, on or error
  api: null, db: null, uid: null, me: null, unsub: null, connected: false, planet: -1,
  offset: 0,              // how far this computer's clock is from Firebase's
  lastSent: 0, lastKey: '', say: '', sayAt: 0, sayUntil: 0,
  others: new Map(),      // player id -> { name, x, y, tx, ty, look, pose, pouch, say, sayUntil, heard }
  incoming: new Map(),    // trade offers other bears sent you: player id -> { from, id, name, give, want, t }
  tradeOn: false,         // the database lets us trade (false with the first, older rules)
  oldRules: false,        // the database has the first rules: share only your bear, nothing newer
  busy: false, cancelling: false, tradeKey: '',
  // the shared world (see "one shared world" below)
  worldOn: false, hosting: false, simAt: 0, simFrom: '', simSent: 0, worldUnsubs: [], joinedAt: 0, lastTick: 0,
  slots: new Map(), zappedAt: new Map(), alarmSeen: new Map(), lastZap: 0,
};
const netNow = () => Date.now() + NET.offset;
const netOnline = () => S.online && NET.status === 'on' && NET.connected;
const myName = () => (S.name || '').trim() || 'Bear';

async function netStart() {
  if (!S.online) return;
  if (NET.api) { NET.api.goOnline(NET.db); return; }   // set up before: just reconnect
  if (NET.status === 'connecting') return;
  NET.status = 'connecting';
  try {
    const [A, U, D] = await Promise.all(['app', 'auth', 'database'].map(m => import(FB_SDK + `firebase-${m}.js`)));
    const app = A.initializeApp(FIREBASE_CONFIG);
    // every browser tab plays as its own anonymous bear
    const auth = U.initializeAuth(app, { persistence: U.browserSessionPersistence });
    NET.uid = (await U.signInAnonymously(auth)).user.uid;
    NET.db = D.getDatabase(app); NET.api = D;
    D.onValue(D.ref(NET.db, '.info/serverTimeOffset'), s => { NET.offset = s.val() || 0; });
    tradeListen();
    D.onValue(D.ref(NET.db, '.info/connected'), s => {
      NET.connected = !!s.val();
      if (NET.connected && S.online) { NET.planet = -1; netJoin(); }
    });
    NET.status = 'on';
    if (!S.online) netStop();
  } catch (e) {
    NET.status = 'error';
    console.warn('Online play is not available right now.', e);
  }
}
// show up on the current planet and watch who else is there (called again after flying)
function netJoin() {
  const D = NET.api;
  if (!D || !NET.connected || !S.online || NET.planet === P.id) return;
  netLeave();
  NET.planet = P.id;
  NET.me = D.ref(NET.db, `players/${P.id}/${NET.uid}`);
  D.onDisconnect(NET.me).remove();          // Firebase removes your bear if you close the game
  NET.lastKey = ''; netSend(true);
  worldJoin();
  NET.unsub = D.onValue(D.ref(NET.db, `players/${P.id}`), s => netRead(s.val() || {}),
    e => { NET.status = 'error'; console.warn('Could not see the other bears.', e); });
}
function netLeave() {
  worldLeave();
  if (NET.unsub) { NET.unsub(); NET.unsub = null; }
  if (NET.me) { NET.api.remove(NET.me).catch(() => {}); NET.me = null; }
  NET.others.clear(); NET.planet = -1;
}
function netStop() {
  if (!NET.api) return;
  netLeave();
  NET.api.goOffline(NET.db);
  NET.connected = false;
}

// what other players need to draw your bear: facing, fur and a letter for each thing that shows
function lookOf() {
  const p = myPose();
  return (p.dir < 0 ? 'l' : 'r') + p.fur + (p.moving ? 'm' : '') + (p.sneak ? 's' : '') + (p.disguise ? 'd' : '') +
    (p.boots ? 'b' : '') + (p.jet ? 'j' : '') + (p.flying ? 'f' : '') + (p.shielded ? 'h' : '') + (hidden() ? 'c' : '') +
    (COSTUMES.find(k => k.id === S.costume)?.flag || '') + (mechFixing() ? 'x' : '') +   // the costume you're wearing (x: mech suit repairing)
    (P.id === 2 && S.stars[2] === 'placed' ? 'p' : '') +      // p: your portal to the Sky Forge is open, so friends can use it
    (R.playing ? '' : 'z') + 'n' +   // z: on the title screen, so the bots leave you alone. n: shares the world
    (R.tase && R.t < R.tase.until ? 'T' + R.tase.i + '.' + R.tase.n : '') +   // T: you just tased bot i (n: when)
    (P.id === 3 ? ';' + BM_IDS.indexOf(B.room) : '');   // on Bimble: which room you're in
}
// send your bear about 6 times a second while it changes, and every 10 seconds to say you're still here
function netSend(force) {
  const D = NET.api;
  if (!D || !NET.me || !NET.connected) return;
  const x = Math.round(S.x), y = Math.round(S.y), look = lookOf(), pouch = S.pouch.join(',');
  const decoy = R.decoy ? Math.round(R.decoy.x) + ',' + Math.round(R.decoy.y) : '';
  const key = [x, y, look, NET.sayAt, myName(), pouch, decoy].join('|'), now = performance.now();
  if (!force && now - NET.lastSent < (key === NET.lastKey ? 10000 : 150)) return;
  NET.lastKey = key; NET.lastSent = now;
  const data = { name: myName(), x, y, look, say: NET.say, sayAt: NET.sayAt, t: D.serverTimestamp() };
  if (!NET.oldRules) {
    data.pouch = pouch;                // so other bears can see what you could trade
    if (decoy) data.decoy = decoy;     // so the Zap-bots stare at your balloon on every screen
  }
  D.set(NET.me, data).catch(e => {
    // the first database rules only know about bears: keep playing without the newer things
    if (e.code === 'PERMISSION_DENIED' && !NET.oldRules) { NET.oldRules = true; NET.lastKey = ''; return netSend(true); }
    NET.status = 'error'; console.warn('Could not send your bear online.', e);
  });
}
function netRead(all) {
  const now = netNow(), seen = new Set();
  for (const uid in all) {
    const d = all[uid];
    if (uid === NET.uid || !d || typeof d.x !== 'number' || typeof d.y !== 'number') continue;
    if (typeof d.t === 'number' && now - d.t > 30000) continue;   // left without saying goodbye
    seen.add(uid);
    let o = NET.others.get(uid);
    if (!o) NET.others.set(uid, o = { x: d.x, y: d.y, walk: 0, sayAt: 0, sayUntil: 0, heard: R.t });
    if (o.t !== d.t) o.heard = R.t;
    o.t = d.t; o.tx = d.x; o.ty = d.y;
    o.name = String(d.name || 'Bear').slice(0, 16);
    o.look = String(d.look || 'r0');
    const ts = /T(\d{1,2})\.(\d{1,5})/.exec(o.look);
    if (ts && ts[2] !== o.tase) { o.tase = ts[2]; if (NET.hosting) tasedBy(+ts[1], +ts[2]); }
    o.pouch = typeof d.pouch === 'string' ? d.pouch.split(',').filter(k => ITEMS[k]).slice(0, 8) : [];
    const dc = typeof d.decoy === 'string' ? d.decoy.split(',').map(Number) : [];
    o.decoy = dc.length === 2 && dc.every(Number.isFinite) ? { x: dc[0], y: dc[1] } : null;
    if (CHAT.includes(d.say) && d.sayAt !== o.sayAt) {
      o.sayAt = d.sayAt;
      const age = (now - d.sayAt) / 1000;
      if (age < 5) { o.say = d.say; o.sayUntil = R.t + 5 - Math.max(0, age); }
    }
  }
  for (const uid of [...NET.others.keys()]) if (!seen.has(uid)) NET.others.delete(uid);
}
// every frame: send your bear, and glide the other bears smoothly to where they are
function netTick(dt) {
  if (netOnline()) S.time = netNow() / 1000;   // one clock for everyone online, so day and night match
  netSend(false);   // while you're in the menu too, so the bots know to leave your bear alone
  simTick();
  tradeTick();
  const k = 1 - Math.exp(-dt * 12);
  for (const [uid, o] of NET.others) {
    if (R.t - o.heard > 30) { NET.others.delete(uid); continue; }
    const d = dist(o.x, o.y, o.tx, o.ty);
    if (d > 400) { o.x = o.tx; o.y = o.ty; } else { o.x += (o.tx - o.x) * k; o.y += (o.ty - o.y) * k; }
    const L = o.look, has = f => L.slice(2).includes(f), moving = has('m') || d > 2;
    if (moving) o.walk += dt * (has('s') ? 6 : 11);
    o.pose = { dir: L[0] === 'l' ? -1 : 1, fur: +L[1] || 0, moving, walk: o.walk, sneak: has('s'), disguise: has('d'),
      boots: has('b'), jet: has('j'), flying: has('f'), shielded: has('h'), ghost: has('c'),
      costume: (COSTUMES.find(k => has(k.flag)) || {}).id || '', mechHurt: has('x') };
  }
}

// ---- quick chat ----
function chatMenu(open = $('chat').hidden) {
  if (open && !netOnline()) return toast('Quick chat works when you play online.');
  $('chat').hidden = !open; R.chatOpen = open;
}
function sayChat(i) {
  if (!CHAT[i]) return;
  NET.say = CHAT[i]; NET.sayAt = netNow(); NET.sayUntil = R.t + 5;
  chatMenu(false); netSend(true);
}

// ---- one shared world ----
// Everyone on a planet sees the same Zap-bots, aliens and snacks. One player's game, the host, moves
// the bots and aliens and sends where they are a few times a second; everyone else's game just shows
// them. If the host stops sending (they left, went to the menu or switched tabs), another game takes
// over within 2 seconds. Taking a snack or a crystal tells everyone it's gone until it grows back.
// When a bot catches a bear, the host tells that bear's game to beam it home. Playing alone or
// offline, your own game does all of this, as before.
const SIM_STALE = 2000;   // ms without news from the host before another game takes over
const MODE_CODE = { patrol: 'p', chase: 'c', search: 's', return: 'r', decoy: 'd', stun: 'z' };
const MODE_NAME = { p: 'patrol', c: 'chase', s: 'search', r: 'return', d: 'decoy', z: 'stun' };
const shared = () => netOnline() && NET.worldOn;
const simHost = () => !shared() || NET.hosting;
const myId = () => NET.uid ? NET.uid.slice(0, 8) : 'me';   // the short name bots use for your bear
const worldRef = path => NET.api.ref(NET.db, `world/${P.id}/${path}`);

// the bears the bots can go after: yours, and everyone else's on this planet who is playing
function simBears() {
  const now = Date.now(), list = [], fresh = id => now - (NET.zappedAt.get(id) || 0) > 2500;   // just zapped: give them a moment
  // loud: walking, not sneaking (Klank's bots hear that)
  if (R.playing && fresh(myId())) list.push({ id: myId(), me: true, x: S.x, y: S.y, sneak: R.sneak, dis: disguised(), hid: hidden(), loud: R.moving && !R.sneak && !hidden() });
  if (shared()) for (const [uid, o] of NET.others) {
    const L = (o.look || '').slice(2), id = uid.slice(0, 8);
    if (!L.includes('n') || L.includes('z') || o.tx == null || !fresh(id)) continue;
    list.push({ id, uid, x: o.tx, y: o.ty, sneak: L.includes('s'), dis: L.includes('d'), hid: L.includes('c'), loud: L.includes('m') && !L.includes('s') && !L.includes('c') });
  }
  return list;
}
// every decoy balloon out on this planet, yours and other players'
function decoys() {
  const list = [];
  if (R.decoy) list.push({ key: myId() + '@' + Math.round(R.decoy.x) + ',' + Math.round(R.decoy.y), x: R.decoy.x, y: R.decoy.y });
  if (shared()) for (const [uid, o] of NET.others) if (o.decoy) list.push({ key: uid.slice(0, 8) + '@' + o.decoy.x + ',' + o.decoy.y, x: o.decoy.x, y: o.decoy.y });
  return list;
}

function worldJoin() {
  const D = NET.api;
  worldLeave();
  NET.simAt = 0; NET.simFrom = ''; NET.lastZap = netNow(); NET.alarmSeen.clear(); NET.joinedAt = Date.now();
  NET.slots = new Map();
  R.picnics.forEach(p => p.slots.forEach(s => NET.slots.set(s.key, s)));
  R.stalls.forEach(st => st.slots.forEach(s => NET.slots.set(s.key, s)));
  R.crystals.forEach(c => NET.slots.set(c.key, c));
  const on = (path, fn) => NET.worldUnsubs.push(D.onValue(worldRef(path), s => fn(s.val()),
    e => { NET.worldOn = false; console.warn('The shared world needs the newer database rules (database.rules.json).', e); }));
  on('snacks', v => { NET.worldOn = true; snacksRead(v || {}); });
  on('sim', simRead);
  on('alarms', v => alarmsRead(v || {}));
  on(`zaps/${NET.uid}`, zapRead);
}
function worldLeave() {
  NET.worldUnsubs.forEach(u => u()); NET.worldUnsubs = [];
  NET.hosting = false;
}

// snacks and crystals: the time each one grows back
function netTaken(spot, secs) {
  if (shared() && spot.key) NET.api.set(worldRef('snacks/' + spot.key), Math.round(netNow() + secs * 1000)).catch(() => {});
}
function snacksRead(all) {
  const now = netNow();
  for (const k in all) {
    const s = NET.slots.get(k);
    if (s && typeof all[k] === 'number' && all[k] > now) s.back = R.t + (all[k] - now) / 1000;
  }
}

// every frame: take over the bots if nobody is moving them, and send them out while you do
function simTick() {
  // the game stopped for a while (hidden tab, sleeping computer): someone else has the bots now
  const gap = Date.now() - NET.lastTick;
  NET.lastTick = Date.now();
  if (NET.hosting && gap > 1000) NET.hosting = false;
  if (!shared()) { NET.hosting = false; return; }
  const fresh = NET.simFrom && netNow() - NET.simAt < SIM_STALE;
  // just arrived: first listen for a host, so your fresh bots don't replace everyone else's
  const settled = Date.now() - NET.joinedAt > SIM_STALE;
  if (NET.hosting && !R.playing) NET.hosting = false;        // in the menu: let someone else take over
  else if (!NET.hosting && !fresh && settled && R.playing && !document.hidden) simTakeOver();
  if (NET.hosting) simSend();
}
function simTakeOver() {
  NET.hosting = true;
  // carry on from where the last host left everyone
  for (const o of [...R.bots, ...R.walkers]) {
    if (o.tx != null) { o.x = o.tx; o.y = o.ty; o.a = o.ta; }
    o.tx = null; o.leg = nearestLeg(o);
  }
  for (const b of R.bots) {
    b.lost = 0; b.lastX = b.x; b.lastY = b.y;
    if (b.mode === 'search' || b.mode === 'decoy') { b.mode = 'search'; b.wait = 1.5; }
  }
  for (const a of lookers()) { if (a.ta != null) a.a = a.ta; a.want = a.a; a.turn = 1 + Math.random() * 2; a.ta = null; }
}
const angle = a => Math.atan2(Math.sin(a), Math.cos(a)).toFixed(2);
function simSend() {
  const now = performance.now();
  if (now - NET.simSent < (NET.others.size ? 150 : 600)) return;   // nobody else here: just enough for someone arriving
  NET.simSent = now;
  const D = NET.api, r = Math.round;
  D.set(worldRef('sim'), {
    h: NET.uid, t: D.serverTimestamp(),
    b: R.bots.map(b => [r(b.x), r(b.y), angle(b.a), MODE_CODE[b.mode] || 'p', b.mode === 'chase' ? b.target : ''].join(',')).join(';'),
    w: R.walkers.map(w => [r(w.x), r(w.y), angle(w.a)].join(',')).join(';'),
    l: lookers().map(a => angle(a.a)).join(';'),
  }).catch(e => console.warn('Could not send the Zap-bots.', e));
}
function simRead(v) {
  if (!v || typeof v.h !== 'string' || v.h === NET.uid || typeof v.t !== 'number') return;
  if (netNow() - v.t > SIM_STALE) return;                     // left over from a game that has gone
  NET.simAt = v.t; NET.simFrom = v.h;                          // someone else is moving the bots right now
  if (NET.hosting) { if (v.h < NET.uid) NET.hosting = false; else return; }   // two hosts at once: the smaller id keeps it
  const rows = s => String(s || '').split(';').map(x => x.split(','));
  rows(v.b).forEach((p, i) => {
    const b = R.bots[i];
    if (!b || p.length < 4) return;
    const mode = MODE_NAME[p[3]] || 'patrol', target = p[4] || '';
    if (b.held > R.t && mode !== 'stun') return;   // you just tased it: wait for the host to hear about it
    b.tx = +p[0]; b.ty = +p[1]; b.ta = +p[2];
    if (mode === 'chase' && target === myId() && !(b.mode === 'chase' && b.target === target)) spotted();
    b.mode = mode; b.target = target;
  });
  rows(v.w).forEach((p, i) => { const w = R.walkers[i]; if (w && p.length >= 3) { w.tx = +p[0]; w.ty = +p[1]; w.ta = +p[2]; } });
  const ls = lookers();
  String(v.l || '').split(';').forEach((a, i) => { if (ls[i] && a !== '') ls[i].ta = +a; });
}
// not the host: glide the bots and aliens smoothly to where the host says they are
function glide(o, k) {
  if (o.tx == null || !Number.isFinite(o.tx)) return;
  if (dist(o.x, o.y, o.tx, o.ty) > 300) { o.x = o.tx; o.y = o.ty; }
  else { o.x += (o.tx - o.x) * k; o.y += (o.ty - o.y) * k; }
  if (Number.isFinite(o.ta)) o.a += Math.atan2(Math.sin(o.ta - o.a), Math.cos(o.ta - o.a)) * k;
}
function followBots(dt) { const k = 1 - Math.exp(-dt * 12); R.bots.forEach(b => glide(b, k)); }
function followAliens(dt) {
  const k = 1 - Math.exp(-dt * 8);
  R.walkers.forEach(w => glide(w, k));
  lookers().forEach(a => { if (Number.isFinite(a.ta)) a.a += Math.atan2(Math.sin(a.ta - a.a), Math.cos(a.ta - a.a)) * k; });
}

// an alien saw you: ask the host to send the bots near you
function netAlarm() {
  const D = NET.api;
  D.set(worldRef('alarms/' + NET.uid), { x: Math.round(S.x), y: Math.round(S.y), t: D.serverTimestamp() }).catch(() => {});
}
function alarmsRead(all) {
  for (const uid in all) {
    const a = all[uid];
    if (!a || typeof a.t !== 'number' || (NET.alarmSeen.get(uid) || 0) >= a.t) continue;
    NET.alarmSeen.set(uid, a.t);
    if (!NET.hosting || uid === NET.uid || netNow() - a.t > 3000) continue;
    for (const b of R.bots) if (b.mode !== 'stun' && !botOff(b) && dist(b.x, b.y, a.x, a.y) < 650) { b.mode = 'chase'; b.target = uid.slice(0, 8); b.lastX = a.x; b.lastY = a.y; b.lost = 0; }
  }
}
// you tased a bot: your bear's look says so for a few seconds, and the host freezes it
function netTase(i) {
  R.tase = { i, n: Math.floor(netNow() / 1000) % 100000, until: R.t + 3 };
  netSend(true);
}
function tasedBy(i, n) {
  const age = (Math.floor(netNow() / 1000) - n + 100000) % 100000, b = R.bots[i];
  if (!b || age > 4 || b.mode === 'stun') return;
  b.mode = 'stun'; b.stun = TASE_SECS - age; b.target = '';
}
// a bot caught another player's bear: tell their game
function netZap(uid) {
  if (uid) NET.api.set(worldRef('zaps/' + uid), Math.round(netNow())).catch(() => {});
}
function zapRead(v) {
  if (typeof v !== 'number' || v <= NET.lastZap) return;
  NET.lastZap = v;
  if (netNow() - v < 5000 && R.playing) caught();
}

// ---- trading snacks ----
// Walk up to another bear and press E. Pick something from your pouch, then pick what you'd like
// from theirs, or give it as a gift. Your snack is set aside (S.offer) until they answer. Whoever
// reaches the offer first wins: them saying yes or no, or you taking it back. So a snack can never
// be lost or copied.
const OFFER_SECS = 30;   // an offer nobody answers goes back to your pouch after this long
const tradeReady = () => netOnline() && NET.tradeOn;
const tradePath = (kind, to, from) => NET.api.ref(NET.db, `${kind}/${to}/${from}`);

function tradeListen() {
  const D = NET.api;
  D.onValue(D.ref(NET.db, `offers/${NET.uid}`), s => { NET.tradeOn = true; tradeIncoming(s.val() || {}); },
    () => { NET.tradeOn = false; console.warn('Trading needs the newer database rules (database.rules.json).'); });
  D.onValue(D.ref(NET.db, `answers/${NET.uid}`), s => tradeAnswers(s.val() || {}), () => {});
}
function tradeIncoming(all) {
  NET.incoming.clear();
  for (const from in all) {
    const o = all[from];
    if (!o || !ITEMS[o.give] || (o.want && !ITEMS[o.want])) continue;
    NET.incoming.set(from, { from, id: String(o.id), name: String(o.name || 'Bear').slice(0, 16), give: o.give, want: o.want || '', t: +o.t || 0 });
  }
  tradeUI(true);
}
// the offer to show you: the oldest one that hasn't run out
function tradeShown() {
  if (!tradeReady()) return null;
  let best = null;
  for (const o of NET.incoming.values()) if (netNow() - o.t < OFFER_SECS * 1000 && (!best || o.t < best.t)) best = o;
  return best;
}
// take an offer off the database before acting on it; false if someone else got there first
async function tradeClaim(ref, id) {
  let mine = false;
  const r = await NET.api.runTransaction(ref, cur => {
    mine = !!cur && cur.id === id;
    if (cur === null) return null;      // nothing here yet as far as we know: Firebase checks and asks again
    return mine ? null : undefined;
  }, { applyLocally: false });
  return r.committed && mine;
}

// your side: the trade box in the dialog
function tradeTargets(list) {
  if (!tradeReady()) return;
  for (const [uid, o] of NET.others) list.push({ x: o.x, y: o.y, r: 70, label: 'Trade with ' + o.name, go: () => openTrade(uid) });
}
function openTrade(uid) {
  const o = NET.others.get(uid);
  if (!o) return;
  R.trade = { uid, name: o.name, give: null };
  openDialog('trade');
}
function tradeFace(fc) {
  const o = NET.others.get(R.trade.uid), p = (o && o.pose) || {};
  fc.save(); fc.translate(44, 88); fc.scale(1.05, 1.05);
  drawBear(fc, 0, 0, { pose: { ...p, dir: 1, moving: false, flying: false, boots: false, shielded: false } });
  fc.restore();
}
function tradeDialog(extra) {
  const T = R.trade, o = NET.others.get(T.uid);
  if (!o || !tradeReady()) return say(`${T.name} isn't here any more.`, []);
  if (S.offer) return say(`You're still waiting for ${S.offer.toName} to answer your last offer.`,
    [{ label: 'Take that offer back', fn: () => { tradeCancel(); closeDialog(); } }]);
  if (!T.give) {
    if (!S.pouch.length) return say(extra || `Your pouch is empty. Grab a snack first, then you can trade with ${o.name}.`, []);
    return say(extra || `What will you give ${o.name}?`, tradeChoices(S.pouch, k => { T.give = k; renderDialog(); }));
  }
  const g = ITEMS[T.give];
  say(o.pouch.length ? `What would you like from ${o.name} for your ${g.name}?` : `${o.name}'s pouch is empty, but you can give your ${g.name} as a present.`, [
    ...tradeChoices(o.pouch, k => tradeSend(k)),
    { label: 'Nothing, it\'s a gift', sub: `${o.name} gets your ${g.name} for free`, fn: () => tradeSend('') },
    { label: 'Pick something else to give', fn: () => { T.give = null; renderDialog(); } },
  ]);
}
// one button per kind of snack, with what Glorp would pay for it so you can tell if a trade is fair
function tradeChoices(pouch, pick) {
  const counts = {};
  pouch.forEach(k => counts[k] = (counts[k] || 0) + 1);
  return Object.keys(counts).map(k => ({
    label: ITEMS[k].name, sub: counts[k] > 1 ? counts[k] + ' in the pouch' : '', price: ITEMS[k].value + ' bits', buy: true, fn: () => pick(k),
  }));
}
async function tradeSend(want) {
  const T = R.trade, o = NET.others.get(T.uid), i = S.pouch.indexOf(T.give);
  if (!o || i < 0 || S.offer || !tradeReady()) return renderDialog();
  S.pouch.splice(i, 1);
  const f = S.offer = { id: Math.random().toString(36).slice(2, 12), to: T.uid, toName: o.name, give: T.give, want, uid: NET.uid, at: Date.now() };
  save(); closeDialog(); tradeUI(true);
  const D = NET.api, ref = tradePath('offers', f.to, NET.uid);
  try {
    await D.set(ref, { id: f.id, name: myName(), give: f.give, want, t: D.serverTimestamp() });
    D.onDisconnect(ref).remove();     // if you leave, the offer goes with you
    toast(`Offer sent! Waiting for ${f.toName} to answer.`, 3);
  } catch (e) {
    console.warn('Could not send the offer.', e);
    tradeRefund('The offer didn\'t go through, so your snack went back into your pouch.');
  }
}
function tradeRefund(msg) {
  const f = S.offer;
  if (!f) return;
  S.offer = null; S.pouch.push(f.give); save();
  if (msg) toast(msg, 4);
  tradeUI(true);
}
async function tradeCancel(quiet) {
  const f = S.offer;
  if (!f || NET.cancelling) return;
  if (!netOnline()) return;
  if (NET.uid !== f.uid) return tradeRefund(quiet ? '' : `Your ${ITEMS[f.give].name} went back into your pouch.`);
  NET.cancelling = true;
  try {
    if (await tradeClaim(tradePath('offers', f.to, NET.uid), f.id)) {
      NET.api.onDisconnect(tradePath('offers', f.to, NET.uid)).cancel().catch(() => {});
      tradeRefund(quiet ? `${f.toName} didn't answer, so your ${ITEMS[f.give].name} went back into your pouch.` : `You took your ${ITEMS[f.give].name} back.`);
    } else if (S.offer === f) f.gone = f.gone || Date.now();   // they're answering right now
  } catch (e) { console.warn('Could not take the offer back yet.', e); }
  finally { NET.cancelling = false; }
}
// the other bear answered your offer
function tradeAnswers(all) {
  for (const from in all) {
    const a = all[from], f = S.offer;
    NET.api.remove(tradePath('answers', NET.uid, from)).catch(() => {});
    if (!a || !f || f.to !== from || a.id !== f.id) continue;
    S.offer = null;
    if (a.ok) {
      if (f.want) S.pouch.push(f.want);
      toast(f.want ? `Trade done! You got ${f.toName}'s ${ITEMS[f.want].name}.` : `${f.toName} took your ${ITEMS[f.give].name}. How kind!`, 4);
    } else {
      S.pouch.push(f.give);
      toast(`${f.toName} said no thanks, so your ${ITEMS[f.give].name} went back into your pouch.`, 4);
    }
    save(); tradeUI(true);
  }
}

// their side: answering an offer
async function tradeAccept(from) {
  const o = from ? NET.incoming.get(from) : tradeShown();
  if (!o || NET.busy || !tradeReady()) return;
  if (o.want && !S.pouch.includes(o.want)) return toast(`You don't have ${ITEMS[o.want].name} to give right now.`);
  if (!o.want && pouchFull()) return toast('Your pouch is full. Sell something to make room for the gift.');
  NET.busy = true;
  try {
    if (!await tradeClaim(tradePath('offers', NET.uid, o.from), o.id)) return toast('That offer has gone.');
    const i = o.want ? S.pouch.indexOf(o.want) : -1, ok = !o.want || i >= 0;   // a Zap-bot may have spilled it just now
    if (ok) { if (i >= 0) S.pouch.splice(i, 1); S.pouch.push(o.give); save(); }
    await tradeAnswer(o, ok);
    toast(!ok ? `You don't have ${ITEMS[o.want].name} any more, so the trade is off.`
      : o.want ? `Trade done! You got ${o.name}'s ${ITEMS[o.give].name}.` : `${o.name} gave you ${ITEMS[o.give].name}!`, 4);
  } catch (e) {
    console.warn('The trade did not work.', e); toast('The trade didn\'t work. Try again.');
  } finally { NET.busy = false; tradeUI(true); }
}
async function tradeDecline(from) {
  const o = from ? NET.incoming.get(from) : tradeShown();
  if (!o || NET.busy) return;
  NET.busy = true;
  try { if (await tradeClaim(tradePath('offers', NET.uid, o.from), o.id)) await tradeAnswer(o, false); }
  catch (e) { console.warn('Could not answer the offer.', e); }
  finally { NET.busy = false; tradeUI(true); }
}
function tradeAnswer(o, ok) {
  return NET.api.set(tradePath('answers', o.from, NET.uid), { id: o.id, ok, t: NET.api.serverTimestamp() });
}

// every frame: run out old offers, and keep the trade box up to date
function tradeTick() {
  const f = S.offer;
  if (f) {
    if (!S.online || NET.status === 'error') tradeRefund(`You're not online, so your ${ITEMS[f.give].name} went back into your pouch.`);
    else if (netOnline()) {
      if (f.gone) { if (Date.now() - f.gone > 15000) tradeRefund(`Your ${ITEMS[f.give].name} went back into your pouch.`); }
      else if (NET.uid !== f.uid || Date.now() - f.at > OFFER_SECS * 1000) tradeCancel(true);
    }
  }
  tradeUI();
}
function tradeUI(force) {
  const inc = tradeShown(), f = S.offer, box = $('trade'), keyed = !matchMedia('(pointer:coarse)').matches;
  const key = [R.playing, inc && inc.from + inc.id, f && f.id, S.pouch.join(), pouchFull(), NET.busy].join('|');
  if (!force && key === NET.tradeKey) return;
  NET.tradeKey = key;
  box.replaceChildren();
  box.hidden = !R.playing || !(inc || f);
  if (box.hidden) return;
  const node = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const btn = (text, k, fn, cls) => {
    const b = node('button', cls, text); b.type = 'button';
    if (k && keyed) b.append(node('kbd', '', k));
    b.addEventListener('click', fn); return b;
  };
  if (inc) {
    const g = ITEMS[inc.give], w = inc.want && ITEMS[inc.want], card = node('div', 'tcard'), row = node('div', 'trow');
    card.append(node('b', '', w ? `${inc.name} wants to trade` : `${inc.name} has a present for you`),
      node('p', '', w ? `Their ${g.name} (${g.value} bits) for your ${w.name} (${w.value} bits).` : `Their ${g.name} (${g.value} bits), for free!`));
    const lacks = w && !S.pouch.includes(inc.want), full = !w && pouchFull();
    if (lacks || full) card.append(node('small', '', lacks ? `You don't have ${w.name} right now.` : 'Your pouch is full. Sell something to make room.'));
    const yes = btn(w ? 'Trade' : 'Take it', 'Y', () => tradeAccept(inc.from));
    yes.disabled = lacks || full || NET.busy;
    row.append(yes, btn('No thanks', 'N', () => tradeDecline(inc.from), 'ghost'));
    card.append(row); box.append(card);
  }
  if (f) {
    const card = node('div', 'tcard out'), row = node('div', 'trow');
    card.append(node('b', '', `Waiting for ${f.toName}`),
      node('p', '', f.want ? `You offered your ${ITEMS[f.give].name} for their ${ITEMS[f.want].name}.` : `You offered your ${ITEMS[f.give].name} as a present.`));
    row.append(btn('Take it back', '', () => tradeCancel(), 'ghost'));
    card.append(row); box.append(card);
  }
}

// ---- drawing ----
function netAddBears(add) {
  for (const o of NET.others.values()) {
    if (o.pose) add(o.y, o.x, () => drawBear(ctx, o.x, o.y, { pose: o.pose, alpha: o.pose.ghost ? 0.35 : 1 }));
    if (o.decoy && shared()) { const D = { x: o.decoy.x, y: o.decoy.y, until: R.t + 5 }; add(D.y, D.x, () => drawDecoy(D)); }
  }
}
// names and chat bubbles over the bears, drawn after the night so you can read them
function netLabels(list = NET.others.values()) {
  if (!netOnline()) return;
  netLabel(S.x, S.y, myName(), true, R.t < NET.sayUntil ? NET.say : '');
  for (const o of list) netLabel(o.x, o.y, o.name, false, R.t < o.sayUntil ? o.say : '');
}
function netLabel(x, y, name, me, say) {
  if (!visible(x, y)) return;
  ctx.font = '800 13px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(15,59,58,.85)'; ctx.strokeText(name, x, y - 90);
  ctx.fillStyle = me ? '#d8f26a' : '#fff7ea'; ctx.fillText(name, x, y - 90);
  if (!say) return;
  ctx.font = '800 15px Nunito, sans-serif';
  const w = ctx.measureText(say).width + 24, by = y - 124;
  ctx.fillStyle = '#fff7ea'; rrect(ctx, x - w / 2, by - 18, w, 30, 12); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - 7, by + 11); ctx.lineTo(x, by + 20); ctx.lineTo(x + 7, by + 11); ctx.fill();
  ctx.fillStyle = '#123f3e'; ctx.fillText(say, x, by + 2);
}
// a small marker at the edge of the screen for each bear you can't see, pointing the way
function netEdgeMarkers(list = NET.others.values()) {
  if (!netOnline()) return;
  const cx = cam.w / 2, cy = cam.h / 2, m = 34;
  for (const o of list) {
    let sx = (o.x - cam.x) * cam.z, sy = (o.y - 40 - cam.y) * cam.z;
    if (sx > 0 && sx < cam.w && sy > 0 && sy < cam.h) continue;
    const ang = Math.atan2(sy - cy, sx - cx);
    const k = Math.min((cx - m) / Math.abs(Math.cos(ang) || 1e-6), (cy - m) / Math.abs(Math.sin(ang) || 1e-6));
    sx = cx + Math.cos(ang) * k; sy = cy + Math.sin(ang) * k;
    ctx.save(); ctx.translate(sx, sy);
    ctx.fillStyle = (FURS[o.pose && o.pose.fur] || FURS[0]).body; ctx.strokeStyle = '#fff7ea'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(0, 0, 11, 0, 7); ctx.fill(); ctx.stroke();
    ctx.rotate(ang); ctx.fillStyle = '#fff7ea'; ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(12, -7); ctx.lineTo(12, 7); ctx.fill();
    ctx.restore();
    const ty = sy > cy ? sy - 18 : sy + 28;
    ctx.font = '800 12px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
    const half = ctx.measureText(o.name).width / 2 + 4, tx = clamp(sx, half, cam.w - half);   // keep the name on screen
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(15,59,58,.9)'; ctx.strokeText(o.name, tx, ty);
    ctx.fillStyle = '#fff7ea'; ctx.fillText(o.name, tx, ty);
  }
}

// ---- the name, fur and online choices on the title card ----
function whoSetup() {
  $('iName').value = S.name || '';
  $('iOnline').checked = S.online !== false;
  const box = $('furs'); box.innerHTML = '';
  FURS.forEach((f, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'fur'; b.style.background = f.body; b.title = f.name;
    b.setAttribute('aria-label', f.name + ' fur'); b.setAttribute('aria-pressed', String((S.fur || 0) === i));
    b.addEventListener('click', () => { S.fur = i; [...box.children].forEach((c, j) => c.setAttribute('aria-pressed', String(j === i))); whoBear(); });
    box.append(b);
  });
  // costumes: the ones you've earned can be put on; the others say how to earn them
  const cbox = $('costumes'); cbox.innerHTML = '';
  [{ id: '', name: 'No costume' }, ...COSTUMES].forEach(k => {
    const b = document.createElement('button'), got = !k.id || S.costumes[k.id];
    b.type = 'button'; b.className = 'cos'; b.disabled = !got;
    b.textContent = k.name;
    if (!got) { const s = document.createElement('small'); s.textContent = 'Locked'; b.append(s); b.title = k.how; b.setAttribute('aria-label', k.name + ', locked. ' + k.how); }
    b.setAttribute('aria-pressed', String((S.costume || '') === k.id));
    b.addEventListener('click', () => { S.costume = k.id; [...cbox.children].forEach(c => c.setAttribute('aria-pressed', String(c === b))); whoBear(); cosInfo(); });
    cbox.append(b);
  });
  cosInfo();
  whoBear();
}
// under the costumes: what the one you're wearing does, then how to earn the ones you haven't got
function cosInfo() {
  const on = COSTUMES.find(k => k.id === S.costume), out = [];
  if (on && on.does) out.push(on.does + (mechOn() && S.mechHeal > 0 ? ` It's repairing now: ${mechClock()} to go.` : ''));
  out.push(...COSTUMES.filter(k => !S.costumes[k.id]).map(k => k.name + ': ' + k.how));
  $('cosHow').textContent = out.join(' ') || 'You have every costume!';
}
// your bear on the title card, so you can see the fur and costume you picked
function whoBear() {
  const c = $('whoBear').getContext('2d');
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 120, 120);
  c.save(); c.translate(56, 104); c.scale(1.35, 1.35);
  drawBear(c, 0, 0, { pose: { dir: 1, moving: false, walk: 0, sneak: false, disguise: false, fur: S.fur || 0, costume: S.costume || '',
    boots: false, jet: false, flying: false, shielded: false } });
  c.restore();
}
function whoRead() {
  S.name = $('iName').value.replace(/[^\p{L}\p{N} '-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16);
  S.online = $('iOnline').checked;
  save();
  if (S.online) netStart(); else netStop();
}
{
  const box = $('chatOpts');
  CHAT.forEach((text, i) => {
    const b = document.createElement('button'); b.type = 'button';
    const n = document.createElement('kbd'); n.textContent = i + 1;
    b.append(n, text);
    b.addEventListener('click', () => sayChat(i));
    box.append(b);
  });
}
