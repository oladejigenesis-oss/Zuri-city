// ZURI CITY extras 45: GTA-style movement feel (the physics lives in game.js; the animation poses in people.js).
// This file adds: stamina bar, crouch button/key, a smooth third-person camera that never cuts through walls and
// eases into the driving view, a two-person "movie" camera when you talk to your partner, swimming ripples,
// a partner that keeps its feet on the ground and climbs into the car with you, and a dedicated CAR button.
(() => {
'use strict';
const T = THREE, { S, P, hyp, clamp } = Z;
const cam = Z.cam, ad = (a, b) => Z.angDiff(a, b), sstep = (k, dt) => 1 - Math.exp(-k * dt);
const coarse = (navigator.maxTouchPoints || 0) > 0 && matchMedia('(pointer:coarse)').matches;
const el = (t, id, html) => { const e = document.createElement(t); if (id) e.id = id; if (html) e.innerHTML = html; document.body.appendChild(e); return e; };

/* ================= styles and buttons ================= */
const css = document.createElement('style');
css.textContent = '#staBar{position:fixed;z-index:13;left:calc(24px + env(safe-area-inset-left,0px));bottom:calc(184px + env(safe-area-inset-bottom,0px));width:132px;height:7px;border-radius:5px;background:#0008;border:1px solid #ffffff44;opacity:0;transition:opacity .35s;pointer-events:none;overflow:hidden}#staBar i{display:block;height:100%;width:100%;background:linear-gradient(90deg,#46d27a,#c8f542);transform-origin:left}#staBar.low i{background:linear-gradient(90deg,#ff7a1a,#ff3b3b)}#staBar.on{opacity:1}'
  + '#bCrouch,#bCar{position:fixed;z-index:14;border-radius:50%;border:1.5px solid #ffffff66;color:#fff;font:800 11px system-ui;display:none;flex-direction:column;align-items:center;justify-content:center;gap:1px;width:58px;height:58px;touch-action:manipulation;box-shadow:0 4px 14px #0008}'
  + '#bCrouch{right:calc(112px + env(safe-area-inset-right,0px));bottom:calc(184px + env(safe-area-inset-bottom,0px));background:linear-gradient(160deg,#ffffff2e,#0000008a)}#bCrouch.on{background:linear-gradient(160deg,#6aa8ff,#1d4fbf)}'
  + '#bCar{right:calc(30px + env(safe-area-inset-right,0px));bottom:calc(210px + env(safe-area-inset-bottom,0px));width:70px;height:70px;border-radius:35px;background:linear-gradient(160deg,#ffe45c,#d49a00);color:#1a1400;border:2px solid #fff3b0}#bCar.exit{background:linear-gradient(160deg,#ff8a8a,#b3202e);color:#fff;border-color:#ffd0d0}'
  + '#bCrouch .ic,#bCar .ic{font-size:22px;line-height:1}#bCar:active,#bCrouch:active{transform:scale(.92)}'
  + '@media (hover:hover) and (pointer:fine){#bCar{width:auto;height:auto;border-radius:12px;padding:8px 14px;flex-direction:row;gap:8px;right:24px;bottom:150px}}';
document.head.appendChild(css);
const bar = el('div', 'staBar', '<i></i>'), barI = bar.firstChild;
const bCrouch = el('button', 'bCrouch', '<span class="ic">\u{1F9CE}</span><span>CROUCH</span>'); bCrouch.type = 'button';
const bCar = el('button', 'bCar', '<span class="ic">\u{1F697}</span><span>CAR</span>'); bCar.type = 'button';
{ const bj = document.getElementById('bJump'); bj && bj.addEventListener('touchstart', () => { P.jumpBuf = 0.16; }, { passive: true }); }
const setCrouch = (v) => { P.crouchT = v == null ? !P.crouchT : v; bCrouch.classList.toggle('on', !!P.crouchT); };
const press = (b, fn) => { const h = (e) => { e.preventDefault(); e.stopPropagation(); fn(); }; b.addEventListener('touchstart', h, { passive: false }); b.addEventListener('click', h); };
press(bCar, () => { Z.carAction(); });
press(bCrouch, () => { if (S.mode === 'play' && !S.inCar && !Z.frozen) setCrouch(); });
addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || S.mode !== 'play' || e.repeat) return; const k = e.key.toLowerCase();
  if (k === ' ') P.jumpBuf = 0.16;
  if (k === 'c' && !S.inCar && !Z.frozen) setCrouch(); else if (k === 'f') Z.carAction();
});

