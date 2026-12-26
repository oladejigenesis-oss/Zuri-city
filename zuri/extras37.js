// ZURI CITY extras 37: small realism details.
// Birds in daytime (with chirps), headlight beams on cars at night (plus a real spotlight on your own car on non-lite phones),
// market chatter near the market, beach waves near the sea, wet footsteps in rain, door sounds for people entering buildings.
// Street lights, window lights and the moving sun with its shadows already live in gfx.js; this file only checks they follow the clock.
(() => {
'use strict';
const T = THREE, { S, P, hyp, clamp } = Z;
const LITE = !!window.ZURI_LITE, MID = !!window.ZURI_MID;
const nightOf = () => { const el = Math.sin(((S.hour - 6) / 12) * Math.PI); return clamp((0.1 - el) * 6, 0, 1); };
const dayOf = () => { const el = Math.sin(((S.hour - 6) / 12) * Math.PI); return clamp(el * 4, 0, 1); };
const rain = () => (window.__weather ? window.__weather.W.rain : 0);
const rnd = (a, b) => a + Math.random() * (b - a);

/* ---------------- birds ---------------- */
const NB = LITE ? 6 : MID ? 9 : 14;
const wingGeo = new T.BufferGeometry();
wingGeo.setAttribute('position', new T.BufferAttribute(new Float32Array([0, 0, 0.12, 0.55, 0.05, -0.05, 0, 0, -0.12]), 3));
wingGeo.computeVertexNormals();
const birdMat = new T.MeshBasicMaterial({ color: 0x15171c, side: T.DoubleSide, fog: true });
const birds = []; let made = false;
function makeBirds() {
  made = true;
  for (let i = 0; i < NB; i++) {
  const g = new T.Group(), l = new T.Mesh(wingGeo, birdMat), r = new T.Mesh(wingGeo, birdMat); r.scale.x = -1;
  l.frustumCulled = r.frustumCulled = false; g.add(l, r); g.visible = false; Z.scene.add(g);
  birds.push({ g, l, r, cx: 0, cz: 0, rad: rnd(25, 70), a: rnd(0, 6.28), sp: rnd(0.25, 0.5) * (Math.random() < 0.5 ? -1 : 1), h: rnd(14, 34), ph: rnd(0, 6), fl: rnd(9, 14) });
  }
}
let birdsOn = 0;
function recentre(b) { const a = rnd(0, 6.28), d = rnd(0, 55); b.cx = P.x + Math.cos(a) * d; b.cz = P.z + Math.sin(a) * d; }
function birdsUpdate(dt) {
  if (!made) { if (!Z.scene) return; makeBirds(); }
  const want = !S.interior && dayOf() > 0.35 && rain() < 0.3 && S.mode !== 'cut';
  birdsOn += ((want ? 1 : 0) - birdsOn) * Math.min(1, dt * 0.6);
  for (let i = 0; i < birds.length; i++) {
    const b = birds[i], show = birdsOn > 0.5 && i < Math.round(birds.length * birdsOn);
    b.g.visible = show; if (!show) continue;
    if (!b.cx || hyp(b.cx - P.x, b.cz - P.z) > 130) recentre(b);
    b.a += b.sp * dt; b.ph += b.fl * dt;
    const x = b.cx + Math.cos(b.a) * b.rad, z = b.cz + Math.sin(b.a) * b.rad;
    b.g.position.set(x, b.h + Math.sin(b.a * 3 + i) * 1.4, z);
    b.g.rotation.y = -b.a + (b.sp > 0 ? Math.PI : 0) + Math.PI / 2 * (b.sp > 0 ? -1 : 1);
    const f = Math.sin(b.ph) * 0.7; b.l.rotation.z = f; b.r.rotation.z = -f;
  }
}
let chirpT = 3;
function chirp(vol) {
  const c = SFX.ctx; if (!c || c.state !== 'running' || !SFX.out) return;
  const n = 2 + ((Math.random() * 3) | 0); let t = c.currentTime + 0.01; const f0 = rnd(2300, 4300);
  for (let k = 0; k < n; k++) {
    const o = c.createOscillator(), g = c.createGain(); o.type = 'sine';
    o.frequency.setValueAtTime(f0 * rnd(0.9, 1.15), t); o.frequency.exponentialRampToValueAtTime(f0 * rnd(1.15, 1.5), t + 0.07);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    o.connect(g); g.connect(SFX.out); o.start(t); o.stop(t + 0.12); t += rnd(0.1, 0.16);
  }
}
function chirps(dt) {
  chirpT -= dt; if (chirpT > 0) return; chirpT = rnd(3, 8);
  if (birdsOn < 0.6 || S.interior) return;
  let nd = 999; birds.forEach((b) => { if (b.g.visible) nd = Math.min(nd, hyp(b.g.position.x - P.x, b.g.position.z - P.z)); });
  if (nd < 90) chirp(0.05 * clamp(1.2 - nd / 90, 0.1, 1));
}

/* ---------------- headlights at night ---------------- */
const NBEAM = LITE ? 4 : 8;
const beamGeo = new T.ConeGeometry(2.3, 13, 14, 1, true); beamGeo.rotateX(-Math.PI / 2); beamGeo.rotateY(Math.PI / 2); beamGeo.translate(6.5, 0, 0);
const beamMat = new T.MeshBasicMaterial({ color: 0xfff1c9, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: true });
const beams = [];
for (let i = 0; i < NBEAM; i++) { const m = new T.Mesh(beamGeo, beamMat); m.position.set(1.9, 0.72, 0); m.frustumCulled = false; m.renderOrder = 4; m.visible = false; beams.push({ m, car: null }); }
let spot = null, spotTarget = null;
if (!LITE) {
  spot = new T.SpotLight(0xfff0cc, 0, 46, 0.55, 0.6, 1.4); spotTarget = new T.Object3D(); spotTarget.position.set(16, 0, 0);
  spot.position.set(1.9, 1.0, 0); spot.castShadow = false;
}
let hlT = 0, hlNight = 0;
function carList() { const a = []; (Z.traffic ? Z.traffic() : []).forEach((c) => { if (c && c.m && Math.abs(c.v || 0) > 0.8) a.push(c); }); if (S.inCar && S.inCar.m) a.unshift(S.inCar); return a; }
function headlights(dt) {
  const night = nightOf(); hlNight += (night - hlNight) * Math.min(1, dt * 2);
  const on = hlNight > 0.05 || rain() > 0.7 || (window.__weather && window.__weather.W.state === 'storm');
  const strength = Math.max(hlNight, rain() > 0.7 ? 0.5 : 0);
  beamMat.opacity = 0.14 * strength;
  hlT -= dt;
  if (hlT <= 0) {
    hlT = 0.4;
    // detach everything, then give beams to the nearest moving cars
    beams.forEach((b) => { if (b.car && b.m.parent) b.m.parent.remove(b.m); b.car = null; b.m.visible = false; });
    if (on && !S.interior) {
      const cars = carList().map((c) => [hyp(c.x - P.x, c.z - P.z), c]).filter((e) => e[0] < 90).sort((a, b) => a[0] - b[0]).slice(0, NBEAM);
      cars.forEach(([, c], i) => { const b = beams[i]; b.car = c; c.m.add(b.m); b.m.visible = true; });
    }
    // real light on your own car (not on lite phones)
    if (spot) {
      const mine = S.inCar && S.inCar.m;
      if (mine && on) { if (spot.parent !== mine) { mine.add(spot); mine.add(spotTarget); spot.target = spotTarget; } }
      else if (spot.parent) { spot.parent.remove(spot); spotTarget.parent && spotTarget.parent.remove(spotTarget); }
    }
  }
  if (spot) spot.intensity = 3.2 * strength * (spot.parent ? 1 : 0);
}

/* ---------------- ambient sounds: market and beach ---------------- */
let amb = null;
function noiseBuf(c) { const len = c.sampleRate * 2, b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; return b; }
function ambInit() {
  const c = SFX.ctx; if (!c || c.state !== 'running' || !SFX.out || amb) return;
  const buf = noiseBuf(c);
  const mk = (type, freq, q) => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(f); f.connect(g); g.connect(SFX.out); s.start(); return { s, f, g }; };
  const market = mk('bandpass', 520, 0.7), wave = mk('lowpass', 650, 0.5);
  const sw = c.createGain(); sw.gain.value = 0.6; wave.f.disconnect(); wave.f.connect(sw); sw.connect(wave.g);
  const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.11; lg.gain.value = 0.4; lfo.connect(lg); lg.connect(sw.gain); lfo.start();
  amb = { c, market, wave, mt: 0 };
}
function marketDist() { let best = 999; (Z.city.doors || []).forEach((d) => { if (d.id === 'market') best = Math.min(best, hyp(d.x - P.x, d.z - P.z)); }); return best; }
function ambUpdate(dt) {
  if (!amb) { ambInit(); return; }
  const c = amb.c, t = c.currentTime;
  const out = S.interior || S.mode === 'cut';
  const md = out ? 999 : marketDist();
  const mv = clamp(1 - md / 45, 0, 1) * 0.07 * (S.inCar ? 0.4 : 1) * (1 - rain() * 0.4);
  amb.market.g.gain.setTargetAtTime(mv, t, 0.4);
  amb.market.f.frequency.setTargetAtTime(480 + Math.sin(S.time * 0.9) * 120 + Math.sin(S.time * 2.3) * 60, t, 0.2);
  // beach: the sea is at the far south of the map
  const sd = out ? 999 : Math.max(0, 286 - P.z), wv = clamp(1 - sd / 70, 0, 1) * 0.16;
  amb.wave.g.gain.setTargetAtTime(wv, t, 0.4);
  // vendor voices: short voiced blips near the market
  amb.mt -= dt;
  if (amb.mt <= 0) { amb.mt = rnd(1.2, 3.2); if (mv > 0.02) { const o = c.createOscillator(), g = c.createGain(), f = rnd(150, 230); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * rnd(0.8, 1.3), t + 0.25); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(mv * 0.35, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3); const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = rnd(600, 1100); o.connect(bp); bp.connect(g); g.connect(SFX.out); o.start(t); o.stop(t + 0.32); } }
}

