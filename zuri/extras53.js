// ZURI CITY extras 53: NPC variety and reactions (daily routines from extras12/18 are untouched).
// LOOKS: every NPC gets their own skin tone, height, build, age (kids, teens, adults, elders with grey hair and a stoop), head size, clothes, and for the
//   nearest few: hairstyle, cap / glasses / bag / chain / watch / headwrap, so no two faces next to you look the same.
// ROLES: market woman at her stall, okada rider waiting by his bike, student with a school bag, security man at the bank, mechanic at the garage, beach people.
// REACTIONS: people greet you as you pass, complain (NEPA, traffic, fuel, rain), haggle with the market woman, record fights with their phones,
//   run from danger, and help an injured person.
// LAPTOP: up to 10 detailed people near you (hair, accessories) and cloth texture on those within 14 m.   PHONE: at most 3 detailed people near you.
(() => {
'use strict';
const T = THREE, { S, P, hyp, clamp, rnd, pick, angDiff } = Z;
const DESK = () => !!window.ZURI_DESKTOP, HIGH = () => DESK() && !!window.__zuriQ && window.__zuriQ.level >= 2;
const NPCS = () => { try { return Z.npcs() || []; } catch { return []; } };
const X52 = () => window.__extras52 && window.__extras52.lib, X50 = () => window.__extras50, X51 = () => window.__extras51, X18 = () => window.__extras18;
const hr = () => S.hour || 12;
const fm = (n) => '$' + Math.round(n).toLocaleString();
let seed = 20270101; const R = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const rp = (a) => a[Math.floor(R() * a.length)];

/* ---------------- palettes ---------------- */
const SKIN = [0x3a2416, 0x4a2c1a, 0x5a3622, 0x6b4128, 0x7a4a2e, 0x8d5a3a, 0x9b6b47, 0xa8714a, 0xc68a5e, 0xd9a47a];
const TOPS = [0xd94a4a, 0x2f6fd8, 0xf2c14e, 0x2f9a55, 0xffffff, 0xa24fd0, 0xe8e0d0, 0xf29ac0, 0x1f8a8a, 0xff7a1a, 0x7a1f2b, 0xb8860b, 0x8ecae6, 0xe63946, 0x9b5de5, 0x3a3a3a, 0xf4a261, 0x2a9d8f, 0xcdb4db, 0x588157, 0xd62828, 0x00b4d8, 0xc9a227, 0x6d4c41];
const BOTS = [0x2b3a5c, 0x20242c, 0x4a3b2a, 0x3a2f4a, 0x111111, 0x5c4033, 0x1f5f3a, 0x6b6b6b, 0xbfa77a, 0x7a1f2b, 0x264653, 0x355070, 0xe5e5e5, 0x8b5e3c];
const HAIRC = [0x0a0a0a, 0x0a0a0a, 0x15110f, 0x15110f, 0x2a1c14, 0x3b2a20, 0x4a2c1a, 0x6b3a1c];
const HAIR_F = ['braids', 'bun', 'afro', 'wig', 'ponytail', 'classic', 'classic'], HAIR_M = ['lowcut', 'fade', 'afro', 'classic', 'classic', 'lowcut'];
const ITEM = (id, name, hex, style, fab) => [id, name, 0, hex, style, fab || ''];

/* ---------------- complaint / greeting lines ---------------- */
const NEPA = ['NEPA don take light again. Na so every day!', 'No light again! My fridge is spoiling.', 'NEPA, why you do me like this?', 'Three days no light. The generator is eating my money.'];
const TRAFFIC = ['This traffic is killing me. One hour on the same road!', 'Abeg, who blocked this road again?', 'Go-slow everywhere. I will be late for work.', 'Every road is jam. Even okada cannot pass.'];
const PRICE = ['Fuel price don enter sky again.', 'Everything is expensive now. Even pepper!', 'Rice is too costly. What are we eating?'];
const RAIN = ['This rain! My clothes are wet and there is no light.', 'Rain again? And the roads are flooded.'];
const HOT = ['The sun is serious today. Where is the fan... no light!', 'This heat is too much, abeg.'];
const GREET_D = ['Good morning! How far?', 'Morning, my friend!', 'Hello! Nice day, abi?'], GREET_A = ['Good afternoon!', 'Hi! How body?', 'Hello there, how is your day?'], GREET_E = ['Good evening!', 'Evening! Please, be safe out here.', 'Hello! E don dey late o.'];
const ROLE_GREET = { market: ['Fresh tomatoes! Come and see, good price!', 'My customer! Come buy, I give you good price.'], okada: ['Oga, you dey go? I dey wait for you!', 'Okada! Fast and cheap, just call me.'], security: ['Good day, sir. Welcome.', 'Please, no loitering around the bank.'], mechanic: ['Any trouble with your car? I fix everything.', 'Oga! Your engine sounds fine, ehn?'], student: ['Hi! I am late for class!', 'Hello! Exams are killing me.'], beach: ['Enjoy the beach! The water is nice.', 'Hello! Lovely sun, no?'] };

/* ---------------- look generator ---------------- */
function lookOf(n, role) {
  if (n.__look) return n.__look;
  const kid = n.g.scale.y < 0.8, teen = !kid && n.g.scale.y < 0.93, f = !!n.female, elder = !kid && !teen && R() < 0.12;
  const L = { role: role || null, kid, teen, elder, f, acc: {}, fab: {} };
  L.skin = rp(SKIN); L.h = kid || teen ? 1 : clamp(rnd(0.93, 1.09), 0.9, 1.1) * (elder ? 0.96 : 1); const body = R(); L.w = kid ? 1 : body < 0.2 ? rnd(0.84, 0.93) : body > 0.8 ? rnd(1.13, 1.32) : rnd(0.97, 1.07);
  L.head = clamp(rnd(0.92, 1.09), 0.9, 1.1);
  L.top = rp(TOPS); L.bot = rp(BOTS);
  L.hairHex = elder ? 0xb8b8b8 : R() < 0.07 ? rp([0xc9a24a, 0x8a3a1c, 0x2a4fd0]) : rp(HAIRC);
  L.hairStyle = kid ? 'classic' : f ? rp(HAIR_F) : rp(HAIR_M);
  if (elder) L.hairStyle = f ? rp(['classic', 'wig', 'bun']) : 'classic';
  if (f && !kid && R() < 0.14) L.hairStyle = 'gele';
  if (!kid) { if (R() < 0.18) L.acc.glasses = ITEM('g', 'glasses', rp([0x0c0c0c, 0x2a2a2a, 0x7a4a1e]), rp(['shades', 'clear', 'clear'])); if (!f && R() < 0.2) L.acc.cap = ITEM('c', 'cap', rp([0x1a1a1a, 0xc8302b, 0x2f6fd8, 0xf2f2f2, 0x2f9a55]), 'cap'); if (R() < 0.24) L.acc.bag = ITEM('b', 'bag', rp([0x2b3a5c, 0x5a3a22, 0x8a1f1f, 0x1b1b1b]), f ? rp(['hand', 'side']) : rp(['side', 'pack'])); if (R() < 0.1) L.acc.chain = ITEM('h', 'chain', rp([0xd4af37, 0xd0d4da]), rp(['thin', 'thick'])); if (R() < 0.2) L.acc.watch = ITEM('w', 'watch', rp([0x222222, 0xc8ccd2, 0xd4af37]), rp(['rubber', 'steel', 'gold'])); }
  if (elder) L.acc.stick = true;
  if (f && !kid && !teen && R() < 0.2) L.acc.skirt = ITEM('k', 'wrapper', rp([0xd8842b, 0x2f6fd8, 0x7a2ab0, 0x2f9a55, 0xd8342b]), 'midi', 'ankara');
  if (!kid && R() < 0.15) L.fab.top = rp(['denim', 'ankara', 'leather']);
  n.__look = L; return L;
}
// things that can be done once, cheaply, for every NPC
function applyBasic(n) {
  const L = n.__look; if (!L || n.__basic) return; n.__basic = true; const u = n.g.userData || n.u;
  n.o = n.o || {}; n.o.skin = L.skin; n.o.shirt = L.top; n.o.pants = L.bot; n.o.hair = L.hairHex;
  try { u.tintSkin && u.tintSkin(L.skin); u.tintTop && u.tintTop(L.top); u.tintBottom && u.tintBottom(L.bot); u.setHair && u.setHair(L.hairHex, L.elder); } catch { /* none */ }
  n.g.scale.y *= L.h; const s = L.w * (L.kid ? 1 : 1); n.g.scale.x *= s; n.g.scale.z *= s; if (L.elder) n.speed = (n.speed || 1.3) * 0.72;
  try { const hb = u.B && u.B.head; if (hb) hb.scale.multiplyScalar(L.head); } catch { /* none */ }
  if (n.__real && Z.reattach) { try { Z.reattach(n); } catch { /* none */ } }
}
function hairHide(n, on) { n.g.traverse((o) => { if (!o.isMesh) return; const m = [].concat(o.material)[0]; if (m && /hair/i.test(m.name || '') && !/eyelash|eyebrow/i.test(m.name || '')) { if (on) { if (o.userData.__h53 === undefined) o.userData.__h53 = o.visible; o.visible = false; } else if (o.userData.__h53 !== undefined) { o.visible = o.userData.__h53; delete o.userData.__h53; } } }); }

/* ---------------- detail (budgeted): hair style + accessories ---------------- */
const det = new Map(); // npc -> { hair: rec, sig }
function detailOn(n) {
  const L = n.__look; if (!L) return; const lib = X52(), x50 = X50(); if (!lib) return;
  const key = 'npc' + (n.__id || (n.__id = Math.floor(R() * 1e9))); let d = det.get(n); if (!d) { d = { key, hair: null, sig: '' }; det.set(n, d); }
  const sig = (n.__real ? n.__real.root.uuid : '') + '|' + n.g.userData.inner.uuid; if (d.sig === sig && d.on) return; d.sig = sig; d.on = true;
  const cur = Object.assign({}, L.acc); delete cur.stick; if (L.hairStyle === 'gele') { /* hair module draws the wrap */ }
  if (L.role === 'market') { cur.skirt = L.acc.skirt; }
  try { lib.build(key, n, cur); } catch (e) { console.warn('x53 build', e); }
  // hair style
  if (d.hair) { for (const h of d.hair.holders) if (h.parent) h.parent.remove(h); d.hair = null; }
  if (x50 && x50.build && x50.headHolders && L.hairStyle !== 'classic' && !(!L.f && n.__real)) {
    const rec = { ent: n, mats: [], holders: [], gs: [], U: { uSw: { value: new T.Vector4() }, uT: { value: 0 } } }; rec.name = L.f ? 'Lucia' : 'Jason';
    try { for (const h of x50.headHolders(n)) { const g = x50.build(rec, L.f ? 'Lucia' : 'Jason', L.hairStyle, L.hairHex, L.top); h.add(g); rec.holders.push(h); rec.gs.push(g); } if (rec.holders.length) { d.hair = rec; hairHide(n, true); } } catch (e) { console.warn('x53 hair', e); }
  }
  // stick for elders
  if (L.acc.stick && !d.stick) { try { for (const real of [false, true]) { const rg = lib.makeRig(n, real); if (!rg || !rg.bone('rHand')) continue; const g = new T.Group(); g.add(lib.mesh(new T.CylinderGeometry(0.014, 0.012, 0.92, 8), lib.MAT(0x5a3a22, { r: 0.8 }), 0, -0.3, 0.05)); g.add(lib.mesh(new T.TorusGeometry(0.03, 0.012, 6, 10, Math.PI), lib.MAT(0x5a3a22, { r: 0.8 }), 0, 0.17, 0.05)); const b = rg.bind('rHand'); const w = lib.mountRaw(rg, 'rHand', b.clone(), g, null); if (w) (d.stickW = d.stickW || []).push(w); } d.stick = true; } catch { /* none */ } }
}
function detailOff(n) {
  const d = det.get(n); if (!d || !d.on) return; const lib = X52(); d.on = false; d.sig = '';
  try { const rec = lib.ents[d.key]; if (rec) { lib.clearRec(rec); rec.sig = ''; } } catch { /* none */ }
  if (d.hair) { for (const h of d.hair.holders) if (h.parent) h.parent.remove(h); d.hair = null; hairHide(n, false); }
  if (d.stickW) { d.stickW.forEach((w) => { if (w.parent) w.parent.remove(w); }); d.stickW = null; d.stick = false; }
}
// cloth texture on nearby real bodies (laptop)
function fabricNear(n, on) {
  const lib = X52(); const L = n.__look; if (!lib || !n.__real) return; const cm = lib.clothMats(n); if (!cm) return;
  const fab = on && HIGH() ? (L.fab.top || (L.role === 'mechanic' ? 'denim' : L.role === 'market' ? 'ankara' : '')) : '';
  [cm.top, cm.bottom, cm.look].forEach((arr) => arr.forEach((m) => { const want = fab ? lib.fabric(fab, 128) : null; if ((m.map || null) !== want && m.userData.__f53 !== fab) { m.userData.__f53 = fab; m.map = want; m.needsUpdate = true; } }));
}

/* ---------------- roles ---------------- */
const roles = []; // {n, role, post:[x,z], yaw, lying}
const dress = (o) => { const e = Z.person({ female: !!o.f, skin: o.skin, shirt: o.top, hair: o.hairHex || 0x15110f, pants: o.bot, scale: o.scale || 1, variant: 0 }); return e; };
function spawnRole(def) {
  const e = dress(def); e.place(def.x, def.z, 0); e.ring = [[def.x, def.z], [def.x, def.z], [def.x, def.z], [def.x, def.z]]; e.dir = 1; e.wp = 0; e.speed = 0; e.wait = 0; e.blocked = 0; e.side = 0; e.fall = 0; e.panic = 0; e.followT = 0; e.sayCd = 0; e.female = !!def.f; e.kind = 'npc'; e.lane = 0; e.yaw = def.yaw || 0;
  e.life = { name: def.name, job: def.job, fam: def.fam, goal: def.goal, step: def.step, state: 'role', t: 1e9, fol: 0, cd: 0, lvl: 0 };
  const L = { role: def.role, kid: false, teen: !!def.teen, elder: false, f: !!def.f, acc: def.acc || {}, fab: def.fab || {}, skin: def.skin, h: 1, w: def.w || 1, head: 1, top: def.top, bot: def.bot, hairHex: def.hairHex || 0x15110f, hairStyle: def.hairStyle || 'classic' };
  e.__look = L; e.__basic = true; e.__role = def.role; e.__post = [def.x, def.z]; e.__yaw = def.yaw || 0; e.__lying = !!def.lying; e.g.scale.x *= L.w; e.g.scale.z *= L.w; NPCS().push(e); roles.push(e); return e;
}
function bike(x, z, yaw) {
  const g = new T.Group(), dark = new T.MeshStandardMaterial({ color: 0x1b1b1b, roughness: 0.6 }), red = new T.MeshStandardMaterial({ color: 0xc8302b, roughness: 0.4, metalness: 0.3 });
  const wh = (zz) => { const w = new T.Mesh(new T.TorusGeometry(0.32, 0.07, 8, 18), dark); w.rotation.y = Math.PI / 2; w.position.set(0, 0.34, zz); g.add(w); };
  wh(0.62); wh(-0.62); const bx = (w, h, d, m, px, py, pz) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(px, py, pz); g.add(b); return b; };
  bx(0.22, 0.24, 0.7, red, 0, 0.62, 0.05); bx(0.2, 0.1, 0.55, dark, 0, 0.8, -0.32); bx(0.08, 0.5, 0.08, dark, 0, 0.6, 0.55).rotation.x = -0.35; bx(0.6, 0.05, 0.05, dark, 0, 0.98, 0.5); bx(0.16, 0.14, 0.1, new T.MeshStandardMaterial({ color: 0xffffcc, emissive: 0x665500 }), 0, 0.85, 0.66);
  g.position.set(x, 0, z); g.rotation.y = yaw; Z.scene.add(g); return g;
}
function stall(x, z, yaw) {
  const g = new T.Group(), wood = new T.MeshStandardMaterial({ color: 0x8a5a2b, roughness: 0.9 });
  const b = new T.Mesh(new T.BoxGeometry(2.4, 0.08, 1.0), wood); b.position.y = 0.9; g.add(b); for (const sx of [-1.1, 1.1]) for (const sz of [-0.4, 0.4]) { const l = new T.Mesh(new T.BoxGeometry(0.08, 0.9, 0.08), wood); l.position.set(sx, 0.45, sz); g.add(l); }
  const cols = [0xd62828, 0xe8a317, 0x2f9a55, 0xff7a1a, 0xd62828, 0x7a3fd0]; cols.forEach((c, i) => { const bw = new T.Mesh(new T.CylinderGeometry(0.2, 0.15, 0.1, 10), new T.MeshStandardMaterial({ color: 0xc89b5a })); bw.position.set(-1 + i * 0.4, 0.99, 0); g.add(bw); for (let k = 0; k < 5; k++) { const s = new T.Mesh(new T.SphereGeometry(0.06, 6, 5), new T.MeshStandardMaterial({ color: c, roughness: 0.6 })); s.position.set(-1 + i * 0.4 + (k % 3 - 1) * 0.07, 1.07 + (k > 2 ? 0.05 : 0), (k % 2 - 0.5) * 0.08); g.add(s); } });
  const pole = (sx) => { const p = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 2.3, 6), wood); p.position.set(sx, 1.15, -0.45); g.add(p); }; pole(-1.15); pole(1.15);
  const um = new T.Mesh(new T.BoxGeometry(2.8, 0.06, 1.7), new T.MeshStandardMaterial({ color: 0xd8342b, roughness: 0.8, side: T.DoubleSide })); um.position.set(0, 2.3, -0.1); um.rotation.x = 0.12; g.add(um);
  g.position.set(x, 0, z); g.rotation.y = yaw; Z.scene.add(g); return g;
}
function towel(x, z, hex, yaw) { const t = new T.Mesh(new T.BoxGeometry(0.9, 0.02, 1.9), new T.MeshStandardMaterial({ color: hex, roughness: 1 })); t.position.set(x, 0.03, z); t.rotation.y = yaw; Z.scene.add(t); return t; }
let rolesBuilt = false, sitesBuilt = { stall: false, garage: false };
function buildRoles() {
  if (rolesBuilt) return; const E = window.__extras43, doors = (Z.city && Z.city.doors) || []; if (!doors.length) return; rolesBuilt = true;
  const door = (id) => doors.find((d) => d.id === id);
  const bank = door('bank'), school = door('school'), hotel = door('hotel');
  if (bank) spawnRole({ role: 'security', name: 'Mr Yakubu', job: 'security guard', fam: 'married, three kids', goal: 'watching the bank entrance', step: 'on duty', x: bank.x + 3.2, z: bank.z + bank.face * 2.4, yaw: bank.face > 0 ? 0 : Math.PI, skin: 0x3a2416, top: 0x1b2a41, bot: 0x111827, w: 1.2, scale: 1.04, acc: { cap: ITEM('c', 'cap', 0x101a2e, 'cap'), watch: ITEM('w', 'w', 0x222222, 'rubber') }, hairStyle: 'classic' });
  if (school) spawnRole({ role: 'student', name: 'Ifeoma', job: 'student', fam: 'lives with her parents', goal: 'waiting for her friends before class', step: 'outside school', f: true, teen: true, x: school.x - 3, z: school.z + school.face * 2.4, yaw: school.face > 0 ? 0 : Math.PI, skin: 0x7a4a2e, top: 0xffffff, bot: 0x1b3a5c, scale: 0.9, acc: { bag: ITEM('b', 'bag', 0x2a3a6a, 'pack') }, hairStyle: 'braids', hairHex: 0x0a0a0a, fab: {} });
  if (bank) { const bx = Math.round(bank.x / 64) * 64 + 23.4, bz = Math.round((bank.z - 12) / 64) * 64; bike(bx + 2.2, bz + 9, Math.PI / 2 * 0 + 0); spawnRole({ role: 'okada', name: 'Sule', job: 'okada rider', fam: 'married, two kids', goal: 'waiting for a passenger', step: 'waiting by his bike', x: bx + 0.8, z: bz + 7.6, yaw: Math.PI, skin: 0x4a2c1a, top: 0xe6c31f, bot: 0x20242c, w: 1.0, scale: 1.0, acc: { cap: ITEM('c', 'helmet', 0x1a1a1a, 'cap'), watch: ITEM('w', 'w', 0xc8ccd2, 'steel') } }); }
  // beach people
  const bxs = [-14, -9, 3, 8, 14];
  const bch = [
    { x: bxs[0], z: 256, lying: true, f: true, top: 0xe05aa0, bot: 0x2a4fd0, skin: 0x9b6b47, hairStyle: 'bun', name: 'Bisola', yaw: 0.6, tw: 0xf2c14e, acc: { glasses: ITEM('g', 'g', 0x0c0c0c, 'shades') } },
    { x: bxs[1], z: 257, lying: true, f: false, top: 0xff7a1a, bot: 0x0b7a8a, skin: 0x5a3622, hairStyle: 'lowcut', name: 'Tobi', yaw: -0.3, tw: 0xd8342b, acc: { glasses: ITEM('g', 'g', 0x0c0c0c, 'shades') } },
    { x: bxs[2], z: 254, f: true, top: 0xffd166, bot: 0xffffff, skin: 0x6b4128, hairStyle: 'afro', name: 'Adaeze', yaw: Math.PI, acc: { cap: ITEM('c', 'hat', 0xf4e9cf, 'cap'), bag: ITEM('b', 'bag', 0xd8842b, 'hand') } },
    { x: bxs[3], z: 254.5, f: false, top: 0xf2f2f2, bot: 0x2b6fd8, skin: 0x7a4a2e, hairStyle: 'fade', name: 'Kelechi', yaw: Math.PI + 0.4, acc: { watch: ITEM('w', 'w', 0xd4af37, 'gold') } },
    { x: bxs[4], z: 255, f: false, teen: true, top: 0x2f9a55, bot: 0xd8342b, skin: 0x8d5a3a, hairStyle: 'classic', name: 'Kunle', yaw: 2.3, scale: 0.88, acc: {} },
  ];
  bch.forEach((b, i) => { spawnRole(Object.assign({ role: 'beach', job: 'visiting the beach', fam: 'out with friends', goal: b.lying ? 'sunbathing' : 'enjoying the sea breeze', step: 'at the beach', scale: 1, hairHex: 0x0a0a0a }, b)); if (b.lying) towel(b.x, b.z, b.tw, b.yaw); });
}
function buildSiteRoles() {
  const E = window.__extras43; if (!E || !E.sites) return; const st = E.sites.stall, ga = E.sites.garage;
  if (st && !sitesBuilt.stall) { sitesBuilt.stall = true; stall(st.cx - 3, st.cz + 0.5, Math.PI); spawnRole({ role: 'market', name: 'Mama Nkechi', job: 'market woman', fam: 'widow, four kids', goal: 'selling everything before evening', step: 'selling at her stall', f: true, x: st.cx - 3, z: st.cz + 1.7, yaw: Math.PI, skin: 0x5a3622, top: 0xd8842b, bot: 0x7a2ab0, w: 1.22, scale: 1.0, hairStyle: 'gele', hairHex: 0x0a0a0a, acc: { skirt: ITEM('k', 'wrapper', 0xd8342b, 'midi', 'ankara'), chain: ITEM('h', 'c', 0xd4af37, 'thick') }, fab: { top: 'ankara' } }); }
  if (ga && !sitesBuilt.garage) { sitesBuilt.garage = true; spawnRole({ role: 'mechanic', name: 'Mike', job: 'mechanic', fam: 'single, loves football', goal: 'fixing a customer car', step: 'working at the garage', x: ga.cx + 5, z: ga.cz + 2.5, yaw: -0.6, skin: 0x4a2c1a, top: 0x1f4a8a, bot: 0x1f4a8a, w: 1.12, scale: 1.02, acc: { cap: ITEM('c', 'cap', 0x1f4a8a, 'cap'), watch: ITEM('w', 'w', 0x222222, 'rubber') }, fab: { top: 'denim' } }); }
}

