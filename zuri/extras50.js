// ZURI CITY extras 50: hairstyles for Jason and Lucia (hair only).
// Lucia: braids, ponytail, bun, afro, straight wig, gele.  Jason: low cut, fade, dreads, afro.  Both keep "Natural" (the original hair).
// Styles are built from simple shapes fixed to the head bone, so they follow every head move. The original hair is hidden while a style is on.
// Bought at the Barber & Salon (extras43 site 'salon'); style + colour are saved in localStorage 'zuri_hair'.
// DESKTOP: strands swing with wind and running, and rain makes the hair dark, shiny and heavy (it hangs lower and swings less).
// PHONE: same style, simpler shape (fewer strands, fewer polygons), no swinging, no shader.
// Lucia also ties her hair back (arms up behind the head) just before a mission, a fight or a chase, and lets it down again later.
(() => {
'use strict';
const T = THREE, { S, P } = Z;
const DESK = () => !!window.ZURI_DESKTOP;
const lin = (h) => new T.Color(h).convertSRGBToLinear();
const SKIN_REF = lin(0xf6cfb2);
const fm = (n) => '$' + Math.round(n).toLocaleString();

/* ---------------- catalogue ---------------- */
const STYLES = {
  Lucia: [['classic', 'Natural (original)', 0], ['braids', 'Braids', 150], ['ponytail', 'Ponytail', 40], ['bun', 'Bun', 40], ['afro', 'Afro', 80], ['wig', 'Straight wig', 200], ['gele', 'Gele headwrap', 120]],
  Jason: [['classic', 'Natural (original)', 0], ['lowcut', 'Low cut', 30], ['fade', 'Fade', 50], ['dreads', 'Dreads', 180], ['afro', 'Afro', 80]],
};
const HCOL = [[0x0b0907, 'Black'], [0x2b1a10, 'Dark brown'], [0x5a3a22, 'Brown'], [0x8a3a1c, 'Auburn'], [0xc9a24a, 'Blonde'], [0x9a9a9a, 'Grey'], [0xb02a2a, 'Red'], [0x2a4fd0, 'Blue'], [0x7a2ab0, 'Purple'], [0xe05aa0, 'Pink']];
const GCOL = [[0xd8342b, 'Red'], [0x2f6fd8, 'Blue'], [0xf2c14e, 'Gold'], [0x2f9a55, 'Green'], [0xe05aa0, 'Pink'], [0x7a2ab0, 'Purple'], [0xff8a1c, 'Orange'], [0xf4f0e6, 'White']];
const COLOR_PRICE = 15;
const KEY = 'zuri_hair';
let save = {};
try { save = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { save = {}; }
const rec0 = (n) => (save[n] = save[n] || { style: 'classic', col: null, gcol: 0xd8342b, own: ['classic'] });
const flush = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* none */ } };
rec0('Lucia'); rec0('Jason');

/* ---------------- procedural textures ---------------- */
const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); f(x, w, h); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.flipY = false; return t; };
const rnd = (a, b) => a + Math.random() * (b - a);
const TEX = {};
const tex = (k, mk) => TEX[k] || (TEX[k] = mk());
const texStrand = () => tex('strand', () => cv(128, 64, (x, w, h) => { x.fillStyle = '#c8c8c8'; x.fillRect(0, 0, w, h); for (let i = 0; i < 160; i++) { const g = 130 + Math.random() * 125 | 0; x.fillStyle = 'rgb(' + g + ',' + g + ',' + g + ')'; x.fillRect(Math.random() * w, 0, 1 + Math.random() * 1.5, h); } }));
const texCurl = () => tex('curl', () => cv(128, 128, (x, w, h) => { x.fillStyle = '#c0c0c0'; x.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const g = 120 + Math.random() * 120 | 0; x.fillStyle = 'rgb(' + g + ',' + g + ',' + g + ')'; x.beginPath(); x.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 0, 6.3); x.fill(); } }));
const texBraid = () => tex('braid', () => cv(32, 64, (x, w, h) => { x.fillStyle = '#7c7c7c'; x.fillRect(0, 0, w, h); for (let j = 0; j < 8; j++) { const y = j * 8; x.fillStyle = '#e4e4e4'; x.beginPath(); x.moveTo(0, y); x.lineTo(w / 2, y + 5); x.lineTo(w, y); x.lineTo(w, y + 3); x.lineTo(w / 2, y + 8); x.lineTo(0, y + 3); x.fill(); } }));
const texDread = () => tex('dread', () => cv(32, 64, (x, w, h) => { x.fillStyle = '#a8a8a8'; x.fillRect(0, 0, w, h); for (let j = 0; j < 12; j++) { x.strokeStyle = j % 2 ? '#e0e0e0' : '#606060'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, j * 6); x.lineTo(w, j * 6 + 9); x.stroke(); } }));
const texCorn = () => tex('corn', () => cv(128, 32, (x, w, h) => { x.fillStyle = '#e0e0e0'; x.fillRect(0, 0, w, h); x.fillStyle = '#3c3c3c'; for (let i = 0; i < 16; i++) x.fillRect(i * (w / 16), 0, 2, h); }));
const texFabric = () => tex('fabric', () => cv(64, 64, (x, w, h) => { x.fillStyle = '#e8e8e8'; x.fillRect(0, 0, w, h); for (let i = 0; i < 64; i += 4) { x.fillStyle = i % 8 ? '#bdbdbd' : '#ffffff'; x.fillRect(0, i, w, 2); } for (let i = 0; i < 200; i++) { x.fillStyle = 'rgba(0,0,0,.06)'; x.fillRect(Math.random() * w, Math.random() * h, 1, 1); } }));
const texFade = (v0) => tex('fade' + v0, () => { const t = cv(256, 128, (x, w, h) => { const im = x.createImageData(w, h); for (let j = 0; j < h; j++) { const v = j / h, p = v < v0 ? 1 : Math.max(0.02, 1 - (v - v0) / (1 - v0)); for (let i = 0; i < w; i++) { const k = (j * w + i) * 4, on = Math.random() < p ? 255 : 0; im.data[k] = im.data[k + 1] = im.data[k + 2] = on; im.data[k + 3] = 255; } } x.putImageData(im, 0, 0); }); t.magFilter = t.minFilter = T.NearestFilter; t.generateMipmaps = false; return t; });

