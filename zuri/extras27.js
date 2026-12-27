// ZURI CITY extras 27: the next mission starts by itself, text-only road help, separate phone map, "go to" places list on the big map,
// phone contacts and chat, supermarket with goods and a Jason and Lucia shopping scene, home at night, faster nights, a beach you can swim in
// (boats and fish), and TALK next to your partner starts a long chat.
(() => {
'use strict';
const { S, P } = Z; const T = THREE, hyp = Math.hypot;
const pick = (a) => a[Math.floor(Math.random() * a.length)], rnd = (a, b) => a + Math.random() * (b - a), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const E14 = () => window.__extras14, E19 = () => window.__extras19, E21 = () => window.__extras21, E22 = () => window.__extras22, E20 = () => window.__extras20;
const me = () => S.name || 'Jason', other = () => (me() === 'Lucia' ? 'Jason' : 'Lucia');
const vOf = (n) => (n === 'Lucia' ? 'girl' : 'boy');
async function say(n, t) { try { await Promise.race([Z.say(vOf(n), t, null, n), sleep(9000)]); } catch { /* none */ } await sleep(250); }

/* ---------- 1) no spoken left/right, only text ---------- */
const DIR = /\b(turn|keep|stay|bear|move|go)\s+(to\s+(the|your)\s+)?(left|right|straight)|your (left|right)|make a u-?turn|recalculat|head (north|south|east|west)/i;
const sayP = Z.say; Z.say = function (v, t, a, n) { if (t && DIR.test(t)) return Promise.resolve(); return sayP.apply(this, arguments); };
try { if ('speechSynthesis' in window) { const sp = speechSynthesis.speak.bind(speechSynthesis); speechSynthesis.speak = (u) => { if (u && u.text && DIR.test(u.text)) return; sp(u); }; } } catch { /* none */ }
let offT = 0;
try { if (typeof NAV !== 'undefined' && NAV.update) { const nu = NAV.update; NAV.update = function (...a) { const r = nu.apply(this, a); try { if (r && r.off > 28 && Date.now() - offT > 12000 && S.mode === 'play') { offT = Date.now(); Z.toast('You missed the way. You are in the wrong place.', 'warn'); } } catch { /* none */ } return r; }; } } catch { /* none */ }

/* ---------- 2) the next mission starts by itself ---------- */
let idleT = 0, lastIdx = -1;
function chain(dt) {
  const e = E19(); if (!e) return; if (e.run || S.interior || S.mode !== 'play' || Z.frozen || S.wanted > 0) { idleT = 0; return; }
  if (e.idx >= e.MIS.length) return; if (lastIdx !== e.idx) { lastIdx = e.idx; idleT = 0; }
  idleT += dt; if (idleT > 8 && e.idx > 0) { idleT = 0; Z.toast('Next mission starting: ' + e.MIS[e.idx].t, 'good'); try { e.beginMission(e.MIS[e.idx], false); } catch { /* none */ } }
}

/* ---------- 3) phone layout: map apart from the joystick ---------- */
if ((navigator.maxTouchPoints || 0) > 0 && matchMedia('(pointer:coarse)').matches) {
  const st = document.createElement('style'); st.textContent = '#minimap{bottom:auto!important;top:calc(66px + env(safe-area-inset-top,0px))!important;left:calc(12px + env(safe-area-inset-left,0px))!important;width:124px!important}#mini{width:124px!important;height:124px!important}#turn{font-size:11px!important;padding:3px 6px!important}#area{font-size:10px!important}';
  document.head.appendChild(st);
  setInterval(() => { document.querySelectorAll('body > button').forEach((b) => { if (/Punch/.test(b.textContent)) { b.style.left = 'calc(146px + env(safe-area-inset-left,0px))'; b.style.top = 'calc(70px + env(safe-area-inset-top,0px))'; } else if (/Meet|Split/i.test(b.textContent)) { b.style.left = 'calc(146px + env(safe-area-inset-left,0px))'; b.style.top = 'calc(114px + env(safe-area-inset-top,0px))'; } }); }, 1500);
}

/* ---------- 4) big map: places you can go to ---------- */
function placesPanel() {
  const l = document.getElementById('legend'); if (!l || l.querySelector('#places27') || !Z.city || !Z.city.doors) return;
  const NM = { home: 'My home', friend: "Chidi's house", bank: 'Bank', school: 'School', hospital: 'Hospital', market: 'Supermarket', hotel: 'Hotel', party: 'Party club', police: 'Police station', beachbar: 'Beach bar' };
  const d = document.createElement('div'); d.id = 'places27'; d.style.cssText = 'display:block;margin-top:8px'; d.innerHTML = '<b>GO TO</b>';
  const add = (name, x, z) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = name; b.style.cssText = 'display:block;width:100%;margin:3px 0;padding:7px 8px;border:1px solid #ffffff33;border-radius:8px;background:#1a2030;color:#fff;font-size:13px;text-align:left'; b.onclick = () => { try { document.getElementById('bmClose').click(); } catch { /* none */ } if (S.inCar) Z.exitCar(); Z.teleport(x, z, Math.PI); Z.toast('You are at: ' + name, 'good'); }; d.appendChild(b); };
  Object.keys(NM).forEach((id) => { const q = Z.city.doors.find((o) => o.id === id); if (q) add(NM[id], q.x, q.z + 3); }); add('Beach', 0, 276);
  l.appendChild(d); l.style.overflowY = 'auto'; l.style.maxHeight = '100vh';
}

/* ---------- 5) contacts and chat ---------- */
const FN = ['Amaka', 'Tolu', 'Bisi', 'Ngozi', 'Zainab', 'Funke', 'Chioma', 'Sade', 'Ibrahim', 'Emeka', 'Kunle', 'Segun', 'Tunde', 'Musa'];
let contacts = []; try { contacts = JSON.parse(localStorage.getItem('zuri_contacts') || '[]'); } catch { /* none */ }
const saveC = () => { try { localStorage.setItem('zuri_contacts', JSON.stringify(contacts)); } catch { /* none */ } };
function offerNumber(n) {
  if (!n || n.__offered || Math.random() > 0.5 || contacts.length >= 12) return; n.__offered = 1; const nm = pick(FN), num = '080' + Math.floor(10000000 + Math.random() * 89999999);
  const c = { name: nm, num, female: !!n.female, log: [{ me: 0, t: 'Hey, it is ' + nm + '. Now you have my number.' }] }; contacts.push(c); saveC();
  try { Z.say(n.female ? 'npcf' : 'npcm', 'By the way, my name is ' + nm + '. Save my number: ' + num.split('').join(' ') + '.', n, nm); } catch { /* none */ }
  Z.toast('Contact saved: ' + nm + ' (' + num + ')', 'good');
}
const chatBox = document.createElement('div'); chatBox.style.cssText = 'position:fixed;inset:0;z-index:70;display:none;background:#0b0f18;color:#fff;font:15px system-ui;flex-direction:column';
chatBox.innerHTML = '<div style="display:flex;align-items:center;gap:10px;padding:10px 12px;background:#161c2b"><button id="cbx" style="border:0;background:#2a3246;color:#fff;border-radius:10px;padding:8px 12px;font:700 15px system-ui">Back</button><b id="cbn" style="flex:1"></b></div><div id="cbl" style="flex:1;overflow:auto;padding:12px"></div><div style="display:flex;gap:8px;padding:10px;background:#161c2b;padding-bottom:max(10px,env(safe-area-inset-bottom))"><button id="cbv" style="border:0;background:#2f6fd8;color:#fff;border-radius:50%;width:44px;height:44px;font-size:20px">\u{1F3A4}</button><input id="cbi" placeholder="Type a message" style="flex:1;min-width:0;border-radius:22px;border:1px solid #ffffff33;background:#0e1320;color:#fff;padding:0 14px;font-size:16px"><button id="cbs" style="border:0;background:#2f9e44;color:#fff;border-radius:22px;padding:0 16px;font:800 15px system-ui">Send</button></div>';
document.body.appendChild(chatBox); let cur = null;
const bubble = (m, c) => '<div style="display:flex;justify-content:' + (m.me ? 'flex-end' : 'flex-start') + ';margin:6px 0"><div style="max-width:78%;padding:9px 12px;border-radius:14px;background:' + (m.me ? '#2f6fd8' : '#222a3c') + '">' + (m.vn ? '\u{1F3A4} Voice note (0:0' + m.vn + ')' : '') + (m.t ? m.t.replace(/</g, '&lt;') : '') + '</div></div>';
function paint() { const l = chatBox.querySelector('#cbl'); l.innerHTML = cur.log.map((m) => bubble(m, cur)).join(''); l.scrollTop = 1e6; }
function reply(c, txt, vn) {
  const x = (txt || '').toLowerCase(); let r;
  if (vn) r = pick(['I heard your voice note, you sound good. Where are you now?', 'Haha, nice voice note! Let us meet this evening.']);
  else if (/hi|hello|hey|how far|wassup|what'?s up/.test(x)) r = pick(['Hey you! I was just thinking about you.', 'Hi! How is your day going?', 'Wassup! Busy day in Zuri City?']);
  else if (/where|location|area/.test(x)) r = 'I am around ' + pick(['Downtown', 'the Market', 'the Beach road', 'Home Area']) + '. Where are you?';
  else if (/meet|see you|come|date|hang|dinner|eat|food/.test(x)) r = pick(['Yes, I would love that. Evening at the beach bar?', 'Sure! Just send me a message when you are close.', 'Hmm, okay. But you are paying o!']);
  else if (/money|cash|\$/.test(x)) r = 'Ah, do not talk about money now. Tell me about you.';
  else if (/love|like you|beautiful|handsome|fine/.test(x)) r = pick(['Haha stop it, you are making me smile.', 'Aww. You are sweet.']);
  else if (/bye|later|night/.test(x)) r = 'Okay, goodnight. Message me tomorrow.';
  else r = pick(['Hmm, tell me more.', 'Ha ha, really?', 'I hear you. And then?', 'Okay okay, I am listening.']);
  try { if (window.__replyHook) { const h = window.__replyHook(c, txt, vn, r); if (h) r = h; } } catch { /* none */ }
  setTimeout(() => { c.log.push({ me: 0, t: r }); saveC(); if (cur === c) paint(); if (vn) { try { Z.say(c.female ? 'npcf' : 'npcm', r, null, c.name); } catch { /* none */ } } else Z.toast(c.name + ': ' + r.slice(0, 40), 'good'); }, rnd(1200, 2600));
}
function openChat(c) { cur = c; chatBox.querySelector('#cbn').textContent = c.name + '  \u00B7  ' + c.num; paint(); chatBox.style.display = 'flex'; }
chatBox.querySelector('#cbx').onclick = () => { chatBox.style.display = 'none'; cur = null; };
const send = () => { const i = chatBox.querySelector('#cbi'), t = i.value.trim(); if (!t || !cur) return; i.value = ''; cur.log.push({ me: 1, t }); saveC(); paint(); reply(cur, t, 0); };
chatBox.querySelector('#cbs').onclick = send; chatBox.querySelector('#cbi').addEventListener('keydown', (e) => { if (e.key === 'Enter') send(); });
chatBox.querySelector('#cbv').onclick = () => { if (!cur) return; const n = 3 + Math.floor(Math.random() * 6); cur.log.push({ me: 1, vn: n }); saveC(); paint(); reply(cur, '', 1); };
window.__contacts = { get list() { return contacts; }, save: saveC, open: openChat, paint: () => { if (cur) paint(); }, get cur() { return cur; }, reply, FN, box: chatBox };
(Z.phoneTabs = Z.phoneTabs || []).push({ k: 'contacts', n: 'Contacts', render() { return '<small style="color:#9aa">People you met. Talk to strangers and some will give you their number.</small><br>' + (contacts.length ? contacts.map((c, i) => '<div class="row"><div><b>' + c.name + '</b><small>' + c.num + '</small></div><button class="go y" data-a="chat" data-n="' + i + '">Message</button></div>').join('') : '<div class="row"><div><b>No contacts yet</b><small>Press TALK next to a stranger.</small></div></div>'); },
  on(a, n) { if (a === 'chat') { const c = contacts[+n]; if (c) { Z.closePhone && Z.closePhone(); openChat(c); } return true; } return false; } });

/* ---------- 6) supermarket ---------- */
const ITEMS = { 'Food': [['Rice 5kg', 18, 'hp', 25], ['Biscuits', 4, 'hp', 8], ['Indomie noodles', 2, 'hp', 10], ['Tinned tomato', 3, 'hp', 6], ['Cooking oil', 9, 'hp', 5]], 'Drinks': [['Malt drink', 4, 'hp', 8], ['Fruit juice', 5, 'hp', 10], ['Bottled water', 2, 'hp', 4]], 'Clothes': [['White T-shirt', 20, 'top', 0xf2f2f2], ['Red T-shirt', 20, 'top', 0xd62828], ['Blue jeans', 35, 'bot', 0x2b3a7a], ['Black trousers', 30, 'bot', 0x111111], ['Green jacket', 60, 'top', 0x2d6a3e], ['Yellow dress top', 45, 'top', 0xf2c14e]] };
const OUT = (() => { try { return JSON.parse(localStorage.getItem('zuri_outfits') || '{}'); } catch { return {}; } })();
const shop = document.createElement('div'); shop.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(430px,94vw);max-height:90vh;overflow:auto;z-index:62;display:none;background:#12161ff5;border:1px solid #ffd40088;border-radius:18px;padding:14px;color:#fff;font:15px system-ui;box-sizing:border-box';
document.body.appendChild(shop); let cat = 'Food', inShop = false, cart = 0;
function drawShop() {
  shop.innerHTML = '<div style="font:800 19px system-ui;color:#ffd400;margin-bottom:6px">Supermarket</div><div style="display:flex;gap:6px;margin-bottom:8px">' + Object.keys(ITEMS).map((k) => '<button data-c="' + k + '" style="flex:1;padding:9px;border:0;border-radius:10px;color:#fff;background:' + (k === cat ? '#c8102e' : '#2a3246') + ';font:700 14px system-ui">' + k + '</button>').join('') + '</div><div id="its"></div><button id="shx" style="margin-top:10px;width:100%;padding:11px;border:0;border-radius:12px;background:#2a3246;color:#fff;font:700 15px system-ui">Done shopping</button>';
  const its = shop.querySelector('#its'); ITEMS[cat].forEach(([n, p, k, v]) => { const b = document.createElement('button'); b.style.cssText = 'display:flex;justify-content:space-between;width:100%;margin:4px 0;padding:11px 12px;border:1px solid #ffffff22;border-radius:12px;background:#1b2130;color:#fff;font:600 15px system-ui'; b.innerHTML = '<span>' + n + '</span><span style="color:#8dff8d">$' + p + (k === 'hp' ? ' &nbsp;+' + v + ' hp' : '') + '</span>'; b.onclick = () => buy(n, p, k, v); its.appendChild(b); });
  shop.querySelectorAll('[data-c]').forEach((b) => { b.onclick = () => { cat = b.dataset.c; drawShop(); }; }); shop.querySelector('#shx').onclick = closeShop;
}
async function buy(n, p, k, v) {
  if (S.money < p) { Z.toast('Not enough money.', 'warn'); await say(other(), pick(['Jason, we cannot afford that one.', 'Put it back, we are short.'].map((s) => s.replace('Jason', me())))); return; }
  S.money -= p; cart++; if (k === 'hp') { S.hp = Math.min(100, (S.hp || 0) + v); Z.toast('Bought ' + n + '. Health +' + v, 'good'); } else { const o = OUT[me()] = OUT[me()] || {}; o[k === 'top' ? 'top' : 'bot'] = '#' + v.toString(16).padStart(6, '0'); try { localStorage.setItem('zuri_outfits', JSON.stringify(OUT)); const u = P.a && P.a.u; u && (k === 'top' ? u.setTop && u.setTop(v) : u.setBottom && u.setBottom(v)); } catch { /* none */ } Z.toast('Bought ' + n + '. You are wearing it.', 'good'); }
  if (Math.random() < 0.4) say(other(), pick(['Nice choice.', 'Good price, that one.', 'Get another one, you will need it.']));
}
function closeShop() { shop.style.display = 'none'; inShop = false; Z.frozen = false; if (cart) say(other(), 'Okay, we have what we need. Let us go.'); cart = 0; }
async function shopScene() {
  if (inShop) return; inShop = true; cart = 0; Z.frozen = true; const a = me(), b = other();
  await say(b, 'Okay ' + a + ', what do we need? Rice, noodles, something to drink.');
  await say(a, 'And I need a new shirt. This one has seen too much.');
  await say(b, pick(['Do not forget the biscuits. I will carry the basket.', 'Check the prices first. We are not rich yet.']));
  drawShop(); shop.style.display = 'block';
}
let stocked = null, ringM = null, ringHit = 0;
function stock() {
  const e = E14(); const G = e && e.G; if (!G || !['shop', 'stalls'].includes(G.kind) || G.floor !== 0 || stocked === G) return; stocked = G; const BX = 4000, root = G.g;
  const mat = (c, r = 0.7) => new T.MeshStandardMaterial({ color: c, roughness: r }); const add = (m, x, y, z, solid, hw, hd) => { m.position.set(BX + x, y, z); root.add(m); if (solid) G.boxes.push({ x: BX + x, z, hw, hd }); return m; };
  const cols = [0xd8342b, 0xf2c14e, 0x2f9a55, 0x2f6fd8, 0xe9e9e9, 0xff7a1a, 0x8a4b2a, 0xc9486b]; const names = ['RICE', 'BISCUITS', 'TINS', 'DRINKS', 'NOODLES', 'OIL'];
  const rows = Math.min(3, Math.floor(G.dp / 5)); for (let r = 0; r < rows; r++) { const z = -G.dp / 2 + 3 + r * 3.6; const w = G.w - 9; add(new T.Mesh(new T.BoxGeometry(w, 1.9, 0.6), mat(0x6b4a2e)), 0, 0.95, z, true, w / 2, 0.3);
    for (let k = 0; k < Math.floor(w / 0.7); k++) for (let lv = 0; lv < 3; lv++) { const it = new T.Mesh(new T.BoxGeometry(0.5, 0.3, 0.2), mat(pick(cols), 0.5)); add(it, -w / 2 + 0.5 + k * 0.7, 0.4 + lv * 0.55, z + 0.38 * (k % 2 ? 1 : -1), false); }
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; const g = cv.getContext('2d'); g.fillStyle = '#b3262e'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#fff'; g.font = 'bold 38px sans-serif'; g.textAlign = 'center'; g.fillText(names[r % names.length], 128, 46); const sg = new T.Mesh(new T.PlaneGeometry(1.8, 0.45), new T.MeshBasicMaterial({ map: new T.CanvasTexture(cv) })); add(sg, 0, 2.15, z + 0.31, false); }
  // clothes rack
  const rz = G.dp / 2 - 4.5; add(new T.Mesh(new T.BoxGeometry(3.4, 0.06, 0.06), mat(0x888888)), -G.w / 2 + 3.5, 1.7, rz, false); for (let k = 0; k < 7; k++) { const sh = new T.Mesh(new T.BoxGeometry(0.4, 0.8, 0.06), mat(pick(cols), 0.9)); add(sh, -G.w / 2 + 2.1 + k * 0.5, 1.25, rz, false); } add(new T.Mesh(new T.BoxGeometry(3.4, 1.9, 0.4), new T.MeshBasicMaterial({ visible: false })), -G.w / 2 + 3.5, 1, rz, true, 1.7, 0.2);
  // counter + yellow ring
  add(new T.Mesh(new T.BoxGeometry(3.2, 1.0, 0.9), mat(0x23262c)), 3, 0.7, G.dp / 2 - 5, true, 1.6, 0.45);
  ringM = new T.Mesh(new T.RingGeometry(1.2, 1.5, 32), new T.MeshBasicMaterial({ color: 0xffd400, transparent: true, opacity: 0.85, side: T.DoubleSide })); ringM.rotation.x = -Math.PI / 2; ringM.position.set(BX + 3, 0.26, G.dp / 2 - 7.3); root.add(ringM); ringM.userData.p = { x: BX + 3, z: G.dp / 2 - 7.3 };
}
function ringTick() { if (!ringM || !stocked || !E14() || E14().G !== stocked) { ringM = null; return; } ringM.material.opacity = 0.55 + 0.3 * Math.sin(performance.now() / 300); const p = ringM.userData.p, d = hyp(P.x - p.x, P.z - p.z); if (d < 1.5 && !inShop && !Z.frozen && Date.now() - ringHit > 6000) { ringHit = Date.now(); shopScene(); } }

/* ---------- 7) home at night: Jason and Lucia decide ---------- */
let lastH = null, homeT = 0, homeDone = false;
async function homeNight(h) {
  homeDone = true; const a = me(), b = other(); const sleepSpot = h.spots.find((s) => s.label() === 'Sleep until morning'), ok = Math.random() < 0.6;
  await say(b, pick(['It has been a long day, ' + a + '. My legs are done.', 'Finally home. I could eat, then sleep.']));
  await say(a, pick(['Same here. Tomorrow is another day.', 'Let us just chill a little first.']));
  if (ok) { await say(b, 'Goodnight then. Do not snore.'); await say(a, 'I do not snore.'); if (sleepSpot) sleepSpot.fn(); }
  else { h.tvOn = true; Z.toast('They switch on the TV and relax.', 'good'); await say(b, 'Let us watch something small first.'); }
}
function homeTick(dt) {
  const e = E21(); const h = e && e.H; if (h !== lastH) { lastH = h; homeT = 0; homeDone = false; } if (!h || !S.interior || homeDone) return; const hr = S.hour || 12; if (!(hr >= 20 || hr < 5)) return; homeT += dt; if (homeT > 6 && !Z.frozen) homeNight(h);
}

/* ---------- 8) beach: swim, boats, fish ---------- */
const SEA0 = 292.5; let swim = 0, boats = [], fish = [], seaBuilt = false, farT = 0;
function sea() {
  if (seaBuilt || !Z.city) return; seaBuilt = true; try { Z.city.BOUNDS.z1 = SEA0 + 95; } catch { /* none */ }
  const mt = (c) => new T.MeshStandardMaterial({ color: c, roughness: 0.6 });
  for (let i = 0; i < 4; i++) { const g = new T.Group(); const hull = new T.Mesh(new T.BoxGeometry(7, 1.0, 2.2), mt(pick([0xe9e9e9, 0x2f6fd8, 0xd8342b, 0xf2c14e]))); hull.position.y = 0.3; const cab = new T.Mesh(new T.BoxGeometry(2.2, 1.3, 1.6), mt(0xf5f5f5)); cab.position.set(-0.8, 1.2, 0); const fl = new T.Mesh(new T.PlaneGeometry(0.8, 0.5), new T.MeshBasicMaterial({ color: 0x2f9a55, side: T.DoubleSide })); fl.position.set(-1.6, 2.4, 0); g.add(hull, cab, fl); g.position.set(rnd(-300, 300), -0.05, SEA0 + 120 + i * 45); Z.scene.add(g); boats.push({ g, v: rnd(4, 9) * (i % 2 ? -1 : 1), ph: rnd(0, 6) }); g.rotation.y = boats[i].v > 0 ? 0 : Math.PI; }
  for (let i = 0; i < 14; i++) { const f = new T.Mesh(new T.SphereGeometry(0.22, 8, 6), new T.MeshStandardMaterial({ color: pick([0xc0c8d0, 0xe8b04a, 0x7aa0c0]), metalness: 0.4, roughness: 0.4 })); f.scale.set(1.6, 0.7, 0.6); f.visible = false; Z.scene.add(f); fish.push({ m: f, t: rnd(0, 8), x: 0, z: 0, dx: 0, dur: 1 }); }
}
function seaTick(dt) {
  sea(); const t = performance.now() / 1000;
  boats.forEach((b) => { b.g.position.x += b.v * dt; if (b.g.position.x > 420) b.g.position.x = -420; if (b.g.position.x < -420) b.g.position.x = 420; b.g.position.y = -0.05 + Math.sin(t * 1.3 + b.ph) * 0.12; b.g.rotation.z = Math.sin(t + b.ph) * 0.04; });
  fish.forEach((f) => { f.t -= dt; if (f.t <= 0) { f.t = rnd(3, 9); f.x = P.x + rnd(-40, 40); f.z = SEA0 + rnd(8, 50); f.dx = rnd(-1, 1) * 2; f.dur = 0; f.a = 1; } if (f.a) { f.dur += dt; const k = f.dur / 0.9; if (k >= 1) { f.a = 0; f.m.visible = false; } else { f.m.visible = true; f.m.position.set(f.x + f.dx * k, -0.05 + Math.sin(k * Math.PI) * 0.9, f.z); f.m.rotation.z = Math.cos(k * Math.PI) * 0.9; } } });
  if (S.inCar && S.inCar.z > SEA0 - 4) { S.inCar.z = SEA0 - 4; S.inCar.v *= 0.2; }
}
let pre = [0, 0];
function swimTick(dt) {
  if (S.inCar || S.interior) { swim = 0; return; } const depth = P.z - SEA0; if (depth > 0.5) { const f = depth > 2 ? 0.45 : 0.75; P.x = pre[0] + (P.x - pre[0]) * f; P.z = pre[1] + (P.z - pre[1]) * f; if (depth > 2) { if (!swim) Z.toast('You are swimming! Go back to the sand when you are tired.', 'good'); swim = 1; try { P.a.g.position.y = P.y - 0.55 + Math.sin(performance.now() / 400) * 0.05; } catch { /* none */ } } if (depth > 85 && Date.now() - farT > 6000) { farT = Date.now(); Z.toast('Too far from the shore.', 'warn'); } } else if (swim) { swim = 0; }
}

/* ---------- 9) TALK next to your partner = long chat ---------- */
const inter = Z.interact; Z.interact = (...a) => {
  if (S.mode === 'play' && !S.inCar && !Z.frozen) {
    const pr = Z.partner; if (pr && pr.g && pr.g.visible && hyp(pr.x - P.x, pr.z - P.z) < 3.4 && E22()) { try { pr.yaw = Math.atan2(P.x - pr.x, P.z - pr.z); pr.sync(); } catch { /* none */ } E22().startLongChat(); return; }
    const n = Z.nearestNpc && Z.nearestNpc(3.2); if (n && !n.__offered) setTimeout(() => { if (Z.nearestNpc && Z.nearestNpc(5) === n) offerNumber(n); }, 14000);
  }
  return inter && inter(...a);
};

/* ---------- per frame ---------- */
let mapT = 0; const prev = Z.update;
Z.update = (dt) => {
  pre = [P.x, P.z]; prev && prev(dt);
  try {
    if (S.mode !== 'play') return;
    chain(dt); stock(); ringTick(); homeTick(dt); mapT -= dt; if (mapT <= 0) { mapT = 1; placesPanel(); }
    if (!S.interior) { seaTick(dt); swimTick(dt); }
    if (S.hour != null && (S.hour >= 21 || S.hour < 5)) S.hour = (S.hour + dt / 75 * 1.6) % 24; // nights pass faster
  } catch { /* keep playing */ }
};
window.__extras27 = { contacts, offerNumber, shopScene, homeNight, openChat };
})();