/* ---------------- talk menu options by role (haggle etc.) ---------------- */
const GOODS = [['Tomatoes (big basket)', 16, 8], ['Fresh pepper', 12, 5], ['Yams', 24, 14], ['Smoked fish', 30, 18], ['Oranges (one dozen)', 10, 5]];
function haggle(n, good, price, round, paid) {
  const X = X18(); if (!X) return; const say = (t) => Z.say('npcf', t, n, n.life && n.life.name);
  const offers = [[1, 'Pay ' + fm(price)], [0.75, 'Offer ' + fm(price * 0.75)], [0.55, 'Offer ' + fm(price * 0.55)], [0.35, 'Offer ' + fm(price * 0.35)]];
  const opts = offers.map(([k, lb]) => [lb, () => {
    const offer = Math.max(1, Math.round(price * k)); if (S.money < offer) return Z.toast('You do not have ' + fm(offer) + '.', 'warn');
    const soft = n.__soft == null ? (n.__soft = 0.62 + R() * 0.12) : n.__soft;
    if (k >= 0.99 || k >= soft + 0.15) return buy(n, good, offer, k < 0.99);
    if (k >= soft) { const ctr = Math.max(offer + 1, Math.round(price * (k + soft) / 2 + 1)); say(rp(['Ah, a little more. ' + fm(ctr) + ' and it is yours!', 'Oga, I cannot. ' + fm(ctr) + ' is my last price.'])); return haggleCounter(n, good, ctr, round + 1); }
    say(rp(['Ah ah! Na so? That one is too small!', 'You want me to lose? Add something!', 'Abeg, even my child can sell cheaper than that!'])); if (round >= 2) { say('Go and find another market, my friend. I am tired.'); return; } haggle(n, good, price, round + 1);
  }]);
  opts.push(['Walk away', () => say(rp(['Ah, come back! I go reduce small!', 'Okay, go well. Tomorrow I will be here.']))]);
  X.menu(good + ' - asking ' + fm(price), opts, n);
}
function haggleCounter(n, good, ctr, round) { const X = X18(); X.menu('She says ' + fm(ctr), [['Accept ' + fm(ctr), () => buy(n, good, ctr, true)], ['Try again', () => haggle(n, good, ctr, round)], ['Walk away', () => Z.say('npcf', 'Ah! Okay. God go bless you.', n, n.life && n.life.name)]], n); }
function buy(n, good, paid, bargain) {
  const g = GOODS.find((x) => x[0] === good) || GOODS[0]; S.money -= paid; S.hp = Math.min(100, (S.hp || 0) + (g[1] > 20 ? 14 : 8)); try { SFX.coins(); } catch { /* none */ }
  Z.say('npcf', bargain ? rp(['You are a good bargainer! Take it, God bless you.', 'Ehn, you win today. Next time pay full!']) : 'Thank you, my customer! Come again.', n, n.life && n.life.name); Z.toast('Bought ' + g[0] + ' for ' + fm(paid) + (paid < g[1] ? ' (saved ' + fm(g[1] - paid) + ')' : '') + '. Health up.', 'good');
  const x51 = X51(); if (x51) { x51.express(n, 'happy', 3); x51.nod(n); }
}
function opts(n) {
  const X = X18(); const role = n.__role, say = (t) => Z.say(n.female ? 'npcf' : 'npcm', t, n, n.life && n.life.name), out = [];
  if (role === 'market') out.push(['Buy (haggle)', () => X.menu('Mama Nkechi sells', GOODS.map((g) => [g[0] + ' - ' + fm(g[1]), () => haggle(n, g[0], g[1], 0)]).concat([['Never mind', () => {}]]), n)]);
  else if (role === 'okada') out.push(['Ask for a ride', () => say('Where you dey go? Anywhere in town is ' + fm(8) + '. But today my bike is waiting for my boss - next time!')]);
  else if (role === 'security') out.push(['Ask about the bank', () => say('The bank opens in the day. Stay calm inside, we have cameras everywhere. Do not try anything funny!')]);
  else if (role === 'mechanic') out.push(['Ask about cars', () => say('Bring the car to the garage if it is damaged. I fix engine, tyres, everything. Cheap price!')]);
  else if (role === 'student') out.push(['Ask about school', () => say('Zuri Academy is the best! But the exams are too hard. Please, do you know the answer to question five?')]);
  else if (role === 'beach') out.push(['Ask about the beach', () => say(rp(['The water is warm today. Just do not go too far.', 'Try the beach bar. The cold drinks are very good.']))]);
  return out;
}

