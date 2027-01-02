// ZURI CITY extras 54: opening scene (new game only). Morning at home: alarm, generator, a short talk, outfit and breakfast choice,
// walk out together, a neighbour says good morning, then free roam. Skip button. "Replay Intro" lives in the pause menu.
// It never changes the 37 missions. Continue / Load Game and city trips never play it.
(() => {
'use strict';
const { S, P, hyp } = Z; const T = THREE; const touch = Z.touch;
const KEY = 'zuri_intro_done', BX = 6000, Y0 = 0.2;
const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch { /* none */ } };
const $ = (s) => document.querySelector(s);
const SKIP = { skip: true };
let running = false, abort = false, pend = [], began = false, idleT = 0;

/* ---------- black veil (my own, so it never fights the house fade) ---------- */
const veil = document.createElement('div');
veil.style.cssText = 'position:fixed;inset:0;background:#000;z-index:80;opacity:0;pointer-events:none;transition:opacity .6s';
document.body.appendChild(veil);
const fade = (on, s = 0.6) => { veil.style.transition = 'opacity ' + s + 's'; veil.style.opacity = on ? '1' : '0'; return W(s * 1000 + 30); };
function W(ms) { return new Promise((res, rej) => { if (abort) return rej(SKIP); const p = { rej, t: setTimeout(() => { pend = pend.filter((x) => x !== p); res(); }, ms) }; pend.push(p); }); }
const chk = () => { if (abort) throw SKIP; };

/* ---------- sounds (alarm clock, generator, NEPA click) ---------- */
let gen = null, alarmIv = null;
function ctx() { const s = typeof SFX !== 'undefined' ? SFX : null; return s && s.ctx ? s : null; }
function alarmBeep() { const s = ctx(); if (!s) return; const c = s.ctx, t = c.currentTime; for (let k = 0; k < 4; k++) { const o = c.createOscillator(), g = c.createGain(); o.type = 'square'; o.frequency.value = 1900; g.gain.setValueAtTime(0.0001, t + k * 0.16); g.gain.linearRampToValueAtTime(0.09, t + k * 0.16 + 0.01); g.gain.setValueAtTime(0.0001, t + k * 0.16 + 0.09); o.connect(g); g.connect(s.out || c.destination); o.start(t + k * 0.16); o.stop(t + k * 0.16 + 0.11); } }
function alarmOn() { alarmOff(); alarmBeep(); alarmIv = setInterval(alarmBeep, 900); }
function alarmOff() { if (alarmIv) clearInterval(alarmIv); alarmIv = null; }
function genOn(vol = 0.16) {
  const s = ctx(); if (!s || gen) return; const c = s.ctx, g = c.createGain(); g.gain.value = 0.0001; g.connect(s.out || c.destination);
  const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 260; f.connect(g);
  const os = [46, 92, 138].map((fr, i) => { const o = c.createOscillator(); o.type = i ? 'square' : 'sawtooth'; o.frequency.value = fr; const og = c.createGain(); og.gain.value = i ? 0.25 : 0.6; o.connect(og); og.connect(f); o.start(); return o; });
  const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 11; lg.gain.value = 0.35; lfo.connect(lg); lg.connect(g.gain); lfo.start();
  g.gain.linearRampToValueAtTime(vol, c.currentTime + 1.2); gen = { g, os, lfo, c };
}
function genOff(s = 1.2) { if (!gen) return; const { g, os, lfo, c } = gen; gen = null; try { g.gain.cancelScheduledValues(c.currentTime); g.gain.setValueAtTime(g.gain.value, c.currentTime); g.gain.linearRampToValueAtTime(0.0001, c.currentTime + s); setTimeout(() => { try { os.forEach((o) => o.stop()); lfo.stop(); } catch { /* none */ } }, s * 1000 + 100); } catch { /* none */ } }
function click() { try { typeof SFX !== 'undefined' && SFX.click && SFX.click(); } catch { /* none */ } }

/* ---------- small helpers ---------- */
const partnerName = () => (Z.partner && Z.partner.nm) || (S.name === 'Lucia' ? 'Jason' : 'Lucia');
const myVoice = () => (S.gender === 'girl' ? 'girl' : 'boy');
const race = (p, ms) => Promise.race([Promise.resolve(p).catch(() => 0), new Promise((r) => setTimeout(r, ms))]);
async function say(voice, actor, label, text) { chk(); await W(120); try { await race(Z.say(voice, text, actor, label), 2500 + text.length * 70); } catch { /* none */ } chk(); await W(250); }
const face = (a, b) => { a.yaw = Math.atan2(b.x - a.x, b.z - a.z); a.sync(); };
function setMe(x, z, yaw) { P.x = x; P.z = z; P.y = Y0; if (yaw != null) P.yaw = yaw; const a = P.a; if (a) { a.x = x; a.z = z; a.y = P.y; if (yaw != null) a.yaw = yaw; if (a.g) { a.g.rotation.x = 0; a.g.rotation.z = 0; } a.sync(); } }
function walk(a, tx, tz, spd = 1.6, isMe = false) {
  a.__w = true; return new Promise((res, rej) => { const iv = setInterval(() => { if (abort) { clearInterval(iv); a.__w = false; return rej(SKIP); } const dx = tx - a.x, dz = tz - a.z, d = hyp(dx, dz), dt = 0.033; if (d < 0.12) { clearInterval(iv); a.__w = false; a.walkAnim(0, dt); return res(); } a.yaw = Math.atan2(dx, dz); a.x += dx / d * spd * dt; a.z += dz / d * spd * dt; if (isMe) { P.x = a.x; P.z = a.z; P.yaw = a.yaw; } a.sync(); a.walkAnim(spd, dt); }, 33); });
}
function cam(pos, at, k = 60) { const v = new T.Vector3(...pos), a = new T.Vector3(...at); if (k >= 40) { Z.camera.position.copy(v); Z.camera.lookAt(a); } Z.cam.fix = { pos: v, at: a, k }; }
function choose(title, opts) {
  return new Promise((res, rej) => {
    const el = document.createElement('div'); el.style.cssText = 'position:fixed;inset:0;z-index:95;display:grid;place-items:center;background:rgba(0,0,0,.55);font-family:system-ui,sans-serif';
    const box = document.createElement('div'); box.style.cssText = 'background:#0b0f18;border:1.5px solid #ffd400;border-radius:18px;padding:16px 16px 10px;color:#fff;width:min(420px,90vw);max-height:88vh;overflow:auto;text-align:center';
    box.innerHTML = '<div style="font:800 15px system-ui;color:#ffd400;letter-spacing:.06em;margin-bottom:10px">' + title + '</div>';
    opts.forEach((o, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'mbtn'; b.style.cssText = 'display:block;width:100%;margin:8px 0;padding:13px;border:0;border-radius:12px;background:#2a3246;color:#fff;font:700 16px system-ui;min-height:46px;text-align:left'; b.innerHTML = o.label + (o.sub ? '<small style="display:block;font:400 12px system-ui;opacity:.75;margin-top:2px">' + o.sub + '</small>' : ''); b.onclick = () => { click(); cleanup(); res(i); }; box.appendChild(b); });
    el.appendChild(box); document.body.appendChild(el);
    const iv = setInterval(() => { if (abort) { cleanup(); rej(SKIP); } }, 100); const cleanup = () => { clearInterval(iv); el.remove(); };
  });
}

/* ---------- the scene ---------- */
const ext = () => window.__extras21;
const homeDoor = () => Z.city.doors.find((d) => d.id === 'home');
function lights(on) { const E = ext(), H = E && E.H; if (!H) return; H.lightsOn = on; H.fanOn = on; try { for (const { l, b } of H.anim.lights) { l.intensity = on ? 0.9 : 0; b.material.color.setHex(on ? 0xfff1c9 : 0x2a2a2a); } } catch { /* none */ } }
function addFrontDoor() {
  const H = ext().H; const piv = new T.Group(); piv.position.set(BX - 1.4, Y0, 8);
  const m = new T.Mesh(new T.BoxGeometry(2.8, 2.6, 0.12), new T.MeshStandardMaterial({ color: 0x6b4a2b, roughness: 0.7 })); m.position.set(1.4, 1.3, 0); piv.add(m);
  const kn = new T.Mesh(new T.SphereGeometry(0.07, 10, 8), new T.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.8, roughness: 0.3 })); kn.position.set(2.5, 1.25, 0.1); piv.add(kn);
  H.g.add(piv);
  const day = new T.Mesh(new T.PlaneGeometry(6, 4), new T.MeshBasicMaterial({ color: 0xfff3cf, fog: false })); day.position.set(BX, Y0 + 1.6, 8.7); H.g.add(day); return piv;
}
function tint(e, shirt, pants) { try { const o = e.o || (e.o = {}); o.shirt = shirt; o.pants = pants; Z.reattach && Z.reattach(e); } catch { /* none */ } }
let nb = null, saved = null, idleIv = null, duoRef = null;
function cleanupActors() { if (idleIv) clearInterval(idleIv); idleIv = null; duoRef = null; if (nb) { try { Z.scene.remove(nb.g); } catch { /* none */ } nb = null; } }