/* ---------------- geometry helpers (head-local space, face looks to -z, y up) ---------------- */
const C0 = [0, 0.09, 0.006], RX = 0.097, RY = 0.104, RZ = 0.11;
const sstep = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const HL = [[0, 0.98], [0.7, 1.28], [1.35, 1.56], [2.0, 1.9], [2.6, 2.12], [Math.PI, 2.2]];
function Lat(th) { th = ((th % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI); if (th > Math.PI) th = 2 * Math.PI - th; for (let i = 1; i < HL.length; i++) if (th <= HL[i][0]) { const a = HL[i - 1], b = HL[i], t = (th - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * t; } return HL[HL.length - 1][1]; }
const fold = (th) => { th = ((th % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI); return th > Math.PI ? 2 * Math.PI - th : th; };
const vn = (a, b) => Math.sin(a * 12.9898 + b * 78.233) * 43758.5453 % 1;
function fin(g) { // outward-facing normals
  g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal; let c = [0, 0, 0]; for (let i = 0; i < p.count; i++) { c[0] += p.getX(i); c[1] += p.getY(i); c[2] += p.getZ(i); } c = c.map((x) => x / p.count);
  let d = 0; for (let i = 0; i < p.count; i++) d += n.getX(i) * (p.getX(i) - c[0]) + n.getY(i) * (p.getY(i) - c[1]) + n.getZ(i) * (p.getZ(i) - c[2]);
  if (d < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } g.computeVertexNormals(); }
  return g;
}
function grid(P3, UV, W, rows, cols) { const I = []; for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = j * (cols + 1) + i, b = a + 1, c = a + cols + 1, d = c + 1; I.push(a, c, b, b, c, d); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P3, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(UV, 2)); g.setAttribute('aW', new T.Float32BufferAttribute(W, 1)); g.setIndex(I); return g; }
// the scalp / hair cap. o: rows, cols, thick, tf(v,th), m(v,th) volume scale, w(v,th) sway weight, ur/vr uv repeat
function cap(o) {
  const rows = o.rows || 10, cols = o.cols || 28, P3 = [], UV = [], W = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
    const a = i / cols * 2 * Math.PI, th = a + Math.PI, v = j / rows, phi = v * Lat(th) * (o.L || 1);
    let k = o.m ? o.m(v, th) : 1; if (o.noise) k *= 1 + o.noise * vn(Math.round(a * 9), Math.round(v * 9)) * 0.6;
    const t = (o.thick === undefined ? 0.006 : o.thick) * (o.tf ? o.tf(v, th) : 1), rx = (RX + t) * k, ry = (RY + t) * k, rz = (RZ + t) * k;
    P3.push(C0[0] + rx * Math.sin(phi) * Math.sin(th), C0[1] + ry * Math.cos(phi), C0[2] - rz * Math.sin(phi) * Math.cos(th)); UV.push(a / (2 * Math.PI) * (o.ur || 6), v * (o.vr || 2)); W.push(o.w ? o.w(v, th) : 0);
  }
  return fin(grid(P3, UV, W, rows, cols));
}
const rimPoint = (th, thick, v = 1) => { const phi = v * Lat(th); return new T.Vector3(C0[0] + (RX + thick) * Math.sin(phi) * Math.sin(th), C0[1] + (RY + thick) * Math.cos(phi), C0[2] - (RZ + thick) * Math.sin(phi) * Math.cos(th)); };
// open shell hanging down from the cap rim (straight wig)
function skirt(o) {
  const rows = o.rows, cols = o.cols, P3 = [], UV = [], W = [], th0 = o.th0;
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
    const a = i / cols, th = th0 + a * (2 * Math.PI - 2 * th0), t = j / rows, f = fold(th), r = rimPoint(th, 0.016, 0.93), len = 0.22 + 0.2 * sstep(1.0, 2.6, f);
    const grow = 1 + 0.12 * t + 0.28 * t * sstep(0.9, 1.7, f) * (1 - sstep(1.7, 2.6, f) * 0.5);
    P3.push(C0[0] + (r.x - C0[0]) * grow, r.y - t * len, C0[2] + (r.z - C0[2]) * grow + 0.05 * t * sstep(1.0, 2.2, f)); UV.push(a * 8, t * 2); W.push(t);
  }
  return fin(grid(P3, UV, W, rows, cols));
}
// tube along points; radius array/func; aW grows along the tube
function tube(pts, rad, radial, uvRep, w0 = 0) {
  const n = pts.length, P3 = [], UV = [], W = [], I = []; let len = 0;
  for (let k = 0; k < n; k++) {
    const p = pts[k], t = pts[Math.min(n - 1, k + 1)].clone().sub(pts[Math.max(0, k - 1)]).normalize(), ref = Math.abs(t.x) > 0.9 ? new T.Vector3(0, 0, 1) : new T.Vector3(1, 0, 0), N = new T.Vector3().crossVectors(t, ref).normalize(), B = new T.Vector3().crossVectors(t, N);
    if (k) len += p.distanceTo(pts[k - 1]); const r = typeof rad === 'function' ? rad(k / (n - 1)) : rad;
    for (let i = 0; i <= radial; i++) { const a = i / radial * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); P3.push(p.x + (N.x * c + B.x * s) * r, p.y + (N.y * c + B.y * s) * r, p.z + (N.z * c + B.z * s) * r); UV.push(i / radial, len * uvRep); W.push(w0 + (1 - w0) * k / (n - 1)); }
  }
  for (let k = 0; k < n - 1; k++) for (let i = 0; i < radial; i++) { const a = k * (radial + 1) + i, b = a + 1, c = a + radial + 1, d = c + 1; I.push(a, c, b, b, c, d); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P3, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(UV, 2)); g.setAttribute('aW', new T.Float32BufferAttribute(W, 1)); g.setIndex(I); return fin(g);
}
function merge(list) {
  const P3 = [], NO = [], UV = [], W = [], I = []; let off = 0;
  for (const g of list) { const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, w = g.attributes.aW; for (let i = 0; i < p.count; i++) { P3.push(p.getX(i), p.getY(i), p.getZ(i)); NO.push(n.getX(i), n.getY(i), n.getZ(i)); UV.push(u.getX(i), u.getY(i)); W.push(w.getX(i)); } for (const k of g.index.array) I.push(k + off); off += p.count; g.dispose(); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P3, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(NO, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(UV, 2)); g.setAttribute('aW', new T.Float32BufferAttribute(W, 1)); g.setIndex(I); return g;
}
const ell = (rx, ry, rz, seg = 14, tx = 'wrap') => { const g = new T.SphereGeometry(1, seg, Math.max(8, seg - 4)); g.scale(rx, ry, rz); g.setAttribute('aW', new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count), 1)); return g; };

