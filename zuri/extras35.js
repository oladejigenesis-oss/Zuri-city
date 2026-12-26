// ZURI CITY extras 35: map and controls.
// 1) Tap or click anywhere on the big map to put the GPS there (the GO TO list still works).
// 2) Controller support (Gamepad API).  3) Change keys in Settings.  4) Colour-blind friendly GPS and marker colours.
(() => {
'use strict';
const { S, P, hyp } = Z;
const $ = (q) => document.querySelector(q);
const load = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* none */ } };

/* ---------------- 4) colour-blind friendly colours ---------------- */
const CB_GPS = '#00d8ff';
let cb = !!load('zuri_cb', false);
function applyCB() {
  window.__gpsCol = cb ? CB_GPS : null;
  try { NAV.recolor(); } catch { /* none */ }
  let st = document.getElementById('cbStyle');
  if (!st) { st = document.createElement('style'); st.id = 'cbStyle'; document.head.appendChild(st); }
  st.textContent = cb ? '.toast.good,.toast.ok{border-color:#00d8ff!important}.toast.warn,.toast.bad{border-color:#ff7a00!important}#stars .on,#stars b.on{color:#ff7a00!important}#hpbar i,#hp i{background:#00a3ff!important}#bigmap .legend i[style*="ffd400"]{background:#00d8ff!important}' : '';
  document.querySelectorAll('#legend i').forEach((i) => { const c = i.style.background; if (/255,\s*212,\s*0|ffd400|0,\s*216,\s*255|00d8ff/i.test(c)) i.style.background = cb ? CB_GPS : '#ffd400'; });
  if (bigOpen()) redraw();
}

/* ---------------- 1) tap the big map to set GPS ---------------- */
const bigOpen = () => { const b = $('#bigmap'); return !!b && !b.hidden; };
function redraw() {
  try { const zz = window.__zuri, m = zz.mission(); NAV.drawBig($('#bm'), { pos: P, yaw: P.yaw, target: m && m.target }); } catch { /* none */ }
}
function nearestDoor(x, z) {
  let best = null, bd = 28;
  (Z.city.doors || []).forEach((d) => { const dd = hyp(d.x - x, d.z - z); if (dd < bd && d.name) { bd = dd; best = d; } });
  return best;
}
function mapTap(e) {
  const cv = $('#bm'); if (!cv) return;
  const r = cv.getBoundingClientRect(); const cx = (e.clientX - r.left) * (cv.width / r.width), cy = (e.clientY - r.top) * (cv.height / r.height);
  const w = NAV.bigToWorld(cv, cx, cy);
  const B = Z.city.BOUNDS;
  if (!isFinite(w.x) || !isFinite(w.z) || w.z > 292 || (B && (w.x < B.x0 - 5 || w.x > B.x1 + 5 || w.z < B.z0 - 5))) { Z.toast('You cannot put the GPS there', 'warn'); return; }
  const d = nearestDoor(w.x, w.z);
  const x = d ? d.x : w.x, z = d ? d.z : w.z;
  Z.setWaypoint(x, z, d ? d.name : 'Your GPS pin');
  Z.toast(d ? 'GPS set to ' + d.name : 'GPS pin placed', 'good');
  redraw();
}
function setupMap() {
  const cv = $('#bm'); if (!cv || cv.__tapSet) return; cv.__tapSet = 1;
  cv.style.cursor = 'crosshair';
  cv.addEventListener('click', mapTap);
  const l = $('#legend');
  if (l) {
    const h = document.createElement('div'); h.id = 'mapHint'; h.style.cssText = 'margin-top:12px;font-size:12px;line-height:1.4;color:#9fb0c8;max-width:190px';
    h.textContent = 'Tap or click anywhere on the map to set your GPS there.';
    const b = document.createElement('button'); b.type = 'button'; b.id = 'gpsClear'; b.textContent = 'Clear GPS pin'; b.style.cssText = 'margin-top:10px;padding:10px 12px;border:0;border-radius:10px;background:#2a3246;color:#fff;font:700 13px system-ui;width:100%';
    b.onclick = () => { Z.clearWaypoint && Z.clearWaypoint(); try { const m = window.__zuri.mission(); if (m && m.text === 'Your GPS pin') window.__zuri.setMission(Z.storyId()); } catch { /* none */ } Z.toast('GPS pin cleared', 'good'); redraw(); };
    l.appendChild(h); l.appendChild(b);
  }
}
setupMap();

