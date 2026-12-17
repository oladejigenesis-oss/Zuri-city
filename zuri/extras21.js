// ZURI CITY extras 21: a proper furnished home (parlor, kitchen, bedroom, bathroom with a door that closes for a shower),
// your partner steps out of the car with you, and a "Life" phone tab (order food, call your partner).
(() => {
'use strict';
const T = THREE, { S, P, hyp, clamp } = Z; const cam = Z.cam;
const BX = 6000, Y0 = 0.2, WH = 3.2;
const std = (c, r = 0.8, m = 0, e) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...(e ? { emissive: e, emissiveIntensity: 1.2 } : {}) });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fadeEl = () => document.querySelector('#fade'); const Zfade = async (on, s) => { const f = fadeEl(); if (!f) return; f.style.transition = 'opacity ' + s + 's'; f.classList.toggle('on', on); await sleep(s * 1000 + 40); };
const prompt = document.createElement('div'); prompt.style.cssText = 'position:fixed;left:50%;bottom:max(26%,120px);transform:translateX(-50%);z-index:29;padding:8px 14px;border-radius:12px;background:rgba(10,12,18,.8);color:#fff;font:600 16px system-ui;display:none;white-space:nowrap'; document.body.appendChild(prompt);
let H = null, ret = null, busy = false, dimmed = [];
let envSave = null, fogSave = null, expSave = null;
function dimWorld(on) { const R = Z.renderer; if (on) { envSave = Z.scene.environment; Z.scene.environment = null; fogSave = Z.scene.fog ? [Z.scene.fog.near, Z.scene.fog.far] : null; if (Z.scene.fog) { Z.scene.fog.near = 1e5; Z.scene.fog.far = 2e5; } if (R) { expSave = R.toneMappingExposure; R.toneMappingExposure = 0.9; } } else { Z.scene.environment = envSave; if (Z.scene.fog && fogSave) { Z.scene.fog.near = fogSave[0]; Z.scene.fog.far = fogSave[1]; } if (R && expSave != null) R.toneMappingExposure = expSave; } if (on) { dimmed = []; Z.scene.traverse((o) => { if (o.isLight && !(H && H.g && (() => { let p = o; while (p) { if (p === H.g) return true; p = p.parent; } return false; })())) { dimmed.push([o, o.visible]); o.visible = false; } }); } else { dimmed.forEach(([o, v]) => { o.visible = v; }); dimmed = []; } }

