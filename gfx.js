// gfx.js: the look of Legacy. Procedural textures, sky, lighting, post-processing, buildings, cars, people.
// Classic script. Needs THREE and vendor/three-extras.js loaded first.
const GFX = (() => {
'use strict';
const T = THREE;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const lin = (c) => new T.Color(c).convertSRGBToLinear();            // hex given as sRGB -> linear
const std = (c, r = 0.8, m = 0, extra = {}) => new T.MeshStandardMaterial({ color: lin(c), roughness: r, metalness: m, ...extra });
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function tex(c, rx = 1, ry = 1) { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t; }
function speckle(g, w, h, n, cols, min, max, a0, a1) { for (let i = 0; i < n; i++) { g.globalAlpha = rnd(a0, a1); g.fillStyle = pick(cols); const s = rnd(min, max); g.fillRect(rnd(0, w), rnd(0, h), s, s); } g.globalAlpha = 1; }

/* ---------------------------------------------------------------- textures */
function grassTex() {
  const c = cv(256, 256), g = c.getContext('2d'); g.fillStyle = '#4b8a3a'; g.fillRect(0, 0, 256, 256);
  speckle(g, 256, 256, 2600, ['#5fa44b', '#3d7832', '#6db255', '#447f36', '#7ab85c'], 1, 3, 0.25, 0.7);
  g.strokeStyle = '#356b2b'; g.lineWidth = 1;
  for (let i = 0; i < 420; i++) { g.globalAlpha = rnd(0.2, 0.5); const x = rnd(0, 256), y = rnd(0, 256); g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(-2, 2), y - rnd(3, 7)); g.stroke(); }
  g.globalAlpha = 1; return tex(c, 44, 44);
}
function roadTex(vertical, len) {
  const c = cv(256, 256), g = c.getContext('2d'); g.fillStyle = '#3a3d45'; g.fillRect(0, 0, 256, 256);
  speckle(g, 256, 256, 3000, ['#2c2f36', '#4a4e57', '#555a64', '#33363e'], 1, 3, 0.2, 0.6);
  if (vertical) { g.translate(0, 256); g.rotate(-Math.PI / 2); }
  // wear: darker wheel tracks, cracks, patches and oil stains (drawn once, so it stays light)
  for (const ty of [62, 92, 160, 190]) { const wg = g.createLinearGradient(0, ty - 14, 0, ty + 14); wg.addColorStop(0, 'rgba(0,0,0,0)'); wg.addColorStop(0.5, 'rgba(0,0,0,.16)'); wg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = wg; g.fillRect(0, ty - 14, 256, 28); }
  g.globalAlpha = 0.5; g.strokeStyle = '#1d1f24'; g.lineWidth = 1; for (let i = 0; i < 7; i++) { let x = rnd(0, 256), y = rnd(30, 226); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += rnd(-10, 16); y += rnd(-8, 8); g.lineTo(x, y); } g.stroke(); }
  g.globalAlpha = 0.22; g.fillStyle = '#2a2c32'; for (let i = 0; i < 3; i++) g.fillRect(rnd(0, 220), rnd(30, 200), rnd(20, 40), rnd(10, 22));
  g.globalAlpha = 0.3; g.fillStyle = '#17181c'; for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(rnd(10, 246), rnd(40, 215), rnd(3, 8), rnd(2, 5), rnd(0, 3), 0, 6.3); g.fill(); } g.globalAlpha = 1;
  g.fillStyle = '#d9d9d0'; g.fillRect(0, 16, 256, 5); g.fillRect(0, 235, 256, 5);
  g.fillStyle = '#e8c547'; g.fillRect(0, 125, 128, 6);
  return tex(c, vertical ? 1 : len / 8, vertical ? len / 8 : 1);
}
function concreteTex() {
  const c = cv(128, 128), g = c.getContext('2d'); g.fillStyle = '#a9a8a2'; g.fillRect(0, 0, 128, 128);
  speckle(g, 128, 128, 700, ['#9a9992', '#b8b7b0', '#8f8e88'], 1, 2, 0.3, 0.6);
  g.globalAlpha = 0.18; g.fillStyle = '#6d6c66'; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(rnd(0, 128), rnd(0, 128), rnd(6, 18), rnd(4, 10), rnd(0, 3), 0, 6.3); g.fill(); } g.globalAlpha = 1;
  g.strokeStyle = '#85847e'; g.lineWidth = 2; g.strokeRect(1, 1, 126, 126); g.lineWidth = 1; g.strokeStyle = 'rgba(80,79,74,.6)'; g.beginPath(); g.moveTo(64, 0); g.lineTo(64, 128); g.moveTo(0, 64); g.lineTo(128, 64); g.stroke(); return tex(c, 20, 1);
}
function glowTex() {
  const c = cv(128, 128), g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 2, 64, 64, 62);
  r.addColorStop(0, 'rgba(255,230,170,1)'); r.addColorStop(0.3, 'rgba(255,200,110,.45)'); r.addColorStop(1, 'rgba(255,190,90,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c);
}
function cloudTex() {
  const c = cv(256, 128), g = c.getContext('2d');
  for (let i = 0; i < 26; i++) { const x = rnd(40, 216), y = rnd(40, 90), r = rnd(18, 42), gr = g.createRadialGradient(x, y, 2, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 128); }
  return new T.CanvasTexture(c);
}
const windowMats = [];   // emissive facade materials, lit at night
const lamps = [];        // street lamp parts