/* ---------------- materials ---------------- */
function mkMat(rec, hex, o = {}) {
  const m = new T.MeshStandardMaterial({ color: lin(hex), roughness: o.rough === undefined ? 0.72 : o.rough, metalness: 0, side: T.DoubleSide, map: o.map || null, bumpMap: o.bump || null, bumpScale: o.bumpScale || 1, alphaMap: o.alpha || null, alphaTest: o.alpha ? 0.5 : 0 });
  m.userData.base = m.color.clone(); m.userData.rough = m.roughness; m.userData.hair = o.hair !== false;
  if (DESK() && o.sway !== false) {
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uSw = rec.U.uSw; sh.uniforms.uT = rec.U.uT;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aW;uniform vec4 uSw;uniform float uT;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat w2=aW*aW; transformed.x+=uSw.x*w2+sin(uT*5.0+position.y*40.0+position.z*30.0)*uSw.y*0.004*w2; transformed.z+=uSw.z*w2+cos(uT*4.3+position.x*50.0+position.y*35.0)*uSw.y*0.004*w2; transformed.y-=(abs(uSw.x)+abs(uSw.z))*0.25*w2+uSw.w*w2*0.05;');
    };
    m.customProgramCacheKey = () => 'hairsway';
  }
  rec.mats.push(m); return m;
}

