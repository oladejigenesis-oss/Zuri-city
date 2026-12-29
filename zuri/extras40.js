// ZURI CITY extras 40: picks a graphics level for this device by itself, without overriding a choice the player made.
// The first seconds of play are timed. A slow device gets Low, a middling one Medium, a fast one keeps its default (High).
// Phones never start higher than Medium and can never get Ultra. On a laptop or desktop with a real graphics card that
// still runs at full speed on High, the game tries Ultra for a few seconds and goes back to High if it is not smooth.
(() => {
'use strict';
const Q = window.__zuriQ; if (!Q) return;
const { S } = Z, NAMES = ['Low', 'Medium', 'High', 'Ultra'];
const ls = (k) => { try { return localStorage.getItem(k); } catch { return null; } }, lset = (k, v) => { try { localStorage.setItem(k, v); } catch { /* none */ } };
const soft = () => { try { const gl = Z.renderer.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info'); return /swiftshader|llvmpipe|software|basic render|microsoft basic/i.test(e ? String(gl.getParameter(e.UNMASKED_RENDERER_WEBGL)) : ''); } catch { return false; } };
const say = (q, why) => { try { Z.toast('Graphics set to ' + NAMES[q] + (why || ' for this device') + '. You can change it in the pause menu.', 'good'); } catch { /* none */ } };
// average frame rate over `sec` seconds of real play, after skipping the first `skip` seconds
function measure(sec, skip, cb) {
  let warm = 0, acc = 0, frames = 0, last = performance.now();
  (function loop() {
    const now = performance.now(), d = (now - last) / 1000; last = now;
    if (Q.cfg.man) return;
    if (S.mode === 'play' && !document.hidden && d < 1) { warm += d; if (warm > skip) { acc += d; frames++; } if (acc > sec) return cb(frames / acc); }
    else if (S.mode !== 'play') { warm = 0; acc = 0; frames = 0; }
    requestAnimationFrame(loop);
  })();
}
// laptops and desktops only: try Ultra, keep it only if it stays smooth
function tryUltra(fps) {
  if (!window.ZURI_DESKTOP || soft() || Q.cfg.q !== 2 || fps < 52) { lset('zuri_qult', '1'); return; }
  Q.set(3, false); say(3, ' (your computer is fast enough)');
  measure(4, 2, (f2) => { lset('zuri_qult', '1'); if (Q.cfg.man || Q.cfg.q !== 3) return; if (f2 < 30) { Q.set(2, false); say(2, ' (Ultra was not smooth enough)'); } });
}
Q.tryUltra = tryUltra; // exposed so the automatic tests can call it
function decide(fps) {
  let q = Q.cfg.q;
  if (fps < 18) q = 0; else if (fps < 34) q = Math.min(q, 1); else if (window.ZURI_LITE) q = Math.min(Math.max(q, 1), window.ZURI_MID ? 2 : 1);
  if (q !== Q.cfg.q) { Q.set(q, false); say(q); }
  lset('zuri_qdone', '1'); tryUltra(fps);
}
// the "Auto" button in Settings: forget a manual choice, start from this device's normal level, time it again, and pick
Q.auto = () => {
  delete Q.cfg.man; Q.set(window.ZURI_LITE ? 1 : 2, false);
  try { Z.toast('Auto: checking your device for a few seconds...', 'good'); } catch { /* none */ }
  measure(5, 3, decide);
};
if (!Q.cfg.man) {
  const done = ls('zuri_qdone') === '1', ultDone = ls('zuri_qult') === '1';
  if (!done) {
    measure(5, 3, (fps) => {
      let q = Q.cfg.q;
      if (fps < 18) q = 0; else if (fps < 34) q = Math.min(q, 1); else if (window.ZURI_LITE) q = Math.min(Math.max(q, 1), window.ZURI_MID ? 2 : 1);
      if (q !== Q.cfg.q) { Q.set(q, false); say(q); }
      lset('zuri_qdone', '1'); if (!ultDone) tryUltra(fps); else lset('zuri_qult', '1');
    });
  } else if (!ultDone && window.ZURI_DESKTOP && Q.cfg.q === 2) {
    measure(5, 3, tryUltra); // a desktop player who already has a saved game gets the Ultra check once
  } else lset('zuri_qult', '1');
}
})();
