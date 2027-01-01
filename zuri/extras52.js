// ZURI CITY extras 52: clothes (new items, wardrobe, police memory).  Tops are as before (extras43).
// New: trousers (leather, Ankara, joggers), skirts, shoes / boots / slippers, caps, glasses, watches, chains, bags.
// Bought in Zuri Fashion (new "Style" tab). Each of Jason and Lucia wears their own things. Phone > Looks: save 3 outfits (Normal, Mission, Party).
// LAPTOP: jeans / leather / Ankara cloth texture on the real bodies, cloth creases when crouching or driving, rain makes cloth dark and wet.
// PHONE: items are simple shapes with a tiny texture; no creases, no wet shader.
// POLICE: police only remember your clothes after a serious crime (when "wanted" starts). Change clothes out of sight and they lose you faster.
(() => {
'use strict';
const T = THREE, { S, P, hyp, clamp } = Z;
const DESK = () => !!window.ZURI_DESKTOP, LITE = () => !!window.ZURI_LITE && !window.ZURI_MID;
const fm = (n) => '$' + Math.round(n).toLocaleString();
const me = () => (S.name === 'Lucia' ? 'Lucia' : 'Jason');
const E43 = () => window.__extras43;
const lin = (h) => new T.Color(h).convertSRGBToLinear();

/* ---------------- catalogue: [id, name, price, colour, style, fabric] ---------------- */
const SLOTS = [['shoes', 'Shoes'], ['skirt', 'Skirts'], ['cap', 'Caps'], ['glasses', 'Glasses'], ['watch', 'Watches'], ['chain', 'Chains'], ['bag', 'Bags']];
const CAT = {
  shoes: [['sn1', 'White sneakers', 35, 0xf2f2f2, 'sneaker'], ['sn2', 'Black sneakers', 45, 0x1a1a1a, 'sneaker'], ['sn3', 'Red sneakers', 60, 0xc8302b, 'sneaker'], ['bt1', 'Brown boots', 120, 0x5a3a22, 'boot'], ['bt2', 'Black boots', 150, 0x141414, 'boot'], ['sl1', 'Blue slippers', 15, 0x2f6fd8, 'slipper'], ['sl2', 'Green slippers', 15, 0x2f9a55, 'slipper']],
  skirt: [['sk1', 'Denim mini skirt', 55, 0x3a5f9f, 'mini', 'denim'], ['sk2', 'Ankara midi skirt', 110, 0xd8842b, 'midi', 'ankara'], ['sk3', 'Leather mini skirt', 220, 0x161616, 'mini', 'leather'], ['sk4', 'Pleated skirt', 90, 0x7a2ab0, 'pleat', '']],
  cap: [['cp1', 'Black cap', 20, 0x1a1a1a, 'cap'], ['cp2', 'Red cap', 20, 0xc8302b, 'cap'], ['cp3', 'White cap', 20, 0xf2f2f2, 'cap'], ['cp4', 'Ankara fila cap', 70, 0xd8842b, 'fila', 'ankara']],
  glasses: [['gl1', 'Black shades', 40, 0x0c0c0c, 'shades'], ['gl2', 'Clear glasses', 60, 0x2a2a2a, 'clear'], ['gl3', 'Gold aviators', 180, 0xd4af37, 'avi']],
  watch: [['wt1', 'Rubber watch', 30, 0x222222, 'rubber'], ['wt2', 'Steel watch', 150, 0xc8ccd2, 'steel'], ['wt3', 'Gold watch', 600, 0xd4af37, 'gold']],
  chain: [['ch1', 'Silver chain', 80, 0xd0d4da, 'thin'], ['ch2', 'Gold chain', 350, 0xd4af37, 'thick'], ['ch3', 'Gold chain + pendant', 900, 0xd4af37, 'pend']],
  bag: [['bg1', 'Backpack', 45, 0x2b3a5c, 'pack'], ['bg2', 'Side bag', 60, 0x5a3a22, 'side'], ['bg3', 'Leather handbag', 160, 0x8a1f1f, 'hand']],
};
const item = (slot, id) => (Array.isArray(id) ? id : (CAT[slot] || []).find((c) => c[0] === id));
// extra trousers go into the existing Zuri Fashion list (extras43)
try { const CL = E43() && E43().CLOTHES; if (CL && !CL.some((c) => c[0] === 'b7')) CL.push(['b7', 'bottom', 'Black leather trousers', 320, 0x111111, 'Boutique'], ['b8', 'bottom', 'Ankara trousers', 130, 0xd8842b, 'Boutique'], ['b9', 'bottom', 'Joggers', 35, 0x555a66, 'Budget']); } catch { /* none */ }

/* ---------------- saved state ---------------- */
const KEY = 'zuri_wear52';
let save = {}; try { save = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { save = {}; }
const rec0 = (n) => (save[n] = save[n] || { cur: {}, out: {} });
rec0('Jason'); rec0('Lucia'); save.own = save.own || [];
const flush = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* none */ } };
const worn = (n) => { const e = E43(); return (e && e.eco.worn[n]) || {}; };

/* ---------------- procedural cloth textures ---------------- */
const texC = {};
function cv(sz) { const c = document.createElement('canvas'); c.width = c.height = sz; return [c, c.getContext('2d')]; }
function fabric(kind, sz) {
  const k = kind + sz; if (texC[k]) return texC[k]; const [c, g] = cv(sz); let rr = 7;
  const rnd = () => { rr = (rr * 16807) % 2147483647; return rr / 2147483647; };
  if (kind === 'denim') { g.fillStyle = '#c4cde0'; g.fillRect(0, 0, sz, sz); g.strokeStyle = 'rgba(70,90,130,.35)'; g.lineWidth = Math.max(1, sz / 64); for (let i = -sz; i < sz * 2; i += Math.max(3, sz / 32)) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + sz, sz); g.stroke(); } for (let i = 0; i < sz * 2; i++) { g.fillStyle = 'rgba(255,255,255,' + rnd() * 0.18 + ')'; g.fillRect(rnd() * sz, rnd() * sz, 1, 1); } }
  else if (kind === 'leather') { g.fillStyle = '#a8a8a8'; g.fillRect(0, 0, sz, sz); for (let i = 0; i < sz * 3; i++) { g.fillStyle = 'rgba(0,0,0,' + (0.08 + rnd() * 0.2) + ')'; const r = 0.5 + rnd() * 1.6; g.beginPath(); g.arc(rnd() * sz, rnd() * sz, r, 0, 7); g.fill(); } g.strokeStyle = 'rgba(0,0,0,.18)'; for (let i = 0; i < sz / 5; i++) { g.beginPath(); const x = rnd() * sz, y = rnd() * sz; g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 12, y + (rnd() - 0.5) * 12); g.stroke(); } }
  else { g.fillStyle = '#f4e9cf'; g.fillRect(0, 0, sz, sz); const n = sz / 4; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const cx = x * n + n / 2 + (y % 2) * n / 2, cy = y * n + n / 2; g.fillStyle = '#8a7a5a'; g.beginPath(); g.arc(cx, cy, n * 0.34, 0, 7); g.fill(); g.fillStyle = '#f4e9cf'; g.beginPath(); g.arc(cx, cy, n * 0.22, 0, 7); g.fill(); g.fillStyle = '#5b4a3a'; g.beginPath(); g.arc(cx, cy, n * 0.1, 0, 7); g.fill(); g.strokeStyle = '#a89878'; g.lineWidth = Math.max(1, sz / 90); g.strokeRect(x * n + 1, y * n + 1, n - 2, n - 2); } }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return (texC[k] = t);
}
function creases() {
  if (texC.crease) return texC.crease; const [c, g] = cv(256); g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256); let rr = 11; const rnd = () => { rr = (rr * 16807) % 2147483647; return rr / 2147483647; };
  for (let i = 0; i < 70; i++) { const x = rnd() * 256, y = rnd() * 256, l = 30 + rnd() * 70, a = -0.5 + rnd() * 1.0; const gr = g.createLinearGradient(x, y - 4, x, y + 4); gr.addColorStop(0, '#000'); gr.addColorStop(0.5, '#fff'); gr.addColorStop(1, '#000'); g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = gr; g.fillRect(0, -3, l, 6); g.restore(); }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(2, 2); return (texC.crease = t);
}

