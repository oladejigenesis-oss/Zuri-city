// ZURI CITY extras 16: solid cars, real collisions, a driver in every moving car, and richer shadows / sunlight / building surfaces.
(() => {
'use strict';
const T = THREE, { S, P, hyp, clamp } = Z;
/* ---------------- drivers */
const SK = [0x8d5a3a, 0x6b4128, 0x4a2c1a, 0xa8714a, 0xc08a62], SH = [0xd94a4a, 0x2f6fd8, 0xf2c14e, 0xe8e8e8, 0x2f9a55, 0x333a46];
const mats = {}; const mm = (c, r = 0.7) => mats[c + '_' + r] || (mats[c + '_' + r] = new T.MeshStandardMaterial({ color: c, roughness: r }));
const sGeo = new T.SphereGeometry(0.13, 12, 10), tGeo = new T.CylinderGeometry(0.17, 0.21, 0.5, 10), aGeo = new T.CylinderGeometry(0.045, 0.045, 0.42, 6), hGeo = new T.SphereGeometry(0.14, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2);
function driver(skin, shirt) {
  const g = new T.Group(); const t = new T.Mesh(tGeo, mm(shirt)); t.position.y = 0.25; g.add(t); const h = new T.Mesh(sGeo, mm(skin, 0.6)); h.position.y = 0.62; g.add(h); const hair = new T.Mesh(hGeo, mm(0x15110f, 0.9)); hair.position.y = 0.64; g.add(hair);
  for (const z of [-0.2, 0.2]) { const a = new T.Mesh(aGeo, mm(shirt)); a.position.set(0.18, 0.42, z * 0.9); a.rotation.z = -1.15; g.add(a); }
  g.traverse((o) => { o.castShadow = false; }); return g;
}
const SEAT = { x: -0.1, y: 0.4, z: -0.4 };
function ensureDriver(c, show) {
  if (!c.m) return; if (!c.__drv) { const R = Math.random; c.__drv = driver(SK[Math.floor(R() * SK.length)], SH[Math.floor(R() * SH.length)]); c.__drv.position.set(SEAT.x, SEAT.y, SEAT.z); c.m.add(c.__drv); }
  c.__drv.visible = false; // tinted glass: nobody can see inside
}
function removeDriver(c) { if (c.__drv) { c.m.remove(c.__drv); c.__drv = null; } }
/* ---------------- solid bodies, tinted glass */
function solidify(c) {
  const r = c.m && c.m.userData.real; if (!r || r.__solid) return; r.__solid = true;
  r.traverse((o) => { if (!o.isMesh) return; o.castShadow = true; o.receiveShadow = true; [].concat(o.material).forEach((m) => {
    if (!m || m.userData.__s) return; m.userData.__s = true; const glass = /glass|window|windshield/i.test(m.name || '') || (m.transparent && m.opacity < 0.95 && m.blending !== T.AdditiveBlending);
    if (glass) { m.transparent = false; m.opacity = 1; m.depthWrite = true; m.color.setHex(0x020304); m.roughness = 0.05; m.metalness = 0.7; m.map = null; m.alphaMap = null; m.emissive && m.emissive.setHex(0x000000); m.side = T.FrontSide; }
    else if (m.blending !== T.AdditiveBlending) { m.transparent = false; m.opacity = 1; m.depthWrite = true; m.alphaTest = 0; m.side = T.FrontSide; if (m.map && m.map.format === T.RGBAFormat) m.alphaMap = null; m.needsUpdate = true; } }); });
}
/* ---------------- sweeps */
let sweepT = 0, cd = 0;
function sweep() {
  const tr = Z.traffic(), pk = Z.parked(); tr.forEach((c) => { if (c.m && c.m.userData.real) solidify(c); ensureDriver(c, true); });
  pk.forEach((c) => { if (c.__drv && !c.taken) removeDriver(c); if (c.m && c.m.userData.real) solidify(c); });
  const pc = S.inCar; if (pc) { if (pc.m.userData.real) solidify(pc); ensureDriver(pc, pc.m.visible); }
}
/* ---------------- collisions */
function collide(dt) {
  cd = Math.max(0, cd - dt); const tr = Z.traffic(), pc = S.inCar;
  for (let i = 0; i < tr.length; i++) { const a = tr[i]; if (a.taken) continue;
    for (let j = i + 1; j < tr.length; j++) { const b = tr[j]; if (b.taken || a.lane === b.lane) continue; if (hyp(a.x - b.x, a.z - b.z) < 3.4) { const s = (Math.abs(a.v) >= Math.abs(b.v)) ? b : a; s.v = Math.min(s.v, 0.3); } }
    if (pc) { const dx = pc.x - a.x, dz = pc.z - a.z, d = hyp(dx, dz), R = 3.3; if (d < R && d > 0.01) { const nx = dx / d, nz = dz / d, mx = pc.x + nx * (R - d), mz = pc.z + nz * (R - d); if (!Z.blocked(mx, mz, 1.3)) { pc.x = mx; pc.z = mz; }
        if (Math.abs(pc.v) > 5 && cd === 0) { cd = 0.8; SFX && SFX.crash && SFX.crash(); Z.onHurt && Z.onHurt(Math.abs(pc.v) * 0.8); P.noise = 100; } pc.v *= 0.55; a.v *= 0.3; Z.cam && Z.cam.shake !== undefined && (Z.cam.shake = 0.4); } }
    else if (hyp(P.x - a.x, P.z - a.z) < 2.2) { const dx = P.x - a.x, dz = P.z - a.z, d = Math.max(0.2, hyp(dx, dz)); if (Math.abs(a.v) > 3 && cd === 0) { cd = 1; Z.onHurt && Z.onHurt(a.v * 2.2); } P.x += dx / d * (2.3 - d); P.z += dz / d * (2.3 - d); a.v *= 0.3; }
    for (const n of Z.npcs()) { if (!n.vis || n.fall > 0) continue; if (Math.abs(n.x - a.x) < 2.4 && Math.abs(n.z - a.z) < 2.4 && hyp(n.x - a.x, n.z - a.z) < 1.9) { if (Math.abs(a.v) > 3) n.fall = 3; a.v *= 0.2; } }
  }
}
/* ---------------- light and surfaces */
let lit = false;
function lighting() {
  if (lit || !Z.scene || !Z.city) return; lit = true;
  Z.scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) { const c = o.shadow.camera; c.left = -34; c.right = 34; c.top = 34; c.bottom = -34; c.far = 140; c.updateProjectionMatrix(); o.shadow.radius = 2.5; o.shadow.bias = -0.0003; o.shadow.normalBias = 0.05; }
    if (o.isHemisphereLight) o.intensity *= 0.8; });
  const an = Math.min(8, (Z.renderer && Z.renderer.capabilities.getMaxAnisotropy()) || 4);
  Z.city.root.traverse((o) => { if (!o.isMesh || !o.geometry || o.geometry.type === 'PlaneGeometry') return; [].concat(o.material).forEach((m) => {
    if (!m || !m.map || !m.isMeshStandardMaterial || m.userData.__surf) return; m.userData.__surf = true; m.map.anisotropy = an; m.map.needsUpdate = true; m.bumpMap = m.map; m.bumpScale = 1.2; m.roughness = Math.max(m.roughness, 0.75);
    m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;\nfloat h21(vec2 p){return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453);}').replace('#include <map_fragment>', '#include <map_fragment>\n float gr = 0.72 + 0.28 * smoothstep(0.0, 7.0, vWP.y); float vr = 0.9 + 0.2 * h21(floor(vWP.xz * 0.35) + floor(vWP.y * 0.25)); float st = 0.94 + 0.06 * sin(vWP.y * 1.7 + vWP.x * 0.3); diffuseColor.rgb *= gr * vr * st;'); };
    m.needsUpdate = true; }); });
}
const prev = Z.update;
Z.update = (dt) => {
  prev && prev(dt); if (S.mode !== 'play') return; lighting(); sweepT -= dt; if (sweepT <= 0) { sweepT = 0.6; sweep(); } if (!S.interior) collide(dt);
};
window.__extras16 = { sweep, SEAT, driver };
})();