/* ================= which cars you may enter ================= */
// Yours (bought, the starter car) and cars given to you by a job can be entered. Street traffic, other people's parked
// cars and the cars for sale at the showroom cannot.
Z.canEnter = (c) => !!c && !c.taken && !c.police && !c.forSale && !c.fleeing && !!(c.owned || c === Z.starter || c.enterable || c.mine || c.job);
const nearestOwn = (r) => { let best = null, bd = r; for (const c of Z.parked ? Z.parked() : []) { if (!Z.canEnter(c)) continue; const d = hyp(c.x - P.x, c.z - P.z); if (d < bd) { bd = d; best = c; } } return best; };
let boarding = null;
Z.carAction = () => {
  if (S.mode !== 'play' || Z.frozen || S.interior) return false;
  if (S.inCar) { if (Math.abs(S.inCar.v) > 7) { Z.toast('Slow down before you get out.', 'warn'); return true; } Z.exitCar(); return true; }
  const c = nearestOwn(6); if (!c) { const n = Z.nearestCar && Z.nearestCar(); if (n && hyp(n.x - P.x, n.z - P.z) < 4.5) Z.toast('That car is not yours. Use your own car.', 'warn'); else Z.toast('Your car is not close. Open the phone > My stuff to bring it.', 'warn'); return false; }
  const pr = Z.partner, near = pr && pr.g && pr.g.visible && hyp(pr.x - P.x, pr.z - P.z) < 14; P.crouchT = false; bCrouch.classList.remove('on');
  Z.enterCar(c);
  if (near) { boarding = { t: 0, car: c, pr }; Z.toast(pr.nm + ' gets in with you.', 'good'); }
  return true;
};
// one tap on the normal action button (TALK / E) also enters your own car; strangers' cars give a short message instead of a dead tap
const baseInteract = Z.interact;
Z.interact = (...a) => {
  if (S.mode === 'play' && !Z.frozen && !S.inCar && !S.interior) { const c = nearestOwn(4.6); if (c && !(Z.nearestNpc && Z.nearestNpc(2.2))) return Z.carAction(); }
  return baseInteract && baseInteract(...a);
};
let btnT = 0;
function updateCarButton(dt) {
  btnT -= dt; if (btnT > 0) return; btnT = 0.15;
  const ok = S.mode === 'play' && !Z.frozen && !S.interior && !document.querySelector('#phone:not([hidden])');
  const show = ok && (S.inCar || nearestOwn(5.5)); const want = show ? 'flex' : 'none';
  if (bCar.style.display !== want) bCar.style.display = want;
  if (show) { const ex = !!S.inCar; if (bCar.classList.contains('exit') !== ex) { bCar.classList.toggle('exit', ex); bCar.lastChild.textContent = ex ? 'EXIT' : (coarse ? 'CAR' : 'ENTER CAR (F)'); bCar.firstChild.textContent = ex ? '\u{1F6AA}' : '\u{1F697}'; } }
  const cw = ok && coarse && !S.inCar ? 'flex' : 'none'; if (bCrouch.style.display !== cw) bCrouch.style.display = cw;
}