/* ---------------- item shapes. Body items: metres, +x = character's left, +y up, +z forward. Head items: anime-head space (face = -z). ---------------- */
const MAT = (hex, o = {}) => (LITE() ? new T.MeshLambertMaterial({ color: hex, side: o.side || T.FrontSide, map: o.map || null, transparent: !!o.opacity, opacity: o.opacity == null ? 1 : o.opacity }) : new T.MeshStandardMaterial({ color: hex, roughness: o.r == null ? 0.6 : o.r, metalness: o.m || 0, side: o.side || T.FrontSide, map: o.map || null, transparent: !!o.opacity, opacity: o.opacity == null ? 1 : o.opacity }));
const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = false; m.frustumCulled = false; return m; };
const fabMap = (f) => (f ? fabric(f, DESK() && !LITE() ? 128 : 32) : null);
function capGroup(c) {
  const g = new T.Group(), m = MAT(c[3], { r: 0.8, side: T.DoubleSide, map: fabMap(c[5]) });
  if (c[4] === 'fila') { const d = mesh(new T.CylinderGeometry(0.098, 0.108, 0.105, 22, 1, false), m, 0, 0.145, 0.006); g.add(d); return g; }
  const dome = mesh(new T.SphereGeometry(1, 22, 12, 0, Math.PI * 2, 0, 1.62), m, 0, 0.108, 0.006); dome.scale.set(0.108, 0.098, 0.122); g.add(dome);
  const brim = mesh(new T.CylinderGeometry(0.15, 0.15, 0.005, 18, 1, false, Math.PI / 2, Math.PI), m, 0, 0.108, -0.03); brim.scale.x = 0.8; brim.rotation.x = -0.14; g.add(brim);
  g.add(mesh(new T.SphereGeometry(0.008, 8, 6), m, 0, 0.206, 0.006)); return g;
}
function glassesGroup(c) {
  const g = new T.Group(), st = c[4], fr = MAT(c[3], { r: 0.35, m: st === 'avi' ? 0.8 : 0.1 }), lens = MAT(st === 'clear' ? 0xbfe2ff : st === 'avi' ? 0x4a3a20 : 0x050505, { opacity: st === 'clear' ? 0.18 : st === 'avi' ? 0.6 : 0.9, r: 0.1 });
  const rad = st === 'shades' ? 0.0225 : 0.02, tube = st === 'shades' ? 0.0038 : 0.0022;
  for (const sx of [-1, 1]) {
    const ring = mesh(new T.TorusGeometry(rad, tube, 8, 22), fr, sx * 0.0335, 0.0525, -0.092); if (st === 'avi') ring.scale.y = 1.2; g.add(ring);
    const ln = mesh(new T.CircleGeometry(rad, 20), lens, sx * 0.0335, 0.0525, -0.0915); lens.side = T.DoubleSide; if (st === 'avi') ln.scale.y = 1.2; g.add(ln);
    g.add(mesh(new T.BoxGeometry(0.0026, 0.0032, 0.13), fr, sx * 0.0625, 0.056, -0.028));
  }
  g.add(mesh(new T.BoxGeometry(0.02, 0.003, 0.003), fr, 0, 0.057, -0.093)); return g;
}
function watchGroup(c) {
  const g = new T.Group(), st = c[4], band = MAT(st === 'rubber' ? 0x222222 : c[3], { m: st === 'rubber' ? 0 : 0.85, r: st === 'rubber' ? 0.8 : 0.3 });
  const ring = mesh(new T.CylinderGeometry(0.0295, 0.0295, 0.02, 20, 1, true), band); ring.rotation.z = Math.PI / 2; band.side = T.DoubleSide; g.add(ring);
  g.add(mesh(new T.CylinderGeometry(0.0215, 0.0215, 0.009, 18), MAT(st === 'rubber' ? 0x333333 : c[3], { m: 0.8, r: 0.3 }), 0, 0.03, 0));
  g.add(mesh(new T.CylinderGeometry(0.0175, 0.0175, 0.0095, 18), MAT(0x0a0f18, { r: 0.1 }), 0, 0.0305, 0)); return g;
}
function chainGroup(c) {
  const g = new T.Group(), st = c[4], mt = MAT(c[3], { m: 0.95, r: 0.22 }), pts = [];
  for (let i = 0; i < 36; i++) { const a = (i / 36) * Math.PI * 2, f = Math.pow(Math.max(0, Math.cos(a)), 2.2); pts.push(new T.Vector3(Math.sin(a) * 0.105, -0.035 - f * 0.17, Math.cos(a) * (Math.cos(a) > 0 ? 0.125 + f * 0.05 : 0.095))); }
  g.add(mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts, true), 72, st === 'thick' || st === 'pend' ? 0.0075 : 0.0048, 6, true), mt));
  if (st === 'pend') { const pd = mesh(new T.BoxGeometry(0.03, 0.04, 0.008), mt, 0, -0.225, 0.19); pd.rotation.z = 0.78; g.add(pd); g.add(mesh(new T.SphereGeometry(0.007, 8, 6), MAT(0xc8302b, { r: 0.2 }), 0, -0.225, 0.196)); } return g;
}
function bagGroup(c) {
  const g = new T.Group(), st = c[4], m = MAT(c[3], { r: st === 'hand' ? 0.35 : 0.85 }), strap = MAT(st === 'pack' ? 0x1b1b1b : 0x2a1a10, { r: 0.8, side: T.DoubleSide });
  if (st === 'pack') {
    g.add(mesh(new T.BoxGeometry(0.27, 0.34, 0.13), m, 0, -0.04, -0.155)); g.add(mesh(new T.BoxGeometry(0.2, 0.14, 0.04), m, 0, -0.1, -0.24));
    for (const sx of [-1, 1]) { g.add(mesh(new T.BoxGeometry(0.04, 0.012, 0.3), strap, sx * 0.1, 0.13, -0.02)); g.add(mesh(new T.BoxGeometry(0.04, 0.3, 0.012), strap, sx * 0.1, -0.03, 0.105)); }
  } else if (st === 'side') {
    g.add(mesh(new T.BoxGeometry(0.085, 0.16, 0.22), m, 0.26, -0.05, 0.0)); g.add(mesh(new T.BoxGeometry(0.09, 0.05, 0.225), MAT(0x2a1a10, { r: 0.7 }), 0.26, 0.04, 0.0));
    const L = 0.62, s = mesh(new T.BoxGeometry(L, 0.034, 0.008), strap, 0.055, 0.235, 0.105); s.rotation.z = Math.atan2(0.285, 0.31) * -1 + 0; s.rotation.z = -Math.atan2(0.3, 0.38); s.position.set(0.05, 0.19, 0.105); g.add(s);
    const sb = s.clone(); sb.position.z = -0.105; g.add(sb);
  } else {
    g.add(mesh(new T.BoxGeometry(0.2, 0.14, 0.08), m, 0.27, -0.14, 0.02)); const h = mesh(new T.TorusGeometry(0.05, 0.005, 6, 14, Math.PI), strap, 0.27, -0.07, 0.02); g.add(h);
  }
  return g;
}
function skirtGroup(c) {
  const g = new T.Group(), st = c[4], h = st === 'mini' ? 0.27 : 0.5, rb = st === 'mini' ? 0.235 : 0.27, geo = new T.CylinderGeometry(0.165, rb, h, 30, 6, true);
  if (st === 'pleat') { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.045 * Math.cos(a * 16); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } geo.computeVertexNormals(); }
  const mp = fabMap(c[5]); if (mp) { mp.repeat.set(4, 1); }
  const m = mesh(geo, MAT(c[3], { r: c[5] === 'leather' ? 0.35 : 0.85, side: T.DoubleSide, map: mp }), 0, -h / 2, 0); m.scale.z = 0.92; g.add(m);
  g.add(mesh(new T.TorusGeometry(0.166, 0.007, 6, 26), MAT(0x1a1a1a, { r: 0.6 }), 0, 0.004, 0).rotateX(Math.PI / 2)); return g;
}

