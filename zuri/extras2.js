// ZURI CITY extras 2: weapon wheel + pickups, police cars and roadblocks, phone, side jobs.
(() => {
'use strict';
const T = THREE, $ = (s) => document.querySelector(s), { S, P, hyp, clamp, pick, rnd, angDiff } = Z;
const doors = () => Z.city.doors, area = (id) => CITY.AREAS.find((a) => a.name === id);
const doorBy = (id) => doors().find((d) => d.id === id);

/* ------------------------------------------------ styles and DOM */
const css = document.createElement('style');
css.textContent = `
.zbtn{position:fixed;top:calc(14px + env(safe-area-inset-top,0px));width:44px;height:44px;border-radius:50%;background:#000a;border:1px solid #ffffff44;color:#fff;font-size:20px;display:grid;place-items:center;z-index:12;cursor:pointer;user-select:none}
#btnPhone{left:max(14px,env(safe-area-inset-left,0px))}#btnGun{left:calc(max(14px,env(safe-area-inset-left,0px)) + 54px)}
#wheel{position:fixed;inset:0;z-index:40;display:grid;place-items:center;background:#0007;backdrop-filter:blur(2px)}
#wheel .ring{display:flex;gap:14px;flex-wrap:wrap;justify-content:center;max-width:92vw}
#wheel button{width:128px;padding:14px 8px;border-radius:16px;background:#111c;color:#fff;border:2px solid #fff3;font:700 16px Inter,sans-serif;cursor:pointer}
#wheel button small{display:block;font:500 12px Inter,sans-serif;color:#bbb;margin-top:4px}#wheel button.on{border-color:#ffd400;background:#2a2400cc}#wheel button.lock{opacity:.4}
#wheel h3{position:absolute;top:24px;font:800 18px Inter,sans-serif;color:#ffd400;letter-spacing:.2em}
#phone{position:fixed;z-index:45;inset:0;display:grid;place-items:center;background:#000a}
#phone .body{width:min(340px,94vw);height:min(620px,92vh);border-radius:34px;background:#0c0f16;border:3px solid #2b3140;box-shadow:0 20px 80px #000;display:flex;flex-direction:column;overflow:hidden;font:500 14px Inter,sans-serif;color:#fff}
#phone .bar{display:flex;justify-content:space-between;padding:12px 22px 6px;font-weight:700;font-size:13px}
#phone .tabs{display:flex;gap:4px;padding:6px 10px;overflow-x:auto}#phone .tabs button{flex:0 0 auto;padding-left:11px!important;padding-right:11px!important;padding:8px 0;border-radius:10px;background:#1a1f2b;color:#aab;border:0;font:600 12px Inter,sans-serif;cursor:pointer}#phone .tabs button.on{background:#ffd400;color:#111}
#phone .pg{flex:1;overflow:auto;padding:10px 14px}#phone .row{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:10px 12px;margin-bottom:8px;border-radius:12px;background:#171c27}
#phone .row b{display:block}#phone .row small{color:#9aa}#phone .go{padding:7px 12px;border-radius:9px;border:0;background:#2f7bff;color:#fff;font:700 12px Inter,sans-serif;cursor:pointer;white-space:nowrap}
#phone .go.y{background:#ffd400;color:#111}#phone .go.r{background:#c92a2a}#phone .x{margin:8px auto 14px;padding:9px 30px;border-radius:20px;border:0;background:#222a38;color:#fff;font:700 13px Inter,sans-serif;cursor:pointer}
#jobBar{position:fixed;top:calc(76px + env(safe-area-inset-top,0px));left:max(14px,env(safe-area-inset-left,0px));z-index:11;padding:8px 14px;border-radius:12px;background:#000b;border-left:4px solid #2f9a55;color:#fff;font:600 13px Inter,sans-serif;max-width:min(260px,60vw);cursor:pointer}
#jobBar b{color:#ffd400}#jobBar small{display:block;color:#bbb;margin-top:2px}
`; document.head.appendChild(css);
const el = (tag, id, html, cls) => { const d = document.createElement(tag); if (id) d.id = id; if (cls) d.className = cls; d.innerHTML = html || ''; document.body.appendChild(d); return d; };
const bPhone = el('div', 'btnPhone', '☎', 'zbtn'), bGun = el('div', 'btnGun', '🔫', 'zbtn'), wheel = el('div', 'wheel'), phone = el('div', 'phone'), jobBar = el('div', 'jobBar');
wheel.hidden = phone.hidden = jobBar.hidden = true; bPhone.hidden = bGun.hidden = true;

/* ------------------------------------------------ weapon wheel */
const WP = Z.WEAPONS; S.owned = S.owned || [true, false, false];
function drawWheel() { wheel.innerHTML = '<h3>WEAPONS</h3><div class="ring">' + WP.map((w, i) => `<button data-i="${i}" class="${i === S.weapon ? 'on' : ''} ${S.owned[i] ? '' : 'lock'}">${['🔫', '💥', '💣'][i]}<br>${i + 1}. ${w.n}<small>${S.owned[i] ? (i === S.weapon ? S.ammo + ' / ' + S.reserve : (S.stash[i].a || 0) + ' / ' + (S.stash[i].r || 0)) : 'Find it in the city'}</small></button>`).join('') + '</div>'; wheel.querySelectorAll('button').forEach((b) => { b.onclick = () => { Z.setWeapon(+b.dataset.i); drawWheel(); setTimeout(closeWheel, 150); }; }); }
function openWheel() { if (S.mode !== 'play' || S.inCar || S.interior && false) return; drawWheel(); wheel.hidden = false; }
function closeWheel() { wheel.hidden = true; }
bGun.onclick = () => { if (wheel.hidden) openWheel(); else closeWheel(); };
addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || S.mode !== 'play') return; const k = e.key.toLowerCase();
  if (e.key === 'Tab') { e.preventDefault(); if (wheel.hidden) openWheel(); } else if (k === 'q') { let i = S.weapon; for (let n = 0; n < 3; n++) { i = (i + 1) % 3; if (S.owned[i]) { Z.setWeapon(i); break; } } }
  else if (k >= '1' && k <= '3') Z.setWeapon(+k - 1); else if (k === 'p') togglePhone(); else if (e.key === 'Escape') { closeWheel(); closePhone(); }
});
addEventListener('keyup', (e) => { if (e.key === 'Tab') closeWheel(); });

