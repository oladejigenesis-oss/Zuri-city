// ZURI CITY extras 43: a proper money system.
// Ledger (earned/spent), Bank app, owned properties (houses + shops), owned cars saved in a garage, clothes you buy and keep,
// shops with different prices, repeatable jobs (taxi, delivery, market helper, mechanic) with levels, arrest fines,
// clean-mission bonus, and autosave of everything.
(() => {
'use strict';
const T = THREE, { S, P, hyp, clamp } = Z;
const pick = (a) => a[Math.floor(Math.random() * a.length)], rnd = (a, b) => a + Math.random() * (b - a), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fm = (n) => '$' + Math.round(n).toLocaleString();
const E19 = () => window.__extras19, E41 = () => window.__extras41;

/* ================= saved state ================= */
const DEF = () => ({ w: null, bank: 0, auto: 0, cars: [], props: [], till: {}, wardrobe: [], worn: {}, ledger: [], earn: {}, spend: {}, job: {}, day: 1, clean: 0, lastSave: 0, v: 1, mig: 0, nextId: 1 });
let eco = DEF(); try { Object.assign(eco, JSON.parse(localStorage.getItem('zuri_eco') || '{}')); } catch { /* none */ }
let dirty = false; const saveNow = () => { try { eco.lastSave = Date.now(); localStorage.setItem('zuri_eco', JSON.stringify(eco)); dirty = false; } catch { /* none */ } };
const touch = () => { dirty = true; };

/* ================= prices differ by area ================= */
const IDX = { market: 0.8, school: 0.85, home: 0.9, supermarket: 1.0, downtown: 1.2, bank: 1.3, hospital: 1.4, beach: 1.4, hotel: 1.7, party: 1.9 };
const NAMEAREA = { market: 'Market', school: 'School', home: 'Home Area', supermarket: 'Supermarket', downtown: 'Downtown', bank: 'Bank Area', hospital: 'Hospital', beach: 'Beach', hotel: 'Hotel Area', party: 'Party Hotel' };
function areaHere() { let b = null, bd = 1e9; for (const d of (Z.city && Z.city.doors) || []) { if (!d.area) continue; const q = hyp(d.x - P.x, d.z - P.z); if (q < bd) { bd = q; b = d; } } return b ? b.area : 'downtown'; }
Z.priceIdx = () => IDX[areaHere()] || 1;
Z.priceHere = (p) => Math.max(1, Math.round(p * Z.priceIdx()));

/* ================= money accessor: every change goes in the ledger ================= */
const EARN = ['Missions', 'Jobs', 'Business', 'Found cash', 'Other income'], SPEND = ['Food and shopping', 'Clothes', 'Cars', 'Property', 'Repairs', 'Fines and bills', 'Gifts and bribes', 'Other spending'];
let _m = Number.isFinite(S.money) ? S.money : 0, armed = false, pending = [];
Object.defineProperty(S, 'money', { configurable: true, enumerable: true, get: () => _m, set(v) { v = Math.round(Number.isFinite(v) ? v : _m); const d = v - _m; _m = v; if (d && armed) log(d); } });
function log(d, cat, label) { const e = { t: Date.now(), d, cat: cat || null, label: label || null }; if (!e.cat) pending.push(e); else commit(e); touch(); }
function commit(e) { if (!e.cat) e.cat = e.d > 0 ? 'Other income' : 'Other spending'; if (!e.label) e.label = e.cat; eco.ledger.push({ t: e.t, d: e.d, c: e.cat, l: e.label }); while (eco.ledger.length > 60) eco.ledger.shift(); const b = e.d > 0 ? eco.earn : eco.spend; b[e.cat] = (b[e.cat] || 0) + Math.abs(e.d); }
function classify(t, up) {
  if (up) { if (/complete!|DONE/i.test(t)) return ['Jobs', t.split(/ complete|\n/)[0]]; if (/Rent|takings|profit/i.test(t)) return ['Business', 'Shop profit']; if (/Cash bag/i.test(t)) return ['Found cash', 'Cash bag']; return null; }
  if (/^Bought .*Health/.test(t)) return ['Food and shopping', t.split('.')[0]]; if (/repair/i.test(t)) return ['Repairs', 'Repair']; if (/fine|BUSTED/i.test(t)) return ['Fines and bills', 'Police fine']; if (/Bill:|hospital/i.test(t)) return ['Fines and bills', 'Hospital bill']; if (/gave|bribe/i.test(t)) return ['Gifts and bribes', t.split('.')[0]]; if (/lawyer/i.test(t)) return ['Fines and bills', 'Lawyer']; return null;
}
function labelPending(cat, label, up) { const now = Date.now(); for (const e of pending) { if (!e.cat && now - e.t < 1500 && (up == null || (e.d > 0) === up)) { e.cat = cat; e.label = label; } } flush(false); }
function flush(all) { const now = Date.now(); const keep = []; for (const e of pending) { if (e.cat || all || now - e.t > 900) commit(e); else keep.push(e); } pending = keep; }
const tbox = document.querySelector('#toasts');
if (tbox) new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) { const t = (n.textContent || '').trim(); if (!t) continue; for (const up of [true, false]) { const c = classify(t, up); if (c) labelPending(c[0], c[1], up); } jobToast(t); if (/BUSTED/.test(t)) cleanT.arrested = true; } }).observe(tbox, { childList: true });
const spendNow = (cost, cat, label) => { pending.forEach((e) => { if (!e.cat) commit(e); }); pending = []; _m -= cost; commit({ t: Date.now(), d: -cost, cat, label }); touch(); saveNow(); };
const earnNow = (amt, cat, label) => { _m += amt; commit({ t: Date.now(), d: amt, cat, label }); touch(); };

/* ================= bank: savings, interest, auto-save ================= */
const bankMove = (n, to) => { n = Math.max(0, Math.min(n, to ? S.money : eco.bank)); if (!n) return Z.toast(to ? 'No cash to save.' : 'Nothing in savings.', 'warn'); _m += to ? -n : n; eco.bank += to ? n : -n; touch(); saveNow(); syncSv(); try { SFX.coins(); } catch { /* none */ } Z.toast((to ? 'Saved ' : 'Withdrew ') + fm(n), 'good'); };
Z.arrestFine = () => { const f = Math.round((S.money * 0.12 + 40 * Math.max(1, S.wanted || 1)) / 10) * 10; return clamp(f, 50, 3000); };
Z.hospitalBill = () => clamp(100 + Math.round(S.money * 0.05), 100, 1500);
function syncSv() { try { const sv = window.__extras5.sv; sv.bank = eco.bank; sv.owned = eco.props.slice(); } catch { /* none */ } }

