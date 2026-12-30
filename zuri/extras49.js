// ZURI CITY extras 49: POLICE MODE (only changes WHEN the police react; the chase system itself is untouched).
//
//   Dormant (default): police are in the city (patrol cars, a checkpoint, the station, CCTV at the bank / shops / hotel / station) but they
//                      ignore small things. They only react when: you shoot or hurt someone where a police officer or a CCTV camera sees it,
//                      you rob the bank (alarm), you hurt a police officer, or a story / serious mission raises your wanted level.
//                      Before the chase starts you get "Police noticed you" and about 3 seconds to run or hide (hide = they lose you).
//   Normal:            the old behaviour: every crime raises the wanted level straight away.
//   Off:               police only patrol. They never chase, except when a story mission script says so.
//
// Every place in the game that raises the wanted level now says WHAT you did: Z.wanted(level, why). The decision is made in Z.policeGate.
(() => {
'use strict';
const T = THREE, { S, P, hyp } = Z;
const KEY = 'zuri_police', MODES = ['dormant', 'normal', 'off'];
const ls = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
let mode = ls(KEY); if (!MODES.includes(mode)) mode = 'dormant';
const E19run = () => { const e = window.__extras19; try { return !!(e && e.run); } catch { return false; } };

/* ---------- the small text ---------- */
const note = document.createElement('div');
note.style.cssText = 'position:fixed;left:50%;top:calc(64px + env(safe-area-inset-top,0px));transform:translateX(-50%);z-index:15;display:none;padding:7px 16px;border-radius:999px;background:#7a0010e6;border:1.5px solid #ff6b6b;color:#fff;font:700 14px system-ui;letter-spacing:.3px;pointer-events:none;text-align:center';
document.body.appendChild(note); let noteT = 0;
function notice(text) { note.textContent = text || 'Police noticed you'; note.style.display = 'block'; noteT = 3; }

/* ---------- who can see you: officers, patrol cars, the chase cops, CCTV ---------- */
let patrol = [], officer = null, cones = [], checkpoint = null;
function los(ax, az, bx, bz) { // no building between the two points (parked cars do not block the view)
  const d = hyp(bx - ax, bz - az); if (d < 6) return true; const n = Math.floor(d / 2.5);
  for (let i = 1; i < n; i++) { const t = i / n, b = Z.blocked(ax + (bx - ax) * t, az + (bz - az) * t, 0.2); if (b && !b.car) return false; }
  return true;
}
const CCTV_IDS = ['bank', 'supermarket', 'market', 'hotel', 'police'];
function cctv() { const out = []; for (const d of (Z.city && Z.city.doors) || []) if (CCTV_IDS.includes(d.id)) out.push(d); return out; }
function policeSees() { // returns where the watcher is, or null
  const R = 55;
  if (S.interior) { for (const d of cctv()) if (S.interior === d.id) return { x: d.x, z: d.z, kind: 'cctv' }; return null; }
  const cand = [];
  for (const c of patrol) if (c.m && c.m.visible !== false) cand.push({ x: c.x, z: c.z, kind: 'car' });
  if (officer && officer.g.visible) cand.push({ x: officer.x, z: officer.z, kind: 'officer' });
  for (const c of (Z.getCops ? Z.getCops() : [])) if (c && c.g && c.g.visible) cand.push({ x: c.x, z: c.z, kind: 'officer' });
  const E2 = window.__extras2; try { for (const c of (E2 && E2.pcars ? E2.pcars() : [])) cand.push({ x: c.x, z: c.z, kind: 'car' }); } catch { /* none */ }
  for (const w of cand) { const d = hyp(w.x - P.x, w.z - P.z); if (d < R && los(w.x, w.z, P.x, P.z)) return w; }
  for (const d of cctv()) if (hyp(d.x - P.x, d.z - P.z) < 24) return { x: d.x, z: d.z, kind: 'cctv' };
  return null;
}

/* ---------- the gate every wanted-level change goes through ---------- */
const VIOLENT = new Set(['shotNpc', 'runover', 'punch', 'carjack', 'gunshot']);
let pending = null, hidT = 0, lastActive = -999, clock = 0;
Z.policeGate = (n, why) => {
  if (mode === 'normal') { if (S.wanted <= 0) notice(); lastActive = clock; return true; }
  if (why === 'story') { if (S.wanted <= 0) notice(); lastActive = clock; return true; }   // story mission scripts always work
  if (mode === 'off') return false;
  // Dormant
  if (why === 'mission' || why === 'killcop') { if (S.wanted <= 0) notice(); lastActive = clock; return true; }
  if (why === 'spotted') { if (clock - lastActive < 200) { lastActive = clock; return true; } return false; }
  if (VIOLENT.has(why)) { // only if an officer or a camera sees it
    if (S.wanted > 0) return true; const w = policeSees();
    if (w) { if (!pending) { notice(); pending = { n, why, src: w, t: 3.2 }; hidT = 0; } else pending.n = Math.max(pending.n, n); }
    return false;
  }
  return false; // bumping a car, horn, speeding, trespassing, unknown: the police do not care
};
function pendingUpdate(dt) {
  if (!pending) return; pending.t -= dt;
  if (pending.src.kind !== 'cctv') { // run or hide: if the officer cannot see you any more for a moment, the notice is dropped
    const d = hyp(pending.src.x - P.x, pending.src.z - P.z), seen = !S.interior && d < 62 && los(pending.src.x, pending.src.z, P.x, P.z);
    hidT = seen ? 0 : hidT + dt; if (hidT > 1.0) { pending = null; Z.toast('They lost sight of you.', 'good'); note.style.display = 'none'; return; }
  }
  if (pending.t <= 0) { const n = pending.n; pending = null; lastActive = clock; Z.wantedRaw(n); Z.toast('The police are after you!', 'warn'); }
}

/* ---------- patrol cars, a checkpoint and the station (always there; they never chase on their own) ---------- */
let built = false;
function buildPolice() {
  built = true; const E2 = window.__extras2; if (!E2 || !E2.makePolice || !Z.city) return;
  const RX = Z.city.ROADS_X, RZ = Z.city.ROADS_Z, traffic = Z.traffic(), n = window.ZURI_LITE ? 1 : 2;
  for (let k = 0; k < n; k++) {
    const horiz = k % 2 === 0, road = horiz ? RZ[2 + k * 2] : RX[3 + k * 2], along = horiz ? -150 + k * 120 : -120 + k * 80, off = 3.6;
    const x = horiz ? along : road + off, z = horiz ? road + off : along, yaw = horiz ? Math.PI / 2 : 0;
    const c = E2.makePolice(x, z, yaw); c.patrol = true; c.police = true; c.m.userData.patrol = true; if (c.lr) { c.lr.visible = true; c.lb.visible = false; }
    c.lane = { axis: horiz ? 'x' : 'z', fixed: horiz ? z : x, dir: 1 }; c.vmax = 7; c.v = 0; traffic.push(c); patrol.push(c);
  }
  // the checkpoint next to the station: a parked police car, cones and one officer
  const door = Z.city.doors.find((d) => d.id === 'police') || { x: 0, z: 0 };
  let z0 = RZ[0], bd = 1e9; for (const r of RZ) { const d = Math.abs(r - door.z); if (d < bd) { bd = d; z0 = r; } }
  const cx = door.x + 6, cz = z0 + 5.7, car = E2.makePolice(cx, cz, Math.PI / 2); car.police = true; car.parked = true; car.checkpoint = true;
  if (car.lr) { car.lr.visible = true; car.lb.visible = true; }
  Z.parked().push(car); Z.getWorld().boxes.push(car.box = { x: cx, z: cz, hw: 2.25, hd: 1.05, car });
  const cm = new T.MeshLambertMaterial({ color: 0xff6a1a }), wm = new T.MeshLambertMaterial({ color: 0xf4f4f4 });
  for (let i = 0; i < 5; i++) { const g = new T.Group(), b = new T.Mesh(new T.ConeGeometry(0.2, 0.62, 10), cm), band = new T.Mesh(new T.CylinderGeometry(0.12, 0.15, 0.12, 10), wm); band.position.y = 0.2; b.position.y = 0.31; g.add(b, band); g.position.set(cx - 5 + i * 2.4, 0.03, z0 + 3.1); Z.scene.add(g); cones.push(g); }
  try { officer = Z.person({ female: false, skin: 0x6b4128, shirt: 0x3a6fd0, hair: 0x15110f, pants: 0x14203a, scale: 1.03 }); officer.nm = 'Police'; officer.kind = 'copPatrol'; officer.place(cx + 3.2, z0 + 4.4, Math.PI); officer.u.pose = 'stand'; } catch { officer = null; }
  checkpoint = { x: cx, z: cz, car };
}

/* ---------- the Settings buttons ---------- */
function setMode(m, say) {
  if (!MODES.includes(m)) return; mode = m; try { localStorage.setItem(KEY, m); } catch { /* none */ }
  pending = null; if (m === 'off' && S.wanted > 0 && !E19run()) { S.wanted = 0; Z.setCops && Z.setCops([]); }
  if (say) Z.toast('Police mode: ' + { dormant: 'Dormant', normal: 'Normal', off: 'Off' }[m], 'good');
}
window.__menuAdd = window.__menuAdd || [];
window.__menuAdd.push((el, draw) => {
  const wrap = document.createElement('div');
  wrap.innerHTML = '<div style="margin:12px 0 4px">Police Mode</div><div style="display:flex;gap:6px"></div><div style="margin-top:6px;font:12px system-ui;color:#9fb0c8"></div>';
  const row = wrap.children[1], info = wrap.children[2];
  const NAMES = { dormant: 'Dormant', normal: 'Normal', off: 'Off' }, TXT = {
    dormant: 'Police are in the city but only react to serious crimes they or a camera see, a bank robbery, or a story mission.',
    normal: 'The old way: any crime or gunshot brings the police.',
    off: 'Police only patrol. They never chase, except in story missions.' };
  MODES.forEach((k) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = NAMES[k] + (k === 'dormant' ? ' (default)' : ''); b.style.cssText = 'flex:1;padding:11px 2px;border:0;border-radius:10px;color:#fff;font:700 13px system-ui;background:' + (mode === k ? '#c8102e' : '#2a3246'); b.onclick = () => { setMode(k); draw(); }; row.appendChild(b); });
  info.textContent = TXT[mode]; el.appendChild(wrap);
});

/* ---------- per-frame work ---------- */
let lastHide = false, lostT = 0, prev = Z.update;
Z.update = (dt) => {
  prev && prev(dt); clock += dt;
  if (!built && S.mode === 'play' && Z.city && Z.city.doors && window.__extras2) { try { buildPolice(); } catch (e) { window.__policeErr = String(e && e.stack || e).slice(0, 300); } }
  if (noteT > 0) { noteT -= dt; if (noteT <= 0) note.style.display = 'none'; }
  const hide = !!S.interior; if (hide !== lastHide) { lastHide = hide; patrol.forEach((c) => { if (c.m) c.m.visible = !hide; }); if (officer) officer.g.visible = !hide; cones.forEach((g) => { g.visible = !hide; }); if (checkpoint && checkpoint.car.m) checkpoint.car.m.visible = !hide; }
  if (S.mode !== 'play') return; pendingUpdate(dt);
  if (mode === 'off' && S.wanted > 0 && !E19run()) { S.wanted = 0; Z.setCops && Z.setCops([]); }
  // Dormant: if you stay hidden long enough after a chase, the police give up and go back to patrol
  if (mode === 'dormant' && S.wanted > 0 && !E19run()) {
    if (Z.policeState && Z.policeState() === 'searching' && !policeSees()) lostT += dt; else lostT = 0;
    if (lostT > 25) { lostT = 0; S.wanted = 0; Z.setCops && Z.setCops([]); Z.toast('The police gave up and went back to patrol.', 'good'); }
  } else lostT = 0;
};
window.__extras49 = { get mode() { return mode; }, setMode, policeSees, get pending() { return pending; }, patrol: () => patrol, checkpoint: () => checkpoint, officer: () => officer, built: () => built };
})();