function facade(widthM, kind, base) {
  const W = Math.max(64, Math.round(widthM * 64)), H = 256, c = cv(W, H), g = c.getContext('2d'), e = cv(W, H), ge = e.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, W, H); speckle(g, W, H, 900, ['#00000014', '#ffffff14'], 1, 3, 0.4, 1);
  g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, H - 16, W, 16); g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, 0, W, 10);
  g.fillStyle = 'rgba(0,0,0,.10)'; g.fillRect(0, 125, W, 3); g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(0, 128, W, 2); // floor slab line
  for (let i = 0; i < Math.max(3, W / 40); i++) { const sx = rnd(0, W), sg = g.createLinearGradient(0, 0, 0, H); sg.addColorStop(0, 'rgba(30,25,20,.0)'); sg.addColorStop(0.5, 'rgba(30,25,20,.09)'); sg.addColorStop(1, 'rgba(30,25,20,.16)'); g.fillStyle = sg; g.fillRect(sx, 0, rnd(2, 5), H); } // rain streaks
  ge.fillStyle = '#000'; ge.fillRect(0, 0, W, H);
  const glass = (x, y, w, h, arch) => {
    const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#a9cdea'); gr.addColorStop(1, '#4f7ba3');
    g.fillStyle = '#f2efe6'; g.fillRect(x - 5, y - 5, w + 10, h + 10); g.fillStyle = gr; g.fillRect(x, y, w, h);
    g.fillStyle = '#f2efe6'; g.fillRect(x + w / 2 - 2, y, 4, h); g.fillRect(x, y + h / 2 - 2, w, 4); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x - 7, y + h + 5, w + 14, 5);
    if (Math.random() > 0.22) { ge.fillStyle = pick(['#ffd592', '#ffc978', '#ffe2b0']); ge.fillRect(x, y, w, h); ge.fillStyle = '#000'; ge.fillRect(x + w / 2 - 2, y, 4, h); ge.fillRect(x, y + h / 2 - 2, w, 4); }
  };
  if (kind === 'office') {
    for (const y of [48, 138]) { const gr = g.createLinearGradient(0, y, 0, y + 70); gr.addColorStop(0, '#9fd0ea'); gr.addColorStop(1, '#3d6f98'); g.fillStyle = gr; g.fillRect(14, y, W - 28, 70);
      g.fillStyle = '#e9eef2'; for (let x = 14; x < W - 14; x += 64) g.fillRect(x, y, 4, 70);
      ge.fillStyle = '#d9ecff'; for (let x = 18; x < W - 40; x += 64) { if (Math.random() > 0.3) ge.fillRect(x, y + 4, 56, 62); } }
  } else {
    const cols = 2 * Math.max(1, Math.floor(widthM / 5));
    for (let i = 0; i < cols; i++) { const cx = ((i + 0.5) * W) / cols; glass(cx - 36, 60, 72, 96); }
  }
  const m = new T.MeshStandardMaterial({ map: tex(c), emissiveMap: tex(e), emissive: lin(0xffd29a), emissiveIntensity: 0, roughness: 0.9 });
  windowMats.push(m); return m;
}

/* ---------------------------------------------------------------- world */
function label(text, w) {
  const c = cv(512, 128), g = c.getContext('2d'); g.fillStyle = 'rgba(10,16,32,.85)'; if (g.roundRect) { g.beginPath(); g.roundRect(8, 16, 496, 96, 40); g.fill(); } else g.fillRect(8, 16, 496, 96);
  g.fillStyle = '#f7f1e3'; g.font = 'bold 50px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 66);
  const s = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, fog: false })); s.scale.set(w, w / 4, 1); return s;
}
const box = (w, h, d, m) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.castShadow = o.receiveShadow = true; return o; };

function gableRoof(w, d, h, roofMat, gableMat) {
  const sh = new T.Shape(); sh.moveTo(-d / 2 - 0.45, 0); sh.lineTo(d / 2 + 0.45, 0); sh.lineTo(0, h); sh.closePath();
  const L = w + 0.9, geo = new T.ExtrudeGeometry(sh, { depth: L, bevelEnabled: false }); geo.translate(0, 0, -L / 2); geo.rotateY(Math.PI / 2);
  const m = new T.Mesh(geo, [gableMat, roofMat]); m.castShadow = true; m.receiveShadow = true; return m;
}

const STYLE = {
  home: { kind: 'house', base: '#eadcc0', roof: 0x9c3f33, gable: true },
  market: { kind: 'house', base: '#f1c987', roof: 0x2f6e4d, gable: true },
  chapel: { kind: 'house', base: '#f4efe6', roof: 0x55479e, gable: true },
  office: { kind: 'office', base: '#b7c3d3', roof: 0x3a4658, gable: false },
  hospital: { kind: 'house', base: '#f6f6f2', roof: 0x9aa3ad, gable: false },
  police: { kind: 'house', base: '#9fb4d6', roof: 0x2b3f66, gable: false },
  hotel: { kind: 'office', base: '#d8c7a4', roof: 0x4a3a2a, gable: false },
  party: { kind: 'office', base: '#6a4a8a', roof: 0x2a1a3a, gable: false },
};