/* ------------------------------------------------ pickups */
let pk = [], ready = false;
function initWorld() {
  if (ready || !Z.scene) return; ready = true; const spots = [['police', 'smg', 4], ['hotel', 'shotgun', 4], ['bank', 'ammo', 6], ['school', 'ammo', 6], ['market', 'ammo', 5], ['hospital', 'health', 5], ['market', 'health', 8], ['party', 'health', 6], ['friend', 'ammo', 5]];
  const COL = { smg: 0xff7a1a, shotgun: 0xff3d3d, ammo: 0xffd400, health: 0x30e070 };
  spots.forEach(([id, type, off]) => { const d = doorBy(id); if (!d) return; const g = new T.Group(), c = new T.Color(COL[type]); c.convertSRGBToLinear();
    const box = new T.Mesh(new T.BoxGeometry(0.5, 0.5, 0.5), new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.6, roughness: 0.4 })); box.position.y = 1.1; const ring = new T.Mesh(new T.TorusGeometry(0.55, 0.04, 8, 24), new T.MeshBasicMaterial({ color: new T.Color(COL[type]).multiplyScalar(2.2) })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.2; g.add(box, ring);
    g.position.set(d.x + 2.5, 0.035, d.z + (d.face || 1) * off); Z.scene.add(g); pk.push({ type, g, box, x: g.position.x, z: g.position.z, off: 0 }); });
}
function pickupUpdate(dt) {
  for (const p of pk) { p.box.rotation.y += dt * 2; p.box.position.y = 1.1 + Math.sin(S.time * 2.5 + p.x) * 0.12; if (p.off > 0) { p.off -= dt; p.g.visible = p.off <= 0 && !S.interior; if (p.off <= 0) p.g.visible = true; continue; } p.g.visible = !S.interior; if (S.inCar || S.interior || hyp(p.x - P.x, p.z - P.z) > 1.8) continue;
    if (p.type === 'health') { if (S.hp >= 100) continue; S.hp = Math.min(100, S.hp + 50); Z.toast('Health +50', 'good'); } else if (p.type === 'ammo') { S.reserve += WP[S.weapon].mag * 2; Z.toast('Ammo picked up', 'good'); } else { const i = p.type === 'smg' ? 1 : 2; if (!S.owned[i]) { S.owned[i] = true; S.stash[i] = { a: WP[i].mag, r: WP[i].mag * 3 }; Z.toast(WP[i].n + ' acquired! Press ' + (i + 1) + ' or Tab', 'good'); } else { S.stash[i].r += WP[i].mag * 2; Z.toast(WP[i].n + ' ammo +' + WP[i].mag * 2, 'good'); } }
    SFX.coins(); p.off = 100; p.g.visible = false; }
}

