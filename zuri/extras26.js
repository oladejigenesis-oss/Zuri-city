// ZURI CITY extras 26: NPC errands (a driver parks, gets out, walks into a shop or building, comes out later and drives off)
// and car-jacking (take a car with a driver in it: the driver is pulled out, shouts, and may fight you or run).
(() => {
'use strict';
const { S, P } = Z; const hyp = Math.hypot;
const pick = (a) => a[Math.floor(Math.random() * a.length)], rnd = (a, b) => a + Math.random() * (b - a);
const face = (e, x, z) => { e.yaw = Math.atan2(x - e.x, z - e.z); };
const SHOP = ['market', 'bank', 'hotel', 'party', 'beachbar', 'school', 'hospital'];
const jobs = []; let tE = 8, tJ = 0; const jackers = []; let snap = new Set();
const SK = [0x6b4128, 0x8d5a3a, 0xa8714a, 0x4a2c1a], SH = [0xd8342b, 0x2f9a55, 0xf2c14e, 0x2f6fd8, 0xe9e9e9, 0x7a3fd0, 0xff7a1a, 0x1b3a5c, 0xc9486b], PN = [0x2b2b35, 0x20242c, 0x3b3830, 0x2b3a5c];
const mkNpc = (x, z) => { const e = Z.person({ female: Math.random() < 0.5, skin: pick(SK), shirt: pick(SH), hair: 0x15110f, pants: pick(PN), scale: rnd(0.98, 1.06) }); e.kind = 'static'; e.nm = 'Driver'; e.place(x, z, 0); e.sync(); return e; };
const rm = (e) => { try { Z.scene.remove(e.g); } catch { /* none */ } };
function door(c) { let b = null, bd = 110; for (const d of Z.city.doors || []) { if (!(SHOP.includes(d.id) || /^hut/.test(d.id)) || d.x == null) continue; const dd = hyp(d.x - c.x, d.z - c.z); if (dd < bd && dd > 8) { bd = dd; b = d; } } return b; }
function park(c) { const tr = Z.traffic(), i = tr.indexOf(c); if (i < 0) return false; tr.splice(i, 1); c.v = 0; c.parked = true; c.__errand = true; c.box = { x: c.x, z: c.z, hw: Math.abs(Math.sin(c.yaw)) > 0.5 ? 2.25 : 1.05, hd: Math.abs(Math.sin(c.yaw)) > 0.5 ? 1.05 : 2.25, car: c }; Z.getWorld().boxes.push(c.box); Z.parked().push(c); try { window.__park && window.__park.toCurb(c); } catch { /* none */ } return true; }
function release(c) { const w = Z.getWorld(), bi = w.boxes.indexOf(c.box); if (bi >= 0) w.boxes.splice(bi, 1); const pk = Z.parked(), i = pk.indexOf(c); if (i >= 0) pk.splice(i, 1); c.box = null; c.parked = false; c.__errand = false; c.v = 6; try { window.__park && window.__park.toLane(c); } catch { /* none */ } Z.traffic().push(c); }
function startErrand() {
  if (jobs.length >= 3 || S.inCar && false) return;
  const tr = Z.traffic().filter((c) => { const d = hyp(c.x - P.x, c.z - P.z); return d > 22 && d < 70 && !c.taken && Math.abs(c.v) > 2; }); if (!tr.length) return;
  const c = pick(tr), d = door(c); if (!d) return; if (!park(c)) return;
  const sx = Math.cos(c.yaw) * 2.4, sz = -Math.sin(c.yaw) * 2.4; let ex = c.x + sx, ez = c.z + sz; if (Z.blocked(ex, ez, 0.4)) { ex = c.x - sx; ez = c.z - sz; }
  const e = mkNpc(ex, ez); jobs.push({ c, e, d, st: 'go', t: 0, inside: rnd(25, 60) });
}
function stepJob(j, dt) {
  const e = j.e; j.t += dt;
  if (j.st === 'go' || j.st === 'back') { const tx = j.st === 'go' ? j.d.x : j.c.x, tz = j.st === 'go' ? j.d.z + 1.2 : j.c.z; const dx = tx - e.x, dz = tz - e.z, dd = hyp(dx, dz);
    if (dd < (j.st === 'go' ? 1.6 : 2.7) || j.t > 130) { if (j.st === 'go') { j.st = 'in'; j.t = 0; e.g.visible = false; } else return 'done'; return; }
    const sp = 1.7 * dt; Z.slide(e, dx / dd * sp, dz / dd * sp, 0.4); face(e, tx, tz); e.walkAnim(1.7, dt); e.sync();
    if (j.st === 'go' && Math.random() < dt * 0.08) { try { Z.say(e.female ? 'npcf' : 'npcm', pick(['I must buy a few things.', 'Let me hurry, I am late.', 'Ah, where is my wallet?']), e, 'Driver'); } catch { /* none */ } } }
  else if (j.st === 'in') { if (j.t > j.inside) { j.st = 'back'; j.t = 0; e.g.visible = true; e.place(j.d.x, j.d.z + 1.4, 0); } }
}
/* ---- car-jacking ---- */
function jack(c) {
  const sx = Math.cos(c.yaw) * 2.0, sz = -Math.sin(c.yaw) * 2.0; const e = mkNpc(c.x + sx, c.z + sz); e.nm = 'Driver'; const fight = Math.random() < 0.45;
  jackers.push({ e, t: 0, fight, hitCd: 0, said: 0 });
  try { Z.say(e.female ? 'npcf' : 'npcm', pick(['Hey! My car! Thief! Somebody help!', 'Ah ah! Come out of my car!', 'Thief! Police! Thief!']), e, 'Driver'); } catch { /* none */ }
  try { Z.witness && Z.witness(30); } catch { /* none */ }
  Z.toast('You pulled the driver out of the car!', 'warn');
}
function stepJack(j, dt) {
  const e = j.e; j.t += dt; if (j.t < 1.8) { e.g.rotation.x = -1.2; e.g.position.set(e.x, (e.y || 0) + 0.2, e.z); return; } if (j.t < 1.9) { e.g.rotation.x = 0; e.sync(); }
  const dx = P.x - e.x, dz = P.z - e.z, d = hyp(dx, dz) || 1; j.hitCd -= dt;
  if (j.fight && !S.inCar) { if (d > 1.5 && d < 18) { const sp = 3.3 * dt; Z.slide(e, dx / d * sp, dz / d * sp, 0.4); face(e, P.x, P.z); e.walkAnim(3.3, dt); e.sync(); } else if (d <= 1.5 && j.hitCd <= 0) { j.hitCd = 1.2; S.hp = Math.max(1, (S.hp || 100) - 4); Z.toast('The driver hits you!', 'warn'); } }
  else { const sp = 3.4 * dt; Z.slide(e, -dx / d * sp, -dz / d * sp, 0.4); face(e, e.x - dx, e.z - dz); e.walkAnim(3.4, dt); e.sync(); }
  return j.t > 28 ? 'done' : null;
}
const prev = Z.update;
Z.update = (dt) => {
  prev && prev(dt);
  try {
    if (S.mode !== 'play') return;
    // detect a stolen driven car
    if (S.inCar && !S.interior && snap.has(S.inCar) && !S.inCar.__errand) jack(S.inCar);
    snap = new Set(Z.traffic());
    if (S.interior) return;
    tE -= dt; if (tE <= 0) { tE = rnd(14, 26); startErrand(); }
    for (let i = jobs.length - 1; i >= 0; i--) { const j = jobs[i]; if (hyp(j.c.x - P.x, j.c.z - P.z) > 150 && j.st === 'in') { j.t += 20 * dt; } const r = stepJob(j, dt); if (r === 'done') { rm(j.e); if (!S.inCar || S.inCar !== j.c) { if (j.c.parked && j.c.__errand) release(j.c); } jobs.splice(i, 1); } else if (S.inCar === j.c) { rm(j.e); jobs.splice(i, 1); } }
    for (let i = jackers.length - 1; i >= 0; i--) { if (stepJack(jackers[i], dt) === 'done') { rm(jackers[i].e); jackers.splice(i, 1); } }
  } catch { /* keep playing */ }
};
window.__extras26 = { jobs, jackers, startErrand, jack };
})();