async function scene(replay) {
  const E = ext(); const door = homeDoor(); const pn = partnerName(), female = pn === 'Lucia', pv = female ? 'girl' : 'boy';
  const hud = $('#hud'), tch = $('#touch'), fh = $('#followHint');
  saved = { hp: S.hp, hour: S.hour, money: S.money, x: P.x, z: P.z, yaw: P.yaw, hud: hud && hud.hidden, replay };
  const CP = window.__camp; window.__cutSkip = false;
  if (hud) hud.hidden = true; if (tch) tch.hidden = true; if (fh) fh.hidden = true;
  veil.style.transition = 'none'; veil.style.opacity = '1';
  const enterP = E.enter(door); S.mode = 'cut'; CP && CP.cutOn(); await enterP; Z.frozen = true; chk();
  if (!E.H || !E.duoFig) { abort = true; throw SKIP; }
  const H = E.H, duo = E.duoFig, me = P.a;
  S.hour = 6.4; S.hp = Math.min(S.hp || 100, 72); lights(false); try { H.tvOn = false; } catch { /* none */ }
  duo.place(BX - 8.0, -2.6, 0); duo.y = Y0; duo.sync(); duo.g.visible = true; duo.phase = duo.phase || 0;
  setMe(BX - 3.4, 4.2, Math.atan2(-2.6, -4.2));
  const dr = addFrontDoor(); duoRef = duo;
  idleIv = setInterval(() => { for (const a of [P.a, duoRef, nb]) { try { if (a && !a.__w) { a.walkAnim(0, 0.033); a.sync(); } } catch { /* none */ } } }, 33);
  // spots must not fire while the scene runs
  cam([BX + 2, 2.3, 7.4], [BX - 4, 1.2, 2.6]);
  // 1. alarm in the dark
  alarmOn(); await W(500); await fade(false, 1.2); await W(1400);
  // NEPA took light: generator starts, bulbs come on
  genOn(); await W(900); lights(true); click(); Z.toast('NEPA has taken light. The generator is on.', 'warn'); await W(900);
  cam([BX - 1.2, 2.0, 1.6], [BX - 6.6, 1.5, -0.2], 0.6); await W(600);
  try { if (!H.anim.doors[0].open) E.toggleDoor(H.anim.doors[0]); } catch { /* none */ }
  alarmOff(); await W(400);
  // 2. Lucia walks out of the bedroom
  const wk = walk(duo, BX - 5.2, 2.4, 1.5); cam([BX - 1.0, 1.9, 6.2], [BX - 4.8, 1.3, 1.6], 1.2); await wk; chk();
  face(duo, me); face(me, duo);
  cam([BX - 1.4, 1.7, 4.8], [BX - 4.3, 1.55, 3.3], 2.0);
  await say(pv, duo, pn, 'Good morning, ' + S.name + '. That alarm will wake the whole street!');
  await say(myVoice(), me, S.name, 'And the generator is louder than the alarm. NEPA took light again.');
  await say(pv, duo, pn, 'Today is the 28th. Rent is due on Friday and the landlord called me again yesterday.');
  await say(myVoice(), me, S.name, 'I know. We have only $' + (saved.money || 100) + ' in the house. I will find a way.');
  await say(pv, duo, pn, 'Chidi said he has something that can help. Today we go to his house, then the bank.');
  await say(myVoice(), me, S.name, 'Okay. Let me find something small to eat first.');
  await say(pv, duo, pn, 'Get dressed, we are late.');
  // 3. fade, outfit
  await fade(true, 0.7); chk();
  const OUT = [
    { label: 'Blue shirt, black trousers', sub: 'Clean and simple', s: 0x2f6fd8, p: 0x20242c, ls: 0xc9486b, lp: 0x2b3a5c },
    { label: 'Yellow shirt, blue jeans', sub: 'Bright for the morning', s: 0xf2c14e, p: 0x2b3a5c, ls: 0x2a9d8f, lp: 0x20242c },
    { label: 'Green polo, brown trousers', sub: 'Calm and neat', s: 0x2a9d8f, p: 0x6b4a2b, ls: 0xff7a1a, lp: 0x1f5f3a }
  ];
  const oi = await choose('Choose your outfit for today', OUT.map((o) => ({ label: o.label, sub: o.sub })));
  tint(me, OUT[oi].s, OUT[oi].p); tint(duo, OUT[oi].ls, OUT[oi].lp); await W(500);
  // 4. breakfast
  setMe(BX - 7.0, 5.0, Math.PI / 2); duo.place(BX - 9.2, 5.4, -Math.PI / 2); duo.sync();
  cam([BX - 4.6, 2.2, 7.3], [BX - 8.1, 1.2, 5.3]); await fade(false, 0.7);
  const BR = [
    { label: 'Akara and pap', sub: 'Light and filling. Health +10', hp: 10, msg: 'You eat akara and pap. It is warm and good.' },
    { label: 'Bread, egg and tea', sub: 'Quick and strong. Health +12', hp: 12, msg: 'Bread, egg and hot tea. Good start.' },
    { label: 'Only water and fruit', sub: 'Very light. Health +5', hp: 5, msg: 'You take water and a banana. Small but fine.' },
    { label: 'Skip breakfast', sub: 'No health, but no time lost', hp: 0, msg: 'You skip breakfast. Your stomach complains a little.' }
  ];
  const bi = await choose('Small breakfast (for your health)', BR.map((b) => ({ label: b.label, sub: b.sub })));
  try { typeof SFX !== 'undefined' && SFX.plate && SFX.plate(); } catch { /* none */ }
  if (BR[bi].hp) { S.hp = Math.min(100, (S.hp || 0) + BR[bi].hp); saved.hpUp = true; }
  Z.toast(BR[bi].msg + (BR[bi].hp ? ' Health +' + BR[bi].hp : ''), 'good'); await W(2600);
  await say(pv, duo, pn, bi === 3 ? 'You did not eat? Fine. Let us go before the traffic starts.' : 'Done? Good. Let us go before the traffic starts.');
  // 5. walk to the door together
  const w1 = walk(duo, BX - 0.9, 6.0, 1.7), w2 = walk(me, BX + 0.7, 5.6, 1.6, true); cam([BX - 4.5, 2.1, 2.4], [BX - 2.5, 1.3, 6.4], 1.0);
  await Promise.all([w1, w2]); chk(); face(duo, { x: BX, z: 8 }); face(me, { x: BX, z: 8 });
  await W(300); cam([BX + 1.2, 1.7, 3.6], [BX - 0.2, 1.4, 7.8], 1.5);
  // the hand opens the door
  try { typeof SFX !== 'undefined' && SFX.door && SFX.door(); } catch { /* none */ }
  await new Promise((res, rej) => { let t = 0; const iv = setInterval(() => { if (abort) { clearInterval(iv); return rej(SKIP); } t += 0.033; const k = Math.min(1, t / 1.3); dr.rotation.y = -1.45 * (1 - Math.pow(1 - k, 2)); if (k >= 1) { clearInterval(iv); res(); } }, 33); });
  await W(500);
  // 6. outside
  await fade(true, 0.6); chk(); genOff(1.0); alarmOff();
  await E.leave(); Z.frozen = true; chk();
  S.hour = 7.6; setMe(door.x, door.z + 2.7, Math.PI);
  const pr = Z.partner; if (pr) { pr.x = door.x - 1.5; pr.z = door.z + 3.0; pr.yaw = Math.PI; try { pr.g.visible = true; pr.sync(); } catch { /* none */ } }
  try { nb = Z.person({ female: true, skin: 0x6b4226, shirt: 0xe8a33d, pants: 0x3a2a5a, hair: 0x15110f, scale: 1 }); nb.nm = 'Mama Ngozi'; nb.place(door.x + 9, door.z + 5.4, -Math.PI / 2); nb.y = 0.035; nb.sync(); nb.g.visible = true; } catch { nb = null; }
  cam([door.x + 1.0, 1.6, door.z + 9.0], [door.x + 0.2, 1.4, door.z + 3.2]);
  await fade(false, 0.8);
  if (nb) { await walk(nb, door.x + 3.4, door.z + 5.0, 1.7); face(nb, me); face(me, nb); }
  await say('girl', nb, 'Mama Ngozi', 'Good morning o! ' + S.name + ' and ' + pn + ', una don wake. How the night?');
  await say(myVoice(), me, S.name, 'Good morning, Mama. The generator did not let us sleep.');
  await say('girl', nb, 'Mama Ngozi', 'Ah, na so. God go help us. Go well, make the day be good!');
  // 7. wrap up
  await fade(true, 0.6); chk();
}