/* ================= catalogues ================= */
const CARS = [['Old keke', 'keke', 2800, 'Slow, cheap, loud'], ['Used hatchback', 'hatch', 3500, 'Small and easy to park'], ['Family sedan', 'sedan', 8500, 'Solid daily driver'], ['Delivery van', 'van', 11000, 'Lots of space'], ['Work pickup', 'pickup', 14000, 'Tough on bad roads'], ['Big SUV', 'suv', 22000, 'Comfortable and strong'], ['Sport coupe', 'coupe', 38000, 'Fast and stylish'], ['Super sports car', 'sports', 85000, 'The fastest car in Zuri']];
const COLORS = [0xd8342b, 0x2f6fd8, 0x111111, 0xf0f0f0, 0xf2c14e, 0x2f9a55, 0x7a3fd0];
const PROPS = [
  { id: 'studio', n: 'Studio Apartment', cost: 18000, slots: 1, area: 'home', kind: 'house', d: '+1 garage slot. Free rest and heal.' },
  { id: 'house', n: 'Family House', cost: 55000, slots: 3, area: 'school', kind: 'house', d: '+3 garage slots. Free rest and heal.' },
  { id: 'villa', n: 'Beach Villa', cost: 140000, slots: 5, area: 'beach', kind: 'house', d: '+5 garage slots. Free rest and heal.' },
  { id: 'shop1', n: 'Corner Shop', cost: 30000, inc: 220, area: 'market', kind: 'shop', d: 'Earns about $220 a day. Collect at the shop.' },
  { id: 'shop2', n: 'Mini-mart', cost: 80000, inc: 650, area: 'supermarket', kind: 'shop', d: 'Earns about $650 a day. Collect at the shop.' },
];
const CLOTHES = [
  ['t1', 'top', 'Market singlet', 12, 0xd8342b, 'Budget'], ['t2', 'top', 'Plain white tee', 18, 0xffffff, 'Budget'], ['t3', 'top', 'Street hoodie', 40, 0x2b3a5c, 'Budget'],
  ['t4', 'top', 'Ankara shirt', 95, 0xf2c14e, 'Boutique'], ['t5', 'top', 'Cotton polo', 120, 0x2f9a55, 'Boutique'], ['t6', 'top', 'Leather jacket', 380, 0x111111, 'Boutique'],
  ['t7', 'top', 'Designer blazer', 950, 0x7a3fd0, 'Designer'], ['t8', 'top', 'Silk agbada', 2400, 0xf5e6b8, 'Designer'],
  ['b1', 'bottom', 'Old shorts', 10, 0x3a6fe0, 'Budget'], ['b2', 'bottom', 'Jeans', 45, 0x2b3a5c, 'Budget'], ['b3', 'bottom', 'Cargo trousers', 70, 0x6b4a2b, 'Boutique'],
  ['b4', 'bottom', 'Tailored trousers', 260, 0x20242c, 'Boutique'], ['b5', 'bottom', 'White linen suit trousers', 700, 0xeeeeee, 'Designer'], ['b6', 'bottom', 'Designer slim fit', 1500, 0x8a1f1f, 'Designer'],
];
const clothesById = (id) => CLOTHES.find((c) => c[0] === id);
const carValue = (c) => { const base = (CARS.find((x) => x[1] === c.type) || [0, 0, 3000])[2]; return Math.round(base * 0.5 * (1 - (c.dmg || 0) / 150)); };

/* ================= owned cars: saved in the garage, remembered where you parked ================= */
const live = new Map(); // id -> car object
const doors = () => (Z.city && Z.city.doors) || [];
const homeDoor = () => Z.city && Z.city.homeDoor;
const propDoor = (p) => { const l = doors().filter((d) => d.area === p.area && d !== homeDoor()); return l.find((d) => d.name) || l[0] || doors().find((d) => d.area === p.area); };
function garageBase() { const hp = eco.props.map((id) => PROPS.find((p) => p.id === id)).filter((p) => p && p.kind === 'house').pop(); const d = hp ? propDoor(hp) : homeDoor(); return d || homeDoor(); }
const capacity = () => 2 + eco.props.reduce((s, id) => s + ((PROPS.find((p) => p.id === id) || {}).slots || 0), 0);
function freeSlot(cx, cz, avoid) {
  for (let R = 8; R < 40; R += 4) for (let k = 0; k < 20; k++) { const a = k * 0.314 + R * 0.7, x = cx + Math.cos(a) * R, z = cz + Math.sin(a) * R; if (Z.blocked(x, z, 2.6)) continue; if (live.size && [...live.values()].some((c) => hyp(c.x - x, c.z - z) < 6.5)) continue; if (avoid && hyp(avoid.x - x, avoid.z - z) < 6.5) continue;
    const rx = Z.city.ROADS_X, rz = Z.city.ROADS_Z; if (rx.some((r) => Math.abs(x - r) < 7) || rz.some((r) => Math.abs(z - r) < 7)) continue; return [x, z]; }
  return null;
}
function spawnOwned(rec) {
  if (live.has(rec.id)) return live.get(rec.id);
  if (rec.x == null) { const b = garageBase(); const s = b && freeSlot(b.x, b.z + (b.face || 1) * 6); if (!s) return null; rec.x = s[0]; rec.z = s[1]; rec.yaw = Math.PI / 2; }
  const c = Z.carObj(rec.color, rec.x, rec.z, rec.yaw || 0, rec.type); c.owned = rec.id; c.parked = true; c.dmg = rec.dmg || 0; c.name = rec.name; c.m.position.set(rec.x, c.m.position.y, rec.z); Z.parked().push(c);
  const alongX = Math.abs(Math.sin(c.yaw)) > 0.7, bx = { x: c.x, z: c.z, hw: alongX ? 2.25 : 1.05, hd: alongX ? 1.05 : 2.25, car: c }; try { Z.getWorld().boxes.push(c.box = bx); } catch { /* none */ }
  live.set(rec.id, c); return c;
}
function syncCars() { for (const rec of eco.cars) { const c = live.get(rec.id); if (c) { rec.x = c.x; rec.z = c.z; rec.yaw = c.yaw; rec.dmg = Math.round(c.dmg || 0); } } }
function buyCar(ci, col) {
  const [name, type, price] = CARS[ci]; if (eco.cars.length >= capacity()) return Z.toast('Your garage is full (' + eco.cars.length + '/' + capacity() + '). Sell a car or buy a bigger house.', 'warn');
  if (S.money < price) return Z.toast('You need ' + fm(price) + '. Do more missions and jobs.', 'warn');
  const lot = sites.motors, rec = { id: eco.nextId++, type, color: col, name, dmg: 0 };
  spendNow(price, 'Cars', 'Bought ' + name); if (lot) { rec.x = lot.fx; rec.z = lot.fz; rec.yaw = lot.fyaw; } eco.cars.push(rec); const c = spawnOwned(rec); saveNow();
  try { SFX.chime(); } catch { /* none */ } Z.toast('You bought a ' + name + '! It is parked in front, and saved in your garage.', 'good'); closeModal(); return c;
}
function sellCar(id) { const i = eco.cars.findIndex((c) => c.id === id); if (i < 0) return; syncCars(); const rec = eco.cars[i], c = live.get(id), v = carValue(rec); if (c && S.inCar === c) return Z.toast('Get out of the car first.', 'warn'); earnNow(v, 'Cars', 'Sold ' + rec.name);
  if (c) { Z.scene.remove(c.m); const pk = Z.parked(), k = pk.indexOf(c); if (k >= 0) pk.splice(k, 1); try { const bs = Z.getWorld().boxes, j = bs.indexOf(c.box); if (j >= 0) bs.splice(j, 1); } catch { /* none */ } live.delete(id); } eco.cars.splice(i, 1); saveNow(); Z.toast('Sold ' + rec.name + ' for ' + fm(v), 'good'); }
function bringCar(id) { const c = live.get(id), rec = eco.cars.find((x) => x.id === id); if (!c || !rec) return; if (S.inCar === c) return Z.toast('You are in it.', 'warn'); if (hyp(c.x - P.x, c.z - P.z) < 25) return Z.toast('It is already close. Look around.', 'good'); if (S.money < 40) return Z.toast('Delivering your car costs $40.', 'warn');
  const ang = P.yaw, s = freeSlot(P.x + Math.sin(ang) * 10, P.z + Math.cos(ang) * 10, null) || freeSlot(P.x, P.z, null); if (!s) return Z.toast('No space near you. Move to a wider street.', 'warn'); spendNow(40, 'Cars', 'Car delivery');
  c.x = s[0]; c.z = s[1]; c.yaw = ang + Math.PI / 2; c.v = 0; c.m.position.set(c.x, c.m.position.y, c.z); c.m.rotation.y = c.yaw - Math.PI / 2; if (c.box) { c.box.x = c.x; c.box.z = c.z; } Z.toast('Your ' + rec.name + ' is parked close to you.', 'good'); }
Z.repairCost = (c) => { const base = Math.ceil((c.dmg || 0) * 1.2); if (!c.owned) return base; const rec = eco.cars.find((x) => x.id === c.owned), v = rec ? (CARS.find((q) => q[1] === rec.type) || [0, 0, 3000])[2] : 3000; const disc = 1 - Math.min(0.4, 0.08 * ((jobLvl('mechanic')) - 1)); return Math.ceil(base * (1 + v / 4000) * disc); };

/* ================= clothes ================= */
let wornKey = '';
const myName = () => (S.name === 'Lucia' ? 'Lucia' : 'Jason');
function wearApply(force) { const u = P.a && P.a.u; if (!u) return; const w = eco.worn[myName()] || {}; const key = myName() + (w.top || '') + (w.bottom || '') + (P.a === wornKey.a ? '' : 'x'); if (!force && wornKey.k === key && wornKey.a === P.a) return; wornKey = { k: key, a: P.a };
  try { const t = w.top && clothesById(w.top), b = w.bottom && clothesById(w.bottom); if (t && u.tintTop) u.tintTop(t[4]); if (b && u.tintBottom) u.tintBottom(b[4]); } catch { /* none */ } }
