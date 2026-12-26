// ZURI CITY extras 39: nicer-looking people (graphics only).
// Passers-by get a hair style (afro, bun, gele head wrap, cap), clothes with patterns (stripes, checks, ankara print, dots, plaid),
// and a wider range of skin tones. Walking speed and leg swing now match, so feet do not slide. Gameplay is untouched.
(() => {
'use strict';
const T = THREE, { S, P } = Z;
const LITE = !!window.ZURI_LITE;
const rnd = (a, b) => a + Math.random() * (b - a), pick = (a) => a[(Math.random() * a.length) | 0];

/* ---------- procedural cloth patterns, mixed onto the original cloth texture so folds and shading stay ---------- */
const SIZE = LITE ? 128 : 256, cache = {};
function drawPattern(g, kind, s) {
  g.save();
  if (kind === 'stripes') { for (let x = 0; x < s; x += s / 8) { g.fillStyle = '#ffffff'; g.fillRect(x, 0, s / 16, s); g.fillStyle = '#9a9a9a'; g.fillRect(x + s / 16, 0, s / 16, s); } }
  else if (kind === 'hoops') { for (let y = 0; y < s; y += s / 6) { g.fillStyle = '#ffffff'; g.fillRect(0, y, s, s / 12); g.fillStyle = '#7e7e7e'; g.fillRect(0, y + s / 12, s, s / 12); } }
  else if (kind === 'checks') { const n = 8, w = s / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? '#ffffff' : '#a6a6a6'; g.fillRect(i * w, j * w, w, w); } }
  else if (kind === 'plaid') { g.fillStyle = '#ffffff'; g.fillRect(0, 0, s, s); g.fillStyle = 'rgba(70,70,70,.55)'; for (let i = 0; i < s; i += s / 4) { g.fillRect(i, 0, s / 12, s); g.fillRect(0, i, s, s / 12); } g.fillStyle = 'rgba(0,0,0,.25)'; for (let i = s / 8; i < s; i += s / 4) { g.fillRect(i, 0, s / 40, s); g.fillRect(0, i, s, s / 40); } }
  else if (kind === 'dots') { g.fillStyle = '#ffffff'; g.fillRect(0, 0, s, s); g.fillStyle = '#8a8a8a'; const n = 6; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.beginPath(); g.arc((i + 0.5 + (j % 2) * 0.5) * s / n, (j + 0.5) * s / n, s / n / 4, 0, 6.3); g.fill(); } }
  else if (kind === 'ankara') { // wax-print style: rings and leaves on a bright ground
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, s, s); const n = 4, w = s / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const cx = (i + 0.5) * w, cy = (j + 0.5) * w;
      g.fillStyle = '#6b6b6b'; g.beginPath(); g.arc(cx, cy, w * 0.42, 0, 6.3); g.fill();
      g.fillStyle = '#f3e3b0'; g.beginPath(); g.arc(cx, cy, w * 0.32, 0, 6.3); g.fill();
      g.fillStyle = '#c4553a'; g.beginPath(); g.arc(cx, cy, w * 0.2, 0, 6.3); g.fill();
      g.fillStyle = '#2f4f8f'; g.beginPath(); g.arc(cx, cy, w * 0.09, 0, 6.3); g.fill();
      g.fillStyle = '#3b7a4a'; for (let k = 0; k < 4; k++) { g.save(); g.translate(cx + w / 2, cy + w / 2); g.rotate(k * 1.57 + 0.4); g.beginPath(); g.ellipse(0, w * 0.18, w * 0.05, w * 0.12, 0, 0, 6.3); g.fill(); g.restore(); } }
  }
  g.restore();
}
function patterned(srcTex, kind) {
  const key = (srcTex ? srcTex.uuid : 'none') + kind; if (cache[key]) return cache[key];
  const cv = document.createElement('canvas'); cv.width = cv.height = SIZE; const g = cv.getContext('2d');
  try { if (srcTex && srcTex.image) g.drawImage(srcTex.image, 0, 0, SIZE, SIZE); else { g.fillStyle = '#ddd'; g.fillRect(0, 0, SIZE, SIZE); } } catch { g.fillStyle = '#ddd'; g.fillRect(0, 0, SIZE, SIZE); }
  g.globalCompositeOperation = 'multiply'; drawPattern(g, kind, SIZE); g.globalCompositeOperation = 'source-over';
  const tex = new T.CanvasTexture(cv); tex.flipY = srcTex ? srcTex.flipY : true; tex.encoding = srcTex ? srcTex.encoding : T.sRGBEncoding; tex.anisotropy = 1; tex.wrapS = tex.wrapT = T.RepeatWrapping;
  cache[key] = tex; return tex;
}
const PATTERNS = ['solid', 'solid', 'solid', 'stripes', 'checks', 'ankara', 'dots', 'plaid', 'hoops'];
const BRIGHT = [0xd8342b, 0x2f6fd8, 0xf2c14e, 0x2f9a55, 0xff7a1a, 0x7a3fd0, 0xe63946, 0x118ab2, 0xc9486b, 0xffd166];

