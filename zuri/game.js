// ZURI CITY: engine. World, people, cars, camera, controls, HUD. Missions live in missions.js.
const Z = (() => {
'use strict';
const T = THREE, $ = (s) => document.querySelector(s);
const rnd = (a, b) => a + Math.random() * (b - a), pick = (a) => a[Math.floor(Math.random() * a.length)], clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const hyp = Math.hypot, TAU = Math.PI * 2;
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const touch = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
const Zs = { T, $, rnd, pick, clamp, lerp, hyp, angDiff, touch };
const S = { name: 'Amara', gender: 'girl', skin: 0x6b4128, hour: 9, money: 100, wanted: 0, ammo: 12, reserve: 60, mode: 'start', time: 0, inCar: null, interior: null, lock: false };
Zs.S = S; Zs.TAU = TAU;
let renderer, scene, camera, fx, city, traffic = [], parked = [], npcs = [], cops = [], statics = [], dyn = [], clock = new T.Clock();
const P = { x: 0, z: 0, y: 0, yaw: 0, vy: 0, ground: true, spd: 0, phase: 0, a: null, r: 0.42, aimT: 0, fireCd: 0, reloadT: 0, run: false, stepT: 0, noise: 0 };
const cam = { yaw: 0, pitch: 0.28, dist: 5.4, fix: null };
const keys = {}, mouse = { down: false, rdown: false }, joy = { x: 0, z: 0, id: null }, look = { id: null, x: 0, y: 0 };
let world = { boxes: [], circles: [] }, lastStep = 0, groundY = 0.035;
Zs.P = P; Zs.cam = cam; Zs.keys = keys; Zs.mouse = mouse;

/* ------------------------------------------------ people */
function person(o) {
  const g = (PEOPLE.ready && PEOPLE.make(o)) || GFX.makePerson({ skin: o.skin, shirt: o.shirt, hair: o.hair, female: o.female, scale: o.scale }); scene.add(g);
  const e = { g, u: g.userData, x: 0, z: 0, y: groundY, yaw: 0, r: 0.42 * (o.scale > 0.8 ? 1 : 0.8), phase: 0, spd: 0, o }; e.u.pose = e.u.pose || 'stand'; if (!e.u.isVRM) { e.u.pose = 'stand'; }
  e.place = (x, z, yaw) => { e.x = x; e.z = z; if (yaw != null) e.yaw = yaw; e.sync(); }; e.sync = () => { g.position.set(e.x, e.y, e.z); g.rotation.y = e.yaw; };
  e.walkAnim = (spd, dt, mul = 1) => { const u = e.u, amt = clamp(spd / 3, 0, 1.4); { const A = 0.7 * amt, sA = Math.max(0.14, Math.sin(Math.min(A, 1.2))); e.phase += (Math.PI * spd * mul) / (1.8 * sA) * dt; } const s = Math.sin(e.phase) * 0.7 * amt; u.legL.rotation.x = s; u.legR.rotation.x = -s; u.armL.rotation.x = -s * 0.9; u.armR.rotation.x = s * 0.9; u.speed = clamp(spd / 6, 0, 1); if (u.isVRM) u.sync(dt); else { g.position.y = e.y + Math.abs(Math.cos(e.phase)) * 0.03 * amt; } };
  return e;
}
Zs.person = person;
const SK = [0x8d5a3a, 0x6b4128, 0x4a2c1a, 0xa8714a, 0xc68a5e, 0x5a3622];
const SH = [0xd94a4a, 0x2f6fd8, 0xf2c14e, 0x2f9a55, 0xffffff, 0xa24fd0, 0xe8e0d0, 0x20242c, 0xf29ac0, 0x1f8a8a, 0xff7a1a, 0x7a1f2b, 0x1b3a5c, 0xb8860b, 0x6fcf97, 0x8ecae6, 0xe63946, 0x9b5de5, 0x3a3a3a, 0xf4a261, 0x2a9d8f, 0xcdb4db, 0xffd166, 0x118ab2, 0x8d99ae, 0xe9c46a, 0x588157, 0xd62828, 0x00b4d8, 0xf72585];
const PANTS = [0x2b3a5c, 0x20242c, 0x4a3b2a, 0x3a2f4a, 0x111111, 0x5c4033, 0x1f5f3a, 0x6b6b6b, 0xbfa77a, 0x7a1f2b, 0x264653, 0x9a8c98, 0x355070, 0xe5e5e5, 0x8b5e3c];
const HAIR = [0x15110f, 0x15110f, 0x2a1c14, 0x3b2a20, 0x0a0a0a, 0x4a2c1a, 0x6b6b6b, 0x8a5a2b];
const NPC_LINES = { f: ['Hello! The weather is lovely today.', 'Good day. Please, mind the traffic.', 'Hi! Have you tried the new bakery?'], m: ['How far? Everything dey fine?', 'Good morning, my friend. Welcome to Zuri City.', 'Abeg, the traffic today is serious.'] };

function makeNpc(bi, bj, idx) {
  const roll = Math.random(), kid = roll < 0.12, teen = roll >= 0.12 && roll < 0.2, female = Math.random() < 0.5, e = person({ female, skin: pick(SK), shirt: pick(SH), hair: pick(HAIR), pants: pick(PANTS), scale: kid ? rnd(0.66, 0.74) : teen ? rnd(0.86, 0.92) : rnd(0.98, 1.06), variant: 0 });
  const bx = bi * 64, bz = bj * 64, o = 23.4, ring = [[bx - o, bz - o], [bx + o, bz - o], [bx + o, bz + o], [bx - o, bz + o]];
  { const sw = rnd(0.92, 1.1); e.g.scale.x *= sw; e.g.scale.z *= sw; } e.ring = ring; e.dir = Math.random() < 0.5 ? 1 : -1; e.wp = Math.floor(rnd(0, 4)); const a = ring[e.wp], b = ring[(e.wp + e.dir + 4) % 4], t = Math.random(); e.place(lerp(a[0], b[0], t), lerp(a[1], b[1], t), 0);
  e.speed = rnd(1.1, 1.7); e.wait = 0; e.blocked = 0; e.side = 0; e.fall = 0; e.panic = 0; e.followT = 0; e.sayCd = 0; e.female = female; e.kind = 'npc'; e.lane = 0; npcs.push(e); return e;
}

/* ------------------------------------------------ cars */
const PAL = [0xd8342b, 0x2f6fd8, 0xe2e2e2, 0x2a2f38, 0xf2b630, 0x2e8b57, 0x6b2d8a, 0x111111, 0xc8c8c8, 0x7a1f2b, 0x1b3a5c, 0xe86f1a, 0x0f6b6b, 0x8a8f99, 0xf4f4f4, 0xb8860b, 0x3b2a20, 0xff5c8a, 0x4a5d23];
function carObj(color, x, z, yaw, type) { type = type || pick(['sedan', 'suv', 'hatch', 'coupe', 'sports', 'van', 'pickup', 'sedan', 'hatch', 'keke', 'keke', 'bus']); const m = CITY.makeCar(color, type); m.position.set(x, groundY, z); scene.add(m); const c = { m, x, z, yaw, v: 0, color, kind: 'car', w: 1.0, l: 2.2, type }; setCar(c); return c; }
function setCar(c) { c.m.position.set(c.x, groundY, c.z); c.m.rotation.y = c.yaw - Math.PI / 2; }
function buildTraffic() {
  const RX = city.ROADS_X, RZ = city.ROADS_Z;
  RZ.forEach((z) => [[3.6, Math.PI / 2, 1], [-3.6, -Math.PI / 2, -1]].forEach(([off, yaw, dir]) => { const n = window.ZURI_LITE ? 1 : 2; for (let k = 0; k < n; k++) { const c = carObj(pick(PAL), rnd(-290, 290), z + off, yaw); c.lane = { axis: 'x', fixed: z + off, dir }; c.vmax = rnd(8, 12); traffic.push(c); } }));
  RX.forEach((x) => [[-3.6, 0, 1], [3.6, Math.PI, -1]].forEach(([off, yaw, dir]) => { const n = window.ZURI_LITE ? 1 : 2; for (let k = 0; k < n; k++) { const c = carObj(pick(PAL), x + off, rnd(-290, 280), yaw); c.lane = { axis: 'z', fixed: x + off, dir }; c.vmax = rnd(8, 12); traffic.push(c); } }));
  // parked cars along the curbs (never inside a junction)
  let guard = 0; while (parked.length < (window.ZURI_LITE ? 34 : 90) && guard++ < 900) {
    const horiz = Math.random() < 0.5, road = horiz ? pick(RZ) : pick(RX), along = rnd(-280, 280), side = Math.random() < 0.5 ? 1 : -1, off = 5.7 * side;
    const nearJ = (horiz ? RX : RZ).some((r) => Math.abs(r - along) < 12); if (nearJ) continue; const x = horiz ? along : road + off, z = horiz ? road + off : along;
    if (parked.some((p) => hyp(p.x - x, p.z - z) < 7)) continue; const yaw = horiz ? (side > 0 ? Math.PI / 2 : -Math.PI / 2) : (side > 0 ? Math.PI : 0), c = carObj(pick(PAL), x, z, yaw); c.parked = true; parked.push(c);
    world.boxes.push(c.box = { x, z, hw: horiz ? 2.25 : 1.05, hd: horiz ? 1.05 : 2.25, car: c });
  }
}
const green = (axis, t) => ((Math.floor(t / 12) % 2) === 0) === (axis === 'x');
function updateTraffic(dt) {
  const RX = city.ROADS_X, RZ = city.ROADS_Z, t = S.time;
  for (const c of traffic) {
    if (c.taken) continue; const l = c.lane, s = l.axis === 'x' ? c.x : c.z; let want = c.vmax;
    for (const o of traffic) { if (o === c || o.taken || o.lane.axis !== l.axis || o.lane.fixed !== l.fixed || o.lane.dir !== l.dir) continue; const os = l.axis === 'x' ? o.x : o.z, gap = (os - s) * l.dir; if (gap > 0 && gap < 12) want = Math.min(want, Math.max(0, (gap - 6.5) * 1.5)); }
    const crossings = l.axis === 'x' ? RX : RZ; for (const cr of crossings) { const gap = (cr - s) * l.dir; if (gap > 4 && gap < 14 && !green(l.axis, t)) want = Math.min(want, Math.max(0, (gap - 6.2) * 1.6)); }
    const check = (b) => { const bs = l.axis === 'x' ? b.x : b.z, bf = l.axis === 'x' ? b.z : b.x, gap = (bs - s) * l.dir; if (Math.abs(bf - l.fixed) < 2.6 && gap > 0 && gap < 13) want = Math.min(want, Math.max(0, (gap - 5.5) * 1.4)); };
    if (!S.inCar && !S.interior) check(P); if (S.inCar) check(S.inCar); for (const n of npcs) if (n.vis && Math.abs(n.x - c.x) < 20 && Math.abs(n.z - c.z) < 20) check(n);
    c.v += (want - c.v) * Math.min(1, dt * 2.0); const d = c.v * l.dir * dt; if (l.axis === 'x') { c.x += d; if (c.x > 300) c.x = -300; if (c.x < -300) c.x = 300; } else { c.z += d; if (c.z > 286) c.z = -300; if (c.z < -300) c.z = 286; } setCar(c);
  }
}

/* ------------------------------------------------ collision */
function blocked(x, z, r, ignore) {
  for (const b of world.boxes) { if (b.car && b.car.taken) continue; if (Math.abs(x - b.x) < b.hw + r && Math.abs(z - b.z) < b.hd + r) return b; }
  for (const c of world.circles) { if (Math.abs(x - c.x) < c.r + r && Math.abs(z - c.z) < c.r + r && hyp(x - c.x, z - c.z) < c.r + r) return c; }
  return null;
}
function slide(e, dx, dz, r) { const nx = e.x + dx, nz = e.z + dz; let mx = false, mz = false; if (!blocked(nx, e.z, r)) { e.x = nx; mx = true; } if (!blocked(e.x, nz, r)) { e.z = nz; mz = true; } return mx || mz; }
Zs.blocked = blocked; Zs.slide = slide;
function inBounds(e) { const B = city.BOUNDS; if (S.interior) return; e.x = clamp(e.x, B.x0, B.x1); e.z = clamp(e.z, B.z0, B.z1); }

/* ------------------------------------------------ NPC behaviour */
function updateNpcs(dt) {
  const px = P.x, pz = P.z;
  for (const n of npcs) {
    const d = hyp(n.x - px, n.z - pz); n.vis = d < 85 && !S.interior; n.g.visible = n.vis; if (!n.vis) continue; const sh = d < 28; if (n.shOn !== sh) { n.shOn = sh; n.g.traverse((o) => { if (o.isMesh) o.castShadow = sh; }); }
    n.sayCd = Math.max(0, n.sayCd - dt);
    if (n.fall > 0) { n.fall -= dt; n.u.pose = n.fall > 0.4 ? 'sleep' : 'stand'; n.u.sync && n.u.sync(dt); n.g.position.y = n.y; continue; }
    let sp = n.speed * (n.panic > 0 ? 3.2 : 1); n.panic = Math.max(0, n.panic - dt);
    if (n.talkT > 0) { n.talkT -= dt; sp = 0; n.yaw += angDiff(n.yaw, Math.atan2(px - n.x, pz - n.z)) * Math.min(1, dt * 5); }
    else {
      let tx, tz; if (n.panic > 0 && n.flee) { tx = n.x + n.flee[0] * 10; tz = n.z + n.flee[1] * 10; } else { const wp = n.ring[(n.wp + n.dir + 4) % 4]; tx = wp[0]; tz = wp[1]; if (hyp(tx - n.x, tz - n.z) < 0.8) n.wp = (n.wp + n.dir + 4) % 4; }
      let want = Math.atan2(tx - n.x, tz - n.z); n.crossing = false;
      // people never walk through each other: stop, then step around
      let ahead = null; const all = [P, ...npcs, ...cops]; for (const o of all) { if (o === n || (o.g && !o.g.visible) || o === P && S.inCar) continue; const dx = o.x - n.x, dz = o.z - n.z, dd = hyp(dx, dz); if (dd < 1.35 && Math.cos(angDiff(n.yaw, Math.atan2(dx, dz))) > 0.25) { ahead = o; break; } }
      if (ahead) { n.blocked += dt; sp = n.blocked < 0.6 ? 0 : sp * 0.6; if (n.blocked > 0.6) { if (!n.side) n.side = Math.random() < 0.5 ? 1 : -1; want += n.side * 1.1; } } else { n.blocked = Math.max(0, n.blocked - dt * 2); if (n.blocked === 0) n.side = 0; }
      n.yaw += angDiff(n.yaw, want) * Math.min(1, dt * 6);
      // being followed
      if (S.mode === 'play' && !S.inCar && d < 6 && d > 1.6 && P.spd > 1 && Math.cos(angDiff(n.yaw, Math.atan2(px - n.x, pz - n.z))) < -0.3) n.followT += dt; else n.followT = Math.max(0, n.followT - dt);
      if (n.followT > 3.5 && n.sayCd === 0) { n.talkT = 2.8; n.followT = 0; n.sayCd = 25; Zs.say(n.female ? 'npcf' : 'npcm', 'Why are you following me?', n); }
    }
    if (sp > 0.05) { const mx = Math.sin(n.yaw) * sp * dt, mz = Math.cos(n.yaw) * sp * dt; if (!slide(n, mx, mz, n.r)) { n.blocked += dt; } }
    n.sync(); n.walkAnim(sp, dt); n.g.position.y = n.y + (n.u.isVRM ? 0 : n.g.position.y - n.y);
  }
  // hard separation between all standing people (player included): nobody passes through anybody
  const list = [...npcs.filter((n) => n.vis && n.fall <= 0), ...cops, ...(S.inCar ? [] : [P]), ...(Zs.extra || [])];
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const a = list[i], b = list[j], dx = b.x - a.x, dz = b.z - a.z, d = hyp(dx, dz), min = (a.r || 0.42) + (b.r || 0.42) - 0.02; if (d < min && d > 0.0001) { const push = (min - d) / 2, ux = dx / d, uz = dz / d, pa = a === P ? 0.2 : 1, pb = b === P ? 0.2 : 1, sa = pa / (pa + pb), sb = pb / (pa + pb); if (!blocked(a.x - ux * push * 2 * sa, a.z - uz * push * 2 * sa, a.r || 0.42)) { a.x -= ux * push * 2 * sa; a.z -= uz * push * 2 * sa; } if (!blocked(b.x + ux * push * 2 * sb, b.z + uz * push * 2 * sb, b.r || 0.42)) { b.x += ux * push * 2 * sb; b.z += uz * push * 2 * sb; } } }
}

/* ------------------------------------------------ audio helpers and speech */
let subT = 0;
function showSub(who, text) { const el = $('#sub'); el.innerHTML = (who ? '<b>' + who + ':</b> ' : '') + text; el.classList.add('on'); clearTimeout(subT); subT = setTimeout(() => el.classList.remove('on'), 1800 + text.length * 70); }
function say(voice, text, actor, nameLabel) { const label = nameLabel || (actor && actor.nm) || ''; showSub(label, text); return VOICE.speak(voice, text, { onStart() { if (actor && actor.u) actor.u.talk = 1; }, onEnd() { if (actor && actor.u) { actor.u.talk = 0; actor.u.word = ''; } }, onWord(w) { if (actor && actor.u) { actor.u.word = w; actor.u.wordN = (actor.u.wordN || 0) + 1; actor.u.wordT = performance.now(); } } }); }
Zs.say = say; Zs.showSub = showSub;
function toast(t, cls) { const d = document.createElement('div'); d.className = 'toast ' + (cls || ''); d.textContent = t; $('#toasts').appendChild(d); setTimeout(() => d.remove(), 3200); }
Zs.toast = toast;

/* ------------------------------------------------ player */
function setPlayerLook() { const f = S.gender === 'girl'; const old = P.a; if (old) scene.remove(old.g); P.a = person({ female: f, skin: S.skin, shirt: f ? 0xc9486b : 0x2f6fd8, hair: 0x15110f, pants: f ? 0x2b3a5c : 0x20242c, scale: 1 }); P.a.nm = S.name; P.a.r = 0.42; Zs.pa = P.a; }
function teleport(x, z, yaw) { P.x = x; P.z = z; P.y = groundY; P.vy = 0; if (yaw != null) { P.yaw = yaw; cam.yaw = yaw; } P.climb = null; P.mdir = P.yaw; P.spd = 0; }
Zs.teleport = teleport; Zs.setPlayerLook = setPlayerLook;
const wantFire = () => (mouse.down || keys.fire);
const WEAPONS = [{ n: 'Pistol', mag: 12, cd: 0.3, rad: 0.55, range: 55 }, { n: 'SMG', mag: 30, cd: 0.085, rad: 0.6, range: 50 }, { n: 'Shotgun', mag: 6, cd: 0.85, rad: 1.3, range: 28 }]; Zs.WEAPONS = WEAPONS; S.weapon = 0; S.owned = [true, false, false]; S.stash = [{}, { a: 0, r: 0 }, { a: 0, r: 0 }];
function setWeapon(i) { if (!S.owned[i] || i === S.weapon || S.inCar) return; S.stash[S.weapon] = { a: S.ammo, r: S.reserve }; S.weapon = i; S.ammo = S.stash[i].a || 0; S.reserve = S.stash[i].r || 0; P.reloadT = 0; P.fireCd = 0.3; SFX.click(); toast(WEAPONS[i].n + ' ready'); if (S.ammo === 0 && S.reserve > 0) reload(); }
Zs.setWeapon = setWeapon;
function shoot() {
  const W = WEAPONS[S.weapon || 0];
  if (P.fireCd > 0 || P.reloadT > 0 || S.inCar) return; if (S.ammo <= 0) { SFX.empty(); P.fireCd = 0.25; if (S.reserve > 0) reload(); return; }
  S.ammo--; P.fireCd = W.cd; if (S.weapon === 2) { SFX.shot(); } P.aimT = 2.5; SFX.shot(); SFX.shell(); P.noise = 100; Zs.onLoud && Zs.onLoud('shot');
  // muzzle flash and tracer toward the crosshair
  const dir = new T.Vector3(); camera.getWorldDirection(dir); const o = new T.Vector3(P.x + Math.sin(P.yaw) * 0.5, P.y + 1.3, P.z + Math.cos(P.yaw) * 0.5);
  const fl = new T.PointLight(0xffc070, 3, 9); fl.position.copy(o); scene.add(fl); setTimeout(() => scene.remove(fl), 60);
  const end = camera.position.clone().add(dir.clone().multiplyScalar(60)); const geo = new T.BufferGeometry().setFromPoints([o, end]); const ln = new T.Line(geo, new T.LineBasicMaterial({ color: new T.Color(3, 2.4, 1) })); scene.add(ln); setTimeout(() => { scene.remove(ln); geo.dispose(); }, 50);
  // hit test against people along the ray
  let best = null, bd = 1e9; for (const n of [...npcs, ...cops, ...(Zs.extra || [])]) { if (!n.g.visible || n.fall > 0) continue; const vx = n.x - camera.position.x, vz = n.z - camera.position.z, vy = n.y + 1.0 - camera.position.y, t = vx * dir.x + vy * dir.y + vz * dir.z; if (t < 1 || t > W.range) continue; const px2 = camera.position.x + dir.x * t, py = camera.position.y + dir.y * t, pz2 = camera.position.z + dir.z * t; if (hyp(px2 - n.x, pz2 - n.z) < W.rad && py > n.y && py < n.y + 1.9 && t < bd) { bd = t; best = n; } }
  if (best && best.kind === 'npc') { best.fall = 3; wanted(2, 'shotNpc'); VOICE.speak(best.female ? 'npcf' : 'npcm', 'Ah!'); } else if (best && (best.kind === 'cop' || best.police)) { best.fall = 3; wanted(4, 'killcop'); }
  // everyone nearby panics ("Ewo! Chineke!")
  let said = false; for (const n of npcs) if (n.vis && hyp(n.x - P.x, n.z - P.z) < 30 && n.fall <= 0) { n.panic = 6; const a = Math.atan2(n.x - P.x, n.z - P.z); n.flee = [Math.sin(a), Math.cos(a)]; if (!said && n.sayCd === 0 && hyp(n.x - P.x, n.z - P.z) < 18) { said = true; n.sayCd = 6; say(n.female ? 'npcf' : 'npcm', pick(['Ewo! Chineke!', 'Ah! Ah! Gun! Run!', 'Chai! Somebody help!']), n); } }
  if (!S.interior) wanted(1, 'gunshot');
  if (S.ammo === 0 && S.reserve > 0) setTimeout(reload, 400);
}
function reload() { if (P.reloadT > 0 || S.ammo >= WEAPONS[S.weapon || 0].mag || S.reserve <= 0) return; P.reloadT = 1.6; SFX.reload(); toast('Reloading...'); }
function finishReload() { const need = WEAPONS[S.weapon || 0].mag - S.ammo, take = Math.min(need, S.reserve); S.ammo += take; S.reserve -= take; }
function wantedRaw(n) { S.wanted = Math.min(5, Math.max(S.wanted, n)); S.wantedT = 30; Zs.onWanted && Zs.onWanted(); }
// `why` says what the player did, so the Police Mode setting (extras49) can decide whether the police react at all
function wanted(n, why) { if (Zs.policeGate && Zs.policeGate(n, why || 'unknown') === false) return; wantedRaw(n); }
Zs.wantedRaw = wantedRaw;
Zs.wanted = wanted; Zs.shoot = shoot; Zs.reload = reload;

function playerUpdate(dt) {
  if (S.mode !== 'play' || Zs.frozen) { if (P.a) { P.a.u.speed = 0; P.a.walkAnim(0, dt); } return; }
  P.fireCd = Math.max(0, P.fireCd - dt); P.aimT = Math.max(0, P.aimT - dt); P.noise = Math.max(0, P.noise - dt * 60);
  if (P.reloadT > 0) { P.reloadT -= dt; if (P.reloadT <= 0) finishReload(); }
  if (S.inCar) { carDrive(dt); P.mdir = P.yaw; P.climb = null; P.crouchT = false; return; }
  P.sta = P.sta == null ? 100 : P.sta; P.squat = P.squat || 0; P.mdir = P.mdir == null ? P.yaw : P.mdir; P.lean = P.lean || 0;
  const swimming = !S.interior && P.z > SEA_Z + 2; P.swimming = swimming;
  let ix = (keys.d ? 1 : 0) - (keys.a ? 1 : 0) + joy.x, iz = (keys.w ? 1 : 0) - (keys.s ? 1 : 0) + joy.z; const mag = Math.min(1, hyp(ix, iz)); if (mag > 1) { ix /= mag; iz /= mag; }
  const aiming = P.aimT > 0 || mouse.rdown || wantFire(); if (wantFire()) shoot();
  const fwd = [Math.sin(cam.yaw), Math.cos(cam.yaw)], right = [-Math.cos(cam.yaw), Math.sin(cam.yaw)];
  let dx = fwd[0] * iz + right[0] * ix, dz = fwd[1] * iz + right[1] * ix; const dl = hyp(dx, dz); const moving = dl > 0.12 && !P.climb;
  // jump input is remembered for a moment so a press just before landing still jumps
  if (keys.space) { P.jumpBuf = 0.16; keys.space = false; } P.jumpBuf = Math.max(0, (P.jumpBuf || 0) - dt);
  if (P.jumpBuf > 0 && P.ground && !P.climb && !swimming) { P.crouchT = false; P.vy = 5.6; P.ground = false; P.jumpBuf = 0; P.jumpAt = S.time; }
  const crouch = !!P.crouchT && P.ground && !swimming && !P.climb;
  // sprint with stamina: running drains it, resting refills it, empty = out of breath until some comes back
  const wantRun = (keys.shift || P.run) && moving && !aiming && !crouch && !swimming;
  const run = wantRun && !P.exh && P.sta > 0.4;
  if (run && P.spd > 3.2) { P.sta = Math.max(0, P.sta - 15 * dt); P.staWait = 1.1; if (P.sta <= 0.4) { P.exh = 1; if (P.run) { P.run = false; const rb = $('#bRun'); rb && rb.classList.remove('on'); } toast('Out of breath. Catch your breath.', 'warn'); } }
  else { P.staWait = Math.max(0, (P.staWait || 0) - dt); if (!P.staWait) P.sta = Math.min(100, P.sta + (moving ? 12 : 26) * dt * (crouch ? 1.3 : 1)); if (P.exh && P.sta >= 28) P.exh = 0; }
  const quiet = !!S.interior; const maxSp = crouch ? (quiet ? 1.2 : 1.6) : quiet ? (run ? 5.2 : 2.3) : run ? 6.6 : (P.exh && wantRun ? 2.5 : 3.1);
  const tgt = moving ? maxSp * Math.min(1, dl) : 0;
  // gentle start, quick-but-soft stop; the body keeps travelling a little after you let go
  P.spd += (tgt - P.spd) * Math.min(1, dt * (tgt > P.spd ? (run ? 4.6 : 7) : 8.5));
  if (moving) {
    dx /= dl; dz /= dl; const want = Math.atan2(dx, dz), dif = angDiff(P.mdir, want);
    // turning while running makes a wide arc; a full U-turn brakes first
    if (Math.abs(dif) > 2.3 && P.spd > 3) P.spd *= Math.max(0, 1 - dt * 4.5);
    const tr = P.spd > 4.5 ? 4.2 : P.spd > 2.6 ? 6.5 : 11; P.mdir += dif * Math.min(1, dt * tr);
    P.lean += (clamp(-dif * (P.spd / 6.6) * 0.5, -0.28, 0.28) - P.lean) * Math.min(1, dt * 7);
    if (!aiming) P.yaw += angDiff(P.yaw, P.mdir) * Math.min(1, dt * 13);
  } else P.lean += (0 - P.lean) * Math.min(1, dt * 8);
  if (aiming) P.yaw += angDiff(P.yaw, cam.yaw) * Math.min(1, dt * 16);
  if (run && P.spd > 4) P.noise = Math.max(P.noise, 60);
  if (P.climb) climbStep(dt);
  else {
    if (P.spd > 0.04) { const ok = slide(P, Math.sin(P.mdir) * P.spd * dt, Math.cos(P.mdir) * P.spd * dt, P.r); if (!ok && moving && !(P.pushT > 0)) P.spd *= 0.85; }
    inBounds(P);
    // push into something low (bench, fence, parked car) and the player climbs over it
    if (moving && P.ground && !crouch && !swimming && !S.interior) {
      const px = P.x + Math.sin(P.mdir) * 0.8, pz = P.z + Math.cos(P.mdir) * 0.8, b = blocked(px, pz, P.r);
      if (b && climbable(b)) { P.pushT = (P.pushT || 0) + dt; if (P.pushT > 0.16) startClimb(b); } else P.pushT = 0;
    } else P.pushT = 0;
  }
  // jump arc and landing: hard landings squash the body and take a little speed away
  if (!P.climb) { if (!P.ground) { P.vy -= 16 * dt; P.y += P.vy * dt; if (P.y <= groundY) { const hit = -P.vy; P.y = groundY; P.vy = 0; P.ground = true; SFX.footstep(); if (hit > 3) { P.squat = clamp(hit / 6.5, 0.35, 1); P.spd *= 1 - P.squat * 0.35; P.landKick = P.squat; } } } else P.y = groundY; }
  P.squat = Math.max(0, P.squat - dt * 4.2);
  const a = P.a; a.x = P.x; a.z = P.z; a.y = P.y; a.yaw = P.yaw; a.u.armed = true; a.u.aim = lerp(a.u.aim || 0, aiming ? 1 : 0, Math.min(1, dt * 10));
  a.u.pose = swimming ? 'swim' : P.climb ? 'climb' : !P.ground ? 'air' : P.squat > 0.06 ? 'land' : crouch ? 'crouch' : 'stand';
  a.u.air = clamp(P.vy / 5.6, -1, 1); a.u.squat = P.squat; a.u.climb = P.climb ? P.climb.t / P.climb.dur : 0; P.pose = a.u.pose;
  a.sync(); a.g.rotation.z = P.ground && !swimming ? P.lean : 0; a.walkAnim(swimming ? Math.max(P.spd, 1.2) : crouch ? P.spd * 1.5 : P.spd, dt, run ? 1.1 : 1);
  if (P.spd > 1.2 && P.ground && !crouch) { P.stepT += dt * P.spd; if (P.stepT > (run ? 2.6 : 2.2)) { P.stepT = 0; const gr = S.interior ? 'floor' : (P.x > -300 ? 'floor' : 'grass'); SFX.footstep(gr); } }
}
const SEA_Z = 292.5;
const climbable = (b) => b.car ? true : (b.hw !== undefined && b.hw <= 1.6 && b.hd <= 1.6);
function startClimb(b) {
  const sx = Math.sin(P.mdir), sz = Math.cos(P.mdir); let ex = null, ez = null;
  for (let d = 1.0; d <= 5.2; d += 0.35) { const lx = P.x + sx * d, lz = P.z + sz * d; if (!blocked(lx, lz, 0.5)) { ex = lx; ez = lz; break; } }
  P.pushT = 0; if (ex == null) return;
  const h = b.car ? 1.2 : 0.95; P.climb = { t: 0, dur: 0.5 + hyp(ex - P.x, ez - P.z) * 0.06, sx: P.x, sz: P.z, ex, ez, h }; P.spd = Math.max(P.spd, 2.2); P.ground = false; P.vy = 0; SFX.footstep();
}
function climbStep(dt) {
  const c = P.climb; c.t += dt; const k = clamp(c.t / c.dur, 0, 1), e = k * k * (3 - 2 * k);
  P.x = c.sx + (c.ex - c.sx) * e; P.z = c.sz + (c.ez - c.sz) * e; P.y = groundY + Math.sin(Math.PI * Math.pow(k, 0.8)) * (c.h + 0.1);
  if (k >= 1) { P.climb = null; P.ground = true; P.y = groundY; P.vy = 0; P.squat = 0.45; P.landKick = 0.3; P.spd = Math.min(P.spd, 3); SFX.footstep(); }
}
Zs.carDrive = null;

/* ------------------------------------------------ driving */
function nearestCar() { let best = null, bd = 4.5; for (const c of [...parked, ...traffic]) { const d = hyp(c.x - P.x, c.z - P.z); if (d < bd) { bd = d; best = c; } } return best; }
function enterCar(c) { c.taken = true; if (c.box) { c.box.car = c; } if (!c.parked) { traffic.splice(traffic.indexOf(c), 1); } else { parked.splice(parked.indexOf(c), 1); } c.parkedNow = false; c.v = 0; S.inCar = c; P.a.g.visible = false; SFX.door(); SFX.engine.start(); toast('Driving. W/S gas and brake, A/D steer, Space handbrake, H horn, E to get out'); cam.dist = 9; }
function exitCar() { const c = S.inCar; if (!c) return; SFX.engine.stop(); SFX.door(); S.inCar = null; c.taken = false; c.parked = true; c.v = 0; c.box = { x: c.x, z: c.z, hw: Math.abs(Math.sin(c.yaw)) > 0.5 ? 2.25 : 1.05, hd: Math.abs(Math.sin(c.yaw)) > 0.5 ? 1.05 : 2.25, car: c }; world.boxes.push(c.box); parked.push(c); const sx = Math.cos(c.yaw) * 2.4, sz = -Math.sin(c.yaw) * 2.4; P.x = c.x + sx; P.z = c.z + sz; if (blocked(P.x, P.z, P.r)) { P.x = c.x - sx; P.z = c.z - sz; } P.a.g.visible = true; cam.dist = 5.4; }
function carDrive(dt) {
  const c = S.inCar; let thr = (keys.w ? 1 : 0) - (keys.s ? 1 : 0) + (joy.z), steer = (keys.a ? 1 : 0) - (keys.d ? 1 : 0) - joy.x; thr = clamp(thr, -1, 1); steer = clamp(steer, -1, 1);
  const hand = keys.space; if (thr > 0) c.v += (thr * 15 - (c.v > 22 ? (c.v - 22) * 2 : 0)) * dt; else if (thr < 0) c.v += (c.v > 0 ? thr * 26 : thr * 8) * dt; else c.v -= c.v * 0.6 * dt; if (hand) c.v -= Math.sign(c.v) * Math.min(Math.abs(c.v), 30 * dt); c.v = clamp(c.v, -8, 32);
  c.yaw += steer * clamp(c.v / 6, -1, 1) * 1.7 * dt * (hand ? 1.6 : 1) / (1 + Math.abs(c.v) / 35);
  const dx = Math.sin(c.yaw) * c.v * dt, dz = Math.cos(c.yaw) * c.v * dt; const nx = c.x + dx, nz = c.z + dz; const hit = blocked(nx, nz, 1.3) && blocked(nx, nz, 1.3);
  if (hit && Math.abs(c.v) > 1) { if (Math.abs(c.v) > 6) { SFX.crash(); Zs.onLoud && Zs.onLoud('crash'); Zs.onHurt && Zs.onHurt(Math.abs(c.v) * 1.5); P.noise = 100; } c.v *= -0.35; } else { c.x = nx; c.z = nz; }
  const B = city.BOUNDS; c.x = clamp(c.x, B.x0, B.x1); c.z = clamp(c.z, B.z0, B.z1);
  for (const n of npcs) if (n.vis && n.fall <= 0 && hyp(n.x - c.x, n.z - c.z) < 1.8 && Math.abs(c.v) > 5) { n.fall = 3; wanted(2, 'runover'); say(n.female ? 'npcf' : 'npcm', 'Ewo! Chineke!', n); }
  setCar(c); P.x = c.x; P.z = c.z; P.yaw = c.yaw; P.spd = Math.abs(c.v); SFX.engine.update(Math.min(1, Math.abs(c.v) / 30), Math.max(0, thr));
  c.m.rotation.z = lerp(c.m.rotation.z, -steer * clamp(c.v / 40, -1, 1) * 0.04, 0.1);
}

/* ------------------------------------------------ camera */
const camTgt = new T.Vector3();
function updateCamera(dt) {
  if (cam.fix) { camera.position.lerp(cam.fix.pos, Math.min(1, dt * cam.fix.k)); camTgt.lerp(cam.fix.at, Math.min(1, dt * cam.fix.k)); camera.lookAt(camTgt); return; }
  const tx = P.x, tz = P.z, ty = (S.inCar ? 1.7 : 1.55) + (P.y - groundY);
  let yaw = cam.yaw; if (S.inCar && !mouse.down && !look.id) { cam.yaw += angDiff(cam.yaw, S.inCar.yaw) * Math.min(1, dt * 2.2 * (Math.abs(S.inCar.v) > 2 ? 1 : 0.2)); yaw = cam.yaw; }
  const d = cam.dist, cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch); let cx = tx - Math.sin(yaw) * d * cp, cz = tz - Math.cos(yaw) * d * cp, cy = ty + 0.5 + sp * d;
  // pull the camera in if a wall is in the way
  if (!S.interior || true) { for (let k = 0; k < 12; k++) { if (!blocked(cx, cz, 0.25) || d * (1 - k / 12) < 1) break; const f = 1 - (k + 1) / 12; cx = tx - Math.sin(yaw) * d * f * cp; cz = tz - Math.cos(yaw) * d * f * cp; cy = ty + 0.5 + sp * d * f; } }
  // over-the-shoulder offset when aiming
  const aimOff = (P.aimT > 0 && !S.inCar) ? 0.7 : 0; cx += Math.cos(yaw) * -aimOff; cz += Math.sin(yaw) * aimOff;
  camera.position.set(cx, Math.max(0.6, cy), cz); camTgt.set(tx + Math.cos(yaw) * -aimOff * 0.4, ty, tz + Math.sin(yaw) * aimOff * 0.4); camera.lookAt(camTgt);
}

