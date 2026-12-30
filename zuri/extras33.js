// ZURI CITY extras 33: better driving and traffic.
// Visible traffic lights, cars that give way and honk when something blocks them, real crashes between your car and traffic,
// car damage (smoke, flickering and broken lights, lower top speed, repair button), a speedometer, and cars that park neatly at the curb.
(() => {
'use strict';
const T = THREE, { S, P, hyp, rnd, pick, clamp } = Z;
const LITE = !!window.ZURI_LITE;
const RX = () => Z.city.ROADS_X, RZ = () => Z.city.ROADS_Z;
const sgn = (v) => (v < 0 ? -1 : 1);

/* =============== traffic lights you can see =============== */
let lights = null, lightKey = '';
const C_G = new T.Color(0.15, 1.5, 0.35), C_A = new T.Color(1.6, 1.0, 0.1), C_R = new T.Color(1.6, 0.12, 0.1);
function buildLights() {
  const pts = []; // [x, z, axis]
  for (const r of RZ()) for (const cr of RX()) for (const dir of [1, -1]) pts.push([cr - dir * 8.8, r + dir * 7.6, 'x']);
  for (const r of RX()) for (const cr of RZ()) for (const dir of [1, -1]) pts.push([r - dir * 7.6, cr - dir * 8.8, 'z']);
  const n = pts.length, poleG = new T.CylinderGeometry(0.06, 0.08, 4.4, 5), headG = new T.BoxGeometry(0.34, 0.34, 0.34);
  const poles = new T.InstancedMesh(poleG, new T.MeshStandardMaterial({ color: 0x2c3038, roughness: 0.6, metalness: 0.5 }), n), heads = new T.InstancedMesh(headG, new T.MeshBasicMaterial({ color: 0xffffff, fog: true }), n), m4 = new T.Matrix4();
  pts.forEach(([x, z], i) => { m4.makeTranslation(x, 2.2, z); poles.setMatrixAt(i, m4); m4.makeTranslation(x, 4.55, z); heads.setMatrixAt(i, m4); heads.setColorAt(i, C_R); });
  heads.instanceColor.needsUpdate = true; poles.matrixAutoUpdate = heads.matrixAutoUpdate = false;
  const g = new T.Group(); g.add(poles, heads); Z.city.root.add(g); lights = { pts, heads, g };
}
function updateLights() {
  const ph = S.time / 12, idx = Math.floor(ph), left = (1 - (ph - idx)) * 12, xGreen = idx % 2 === 0;
  const st = (axis) => { const green = (axis === 'x') === xGreen; return green ? (left < 1.6 ? 'a' : 'g') : 'r'; };
  const kx = st('x'), kz = st('z'), key = kx + kz; if (key === lightKey) return; lightKey = key;
  const col = { g: C_G, a: C_A, r: C_R };
  lights.pts.forEach(([, , axis], i) => lights.heads.setColorAt(i, col[axis === 'x' ? kx : kz])); lights.heads.instanceColor.needsUpdate = true;
}

/* =============== sound helpers =============== */
function honk(c, n) {
  try {
    const ctx = typeof SFX !== 'undefined' && SFX.ctx, out = typeof SFX !== 'undefined' && SFX.out; if (!ctx || !out || ctx.state !== 'running') return;
    const d = hyp(c.x - Z.camera.position.x, c.z - Z.camera.position.z), v = clamp(1 - d / 50, 0, 1) * 0.1; if (v < 0.005) return; const f = 380 * (0.9 + (c.__hp = c.__hp || Math.random() * 0.25));
    for (let i = 0; i < (n || 1); i++) { const t = ctx.currentTime + i * 0.32; [f, f * 1.26].forEach((fr) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'square'; o.frequency.value = fr; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.02); g.gain.setValueAtTime(v, t + 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28); const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500; o.connect(lp); lp.connect(g); g.connect(out); o.start(t); o.stop(t + 0.32); }); }
  } catch { /* none */ }
}
function crashSound(power) { try { if (typeof SFX !== 'undefined' && SFX.crash && power > 4) SFX.crash(); } catch { /* none */ } }