/* ---------------- 3) key settings ---------------- */
const ACTIONS = [
  ['forward', 'Move forward', 'w'], ['back', 'Move back', 's'], ['left', 'Move left', 'a'], ['right', 'Move right', 'd'],
  ['run', 'Run', 'shift'], ['jump', 'Jump', ' '], ['interact', 'Talk / enter / get in car', 'e'], ['fire', 'Shoot', 'f'],
  ['weapon', 'Next weapon / punch', 'q'], ['reload', 'Reload / repair car', 'r'], ['map', 'Big map', 'm'], ['horn', 'Car horn', 'h'],
  ['phone', 'Phone', 'p'], ['wheel', 'Weapon wheel (hold)', 'tab'],
];
const DEF = {}; ACTIONS.forEach(([a, , k]) => { DEF[a] = k; });
let binds = Object.assign({}, DEF, load('zuri_keys', {}));
const norm = (e) => (e.key === ' ' || e.code === 'Space' ? ' ' : String(e.key).toLowerCase());
const nice = (k) => (k === ' ' ? 'Space' : k.length === 1 ? k.toUpperCase() : k[0].toUpperCase() + k.slice(1));
let reverse = {}, swallow = {};
function rebuild() {
  reverse = {}; swallow = {};
  ACTIONS.forEach(([a]) => { if (binds[a] !== DEF[a]) { reverse[binds[a]] = DEF[a]; } });
  // a default key that now belongs to another action (or nothing) must not trigger its old action
  ACTIONS.forEach(([a]) => { if (binds[a] !== DEF[a] && !Object.values(binds).includes(DEF[a])) swallow[DEF[a]] = 1; });
  // arrow keys keep working as movement
}
rebuild();
const KEYNAME = (k) => (k === ' ' ? 'Space' : k === 'shift' ? 'Shift' : k === 'tab' ? 'Tab' : k);
function fire(type, k, code) {
  const ev = new KeyboardEvent(type, { key: k === 'shift' ? 'Shift' : k === 'tab' ? 'Tab' : k, code: code || '', bubbles: true, cancelable: true });
  ev.__zs = 1; (document.body || document).dispatchEvent(ev);
}
let capturing = null;
function remap(e) {
  if (e.__zs) return;
  if (capturing) {
    if (e.type !== 'keydown') { e.stopImmediatePropagation(); e.preventDefault(); return; }
    e.stopImmediatePropagation(); e.preventDefault();
    const k = norm(e); const cap = capturing; capturing = null;
    if (k !== 'escape' && !['control', 'alt', 'meta', 'capslock'].includes(k)) {
      const old = binds[cap.a];
      Object.keys(binds).forEach((o) => { if (o !== cap.a && binds[o] === k) binds[o] = old; }); // swap on conflict
      binds[cap.a] = k; save('zuri_keys', binds); rebuild();
    }
    cap.redraw && cap.redraw();
    return;
  }
  const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
  const k = norm(e);
  if (k === 'escape') return;
  if (reverse[k]) { e.stopImmediatePropagation(); e.preventDefault(); fire(e.type, reverse[k], e.code); return; }
  if (swallow[k]) { e.stopImmediatePropagation(); e.preventDefault(); }
}
addEventListener('keydown', remap, true); addEventListener('keyup', remap, true);

/* ---------------- 2) controller support ---------------- */
const PAD = { on: false, held: {}, keys: {}, ago: 0 };
const DZ = 0.22;
function padKey(name, down) {
  if (!!PAD.keys[name] === down) return;
  PAD.keys[name] = down; fire(down ? 'keydown' : 'keyup', name, '');
}
const BTN = { 0: ' ', 2: 'e', 3: 'e', 1: 'f', 7: 'f', 5: 'q', 4: 'r', 6: 'shift', 8: 'm', 9: 'Escape', 12: 'p', 13: 'tab' };
function padTick(dt) {
  const gps = (navigator.getGamepads && navigator.getGamepads()) || [];
  let gp = null; for (const g of gps) { if (g && g.connected) { gp = g; break; } }
  if (!gp) { if (PAD.on) { PAD.on = false; Object.keys(PAD.keys).forEach((k) => PAD.keys[k] && padKey(k, false)); Z.toast('Controller disconnected', 'warn'); } return; }
  if (!PAD.on) { PAD.on = true; Z.toast('Controller connected. Left stick moves, right stick looks, A jumps, X talks, B shoots, Start pauses.', 'good'); }
  // Start (button 9) opens/closes the pause menu: handled as a tap so it never sticks
  const startNow = !!(gp.buttons[9] && gp.buttons[9].pressed);
  if (startNow && !PAD.held[9]) { fire('keydown', 'Escape', 'Escape'); fire('keyup', 'Escape', 'Escape'); }
  PAD.held[9] = startNow;
  Object.keys(BTN).forEach((i) => {
    i = +i; if (i === 9) return;
    const key = BTN[i];
    const b = gp.buttons[i]; const p = !!(b && b.pressed);
    if (p !== !!PAD.held[i]) {
      PAD.held[i] = p;
      // the game already understands default keys; send them as the default key (the remapper only changes real keyboard keys)
      PAD.keys[key] = p; fire(p ? 'keydown' : 'keyup', key, '');
    }
  });
  const lx = gp.axes[0] || 0, ly = gp.axes[1] || 0, rx = gp.axes[2] || 0, ry = gp.axes[3] || 0;
  padKey('a', lx < -DZ); padKey('d', lx > DZ); padKey('w', ly < -DZ); padKey('s', ly > DZ);
  // dpad left/right look as well when no right stick
  if (S.mode === 'play' && !Z.frozen && !(window.__menuOpen)) {
    const cam = Z.cam;
    if (Math.abs(rx) > DZ) cam.yaw -= (rx - Math.sign(rx) * DZ) * 2.6 * dt;
    if (Math.abs(ry) > DZ) cam.pitch = Math.max(-0.15, Math.min(1.1, cam.pitch + (ry - Math.sign(ry) * DZ) * 1.7 * dt));
  }
  // left trigger = horn in a car
  const lt = gp.buttons[6] && gp.buttons[6].value > 0.5;
  if (S.inCar && lt && !PAD.horn) { PAD.horn = 1; fire('keydown', 'h', ''); } else if (!lt && PAD.horn) { PAD.horn = 0; fire('keyup', 'h', ''); }
}
let lastT = performance.now();
(function loop() {
  const now = performance.now(), dt = Math.min(0.1, (now - lastT) / 1000); lastT = now;
  try { padTick(dt); } catch { /* none */ }
  requestAnimationFrame(loop);
})();
addEventListener('gamepadconnected', () => { /* polled */ });

