// ZURI CITY extras 12: city life. NPCs have names, families, jobs and daily plans, walk into and out of buildings,
// react (with escalating lines) when you follow them, and run to a car and drive away. Plus a driver's-seat cockpit view.
(() => {
'use strict';
const T = THREE, { S, P, hyp, rnd, pick, clamp, angDiff } = Z;
const FIRST_F = ['Ngozi', 'Amaka', 'Funke', 'Aisha', 'Bisi', 'Chioma', 'Zainab', 'Tolu', 'Ifeoma', 'Halima', 'Sade', 'Kemi'];
const FIRST_M = ['Emeka', 'Tunde', 'Musa', 'Chidi', 'Bayo', 'Ibrahim', 'Femi', 'Obinna', 'Segun', 'Yusuf', 'Kunle', 'Uche'];
const LAST = ['Okafor', 'Adeyemi', 'Bello', 'Nwosu', 'Balogun', 'Eze', 'Lawal', 'Ogunleye', 'Danjuma', 'Okoro', 'Fashola', 'Ibe'];
const JOBS = ['nurse', 'teacher', 'trader', 'mechanic', 'bank clerk', 'bus driver', 'tailor', 'caterer', 'security guard', 'electrician', 'student', 'pharmacist', 'barber', 'journalist'];
const GOALS = ['saving to open a shop', 'buying a birthday gift for a child', 'meeting someone at the bank about a loan', 'getting drugs for mum', 'looking for a new job', 'planning a surprise for the family', 'paying school fees today', 'delivering a parcel for the boss', 'meeting an old friend after ten years', 'collecting money someone owes'];
const Q1 = ['Why are you following me?', 'Do I know you?', 'Is there something you want?', 'Why are you behind me?', 'Abeg, wetin you dey find?'];
const Q2 = ['Stop following me! I will call the police!', 'Oga, leave me alone!', 'I am warning you, stop following me!', 'Are you mad? Go away!', 'Haba! Why you dey follow me like this?'];
const Q3 = ['That is it, I am leaving!', 'I am getting out of here!', 'Somebody help me, this person is following me!'];
function profile(n) {
  if (n.life) return n.life;
  const kid = n.g.scale.y < 0.8, f = !!n.female, name = pick(f ? FIRST_F : FIRST_M) + ' ' + pick(LAST);
  const kids = kid ? 0 : Math.floor(rnd(0, 4)), spouse = !kid && Math.random() < 0.6;
  const fam = kid ? 'goes to school, lives with Mum and Dad' : (spouse ? (f ? 'married to ' + pick(FIRST_M) : 'married to ' + pick(FIRST_F)) : 'single') + (kids ? ', ' + kids + ' kid' + (kids > 1 ? 's' : '') : '');
  n.life = { name, job: kid ? 'pupil' : pick(JOBS), fam, goal: kid ? 'going to buy sweets with pocket money' : pick(GOALS), step: 'out for a walk', state: 'walk', t: rnd(6, 25), fol: 0, cd: 0, lvl: 0 };
  return n.life;
}
/* ------------ buildings: people go in and out */
function doorNear(n, r) { const ds = (Z.city && Z.city.doors) || []; let best = [], bd = r; for (const d of ds) { const dd = hyp(d.x - n.x, d.z - n.z); if (dd < bd) best.push(d); } return best.length ? pick(best) : null; }
function lifeStep(n, dt) {
  const L = profile(n);
  if (L.state === 'walk') { L.t -= dt; if (L.t <= 0) { const d = doorNear(n, 38); if (d && !n.panic) { L.state = 'toDoor'; L.door = d; L.step = 'heading to ' + d.name; L.stuck = 0; } else L.t = rnd(8, 20); } }
}
function moveTo(n, tx, tz, sp, dt) {
  const want = Math.atan2(tx - n.x, tz - n.z); n.yaw += angDiff(n.yaw, want) * Math.min(1, dt * 8);
  const ox = n.x, oz = n.z; Z.slide(n, Math.sin(n.yaw) * sp * dt, Math.cos(n.yaw) * sp * dt, n.r || 0.35); return hyp(n.x - ox, n.z - oz) < sp * dt * 0.3;
}
/* ------------ cars to run to */
function nearestFreeCar(n, r) { let b = null, bd = r; for (const c of Z.parked()) { if (c.taken || c.fleeing || c.owned) continue; const d = hyp(c.x - n.x, c.z - n.z); if (d < bd) { bd = d; b = c; } } return b; }
const fleeing = [];
function startFlee(n, car) {
  const L = n.life; L.state = 'toCar'; L.car = car; car.fleeing = true; L.step = 'running away'; L.stuck = 0;
}
function takeCar(n, car) {
  const L = n.life, P0 = Z.parked(); const i = P0.indexOf(car); if (i >= 0) P0.splice(i, 1); car.taken = true; car.parked = false; car.v = 0;
  const away = Math.atan2(car.x - P.x, car.z - P.z); let yaw = car.yaw; if (Math.cos(angDiff(yaw, away)) < 0) yaw += Math.PI; car.yaw = yaw;
  L.state = 'driving'; L.step = 'driving away'; n.vis = false; n.g.visible = false; fleeing.push({ n, car, t: 0 });
}
function stepFleeCar(f, dt) {
  const c = f.car; f.t += dt; c.v = Math.min(c.v + 12 * dt, 21);
  let ahead = Z.blocked(c.x + Math.sin(c.yaw) * 6, c.z + Math.cos(c.yaw) * 6, 1.4);
  if (ahead) { f.turn = f.turn || (Math.random() < 0.5 ? 1 : -1); c.yaw += f.turn * 1.8 * dt; c.v = Math.max(5, c.v - 20 * dt); } else f.turn = 0;
  const nx = c.x + Math.sin(c.yaw) * c.v * dt, nz = c.z + Math.cos(c.yaw) * c.v * dt;
  if (!Z.blocked(nx, nz, 1.3)) { c.x = nx; c.z = nz; } else c.v = 0;
  const B = Z.city.BOUNDS; c.x = clamp(c.x, B.x0, B.x1); c.z = clamp(c.z, B.z0, B.z1); Z.setCar(c);
  const dist = hyp(c.x - P.x, c.z - P.z);
  if (f.t > 40 || dist > 170) { // park it and let the driver step out
    c.v = 0; c.taken = false; c.parked = true; c.fleeing = false; const b = { x: c.x, z: c.z, hw: Math.abs(Math.sin(c.yaw)) > 0.5 ? 2.25 : 1.05, hd: Math.abs(Math.sin(c.yaw)) > 0.5 ? 1.05 : 2.25, car: c };
    if (c.box) { const k = Z.getWorld().boxes.indexOf(c.box); if (k >= 0) Z.getWorld().boxes.splice(k, 1); } c.box = b; Z.getWorld().boxes.push(b); Z.parked().push(c);
    f.n.x = c.x + 2.4; f.n.z = c.z; f.n.life.state = 'walk'; f.n.life.t = rnd(20, 40); f.n.life.fol = 0; f.n.life.lvl = 0; f.n.life.step = 'caught his breath'; return true;
  }
  return false;
}

/* ------------ doors keep producing people so buildings feel lived-in */
let spawnT = 3;
function doorCrowd(dt, ns) {
  spawnT -= dt; if (spawnT > 0) return; spawnT = rnd(2.5, 5); if (S.interior) return;
  let near = 0; for (const n of ns) if (n.vis && hyp(n.x - P.x, n.z - P.z) < 60) near++; if (near >= 7) return;
  const doors = (Z.city.doors || []).filter((d) => { const dd = hyp(d.x - P.x, d.z - P.z); return dd > 14 && dd < 60; }); if (!doors.length) return;
  const pool = ns.filter((n) => n.life && n.fall <= 0 && n.life.state === 'walk' && hyp(n.x - P.x, n.z - P.z) > 95); if (!pool.length) return;
  const d = pick(doors), n = pick(pool), L = n.life;
  const bi = Math.round(d.x / 64), bj = Math.round(d.z / 64), bx = bi * 64, bz = bj * 64, o = 23.4; n.ring = [[bx - o, bz - o], [bx + o, bz - o], [bx + o, bz + o], [bx - o, bz + o]];
  let bw = 0, bd = 1e9; n.ring.forEach((r, i) => { const dd = hyp(r[0] - d.x, r[1] - d.z); if (dd < bd) { bd = dd; bw = i; } }); n.wp = bw;
  n.x = d.x; n.z = d.z; n.yaw = d.face > 0 ? 0 : Math.PI; L.t = rnd(14, 35); L.step = 'just left ' + d.name; L.state = 'walk'; L.door = d; L.fol = 0; L.lvl = 0; n.panic = 0;
}
/* ------------ HUD name tag */
const tag = document.createElement('div'); tag.style.cssText = 'position:fixed;left:50%;top:max(8px,env(safe-area-inset-top));transform:translateX(-50%);z-index:30;max-width:84vw;padding:6px 12px;border-radius:12px;background:rgba(10,12,18,.72);color:#fff;font:600 12px system-ui;text-align:center;pointer-events:none;display:none;backdrop-filter:blur(4px)';
document.body.appendChild(tag);
/* ------------ update hook */
const prev = Z.update; let tagN = null;
Z.update = (dt) => {
  const before = new Map(); const ns = Z.npcs(); for (const n of ns) if (n.life && (n.life.state === 'toDoor' || n.life.state === 'inside' || n.life.state === 'toCar' || n.life.state === 'driving')) before.set(n, [n.x, n.z, n.yaw]);
  prev && prev(dt); if (S.mode !== 'play') return;
  doorCrowd(dt, ns);
  for (let i = fleeing.length - 1; i >= 0; i--) if (stepFleeCar(fleeing[i], dt)) fleeing.splice(i, 1);
  let near = null, nd = 5.5;
  for (const n of ns) {
    if (n.fall > 0) { continue; }
    const L = profile(n), d = hyp(n.x - P.x, n.z - P.z); n.sayCd = Math.max(n.sayCd, 1); // our own follow dialogue replaces the single built-in line
    L.cd = Math.max(0, L.cd - dt);
    if (L.state === 'driving') { n.vis = false; n.g.visible = false; const b = before.get(n); if (b) { n.x = b[0]; n.z = b[1]; } continue; }
    if (d > 85) { if (L.state === 'inside') { /* keep timers */ } else continue; }
    if (L.state === 'inside') { const b = before.get(n); if (b) { n.x = b[0]; n.z = b[1]; } n.vis = false; n.g.visible = false; L.t -= dt; if (L.t <= 0) { L.state = 'walk'; L.t = rnd(14, 40); L.step = 'just left ' + (L.door ? L.door.name : 'a building'); if (L.door) { n.x = L.door.x; n.z = L.door.z; n.yaw = L.door.face > 0 ? 0 : Math.PI; } n.vis = true; n.g.visible = true; } continue; }
    if (d > 85) continue;
    if (n.panic > 3 || n.talkT > 0) { if (n.panic > 0 && L.state !== 'toCar') { L.state = 'walk'; L.t = 12; } if (n.talkT > 0) { /* talking */ } }
    lifeStep(n, dt);
    // being followed: the game moves us as usual, we only watch the geometry
    const facingAway = Math.cos(angDiff(n.yaw, Math.atan2(P.x - n.x, P.z - n.z))) < -0.3;
    if (!S.inCar && L.state !== 'toCar' && d < 7 && d > 1.4 && P.spd > 1 && facingAway) L.fol += dt; else L.fol = Math.max(0, L.fol - dt * 0.7);
    if (L.fol > 3 && L.lvl === 0 && L.cd === 0) { L.lvl = 1; L.cd = 4; n.talkT = 2.4; Z.say(n.female ? 'npcf' : 'npcm', pick(Q1), n); }
    else if (L.fol > 8 && L.lvl === 1 && L.cd === 0) { L.lvl = 2; L.cd = 4; n.talkT = 2.4; Z.say(n.female ? 'npcf' : 'npcm', pick(Q2), n); }
    else if (L.fol > 13 && L.lvl === 2 && L.cd === 0) {
      L.lvl = 3; L.cd = 3; Z.say(n.female ? 'npcf' : 'npcm', pick(Q3), n); const car = nearestFreeCar(n, 60);
      if (car) startFlee(n, car); else { n.panic = 8; n.flee = [Math.sin(Math.atan2(n.x - P.x, n.z - P.z)), Math.cos(Math.atan2(n.x - P.x, n.z - P.z))]; L.lvl = 0; L.fol = 0; }
    }
    if (L.fol <= 0.2 && L.lvl > 0 && L.lvl < 3) L.lvl = Math.max(0, L.lvl - 1);
    const sp = L.state === 'toCar' ? 5.2 : 1.5;
    if (L.state === 'toDoor' && L.door) {
      const stuck = moveTo(n, L.door.x, L.door.z, sp * (n.speed / 1.4), dt); L.stuck = stuck ? L.stuck + dt : 0; n.sync(); n.walkAnim(sp, dt);
      if (hyp(n.x - L.door.x, n.z - L.door.z) < 1.2) { L.state = 'inside'; L.t = rnd(15, 45); L.step = 'inside ' + L.door.name; n.vis = false; n.g.visible = false; }
      else if (L.stuck > 3) { L.state = 'walk'; L.t = 10; }
    } else if (L.state === 'toCar' && L.car) {
      const c = L.car; if (c.taken) { L.state = 'walk'; L.t = 8; }
      else { const stuck = moveTo(n, c.x, c.z, 5.2, dt); L.stuck = stuck ? L.stuck + dt : 0; n.sync(); n.walkAnim(5.2, dt); n.u.pose = 'stand'; if (hyp(n.x - c.x, n.z - c.z) < 2.4) takeCar(n, c); else if (L.stuck > 2.5) { n.panic = 8; L.state = 'walk'; c.fleeing = false; } }
    }
    if (!S.inCar && n.vis && d < nd && L.state !== 'inside') { nd = d; near = n; }
  }
  if (near !== tagN || near) { tagN = near; if (near) { const L = near.life; tag.textContent = L.name + ' · ' + L.job + ' · ' + L.fam + ' · plan: ' + L.goal + ' (' + L.step + ')'; tag.style.display = 'block'; } else tag.style.display = 'none'; }
};
/* ------------ cockpit view */
let cock = false; try { localStorage.setItem('zuri_cockpit', '0'); } catch { /* none */ } // inside-car view removed on request
const g = new T.Group(); g.visible = false; const sc = Z.scene || null;
const M = (c, r) => new T.MeshStandardMaterial({ color: c, roughness: r == null ? 0.7 : r, metalness: 0.1 });
const dash = new T.Mesh(new T.BoxGeometry(1.7, 0.28, 0.55), M(0x15171b)); dash.position.set(0.55, 0.88, 0.62); g.add(dash);
const hood = new T.Mesh(new T.BoxGeometry(1.5, 0.08, 1.2), M(0x24272d, 0.35)); hood.position.set(0.55, 0.98, 1.4); g.add(hood);
const roof = new T.Mesh(new T.BoxGeometry(1.8, 0.07, 1.3), M(0x16181c)); roof.position.set(0.5, 1.62, 0.3); g.add(roof);
for (const sx of [-0.78, 1.8]) { const p = new T.Mesh(new T.BoxGeometry(0.09, 0.8, 0.12), M(0x16181c)); p.position.set(sx, 1.25, 0.72); p.rotation.z = sx < 0 ? 0.35 : -0.35; g.add(p); }
const wheel = new T.Group(); wheel.position.set(0.38, 0.92, 0.68); wheel.rotation.x = -0.95; g.add(wheel);
const ring = new T.Mesh(new T.TorusGeometry(0.19, 0.022, 10, 28), M(0x0d0d0f, 0.5)); wheel.add(ring);
for (let i = 0; i < 3; i++) { const s = new T.Mesh(new T.BoxGeometry(0.34, 0.025, 0.025), M(0x0d0d0f)); s.rotation.z = i * Math.PI / 3 + Math.PI / 2; wheel.add(s); }
const hub = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 0.03, 12), M(0x888888, 0.3)); hub.rotation.x = Math.PI / 2; wheel.add(hub);
for (const a of [2.2, 0.9]) { const h = new T.Mesh(new T.SphereGeometry(0.032, 10, 8), M(0x8d5a3a, 0.6)); h.position.set(Math.cos(a) * 0.19, Math.sin(a) * 0.19, 0.02); wheel.add(h); }
const mir = new T.Mesh(new T.BoxGeometry(0.28, 0.07, 0.03), M(0x222426, 0.2)); mir.position.set(0.55, 1.4, 0.7); g.add(mir);
let lastYaw = 0, steerV = 0, added = false, hiddenCar = null;
const btn = document.createElement('button'); btn.textContent = '\u{1F697} View'; btn.style.cssText = 'position:fixed;right:max(10px,env(safe-area-inset-right));top:max(176px,calc(env(safe-area-inset-top) + 166px));z-index:30;padding:8px 12px;border-radius:12px;border:1px solid #fff5;background:#000a;color:#fff;font:600 13px system-ui;display:none';
document.body.appendChild(btn);
function lab() { btn.textContent = cock ? '\u{1F697} View: Inside' : '\u{1F697} View: Outside'; }
function toggle() { return; cock = !cock; lab(); try { localStorage.setItem('zuri_cockpit', cock ? '1' : '0'); } catch { /* none */ } }
lab(); btn.addEventListener('click', toggle); btn.addEventListener('touchend', (e) => { e.preventDefault(); toggle(); });
addEventListener('keydown', (e) => { if (e.target.tagName !== 'INPUT' && e.key.toLowerCase() === 'v' && S.inCar) toggle(); });
const prev2 = Z.update;
Z.update = (dt) => {
  prev2 && prev2(dt); const c = S.inCar, scene = Z.scene || (Z.camera && Z.camera.parent) || null;
  btn.style.display = 'none'; cock = false;
  if (!added) { const sc2 = Z.scene; if (sc2) { sc2.add(g); added = true; } }
  const on = !!(c && cock && added && S.mode === 'play');
  if (hiddenCar && (!on || hiddenCar !== c)) { hiddenCar.m.visible = true; hiddenCar = null; }
  g.visible = on; if (!on) return;
  if (hiddenCar !== c) { c.m.visible = false; hiddenCar = c; if (Z.cam) { Z.cam.yaw = c.yaw; Z.cam.pitch = 0.06; } lastYaw = c.yaw; }
  const dy = angDiff(lastYaw, c.yaw); lastYaw = c.yaw; steerV += ((dy / Math.max(dt, 1e-3)) * 1.1 - steerV) * Math.min(1, dt * 8); const ang = clamp(steerV, -1.6, 1.6);
  g.position.set(c.x, c.m.position.y, c.z); g.rotation.set(0, c.yaw, 0);
  g.rotation.z = c.m.rotation.z * 0.5; wheel.rotation.z = -ang;
  // local: +z forward (car heading), +x to the left of the driver
  const seat = new T.Vector3(0.38, 1.18, -0.05).applyEuler(new T.Euler(0, c.yaw, 0)); const pos = new T.Vector3(c.x + seat.x, g.position.y + seat.y, c.z + seat.z);
  const yaw = Z.cam ? Z.cam.yaw : c.yaw, off = clamp(angDiff(c.yaw, yaw), -1.9, 1.9), look = c.yaw + off, pitch = (Z.cam ? Z.cam.pitch : 0.1) * 0.5 - 0.03;
  const at = new T.Vector3(pos.x + Math.sin(look) * 10, pos.y + Math.sin(-pitch) * 10 * 0 - pitch * 6, pos.z + Math.cos(look) * 10);
  if (Z.cam) Z.cam.fix = { pos, at, k: 40 };
};
// leave the fixed cockpit camera the moment the player leaves the car
const prev3 = Z.update; Z.update = (dt) => { const had = Z.cam && Z.cam.fix && Z.cam.fix.cockpit; prev3 && prev3(dt); if (!S.inCar && Z.cam && Z.cam.fix && Z.cam.fix.k === 40) Z.cam.fix = null; };
window.__extras12 = { profile, fleeing, g, toggle, get cock() { return cock; } };
})();
