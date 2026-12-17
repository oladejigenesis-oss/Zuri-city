// ZURI CITY extras 14: walk into (almost) any building. Every door has a ground floor and an upper floor, each generated from
// a room template with its own seed, so the state holds about 770 different rooms. One room exists in memory at a time.
(() => {
'use strict';
const T = THREE, { S, P, hyp, clamp, angDiff } = Z; const cam = Z.cam;
const BX = 4000, BZ = 0, FLOOR_Y = 0.2;
const fadeEl = () => document.querySelector('#fade'); const Zfade = async (on, sec) => { const f = fadeEl(); if (!f) return; f.style.transition = 'opacity ' + sec + 's'; f.classList.toggle('on', on); await new Promise((r) => setTimeout(r, sec * 1000 + 50)); };
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const mul = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const std = (c, r = 0.8, m = 0) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
const KIND = { bank: 'office', hotel: 'hotel', hospital: 'ward', school: 'class', market: 'stalls', supermarket: 'aisles', party: 'club', home: 'flat', beach: 'bar', downtown: 'office' };
const NAMEKIND = [[/BAR|LOUNGE/i, 'bar'], [/CLUB|PARTY/i, 'club'], [/HOSP|CLINIC/i, 'ward'], [/SCHOOL|ACADEMY/i, 'class'], [/POLICE/i, 'station'], [/SHOP|MARKET/i, 'stalls'], [/SUPER/i, 'aisles'], [/HOTEL/i, 'hotel'], [/HOUSE|HOME|HUT/i, 'flat'], [/BANK/i, 'office']];
const LINES = {
  shop: ['Welcome! What are you buying today?', 'Everything is fresh. Take your time.'], stalls: ['Customer! Come and see, best price!', 'For you, I will reduce it small.'], aisles: ['Aisle three has the cheap rice.', 'Please do not block the aisle.'],
  club: ['This DJ is on fire tonight!', 'Dance, dance! Why are you standing?'], bar: ['One cold drink, my friend?', 'The beach is quiet today, thank God.'], ward: ['Please keep your voice down.', 'Doctor will see you soon.'],
  class: ['Quiet, class. We have a visitor.', 'Homework is due on Monday.'], station: ['Do not cause trouble in here.', 'Report at the desk if you have a complaint.'], office: ['We are very busy this afternoon.', 'Do you have an appointment?'],
  hotel: ['Welcome. Breakfast is until ten.', 'Your room is on the second floor.'], flat: ['Make yourself at home. Do you want water?', 'The generator just came on, thank God.'],
};
let G = null, ret = null, people = [], pool = [], lastHour = 9, st = { floor: 0, door: null, kind: 'flat' };
const prompt = document.createElement('div'); prompt.style.cssText = 'position:fixed;left:50%;bottom:max(26%,120px);transform:translateX(-50%);z-index:29;padding:8px 14px;border-radius:12px;background:rgba(10,12,18,.78);color:#fff;font:600 14px system-ui;display:none;pointer-events:none;border:1px solid #ffd54a88';
document.body.appendChild(prompt);
function kindOf(d) { for (const [re, k] of NAMEKIND) if (re.test(d.name || '')) return k; return KIND[d.area] || 'shop'; }
function build(d, floor) {
  if (G) { Z.scene.remove(G.g); G.g.traverse((o) => { o.geometry && o.geometry.dispose && o.geometry.dispose(); }); }
  const R = mul(hash((window.ZURI_CITY ? window.ZURI_CITY.id : 'z') + d.id + floor)), rn = (a, b) => a + R() * (b - a), pk = (a) => a[Math.floor(R() * a.length)];
  let kind = kindOf(d); if (floor === 1) kind = pk(['flat', 'office', 'hotel', 'flat']);
  const w = Math.round(rn(15, 25)), dp = Math.round(rn(12, 19)), g = new T.Group(), boxes = []; Z.scene.add(g);
  const wallC = pk([0xe9e2d0, 0xd8e3ea, 0xf0dfd0, 0xdde8d6, 0xe8d5df, 0xcfd6e6]), floorC = pk([0x8c7a68, 0x9d9a92, 0x6b7a86, 0xa88f72, 0x55606c]);
  const mk = (sw, sh, sd, mat, x, y, z, solid = true) => { const m = new T.Mesh(new T.BoxGeometry(sw, sh, sd), mat); m.position.set(BX + x, y, BZ + z); m.castShadow = false; m.receiveShadow = true; g.add(m); if (solid) boxes.push({ x: BX + x, z: BZ + z, hw: sw / 2, hd: sd / 2 }); return m; };
  const wall = std(wallC, 0.9);
  mk(w, 0.2, dp, std(floorC, 0.7), 0, 0.1, 0, false); mk(w, 0.3, dp, std(0xf4f4f4, 0.9), 0, 4.6, 0, false);
  mk(0.6, 4.6, dp + 0.6, wall, -w / 2 - 0.3, 2.3, 0); mk(0.6, 4.6, dp + 0.6, wall, w / 2 + 0.3, 2.3, 0); mk(w, 4.6, 0.6, wall, 0, 2.3, -dp / 2 - 0.3);
  const gx = -w / 4, gap = 3, sz = dp / 2 + 0.3; const lw = (gx - gap / 2) - (-w / 2), rw = w / 2 - (gx + gap / 2);
  mk(lw, 4.6, 0.6, wall, -w / 2 + lw / 2, 2.3, sz); mk(rw, 4.6, 0.6, wall, w / 2 - rw / 2, 2.3, sz); mk(gap, 1.6, 0.6, wall, gx, 3.8, sz, false);
  if (floor === 1) { /* upper floor: closed outer door, only stairs */ mk(gap, 3, 0.6, std(0x5a3b24, 0.6), gx, 1.5, sz, true); }
  const sgn = ZW.sign((d.name || 'ROOM').slice(0, 22), 6, 1, '#1b1b22', '#ffd54a'); sgn.position.set(BX, 3.5, BZ - dp / 2 + 0.05); g.add(sgn);
  const wood = std(0x6b4a2e, 0.7), white = std(0xf2f2f2, 0.6), dark = std(0x23262c, 0.6), steel = std(0x9aa3ad, 0.4, 0.6), red = std(0xb3262e, 0.6), blue = std(0x2f6fd8, 0.6), green = std(0x2f9a55, 0.6);
  const lights = []; const addL = (c, i, x, y, z, dist) => { const l = new T.PointLight(c, i, dist || 26, 1.2); l.position.set(BX + x, y, BZ + z); g.add(l); lights.push(l); return l; };
  const lv = { club: [0xff40c0, 0x40a0ff, 0xffd040], bar: [0xffb060, 0xffa050], ward: [0xe8f4ff, 0xe8f4ff], default: [0xfff0d0, 0xfff0d0, 0xfff0d0] }[kind] || [0xfff0d0, 0xfff0d0, 0xfff0d0];
  [[-w / 4, -dp / 4], [w / 4, -dp / 4], [0, dp / 4]].forEach(([x, z], i) => addL(lv[i % lv.length], 1.0, x, 3.9, z));
  const hemi = new T.HemisphereLight(kind === 'club' ? 0x6050a0 : 0xfff4e0, 0x8a8478, kind === 'club' ? 0.3 : 0.45); g.add(hemi);
  const sp = []; // spots for people
  const X = (k) => (-w / 2 + 2 + R() * (w - 4)) * k, Z0 = () => -dp / 2 + 2 + R() * (dp - 4);
  const rows = (n, make) => { for (let i = 0; i < n; i++) make(i); };
  if (kind === 'flat' || kind === 'hotel') {
    mk(2.2, 0.6, 3.2, std(pk([0x4a6fa5, 0xb56a6a, 0x6a8f6a]), 0.8), -w / 2 + 2, 0.5, -dp / 2 + 2.2); mk(2.2, 0.15, 0.3, white, -w / 2 + 2, 1.0, -dp / 2 + 0.8);
    mk(3, 0.8, 1.1, std(0x5a4a6a, 0.8), 0, 0.6, -dp / 2 + 1.4); mk(1.6, 0.9, 0.12, dark, 0, 1.6, -dp / 2 + 0.1, false); mk(1.4, 0.4, 0.8, wood, 0, 0.4, -dp / 2 + 0.7);
    mk(1.4, 0.7, 1.4, wood, w / 2 - 3, 0.55, 1); for (let i = 0; i < 2; i++) mk(0.5, 0.5, 0.5, wood, w / 2 - 3 + (i ? 1.1 : -1.1), 0.45, 1);
    mk(5, 1, 0.8, std(0xcfcfcf, 0.5), w / 2 - 3, 0.7, -dp / 2 + 1); mk(0.9, 1.9, 0.9, steel, w / 2 - 0.8, 1.15, -dp / 2 + 1);
    sp.push([2, 1], [-3, 3], [w / 2 - 4, 3]); if (floor === 1 || kind === 'hotel') mk(2, 0.5, 0.9, wood, -w / 2 + 3, 0.45, dp / 2 - 1.2);
  } else if (kind === 'office') {
    rows(Math.floor(w / 5), (i) => { for (let j = 0; j < 2; j++) { mk(2.0, 0.75, 1.0, wood, -w / 2 + 3 + i * 5, 0.58, -2.5 + j * 4); mk(0.9, 0.55, 0.08, dark, -w / 2 + 3 + i * 5, 1.3, -2.5 + j * 4 - 0.3, false); mk(0.5, 0.5, 0.5, dark, -w / 2 + 3 + i * 5, 0.45, -1.7 + j * 4); } }); mk(w - 4, 1, 0.9, std(0x3a4658, 0.5), 0, 0.7, -dp / 2 + 1.4); sp.push([-w / 4, 3], [w / 4, 3]);
  } else if (kind === 'stalls' || kind === 'shop') {
    rows(4, (i) => { mk(w - 8, 1.1, 0.9, std(pk([0xd98e3f, 0x6a8f6a, 0xb56a6a]), 0.8), 0, 0.65, -dp / 2 + 3 + i * 2.6); mk(w - 8, 0.3, 0.2, pk([red, blue, green]), 0, 1.5, -dp / 2 + 3 + i * 2.6 + 0.4, false); }); sp.push([-w / 2 + 3, -2], [w / 2 - 3, 0]);
  } else if (kind === 'aisles') {
    rows(Math.floor((w - 4) / 4), (i) => mk(0.9, 2.0, dp - 6, std(pk([0xd0d0d0, 0xe0e0e0]), 0.7), -w / 2 + 3 + i * 4, 1.1, -1)); mk(4, 1, 1.2, wood, w / 2 - 3, 0.7, dp / 2 - 2); sp.push([w / 2 - 3, dp / 2 - 4], [0, dp / 2 - 3]);
  } else if (kind === 'club') {
    mk(w - 6, 0.06, dp - 8, std(0x222233, 0.3, 0.2), 0, 0.23, 0, false); mk(5, 1.1, 1.2, dark, 0, 0.75, -dp / 2 + 1.2); mk(5, 1.6, 0.3, std(0x101018, 0.3), 0, 1.4, -dp / 2 + 0.3, false);
    mk(7, 1.1, 0.8, wood, w / 2 - 4, 0.75, dp / 2 - 2); sp.push([-3, 1], [3, 0], [0, 3], [-5, -2]);
  } else if (kind === 'ward') {
    rows(Math.floor(w / 5), (i) => { mk(1.0, 0.6, 2.2, white, -w / 2 + 3 + i * 5, 0.5, -dp / 2 + 2.4); mk(0.15, 1.6, 2.4, std(0x9fd0e0, 0.7), -w / 2 + 4.6 + i * 5, 1.0, -dp / 2 + 2.4, false); }); mk(6, 1.0, 1, white, 0, 0.7, dp / 2 - 2.5); sp.push([-3, 1], [3, 1]);
  } else if (kind === 'class') {
    rows(3, (i) => rows(Math.floor((w - 6) / 2.4), (j) => mk(1.5, 0.7, 0.8, wood, -w / 2 + 3 + j * 2.4, 0.55, -1 + i * 2.6))); mk(w - 5, 1.2, 0.1, std(0x1e3a2c, 0.9), 0, 2.2, -dp / 2 + 0.1, false); mk(2, 0.8, 1, wood, 0, 0.6, -dp / 2 + 1.6); sp.push([-4, -dp / 2 + 3], [3, dp / 2 - 3]);
  } else if (kind === 'bar') {
    mk(w - 6, 1.1, 1.0, wood, 0, 0.7, -dp / 2 + 2); mk(w - 6, 0.08, 1.3, dark, 0, 1.28, -dp / 2 + 2, false); rows(5, (i) => mk(0.5, 0.7, 0.5, red, -w / 2 + 4.5 + i * 2.4, 0.5, -dp / 2 + 3.6)); rows(3, (i) => { mk(1.2, 0.8, 1.2, wood, -w / 2 + 4 + i * 5, 0.6, 3); }); sp.push([-2, -dp / 2 + 4.5], [3, 3]);
  } else if (kind === 'station') {
    mk(6, 1.1, 1.2, wood, 0, 0.7, -2); mk(3, 4.2, 0.2, steel, w / 2 - 3, 2.2, -dp / 2 + 3, true); mk(3, 4.2, 0.2, steel, w / 2 - 3, 2.2, -dp / 2 + 8, true); mk(0.2, 4.2, 5, steel, w / 2 - 1.5, 2.2, -dp / 2 + 5.5, true); sp.push([-2, 0], [2, -4]);
  } else { mk(3, 0.8, 1.2, wood, 0, 0.6, -2); sp.push([2, 2]); }
  // stairs: up on the ground floor, down on the upper floor
  const sx = w / 2 - 2, szz = dp / 2 - 2; const stair = mk(2.2, 0.5, 2.4, std(floor === 0 ? 0x8a6a4a : 0x4a6a8a, 0.8), sx, 0.45, szz); const stair2 = mk(2.2, 0.5, 0.8, std(0xcccccc, 0.8), sx, 1.0, szz - 0.9, false);
  const beam = new T.Mesh(new T.CylinderGeometry(0.35, 0.35, 2.4, 12, 1, true), new T.MeshBasicMaterial({ color: new T.Color(0.2, 1.6, 2.2), transparent: true, opacity: 0.16, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide })); beam.position.set(BX + sx - 2.4, 1.6, BZ + szz); g.add(beam);
  const exitB = beam.clone(); exitB.material = beam.material.clone(); exitB.material.color = new T.Color(2.2, 1.6, 0.2); exitB.position.set(BX + gx, 1.6, BZ + dp / 2 - 1.2); g.add(exitB);
  // people
  const want = Math.min(sp.length, 2 + Math.floor(R() * 2)), lines = LINES[kind] || LINES.shop;
  G = { g, boxes, w, dp, gx, kind, floor, door: d, up: { x: BX + sx - 2.4, z: BZ + szz }, exit: { x: BX + gx, z: BZ + dp / 2 - 1.2 }, lights, hemi, lines, spots: sp.slice(0, want).map(([x, z]) => [BX + x, BZ + z]), t: 0 };
  return G;
}
function person(i, R) {
  while (pool.length <= i) { const f = pool.length % 2 === 0; const e = Z.person({ female: f, skin: [0x8d5a3a, 0x6b4128, 0x4a2c1a, 0xa8714a][pool.length % 4], shirt: [0xd94a4a, 0x2f6fd8, 0xf2c14e, 0x2f9a55][pool.length % 4], hair: 0x15110f, pants: 0x2b3a5c, scale: 1 }); e.female = f; e.kind = 'static'; e.r = 0.45; e.g.visible = false; pool.push(e); }
  return pool[i];
}
Z.roomPeople = pool;
async function enter(d, floor) {
  if (S.mode !== 'play' || Z.frozen) return; if (S.inCar) Z.exitCar();
  Z.frozen = true; await Zfade(true, 0.45); if (!ret) { ret = { x: d.x, z: d.z + 2.6, hour: S.hour, door: d }; lastHour = S.hour; }
  const r = build(d, floor); st = { floor, door: d, kind: r.kind }; S.interior = 'gen'; Z.setWorld({ boxes: r.boxes, circles: [] }); Z.hideCity && Z.hideCity(true); Z.setGroundY(FLOOR_Y); NAV && NAV.setRoute && NAV.setRoute(null);
  people.forEach((e) => { e.g.visible = false; }); people = r.spots.map(([x, z], i) => { const e = person(i); e.g.visible = true; e.place(x, z, Math.random() * 6.28); e.y = FLOOR_Y; e.sync(); e.u.talk = 0; e.name = ['Ada', 'Tayo', 'Kemi', 'Musa', 'Ife', 'Bola'][i % 6]; return e; });
  Z.extra = []; if (floor === 0) { P.x = r.exit.x; P.z = r.exit.z - 2.6; P.yaw = Math.PI; } else { P.x = r.up.x + 1.8; P.z = r.up.z; P.yaw = -Math.PI / 2; }
  P.y = FLOOR_Y; cam.yaw = P.yaw; cam.dist = 3.0; cam.pitch = 0.42; S.hour = 22.5; Z.frozen = false; await Zfade(false, 0.5);
  Z.toast((d.name || 'Building') + (floor ? ' - upstairs' : ''), 'good');
}
async function leave() {
  Z.frozen = true; await Zfade(true, 0.45); S.interior = null; if (G) { Z.scene.remove(G.g); G = null; } people.forEach((e) => { e.g.visible = false; }); people = [];
  Z.setWorld(Z.cityWorld()); Z.hideCity && Z.hideCity(false); Z.setGroundY(0.035); const r = ret; ret = null; Z.teleport(r.x, r.z, Math.PI); P.y = 0.035; cam.dist = 5.4; S.hour = r.hour; Z.frozen = false; await Zfade(false, 0.5);
}
function nearDoor() { if (S.interior || S.inCar || S.mode !== 'play' || !Z.city) return null; let b = null, bd = 4.6; for (const d of Z.city.doors) { const dd = hyp(d.x - P.x, d.z - P.z); if (dd < bd) { bd = dd; b = d; } } return b; }
const reserved = (d) => (d.id === 'bank' || d.id === 'friend' || d.id === 'home') && Z.storyId && Z.storyId() === d.id && !(Z.isWaypoint && Z.isWaypoint());
const oldInteract = Z.interact;
Z.interact = () => {
  if (S.mode !== 'play' || Z.frozen) return;
  if (S.interior === 'gen' && G) {
    if (hyp(P.x - G.exit.x, P.z - G.exit.z) < 2.6 && G.floor === 0) return leave();
    if (hyp(P.x - G.up.x, P.z - G.up.z) < 2.8) { const nf = G.floor === 0 ? 1 : 0, d = G.door; return enter(d, nf); }
    let best = null, bd = 3.2; for (const e of people) { const dd = hyp(e.x - P.x, e.z - P.z); if (dd < bd) { bd = dd; best = e; } }
    if (best) { best.yaw = Math.atan2(P.x - best.x, P.z - best.z); best.sync(); Z.say(best.female ? 'npcf' : 'npcm', G.lines[Math.floor(Math.random() * G.lines.length)], best, best.name || 'Local'); }
    return;
  }
  const d = nearDoor(); if (d && !reserved(d)) { SFX && SFX.door && SFX.door(); return enter(d, 0); }
  return oldInteract && oldInteract();
};
const prev = Z.update;
Z.update = (dt) => {
  prev && prev(dt);
  if (S.interior === 'gen' && G) {
    G.t += dt; if (G.kind === 'club') G.lights.forEach((l, i) => { l.intensity = 1.6 + 1.4 * Math.abs(Math.sin(G.t * (2 + i))); l.color.setHSL((G.t * 0.3 + i / 3) % 1, 1, 0.55); });
    for (const e of people) { e.walkAnim && e.walkAnim(0, dt); e.sync(); }
    let t = ''; if (hyp(P.x - G.exit.x, P.z - G.exit.z) < 2.6 && G.floor === 0) t = '<b>E</b> Leave'; else if (hyp(P.x - G.up.x, P.z - G.up.z) < 2.8) t = G.floor === 0 ? '<b>E</b> Go upstairs' : '<b>E</b> Go downstairs'; else for (const e of people) if (hyp(e.x - P.x, e.z - P.z) < 3.2) { t = '<b>E</b> Talk'; break; }
    prompt.innerHTML = t; prompt.style.display = t ? 'block' : 'none'; return;
  }
  const d = nearDoor(); if (d && !reserved(d)) { prompt.innerHTML = '<b>E</b> Enter ' + (d.name || 'building'); prompt.style.display = 'block'; } else prompt.style.display = 'none';
};
window.__extras14 = { enter, leave, get G() { return G; }, build };
})();
