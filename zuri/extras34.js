// ZURI CITY extras 34: a clearer wanted system.
// 1-2 stars: police chase you on foot and in a patrol car. 3-4 stars: more cars and roadblocks. 5 stars: a helicopter with a searchlight.
// Police only know where you are while they can see you. When they lose sight the stars flash, they go to the last place they saw you,
// and the stars drop one by one while you stay hidden. Hiding inside a building works faster.
(() => {
'use strict';
const T = THREE, { S, P, hyp, rnd, clamp, angDiff } = Z;
const LITE = !!window.ZURI_LITE;
const E2 = () => window.__extras2;
let lastKnown = { x: P.x, z: P.z }, sightT = 99, searching = false, prevW = 0, hideT = 0, losT = 0, seenNow = false, nearest = 999, saidSearch = false, sawHeli = false;
Z.copTarget = () => (searching ? lastKnown : P);
Z.copSeen = () => S.wanted > 0 && !searching;
Z.policeState = () => (S.wanted <= 0 ? 'none' : searching ? 'searching' : 'seen');

/* ---------- HUD: tier label and flashing stars ---------- */
const css = document.createElement('style'); css.textContent = '@keyframes wxb{0%,49%{opacity:1}50%,100%{opacity:.18}}#stars.wxflash b{animation:wxb .8s steps(1) infinite}#wtier{font:700 11px system-ui;letter-spacing:.06em;text-transform:uppercase;margin-top:2px;min-height:14px;text-shadow:0 2px 5px #000}@media(pointer:coarse){#wtier{font-size:10px}}';
document.head.appendChild(css);
const starsEl = document.getElementById('stars'), tier = document.createElement('div'); tier.id = 'wtier'; starsEl.parentNode.insertBefore(tier, starsEl.nextSibling);
const TIERS = ['', 'Police chase', 'Police chase', 'Roadblocks', 'Roadblocks', 'Helicopters'];

/* ---------- line of sight ---------- */
function los(x, z) { const dx = P.x - x, dz = P.z - z, d = hyp(dx, dz), n = Math.max(2, Math.ceil(d / 3)); for (let i = 1; i < n; i++) { const t = i / n; if (Z.blocked(x + dx * t, z + dz * t, 0.2)) return false; } return true; }

/* ---------- helicopter ---------- */
let heli = null, hsnd = null;
function buildHeli() {
  const g = new T.Group(), M = (c, r = 0.6, m = 0.2) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  const body = new T.Mesh(new T.SphereGeometry(1.4, 14, 10), M(0x1d3f8f)); body.scale.set(1, 0.85, 1.75); g.add(body);
  const glass = new T.Mesh(new T.SphereGeometry(1.0, 10, 8), M(0x9fd2ff, 0.1, 0.6)); glass.scale.set(0.9, 0.7, 1); glass.position.set(0, 0.35, 1.45); g.add(glass);
  const boom = new T.Mesh(new T.CylinderGeometry(0.2, 0.11, 5.2, 7), M(0x16306f)); boom.rotation.x = Math.PI / 2; boom.position.set(0, 0.2, -3.8); g.add(boom);
  const fin = new T.Mesh(new T.BoxGeometry(0.08, 1.2, 0.9), M(0x16306f)); fin.position.set(0, 0.8, -6.2); g.add(fin);
  const mast = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 0.6, 6), M(0x222222)); mast.position.y = 1.55; g.add(mast);
  const rotor = new T.Group(); rotor.position.y = 1.9; const bl = new T.BoxGeometry(11, 0.05, 0.28), bm = M(0x15181d); const b1 = new T.Mesh(bl, bm), b2 = new T.Mesh(bl, bm); b2.rotation.y = Math.PI / 2; rotor.add(b1, b2);
  const disc = new T.Mesh(new T.CircleGeometry(5.5, 20), new T.MeshBasicMaterial({ color: 0x20242b, transparent: true, opacity: 0.1, side: T.DoubleSide, depthWrite: false })); disc.rotation.x = -Math.PI / 2; rotor.add(disc); g.add(rotor);
  const tr = new T.Mesh(new T.BoxGeometry(0.05, 1.3, 0.12), bm); tr.position.set(0.2, 0.8, -6.3); g.add(tr);
  for (const sx of [-0.95, 0.95]) { const sk = new T.Mesh(new T.BoxGeometry(0.1, 0.08, 3.4), M(0x222222)); sk.position.set(sx, -1.25, 0.2); g.add(sk); const lg = new T.Mesh(new T.BoxGeometry(0.08, 0.9, 0.08), M(0x222222)); lg.position.set(sx, -0.8, 0.9); g.add(lg); }
  const lamp = new T.Mesh(new T.SphereGeometry(0.28, 8, 6), new T.MeshBasicMaterial({ color: new T.Color(3, 3, 2.4) })); lamp.position.set(0, -1.15, 1.2); g.add(lamp);
  const rl = new T.Mesh(new T.SphereGeometry(0.12, 6, 5), new T.MeshBasicMaterial({ color: new T.Color(3, 0.1, 0.1) })), bl2 = new T.Mesh(new T.SphereGeometry(0.12, 6, 5), new T.MeshBasicMaterial({ color: new T.Color(0.1, 0.5, 3) })); rl.position.set(-0.5, 1.2, 0.2); bl2.position.set(0.5, 1.2, 0.2); g.add(rl, bl2);
  const beam = new T.Mesh(new T.CylinderGeometry(0.5, 5.6, 1, 18, 1, true), new T.MeshBasicMaterial({ color: 0xfff2c8, transparent: true, opacity: 0.17, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false }));
  const ring = new T.Mesh(new T.CircleGeometry(5.6, 24), new T.MeshBasicMaterial({ color: 0xfff2c8, transparent: true, opacity: 0.3, blending: T.AdditiveBlending, depthWrite: false })); ring.rotation.x = -Math.PI / 2;
  Z.scene.add(g, beam, ring);
  return { g, rotor, rl, bl2, beam, ring, x: 0, y: 36, z: 0, yaw: 0, a: rnd(0, 6.28), bx: P.x, bz: P.z, leaving: 0, fire: 1.5, shot: false, tilt: 0 };
}
function heliSound(on) {
  try {
    const ctx = typeof SFX !== 'undefined' && SFX.ctx, out = typeof SFX !== 'undefined' && SFX.out; if (!ctx || !out || ctx.state !== 'running') return;
    if (on && !hsnd) { const osc = ctx.createOscillator(), osc2 = ctx.createOscillator(), lp = ctx.createBiquadFilter(), chop = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain(), m = ctx.createGain(); osc.type = 'sawtooth'; osc.frequency.value = 58; osc2.type = 'square'; osc2.frequency.value = 29; lp.type = 'lowpass'; lp.frequency.value = 420; chop.gain.value = 0.5; lfo.frequency.value = 13; lg.gain.value = 0.5; m.gain.value = 0; lfo.connect(lg); lg.connect(chop.gain); osc.connect(lp); osc2.connect(lp); lp.connect(chop); chop.connect(m); m.connect(out); osc.start(); osc2.start(); lfo.start(); hsnd = { osc, osc2, lfo, m }; }
    else if (!on && hsnd) { try { hsnd.m.gain.value = 0; hsnd.osc.stop(); hsnd.osc2.stop(); hsnd.lfo.stop(); } catch { /* none */ } hsnd = null; }
  } catch { /* none */ }
}
function removeHeli() { if (!heli) return; Z.scene.remove(heli.g, heli.beam, heli.ring); heli = null; heliSound(false); }
const UP = new T.Vector3(0, -1, 0), dirV = new T.Vector3(), qv = new T.Quaternion();
function updateHeli(dt) {
  const want5 = S.wanted >= 5 && !S.interior;
  if (want5 && !heli && S.mode === 'play') { heli = buildHeli(); const a = rnd(0, 6.28); heli.x = P.x + Math.cos(a) * 170; heli.z = P.z + Math.sin(a) * 170; heli.g.position.set(heli.x, heli.y, heli.z); Z.toast('A police helicopter is coming!', 'warn'); try { Z.say('cop', 'Air unit, we have eyes on the suspect. Light him up!', null, 'Police radio'); } catch { /* none */ } }
  if (!heli) return; if (S.wanted < 5) heli.leaving += dt; else heli.leaving = 0;
  if (heli.leaving > 5) { heli.y += 12 * dt; if (heli.y > 90 || heli.leaving > 14) { removeHeli(); return; } }
  const tp = searching ? lastKnown : P; heli.a += dt * 0.35; const wx = tp.x + Math.cos(heli.a) * 22, wz = tp.z + Math.sin(heli.a) * 22, dx = wx - heli.x, dz = wz - heli.z, d = hyp(dx, dz), sp = Math.min(d * 1.2, 34);
  if (d > 0.2) { heli.x += dx / d * sp * dt; heli.z += dz / d * sp * dt; } if (!heli.leaving) heli.y += (36 - heli.y) * Math.min(1, dt * 0.8);
  const fy = Math.atan2(tp.x - heli.x, tp.z - heli.z); heli.yaw += angDiff(heli.yaw, fy) * Math.min(1, dt * 1.6); heli.tilt += ((d > 4 ? 0.14 : 0) - heli.tilt) * Math.min(1, dt * 2);
  heli.g.position.set(heli.x, heli.y, heli.z); heli.g.rotation.set(heli.tilt, heli.yaw, Math.sin(S.time * 1.3) * 0.03); heli.rotor.rotation.y += dt * 38;
  heli.rl.visible = Math.floor(S.time * 3) % 2 === 0; heli.bl2.visible = !heli.rl.visible;
  // the search beam follows the target but can be outrun
  const bd = hyp(tp.x - heli.bx, tp.z - heli.bz), bs = Math.min(bd * 2, 21); if (bd > 0.1) { heli.bx += (tp.x - heli.bx) / bd * bs * dt; heli.bz += (tp.z - heli.bz) / bd * bs * dt; }
  const from = new T.Vector3(heli.x, heli.y - 1.1, heli.z), to = new T.Vector3(heli.bx, 0.15, heli.bz), len = from.distanceTo(to); dirV.copy(to).sub(from).normalize(); qv.setFromUnitVectors(UP, dirV);
  heli.beam.position.copy(from).add(to).multiplyScalar(0.5); heli.beam.quaternion.copy(qv); heli.beam.scale.set(1, len, 1); heli.ring.position.set(heli.bx, 0.2, heli.bz);
  heli.beam.visible = heli.ring.visible = !heli.leaving;
  // sound
  heliSound(true); if (hsnd) { const dd = hyp(heli.x - P.x, heli.z - P.z); hsnd.m.gain.value = clamp(1 - dd / 200, 0, 1) * 0.13 * (S.interior ? 0.3 : 1); }
  // shooting when the beam is on you
  const onYou = !S.interior && hyp(heli.bx - P.x, heli.bz - P.z) < 9; heli.onYou = onYou;
  if (onYou && !heli.leaving) { if (!sawHeli) { sawHeli = true; Z.toast('The helicopter has you in its searchlight! Break away or hide!', 'warn'); } heli.fire -= dt; if (heli.fire <= 0) { heli.fire = rnd(1.3, 2.1); try { SFX.shot && SFX.shot(); } catch { /* none */ } Z.onHurt && Z.onHurt(3 + Math.random() * 2); } } else heli.fire = Math.max(heli.fire, 0.8);
}

