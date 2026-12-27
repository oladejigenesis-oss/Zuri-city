// ZURI CITY extras 5: photo mode, properties and bank, lawyer, cash drops, achievements, saved money.
(() => {
'use strict';
const T = THREE, $ = (s) => document.querySelector(s), { S, P, cam, hyp, clamp, pick, rnd } = Z, R = (a) => a[Math.floor(Math.random() * a.length)];
let sv = { money: null, bank: 0, owned: [], ach: [], car: 0, walk: 0, photos: 0, maxWanted: 0 }; try { Object.assign(sv, JSON.parse(localStorage.getItem('zuri_assets') || '{}')); } catch { /* none */ }
const save = () => { try { localStorage.setItem('zuri_assets', JSON.stringify(sv)); } catch { /* none */ } };
const css = document.createElement('style');
css.textContent = `
#photoUI{position:fixed;inset:0;z-index:50;pointer-events:none;font:700 14px Inter,sans-serif;color:#fff}
#photoUI .bt{position:absolute;bottom:calc(22px + env(safe-area-inset-bottom,0px));left:50%;transform:translateX(-50%);display:flex;gap:10px;pointer-events:auto;align-items:center}
#photoUI button,#photoUI select{padding:11px 18px;border-radius:26px;border:1px solid #fff5;background:#000a;color:#fff;font:700 14px Inter,sans-serif}
#photoUI .snap{background:#fff;color:#000;width:64px;height:64px;border-radius:50%;padding:0;font-size:24px}
#photoUI .hint{position:absolute;top:calc(16px + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);background:#000a;padding:7px 14px;border-radius:14px}
#flash{position:fixed;inset:0;background:#fff;z-index:55;opacity:0;pointer-events:none;transition:opacity .4s}
#shot{position:fixed;inset:0;z-index:56;background:#000d;display:grid;place-items:center;text-align:center;color:#fff;font:600 14px Inter,sans-serif}
#shot img{max-width:90vw;max-height:74vh;border-radius:10px;border:3px solid #fff}#shot button{margin-top:12px;padding:10px 26px;border-radius:22px;border:0;background:#ffd400;font:800 14px Inter,sans-serif}
#btnCam{left:calc(max(14px,env(safe-area-inset-left,0px)) + 108px)}
`; document.head.appendChild(css);
const mk = (tag, id, html, cls) => { const d = document.createElement(tag); d.id = id; if (html) d.innerHTML = html; if (cls) d.className = cls; document.body.appendChild(d); return d; };
const bCam = mk('div', 'btnCam', '📷', 'zbtn'), photo = mk('div', 'photoUI'), flash = mk('div', 'flash'); photo.hidden = true; bCam.hidden = true;
const tabs = Z.phoneTabs = Z.phoneTabs || [];

/* ------------------------------------------------ photo mode */
let pm = null; const FIL = { None: 'none', Warm: 'sepia(.35) saturate(1.3) brightness(1.05)', Mono: 'grayscale(1) contrast(1.1)', Noir: 'grayscale(1) contrast(1.5) brightness(.85)', Vivid: 'saturate(1.6) contrast(1.1)', Cool: 'hue-rotate(-18deg) saturate(1.2)' };
function enterPhoto() { if (S.mode !== 'play' || S.interior || pm) return; document.exitPointerLock && document.exitPointerLock(); pm = { yaw: cam.yaw, pitch: 0.15, dist: 4.5, h: 1.5, f: 'None' }; Z.frozen = true; ['#hud', '#touch'].forEach((s) => { const e = $(s); if (e) e.dataset.pm = e.hidden ? '1' : '0', e.hidden = true; }); document.querySelectorAll('.zbtn,#vitals,#genBar,#jobBar,#radio,#ytBox').forEach((e) => { e.dataset.pmh = e.hidden ? '1' : '0'; e.style.visibility = 'hidden'; });
  photo.innerHTML = `<div class="hint">Drag or arrow keys to move the camera, wheel to zoom</div><div class="bt"><select id="pf">${Object.keys(FIL).map((k) => `<option>${k}</option>`).join('')}</select><button id="psf">Selfie</button><button class="snap" id="psnap">📸</button><button id="pexit">Exit</button></div>`; photo.hidden = false;
  $('#pf').onchange = (e) => { pm.f = e.target.value; const c = Z.renderer.domElement; c.style.filter = FIL[pm.f]; }; $('#psf').onclick = () => { pm.yaw += Math.PI; pm.dist = pm.dist > 3 ? 2.6 : 4.5; pm.pitch = 0.1; }; $('#psnap').onclick = snap; $('#pexit').onclick = exitPhoto; }
function exitPhoto() { if (!pm) return; const c = Z.renderer.domElement; c.style.filter = ''; pm = null; photo.hidden = true; cam.fix = null; Z.frozen = false; ['#hud', '#touch'].forEach((s) => { const e = $(s); if (e && e.dataset.pm === '0') e.hidden = false; }); document.querySelectorAll('.zbtn,#vitals,#genBar,#jobBar,#radio,#ytBox').forEach((e) => { e.style.visibility = ''; }); }
function snap() { const c = Z.renderer.domElement; Z.fx.render(); const o = document.createElement('canvas'); o.width = c.width; o.height = c.height; const x = o.getContext('2d'); try { x.filter = FIL[pm.f]; } catch { /* old browser */ } x.drawImage(c, 0, 0); let url = ''; try { url = o.toDataURL('image/jpeg', 0.92); } catch { /* none */ }
  flash.style.opacity = 1; setTimeout(() => { flash.style.opacity = 0; }, 90); sv.photos++; save(); SFX.click && SFX.click(); if (!url) return Z.toast('Could not capture the photo.', 'warn'); try { window.__gallerySave && window.__gallerySave(url, pm.f); } catch { /* none */ }
  const s = mk('div', 'shot', `<div><img src="${url}" alt="Your photo"><br><small>Press and hold the photo to save it</small><br><button id="shotX">Done</button></div>`); $('#shotX').onclick = () => s.remove(); }
bCam.onclick = enterPhoto;
addEventListener('keydown', (e) => { if (e.target.tagName === 'INPUT') return; if (e.key.toLowerCase() === 'c' && S.mode === 'play') { pm ? exitPhoto() : enterPhoto(); } else if (pm && e.key === 'Escape') exitPhoto(); else if (pm && e.key === 'Enter') snap(); });
let drag = null; addEventListener('pointerdown', (e) => { if (pm && !e.target.closest('#photoUI .bt')) drag = [e.clientX, e.clientY]; }); addEventListener('pointerup', () => { drag = null; });
addEventListener('pointermove', (e) => { if (pm && drag) { pm.yaw -= (e.clientX - drag[0]) * 0.006; pm.pitch = clamp(pm.pitch + (e.clientY - drag[1]) * 0.004, -0.4, 1.3); drag = [e.clientX, e.clientY]; } });
addEventListener('wheel', (e) => { if (pm) pm.dist = clamp(pm.dist + e.deltaY * 0.005, 1.5, 14); }, { passive: true });
const keys = {}; addEventListener('keydown', (e) => { keys[e.key] = 1; }); addEventListener('keyup', (e) => { keys[e.key] = 0; });
function photoUpdate(dt) { if (!pm) return; if (keys.ArrowLeft) pm.yaw += dt * 1.4; if (keys.ArrowRight) pm.yaw -= dt * 1.4; if (keys.ArrowUp) pm.pitch = clamp(pm.pitch - dt, -0.4, 1.3); if (keys.ArrowDown) pm.pitch = clamp(pm.pitch + dt, -0.4, 1.3);
  const a = new T.Vector3(P.x, (S.inCar ? 1.0 : pm.h), P.z), r = pm.dist; cam.fix = { pos: new T.Vector3(a.x - Math.sin(pm.yaw) * Math.cos(pm.pitch) * r, a.y + Math.sin(pm.pitch) * r + 0.3, a.z - Math.cos(pm.yaw) * Math.cos(pm.pitch) * r), at: a, k: 8 }; }

/* ------------------------------------------------ properties, bank, lawyer */
const PROPS = [{ id: 'apt', n: 'Home Area Apartment', cost: 2500, inc: 80, area: 'home' }, { id: 'suite', n: 'Hotel Area Suite', cost: 8000, inc: 260, area: 'hotel' }, { id: 'villa', n: 'Beach Villa', cost: 20000, inc: 700, area: 'beach' }];
const doorIn = (area) => Z.city.doors.find((d) => d.area === area && d.name) || Z.city.doors.find((d) => d.area === area);
const fm = (n) => '$' + Math.round(n).toLocaleString();
if (false) tabs.push({ k: 'assets', n: 'Assets', render() {
  const rent = PROPS.filter((p) => sv.owned.includes(p.id)).reduce((s, p) => s + p.inc, 0);
  return `<div class="row"><div><b>Wallet</b><small>Bank: ${fm(sv.bank)} (earns 1% each morning)</small></div><span>${fm(S.money)}</span></div>
  <div class="row"><b>Bank</b><span><button class="go" data-a="dep">Deposit all</button> <button class="go y" data-a="wd">Withdraw all</button></span></div>
  <div class="row"><div><b>Lawyer</b><small>$300 clears your wanted level. No police can be close.</small></div><button class="go r" data-a="law">Call</button></div>
  <div class="row"><div><b>Rent income</b><small>Paid every morning</small></div><span>${fm(rent)}/day</span></div>` + PROPS.map((p) => `<div class="row"><div><b>${p.n}</b><small>${fm(p.cost)} &middot; earns ${fm(p.inc)}/day</small></div>${sv.owned.includes(p.id) ? `<button class="go" data-a="gps" data-n="${p.area}">GPS</button>` : `<button class="go y" data-a="buy" data-n="${p.id}">Buy</button>`}</div>`).join(''); },
  on(a, b) { const n = b.dataset.n;
    if (a === 'dep') { sv.bank += S.money; S.money = 0; save(); SFX.coins(); return true; } if (a === 'wd') { S.money += sv.bank; sv.bank = 0; save(); SFX.coins(); return true; }
    if (a === 'buy') { const p = PROPS.find((x) => x.id === n); if (S.money < p.cost) { Z.toast('You need ' + fm(p.cost) + ' in your wallet.', 'warn'); return true; } S.money -= p.cost; sv.owned.push(p.id); save(); SFX.chime(); Z.toast('You bought the ' + p.n + '!', 'good'); Z.say('narrator', 'Congratulations. New property.', null, ''); return true; }
    if (a === 'gps') { const d = doorIn(n); if (d) { Z.setWaypoint(d.x, d.z + (d.face || 1) * 1.5, 'Your property'); Z.toast('GPS set to your property', 'good'); } return true; }
    if (a === 'law') { if (S.wanted <= 0) { Z.toast('You have no wanted level.', 'warn'); return true; } if (S.money < 300) { Z.toast('The lawyer costs $300.', 'warn'); return true; } const c = (Z.getCops ? Z.getCops() : []).some((q) => hyp(q.x - P.x, q.z - P.z) < 40); if (c) { Z.toast('Police are too close. Get away first.', 'warn'); return true; } S.money -= 300; S.wanted = 0; Z.toast('The lawyer sorted it out.', 'good'); SFX.coins(); return true; }
    return false; } });
tabs.push({ k: 'awards', n: 'Awards', render() { return `<small style="color:#9aa">${sv.ach.length} of ${ACH.length} unlocked</small><br><br>` + ACH.map((a) => `<div class="row" style="opacity:${sv.ach.includes(a.id) ? 1 : 0.45}"><div><b>${sv.ach.includes(a.id) ? '★ ' : ''}${a.n}</b><small>${a.d}</small></div></div>`).join(''); }, on() { return false; } });

/* ------------------------------------------------ achievements */
const ACH = [
  { id: 'first', n: 'First job', d: 'Complete a surprise mission', ok: () => Z.prog.n >= 1 }, { id: 'hustler', n: 'Hustler', d: 'Start 10 surprise missions', ok: () => Z.prog.n >= 10 }, { id: 'rank3', n: 'Rising star', d: 'Reach rank 3', ok: () => Z.prog.rank >= 3 }, { id: 'rank8', n: 'Legend of Zuri', d: 'Reach rank 8', ok: () => Z.prog.rank >= 8 },
  { id: 'rich', n: 'Big money', d: 'Hold $5,000', ok: () => S.money + sv.bank >= 5000 }, { id: 'land', n: 'Landlord', d: 'Own a property', ok: () => sv.owned.length >= 1 }, { id: 'tycoon', n: 'Tycoon', d: 'Own all three properties', ok: () => sv.owned.length >= 3 },
  { id: 'photo', n: 'Shutterbug', d: 'Take a photo', ok: () => sv.photos >= 1 }, { id: 'road', n: 'Road warrior', d: 'Drive 8 km', ok: () => sv.car >= 8000 }, { id: 'walk', n: 'City walker', d: 'Walk 4 km', ok: () => sv.walk >= 4000 },
  { id: 'armed', n: 'Armed', d: 'Own the shotgun and the SMG', ok: () => S.owned && S.owned[1] && S.owned[2] }, { id: 'heat', n: 'Most wanted', d: 'Reach 4 stars', ok: () => sv.maxWanted >= 4 }, { id: 'music', n: 'DJ', d: 'Add a song to My Music', ok: () => Z.music && Z.music.files.length > 0 },
];
let achT = 0, lastP = null, saveT = 0;
function achUpdate(dt) {
  if (lastP && S.mode === 'play') { const d = hyp(P.x - lastP.x, P.z - lastP.z); if (d < 5) { if (S.inCar) sv.car += d; else sv.walk += d; } } lastP = { x: P.x, z: P.z }; sv.maxWanted = Math.max(sv.maxWanted, S.wanted || 0);
  achT += dt; if (achT < 1.5) return; achT = 0; for (const a of ACH) if (!sv.ach.includes(a.id) && a.ok()) { sv.ach.push(a.id); save(); Z.toast('★ Achievement: ' + a.n, 'good'); SFX.chime(); }
}

/* ------------------------------------------------ cash drops */
let drop = null, dropT = rnd(100, 160), restored = false, prevHour = 0;
function spawnDrop() {
  const l = Z.city.doors.filter((d) => d.name && hyp(d.x - P.x, d.z - P.z) > 90 && hyp(d.x - P.x, d.z - P.z) < 280); if (!l.length) return; const d = R(l), g = new T.Group();
  const c = new T.Mesh(new T.BoxGeometry(0.55, 0.38, 0.38), new T.MeshStandardMaterial({ color: 0x1a8a3a, emissive: 0x2dd45f, emissiveIntensity: 1.2, roughness: 0.5 })); c.position.y = 0.9; const ring = new T.Mesh(new T.TorusGeometry(0.6, 0.05, 8, 24), new T.MeshBasicMaterial({ color: new T.Color(0.6, 3, 0.8) })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.2; g.add(c, ring); g.position.set(d.x + 3, 0.035, d.z + (d.face || 1) * 3); Z.scene.add(g);
  drop = { g, c, x: g.position.x, z: g.position.z, t: 120, amt: Math.round(rnd(150, 500) / 10) * 10 }; Z.toast('A cash bag was dropped near ' + d.name + '! Find it.', 'good'); SFX.chime();
}
function dropUpdate(dt) {
  if (drop) { drop.t -= dt; drop.c.rotation.y += dt * 2; drop.c.position.y = 0.9 + Math.sin(S.time * 3) * 0.1; if (!S.inCar && hyp(P.x - drop.x, P.z - drop.z) < 1.8) { S.money += drop.amt; SFX.coins(); Z.toast('Cash bag! +$' + drop.amt, 'good'); Z.scene.remove(drop.g); drop = null; dropT = rnd(150, 260); } else if (drop.t <= 0) { Z.scene.remove(drop.g); drop = null; dropT = rnd(120, 200); } return; }
  if (S.mode === 'play' && !S.interior && !(Z.genActive && Z.genActive())) { dropT -= dt; if (dropT <= 0) { spawnDrop(); dropT = 9999; } }
}

/* ------------------------------------------------ per frame */
const prev = Z.update;
Z.update = (dt) => {
  prev && prev(dt); if (S.mode === 'start' || S.mode === 'tut') return;
  if (!restored && S.mode === 'play') { restored = true;  prevHour = S.hour; }
  bCam.hidden = S.mode !== 'play' || !!S.interior || !!pm; photoUpdate(dt); if (S.mode !== 'play') return;
  achUpdate(dt); dropUpdate(dt);
  // morning: rent and bank interest
  if (false) { const inc = PROPS.filter((p) => sv.owned.includes(p.id)).reduce((s, p) => s + p.inc, 0); S.money += inc; sv.bank = Math.round(sv.bank * 1.01); Z.toast('Rent collected: ' + fm(inc), 'good'); SFX.coins(); } prevHour = S.hour;
  saveT += dt; if (saveT > 6) { saveT = 0; sv.money = S.money; save(); }
};
window.__extras5 = { enterPhoto, exitPhoto, snap: () => snap(), sv, PROPS, drop: () => drop };
})();