/* ------------------------------------------------ input */
function bindInput() {
  addEventListener('keydown', (e) => { if (e.target.tagName === 'INPUT') return; const k = e.key.toLowerCase(); if (k === 'w' || k === 'arrowup') keys.w = true; if (k === 'a' || k === 'arrowleft') keys.a = true; if (k === 's' || k === 'arrowdown') keys.s = true; if (k === 'd' || k === 'arrowright') keys.d = true; if (k === 'shift') keys.shift = true; if (k === ' ') { keys.space = true; e.preventDefault(); } if (k === 'r') reload(); if (k === 'e') Zs.interact && Zs.interact(); if (k === 'm') Zs.toggleMap && Zs.toggleMap(); if (k === 'h' && S.inCar) SFX.horn(1); if (k === 'f') keys.fire = true; if (k === 'escape') document.exitPointerLock && document.exitPointerLock(); });
  addEventListener('keyup', (e) => { const k = e.key.toLowerCase(); if (k === 'w' || k === 'arrowup') keys.w = false; if (k === 'a' || k === 'arrowleft') keys.a = false; if (k === 's' || k === 'arrowdown') keys.s = false; if (k === 'd' || k === 'arrowright') keys.d = false; if (k === 'shift') keys.shift = false; if (k === ' ') keys.space = false; if (k === 'f') keys.fire = false; });
  const cv = renderer.domElement;
  cv.addEventListener('mousedown', (e) => { if (S.mode !== 'play' || Zs.frozen) return; if (!touch && document.pointerLockElement !== cv) { cv.requestPointerLock && cv.requestPointerLock(); } if (e.button === 0) mouse.down = true; if (e.button === 2) mouse.rdown = true; });
  addEventListener('mouseup', (e) => { if (e.button === 0) mouse.down = false; if (e.button === 2) mouse.rdown = false; });
  addEventListener('contextmenu', (e) => { if (S.mode === 'play') e.preventDefault(); });
  addEventListener('mousemove', (e) => { if (S.mode !== 'play' || (document.pointerLockElement !== cv && !(e.buttons & 1) )) return; cam.yaw -= (e.movementX || 0) * 0.0026; cam.pitch = clamp(cam.pitch + (e.movementY || 0) * 0.0022, -0.15, 1.1); });
  addEventListener('wheel', (e) => { if (S.mode === 'play' && !S.inCar) cam.dist = clamp(cam.dist + e.deltaY * 0.004, 2.8, 9); }, { passive: true });
  // touch: left stick, right drag to look, buttons
  const jz = $('#joy'), jk = $('#joy i'); let jc = null;
  jz.addEventListener('touchstart', (e) => { e.preventDefault(); const t = e.changedTouches[0]; joy.id = t.identifier; const r = jz.getBoundingClientRect(); jc = [r.left + r.width / 2, r.top + r.height / 2]; mv(t); }, { passive: false });
  const mv = (t) => { const dx = t.clientX - jc[0], dy = t.clientY - jc[1], m = Math.min(1, hyp(dx, dy) / 46); const a = Math.atan2(dy, dx); joy.x = Math.cos(a) * m; joy.z = -Math.sin(a) * m; jk.style.transform = `translate(${Math.cos(a) * m * 40}px,${Math.sin(a) * m * 40}px)`; };
  jz.addEventListener('touchmove', (e) => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === joy.id) mv(t); }, { passive: false });
  const jend = (e) => { for (const t of e.changedTouches) if (t.identifier === joy.id) { joy.id = null; joy.x = joy.z = 0; jk.style.transform = ''; } };
  jz.addEventListener('touchend', jend); jz.addEventListener('touchcancel', jend);
  const lz = $('#lookzone'); lz.addEventListener('touchstart', (e) => { const t = e.changedTouches[0]; look.id = t.identifier; look.x = t.clientX; look.y = t.clientY; }, { passive: true });
  lz.addEventListener('touchmove', (e) => { for (const t of e.changedTouches) if (t.identifier === look.id) { cam.yaw -= (t.clientX - look.x) * 0.006; cam.pitch = clamp(cam.pitch + (t.clientY - look.y) * 0.004, -0.15, 1.1); look.x = t.clientX; look.y = t.clientY; } }, { passive: true });
  const lend = (e) => { for (const t of e.changedTouches) if (t.identifier === look.id) look.id = null; }; lz.addEventListener('touchend', lend); lz.addEventListener('touchcancel', lend);
  const bt = (id, down, up) => { const b = $(id); b.addEventListener('touchstart', (e) => { e.preventDefault(); down(); }, { passive: false }); b.addEventListener('touchend', (e) => { e.preventDefault(); up && up(); }, { passive: false }); b.addEventListener('mousedown', (e) => { e.preventDefault(); down(); }); b.addEventListener('mouseup', () => up && up()); };
  bt('#bShoot', () => { keys.fire = true; }, () => { keys.fire = false; }); bt('#bReload', reload); bt('#bJump', () => { keys.space = true; }, () => { keys.space = false; });
  bt('#bRun', () => { P.run = !P.run; $('#bRun').classList.toggle('on', P.run); }); bt('#bTalk', () => Zs.interact && Zs.interact()); bt('#bMap', () => Zs.toggleMap && Zs.toggleMap());
}