/* =============== damage, smoke, lights =============== */
const dmgOf = (c) => c.dmg || 0;
let darkLights = null;
function lightMesh(c) { return c && c.m && c.m.children && c.m.children[1]; }
function hurtCar(c, amount) {
  if (!c) return; c.dmg = clamp(dmgOf(c) + amount, 0, 100);
  if (c === S.inCar && amount > 2) { try { Z.toast(c.dmg > 80 ? 'The car is falling apart!' : c.dmg > 55 ? 'Smoke from the engine!' : 'The car took a hit.', c.dmg > 55 ? 'warn' : ''); } catch { /* none */ } }
}
const SM = []; let smokeTex = null, smokeGroup = null, smokeT = 0;
function buildSmoke() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  smokeTex = new T.CanvasTexture(cv); smokeGroup = new T.Group(); Z.scene.add(smokeGroup); const n = LITE ? 10 : 18;
  for (let i = 0; i < n; i++) { const m = new T.SpriteMaterial({ map: smokeTex, transparent: true, opacity: 0, depthWrite: false, color: 0x555555 }), s = new T.Sprite(m); s.visible = false; smokeGroup.add(s); SM.push({ s, m, life: 0, max: 1, vy: 1, sz: 1 }); }
}
function puff(c) {
  const p = SM.find((q) => q.life <= 0); if (!p) return; const d = dmgOf(c), black = d > 82;
  const hx = c.x + Math.sin(c.yaw) * 1.7 + rnd(-0.3, 0.3), hz = c.z + Math.cos(c.yaw) * 1.7 + rnd(-0.3, 0.3); p.s.position.set(hx, 1.05, hz); p.life = p.max = rnd(1.1, 1.8); p.vy = rnd(1.2, 2.0); p.sz = rnd(0.7, 1.2); p.black = black; p.s.visible = true; p.m.color.setHex(black ? 0x1b1b1b : 0x8a8a8a);
}
function updateSmoke(dt) {
  for (const p of SM) { if (p.life <= 0) continue; p.life -= dt; const k = 1 - p.life / p.max; if (p.life <= 0) { p.s.visible = false; p.m.opacity = 0; continue; } p.s.position.y += p.vy * dt; p.s.position.x += 0.35 * dt; const sz = p.sz * (1 + k * 2.4); p.s.scale.set(sz, sz, 1); p.m.opacity = (p.black ? 0.7 : 0.5) * Math.sin(Math.PI * Math.min(1, k * 1.15)); }
  smokeT -= dt; if (smokeT > 0) return; smokeT = 0.12;
  const list = []; if (S.inCar) list.push(S.inCar); for (const c of Z.traffic()) if (dmgOf(c) > 55 && hyp(c.x - P.x, c.z - P.z) < 50) list.push(c); for (const c of Z.parked()) if (dmgOf(c) > 55 && hyp(c.x - P.x, c.z - P.z) < 50) list.push(c);
  let n = 0; for (const c of list) { if (dmgOf(c) <= 55 || n++ > 3) continue; if (Math.random() < 0.35 + 0.65 * (dmgOf(c) - 55) / 45) puff(c); }
}
function updateLightsDamage(c, tnow) {
  const lm = lightMesh(c); if (!lm) return; if (!c.__lm0) c.__lm0 = lm.material; if (!darkLights) { darkLights = new T.MeshBasicMaterial({ vertexColors: true }); darkLights.color.setScalar(0.1); }
  const d = dmgOf(c); const bad = d > 70 || (d > 40 && Math.sin(tnow * 11 + (c.__ph = c.__ph || Math.random() * 9)) > 0.15 && Math.sin(tnow * 3.1 + c.__ph) > -0.2);
  const want = bad ? darkLights : c.__lm0; if (lm.material !== want) lm.material = want;
}