/* ------------------------------------------------ police cars */
const pcars = []; let pcCd = 0, sirenT = 0, radioSaid = false, hitCd = 0, rb = null, rbCd = 0;
function makePolice(x, z, yaw) {
  const c = Z.carObj(0x3a6fe0, x, z, yaw, 'sedan'); c.police = true; const bar = new T.Group(), r = new T.Mesh(new T.BoxGeometry(0.5, 0.16, 0.4), new T.MeshBasicMaterial({ color: new T.Color(3, 0, 0) })), b = new T.Mesh(new T.BoxGeometry(0.5, 0.16, 0.4), new T.MeshBasicMaterial({ color: new T.Color(0, 0.6, 3) }));
  r.position.set(-0.3, 1.55, 0); b.position.set(0.3, 1.55, 0); bar.add(r, b); c.m.add(bar); c.lr = r; c.lb = b; c.stuck = 0; c.back = 0; Z.setCar(c); return c;
}
function spawnPolice() {
  const RX = Z.city.ROADS_X, RZ = Z.city.ROADS_Z; for (let k = 0; k < 20; k++) {
    const a = rnd(0, 6.28), d = rnd(90, 130); let x = P.x + Math.cos(a) * d, z = P.z + Math.sin(a) * d; const ax = Math.random() < 0.5;
    if (ax) x = RX.reduce((b, v) => (Math.abs(v - x) < Math.abs(b - x) ? v : b), RX[0]) + 3.6; else z = RZ.reduce((b, v) => (Math.abs(v - z) < Math.abs(b - z) ? v : b), RZ[0]) + 3.6;
    if (Math.abs(x) > 290 || z < -290 || z > 220 || Z.blocked(x, z, 1.6)) continue; pcars.push(makePolice(x, z, Math.atan2(P.x - x, P.z - z))); SFX.siren(); if (!radioSaid) { radioSaid = true; Z.say('cop', 'All units! Suspect spotted! Pursue, pursue!', null, 'Police radio'); } return;
  }
}
function drivePolice(c, dt) {
  const ct = Z.copTarget ? Z.copTarget() : P, dx = ct.x - c.x, dz = ct.z - c.z, d = hyp(dx, dz), want = Math.atan2(dx, dz), sp = S.wanted >= 4 ? 22 : 18, dpl = hyp(P.x - c.x, P.z - c.z);
  c.lr.visible = Math.floor(S.time * 6) % 2 === 0; c.lb.visible = !c.lr.visible;
  if (c.back > 0) { c.back -= dt; c.v = -4; c.yaw += c.turn * 1.6 * dt; } else { c.yaw += clamp(angDiff(c.yaw, want), -1, 1) * 1.9 * dt * clamp(c.v / 6, 0.4, 1); const tv = d < 7 ? 3 : sp; c.v += clamp(tv - c.v, -20 * dt, 14 * dt); }
  const nx = c.x + Math.sin(c.yaw) * c.v * dt, nz = c.z + Math.cos(c.yaw) * c.v * dt;
  if (Z.blocked(nx, nz, 1.4)) { c.stuck += dt; if (c.back <= 0 && c.stuck > 0.4) { c.back = 0.9; c.turn = Math.random() < 0.5 ? 1 : -1; c.stuck = 0; } c.v *= 0.5; } else { c.x = nx; c.z = nz; c.stuck = 0; }
  Z.setCar(c);
  if (dpl < 3.6 && hitCd <= 0 && Math.abs(c.v) > 4) { hitCd = 1.1; SFX.crash(); Z.onHurt(S.inCar ? 8 : 12); c.v *= 0.3; if (S.inCar) S.inCar.v *= 0.65; }
}
function removePolice() { pcars.forEach((c) => Z.scene.remove(c.m)); pcars.length = 0; radioSaid = false; }
function policeUpdate(dt) {
  hitCd -= dt; pcCd -= dt; rbCd -= dt; const hot = S.wanted >= (S.inCar ? 1 : 2) && !S.interior && S.mode === 'play';
  if (!hot) { if (pcars.length) removePolice(); if (rb) removeBlock(); return; }
  const want = S.wanted >= 4 ? 3 : S.wanted >= 3 ? 2 : 1; if (pcars.length < want && pcCd <= 0) { spawnPolice(); pcCd = 12; }
  let near = false; for (let i = pcars.length - 1; i >= 0; i--) { const c = pcars[i]; drivePolice(c, dt); const d = hyp(c.x - P.x, c.z - P.z); if (d < 90) near = true; if (d > 260) { Z.scene.remove(c.m); pcars.splice(i, 1); } }
  sirenT -= dt; if (near && sirenT <= 0) { sirenT = 3.4; SFX.siren(); }
  if (S.wanted < 3 && rb) removeBlock(); if (S.wanted >= 3 && !rb && rbCd <= 0 && (S.inCar || P.spd > 3)) spawnBlock(); if (rb) blockUpdate(dt);
}