/* ---------------- the styles ---------------- */
function build(rec, char, style, hex, gcol) {
  const lite = !DESK(), g = new T.Group(); g.name = 'hairStyle_' + style;
  const add = (geo, mat, extra) => { const m = new T.Mesh(geo, mat); m.frustumCulled = false; m.castShadow = false; if (extra) extra(m); g.add(m); return m; };
  const skinEff = (() => { try { const u = rec.ent.g.userData; return u.mats.skin[0].color.clone().multiply(SKIN_REF); } catch { return lin(0xc08a60); } })();
  const hc = lin(hex), scalpCol = (k) => { const c = skinEff.clone().lerp(hc, k); return c; };
  const scalp = (k, thick = -0.001) => { const m = new T.MeshStandardMaterial({ color: scalpCol(k), roughness: 0.8, side: T.DoubleSide }); m.userData.base = m.color.clone(); m.userData.rough = 0.8; m.userData.hair = true; rec.mats.push(m); add(cap({ rows: 6, cols: 20, thick, L: 1.0 }), m); };
  const R = lite ? 0.6 : 1, rows = lite ? 7 : 12, cols = lite ? 18 : 30;
  const bunLike = (y) => { /* unused */ };
  if (style === 'lowcut') {
    scalp(0.55); add(cap({ rows, cols, thick: 0.004, ur: 8, vr: 2 }), mkMat(rec, hex, { map: texStrand(), alpha: texFade(0.8), rough: 0.9 }));
  } else if (style === 'fade') {
    scalp(0.5); add(cap({ rows, cols, thick: 0.016, tf: (v) => 1 - 0.85 * sstep(0.25, 0.6, v), ur: 8, vr: 2 }), mkMat(rec, hex, { map: texStrand(), alpha: texFade(0.38), rough: 0.9 }));
  } else if (style === 'afro') {
    const size = char === 'Lucia' ? 1.0 : 0.88; scalp(0.95, 0.004);
    add(cap({ rows: lite ? 8 : 14, cols: lite ? 20 : 34, thick: 0.01, noise: lite ? 0.03 : 0.06, m: (v) => 1.1 + 0.5 * size * (1 - v * v), L: 1.04, ur: 5, vr: 3, w: (v) => 0.35 * (1 - v) }), mkMat(rec, hex, { map: texCurl(), bump: texCurl(), bumpScale: 0.45, rough: 1.0 }));
  } else if (style === 'dreads') {
    scalp(0.95, 0.003); add(cap({ rows: 6, cols: 20, thick: 0.007, ur: 6 }), mkMat(rec, hex, { map: texStrand(), rough: 0.85 }));
    const N = lite ? 16 : 34, list = [], seed = 7;
    for (let i = 0; i < N; i++) {
      const th = (i * 2.399963) % (2 * Math.PI), v = 0.2 + 0.8 * Math.sqrt(((i * 0.618) % 1)), f = fold(th); if (f < 0.55 && v > 0.55) continue; // keep the face clear
      const root = rimPoint(th, 0.003, v), c = new T.Vector3(C0[0], C0[1], C0[2]), n = root.clone().sub(c).normalize(), len = (0.1 + 0.16 * v) * (0.85 + 0.3 * ((i * 0.37) % 1)), pts = [];
      for (let k = 0; k <= 5; k++) { const t = k / 5; pts.push(new T.Vector3(root.x + n.x * 0.035 * Math.sin(t * 1.9) + Math.sin(t * 9 + i) * 0.003, root.y + n.y * 0.03 * Math.sin(t * 1.9) - t * len, root.z + n.z * 0.035 * Math.sin(t * 1.9) + n.z * 0.02 * t)); }
      list.push(tube(pts, (t) => 0.0075 - 0.003 * t, lite ? 4 : 6, 28));
    }
    add(merge(list), mkMat(rec, hex, { map: texDread(), rough: 0.9 }));
  } else if (style === 'braids') {
    scalp(0.9, 0.003); add(cap({ rows: lite ? 6 : 10, cols: 28, thick: 0.007, ur: 1, vr: 1 }), mkMat(rec, hex, { map: texCorn(), rough: 0.6 }));
    const N = lite ? 9 : 17, list = [];
    for (let i = 0; i < N; i++) {
      const th = 0.95 + (2 * Math.PI - 1.9) * i / (N - 1), f = fold(th), root = rimPoint(th, 0.004, 0.97), c = new T.Vector3(C0[0], root.y, C0[2]), out = root.clone().sub(c); out.y = 0; out.normalize();
      const len = 0.24 + 0.14 * sstep(0.9, 2.4, f), back = 0.5 + 0.5 * Math.abs(Math.sin(th)), pts = [];
      for (let k = 0; k <= 6; k++) { const t = k / 6; pts.push(new T.Vector3(root.x + out.x * (0.012 + 0.012 * t), root.y - t * len, root.z + out.z * (0.012 + 0.012 * t) + 0.05 * t * back)); }
      list.push(tube(pts, (t) => 0.0085 - 0.0025 * t, lite ? 4 : 6, 34));
    }
    add(merge(list), mkMat(rec, hex, { map: texBraid(), rough: 0.55 }));
  } else if (style === 'ponytail' || style === 'bun') {
    scalp(0.9, 0.003); add(cap({ rows: lite ? 6 : 10, cols: 28, thick: 0.007, ur: 8 }), mkMat(rec, hex, { map: texStrand(), rough: 0.5 }));
    const tie = new T.MeshStandardMaterial({ color: lin(0xd8342b), roughness: 0.5 }); rec.mats.push(tie); tie.userData.base = tie.color.clone(); tie.userData.rough = 0.5; tie.userData.hair = false;
    if (style === 'ponytail') {
      const pts = [[0, 0.155, 0.1], [0, 0.158, 0.15], [0, 0.14, 0.205], [0, 0.085, 0.245], [0, 0.0, 0.26], [0, -0.09, 0.255], [0, -0.17, 0.245]].map((a) => new T.Vector3(...a));
      add(tube(pts, (t) => 0.026 + 0.014 * Math.sin(t * 3.0) - 0.022 * t * t, lite ? 6 : 9, 12, 0.0), mkMat(rec, hex, { map: texStrand(), rough: 0.5 }));
      const band = add(new T.TorusGeometry(0.03, 0.007, 6, 14), tie, (m) => { m.position.set(0, 0.158, 0.145); m.rotation.y = Math.PI / 2; m.rotation.x = 0.3; }); band.geometry.setAttribute('aW', new T.Float32BufferAttribute(new Float32Array(band.geometry.attributes.position.count), 1));
    } else {
      const bun = add(ell(0.052, 0.045, 0.05, lite ? 10 : 16), mkMat(rec, hex, { map: texStrand(), rough: 0.55 }), (m) => m.position.set(0, 0.2, 0.04));
      const band = add(new T.TorusGeometry(0.042, 0.006, 6, 14), tie, (m) => { m.position.set(0, 0.168, 0.04); m.rotation.x = Math.PI / 2; }); band.geometry.setAttribute('aW', new T.Float32BufferAttribute(new Float32Array(band.geometry.attributes.position.count), 1));
    }
  } else if (style === 'wig') {
    scalp(0.9, 0.004); add(cap({ rows: lite ? 6 : 10, cols: 28, thick: 0.012, ur: 8, w: () => 0 }), mkMat(rec, hex, { map: texStrand(), rough: 0.45 }));
    add(skirt({ rows: lite ? 5 : 10, cols: lite ? 20 : 40, th0: 1.0 }), mkMat(rec, hex, { map: texStrand(), rough: 0.45 }));
  } else if (style === 'gele') {
    const fab = mkMat(rec, gcol, { map: texFabric(), rough: 0.42, sway: false, hair: false });
    add(cap({ rows: 8, cols: 24, thick: 0.014, L: 0.97, ur: 4, vr: 4 }), fab);
    add(new T.TorusGeometry(0.1, 0.02, 8, lite ? 18 : 28), fab, (m) => { m.position.set(0, 0.14, 0.01); m.rotation.x = Math.PI / 2 + 0.14; }).geometry.setAttribute('aW', new T.Float32BufferAttribute(new Float32Array(1), 1));
    const nP = lite ? 4 : 6;
    for (let i = 0; i < nP; i++) {
      const rz = (i - (nP - 1) / 2) * (lite ? 0.5 : 0.4) + 0.2, pe = ell(0.065, 0.11, 0.04, lite ? 10 : 14);
      add(pe, fab, (m) => { m.position.set(Math.sin(rz) * 0.11 + 0.03, 0.21 + Math.cos(rz) * 0.065, -0.01 + 0.008 * i); m.rotation.z = -rz; m.rotation.x = -0.25; m.rotation.y = 0.1 * (i - 2); });
    }
    add(ell(0.045, 0.04, 0.04, 12), fab, (m) => { m.position.set(0.09, 0.17, -0.075); });
  }
  return g;
}

