// CITY: the big open world of Zuri City. 9 x 9 blocks, 10 named areas, merged geometry for speed.
const CITY = (() => {
'use strict';
const T = THREE, S = GFX.std, lin = GFX.lin;
const rnd = (a, b) => a + Math.random() * (b - a), pick = (a) => a[Math.floor(Math.random() * a.length)];
const PITCH = 64, BLOCK = 50, GY = 0.035;                       // GY = the one ground height everything stands on
const ROADS_X = [-288, -224, -160, -96, -32, 32, 96, 160, 224, 288];      // x of north-south roads
const ROADS_Z = [-288, -224, -160, -96, -32, 32, 96, 160, 224];          // z of east-west roads (beach lies south of the last one)
const BOUNDS = { x0: -300, x1: 300, z0: -300, z1: 286 };
const AREAS = [
  { id: 'downtown', name: 'Downtown', c: [0, 0], col: '#7b8794' }, { id: 'market', name: 'Market', c: [-2, 0], col: '#d98e3f' },
  { id: 'beach', name: 'Beach', c: [0, 4], col: '#e8d28a' }, { id: 'hotel', name: 'Hotel Area', c: [2, -1], col: '#9b6bd3' },
  { id: 'bank', name: 'Bank Area', c: [0, -2], col: '#3f9a73' }, { id: 'school', name: 'School', c: [-2, -2], col: '#e0b43c' },
  { id: 'hospital', name: 'Hospital', c: [3, -3], col: '#d9534f' }, { id: 'supermarket', name: 'Supermarket', c: [1, 2], col: '#e0603c' },
  { id: 'party', name: 'Party Hotel', c: [3, 1], col: '#e04fb0' }, { id: 'home', name: 'Home Area', c: [-4, -2], col: '#5aa0e8' },
];
const areaOf = (i, j) => { if (j === 4) return AREAS[2]; let best = null, bd = 1e9; for (const a of AREAS) { if (a.id === 'beach') continue; const d = Math.hypot(a.c[0] - i, (a.c[1] - j) * 1.0); if (d < bd) { bd = d; best = a; } } return best; };
const bc = (i) => i * PITCH;

/* ---------- geometry batching (one draw call per material) */
class Batch {
  constructor() { this.m = new Map(); }
  _g(mat) { let g = this.m.get(mat); if (!g) { g = { p: [], n: [], u: [], c: [] }; this.m.set(mat, g); } return g; }
  quad(mat, a, b, c, d, n, uvs) { const g = this._g(mat); [a, b, c, a, c, d].forEach((v, k) => { g.p.push(v[0], v[1], v[2]); g.n.push(n[0], n[1], n[2]); const uv = uvs[[0, 1, 2, 0, 2, 3][k]]; g.u.push(uv[0], uv[1]); }); }
  // mats: [+x,-x,+y,-y,+z,-z] (null = skip); uvd: per-face [repeatU, repeatV]
  box(mats, w, h, d, x, y, z, uvd) {
    const x0 = x - w / 2, x1 = x + w / 2, y0 = y - h / 2, y1 = y + h / 2, z0 = z - d / 2, z1 = z + d / 2, u = uvd || [[1, 1], [1, 1], [1, 1], [1, 1], [1, 1], [1, 1]];
    const uv = (f) => [[0, 0], [u[f][0], 0], [u[f][0], u[f][1]], [0, u[f][1]]];
    if (mats[0]) this.quad(mats[0], [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], uv(0));
    if (mats[1]) this.quad(mats[1], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], uv(1));
    if (mats[2]) this.quad(mats[2], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], uv(2));
    if (mats[3]) this.quad(mats[3], [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], uv(3));
    if (mats[4]) this.quad(mats[4], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], uv(4));
    if (mats[5]) this.quad(mats[5], [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], uv(5));
  }
  solid(mat, w, h, d, x, y, z) { this.box([mat, mat, mat, mat, mat, mat], w, h, d, x, y, z); }
  build(scene) { this.m.forEach((g, mat) => { const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(g.p, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(g.n, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(g.u, 2)); const me = new T.Mesh(geo, mat); me.castShadow = true; me.receiveShadow = true; scene.add(me); }); }
}
function bake(geo, m, rgb) { const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(m); const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { c[i * 3] = rgb[0]; c[i * 3 + 1] = rgb[1]; c[i * 3 + 2] = rgb[2]; } g.setAttribute('color', new T.BufferAttribute(c, 3)); return g; }
function merge(list) { let n = 0; list.forEach((g) => { n += g.attributes.position.count; }); const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3); let o = 0; list.forEach((g) => { P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); C.set(g.attributes.color.array, o * 3); o += g.attributes.position.count; }); const r = new T.BufferGeometry(); r.setAttribute('position', new T.BufferAttribute(P, 3)); r.setAttribute('normal', new T.BufferAttribute(N, 3)); r.setAttribute('color', new T.BufferAttribute(C, 3)); return r; }
const mt = (x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, 0, rz)), new T.Vector3(sx, sy, sz));