async function run(replay) {
  if (running) return; if (S.mode !== 'play' || Z.frozen || S.interior || S.inCar) return; running = true; abort = false;
  try { await scene(replay); } catch (e) { if (e !== SKIP) { try { console.error(e); } catch { /* none */ } } }
  await finish(abort);
}
async function finish(skipped) {
  const CP = window.__camp, E = ext(); abort = true; pend.forEach((p) => clearTimeout(p.t)); pend = []; alarmOff(); genOff(0.6); cleanupActors();
  const cb = $('#cutBarChoose'); cb && cb.remove(); document.querySelectorAll('div').forEach((d) => { if (d.style.zIndex === '95' && d.style.position === 'fixed') d.remove(); });
  try { if (window.VOICE && VOICE.stop) VOICE.stop(); const sub = $('#sub'); sub && sub.classList.remove('on'); } catch { /* none */ }
  veil.style.transition = 'none'; veil.style.opacity = '1';
  try { if (S.interior === 'home' && E) { await E.leave(); } } catch { /* none */ }
  const door = homeDoor(); const s = saved || {};
  if (s.replay && s.x != null) { try { Z.teleport(s.x, s.z, s.yaw); P.y = Z.groundY(); } catch { /* none */ } } else { setMe(door.x, door.z + 2.7, Math.PI); try { Z.teleport(door.x, door.z + 2.7, Math.PI); } catch { /* none */ } P.y = Z.groundY(); }
  try { const pr = Z.partner; if (pr) { pr.x = P.x - 1.5; pr.z = P.z + 0.6; pr.sync(); pr.g.visible = true; } } catch { /* none */ }
  if (skipped && s.hp != null && !s.replay) S.hp = s.hp; // skipping gives no breakfast bonus and no tired start
  else if (!skipped && s.hp != null && !s.hpUp) S.hp = Math.min(S.hp, s.hp);
  S.hour = s.replay ? s.hour : 8.0;
  Z.cam.fix = null; Z.cam.yaw = Math.PI; Z.cam.pitch = 0.3; Z.frozen = false; S.mode = 'play'; CP && CP.cutOff(); Z.frozen = false;
  const hud = $('#hud'), tch = $('#touch'); if (hud) hud.hidden = false; if (touch && tch) tch.hidden = false; const fh = $('#followHint'); if (fh && !s.replay) fh.hidden = false;
  lsSet(KEY, '1'); running = false; saved = null; window.__cutSkip = false;
  await new Promise((r) => setTimeout(r, 120)); veil.style.transition = 'opacity .8s'; veil.style.opacity = '0';
  if (held) { const h = held; held = null; setTimeout(() => { try { Z.say.apply(Z, h); } catch { /* none */ } }, 1500); }
  Z.toast(skipped ? 'Intro skipped.' : (s.replay ? 'Intro finished.' : 'Free roam. Follow the yellow line to Chidi\u2019s house.'), 'good');
  try { const Z2 = window.__zuri; if (!s.replay && Z2 && Z2.setMission) Z2.setMission('friend'); } catch { /* none */ }
}