function building(scene, s, boxes) {
  const H = s.h || 4;
  const st = STYLE[s.id], front = facade(s.w, st.kind, st.base), side = facade(s.d, st.kind, st.base);
  const top = std(0x777b82, 0.9), ground = std(0x333333, 1);
  if (s.h) [front, side].forEach((m) => { m.map.repeat.set(1, s.h / 4); m.emissiveMap.repeat.set(1, s.h / 4); });
  const body = new T.Mesh(new T.BoxGeometry(s.w, H, s.d), [side, side, top, ground, front, front]); body.position.set(s.x, H / 2, s.z); body.castShadow = body.receiveShadow = true; scene.add(body);
  const plinth = box(s.w + 0.3, 0.35, s.d + 0.3, std(0x8a877f, 0.95)); plinth.position.set(s.x, 0.17, s.z); scene.add(plinth);
  const roofMat = std(st.roof, 0.8);
  if (st.gable) { const r = gableRoof(s.w, s.d, 2.2, roofMat, std(parseInt(st.base.slice(1), 16), 0.9)); r.position.set(s.x, H, s.z); scene.add(r); }
  else { const slab = box(s.w + 0.5, 0.35, s.d + 0.5, roofMat); slab.position.set(s.x, H + 0.17, s.z); scene.add(slab); const par = box(s.w + 0.5, 0.5, 0.2, std(0xdddddd, 0.8)); par.position.set(s.x, H + 0.5, s.z + s.d / 2 + 0.25); scene.add(par); const par2 = par.clone(); par2.position.z = s.z - s.d / 2 - 0.25; scene.add(par2); }
  const dir = s.door[1] > s.z ? 1 : -1, dz = s.z + dir * (s.d / 2 + 0.06);
  const door = box(1.4, 2.4, 0.18, std(0x5a3b24, 0.6)); door.position.set(s.door[0], 1.55, dz); scene.add(door);
  const frame = box(1.8, 2.7, 0.14, std(0xf2efe6, 0.7)); frame.position.set(s.door[0], 1.7, dz - dir * 0.03); scene.add(frame);
  const step = box(2.4, 0.3, 0.9, std(0x9a978f, 0.9)); step.position.set(s.door[0], 0.15, dz + dir * 0.45); scene.add(step);
  boxes.push({ x: s.x, z: s.z, hw: s.w / 2 + 0.2, hd: s.d / 2 + 0.2 });
  const sign = label(s.name, 4.4); sign.position.set(s.x, (st.gable ? 7.4 : 6.4) + H - 4, s.z); scene.add(sign);
  // details per building
  if (s.id === 'home') {
    const ch = box(0.9, 2.2, 0.9, std(0x8a5a45, 0.9)); ch.position.set(s.x + 2, 5.6, s.z - 1); scene.add(ch);
    for (let i = -1; i <= 1; i += 2) { const fb = box(0.2, 0.5, 2.4, std(0x7a5230, 0.8)); fb.position.set(s.x + i * 2.6, 0.5, dz + dir * 0.9); fb.visible = false; }
    const mb = box(0.35, 0.3, 0.5, std(0xb02a2a, 0.5)); mb.position.set(s.x + 4.3, 1.1, s.z + dir * 3.8); scene.add(mb); const mp = box(0.1, 1, 0.1, std(0x555555)); mp.position.set(s.x + 4.3, 0.5, s.z + dir * 3.8); scene.add(mp);
  } else if (s.id === 'market') {
    const aw = new T.Mesh(new T.BoxGeometry(s.w, 0.15, 1.9), std(0xd9473a, 0.8)); aw.position.set(s.x, 3.3, dz + dir * 0.95); aw.rotation.x = dir * 0.22; aw.castShadow = true; scene.add(aw);
    for (let i = -3; i <= 3; i += 2) { const stripe = new T.Mesh(new T.BoxGeometry(s.w / 7, 0.17, 1.92), std(0xf5efe0, 0.8)); stripe.position.set(s.x + i * (s.w / 7), 3.3, dz + dir * 0.95); stripe.rotation.x = dir * 0.22; scene.add(stripe); }
    for (let i = 0; i < 3; i++) { const cr = box(0.9, 0.6, 0.9, std(0x9b6b3a, 0.9)); cr.position.set(s.x - s.w / 2 + 1 + i * 1.1, 0.3, dz + dir * 1.7); scene.add(cr); for (let k = 0; k < 4; k++) { const f = new T.Mesh(new T.SphereGeometry(0.18, 10, 8), std(pick([0xe94b3c, 0xf2a93b, 0x7ac74f]), 0.5)); f.position.set(cr.position.x + rnd(-0.25, 0.25), 0.7, cr.position.z + rnd(-0.25, 0.25)); scene.add(f); } }
  } else if (s.id === 'chapel') {
    const tw = box(1.8, 5, 1.8, std(0xf1ebe0, 0.9)); tw.position.set(s.x, 6.5, s.z + dir * (s.d / 2 - 0.5)); scene.add(tw);
    const sp = new T.Mesh(new T.ConeGeometry(1.5, 3, 4), std(0x55479e, 0.7)); sp.rotation.y = Math.PI / 4; sp.position.set(tw.position.x, 10.5, tw.position.z); sp.castShadow = true; scene.add(sp);
    const cm = new T.MeshStandardMaterial({ color: lin(0xfff2c8), emissive: lin(0xffd48a), emissiveIntensity: 0.6 }); windowMats.push(cm);
    const cv1 = new T.Mesh(new T.BoxGeometry(0.15, 1, 0.15), cm), cv2 = new T.Mesh(new T.BoxGeometry(0.6, 0.15, 0.15), cm); cv1.position.set(tw.position.x, 12.6, tw.position.z); cv2.position.set(tw.position.x, 12.8, tw.position.z); scene.add(cv1, cv2);
    boxes.push({ x: tw.position.x, z: tw.position.z, hw: 1, hd: 1 });
  } else if (s.id === 'hospital') {
    const cm = new T.MeshStandardMaterial({ color: lin(0xd62d2d), emissive: lin(0xff3030), emissiveIntensity: 0.8, roughness: 0.5 }); windowMats.push(cm);
    const a = new T.Mesh(new T.BoxGeometry(0.5, 1.8, 0.12), cm), b = new T.Mesh(new T.BoxGeometry(1.8, 0.5, 0.12), cm); a.position.set(s.x, 3, dz + dir * 0.12); b.position.copy(a.position); scene.add(a, b);
  } else if (s.id === 'police') {
    const lm = new T.MeshStandardMaterial({ color: lin(0x2a6bff), emissive: lin(0x3a7bff), emissiveIntensity: 2.2 }); windowMats.push(lm);
    const bar = new T.Mesh(new T.BoxGeometry(2.4, 0.35, 0.35), lm); bar.position.set(s.x, 4.8, dz + dir * 0.2); scene.add(bar);
    const pole = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 6, 8), std(0xcccccc, 0.4, 0.8)); pole.position.set(s.x + s.w / 2 - 0.6, 3, dz + dir * 1.2); scene.add(pole);
  } else if (s.id === 'office') {
    const ac = box(1.6, 0.8, 1.2, std(0xaaaaaa, 0.6, 0.4)); ac.position.set(s.x - 1, 4.8, s.z); scene.add(ac);
  }
}