function buyClothes(id) { const c = clothesById(id); if (!c) return; if (eco.wardrobe.includes(id)) return wearClothes(id); if (S.money < c[3]) return Z.toast('That costs ' + fm(c[3]) + '.', 'warn'); spendNow(c[3], 'Clothes', 'Bought ' + c[2]); eco.wardrobe.push(id); wearClothes(id); try { SFX.coins(); } catch { /* none */ } Z.toast('Bought and wearing: ' + c[2], 'good'); }
function wearClothes(id) { const c = clothesById(id); if (!c) return; (eco.worn[myName()] = eco.worn[myName()] || {})[c[1]] = id; touch(); wearApply(true); drawModal(); }

/* ================= jobs: levels, bonus, shift streak ================= */
const JOBS = { taxi: 'Taxi driver', delivery: 'Delivery rider', market: 'Market helper', mechanic: 'Mechanic', ambulance: 'Ambulance driver', police: 'Police helper', race: 'Street racer' };
const jobLvl = (k) => Math.min(6, 1 + Math.floor(((eco.job[k] || {}).n || 0) / 4));
let lastJob = { k: '', t: 0, s: 0 };
function jobDone(k, amt, already) {
  const j = eco.job[k] = eco.job[k] || { n: 0, earn: 0 }; const lv = jobLvl(k); let bonus = Math.round(amt * 0.10 * (lv - 1)); j.n++; j.earn += amt + bonus;
  if (!already) earnNow(amt, 'Jobs', JOBS[k] + ' pay'); if (bonus) earnNow(bonus, 'Jobs', JOBS[k] + ' level bonus');
  const now = Date.now(); lastJob.s = lastJob.k === k && now - lastJob.t < 480000 ? lastJob.s + 1 : 0; lastJob.k = k; lastJob.t = now; let st = 0; if (lastJob.s >= 1) { st = 30 * Math.min(5, lastJob.s); earnNow(st, 'Jobs', 'Shift streak bonus'); }
  Z.toast(JOBS[k] + (bonus ? ' level ' + lv + ': +' + fm(bonus) + ' bonus.' : '.') + (st ? ' Shift streak +' + fm(st) + '.' : ''), 'good'); const nl = jobLvl(k); if (nl > lv) Z.toast('\u2B50 ' + JOBS[k] + ' level ' + nl + '! Pay +' + (nl - 1) * 10 + '%', 'good'); touch(); saveNow();
}
function jobToast(t) { const m = t.match(/^(.+?) complete! \+\$(\d+)/); if (!m) return; const k = /taxi/i.test(m[1]) ? 'taxi' : /deliver/i.test(m[1]) ? 'delivery' : /race/i.test(m[1]) ? 'race' : null; if (k) jobDone(k, +m[2], true); }
new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) { if (n.nodeType !== 1 || !n.classList || !n.classList.contains('mcard')) continue; const tx = (n.textContent || ''); const r = tx.match(/^\s*(.+?) DONE/i); if (!r) continue; const k = /taxi/i.test(r[1]) ? 'taxi' : /deliver/i.test(r[1]) ? 'delivery' : /ambulance/i.test(r[1]) ? 'ambulance' : /police/i.test(r[1]) ? 'police' : /race/i.test(r[1]) ? 'race' : null; const am = tx.match(/Money\s*\+\$([\d,]+)/); if (k && am) { labelPending('Jobs', r[1] + ' pay', true); jobDone(k, +am[1].replace(/,/g, ''), true); } } }).observe(document.body, { childList: true });

/* ================= clean mission bonus ================= */
let cleanT = { id: -1, minHp: 100, fails: 0, arrested: false }, lastBonus = null;
function trackClean() { const e = E19(); const r = e && e.run; if (!r || !r.m) return; if (cleanT.id !== r.m.id) cleanT = { id: r.m.id, minHp: 100, fails: 0, arrested: false }; if (S.hp > 0) cleanT.minHp = Math.min(cleanT.minHp, S.hp); }
(function hookMissions() {
  const c = window.__camp; if (!c) return; const md = c.missionDone; c.missionDone = function (m) {
    try { labelPending('Missions', m.t, true); const r = E19().run; const clean = r && (r.peak || 0) === 0 && cleanT.id === m.id && cleanT.fails === 0 && !cleanT.arrested && cleanT.minHp >= 40;
      if (clean) { const b = Math.min(3000, Math.max(100, Math.round(m.reward * (0.10 + 0.03 * Math.min(5, eco.clean)) / 10) * 10)); eco.clean++; earnNow(b, 'Missions', 'Clean mission bonus: ' + m.t); lastBonus = { id: m.id, b, s: eco.clean }; Z.toast('\u2728 Clean mission! Bonus +' + fm(b), 'good'); }
      else { eco.clean = 0; lastBonus = { id: m.id, b: 0, s: 0 }; } touch(); saveNow(); } catch { /* none */ }
    return md && md.apply(this, arguments); };
  const nf = c.noteFail; c.noteFail = function () { try { cleanT.fails++; } catch { /* none */ } return nf && nf.apply(this, arguments); };
  window.__ecoRows = (m) => (lastBonus && lastBonus.id === m.id ? (lastBonus.b ? [['Clean bonus', '+' + fm(lastBonus.b) + '  (streak ' + lastBonus.s + ')', 'up']] : [['Clean bonus', 'none: stay clean next time', 'dn']]) : []);
})();

/* ================= modal ================= */
const css = document.createElement('style');
css.textContent = '#ecoBox{position:fixed;inset:0;z-index:70;display:none;place-items:center;background:rgba(0,0,0,.6)}#ecoBox .bx{width:min(460px,94vw);max-height:86vh;overflow:auto;background:#12161f;border:1px solid #ffd40077;border-radius:18px;padding:14px;color:#fff;font:15px system-ui}'
  + '#ecoBox h3{margin:0 0 4px;font:800 20px system-ui;color:#ffd400}#ecoBox small{color:#9aa8b8;display:block}#ecoBox .it{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:6px 0;padding:10px;border:1px solid #ffffff1f;border-radius:12px;background:#1b2130}'
  + '#ecoBox button,.ecoB{padding:9px 12px;border:0;border-radius:10px;background:#2a3246;color:#fff;font:700 14px system-ui}#ecoBox button.y{background:#ffd400;color:#111}#ecoBox button.g{background:#1c6b34}#ecoBox button:disabled{opacity:.4}'
  + '#ecoBox .sw{display:inline-block;width:22px;height:22px;border-radius:50%;border:2px solid #fff5;margin:0 2px;vertical-align:middle}#ecoBox .sw.on{border-color:#ffd400;transform:scale(1.2)}'
  + '#ecoHint{position:fixed;left:50%;bottom:calc(120px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:18;display:none;background:#12161fe6;border:1px solid #ffd40088;border-radius:14px;padding:9px 16px;color:#fff;font:700 15px system-ui;pointer-events:none}'
  + '#ecoGame .tap{font-size:30px;padding:12px 6px}#ecoGame .bar{height:10px;border-radius:6px;background:#ffffff22;overflow:hidden;margin:6px 0}#ecoGame .bar u{display:block;height:100%;background:#ffd400}';