/* ------------------------------------------------ roadblock */
function spawnBlock() {
  const RX = Z.city.ROADS_X, RZ = Z.city.ROADS_Z, h = S.inCar ? S.inCar.yaw : P.yaw, fx = Math.sin(h), fz = Math.cos(h), px = P.x + fx * 110, pz = P.z + fz * 110, near = (arr, v) => arr.reduce((b, a) => (Math.abs(a - v) < Math.abs(b - v) ? a : b), arr[0]);
  let cars = [], along;
  if (Math.abs(fz) >= Math.abs(fx)) { const rx = near(RX, px), zz = near(RZ, pz) + 32; along = 'z'; for (const o of [-5, 0, 5]) cars.push([rx + o, zz, Math.PI / 2]); }
  else { const rz = near(RZ, pz), xx = near(RX, px) + 32; along = 'x'; for (const o of [-5, 0, 5]) cars.push([xx, rz + o, 0]); }
  if (cars.some(([x, z]) => Math.abs(x) > 290 || z < -290 || z > 215)) { rbCd = 8; return; }
  const world = Z.getWorld(), boxes = [], list = [], ex = [];
  cars.forEach(([x, z, yaw]) => { const c = makePolice(x, z, yaw); const bx = { x, z, hw: yaw ? 2.2 : 1.05, hd: yaw ? 1.05 : 2.2 }; world.boxes.push(bx); boxes.push(bx); list.push(c); });
  for (let k = 0; k < 2; k++) { const e = Z.person({ female: false, skin: pick([0x6b4128, 0x8d5a3a]), shirt: 0x3a6fd0, hair: 0x15110f, pants: 0x2b3a5c, scale: 1.03 }); const c = cars[1]; e.nm = 'Police'; e.kind = 'static'; e.r = 0.45; e.place(c[0] + (along === 'z' ? (k ? 2 : -2) : -3.2 * Math.sign(fx || 1)), c[1] + (along === 'z' ? -3.2 * Math.sign(fz || 1) : (k ? 2 : -2)), Math.atan2(P.x - c[0], P.z - c[1])); e.u.armed = true; e.sync(); ex.push(e); }
  rb = { boxes, list, ex, cd: 0 }; Z.extra = ex; SFX.siren(); Z.toast('Roadblock ahead! Turn around or go around it.', 'warn');
}
function blockUpdate(dt) {
  rb.list.forEach((c) => { c.lr.visible = Math.floor(S.time * 6) % 2 === 0; c.lb.visible = !c.lr.visible; });
  rb.ex.forEach((e) => { e.yaw = Math.atan2(P.x - e.x, P.z - e.z); e.u.aim = 1; e.sync(); }); if (Z.extra !== rb.ex && !S.interior) Z.extra = rb.ex;
  rb.cd -= dt; const d = hyp(rb.list[1].x - P.x, rb.list[1].z - P.z); if (d < 32 && rb.cd <= 0) { rb.cd = 1.2 + Math.random(); SFX.shot(); Z.onHurt(4 + Math.random() * 3); }
  if (d > 190) removeBlock();
}
function removeBlock() { const w = Z.getWorld(); rb.boxes.forEach((b) => { const i = w.boxes.indexOf(b); if (i >= 0) w.boxes.splice(i, 1); }); rb.list.forEach((c) => Z.scene.remove(c.m)); rb.ex.forEach((e) => Z.scene.remove(e.g)); if (Z.extra === rb.ex) Z.extra = []; rb = null; rbCd = 45; }

