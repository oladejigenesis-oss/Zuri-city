// ZURI CITY extras 18: GTA-6-style character behaviour.
// People have temperaments, react to weapons, talk to each other, remember what you did, and the police only react to what they can see.
// Jason and Lucia play differently. Behaviours only; names and dialogue are original to Zuri City.
(() => {
'use strict';
const T = THREE, { S, P, hyp, rnd, pick, clamp, angDiff } = Z;
const doorList = () => (Z.city && Z.city.doors) || [];
const cur = () => (S.name === 'Lucia' ? 'Lucia' : 'Jason');
const hr = () => S.hour || 12;
/* ============ criminal profile ============ */
let prof = { v: 0, k: 0 }; try { prof = JSON.parse(localStorage.getItem('zuri_prof') || '{"v":0,"k":0}'); } catch { /* none */ }
const saveProf = () => { try { localStorage.setItem('zuri_prof', JSON.stringify(prof)); } catch { /* none */ } };
const bump = (v, k) => { prof.v = Math.max(0, prof.v + (v || 0)); prof.k = Math.max(0, prof.k + (k || 0)); saveProf(); };
const tier = () => { const d = prof.v - prof.k; return d >= 15 ? 'Menace' : d >= 5 ? 'Troublemaker' : d <= -5 ? 'Good Samaritan' : 'Neutral'; };
Z.profile = { prof, bump, tier };
/* ============ people: temperament ============ */
function trait(n) { if (n.__tr) return n.__tr; const r = Math.random(); n.__tr = { t: r < 0.4 ? 'calm' : r < 0.6 ? 'hothead' : r < 0.85 ? 'coward' : 'helpful' }; n.__tr.armed = n.__tr.t === 'hothead' && Math.random() < 0.5; return n.__tr; }
const say = (n, text) => Z.say(n.female ? 'npcf' : 'npcm', text, n, (n.life && n.life.name) || 'Local');
const mood = () => { const t = tier(); return t === 'Menace' ? 'scared' : t === 'Good Samaritan' ? 'warm' : 'neutral'; };
function greet(n) {
  const h = hr(), m = mood(), L = n.life || {};
  if (m === 'scared') return pick(['Please, I do not want any trouble.', 'Oh no, it is you again. Please just walk on.']);
  if (h > 21 || h < 5) return pick(['Why are you out this late?', 'Night time in Zuri is not for small children. Be careful.']);
  if (h < 10) return pick(['Good morning! You are up early.', 'Morning! Traffic is already mad today.']);
  if (h > 17) return pick(['Good evening! Long day, abi?', 'Evening. I am just trying to get home.']);
  return m === 'warm' ? pick(['Ah, I know you! You are the one who helps people.', 'Hello! God bless you today.']) : pick(['Hello! How body?', 'Afternoon. This heat is serious.', 'Hello. I am ' + (L.goal || 'busy') + ', so forgive me if I rush.']);
}
/* ============ NPC movement modes ============ */
const BUSY = new Set(['toDoor', 'inside', 'toCar', 'driving']);
const prev = Z.update; let before = new Map();
function drive(n, dt) {
  const m = n.__m; if (!m) return; m.t -= dt; const dx = P.x - n.x, dz = P.z - n.z, d = hyp(dx, dz); let sp = 0;
  if (m.k === 'flee') { const a = Math.atan2(-dx, -dz); n.yaw += angDiff(n.yaw, a) * Math.min(1, dt * 10); sp = 5.2; }
  else if (m.k === 'fight') { const a = Math.atan2(dx, dz); n.yaw += angDiff(n.yaw, a) * Math.min(1, dt * 10); if (d > 1.9) sp = 4.4; m.hit = (m.hit || 0) - dt; if (d < 2.5 && m.hit <= 0) { m.hit = 1; Z.onHurt && Z.onHurt(n.__tr && n.__tr.armed ? 9 : 5); P.noise = 60; } }
  else if (m.k === 'approach') { n.yaw += angDiff(n.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 8); if (d > 2.3) sp = 2.1; else { m.t = Math.min(m.t, 0.01); m.arrived = true; } }
  else if (m.k === 'stay') { if (m.face) n.yaw += angDiff(n.yaw, Math.atan2(m.face.x - n.x, m.face.z - n.z)) * Math.min(1, dt * 5); }
  if (sp) Z.slide(n, Math.sin(n.yaw) * sp * dt, Math.cos(n.yaw) * sp * dt, 0.35);
  n.y = P.y; n.sync(); n.walkAnim(sp, dt);
  if (m.t <= 0) { const done = m.done; n.__m = null; done && done(m); }
}
function mode(n, k, t, extra) { n.__m = Object.assign({ k, t }, extra || {}); }
/* ============ menu ============ */
const menuEl = document.createElement('div'); menuEl.style.cssText = 'position:fixed;right:max(12px,env(safe-area-inset-right));bottom:max(150px,22%);z-index:31;display:none;flex-direction:column;gap:6px;min-width:150px;max-width:62vw';
document.body.appendChild(menuEl); let menuFor = null;
function menu(title, opts, who) {
  menuFor = who || null; menuEl.innerHTML = ''; const h = document.createElement('div'); h.textContent = title; h.style.cssText = 'color:#fff;font:700 12px system-ui;background:#000a;padding:6px 10px;border-radius:10px;border:1px solid #fff4'; menuEl.appendChild(h);
  opts.forEach(([label, fn]) => { const b = document.createElement('button'); b.textContent = label; b.style.cssText = 'padding:10px 12px;border-radius:12px;border:1px solid #fff5;background:#101a2ccc;color:#fff;font:600 14px system-ui;text-align:left;touch-action:manipulation'; const go = (e) => { e.preventDefault(); e.stopPropagation(); closeMenu(); fn(); }; b.addEventListener('click', go); b.addEventListener('touchend', go); menuEl.appendChild(b); });
  menuEl.style.display = 'flex';
}
function closeMenu() { menuEl.style.display = 'none'; menuFor = null; }
addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });
/* ============ talking to people ============ */
function nearestNpc(r) { let b = null, bd = r; for (const n of Z.npcs()) { if (!n.vis || n.fall > 0 || (n.life && BUSY.has(n.life.state))) continue; const d = hyp(n.x - P.x, n.z - P.z); if (d < bd) { bd = d; b = n; } } return b; }
function face(n) { n.yaw = Math.atan2(P.x - n.x, P.z - n.z); n.sync(); }
function talkMenu(n) {
  const L = n.life || {}, tr = trait(n); face(n); mode(n, 'stay', 12, { face: P }); const armed = S.weapon > 0 && P.a.u.aim > 0.3;
  const opts = [
    ['Greet', () => { say(n, greet(n)); bump(0, 1); }],
    ['Chat', () => { say(n, 'I am ' + (L.job || 'around') + '. ' + (L.fam || '') + '. Today I am ' + (L.goal || 'just walking') + '.'); bump(0, 0.5); }],
    ['Ask for directions', () => { const d = pick(doorList()); if (d) { Z.setWaypoint(d.x, d.z, d.name); say(n, 'Oh, ' + d.name + '? Follow the yellow line. I put it on your map.'); } }],
    ['Compliment', () => { say(n, tr.t === 'hothead' ? 'Hm. Good. You have manners.' : pick(['Thank you! That made my day.', 'Ah, you are too kind!'])); bump(0, 1); }],
    ['Taunt', () => taunt(n)],
    ['Provoke', () => { say(n, tr.t === 'coward' ? 'Please, no! Leave me alone!' : 'You want to fight? Come on then!'); bump(2, 0); startFight(n); }],
  ];
  try { const xo = window.__npc53 && window.__npc53.opts(n); if (xo && xo.length) opts.splice(1, 0, ...xo); } catch { /* none */ }
  if (armed) opts.splice(2, 0, ['Rob', () => rob(n)]);
  menu((L.name || 'Local') + ' (' + tr.t + ')', opts, n);
}
function startFight(n) { const tr = trait(n); if (tr.t === 'coward') { mode(n, 'flee', 6); return; } mode(n, 'fight', 9, { done: () => say(n, 'Hmph. Not worth it.') }); n.__fightOpt = true; }
function taunt(n) {
  const tr = trait(n); bump(1, 0);
  if (tr.t === 'hothead') { say(n, 'Who do you think you are?!'); setTimeout(() => startFight(n), 600); }
  else if (tr.t === 'coward') { say(n, 'Eh! Please, I do not want trouble!'); mode(n, 'flee', 5); }
  else { say(n, pick(['That was rude. Go and meet your mother.', 'You are very rude, you know that?'])); mode(n, 'flee', 3); }
}
function rob(n) {
  const tr = trait(n); bump(4, 0); if (!witness(25, n)) { /* only the victim saw */ } else Z.wanted(1, 'punch');
  if (tr.t === 'hothead' && tr.armed) { say(n, 'You picked the wrong person!'); startFight(n); return; }
  const cash = Math.min(S.money || 0, Math.floor(rnd(30, 220))); say(n, tr.t === 'coward' ? 'Take it, take it! Please!' : 'Fine. Here. Take it.'); S.money += cash; Z.toast('You took $' + cash, 'warn'); mode(n, 'flee', 7);
}
const oi = Z.interact;
Z.interact = () => {
  if (S.mode !== 'play' || Z.frozen || S.inCar || S.interior) return oi && oi();
  if (menuEl.style.display === 'flex') { closeMenu(); return; }
  const dog = nearestDog(2.6); const n = nearestNpc(2.4);
  if (dog && (!n || hyp(dog.x - P.x, dog.z - P.z) < hyp(n.x - P.x, n.z - P.z))) return dogMenu(dog);
  if (n) { const door = doorList().find((d) => hyp(d.x - P.x, d.z - P.z) < 3.2); if (!door) return talkMenu(n); }
  return oi && oi();
};
/* ============ witnesses ============ */
function witness(r, except) { for (const n of Z.npcs()) { if (n === except || !n.vis || n.fall > 0 || (n.life && n.life.state === 'inside')) continue; if (hyp(n.x - P.x, n.z - P.z) < r) return true; } for (const c of Z.getCops()) if (hyp(c.x - P.x, c.z - P.z) < r + 15) return true; return false; }
Z.witness = (r) => witness(r || 30);
/* ============ reactions: weapons, crashes ============ */
let rt = 0, lastDrawn = 0;
function reactions(dt) {
  rt -= dt; if (rt > 0) return; rt = 0.5; const drawn = S.weapon > 0 && (P.a.u.aim > 0.3 || lastShot < 6); if (drawn) lastDrawn = 0; else lastDrawn += 0.5; if (!drawn || S.inCar) return;
  for (const n of Z.npcs()) {
    if (!n.vis || n.fall > 0 || n.__m || n.__seen || (n.life && BUSY.has(n.life.state))) continue; const d = hyp(n.x - P.x, n.z - P.z); if (d > 18) continue; n.__seen = 6; const tr = trait(n), sc = mood() === 'scared';
    if (tr.t === 'coward' || sc) { say(n, pick(['Ahh! He has a gun!', 'Please, do not shoot!'])); const door = doorList().filter((x) => hyp(x.x - n.x, x.z - n.z) < 30)[0]; if (door && n.life && Math.random() < 0.6) { n.life.state = 'toDoor'; n.life.door = door; n.life.stuck = 0; n.life.step = 'hiding from the gunman'; } else mode(n, 'flee', 6); }
    else if (tr.t === 'hothead') { say(n, tr.armed ? 'You want to try that? Pull it!' : 'Put that thing down before I take it!'); if (Math.random() < 0.4) startFight(n); else mode(n, 'stay', 4, { face: P }); }
    else if (tr.t === 'helpful') { say(n, 'Easy, friend. Nobody needs to get hurt.'); mode(n, 'stay', 4, { face: P }); }
    else { say(n, 'Hey, calm down! Put the gun away!'); mode(n, 'flee', 3); }
    bump(1, 0);
  }
  for (const n of Z.npcs()) if (n.__seen) n.__seen = Math.max(0, n.__seen - 0.5);
}
/* ============ NPC chats and eavesdropping ============ */
const CHAT = [['Did you hear what happened at the market?', 'No o! Tell me.'], ['Fuel price don increase again.', 'God, it is too much. I will just trek.'], ['My daughter passed her exams!', 'Ah! Congratulations, mama!'], ['That new club at the beach is crazy.', 'I heard the DJ is from Lagos.'], ['Did you see the police cars earlier?', 'Yes, something happened near the bank.']];
let chats = [], chatT = 4;
function chatTick(dt) {
  chatT -= dt; chats = chats.filter((c) => { c.t -= dt; const ok = c.a.__m && c.b.__m && c.t > 0; if (!ok) { c.a.__m = c.a.__m && c.a.__m.chat ? null : c.a.__m; c.b.__m = c.b.__m && c.b.__m.chat ? null : c.b.__m; } return ok; });
  for (const c of chats) { c.s -= dt; if (c.s <= 0 && c.i < 2) { const sp = c.i === 0 ? c.a : c.b; if (hyp(sp.x - P.x, sp.z - P.z) < 14) say(sp, c.lines[c.i]); c.i++; c.s = 3.6; }
    const dp = hyp((c.a.x + c.b.x) / 2 - P.x, (c.a.z + c.b.z) / 2 - P.z); if (dp < 3.2 && !S.inCar) { c.eav = (c.eav || 0) + dt; if (c.eav > 5 && !c.warned) { c.warned = true; const sp = pick([c.a, c.b]); say(sp, 'Can I help you? Mind your own business.'); if (trait(sp).t === 'hothead') { c.t = 0; startFight(sp); } } } else c.eav = 0; }
  if (chatT > 0 || chats.length >= 2) return; chatT = rnd(5, 9);
  const ns = Z.npcs().filter((n) => n.vis && !n.__m && n.fall <= 0 && n.g.scale.y > 0.92 && !(n.life && BUSY.has(n.life.state)) && hyp(n.x - P.x, n.z - P.z) < 30);
  for (const a of ns) for (const b of ns) { if (a === b || hyp(a.x - b.x, a.z - b.z) > 3.8) continue; const lines = pick(CHAT); const c = { a, b, t: 12, s: 0.5, i: 0, lines };
    mode(a, 'stay', 12, { face: b, chat: true }); mode(b, 'stay', 12, { face: a, chat: true }); chats.push(c); return; }
}
/* ============ random encounters ============ */
let encT = 40, enc = null;
function encounter(dt) {
  if (enc) { enc.t -= dt; const n = enc.n; if (!n.vis || n.fall > 0 || enc.t <= 0 || hyp(n.x - P.x, n.z - P.z) > 40) { if (n.__m && n.__m.enc) n.__m = null; enc = null; } return; }
  encT -= dt; if (encT > 0 || S.inCar || S.interior || S.wanted > 0 || Z.frozen) return; encT = rnd(55, 110);
  const n = nearestNpcRange(6, 22); if (!n) return; const tr = trait(n), r = Math.random(); const type = tr.t === 'hothead' && r < 0.5 ? 'rob' : r < 0.45 ? 'tip' : r < 0.75 ? 'flirt' : 'beg';
  enc = { n, type, t: 40 }; mode(n, 'approach', 30, { enc: true, done: () => meet(n, type) });
}
function nearestNpcRange(a, b) { const c = Z.npcs().filter((n) => n.vis && !n.__m && n.fall <= 0 && n.g.scale.y > 0.92 && !(n.life && BUSY.has(n.life.state))).filter((n) => { const d = hyp(n.x - P.x, n.z - P.z); return d > a && d < b; }); return c.length ? pick(c) : null; }
function meet(n, type) {
  if (!enc || enc.n !== n) return; face(n); mode(n, 'stay', 14, { face: P, enc: true }); const me = cur();
  if (type === 'tip') { const d = pick(doorList()); say(n, 'Psst! ' + (me === 'Lucia' ? 'Madam' : 'Oga') + ', I have a tip. A man at ' + (d ? d.name : 'the market') + ' is paying cash for small favours. Go and see him.'); if (d) { Z.setWaypoint(d.x, d.z, 'Tip: ' + d.name); tipDoor = { d, t: 120 }; Z.toast('Tip received. Check your map.', 'good'); } bump(0, 1); }
  else if (type === 'flirt') { say(n, me === 'Lucia' ? 'Hello, beautiful. Where have you been all my life?' : 'Hey, handsome. Do you have a number I can borrow?'); menu('Flirt', [['Flirt back', () => { say(n, 'Ha! You are bold. I like it.'); bump(0, 1); S.money += 20; Z.toast('+$20 (they bought you a drink)', 'good'); }], ['Politely decline', () => { say(n, 'Okay, okay. Have a nice day.'); }], ['Tell them to go away', () => { say(n, 'Wow. Rude.'); bump(1, 0); mode(n, 'flee', 3); }]], n); }
  else if (type === 'beg') { say(n, 'Please, I am hungry. Can you spare something small?'); menu('Beg', [['Give $20', () => { if (S.money >= 20) { S.money -= 20; say(n, 'God bless you!'); bump(0, 2); } else Z.toast('Not enough cash', 'warn'); }], ['Ignore', () => { say(n, 'Okay. God go punish… no, God bless you anyway.'); }]], n); }
  else if (type === 'rob') { say(n, 'Give me your money. Do not make me ask twice!'); trait(n).armed = true; const amt = Math.min(S.money || 0, 150); menu('Robbery!', [['Pay $' + amt, () => { S.money -= amt; say(n, 'Smart. Walk away.'); mode(n, 'flee', 6); }], ['Refuse and fight', () => { bump(1, 0); startFight(n); }], ['Scare him off' + (me === 'Jason' ? ' (military)' : ''), () => { if (me === 'Jason' || Math.random() < 0.5) { say(n, 'Okay okay! I did not mean it!'); mode(n, 'flee', 7); bump(0, 1); } else { say(n, 'You do not scare me!'); startFight(n); } }]], n); }
}
let tipDoor = null;
/* ============ carjack victim ============ */
Z.carjackVictim = (c) => {
  const v = nearestNpcRange(0, 60) || Z.npcs().find((n) => n.vis); if (!v) return; if (v.life && BUSY.has(v.life.state)) v.life.state = 'walk'; const tr = trait(v);
  v.x = c.x + Math.cos(c.yaw) * 2.4; v.z = c.z - Math.sin(c.yaw) * 2.4; v.vis = true; v.g.visible = true; v.fall = 0; v.sync(); bump(2, 0);
  if (tr.t === 'hothead') { say(v, 'Hey! That is my car! Come back here!'); startFight(v); } else if (tr.t === 'coward') { say(v, 'Take it! Please do not hurt me!'); mode(v, 'flee', 6); } else { say(v, 'My car! Police! Somebody call the police!'); mode(v, 'flee', 5); }
};
/* ============ police: heat icons, hot area ============ */
const heat = { V: false, W: false, O: false, P: false }; let lastW = 0, lastCar = null, hot = null, calmT = 0, iconT = 0, lastShot = 99, lastAmmo = null;
const chips = document.createElement('div'); chips.style.cssText = 'position:fixed;right:max(10px,env(safe-area-inset-right));top:max(214px,calc(env(safe-area-inset-top) + 204px));z-index:29;display:none;gap:4px;flex-wrap:wrap;max-width:140px;justify-content:flex-end'; document.body.appendChild(chips);
const CH = { V: ['\u{1F697}', 'Vehicle'], W: ['\u{1F52B}', 'Weapon'], O: ['\u{1F455}', 'Outfit'], P: ['\u{1F465}', 'Partner'] };
function drawChips() { chips.innerHTML = ''; for (const k of Object.keys(CH)) { if (!heat[k]) continue; const e = document.createElement('div'); e.textContent = CH[k][0] + ' ' + CH[k][1]; e.style.cssText = 'background:#b3262ecc;color:#fff;font:700 11px system-ui;padding:3px 7px;border-radius:9px'; chips.appendChild(e); } chips.style.display = (S.wanted > 0 && Object.values(heat).some(Boolean)) ? 'flex' : 'none'; }
let prevW = 0;
function police(dt) {
  const w = S.wanted || 0; const partner = Z.partner;
  if (w > 0 && prevW === 0) { heat.V = !!S.inCar; heat.W = S.weapon > 0 && lastShot < 12; heat.O = true; heat.P = !!partner && hyp(partner.x - P.x, partner.z - P.z) < 50; iconT = cur() === 'Lucia' ? 45 : 90; calmT = 0; if (partner && hyp(partner.x - P.x, partner.z - P.z) < 40) Z.say(cur() === 'Jason' ? 'girl' : 'boy', cur() === 'Jason' ? 'Cops! Stay with me, Jason!' : 'Cops! Move, Lucia, move!', partner, cur() === 'Jason' ? 'Lucia' : 'Jason'); }
  if (w > 0) {
    iconT -= dt; if (iconT <= 0) { heat.V = heat.W = heat.O = heat.P = false; }
    if (S.inCar) { lastCar = S.inCar; heat.V = heat.V || !!lastCar; } else if (lastCar && hyp(lastCar.x - P.x, lastCar.z - P.z) > 25) heat.V = false;
    if (lastShot > 8) heat.W = false; if (partner && hyp(partner.x - P.x, partner.z - P.z) > 60) heat.P = false;
    const any = heat.V || heat.W || heat.O || heat.P; const seen = witness(30);
    if (!any && !seen) { calmT += dt; if (calmT > 6) { S.wanted = 0; Z.toast("You've lost the police.", 'good'); hot = { x: P.x, z: P.z, t: 45 }; calmT = 0; } } else calmT = 0;
    if (cur() === 'Lucia') S.wantedT = Math.max(0, (S.wantedT || 0) - dt * 0.5); // she is better at disappearing
  } else if (prevW > 0) { hot = hot || { x: P.x, z: P.z, t: 45 }; Z.toast('Police are searching the area. Stay away from it.', 'warn'); }
  if (hot) { hot.t -= dt; if (hot.t <= 0) hot = null; else if (w === 0 && hyp(hot.x - P.x, hot.z - P.z) < 40 && Math.random() < dt * 0.15) { Z.wanted(1, 'spotted'); Z.toast('The police spotted you in the hot area.', 'warn'); hot = null; } }
  prevW = S.wanted || 0; drawChips();
}
/* ============ stray dogs ============ */
const dogs = []; let dogT = 3;
function mkDog() { const g = new T.Group(), c = [0x8a6a44, 0x2b2b2b, 0xc9b08a][Math.floor(Math.random() * 3)], m = new T.MeshStandardMaterial({ color: c, roughness: 0.9 }); const b = (w, h, d, x, y, z) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  b(0.7, 0.3, 0.3, 0, 0.45, 0); const h = b(0.22, 0.22, 0.22, 0.42, 0.62, 0); b(0.1, 0.08, 0.1, 0.56, 0.58, 0); const t = b(0.3, 0.07, 0.07, -0.45, 0.6, 0); t.rotation.z = 0.7; const legs = []; for (const [x, z] of [[0.25, 0.12], [0.25, -0.12], [-0.25, 0.12], [-0.25, -0.12]]) legs.push(b(0.07, 0.3, 0.07, x, 0.15, z));
  g.scale.setScalar(1.15); Z.scene.add(g); return { g, legs, tail: t, x: 0, z: 0, yaw: 0, t: 0, mode: 'wander', fol: 0 }; }