document.head.appendChild(css);
const box = document.createElement('div'); box.id = 'ecoBox'; box.innerHTML = '<div class="bx"></div>'; document.body.appendChild(box); const bx = box.querySelector('.bx');
const hint = document.createElement('div'); hint.id = 'ecoHint'; document.body.appendChild(hint);
let draw = null, selCol = COLORS[0], tabSel = 'Budget';
function openModal(fn) { draw = fn; Z.frozen = true; box.style.display = 'grid'; drawModal(); }
function closeModal() { box.style.display = 'none'; draw = null; Z.frozen = false; }
function drawModal() { if (draw) { bx.innerHTML = draw(); } }
box.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (!b) { if (e.target === box) closeModal(); return; } const a = b.dataset.a, v = b.dataset.v; try {
  if (a === 'x') closeModal(); else if (a === 'col') { selCol = +v; drawModal(); } else if (a === 'buycar') { buyCar(+v, selCol); drawModal(); } else if (a === 'buyprop') { buyProp(v); drawModal(); } else if (a === 'gps') { gps(v); closeModal(); }
  else if (/^wr5/.test(a)) { window.__extras52 && window.__extras52.act(a, v); drawModal(); } else if (/^hair/.test(a)) { window.__extras50 && window.__extras50.act(a, v); drawModal(); } else if (a === 'tier') { tabSel = v; drawModal(); } else if (a === 'buycl') { buyClothes(v); drawModal(); } else if (a === 'repair') { repairMine(); drawModal(); } else if (a === 'work') { closeModal(); startWork(v); } } catch (er) { window.__e43 = String(er && er.stack || er); } });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && draw) closeModal(); });

/* ================= properties ================= */
function buyProp(id) { const p = PROPS.find((x) => x.id === id); if (!p || eco.props.includes(id)) return; if (S.money < p.cost) return Z.toast('You need ' + fm(p.cost) + '. Save up with missions and jobs.', 'warn'); spendNow(p.cost, 'Property', 'Bought ' + p.n); eco.props.push(id); eco.till[id] = 0; syncSv(); saveNow(); try { SFX.chime(); } catch { /* none */ } Z.toast('\u{1F3E0} You now own the ' + p.n + '!', 'good'); buildPropMarks(); }
const propMarks = {};
function buildPropMarks() { for (const id of eco.props) { if (propMarks[id]) continue; const p = PROPS.find((x) => x.id === id), d = p && propDoor(p); if (!d) continue; const g = new T.Group(); const ring = new T.Mesh(new T.TorusGeometry(1.1, 0.09, 8, 28), new T.MeshBasicMaterial({ color: p.kind === 'shop' ? 0xffd400 : 0x33dd77 })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.15; g.add(ring, tag(p.n + (p.kind === 'shop' ? ' (yours)' : ' (yours)'), 0x0d3b22, 6, 1.1, 3.4)); const x = d.x, z = d.z + (d.face || 1) * 5.5; g.position.set(x, 0.05, z); Z.scene.add(g); propMarks[id] = { g, x, z, p }; } }
function tag(text, bg, w, h, y) { const cv = document.createElement('canvas'); cv.width = 512; cv.height = Math.round(512 * h / w); const c = cv.getContext('2d'); c.fillStyle = '#' + bg.toString(16).padStart(6, '0'); c.fillRect(0, 0, cv.width, cv.height); c.strokeStyle = '#ffd400'; c.lineWidth = 8; c.strokeRect(6, 6, cv.width - 12, cv.height - 12); c.fillStyle = '#fff'; let fs = 64; c.font = '800 ' + fs + 'px system-ui'; while (c.measureText(text).width > cv.width - 40 && fs > 20) { fs -= 4; c.font = '800 ' + fs + 'px system-ui'; } c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, cv.width / 2, cv.height / 2); const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: new T.CanvasTexture(cv), side: T.DoubleSide })); m.position.y = y; return m; }
function gps(id) { const s = sites[id]; if (s) { Z.setWaypoint(s.x, s.z, s.n); Z.toast('GPS set: ' + s.n, 'good'); return; } const p = PROPS.find((x) => x.id === id); if (p) { const d = propDoor(p); if (d) { Z.setWaypoint(d.x, d.z + (d.face || 1) * 5.5, p.n); Z.toast('GPS set: ' + p.n, 'good'); } } }
function useProp(pm) { const p = pm.p; if (p.kind === 'shop') { const t = Math.floor(eco.till[p.id] || 0); if (t < 1) return Z.toast('The till is empty. Profit comes each morning.', 'warn'); eco.till[p.id] = 0; earnNow(t, 'Business', p.n + ' takings'); saveNow(); try { SFX.coins(); } catch { /* none */ } Z.toast('Collected ' + fm(t) + ' from ' + p.n, 'good'); }
  else { S.hp = 100; saveNow(); Z.toast('You rest at your ' + p.n + '. Health full. Game saved.', 'good'); } }