/* ------------------------------------------------ interaction prompt */
function nearestNpc(r) { let best = null, bd = r; for (const n of npcs) if (n.vis && n.fall <= 0) { const d = hyp(n.x - P.x, n.z - P.z); if (d < bd) { bd = d; best = n; } } return best; }
Zs.nearestNpc = nearestNpc; Zs.nearestCar = nearestCar; Zs.enterCar = enterCar; Zs.exitCar = exitCar;

/* ------------------------------------------------ main loop */
let acc = 0, fpsT = 0, fpsN = 0, lowQ = false;
function frame() {
  requestAnimationFrame(frame); const dt = Math.min(clock.getDelta(), 0.05); S.time += dt;
  if (S.mode === 'play' || S.mode === 'cut') { S.hour = (S.hour + dt / 75) % 24; }
  if (S.mode === 'start') { cam.yaw += dt * 0.05; const a = S.time * 0.06; camera.position.set(Math.sin(a) * 90, 36, Math.cos(a) * 90 - 120); camera.lookAt(0, 14, -120); }
  else { playerUpdate(dt); updateCamera(dt); }
  if (S.mode !== 'cut') { updateTraffic(dt); updateNpcs(dt); }
  if (S.mode === 'cut' && Zs.cutUpdate) Zs.cutUpdate(dt);
  Zs.update && Zs.update(dt);
  if (!S.interior) { city.update(dt, S.hour, P); }
  const fp = S.interior ? { x: P.x, y: 0, z: P.z } : (S.mode === 'start' ? { x: 0, y: 0, z: -120 } : { x: P.x, y: 0, z: P.z }); fx.update(S.hour, fp, dt); fx.render();
  fpsT += dt; fpsN++; if (fpsT > 2) { const avg = fpsT / fpsN; if (avg > 0.045 && !lowQ) { lowQ = true; fx.setQuality('low'); try { if (window.__zuriQ && window.__zuriQ.level === 3) window.__zuriQ.set(2, false); } catch (e) { /* none */ } } fpsT = 0; fpsN = 0; }
  Zs.fps = 1 / Math.max(dt, 0.001);
}