/* ---------------- reactions ---------------- */
let gCool = 0, cCool = 0, recCool = 0, lastAmmo = null, shotT = 99;
const busy = (n) => n.fall > 0 || n.__m || n.talkT > 0 || (n.life && ['toDoor', 'inside', 'toCar', 'driving'].includes(n.life.state));
function sayNpc(n, text, cd) { Z.say(n.female ? 'npcf' : 'npcm', text, n, (n.life && n.life.name) || 'Local'); n.sayCd = Math.max(n.sayCd || 0, cd || 20); }
function greetPass(t) {
  if (gCool > 0 || Z.frozen || S.interior) return;
  for (const n of NPCS()) {
    if (!n.vis || busy(n) || (n.sayCd || 0) > 0 || n.__rec || n.__help) continue; const d = hyp(n.x - P.x, n.z - P.z); if (d > 4.6 || d < 1.2) continue;
    if (R() > 0.22) continue; const L = n.__look || {}, h = hr(); const rg = n.__role && ROLE_GREET[n.__role];
    const line = rg && R() < 0.8 ? rp(rg) : rp(h < 12 ? GREET_D : h < 18 ? GREET_A : GREET_E);
    sayNpc(n, line, 45); gCool = 9; const x51 = X51(); if (x51) { x51.express(n, 'happy', 3); x51.lookAt(n, P, 3); if (R() < 0.6) x51.nod(n); } return;
  }
}
function complain() {
  if (cCool > 0 || Z.frozen || S.interior || S.inCar) return;
  const near = NPCS().filter((n) => n.vis && !busy(n) && !n.__rec && !n.__help && (n.sayCd || 0) <= 0 && hyp(n.x - P.x, n.z - P.z) < 11 && hyp(n.x - P.x, n.z - P.z) > 2.5); if (!near.length) return;
  const n = rp(near); let pool; const W = window.__weather && window.__weather.W, cars = (() => { let k = 0; try { for (const c of Z.traffic() || []) if (hyp(c.x - P.x, c.z - P.z) < 30) k++; } catch { /* none */ } return k; })();
  if (W && (W.rain > 0.3 || W.storm > 0.2)) pool = RAIN.concat(NEPA); else if (hr() >= 19 || hr() < 6) pool = NEPA; else if (cars >= 4) pool = TRAFFIC; else pool = R() < 0.4 ? NEPA : R() < 0.6 ? TRAFFIC : R() < 0.5 ? PRICE : (hr() > 11 && hr() < 16 ? HOT : PRICE);
  sayNpc(n, rp(pool), 120); cCool = 24 + R() * 22; const x51 = X51(); if (x51) { x51.express(n, R() < 0.6 ? 'angry' : 'tired', 3.5, 0.6); if (R() < 0.5) x51.shake(n); }
}
function fightSource() {
  for (const n of NPCS()) if (n.vis && n.m && n.m.k === 'fight' && hyp(n.x - P.x, n.z - P.z) < 40) return { x: n.x, z: n.z, who: n };
  if (shotT < 8) return { x: P.x, z: P.z, who: null }; return null;
}
function fightReact(t, dt) {
  const src = fightSource(); if (S.ammo !== undefined) { if (lastAmmo !== null && S.ammo < lastAmmo) shotT = 0; lastAmmo = S.ammo; } shotT += dt;
  for (const n of NPCS()) {
    if (n.__rec && (!src || t > n.__rec.until)) { n.__rec = null; n.speed = n.__role ? 1.5 : n.__sp0 || n.speed; n.__phone = false; continue; }
    if (!src || !n.vis || n.fall > 0 || n.__rec || n.__help || n.__m) continue; const d = hyp(n.x - src.x, n.z - src.z); if (d > 20 || d < 2.5 || n === src.who) continue;
    const L = n.__look || {}; const recorder = recCool <= 0 && (L.teen || L.role === 'student' || R() < 0.3) && d > 5 && !L.kid && !L.elder;
    if (recorder) { n.__rec = { until: t + 9 + R() * 4, x: src.x, z: src.z }; n.__sp0 = n.speed; n.speed = 0; recCool = 2.5; n.yaw = Math.atan2(src.x - n.x, src.z - n.z); sayNpc(n, rp(['Ah! Make I record this one!', 'This one go go viral!', 'Everybody look! I am sending this to the group chat.', 'Fight! Fight! Where is my phone?']), 30); }
    else if (!n.__role || R() < 0.5) { if (!(n.panic > 0)) { n.panic = 5; const a = Math.atan2(n.x - src.x, n.z - src.z); n.flee = [Math.sin(a), Math.cos(a)]; if ((n.sayCd || 0) <= 0) sayNpc(n, rp(['Fight! Make we run!', 'Ah ah! Not my business!', 'Somebody call the police!', 'Ewo! I am leaving here!']), 25); const x51 = X51(); if (x51) x51.express(n, 'scared', 4); } }
  }
}
function helpInjured(t) {
  for (const n of NPCS()) {
    if (n.__help) { const h = n.__help, inj = h.inj; if (inj.__gone) { n.__help = null; continue; } const d = hyp(inj.x - n.x, inj.z - n.z);
      if (h.phase === 0 && d < 1.7) { h.phase = 1; h.t = t; n.speed = 0; n.yaw = Math.atan2(inj.x - n.x, inj.z - n.z); sayNpc(n, rp(['Are you okay? Let me help you.', 'Somebody call an ambulance!', 'Oga, stand up small, I got you.']), 30); const x51 = X51(); if (x51) { x51.express(n, 'scared', 3, 0.6); x51.lookAt(n, inj, 4); } inj.fall = Math.max(inj.fall, 4.2); }
      else if (h.phase === 1 && t - h.t > 3.6) { h.phase = 2; inj.fall = Math.min(inj.fall, 0.5); setTimeout(() => { try { sayNpc(inj, rp(['Thank you, my brother. I am fine.', 'God bless you. I am okay now.']), 30); const x51 = X51(); x51 && x51.express(inj, 'happy', 3); } catch { /* none */ } }, 900); }
      else if (h.phase === 2 && t - h.t > 6) { n.ring = h.ring; n.wp = h.wp; n.speed = h.speed; n.__help = null; n.sayCd = 20; }
      else if (t - h.t0 > 25) { n.ring = h.ring; n.wp = h.wp; n.speed = h.speed; n.__help = null; }
      continue; }
  }
  for (const inj of NPCS()) {
    if (!inj.vis || !(inj.fall > 1.2) || inj.__helped > t) continue; const src = fightSource();
    const helper = NPCS().filter((n) => n !== inj && n.vis && !busy(n) && !n.__help && !n.__rec && !n.panic && !(n.__look && n.__look.kid) && n.fall <= 0 && hyp(n.x - inj.x, n.z - inj.z) < 16 && hyp(n.x - P.x, n.z - P.z) < 40 && !(X18() && X18().trait(n).t === 'hothead')).sort((a, b) => hyp(a.x - inj.x, a.z - inj.z) - hyp(b.x - inj.x, b.z - inj.z))[0];
    inj.__helped = t + 30; if (!helper || src) continue;
    const ring = helper.ring, wp = helper.wp, speed = helper.speed; const tx = inj.x + 1.0, tz = inj.z + 0.4; helper.ring = [[tx, tz], [tx, tz], [tx, tz], [tx, tz]]; helper.wp = 0; helper.dir = 1; helper.speed = 1.8;
    helper.__help = { inj, ring, wp, speed, phase: 0, t: t, t0: t }; inj.fall = Math.max(inj.fall, 6);
  }
}
// role NPCs stand at their post (speed 0 when there, walk back after running away)
function roleStay(n, dt) {
  const post = n.__post; if (!post || n.__help || n.__rec) return; const d = hyp(n.x - post[0], n.z - post[1]);
  if (n.panic > 0) { n.speed = 1.5; return; }
  if (d > 0.7) { n.speed = 1.4; n.ring = [post, post, post, post]; n.wp = 0; } else { n.speed = 0; n.yaw = n.__yaw; if (n.__lying) { n.u.pose = 'sleep'; } }
}

