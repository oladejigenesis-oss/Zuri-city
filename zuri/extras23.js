// ZURI CITY extras 23: never get stuck (pushes you and your partner out of anything you are wedged inside),
// plus small, safe graphics upgrades on strong devices (sharper shadows, sharper textures).
(() => {
'use strict';
const { S, P } = Z; const hyp = Math.hypot;
const R = () => P.r || 0.4;
function freeSpot(e, r) { // nearest free point by growing rings
  for (let rad = 0.3; rad <= 6; rad += 0.3) for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, x = e.x + Math.cos(a) * rad, z = e.z + Math.sin(a) * rad; if (!Z.blocked(x, z, r)) return [x, z]; }
  return null;
}
let t = 0, tries = 0, last = [0, 0], still = 0, shown = 0;
const keysDown = () => { try { return Object.values(window.__zuri && window.__zuri.keys || {}).some(Boolean); } catch { return false; } };
const prev = Z.update;
Z.update = (dt) => {
  prev && prev(dt);
  try {
    if (S.mode !== 'play' || S.inCar || Z.frozen) return;
    t += dt; if (t < 0.25) return; t = 0;
    // 1) wedged inside a solid: step out
    if (Z.blocked(P.x, P.z, R() * 0.9)) { const f = freeSpot(P, R() * 0.9); if (f) { P.x = f[0]; P.z = f[1]; if (Date.now() - shown > 8000) { shown = Date.now(); Z.toast('Freed you from a tight spot.', 'good'); } } }
    // 2) the partner too
    const pr = Z.partner; if (pr && pr.g && pr.g.visible && Z.blocked(pr.x, pr.z, 0.35)) { const f = freeSpot(pr, 0.35); if (f) { pr.x = f[0]; pr.z = f[1]; pr.sync && pr.sync(); } }
  } catch { /* none */ }
};
// big red-flag guard: if some feature leaves the game frozen with nothing on screen for a long time, let the player go
let fz = 0;
setInterval(() => { try { if (S.mode === 'play' && Z.frozen) { const busyUI = ['#cutbar', '#fail', '#pass', '#fade.on'].some((s) => { const e = document.querySelector(s); return e && !e.hidden && (e.id === 'fade' || e.offsetParent !== null); }); fz = busyUI ? 0 : fz + 1; if (fz >= 90) { Z.frozen = false; fz = 0; Z.toast('Controls restored.', 'good'); } } else fz = 0; } catch { /* none */ } }, 1000);
// graphics: only on strong (non-phone) devices
try {
  if (!window.ZURI_LITE && !(navigator.maxTouchPoints > 1)) {
    const sc = Z.scene, rn = Z.renderer; const an = Math.min(16, rn.capabilities.getMaxAnisotropy ? rn.capabilities.getMaxAnisotropy() : 8);
    let n = 0; const seen = new WeakSet();
    setInterval(() => { try { sc.traverse((o) => { if (o.isDirectionalLight && o.castShadow && o.shadow.mapSize.x < 4096) { o.shadow.mapSize.set(4096, 4096); if (o.shadow.map) { o.shadow.map.dispose(); o.shadow.map = null; } o.shadow.bias = -0.0003; o.shadow.normalBias = 0.04; }
      const m = o.material; if (m && !Array.isArray(m) && m.map && !seen.has(m.map)) { seen.add(m.map); if (m.map.anisotropy < an) { m.map.anisotropy = an; m.map.needsUpdate = true; } } }); } catch { /* none */ } }, 4000);
  }
} catch { /* none */ }
window.__extras23 = { freeSpot };
})();
