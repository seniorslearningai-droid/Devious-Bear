// Keyboard and touch controls.
const keys = {};
const joy = { x: 0, y: 0, id: null };

addEventListener('keydown', e => {
  if (e.target.closest && e.target.closest('button') && (e.key === ' ' || e.key === 'Enter')) return;
  if (e.target.matches && e.target.matches('input')) return;   // typing your name
  const k = e.key.toLowerCase();
  keys[k] = true;
  if (!R.playing) return;
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (e.repeat) return;
  if (R.chatOpen) {
    if (/^[1-9]$/.test(k)) return sayChat(+k - 1);
    if (k === 'escape' || k === 't') return chatMenu(false);
  }
  if ((k === 'y' || k === 'n') && tradeShown()) return k === 'y' ? tradeAccept() : tradeDecline();
  if (R.dialog) {
    if (k === 'escape' || k === 'e') closeDialog();
    else if (/^[1-9]$/.test(k)) { const b = $('dlgOpts').children[+k - 1]; if (b && !b.disabled) b.click(); }
    return;
  }
  if (k === 'e' || k === 'enter') act();
  if (k === 'q') toggleDisguise();
  if (k === ' ') useCloak();
  if (k === 'f') useDecoy();
  if (k === 't') chatMenu();
});
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

function inputDir() {
  let x = 0, y = 0;
  if (keys.a || keys.arrowleft) x--;
  if (keys.d || keys.arrowright) x++;
  if (keys.w || keys.arrowup) y--;
  if (keys.s || keys.arrowdown) y++;
  if (joy.id !== null) { x = joy.x; y = joy.y; }
  const l = Math.hypot(x, y);
  return l > 1 ? { x: x / l, y: y / l } : { x, y };
}

// on-screen joystick
{
  const stick = $('stick'), knob = $('knob');
  const move = e => {
    const r = stick.getBoundingClientRect();
    let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    const max = r.width / 2, l = Math.hypot(dx, dy);
    if (l > max) { dx *= max / l; dy *= max / l; }
    joy.x = Math.abs(dx) > 8 ? dx / max : 0; joy.y = Math.abs(dy) > 8 ? dy / max : 0;
    knob.style.transform = `translate(${dx}px,${dy}px)`;
  };
  stick.addEventListener('pointerdown', e => { joy.id = e.pointerId; try { stick.setPointerCapture(e.pointerId); } catch (err) {} move(e); });
  stick.addEventListener('pointermove', e => { if (e.pointerId === joy.id) move(e); });
  const end = e => { if (e.pointerId !== joy.id) return; joy.id = null; joy.x = joy.y = 0; knob.style.transform = ''; };
  stick.addEventListener('pointerup', end); stick.addEventListener('pointercancel', end);

  $('tAct').addEventListener('click', () => R.dialog ? closeDialog() : act());
  $('tSneak').addEventListener('click', () => { R.sneakToggle = !R.sneakToggle; $('tSneak').classList.toggle('on', R.sneakToggle); });
  $('tDis').addEventListener('click', toggleDisguise);
  $('tCloak').addEventListener('click', useCloak);
  $('tDecoy').addEventListener('click', useDecoy);
  $('tChat').addEventListener('click', () => chatMenu());
}

function toggleDisguise() {
  if (!S.owned.disguise) return toast('Zip sells an alien disguise in Friend Hollow.');
  if (R.t < R.disguiseBlownUntil) return toast('Your disguise is still crooked. Give it a moment.');
  R.disguise = !R.disguise;
  toast(R.disguise ? 'Disguise on. You look just like a local!' : 'Disguise off.');
}
function useCloak() {
  if (!S.owned.cloak) return toast('Zip sells cloak fur once you have 120 star-bits.');
  if (R.t < R.cloakReady) return toast('Cloak fur is recharging.');
  R.cloakUntil = R.t + 6; R.cloakReady = R.t + 18;
  R.bots.forEach(b => { if (b.mode === 'chase') { b.mode = 'search'; b.wait = 2; } });
  toast('Cloaked! Nobody can see you for 6 seconds.');
}
// a bear-shaped balloon: Zap-bots and aliens nearby stare at it instead of you
function useDecoy() {
  if (!S.owned.decoy) return toast('Bix on planet Frozzle sells decoy balloons.');
  if (R.t < R.decoyReady) return toast('The decoy balloon is still filling up.');
  const D = R.decoy = { x: clamp(S.x + R.dir * 40, 40, W - 40), y: S.y + 6, until: R.t + 7 };
  R.decoyReady = R.t + 25;
  for (const b of R.bots) if (dist(b.x, b.y, D.x, D.y) < 450) b.mode = 'decoy';
  toast('Pop! A bear balloon. Everyone nearby stares at it. Sneak away!', 2.5);
}
