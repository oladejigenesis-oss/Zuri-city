// ZURI CITY extras 31: a city with a daily rhythm.
// Morning: people head to work or the market. Afternoon: they stroll. Evening: they go home. Night: the streets go quiet.
// Rain: some open umbrellas, some run for cover. People jump back from near misses, hide from gunshots, stare at police chases,
// and remember if you helped them or hurt them.
(() => {
'use strict';
const T = THREE, { S, P, hyp, rnd, pick, clamp, angDiff } = Z;
const doors = () => (Z.city && Z.city.doors) || [];
const BUSINESS = (d) => !/^(home|friend|hut)/.test(d.id);
const phaseOf = (h) => (h >= 5.5 && h < 10.5 ? 'morning' : h >= 10.5 && h < 17 ? 'afternoon' : h >= 17 && h < 21 ? 'evening' : 'night');
Z.phase = () => phaseOf(S.hour);
const CAP = { morning: 9, afternoon: 10, evening: 7, night: 3 };
const SPEED = { morning: 1.2, afternoon: 0.85, evening: 1.08, night: 0.85 };
const VOICE = (n) => (n.female ? 'npcf' : 'npcm');
const say = (n, t) => { try { Z.say(VOICE(n), t, n, (n.life && n.life.name) || 'Local'); } catch { /* none */ } };

/* ---------- per-person routine data ---------- */
function todoFor(ph, nightIn) { return ph === 'morning' ? (Math.random() < 0.65 ? 'work' : 'stroll') : ph === 'afternoon' ? (Math.random() < 0.3 ? 'market' : 'stroll') : ph === 'evening' ? (Math.random() < 0.85 ? 'home' : 'stroll') : (nightIn ? 'home' : 'stroll'); }
function rt(n) {
  if (n.__rt) return n.__rt;
  const ring = n.ring || [[n.x, n.z]], k = Math.floor(Math.random() * ring.length);
  const home = { x: ring[k][0], z: ring[k][1], name: 'home', face: 1, id: 'home-' + k };
  let work = null, market = null, bd = 1e9;
  for (const d of doors()) { if (!BUSINESS(d)) continue; const dd = hyp(d.x - n.x, d.z - n.z); if (dd < bd && dd < 130) { bd = dd; work = d; } if (/market|shop|mart|fresh|put|cafe/i.test(d.id + d.name) && dd < 130 && (!market || dd < hyp(market.x - n.x, market.z - n.z))) market = d; }
  n.__rt = { sp0: n.speed || 1.4, home, work, market, nightIn: Math.random() < 0.7, umb: null, umbMesh: null, todo: null, pf: 0, mem: { help: 0, harm: 0 }, cd: 0, memCd: 0, near: 0, rainAct: null, shelter: false, trip: null, set: false, calledPolice: false };
  n.__rt.todo = todoFor(phaseOf(S.hour), n.__rt.nightIn);
  return n.__rt;
}
const nearestDoor = (n, r) => { let b = null, bd = r; for (const d of doors()) { if (!BUSINESS(d)) continue; const dd = hyp(d.x - n.x, d.z - n.z); if (dd < bd) { bd = dd; b = d; } } return b; };
function sendTo(n, door, step, trip) { const L = n.life; if (!L || !door) return false; L.state = 'toDoor'; L.door = door; L.step = step; L.stuck = 0; const R = rt(n); R.trip = trip; R.set = false; return true; }

/* ---------- umbrellas ---------- */
const UC = [0xd94a4a, 0x2f6fd8, 0xf2c14e, 0x2f9a55, 0x7a3fd0, 0x20242c];
const umbMats = UC.map((c) => new T.MeshStandardMaterial({ color: c, roughness: 0.8, side: T.DoubleSide }));
const umbGeo = new T.ConeGeometry(0.58, 0.24, 10, 1, true), poleGeo = new T.CylinderGeometry(0.015, 0.015, 1.1, 5), poleMat = new T.MeshStandardMaterial({ color: 0x222222 });
function umbrella(n) {
  const R = rt(n); if (R.umbMesh) return R.umbMesh;
  const g = new T.Group(); const top = new T.Mesh(umbGeo, umbMats[Math.floor(Math.random() * umbMats.length)]); top.position.y = 2.05; const pole = new T.Mesh(poleGeo, poleMat); pole.position.y = 1.5; g.add(top, pole); g.position.set(0.18, 0, 0.1); g.visible = false; n.g.add(g); R.umbMesh = g; return g;
}

/* ---------- reactions ---------- */
function flinch(n, fromX, fromZ, line, kind) {
  const R = rt(n); if (R.cd > 0 || n.fall > 0) return; R.cd = 7; const a = Math.atan2(n.x - fromX, n.z - fromZ); n.panic = Math.max(n.panic || 0, kind === 'car' ? 1.6 : 3); n.flee = [Math.sin(a), Math.cos(a)];
  if (n.life && n.life.state === 'walk') n.life.t = Math.max(n.life.t, 3); if (line && Math.random() < 0.8) say(n, line);
}
function takeCover(n, why, wait) { const d = nearestDoor(n, 38); if (!d) { n.panic = Math.max(n.panic || 0, 5); return false; } const R = rt(n); R.shelter = true; R.shelterWait = wait; n.panic = 0; return sendTo(n, d, why, 'cover'); }
const prevLoud = Z.onLoud;
Z.onLoud = (kind) => {
  prevLoud && prevLoud(kind);
  try {
    if (kind !== 'shot' || S.interior) return; let first = true;
    for (const n of Z.npcs()) { if (!n.vis || n.fall > 0 || !n.life) continue; const d = hyp(n.x - P.x, n.z - P.z); if (d > 48) continue; const R = rt(n);
      if (n.life.state === 'inside' || n.life.state === 'driving') continue;
      if (d < 40 && Math.random() < 0.55) { takeCover(n, 'hiding from gunshots', rnd(25, 50)); if (first) { first = false; say(n, pick(['Gunshots! Everybody get inside!', 'Somebody is shooting! Run!', 'Take cover! Take cover!'])); } }
      else { const a = Math.atan2(n.x - P.x, n.z - P.z); n.panic = Math.max(n.panic || 0, 6); n.flee = [Math.sin(a), Math.cos(a)]; R.cd = 6; } }
  } catch { /* none */ }
};

/* ---------- state ---------- */
let lastPhase = '', capT = 0, carT = 0, memT = 0, lastMoney = S.money, moneyCd = 0, rainWas = false, policeSay = 0;
function onPhase(ph, ns) {
  for (const n of ns) { if (!n.life) continue; const R = rt(n), L = n.life; R.set = false;
    R.todo = todoFor(ph, R.nightIn); R.wait = null;
    if (ph === 'morning' && L.state === 'inside') L.t = Math.min(L.t, rnd(2, 45)); }
}
function tick(dt) {
  const ns = Z.npcs(), ph = phaseOf(S.hour); if (ph !== lastPhase) { lastPhase = ph; onPhase(ph, ns); }
  const rain = Z.rainLevel ? Z.rainLevel() : 0, wet = rain > 0.35 && !S.interior;
  if (wet && !rainWas) for (const n of ns) { if (!n.life) continue; const R = rt(n), r = Math.random(); R.rainAct = r < 0.5 ? 'umbrella' : r < 0.8 ? 'run' : 'hurry'; if (R.rainAct === 'umbrella') umbrella(n); }
  if (!wet && rainWas && rain < 0.15) for (const n of ns) { if (!n.__rt) continue; n.__rt.rainAct = null; n.__rt.shelter = false; if (n.__rt.umbMesh) n.__rt.umbMesh.visible = false; }
  if (wet || rain < 0.15) rainWas = wet;
  const copNear = S.wanted > 0 && (Z.getCops().length > 0 || S.wanted >= 2);
  let visWalk = 0; const crowd = [];
  for (const n of ns) {
    if (!n.life) continue; const R = rt(n), L = n.life, d = hyp(n.x - P.x, n.z - P.z); R.cd = Math.max(0, R.cd - dt); R.memCd = Math.max(0, R.memCd - dt);
    // --- attacked? (a person who goes down near you was hit by you)
    if (n.fall > 0 && R.pf <= 0 && d < 14 && !S.interior) { R.mem.harm += 1; for (const o of ns) { if (o === n || !o.vis || o.fall > 0 || !o.life) continue; if (hyp(o.x - n.x, o.z - n.z) < 18) { rt(o).mem.harm += 0.5; } } }
    R.pf = n.fall > 0 ? 1 : 0;
    if (L.state === 'inside' || L.state === 'driving') {
      if (R.umbMesh) R.umbMesh.visible = false;
      if (R.trip && !R.set) { R.set = true; if (R.trip === 'work') L.t = Math.max(L.t, rnd(55, 120)); else if (R.trip === 'home') L.t = Math.max(L.t, rnd(100, 220)); else if (R.trip === 'cover') L.t = Math.max(L.t, R.shelterWait || rnd(25, 50)); R.trip = null; }
      if (ph === 'night' && R.nightIn && L.t < 20) L.t = rnd(60, 160);
      if (R.shelter && wet && L.state === 'inside' && L.t < 4) L.t = 6;
      continue;
    }
    if (!n.vis || n.fall > 0) { n.speed = R.sp0; continue; }
    if (L.state === 'walk') { visWalk++; crowd.push([d, n]); }
    // --- speed by time of day, rain and nearby trouble
    let f = SPEED[ph] || 1; if (wet) f *= R.rainAct === 'run' ? 1.6 : R.rainAct === 'hurry' ? 1.35 : 0.95;
    if (copNear && d < 22 && !(n.panic > 0)) { f *= 0.4; n.yaw += angDiff(n.yaw, Math.atan2(P.x - n.x, P.z - n.z)) * Math.min(1, dt * 3); if (policeSay <= 0 && d < 16 && Math.random() < dt * 0.08) { policeSay = 14; say(n, pick(['Police! What did he do?', 'Look, the police are chasing someone!', 'Ah! Better stay out of this.'])); } }
    n.speed = R.sp0 * f;
    // --- umbrellas
    if (R.umbMesh) R.umbMesh.visible = wet && R.rainAct === 'umbrella' && d < 40;
    // --- daily decisions (only when idle on the street)
    if (L.state === 'walk' && !(n.panic > 0) && !(n.talkT > 0) && !n.__m && d < 85) {
      if (wet && R.rainAct === 'run' && !R.shelter) { if (!takeCover(n, 'running for cover from the rain', rnd(25, 60))) R.rainAct = 'hurry'; }
      else if (R.todo && (R.wait = (R.wait == null ? rnd(1, 9) : R.wait) - dt) <= 0) { R.wait = null;
        const k = R.todo; R.todo = null;
        if (k === 'work' && R.work) sendTo(n, R.work, 'on the way to work', 'work');
        else if (k === 'market' && (R.market || R.work)) sendTo(n, R.market || R.work, 'going shopping', 'work');
        else if (k === 'home') sendTo(n, R.home, ph === 'night' ? 'heading home, it is late' : 'heading home for the evening', 'home');
        else L.step = ph === 'afternoon' ? 'taking an afternoon stroll' : 'out for a walk';
      }
      else if (ph === 'night' && R.nightIn && Math.random() < dt * 0.25) sendTo(n, R.home, 'heading home, it is late', 'home');
    }
  }
  policeSay = Math.max(0, policeSay - dt);
  // --- quiet streets: too many people for this time of day? the far ones quietly go indoors
  capT -= dt; if (capT <= 0) { capT = 1.5; const cap = CAP[ph] || 9; if (visWalk > cap) { crowd.sort((a, b) => b[0] - a[0]); for (let k = 0; k < visWalk - cap; k++) { const [d, n] = crowd[k]; if (d < 32) break; const L = n.life, R = rt(n); L.state = 'inside'; L.door = R.home; L.t = ph === 'night' ? rnd(70, 160) : rnd(30, 80); L.step = 'indoors'; n.vis = false; n.g.visible = false; } } }
  // --- near misses
  carT -= dt; if (carT <= 0) { carT = 0.06; const cars = []; const ic = S.inCar; if (ic && Math.abs(ic.v) > 6) cars.push(ic); for (const c of Z.traffic()) if (!c.taken && Math.abs(c.v) > 5 && hyp(c.x - P.x, c.z - P.z) < 60) cars.push(c);
    if (cars.length) for (const n of ns) { if (!n.vis || n.fall > 0 || !n.life || n.life.state === 'inside') continue; const R = rt(n); if (R.cd > 0) continue;
      for (const c of cars) { const dd = hyp(c.x - n.x, c.z - n.z); if (dd < (c === ic ? 3.8 : 2.6) && dd > 1.7) { flinch(n, c.x, c.z, pick(['Hey! Watch where you are going!', 'Are you blind?! You almost killed me!', 'Ah! Slow down, driver!', 'Chai! God save me!']), 'car'); if (c === ic) R.mem.harm += 0.3; break; } } } }
  // --- remembering you
  const dm = S.money - lastMoney; lastMoney = S.money; moneyCd = Math.max(0, moneyCd - dt);
  if (dm < 0 && dm >= -200 && moneyCd <= 0 && !S.interior) { const n = Z.nearestNpc(4); if (n && n.life) { rt(n).mem.help += 1; moneyCd = 2; if (n.life) n.life.step = 'grateful to you'; } }
  memT -= dt; if (memT <= 0 && !S.interior) { memT = 0.4;
    for (const n of ns) { if (!n.vis || n.fall > 0 || !n.life || n.life.state !== 'walk' || n.__m) continue; const R = rt(n), d = hyp(n.x - P.x, n.z - P.z); if (d > 7 || d < 1.2 || R.memCd > 0) continue;
      if (R.mem.harm >= 1 && R.mem.harm > R.mem.help) { R.memCd = 45; n.life.step = 'afraid of you'; const a = Math.atan2(n.x - P.x, n.z - P.z); n.panic = Math.max(n.panic || 0, 4); n.flee = [Math.sin(a), Math.cos(a)]; say(n, pick(['It is you! Stay away from me!', 'You again! Please leave me alone!', 'I remember you! Somebody help!'])); if (R.mem.harm >= 3 && !R.calledPolice && !S.inCar) { R.calledPolice = true; setTimeout(() => { try { Z.toast('Someone called the police on you.', 'warn'); Z.wanted(1); } catch { /* none */ } }, 1500); } }
      else if (R.mem.help >= 1 && R.mem.harm < 1) { R.memCd = 60; n.life.step = 'remembers you kindly'; n.talkT = 2.6; say(n, pick(['Hello again! Thank you for helping me before.', 'God bless you! I have not forgotten your kindness.', 'My kind friend! How are you?'])); } }
  }
}
const prev = Z.update;
Z.update = (dt) => {
  prev && prev(dt);
  try { if (S.mode !== 'play') return; tick(dt); } catch (e) { /* keep playing */ }
};
window.__extras31 = { phase: () => phaseOf(S.hour), rt, mem: (n) => rt(n).mem, takeCover, onPhase: () => onPhase(lastPhase, Z.npcs()), cap: CAP, umbrella };
})();
