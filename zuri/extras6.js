// ZURI CITY extras 6: "4D mode". 3D plus things you feel: phone vibration, camera shake, wind and speed lines, rain on the lens, tilt-to-look depth, bass pulses.
(() => {
'use strict';
const $ = (s) => document.querySelector(s), { S, P, hyp, clamp } = Z;
const DEF = { haptic: 1, shake: 1, wind: 1, rain: 1, tilt: 0, pulse: 1 };
let opt = { ...DEF }; try { Object.assign(opt, JSON.parse(localStorage.getItem('zuri_4d') || '{}')); } catch { /* none */ }
const saveOpt = () => { try { localStorage.setItem('zuri_4d', JSON.stringify(opt)); } catch { /* none */ } };
const buzz = (p) => { if (!opt.haptic) return; try { navigator.vibrate && navigator.vibrate(p); } catch { /* none */ } };
const css = document.createElement('style');
css.textContent = `#fx4{position:fixed;inset:0;z-index:9;pointer-events:none;width:100%;height:100%}
#pulse{position:fixed;inset:0;z-index:9;pointer-events:none;opacity:0;background:radial-gradient(ellipse,#0000 45%,#ff3b3b88);transition:opacity .25s}
#view canvas{will-change:transform;transform-origin:50% 50%}`;
document.head.appendChild(css);
const cv = document.createElement('canvas'); cv.id = 'fx4'; document.body.appendChild(cv); const g = cv.getContext('2d');
const pulse = document.createElement('div'); pulse.id = 'pulse'; document.body.appendChild(pulse);
const fit = () => { cv.width = innerWidth; cv.height = innerHeight; }; fit(); addEventListener('resize', fit);

/* shake, tilt and pulses */
let shake = 0, tiltX = 0, tiltY = 0, pulseT = 0;
const hit = (a, vib, col) => { shake = Math.max(shake, a); if (vib) buzz(vib); if (opt.pulse) { pulse.style.background = `radial-gradient(ellipse,#0000 45%,${col || '#ff3b3b88'})`; pulse.style.opacity = 1; pulseT = 0.18; } };
const pl = Z.onLoud; Z.onLoud = (k) => { pl && pl(k); if (k === 'shot') hit(0.35, 25, '#ffb43b66'); else if (k === 'crash') hit(1, [60, 30, 90]); else if (k === 'boom') hit(1.2, [90, 40, 120]); };
const ph = Z.onHurt; Z.onHurt = (d) => { ph && ph(d); hit(clamp((d || 5) / 25, 0.3, 1.2), [40, 20, 40]); };
let lastStars = 0, lastCar = false, stepT = 0;
function tiltOn() { const on = (e) => { if (e.gamma == null) return; tiltX = clamp(e.gamma / 45, -1, 1); tiltY = clamp((e.beta - 55) / 45, -1, 1); }; const go = () => addEventListener('deviceorientation', on); try { if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) DeviceOrientationEvent.requestPermission().then((r) => r === 'granted' && go()).catch(() => {}); else go(); } catch { /* none */ } }
if (opt.tilt) tiltOn();

/* wind lines and lens rain */
const lines = Array.from({ length: 46 }, () => ({ a: Math.random() * 6.283, r: Math.random(), s: 0.5 + Math.random() }));
const drops = []; let px = 0, pz = 0, spd = 0, rainK = 0;
function draw(dt) {
  g.clearRect(0, 0, cv.width, cv.height); const w = cv.width, h = cv.height, cx = w / 2, cy = h * 0.46, R = Math.hypot(w, h) / 2;
  if (opt.wind && spd > 6) { const k = clamp((spd - 6) / 22, 0, 1); g.strokeStyle = `rgba(255,255,255,${0.1 + k * 0.28})`; g.lineWidth = 1.2;
    for (const l of lines) { l.r += dt * (0.6 + k * 2.4) * l.s; if (l.r > 1) { l.r = 0.32; l.a = Math.random() * 6.283; } const r0 = R * (0.3 + l.r * 0.75), r1 = r0 + R * (0.04 + k * 0.22) * l.r; g.beginPath(); g.moveTo(cx + Math.cos(l.a) * r0, cy + Math.sin(l.a) * r0 * 0.8); g.lineTo(cx + Math.cos(l.a) * r1, cy + Math.sin(l.a) * r1 * 0.8); g.stroke(); } }
  if (opt.rain && rainK > 0.15) { if (Math.random() < rainK * dt * 14 && drops.length < 40) drops.push({ x: Math.random() * w, y: Math.random() * h * 0.8, r: 2 + Math.random() * 4, v: 0, life: 4 + Math.random() * 4 });
    for (let i = drops.length - 1; i >= 0; i--) { const d = drops[i]; d.life -= dt; if (d.life < 0.8 && d.v === 0) d.v = 30; d.y += d.v * dt; d.v *= 1 + dt; if (d.life <= 0 || d.y > h) { drops.splice(i, 1); continue; } const a = clamp(d.life, 0, 1) * 0.5; const gr = g.createRadialGradient(d.x - d.r * 0.3, d.y - d.r * 0.3, 0, d.x, d.y, d.r * 1.4); gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(150,190,230,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(d.x, d.y, d.r, d.r * 1.35, 0, 0, 6.283); g.fill(); } } else drops.length = 0;
}

const prev = Z.update;
Z.update = (dt) => {
  prev && prev(dt); const view = $('#view canvas'); if (!view) return;
  if (S.mode !== 'play') { view.style.transform = ''; g.clearRect(0, 0, cv.width, cv.height); return; }
  spd = dt > 0 ? hyp(P.x - px, P.z - pz) / dt : 0; if (spd > 60) spd = 0; px = P.x; pz = P.z; try { rainK = S.interior ? 0 : window.__extras.rainTarget(); } catch { rainK = 0; }
  // continuous feel: engine kick on ignition, wanted-level pulse, footsteps on foot
  if (S.inCar && !lastCar) buzz([40, 30, 40, 30, 90]); lastCar = S.inCar; if ((S.wanted || 0) > lastStars) buzz([80, 40, 80]); lastStars = S.wanted || 0;
  if (!S.inCar && spd > 2.2) { stepT -= dt; if (stepT <= 0) { stepT = spd > 5 ? 0.3 : 0.46; buzz(6); } }
  if (S.inCar && spd > 14) { shake = Math.max(shake, 0.05 + (spd - 14) / 120); } shake = Math.max(0, shake - dt * 2.2);
  const t = performance.now() / 1000, a = opt.shake ? shake : 0, rx = (Math.sin(t * 61) + Math.sin(t * 37)) * 4 * a, ry = (Math.cos(t * 53) + Math.sin(t * 29)) * 4 * a, rr = Math.sin(t * 47) * 0.6 * a;
  const tx = opt.tilt ? -tiltX * 14 : 0, ty = opt.tilt ? -tiltY * 10 : 0, sc = 1 + (opt.tilt ? 0.04 : 0) + a * 0.01 + 0.012;
  view.style.transform = `translate(${rx + tx}px,${ry + ty}px) rotate(${rr}deg) scale(${sc})`;
  if (pulseT > 0) { pulseT -= dt; if (pulseT <= 0) pulse.style.opacity = 0; }
  draw(dt);
};

/* phone tab */
(Z.phoneTabs = Z.phoneTabs || []).push({ k: 'fx4d', n: '4D', render() {
  const row = (k, n, d) => `<div class="row"><div><b>${n}</b><small>${d}</small></div><button class="go ${opt[k] ? 'y' : ''}" data-a="t4" data-n="${k}">${opt[k] ? 'On' : 'Off'}</button></div>`;
  return '<small style="color:#9aa">4D means 3D plus things you feel, like a 4D cinema.</small><br>' + row('haptic', 'Phone vibration', 'Buzz on engine start, shots, crashes, hits and footsteps (Android phones)') + row('shake', 'Camera shake', 'Shakes on impacts, shots and fast driving') + row('wind', 'Wind and speed lines', 'Air streaks past you when you drive or fall fast') + row('rain', 'Rain on the lens', 'Drops run down the screen when it rains') + row('pulse', 'Impact flash', 'Edge of the screen flashes on a hit') + row('tilt', 'Tilt to look', 'Tilt your phone to shift the view for depth') + '<br><button class="go y" data-a="t4test">Test the feeling</button>'; },
  on(a, b) { if (a === 't4') { const k = b.dataset.n; opt[k] = opt[k] ? 0 : 1; saveOpt(); if (k === 'tilt' && opt.tilt) tiltOn(); if (k === 'haptic' && opt.haptic) buzz(40); return true; } if (a === 't4test') { hit(1, [60, 30, 90]); return true; } return false; } });
window.__extras6 = { opt, hit, buzz };
})();