/* skip button/keys poll */
setInterval(() => { if (running && window.__cutSkip && !abort) { abort = true; pend.forEach((p) => { clearTimeout(p.t); p.rej(SKIP); }); pend = []; } }, 100);

/* ---------- start on a brand-new game only ---------- */
// Chidi's phone call ("come to my house") must wait until the scene is over
const sayOld = Z.say; let held = null;
Z.say = function (v, t, a, n) { if (running && v === 'friend') { held = arguments; return Promise.resolve(); } return sayOld.apply(this, arguments); };
const prevU = Z.update;
Z.update = (dt) => {
  prevU && prevU(dt);
  try {
    if (S.mode !== 'play' || began) return;
    if (!Z.city || !window.__extras21 || window.__zuriCont || window.__zuriTrip || lsGet(KEY) || !window.__camp) { if (S.mode === 'play' && (window.__zuriCont || window.__zuriTrip || lsGet(KEY))) began = true; return; }
    idleT += dt; if (idleT < 0.15) return; began = true;
    run(false);
  } catch { /* keep playing */ }
};

/* ---------- Replay Intro (pause menu) ---------- */
window.__menuAdd = window.__menuAdd || [];
window.__menuAdd.push((el, draw, btn) => {
  const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Replay Intro'; b.style.cssText = btn + 'background:#2a3246';
  b.onclick = () => {
    const close = el.querySelector('#pr'); close && close.click();
    setTimeout(() => {
      if (running) return; if (S.mode !== 'play' || S.interior || Z.frozen) return Z.toast('Go outside and stop first, then replay the intro.', 'warn');
      if (S.wanted > 0) return Z.toast('Police are looking for you. Try again later.', 'warn');
      if (S.inCar) Z.exitCar();
      began = true; run(true);
    }, 350);
  };
  el.appendChild(b);
});
window.__intro54 = { run: () => { began = true; return run(true); }, skip: () => { window.__cutSkip = true; }, get active() { return running; }, KEY };
})();