/* ---------------- mounting on bones (pose-proof via bone inverse-bind matrices) ---------------- */
const KEYS = {
  hips: ['hips', 'Hips'], chest: ['chest', 'Spine2'], neck: ['neck', 'Neck'], lArm: ['leftLowerArm', 'LeftForeArm'], lHand: ['leftHand', 'LeftHand'],
  lLeg: ['leftLowerLeg', 'LeftLeg'], rLeg: ['rightLowerLeg', 'RightLeg'], lFoot: ['leftFoot', 'LeftFoot'], rFoot: ['rightFoot', 'RightFoot'], lToe: [null, 'LeftToeBase'], rToe: [null, 'RightToeBase'], lUp: ['leftUpperLeg', 'LeftUpLeg'], rUp: ['rightUpperLeg', 'RightUpLeg'], rHand: ['rightHand', 'RightHand'], rArm: ['rightLowerArm', 'RightForeArm'], rUpArm: ['rightUpperArm', 'RightArm'],
};
function makeRig(ent, real) {
  const u = ent.g.userData, root = real ? ent.__real && ent.__real.root : u.inner; if (!root) return null;
  let sk = null; root.traverse((o) => { if (o.isSkinnedMesh && o.skeleton && !sk) sk = o.skeleton; }); if (!sk) return null;
  const idx = real ? 1 : 0, cache = {};
  const bone = (k) => { if (k in cache) return cache[k]; const nm = KEYS[k][idx]; let b = null; if (nm) b = real ? root.getObjectByName(nm) : u.B[nm]; cache[k] = b && sk.bones.indexOf(b) >= 0 ? b : null; return cache[k]; };
  const inv = (b) => sk.boneInverses[sk.bones.indexOf(b)];
  const bind = (k) => { const b = bone(k); return b ? new T.Vector3().setFromMatrixPosition(inv(b).clone().invert()) : null; };
  const lu = bind('lUp'), ru = bind('rUp'); if (!lu || !ru) return null;
  const fwd = lu.x - ru.x >= 0 ? 1 : -1;
  return { real, root, bone, inv, bind, fwd, sk };
}
// put an item group on a bone. a = anchor in bind space (model units); q = extra rotation in bind space. Item is in metres, built facing +z.
const scaleOf = (rig, b) => { b.updateWorldMatrix(true, false); return new T.Vector3().setFromMatrixScale(b.matrixWorld.clone().multiply(rig.inv(b))).x || 1; };
function mount(rig, key, a, group, q) {
  const b = rig.bone(key); if (!b) return null;
  const ws = scaleOf(rig, b), U = 1 / ws;
  const base = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), rig.fwd < 0 ? Math.PI : 0); if (q) base.premultiply(q);
  const w = new T.Group(); w.matrixAutoUpdate = false; w.matrix.copy(rig.inv(b)).multiply(new T.Matrix4().compose(a, base, new T.Vector3(U, U, U))); w.add(group); w.userData.x52 = true; b.add(w); return w;
}
const off = (rig, v, dx, dy, dz, ws) => v.clone().add(new T.Vector3(dx * rig.fwd, dy, dz * rig.fwd).multiplyScalar(1 / ws));
const wsOf = (rig, k) => { const b = rig.bone(k); return b ? scaleOf(rig, b) : 1; };