/* ---------------- applying to people ---------------- */
// On a laptop the game shows "real" rigged characters (extras11) in place of the anime VRM ones; on phones the VRM ones. Both exist for
// Jason and Lucia, so the style is mounted on the head bone of whichever bodies exist (only the one that is drawn can be seen).
const recs = {};
const hairMeshes = (ent) => { const out = []; ent.g.traverse((o) => { if (!o.isMesh) return; const m = [].concat(o.material)[0]; if (m && /hair/i.test(m.name || '') && !/eyelash|eyebrow/i.test(m.name || '')) out.push(o); }); return out; };
function entOf(name) {
  for (const e of [P && P.a, Z.partner]) { if (!e || !e.g || !e.g.userData || !e.g.userData.B) continue; const nm = e.nm || (e === (P && P.a) ? S.name : null); if (nm === name) return e; }
  return null;
}
function dispose(rec) { for (const h of rec.holders || []) { if (h.parent) h.parent.remove(h); h.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); } rec.holders = []; rec.gs = []; rec.mats.forEach((m) => m.dispose()); rec.mats = []; }
function realHead(ent) { const r = ent.__real; if (!r || !r.root) return null; if (r.__hd === undefined || r.__hd0 !== r.root) { r.__hd0 = r.root; r.__hd = r.root.getObjectByName('Head') || null; } return r.__hd; }
// map the VRM-space head onto the real model's head bone: eyes line up, 1 VRM metre = 1 world metre
function realHolder(ent, head) {
  const root = ent.__real.root; root.updateWorldMatrix(true, true);
  const le = root.getObjectByName('LeftEye'), re = root.getObjectByName('RightEye'); if (!le || !re) return null;
  const inv = new T.Matrix4().copy(head.matrixWorld).invert(), E = le.getWorldPosition(new T.Vector3()).add(re.getWorldPosition(new T.Vector3())).multiplyScalar(0.5).applyMatrix4(inv);
  const k = 0.88 / new T.Vector3().setFromMatrixScale(head.matrixWorld).x, h = new T.Group(); h.name = 'hairHolder'; h.scale.setScalar(k); h.rotation.y = Math.PI;
  h.position.set(E.x - 0, E.y - 0.052 * k, E.z - 0.082 * k); // VRM eyes (0, 0.052, -0.082) land on the real eyes; the half turn turns the VRM -z face to +z
  return h;
}
// Jason's real model has his hair baked into the head mesh. For a new style that hair part (above the brows / behind the ears) is cut away in the
// shader of this one man's own head material (so no other man changes); the style's own scalp then fills the head. "Natural" turns the cut off.
const STRIP = { up: 0.072, backZ: -0.115, backY: 0.028 }; // metres from the eyes (head-bone space)
function headMat(ent) { const root = ent.__real && ent.__real.root; if (!root) return null; let m = null; root.traverse((o) => { if (o.isSkinnedMesh && /^avatarhead$/i.test(o.name)) m = o; }); return m && [].concat(m.material)[0]; }
// shared helper (also used by extras51): stack several shader patches on one material without wrappers fighting each other
window.__zuriFx = window.__zuriFx || { install(mat, id, patch) {
  const cur = mat.onBeforeCompile; if (cur && cur.__has && cur.__has[id]) return;
  if (!cur || !cur.__has) mat.userData.__ckBase = mat.customProgramCacheKey && !mat.customProgramCacheKey.__fx ? mat.customProgramCacheKey : null;
  const old = cur, fn = (sh, rr) => { if (old) { try { old.call(mat, sh, rr); } catch { /* none */ } } patch(sh); };
  fn.__has = Object.assign({}, (old && old.__has) || {}, { [id]: true }); mat.onBeforeCompile = fn;
  const ck = () => (mat.userData.__ckBase ? mat.userData.__ckBase.call(mat) : '') + Object.keys(fn.__has).join('+'); ck.__fx = true; mat.customProgramCacheKey = ck; mat.needsUpdate = true;
} };
function installCut(mat) {
  const U = mat.userData.__cut;
  window.__zuriFx.install(mat, 'j50', (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHP;uniform mat4 uHI;').replace('#include <skinning_vertex>', '#include <skinning_vertex>\nvHP=(uHI*modelMatrix*vec4(transformed,1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vHP;uniform vec3 uHE;uniform float uHOn;').replace('void main() {', 'void main() {\n if(uHOn>0.5){vec3 d=vHP-uHE; if(d.y>' + ((window.__STRIP50 || STRIP).up).toFixed(3) + '||(d.y>' + STRIP.backY.toFixed(3) + '&&d.z<' + STRIP.backZ.toFixed(3) + ')) discard;}');
  });
}
function stripHead(ent, head, on) {
  const mat = headMat(ent); if (!mat || !head) return;
  if (!mat.userData.__cut) { if (!on) return; mat.userData.__cut = { uHI: { value: new T.Matrix4() }, uHE: { value: new T.Vector3() }, uHOn: { value: 0 } }; }
  mat.userData.__cut.uHOn.value = on ? 1 : 0; if (on) { installCut(mat); cutUpdate(ent, head); }
}
function cutUpdate(ent, head) {
  const mat = headMat(ent), U = mat && mat.userData.__cut; if (!U) return; if (U.uHOn.value > 0.5) installCut(mat); const root = ent.__real.root;
  const le = root.getObjectByName('LeftEye'), re = root.getObjectByName('RightEye'); if (!le || !re) return;
  head.updateWorldMatrix(true, false); const p = new T.Vector3(), q = new T.Quaternion(), sc = new T.Vector3(); head.matrixWorld.decompose(p, q, sc);
  U.uHI.value.compose(p, q, new T.Vector3(1, 1, 1)).invert(); U.uHE.value.copy(le.getWorldPosition(new T.Vector3()).add(re.getWorldPosition(new T.Vector3())).multiplyScalar(0.5)).applyMatrix4(U.uHI.value);
}
// for other modules (caps, glasses): fresh empty groups in VRM head-local space, on the anime head and (if shown) the real head. Caller removes them.
function headHolders(ent) {
  const out = [], u = ent.g.userData; if (u && u.B && u.B.head) { const g = new T.Group(); u.B.head.add(g); out.push(g); }
  const rh = ent.__real && realHead(ent); if (rh) { const h = realHolder(ent, rh); if (h) { rh.add(h); out.push(h); } } return out;
}
function apply(name, ent) {
  let rec = recs[name]; if (!rec) rec = recs[name] = { name, mats: [], holders: [], gs: [], U: { uSw: { value: new T.Vector4() }, uT: { value: 0 } }, sw: { x: 0, z: 0, fl: 0, dr: 0 }, px: 0, pz: 0, tieS: 0, tieT: 0, busyT: 0, lastBusy: false };
  const sv = save[name], style = rec.temp || sv.style, rh = realHead(ent), sig = style + '|' + sv.col + '|' + sv.gcol;
  if (rec.ent === ent && rec.sig === sig && rec.realHead === rh && rec.built) return;
  dispose(rec); rec.ent = ent; rec.sig = sig; rec.style = style; rec.realHead = rh; rec.built = true; rec.hairMeshes = hairMeshes(ent);
  const u = ent.g.userData;
  if (sv.col !== null && sv.col !== undefined && u.setHair) { try { u.setHair(sv.col, false); } catch { /* none */ } }
  if (style === 'classic') { rec.hairMeshes.forEach((h) => { h.visible = true; }); try { stripHead(ent, rh, false); } catch { /* none */ } return; }
  const hex = sv.col === null || sv.col === undefined ? 0x15110f : sv.col;
  rec.hairMeshes.forEach((h) => { h.visible = false; });
  const g1 = build(rec, name, style, hex, sv.gcol); u.B.head.add(g1); rec.holders.push(g1); rec.gs.push(g1);
  if (rh) { const hol = realHolder(ent, rh); if (hol) { const g2 = build(rec, name, style, hex, sv.gcol); hol.add(g2); rh.add(hol); rec.holders.push(hol); rec.gs.push(g2); } }
  try { stripHead(ent, rh, true); } catch (er) { window.__e50 = String(er && er.stack || er); }
  rec.afro = style === 'afro';
}