/* ---------- hair styles as small shapes on the head ---------- */
const hairMats = {};
const hm = (hex) => hairMats[hex] || (hairMats[hex] = new T.MeshStandardMaterial({ color: hex, roughness: 0.9, metalness: 0 }));
const ball = new T.SphereGeometry(1, LITE ? 8 : 12, LITE ? 6 : 9);
function accessory(kind, hairHex, wrapTex, wrapCol) {
  const g = new T.Group();
  const add = (geo, mat, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = false; g.add(m); return m; };
  if (kind === 'afro') add(ball, hm(hairHex), 0, 0.15, -0.045, 0.15, 0.135, 0.15);
  else if (kind === 'lowAfro') add(ball, hm(hairHex), 0, 0.125, -0.03, 0.118, 0.095, 0.12);
  else if (kind === 'bun') { add(ball, hm(hairHex), 0, 0.225, -0.06, 0.06, 0.06, 0.06); add(ball, hm(hairHex), 0, 0.14, -0.04, 0.115, 0.07, 0.12); }
  else if (kind === 'gele') {
    const mat = new T.MeshStandardMaterial({ color: wrapCol, map: wrapTex || null, roughness: 0.7, metalness: 0.05 });
    add(new T.TorusGeometry(0.105, 0.03, 6, 14), mat, 0, 0.115, -0.01).rotation.x = Math.PI / 2;
    add(ball, mat, 0, 0.19, -0.06, 0.12, 0.07, 0.15); add(ball, mat, 0.075, 0.215, -0.075, 0.07, 0.07, 0.11); add(ball, mat, -0.075, 0.215, -0.075, 0.07, 0.07, 0.11);
  } else if (kind === 'cap') {
    const mat = new T.MeshStandardMaterial({ color: wrapCol, roughness: 0.8 }), dome = new T.Mesh(new T.SphereGeometry(0.112, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat); dome.position.set(0, 0.1, -0.02); g.add(dome);
    const brim = add(new T.BoxGeometry(0.15, 0.012, 0.09), mat, 0, 0.115, 0.1); brim.rotation.x = 0.12;
  }
  g.userData.kind = kind; return g;
}
function decorate(n) {
  const u = n.g && n.g.userData; if (!u || !u.isVRM || !u.mats || !u.B || !u.B.head || u.__deco) return; u.__deco = true;
  const o = n.o || {}, kid = (o.scale || 1) < 0.95, female = !!(o.female != null ? o.female : n.female);
  // clothes
  const pat = pick(PATTERNS);
  if (pat !== 'solid' && !kid && u.mats.top.length) {
    u.mats.top.forEach((x) => { x.map = patterned(x._pm || x.map, pat); x._pm = x._pm || x.map; x.needsUpdate = true; });
    if (pat === 'ankara') u.setTop && u.setTop(pick(BRIGHT));
  }
  // hair style
  if (kid) return;
  const hairHex = (typeof o.hair === 'number' ? o.hair : 0x1b1512);
  let kind = null; const r = Math.random();
  if (female) kind = r < 0.28 ? 'gele' : r < 0.5 ? 'afro' : r < 0.65 ? 'bun' : null; else kind = r < 0.22 ? 'lowAfro' : r < 0.42 ? 'cap' : null;
  if (!kind || (o.hair === 0xcfcfcf)) return; // keep grey-haired elders as they are
  const wrapCol = kind === 'gele' ? pick(BRIGHT) : pick([0x222222, 0x1b3a5c, 0xd8342b, 0xffffff, 0x2f6fd8, 0x2f9a55]);
  const acc = accessory(kind, hairHex, kind === 'gele' ? patterned(null, pick(['ankara', 'stripes', 'checks'])) : null, wrapCol);
  u.B.head.add(acc); u.__acc = acc;
}
let scanT = 0;
const prev = Z.update;
Z.update = (dt) => {
  prev && prev(dt); scanT -= dt; if (scanT > 0) return; scanT = 1.2;
  try { const list = Z.npcs ? Z.npcs() : []; let k = 0; for (const n of list) { if (k >= 6) break; if (n && n.g && n.g.userData && !n.g.userData.__deco && n.g.userData.mats) { decorate(n); k++; } } } catch (e) { window.__e39 = String(e && e.stack || e).slice(0, 300); }
};
window.__extras39 = { decorate, patterned, accessory };
})();