/* ================= smooth camera ================= */
const cp = new T.Vector3(), ct = new T.Vector3(), tmp = new T.Vector3();
let camInit = false, blend = 0, wasCar = false, fovCur = 0, dCur = 0, tyCur = 0, dipY = 0, talkAng = 0, talkOn = false;
// first sample of a line between the target and the wanted camera spot that is inside a wall
function clearDist(tx, tz, cx, cz, want) {
  const n = 9; for (let k = 1; k <= n; k++) { const f = k / n; if (Z.blocked(tx + (cx - tx) * f, tz + (cz - tz) * f, 0.22)) return Math.max(0.45, want * (k - 1.3) / n); } return want;
}
function talkCam(dt) {
  const pr = Z.partner, E22 = window.__extras22, E42 = window.__extras42;
  const chatting = (E22 && E22.chatting) || (E42 && E42.busy);
  const on = !!(chatting && pr && pr.g && pr.g.visible && !S.inCar && S.mode === 'play' && hyp(pr.x - P.x, pr.z - P.z) < 9 && (!cam.fix || cam.fix.talk));
  if (!on) { if (talkOn) { talkOn = false; if (cam.fix && cam.fix.talk) cam.fix = null; blend = 1; } return false; }
  if (!talkOn) { talkOn = true; talkAng = 0; }
  talkAng += dt * 0.05; const mx = (P.x + pr.x) / 2, mz = (P.z + pr.z) / 2, ax = pr.x - P.x, az = pr.z - P.z, sep = hyp(ax, az) || 1;
  // the camera sits to the side of the pair so both faces show, like a two-shot in a film
  let nx = -az / sep, nz = ax / sep; const toCam = (camera().position.x - mx) * nx + (camera().position.z - mz) * nz; if (toCam < 0) { nx = -nx; nz = -nz; }
  const dist = 2.9 + sep * 0.9, c = Math.cos(talkAng), s = Math.sin(talkAng);
  let px = mx + (nx * c - (ax / sep) * s) * dist, pz = mz + (nz * c - (az / sep) * s) * dist;
  const dd = clearDist(mx, mz, px, pz, dist); px = mx + (px - mx) * (dd / dist); pz = mz + (pz - mz) * (dd / dist);
  const y = (P.y || 0) + 1.5;
  cam.fix = { pos: new T.Vector3(px, y + 0.1, pz), at: new T.Vector3(mx, y - 0.12, mz), k: 2.6, talk: true };
  return true;
}
const camera = () => Z.camera;
function updateCamera(dt) {
  const C = camera(); if (!C || S.mode !== 'play') { camInit = false; return; }
  if (talkCam(dt)) { cp.copy(C.position); return; }
  if (cam.fix) {
    // cutscene or cockpit view: let the base camera drive; ease the cockpit in when you get into a car
    if (cam.fix.k === 40 && blend > 0) cam.fix.k = 2.2 + (1 - blend) * 37.8;
    cp.copy(C.position); C.getWorldDirection(tmp); ct.copy(C.position).addScaledVector(tmp, 10); camInit = true; blend = Math.max(blend, 0.6); return;
  }
  const car = S.inCar, yaw = cam.yaw, pc = Math.cos(cam.pitch), ps = Math.sin(cam.pitch);
  if (!!car !== wasCar) { wasCar = !!car; blend = 1; }
  blend = Math.max(0, blend - dt / 1.1);
  const crouch = !!P.crouchT && !car, runK = clamp((P.spd - 3) / 3.6, 0, 1);
  // look-at point: head height, a little ahead of a fast player, eased so jumps and landings do not jerk the view
  const base = car ? 1.55 : (crouch ? 1.0 : 1.5), ty = base + (car ? 0 : (P.y - Z.groundY()) * 0.55);
  tyCur += (ty - tyCur) * sstep(7, dt); dipY += ((P.landKick || 0) * 0.16 - dipY) * sstep(14, dt); P.landKick = (P.landKick || 0) * Math.max(0, 1 - dt * 6);
  const ahead = car ? clamp(car.v * 0.045, -1.2, 2.2) : P.spd * 0.07;
  const aimOff = (P.aimT > 0 && !car) ? 0.7 : 0, fx = Math.sin(P.yaw), fz = Math.cos(P.yaw);
  const tx = P.x + fx * ahead - Math.cos(yaw) * aimOff * 0.4, tz = P.z + fz * ahead + Math.sin(yaw) * aimOff * 0.4, tY = tyCur - dipY;
  // distance: normal, a little farther when sprinting, much farther in a car, never through a wall
  let want = car ? clamp(7.2 + Math.abs(car.v) * 0.06, 7.2, 9.6) : cam.dist * (1 + runK * 0.1) * (crouch ? 0.92 : 1);
  if (!car && P.swimming) want = Math.min(want, 5);
  const ox = tx - Math.sin(yaw) * want * pc, oz = tz - Math.cos(yaw) * want * pc;
  const free = clearDist(tx, tz, ox, oz, want); dCur = !camInit ? want : dCur;
  dCur += (Math.min(free, want) - dCur) * sstep(free < dCur ? 16 : 3.2, dt); // snaps in quickly at walls, eases back out slowly
  const px = tx - Math.sin(yaw) * dCur * pc - Math.cos(yaw) * aimOff, pz = tz - Math.cos(yaw) * dCur * pc + Math.sin(yaw) * aimOff, py = Math.max(0.55, tY + 0.45 + ps * dCur);
  tmp.set(px, py, pz);
  if (!camInit) { cp.copy(C.position); ct.set(tx, tY, tz); camInit = true; }
  const kp = 4 + (1 - blend) * 9, kt = 6 + (1 - blend) * 10; // a slow blend after entering or leaving a car or a scene
  cp.x += (tmp.x - cp.x) * sstep(kp, dt); cp.y += (tmp.y - cp.y) * sstep(kp, dt); cp.z += (tmp.z - cp.z) * sstep(kp, dt);
  ct.x += (tx - ct.x) * sstep(kt, dt); ct.y += (tY - ct.y) * sstep(kt, dt); ct.z += (tz - ct.z) * sstep(kt, dt);
  // final safety: the smoothed spot must also be outside walls
  if (!S.interior || true) { const d2 = hyp(cp.x - tx, cp.z - tz); if (d2 > 0.5) { const cd = clearDist(tx, tz, cp.x, cp.z, d2); if (cd < d2 - 0.05) { const f = cd / d2; cp.x = tx + (cp.x - tx) * f; cp.z = tz + (cp.z - tz) * f; } } }
  C.position.copy(cp); C.lookAt(ct);
  const fov = (coarse ? 62 : 58) + (car ? clamp(Math.abs(car.v) - 10, 0, 22) * 0.35 : runK * 3.2) + (crouch ? -2 : 0);
  fovCur = fovCur || fov; fovCur += (fov - fovCur) * sstep(3, dt); if (Math.abs(C.fov - fovCur) > 0.08) { C.fov = fovCur; C.updateProjectionMatrix(); }
}