/* ================= world sites ================= */
const sites = {}; let sitesBuilt = false;
const placed = [];
function lotNear(anchor, w, d) {
  const rx = Z.city.ROADS_X, rz = Z.city.ROADS_Z, B = Z.city.BOUNDS; const ok = (cx, cz) => { if (cx - w / 2 < B.x0 + 20 || cx + w / 2 > B.x1 - 20 || cz - d / 2 < B.z0 + 20 || cz + d / 2 > B.z1 - 60) return false; for (const q of placed) if (Math.abs(q[0] - cx) < (q[2] + w) / 2 + 3 && Math.abs(q[1] - cz) < (q[3] + d) / 2 + 3) return false;
    for (let x = cx - w / 2; x <= cx + w / 2 + 0.1; x += 2.5) for (let z = cz - d / 2; z <= cz + d / 2 + 0.1; z += 2.5) { if (Z.blocked(x, z, 1.0)) return false; if (rx.some((r) => Math.abs(x - r) < 6.5) || rz.some((r) => Math.abs(z - r) < 6.5)) return false; } return true; };
  for (let R = 10; R < 260; R += 5) for (let k = 0; k < 36; k++) { const a = k * Math.PI / 18, cx = anchor.x + Math.cos(a) * R, cz = anchor.z + Math.sin(a) * R; if (ok(cx, cz)) { placed.push([cx, cz, w, d]); return [cx, cz]; } }
  return null;
}
function makeSite(id, n, area, w, d, col, build) {
  const dr = doors().filter((q) => q.area === area && q.name)[0] || doors()[0]; const lot = lotNear(dr, w, d); if (!lot) { sites[id] = null; return; }
  const g = new T.Group(); g.position.set(lot[0], 0, lot[1]); const slab = new T.Mesh(new T.BoxGeometry(w, 0.1, d), new T.MeshStandardMaterial({ color: 0x4a4f58, roughness: 0.95 })); slab.position.y = 0.06; g.add(slab);
  const post = (x, z, h) => { const p = new T.Mesh(new T.BoxGeometry(0.25, h, 0.25), new T.MeshStandardMaterial({ color: 0x333a44 })); p.position.set(x, h / 2, z); g.add(p); };
  post(-w / 2 + 0.4, -d / 2 + 0.4, 5.2); post(w / 2 - 0.4, -d / 2 + 0.4, 5.2); const sign = tag(n, col, w - 1.5, 1.6, 5.0); sign.position.z = -d / 2 + 0.4; g.add(sign);
  const ring = new T.Mesh(new T.TorusGeometry(1.2, 0.1, 8, 28), new T.MeshBasicMaterial({ color: new T.Color(0.9, 2.2, 0.5) })); ring.rotation.x = Math.PI / 2; ring.position.set(0, 0.2, d / 2 - 2.2); g.add(ring);
  Z.scene.add(g); const s = { id, n, x: lot[0], z: lot[1] + d / 2 - 2.2, cx: lot[0], cz: lot[1], w, d, g, items: [], ring }; sites[id] = s; if (build) build(s, g);
  try { Z.getWorld().boxes.push({ x: lot[0], z: lot[1] - d / 2 + 0.6, hw: w / 2 - 0.5, hd: 0.5 }); } catch { /* none */ }
}
const dummy = (s, o, x, z, yaw) => { const e = Z.person(o); e.nm = 'Seller'; e.kind = 'static'; e.r = 0.45; e.place(s.cx + x, s.cz + z, yaw || 0); e.sync(); s.items.push(e.g); return e; };
function buildSites() {
  if (sitesBuilt || !Z.city || !doors().length) return; sitesBuilt = true;
  makeSite('motors', 'ZURI MOTORS', 'downtown', 28, 14, 0x7a1f2b, (s, g) => { s.fx = s.cx + 11; s.fz = s.cz + 12; s.fyaw = 0; CARS.slice(2, 8).forEach((cr, i) => { if (i > 3) return; const col = COLORS[i % COLORS.length]; const c = Z.carObj(col, s.cx - 10 + i * 6.2, s.cz - 2, Math.PI / 2, cr[1]); c.parked = false; c.display = true; s.items.push(c.m); const t = tag(cr[0] + ' ' + fm(cr[2]), 0x111111, 5, 0.7, 2.4); t.position.set(c.x - s.cx, 2.4, c.z - s.cz + 0.0); t.rotation.y = 0; g.add(t); try { Z.getWorld().boxes.push({ x: c.x, z: c.z, hw: 2.3, hd: 1.1 }); } catch { /* none */ } }); dummy(s, { female: false, skin: 0x6b4128, shirt: 0xffffff, hair: 0x0a0a0a, pants: 0x20242c, scale: 1 }, 9, 5, Math.PI); });
  makeSite('estates', 'ZURI ESTATES', 'bank', 18, 12, 0x1a4d7a, (s, g) => { PROPS.forEach((p, i) => { const b = new T.Mesh(new T.BoxGeometry(1.6, 1.2 + (p.kind === 'house' ? 0.8 : 0), 1.6), new T.MeshStandardMaterial({ color: p.kind === 'shop' ? 0xe0b43c : 0xe8e0d0 })); b.position.set(-6 + i * 3, 0.7, -1); g.add(b); const r = new T.Mesh(new T.ConeGeometry(1.4, 0.9, 4), new T.MeshStandardMaterial({ color: 0xa8402a })); r.position.set(-6 + i * 3, 1.9 + (p.kind === 'house' ? 0.6 : 0), -1); r.rotation.y = Math.PI / 4; g.add(r); }); dummy(s, { female: true, skin: 0x8d5a3a, shirt: 0x1a4d7a, hair: 0x15110f, pants: 0x20242c, scale: 1 }, 5, 2, Math.PI); });
  makeSite('boutique', 'ZURI FASHION', 'market', 18, 12, 0x6a1b6a, (s, g) => { [[-5, 0xd8342b], [-2.5, 0x2f6fd8], [0, 0xf2c14e]].forEach(([x, c], i) => dummy(s, { female: i % 2 === 0, skin: pick([0x8d5a3a, 0x6b4128]), shirt: c, hair: 0x15110f, pants: pick([0x20242c, 0x2b3a5c]), scale: 1 }, x, -2, 0)); });
  makeSite('salon', 'ZURI BARBER & SALON', 'downtown', 16, 11, 0x1f6a6a, (s, g) => { dummy(s, { female: false, skin: 0x6b4128, shirt: 0x222222, hair: 0x0a0a0a, pants: 0x20242c, scale: 1 }, -3, 1, Math.PI); dummy(s, { female: true, skin: 0x8d5a3a, shirt: 0xe05aa0, hair: 0x0a0a0a, pants: 0x20242c, scale: 1 }, 3, 1, Math.PI); const ch = new T.Mesh(new T.BoxGeometry(1.1, 0.9, 1.1), new T.MeshStandardMaterial({ color: 0xaa2222 })); ch.position.set(0, 0.5, -1.2); g.add(ch); });
  makeSite('garage', "MIKE'S AUTO GARAGE", 'hotel', 18, 12, 0x8a5a14, (s, g) => { const lift = new T.Mesh(new T.BoxGeometry(5, 0.5, 3), new T.MeshStandardMaterial({ color: 0xcc8a1a })); lift.position.set(-4, 0.3, -1); g.add(lift); const tb = new T.Mesh(new T.BoxGeometry(1.4, 1, 0.8), new T.MeshStandardMaterial({ color: 0xc0392b })); tb.position.set(4, 0.6, -2); g.add(tb); dummy(s, { female: false, skin: 0x4a2c1a, shirt: 0x2f6fd8, hair: 0x0a0a0a, pants: 0x1b1b22, scale: 1.02 }, 3, 1, Math.PI); });
  makeSite('stall', 'MARKET STALL: HELPER NEEDED', 'market', 16, 11, 0x2f7a3a, (s, g) => { const can = new T.Mesh(new T.BoxGeometry(6, 0.2, 3), new T.MeshStandardMaterial({ color: 0xe0b43c })); can.position.set(0, 3, -0.5); g.add(can); const ct = new T.Mesh(new T.BoxGeometry(5, 1, 1.2), new T.MeshStandardMaterial({ color: 0x8a5a2a })); ct.position.set(0, 0.6, -0.5); g.add(ct); [[-2.3, 0xd8342b], [-0.8, 0x2f9a55], [0.8, 0xf2c14e], [2.3, 0x7a3fd0]].forEach(([x, c]) => { const b = new T.Mesh(new T.BoxGeometry(0.9, 0.5, 0.7), new T.MeshStandardMaterial({ color: c })); b.position.set(x, 1.35, -0.5); g.add(b); }); dummy(s, { female: true, skin: 0x6b4128, shirt: 0xd8342b, hair: 0x15110f, pants: 0x2b2b35, scale: 1 }, 0, -2.2, 0); });
  Object.values(sites).forEach((s) => { if (s) s.items.push(s.g); });
}
function lodSites() { for (const s of Object.values(sites)) { if (!s) continue; const near = hyp(s.x - P.x, s.z - P.z) < 260; s.g.visible = near; s.items.forEach((o) => { if (o !== s.g) o.visible = near; }); } for (const m of Object.values(propMarks)) m.g.visible = hyp(m.x - P.x, m.z - P.z) < 200; }

/* ---- site screens ---- */
const swatches = () => COLORS.map((c) => '<span class="sw' + (c === selCol ? ' on' : '') + '" data-a="col" data-v="' + c + '" style="background:#' + c.toString(16).padStart(6, '0') + '"></span>').join('');
const screens = {
  motors: () => '<h3>Zuri Motors</h3><small>Garage ' + eco.cars.length + '/' + capacity() + ' &middot; You have ' + fm(S.money) + '. Prices are high. Do missions to afford the good ones.</small><div style="margin:8px 0">Colour: ' + swatches() + '</div>' + CARS.map((c, i) => '<div class="it"><div><b>' + c[0] + '</b><small>' + c[3] + '</small></div><button class="' + (S.money >= c[2] ? 'y' : '') + '" data-a="buycar" data-v="' + i + '">' + fm(c[2]) + '</button></div>').join('') + '<button data-a="x" style="width:100%;margin-top:8px">Close</button>',
  estates: () => '<h3>Zuri Estates</h3><small>Houses give garage space. Shops earn money every morning.</small>' + PROPS.map((p) => '<div class="it"><div><b>' + p.n + '</b><small>' + p.d + '</small></div>' + (eco.props.includes(p.id) ? '<button class="g" data-a="gps" data-v="' + p.id + '">Owned: GPS</button>' : '<button class="' + (S.money >= p.cost ? 'y' : '') + '" data-a="buyprop" data-v="' + p.id + '">' + fm(p.cost) + '</button>') + '</div>').join('') + '<button data-a="x" style="width:100%;margin-top:8px">Close</button>',
  boutique: () => { const w = eco.worn[myName()] || {}; return '<h3>Zuri Fashion</h3><small>' + myName() + ' &middot; You have ' + fm(S.money) + '. Bought clothes are yours forever.</small><div style="display:flex;gap:6px;margin:8px 0">' + ['Budget', 'Boutique', 'Designer', 'Style'].map((t) => '<button class="' + (t === tabSel ? 'y' : '') + '" style="flex:1" data-a="tier" data-v="' + t + '">' + t + '</button>').join('') + '</div>' + CLOTHES.filter((c) => c[5] === tabSel).map((c) => { const own = eco.wardrobe.includes(c[0]), on = w[c[1]] === c[0]; return '<div class="it"><div><span class="sw" style="background:#' + c[4].toString(16).padStart(6, '0') + '"></span> <b>' + c[2] + '</b><small>' + (c[1] === 'top' ? 'Top' : 'Trousers') + (own ? ' &middot; owned' : '') + '</small></div><button class="' + (on ? 'g' : own || S.money >= c[3] ? 'y' : '') + '" data-a="buycl" data-v="' + c[0] + '">' + (on ? 'Wearing' : own ? 'Wear' : fm(c[3])) + '</button></div>'; }).join('') + (tabSel === 'Style' && window.__extras52 ? window.__extras52.body() : '') + '<button data-a="x" style="width:100%;margin-top:8px">Close</button>'; },
  salon: () => (window.__extras50 ? window.__extras50.screen() : '<h3>Salon</h3><button data-a="x">Close</button>'),
  garage: () => { syncCars(); const lv = jobLvl('mechanic'); return '<h3>Mike\'s Auto Garage</h3><small>Mechanic level ' + lv + ' &middot; repairs cost ' + Math.round(Math.min(40, 8 * (lv - 1))) + '% less</small>' + (eco.cars.length ? eco.cars.map((c) => { const o = live.get(c.id); const cost = o ? Z.repairCost(o) : 0; return '<div class="it"><div><b>' + c.name + '</b><small>Damage ' + (c.dmg || 0) + '%' + (o && hyp(o.x - P.x, o.z - P.z) > 30 ? ' &middot; bring it here' : '') + '</small></div><button ' + ((c.dmg || 0) < 3 || !o || hyp(o.x - P.x, o.z - P.z) > 30 ? 'disabled' : 'class="y"') + ' data-a="repair" data-v="' + c.id + '">Repair ' + fm(cost) + '</button></div>'; }).join('') : '<small style="margin:8px 0">You do not own a car yet. Buy one at Zuri Motors.</small>') + '<div class="it"><div><b>Work here</b><small>Fix 3 customer cars. Pays about $80 each.</small></div><button class="y" data-a="work" data-v="mechanic">Start shift</button></div><button data-a="x" style="width:100%;margin-top:8px">Close</button>'; },
  stall: () => '<h3>Market stall</h3><small>Serve customers fast. Tap the right items before they get angry.</small><div class="it"><div><b>Helper shift</b><small>8 customers. Level ' + jobLvl('market') + ' pay bonus +' + (jobLvl('market') - 1) * 10 + '%</small></div><button class="y" data-a="work" data-v="market">Start shift</button></div><button data-a="x" style="width:100%;margin-top:8px">Close</button>',
};
function repairMine() { const b = box.querySelector('[data-a="repair"]'); /* handled by dataset on click */ }
box.addEventListener('click', (e) => { const b = e.target.closest('[data-a="repair"]'); if (!b) return; const id = +b.dataset.v, o = live.get(id); if (!o) return; const cost = Z.repairCost(o); if (S.money < cost) return Z.toast('Repair costs ' + fm(cost) + '.', 'warn'); spendNow(cost, 'Repairs', 'Repaired ' + o.name); o.dmg = 0; try { SFX.coins(); } catch { /* none */ } Z.toast('Repaired for ' + fm(cost), 'good'); syncCars(); saveNow(); drawModal(); }, true);

