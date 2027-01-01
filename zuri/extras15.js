// ZURI CITY extras 15: the state of six cities. Look of each city, the Travel tab, driving out of town, and keeping your progress when the next city loads.
(() => {
'use strict';
const T = THREE, { S, P, hyp } = Z; const C = window.ZURI_CITY, ALL = window.ZURI_CITIES || [];
if (!C) return;
let tinted = false, edgeT = 0, started = false;
function look() {
  if (tinted || !Z.city) return; tinted = true; const [r, g, b] = C.tint, tint = new T.Color(r, g, b);
  Z.city.root.traverse((o) => { if (!o.isMesh) return; [].concat(o.material).forEach((m) => { if (!m || !m.color || m.userData.__tinted) return; m.userData.__tinted = true; if (m.emissive && m.emissive.getHex() !== 0 && m.emissiveIntensity > 0.3) return; if (m.isMeshBasicMaterial) return; m.color.multiply(tint); }); });
  if (C.ground != null) Z.city.root.traverse((o) => { if (o.isMesh && o.geometry && o.geometry.parameters && o.geometry.parameters.width === 1800) { const m = o.material; m.map = null; m.color.setHex(C.ground); m.needsUpdate = true; } });
}
const save = () => { try { localStorage.setItem('zuri_trip', JSON.stringify({ money: S.money, ammo: S.ammo, reserve: S.reserve, lead: S.name, car: !!S.inCar, t: Date.now() })); } catch { /* none */ } };
function go(id, byCar) { try { localStorage.setItem('zuri_city', id); } catch { /* none */ } save(); try { const t = JSON.parse(localStorage.getItem('zuri_trip') || '{}'); t.byCar = !!byCar; localStorage.setItem('zuri_trip', JSON.stringify(t)); } catch { /* none */ } Z.toast('Travelling to ' + ALL.find((c) => c.id === id).name + '...', 'good'); setTimeout(() => location.reload(), 900); }
Z.travel = go;
/* ---------- Travel tab */
(Z.phoneTabs = Z.phoneTabs || []).push({ k: 'travel', n: 'Travel', render() {
  return '<small style="color:#9aa">The state has six cities. Only one is loaded at a time. Your money and weapons come with you. You can also drive out of town: keep going to the east or west edge.</small><br>'
    + ALL.map((c) => '<div class="row"><div><b>' + c.name + (c.id === C.id ? ' (you are here)' : '') + '</b><small>' + c.blurb + '</small></div>' + (c.id === C.id ? '' : '<button class="go y" data-a="tv" data-n="' + c.id + '">Go</button>') + '</div>').join('');
}, on(a, b) { if (a === 'tv') { go(b.dataset.n, false); return true; } return false; } });
/* ---------- auto start after a trip */
let trip = null; try { const t = JSON.parse(localStorage.getItem('zuri_trip') || 'null'); if (t && Date.now() - t.t < 60000) trip = t; localStorage.removeItem('zuri_trip'); } catch { /* none */ }
if (trip) {
  window.__zuriTrip = true;
  const mute = Z.say; Z.say = function (v, t, a, n) { if (v === 'friend' && !started) return; return mute.apply(this, arguments); };
  const iv = setInterval(() => {
    const sb = document.querySelector('#startBtn'), st = document.querySelector('#start');
    if (S.mode === 'start' && sb && st && !st.hidden && Z.city) { clearInterval(iv); sb.click(); const iv2 = setInterval(() => { const g = document.querySelector('#tutGo'); if (S.mode === 'tut' && g) { clearInterval(iv2); g.click(); } }, 300); }
  }, 400);
}
/* ---------- update */
const prev = Z.update; let arrived = false;
Z.update = (dt) => {
  prev && prev(dt); if (!Z.city) return; look();
  if (S.mode === 'play' && !arrived) {
    arrived = true; started = true; S.hour = C.hour; Z.toast('Welcome to ' + C.name, 'good');
    if (trip) { S.money = trip.money; S.ammo = trip.ammo; S.reserve = trip.reserve; if (Z.becomeLead && (trip.lead === 'Jason' || trip.lead === 'Lucia')) setTimeout(() => Z.becomeLead(trip.lead), 600);
      if (trip.byCar && Z.starter) { const c = Z.starter, B = Z.city.BOUNDS, rz = Z.city.ROADS_Z[4]; setTimeout(() => { c.x = B.x0 + 14; c.z = rz; c.yaw = Math.PI / 2; Z.setCar(c); P.x = c.x + 2; P.z = c.z; Z.enterCar(c); c.v = 12; }, 900); } }
  }
  if (S.mode !== 'play' || S.interior) return;
  const c = S.inCar; if (c) { const B = Z.city.BOUNDS, i = ALL.findIndex((x) => x.id === C.id); let dir = 0; if (c.x > B.x1 - 8) dir = 1; else if (c.x < B.x0 + 8) dir = -1;
    if (dir && c.v * dir > 1) { edgeT += dt; const nx = ALL[(i + dir + ALL.length) % ALL.length]; if (edgeT < 0.1) Z.toast('Highway to ' + nx.name + '...', 'good'); if (edgeT > 2) { edgeT = -99; go(nx.id, true); } } else if (edgeT > -50) edgeT = 0; }
};
window.__extras15 = { go, C };
})();