/* ------------------------------------------------ side jobs */
let job = null, passenger = null;
const areaDoors = () => { const m = {}; doors().forEach((d) => { if (d.area && !m[d.area]) m[d.area] = d; }); return m; };
const randDoor = (not) => { const l = doors().filter((d) => d.name && (!not || hyp(d.x - not.x, d.z - not.z) > 140)); return pick(l); };
function startJob(type) {
  if (Z.genActive && Z.genActive()) return Z.toast('Finish your current mission first.', 'warn');
  if (job) return Z.toast('Finish or cancel your current job first.', 'warn'); if (S.wanted > 0) return Z.toast('Lose the police first.', 'warn');
  const from = { x: P.x, z: P.z };
  if (type === 'delivery') { const a = randDoor({ x: P.x, z: P.z }), b = randDoor(a); const dist = hyp(a.x - b.x, a.z - b.z); job = { type, title: 'Delivery', limit: 100 + (hyp(from.x - a.x, from.z - a.z) + dist) / 3.2, reward: 120 + Math.round(dist / 3), steps: [{ x: a.x, z: a.z + (a.face || 1) * 1.5, r: 4.5, text: 'Pick up the package: ' + a.name }, { x: b.x, z: b.z + (b.face || 1) * 1.5, r: 4.5, text: 'Deliver the package: ' + b.name }] }; }
  else if (type === 'taxi') { const a = randDoor({ x: P.x, z: P.z }), b = randDoor(a); const dist = hyp(a.x - b.x, a.z - b.z); job = { type, title: 'Taxi fare', car: true, limit: 90 + (hyp(from.x - a.x, from.z - a.z) + dist) / 6, reward: 140 + Math.round(dist / 2.2), steps: [{ x: a.x + 2.5, z: a.z + (a.face || 1) * 4, r: 8, text: 'Pick up your passenger: ' + a.name }, { x: b.x + 2.5, z: b.z + (b.face || 1) * 4, r: 8, text: 'Drop the passenger at ' + b.name }] }; spawnPassenger(a.x + 2.5, a.z + (a.face || 1) * 4); }
  else { const RX = Z.city.ROADS_X, RZ = Z.city.ROADS_Z, pts = []; let cx = P.x, cz = P.z; for (let i = 0; i < 5; i++) { for (let k = 0; k < 20; k++) { const x = pick(RX), z = pick(RZ); const d = hyp(x - cx, z - cz); if (d > 70 && d < 190 && z < 215) { pts.push({ x, z, r: 11, text: 'Race checkpoint ' + (i + 1) + ' of 5' }); cx = x; cz = z; break; } } } if (pts.length < 3) return Z.toast('Could not set up a race here. Try again.', 'warn'); job = { type: 'race', title: 'Street race', car: true, limit: 40 + pts.reduce((s, p, i) => s + hyp(p.x - (i ? pts[i - 1].x : P.x), p.z - (i ? pts[i - 1].z : P.z)), 0) / 15, reward: 300, steps: pts }; }
  job.i = 0; job.t = job.limit; job.t0 = job.limit; closePhone(); wp(); Z.toast(job.title + ' started. ' + (job.car ? 'You need a car!' : 'Go!'), 'good'); SFX.chime(); jobBar.hidden = false;
}
function wp() { const s = job.steps[job.i]; Z.setWaypoint(s.x, s.z, s.text); }
function spawnPassenger(x, z) { removePassenger(); const e = Z.person({ female: Math.random() < 0.5, skin: pick([0x8d5a3a, 0x6b4128, 0xa8714a]), shirt: pick([0xd8342b, 0x2f9a55, 0xf2c14e]), hair: 0x15110f, pants: 0x2b2b35, scale: 1 }); e.nm = 'Passenger'; e.kind = 'static'; e.r = 0.45; e.place(x, z, 0); e.sync(); passenger = e; }
function removePassenger() { if (passenger) { Z.scene.remove(passenger.g); passenger = null; } }
function endJob(ok) { const j = job; job = null; removePassenger(); jobBar.hidden = true; Z.clearWaypoint(); if (ok) { S.money += j.reward; SFX.coins(); SFX.chime(); Z.toast(j.title + ' complete! +$' + j.reward, 'good'); VOICE.speak('narrator', 'Job complete. Plus ' + j.reward + ' dollars.'); } else { Z.toast(j.title + ' failed.', 'warn'); SFX.crash(); } }
jobBar.onclick = () => { if (job) endJob(false); };
function jobUpdate(dt) {
  if (!job || S.mode !== 'play' || S.interior) return; job.t -= dt; if (!Z.isWaypoint()) wp();
  const s = job.steps[job.i], d = hyp(P.x - s.x, P.z - s.z); const carOk = !job.car || S.inCar, slow = !job.car || job.type === 'race' || (S.inCar && Math.abs(S.inCar.v) < 5);
  if (d < s.r && carOk && slow) { job.i++; SFX.chime(); if (job.type === 'taxi' && job.i === 1) { removePassenger(); Z.toast('Passenger on board. Drive safe!', 'good'); Z.say('npcm', 'To my destination, abeg. And no stress, I dey hurry small.', null, 'Passenger'); } if (job.i >= job.steps.length) return endJob(true); wp(); }
  else if (d < s.r && job.car && !S.inCar && job.i === 0) { /* waiting for the player to drive up */ }
  if (job.t <= 0) return endJob(false);
  jobBar.innerHTML = `<b>${job.title}</b> &middot; $${job.reward}<small>${s.text}</small><small>${Math.ceil(job.t)} s left${job.car && !S.inCar ? ' &middot; get in a car!' : ''} &middot; tap to cancel</small>`; jobBar.style.borderColor = job.t < 20 ? '#ff3b3b' : '#2f9a55';
}