/* ------------------------------------------------ boot */
async function boot(onProgress) {
  renderer = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); renderer.setPixelRatio(Math.min(devicePixelRatio, window.ZURI_LITE ? 1 : (touch ? 1.5 : 2))); renderer.setSize(innerWidth, innerHeight); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; $('#view').appendChild(renderer.domElement);
  scene = new T.Scene(); scene.fog = new T.Fog(0xb7d3ee, 120, 900); camera = new T.PerspectiveCamera(touch ? 62 : 58, innerWidth / innerHeight, 0.15, 6000);
  fx = GFX.setup(renderer, scene, camera); fx.setQuality(touch ? 'low' : 'high'); lowQ = touch;
  addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); fx.setSize(innerWidth, innerHeight); });
  city = CITY.build(scene); Zs.city = city; world.boxes = city.boxes.slice(); world.circles = city.circles.slice(); Zs.world = world; Zs.scene = scene; Zs.camera = camera; Zs.renderer = renderer; Zs.fx = fx;
  NAV.init(city, scene); buildTraffic(); statics = world.boxes;
  for (let n = 0; n < (window.ZURI_LITE ? 18 : 34); n++) { const bi = Math.floor(rnd(-4, 4.99)), bj = Math.floor(rnd(-4, 3.99)); makeNpc(bi, bj, n); }
  // a starter car at the curb outside home
  const hd = city.homeDoor; const sc = carObj(0x2f6fd8, hd.x + 9, hd.z + 8.6, Math.PI / 2, 'sedan'); sc.parked = true; parked.push(sc); world.boxes.push(sc.box = { x: sc.x, z: sc.z, hw: 2.25, hd: 1.05, car: sc }); Zs.starter = sc;
  bindInput(); frame();
}
Zs.boot = boot; Zs.groundY = () => groundY; Zs.setGroundY = (y) => { groundY = y; }; Zs.setWorld = (w) => { world = w; Zs.world = w; }; Zs.getWorld = () => world; Zs.cityWorld = () => ({ boxes: city.boxes.concat(parked.filter((c) => c.box).map((c) => c.box)), circles: city.circles });
Zs.setCops = (c) => { cops = c; }; Zs.getCops = () => cops; Zs.npcs = () => npcs; Zs.traffic = () => traffic; Zs.parked = () => parked;
Zs.person = person; Zs.carObj = carObj; Zs.setCar = setCar;
// one simulation step without drawing (used by the automatic tests)
Zs.step = (dt) => { updateTraffic(dt); updateNpcs(dt); Zs.update && Zs.update(dt); };
return Zs;
})();
