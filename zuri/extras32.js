// ZURI CITY extras 32: weather. Clear, cloudy, rain and storm that change slowly. Grey sky and fog, wet dark roads that dry slowly,
// slower traffic in rain, lightning and thunder. Kept light: a few sprites, no extra render passes.
(() => {
'use strict';
const T = THREE, { S, P, hyp, rnd, pick, clamp } = Z;
const LITE = !!window.ZURI_LITE;
const STATES = { clear: { cloud: 0.08, rain: 0, storm: 0, d: [130, 260] }, cloudy: { cloud: 0.72, rain: 0, storm: 0, d: [70, 150] }, rain: { cloud: 0.92, rain: 0.7, storm: 0, d: [90, 200] }, storm: { cloud: 1, rain: 1, storm: 1, d: [60, 110] } };
const NEXT = { clear: [['cloudy', 0.75], ['clear', 0.25]], cloudy: [['rain', 0.5], ['clear', 0.4], ['cloudy', 0.1]], rain: [['cloudy', 0.6], ['storm', 0.25], ['rain', 0.15]], storm: [['rain', 0.7], ['cloudy', 0.3]] };
const ICON = { clear: '', cloudy: ' \u2601', rain: ' \u{1F327}', storm: ' \u26C8' };
const W = { state: 'clear', mode: 'auto', cloud: 0.08, rain: 0, storm: 0, wet: 0, t: rnd(40, 90), flash: 0, nextFlash: rnd(8, 16) };
const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
{ const m = lsGet('zuri_wx'); if (m && (STATES[m] || m === 'auto')) { W.mode = m; if (m !== 'auto') { W.state = m; } } }

function chooseNext() { const r = Math.random(); let a = 0; for (const [k, p] of NEXT[W.state]) { a += p; if (r <= a) return k; } return 'clear'; }
function setState(s, instant) { W.state = s; const st = STATES[s]; W.t = rnd(st.d[0], st.d[1]); if (instant) { W.cloud = st.cloud; W.rain = st.rain; W.storm = st.storm; } }
function setMode(m) { W.mode = m; try { localStorage.setItem('zuri_wx', m); } catch { /* none */ } if (m !== 'auto') setState(m, false); else W.t = rnd(20, 50); }

/* ---------- storm cloud ring (cheap sprites) ---------- */
function cloudTexture() { const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d'); for (let i = 0; i < 22; i++) { const x = 18 + Math.random() * 92, y = 22 + Math.random() * 22, r = 12 + Math.random() * 18, gr = g.createRadialGradient(x, y, 1, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill(); } const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t; }
let ring = null; const ringSprites = [];
function buildRing() {
  ring = new T.Group(); const tex = cloudTexture(), n = LITE ? 8 : 14;
  for (let i = 0; i < n; i++) { const m = new T.SpriteMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, fog: false, color: 0x6c7480 }), s = new T.Sprite(m), a = (i / n) * 6.283 + rnd(-0.2, 0.2), r = rnd(650, 1300); s.position.set(Math.cos(a) * r, rnd(150, 300), Math.sin(a) * r); s.scale.set(rnd(380, 620), rnd(110, 190), 1); ring.add(s); ringSprites.push(m); }
  ring.visible = false; Z.scene.add(ring);
}

/* ---------- roads ---------- */
let roads = [], roadBase = null;
function findRoads() { roads = []; Z.scene.traverse((o) => { if (o.isMesh && o.geometry && o.geometry.type === 'PlaneGeometry' && o.material && o.material.map && o.material.isMeshStandardMaterial && (o.material.roughness === 0.92 || o.material.userData.__wx) && Math.min(o.geometry.parameters.width, o.geometry.parameters.height) === 14) { if (!o.material.userData.__wx) o.material.userData.__wx = { r: o.material.roughness }; roads.push(o.material); } }); roads = [...new Set(roads)]; }
function applyRoads() {
  const w = W.wet; for (const m of roads) { const dark = 1 - (LITE ? 0.4 : 0.14) * w; m.color.setScalar(dark); if (LITE) { m.roughness = m.userData.__wx.r - 0.55 * w; m.metalness = 0.14 * w; } }
}

/* ---------- sky and light (called from gfx.update) ---------- */
const GREY = new T.Color(0x7b8592), DARK = new T.Color(0x3d444e), tmp = new T.Color(), flashEl = document.createElement('div');
flashEl.style.cssText = 'position:fixed;inset:0;z-index:12;background:#dfe8ff;opacity:0;pointer-events:none;mix-blend-mode:screen';
document.body.appendChild(flashEl);
function post(c) {
  if (S.interior) return; const cl = W.cloud, r = W.rain, f = W.flash;
  c.sun.intensity *= 1 - 0.58 * cl - 0.12 * r; c.moon.intensity *= 1 - 0.4 * cl;
  c.hemi.intensity *= 1 + 0.12 * cl;
  tmp.copy(GREY).multiplyScalar(0.18 + 0.82 * (1 - c.nightF * 0.9)); const k = clamp(0.55 * cl + 0.25 * r, 0, 0.85); c.scene.fog.color.lerp(tmp, k);
  if (c.scene.fog.near < 5000) { c.scene.fog.near = 120 * (1 - 0.45 * r); c.scene.fog.far = 900 * (1 - 0.5 * r - 0.12 * cl); }
  const su = c.su; su.turbidity.value = 7 + 11 * cl; su.rayleigh.value = 2 - 1.1 * cl; su.mieCoefficient.value = 0.005 + 0.01 * cl;
  c.grade.uniforms.exposure.value *= (1 - 0.1 * cl) * (1 + f * 0.9); c.grade.uniforms.sat.value = 1.1 - 0.3 * cl - 0.12 * r;
  for (const cc of c.clouds) { cc.m.opacity = Math.min(1, cc.m.opacity * (0.55 + 1.1 * cl)); tmp.copy(DARK).lerp(GREY, 0.4); cc.m.color.lerp(tmp, 0.65 * cl); }
  if (ring) { ring.visible = cl > 0.2; if (ring.visible) { ring.position.set(c.camera.position.x, 0, c.camera.position.z); const o = clamp((cl - 0.2) * 1.1, 0, 0.9) * (1 - 0.8 * c.nightF); for (const m of ringSprites) { m.opacity = o; tmp.copy(DARK).lerp(GREY, 0.55 * (1 - c.nightF)).multiplyScalar(1 - 0.55 * W.storm); m.color.copy(tmp); } } }
}

/* ---------- thunder ---------- */
let buf = null;
function thunder(close) {
  try {
    const ctx = typeof SFX !== 'undefined' && SFX.ctx, out = typeof SFX !== 'undefined' && SFX.out; if (!ctx || !out || ctx.state !== 'running') return;
    if (!buf) { buf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate); const d = buf.getChannelData(0); let last = 0; for (let i = 0; i < d.length; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.4; } }
    const t0 = ctx.currentTime + 0.25 + (1 - close) * 2.6, vol = 0.3 + 0.6 * close;
    const rumble = (when, v, len) => { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = buf; f.type = 'lowpass'; f.frequency.setValueAtTime(260, when); f.frequency.exponentialRampToValueAtTime(70, when + len); g.gain.setValueAtTime(0.0001, when); g.gain.exponentialRampToValueAtTime(v, when + 0.18); g.gain.exponentialRampToValueAtTime(0.0001, when + len); s.connect(f); f.connect(g); g.connect(out); s.start(when, Math.random() * 0.4); s.stop(when + len + 0.1); };
    // sharp crack first, then rolling rumbles
    const cr = ctx.createBufferSource(), hf = ctx.createBiquadFilter(), cg = ctx.createGain(); cr.buffer = buf; hf.type = 'highpass'; hf.frequency.value = 900; cg.gain.setValueAtTime(0.0001, t0); cg.gain.exponentialRampToValueAtTime(vol * 0.5, t0 + 0.01); cg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.3); cr.connect(hf); hf.connect(cg); cg.connect(out); cr.start(t0, 1); cr.stop(t0 + 0.4);
    rumble(t0 + 0.02, vol, 3.2); rumble(t0 + 0.9, vol * 0.55, 2.6); rumble(t0 + 1.9, vol * 0.35, 2.2);
  } catch { /* no sound is fine */ }
}
function lightning() { const close = Math.random(); W.flash = 1; setTimeout(() => { W.flash = 0.7; }, 90); setTimeout(() => { W.flash = 1; }, 170); thunder(close); }