function car(color, alongX) {
  const g = new T.Group(), paint = std(color, 0.3, 0.6), dark = std(0x141b26, 0.15, 0.7), tyre = std(0x111111, 0.9);
  const b = box(4.2, 0.7, 1.85, paint); b.position.y = 0.65; g.add(b);
  const cab = box(2.2, 0.65, 1.65, dark); cab.position.set(-0.2, 1.3, 0); g.add(cab);
  const roof = box(2.0, 0.08, 1.6, paint); roof.position.set(-0.2, 1.66, 0); g.add(roof);
  [[1.3, 0.95], [1.3, -0.95], [-1.3, 0.95], [-1.3, -0.95]].forEach(([x, z]) => { const w = new T.Mesh(new T.CylinderGeometry(0.38, 0.38, 0.3, 14), tyre); w.rotation.x = Math.PI / 2; w.position.set(x, 0.38, z); w.castShadow = true; g.add(w); });
  const hl = new T.MeshStandardMaterial({ color: lin(0xfff4d0), emissive: lin(0xfff0c0), emissiveIntensity: 0.3 }), tl = new T.MeshStandardMaterial({ color: lin(0xaa1111), emissive: lin(0xff2020), emissiveIntensity: 0.6 }); windowMats.push(hl, tl);
  [-0.65, 0.65].forEach((z) => { const h = new T.Mesh(new T.BoxGeometry(0.1, 0.2, 0.35), hl); h.position.set(2.1, 0.7, z); g.add(h); const t = new T.Mesh(new T.BoxGeometry(0.1, 0.2, 0.35), tl); t.position.set(-2.1, 0.7, z); g.add(t); });
  if (!alongX) g.rotation.y = Math.PI / 2; return g;
}

function lamp(scene, x, z, glowMap) {
  const pole = new T.Mesh(new T.CylinderGeometry(0.07, 0.1, 5.4, 8), std(0x30343c, 0.5, 0.7)); pole.position.set(x, 2.7, z); pole.castShadow = true; scene.add(pole);
  const hm = new T.MeshStandardMaterial({ color: lin(0xfff2cf), emissive: lin(0xffd58a), emissiveIntensity: 0.1 });
  const head = new T.Mesh(new T.SphereGeometry(0.26, 12, 10), hm); head.position.set(x, 5.55, z); scene.add(head);
  const gm = new T.SpriteMaterial({ map: glowMap, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, fog: false });
  const gl = new T.Sprite(gm); gl.scale.set(4.4, 4.4, 1); gl.position.set(x, 5.55, z); scene.add(gl);
  lamps.push({ hm, gm });
}

