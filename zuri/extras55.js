// ZURI CITY extras 55: CITY LIFE. Builds on the weather (extras32), traffic lights and horns (extras33) and market/beach sounds (extras37).
// Adds: shiny wet roads and small puddles that stay a while after rain, longer braking in the wet, people who run for cover or open
// umbrellas, slower okada, strong rain and ripples on Ultra (light rain only on a Low phone). Danfo that stop for passengers with a
// shouting conductor, okada and keke that squeeze between queued cars, rush-hour jams with horns, more city sounds (generator, church
// bell, mosque call, rain on the roof). Settings rows: Traffic Low / High and Rush hour Auto / Jam now.
(() => {
'use strict';
const T = THREE, { S, P, hyp, rnd, pick, clamp } = Z;
const LITE = !!window.ZURI_LITE;
const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch { /* none */ } };
const W = () => (window.__weather && window.__weather.W) || { rain: 0, wet: 0, storm: 0, state: 'clear' };
const Q = () => (window.__zuriQ ? window.__zuriQ.level : 1);
const RX = () => Z.city.ROADS_X, RZ = () => Z.city.ROADS_Z;
let traffic = (lsGet('zuri_traffic') === 'low' || lsGet('zuri_traffic') === 'high') ? lsGet('zuri_traffic') : (LITE ? 'low' : 'high');
let rushMode = 'auto', rushWas = false;
const st = { pud: 0, ready: false, okada: [], danfo: [], pool: [], umb: 0, cover: 0 };

/* ================= settings rows ================= */
window.__menuAdd = window.__menuAdd || [];
window.__menuAdd.push((el) => {
  const wrap = document.createElement('div');
  wrap.innerHTML = '<div style="margin:12px 0 4px">Traffic</div><div class="t55a" style="display:flex;gap:6px"></div><div style="margin:10px 0 4px">Rush hour jam</div><div class="t55b" style="display:flex;gap:6px"></div><div class="t55c" style="margin-top:6px;font:12px system-ui;color:#9fb0c8"></div>';
  const a = wrap.querySelector('.t55a'), b = wrap.querySelector('.t55b'), c = wrap.querySelector('.t55c');
  const css = (on) => 'flex:1;padding:11px 4px;border:0;border-radius:10px;color:#fff;font:700 14px system-ui;background:' + (on ? '#c8102e' : '#2a3246');
  const draw = () => {
    a.innerHTML = ''; b.innerHTML = '';
    [['low', 'Low (phone)'], ['high', 'High (desktop)']].forEach(([k, n]) => { const x = document.createElement('button'); x.type = 'button'; x.textContent = n; x.style.cssText = css(traffic === k); x.onclick = () => { setTraffic(k); draw(); }; a.appendChild(x); });
    [['auto', 'Auto (morning and evening)'], ['jam', 'Jam now']].forEach(([k, n]) => { const x = document.createElement('button'); x.type = 'button'; x.textContent = n; x.style.cssText = css(rushMode === k); x.onclick = () => { rushMode = k; draw(); if (k === 'jam') Z.toast('Rush hour jam: look at the big roads near you.', 'good'); }; b.appendChild(x); });
    c.textContent = traffic === 'low' ? 'Fewer cars, smaller jams. Best for phones.' : 'Many cars, danfo, okada and big jams.';
  };
  draw(); el.appendChild(wrap);
});
function setTraffic(k) { traffic = k; lsSet('zuri_traffic', k); applyDensity(); }

/* ================= helpers ================= */
const ctxOK = () => { const s = typeof SFX !== 'undefined' ? SFX : null; return s && s.ctx && s.out && s.ctx.state === 'running' ? s : null; };
function noiseBuf(c) { const len = c.sampleRate * 2, b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; return b; }
const nearRoad = (v, arr) => { let b = arr[0], bd = 1e9; for (const r of arr) { const d = Math.abs(r - v); if (d < bd) { bd = d; b = r; } } return b; };
const gy = () => (Z.groundY ? Z.groundY() : 0.035);

/* ================= wet reflective roads, puddles, ripples, strong rain (desktop) ================= */
let roadMats = [], roadT = 0;
function findRoadMats() { roadMats = []; const seen = new Set(); Z.scene.traverse((o) => { if (o.isMesh && o.material && o.material.userData && o.material.userData.__wx && !seen.has(o.material)) { seen.add(o.material); roadMats.push(o.material); } }); }
function shineRoads(wet) {
  if (LITE || Q() < 2) return; // Low phone keeps the light wet look from extras32
  for (const m of roadMats) { const b = m.userData.__wx.r; m.roughness = Math.max(0.08, b - 0.8 * wet); m.metalness = 0.32 * wet; m.envMapIntensity = 1 + 1.6 * wet; }
}
let pud = null, pudMat = null, ripples = null, rip = [], dense = null, densePos = null, denseDrops = [];
function buildPuddles() {
  const n = LITE ? 8 : 26, g = new T.CircleGeometry(1, 18);
  pudMat = LITE ? new T.MeshBasicMaterial({ color: 0x2b3340, transparent: true, opacity: 0, depthWrite: false }) : new T.MeshStandardMaterial({ color: 0x1b2430, roughness: 0.04, metalness: 0.7, transparent: true, opacity: 0, depthWrite: false, envMapIntensity: 2.2 });
  pud = new T.Group(); pud.userData.items = [];
  for (let i = 0; i < n; i++) { const m = new T.Mesh(g, pudMat); m.rotation.x = -Math.PI / 2; m.renderOrder = 2; m.visible = false; pud.add(m); pud.userData.items.push({ m, s: rnd(0.7, 1.9), ax: rnd(0.7, 1.4) }); }
  Z.scene.add(pud);
  if (!LITE) {
    const rg = new T.RingGeometry(0.8, 1, 16); ripples = new T.InstancedMesh(rg, new T.MeshBasicMaterial({ color: 0xcfe3ff, transparent: true, opacity: 0.5, depthWrite: false, side: T.DoubleSide }), 60); ripples.frustumCulled = false; ripples.count = 0; ripples.renderOrder = 3; Z.scene.add(ripples);
    for (let i = 0; i < 60; i++) rip.push({ x: 0, z: 0, a: rnd(0, 1) });
    const N = 2600; densePos = new Float32Array(N * 6); for (let i = 0; i < N; i++) denseDrops.push([Math.random() * 46 - 23, Math.random() * 20, Math.random() * 46 - 23]);
    const dg = new T.BufferGeometry(); dg.setAttribute('position', new T.BufferAttribute(densePos, 3)); dense = new T.LineSegments(dg, new T.LineBasicMaterial({ color: 0xd6e6ff, transparent: true, opacity: 0, depthWrite: false, fog: false })); dense.frustumCulled = false; dense.renderOrder = 6; Z.scene.add(dense);
  }
}
function placePuddle(it) {
  const horiz = Math.random() < 0.5, roads = horiz ? RZ() : RX(), cx = Z.camera.position.x, cz = Z.camera.position.z;
  const r = nearRoad(horiz ? cz : cx, roads), along = (horiz ? cx : cz) + rnd(-45, 45), lat = r + pick([-1, 1]) * rnd(1.6, 6.2);
  const x = horiz ? along : lat, z = horiz ? lat : along;
  const nearJ = (horiz ? RX() : RZ()).some((q) => Math.abs(q - along) < 9); if (nearJ) { it.m.visible = false; return; }
  it.m.position.set(x, gy() + 0.03, z); it.m.scale.set(it.s * it.ax, it.s, 1); it.m.rotation.z = rnd(0, 3); it.m.visible = true; it.home = { x, z };
}
function weatherVisuals(dt) {
  const w = W();
  if (!st.ready) { findRoadMats(); buildPuddles(); st.ready = true; }
  // puddle level: grows in rain, stays for a while after it
  if (w.rain > 0.25) st.pud = Math.min(1, st.pud + dt * 0.03 * w.rain); else st.pud = Math.max(0, st.pud - dt / 75);
  const pv = S.interior ? 0 : st.pud; pudMat.opacity += ((pv > 0.04 ? Math.min(0.72, 0.2 + pv * 0.55) : 0) - pudMat.opacity) * Math.min(1, dt * 1.2);
  const show = pudMat.opacity > 0.02; pud.visible = show;
  if (show) { for (const it of pud.userData.items) { if (!it.home || hyp(it.home.x - Z.camera.position.x, it.home.z - Z.camera.position.z) > 55) placePuddle(it); const k = clamp((pv - 0.05) * 3, 0.25, 1); const s = it.s * k; it.m.scale.set(s * it.ax, s, 1); } }
  roadT -= dt; if (roadT <= 0) { roadT = 0.5; if (!roadMats.length) findRoadMats(); shineRoads(clamp(w.wet * 0.85 + st.pud * 0.25, 0, 1)); }
  // Low phone: light rain only
  if (LITE || Q() <= 0) { if (w.rain > 0.4) w.rain = 0.4; if (w.storm > 0) w.storm = 0; }
  // Ultra: dense strong rain and ripples
  const cam = Z.camera.position, heavy = Q() >= 3 && !LITE && !S.interior && w.rain > 0.5;
  if (dense) {
    const k = heavy ? clamp((w.rain - 0.5) * 2, 0, 1) : 0; dense.material.opacity += (k * 0.5 - dense.material.opacity) * Math.min(1, dt * 1.5); dense.visible = dense.material.opacity > 0.02;
    if (dense.visible) { const n = Math.floor(denseDrops.length * Math.max(0.2, k)), L = 1.5 + k * 0.6; for (let i = 0; i < denseDrops.length; i++) { const d = denseDrops[i]; d[1] -= (42 + (i % 7)) * dt; if (d[1] < -2) { d[1] = 18 + Math.random() * 4; d[0] = Math.random() * 46 - 23; d[2] = Math.random() * 46 - 23; } const x = cam.x + d[0], y = d[1] + cam.y - 8, z = cam.z + d[2], on = i < n ? 1 : 0; densePos[i * 6] = x; densePos[i * 6 + 1] = y; densePos[i * 6 + 2] = z; densePos[i * 6 + 3] = x - 0.08 * on; densePos[i * 6 + 4] = y + L * on; densePos[i * 6 + 5] = z - 0.04 * on; } dense.geometry.attributes.position.needsUpdate = true; }
  }
  if (ripples) {
    const on = Q() >= 2 && !S.interior && w.rain > 0.3; if (!on) { ripples.count = 0; } else {
      const m4 = new T.Matrix4(), cnt = Math.floor(rip.length * clamp(w.rain, 0.2, 1)); ripples.count = cnt;
      for (let i = 0; i < cnt; i++) { const r = rip[i]; r.a += dt * 1.6; if (r.a >= 1) { r.a = 0; const ang = rnd(0, 6.283), d = rnd(2, 16); r.x = cam.x + Math.cos(ang) * d; r.z = cam.z + Math.sin(ang) * d; } const s = 0.06 + r.a * 0.32; m4.makeScale(s, s, s); m4.setPosition(r.x, gy() + 0.05, r.z); const q = new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2, 0, 0)); m4.compose(new T.Vector3(r.x, gy() + 0.05, r.z), q, new T.Vector3(s, s, s)); ripples.setMatrixAt(i, m4); }
      ripples.instanceMatrix.needsUpdate = true; ripples.material.opacity = 0.38;
    }
  }
}