/* ---------------- building a person's items ---------------- */
const ents = {}; // name -> { ent, sig, ws: [wrappers], heads: [groups], undo: [] }
const entOf = (name) => (window.__extras50 ? window.__extras50.entOf(name) : null);
const shoeMats = (ent, real) => {
  const out = []; if (real) { const r = ent.__real && ent.__real.root; if (r) r.traverse((o) => { if (o.isMesh && /shoe/i.test(o.name)) out.push(o); }); } else { const m = ent.g.userData.mats; (m && m.shoe || []).forEach((x) => out.push(x)); } return out;
};
function clearRec(rec) { for (const w of rec.ws) if (w.parent) w.parent.remove(w); for (const g of rec.heads) if (g.parent) g.parent.remove(g); rec.ws = []; rec.heads = []; rec.undo.forEach((f) => { try { f(); } catch { /* none */ } }); rec.undo = []; }
function build(name, ent, curArg) {
  const rec = ents[name] = ents[name] || { ws: [], heads: [], undo: [], sig: '' }; clearRec(rec); rec.ent = ent;
  const cur = curArg || rec0(name).cur, u = ent.g.userData; const NPCB = !!curArg;
  const rigs = [makeRig(ent, false), ent.__real ? makeRig(ent, true) : null].filter(Boolean);
  const X = new T.Vector3(1, 0, 0);
  // head: cap + glasses
  const hh = window.__extras50 && window.__extras50.headHolders ? window.__extras50.headHolders(ent) : [];
  const cp = cur.cap && item('cap', cur.cap), gl = cur.glasses && item('glasses', cur.glasses);
  for (const h of hh) { rec.heads.push(h); if (cp) h.add(capGroup(cp)); if (gl) h.add(glassesGroup(gl)); }
  for (const rg of rigs) {
    const ws = wsOf(rg, 'hips'), O = (v, dx, dy, dz) => off(rg, v, dx, dy, dz, ws), sd = rg.fwd;
    const add = (w) => { if (w) rec.ws.push(w); };
    const hips = rg.bind('hips'), neck = rg.bind('neck'), chest = rg.bind('chest');
    // skirt
    const sk = cur.skirt && item('skirt', cur.skirt); if (sk && hips) add(mount(rg, 'hips', O(hips, 0, 0.06, 0), skirtGroup(sk)));
    // chain
    const ch = cur.chain && item('chain', cur.chain); if (ch && neck && rg.bone('chest')) add(mount(rg, 'chest', O(neck, 0, 0.0, 0.0), chainGroup(ch)));
    // bag
    const bg = cur.bag && item('bag', cur.bag);
    if (bg) { if (bg[4] === 'pack' && chest) add(mount(rg, 'chest', O(chest, 0, 0.02, 0), bagGroup(bg))); else if (hips) add(mount(rg, 'hips', O(hips, 0, 0.0, 0), bagGroup(bg))); }
    // watch (left wrist)
    const wt = cur.watch && item('watch', cur.watch), la = rg.bind('lArm'), lh = rg.bind('lHand');
    if (wt && la && lh) { const d = lh.clone().sub(la).normalize(), q = new T.Quaternion().setFromUnitVectors(X, d); add(mount(rg, 'lArm', la.clone().lerp(lh, 0.82), watchGroup(wt), q.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), rg.fwd < 0 ? Math.PI : 0).invert()))); }
    // shoes
    const sh = cur.shoes && item('shoes', cur.shoes);
    const sm = shoeMats(ent, rg.real);
    if (sh) {
      if (rg.real) {
        sm.forEach((o) => { if (!o.userData.__x52m) { o.material = [].concat(o.material).map((m) => m.clone())[0]; o.userData.__x52m = o.material.color.clone(); } if (sh[4] === 'slipper') { o.visible = false; rec.undo.push(() => { o.visible = true; }); } else { o.material.color.copy(lin(sh[3])); rec.undo.push(() => { o.material.color.copy(o.userData.__x52m); }); } });
      } else {
        const skin = u.mats && u.mats.skin && u.mats.skin[0] ? u.mats.skin[0].color.clone() : null;
        sm.forEach((m) => { const was = m.color.clone(); if (sh[4] === 'slipper' && skin) m.color.copy(skin); else m.color.setRGB(Math.min(1.4, lin(sh[3]).r * 1.5), Math.min(1.4, lin(sh[3]).g * 1.5), Math.min(1.4, lin(sh[3]).b * 1.5)); rec.undo.push(() => { m.color.copy(was); }); });
      }
      for (const sdk of ['l', 'r']) {
        const ft = rg.bind(sdk + 'Foot'), tb = rg.bind(sdk + 'Toe'), lg = rg.bind(sdk + 'Leg'); if (!ft) continue;
        const gy = tb ? tb.y - 0.028 / ws : ft.y - 0.068 / ws; // ground-ish height in bind space
        if (sh[4] === 'slipper') {
          const g = new T.Group(), sole = MAT(0x2a2a2a, { r: 0.9 }), top = MAT(sh[3], { r: 0.8, side: T.DoubleSide });
          const so = mesh(new T.BoxGeometry(0.092, 0.016, 0.265), sole, 0, 0, 0.08); g.add(so); const st = mesh(new T.BoxGeometry(0.098, 0.012, 0.09), top, 0, 0.014, 0.1); g.add(st);
          const a = new T.Vector3(ft.x, gy, ft.z); add(mount(rg, sdk + 'Foot', a, g));
        } else if (sh[4] === 'boot' && lg) {
          const dir = lg.clone().sub(ft).normalize(), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir);
          const g = new T.Group(); g.add(mesh(new T.CylinderGeometry(0.045, 0.051, 0.2, 16), MAT(sh[3], { r: 0.55 }), 0, 0, 0)); g.add(mesh(new T.TorusGeometry(0.05, 0.005, 6, 16), MAT(0x1a1a1a, { r: 0.7 }), 0, 0.11, 0).rotateX(Math.PI / 2));
          // boot shaft is built upright in bind space, so use a bind-space rotation and no forward flip
          const w = mountRaw(rg, sdk + 'Leg', ft.clone().add(dir.clone().multiplyScalar(0.12 / ws)), g, q); add(w);
        }
      }
    }
  }
  rec.sig = sigOf(name, ent, curArg);
}
function mountRaw(rig, key, a, group, q) { const b = rig.bone(key); if (!b) return null; const U = 1 / scaleOf(rig, b); const w = new T.Group(); w.matrixAutoUpdate = false; w.matrix.copy(rig.inv(b)).multiply(new T.Matrix4().compose(a, q || new T.Quaternion(), new T.Vector3(U, U, U))); w.add(group); b.add(w); return w; }
const sigOf = (name, ent, cur) => JSON.stringify(cur || rec0(name).cur) + '|' + (ent.__real ? ent.__real.root.uuid : '') + '|' + ent.g.userData.inner.uuid + '|' + (LITE() ? 'l' : 'd');