function tree(scene, boxes, x, z) {
  const t = new T.Group(), s = rnd(0.85, 1.35), trunk = std(0x5e4129, 0.95);
  const tr = new T.Mesh(new T.CylinderGeometry(0.22, 0.34, 2.2, 8), trunk); tr.position.y = 1.1; tr.castShadow = true; t.add(tr);
  if (Math.random() < 0.4) { [[3.6, 1.6, 0x2c6b3a], [2.9, 1.3, 0x347a43], [2.2, 1.1, 0x3d8a4c]].forEach(([y, r, c]) => { const k = new T.Mesh(new T.ConeGeometry(r * 1.1, 2.1, 9), std(c, 0.85)); k.position.y = y; k.castShadow = true; t.add(k); }); }
  else { [[0, 3.6, 0, 1.5], [0.8, 3.2, 0.3, 1.1], [-0.7, 3.3, -0.3, 1.15], [0.1, 4.5, -0.2, 1.0]].forEach(([dx, y, dz, r]) => { const k = new T.Mesh(new T.IcosahedronGeometry(r, 1), std(pick([0x3b8f45, 0x4a9d4f, 0x2f7f3f]), 0.85)); k.position.set(dx, y, dz); k.castShadow = true; t.add(k); }); }
  t.position.set(x, 0, z); t.scale.setScalar(s); t.rotation.y = rnd(0, 6); scene.add(t); boxes.push({ x, z, hw: 0.5, hd: 0.5 });
}

