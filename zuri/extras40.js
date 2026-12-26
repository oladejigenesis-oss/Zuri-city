// ZURI CITY extras 40: picks a graphics level for this device by itself (once), without overriding a choice the player made.
// The first seconds of play are timed. A slow device gets Low, a middling one Medium, a fast one keeps its default. Phones never start higher than Medium.
(() => {
'use strict';
const Q = window.__zuriQ; if (!Q) return;
const { S } = Z;
let done = false; try { done = localStorage.getItem('zuri_qdone') === '1'; } catch { /* none */ }
if (done || Q.cfg.man) return;
let acc = 0, frames = 0, warm = 0, last = performance.now();
(function loop() {
  const now = performance.now(), d = (now - last) / 1000; last = now;
  if (S.mode === 'play' && !document.hidden && d < 1) {
    warm += d; if (warm > 3) { acc += d; frames++; }
    if (acc > 5) {
      const fps = frames / acc; let q = Q.cfg.q;
      if (fps < 18) q = 0; else if (fps < 34) q = Math.min(q, 1); else if (window.ZURI_LITE) q = Math.min(Math.max(q, 1), window.ZURI_MID ? 2 : 1);
      if (q !== Q.cfg.q) { Q.set(q, false); try { Z.toast('Graphics set to ' + ['Low', 'Medium', 'High'][q] + ' for this device. You can change it in the pause menu.', 'good'); } catch { /* none */ } }
      try { localStorage.setItem('zuri_qdone', '1'); } catch { /* none */ }
      return;
    }
  } else if (S.mode !== 'play') { warm = 0; acc = 0; frames = 0; }
  requestAnimationFrame(loop);
})();
})();
