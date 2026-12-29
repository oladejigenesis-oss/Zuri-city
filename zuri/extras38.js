// ZURI CITY extras 38: car animation (graphics only).
// Near cars get real wheels that spin with speed and steer, brake lights that light up when braking or stopped,
// and the smoother body without baked-in wheels. Far cars keep the cheap one-piece body.
(() => {
'use strict';
const { S, P, hyp, clamp } = Z;
const LITE = !!window.ZURI_LITE;
const R_NEAR = LITE ? 30 : 48;
let tailOn = null, tailOff = null, t = 0;
function all() { const a = [...(Z.traffic ? Z.traffic() : []), ...(Z.parked ? Z.parked() : [])]; if (S.inCar && !a.includes(S.inCar)) a.push(S.inCar); if (Z.starter && !a.includes(Z.starter)) a.push(Z.starter); return a; }
function mats(c) { // the two shared tail-light materials are stored on the first car we see
  if (tailOn) return; const d = c.m.userData.car; if (!d) return; tailOn = new THREE.MeshBasicMaterial({ vertexColors: true }); tailOn.color.setScalar(2.6); tailOff = d.tail.material;
}
Z.update = ((prev) => (dt) => {
  prev && prev(dt);
  t -= dt; const frame = t <= 0; if (frame) t = 0.12;
  for (const c of all()) {
    const m = c && c.m, d = m && m.userData && m.userData.car; if (!d) continue; mats(c);
    const dist = hyp(c.x - P.x, c.z - P.z), real = !!m.userData.real;
    if (frame || dist < R_NEAR) {
      const own = c === S.inCar || c === Z.starter || c.owned || c.mine; // the player's own cars always keep wheels and the smooth body
      const near = (own || dist < (d.nearOn ? R_NEAR + 6 : R_NEAR)) && !real && m.visible !== false;
      if (near !== d.nearOn) { d.nearOn = near; d.wg.visible = near; d.body.geometry = near ? d.near : d.far; }
      if (real) d.wg.visible = false;
    }
    if (!d.nearOn) continue;
    // speed along the car's own direction
    const v = c.v || 0, yaw = c.yaw || 0, dy = ((yaw - (d.py == null ? yaw : d.py) + Math.PI * 3) % (Math.PI * 2)) - Math.PI; d.py = yaw;
    const rate = dt > 0 ? dy / dt : 0, steer = clamp(Math.atan((2.6 * rate) / Math.max(Math.abs(v), 2.5)) * Math.sign(v || 1), -0.5, 0.5);
    d.sa = (d.sa || 0) + (steer - (d.sa || 0)) * Math.min(1, dt * 10); d.ang = (d.ang || 0) - (v * dt) / d.wr;
    for (const w of d.wheels) { w.spin.rotation.z = d.ang; if (w.front) w.steer.rotation.y = d.sa; }
    // brake lights: braking hard, stopped, or reversing
    const braking = (d.pv != null && Math.abs(v) < Math.abs(d.pv) - 0.15) || (Math.abs(v) < 0.4 && c !== undefined && !(c.kind === 'parked'));
    d.pv = v; const want = braking ? tailOn : tailOff; if (tailOn && d.tail.material !== want) d.tail.material = want;
  }
})(Z.update);
window.__extras38 = { R_NEAR };
})();