/* =============== crashes with traffic =============== */
const circles = (c) => { const sx = Math.sin(c.yaw), sz = Math.cos(c.yaw); return [[c.x + sx * 1.25, c.z + sz * 1.25], [c.x - sx * 1.25, c.z - sz * 1.25]]; };
let hitCd = 0, wantedCd = 0;
function crashes(dt) {
  const pc = S.inCar; hitCd = Math.max(0, hitCd - dt); wantedCd = Math.max(0, wantedCd - dt); if (!pc) return;
  const pcs = circles(pc);
  for (const c of Z.traffic()) {
    if (c.taken || Math.abs(c.x - pc.x) > 6 || Math.abs(c.z - pc.z) > 6) continue;
    let best = null, bp = 0; for (const a of pcs) for (const b of circles(c)) { const dx = a[0] - b[0], dz = a[1] - b[1], d = hyp(dx, dz), pen = 2.3 - d; if (pen > bp) { bp = pen; best = [dx / (d || 1), dz / (d || 1)]; } }
    if (!best) continue;
    // push apart
    pc.x += best[0] * bp * 0.65; pc.z += best[1] * bp * 0.65; c.x -= best[0] * bp * 0.35 * (c.lane.axis === 'x' ? 1 : 0.2); c.z -= best[1] * bp * 0.35 * (c.lane.axis === 'z' ? 1 : 0.2);
    const pv = [Math.sin(pc.yaw) * pc.v, Math.cos(pc.yaw) * pc.v], tv = [Math.sin(c.yaw) * c.v, Math.cos(c.yaw) * c.v], rel = (pv[0] - tv[0]) * -best[0] + (pv[1] - tv[1]) * -best[1];
    if (rel > 1.2 && hitCd <= 0) {
      hitCd = 0.45; const power = Math.abs(rel); crashSound(power); pc.v *= 0.45; c.v = 0; c.__stun = 3 + power * 0.15; c.__honk = 0.8;
      hurtCar(pc, clamp((power - 3) * 2.4, 3, 42)); hurtCar(c, clamp((power - 3) * 2.8, 4, 55));
      try { Z.onHurt && power > 7 && Z.onHurt(power * 0.6); } catch { /* none */ }
      if (power > 6 && wantedCd <= 0 && Z.witness && Z.witness(32)) { wantedCd = 25; Z.wanted(1, 'bump'); Z.toast('You hit a car in front of witnesses!', 'warn'); }
    }
    Z.setCar(pc); Z.setCar(c);
  }
}

/* =============== traffic manners: give way at junctions, honk when blocked =============== */
let mannerT = 0;
function manners(dt) {
  mannerT -= dt; if (mannerT > 0) return; const step = 0.1; mannerT = step; const tr = Z.traffic(), tgt = S.inCar || (!S.interior ? P : null);
  for (let i = 0; i < tr.length; i++) { const a = tr[i]; if (a.taken || hyp(a.x - P.x, a.z - P.z) > 140) continue;
    if (a.__stun > 0) { a.__stun -= step; a.v = 0; }
    for (let j = i + 1; j < tr.length; j++) { const b = tr[j]; if (b.taken || a.lane.axis === b.lane.axis) continue; const d = hyp(a.x - b.x, a.z - b.z); if (d < 7.5) { if (!(b.__stun > 0)) b.v = Math.min(b.v, Math.max(0, b.v - 14 * step)); } } // the later car gives way
    // keep a safe gap behind the car in front (the base game only slows them gently)
    { const la = a.lane, sa = la.axis === 'x' ? a.x : a.z; let lead = null, lg = 1e9; for (let j = 0; j < tr.length; j++) { const b = tr[j]; if (b === a || b.taken || b.lane.axis !== la.axis || b.lane.fixed !== la.fixed || b.lane.dir !== la.dir) continue; const g = ((la.axis === 'x' ? b.x : b.z) - sa) * la.dir; if (g > 0 && g < lg) { lg = g; lead = b; } }
      if (lead && lg < 10) { const allow = Math.max(0, (lg - 6.0) * 1.4); if (a.v > allow) a.v = Math.max(allow, a.v - 20 * step); } }
    // honk when something stands in the lane ahead
    const l = a.lane, s = l.axis === 'x' ? a.x : a.z; let blocked = false;
    if (a.v < 0.8 && tgt) { const bf = l.axis === 'x' ? tgt.z : tgt.x, bs = l.axis === 'x' ? tgt.x : tgt.z, gap = (bs - s) * l.dir; if (Math.abs(bf - l.fixed) < 2.6 && gap > 0 && gap < 13) blocked = true; }
    if (!blocked && a.v < 0.8 && a.__stun > 0) blocked = false;
    a.__bk = blocked ? (a.__bk || 0) + step : 0; a.__hc = Math.max(0, (a.__hc || 0) - step);
    if (a.__honk > 0) { a.__honk -= step; if (a.__honk <= 0) { honk(a, 2); a.__honk = 0; } }
    if (a.__bk > 2.4 && a.__hc <= 0) { a.__hc = rnd(4, 7); a.__bk = 1; honk(a, Math.random() < 0.4 ? 2 : 1); if (Math.random() < 0.3 && hyp(a.x - P.x, a.z - P.z) < 25) { try { Z.say('npcm', pick(['Move your car, my friend!', 'Oga, the road is not your bedroom!', 'Come on, I am late!']), null, 'Driver'); } catch { /* none */ } } }
  }
}

