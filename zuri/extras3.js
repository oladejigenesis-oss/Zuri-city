// ZURI CITY extras 3: endless surprise missions (nobody can know the next one), rank and XP, silent car.
(() => {
'use strict';
const T = THREE, $ = (s) => document.querySelector(s), { S, P, hyp, clamp, pick, rnd } = Z, R = (a) => a[Math.floor(Math.random() * a.length)];
const prog = Z.prog = { n: 0, xp: 0, rank: 1 }; try { Object.assign(prog, JSON.parse(localStorage.getItem('zuri_prog') || '{}')); } catch { /* none */ }
const saveProg = () => { try { localStorage.setItem('zuri_prog', JSON.stringify(prog)); } catch { /* none */ } };
const need = (r) => 120 * r;

/* ------------------------------------------------ the car makes no noise except the engine starting */
for (const k of ['door', 'crash']) { const o = SFX[k].bind(SFX); SFX[k] = (...a) => { if (S.inCar) return; return o(...a); }; }

/* ------------------------------------------------ UI */
const css = document.createElement('style');
css.textContent = `
#genBar{position:fixed;top:calc(76px + env(safe-area-inset-top,0px));left:max(14px,env(safe-area-inset-left,0px));z-index:11;padding:8px 14px;border-radius:12px;background:#000b;border-left:4px solid #ffd400;color:#fff;font:600 13px Inter,sans-serif;max-width:min(270px,62vw);cursor:pointer}
#genBar b{color:#ffd400}#genBar small{display:block;color:#bbb;margin-top:2px}
#offer{position:fixed;left:50%;top:calc(14px + env(safe-area-inset-top,0px));transform:translateX(-50%);z-index:48;padding:12px 16px;border-radius:16px;background:#0b0f18f2;border:1px solid #ffd40088;color:#fff;font:600 14px Inter,sans-serif;display:flex;gap:12px;align-items:center;box-shadow:0 10px 40px #000a}
#offer b{color:#ffd400}#offer button{padding:8px 14px;border-radius:10px;border:0;font:700 13px Inter,sans-serif;cursor:pointer}#offer .a{background:#2f9a55;color:#fff}#offer .l{background:#333a49;color:#fff}
#gfail{position:fixed;inset:0;z-index:60;display:grid;place-items:center;text-align:center;background:radial-gradient(ellipse,#5a0000e0,#1a0000f5);color:#ff2a2a;font:900 clamp(38px,9vw,110px)/1 'Space Grotesk',Inter,sans-serif;letter-spacing:.06em}
#gfail p{font:600 18px Inter,sans-serif;color:#fff;margin:14px 0 22px;letter-spacing:0}#gfail button{margin:0 6px;padding:12px 26px;border-radius:12px;border:0;font:800 16px Inter,sans-serif;cursor:pointer}
`; document.head.appendChild(css);
const mk = (tag, id) => { const d = document.createElement(tag); d.id = id; d.hidden = true; document.body.appendChild(d); return d; };
const bar = mk('div', 'genBar'), offerEl = mk('div', 'offer'), gfail = mk('div', 'gfail');
const vit = $('#vitals'); if (vit) vit.insertAdjacentHTML('afterbegin', '<div id="rk" style="font:800 11px Inter,sans-serif;letter-spacing:.2em;color:#ffd400;text-align:right;margin-bottom:3px"></div><b style="height:4px;margin-bottom:6px"><i id="xpFill" style="background:#ffd400;width:0"></i></b>');
const showRank = () => { const rk = $('#rk'); if (rk) rk.textContent = 'RANK ' + prog.rank; const f = $('#xpFill'); if (f) f.style.width = clamp(prog.xp / need(prog.rank) * 100, 0, 100) + '%'; }; showRank();

/* ------------------------------------------------ content pools */
const CONTACTS = [{ n: 'Chidi', v: 'friend' }, { n: 'Mom', v: 'mom' }, { n: 'Ayo', v: 'npcm' }, { n: 'David (big brother)', v: 'david' }, { n: 'Unknown number', v: 'staff' }, { n: 'Boss Tunde', v: 'dad' }, { n: 'Sister Ngozi', v: 'npcf' }, { n: 'Nurse Bisi', v: 'nurse' }];
const INTRO = ['{n}, I get something for you. Come to {p}. No questions, abeg.', 'Listen, {n}. This one is urgent. Be at {p} now now.', 'Ah {n}! Wahala dey. Come to {p} quick quick.', 'My guy, I need you. {p}. Do not tell anybody.', '{n}, it is me. Meet me at {p}. Trust me on this one.'];
const NEXT = ['Good. Now keep moving.', 'Nice one. Do not slow down.', 'Ah, you are fast! Next thing coming.', 'Easy. Stay sharp, okay?', 'You are doing well, {n}. Do not relax yet.'];
const ADJ = ['Midnight', 'Silent', 'Crooked', 'Golden', 'Last', 'Borrowed', 'Hot', 'Broken', 'Lucky', 'Rainy', 'Double', 'Hidden', 'Sweet', 'Bitter', 'Quiet', 'Reckless'], NOUN = ['Favour', 'Package', 'Debt', 'Alibi', 'Runner', 'Ride', 'Promise', 'Shortcut', 'Secret', 'Handshake', 'Delivery', 'Wahala', 'Detour', 'Switch'];
const FIRST = ['goto', 'collect', 'drive', 'wait', 'stealth'], MID = ['drive', 'chase', 'race', 'lose', 'stealth', 'collect', 'wait', 'goto'], LAST = ['deliver', 'goto', 'lose', 'drive'], TWISTS = ['none', 'none', 'night', 'timed', 'setup', 'reroute', 'setup', 'reroute'];
const places = () => Z.city.doors.filter((d) => d.name);
const pt = (d) => ({ x: d.x, z: d.z + (d.face || 1) * 1.5, name: d.name });
const placeFrom = (from, lo = 90, hi = 330) => { const l = places().filter((d) => { const q = hyp(d.x - from.x, d.z - from.z); return q > lo && q < hi; }); return pt(R(l.length ? l : places())); };

/* ------------------------------------------------ build a random mission (millions of combinations) */
function build(contact) {
  const count = 2 + Math.floor(Math.random() * 3), kinds = [R(FIRST)]; for (let i = 1; i < count - 1; i++) { let k; do k = R(MID); while (k === 'lose' && kinds.includes('lose')); kinds.push(k); } kinds.push(R(LAST));
  let pos = { x: P.x, z: P.z }; const steps = []; let carried = false;
  for (const k of kinds) {
    const pl = placeFrom(pos), d = hyp(pl.x - pos.x, pl.z - pos.z), car = k === 'drive' || k === 'race', s = { kind: k, x: pl.x, z: pl.z, r: car ? 7 : 5, name: pl.name, car, limit: d / (car ? 8 : 4) + 45 };
    if (k === 'goto') s.text = 'Go to ' + pl.name; else if (k === 'collect') { s.text = 'Pick up the package at ' + pl.name; carried = true; } else if (k === 'deliver') s.text = (carried ? 'Deliver the package to ' : 'Make the drop at ') + pl.name; else if (k === 'drive') s.text = 'Get in a car and drive to ' + pl.name;
    else if (k === 'wait') s.text = 'Meet your contact at ' + pl.name; else if (k === 'stealth') s.text = 'Sneak to ' + pl.name + '. Walk, do not run!'; else if (k === 'chase') { s.text = 'Find the thief near ' + pl.name; s.r = 36; } else if (k === 'lose') { s.text = 'The police found you! Lose them!'; s.limit = 150; }
    else if (k === 'race') { const RX = Z.city.ROADS_X, RZ = Z.city.ROADS_Z, cps = []; let c = pos; for (let i = 0; i < 3; i++) { for (let q = 0; q < 25; q++) { const x = pick(RX), z = pick(RZ), dd = hyp(x - c.x, z - c.z); if (dd > 60 && dd < 200 && z < 215) { cps.push({ x, z }); c = { x, z }; break; } } } if (cps.length < 2) { s.kind = 'drive'; s.text = 'Drive to ' + pl.name; } else { s.cps = cps; s.i = 0; s.x = cps[0].x; s.z = cps[0].z; s.text = 'Race! Checkpoint 1 of ' + cps.length; s.limit = 35 + cps.reduce((a, q, i) => a + hyp(q.x - (i ? cps[i - 1].x : pos.x), q.z - (i ? cps[i - 1].z : pos.z)) / 12, 0); } }
    steps.push(s); pos = { x: s.x, z: s.z };
  }
  const twist = R(TWISTS), reward = Math.round((140 + 95 * steps.length + (twist === 'none' ? 0 : 80) + rnd(0, 120)) / 5) * 5;
  return { contact, steps, twist, reward, xp: 40 + 20 * steps.length, title: 'The ' + R(ADJ) + ' ' + R(NOUN), i: 0 };
}

/* ------------------------------------------------ running a mission */
let m = null, offerM = null, offerTimer = 0, offerT = 70, runner = null, spoke = 0, wpT = 0, lastLose = 0;
const say = (text, name) => Z.say(m ? m.contact.v : 'staff', text.replace('{n}', S.name), null, name || (m && m.contact.n));
function wp(s) { Z.setWaypoint(s.x, s.z, s.text); }
function enterStep() {
  const s = m.steps[m.i]; s.t = s.limit * (m.twist === 'timed' ? 0.75 : 1); s.phase = 0;
  if (s.kind === 'lose') { Z.wanted(3, 'mission'); S.wantedT = 20; SFX.siren(); Z.toast('The police are onto you!', 'warn'); const h = placeFrom({ x: P.x, z: P.z }, 120, 300); s.x = h.x; s.z = h.z; s.name = h.name; s.text = 'Lose the police! Hide near ' + h.name; s.zeroT = 0; }
  if (s.kind === 'stealth') Z.toast('Quiet zone: walk, do not run, do not shoot.', 'good');
  wp(s); wpT = 0; bar.hidden = false;
}
function begin(mission) { m = mission; prog.n++; saveProg(); if (m.twist === 'night') { S.hour = 21.4; } enterStep(); SFX.chime(); }
function clearRunner() { if (runner) { Z.scene.remove(runner.g); runner = null; } }
function done() {
  const mm = m; clearRunner(); bar.hidden = true; m = null; Z.clearWaypoint(); S.money += mm.reward; prog.xp += mm.xp; let up = false; while (prog.xp >= need(prog.rank)) { prog.xp -= need(prog.rank); prog.rank++; up = true; S.money += 250; } saveProg(); showRank();
  const ps = $('#pass'); if (ps) { ps.querySelector('h1').textContent = 'MISSION PASSED'; $('#passTxt').textContent = '“' + mm.title + '”  +$' + mm.reward + (up ? '   RANK UP! Level ' + prog.rank + ' (+$250)' : ''); ps.hidden = false; setTimeout(() => { ps.hidden = true; }, 4200); }
  SFX.coins(); SFX.chime(); VOICE.speak('narrator', up ? 'Mission passed. Rank up. Respect.' : 'Mission passed. Respect.'); offerT = rnd(55, 110);
}
function failM(why) {
  if (!m || S.mode === 'fail') return; S.mode = 'fail'; Z.frozen = true; VOICE.stop(); clearRunner(); gfail.innerHTML = `MISSION FAILED<p>${why}</p><button style="background:#ffd400;color:#111" id="gRetry">TRY AGAIN</button><button style="background:#333a49;color:#fff" id="gQuit">GIVE UP</button>`; gfail.hidden = false; SFX.crash(); setTimeout(() => VOICE.speak('narrator', 'Mission failed.'), 150);
  $('#gRetry').onclick = () => { gfail.hidden = true; S.mode = 'play'; Z.frozen = false; S.wanted = 0; m.i = 0; m.steps.forEach((s) => { s.phase = 0; if (s.cps) s.i = 0; }); const s0 = m.steps[0]; if (s0.cps) { s0.x = s0.cps[0].x; s0.z = s0.cps[0].z; } enterStep(); SFX.click(); };
  $('#gQuit').onclick = () => { gfail.hidden = true; S.mode = 'play'; Z.frozen = false; quit(); };
}
function quit() { clearRunner(); m = null; bar.hidden = true; S.wanted = 0; Z.clearWaypoint(); offerT = rnd(60, 100); }
bar.onclick = () => { if (m && S.mode === 'play') { Z.toast('Mission abandoned.', 'warn'); quit(); } };
function nextStep() {
  const s = m.steps[m.i]; SFX.chime(); if (Math.random() < 0.5 && m.i < m.steps.length - 1) say(R(NEXT));
  if (m.twist === 'reroute' && !m.rerouted && m.i < m.steps.length - 1 && m.i >= 0 && s.kind !== 'lose') { m.rerouted = true; const pl = placeFrom({ x: P.x, z: P.z }, 100, 300); m.steps.splice(m.i + 1, 0, { kind: 'goto', x: pl.x, z: pl.z, r: 5, name: pl.name, text: 'Plans changed! Go to ' + pl.name + ' instead', limit: hyp(pl.x - P.x, pl.z - P.z) / 4 + 45 }); Z.toast('Change of plans!', 'warn'); Z.say(m.contact.v, 'Wait, wait! Plans changed. Go to ' + pl.name + ' instead!', null, m.contact.n); }
  m.i++;
  if (m.i >= m.steps.length) { if (m.twist === 'setup' && !m.setupDone) { m.setupDone = true; Z.toast('It was a setup!', 'warn'); Z.say('guard', 'You walked right into it! Get him!', null, 'Voice'); m.steps.push({ kind: 'lose', x: P.x, z: P.z, r: 5, name: '', text: '', limit: 150 }); } else return done(); }
  enterStep();
}
function genUpdate(dt) {
  if (!m || S.mode !== 'play' || S.interior) return; const s = m.steps[m.i]; s.t -= dt; wpT -= dt; if (s.t <= 0) return failM('Time ran out.');
  if (!Z.isWaypoint() && wpT <= 0) { wp(s); wpT = 1; }
  const d = hyp(P.x - s.x, P.z - s.z), carOk = !s.car || S.inCar;
  if (s.kind === 'stealth' && d < 55 && P.noise >= 60) return failM('You were seen. Stealth is about walking quietly.');
  if (s.kind === 'wait') { if (!s.phase && d < s.r + 1 && carOk) { s.phase = 1; s.hold = 12; s.text = 'Hold your position...'; wp(s); Z.toast('Wait here. Do not move away.', 'good'); } else if (s.phase === 1) { if (d > 16) { s.text = 'Get back to the meeting spot!'; } else { s.text = 'Hold your position...'; s.hold -= dt; if (s.hold <= 0) return nextStep(); } } return finishHud(s, d); }
  if (s.kind === 'race') { if (d < 11 && S.inCar) { s.i++; if (s.i >= s.cps.length) return nextStep(); s.x = s.cps[s.i].x; s.z = s.cps[s.i].z; s.text = 'Race! Checkpoint ' + (s.i + 1) + ' of ' + s.cps.length; SFX.chime(); wp(s); } return finishHud(s, d); }
  if (s.kind === 'chase') {
    if (!s.phase) { if (d < s.r) { s.phase = 1; runner = Z.person({ female: Math.random() < 0.5, skin: pick([0x6b4128, 0x8d5a3a, 0xa8714a]), shirt: pick([0xd8342b, 0x2f6fd8, 0x30a060]), hair: 0x15110f, pants: 0x222, scale: 1 }); runner.nm = 'Thief'; runner.r = 0.45; let ok = false; for (let k = 0; k < 12 && !ok; k++) { const a = rnd(0, 6.28), x = P.x + Math.cos(a) * 26, z = P.z + Math.sin(a) * 26; if (!Z.blocked(x, z, 0.5)) { runner.place(x, z, a); ok = true; } } if (!ok) runner.place(s.x, s.z, 0); runner.yaw = Math.random() * 6.28; s.text = 'Catch the thief!'; Z.toast('There he goes! Catch him!', 'warn'); Z.say('npcm', 'Ewo! Thief! Somebody stop him!', runner, 'Passer-by'); } }
    else { const dx = runner.x - P.x, dz = runner.z - P.z, rd = hyp(dx, dz); let want = Math.atan2(dx, dz); runner.yaw += Z.angDiff(runner.yaw, want + Math.sin(S.time * 0.8) * 0.5) * Math.min(1, dt * 5); const sp = 5.3, mx = Math.sin(runner.yaw) * sp * dt, mz = Math.cos(runner.yaw) * sp * dt; if (!Z.slide(runner, mx, mz, runner.r)) { runner.yaw += 1.2; } runner.sync(); runner.walkAnim(sp, dt, 1.1); if (wpT <= 0) { Z.setWaypoint(runner.x, runner.z, 'Catch the thief!'); wpT = 0.6; } if (rd < 2.4) { Z.toast('Got him!', 'good'); Z.say('boy', 'Ah! You thought you could run?', null, S.name); clearRunner(); return nextStep(); } if (rd > 130) return failM('The thief got away.'); }
    return finishHud(s, d);
  }
  if (s.kind === 'lose') { if (S.wanted === 0) { s.zeroT = (s.zeroT || 0) + dt; if (s.zeroT > 2.5) return nextStep(); } else s.zeroT = 0; return finishHud(s, d); }
  if (d < s.r && carOk && (!s.car || Math.abs(S.inCar.v) < 9)) { if (s.kind === 'collect') { Z.toast('Package collected.', 'good'); SFX.coins(); } return nextStep(); }
  finishHud(s, d);
}
function finishHud(s, d) { bar.innerHTML = `<b>Mission #${prog.n}</b><small>${s.text}</small><small>${s.kind === 'lose' || s.phase ? '' : Math.round(d) + ' m &middot; '}${Math.max(0, Math.ceil(s.t))} s left${s.car && !S.inCar ? ' &middot; get in a car!' : ''}</small><small style="color:#888">tap to give up</small>`; bar.style.borderColor = s.t < 20 ? '#ff3b3b' : '#ffd400'; }

/* ------------------------------------------------ phone calls: the next mission is always a surprise */
function makeOffer() {
  if (m || offerM || (Z.hasJob && Z.hasJob())) return false; offerM = build(R(CONTACTS)); offerTimer = 16; SFX.phoneRing && SFX.phoneRing();
  offerEl.innerHTML = `<span>☎ <b>${offerM.contact.n}</b> is calling...</span><button class="a" id="oYes">Answer (Y)</button><button class="l" id="oNo">Later (N)</button>`; offerEl.hidden = false; $('#oYes').onclick = acceptOffer; $('#oNo').onclick = dismissOffer; return true;
}
function acceptOffer() { if (!offerM) return; const o = offerM; offerM = null; offerEl.hidden = true; begin(o); const s = m.steps[0]; Z.say(o.contact.v, R(INTRO).replace('{n}', S.name).replace('{p}', s.kind === 'race' || s.kind === 'lose' ? 'the garage. Bring a car' : s.name || 'the spot'), null, o.contact.n); }
function dismissOffer() { offerM = null; offerEl.hidden = true; offerT = rnd(50, 90); }
addEventListener('keydown', (e) => { if (!offerM || e.target.tagName === 'INPUT') return; const k = e.key.toLowerCase(); if (k === 'y') acceptOffer(); else if (k === 'n') dismissOffer(); });
Z.askWork = () => { if (m) return Z.toast('Finish your current mission first.', 'warn'); if (S.wanted > 0) return Z.toast('Lose the police first.', 'warn'); if (!makeOffer()) Z.toast('Someone is already calling you.', 'warn'); };
Z.genActive = () => !!m || !!offerM;

/* ------------------------------------------------ per frame */
const prev = Z.update;
Z.update = (dt) => {
  prev && prev(dt); if (S.mode !== 'play' && S.mode !== 'fail') return;
  genUpdate(dt);
  if (offerM) { offerTimer -= dt; if (offerTimer <= 0) dismissOffer(); }
  else if (!m && S.mode === 'play' && !S.interior && S.wanted === 0 && !Z.frozen && (Z.storyDone || prog.n > 0)) { offerT -= dt; if (offerT <= 0) { offerT = 20; if (!makeOffer()) offerT = 20; else offerT = 9999; } }
};
Z.storyDone = Z.storyDone || false;
window.__extras3 = { build, begin, getM: () => m, makeOffer, acceptOffer, failM, prog, nextStep };
})();