/* ---------------- build the house ---------------- */
function build() {
  const g = new T.Group(), boxes = [], spots = [], anim = {}; Z.scene.add(g);
  const mk = (w, h, d, col, x, y, z, o = {}) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), o.mat || std(col, o.r == null ? 0.85 : o.r, o.m || 0, o.e)); m.position.set(BX + x, Y0 + y + h / 2, z); m.receiveShadow = true; m.castShadow = !!o.cast; g.add(m); if (o.solid) boxes.push({ x: BX + x, z, hw: w / 2, hd: d / 2 }); return m; };
  const cyl = (r, h, col, x, y, z, o = {}) => { const m = new T.Mesh(new T.CylinderGeometry(r, o.r2 == null ? r : o.r2, h, 16), std(col, o.rough == null ? 0.5 : o.rough, o.m || 0, o.e)); m.position.set(BX + x, Y0 + y + h / 2, z); g.add(m); return m; };
  const wallC = 0xd9c7a8, paint2 = 0xb7cfdc, tile = 0xdfe9ee, wood = 0x8a5a33, dark = 0x2a2f38, white = 0xf4f4f4;
  // floors (a different surface in each room)
  mk(22, 0.1, 16, 0xa88f72, 0, -0.1, 0); // parlor/kitchen wood base
  mk(7, 0.12, 8, tile, 7.5, -0.08, -4, { r: 0.35 }); mk(7, 0.12, 8, 0xe5e8eb, 7.5, -0.08, 4, { r: 0.35 }); mk(15, 0.12, 8, 0x7b5d47, -3.5, -0.08, -4); mk(14, 0.12, 8, 0x9a7a58, -4, -0.08, 4);
  // ceiling seen only from inside (faces down)
  const ceil = new T.Mesh(new T.PlaneGeometry(22, 16), new T.MeshStandardMaterial({ color: 0xf8f6f0, roughness: 1, side: T.FrontSide })); ceil.rotation.x = Math.PI / 2; ceil.position.set(BX, Y0 + WH, 0); g.add(ceil);
  // walls: [x0, x1, z] along x, [z0, z1, x] along z
  const wx = (x0, x1, z, c = wallC) => mk(x1 - x0, WH, 0.3, c, (x0 + x1) / 2, 0, z, { solid: true }), wz = (z0, z1, x, c = wallC) => mk(0.3, WH, z1 - z0, c, x, 0, (z0 + z1) / 2, { solid: true });
  wx(-11, 11, -8); wx(-11, -1.4, 8); wx(1.4, 11, 8); wz(-8, 8, -11); wz(-8, 8, 11, paint2);
  wx(-11, -6.8, 0); wx(-5.2, 6, 0); wx(7.6, 11, 0, 0xcfe0e8); wz(-8, 0, 4, 0xcfe0e8); wz(0, 3, 3); wz(5.4, 8, 3, 0xf3ead4);
  mk(4.2, 0.4, 0.3, wallC, 0, WH - 0.4, 8); // lintel over the front door
  // doors with hinges: bedroom (-6, 0) and bathroom (6.8, 0)
  const door = (x, z, closedBox) => { const pv = new T.Group(); pv.position.set(BX + x - 0.8, Y0, z); const p = new T.Mesh(new T.BoxGeometry(1.6, 2.4, 0.12), std(0x6b4a2b, 0.6)); p.position.set(0.8, 1.2, 0); pv.add(p); const kn = new T.Mesh(new T.SphereGeometry(0.06), std(0xd4af37, 0.3, 0.9)); kn.position.set(1.4, 1.1, 0.1); pv.add(kn); g.add(pv); return { pv, open: true, box: { x: BX + x, z, hw: 0.8, hd: 0.08 }, x, z }; };
  const dBed = door(-6, 0), dBath = door(6.8, 0); anim.doors = [dBed, dBath]; dBed.pv.rotation.y = -Math.PI / 2; dBath.pv.rotation.y = -Math.PI / 2;
  // window frames with blue-sky panes
  const win = (x, z, rot) => { const w = new T.Mesh(new T.BoxGeometry(2.2, 1.3, 0.08), std(0x9fd3f5, 0.1, 0.2, 0x3a6f9a)); w.position.set(BX + x, Y0 + 1.7, z); if (rot) w.rotation.y = Math.PI / 2; g.add(w); const f = new T.Mesh(new T.BoxGeometry(2.4, 1.5, 0.05), std(0xffffff, 0.6)); f.position.copy(w.position); f.rotation.copy(w.rotation); f.position[rot ? 'x' : 'z'] += rot ? 0.03 : 0.03; g.add(f); };
  win(-7, 7.82); win(-3.5, 7.82); win(7.5, 7.82); win(-7, -7.82); win(-10.82, 3, true); win(10.82, 4, true); win(-10.82, -4, true);
  // ----- PARLOR (x -11..3, z 0..8)
  const sofa = (x, z, w, rot) => { mk(w, 0.45, 1.0, 0x3d5a80, x, 0, z, { solid: true, cast: true }); mk(w, 0.6, 0.25, 0x3d5a80, x, 0.45, z + 0.45, { cast: true }); mk(0.28, 0.65, 1.0, 0x33496a, x - w / 2 + 0.14, 0.35, z); mk(0.28, 0.65, 1.0, 0x33496a, x + w / 2 - 0.14, 0.35, z); mk(0.5, 0.18, 0.5, 0xe9c46a, x - w / 4, 0.45, z - 0.05); mk(0.5, 0.18, 0.5, 0xe76f51, x + w / 4, 0.45, z - 0.05); };
  sofa(-4, 5.6, 3.4); mk(1.0, 0.5, 1.0, 0x3d5a80, -7.4, 0, 3.0, { solid: true }); mk(1.0, 0.5, 1.0, 0x3d5a80, 0.0, 0, 3.0, { solid: true });
  mk(1.6, 0.4, 0.9, wood, -4, 0, 3.6, { solid: true, cast: true }); mk(0.3, 0.04, 0.3, 0xffffff, -4.2, 0.4, 3.6); cyl(0.1, 0.12, 0xe76f51, -3.7, 0.4, 3.6); // coffee table, cup
  mk(2.8, 0.01, 1.8, 0xb5473a, -4, 0, 3.6); // rug
  mk(2.6, 0.5, 0.5, 0x4a3b2a, -4, 0, 0.5, { solid: true }); const tv = mk(2.1, 1.2, 0.08, 0x050505, -4, 1.0, 0.3, { cast: true }); const scr = mk(1.95, 1.05, 0.02, 0x101010, -4, 1.07, 0.37, { mat: new T.MeshBasicMaterial({ color: 0x0a0a0a }) }); anim.scr = scr;
  mk(0.5, 0.06, 0.3, 0x222222, -5.6, 0.5, 0.5); mk(0.4, 0.08, 0.3, 0x333333, -2.5, 0.5, 0.5); // decoder, console
  mk(1.4, 2.0, 0.4, wood, -9.9, 0, 0.35, { solid: true }); for (let i = 0; i < 4; i++) mk(1.2, 0.04, 0.34, 0x5c3a1e, -9.9, 0.45 + i * 0.45, 0.35); [0xe63946, 0x2a9d8f, 0xf4a261].forEach((c, i) => mk(0.3, 0.3, 0.26, c, -10.2 + i * 0.35, 0.5, 0.35)); // shelf with books
  const clock = new T.Mesh(new T.CylinderGeometry(0.3, 0.3, 0.05, 20), std(0xffffff, 0.4)); clock.rotation.x = Math.PI / 2; clock.position.set(BX + 1.5, Y0 + 2.3, 0.2); g.add(clock);
  cyl(0.22, 0.4, 0x7a4a2a, 2.3, 0, 7.0); cyl(0.06, 0.6, 0x3a7d44, 2.3, 0.4, 7.0); const leaf = new T.Mesh(new T.SphereGeometry(0.4, 10, 8), std(0x2f8f46, 0.9)); leaf.position.set(BX + 2.3, Y0 + 1.25, 7.0); g.add(leaf); // plant
  // dining set (x -8, z 5.5)
  mk(2.2, 0.08, 1.2, wood, -8.2, 0.74, 5.6, { cast: true }); [[-1, -0.5], [1, -0.5], [-1, 0.5], [1, 0.5]].forEach(([a, b]) => mk(0.1, 0.74, 0.1, 0x5c3a1e, -8.2 + a * 0.95, 0, 5.6 + b * 0.5)); boxes.push({ x: BX - 8.2, z: 5.6, hw: 1.1, hd: 0.6 });
  [[-8.9, 4.7], [-7.5, 4.7], [-8.9, 6.5], [-7.5, 6.5]].forEach(([x, z], i) => { mk(0.5, 0.06, 0.5, 0xc9a66b, x, 0.45, z); mk(0.5, 0.5, 0.06, 0xc9a66b, x, 0.5, z + (i < 2 ? -0.22 : 0.22)); [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]].forEach(([a, b]) => mk(0.05, 0.45, 0.05, 0x7a5a30, x + a, 0, z + b)); });
  [[-8.7, 5.3], [-7.7, 5.3], [-8.7, 5.9], [-7.7, 5.9]].forEach(([x, z]) => { cyl(0.17, 0.02, 0xffffff, x, 0.82, z); cyl(0.05, 0.1, 0x9fd3f5, x + 0.22, 0.82, z); }); // plates and cups
  mk(0.5, 0.05, 0.12, 0xcccccc, -8.2, 0.82, 5.6, { m: 0.9 }); cyl(0.2, 0.14, 0xe9c46a, -8.2, 0.82, 5.9); // knife, fruit bowl
  // ceiling fan (spins) and bulb
  const fan = new T.Group(); fan.position.set(BX - 4, Y0 + WH - 0.35, 3.8); g.add(fan); const hub = new T.Mesh(new T.CylinderGeometry(0.18, 0.18, 0.12, 14), std(0x333333)); fan.add(hub); for (let i = 0; i < 4; i++) { const b = new T.Mesh(new T.BoxGeometry(1.2, 0.03, 0.22), std(0xcdb38a, 0.7)); b.position.set(Math.cos(i * Math.PI / 2) * 0.72, 0, Math.sin(i * Math.PI / 2) * 0.72); b.rotation.y = -i * Math.PI / 2; fan.add(b); } anim.fan = fan; const rod = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 0.35, 8), std(0x333333)); rod.position.set(BX - 4, Y0 + WH - 0.17, 3.8); g.add(rod);
  const lights = [], bulb = (x, z) => { const b = new T.Mesh(new T.SphereGeometry(0.13, 12, 10), new T.MeshBasicMaterial({ color: 0xfff1c9 })); b.position.set(BX + x, Y0 + WH - 0.25, z); g.add(b); const l = new T.PointLight(0xffe7b8, 0.9, 16, 1.4); l.position.set(BX + x, Y0 + WH - 0.5, z); g.add(l); lights.push({ l, b }); };
  bulb(-2, 2.4); bulb(-8, 5.5); bulb(7, 4); bulb(-4, -4); bulb(7.5, -4); anim.lights = lights;
  // ----- KITCHEN (x 3..11, z 0..8)
  mk(0.7, 0.9, 6.0, 0xe9e4d8, 10.5, 0, 4.0, { solid: true, cast: true }); mk(0.8, 0.05, 6.1, 0x555b66, 10.5, 0.9, 4.0); // east counter
  mk(5.0, 0.9, 0.7, 0xe9e4d8, 6.5, 0, 7.5, { solid: true, cast: true }); mk(5.1, 0.05, 0.8, 0x555b66, 6.5, 0.9, 7.5); // north counter
  mk(5.0, 0.7, 0.3, 0xd8d0be, 6.5, 1.8, 7.8); mk(0.3, 0.7, 4.0, 0xd8d0be, 10.8, 1.8, 3.5); // wall cabinets
  mk(1.0, 0.15, 0.6, 0xaab3bd, 5.2, 0.9, 7.5, { m: 0.9, r: 0.2 }); cyl(0.04, 0.3, 0xc0c4c9, 5.2, 0.97, 7.75, { m: 0.9 }); // sink + tap
  mk(0.8, 0.05, 0.7, 0x1c1c1c, 10.4, 0.95, 2.2); [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]].forEach(([a, b]) => cyl(0.12, 0.03, 0x333333, 10.4 + a, 1.0, 2.2 + b)); cyl(0.2, 0.25, 0xb0b5bd, 10.4, 1.0, 2.2, { m: 0.8 }); cyl(0.15, 0.06, 0x333333, 10.4, 1.25, 3.2, { m: 0.5 }); // cooker, pot, frying pan
  mk(0.7, 1.9, 0.75, white, 10.4, 0, 6.6, { solid: true, cast: true, r: 0.3 }); mk(0.04, 0.5, 0.05, 0x777777, 10.0, 1.1, 6.35); // fridge
  mk(0.5, 0.3, 0.45, 0x222222, 10.5, 0.95, 5.3); // microwave
  mk(0.5, 0.05, 0.12, 0xcccccc, 8.3, 0.95, 7.5, { m: 0.9 }); mk(0.5, 0.05, 0.12, 0xcccccc, 8.7, 0.95, 7.5, { m: 0.9 }); mk(0.3, 0.3, 0.2, 0x5c3a1e, 7.6, 0.95, 7.5); // knives, knife block
  for (let i = 0; i < 4; i++) cyl(0.17, 0.02 + i * 0.012, 0xffffff, 6.6 + (i % 2) * 0.05, 0.95 + i * 0.012, 7.4); for (let i = 0; i < 3; i++) cyl(0.06, 0.1, 0x9fd3f5, 6.0 + i * 0.2, 0.95, 7.55); // plate stack, cups
  cyl(0.12, 0.25, 0xd4af37, 9.3, 0.95, 7.5, { m: 0.7 }); // kettle
  mk(0.9, 0.9, 0.9, 0xe6d9b8, 6.2, 0, 3.4, { solid: true }); mk(0.8, 0.9, 0.8, 0xe6d9b8, 8.4, 0, 1.0, { solid: true }); cyl(0.3, 0.8, 0x2f6fd8, 4.0, 0, 7.4); // table, crate, water dispenser
  // ----- BEDROOM (x -11..4, z -8..0)
  mk(2.2, 0.35, 3.0, 0x6b4a2b, -8.3, 0, -5.2, { solid: true, cast: true }); mk(2.0, 0.28, 2.8, 0xf2f2f2, -8.3, 0.35, -5.2); mk(2.0, 0.08, 1.7, 0x3a7ca5, -8.3, 0.63, -4.6); mk(2.2, 1.0, 0.18, 0x6b4a2b, -8.3, 0, -6.75); mk(0.7, 0.15, 0.4, 0xffffff, -8.9, 0.63, -6.2); mk(0.7, 0.15, 0.4, 0xffffff, -7.7, 0.63, -6.2); // bed, pillows
  mk(0.5, 0.55, 0.5, 0x6b4a2b, -10.3, 0, -6.4, { solid: true }); cyl(0.12, 0.3, 0xf4d58d, -10.3, 0.55, -6.4, { e: 0x664400 }); mk(0.5, 0.55, 0.5, 0x6b4a2b, -6.3, 0, -6.4, { solid: true }); // bedside tables, lamp
  mk(2.4, 2.4, 0.7, 0x7a5230, -2.2, 0, -7.4, { solid: true, cast: true }); mk(0.03, 2.2, 0.05, 0x3a2a1a, -2.2, 0.1, -7.04); mk(0.1, 0.1, 0.05, 0xd4af37, -2.4, 1.1, -7.03); mk(0.1, 0.1, 0.05, 0xd4af37, -2.0, 1.1, -7.03); // wardrobe
  mk(0.9, 1.7, 0.05, 0xcfe9f4, -0.6, 0.3, -7.82, { m: 0.9, r: 0.05 }); mk(1.5, 0.05, 0.7, wood, 1.5, 0.72, -6.6, { solid: true }); mk(0.5, 0.03, 0.35, 0x444, 1.5, 0.78, -6.6); mk(0.45, 0.35, 0.03, 0x111, 1.5, 0.95, -6.75, { mat: new T.MeshBasicMaterial({ color: 0x5ac8fa }) }); mk(0.5, 0.45, 0.5, 0x8a6a40, 1.5, 0, -5.8); // mirror, desk, laptop, stool
  mk(2.4, 0.01, 1.8, 0x4a6572, -8.3, 0, -3.2);
  // ----- BATHROOM (x 4..11, z -8..0)
  mk(1.6, 2.4, 1.6, 0xbfe3f2, 9.9, 0, -6.9, { solid: true, mat: new T.MeshStandardMaterial({ color: 0xbfe3f2, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.35 }) }); cyl(0.05, 0.5, 0xc0c4c9, 9.9, 2.0, -7.5, { m: 0.9 }); const head = cyl(0.2, 0.06, 0xc0c4c9, 9.9, 2.4, -7.3, { m: 0.9 }); anim.shower = { x: 9.9, z: -6.9 };
  mk(0.5, 0.45, 0.7, white, 6.0, 0, -7.4, { solid: true, r: 0.3 }); mk(0.45, 0.8, 0.2, white, 6.0, 0, -7.8, { r: 0.3 }); mk(0.6, 0.8, 0.45, white, 4.9, 0, -3.3, { solid: true, r: 0.3 }); mk(0.55, 0.12, 0.4, white, 4.9, 0.8, -3.3); cyl(0.04, 0.2, 0xc0c4c9, 4.9, 0.9, -3.5, { m: 0.9 }); // toilet, sink
  mk(0.9, 1.1, 0.05, 0xcfe9f4, 4.4, 1.2, -3.3, { m: 0.9, r: 0.05 }); mk(0.9, 0.02, 0.6, 0xe9c46a, 8.3, 0, -5.0); mk(0.5, 1.0, 0.06, 0xe63946, 7.0, 1.0, -7.8); // mirror, bath mat, towel
  // ----- front door frame, house number, switch
  mk(2.8, 2.5, 0.1, 0x6b4a2b, 0, 0, 8.05, { mat: std(0x5a3a22, 0.6) }); mk(0.12, 0.12, 0.06, 0xd4af37, 0.9, 1.1, 7.98); mk(0.12, 0.2, 0.05, 0xffffff, 2.4, 1.2, 7.8);
  // shower water drops
  const N = 60, pos = new Float32Array(N * 3), drops = new T.Points(new T.BufferGeometry(), new T.PointsMaterial({ color: 0x9fd3f5, size: 0.06, transparent: true, opacity: 0.8 })); drops.geometry.setAttribute('position', new T.BufferAttribute(pos, 3)); drops.visible = false; drops.frustumCulled = false; g.add(drops); anim.drops = drops; anim.dpos = pos;
  // hemisphere fill
  const hemi = new T.HemisphereLight(0xfff4e0, 0x554433, 0.45); g.add(hemi); const dl = new T.DirectionalLight(0xfff1dc, 1.3); dl.position.set(BX + 3, 9, 6); dl.target.position.set(BX, 0, 0); g.add(dl, dl.target);
  // spots: [x, z, r, label, fn]
  const sp = (x, z, r, label, fn) => spots.push({ x: BX + x, z, r, label, fn });
  H = { g, boxes, spots, anim, sp, tvOn: false, lightsOn: true, fanOn: true, t: 0, eatCd: 0, sleepCount: 0, newsT: 0 };
  sp(0, 7.0, 2.0, () => 'Leave home', () => leave());
  sp(2.4, 7.2, 1.6, () => (H.lightsOn ? 'Switch lights and fan OFF' : 'Switch lights and fan ON'), () => { H.lightsOn = !H.lightsOn; H.fanOn = H.lightsOn; applyLights(); });
  sp(-4, 2.3, 2.8, () => (H.tvOn ? 'Turn the TV off' : 'Watch TV'), () => { H.tvOn = !H.tvOn; Z.toast(H.tvOn ? 'TV on: Zuri News' : 'TV off', 'good'); H.newsT = 0; });
  sp(10.0, 6.0, 1.9, () => 'Open the fridge', () => eat('You grab a cold drink and some moi moi from the fridge.', 18));
  sp(9.4, 2.4, 1.9, () => 'Cook jollof rice', () => cook());
  sp(-8.2, 5.6, 2.2, () => 'Eat at the dining table', () => eat('You sit at the dining table and eat a proper meal.', 30));
  sp(-8.3, -4.0, 2.4, () => 'Sleep until morning', () => sleepNow());
  sp(-2.2, -6.2, 1.8, () => 'Open the wardrobe: change clothes', () => wardrobe());
  sp(9.3, -5.0, 1.8, () => 'Take a bath', () => bath());
  sp(-6, 1.3, 1.1, () => (anim.doors[0].open ? 'Close the bedroom door' : 'Open the bedroom door'), () => toggleDoor(anim.doors[0]));
  sp(6.8, 1.3, 1.1, () => (anim.doors[1].open ? 'Close the bathroom door' : 'Open the bathroom door'), () => toggleDoor(anim.doors[1]));
  sp(5.0, -4.6, 1.5, () => 'Wash your face', () => { Z.toast('You wash your face. Fresh.', 'good'); });
  return H;
}
function worldBoxes() { const b = H.boxes.slice(); for (const d of H.anim.doors) if (!d.open) b.push(d.box); return b; }
function applyLights() { for (const { l, b } of H.anim.lights) { l.intensity = H.lightsOn ? 0.9 : 0; b.material.color.setHex(H.lightsOn ? 0xfff1c9 : 0x2a2a2a); } }
function toggleDoor(d) { d.open = !d.open; try { SFX.door && SFX.door(); } catch { /* none */ } Z.setWorld({ boxes: worldBoxes(), circles: [] }); }
function eat(msg, hp) { if (H.eatCd > 0) return Z.toast('You are full for now.', 'warn'); H.eatCd = 45; S.hp = clamp((S.hp || 0) + hp, 0, 100); Z.toast(msg + ' Health +' + hp, 'good'); }
async function cook() { if (busy) return; busy = true; Z.toast('You put the pot on the gas cooker. Cooking jollof rice...', 'good'); await sleep(4500); Z.toast('Jollof rice is ready! You eat it hot.', 'good'); busy = false; H.eatCd = 0; eat('Delicious.', 40); }
async function sleepNow() { if (busy) return; busy = true; Z.frozen = true; await Zfade(true, 0.8); const was = S.hour; S.hour = 7 + Math.random() * 0.4; S.hp = 100; H.sleepCount++; await sleep(900); await Zfade(false, 0.9); Z.frozen = false; busy = false; Z.toast('You slept well. It is morning. Health is full.', 'good'); try { localStorage.setItem('zuri_sleeps', String(H.sleepCount)); } catch { /* none */ } }
function wardrobe() { try { const o = P.a.o || (P.a.o = {}); const TOPS = [0xc9486b, 0x2f6fd8, 0xf2c14e, 0x2a9d8f, 0x222222, 0xd62828, 0x7a3fd0, 0xff7a1a], BOT = [0x20242c, 0x2b3a5c, 0x6b4a2b, 0x1f5f3a, 0x111111, 0xe5e5e5]; o.shirt = TOPS[Math.floor(Math.random() * TOPS.length)]; o.pants = BOT[Math.floor(Math.random() * BOT.length)]; Z.reattach && Z.reattach(P.a); const E = window.__extras18; if (E && E.heat) E.heat.O = false; Z.toast('New outfit! The police will not recognise you.', 'good'); } catch { Z.toast('You pick a new outfit.', 'good'); } }
async function bath() {
  if (busy) return; busy = true; const bd = H.anim.doors[1]; Z.frozen = true;
  if (bd.open) toggleDoor(bd); Z.toast('You close the bathroom door.', 'good'); await sleep(700);
  const px = BX + H.anim.shower.x, pz = H.anim.shower.z; const ox = P.x, oz = P.z; P.x = px - 1.6; P.z = -3.0; if (P.a && P.a.g) P.a.g.visible = false; H.anim.drops.visible = true; H.showering = true; H.dx = px; H.dz = pz;
  Z.toast('\u{1F6BF} ' + (S.name || 'You') + ' is taking a bath...', 'good'); startWater(); await sleep(7000); stopWater();
  H.anim.drops.visible = false; H.showering = false; if (P.a && P.a.g) P.a.g.visible = true; P.x = BX + 8.1; P.z = -3.4; S.hp = 100; Z.toast('Fresh and clean! Health is full.', 'good'); await sleep(500); toggleDoor(bd); Z.frozen = false; busy = false;
}
let ac = null, nz = null; function startWater() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const n = ac.sampleRate * 2, buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * 0.5; const src = ac.createBufferSource(); src.buffer = buf; src.loop = true; const f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 2500; const gn = ac.createGain(); gn.gain.value = 0.12; src.connect(f); f.connect(gn); gn.connect(ac.destination); src.start(); nz = src; } catch { /* none */ } }
function stopWater() { try { nz && nz.stop(); } catch { /* none */ } nz = null; }