/* =============== speedometer and repair =============== */
const css = document.createElement('style'); css.textContent = '#spd{position:fixed;z-index:15;right:calc(14px + env(safe-area-inset-right,0px));bottom:calc(58px + env(safe-area-inset-bottom,0px));width:128px;padding:8px 12px 9px;border-radius:14px;background:rgba(8,12,20,.72);border:1.5px solid #ffffff33;color:#fff;font:700 12px system-ui;text-align:center;display:none;backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);pointer-events:none}#spd b{display:block;font:800 36px/1 system-ui;letter-spacing:-.02em}#spd small{color:#aab6c8;font-weight:600}#spd .bar{display:block;height:6px;border-radius:3px;background:#2a3246;margin:6px 0 4px;overflow:hidden}#spd .bar u{display:block;height:100%;width:0;background:#2ecc71;text-decoration:none}#spd .hp{font-size:11px;color:#9fb0c8}#spd .fix{pointer-events:auto;margin-top:7px;min-height:38px;width:100%;border:0;border-radius:10px;background:#c8102e;color:#fff;font:800 13px system-ui;display:none;touch-action:manipulation}@media(pointer:coarse){#spd{right:auto;left:calc(18px + env(safe-area-inset-left,0px));bottom:calc(178px + env(safe-area-inset-bottom,0px));width:112px;padding:6px 8px 7px}#spd b{font-size:30px}}';
document.head.appendChild(css);
const sp = document.createElement('div'); sp.id = 'spd'; sp.innerHTML = '<b id="spdN">0</b><small>km/h</small><span class="bar"><u id="spdB"></u></span><span class="hp" id="spdH"></span><button type="button" class="fix" id="spdF">Repair</button>'; document.body.appendChild(sp);
const spN = sp.querySelector('#spdN'), spB = sp.querySelector('#spdB'), spH = sp.querySelector('#spdH'), spF = sp.querySelector('#spdF');
const repairCost = (c) => (Z.repairCost ? Z.repairCost(c) : Math.ceil(dmgOf(c) * 1.2));
function repair() { const c = S.inCar; if (!c || dmgOf(c) < 8 || Math.abs(c.v) > 0.8) return; const cost = repairCost(c); if (S.money < cost) { Z.toast('Repair costs $' + cost + '. Not enough cash.', 'warn'); return; } S.money -= cost; c.dmg = 0; const lm = lightMesh(c); if (lm && c.__lm0) lm.material = c.__lm0; try { SFX.coins && SFX.coins(); } catch { /* none */ } Z.toast('Car repaired for $' + cost + '.', 'good'); }
spF.addEventListener('click', repair); spF.addEventListener('touchend', (e) => { e.preventDefault(); repair(); });
addEventListener('keydown', (e) => { if (e.target.tagName !== 'INPUT' && e.key.toLowerCase() === 'r' && S.inCar && S.mode === 'play') repair(); });
function hud() {
  const c = S.inCar, show = !!c && S.mode === 'play' && !S.interior; sp.style.display = show ? 'block' : 'none'; if (!show) return;
  const kmh = Math.round(Math.abs(c.v) * 3.6); spN.textContent = String(kmh); const k = clamp(Math.abs(c.v) / 32, 0, 1); spB.style.width = (k * 100) + '%'; spB.style.background = k > 0.85 ? '#e74c3c' : k > 0.6 ? '#f1c40f' : '#2ecc71';
  const d = dmgOf(c), health = Math.round(100 - d); const wet = window.__weather ? window.__weather.wetness() > 0.4 : false;
  spH.textContent = (d < 3 ? 'Engine 100%' : 'Engine ' + health + '%') + (wet ? '  \u{1F327} wet road' : ''); spH.style.color = d > 70 ? '#ff6b5e' : d > 35 ? '#ffd166' : '#9fb0c8';
  const canFix = d >= 8 && Math.abs(c.v) < 0.8; spF.style.display = canFix ? 'block' : 'none'; if (canFix) spF.textContent = '\u{1F527} Repair  $' + repairCost(c) + (Z.touch ? '' : '  (R)');
}