/* ---------------- wet footsteps and doors for people nearby ---------------- */
let wetT = 0, doorSeen = new WeakMap();
function nearbySounds(dt) {
  wetT -= dt; if (wetT > 0) return; wetT = 0.45;
  const c = SFX.ctx; if (!c || c.state !== 'running') return;
  if (!S.interior && !S.inCar && P.spd > 1.2 && window.__weather && window.__weather.wetness() > 0.5) { // splash under your own feet
    const n = c.createBufferSource(); n.buffer = noiseBuf(c); const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1800; const g = c.createGain(); g.gain.setValueAtTime(0.05, c.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.12); n.connect(f); f.connect(g); g.connect(SFX.out); n.start(c.currentTime, Math.random()); n.stop(c.currentTime + 0.14);
  }
  // a person going into a building near you makes a door sound
  (Z.npcs ? Z.npcs() : []).forEach((n) => {
    const st = n.life && n.life.state, was = doorSeen.get(n); doorSeen.set(n, st);
    if (st === 'inside' && was && was !== 'inside' && hyp(n.x - P.x, n.z - P.z) < 16 && !S.interior && SFX.door) SFX.door();
  });
}

const prev = Z.update;
Z.update = (dt) => {
  prev && prev(dt);
  try { birdsUpdate(dt); chirps(dt); headlights(dt); ambUpdate(dt); nearbySounds(dt); } catch (e) { window.__e37 = String(e && e.stack || e).slice(0, 300); }
};
window.__extras37 = { birds, beams, get birdsOn() { return birdsOn; }, chirp, get amb() { return amb; }, headlights };
})();