/* ---------------- settings UI ---------------- */
let showKeys = false;
window.__menuAdd = window.__menuAdd || [];
window.__menuAdd.push((el, draw, btn) => {
  const wrap = document.createElement('div');
  wrap.innerHTML = '<div style="margin:14px 0 4px">Colour-blind friendly</div>'
    + '<button id="pcb" type="button" style="' + btn + 'background:' + (cb ? '#0a7ea4' : '#2a3246') + '">' + (cb ? 'On: blue GPS and markers (tap to turn off)' : 'Off (tap to use blue GPS and markers)') + '</button>'
    + '<div style="margin:10px 0 4px">Controls</div>'
    + '<button id="pkb" type="button" style="' + btn + 'background:#2a3246">' + (showKeys ? 'Hide key settings' : 'Change keys') + '</button>'
    + '<div id="pkl"></div>'
    + '<div style="color:#9fb0c8;font-size:12px;line-height:1.5;margin-top:4px">Controller: plug in or pair one, then press any button. Left stick moves, right stick looks, A jumps, X talks and gets in the car, B shoots, RB punch, LB reload, LT run (horn in a car), Y same as X, Back map, Start pause, D-pad up phone, D-pad down weapon wheel.</div>';
  wrap.querySelector('#pcb').onclick = () => { cb = !cb; save('zuri_cb', cb); applyCB(); draw(); };
  wrap.querySelector('#pkb').onclick = () => { showKeys = !showKeys; draw(); };
  const list = wrap.querySelector('#pkl');
  if (showKeys) {
    ACTIONS.forEach(([a, name]) => {
      const row = document.createElement('div'); row.style.cssText = 'display:flex;align-items:center;gap:8px;margin:4px 0';
      const lab = document.createElement('div'); lab.style.cssText = 'flex:1;font-size:13px;text-align:left'; lab.textContent = name;
      const b = document.createElement('button'); b.type = 'button'; b.style.cssText = 'min-width:92px;padding:9px 8px;border:0;border-radius:9px;background:' + (capturing && capturing.a === a ? '#c27b00' : '#2a3246') + ';color:#fff;font:700 13px system-ui';
      b.textContent = capturing && capturing.a === a ? 'Press a key…' : nice(binds[a]);
      b.onclick = () => { capturing = { a, redraw: () => draw() }; draw(); };
      row.appendChild(lab); row.appendChild(b); list.appendChild(row);
    });
    const rs = document.createElement('button'); rs.type = 'button'; rs.textContent = 'Reset keys to normal'; rs.style.cssText = btn + 'background:#5a1a22;margin-top:8px';
    rs.onclick = () => { binds = Object.assign({}, DEF); save('zuri_keys', binds); rebuild(); capturing = null; draw(); };
    list.appendChild(rs);
  }
  el.appendChild(wrap);
});

applyCB();
let cbT = 0; const prevU = Z.update; Z.update = (dt) => { prevU && prevU(dt); if (cbT < 3) { cbT += dt; if (cbT >= 3) applyCB(); } };
window.__extras35 = { mapTap, binds: () => binds, setBind: (a, k) => { binds[a] = k; rebuild(); }, padTick, PAD, applyCB, get cb() { return cb; }, remap };
})();