/* ---------------- body post-pass: elder stoop, phone-recording arm ---------------- */
const qT = new T.Quaternion(), qP = new T.Quaternion(), qW = new T.Quaternion(), vR = new T.Vector3(), base = new Map();
function prep(b) { const la = base.get(b.uuid + 'a'); if (la && b.quaternion.equals(la)) b.quaternion.copy(base.get(b.uuid)); else base.set(b.uuid, b.quaternion.clone()); }
function turn(b, axis, ang) { b.parent.updateWorldMatrix(true, false); b.parent.getWorldQuaternion(qP); qW.setFromAxisAngle(axis, ang); qT.copy(qP).invert().multiply(qW).multiply(qP); b.quaternion.premultiply(qT); }
const _v = [0, 1, 2, 3, 4, 5, 6].map(() => new T.Vector3()), _q = [0, 1, 2].map(() => new T.Quaternion());
function aimBone(bone, child, dir, w) {
  const [cur, des] = [_v[5], _v[6]]; bone.updateWorldMatrix(true, false); child.updateWorldMatrix(true, false);
  cur.setFromMatrixPosition(child.matrixWorld).sub(_v[4].setFromMatrixPosition(bone.matrixWorld)).normalize(); des.copy(dir).normalize();
  const wq = bone.getWorldQuaternion(_q[0]), d = _q[1].setFromUnitVectors(cur, des), nq = d.multiply(wq), pq = bone.parent.getWorldQuaternion(_q[2]).invert(), loc = pq.multiply(nq);
  bone.quaternion.slerp(loc, w); bone.updateWorldMatrix(false, true);
}
function post(n, t) {
  const lib = X52(); if (!lib) return; const L = n.__look; if (!L) return; const wantStoop = L.elder, rec = n.__rec;
  if (!wantStoop && !rec && !n.__pp) return; n.__pp = wantStoop || !!rec;
  const rigs = []; const u = n.g.userData; if (u && u.inner && u.inner.visible !== false) rigs.push(lib.makeRig(n, false)); if (n.__real) rigs.push(lib.makeRig(n, true)); const r = vR.set(Math.cos(n.yaw), 0, -Math.sin(n.yaw)).clone();
  const asg = window.__npc53.armSign || 1;
  for (const rg of rigs) { if (!rg) continue; const bs = ['chest', 'rUpArm', 'rArm'].map((k) => rg.bone(k)).filter(Boolean); bs.forEach(prep);
    if (wantStoop && rg.bone('chest')) turn(rg.bone('chest'), r, 0.26);
    if (rec && rg.bone('rUpArm') && rg.bone('rArm') && rg.bone('rHand') && rg.bone('neck')) { // right arm up: phone in front of the face (two-bone IK)
      const up = rg.bone('rUpArm'), fo = rg.bone('rArm'), hd = rg.bone('rHand'), nk = rg.bone('neck'); nk.updateWorldMatrix(true, false);
      const fw = new T.Vector3(Math.sin(n.yaw), 0, Math.cos(n.yaw)), rt = new T.Vector3(fw.z, 0, -fw.x), N = nk.getWorldPosition(new T.Vector3());
      const S0 = up.getWorldPosition(new T.Vector3()), E0 = fo.getWorldPosition(new T.Vector3()), W0 = hd.getWorldPosition(new T.Vector3()), l1 = S0.distanceTo(E0), l2 = E0.distanceTo(W0);
      const T0 = N.clone().addScaledVector(fw, 0.42).addScaledVector(rt, -0.05 * window.__npc53.armSign).add(new T.Vector3(0, 0.1, 0)), dv = T0.clone().sub(S0), d = Math.min(dv.length(), l1 + l2 - 1e-3), dir = dv.normalize();
      const a2 = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a2 * a2)), pole = rt.clone().multiplyScalar(-1 * window.__npc53.armSign).add(new T.Vector3(0, -0.3, 0)); pole.addScaledVector(dir, -pole.dot(dir)).normalize();
      const E1 = S0.clone().addScaledVector(dir, a2).addScaledVector(pole, h); aimBone(up, fo, E1.clone().sub(S0), 1); aimBone(fo, hd, T0.clone().sub(fo.getWorldPosition(new T.Vector3())), 1); }
    bs.forEach((b) => base.set(b.uuid + 'a', b.quaternion.clone())); }
}
function phoneProp(n, on) {
  const lib = X52(); if (!lib) return; const d = det.get(n) || (det.set(n, { key: 'npc' + (n.__id || (n.__id = Math.floor(R() * 1e9))), hair: null, sig: '' }), det.get(n));
  if (on && !d.phoneW) { d.phoneW = []; for (const real of [false, true]) { const rg = lib.makeRig(n, real); if (!rg || !rg.bone('rHand')) continue; const g = new T.Group(); g.add(lib.mesh(new T.BoxGeometry(0.095, 0.19, 0.012), new T.MeshStandardMaterial({ color: 0x111111 }), 0, 0.08, 0.04)); g.add(lib.mesh(new T.PlaneGeometry(0.083, 0.17), new T.MeshBasicMaterial({ color: 0x9ad0ff }), 0, 0.08, 0.047)); const w = lib.mountRaw(rg, 'rHand', rg.bind('rHand').clone(), g, null); if (w) d.phoneW.push(w); } }
  if (!on && d.phoneW) { d.phoneW.forEach((w) => { if (w.parent) w.parent.remove(w); }); d.phoneW = null; }
}