function dogTick(dt) {
  dogT -= dt; if (dogT <= 0 && dogs.length < 3 && !S.interior) { dogT = 8; const a = Math.random() * 6.28, r = rnd(18, 34), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (!Z.blocked(x, z, 0.5)) { const d = mkDog(); d.x = x; d.z = z; d.yaw = Math.random() * 6.28; dogs.push(d); } }
  for (let i = dogs.length - 1; i >= 0; i--) { const d = dogs[i], dist = hyp(d.x - P.x, d.z - P.z); if (dist > 70 || S.interior) { Z.scene.remove(d.g); dogs.splice(i, 1); continue; }
    d.t -= dt; let sp = 0;
    if (d.mode === 'follow') { d.fol -= dt; const a = Math.atan2(P.x - d.x, P.z - d.z); d.yaw += angDiff(d.yaw, a) * Math.min(1, dt * 6); if (dist > 2.6) sp = clamp(dist * 1.2, 1, 6); if (d.fol <= 0) d.mode = 'wander'; }
    else if (d.mode === 'flee') { d.yaw += angDiff(d.yaw, Math.atan2(d.x - P.x, d.z - P.z)) * Math.min(1, dt * 8); sp = 5.5; if (d.t <= 0) d.mode = 'wander'; }
    else { if (d.t <= 0) { d.t = rnd(2, 6); d.yaw += rnd(-1.5, 1.5); d.stop = Math.random() < 0.35; } sp = d.stop ? 0 : 1.2; }
    if (sp) { const ox = d.x, oz = d.z; Z.slide(d, Math.sin(d.yaw) * sp * dt, Math.cos(d.yaw) * sp * dt, 0.3); if (hyp(d.x - ox, d.z - oz) < sp * dt * 0.3) d.yaw += 1.5; }
    d.ph = (d.ph || 0) + sp * dt * 3; d.legs.forEach((l, k) => { l.rotation.z = Math.sin(d.ph + (k % 2 ? 0 : Math.PI)) * 0.5 * Math.min(1, sp); }); d.tail.rotation.y = Math.sin(performance.now() / 120) * (d.happy > 0 ? 0.8 : 0.2); d.happy = (d.happy || 0) - dt;
    d.g.position.set(d.x, 0.035 + (P.y > 0.5 ? 0 : 0), d.z); d.g.rotation.y = d.yaw - Math.PI / 2 + Math.PI; d.g.rotation.y = -d.yaw + Math.PI / 2; }
}
const nearestDog = (r) => { let b = null, bd = r; for (const d of dogs) { const dd = hyp(d.x - P.x, d.z - P.z); if (dd < bd) { bd = dd; b = d; } } return b; };
function dogMenu(d) { d.mode = d.mode === 'flee' ? 'wander' : d.mode; menu('Stray dog', [['Pet', () => { d.happy = 6; Z.toast('The dog wags its tail.', 'good'); bump(0, 1); }], ['Feed ($5)', () => { if (S.money >= 5) { S.money -= 5; d.mode = 'follow'; d.fol = 25; d.happy = 8; Z.toast('The dog follows you.', 'good'); bump(0, 2); } else Z.toast('Not enough cash', 'warn'); }], ['Scold', () => { d.mode = 'flee'; d.t = 4; bump(1, 0); }]], null); }
/* ============ partner banter ============ */
let banterT = rnd(40, 70);
function banter(dt) {
  banterT -= dt; if (banterT > 0 || S.inCar || S.interior || !Z.partner || Z.frozen) return; banterT = rnd(70, 130); const pa = Z.partner, other = cur() === 'Jason' ? 'Lucia' : 'Jason', h = hr();
  if (hyp(pa.x - P.x, pa.z - P.z) > 12) return; const voice = other === 'Lucia' ? 'girl' : 'boy';
  const lines = other === 'Lucia' ? (h > 20 || h < 5 ? ['It is late, Jason. Let us find somewhere safe.', 'I hate how quiet it gets at night.'] : ['This city has money everywhere. We just need the right door.', 'I am not going back to prison, Jason. Never.']) : (h > 20 || h < 5 ? ['Night is better for work. Fewer eyes.', 'Stay close, Lucia.'] : ['Plan first, then move. That is how we stay alive.', 'Keep your head up. Watch the rooftops.']);
  Z.say(voice, pick(lines), pa, other);
}
/* ============ Jason / Lucia differences ============ */
const oh = Z.onHurt; Z.onHurt = (d) => oh && oh(cur() === 'Jason' ? (d || 5) * 0.8 : d);
/* ============ wardrobe and profile tab ============ */
const OUTFITS = [[0x2f6fd8, 0x20242c, 'Blue shirt'], [0xd94a4a, 0x2b3a5c, 'Red top'], [0x2f9a55, 0x333a46, 'Green top'], [0xe8e8e8, 0x1b1b22, 'White shirt'], [0xf2c14e, 0x5a4636, 'Yellow top']];
function wear(i) {
  if (witness(25)) { Z.toast('Someone is watching. Find a quiet spot first.', 'warn'); return; }
  const [sh, pn, nm] = OUTFITS[i]; const a = P.a; a.o = a.o || {}; a.o.shirt = sh; a.o.pants = pn; Z.reattach && Z.reattach(a); heat.O = false; Z.toast('You changed into: ' + nm, 'good');
}
(Z.phoneTabs = Z.phoneTabs || []).push({ k: 'prof', n: 'Profile', render() {
  const me = cur(), trt = me === 'Jason' ? 'Ex-military: takes less damage, steadier aim.' : 'Street-smart: police forget her faster, people trust her.';
  return '<div class="row"><div><b>' + me + '</b><small>' + trt + '</small></div></div>'
    + '<div class="row"><div><b>Criminal profile: ' + tier() + '</b><small>Violence ' + Math.round(prof.v) + ' vs kindness ' + Math.round(prof.k) + '. People react to how you behave over time.</small></div></div>'
    + '<div class="row"><div><b>What the police know</b><small>' + (S.wanted > 0 ? Object.keys(heat).filter((k) => heat[k]).map((k) => CH[k][1]).join(', ') || 'Nothing. Stay out of sight.' : 'You are not wanted.') + '</small></div></div>'
    + '<div class="row"><div><b>Change outfit</b><small>Do it out of sight to shake the police.</small></div></div>' + OUTFITS.map((o, i) => '<div class="row"><div><small>' + o[2] + '</small></div><button class="go y" data-a="wr" data-n="' + i + '">Wear</button></div>').join('');
}, on(a, b) { if (a === 'wr') { wear(+b.dataset.n); return true; } return false; } });
/* ============ update ============ */
Z.update = (dt) => {
  before.clear(); if (S.mode === 'play') for (const n of Z.npcs()) if (n.__m && !(n.life && BUSY.has(n.life.state))) before.set(n, [n.x, n.z, n.yaw]);
  prev && prev(dt); if (S.mode !== 'play') return;
  for (const [n, b] of before) { n.x = b[0]; n.z = b[1]; drive(n, dt); }
  if (S.interior) { closeMenu(); return; }
  // shot tracking for heat icons
  if (lastAmmo !== null && S.ammo < lastAmmo) lastShot = 0; lastAmmo = S.ammo; lastShot += dt;
  reactions(dt); chatTick(dt); encounter(dt); police(dt); dogTick(dt); banter(dt);
  if (menuFor && (menuFor.fall > 0 || hyp(menuFor.x - P.x, menuFor.z - P.z) > 5)) closeMenu();
  if (tipDoor) { tipDoor.t -= dt; if (hyp(tipDoor.d.x - P.x, tipDoor.d.z - P.z) < 8) { const pay = Math.floor((cur() === 'Lucia' ? 400 : 300) + rnd(0, 200)); S.money += pay; Z.toast('The tip paid off: +$' + pay, 'good'); tipDoor = null; } else if (tipDoor.t <= 0) tipDoor = null; }
  // crashes into people count as violence
  for (const n of Z.npcs()) if (n.fall > 0 && !n.__counted && S.inCar && hyp(n.x - S.inCar.x, n.z - S.inCar.z) < 4) { n.__counted = 5; bump(2, 0); }
};
window.__extras18 = { prof, heat, dogs, talkMenu, menu, witness, trait, startFight, mode };
})();