/* ---------- cars (2 draw calls each) */
const carGeo = {}; let carMat = null, lightMat = null, headGlow = 1;
const CAR_TYPES = {
  sedan:  { L: 4.3, by: 0.62, bh: 0.62, cx: -0.15, cl: 2.3, ch: 0.55 },
  suv:    { L: 4.6, by: 0.78, bh: 0.78, cx: -0.2, cl: 3.0, ch: 0.68 },
  hatch:  { L: 3.7, by: 0.6, bh: 0.6, cx: -0.3, cl: 2.3, ch: 0.58 },
  coupe:  { L: 4.4, by: 0.5, bh: 0.5, cx: -0.5, cl: 1.7, ch: 0.42 },
  sports: { L: 4.3, by: 0.42, bh: 0.42, cx: -0.4, cl: 1.5, ch: 0.34 },
  van:    { L: 4.9, by: 0.95, bh: 0.95, cx: -0.1, cl: 3.8, ch: 0.85 },
  pickup: { L: 5.0, by: 0.8, bh: 0.7, cx: 0.7, cl: 1.6, ch: 0.62, bed: true },
  keke:   { L: 2.9, by: 0.78, bh: 0.7, cx: -0.15, cl: 1.7, ch: 0.62, keke: true, wr: 0.3 },
  bus:    { L: 5.8, by: 0.95, bh: 0.9, cx: -0.1, cl: 5.0, ch: 0.62, bus: true, wr: 0.42 },
};
const CAR_KINDS = Object.keys(CAR_TYPES);
const LITEG = !!(typeof window !== 'undefined' && window.ZURI_LITE && !window.ZURI_MID);
// a box with softly rounded edges and smooth shading (cheap: a few segments, normals come from the rounding)
function rbox(w, h, d, r, tx = 0, tz = 0) {
  const sx = LITEG ? 4 : 6, sy = LITEG ? 2 : 3, sz = LITEG ? 4 : 6;
  const g = new T.BoxGeometry(w, h, d, sx, sy, sz), p = g.attributes.position, nrm = g.attributes.normal;
  const iw = w / 2 - r, ih = h / 2 - r, id = d / 2 - r;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const qx = Math.max(-iw, Math.min(iw, x)), qy = Math.max(-ih, Math.min(ih, y)), qz = Math.max(-id, Math.min(id, z));
    const dx = x - qx, dy = y - qy, dz = z - qz, len = Math.hypot(dx, dy, dz);
    if (len > 1e-6) { const nx = dx / len, ny = dy / len, nz = dz / len; x = qx + nx * r; y = qy + ny * r; z = qz + nz * r; nrm.setXYZ(i, nx, ny, nz); }
    const t = y / h + 0.5; if (tx) x *= 1 - tx * t; if (tz) z *= 1 - tz * t;
    p.setXYZ(i, x, y, z);
  }
  return g;
}
function wheelSpots(t) { if (t.keke) return [[1.0, 0], [-0.75, 0.66], [-0.75, -0.66]]; const lx = t.bus ? t.L * 0.33 : t.L * 0.31, wz = t.bus ? 0.98 : 0.92; return [[lx, wz], [lx, -wz], [-lx, wz], [-lx, -wz]]; }
function carParts(color, type, noWheels) {
  const t = CAR_TYPES[type] || CAR_TYPES.sedan, c = lin(color), cc = [c.r, c.g, c.b], glass = [0.02, 0.03, 0.04], dark = [0.035, 0.035, 0.04], chrome = [0.55, 0.57, 0.6];
  const top = t.by + t.bh / 2, wr = t.wr || 0.38, parts = [];
  const add = (g, x, y, z, rgb, rx = 0) => parts.push(bake(g, mt(x, y, z, 1, 1, 1, rx, 0), rgb));
  if (t.keke) {
    const yel = [lin(0xf2b705).r, lin(0xf2b705).g, lin(0xf2b705).b], blk = [0.03, 0.03, 0.035];
    add(rbox(t.L - 0.5, 0.55, 1.35, 0.16), -0.2, 0.62, 0, cc);                        // lower body
    add(rbox(1.5, 0.09, 1.3, 0.04), -0.45, 1.5, 0, blk);                                // canopy roof
    add(rbox(1.5, 0.74, 1.34, 0.1, 0.04, 0.04), -0.45, 1.1, 0, yel);                     // canopy sides
    add(rbox(0.12, 0.62, 1.2, 0.05), 0.35, 1.1, 0, glass);                              // windscreen
    add(rbox(0.9, 0.34, 0.5, 0.12), 0.95, 0.72, 0, cc);                                 // nose
    add(rbox(0.12, 0.7, 0.12, 0.04), 0.95, 0.42, 0, dark);                              // fork
    add(rbox(0.1, 0.05, 1.0, 0.02), 0.95, 1.0, 0, dark);                                // handlebar
    add(rbox(0.5, 0.2, 1.25, 0.08), -0.55, 0.94, 0, dark);                              // seat
    [0.7, -0.7].forEach((z) => add(rbox(0.12, 0.1, 0.1, 0.03), 0.3, 1.0, z * 0.85, chrome)); // mirrors
  } else if (t.bus) {
    const yel = [lin(0xf2c200).r, lin(0xf2c200).g, lin(0xf2c200).b];
    add(rbox(t.L, 0.18, 1.8, 0.05), 0, 0.4, 0, dark);
    add(rbox(t.L, 1.35, 1.96, 0.2), 0, 1.15, 0, cc);
    add(rbox(t.L + 0.02, 0.2, 1.98, 0.04), 0, 0.78, 0, [0.02, 0.02, 0.025]);            // black stripe
    add(rbox(t.L - 0.5, 0.55, 2.0, 0.1), -0.1, 1.55, 0, glass);                          // window band
    add(rbox(t.L - 0.2, 0.12, 1.85, 0.05), -0.1, 1.92, 0, cc);                           // roof
    add(rbox(0.12, 0.7, 1.8, 0.05), t.L / 2 - 0.06, 1.45, 0, glass);                     // windscreen
    add(rbox(0.2, 0.16, 1.95, 0.06), t.L / 2, 0.52, 0, dark);                            // bumper
    add(rbox(0.2, 0.16, 1.95, 0.06), -t.L / 2, 0.52, 0, dark);
    [0.98, -0.98].forEach((z) => { add(rbox(0.14, 0.22, 0.1, 0.03), t.L / 2 - 0.5, 1.3, z * 1.06, chrome); });
  } else {
    add(rbox(t.L - 0.2, 0.15, 1.7, 0.05), 0, 0.3, 0, dark);                              // underbody
    add(rbox(t.L, t.bh, 1.85, 0.2), 0, t.by, 0, cc);                                     // body
    add(rbox(t.cl, t.ch, 1.62, 0.16, 0.12, 0.16), t.cx, top + t.ch / 2 - 0.02, 0, glass); // glasshouse (slopes in)
    add(rbox(t.cl - 0.15, 0.1, 1.46, 0.05, 0.06, 0.12), t.cx, top + t.ch + 0.02, 0, cc);  // roof
    add(rbox(0.16, t.bh * 0.5, 1.8, 0.06), t.L / 2 - 0.02, t.by - 0.12, 0, dark);       // front bumper
    add(rbox(0.16, t.bh * 0.5, 1.8, 0.06), -t.L / 2 + 0.02, t.by - 0.12, 0, dark);      // rear bumper
    add(rbox(0.06, t.bh * 0.32, 0.9, 0.03), t.L / 2 - 0.03, t.by + 0.05, 0, dark);      // grille
    [0.99, -0.99].forEach((z) => add(rbox(0.22, 0.1, 0.12, 0.04), t.cx + t.cl / 2 - 0.1, top + 0.08, z, cc)); // door mirrors
    if (t.bed) { const bx = -t.L / 2 + 0.95; add(rbox(1.9, 0.32, 0.1, 0.03), bx, top + 0.12, 0.88, cc); add(rbox(1.9, 0.32, 0.1, 0.03), bx, top + 0.12, -0.88, cc); add(rbox(0.1, 0.32, 1.8, 0.03), -t.L / 2 + 0.06, top + 0.12, 0, cc); }
  }
  const spots = wheelSpots(t);
  if (!noWheels) { const cyl = new T.CylinderGeometry(wr, wr, 0.3, 12); spots.forEach(([x, z]) => parts.push(bake(cyl, mt(x, wr, z, 1, 1, 1, Math.PI / 2, 0), [0.03, 0.03, 0.03]))); }
  const body = merge(parts), hx = t.L / 2 - 0.1, box = new T.BoxGeometry(1, 1, 1);
  const hy = t.keke ? 0.78 : t.bus ? 0.8 : t.by + 0.1, hz = t.keke ? [0] : t.bus ? [0.7, -0.7] : [0.65, -0.65], hxx = t.keke ? 1.38 : hx + 0.04;
  const lights = merge(hz.map((z) => bake(box, mt(hxx, hy, z, 0.08, 0.16, t.keke ? 0.22 : 0.38), [1, 0.95, 0.75])));
  const tz = t.keke ? [0.55, -0.55] : hz, tx = t.keke ? -1.64 : -hx - 0.04, ty = t.keke ? 0.7 : hy;
  const tail = merge(tz.map((z) => bake(box, mt(tx, ty, z, 0.08, 0.16, 0.38), [1, 0.1, 0.08])));
  return { body, lights, tail };
}
let tailOff = null, tailOn = null, wheelGeoC = {}, wheelMat = null;
function wheelGeo(wr) {
  const k = wr.toFixed(2); if (wheelGeoC[k]) return wheelGeoC[k];
  const parts = [], cyl = new T.CylinderGeometry(wr, wr, 0.3, 14), rim = new T.CylinderGeometry(wr * 0.62, wr * 0.62, 0.32, 10), spoke = new T.BoxGeometry(wr * 1.1, 0.34, wr * 0.12);
  parts.push(bake(cyl, mt(0, 0, 0, 1, 1, 1, Math.PI / 2, 0), [0.025, 0.025, 0.025]), bake(rim, mt(0, 0, 0, 1, 1, 1, Math.PI / 2, 0), [0.5, 0.52, 0.55]));
  for (let i = 0; i < 3; i++) parts.push(bake(spoke, new T.Matrix4().makeRotationZ(0), [0.05, 0.05, 0.06]).applyMatrix4(new T.Matrix4().makeRotationZ(i * Math.PI / 3)));
  wheelGeoC[k] = merge(parts); return wheelGeoC[k];
}
function makeCar(color, type) {
  if (!carMat) { carMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.55 }); lightMat = new T.MeshBasicMaterial({ vertexColors: true }); lightMat.color.setScalar(1.6); tailOff = new T.MeshBasicMaterial({ vertexColors: true }); tailOff.color.setScalar(0.7); tailOn = new T.MeshBasicMaterial({ vertexColors: true }); tailOn.color.setScalar(2.6); wheelMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.35 }); }
  type = CAR_TYPES[type] ? type : 'sedan'; if (type === 'bus') color = 0xf2c200; const t = CAR_TYPES[type]; const k = color + type;
  if (!carGeo[k]) { carGeo[k] = carParts(color, type); carGeo[k].bodyNear = carParts(color, type, true).body; }
  const G = carGeo[k], g = new T.Group(), b = new T.Mesh(G.body, carMat), l = new T.Mesh(G.lights, lightMat), tl = new T.Mesh(G.tail, tailOff);
  b.castShadow = true; b.receiveShadow = true; g.add(b, l, tl);
  // separate wheels that turn and spin; only switched on when the car is near (see extras38)
  const wr = t.wr || 0.38, wg = new T.Group(); wg.visible = false;
  const wheels = wheelSpots(t).map(([x, z], i) => { const steer = new T.Group(); steer.position.set(x, wr, z); const spin = new T.Mesh(wheelGeo(wr), wheelMat); spin.castShadow = false; steer.add(spin); wg.add(steer); return { steer, spin, front: t.keke ? i === 0 : i < 2, x, z }; });
  g.add(wg);
  g.userData.size = { l: t.L, w: 1.9 }; g.userData.type = type; g.userData.car = { body: b, tail: tl, wg, wheels, far: G.body, near: G.bodyNear, wr, nearOn: false };
  return g;
}