/* ================= jobs: market helper and mechanic mini games ================= */
const gbox = document.createElement('div'); gbox.id = 'ecoGame'; gbox.style.cssText = 'position:fixed;inset:0;z-index:75;display:none;place-items:center;background:rgba(0,0,0,.7)'; gbox.innerHTML = '<div class="bx" style="width:min(440px,94vw);background:#12161f;border:1px solid #ffd40077;border-radius:18px;padding:14px;color:#fff;font:15px system-ui"></div>'; document.body.appendChild(gbox); const gb = gbox.querySelector('.bx');
const ITEMS = [['Water', '\u{1F4A7}', 5], ['Zobo', '\u{1F377}', 6], ['Bread', '\u{1F35E}', 8], ['Suya', '\u{1F362}', 15], ['Corn', '\u{1F33D}', 7], ['Akara', '\u{1F95C}', 9]];
let gtimer = null; const gend = () => { clearInterval(gtimer); gbox.style.display = 'none'; Z.frozen = false; };
function startWork(k) { if (k === 'market') marketShift(); else if (k === 'mechanic') mechShift(); }
function marketShift() {
  Z.frozen = true; gbox.style.display = 'grid'; const N = 8; let n = 0, total = 0, served = 0, cust = null, tmr = 0;
  const next = () => { if (n >= N) return finish(); n++; const it = ITEMS[Math.floor(Math.random() * ITEMS.length)]; cust = { it, q: 1 + Math.floor(Math.random() * 3), got: 0, err: 0, pat: Math.max(4.5, 8 - n * 0.2) }; tmr = cust.pat; render(); };
  const render = () => { if (!cust) return; gb.innerHTML = '<h3 style="margin:0;color:#ffd400">Market helper &middot; customer ' + n + ' of ' + N + '</h3><small style="color:#9aa8b8">Earned so far ' + fm(total) + '</small><div style="font:800 22px system-ui;margin:10px 0">"I want ' + cust.q + ' ' + cust.it[0] + ' ' + cust.it[1] + ', please."</div><div class="bar"><u style="width:' + Math.max(0, tmr / cust.pat * 100) + '%"></u></div><div style="font:700 16px system-ui">Given: ' + cust.got + ' of ' + cust.q + '</div><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px">' + ITEMS.map((x, i) => '<button class="ecoB tap" data-i="' + i + '" style="background:#2a3246">' + x[1] + '<br><small style="font-size:12px">' + x[0] + '</small></button>').join('') + '</div>'; };
  const finish = () => { clearInterval(gtimer); const pay = Math.round(total); gb.innerHTML = '<h3 style="margin:0;color:#ffd400">Shift finished</h3><div style="font:700 18px system-ui;margin:10px 0">You served ' + served + ' of ' + N + ' customers.<br>Pay: ' + fm(pay) + '</div><button class="ecoB" id="gdone" style="background:#ffd400;color:#111;width:100%">Collect</button>'; gb.querySelector('#gdone').onclick = () => { gend(); if (pay > 0) jobDone('market', pay); else Z.toast('No customers served. Try again.', 'warn'); }; };
  gb.onclick = (e) => { const b = e.target.closest('[data-i]'); if (!b || !cust) return; const it = ITEMS[+b.dataset.i]; if (it === cust.it) { cust.got++; if (cust.got >= cust.q) { const pay = it[2] * cust.q * 1.2 + (tmr > cust.pat / 2 ? 5 : 2) - cust.err * 3; total += Math.max(8, pay); served++; try { SFX.coins(); } catch { /* none */ } cust = null; setTimeout(next, 350); return; } } else { cust.err++; tmr -= 1; try { SFX.click && SFX.click(); } catch { /* none */ } } render(); };
  gtimer = setInterval(() => { if (!cust) return; tmr -= 0.1; if (tmr <= 0) { cust = null; Z.toast('A customer left angry.', 'warn'); setTimeout(next, 350); } else render(); }, 100); next();
}
const PROBS = [['The engine is overheating.', 'Coolant'], ['A flat tyre.', 'Jack and spare'], ['The battery is dead.', 'Jump leads'], ['The brakes squeal.', 'Brake pads'], ['Oil is leaking.', 'Oil and funnel'], ['The exhaust rattles.', 'Welder'], ['The headlights are dim.', 'New bulbs']];
function mechShift() {
  Z.frozen = true; gbox.style.display = 'grid'; let n = 0, total = 0; const N = 3;
  const job = () => { if (n >= N) return fin(); n++; const pr = pick(PROBS), tools = [pr[1]]; while (tools.length < 4) { const t = pick(PROBS)[1]; if (!tools.includes(t)) tools.push(t); } tools.sort(() => Math.random() - 0.5);
    gb.innerHTML = '<h3 style="margin:0;color:#ffd400">Mechanic &middot; car ' + n + ' of ' + N + '</h3><small style="color:#9aa8b8">Earned so far ' + fm(total) + '</small><div style="font:800 20px system-ui;margin:10px 0">' + pr[0] + ' Pick the right tool.</div>' + tools.map((t) => '<button class="ecoB" data-t="' + t + '" style="display:block;width:100%;margin:6px 0;padding:13px;background:#2a3246">' + t + '</button>').join('');
    gb.onclick = (e) => { const b = e.target.closest('[data-t]'); if (!b) return; if (b.dataset.t !== pr[1]) { total = Math.max(0, total - 5); Z.toast('Wrong tool. Minus $5.', 'warn'); b.disabled = true; b.style.opacity = 0.4; return; } timing(); }; };
  const timing = () => { let pos = 0, dir = 1; gb.innerHTML = '<h3 style="margin:0;color:#ffd400">Tighten the bolt</h3><div style="font:700 16px system-ui;margin:8px 0">Tap when the marker is in the green zone.</div><div style="position:relative;height:26px;border-radius:8px;background:#333;overflow:hidden"><div style="position:absolute;left:40%;width:20%;height:100%;background:#2f9a55"></div><div id="mk" style="position:absolute;top:0;width:8px;height:100%;background:#ffd400"></div></div><button class="ecoB" id="tg" style="width:100%;margin-top:12px;padding:14px;background:#ffd400;color:#111">TIGHTEN!</button>'; const mk = gb.querySelector('#mk'); clearInterval(gtimer); gtimer = setInterval(() => { pos += dir * 3.2; if (pos > 100 || pos < 0) dir *= -1; mk.style.left = clamp(pos, 0, 100) + '%'; }, 30);
    gb.querySelector('#tg').onclick = () => { clearInterval(gtimer); const hit = pos > 38 && pos < 62; total += hit ? 80 : 42; Z.toast(hit ? 'Perfect fix! +$80' : 'Fixed, but not neat. +$42', hit ? 'good' : ''); try { SFX.coins(); } catch { /* none */ } setTimeout(job, 500); }; };
  const fin = () => { clearInterval(gtimer); gb.onclick = null; gb.innerHTML = '<h3 style="margin:0;color:#ffd400">Shift finished</h3><div style="font:700 18px system-ui;margin:10px 0">Pay: ' + fm(total) + '</div><button class="ecoB" id="gdone" style="background:#ffd400;color:#111;width:100%">Collect</button>'; gb.querySelector('#gdone').onclick = () => { gend(); if (total > 0) jobDone('mechanic', total); }; };
  job();
}

