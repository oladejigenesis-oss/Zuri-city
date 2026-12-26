// ZURI CITY extras 30: first-time tutorial. One instruction at a time: move, look, enter a car, drive along the yellow line,
// go into a building, talk to your partner. Only for new games (never after "Continue"), with a Skip button and a replay in the pause menu.
(() => {
'use strict';
const { S, P, hyp, touch } = Z; const T = THREE;
const KEY = 'zuri_tut_done';
const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch { /* none */ } };
const partnerName = () => (S.name === 'Lucia' ? 'Jason' : 'Lucia');

const card = document.createElement('div');
card.id = 'tutCard';
card.style.cssText = 'position:fixed;z-index:61;left:50%;transform:translateX(-50%);top:calc(64px + env(safe-area-inset-top,0px));width:min(440px,92vw);box-sizing:border-box;background:rgba(10,14,22,.86);color:#fff;border:1.5px solid #ffd400;border-radius:16px;padding:12px 14px 12px;font:600 16px/1.35 system-ui,sans-serif;display:none;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)';
card.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px"><span id="tcStep" style="font:800 12px system-ui;letter-spacing:.08em;color:#ffd400"></span><button id="tcSkip" type="button" style="min-height:40px;min-width:76px;padding:0 14px;border:0;border-radius:10px;background:#2a3246;color:#fff;font:700 14px system-ui">Skip</button></div><div id="tcTxt" style="font-size:17px"></div><div id="tcDots" style="display:flex;gap:6px;margin-top:10px"></div>';
document.body.appendChild(card);
const $ = (id) => card.querySelector(id);

/* glowing marker used for the "enter this car" step */
let beacon = null;
function makeBeacon() {
  const g = new T.Group();
  const ring = new T.Mesh(new T.RingGeometry(1.7, 2.1, 36), new T.MeshBasicMaterial({ color: 0xffd400, transparent: true, opacity: 0.9, side: T.DoubleSide, depthWrite: false, fog: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.15; g.add(ring);
  const beam = new T.Mesh(new T.CylinderGeometry(0.35, 0.35, 9, 12, 1, true), new T.MeshBasicMaterial({ color: 0xffd400, transparent: true, opacity: 0.3, side: T.DoubleSide, depthWrite: false, fog: false }));
  beam.position.y = 4.6; g.add(beam); g.visible = false; Z.scene.add(g); return g;
}

const STEPS = [
  { id: 'move', text: () => (touch ? 'Drag the left stick to walk around.' : 'Use W A S D to walk. Hold Shift to run.') },
  { id: 'look', text: () => (touch ? 'Drag on the right side of the screen to look around.' : 'Move the mouse to look around. Click the game first if the mouse does not turn the camera.') },
  { id: 'car', text: () => (touch ? 'Walk to the glowing car, then tap the ENTER CAR button.' : 'Walk to the glowing car and press E to get in.') },
  { id: 'drive', text: () => (touch ? 'Drive with the stick. Follow the yellow line on the road and the minimap until you reach the marker.' : 'Drive with W A S D. Follow the yellow line on the road and the minimap until you reach the marker.') },
  { id: 'build', text: () => (touch ? 'Stop near the marked door, tap EXIT CAR, walk to the door and tap TALK to go in.' : 'Stop near the marked door, press E to get out, walk to the door and press E to go in.') },
  { id: 'talk', text: () => (touch ? 'Walk next to ' + partnerName() + ' and tap TALK to start a chat.' : 'Walk next to ' + partnerName() + ' and press E to start a chat.') }
];
let on = false, i = 0, startT = 0, acc = 0, lx = 0, lz = 0, lyaw = 0, ready = false, doneFlash = 0, talked = false, prevInCar = false;

function render() {
  const st = STEPS[i]; $('#tcStep').textContent = 'TUTORIAL  ' + (i + 1) + ' / ' + STEPS.length; $('#tcTxt').textContent = st.text();
  $('#tcDots').innerHTML = STEPS.map((_, k) => '<i style="flex:1;height:5px;border-radius:3px;background:' + (k < i ? '#2f9e44' : k === i ? '#ffd400' : '#3a4560') + '"></i>').join('');
}
let dFar = null;
function startStep(k) { i = k; acc = 0; dFar = null; lx = P.x; lz = P.z; lyaw = Z.cam.yaw; talked = false; render(); if (beacon) beacon.visible = STEPS[i].id === 'car'; }
function finish(skipped) {
  on = false; card.style.display = 'none'; if (beacon) beacon.visible = false; lsSet(KEY, '1');
  if (!skipped) { Z.toast('Tutorial complete. Enjoy Zuri City!', 'good'); }
}
function start() { if (!Z.scene) return; if (!beacon) beacon = makeBeacon(); on = true; ready = true; startStep(0); }
$('#tcSkip').onclick = () => finish(true);

/* talking: wrap the partner chat so we notice it */
function hookChat() { const E = window.__extras22; if (!E || E.__tutHook) return; E.__tutHook = 1; const o = E.startLongChat; E.startLongChat = function () { talked = true; return o.apply(this, arguments); }; }

function targetCar() { const s = Z.starter; if (s && !s.taken) return s; let best = null, bd = 1e9; for (const c of [...Z.parked()]) { const d = hyp(c.x - P.x, c.z - P.z); if (d < bd) { bd = d; best = c; } } return best; }
function missionTarget() { try { const m = window.__zuri && window.__zuri.mission(); return m && m.target; } catch { return null; } }

const prev = Z.update;
Z.update = (dt) => {
  prev && prev(dt);
  try {
    if (S.mode === 'play' && !ready && !window.__zuriCont && !lsGet(KEY)) { startT += dt; if (startT > 2.5) start(); }
    if (!on) return;
    const play = S.mode === 'play'; card.style.display = play && !Z.frozen ? 'block' : 'none';
    if (doneFlash > 0) { doneFlash -= dt; }
    hookChat();
    const st = STEPS[i].id;
    if (beacon) { if (st === 'car') { const c = targetCar(); if (c) { beacon.position.set(c.x, Z.groundY(), c.z); beacon.visible = !S.inCar; const k = 1 + Math.sin(S.time * 4) * 0.08; beacon.scale.set(k, 1, k); } } else beacon.visible = false; }
    if (!play) return;
    const moved = hyp(P.x - lx, P.z - lz); lx = P.x; lz = P.z; if (moved < 8) acc += moved;
    const dyaw = Math.abs(((Z.cam.yaw - lyaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI); lyaw = Z.cam.yaw; if (dyaw < 1.2) acc += dyaw; // accumulates radians turned
    if (st === 'move') { if (!S.inCar && acc > 8) { startStep(1); acc = 0; } else if (S.inCar) startStep(2); }
    else if (st === 'look') { if (acc > 18 || (acc > 3 && S.inCar)) startStep(2); }
    else if (st === 'car') { if (S.inCar) startStep(3); }
    else if (st === 'drive') {
      if (!S.inCar) { $('#tcTxt').textContent = touch ? 'You left the car. Tap ENTER CAR to get back in.' : 'You left the car. Press E near it to get back in.'; } else if ($('#tcTxt').textContent.startsWith('You left')) render();
      const t = missionTarget(); if (S.inCar) { if (dFar == null) dFar = t ? hyp(P.x - t.x, P.z - t.z) : 0; if (dFar > 140 && t && hyp(P.x - t.x, P.z - t.z) < 28) startStep(4); else if (acc > (dFar > 140 ? 260 : 80)) startStep(4); }
      if (S.interior) startStep(4);
    }
    else if (st === 'build') { if (S.interior || S.mode === 'cut') startStep(5); }
    else if (st === 'talk') {
      if (S.interior) { card.style.display = 'none'; return; }
      const pr = Z.partner; if (!pr || !pr.g || !pr.g.visible || hyp(pr.x - P.x, pr.z - P.z) > 30) $('#tcTxt').textContent = 'Wait a moment for ' + partnerName() + ' to catch up, then walk next to them.'; else if ($('#tcTxt').textContent.startsWith('Wait a moment')) render();
      if (talked) { Z.frozen && 0; finish(false); }
    }
  } catch { /* keep playing */ }
};

window.__menuAdd = window.__menuAdd || [];
window.__menuAdd.push((el, draw, btn) => {
  const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Replay the tutorial'; b.style.cssText = btn + 'background:#2a3246';
  b.onclick = () => { try { localStorage.removeItem(KEY); } catch { /* none */ } const close = el.querySelector('#pr'); close && close.click(); setTimeout(start, 300); };
  el.appendChild(b);
});
window.__tutorial = { start, skip: () => finish(true), get active() { return on; }, get step() { return i; }, STEPS };
})();
