// Playing together through Firebase: you see the other bears on your planet, with their names,
// fur colours and quick-chat bubbles. Each player keeps their own progress, gadgets and guards;
// only where your bear is and how it looks is shared. The database rules are in database.rules.json.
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
  others: new Map(),      // player id -> { name, x, y, tx, ty, look, pose, say, sayUntil, heard }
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
  NET.unsub = D.onValue(D.ref(NET.db, `players/${P.id}`), s => netRead(s.val() || {}),
    e => { NET.status = 'error'; console.warn('Could not see the other bears.', e); });
}
function netLeave() {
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
    (p.boots ? 'b' : '') + (p.jet ? 'j' : '') + (p.flying ? 'f' : '') + (p.shielded ? 'h' : '') + (hidden() ? 'c' : '');
}
// send your bear about 6 times a second while it changes, and every 10 seconds to say you're still here
function netSend(force) {
  const D = NET.api;
  if (!D || !NET.me || !NET.connected) return;
  const x = Math.round(S.x), y = Math.round(S.y), look = lookOf(), key = [x, y, look, NET.sayAt, myName(), S.fur].join(',');
  const now = performance.now();
  if (!force && now - NET.lastSent < (key === NET.lastKey ? 10000 : 150)) return;
  NET.lastKey = key; NET.lastSent = now;
  D.set(NET.me, { name: myName(), x, y, look, say: NET.say, sayAt: NET.sayAt, t: D.serverTimestamp() })
    .catch(e => { NET.status = 'error'; console.warn('Could not send your bear online.', e); });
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
  if (R.playing) netSend(false);
  const k = 1 - Math.exp(-dt * 12);
  for (const [uid, o] of NET.others) {
    if (R.t - o.heard > 30) { NET.others.delete(uid); continue; }
    const d = dist(o.x, o.y, o.tx, o.ty);
    if (d > 400) { o.x = o.tx; o.y = o.ty; } else { o.x += (o.tx - o.x) * k; o.y += (o.ty - o.y) * k; }
    const L = o.look, has = f => L.slice(2).includes(f), moving = has('m') || d > 2;
    if (moving) o.walk += dt * (has('s') ? 6 : 11);
    o.pose = { dir: L[0] === 'l' ? -1 : 1, fur: +L[1] || 0, moving, walk: o.walk, sneak: has('s'), disguise: has('d'),
      boots: has('b'), jet: has('j'), flying: has('f'), shielded: has('h'), ghost: has('c') };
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

// ---- drawing ----
function netAddBears(add) {
  for (const o of NET.others.values()) if (o.pose) add(o.y, o.x, () => drawBear(ctx, o.x, o.y, { pose: o.pose, alpha: o.pose.ghost ? 0.35 : 1 }));
}
// names and chat bubbles over the bears, drawn after the night so you can read them
function netLabels() {
  if (!netOnline()) return;
  netLabel(S.x, S.y, myName(), true, R.t < NET.sayUntil ? NET.say : '');
  for (const o of NET.others.values()) netLabel(o.x, o.y, o.name, false, R.t < o.sayUntil ? o.say : '');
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
function netEdgeMarkers() {
  if (!netOnline()) return;
  const cx = cam.w / 2, cy = cam.h / 2, m = 34;
  for (const o of NET.others.values()) {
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
    b.addEventListener('click', () => { S.fur = i; [...box.children].forEach((c, j) => c.setAttribute('aria-pressed', String(j === i))); });
    box.append(b);
  });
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