/* ================= phone apps ================= */
const tabs = Z.phoneTabs = Z.phoneTabs || [];
const bars = (obj, list, col) => { const mx = Math.max(1, ...list.map((k) => obj[k] || 0)); return list.filter((k) => obj[k]).sort((a, b) => obj[b] - obj[a]).map((k) => '<div style="margin:5px 0"><div style="display:flex;justify-content:space-between"><span>' + k + '</span><b>' + fm(obj[k]) + '</b></div><div style="height:6px;border-radius:4px;background:#ffffff1f"><div style="height:100%;width:' + Math.round((obj[k] || 0) / mx * 100) + '%;background:' + col + ';border-radius:4px"></div></div></div>').join('') || '<small style="color:#9aa">Nothing yet.</small>'; };
const worth = () => S.money + eco.bank + eco.cars.reduce((s, c) => s + carValue(c), 0) + eco.props.reduce((s, id) => s + (((PROPS.find((p) => p.id === id) || {}).cost) || 0) * 0.8, 0);
tabs.push({ k: 'bank', n: 'Bank', render() {
  const te = Object.values(eco.earn).reduce((a, b) => a + b, 0), ts = Object.values(eco.spend).reduce((a, b) => a + b, 0), ago = Math.max(0, Math.round((Date.now() - eco.lastSave) / 1000));
  let h = '<div class="row"><div><b>Wallet</b><small>Police take part of this if you get arrested. The bank is safe.</small></div><b style="color:#8dff8d;font-size:18px">' + fm(S.money) + '</b></div>'
    + '<div class="row"><div><b>Savings account</b><small>Earns 2% interest every morning</small></div><b style="color:#7fb2ff;font-size:18px">' + fm(eco.bank) + '</b></div>'
    + '<div class="row"><div><b>Net worth</b><small>Cash, savings, cars and property</small></div><b>' + fm(worth()) + '</b></div>'
    + '<div class="row"><span><button class="go y" data-a="sv" data-n="100">Save $100</button> <button class="go y" data-a="sv" data-n="500">Save $500</button> <button class="go y" data-a="sv" data-n="all">Save all</button></span></div>'
    + '<div class="row"><span><button class="go" data-a="wd" data-n="100">Take $100</button> <button class="go" data-a="wd" data-n="500">Take $500</button> <button class="go" data-a="wd" data-n="all">Take all</button></span></div>'
    + '<div class="row"><div><b>Auto-save</b><small>Move ' + (eco.auto || 0) + '% of every payout to savings</small></div><button class="go" data-a="auto">' + (eco.auto ? 'Change: ' + eco.auto + '%' : 'Turn on') + '</button></div>'
    + '<div class="row"><div><b>Prices here</b><small>' + (NAMEAREA[areaHere()] || 'This area') + ': ' + Z.priceIdx().toFixed(2) + 'x. The Market is cheapest, the Hotel Area is dear.</small></div></div>'
    + '<b style="display:block;margin:10px 0 2px;color:#ffd400">Money earned: ' + fm(te) + '</b>' + bars(eco.earn, EARN, '#2ecc71') + '<b style="display:block;margin:10px 0 2px;color:#ffd400">Money spent: ' + fm(ts) + '</b>' + bars(eco.spend, SPEND, '#ff6b6b')
    + '<b style="display:block;margin:10px 0 2px;color:#ffd400">Recent</b>' + (eco.ledger.slice(-14).reverse().map((e) => '<div class="row" style="padding:4px 0"><div><b style="font-size:13px">' + e.l + '</b><small>' + e.c + '</small></div><b style="color:' + (e.d > 0 ? '#8dff8d' : '#ff8a8a') + '">' + (e.d > 0 ? '+' : '-') + fm(Math.abs(e.d)) + '</b></div>').join('') || '<small style="color:#9aa">No transactions yet.</small>')
    + '<small style="margin-top:8px;color:#9aa">\u{1F4BE} Autosaved ' + (eco.lastSave ? ago + ' s ago' : 'soon') + '. Everything saves by itself.</small>'; return h; },
  on(a, b) { const n = b.dataset.n; if (a === 'sv') { bankMove(n === 'all' ? S.money : +n, true); return true; } if (a === 'wd') { bankMove(n === 'all' ? eco.bank : +n, false); return true; } if (a === 'auto') { const o = [0, 10, 20, 30]; eco.auto = o[(o.indexOf(eco.auto) + 1) % o.length]; touch(); return true; } return false; } });
tabs.push({ k: 'myassets', n: 'My stuff', render() {
  syncCars(); let h = '<b style="color:#ffd400">Garage ' + eco.cars.length + '/' + capacity() + '</b><small style="color:#9aa">Your cars are saved and stay where you park them.</small>';
  h += eco.cars.length ? eco.cars.map((c) => { const o = live.get(c.id), d = o ? Math.round(hyp(o.x - P.x, o.z - P.z)) : 0; return '<div class="row"><div><b>' + c.name + '</b><small>Damage ' + (c.dmg || 0) + '% &middot; ' + (S.inCar === o ? 'you are driving it' : d + ' m away') + ' &middot; worth ' + fm(carValue(c)) + '</small></div><span><button class="go" data-a="cgps" data-n="' + c.id + '">GPS</button> <button class="go y" data-a="cbring" data-n="' + c.id + '">Bring $40</button> <button class="go r" data-a="csell" data-n="' + c.id + '">Sell</button></span></div>'; }).join('') : '<div class="row"><small>No cars yet. Visit Zuri Motors (GPS below).</small></div>';
  h += '<b style="display:block;margin:12px 0 2px;color:#ffd400">Property</b>' + (eco.props.length ? eco.props.map((id) => { const p = PROPS.find((x) => x.id === id); return '<div class="row"><div><b>' + p.n + '</b><small>' + (p.kind === 'shop' ? 'Till: ' + fm(eco.till[id] || 0) + ' (collect at the shop)' : '+' + p.slots + ' garage slots') + '</small></div><button class="go" data-a="pgps" data-n="' + id + '">GPS</button></div>'; }).join('') : '<div class="row"><small>You own nothing yet. Visit Zuri Estates.</small></div>');
  const w = eco.wardrobe; h += '<b style="display:block;margin:12px 0 2px;color:#ffd400">Wardrobe (' + w.length + ')</b>' + (w.length ? w.map((id) => { const c = clothesById(id), on = (eco.worn[myName()] || {})[c[1]] === id; return '<div class="row"><div><b>' + c[2] + '</b><small>' + c[5] + ' ' + (c[1] === 'top' ? 'top' : 'trousers') + '</small></div><button class="go ' + (on ? '' : 'y') + '" data-a="wear" data-n="' + id + '">' + (on ? 'Wearing' : 'Wear') + '</button></div>'; }).join('') : '<div class="row"><small>Buy clothes at Zuri Fashion.</small></div>');
  h += '<b style="display:block;margin:12px 0 2px;color:#ffd400">Shops and places</b>' + [['motors', 'Zuri Motors: buy cars'], ['estates', 'Zuri Estates: houses and shops'], ['boutique', 'Zuri Fashion: clothes'], ['salon', 'Barber & Salon: hairstyles'], ['garage', "Mike's Garage: repairs and work"], ['stall', 'Market stall: helper work']].map(([k, t]) => '<div class="row"><b>' + t + '</b>' + (sites[k] ? '<button class="go" data-a="sgps" data-n="' + k + '">GPS</button>' : '') + '</div>').join(''); return h; },
  on(a, b) { const n = b.dataset.n; if (a === 'cgps') { const o = live.get(+n); if (o) { Z.setWaypoint(o.x, o.z, 'Your car'); Z.toast('GPS set to your car', 'good'); } return false; } if (a === 'cbring') { bringCar(+n); return true; } if (a === 'csell') { sellCar(+n); return true; } if (a === 'pgps' || a === 'sgps') { gps(n); return false; } if (a === 'wear') { wearClothes(n); return true; } return false; } });