/* ---------------- enter and leave ---------------- */
let duoFig = null;
async function enter(d) {
  if (busy || Z.frozen || S.mode !== 'play') return; busy = true; if (S.inCar) Z.exitCar(); Z.frozen = true; await Zfade(true, 0.45);
  ret = { x: d.x, z: d.z + 2.6 }; if (H) { Z.scene.remove(H.g); H = null; } build(); S.interior = 'home'; Z.setWorld({ boxes: worldBoxes(), circles: [] }); Z.hideCity && Z.hideCity(true); Z.setGroundY(Y0); try { NAV && NAV.setRoute && NAV.setRoute(null); } catch { /* none */ }
  P.x = BX; P.z = 5.8; P.y = Y0; P.yaw = Math.PI; cam.yaw = Math.PI; cam.dist = 3.0; cam.pitch = 0.42; dimWorld(true); applyLights();
  // your partner is at home, on the sofa
  try { const pr = Z.partner; const nm = pr ? pr.nm : (S.name === 'Lucia' ? 'Jason' : 'Lucia'), f = nm === 'Lucia'; duoFig = Z.person({ female: f, skin: f ? 0x8d5a3a : 0x5a3622, shirt: f ? 0xc9486b : 0x2f6fd8, hair: 0x15110f, pants: f ? 0x2b3a5c : 0x20242c, scale: 1 }); duoFig.nm = nm; duoFig.__duo = true; duoFig.place(BX - 2.2, 4.4, Math.PI); duoFig.y = Y0; duoFig.sync(); duoFig.g.visible = true; H.sp(-2.2 - BX + BX, 4.4, 2.0, () => 'Talk to ' + nm, () => { duoFig.yaw = Math.atan2(P.x - duoFig.x, P.z - duoFig.z); duoFig.sync(); window.__extras20 && window.__extras20.begin(duoFig); }); H.spots[H.spots.length - 1].x = BX - 2.2; } catch { /* none */ }
  Z.frozen = false; busy = false; await Zfade(false, 0.5); Z.toast('Home sweet home. Parlor, kitchen, bedroom and bathroom.', 'good');
}
async function leave() {
  if (busy) return; busy = true; Z.frozen = true; await Zfade(true, 0.45); S.interior = null; dimWorld(false); if (H) { Z.scene.remove(H.g); H = null; } if (duoFig) { Z.scene.remove(duoFig.g); duoFig = null; } stopWater();
  Z.setWorld(Z.cityWorld()); Z.hideCity && Z.hideCity(false); Z.setGroundY(0.035); const r = ret; ret = null; Z.teleport(r.x, r.z, Math.PI); P.y = 0.035; cam.dist = 5.4; Z.frozen = false; busy = false; await Zfade(false, 0.5);
}
const homeDoor = () => (Z.city && Z.city.doors.find((d) => d.id === 'home'));
const oi = Z.interact;
Z.interact = () => {
  if (S.mode !== 'play') return oi && oi();
  if (S.interior === 'home' && H) { if (Z.frozen) return; const s = nearSpot(); if (s) { try { SFX.click && SFX.click(); } catch { /* none */ } return s.fn(); } return; }
  if (!S.interior && !S.inCar && !Z.frozen) { const d = homeDoor(); if (d && hyp(d.x - P.x, d.z - P.z) < 4.6 && !(Z.storyId && Z.storyId() === 'home' && !(Z.isWaypoint && Z.isWaypoint()))) { try { SFX.door && SFX.door(); } catch { /* none */ } return enter(d); } }
  return oi && oi();
};
function nearSpot() { let b = null, bd = 1e9; for (const s of H.spots) { const d = hyp(s.x - P.x, s.z - P.z); if (d < s.r && d < bd) { bd = d; b = s; } } return b; }
const NEWS = ['Zuri News: two masked robbers hit another bank last night.', 'Zuri News: Mr. Bello denies owning the Grand Hotel.', 'Zuri News: a silver coupe was stolen from the Beach Bar.', 'Zuri News: DJ Wale announces a big night at the Party Hotel.', 'Zuri News: Task force closes in on the Jason and Lucia gang.'];
const prev = Z.update;
Z.update = (dt) => {
  prev && prev(dt);
  if (S.interior === 'home' && H) {
    H.t += dt; H.eatCd = Math.max(0, H.eatCd - dt);
    if (H.anim.fan && H.fanOn) H.anim.fan.rotation.y += dt * 7;
    const sc = H.anim.scr; if (sc) { sc.material.color.setHSL((H.t * 0.2) % 1, H.tvOn ? 0.5 : 0, H.tvOn ? 0.5 : 0.03); }
    if (H.tvOn) { H.newsT -= dt; if (H.newsT <= 0) { H.newsT = 9; Z.toast(NEWS[Math.floor(Math.random() * NEWS.length)], 'good'); } }
    if (H.showering) { const p = H.anim.dpos; for (let i = 0; i < p.length; i += 3) { if (!H._i) { p[i] = H.dx + (Math.random() - 0.5) * 1.0; p[i + 1] = Y0 + Math.random() * 2.3; p[i + 2] = H.dz + (Math.random() - 0.5) * 1.0; } p[i + 1] -= dt * 3.2; if (p[i + 1] < Y0) p[i + 1] = Y0 + 2.3; } H._i = 1; H.anim.drops.geometry.attributes.position.needsUpdate = true; }
    if (duoFig) { duoFig.walkAnim && duoFig.walkAnim(0, dt); duoFig.y = Y0; duoFig.sync(); }
    if (Z.partner) Z.partner.g.visible = false;
    const s = Z.frozen ? null : nearSpot(); prompt.innerHTML = s ? '<b>E</b> ' + s.label() : ''; prompt.style.display = s ? 'block' : 'none'; return;
  }
  if (!S.interior && !S.inCar && S.mode === 'play' && !Z.frozen) { const d = homeDoor(); if (d && hyp(d.x - P.x, d.z - P.z) < 4.6 && !(Z.storyId && Z.storyId() === 'home' && !(Z.isWaypoint && Z.isWaypoint()))) { prompt.innerHTML = '<b>E</b> Enter your home'; prompt.style.display = 'block'; } else if (prompt.innerHTML.indexOf('Enter your home') >= 0) prompt.style.display = 'none'; } else if (!S.interior) prompt.style.display = 'none';
  carExit();
};