/* ---------- who can see you? ---------- */
let seeT = 0;
function computeSeen() {
  if (S.interior) return false;
  nearest = 999; let seen = false;
  for (const e of Z.getCops()) { const d = hyp(e.x - P.x, e.z - P.z); nearest = Math.min(nearest, d); if (!seen && d < 38 && los(e.x, e.z)) seen = true; }
  const E = E2(); if (E) {
    for (const c of E.pcars()) { const d = hyp(c.x - P.x, c.z - P.z); nearest = Math.min(nearest, d); if (!seen && d < 62 && los(c.x, c.z)) seen = true; }
    const rb = E.rb(); if (rb && rb.list[1]) { const d = hyp(rb.list[1].x - P.x, rb.list[1].z - P.z); nearest = Math.min(nearest, d); if (!seen && d < 46 && los(rb.list[1].x, rb.list[1].z)) seen = true; }
  }
  if (heli) { nearest = Math.min(nearest, hyp(heli.x - P.x, heli.z - P.z)); if (heli.onYou) seen = true; }
  return seen;
}

/* ---------- main ---------- */
const prev = Z.update;
Z.update = (dt) => {
  prev && prev(dt);
  try {
    const w = S.wanted || 0;
    if (S.mode !== 'play' && S.mode !== 'cut') { return; }
    if (w > prevW) { lastKnown.x = P.x; lastKnown.z = P.z; sightT = 0; searching = false; saidSearch = false; }
    if (w <= 0) { if (prevW > 0) { searching = false; hideT = 0; sawHeli = false; } starsEl.classList.remove('wxflash'); tier.textContent = ''; if (heli) { heli.leaving = Math.max(heli.leaving, 6); } updateHeli(dt); prevW = 0; return; }
    updateHeli(dt);
    seeT -= dt; if (seeT <= 0) { seeT = 0.25; seenNow = computeSeen(); }
    if (S.mode === 'play') {
      if (seenNow) { lastKnown.x = P.x; lastKnown.z = P.z; sightT = 0; if (searching) { searching = false; saidSearch = false; Z.toast('The police spotted you again!', 'warn'); } }
      else sightT += dt;
      if (!searching && sightT > 2.5) { searching = true; if (!saidSearch) { saidSearch = true; Z.toast('The police lost sight of you. Stay hidden!', 'good'); } }
      if (S.interior) { searching = true; hideT += dt; if (hideT > 10) { hideT = 0; S.wanted = Math.max(0, S.wanted - 1); Z.toast('The police gave up looking for you inside.', 'good'); } } else hideT = 0;
      if (searching && !S.interior) { S.wantedT -= dt * (nearest > 70 ? 1.0 : 0.3); }
    }
    starsEl.classList.toggle('wxflash', searching && S.wanted > 0);
    tier.textContent = (TIERS[clamp(S.wanted, 0, 5)] || '') + (S.wanted > 0 ? (searching ? ' \u2022 searching' : ' \u2022 spotted') : ''); tier.style.color = searching ? '#ffd166' : '#ff6b5e';
    prevW = S.wanted;
  } catch { /* keep playing */ }
};
window.__extras34 = { get searching() { return searching; }, get lastKnown() { return lastKnown; }, get heli() { return heli; }, computeSeen, los, get sightT() { return sightT; }, get hideT() { return hideT; }, setSeen: (v) => { seenNow = v; } };
})();
