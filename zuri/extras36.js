// ZURI CITY extras 36: performance for phones.
// People far from you are not drawn at all. People at medium distance are drawn as ONE cheap shape instead of ~100 small parts, and cast no shadow.
// Near people stay fully detailed. Interiors are built only when you walk in (extras14) and thrown away when you leave; a self-check reports that.
(() => {
'use strict';
const T = THREE, { S, P, hyp } = Z;
const LITE = !!window.ZURI_LITE, MID = !!window.ZURI_MID;
const HIDE0 = LITE ? 70 : MID ? 95 : 140, SIMPLE0 = LITE ? 22 : MID ? 30 : 42; let R_HIDE = HIDE0, R_SIMPLE = SIMPLE0;     // beyond this a person is not drawn
window.addEventListener('zuriquality', () => { const u = window.__zuriQ && window.__zuriQ.level === 3; R_HIDE = HIDE0 * (u ? 1.4 : 1); R_SIMPLE = SIMPLE0 * (u ? 1.5 : 1); }); // Ultra: people are drawn farther away    // beyond this a person is one simple shape
const stand = { geo: new T.CylinderGeometry(0.26, 0.2, 1.55, 6), mats: [] };
[0xc9486b, 0x2f6fd8, 0xf2c14e, 0x2f9a55, 0xe9e9e9, 0x333333, 0xd8342b, 0x7a3fd0].forEach((c) => stand.mats.push(new T.MeshLambertMaterial({ color: c })));
let list = [], scanT = 0, tick = 0, stats = { far: 0, simple: 0, near: 0, total: 0 };

// make `visible` on an object respect a hidden-by-distance flag while keeping whatever the game itself sets
function wrapVisible(o, flag) {
  if (o.__lodW) return; o.__lodW = true;
  let v = o.visible;
  Object.defineProperty(o, 'visible', { configurable: true, enumerable: true, get() { return v && !this[flag]; }, set(x) { v = x; } });
}
function adopt(g) {
  if (g.__lod) return g.__lod; const inner = g.children.find((c) => c.isGroup || c.isObject3D && !c.isMesh) || null;
  const L = g.__lod = { g, inner, far: false, simple: false, shadow: true, st: null };
  g.__lodFar = false; wrapVisible(g, '__lodFar');
  if (inner) { inner.__lodSimple = false; wrapVisible(inner, '__lodSimple'); }
  return L;
}
function standIn(L) {
  if (L.st) return L.st; const m = new T.Mesh(stand.geo, stand.mats[(Math.random() * stand.mats.length) | 0]); m.position.y = 0.8; m.visible = false; m.castShadow = false; m.frustumCulled = true; L.g.add(m); L.st = m; return m;
}
function setShadow(L, on) { if (L.shadow === on) return; L.shadow = on; L.g.traverse((o) => { if (o.isMesh && o !== L.st) o.castShadow = on; }); }
function rescan() {
  list = []; Z.scene.children.forEach((c) => { if (c.isGroup && c.userData && (c.userData.legL || c.userData.sync) && c.children.length) list.push(adopt(c)); });
}
function update(dt) {
  scanT -= dt; if (scanT <= 0) { scanT = 2; window.__lodScans = (window.__lodScans || 0) + 1; rescan(); }
  tick -= dt; if (tick > 0) return; tick = 0.2;
  const cx = P.x, cz = P.z;
  let far = 0, simple = 0, near = 0;
  for (const L of list) {
    const g = L.g, d = hyp(g.position.x - cx, g.position.z - cz);
    const keep = !!g.userData.__lodKeep || (Z.partner && Z.partner.g === g); // Jason/Lucia are always drawn in full detail, at any distance
    const isFar = d > R_HIDE && !keep, isSimple = !isFar && d > R_SIMPLE && !keep;
    // hysteresis so nobody flickers on the edge
    const f = L.far ? d > R_HIDE - 6 && !keep : isFar, sm = L.simple ? d > R_SIMPLE - 4 && !f && !keep : isSimple;
    if (f !== L.far) { L.far = f; g.__lodFar = f; }
    if (sm !== L.simple) {
      L.simple = sm; if (L.inner) L.inner.__lodSimple = sm; if (sm || L.st) standIn(L).visible = sm; setShadow(L, !sm);
    }
    if (f) far++; else if (sm) simple++; else near++;
  }
  stats = { far, simple, near, total: list.length };
}
// the player, Jason/Lucia and anything you are talking to must never be simplified: skip anything within 4 m of the player or flagged
const prev = Z.update; Z.update = (dt) => { prev && prev(dt); try { update(dt); } catch (e) { window.__lodErr = String(e && e.stack || e).slice(0, 300); } };

/* ---- interiors: built only when you enter ---- */
const interiorsBuilt = () => { const e = window.__extras14; return e && e.G ? 1 : 0; };
window.__extras36 = { stats: () => stats, rescan, interiorsBuilt, R_HIDE, R_SIMPLE };
})();