/* ---------------- tying the hair before a mission or a fight (Lucia) ---------------- */
const TIEABLE = ['classic', 'braids', 'wig'];
function busyNow() {
  if (window.__extras50 && window.__extras50.tieOff) return false;
  try { if ((S.wanted || 0) > 0) return true; } catch { /* none */ }
  try { for (const n of Z.npcs()) if (n && n.m && n.m.k === 'fight' && Math.hypot(n.x - P.x, n.z - P.z) < 45) return true; } catch { /* none */ }
  try { const m = window.__zuri.mission && window.__zuri.mission(); if (m && m !== busyNow.lastM && m.text !== 'Your GPS pin') { busyNow.lastM = m; busyNow.until = performance.now() + 40000; } if (busyNow.until && performance.now() < busyNow.until) return true; } catch { /* none */ }
  return false;
}
function tieLogic(rec, dt) {
  if (rec.name !== 'Lucia' || !rec.ent) return;
  if (rec.lastSaved !== save.Lucia.style) { rec.lastSaved = save.Lucia.style; rec.temp = null; rec.tieS = 0; try { rec.ent.g.userData.tie = 0; } catch { /* none */ } } // a new style from the salon replaces the tied-back look
  const u = rec.ent.g.userData, busy = busyNow(), ok = TIEABLE.includes(save.Lucia.style) && !rec.temp;
  if (busy) rec.calm = 0; else rec.calm = (rec.calm || 0) + dt;
  if (busy && !rec.lastBusy && ok && !rec.tieS) { rec.tieS = 1; rec.tieT = 0; rec.wait = 0; }
  rec.lastBusy = busy;
  if (rec.tieS) {
    rec.tieT += dt; const still = (rec.spd || 0) < 0.6;
    if (rec.tieS === 1) { rec.wait += dt; if (still || rec.wait > 2.5) { rec.tieS = still ? 2 : 4; rec.tieT = 0; if (!still) { rec.temp = 'ponytail'; } } }
    else if (rec.tieS === 2) { u.tie = Math.min(1, rec.tieT / 0.5); if (rec.tieT > 0.9) { rec.temp = 'ponytail'; rec.tieS = 3; rec.tieT = 0; } }
    else if (rec.tieS === 3) { u.tie = Math.max(0, 1 - rec.tieT / 0.5); if (rec.tieT > 0.5) { u.tie = 0; rec.tieS = 0; } }
    else if (rec.tieS === 4) { rec.tieS = 0; }
  }
  if (rec.temp && (!TIEABLE.includes(save.Lucia.style) || (!busy && rec.calm > 30 && !rec.tieS))) { rec.temp = null; } // hair down again (or the style was changed at the salon)
}