/* ------------------------------------------------ phone */
let tab = 'home';
function closePhone() { if (phone.hidden) return; phone.hidden = true; Z.frozen = false; }
function togglePhone() { if (S.mode !== 'play' || S.interior) return; if (!phone.hidden) return closePhone(); document.exitPointerLock && document.exitPointerLock(); Z.frozen = true; phone.hidden = false; tab = Z.phoneStartTab || 'home'; Z.phoneStartTab = null; drawPhone(); SFX.phoneRing && SFX.click(); }
bPhone.onclick = togglePhone; Z.closePhone = closePhone; Z.togglePhone = togglePhone;
function taxiRide(d) { const cost = 20 + Math.round(hyp(d.x - P.x, d.z - P.z) / 30); if (S.wanted > 0) return Z.toast('No taxi driver will stop for you right now.', 'warn'); if (S.money < cost) return Z.toast('Not enough money for a taxi ($' + cost + ').', 'warn'); S.money -= cost; closePhone(); const f = $('#fade'); f.classList.add('on'); Z.frozen = true; setTimeout(() => { if (S.inCar) Z.exitCar(); Z.teleport(d.x, d.z + (d.face || 1) * 1.5, Math.PI); S.hour = (S.hour + 0.25) % 24; f.classList.remove('on'); Z.frozen = false; Z.toast('Taxi fare: $' + cost, 'good'); SFX.door(); }, 900); }
const TOP = [['Burna Boy', 'Last Last'], ['Rema', 'Calm Down'], ['Wizkid', 'Essence'], ['Davido', 'Unavailable'], ['Tems', 'Free Mind'], ['Asake', 'Joha'], ['Ayra Starr', 'Rush'], ['CKay', 'Love Nwantiti'], ['Fireboy DML', 'Peru'], ['Omah Lay', 'Soso']];
Z.drawPhone = () => { if (!phone.hidden) drawPhone(); }; Z.phoneTab = (k) => { tab = k; };
function drawPhone() {
  const m = Math.floor((S.hour % 1) * 60), clock = String(Math.floor(S.hour)).padStart(2, '0') + ':' + String(m).padStart(2, '0'), ad = areaDoors(); let pg = '';
  const ext = (Z.phoneTabs || []).find((t) => t.k === tab); if (tab === 'home' && Z.phoneHome) pg = Z.phoneHome(); else if (ext) pg = ext.render(); else if (tab === 'gps') pg = CITY.AREAS.map((a) => { const d = ad[a.id]; return d ? `<div class="row"><div><b><i style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${a.col};margin-right:6px"></i>${a.name}</b><small>${Math.round(hyp(d.x - P.x, d.z - P.z))} m away</small></div><button class="go" data-a="wp" data-n="${a.id}">GPS</button></div>` : ''; }).join('') + '<div class="row"><b>Clear waypoint</b><button class="go r" data-a="clr">Clear</button></div>';
  else if (tab === 'calls') pg = [['Chidi', 'friend', 'Chidi, how far?', 'Oga, I dey wait for you. Follow the yellow line and no waste time.'], ['Mom', 'mom', 'Mom', 'My dear, where are you? Come home before night, and eat something!'], ['Ayo (cousin)', 'npcm', 'Ayo', 'Guy! Wetin dey happen? Zuri City is wild today, I tell you!']].map((c, i) => `<div class="row"><div><b>${c[0]}</b><small>mobile</small></div><button class="go y" data-a="call" data-i="${i}">Call</button></div>`).join('');
  else if (tab === 'taxi') pg = '<small style="color:#9aa">Pick a destination. The fare depends on distance.</small><br><br>' + CITY.AREAS.map((a) => { const d = ad[a.id]; return d ? `<div class="row"><div><b>${a.name}</b><small>$${20 + Math.round(hyp(d.x - P.x, d.z - P.z) / 30)}</small></div><button class="go y" data-a="taxi" data-n="${a.id}">Ride</button></div>` : ''; }).join('');
  else if (tab === 'jobs') pg = '<div class="row"><div><b>Surprise mission</b><small>You will not know what it is until it starts. Rank ' + Z.prog.rank + '</small></div><button class="go y" data-a="work">Ask</button></div>' + (job ? `<div class="row"><div><b>${job.title}</b><small>${job.steps[job.i].text}</small></div><button class="go r" data-a="cancel">Cancel</button></div>` : [['delivery', 'Courier delivery', 'On foot or by car. Pick up and deliver a package. About $150.'], ['taxi', 'Taxi fare', 'Needs a car. Pick up and drop a passenger. About $200.'], ['race', 'Street race', 'Needs a car. 5 checkpoints against the clock. $300.']].map((j) => `<div class="row"><div><b>${j[1]}</b><small>${j[2]}</small></div><button class="go y" data-a="job" data-n="${j[0]}">Start</button></div>`).join(''));
  else if (tab === 'style') pg = '<small style="color:#9aa">Each new look costs $25. It stays saved.</small><br><br>' + [['top', 'Top'], ['pants', 'Trousers'], ['hair', 'Hair']].map(([k, n]) => `<div class="row" style="flex-wrap:wrap"><b style="width:100%">${n}</b>${Z.COLS[k].map((c) => `<i data-a="style" data-k="${k}" data-c="${c}" style="width:28px;height:28px;border-radius:50%;background:#${c.toString(16).padStart(6, '0')};border:2px solid #fff5;display:inline-block;cursor:pointer"></i>`).join('')}</div>`).join('');
  else if (tab === 'music') { const Y = Z.yt || { list: [] }; if (!Y.q && !Y.busy && Z.ytLoad) setTimeout(() => Z.ytLoad('Afrobeats hits ' + new Date().getFullYear()), 0);
    const chips = ['Afrobeats', 'Burna Boy', 'Wizkid', 'Davido', 'Rema', 'Tems', 'Asake', 'Amapiano', 'Hip hop', 'Gospel'].map((c) => `<button class="go" data-a="ytc" data-n="${c}" style="margin:2px">${c}</button>`).join('');
    pg = '<div class="row"><input id="ytq" value="' + (Y.q || '').replace(/[<>&"]/g, '') + '" placeholder="Song or artist, or paste a YouTube link" style="flex:1;min-width:0;padding:8px;border-radius:8px;border:1px solid #334;background:#0c0f16;color:#fff"><button class="go y" data-a="yts">Search</button></div><div style="margin:4px 0 8px">' + chips + '</div>'
      + (Y.busy ? '<small style="color:#9aa">Loading songs from YouTube...</small>' : '') + (Z.ytBlocked ? '<small style="color:#fc6">This page cannot play YouTube inside the game, so tap Open and the song plays in YouTube. Come back to the game after.</small>' + TOP.map((t) => `<div class="row"><div><b>${t[1]}</b><small>${t[0]}</small></div><a class="go y" target="_blank" rel="noopener" style="text-decoration:none;text-align:center" href="https://www.youtube.com/results?search_query=${encodeURIComponent(t[0] + ' ' + t[1] + ' official')}">Open</a></div>`).join('') : '')
      + (Y.list || []).map((r, i) => `<div class="row" style="${Y.playing === r.id ? 'outline:1px solid #ffd400;border-radius:8px' : ''}"><div style="min-width:0"><b>${r.title.replace(/[<>&]/g, '').slice(0, 44)}</b><small>${r.by.replace(/[<>&]/g, '').slice(0, 30)} &middot; ${Math.floor(r.len / 60)}:${String(Math.round(r.len % 60)).padStart(2, '0')}</small></div><span>${Z.ytBlocked ? '' : `<button class="go y" data-a="ytp" data-i="${i}">${Y.playing === r.id ? 'Playing' : 'Play'}</button> `}<a class="go" target="_blank" rel="noopener" style="text-decoration:none" href="https://www.youtube.com/watch?v=${r.id}">Open</a></span></div>`).join('')
      + '<br><div class="row"><div><b>My Music</b><small>Your own songs play in the car radio</small></div><button class="go y" data-a="songs">Add songs</button></div>' + (Z.music.files.length ? Z.music.files.map((f, i) => `<div class="row"><div><b>${f.name.replace(/[<>&]/g, '').slice(0, 34)}</b></div><span><button class="go" data-a="play" data-i="${i}">Play</button> <button class="go r" data-a="rm" data-i="${i}">X</button></span></div>`).join('') : ''); }
  else pg = `<div class="row"><b>Rest until morning</b><button class="go y" data-a="rest">Sleep</button></div><div class="row"><b>Rank</b><span>${Z.prog.rank} (${Z.prog.xp}/${120 * Z.prog.rank} XP)</span></div><div class="row"><b>Missions done</b><span>${Z.prog.n}</span></div><div class="row"><b>Money</b><span>$${S.money}</span></div><div class="row"><b>Health</b><span>${Math.round(S.hp)}%</span></div><div class="row"><b>Wanted</b><span>${'★'.repeat(S.wanted) || 'None'}</span></div><div class="row"><b>Weapons</b><span>${WP.filter((w, i) => S.owned[i]).map((w) => w.n).join(', ')}</span></div><div class="row"><b>Rain</b><span>${Z.rainLevel && Z.rainLevel() > 0.15 ? 'Raining' : 'Dry'}</span></div>`;
  phone.innerHTML = `<div class="body"><div class="bar"><span>Zuri Mobile</span><span>${clock}</span></div>${Z.phoneNav ? Z.phoneNav(tab) : '<div class="tabs">' + [['gps', 'GPS'], ['calls', 'Calls'], ['taxi', 'Taxi'], ['jobs', 'Jobs'], ['music', 'Music'], ['style', 'Style'], ['me', 'Stats'], ...(Z.phoneTabs || []).map((t) => [t.k, t.n])].map(([k, n]) => `<button data-t="${k}" class="${tab === k ? 'on' : ''}">${n}</button>`).join('')}</div><div class="pg">${pg}</div><button class="x" data-a="close">Close</button></div>`;
  phone.querySelectorAll('[data-t]').forEach((b) => { b.onclick = () => { tab = b.dataset.t; drawPhone(); }; });
  phone.querySelectorAll('[data-a]').forEach((b) => { b.onclick = () => { const a = b.dataset.a, n = b.dataset.n; const ex = (Z.phoneTabs || []).find((t) => t.k === tab); if (ex && ex.on && ex.on(a, b)) { drawPhone(); return; } if (a === 'close') closePhone(); else if (a === 'wp') { const d = ad[n]; if (job) return Z.toast('Cancel your job first.', 'warn'); Z.setWaypoint(d.x, d.z, 'Go to ' + CITY.AREAS.find((x) => x.id === n).name); closePhone(); Z.toast('GPS set: ' + n, 'good'); } else if (a === 'clr') { if (!job) Z.clearWaypoint(); closePhone(); } else if (a === 'call') { const c = [['friend', 'Chidi', 'Oga, I dey wait for you. Follow the yellow line and no waste time.'], ['mom', 'Mom', 'My dear, where are you? Come home before night, and eat something!'], ['npcm', 'Ayo', 'Guy! Wetin dey happen? Zuri City is wild today, I tell you!']][+b.dataset.i]; closePhone(); SFX.phoneRing && SFX.phoneRing(); setTimeout(() => Z.say(c[0], c[2], null, c[1] + ' (phone)'), 900); } else if (a === 'taxi') taxiRide(ad[n]); else if (a === 'job') startJob(n); else if (a === 'work') { closePhone(); Z.askWork(); } else if (a === 'songs') Z.pickSongs(); else if (a === 'yts') { const q = document.querySelector('#ytq').value.trim(); if (/youtu/.test(q)) Z.playYouTube(q); else if (q) Z.ytLoad(q); } else if (a === 'ytc') Z.ytLoad(n + ' songs') ; else if (a === 'ytp') Z.ytPlay(+b.dataset.i); else if (a === 'style') { Z.buyStyle(b.dataset.k, +b.dataset.c); } else if (a === 'rest') { closePhone(); Z.rest(); } else if (a === 'play') { closePhone(); Z.music.play(+b.dataset.i); Z.toast('Playing in the car radio', 'good'); } else if (a === 'rm') { Z.music.remove(+b.dataset.i); drawPhone(); } else if (a === 'cancel') { endJob(false); drawPhone(); } }; });
}

/* ------------------------------------------------ per frame */
const prev = Z.update;
Z.update = (dt) => {
  prev && prev(dt); if (S.mode !== 'play' && S.mode !== 'fail') { bPhone.hidden = bGun.hidden = true; return; }
  bPhone.hidden = bGun.hidden = S.mode !== 'play' || !!S.interior; initWorld();
  if (S.mode !== 'play') return; if (Z.frozen && phone.hidden && wheel.hidden) return;
  if (!phone.hidden) { return; }
  pickupUpdate(dt); policeUpdate(dt); jobUpdate(dt);
  if (S.inCar && !wheel.hidden) closeWheel();
};
Z.hasJob = () => !!job;
window.__extras2 = { startJob, makePolice, spawnBlock, pk: () => pk, job: () => job, pcars: () => pcars, rb: () => rb, togglePhone, openWheel };
})();
