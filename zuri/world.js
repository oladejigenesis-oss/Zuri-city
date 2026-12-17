// ZW: builds the family house (set), the bank office, the supermarket and the whole of Zuri City.
const ZW = (() => {
'use strict';
const T = THREE, S = GFX.std, lin = GFX.lin;
const rnd = (a, b) => a + Math.random() * (b - a), pick = (a) => a[Math.floor(Math.random() * a.length)];
const mk = (parent, w, h, d, mat, x, y, z, shadow = true) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m; };
const canvasTex = (w, h, draw, rx = 1, ry = 1) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const woodTex = (rx, ry) => canvasTex(256, 256, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = ['#a9784a', '#9c6c40', '#b4824f', '#a07046'][i % 4]; g.fillRect(0, i * 32, w, 31); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, i * 32 + 31, w, 1); } }, rx, ry);
const sign = (text, w, h, bg = '#12306b', fg = '#ffffff', font = 'bold 54px system-ui, sans-serif') => { const t = canvasTex(512, Math.round(512 * h / w), (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(8, 8, W - 16, H - 16); g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W / 2, H / 2 + 3); }); const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: new T.Color(0.55, 0.55, 0.55), roughness: 0.6 })); return m; };
const glowMat = (hex, i = 1) => new T.MeshStandardMaterial({ color: lin(hex), emissive: lin(hex), emissiveIntensity: i, roughness: 0.4 });
const plight = (parent, hex, i, dist, x, y, z) => { const l = new T.PointLight(lin(hex), i, dist, 1.4); l.position.set(x, y, z); parent.add(l); return l; };