tabs.push({ k: 'work', n: 'Work', render() {
  const rows = Object.keys(JOBS).filter((k) => eco.job[k] || ['taxi', 'delivery', 'market', 'mechanic'].includes(k)).map((k) => { const j = eco.job[k] || { n: 0, earn: 0 }, lv = jobLvl(k); return '<div class="row"><div><b>' + JOBS[k] + ' &middot; level ' + lv + '</b><small>' + j.n + ' jobs done &middot; earned ' + fm(j.earn) + ' &middot; pay bonus +' + (lv - 1) * 10 + '%' + (lv < 6 ? ' &middot; ' + (4 - (j.n % 4)) + ' more jobs for level ' + (lv + 1) : ' &middot; max level') + '</small></div>' + (k === 'taxi' || k === 'delivery' ? '<button class="go y" data-a="job" data-n="' + k + '">Start</button>' : k === 'market' || k === 'mechanic' ? '<button class="go" data-a="wgps" data-n="' + (k === 'market' ? 'stall' : 'garage') + '">GPS</button>' : '') + '</div>'; }).join('');
  return '<small style="color:#9aa">Repeat jobs to level up and earn more. Chain the same job within 8 minutes for a shift streak bonus.</small>' + rows + '<div class="row"><div><b>Clean mission streak: ' + eco.clean + '</b><small>Finish a story mission with no police, no retry and good health for a bonus of 10% to 25% of the reward.</small></div></div>'; },
  on(a, b) { const n = b.dataset.n; if (a === 'job') { try { Z.closePhone && Z.closePhone(); E41().startSide(n); } catch { Z.toast('Open Phone > Side jobs to start this one.', 'warn'); } return true; } if (a === 'wgps') { gps(n); return false; } return false; } });
// remove the old bank/property tab if it is still there
for (let i = tabs.length - 1; i >= 0; i--) if (tabs[i].k === 'assets') tabs.splice(i, 1);

/* ================= interaction ================= */
let near = null;
function findNear() {
  if (S.mode !== 'play' || S.interior || Z.frozen || S.inCar) return null; let best = null, bd = 3.6;
  for (const s of Object.values(sites)) { if (!s) continue; const d = hyp(s.x - P.x, s.z - P.z); if (d < bd) { bd = d; best = { label: { motors: 'Buy a car at Zuri Motors', estates: 'Buy a house or shop', boutique: 'Buy clothes', salon: 'Barber & Salon: new hairstyle', garage: "Mike's Garage: repairs and work", stall: 'Market stall: helper work' }[s.id], fn: () => { if (s.id === 'salon' && window.__extras50) window.__extras50.open(); openModal(screens[s.id]); } }; } }
  for (const pm of Object.values(propMarks)) { const d = hyp(pm.x - P.x, pm.z - P.z); if (d < bd) { bd = d; best = { label: pm.p.kind === 'shop' ? 'Collect takings: ' + fm(eco.till[pm.p.id] || 0) : 'Rest at your ' + pm.p.n, fn: () => useProp(pm) }; } }
  return best;
}
const interact = Z.interact; Z.interact = (...a) => { if (near) { const n = near; near = null; hint.style.display = 'none'; n.fn(); return; } return interact && interact(...a); };

/* ================= per frame ================= */
let restored = false, t0 = 0, sT = 0, lastHour = null, hintT = 0, lodT = 0, fT = 0, recents = 0;
const prevU = Z.update;
Z.update = (dt) => {
  prevU && prevU(dt);
  try {
    if (S.mode !== 'play') return;
    if (!restored) { restored = true; if (eco.w != null && Number.isFinite(eco.w)) _m = eco.w; if (!eco.mig) { eco.mig = 1; try { const o = JSON.parse(localStorage.getItem('zuri_assets') || '{}'); if (o.bank) eco.bank += o.bank; (o.owned || []).forEach((id) => { const m = { apt: 'studio', suite: 'house', villa: 'villa' }[id]; if (m && !eco.props.includes(m)) eco.props.push(m); }); } catch { /* none */ } }
      eco.cars.forEach((r) => { try { spawnOwned(r); } catch { /* none */ } }); buildPropMarks(); syncSv(); t0 = 0; }
    t0 += dt; if (!armed && t0 > 3) armed = true;
    if (!sitesBuilt && t0 > 1.2) { buildSites(); buildPropMarks(); }
    flush(false); trackClean(); wearApply(false);
    // new morning: shop profit, interest, day counter
    if (lastHour == null) lastHour = S.hour; if (lastHour < 6 && S.hour >= 6) { eco.day++; let msg = ''; for (const id of eco.props) { const p = PROPS.find((x) => x.id === id); if (p && p.inc) { const add = Math.round(p.inc * rnd(0.8, 1.2)); eco.till[id] = Math.min(p.inc * 5, (eco.till[id] || 0) + add); msg = ' Your shops made money. Collect it.'; } } if (eco.bank > 0) { const i = Math.round(eco.bank * 0.02); eco.bank += i; eco.earn['Other income'] = (eco.earn['Other income'] || 0) + i; eco.ledger.push({ t: Date.now(), d: i, c: 'Other income', l: 'Savings interest' }); Z.toast('Savings interest: +' + fm(i) + '.' + msg, 'good'); syncSv(); } else if (msg) Z.toast(msg.trim(), 'good'); touch(); saveNow(); } lastHour = S.hour;
    // auto-save a share of every big payout
    if (eco.auto && pending.length === 0) { const l = eco.ledger[eco.ledger.length - 1]; if (l && l.d > 0 && eco.ledger.length !== recents && l.t > Date.now() - 1500) { recents = eco.ledger.length; const mv = Math.min(S.money, Math.round(l.d * eco.auto / 100)); if (mv > 0) { _m -= mv; eco.bank += mv; Z.toast('Auto-save: ' + fm(mv) + ' moved to savings.', 'good'); touch(); syncSv(); } } } else recents = eco.ledger.length;
    // hint
    hintT -= dt; if (hintT <= 0) { hintT = 0.15; near = findNear(); if (near) { hint.textContent = 'Press E or the action button: ' + near.label; hint.style.display = 'block'; } else hint.style.display = 'none'; }
    lodT -= dt; if (lodT <= 0) { lodT = 1; lodSites(); }
    sT += dt; if (sT > 8) { sT = 0; eco.w = S.money; syncCars(); saveNow(); }
  } catch (e) { window.__e43 = String(e && e.stack || e); }
};
const flushSave = () => { try { eco.w = S.money; syncCars(); flush(true); saveNow(); } catch { /* none */ } };
document.addEventListener('visibilitychange', () => { if (document.hidden) flushSave(); }); addEventListener('pagehide', flushSave);

window.__extras43 = { spendNow, eco, CARS, PROPS, CLOTHES, buyCar, buyProp, buyClothes, sellCar, bringCar, sites, live, jobDone, jobLvl, spawnOwned, saveNow, flushSave, openModal, screens, startWork, bankMove, get hintNear() { return near; }, ledger: () => eco.ledger };
})();