/* ---------------- cloth: texture, creases, wet (real bodies only) ---------------- */
const fabOf = (nm) => (/leather/i.test(nm) ? 'leather' : /jeans|denim/i.test(nm) ? 'denim' : /ankara|agbada|fila/i.test(nm) ? 'ankara' : '');
const wetS = { v: 0 }, bend = new WeakMap();
function clothMats(ent) {
  const r = ent.__real && ent.__real.root; if (!r) return null; if (r.userData.__cm) return r.userData.__cm;
  const o = { top: [], bottom: [], look: [] }; r.traverse((m) => { if (!m.isMesh) return; [].concat(m.material).forEach((mt) => { const n = (mt.name || '').toLowerCase(); if (/outfit_top/.test(n)) o.top.push(mt); else if (/outfit_bottom/.test(n)) o.bottom.push(mt); else if (/avaturn_look/.test(n)) o.look.push(mt); }); });
  return (r.userData.__cm = o);
}
function clothFrame(name, ent, dt) {
  if (LITE()) return; const cm = clothMats(ent); if (!cm) return;
  const w = worn(name), E = E43(); const tIt = w.top && E && E.CLOTHES.find((c) => c[0] === w.top), bIt = w.bottom && E && E.CLOTHES.find((c) => c[0] === w.bottom);
  const skirt = rec0(name).cur.skirt && item('skirt', rec0(name).cur.skirt);
  const ft = tIt ? fabOf(tIt[2]) : '', fb = bIt ? fabOf(bIt[2]) : '';
  const u = ent.g.userData, wantB = u.pose === 'crouch' || u.pose === 'sit' || S.inCar === ent || (ent === P.a && S.inCar) ? 1 : 0; let bd = bend.get(ent) || 0; bd += (wantB - bd) * Math.min(1, dt * 5); bend.set(ent, bd);
  const apply = (arr, fab, hex, lookMix) => arr.forEach((m) => {
    const ud = m.userData; if (!ud.__b52) { ud.__b52 = { c: m.color.clone(), r: m.roughness, last: m.color.clone() }; m.bumpMap = creases(); m.bumpScale = 0; m.needsUpdate = true; }
    if (!m.color.equals(ud.__b52.last)) { ud.__b52.c.copy(m.color); }
    if (hex != null && ud.__it !== hex) { ud.__it = hex; ud.__b52.c.set(hex); if (lookMix) ud.__b52.c.lerp(new T.Color(1, 1, 1), 0.55); }
    const wantMap = fab ? fabric(fab, DESK() ? 256 : 64) : null; if ((m.map || null) !== wantMap && (ud.__f52 !== fab)) { m.map = wantMap; ud.__f52 = fab; m.needsUpdate = true; }
    const wt = wetS.v; m.color.copy(ud.__b52.c).multiplyScalar(1 - 0.42 * wt); ud.__b52.last.copy(m.color);
    if (m.roughness !== undefined) m.roughness = clamp(ud.__b52.r * (1 - 0.35 * wt) * (fab === 'leather' ? 0.75 : 1), 0.05, 1);
    m.bumpScale = 0.15 + bd * 2.2 + (fab === 'leather' ? 0.2 : 0);
  });
  apply(cm.top, ft, tIt ? tIt[4] : null); apply(cm.bottom, fb, bIt ? bIt[4] : null); apply(cm.look, ft || fb, tIt ? tIt[4] : null, true);
}