/* ================= swimming ripples ================= */
let rings = null;
function ripples(dt) {
  if (!rings) { if (!Z.scene) return; rings = []; for (let i = 0; i < 3; i++) { const m = new T.Mesh(new T.RingGeometry(0.55, 0.7, 24), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.visible = false; Z.scene.add(m); rings.push({ m, a: i / 3 }); } }
  for (const r of rings) { if (P.swimming && !S.inCar) { r.a += dt * (0.55 + Math.min(1, P.spd / 2) * 0.5); if (r.a > 1) r.a -= 1; r.m.visible = true; const s = 0.6 + r.a * 3.2; r.m.scale.set(s, s, 1); r.m.position.set(P.x, -0.02, P.z); r.m.material.opacity = (1 - r.a) * 0.5; } else r.m.visible = false; }
}

/* ================= stamina bar and partner ================= */
function hud() {
  const s = P.sta == null ? 100 : P.sta, show = S.mode === 'play' && !S.inCar && !S.interior && (s < 99.5 || P.exh);
  barI.style.transform = 'scaleX(' + (s / 100).toFixed(3) + ')'; bar.classList.toggle('on', show); bar.classList.toggle('low', !!P.exh || s < 25);
  if (P.crouchT && (S.inCar || P.swimming)) setCrouch(false);
  if (P.crouchT && P.noise > 25) P.noise = 25; // creeping is quiet
}
function partnerTick(dt) {
  const pr = Z.partner; if (!pr || !pr.g) return;
  if (boarding) {
    boarding.t += dt; const c = boarding.car, b = boarding; if (!S.inCar || S.inCar !== c || b.t > 1.1) { boarding = null; } else {
      pr.g.visible = true; const dx = c.x - pr.x, dz = c.z - pr.z, d = hyp(dx, dz); const sp = Math.min(8, 2 + d * 2.4);
      pr.yaw += ad(pr.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 12); if (d > 0.9) { Z.slide(pr, Math.sin(pr.yaw) * sp * dt, Math.cos(pr.yaw) * sp * dt, 0.3); pr.y = Z.groundY(); pr.sync(); pr.walkAnim(sp, dt); } else { pr.g.visible = false; boarding = null; }
    }
    if (!boarding && pr.g.visible && S.inCar) pr.g.visible = false; return;
  }
  if (S.inCar || S.interior || !pr.g.visible) return;
  // partner stays on the ground (it used to copy your jumps), crouches when you crouch, swims in the sea
  const sea = pr.z > 294.5; pr.y = Z.groundY(); pr.u.pose = sea ? 'swim' : (P.crouchT && P.ground ? 'crouch' : 'stand'); pr.u.speed = clamp(pr.spd || 0, 0, 1);
  pr.sync(); if (sea) pr.g.position.y = pr.y - 0.5 + Math.sin(performance.now() / 400) * 0.05;
}

/* ================= per frame ================= */
const prevU = Z.update; let lastCrouch = false;
Z.update = (dt) => {
  prevU && prevU(dt);
  try { updateCamera(dt); hud(); updateCarButton(dt); ripples(dt); partnerTick(dt); } catch (e) { window.__e45 = String((e && e.stack) || e); }
};
// teleports and cutscenes: forget the old camera spot so the next view starts clean
const oldTp = Z.teleport; Z.teleport = function () { const r = oldTp.apply(this, arguments); camInit = false; return r; };
window.__extras45 = { setCrouch, nearestOwn, get blend() { return blend; }, get talking() { return talkOn; }, get boarding() { return !!boarding; } };
})();