/* ================= braking in the wet, okada slowdown ================= */
let prevV = 0;
function wetDriving(dt) {
  const w = W(), c = S.inCar; if (!c || S.mode !== 'play' || Z.frozen) { prevV = 0; return; }
  const wet = clamp(w.wet * 0.7 + w.rain * 0.5, 0, 1); if (wet < 0.05) { prevV = c.v; return; }
  const k = Z.keys || {}, thr = (k.w ? 1 : 0) - (k.s ? 1 : 0);
  if (thr < 0 && c.v > 0) c.v += 26 * 0.5 * wet * dt; // the wheels slide: the brake bites less
  if (k.space && c.v > 0.5) c.v += 30 * 0.6 * wet * dt;
  prevV = c.v;
}

/* ================= people: umbrellas and running for cover ================= */
const umbMat = new T.MeshStandardMaterial({ color: 0xd62828, roughness: 0.8, side: T.DoubleSide });
function umbrella(n) {
  const g = new T.Group(), cols = [0xd62828, 0x2f6fd8, 0x222222, 0xf2c14e, 0x2a9d8f]; const m = new T.MeshStandardMaterial({ color: pick(cols), roughness: 0.8, side: T.DoubleSide });
  const top = new T.Mesh(new T.ConeGeometry(0.62, 0.3, 10, 1, true), m); top.position.y = 2.25; g.add(top);
  const pole = new T.Mesh(new T.CylinderGeometry(0.015, 0.015, 1.3, 5), new T.MeshStandardMaterial({ color: 0x222222 })); pole.position.set(0, 1.62, 0); g.add(pole);
  n.g.add(g); n.__umb = g;
}
function peopleRain(dt) {
  const w = W(), ns = Z.npcs ? Z.npcs() : []; st.umb = 0; st.cover = 0;
  const rain = S.interior ? 0 : w.rain, budget = LITE ? 5 : 16;
  for (const n of ns) {
    const d = hyp(n.x - P.x, n.z - P.z), L = n.life;
    if (rain > 0.3 && d < 70 && n.vis !== false && L && !n.__role) {
      if (n.__rc === undefined) n.__rc = Math.random() < 0.5 ? 'cover' : 'umb';
      if (n.__rc === 'cover' && L.state === 'walk' && !n.panic && n.fall <= 0 && !n.talkT) { const door = (Z.city.doors || []).filter((x) => hyp(x.x - n.x, x.z - n.z) < 55).sort((a, b) => hyp(a.x - n.x, a.z - n.z) - hyp(b.x - n.x, b.z - n.z))[0]; if (door) { L.state = 'toDoor'; L.door = door; L.step = 'running for cover from the rain'; L.stuck = 0; n.__run = true; n.speed = 2.6; } }
      if (n.__rc === 'umb' && !n.__umb && d < 40 && st.umb < budget) umbrella(n);
      if (n.__umb) { n.__umb.visible = true; st.umb++; }
    } else if (n.__umb && (rain < 0.15 || d > 90)) { n.__umb.visible = false; }
    if (n.__run && L && L.state !== 'toDoor' && L.state !== 'inside') { n.__run = false; n.speed = rnd(1.1, 1.7); }
    if (n.__run) st.cover++;
    if (n.__rc !== undefined && rain < 0.1) n.__rc = undefined; // next rain decides again
  }
}