/* ---------------- UI ---------------- */
let tab = 'shoes';
const swc = (hex) => '<span class="sw" style="background:#' + hex.toString(16).padStart(6, '0') + '"></span> ';
function body() {
  const n = me(), cur = rec0(n).cur;
  let h = '<div style="display:flex;flex-wrap:wrap;gap:4px;margin:6px 0">' + SLOTS.map(([k, t]) => '<button class="' + (k === tab ? 'y' : '') + '" style="flex:1 1 30%" data-a="wr5cat" data-v="' + k + '">' + t + '</button>').join('') + '</div>';
  h += '<small>Wearing: ' + (cur[tab] ? (item(tab, cur[tab]) || [0, 'nothing'])[1] : 'nothing') + (cur[tab] ? '' : '') + '</small>';
  h += (CAT[tab] || []).map((c) => { const own = save.own.includes(c[0]), on = cur[tab] === c[0]; return '<div class="it"><div>' + swc(c[3]) + '<b>' + c[1] + '</b><small>' + (own ? 'owned' : '') + '</small></div><button class="' + (on ? 'g' : own || S.money >= c[2] ? 'y' : '') + '" data-a="wr5buy" data-v="' + c[0] + '">' + (on ? 'Wearing' : own ? 'Wear' : fm(c[2])) + '</button></div>'; }).join('');
  if (cur[tab]) h += '<button data-a="wr5off" data-v="' + tab + '" style="width:100%;margin-top:6px">Take off</button>';
  return h;
}
function canChange() { if (S.wanted > 0 && window.__extras49 && window.__extras49.policeSees && window.__extras49.policeSees()) { Z.toast('Someone is watching. Find a quiet spot first.', 'warn'); return false; } return true; }
function act(a, v) {
  const n = me(), cur = rec0(n).cur;
  if (a === 'wr5cat') { tab = v; return; }
  if (a === 'wr5off') { if (!canChange()) return; delete cur[v]; flush(); return; }
  if (a === 'wr5buy') {
    let slot = null, c = null; for (const [k] of SLOTS) { const f = item(k, v); if (f) { slot = k; c = f; } } if (!c) return;
    if (!canChange()) return;
    if (!save.own.includes(v)) { if (S.money < c[2]) return Z.toast('That costs ' + fm(c[2]) + '.', 'warn'); const e = E43(); if (e && e.spendNow) e.spendNow(c[2], 'Clothes', 'Bought ' + c[1]); else S.money -= c[2]; save.own.push(v); try { SFX.coins(); } catch { /* none */ } Z.toast('Bought and wearing: ' + c[1], 'good'); }
    cur[slot] = v; flush();
  }
}
const OUTN = ['Normal', 'Mission', 'Party'];
const snap = (n) => Object.assign({}, rec0(n).cur, { top: worn(n).top || null, bottom: worn(n).bottom || null });
function wearOut(n, nm) {
  const o = rec0(n).out[nm]; if (!o) return Z.toast('Nothing saved in ' + nm + ' yet.', 'warn'); if (!canChange()) return;
  const cur = {}; for (const [k] of SLOTS) if (o[k] && save.own.includes(o[k])) cur[k] = o[k]; rec0(n).cur = cur;
  const e = E43(); if (e) for (const k of ['top', 'bottom']) if (o[k] && e.eco.wardrobe.includes(o[k])) { try { e.buyClothes(o[k]); } catch { /* none */ } }
  flush(); Z.toast('Wearing your ' + nm + ' outfit.', 'good');
}
(Z.phoneTabs = Z.phoneTabs || []).push({ k: 'looks', n: 'Looks', render() {
  const n = me(), cur = rec0(n).cur; const d = (k) => (cur[k] ? (item(k, cur[k]) || [0, '-'])[1] : 'none');
  let h = '<div class="row"><div><b>' + n + ' is wearing</b><small>Top: ' + ((worn(n).top && E43() && (E43().CLOTHES.find((c) => c[0] === worn(n).top) || [])[2]) || 'own') + '. Shoes: ' + d('shoes') + '. Skirt: ' + d('skirt') + '. Cap: ' + d('cap') + '. Glasses: ' + d('glasses') + '. Watch: ' + d('watch') + '. Chain: ' + d('chain') + '. Bag: ' + d('bag') + '.</small></div></div>';
  h += OUTN.map((nm) => { const o = rec0(n).out[nm]; return '<div class="row"><div><b>' + nm + '</b><small>' + (o ? 'saved' : 'empty') + '</small></div><button class="go" data-a="ol-save" data-n="' + nm + '">Save now</button><button class="go y" data-a="ol-wear" data-n="' + nm + '">Wear</button></div>'; }).join('');
  h += '<div class="row"><div><b>Police</b><small>' + (S.wanted > 0 ? (crimeSig ? 'They remember what you wore when it started. Change clothes out of sight.' : 'Hiding...') : 'They only remember your clothes after a serious crime.') + '</small></div></div>';
  return h;
}, on(a, b) { const n = me(); if (a === 'ol-save') { rec0(n).out[b.dataset.n] = snap(n); flush(); Z.toast('Saved as ' + b.dataset.n, 'good'); return true; } if (a === 'ol-wear') { wearOut(n, b.dataset.n); return true; } return false; } });