/* ============================================================ the family house (a film set, open at the back) */
function house(scene, ox, oz) {
  const g = new T.Group(); g.position.set(ox, 0, oz); scene.add(g);
  const wall = S(0xf1e6d2, 0.92), trim = S(0xffffff, 0.7), floor = new T.MeshStandardMaterial({ map: woodTex(4, 3), roughness: 0.65 }), roofM = S(0x8a3a2c, 0.85), dark = S(0x30343c, 0.6), wood = S(0x7a5230, 0.7);
  const ground = new T.Mesh(new T.PlaneGeometry(260, 260), new T.MeshStandardMaterial({ map: GFX.grassTex(), roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; ground.receiveShadow = true; g.add(ground);
  const road = new T.Mesh(new T.PlaneGeometry(260, 10), new T.MeshStandardMaterial({ map: GFX.roadTex(false, 260), roughness: 0.95 })); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.01, -24); g.add(road);
  mk(g, 15, 0.3, 10, S(0xbdb7a8, 0.95), 0, -0.1, 0); mk(g, 14, 0.2, 9, floor, 0, 0.1, 0, false);
  mk(g, 10.2, 0.2, 9, floor, 1.9, 3.0, 0); mk(g, 4, 0.2, 1.4, floor, -5, 3.0, -3.8);           // upstairs slab and landing
  mk(g, 15, 0.3, 10.6, roofM, 0, 6.15, 0);                                                      // roof
  mk(g, 14.4, 6, 0.3, wall, 0, 3, -4.65); mk(g, 0.3, 6, 9.6, wall, -7.15, 3, 0); mk(g, 0.3, 6, 9.6, wall, 7.15, 3, 0);   // front + side walls
  mk(g, 0.2, 3, 4.2, wall, 1.05, 4.5, -2.4); mk(g, 0.2, 3, 3, wall, -3.1, 1.5, -2.9);                                  // partitions
  const win = (x, y) => { const f = mk(g, 2.2, 1.8, 0.1, trim, x, y, -4.46, false); const p = new T.Mesh(new T.PlaneGeometry(1.9, 1.5), new T.MeshStandardMaterial({ color: lin(0xcfe6ff), emissive: lin(0xbcd8ff), emissiveIntensity: 0.85 })); p.position.set(x, y, -4.4); g.add(p); };
  win(-1.2, 1.9); win(4.4, 1.9); win(-1.4, 4.9); win(4.4, 4.9);
  const door = mk(g, 1.5, 2.4, 0.12, wood, 1.6, 1.3, -4.78, false); mk(g, 1.8, 2.6, 0.1, trim, 1.6, 1.4, -4.74, false);
  const hs = sign('12', 0.5, 0.35, '#ffffff', '#222222', 'bold 200px sans-serif'); hs.position.set(2.7, 2.3, -4.83); hs.rotation.y = Math.PI; g.add(hs);
  for (let i = -3; i <= 3; i++) mk(g, 0.08, 0.9, 0.08, trim, i * 2.2 + 0.3, 0.45, -11, false); mk(g, 15.5, 0.08, 0.06, trim, 0.3, 0.75, -11, false);
  // trees and bush in the garden
  [[-10, -9], [11, -8], [-12, 6], [13, 5]].forEach(([x, z]) => { const t = new T.Group(); mk(t, 0.45, 3, 0.45, S(0x5e4129), 0, 1.5, 0); const c = new T.Mesh(new T.IcosahedronGeometry(2, 1), S(0x3b8f45, 0.9)); c.position.y = 4; c.castShadow = true; t.add(c); t.position.set(x, 0, z); g.add(t); });
  // ---- ground floor furniture
  const sofa = new T.Group(); mk(sofa, 3.2, 0.5, 1.1, S(0x4a6b8a, 0.9), 0, 0.5, 0); mk(sofa, 3.2, 0.8, 0.3, S(0x4a6b8a, 0.9), 0, 0.9, -0.45); mk(sofa, 0.3, 0.7, 1.1, S(0x3d5a76, 0.9), -1.5, 0.75, 0); mk(sofa, 0.3, 0.7, 1.1, S(0x3d5a76, 0.9), 1.5, 0.75, 0); sofa.position.set(4.2, 0.1, -3.4); g.add(sofa);
  mk(g, 2.2, 0.04, 1.4, S(0xb2453a, 0.95), 4.2, 0.13, -1.2, false); mk(g, 1.2, 0.4, 0.7, wood, 4.2, 0.32, -1.2);
  const tv = new T.Group(); mk(tv, 0.2, 0.5, 2.0, wood, 0, 0.35, 0); const scr = mk(tv, 0.06, 1.0, 1.8, new T.MeshStandardMaterial({ color: 0x050608, emissive: lin(0x203050), emissiveIntensity: 0.4 }), -0.05, 1.25, 0, false); tv.position.set(6.7, 0.1, -1.2); g.add(tv);
  const tvLight = plight(g, 0x6aa8ff, 0.5, 6, 6, 1.6, -1.2);
  const lampS = new T.Group(); mk(lampS, 0.08, 1.5, 0.08, dark, 0, 0.75, 0); const sh = mk(lampS, 0.5, 0.4, 0.5, glowMat(0xffe0a0, 0.8), 0, 1.6, 0, false); lampS.position.set(6.3, 0.1, -3.7); g.add(lampS);
  // kitchen
  mk(g, 4.1, 0.9, 0.7, S(0xe8e8e4, 0.6), -1, 0.55, -4.1); mk(g, 4.1, 0.06, 0.8, S(0x35383e, 0.4, 0.2), -1, 1.03, -4.1); mk(g, 0.7, 0.05, 0.4, S(0xb0b4bc, 0.2, 0.9), -0.2, 1.08, -4.1);
  const fridge = new T.Group(); mk(fridge, 1.1, 2.1, 0.9, S(0xf2f2f2, 0.35, 0.3), 0, 1.05, 0); const fdoor = new T.Group(); mk(fdoor, 1.05, 2.0, 0.08, S(0xe6e6e6, 0.35, 0.3), 0.52, 0, 0); fdoor.position.set(-0.52, 1.05, 0.46); fridge.add(fdoor); fdoor.rotation.y = -0.55;
  [0.5, 1.1, 1.65].forEach((y, i) => { for (let k = 0; k < 4; k++) mk(fridge, 0.18, 0.22, 0.18, S(pick([0xe94b3c, 0x7ac74f, 0xf2c14e, 0xffffff, 0x3f7fd0]), 0.6), -0.35 + k * 0.23, y + 0.15, 0.3, false); mk(fridge, 1.0, 0.03, 0.8, S(0xdddddd, 0.4), 0, y, 0.0, false); });
  fridge.position.set(-3.4, 0.1, -3.6); fridge.userData.door = fdoor; g.add(fridge);
  const table = new T.Group(); mk(table, 2.6, 0.1, 1.4, wood, 0, 0.8, 0); [[-1.2, -0.6], [1.2, -0.6], [-1.2, 0.6], [1.2, 0.6]].forEach(([x, z]) => mk(table, 0.1, 0.75, 0.1, wood, x, 0.4, z));
  [-0.9, 0, 0.9].forEach((x) => [-0.4, 0.4].forEach((z) => { const p = new T.Mesh(new T.CylinderGeometry(0.2, 0.17, 0.03, 20), S(0xffffff, 0.3)); p.position.set(x, 0.87, z); table.add(p); const cup = new T.Mesh(new T.CylinderGeometry(0.06, 0.05, 0.1, 12), S(pick([0xd94a4a, 0x3f7fd0, 0xf2c14e]), 0.4)); cup.position.set(x + 0.22, 0.92, z - 0.1); table.add(cup); }));
  const bowl = new T.Mesh(new T.SphereGeometry(0.22, 14, 8, 0, 6.3, 0, 1.5), S(0xf0f0f0, 0.3)); bowl.position.set(0, 0.88, 0); table.add(bowl); [0xe94b3c, 0xf2a93b, 0x7ac74f].forEach((c, i) => { const f = new T.Mesh(new T.SphereGeometry(0.09, 10, 8), S(c, 0.5)); f.position.set(-0.08 + i * 0.08, 0.98, 0); table.add(f); });
  table.position.set(-0.7, 0.1, 0.3); g.add(table);
  [[-1.5, -0.3], [-0.7, -0.3], [0.1, -0.3], [-1.5, 1.0], [-0.7, 1.0], [0.1, 1.0]].forEach(([x, z]) => { const ch = new T.Group(); mk(ch, 0.5, 0.06, 0.5, wood, 0, 0.5, 0); mk(ch, 0.5, 0.6, 0.06, wood, 0, 0.82, z < 0.5 ? -0.22 : 0.22); [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]].forEach(([a, b]) => mk(ch, 0.05, 0.5, 0.05, wood, a, 0.25, b)); ch.position.set(x - 0.0, 0.1, z + 0.3); g.add(ch); });
  const pl = new T.Mesh(new T.CylinderGeometry(0.25, 0.2, 0.5, 10), S(0xb0653c, 0.8)); pl.position.set(-6.4, 0.35, 2.8); g.add(pl); const pf = new T.Mesh(new T.IcosahedronGeometry(0.5, 1), S(0x2f8f45, 0.8)); pf.position.set(-6.4, 1.0, 2.8); g.add(pf);
  // stairs
  for (let i = 0; i < 10; i++) mk(g, 3.2, 0.3, 0.65, wood, -5.3, 0.25 + i * 0.3, 3.2 - i * 0.7 - 0.1);
  // ---- upstairs furniture
  const bed = new T.Group(); mk(bed, 2.2, 0.5, 2.6, wood, 0, 0.25, 0); mk(bed, 2.1, 0.3, 2.3, S(0xf4f0e8, 0.95), 0, 0.65, 0.05); mk(bed, 2.1, 0.12, 1.5, S(0x3a6f9a, 0.95), 0, 0.82, 0.55); mk(bed, 0.7, 0.2, 0.4, S(0xffffff, 0.95), -0.5, 0.9, -0.9); mk(bed, 0.7, 0.2, 0.4, S(0xffffff, 0.95), 0.5, 0.9, -0.9); mk(bed, 2.3, 1.2, 0.15, wood, 0, 0.9, -1.35); bed.position.set(4.6, 3.1, -3.0); g.add(bed);
  const cradle = new T.Group(); mk(cradle, 1.0, 0.1, 0.6, wood, 0, 0.5, 0); mk(cradle, 1.0, 0.3, 0.06, wood, 0, 0.7, 0.3); mk(cradle, 1.0, 0.3, 0.06, wood, 0, 0.7, -0.3); mk(cradle, 0.06, 0.3, 0.6, wood, -0.5, 0.7, 0); mk(cradle, 0.06, 0.3, 0.6, wood, 0.5, 0.7, 0); mk(cradle, 0.9, 0.08, 0.5, S(0xf6c6d4, 0.95), 0, 0.58, 0); [-0.4, 0.4].forEach((x) => mk(cradle, 0.06, 0.5, 0.06, wood, x, 0.25, 0)); cradle.position.set(2.3, 3.1, -2.7); g.add(cradle);
  const bed2 = new T.Group(); mk(bed2, 1.2, 0.4, 2.2, wood, 0, 0.2, 0); mk(bed2, 1.1, 0.2, 2.0, S(0x6aa05a, 0.95), 0, 0.5, 0); bed2.position.set(-1.8, 3.1, -3.1); g.add(bed2);
  mk(g, 1.6, 0.06, 0.7, wood, 0.2, 3.9, -4.2); mk(g, 0.8, 2.0, 0.7, wood, 6.4, 4.1, 0.2); mk(g, 0.8, 2.0, 0.7, wood, -2.7, 4.1, 0.9);
  // picture frames
  [[-2.6, 2.2, 'FAMILY'], [3.2, 2.7, 'HOME SWEET HOME']].forEach(([x, y, t]) => { const p = sign(t, 1.1, 0.7, '#f5efe3', '#6a4a2a', 'bold 62px Georgia, serif'); p.position.set(x, y, -4.45); g.add(p); });
  // lights
  const L1 = plight(g, 0xffe2b0, 1.6, 16, 1, 2.7, 1), L2 = plight(g, 0xffe2b0, 1.3, 14, 3.5, 5.6, 0), L3 = plight(g, 0xffe2b0, 0.9, 10, -4.5, 2.7, 0);
  return { group: g, ox, oz, fridge, tvScreen: scr, tvLight, lights: [L1, L2, L3, tvLight], table, cradle, bed, sofa, doorAt: [ox + 1.6, oz - 5.6], stairs: { x: ox - 5.3, zBottom: oz + 3.2, zTop: oz - 3.4 } };
}

/* ============================================================ bank office (set) */
function bank(scene, ox, oz) {
  const g = new T.Group(); g.position.set(ox, 0, oz); scene.add(g);
  const fl = new T.MeshStandardMaterial({ map: canvasTex(128, 128, (c) => { c.fillStyle = '#d9d6cf'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#b9b5ab'; c.fillRect(0, 0, 64, 64); c.fillRect(64, 64, 64, 64); }, 6, 5), roughness: 0.4 });
  mk(g, 16, 0.2, 12, fl, 0, 0, 0, false); mk(g, 16, 5, 0.3, S(0xe7e1d2, 0.9), 0, 2.5, -6); mk(g, 0.3, 5, 12, S(0xe7e1d2, 0.9), -8, 2.5, 0); mk(g, 0.3, 5, 12, S(0xe7e1d2, 0.9), 8, 2.5, 0); mk(g, 16, 0.3, 12, S(0xf4f4f4, 0.9), 0, 5.1, 0);
  const lg = sign('ZURI TRUST BANK', 6, 1.1, '#0e3b2e', '#e8c15a'); lg.position.set(0, 3.8, -5.8); g.add(lg);
  const win = new T.Mesh(new T.PlaneGeometry(3, 2), new T.MeshStandardMaterial({ color: lin(0xcfe6ff), emissive: lin(0xbcd8ff), emissiveIntensity: 0.9 })); win.position.set(-5, 2.6, -5.8); g.add(win);
  mk(g, 3, 0.1, 1.4, S(0x4a3020, 0.5), 3.4, 1.0, -3.2); mk(g, 3, 0.9, 1.4, S(0x4a3020, 0.5), 3.4, 0.5, -3.2); mk(g, 0.9, 0.5, 0.06, S(0x111111, 0.3), 3.9, 1.35, -3.2); mk(g, 0.5, 0.05, 0.2, S(0xe8c15a, 0.3, 0.8), 2.7, 1.1, -2.7);
  const np = sign('BANK MANAGER', 0.7, 0.2, '#222', '#e8c15a', 'bold 62px sans-serif'); np.position.set(2.8, 1.18, -2.6); np.rotation.x = -0.9; g.add(np);
  const ch = new T.Group(); mk(ch, 0.7, 0.1, 0.7, S(0x222222, 0.6), 0, 0.6, 0); mk(ch, 0.7, 0.9, 0.1, S(0x222222, 0.6), 0, 1.1, -0.35); ch.position.set(3.4, 0.1, -4.4); g.add(ch);
  mk(g, 8, 1.1, 0.9, S(0x6a5a40, 0.5), -3, 0.55, 1.2); mk(g, 8, 0.06, 1.1, S(0xe8e8e4, 0.3), -3, 1.12, 1.2); [-5.5, -3.5].forEach((x) => mk(g, 0.9, 0.6, 0.06, S(0x111111, 0.3), x, 1.5, 1.1));
  plight(g, 0xfff0d0, 1.6, 20, 0, 4.2, 0); plight(g, 0xffe8c0, 1.0, 10, 3, 3, -2);
  return { group: g, ox, oz };
}

/* ============================================================ supermarket (set) */
function market(scene, ox, oz) {
  const g = new T.Group(); g.position.set(ox, 0, oz); scene.add(g);
  const fl = new T.MeshStandardMaterial({ map: canvasTex(128, 128, (c) => { c.fillStyle = '#e9e9e4'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#d3d6dc'; c.fillRect(0, 0, 64, 64); c.fillRect(64, 64, 64, 64); }, 8, 6), roughness: 0.3 });
  mk(g, 20, 0.2, 14, fl, 0, 0, 0, false); mk(g, 20, 5, 0.3, S(0xf3efe4, 0.9), 0, 2.5, -7); mk(g, 0.3, 5, 14, S(0xf3efe4, 0.9), -10, 2.5, 0); mk(g, 0.3, 5, 14, S(0xf3efe4, 0.9), 10, 2.5, 0); mk(g, 20, 0.3, 14, S(0xffffff, 0.9), 0, 5.1, 0);
  const lg = sign('GRACE SUPERMARKET', 8, 1.2, '#b3262e', '#ffffff'); lg.position.set(0, 3.9, -6.8); g.add(lg);
  const cols = [0xe94b3c, 0xf2c14e, 0x3f7fd0, 0x7ac74f, 0xffffff, 0xb07be8];
  [-5.5, -1.5, 2.5, 6.5].forEach((x) => { mk(g, 0.9, 2.0, 7, S(0xd7d9de, 0.5, 0.2), x, 1.0, -0.8); for (let j = 0; j < 4; j++) for (let k = 0; k < 12; k++) mk(g, 0.28, 0.32, 0.25, S(pick(cols), 0.55), x + (k % 2 ? 0.52 : -0.52), 0.35 + j * 0.45, -4.1 + k * 0.58, false); });
  mk(g, 5, 1.0, 1.0, S(0x3a3d45, 0.6), 4.5, 0.5, 5); mk(g, 0.6, 0.05, 0.9, S(0x111111, 0.4), 3, 1.03, 5);
  const cart = new T.Group(); mk(cart, 0.7, 0.05, 1.0, S(0xb0b4bc, 0.3, 0.8), 0, 0.5, 0); mk(cart, 0.7, 0.45, 0.04, S(0xb0b4bc, 0.3, 0.8), 0, 0.75, -0.5); mk(cart, 0.04, 0.45, 1.0, S(0xb0b4bc, 0.3, 0.8), -0.35, 0.75, 0); mk(cart, 0.04, 0.45, 1.0, S(0xb0b4bc, 0.3, 0.8), 0.35, 0.75, 0); mk(cart, 0.7, 0.05, 0.05, S(0x222222, 0.6), 0, 1.1, 0.5); cart.position.set(-8, 0.1, 3); g.add(cart);
  plight(g, 0xffffff, 1.7, 24, -4, 4.4, 0); plight(g, 0xffffff, 1.7, 24, 5, 4.4, 0);
  return { group: g, ox, oz };
}

/* ============================================================ Zuri City */
const BLOCK = 64, ROADS = [-160, -96, -32, 32, 96, 160], EDGE = 200;
function city(scene) {
  const g = new T.Group(); scene.add(g); const boxes = [], doors = [], signs = [];
  const ground = new T.Mesh(new T.PlaneGeometry(900, 900), new T.MeshStandardMaterial({ map: GFX.grassTex(), roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; g.add(ground); ground.material.map.repeat.set(60, 60);
  ROADS.forEach((r) => { [[false], [true]].forEach(([v]) => { const m = new T.Mesh(new T.PlaneGeometry(v ? 14 : 400, v ? 400 : 14), new T.MeshStandardMaterial({ map: GFX.roadTex(v, 400), roughness: 0.95 })); m.rotation.x = -Math.PI / 2; m.position.set(v ? r : 0, 0.03, v ? 0 : r); m.receiveShadow = true; g.add(m); }); });
  const xs = [-128, -64, 0, 64, 128];
  const kinds = { office: GFX.facade(12, 'office', '#8da3b8'), office2: GFX.facade(12, 'office', '#b9a98f'), res: GFX.facade(12, 'res', '#e9d8b4'), res2: GFX.facade(12, 'res', '#d9b8a0'), res3: GFX.facade(12, 'res', '#c9d6c0') };
  const concrete = new T.MeshStandardMaterial({ map: GFX.concreteTex(), roughness: 0.95 }); concrete.map.repeat.set(10, 10);
  const roofM = S(0x6a6e76, 0.9), topM = S(0x555a62, 0.9), baseM = S(0x2e2f33, 1);
  const uvScale = (geo, w, h, d) => { const uv = geo.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * dims[f][0] / 12, uv.getY(k) * (dims[f][1] / 4)); } uv.needsUpdate = true; };
  function bldg(x, z, w, d, h, kind, name, signColor, door) {
    const m = kinds[kind]; const geo = new T.BoxGeometry(w, h, d); uvScale(geo, w, h, d);
    const b = new T.Mesh(geo, [m, m, topM, baseM, m, m]); b.position.set(x, h / 2 + 0.15, z); b.castShadow = b.receiveShadow = true; g.add(b); boxes.push({ x, z, hw: w / 2 + 0.3, hd: d / 2 + 0.3 });
    mk(g, w + 0.6, 0.4, d + 0.6, roofM, x, h + 0.35, z);
    if (name) { const s = sign(name, Math.min(w - 1, 11), 1.5, signColor || '#12306b'); const dz = z + (door === -1 ? -1 : 1) * (d / 2 + 0.08); s.position.set(x, Math.min(5.2, h - 1), dz); if (door === -1) s.rotation.y = Math.PI; g.add(s); signs.push(s); }
    if (door) { const dz = z + (door === -1 ? -1 : 1) * (d / 2 + 0.05); mk(g, 2.2, 2.8, 0.15, S(0x5a3b24, 0.6), x, 1.55, dz, false); doors.push({ x, z: z + door * (d / 2 + 2.2), name: name || 'door' }); }
    return b;
  }
  const special = { '0,0': 'park', '64,0': 'hotel', '-64,0': 'club', '0,64': 'bank', '64,64': 'market', '-64,64': 'hospital', '0,-64': 'police', '-128,-64': 'home' };
  xs.forEach((bx) => xs.forEach((bz) => {
    const key = bx + ',' + bz, sp = special[key], dist = Math.hypot(bx, bz);
    const slab = new T.Mesh(new T.BoxGeometry(50, 0.3, 50), concrete); slab.position.set(bx, 0.15, bz); slab.receiveShadow = true; g.add(slab);
    const lot = (dx, dz) => [bx + dx, bz + dz];
    if (sp === 'park') {
      const pk = new T.Mesh(new T.BoxGeometry(46, 0.12, 46), S(0x4f9a4a, 1)); pk.position.set(bx, 0.34, bz); g.add(pk);
      const rim = new T.Mesh(new T.CylinderGeometry(7, 7.3, 0.6, 36), S(0x8d8b84, 0.9)); rim.position.set(bx, 0.6, bz); g.add(rim); const wa = new T.Mesh(new T.CircleGeometry(6.4, 36), new T.MeshStandardMaterial({ color: lin(0x3f9fd0), roughness: 0.06, metalness: 0.5 })); wa.rotation.x = -Math.PI / 2; wa.position.set(bx, 0.92, bz); g.add(wa);
      const fo = new T.Mesh(new T.CylinderGeometry(0.5, 0.8, 2.6, 12), S(0xb5b3ab, 0.8)); fo.position.set(bx, 2, bz); fo.castShadow = true; g.add(fo); boxes.push({ x: bx, z: bz, hw: 7.2, hd: 7.2 });
      for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28, r = rnd(13, 21); GFX.tree(g, boxes, bx + Math.cos(a) * r, bz + Math.sin(a) * r); }
      return;
    }
    if (sp === 'hotel') { bldg(bx, bz, 30, 24, 72, 'office', 'ZURI GRAND HOTEL', '#6a1b9a', -1); doors.find((d) => d.name === 'ZURI GRAND HOTEL').id = 'hotel'; const gl = new T.Mesh(new T.BoxGeometry(32, 1, 30), glowMat(0xffd9a0, 0.6)); gl.position.set(bx, 0.6, bz - 19); g.add(gl); return; }
    if (sp === 'club') { bldg(bx, bz, 26, 22, 14, 'res2', 'CLUB ZENITH', '#1a0b2e', 1); const d = doors.find((q) => q.name === 'CLUB ZENITH'); d.id = 'club'; ['#ff2fa8', '#27e1ff', '#ffe347'].forEach((c, i) => { const n = glowMat(parseInt(c.slice(1), 16), 2.6); const bar = new T.Mesh(new T.BoxGeometry(24, 0.35, 0.35), n); bar.position.set(bx, 10 + i * 1.3, bz + 11.4); g.add(bar); }); return; }
    if (sp === 'bank') { bldg(bx, bz, 28, 22, 22, 'office2', 'ZURI TRUST BANK', '#0e3b2e', -1); doors.find((d) => d.name === 'ZURI TRUST BANK').id = 'bank'; return; }
    if (sp === 'market') { bldg(bx, bz, 30, 22, 9, 'res', 'GRACE SUPERMARKET', '#b3262e', -1); doors.find((d) => d.name === 'GRACE SUPERMARKET').id = 'market'; return; }
    if (sp === 'hospital') { bldg(bx, bz, 30, 22, 26, 'office', 'ZURI GENERAL HOSPITAL', '#b3262e', 1); doors.find((d) => d.name === 'ZURI GENERAL HOSPITAL').id = 'hospital'; const cm = glowMat(0xff3030, 1.6), a = new T.Mesh(new T.BoxGeometry(1, 4, 0.3), cm), b2 = new T.Mesh(new T.BoxGeometry(4, 1, 0.3), cm); a.position.set(bx, 22, bz + 11.3); b2.position.copy(a.position); g.add(a, b2); return; }
    if (sp === 'police') { bldg(bx, bz, 28, 20, 12, 'office2', 'ZURI POLICE', '#1f3d7a', 1); doors.find((d) => d.name === 'ZURI POLICE').id = 'police'; const lm = glowMat(0x2a6bff, 2.4), bar = new T.Mesh(new T.BoxGeometry(5, 0.5, 0.5), lm); bar.position.set(bx, 9, bz + 10.3); g.add(bar); return; }
    if (sp === 'home') {
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const [x, z] = lot(-12 + i * 24, -12 + j * 24); const isHome = i === 0 && j === 1; bldg(x, z, 14, 12, isHome ? 9 : 8, isHome ? 'res' : pick(['res2', 'res3']), isHome ? 'YOUR HOME' : null, '#6a3a2c', isHome ? 1 : 0); if (isHome) doors.find((d) => d.name === 'YOUR HOME').id = 'home'; }
      for (let k = 0; k < 6; k++) GFX.tree(g, boxes, bx + rnd(-22, 22), bz + rnd(-4, 4)); return;
    }
    // ordinary block: 4 lots
    const tall = Math.max(0, 1 - dist / 220);
    [[-12, -12], [12, -12], [-12, 12], [12, 12]].forEach(([dx, dz], i) => {
      const [x, z] = lot(dx, dz), res = dist > 150, w = rnd(14, 19), d = rnd(14, 19), h = res ? rnd(7, 11) : rnd(14, 18) + tall * rnd(10, 50);
      const shops = ['ZURI PHARMACY', 'MAMA PUT', 'TECH HUB', 'FASHION', 'BAKERY', 'ZURI CAFE', 'ELECTRONICS', 'BOOKS'];
      bldg(x, z, w, d, h, res ? pick(['res', 'res2', 'res3']) : pick(['office', 'office2']), i % 2 === 0 && !res ? pick(shops) : null, pick(['#12306b', '#7a2b2b', '#1f5a3a', '#5a3b8a']), 0);
    });
  }));
  return { group: g, boxes, doors, xs, signs };
}

/* ============================================================ traffic and pedestrians */
function traffic(scene, boxes) {
  const cars = [], palette = [0xd8342b, 0x2f6fd8, 0xe2e2e2, 0x2a2f38, 0xf2b630, 0x2e8b57, 0x6b2d8a, 0x111111], crosses = ROADS;
  const lanes = [];
  ROADS.forEach((r) => { [3.6, -3.6].forEach((off, i) => { lanes.push({ axis: 'x', fixed: r + off, dir: i === 0 ? 1 : -1 }); lanes.push({ axis: 'z', fixed: r + off, dir: i === 0 ? -1 : 1 }); }); });
  lanes.forEach((ln) => { const n = 2 + Math.floor(Math.random() * 2); for (let k = 0; k < n; k++) { const mesh = GFX.car(pick(palette), true), wrap = new T.Group(); wrap.add(mesh); scene.add(wrap); const c = { wrap, lane: ln, s: rnd(-EDGE, EDGE), v: 0, vmax: rnd(8, 12) }; cars.push(c); place(c); } });
  function place(c) { const l = c.lane; if (l.axis === 'x') { c.wrap.position.set(c.s, 0, l.fixed); c.wrap.rotation.y = l.dir > 0 ? 0 : Math.PI; } else { c.wrap.position.set(l.fixed, 0, c.s); c.wrap.rotation.y = l.dir > 0 ? -Math.PI / 2 : Math.PI / 2; } }
  const green = (axis, t) => ((Math.floor(t / 11) % 2) === 0) === (axis === 'x');
  function update(dt, t, blockers) {
    for (const c of cars) {
      const l = c.lane; let want = c.vmax;
      for (const o of cars) { if (o === c || o.lane !== l) continue; const gap = (o.s - c.s) * l.dir; if (gap > 0 && gap < 11) want = Math.min(want, Math.max(0, (gap - 6) * 1.4)); }
      for (const cr of crosses) { const gap = (cr - c.s) * l.dir; if (gap > 5 && gap < 13 && !green(l.axis, t)) want = Math.min(want, Math.max(0, (gap - 6.5) * 1.6)); }
      if (blockers) for (const b of blockers) { const px = l.axis === 'x' ? b.x : b.z, pf = l.axis === 'x' ? b.z : b.x, gap = (px - c.s) * l.dir; if (Math.abs(pf - l.fixed) < 2.6 && gap > 0 && gap < 12) want = Math.min(want, Math.max(0, (gap - 5) * 1.4)); }
      c.v += (want - c.v) * Math.min(1, dt * 2.2); c.s += c.v * l.dir * dt; if (c.s > EDGE) c.s = -EDGE; if (c.s < -EDGE) c.s = EDGE; place(c);
    }
  }
  return { cars, update, green };
}

return { house, bank, market, city, traffic, sign, ROADS, BLOCK, EDGE };
})();
