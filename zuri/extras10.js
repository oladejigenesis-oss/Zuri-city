// ZURI CITY extras 10: real car model. Free supercar (Car Concept, CC-BY 4.0, Eric Chadwick / Darmstadt Graphics Group) replaces the box cars.
// A detailed copy is used for the car you drive and cars near you, a light copy for the rest.
(() => {
'use strict';
if (window.ZURI_LITE && !window.ZURI_MID) return;
const T = THREE, { S, P, hyp } = Z; let on = true; try { on = localStorage.getItem('zuri_realcar') !== '0'; } catch { /* none */ }
const M = {}; let loading = false, sweep = 0;
const SC = 0.99;
function prep(g) { g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; o.frustumCulled = true; } }); }
function load() { if (loading) return; loading = true; const L = new T.GLTFLoader(); ['lite', 'hero'].forEach((k) => L.load('models/real/car_' + k + '.glb', (g) => { prep(g.scene); M[k] = g.scene; }, undefined, () => { /* keep box cars */ })); }
function make(k, color) {
  const g = M[k].clone(true); g.scale.setScalar(SC); g.rotation.y = Math.PI / 2; g.position.set(-0.24 * SC, 0, 0); // model front is +z; the game's front is +x
  g.traverse((o) => { if (!o.isMesh) return; const arr = [].concat(o.material).map((m) => { if (/paint/i.test(m.name || '')) { const c = m.clone(); c.name = m.name; c.map = null; c.metalness = 0.3; c.roughness = 0.28; c.color.set(color); if (!/Paint 1/i.test(m.name)) c.color.multiplyScalar(0.45); return c; } return m; }); o.material = Array.isArray(o.material) ? arr : arr[0]; });
  const wrap = new T.Group(); wrap.add(g); return wrap;
}
function upgrade(c, k) {
  const m = c.m; if (!m) return; if (!m.userData.boxes) m.userData.boxes = m.children.slice(); if (m.userData.real) { m.remove(m.userData.real); m.userData.real = null; }
  m.userData.boxes.forEach((o) => { o.visible = false; }); const r = make(k, c.color == null ? 0x888888 : c.color); { const TS = { suv: [1.04, 1.22, 1.04], hatch: [0.86, 0.96, 0.97], coupe: [1.02, 0.88, 1.04], sports: [1.02, 0.78, 1.06], van: [1.12, 1.45, 1.04], pickup: [1.15, 1.18, 1.02] }[c.type]; if (TS) r.scale.set(TS[0], TS[1], TS[2]); } m.add(r); m.userData.real = r; c.__lod = k; if (Z.shineCar) Z.shineCar(r);
}
function cars() { const a = [...(Z.traffic ? Z.traffic() : []), ...(Z.parked ? Z.parked() : [])].filter((c) => c.type !== 'keke' && c.type !== 'bus'); if (S.inCar && !a.includes(S.inCar) && S.inCar.type !== 'keke' && S.inCar.type !== 'bus') a.push(S.inCar); if (Z.starter && !a.includes(Z.starter)) a.push(Z.starter); return a; }
const prev = Z.update;
Z.update = (dt) => {
  prev && prev(dt); if (S.mode === 'start' || !on) return; if (!loading) load(); if (!M.lite || !M.hero) return; sweep -= dt; if (sweep > 0) return; sweep = 0.5; let budget = 5, hero = 0;
  const list = cars().filter((c) => c && c.m).map((c) => [c, hyp(c.x - P.x, c.z - P.z)]).sort((a, b) => a[1] - b[1]);
  for (const [c, d] of list) { if (d > (window.ZURI_MID ? 26 : 75) && c !== S.inCar) { if (c.__lod && c.m.userData.real) { c.m.remove(c.m.userData.real); c.m.userData.real = null; (c.m.userData.boxes || []).forEach((o) => { o.visible = true; }); c.__lod = null; } continue; } const want = (c === S.inCar || (hero < ((window.ZURI_MID ? 0 : matchMedia('(pointer:coarse)').matches ? 1 : 3)) && d < 22)) ? 'hero' : 'lite'; if (want === 'hero') hero++; if (c.__lod !== want && budget > 0) { upgrade(c, want); budget--; } }
};
Z.realCar = { get ready() { return !!(M.lite && M.hero); }, upgrade };
window.__extras10 = { M, cars };
})();