/* real (GLB) body: both arms go up behind the head by two-bone IK, written after the walk/idle animation */
const _v = [0, 1, 2, 3, 4, 5, 6].map(() => new T.Vector3()), _q = [0, 1, 2].map(() => new T.Quaternion());
function aimBone(bone, child, dir, w) { // turn `bone` so that bone -> child points along dir (world), blended by w
  const [cur, des] = [_v[5], _v[6]]; bone.updateWorldMatrix(true, false); child.updateWorldMatrix(true, false);
  cur.setFromMatrixPosition(child.matrixWorld).sub(_v[4].setFromMatrixPosition(bone.matrixWorld)).normalize(); des.copy(dir).normalize();
  const wq = bone.getWorldQuaternion(_q[0]), d = _q[1].setFromUnitVectors(cur, des), nq = d.multiply(wq), pq = bone.parent.getWorldQuaternion(_q[2]).invert(), loc = pq.multiply(nq);
  bone.quaternion.slerp(loc, w); bone.updateWorldMatrix(false, true);
}
function tieReal(ent, w) {
  const head = realHead(ent); if (!head) return; const root = ent.__real.root, hol = realHolder(ent, head); if (!hol) return; hol.updateMatrix();
  root.updateWorldMatrix(true, true);
  const targets = [new T.Vector3(0.058, 0.1, 0.125), new T.Vector3(-0.058, 0.1, 0.125)].map((t) => head.localToWorld(t.applyMatrix4(hol.matrix)));
  const sh = ['Left', 'Right'].map((sd) => root.getObjectByName(sd + 'Arm')); if (!sh[0] || !sh[1]) return;
  const p0 = sh[0].getWorldPosition(new T.Vector3()), p1 = sh[1].getWorldPosition(new T.Vector3()), mid = p0.clone().add(p1).multiplyScalar(0.5);
  ['Left', 'Right'].forEach((sd, i) => {
    const up = root.getObjectByName(sd + 'Arm'), fo = root.getObjectByName(sd + 'ForeArm'), hd = root.getObjectByName(sd + 'Hand'); if (!up || !fo || !hd) return;
    const S0 = up.getWorldPosition(new T.Vector3()), E0 = fo.getWorldPosition(new T.Vector3()), W0 = hd.getWorldPosition(new T.Vector3()), l1 = S0.distanceTo(E0), l2 = E0.distanceTo(W0);
    const T0 = S0.distanceTo(targets[0]) < S0.distanceTo(targets[1]) ? targets[0] : targets[1], dv = T0.clone().sub(S0), d = Math.min(dv.length(), l1 + l2 - 1e-3), dir = dv.normalize();
    const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    const pole = S0.clone().sub(mid); pole.y = 0; pole.normalize().multiplyScalar(1).add(new T.Vector3(0, 0.25, 0)); pole.addScaledVector(dir, -pole.dot(dir)).normalize();
    const E1 = S0.clone().addScaledVector(dir, a).addScaledVector(pole, h);
    aimBone(up, fo, E1.clone().sub(S0), w); aimBone(fo, hd, T0.clone().sub(fo.getWorldPosition(new T.Vector3())), w);
  });
}