/* ---------------- frame ---------------- */
let acc = 0, tAcc = 0, lookIdx = 0;
const prev = Z.update;
Z.update = (dt) => {
  prev && prev(dt); if (S.mode !== 'play') return; dt = Math.min(dt || 0.016, 0.1); tAcc += dt; acc += dt; const t = tAcc;
  gCool -= dt; cCool -= dt; recCool -= dt;
  if (!rolesBuilt && acc > 0.5) { try { buildRoles(); } catch (e) { console.warn('x53 roles', e); } }
  const ns = NPCS();
  // give each NPC its look (a few per frame)
  for (let k = 0; k < 6 && lookIdx < ns.length; k++, lookIdx++) { const n = ns[lookIdx]; if (n && !n.__look) { try { lookOf(n); applyBasic(n); } catch (e) { console.warn('x53 look', e); } } }
  if (lookIdx >= ns.length) lookIdx = 0;
  for (const n of roles) { try { roleStay(n, dt); } catch { /* none */ } }
  try { fightReact(t, dt); helpInjured(t); } catch (e) { console.warn('x53 react', e); }
  for (const n of ns) { if (n.__rec) { try { phoneProp(n, true); post(n, t); } catch { /* none */ } } else if (det.get(n) && det.get(n).phoneW) phoneProp(n, false); if (n.__look && n.__look.elder && n.vis && hyp(n.x - P.x, n.z - P.z) < 30) { try { post(n, t); } catch { /* none */ } } }
  if (acc < 0.5) return; acc = 0;
  try { buildSiteRoles(); greetPass(t); complain(); } catch (e) { console.warn('x53 talk', e); }
  // budgeted detail
  const K = DESK() ? 10 : 3, near = ns.filter((n) => n.vis && n.g.visible && n.__look && hyp(n.x - P.x, n.z - P.z) < (DESK() ? 30 : 24)).sort((a, b) => hyp(a.x - P.x, a.z - P.z) - hyp(b.x - P.x, b.z - P.z));
  let built = 0;
  near.forEach((n, i) => { const d = det.get(n); if (i < K) { if (!(d && d.on && d.sig === ((n.__real ? n.__real.root.uuid : '') + '|' + n.g.userData.inner.uuid)) && built < 2) { try { detailOn(n); built++; } catch (e) { console.warn('x53 detail', e); } } if (DESK()) fabricNear(n, hyp(n.x - P.x, n.z - P.z) < 14); } else if (i >= (DESK() ? K + 2 : K) && d && d.on) detailOff(n); });
  for (const [n, d] of det) if (d.on && !near.includes(n)) detailOff(n);
};

window.__npc53 = { armIn: 0.8, opts, roles, lookOf, det, armSign: 1, haggle, GOODS, build: buildRoles, state: () => ({ roles: roles.length, detailed: [...det.values()].filter((d) => d.on).length }) };
})();
