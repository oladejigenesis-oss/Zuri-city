// ZURI CITY extras 24: phone controls (an ENTER CAR / EXIT CAR button instead of "E"), speech that really plays on iPhone,
// a calm, soft car engine sound, and an optional HD graphics switch on phones.
(() => {
'use strict';
const { S, P } = Z;
const touch = (navigator.maxTouchPoints || 0) > 0 && matchMedia('(pointer:coarse)').matches;

/* ---------- 1) action button for phones ---------- */
if (touch) {
  const st = document.createElement('style');
  st.textContent = '#bAct{position:fixed;z-index:14;right:calc(190px + env(safe-area-inset-right,0px));bottom:calc(140px + env(safe-area-inset-bottom,0px));min-width:96px;height:54px;padding:0 14px;border-radius:27px;border:2px solid #ffd400;background:#000c;color:#ffd400;font:800 14px system-ui;letter-spacing:.04em;display:none;touch-action:manipulation}';
  st.textContent += '.__hp{visibility:hidden!important}'; document.head.appendChild(st);
  const b = document.createElement('button'); b.id = 'bAct'; b.type = 'button'; document.body.appendChild(b);
  const act = (e) => { e.preventDefault(); e.stopPropagation(); try { Z.interact(); } catch { /* none */ } };
  b.addEventListener('touchstart', act, { passive: false }); b.addEventListener('click', act);
  const label = (t) => { t = t.replace(/^\s*(E|TAP)\s*/, '').trim(); if (/drive this car|get a car|take a car/i.test(t)) return 'ENTER CAR'; if (/get out|leave the car|exit car/i.test(t)) return 'EXIT CAR'; return t.length > 22 ? t.slice(0, 20) + '...' : t || 'USE'; };
  const scan = () => {
    let found = null;
    document.querySelectorAll('b').forEach((x) => { if (x.textContent === 'E' && x.parentElement && x.parentElement.id !== 'bAct') { x.textContent = 'TAP'; } if (x.textContent === 'TAP') { const p = x.parentElement; if (p && p.offsetParent !== null && p.id !== 'bAct') found = found || p; } });
    document.querySelectorAll('.__hp').forEach((x) => { if (x !== found) x.classList.remove('__hp'); }); if (found) { found.classList.add('__hp'); const L = label(found.textContent); if (b.textContent !== L) b.textContent = L; if (b.style.display !== 'block') b.style.display = 'block'; } else if (b.style.display !== 'none') b.style.display = 'none';
  };
  let sched = 0; new MutationObserver(() => { if (!sched) sched = setTimeout(() => { sched = 0; scan(); }, 120); }).observe(document.body, { subtree: true, childList: true, characterData: true });
  setInterval(scan, 400);
}

/* ---------- 2) speech that plays on iPhone ---------- */
try {
  if ('speechSynthesis' in window) {
    const ss = window.speechSynthesis, sp = ss.speak.bind(ss), cn = ss.cancel.bind(ss); let pend = [];
    ss.speak = (u) => { const id = setTimeout(() => { pend = pend.filter((x) => x !== id); try { ss.resume(); sp(u); } catch { /* none */ } }, 140); pend.push(id); };
    ss.cancel = () => { pend.forEach(clearTimeout); pend = []; cn(); };
    const unlock = () => { try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; sp(u); } catch { /* none */ } window.removeEventListener('touchend', unlock, true); window.removeEventListener('click', unlock, true); };
    window.addEventListener('touchend', unlock, true); window.addEventListener('click', unlock, true);
    setInterval(() => { try { if (ss.speaking && ss.paused) ss.resume(); } catch { /* none */ } }, 2000);
  }
} catch { /* none */ }

/* ---------- 3) calm engine ---------- */
let ac = null, g = null, o1 = null, o2 = null, lp = null, nz = null, ng = null;
function audio() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return true; }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return false;
  ac = new C(); g = ac.createGain(); g.gain.value = 0; lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260; lp.Q.value = 0.4;
  o1 = ac.createOscillator(); o1.type = 'sawtooth'; o2 = ac.createOscillator(); o2.type = 'triangle'; o1.connect(lp); o2.connect(lp); lp.connect(g); g.connect(ac.destination); o1.start(); o2.start();
  const n = ac.sampleRate, buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0); let last = 0; for (let i = 0; i < n; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
  nz = ac.createBufferSource(); nz.buffer = buf; nz.loop = true; ng = ac.createGain(); ng.gain.value = 0; nz.connect(ng); ng.connect(ac.destination); nz.start();
  return true;
}
const wake = () => { try { audio(); } catch { /* none */ } };
window.addEventListener('touchend', wake, true); window.addEventListener('click', wake, true); window.addEventListener('keydown', wake, true);
const prev = Z.update;
Z.update = (dt) => {
  prev && prev(dt);
  try {
    if (!ac) return; const c = S.inCar, t = ac.currentTime;
    if (c && S.mode === 'play') { const v = Math.min(1, Math.abs(c.v || 0) / 30); const f = 38 + v * 70; o1.frequency.setTargetAtTime(f, t, 0.15); o2.frequency.setTargetAtTime(f * 0.5, t, 0.15); lp.frequency.setTargetAtTime(220 + v * 380, t, 0.2); g.gain.setTargetAtTime(0.035 + v * 0.05, t, 0.2); ng.gain.setTargetAtTime(v * 0.05, t, 0.3); }
    else { g.gain.setTargetAtTime(0, t, 0.1); ng.gain.setTargetAtTime(0, t, 0.1); }
  } catch { /* none */ }
};

/* ---------- 4) HD switch for phones (people and cars like on a computer) ---------- */
try {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (ios) {
    const hd = !!window.ZURI_MID, sb = document.getElementById('startBtn');
    if (sb) { const bt = document.createElement('button'); bt.type = 'button'; bt.className = 'mini'; bt.style.cssText = 'display:block;width:100%;margin-top:10px'; bt.textContent = hd ? 'Graphics: Realistic people and cars ON (tap to go back to Light)' : 'Graphics: Light (tap to try realistic people and cars)'; bt.onclick = () => { try { localStorage.setItem('zuri_hd', hd ? '0' : '1'); } catch { /* none */ } location.hash = ''; location.reload(); }; sb.parentNode.insertBefore(bt, sb); const n = document.createElement('p'); n.className = 'small'; n.textContent = 'Realistic mode uses more memory. If your phone crashes, the game switches itself back to Light the next time you open it.'; sb.parentNode.insertBefore(n, sb); }
  }
} catch { /* none */ }
if (window.ZURI_CRASHED) setTimeout(() => Z.toast('The realistic mode crashed your phone, so I switched back to Light.', 'warn'), 3000);
window.__extras24 = { audio };
})();