/* ---------------- per frame ---------------- */
let rt = performance.now(), tAcc = 0;
const prev = Z.update;
Z.update = (dt) => {
  prev && prev(dt);
  const now = performance.now(), rdt = Math.min(0.1, (now - rt) / 1000); rt = now; tAcc += rdt;
  for (const name of ['Lucia', 'Jason']) {
    const ent = entOf(name); if (!ent) continue;
    apply(name, ent); const rec = recs[name]; if (!rec) continue;
    rec.spd = Math.min(8, Math.hypot(ent.x - (rec.qx === undefined ? ent.x : rec.qx), ent.z - (rec.qz === undefined ? ent.z : rec.qz)) / Math.max(0.016, rdt)); rec.qx = ent.x; rec.qz = ent.z;
    tieLogic(rec, dt || rdt);
    if (name === 'Lucia' && ent.__real && (ent.g.userData.tie || 0) > 0.01) { try { tieReal(ent, ent.g.userData.tie); } catch { /* none */ } }
    if (rec.gs.length && rec.hairMeshes) { for (const h of rec.hairMeshes) if (h.visible) h.visible = false; }
    if (!rec.gs.length) continue;
    if (name === 'Jason' && rec.realHead) { try { cutUpdate(ent, rec.realHead); } catch { /* none */ } }
    const u = ent.g.userData, W = (window.__weather && window.__weather.W) || {}, wet = Math.min(1, Math.max(0, W.wet || 0));
    const sp = Math.min(8, Math.hypot(ent.x - rec.px, ent.z - rec.pz) / Math.max(0.016, rdt)); rec.px = ent.x; rec.pz = ent.z;
    if (!DESK()) continue; // phone: static simple shape
    const wind = u.wind || 0, ex = u.exert || 0, sx = Math.sin(tAcc * 0.7) * wind * 0.012 + Math.sin(tAcc * 5 + sp) * 0.002 * sp;
    const tz = (sp * 0.0085 + wind * 0.02 + 0.002) * (1 - 0.6 * wet), tx = sx * (1 - 0.6 * wet), tfl = (0.25 + sp * 0.4 + wind * 0.6) * (1 - 0.7 * wet);
    const k = Math.min(1, rdt * 6), s = rec.sw; s.x += (tx - s.x) * k; s.z += (tz - s.z) * k; s.fl += (tfl - s.fl) * k; s.dr += (wet - s.dr) * Math.min(1, rdt * 1.5);
    rec.U.uSw.value.set(s.x, s.fl, s.z, s.dr); rec.U.uT.value = tAcc;
    for (const m of rec.mats) { if (!m.userData.hair) continue; const w = s.dr; m.color.copy(m.userData.base).multiplyScalar(1 - 0.5 * w); m.roughness = m.userData.rough * (1 - 0.55 * w); }
    if (rec.afro) { const w = s.dr; for (const g of rec.gs) { g.scale.set(1 - 0.09 * w, 1 - 0.06 * w, 1 - 0.09 * w); g.position.y = 0.09 * 0.06 * w; } }
  }
};

/* ---------------- salon (screen + actions are called from extras43) ---------------- */
let who = null;
const me = () => (S.name === 'Lucia' ? 'Lucia' : 'Jason');
function setStyle(name, id) {
  const sv = rec0(name), st = STYLES[name].find((x) => x[0] === id); if (!st) return false;
  if (!sv.own.includes(id)) { if (S.money < st[2]) { Z.toast('That costs ' + fm(st[2]) + '.', 'warn'); return false; } try { window.__extras43.spendNow(st[2], 'Hair', name + ': ' + st[1]); } catch { S.money -= st[2]; } sv.own.push(id); try { SFX.coins(); } catch { /* none */ } Z.toast(st[1] + ' for ' + fm(st[2]) + '. Looking good!', 'good'); }
  sv.style = id; flush(); const r = recs[name]; if (r) r.temp = null; return true;
}
function setColour(name, hex, gele) {
  const sv = rec0(name), cur = gele ? sv.gcol : sv.col; if (cur === hex) return false;
  if (S.money < COLOR_PRICE) { Z.toast('Colour costs ' + fm(COLOR_PRICE) + '.', 'warn'); return false; }
  try { window.__extras43.spendNow(COLOR_PRICE, 'Hair', name + ': colour'); } catch { S.money -= COLOR_PRICE; } try { SFX.coins(); } catch { /* none */ }
  if (gele) sv.gcol = hex; else sv.col = hex; flush(); Z.toast('New colour for ' + fm(COLOR_PRICE) + '.', 'good'); return true;
}
const hx = (n) => '#' + n.toString(16).padStart(6, '0');
function screen() {
  const name = who || me(), sv = rec0(name), isG = sv.style === 'gele', other = name === 'Lucia' ? 'Jason' : 'Lucia';
  const cols = (isG ? GCOL : HCOL), cur = isG ? sv.gcol : sv.col;
  return '<h3>' + (name === 'Lucia' ? 'Zuri Salon' : 'Zuri Barber') + '</h3><small>' + name + ' &middot; You have ' + fm(S.money) + '. Styles you buy are yours forever. Colour costs ' + fm(COLOR_PRICE) + '.</small>'
    + '<div style="display:flex;gap:6px;margin:8px 0"><button class="y" style="flex:1" data-a="hairwho" data-v="' + other + '">Switch to ' + other + '</button></div>'
    + STYLES[name].map((s) => { const own = sv.own.includes(s[0]), on = sv.style === s[0]; return '<div class="it"><div><b>' + s[1] + '</b><small>' + (own ? 'owned' : 'new style') + '</small></div><button class="' + (on ? 'g' : own || S.money >= s[2] ? 'y' : '') + '" data-a="hairstyle" data-v="' + s[0] + '">' + (on ? 'Wearing' : own ? 'Wear' : fm(s[2])) + '</button></div>'; }).join('')
    + (sv.style === 'classic' && sv.col === null ? '' : '') + '<div style="margin:10px 0 4px"><b>' + (isG ? 'Gele colour' : 'Hair colour') + '</b></div><div style="display:flex;flex-wrap:wrap;gap:6px">' + cols.map((c) => '<span class="sw' + (c[0] === cur ? ' on' : '') + '" title="' + c[1] + '" data-a="haircol" data-v="' + c[0] + '" style="background:' + hx(c[0]) + ';width:30px;height:30px"></span>').join('') + '</div>'
    + '<button data-a="x" style="width:100%;margin-top:10px">Close</button>';
}
function act(a, v) {
  const name = who || me();
  if (a === 'hairwho') who = v; else if (a === 'hairstyle') setStyle(name, v); else if (a === 'haircol') setColour(name, +v, rec0(name).style === 'gele');
}
const open = () => { who = null; };

window.__extras50 = { headHolders, entOf, STYLES, save, recs, screen, act, open, setStyle, setColour, build, apply, busyNow, price: COLOR_PRICE, get who() { return who || me(); } };
})();