/* ---------- main loop ---------- */
const clock = document.getElementById('clock'); let wasPlay = false, baseV = new WeakMap(), ready = false, fxHooked = false, roadT = 0;
const prev = Z.update;
Z.update = (dt) => {
  prev && prev(dt);
  try {
    if (Z.fx && !fxHooked) { Z.fx.post = post; fxHooked = true; }
    if (!Z.scene) return;
    if (!ready && S.mode === 'play') { ready = true; buildRing(); findRoads(); if (W.mode !== 'auto') setState(W.state, true); }
    if (S.mode !== 'play' && S.mode !== 'cut') return;
    // state machine
    if (W.mode === 'auto') { W.t -= dt; if (!W.nxt && W.t < 70) W.nxt = chooseNext(); if (W.t <= 0) { setState(W.nxt || chooseNext(), false); W.nxt = null; } }
    const st = STATES[W.state], k = Math.min(1, dt / 22);
    W.cloud += (st.cloud - W.cloud) * k; W.rain += (st.rain - W.rain) * k; W.storm += (st.storm - W.storm) * k;
    // wet roads: soak quickly in rain, dry slowly after
    if (W.rain > 0.12) W.wet = Math.min(1, W.wet + dt * (0.04 + 0.08 * W.rain)); else W.wet = Math.max(0, W.wet - dt / 150);
    // lightning
    if (W.flash > 0) W.flash = Math.max(0, W.flash - dt * 4);
    flashEl.style.opacity = String(W.flash * 0.55);
    if (W.storm > 0.6 && !S.interior) { W.nextFlash -= dt; if (W.nextFlash <= 0) { W.nextFlash = rnd(6, 17); lightning(); } } else if (W.nextFlash < 4) W.nextFlash = rnd(6, 12);
    // roads
    roadT -= dt; if (roadT <= 0) { roadT = 0.4; if (!roads.length) findRoads(); applyRoads(); }
    // traffic drives slower and more carefully in rain
    const slow = 1 - 0.34 * clamp(W.rain * 1.3, 0, 1) - 0.1 * W.wet;
    for (const c of Z.traffic()) { if (c.vmax != null) { let b = baseV.get(c); if (b == null) { b = c.vmax; baseV.set(c, b); } c.vmax = b * slow; } }
    // your own car: a little less top speed on a wet road
    if (S.inCar && S.mode === 'play') { const cap = 32 * (1 - 0.14 * clamp(W.rain * 1.3 + W.wet * 0.4, 0, 1)); if (S.inCar.v > cap) S.inCar.v = cap; }
    // weather icon next to the clock
    if (clock) { const ic = ICON[W.state]; if (!clock.textContent.endsWith(ic)) clock.textContent += ic; }
  } catch { /* keep playing */ }
};

/* ---------- pause-menu selector so you can try every kind of weather ---------- */
window.__menuAdd = window.__menuAdd || [];
window.__menuAdd.push((el, draw, btn) => {
  const wrap = document.createElement('div'); wrap.innerHTML = '<div style="margin:12px 0 4px">Weather</div><div style="display:flex;gap:5px;flex-wrap:wrap"></div>';
  const row = wrap.lastChild; [['auto', 'Auto'], ['clear', 'Sunny'], ['cloudy', 'Cloudy'], ['rain', 'Rain'], ['storm', 'Storm']].forEach(([k, n]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.style.cssText = 'flex:1;min-width:58px;padding:11px 6px;border:0;border-radius:10px;color:#fff;font:700 14px system-ui;background:' + (W.mode === k ? '#c8102e' : '#2a3246'); b.onclick = () => { setMode(k); draw(); }; row.appendChild(b); });
  el.appendChild(wrap);
});
window.__weather = { W, rainTarget: () => (S.interior ? 0 : W.rain), wetness: () => W.wet, set: (s, instant) => { W.mode = s === 'auto' ? 'auto' : s; if (s !== 'auto') setState(s, !!instant); }, lightning, thunder, post, get state() { return W.state; } };
})();