/* =============== neat parking =============== */
const tweens = new Set();
function curbSpot(c) {
  const rx = RX(), rz = RZ(); let best = null, bd = 9;
  for (const z of rz) { const d = Math.abs(c.z - z); if (d < bd && !rx.some((x) => Math.abs(c.x - x) < 15)) { bd = d; best = { horiz: true, r: z, side: c.z >= z ? 1 : -1 }; } }
  for (const x of rx) { const d = Math.abs(c.x - x); if (d < bd && !rz.some((z) => Math.abs(c.z - z) < 15)) { bd = d; best = { horiz: false, r: x, side: c.x >= x ? 1 : -1 }; } }
  if (!best) return null; const lat = best.r + 5.7 * best.side, yaw = best.horiz ? (best.side > 0 ? Math.PI / 2 : -Math.PI / 2) : (best.side > 0 ? Math.PI : 0);
  const tx = best.horiz ? c.x : lat, tz = best.horiz ? lat : c.z; for (const o of Z.parked()) { if (o !== c && hyp(o.x - tx, o.z - tz) < 6.2) return null; }
  return { horiz: best.horiz, lat, yaw };
}
const wrapA = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
function tween(c, horiz, lat, yaw, dur, boxed) { for (const t of tweens) if (t.c === c) tweens.delete(t); tweens.add({ c, horiz, lat0: horiz ? c.z : c.x, lat1: lat, y0: c.yaw, dy: wrapA(yaw - c.yaw), t: 0, dur, boxed }); }
function stepTweens(dt) {
  for (const t of tweens) { const c = t.c; if (c.taken) { tweens.delete(t); continue; } t.t += dt; const k = Math.min(1, t.t / t.dur), e = k * k * (3 - 2 * k); const lat = t.lat0 + (t.lat1 - t.lat0) * e; if (t.horiz) c.z = lat; else c.x = lat; c.yaw = t.y0 + t.dy * e;
    if (t.boxed && c.box) { const hz = Math.abs(Math.sin(c.yaw)) > 0.5; c.box.x = c.x; c.box.z = c.z; c.box.hw = hz ? 2.25 : 1.05; c.box.hd = hz ? 1.05 : 2.25; } Z.setCar(c); if (k >= 1) tweens.delete(t); }
}
const oExit = Z.exitCar;
Z.exitCar = function () { const c = S.inCar; const r = oExit.apply(this, arguments); try { if (c && !S.inCar && Math.abs(c.v) < 4) { const sp2 = curbSpot(c); if (sp2) tween(c, sp2.horiz, sp2.lat, sp2.yaw, 0.8, true); } } catch { /* none */ } return r; };
window.__park = {
  toCurb(c) { const l = c.lane; if (!l) return; const road = (l.axis === 'x' ? RZ() : RX()).reduce((a, b) => (Math.abs(b - l.fixed) < Math.abs(a - l.fixed) ? b : a)); const side = sgn(l.fixed - road); tween(c, l.axis === 'x', road + 5.7 * side, c.yaw, 1.0, true); },
  toLane(c) { const l = c.lane; if (!l) return; tween(c, l.axis === 'x', l.fixed, l.axis === 'x' ? (l.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (l.dir > 0 ? 0 : Math.PI), 1.0, false); }, curbSpot, tweens
};

/* =============== main loop =============== */
const oLoud = Z.onLoud; Z.onLoud = (kind) => { oLoud && oLoud(kind); try { if (kind === 'crash' && S.inCar) { const sp2 = Math.abs(S.inCar.v); hurtCar(S.inCar, clamp((sp2 - 5) * 2.2, 3, 40)); } } catch { /* none */ } };
let ready = false;
const prev = Z.update;
Z.update = (dt) => {
  prev && prev(dt);
  try {
    if (!Z.scene || !Z.city) return;
    if (!ready && S.mode === 'play') { ready = true; buildLights(); buildSmoke(); }
    if (!ready) return; if (S.mode !== 'play' && S.mode !== 'cut') return;
    updateLights(); stepTweens(dt);
    if (S.mode === 'play') { crashes(dt); manners(dt); }
    // damaged engines are slower
    const c = S.inCar; if (c && c.dmg > 0 && S.mode === 'play') { const cap = 32 * (1 - 0.55 * c.dmg / 100); if (c.v > cap) c.v = cap; }
    for (const t of Z.traffic()) { if (t.dmg > 0) { t.v = Math.min(t.v, Math.max(2, (t.vmax || 10) * (1 - 0.55 * t.dmg / 100))); } if ((t.dmg || 0) > 40 && hyp(t.x - P.x, t.z - P.z) < 60) updateLightsDamage(t, S.time); }
    if (c) updateLightsDamage(c, S.time);
    updateSmoke(dt); hud();
  } catch { /* keep playing */ }
};
window.__extras33 = { get tweensCount() { return tweens.size; }, hurtCar, honk, repair, curbSpot, tween, get lights() { return lights; }, speedo: sp };
})();