function buildWorld(scene, SPOTS, boxes, doorRings) {
  const ground = new T.Mesh(new T.PlaneGeometry(240, 240), new T.MeshStandardMaterial({ map: grassTex(), roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const rd = (x, z, w, d, v, y) => { const m = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshStandardMaterial({ map: roadTex(v, v ? d : w), roughness: 0.95 })); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; scene.add(m); };
  [[0, -6], [0, 6]].forEach(([x, z]) => rd(x, z, 90, 4, false, 0.02)); [[-9, 0], [9, 0]].forEach(([x, z]) => rd(x, z, 4, 90, true, 0.035));
  // sidewalks, split so they never cross another road
  const walk = (x, z, w, d) => { const m = new T.Mesh(new T.BoxGeometry(w, 0.14, d), new T.MeshStandardMaterial({ map: concreteTex(), roughness: 0.95 })); m.position.set(x, 0.07, z); m.receiveShadow = true; scene.add(m); };
  [-6, 6].forEach((rz) => [-1, 1].forEach((sd) => { const z = rz + sd * 2.9; [[-45, -11], [-7, 7], [11, 45]].forEach(([a, b]) => walk((a + b) / 2, z, b - a, 1.4)); }));
  [-9, 9].forEach((rx) => [-1, 1].forEach((sd) => { const x = rx + sd * 2.9; [[-45, -8], [-4, 4], [8, 45]].forEach(([a, b]) => walk(x, (a + b) / 2, 1.4, b - a)); }));
  const plaza = new T.Mesh(new T.CircleGeometry(6.5, 40), new T.MeshStandardMaterial({ map: concreteTex(), roughness: 0.95 })); plaza.material.map.repeat.set(6, 6); plaza.rotation.x = -Math.PI / 2; plaza.position.y = 0.025; plaza.receiveShadow = true; scene.add(plaza);

  SPOTS.forEach((s) => {
    if (s.w) building(scene, s, boxes);
    const ring = new T.Mesh(new T.RingGeometry(0.9, 1.25, 32), new T.MeshBasicMaterial({ color: new T.Color(2.2, 1.6, 0.5), side: T.DoubleSide, transparent: true, opacity: 0.8, fog: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(s.door[0], 0.2, s.door[1]); scene.add(ring); doorRings.push(ring);
  });
  // park: pond with stone rim, benches
  const rim = new T.Mesh(new T.CylinderGeometry(2.9, 3, 0.35, 32), std(0x8d8b84, 0.9)); rim.position.set(0, 0.18, -1); rim.receiveShadow = true; scene.add(rim);
  const water = new T.Mesh(new T.CircleGeometry(2.6, 32), new T.MeshStandardMaterial({ color: lin(0x3f9fd0), roughness: 0.08, metalness: 0.5 })); water.rotation.x = -Math.PI / 2; water.position.set(0, 0.37, -1); scene.add(water);
  const fountain = new T.Mesh(new T.CylinderGeometry(0.35, 0.5, 1.3, 12), std(0xb5b3ab, 0.8)); fountain.position.set(0, 0.9, -1); fountain.castShadow = true; scene.add(fountain);
  boxes.push({ x: 0, z: -1, hw: 2.9, hd: 2.9 });
  [[-3.8, 2.6, 0], [3.8, 2.6, 0], [0, -5, Math.PI / 2]].forEach(([x, z, r]) => { const bn = new T.Group(); const seat = box(2, 0.12, 0.6, std(0x8a5a30, 0.7)); seat.position.y = 0.5; const back = box(2, 0.5, 0.1, std(0x8a5a30, 0.7)); back.position.set(0, 0.85, -0.28); [-0.8, 0.8].forEach((lx) => { const lg = box(0.1, 0.5, 0.5, std(0x333333, 0.5, 0.7)); lg.position.set(lx, 0.25, 0); bn.add(lg); }); bn.add(seat, back); bn.position.set(x, 0, z); bn.rotation.y = r; scene.add(bn); });
  // lamps along the roads
  const gm = glowTex(); [-30, -20, 20, 30].forEach((x) => { lamp(scene, x, -8.9, gm); lamp(scene, x, 8.9, gm); });
  [-30, -20, 20, 30].forEach((z) => { lamp(scene, -11.9, z, gm); lamp(scene, 11.9, z, gm); }); [-14, 14].forEach((x) => { lamp(scene, x, -3.1, gm); lamp(scene, x, 3.1, gm); });
  // parked cars
  [[-24, 8.05, 0xd8342b, true], [24, -8.05, 0x2f6fd8, true], [-12.05, -24, 0xe2e2e2, false], [12.05, 24, 0x2a2f38, false], [-30, -8.05, 0xf2b630, true]].forEach(([x, z, c, ax]) => { const cr = car(c, ax); cr.position.set(x, 0, z); scene.add(cr); boxes.push({ x, z, hw: ax ? 2.2 : 1.05, hd: ax ? 1.05 : 2.2 }); });
  // trees, bushes, flowers
  let n = 0, guard = 0;
  while (n < 60 && guard++ < 800) {
    const x = rnd(-52, 52), z = rnd(-52, 52);
    if (SPOTS.some((s) => Math.hypot(x - s.x, z - s.z) < 9) || Math.abs(Math.abs(x) - 9) < 4.5 || Math.abs(Math.abs(z) - 6) < 4.5 || Math.hypot(x, z) < 8) continue;
    tree(scene, boxes, x, z); n++;
  }
  for (let i = 0; i < 70; i++) { const x = rnd(-50, 50), z = rnd(-50, 50); if (Math.abs(Math.abs(x) - 9) < 4 || Math.abs(Math.abs(z) - 6) < 4 || SPOTS.some((s) => s.w && Math.abs(x - s.x) < s.w / 2 + 1.5 && Math.abs(z - s.z) < s.d / 2 + 1.5)) continue;
    if (Math.random() < 0.55) { const b = new T.Mesh(new T.IcosahedronGeometry(rnd(0.5, 0.9), 1), std(pick([0x3f8f45, 0x2f7a3a, 0x4f9d4a]), 0.9)); b.position.set(x, 0.4, z); b.castShadow = true; scene.add(b); }
    else { const f = new T.Mesh(new T.SphereGeometry(0.14, 8, 6), std(pick([0xf2c14e, 0xe86a8a, 0xffffff, 0xb07be8]), 0.6)); f.position.set(x, 0.16, z); scene.add(f); } }
  // house garden: fence + flowers
  const hs = SPOTS.find((s) => s.id === 'home');
  for (let i = -4; i <= 4; i++) { const p = box(0.08, 0.9, 0.08, std(0xf2efe6, 0.7)); p.position.set(hs.x + i * 0.9, 0.45, hs.z + 5.2); scene.add(p); }
  const rail = box(8.2, 0.08, 0.06, std(0xf2efe6, 0.7)); rail.position.set(hs.x, 0.7, hs.z + 5.2); scene.add(rail);
  for (let i = 0; i < 14; i++) { const f = new T.Mesh(new T.SphereGeometry(0.12, 8, 6), std(pick([0xe86a8a, 0xf2c14e, 0xb07be8]), 0.6)); f.position.set(hs.x + rnd(-3.4, 3.4), 0.15, hs.z + 3.9 + rnd(-0.3, 0.3)); scene.add(f); }
}

/* ---------------------------------------------------------------- people */
function makePerson(o) {
  const g = new T.Group(), skin = std(o.skin, 0.55), top = std(o.shirt, 0.75), bottom = std(o.pants || 0x2b3a5c, 0.8), hair = std(o.hair, 0.6), shoe = std(0x1c1c1c, 0.6), white = std(0xf5f5f5, 0.3), dark = std(0x120d0a, 0.3);
  const add = (geo, m, x, y, z, s) => { const me = new T.Mesh(geo, m); me.position.set(x, y, z); me.castShadow = true; if (s) me.scale.set(s[0], s[1], s[2]); g.add(me); return me; };
  add(new T.CylinderGeometry(0.28, o.female ? 0.32 : 0.27, 0.74, 16), top, 0, 1.17, 0);
  add(new T.SphereGeometry(0.3, 14, 10), top, 0, 1.52, 0, [1, 0.5, 0.75]);                                  // shoulders
  add(new T.CylinderGeometry(0.28, 0.3, 0.2, 14), bottom, 0, 0.82, 0);                                       // hips
  add(new T.CylinderGeometry(0.075, 0.085, 0.14, 10), skin, 0, 1.6, 0);                                      // neck
  const head = add(new T.SphereGeometry(0.22, 24, 18), skin, 0, 1.8, 0, [0.92, 1.06, 0.98]); g.remove(head);
  const hg = new T.Group(); hg.position.set(0, 1.8, 0); g.add(hg); hg.add(head); head.position.set(0, 0, 0);
  const hadd = (geo, m, x, y, z, s) => { const me = new T.Mesh(geo, m); me.position.set(x, y, z); if (s) me.scale.set(s[0], s[1], s[2]); me.castShadow = true; hg.add(me); return me; };
  hadd(new T.SphereGeometry(0.225, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52), hair, 0, 0.02, -0.01, [0.98, 1.04, 1.02]);
  if (o.female) { hadd(new T.BoxGeometry(0.44, 0.52, 0.12), hair, 0, -0.2, -0.17); hadd(new T.SphereGeometry(0.09, 10, 8), hair, 0.1, 0.17, -0.2); }
  else hadd(new T.BoxGeometry(0.4, 0.07, 0.2), hair, 0, 0.19, 0.08);
  [-0.085, 0.085].forEach((x) => { hadd(new T.SphereGeometry(0.036, 12, 8), white, x, 0.02, 0.19, [1, 0.8, 0.5]); hadd(new T.SphereGeometry(0.02, 10, 8), dark, x, 0.02, 0.215); hadd(new T.BoxGeometry(0.075, 0.015, 0.02), hair, x, 0.08, 0.205); hadd(new T.SphereGeometry(0.035, 8, 6), skin, x * 2.6, -0.02, 0, [0.5, 1, 0.8]); });
  hadd(new T.SphereGeometry(0.03, 8, 6), skin, 0, -0.03, 0.215, [0.9, 1.2, 1]);
  hadd(new T.BoxGeometry(0.07, 0.012, 0.02), std(0x7a2f2f, 0.5), 0, -0.1, 0.205);
  const leg = (x) => { const p = new T.Group(); p.position.set(x, 0.78, 0); const u = new T.Mesh(new T.CylinderGeometry(0.1, 0.085, 0.8, 12), bottom); u.position.y = -0.4; u.castShadow = true; p.add(u); const s = new T.Mesh(new T.BoxGeometry(0.17, 0.1, 0.32), shoe); s.position.set(0, -0.8, 0.05); s.castShadow = true; p.add(s); g.add(p); return p; };
  const arm = (x) => { const p = new T.Group(); p.position.set(x, 1.46, 0); const u = new T.Mesh(new T.CylinderGeometry(0.06, 0.05, 0.6, 10), top); u.position.y = -0.3; u.castShadow = true; p.add(u); const h = new T.Mesh(new T.SphereGeometry(0.06, 10, 8), skin); h.position.y = -0.63; p.add(h); g.add(p); return p; };
  const belly = new T.Mesh(new T.SphereGeometry(0.3, 16, 12), top); belly.position.set(0, 1.0, 0.16); belly.scale.setScalar(0.001); g.add(belly);
  g.userData = { legL: leg(-0.11), legR: leg(0.11), armL: arm(-0.37), armR: arm(0.37), belly, hairMat: hair, head: hg };
  g.scale.setScalar(o.scale || 1); return g;
}

/* ---------------------------------------------------------------- sky, light, post-processing */
const GradeShader = {
  uniforms: { tDiffuse: { value: null }, exposure: { value: 0.8 }, vig: { value: 0.45 }, time: { value: 0 }, sat: { value: 1.1 }, tint: { value: new T.Vector3(1, 1, 1) } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float exposure,vig,time,sat; uniform vec3 tint; varying vec2 vUv;
    vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.0,1.0); }
    float rnd(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    void main(){ vec3 c=texture2D(tDiffuse,vUv).rgb*exposure*tint; c=aces(c);
      float l=dot(c,vec3(0.2126,0.7152,0.0722)); c=mix(vec3(l),c,sat); c=pow(c,vec3(1.0/2.2));
      vec2 q=vUv-0.5; c*=clamp(1.0-dot(q,q)*vig*2.2,0.0,1.0);
      c+=(rnd(vUv*vec2(1920.0,1080.0)+time)-0.5)*0.02; gl_FragColor=vec4(c,1.0); }`,
};

function setup(renderer, scene, camera) {
  const api = { quality: 'high' };
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  const hemi = new T.HemisphereLight(0xbcd6ff, 0x4a5a3a, 0.6); scene.add(hemi);
  const sun = new T.DirectionalLight(0xfff0d8, 3); sun.castShadow = true; sun.shadow.mapSize.set(window.ZURI_LITE ? 1024 : 2048, window.ZURI_LITE ? 1024 : 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 120 }); scene.add(sun, sun.target);
  const moon = new T.DirectionalLight(0x7f9bff, 0); scene.add(moon, moon.target);
  const sky = new T.Sky(); sky.scale.setScalar(3200); scene.add(sky);
  const su = sky.material.uniforms; su.turbidity.value = 7; su.rayleigh.value = 2; su.mieCoefficient.value = 0.005; su.mieDirectionalG.value = 0.82;
  const sunVec = new T.Vector3();
  const sg = new T.BufferGeometry(), pos = new Float32Array(900 * 3);
  for (let i = 0; i < 900; i++) { const u = rnd(0, Math.PI * 2), v = rnd(0.08, 1.4), r = 2800; pos.set([Math.cos(u) * Math.cos(v) * r, Math.sin(v) * r, Math.sin(u) * Math.cos(v) * r], i * 3); }
  sg.setAttribute('position', new T.BufferAttribute(pos, 3));
  const stars = new T.Points(sg, new T.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })); scene.add(stars);
  const clouds = [], ct = cloudTex();
  for (let i = 0; i < 14; i++) { const m = new T.SpriteMaterial({ map: ct, transparent: true, opacity: 0.7, depthWrite: false, fog: false }), s = new T.Sprite(m); s.scale.set(rnd(140, 260), rnd(50, 90), 1); s.position.set(rnd(-900, 900), rnd(120, 260), rnd(-1100, -200)); scene.add(s); clouds.push({ s, m, sp: rnd(0.4, 1.4) }); }

  const w0 = innerWidth, h0 = innerHeight;
  const rt = new T.WebGLRenderTarget(w0, h0, { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter });
  const composer = new T.EffectComposer(renderer, rt);
  composer.addPass(new T.RenderPass(scene, camera));
  const bloom = new T.UnrealBloomPass(new T.Vector2(w0, h0), 0.32, 0.65, 1.0); composer.addPass(bloom);
  const grade = new T.ShaderPass(GradeShader); composer.addPass(grade);
  const fxaa = new T.ShaderPass(T.FXAAShader); composer.addPass(fxaa);

  api.setSize = (w, h) => {
    const pr = renderer.getPixelRatio(); composer.setPixelRatio(pr); composer.setSize(w, h);
    fxaa.material.uniforms.resolution.value.set(1 / (w * pr), 1 / (h * pr));
  };
  api.setQuality = (q) => {
    api.quality = q;
    renderer.setPixelRatio(q === 'high' ? Math.min(devicePixelRatio, 2) : 1);
    const s = q === 'high' ? 2048 : 1024; sun.shadow.mapSize.set(s, s); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
    stars.visible = q === 'high'; api.setSize(innerWidth, innerHeight);
  };
  const day = new T.Color(0xb7d3ee), dusk = new T.Color(0xe9a577), night = new T.Color(0x0a1128), fogC = new T.Color(), hemiSky = new T.Color(), tmp = new T.Color();
  let expo = 0.8;
  api.update = (hour, p, dt) => {
    const ang = ((hour - 6) / 12) * Math.PI, el = Math.sin(ang);
    sunVec.set(Math.cos(ang) * 0.9, el, 0.45).normalize(); su.sunPosition.value.copy(sunVec);
    const nightF = T.MathUtils.clamp(-el * 5 + 0.15, 0, 1), duskF = T.MathUtils.clamp(1 - Math.abs(el) * 4.5, 0, 1), dayF = T.MathUtils.clamp(el * 4, 0, 1), lampsOn = T.MathUtils.clamp((0.12 - el) * 6, 0, 1);
    sun.position.set(p.x + sunVec.x * 45, p.y + Math.max(8, sunVec.y * 45), p.z + sunVec.z * 45); sun.target.position.set(p.x, 0, p.z);
    sun.color.setRGB(1, 0.62 + 0.36 * T.MathUtils.clamp(el * 2.5, 0, 1), 0.38 + 0.52 * T.MathUtils.clamp(el * 2.5, 0, 1));
    sun.intensity = 3.4 * T.MathUtils.smoothstep(el, -0.02, 0.22);
    moon.position.set(p.x - 20, p.y + 40, p.z + 15); moon.target.position.set(p.x, 0, p.z); moon.intensity = 0.55 * nightF;
    hemiSky.copy(day).lerp(night, nightF); hemi.color.copy(hemiSky).lerp(new T.Color(0x5a79c0), nightF * 0.5); hemi.groundColor.set(0x4a5a3a).lerp(new T.Color(0x070b14), nightF); hemi.intensity = 0.28 + 0.42 * dayF + 0.2 * nightF;
    fogC.copy(day).lerp(night, nightF); tmp.copy(dusk); fogC.lerp(tmp, duskF * 0.7); scene.fog.color.copy(fogC);
    expo = 0.62 + 0.28 * dayF + 0.22 * nightF; grade.uniforms.exposure.value = expo; grade.uniforms.time.value = (grade.uniforms.time.value + dt * 7) % 100;
    grade.uniforms.tint.value.set(1 + 0.05 * duskF, 1, 1 - 0.07 * duskF + 0.06 * nightF);
    windowMats.forEach((m) => { if (m.emissiveMap) m.emissiveIntensity = 2.4 * lampsOn; });
    lamps.forEach((l) => { l.hm.emissiveIntensity = 0.15 + 4 * lampsOn; l.gm.opacity = 0.95 * lampsOn; });
    stars.material.opacity = nightF * 0.95; stars.position.set(camera.position.x, 0, camera.position.z);
    clouds.forEach((c) => { c.s.position.x += c.sp * dt; if (c.s.position.x > 1000) c.s.position.x = -1000; c.m.opacity = 0.75 * (0.25 + 0.75 * (1 - nightF)); c.m.color.copy(fogC).lerp(new T.Color(1, 1, 1), 0.5 * dayF); });
    sky.position.set(camera.position.x, 0, camera.position.z);
    if (api.post) { try { api.post({ sun, hemi, moon, grade, clouds, su, sky, scene, camera, fogC, nightF, dayF, duskF, dt }); } catch (e) { /* weather is optional */ } }
  };
  api.render = () => {
    if (api.quality === 'high') { renderer.toneMapping = T.NoToneMapping; renderer.outputEncoding = T.LinearEncoding; composer.render(); }
    else { renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = expo * 0.8; renderer.outputEncoding = T.sRGBEncoding; renderer.render(scene, camera); }
  };
  api.sun = sun;
  return api;
}

return { setup, buildWorld, makePerson, label, car, lamp, tree, facade, glowTex, roadTex, concreteTex, grassTex, std, lin, windowMats, lampsList: lamps };
})();