/* ================= traffic: density, okada, danfo, rush hour ================= */
const SKIPT = (c) => c.police || c.patrol || c.taken || c.checkpoint;
function carLike(type, color, x, z, yaw, lane, vmax) {
  const m = Z.city.makeCar(color, type); m.position.set(x, gy(), z); Z.scene.add(m); const c = { m, x, z, yaw, v: 0, color, kind: 'car', w: 1.0, l: type === 'okada' ? 1.0 : 2.2, type, lane, vmax }; m.rotation.y = yaw - Math.PI / 2; return c;
}
function okadaModel() {
  const g = new T.Group(), dark = new T.MeshStandardMaterial({ color: 0x1c1f24, roughness: 0.6 }), yel = new T.MeshStandardMaterial({ color: 0xf2c200, roughness: 0.6 }), skin = new T.MeshStandardMaterial({ color: pick([0x5a3622, 0x7a4a2e, 0x8d5a3a]), roughness: 0.7 });
  const add = (geo, mat, x, y, z, rx, rz) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); if (rx) m.rotation.x = rx; if (rz) m.rotation.z = rz; g.add(m); return m; };
  add(new T.CylinderGeometry(0.32, 0.32, 0.12, 12), dark, 0, 0.32, 0.85, 0, Math.PI / 2); add(new T.CylinderGeometry(0.32, 0.32, 0.12, 12), dark, 0, 0.32, -0.85, 0, Math.PI / 2);
  add(new T.BoxGeometry(0.28, 0.3, 1.2), yel, 0, 0.62, 0.05); add(new T.BoxGeometry(0.3, 0.12, 0.8), dark, 0, 0.83, -0.35); add(new T.BoxGeometry(0.5, 0.05, 0.05), dark, 0, 1.0, 0.8);
  const rid = (z, col) => { add(new T.BoxGeometry(0.36, 0.55, 0.25), new T.MeshStandardMaterial({ color: col, roughness: 0.8 }), 0, 1.15, z); add(new T.SphereGeometry(0.16, 8, 6), skin, 0, 1.58, z + 0.03); };
  rid(0.2, 0xf2c200); if (Math.random() < 0.5) rid(-0.35, pick([0xc9486b, 0x2f6fd8, 0x2a9d8f]));
  return g;
}
function newLane(axis) { const roads = axis === 'x' ? RZ() : RX(), r = pick(roads), s = pick([1, -1]); return { r, s, axis, fixed: r + 3.6 * s, dir: axis === 'x' ? s : -s }; }
function spawnOkada() {
  const axis = Math.random() < 0.5 ? 'x' : 'z', l = newLane(axis), lane = { axis, fixed: l.fixed, dir: l.dir }, along = rnd(-250, 250);
  const x = axis === 'x' ? along : l.fixed, z = axis === 'x' ? l.fixed : along, yaw = axis === 'x' ? (l.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (l.dir > 0 ? 0 : Math.PI);
  const m = okadaModel(); m.position.set(x, gy(), z); m.rotation.y = yaw - Math.PI / 2; Z.scene.add(m);
  const c = { m, x, z, yaw, v: 0, color: 0xf2c200, kind: 'car', w: 0.5, l: 1.0, type: 'okada', lane, vmax: rnd(10, 14), __road: l.r, __s: l.s, __off: 0, okada: true };
  Z.traffic().push(c); st.okada.push(c); return c;
}
function spawnDanfo() {
  const axis = Math.random() < 0.5 ? 'x' : 'z', l = newLane(axis), lane = { axis, fixed: l.fixed, dir: l.dir }, along = rnd(-250, 250);
  const x = axis === 'x' ? along : l.fixed, z = axis === 'x' ? l.fixed : along, yaw = axis === 'x' ? (l.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (l.dir > 0 ? 0 : Math.PI);
  const c = carLike('bus', 0xf2c200, x, z, yaw, lane, rnd(7, 10)); c.danfo = true; c.__road = l.r; c.__s = l.s; c.__off = 0; c.__stopCd = rnd(8, 20);
  Z.traffic().push(c); st.danfo.push(c); return c;
}
function applyDensity() {
  if (!Z.city) return; const all = Z.traffic(), low = traffic === 'low';
  const base = all.filter((c) => !c.okada && !c.danfo && !c.__rush && !SKIPT(c) || (c.hiddenT && !c.__rush));
  base.forEach((c, i) => { const hide = low && i % 2 === 1; if (hide !== !!c.hiddenT) { c.hiddenT = hide; c.taken = hide ? true : false; c.m.visible = !hide; } });
  const wantO = low ? 2 : 6, wantD = low ? 2 : 4;
  while (st.okada.length < wantO) spawnOkada(); while (st.danfo.length < wantD) spawnDanfo();
  st.okada.forEach((c, i) => { const hide = i >= wantO; c.taken = hide; c.m.visible = !hide; }); st.danfo.forEach((c, i) => { const hide = i >= wantD; c.taken = hide; c.m.visible = !hide; });
}
const isRush = () => rushMode === 'jam' || (S.hour >= 7 && S.hour < 9.5) || (S.hour >= 16.5 && S.hour < 19.5);
let jamT = 0, squeezeT = 0, stopT = 0, hornT = 0, shoutT = 0, passenger = null;
function jamPool() {
  const max = traffic === 'low' ? 8 : 22, tr = Z.traffic(), rush = isRush() && !S.interior;
  if (rush !== rushWas) { rushWas = rush; if (rush) Z.toast('Rush hour! The roads are full.', 'warn'); }
  // spawn jam cars in front of the player on the nearest big road, bumper to bumper
  if (rush) {
    let guard = 0;
    while (st.pool.length < max && guard++ < 6) {
      const pc = S.inCar || P, horiz = Math.random() < 0.5, roads = horiz ? RZ() : RX(), r = nearRoad(horiz ? pc.z : pc.x, roads), s = pick([1, -1]), axis = horiz ? 'x' : 'z', dir = horiz ? s : -s, fixed = r + 3.6 * s;
      const head = (horiz ? pc.x : pc.z) + rnd(25, 70) * (Math.random() < 0.5 ? 1 : -1), n = Math.min(max - st.pool.length, 6);
      for (let k = 0; k < n; k++) {
        const along = head - dir * k * 8.4; if ((horiz ? RX() : RZ()).some((q) => Math.abs(q - along) < 10)) continue;
        const x = horiz ? along : fixed, z = horiz ? fixed : along, yaw = horiz ? (dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (dir > 0 ? 0 : Math.PI);
        if (tr.some((o) => !o.taken && hyp(o.x - x, o.z - z) < 7.5) || hyp(pc.x - x, pc.z - z) < 9) continue;
        const c = carLike(pick(['sedan', 'hatch', 'suv', 'sedan', 'keke', 'van', 'pickup']), pick([0xd8342b, 0x2f6fd8, 0xe2e2e2, 0x2a2f38, 0xf2b630, 0x2e8b57]), x, z, yaw, { axis, fixed, dir }, rnd(7, 10)); c.__rush = true; tr.push(c); st.pool.push(c);
      }
    }
  }
  // take jam cars away again when it is over or when they are far away (behind the player)
  for (let i = st.pool.length - 1; i >= 0; i--) { const c = st.pool[i], d = hyp(c.x - P.x, c.z - P.z); if ((!rush && d > 60) || d > 190 || c.taken) { const k = tr.indexOf(c); if (k >= 0) tr.splice(k, 1); try { Z.scene.remove(c.m); } catch { /* none */ } st.pool.splice(i, 1); } }
}
function trafficMood(dt) {
  const rush = isRush() && !S.interior, w = W(), tr = Z.traffic(), rainSlow = clamp(w.rain * 1.3, 0, 1);
  const lowK = traffic === 'low' ? 0.85 : 1;
  for (const c of tr) {
    if (c.taken) continue; if (c.vmax == null) continue;
    let v = c.vmax; if (rush && hyp(c.x - P.x, c.z - P.z) < 220) v *= 0.38 * lowK + 0.1;
    if (c.okada) v *= 1 - 0.32 * rainSlow; // okada riders are careful in rain
    if (c.__stop) v = 0;
    if (c.__squeeze) v = Math.max(v, 3.6);
    c.vmax = v;
  }
}
function lead(c) {
  const l = c.lane, s = l.axis === 'x' ? c.x : c.z; let best = null, bg = 1e9;
  for (const o of Z.traffic()) { if (o === c || o.taken || o.okada || o.__squeeze || !o.lane || o.lane.axis !== l.axis || Math.abs(o.lane.fixed - (c.__base != null ? c.__base : l.fixed)) > 0.5 || o.lane.dir !== l.dir) continue; const g = ((l.axis === 'x' ? o.x : o.z) - s) * l.dir; if (g > 0 && g < bg) { bg = g; best = o; } }
  return best ? { o: best, g: bg } : null;
}
function squeeze(dt) {
  squeezeT -= dt; if (squeezeT > 0) return; const step = 0.15; squeezeT = step;
  for (const c of Z.traffic()) {
    if (c.taken || !(c.okada || c.type === 'keke') || hyp(c.x - P.x, c.z - P.z) > 160 || !c.lane) continue;
    if (c.__base == null) c.__base = c.lane.fixed;
    const ld = lead(c), jam = ld && ld.g < 13 && ld.o.v < 2.2 && (c.v < 4);
    const road = nearRoad(c.__base, c.lane.axis === 'x' ? RZ() : RX()), s = c.__base > road ? 1 : -1, tgt = jam || (c.__squeeze && ld && ld.g < 30) ? road + s * 1.2 : c.__base;
    c.__squeeze = Math.abs(c.lane.fixed - c.__base) > 0.3 || !!jam;
    const d = tgt - c.lane.fixed, mv = clamp(d, -2.2 * step, 2.2 * step); if (Math.abs(d) > 0.02) { c.lane.fixed += mv; if (c.lane.axis === 'x') c.z += mv; else c.x += mv; if (c.m) c.m.position.set(c.x, gy(), c.z); }
    if (Math.abs(c.lane.fixed - c.__base) < 0.05 && !jam) c.__squeeze = false;
  }
}
/* ---- danfo stop, conductor shout, passenger ---- */
function conductor(c) {
  if (shoutT > 0 || S.mode !== 'play' || Z.frozen || S.interior) return; const d = hyp(c.x - P.x, c.z - P.z); if (d > 24) return;
  const sub = document.getElementById('sub'); if (sub && sub.classList.contains('on')) return;
  shoutT = 9; try { Z.say('npcm', pick(['Oshodi! Oshodi! Enter enter, one seat remain!', 'Ojuelegba, Yaba, Surulere! Enter, enter! Make we go!', 'Change! Who get change? Una move inside, abeg!', 'Last stop! Anybody for Ikeja? Enter!']), null, 'Conductor'); } catch { /* none */ }
}
function danfoLogic(dt) {
  stopT -= dt; shoutT = Math.max(0, shoutT - dt);
  for (const c of Z.traffic()) {
    if (c.taken || !(c.danfo || c.type === 'bus') || !c.lane) continue;
    if (c.__stop) { c.__stop.t -= dt; if (c.__stop.t > 5.5) { /* slowing in */ } conductor(c); if (c.__stop.t <= 0) { c.__stop = null; c.__stopCd = rnd(20, 45); if (passenger && passenger.c === c) { try { Z.scene.remove(passenger.e.g); } catch { /* none */ } passenger = null; } } continue; }
    c.__stopCd = (c.__stopCd == null ? rnd(8, 25) : c.__stopCd) - dt;
    const d = hyp(c.x - P.x, c.z - P.z);
    if (c.__stopCd <= 0 && d < 75 && d > 12 && c.v > 3) {
      const l = c.lane, s = l.axis === 'x' ? c.x : c.z, nearJ = (l.axis === 'x' ? RX() : RZ()).some((q) => Math.abs((q - s) * l.dir) < 22 && (q - s) * l.dir > -6);
      if (nearJ) { c.__stopCd = 2; continue; }
      c.__stop = { t: 9 }; c.__stopCd = 999;
      // a passenger walks from the pavement to the bus door
      if (!passenger && !LITE || (!passenger && d < 45)) { try { const e = Z.person({ female: Math.random() < 0.5, skin: pick([0x5a3622, 0x7a4a2e, 0x8d5a3a, 0x3e2615]), shirt: pick([0x2f6fd8, 0xc9486b, 0x2a9d8f, 0xf2c14e, 0x7a3fd0]), hair: 0x15110f, pants: 0x20242c, scale: 1 }); const side = c.__s || 1, ax = l.axis; const off = 6.6 * side; const px = ax === 'x' ? c.x + l.dir * 4 : c.__road + off, pz = ax === 'x' ? c.__road + off : c.z + l.dir * 4; e.place(px, pz, 0); e.y = gy(); e.sync(); e.g.visible = true; passenger = { e, c, t: 0 }; } catch { passenger = null; } }
    }
  }
  if (passenger) { const { e, c } = passenger; passenger.t += dt; const dx = c.x - e.x, dz = c.z - e.z, d = hyp(dx, dz); if (d > 1.4) { e.yaw = Math.atan2(dx, dz); e.x += dx / d * 1.6 * dt; e.z += dz / d * 1.6 * dt; e.sync(); e.walkAnim(1.6, dt); } else { try { Z.scene.remove(e.g); } catch { /* none */ } passenger = null; } if (passenger && passenger.t > 12) { try { Z.scene.remove(e.g); } catch { /* none */ } passenger = null; } }
}
/* ---- horns in a jam ---- */
function hornSound(c) {
  const s = ctxOK(); if (!s) return; const d = hyp(c.x - Z.camera.position.x, c.z - Z.camera.position.z), v = clamp(1 - d / 55, 0, 1) * 0.07; if (v < 0.006) return;
  const t = s.ctx.currentTime, f = (c.okada ? 620 : 330) * rnd(0.9, 1.15); [f, f * 1.25].forEach((fr) => { const o = s.ctx.createOscillator(), g = s.ctx.createGain(); o.type = 'square'; o.frequency.value = fr; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.02); g.gain.setValueAtTime(v, t + 0.22); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3); o.connect(g); g.connect(s.out); o.start(t); o.stop(t + 0.32); });
}
function jamHorns(dt) {
  hornT -= dt; if (hornT > 0) return; hornT = rnd(0.7, 2.2); const tr = Z.traffic(); const cand = [];
  for (const c of tr) { if (c.taken || c.v > 0.8 || hyp(c.x - Z.camera.position.x, c.z - Z.camera.position.z) > 55) continue; const ld = lead(c); if (ld && ld.g < 10) cand.push(c); }
  if (cand.length >= 2 || (cand.length && isRush())) hornSound(pick(cand));
}

/* ================= city sounds ================= */
let A = null, lastHour = -1, bellQ = 0;
function audioInit() {
  const s = ctxOK(); if (!s || A) return; const c = s.ctx, buf = noiseBuf(c);
  const loop = (type, f, q) => { const src = c.createBufferSource(); src.buffer = buf; src.loop = true; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q || 0.7; const g = c.createGain(); g.gain.value = 0; src.connect(fl); fl.connect(g); g.connect(s.out); src.start(0, Math.random()); return { g, f: fl }; };
  const genO = [46, 92, 138].map((fr, i) => { const o = c.createOscillator(); o.type = i ? 'square' : 'sawtooth'; o.frequency.value = fr; const og = c.createGain(); og.gain.value = i ? 0.22 : 0.55; o.connect(og); return { o, og }; });
  const gf = c.createBiquadFilter(); gf.type = 'lowpass'; gf.frequency.value = 230; const gg = c.createGain(); gg.gain.value = 0; genO.forEach(({ o, og }) => { og.connect(gf); o.start(); }); gf.connect(gg); gg.connect(s.out);
  const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 11; lg.gain.value = 0.3; lfo.connect(lg); lg.connect(gg.gain); lfo.start();
  A = { c, s, roof: loop('bandpass', 2600, 0.5), patter: loop('highpass', 3800, 0.4), gen: gg };
}
function bell(far = 1) {
  const s = ctxOK(); if (!s) return; const c = s.ctx, t0 = c.currentTime + 0.2; const v = 0.05 * far;
  for (let k = 0; k < 6; k++) { const t = t0 + k * 1.6; [[392, 1], [784 * 1.0, 0.5], [1180, 0.3], [1650, 0.18]].forEach(([fr, a]) => { const o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1400; o.type = 'sine'; o.frequency.value = fr * (1 + (fr > 400 ? 0.003 : 0)); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v * a, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5); o.connect(f); f.connect(g); g.connect(s.out); o.start(t); o.stop(t + 1.6); }); }
}
function azan() {
  const s = ctxOK(); if (!s) return; const c = s.ctx, t0 = c.currentTime + 0.3, v = 0.035;
  const notes = [[293, 0, 1.6], [330, 1.6, 1.0], [349, 2.6, 1.2], [330, 3.8, 0.8], [293, 4.6, 1.2], [262, 5.8, 1.4], [293, 7.2, 1.8], [349, 9.0, 1.0], [392, 10.0, 1.6], [349, 11.6, 1.0], [293, 12.6, 2.4]];
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.8; const mg = c.createGain(); mg.gain.value = 1; f.connect(mg); mg.connect(s.out);
  notes.forEach(([fr, at, dur]) => { const t = t0 + at, o = c.createOscillator(), vib = c.createOscillator(), vg = c.createGain(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(fr * 0.98, t); o.frequency.linearRampToValueAtTime(fr, t + 0.15); vib.frequency.value = 5.2; vg.gain.value = fr * 0.012; vib.connect(vg); vg.connect(o.frequency); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.12); g.gain.setValueAtTime(v, t + dur - 0.2); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.1); o.connect(g); g.connect(f); o.start(t); vib.start(t); o.stop(t + dur + 0.2); vib.stop(t + dur + 0.2); });
}
function ambUpdate(dt) {
  audioInit(); if (!A) return; const c = A.c, t = c.currentTime, w = W();
  // rain on the roof (house) and on the car roof
  const under = S.interior === 'home' ? 1 : S.inCar ? 0.55 : 0, rk = clamp(w.rain * 1.2, 0, 1) * under;
  A.roof.g.gain.setTargetAtTime(rk * 0.11, t, 0.5); A.patter.g.gain.setTargetAtTime(rk * 0.03 * (0.6 + 0.4 * Math.sin(S.time * 3.1)), t, 0.2);
  if (S.interior === 'home' && w.storm > 0.6 && Math.random() < dt * 0.4) { try { /* thunder muffled through the roof by extras32 */ } catch { /* none */ } }
  // generator: loud near home, a little everywhere in town, muffled in the house
  let gv = 0.012; const hd = Z.city && Z.city.doors ? (Z.city.doors.find((d) => d.id === 'home') || null) : null;
  if (S.interior === 'home') gv = 0.03; else if (!S.interior && hd) gv = 0.012 + clamp(1 - hyp(hd.x - P.x, hd.z - P.z) / 55, 0, 1) * 0.05; else if (S.interior) gv = 0;
  if (S.inCar) gv *= 0.3; A.gen.gain.setTargetAtTime(S.mode === 'play' ? gv : 0, t, 0.6);
  // church bell and mosque call, far away, at fixed hours
  const h = S.hour; if (lastHour < 0) lastHour = h;
  const cross = (a) => (lastHour < a && h >= a) || (lastHour > 20 && a < 1 && h < 1);
  if (!S.interior && S.mode === 'play') { if (cross(6.0) || cross(12.5) || cross(17.5)) azan(); else if (cross(8.0) || cross(12.0) || cross(18.0)) bell(); }
  lastHour = h;
}

/* ================= main loop ================= */
let dT = 0;
const prev = Z.update;
Z.update = (dt) => {
  prev && prev(dt);
  try {
    if (!Z.scene || !Z.city || !Z.camera) return; if (S.mode !== 'play' && S.mode !== 'cut') return;
    if (!st.init && S.mode === 'play') { st.init = true; applyDensity(); }
    weatherVisuals(dt); wetDriving(dt);
    dT += dt; if (dT > 0.25) { peopleRain(dT); dT = 0; }
    if (S.mode !== 'play') return;
    jamT -= dt; if (jamT <= 0) { jamT = 1.2; jamPool(); }
    danfoLogic(dt); squeeze(dt); trafficMood(dt); jamHorns(dt); ambUpdate(dt);
  } catch (e) { window.__city55err = String(e && e.stack || e).slice(0, 400); }
};
window.__city55 = { st, get traffic() { return traffic; }, setTraffic, isRush, forceRush: (v) => { rushMode = v ? 'jam' : 'auto'; }, azan, bell, spawnOkada, spawnDanfo, applyDensity, get err() { return window.__city55err; } };
})();
