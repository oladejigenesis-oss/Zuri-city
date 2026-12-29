// ZURI CITY extras 47: cheap "fake" reflections with no extra render pass.
// MEDIUM on a strong phone = fake road shine + medium-sharp shadows. LOW (and Medium on a weak lite phone) = fake reflection on the wet road and car glass only.
// No second camera pass is drawn (that is what the real mirror on High costs). The road only gets a smooth, glossy sky sheen
// from a tiny sky picture, so it shines a little at low angles. It switches itself off again on any other level.
(() => {
'use strict';
const T = THREE, { S } = Z;
const strong = () => !!(window.ZURI_MID || (!window.ZURI_LITE && !window.ZURI_DESKTOP && (navigator.maxTouchPoints || 0) > 0));
const lvl = () => (window.__zuriQ ? window.__zuriQ.level : -1);
const weakLite = () => !!(window.ZURI_LITE && !window.ZURI_MID);
// One rule for reflections, tied to the Graphics level (phones and laptops alike):
// Low = 'cheap' (wet road + car glass), Medium = 'fake' road shine (a weak lite phone stays 'cheap'),
// High = real mirror near you (extras9) - on a lite phone, or if the real mirror got switched off, 'fake' instead,
// Ultra = real mirror everywhere (extras9; 'fake' only if it got switched off). '' means extras9 is doing the real one.
const mode = () => { const l = lvl(); if (l < 0) return ''; if (l === 0) return 'cheap'; if (l === 1) return weakLite() ? 'cheap' : 'fake'; if (window.ZURI_LITE) return 'fake'; return (window.__zuriReflReal && window.__zuriReflReal()) ? '' : 'fake'; };
window.__zuriReflLabel = (l) => { const k = l === undefined ? lvl() : l; return k === 0 ? 'cheap shine on the wet road and car glass' : k === 1 ? (weakLite() ? 'cheap shine on the wet road and car glass' : 'fake road shine, no extra drawing') : k === 2 ? (window.ZURI_LITE ? 'fake road shine (phones use the light version on High)' : 'real mirror near you') : 'real mirror everywhere'; };
const active = () => mode() === 'fake';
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
function wetNow() { try { return window.__weather ? Math.min(1, window.__weather.wetness()) : 0; } catch { return 0; } }
function apply(state, md) {
  roads.forEach((r) => { const m = r.material, o = m.userData.__r47; if (!o) return; if (state) { m.envMap = env.texture; const fk = md === 'fake'; m.envMapIntensity = fk ? (key === 'n' ? 0.5 : key === 'd' ? 0.9 : 0.7) : 0; if (fk) { m.roughness = 0.5; if (m.userData.__wx) m.userData.__wx.r = 0.5; } } else { m.envMap = o.e; m.envMapIntensity = o.i; m.roughness = o.r; if (m.userData.__wx) m.userData.__wx.r = o.r; } m.needsUpdate = true; });
}
// cheap mode: the road only reflects when it is wet (strength follows how wet it is); dry road stays plain
function wetRoads(md) { const w = wetNow(), k = key === 'n' ? 0.9 : key === 'd' ? 1.1 : 1.0; roads.forEach((r) => { const m = r.material; if (!m.userData.__r47) return; m.envMapIntensity = md === 'cheap' ? w * k * 1.1 : m.envMapIntensity; if (md === 'cheap' && !window.ZURI_LITE) m.roughness = m.userData.__r47.r - 0.6 * w; }); }
// car glass: the car body is one mesh with the glass painted in as dark colour, so the shine is on the whole body but only the dark glass areas show it clearly
const cars = () => { const all = [...(Z.traffic ? Z.traffic() : []), ...(Z.parked ? Z.parked() : [])]; const c = Z.carObj && Z.carObj(); if (c) all.push(c); return all; };
const glassed = [];
function glass(state, md) {
  if (!window.ZURI_LITE) return; // on laptops and Android the main reflection code already shines the glass
  if (state) { for (const c of cars()) { const g = c && (c.m || c.g || c.mesh || c); if (!g || !g.traverse || g.userData.__g47 === md) continue; g.userData.__g47 = md; g.traverse((o) => { if (!o.isMesh) return; for (const m of [].concat(o.material)) { if (!m || !m.isMeshStandardMaterial || m.userData.__gl47) continue; if (!(m.transparent || m.roughness < 0.2 || (m.vertexColors && m.roughness <= 0.3))) continue; m.userData.__gl47 = { e: m.envMap, i: m.envMapIntensity, r: m.roughness }; m.envMap = env.texture; m.envMapIntensity = 0.9; m.roughness = Math.min(m.roughness, 0.2); m.needsUpdate = true; glassed.push(m); } }); } }
  else { while (glassed.length) { const m = glassed.pop(), o = m.userData.__gl47; if (o) { m.envMap = o.e; m.envMapIntensity = o.i; m.roughness = o.r; m.needsUpdate = true; delete m.userData.__gl47; } } cars().forEach((c) => { const g = c && (c.m || c.g || c.mesh || c); g && g.userData && delete g.userData.__g47; }); }
}
let md0 = '', gT = 0;
const prev = Z.update;
Z.update = (dt) => {
  prev && prev(dt); t += dt; gT += dt; if (t < 0.5) return; t = 0;
  const md = mode(), want = !!md && !S.interior;
  if (want) {
    if (!found) findRoads(); if (!found) return;
    const hr = S.hour || 12, k = hr < 5.5 || hr > 19 ? 'n' : hr < 8 || hr > 17 ? 'd' : 'day';
    if (!on || k !== key || md !== md0) { key = k; try { build(k); } catch { return; } on = true; md0 = md; apply(true, md); glass(false); }
    wetRoads(md); if (gT > 1.5) { gT = 0; glass(true, md); }
  } else if (on) { on = false; md0 = ''; apply(false); glass(false); }
};
// medium shadows on a strong phone: same 1024 map but a slightly smaller area, so they are a bit sharper
window.addEventListener('zuriquality', () => {
  const l = lvl(), ext = (l === 1 && strong()) ? 16 : (l === 1 && weakLite()) ? 12 : 0; if (!ext) return;
  Z.scene.traverse((o) => { if (o.isDirectionalLight && o.shadow && o.shadow.camera && Math.abs(o.shadow.camera.right) <= 60 && o.castShadow) { Object.assign(o.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext }); o.shadow.camera.updateProjectionMatrix(); } });
});
window.__extras47 = { active, strong, mode, get on() { return on; } };
})();
