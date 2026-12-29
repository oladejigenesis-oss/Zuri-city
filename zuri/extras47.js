// ZURI CITY extras 47: MEDIUM level on a strong phone = a cheap "fake" road reflection and medium-sharp shadows.
// No second camera pass is drawn (that is what the real mirror on High costs). The road only gets a smooth, glossy sky sheen
// from a tiny sky picture, so it shines a little at low angles. It switches itself off again on any other level.
(() => {
'use strict';
const T = THREE, { S } = Z;
const strong = () => !!(window.ZURI_MID || (!window.ZURI_LITE && !window.ZURI_DESKTOP && (navigator.maxTouchPoints || 0) > 0));
const active = () => !!(window.__zuriQ && window.__zuriQ.level === 1 && strong());
let roads = [], pm = null, env = null, key = '', on = false, t = 0, found = false;
function findRoads() { roads = []; Z.scene.traverse((o) => { if (o.isMesh && o.geometry && o.geometry.type === 'PlaneGeometry' && o.material && o.material.map && o.material.roughness !== undefined && Math.min(o.geometry.parameters.width, o.geometry.parameters.height) === 14 && (o.material.userData.__r47 !== undefined || o.material.roughness === 0.92)) { if (o.material.userData.__r47 === undefined) o.material.userData.__r47 = { r: o.material.roughness, i: o.material.envMapIntensity, e: o.material.envMap }; roads.push(o); } }); found = roads.length > 0; }
const SKY = { day: [[0.3, 0.52, 0.95], [0.85, 0.92, 1.0], [0.2, 0.2, 0.2]], d: [[0.2, 0.26, 0.5], [1.0, 0.55, 0.28], [0.12, 0.1, 0.1]], n: [[0.015, 0.03, 0.09], [0.07, 0.09, 0.2], [0.01, 0.01, 0.015]] };
function build(k) {
  const g = new T.SphereGeometry(40, 16, 8), pos = g.attributes.position, col = new Float32Array(pos.count * 3), P3 = SKY[k], c = new T.Color();
  for (let i = 0; i < pos.count; i++) { const y = pos.getY(i) / 40, a = y > 0 ? P3[0] : P3[2], h = P3[1], q = Math.pow(Math.abs(y), 0.6); c.setRGB(h[0] + (a[0] - h[0]) * q, h[1] + (a[1] - h[1]) * q, h[2] + (a[2] - h[2]) * q); col.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute('color', new T.BufferAttribute(col, 3));
  const sc = new T.Scene(); sc.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, toneMapped: false })));
  pm = pm || new T.PMREMGenerator(Z.renderer); const old = env; env = pm.fromScene(sc, 0.04, 0.5, 200); old && old.dispose(); g.dispose();
}
function apply(state) {
  roads.forEach((r) => { const m = r.material, o = m.userData.__r47; if (!o) return; if (state) { m.envMap = env.texture; m.envMapIntensity = key === 'n' ? 0.5 : key === 'd' ? 0.9 : 0.7; m.roughness = 0.5; if (m.userData.__wx) m.userData.__wx.r = 0.5; } else { m.envMap = o.e; m.envMapIntensity = o.i; m.roughness = o.r; if (m.userData.__wx) m.userData.__wx.r = o.r; } m.needsUpdate = true; });
}
const prev = Z.update;
Z.update = (dt) => {
  prev && prev(dt); t += dt; if (t < 0.5) return; t = 0;
  const want = active() && !S.interior;
  if (want) {
    if (!found) findRoads(); if (!found) return;
    const hr = S.hour || 12, k = hr < 5.5 || hr > 19 ? 'n' : hr < 8 || hr > 17 ? 'd' : 'day';
    if (!on || k !== key) { key = k; try { build(k); } catch { return; } on = true; apply(true); }
  } else if (on) { on = false; apply(false); }
};
// medium shadows on a strong phone: same 1024 map but a slightly smaller area, so they are a bit sharper
window.addEventListener('zuriquality', () => {
  if (!strong() || !window.__zuriQ || window.__zuriQ.level !== 1) return;
  Z.scene.traverse((o) => { if (o.isDirectionalLight && o.shadow && o.shadow.camera && Math.abs(o.shadow.camera.right) <= 60 && o.castShadow) { Object.assign(o.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16 }); o.shadow.camera.updateProjectionMatrix(); } });
});
window.__extras47 = { active, strong, get on() { return on; } };
})();
