// ZURI CITY extras 17: stealing a car brings the police; shooting with F also works for touch; and a darker, lamp-lit night.
(() => {
'use strict';
const T = THREE, { S, P } = Z;
const seen = new WeakSet(); const oe = Z.enterCar;
Z.enterCar = (c) => { const first = c && !seen.has(c) && c !== Z.starter; if (c) seen.add(c); oe(c);
  if (first && S.inCar === c) { const seenBy = !Z.witness || Z.witness(window.__extras13 && window.__extras13.st && false ? 30 : (S.name === 'Lucia' ? 18 : 30)); if (!seenBy) { Z.toast('Nobody saw you take the car.', 'good'); return; } Z.carjackVictim && Z.carjackVictim(c); const wasTraffic = !c.parked && !c.__owned; const lvl = c.__stolenLvl || (wasTraffic ? 2 : 1); if (S.wanted < lvl) { S.wanted = lvl; S.wantedT = 40; Z.onWanted && Z.onWanted(); } Z.toast(wasTraffic ? 'You stole a moving car! The police are after you!' : 'Stolen car! Police are on the way!', 'warn'); Z.onLoud && Z.onLoud('crash'); P.noise = 100; } };
let lastAmmo = null, lastW = null;
function assist() { // forgiving aim: a shot hits whoever is near the crosshair line
  const cam = Z.camera; if (!cam) return; const d = new T.Vector3(); cam.getWorldDirection(d); const dl = Math.hypot(d.x, d.z) || 1; let best = null, bd = 1e9;
  for (const n of [...Z.npcs(), ...(Z.getCops ? Z.getCops() : [])]) { if (!n.g.visible || n.fall > 0) continue; const vx = n.x - P.x, vz = n.z - P.z, t = Math.hypot(vx, vz); if (t < 1.5 || t > 32) continue; const cs = (vx * d.x + vz * d.z) / (t * dl); if (cs < (S.name === 'Jason' ? 0.975 : 0.985)) continue; if (t < bd) { bd = t; best = n; } }
  if (best) { best.fall = 3; Z.profile && Z.profile.bump(best.kind === 'npc' ? 3 : 0, 0); if (best.kind === 'npc' && S.wanted < 2 && (!Z.witness || Z.witness(30))) { S.wanted = 2; S.wantedT = 30; Z.onWanted && Z.onWanted(); } if (best.u) best.u.flinch = 1; }
}
let lit = false;
const prev = Z.update;
Z.update = (dt) => {
  prev && prev(dt); if (S.mode !== 'play' || S.interior) return;
  if (lastAmmo !== null && S.weapon === lastW && S.ammo < lastAmmo && !S.inCar) assist(); lastAmmo = S.ammo; lastW = S.weapon;
  const h = S.hour, night = h > 20 || h < 5.5 ? 1 : (h > 19 ? h - 19 : (h < 6.5 ? 6.5 - h : 0));
  if (Z.scene && Z.scene.fog && night > 0) { Z.scene.fog.color.multiplyScalar(1 - 0.35 * Math.min(1, night)); }
};
window.__extras17 = {};
})();