/* ---------------- your partner gets out of the car with you ---------------- */
let wasCar = null;
function carExit() {
  const c = S.inCar; if (wasCar && !c && Z.partner && !(Z.partnerWander && Z.partnerWander())) {
    const pr = Z.partner, a = P.yaw; let x = P.x + Math.cos(a) * 1.7, z = P.z - Math.sin(a) * 1.7; if (Z.blocked(x, z, 0.4)) { x = P.x - Math.cos(a) * 1.7; z = P.z + Math.sin(a) * 1.7; }
    pr.x = x; pr.z = z; pr.y = P.y; pr.yaw = P.yaw; pr.g.visible = true; pr.sync(); Z.toast(pr.nm + ' gets out with you.', 'good');
  }
  wasCar = c;
}

/* ---------------- Life tab ---------------- */
(Z.phoneTabs = Z.phoneTabs || []).push({ k: 'life', n: 'Life', render() {
  return '<small style="color:#9aa">Everyday things in Zuri City.</small><br>'
    + '<div class="row"><div><b>Order food</b><small>$40. A rider brings it. Health +35.</small></div><button class="go y" data-a="food">Order</button></div>'
    + '<div class="row"><div><b>Call ' + (S.name === 'Lucia' ? 'Jason' : 'Lucia') + '</b><small>Your partner comes to you.</small></div><button class="go y" data-a="call">Call</button></div>'
    + '<div class="row"><div><b>Your home</b><small>Parlor, kitchen, bedroom, bathroom. Sleep, eat, bathe, watch TV, change clothes.</small></div></div>';
}, on(a) {
  if (a === 'food') { if ((S.money || 0) < 40) Z.toast('Not enough money.', 'warn'); else { S.money -= 40; S.hp = clamp((S.hp || 0) + 35, 0, 100); Z.toast('Food delivered and eaten. Health +35', 'good'); } return true; }
  if (a === 'call') { Z.closePhone && Z.closePhone(); const pr = Z.partner; if (pr && !S.interior) { pr.x = P.x - Math.sin(P.yaw) * -2; pr.z = P.z - Math.cos(P.yaw) * -2; pr.sync(); Z.toast(pr.nm + ' is here.', 'good'); } return true; }
  return false; } });
window.__extras21 = { enter, leave, get H() { return H; }, get duoFig() { return duoFig; }, build, toggleDoor, bath };
})();