/* ---------- the build */
function build(scene) {
  const out = { boxes: [], circles: [], doors: [], lampPos: [], parked: [], areas: AREAS, ROADS_X, ROADS_Z, BOUNDS, GY, PITCH, areaOf, makeCar, CAR_KINDS };
  const bat = new Batch(), root = new T.Group(); scene.add(root); out.root = root;
  // ground, roads, sidewalks
  const grass = new T.MeshStandardMaterial({ map: GFX.grassTex(), roughness: 1 }); grass.map.repeat.set(140, 140);
  const ground = new T.Mesh(new T.PlaneGeometry(1800, 1100), grass); ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, 292 - 550); ground.receiveShadow = true; root.add(ground);
  ROADS_Z.forEach((z) => { const m = new T.Mesh(new T.PlaneGeometry(600, 14), new T.MeshStandardMaterial({ map: GFX.roadTex(false, 600), roughness: 0.92 })); m.rotation.x = -Math.PI / 2; m.position.set(0, 0.02, z); m.receiveShadow = true; root.add(m); });
  ROADS_X.forEach((x) => { const zl = BOUNDS.z1 - BOUNDS.z0 + 28, m = new T.Mesh(new T.PlaneGeometry(14, zl), new T.MeshStandardMaterial({ map: GFX.roadTex(true, zl), roughness: 0.92 })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.025, (BOUNDS.z1 + BOUNDS.z0) / 2); m.receiveShadow = true; root.add(m); });
  const conc = new T.MeshStandardMaterial({ map: GFX.concreteTex(), roughness: 0.95 }), sand = new T.MeshStandardMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#e6d19a'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 1100; i++) { g.fillStyle = Math.random() < 0.5 ? '#d8c086' : '#f2e2b4'; g.fillRect(Math.random() * 128, Math.random() * 128, 2, 2); } g.lineWidth = 1.2; for (let k = 0; k < 16; k++) { g.strokeStyle = k % 2 ? 'rgba(160,125,70,.22)' : 'rgba(255,245,210,.3)'; const y0 = Math.random() * 128, a = 3 + Math.random() * 4; g.beginPath(); for (let x = 0; x <= 128; x += 8) g.lineTo(x, y0 + Math.sin(x / 128 * 6.28 * 2 + k) * a); g.stroke(); } for (let i = 0; i < 14; i++) { g.fillStyle = Math.random() < 0.5 ? '#f6efe0' : '#b79a6a'; g.fillRect(Math.random() * 128, Math.random() * 128, 3, 2); } const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(10, 10); t.encoding = T.sRGBEncoding; return t; })(), roughness: 1 }), asphalt = new T.MeshStandardMaterial({ color: lin(0x2a2c31), roughness: 0.95 }), fieldM = new T.MeshStandardMaterial({ color: lin(0x3f9a45), roughness: 1 });
  conc.map.repeat.set(10, 10);
  const slab = (mat, bx, bz, w = BLOCK, d = BLOCK, y = GY) => { const m = new T.Mesh(new T.PlaneGeometry(w, d), mat); m.rotation.x = -Math.PI / 2; m.position.set(bx, y, bz); m.receiveShadow = true; root.add(m); return m; };
  // facade materials (shared) and plain materials
  const F = { office: GFX.facade(12, 'office', '#8da3b8'), office2: GFX.facade(12, 'office', '#b9a98f'), office3: GFX.facade(12, 'office', '#6f8aa8'), res: GFX.facade(12, 'res', '#e9d8b4'), res2: GFX.facade(12, 'res', '#d9b8a0'), res3: GFX.facade(12, 'res', '#c9d6c0'), shop: GFX.facade(12, 'res', '#f0c27b') };
  const topM = S(0x575b63, 0.9), roofRed = S(0xa5483a, 0.85), white = S(0xf1efe6, 0.8), dark = S(0x24262b, 0.8), glassM = S(0x4a6f8f, 0.1, 0.6);
  const awn = [0xd9473a, 0x2f7fd0, 0x2f9a55, 0xe0b43c, 0xa24fd0].map((c) => S(c, 0.8));
  const signs = [];
  const sign = (text, w, h, bg, x, y, z, rotY) => { const m = ZW.sign(text, w, h, bg); m.position.set(x, y, z); m.rotation.y = rotY || 0; root.add(m); signs.push(m); return m; };
  const uvd = (w, h, d) => [[d / 12, h / 4], [d / 12, h / 4], [w / 12, d / 12], [w / 12, d / 12], [w / 12, h / 4], [w / 12, h / 4]];
  // a building: facade on four sides, flat roof, door on the south face (+z) unless face = -1
  function bldg(x, z, w, d, h, kind, o = {}) {
    const f = F[kind]; bat.box([f, f, topM, null, f, f], w, h, d, x, GY + h / 2, z, uvd(w, h, d)); bat.solid(S(0x777777, 0.9), w + 0.5, 0.35, d + 0.5, x, GY + h + 0.17, z); bat.solid(dark, w + 0.2, 0.9, d + 0.2, x, GY + 0.45, z);
    out.boxes.push({ x, z, hw: w / 2 + 0.2, hd: d / 2 + 0.2 });
    const face = o.face === -1 ? -1 : 1, fz = z + face * (d / 2);
    if (o.name) { const sw = Math.min(w - 1, 12); sign(o.name, sw, 1.6, o.col || '#12306b', x, GY + Math.min(h - 1.2, 6.2), fz + face * 0.1, face === -1 ? Math.PI : 0); }
    if (o.door !== false) { bat.solid(S(0x5a3b24, 0.6), 2.2, 2.8, 0.2, x, GY + 1.4, fz + face * 0.06); bat.solid(white, 2.7, 0.25, 0.9, x, GY + 3.1, fz + face * 0.45); if (o.id || o.name) out.doors.push({ id: o.id || o.name, name: o.name || o.id, x, z: fz + face * 2.4, face, area: o.area }); }
    return { x, z, w, d, h };
  }
  out.bldg = bldg;
  const treeList = [], palmList = [];
  const tree = (x, z) => { treeList.push([x, z]); out.circles.push({ x, z, r: 0.5 }); };
  const palm = (x, z) => { palmList.push([x, z]); out.circles.push({ x, z, r: 0.4 }); };
  const lamp = (x, z) => out.lampPos.push([x, z]);
  const specials = { '-4,-3': 'home', '-4,-1': 'friend', '0,-2': 'bank', '-2,-2': 'school', '3,-3': 'hospital', '1,2': 'supermarket', '3,1': 'party', '2,-1': 'hotel', '-1,1': 'police', '-2,0': 'market', '0,4': 'beachbar', '0,0': 'park' };
  for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) {
    const x = bc(i), z = bc(j), ar = areaOf(i, j), sp = specials[i + ',' + j], beach = j === 4;
    if (j === 4) { slab(sand, x, z + 0, BLOCK + 14, BLOCK + 14); }
    else if (sp === 'supermarket') { slab(conc, x, z); slab(asphalt, x, z - 10, 46, 22, GY + 0.01); }
    else if (sp === 'park') slab(conc, x, z); else slab(conc, x, z);
    // trees and lamps along the four sidewalks
    if (!beach) for (let t = -20; t <= 20; t += 20) { [[t, -23.3], [t, 23.3], [-23.3, t], [23.3, t]].forEach(([a, b]) => { if (Math.random() < 0.6 && sp !== 'park') tree(x + a + rnd(-3, 3), z + b); }); }
    [[-12, -24.3], [12, -24.3], [-12, 24.3], [12, 24.3], [-24.3, -12], [-24.3, 12], [24.3, -12], [24.3, 12]].forEach(([a, b]) => lamp(x + a, z + b));
    const lot = (dx, dz) => [x + dx, z + dz];
    if (sp === 'park') { const p = slab(fieldM, x, z, 46, 46, GY + 0.01); const rim = new T.Mesh(new T.CylinderGeometry(7, 7.3, 0.6, 36), S(0x8d8b84, 0.9)); rim.position.set(x, 0.3, z); rim.castShadow = true; root.add(rim); const wa = new T.Mesh(new T.CircleGeometry(6.4, 36), new T.MeshStandardMaterial({ color: lin(0x3f9fd0), roughness: 0.06, metalness: 0.5 })); wa.rotation.x = -Math.PI / 2; wa.position.set(x, 0.62, z); root.add(wa); const fo = new T.Mesh(new T.CylinderGeometry(0.5, 0.8, 2.8, 12), S(0xb5b3ab, 0.8)); fo.position.set(x, 1.6, z); root.add(fo); out.circles.push({ x, z, r: 7.3 });
      for (let k = 0; k < 16; k++) { const a = k / 16 * 6.28, r = rnd(11, 20); tree(x + Math.cos(a) * r, z + Math.sin(a) * r); } for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28; const b = new T.Mesh(new T.BoxGeometry(2, 0.5, 0.6), S(0x8a5a30, 0.7)); b.position.set(x + Math.cos(a) * 10, 0.4, z + Math.sin(a) * 10); b.rotation.y = -a + Math.PI / 2; root.add(b); }
      continue; }
    if (sp === 'home') { [[-13, -13, 'res'], [13, -13, 'res3'], [13, 13, 'res2']].forEach(([a, b, k]) => bldg(x + a, z + b, 14, 12, rnd(7.5, 9), k, { door: false })); const h = bldg(x - 13, z + 13, 14, 12, 8.5, 'res', { name: 'YOUR HOME', id: 'home', col: '#6a3a2c', area: 'home' }); out.homeDoor = out.doors[out.doors.length - 1]; for (let k = 0; k < 4; k++) tree(x + rnd(-20, 20), z + rnd(-2, 2)); continue; }
    if (sp === 'friend') { [[-13, -13, 'res2'], [13, -13, 'res'], [-13, 13, 'res3']].forEach(([a, b, k]) => bldg(x + a, z + b, 14, 12, rnd(7.5, 9), k, { door: false })); bldg(x + 13, z + 13, 14, 12, 9, 'res2', { name: "CHIDI'S HOUSE", id: 'friend', col: '#2f5a8a', area: 'home' }); continue; }
    if (sp === 'bank') { bldg(x, z - 2, 30, 24, 24, 'office2', { name: 'ZURI CENTRAL BANK', id: 'bank', col: '#0e3b2e', area: 'bank', face: 1 }); bldg(x - 18, z - 14, 10, 10, 14, 'office3', { door: false }); bldg(x + 18, z - 14, 10, 10, 16, 'office', { door: false }); bat.solid(S(0xe8c15a, 0.3, 0.8), 6, 0.4, 0.4, x, GY + 8, z + 10.4); continue; }
    if (sp === 'school') { bldg(x, z - 6, 36, 14, 11, 'res', { name: 'ZURI ACADEMY', id: 'school', col: '#a8742a', area: 'school' }); const fld = slab(fieldM, x, z + 14, 34, 16, GY + 0.01); const ln = new T.Mesh(new T.PlaneGeometry(30, 12), new T.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.35 })); ln.rotation.x = -Math.PI / 2; ln.position.set(x, GY + 0.03, z + 14); root.add(ln); bat.solid(white, 0.3, 3, 0.3, x - 17, GY + 1.5, z + 6); bat.solid(white, 0.3, 3, 0.3, x + 17, GY + 1.5, z + 22); continue; }
    if (sp === 'hospital') { bldg(x, z - 2, 32, 24, 28, 'office', { name: 'ZURI GENERAL HOSPITAL', id: 'hospital', col: '#b3262e', area: 'hospital' }); const cm = new T.MeshStandardMaterial({ color: lin(0xd62d2d), emissive: lin(0xff3030), emissiveIntensity: 1.2 }), a = new T.Mesh(new T.BoxGeometry(1.2, 4.5, 0.4), cm), b2 = new T.Mesh(new T.BoxGeometry(4.5, 1.2, 0.4), cm); a.position.set(x, 24, z + 10.3); b2.position.copy(a.position); root.add(a, b2); bldg(x - 19, z + 16, 10, 8, 8, 'office3', { door: false }); continue; }
    if (sp === 'supermarket') { bldg(x, z + 14, 36, 18, 9, 'shop', { name: 'GRACE SUPERMARKET', id: 'market', col: '#b3262e', area: 'supermarket', face: -1 }); for (let k = -3; k <= 3; k++) bat.solid(white, 0.12, 0.02, 4.5, x + k * 5.5, GY + 0.04, z - 10); for (let k = 0; k < 9; k++) { const c = makeCar(pick([0xd8342b, 0x2f6fd8, 0xe2e2e2, 0x2a2f38, 0xf2b630])); c.position.set(x - 20 + k * 5, GY, z - 10 + (k % 2 ? 0 : 0)); c.rotation.y = Math.PI / 2; root.add(c); out.boxes.push({ x: c.position.x, z: c.position.z, hw: 1.2, hd: 2.3 }); } continue; }
    if (sp === 'hotel') { bldg(x, z - 2, 32, 26, 74, 'office', { name: 'ZURI GRAND HOTEL', id: 'hotel', col: '#6a1b9a', area: 'hotel' }); bat.solid(S(0xf4d9a0, 0.4, 0, { emissive: lin(0xffd9a0), emissiveIntensity: 0.5 }), 20, 0.5, 5, x, GY + 4.2, z + 14); for (let k = -3; k <= 3; k += 2) palm(x + k * 4.5, z + 20); continue; }
    if (sp === 'party') { bldg(x, z - 2, 32, 24, 46, 'office3', { name: 'PARTY HOTEL', id: 'party', col: '#1a0b2e', area: 'party' }); ['#ff2fa8', '#27e1ff', '#ffe347'].forEach((c, k) => { const n = new T.Mesh(new T.BoxGeometry(30, 0.35, 0.35), new T.MeshBasicMaterial({ color: new T.Color(...[1, 1, 1]).setStyle(c).multiplyScalar(2.4) })); n.position.set(x, 12 + k * 1.5, z + 10.5); root.add(n); }); bldg(x - 22, z + 16, 10, 9, 8, 'res2', { name: 'LOUNGE', col: '#5a1a5a', area: 'party', id: 'lounge' }); continue; }
    if (sp === 'police') { bldg(x, z - 2, 30, 22, 13, 'office2', { name: 'ZURI POLICE', id: 'police', col: '#1f3d7a', area: 'downtown' }); const lm = new T.MeshBasicMaterial({ color: new T.Color(0.2, 0.5, 1).multiplyScalar(2.2) }), bar = new T.Mesh(new T.BoxGeometry(5, 0.5, 0.5), lm); bar.position.set(x, 10, z + 9.4); root.add(bar); continue; }
    if (sp === 'market') { const lots = [[-13, -13], [13, -13], [-13, 13], [13, 13]]; lots.forEach(([a, b], k) => { bldg(x + a, z + b, 16, 14, rnd(6, 9), 'shop', { name: ['MAMA PUT', 'TEXTILES', 'FRESH FOOD', 'ELECTRONICS'][k], id: 'shop' + k, col: pick(['#7a2b2b', '#1f5a3a', '#5a3b8a']), area: 'market', face: b > 0 ? -1 : 1 }); }); for (let k = -2; k <= 2; k++) { const aw = pick(awn); bat.solid(aw, 3.4, 0.15, 3.4, x + k * 8, GY + 2.6, z); bat.solid(white, 0.1, 2.6, 0.1, x + k * 8 - 1.5, GY + 1.3, z - 1.5); bat.solid(white, 0.1, 2.6, 0.1, x + k * 8 + 1.5, GY + 1.3, z + 1.5); bat.solid(S(0x9b6b3a, 0.9), 3, 0.8, 1.2, x + k * 8, GY + 0.4, z); out.boxes.push({ x: x + k * 8, z, hw: 1.7, hd: 1.7 }); } continue; }
    if (sp === 'beachbar') { bldg(x, z - 14, 20, 10, 5.5, 'shop', { name: 'ZURI BEACH BAR', id: 'beachbar', col: '#0e7a8a', area: 'beach', face: 1 }); }
    if (beach) { if (sp !== 'beachbar') { if (Math.random() < 0.5) bldg(x + rnd(-8, 8), z - 16, 14, 9, 5, 'shop', { name: pick(['SURF SHOP', 'ICE CREAM', 'BEACH HUT']), id: 'hut' + i, col: '#0e7a8a', area: 'beach' }); } for (let k = 0; k < 9; k++) palm(x + rnd(-24, 24), z + rnd(-4, 26)); for (let k = 0; k < 4; k++) { const u = pick(awn); bat.solid(u, 2.6, 0.1, 2.6, x + rnd(-20, 20), GY + 2.2, z + rnd(8, 24)); } continue; }
    // ordinary blocks, styled by area
    const A = ar.id, dist = Math.hypot(i, j), lots = [[-13, -13], [13, -13], [-13, 13], [13, 13]];
    lots.forEach(([a, b], k) => {
      let h, kind, name = null, w = rnd(15, 20), d = rnd(14, 18);
      if (A === 'downtown') { h = rnd(30, 78) * (1 - dist * 0.08); kind = pick(['office', 'office2', 'office3']); if (k % 2 === 0) name = pick(['ZURI TOWER', 'TECH HUB', 'FASHION', 'ZURI CAFE', 'BOOKS', 'PHARMACY']); }
      else if (A === 'home') { h = rnd(7, 9.5); kind = pick(['res', 'res2', 'res3']); w = 14; d = 12; }
      else if (A === 'hotel' || A === 'party') { h = rnd(18, 40); kind = pick(['office', 'office3']); if (k === 0) name = pick(['SKY LOUNGE', 'ZURI SPA', 'GRAND CAFE']); }
      else if (A === 'hospital') { h = rnd(12, 18); kind = pick(['office', 'office3']); if (k === 1) name = pick(['CLINIC', 'PHARMACY']); }
      else if (A === 'bank') { h = rnd(16, 30); kind = pick(['office2', 'office']); if (k === 2) name = pick(['TRUST FINANCE', 'ZURI INSURANCE']); }
      else if (A === 'school') { h = rnd(8, 11); kind = pick(['res', 'res3']); }
      else if (A === 'supermarket') { h = rnd(8, 14); kind = pick(['shop', 'res2']); if (k === 3) name = 'MINI MART'; }
      else { h = rnd(10, 18); kind = pick(['office', 'res2', 'shop']); }
      bldg(x + a, z + b, w, d, h, kind, { name, col: pick(['#12306b', '#7a2b2b', '#1f5a3a', '#5a3b8a']), area: A, id: name ? 'n' + i + j + k : undefined, face: b > 0 && Math.random() < 0.4 ? -1 : 1 });
    });
  }
  bat.build(scene);
  // instanced trees, palms, lamps
  const trunkG = new T.CylinderGeometry(0.2, 0.32, 2.4, 7), canG = new T.IcosahedronGeometry(1.5, 1), trunkM = S(0x5e4129, 0.95), canM = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
  const trunks = new T.InstancedMesh(trunkG, trunkM, treeList.length), cans = new T.InstancedMesh(canG, canM, treeList.length * 3), m4 = new T.Matrix4(), col = new T.Color(), greens = [0x3b8f45, 0x4a9d4f, 0x2f7f3f, 0x57a84a];
  treeList.forEach(([x, z], i) => { const s = rnd(0.9, 1.4); m4.compose(new T.Vector3(x, 1.2 * s, z), new T.Quaternion(), new T.Vector3(s, s, s)); trunks.setMatrixAt(i, m4); for (let k = 0; k < 3; k++) { const o = [[0, 3.6, 0, 1.2], [0.8, 3.1, 0.4, 0.85], [-0.7, 3.3, -0.4, 0.9]][k]; m4.compose(new T.Vector3(x + o[0] * s, o[1] * s, z + o[2] * s), new T.Quaternion(), new T.Vector3(o[3] * s, o[3] * s * 0.9, o[3] * s)); cans.setMatrixAt(i * 3 + k, m4); col.setHex(pick(greens)).convertSRGBToLinear(); cans.setColorAt(i * 3 + k, col); } });
  trunks.castShadow = cans.castShadow = true; trunks.receiveShadow = cans.receiveShadow = true; root.add(trunks, cans);
  const pTr = new T.InstancedMesh(new T.CylinderGeometry(0.16, 0.26, 6.5, 7), S(0x8a6a44, 0.95), Math.max(1, palmList.length)), leafG = new T.SphereGeometry(1, 8, 4), pLf = new T.InstancedMesh(leafG, S(0x2f8f3f, 0.85), Math.max(1, palmList.length * 6)), q = new T.Quaternion(), e = new T.Euler();
  palmList.forEach(([x, z], i) => { m4.compose(new T.Vector3(x, 3.25, z), new T.Quaternion(), new T.Vector3(1, 1, 1)); pTr.setMatrixAt(i, m4); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28; e.set(0, -a, 0.35); q.setFromEuler(e); m4.compose(new T.Vector3(x + Math.cos(a) * 1.5, 6.6, z + Math.sin(a) * 1.5), q, new T.Vector3(2.4, 0.12, 0.55)); pLf.setMatrixAt(i * 6 + k, m4); } });
  pTr.castShadow = pLf.castShadow = true; root.add(pTr, pLf); if (!palmList.length) { pTr.visible = pLf.visible = false; }
  const poleG = new T.CylinderGeometry(0.07, 0.1, 5.4, 7), headG = new T.SphereGeometry(0.28, 10, 8), lampHeadMat = new T.MeshStandardMaterial({ color: lin(0xfff2cf), emissive: lin(0xffd58a), emissiveIntensity: 0.1 });
  const poles = new T.InstancedMesh(poleG, S(0x30343c, 0.5, 0.7), out.lampPos.length), heads = new T.InstancedMesh(headG, lampHeadMat, out.lampPos.length); out.lampPos.forEach(([x, z], i) => { m4.makeTranslation(x, 2.7, z); poles.setMatrixAt(i, m4); m4.makeTranslation(x, 5.5, z); heads.setMatrixAt(i, m4); }); poles.castShadow = true; root.add(poles, heads); out.lampHeadMat = lampHeadMat;
  // sea
  const sc = document.createElement('canvas'); sc.width = sc.height = 128; const g = sc.getContext('2d'); g.fillStyle = '#1b7f9a'; g.fillRect(0, 0, 128, 128); { const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#2a95ad'); gr.addColorStop(1, '#14708c'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); } for (let k = 0; k < 200; k++) { g.strokeStyle = Math.random() < 0.35 ? 'rgba(255,255,255,.26)' : Math.random() < 0.5 ? 'rgba(180,235,245,.14)' : 'rgba(0,60,90,.22)'; g.lineWidth = 1.4; const a = Math.random() * 128, b = Math.random() * 128; g.beginPath(); g.moveTo(a, b); g.lineTo(a + 14 + Math.random() * 12, b + Math.random() * 3); g.stroke(); }
  const seaTex = new T.CanvasTexture(sc); seaTex.wrapS = seaTex.wrapT = T.RepeatWrapping; seaTex.repeat.set(60, 20); seaTex.encoding = T.sRGBEncoding;
  const sea = new T.Mesh(new T.PlaneGeometry(1800, 700), new T.MeshStandardMaterial({ map: seaTex, roughness: 0.12, metalness: 0.35 })); sea.rotation.x = -Math.PI / 2; sea.position.set(0, -0.08, 292 + 350); root.add(sea);
  const foam = new T.Mesh(new T.PlaneGeometry(1500, 3), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 })); foam.rotation.x = -Math.PI / 2; foam.position.set(0, 0.04, 292.5); root.add(foam);
  // lamp light pool (4 real lights that hop to the nearest street lamps at night)
  const pool = []; for (let k = 0; k < 4; k++) { const l = new T.PointLight(lin(0xffc476), 0, 26, 1.5); root.add(l); pool.push(l); }
  // Ultra: ten real lamp lights instead of four (added and removed when the level changes)
  const syncLamps = () => { const u = !!(window.__zuriQ && window.__zuriQ.level === 3); while (u && pool.length < 10) { const l = new T.PointLight(lin(0xffc476), 0, 30, 1.5); root.add(l); pool.push(l); } while (!u && pool.length > 4) { const l = pool.pop(); root.remove(l); } }; addEventListener('zuriquality', syncLamps); syncLamps();
  out.update = (dt, hour, p) => {
    const el = Math.sin(((hour - 6) / 12) * Math.PI), night = T.MathUtils.clamp((0.1 - el) * 6, 0, 1);
    carMat && (lightMat.color.setScalar(1.2 + night * 3)); seaTex.offset.x += dt * 0.004; seaTex.offset.y += dt * 0.002;
    const near = []; for (const [x, z] of out.lampPos) { const d = (x - p.x) ** 2 + (z - p.z) ** 2; if (d < 4900) near.push([d, x, z]); } near.sort((a, b) => a[0] - b[0]);
    pool.forEach((l, k) => { const n = near[k]; if (n) { l.position.set(n[1], 5.2, n[2]); l.intensity = (pool.length > 4 ? 3.0 : 2.6) * night; } else l.intensity = 0; });
  };
  out.signs = signs;
  return out;
}
return { build, makeCar, PITCH, GY, ROADS_X, ROADS_Z, AREAS, areaOf, BOUNDS, BLOCK };
})();