/* ---------------- police remember your outfit only after a serious crime ---------------- */
let crimeSig = null, prevW = 0, hideT = 0;
const fullSig = (n) => { const c = rec0(n).cur; return [worn(n).top, worn(n).bottom, c.skirt, c.shoes, c.cap, c.glasses, c.chain, c.bag].join(','); };
function police(dt) {
  const w = S.wanted || 0;
  if (w > 0 && prevW === 0) { crimeSig = fullSig(me()); hideT = 0; } if (w <= 0) { crimeSig = null; hideT = 0; } prevW = w;
  if (w <= 0 || !crimeSig) return;
  const a49 = window.__extras49, ps = Z.policeState && Z.policeState(), seen = a49 && a49.policeSees && a49.policeSees();
  const changed = fullSig(me()) !== crimeSig;
  if (changed && ps === 'searching' && !seen) { hideT += dt; const need = a49 && a49.mode === 'dormant' ? 7 : 16; if (hideT > need) { hideT = 0; S.wanted = 0; Z.setCops && Z.setCops([]); Z.toast('Nobody recognised your new look. The police went back to patrol.', 'good'); } } else hideT = 0;
}

/* ---------------- frame ---------------- */
let acc = 0;
const prev = Z.update;
Z.update = (dt) => {
  prev && prev(dt); if (S.mode !== 'play') return; dt = Math.min(dt || 0.016, 0.1);
  try { police(dt); } catch { /* none */ }
  // wetness follows rain, dries indoors / in cars
  const W = window.__weather && window.__weather.W; const rain = W ? Math.max(W.wet || 0, (W.rain || 0) * 0.8) : 0, shelter = S.interior || S.inCar;
  wetS.v += ((shelter ? 0 : rain) - wetS.v) * Math.min(1, dt * (shelter || rain < wetS.v ? 0.04 : 0.15));
  acc += dt; const chk = acc > 0.3; if (chk) acc = 0;
  for (const name of ['Jason', 'Lucia']) {
    let ent; try { ent = entOf(name); } catch { ent = null; } if (!ent || !ent.g || !ent.g.userData || !ent.g.userData.inner) continue;
    const rec = ents[name];
    if (chk && (!rec || rec.ent !== ent || rec.sig !== sigOf(name, ent))) { try { build(name, ent); } catch (e) { console.warn('x52', e); } }
    try { if (DESK() || ent.__real) clothFrame(name, ent, dt); } catch { /* none */ }
    // thick hair hides under a cap
    try { const r50 = window.__extras50 && window.__extras50.recs[name], cap = rec0(name).cur.cap, hide = cap && r50 && /afro|bun|gele|wig|dreads/.test(r50.style || ''); if (r50 && r50.gs) r50.gs.forEach((g) => { if (g.visible === !hide) return; g.visible = !hide; }); } catch { /* none */ }
  }
};

window.__extras52 = { lib: { capGroup, glassesGroup, watchGroup, chainGroup, bagGroup, skirtGroup, mount, mountRaw, makeRig, wsOf, off, scaleOf, fabric, clothMats, creases, clearRec, ents, build, sigOf, MAT, mesh }, CAT, SLOTS, save, body, act, build, entOf, wearOut, snap, fullSig, get crimeSig() { return crimeSig; }, wetS, ents, rig: makeRig };
})();
