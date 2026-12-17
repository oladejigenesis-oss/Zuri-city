// ZURI CITY extras 7: 4D humans. People feel the world: they turn to look at you, dance when music plays, breathe, flinch at shots and hurry in the rain.
(() => {
'use strict';
const { S, P, hyp, clamp, angDiff } = Z; let on = true; try { on = localStorage.getItem('zuri_4dh') !== '0'; } catch { /* none */ }
const musicOn = () => { try { if (Z.ytOn && Z.ytOn()) return true; if (Z.music && !Z.music.audio.paused) return true; const r = document.querySelector('#radio.on'); return !!(S.inCar && r && !/Radio off/i.test(r.textContent)); } catch { return false; } };
let flinch = 0, t0 = 0, beat = 0;
const pl = Z.onLoud; Z.onLoud = (k) => { pl && pl(k); flinch = k === 'crash' ? 1 : 0.8; };
const prev = Z.update;
Z.update = (dt) => {
  prev && prev(dt); if (!on || S.mode !== 'play' || !Z.npcs) return; t0 += dt; flinch = Math.max(0, flinch - dt * 2.5);
  const music = musicOn(), bpm = 100, ph = t0 * (bpm / 60) * Math.PI * 2 / 2; let rain = 0; try { rain = window.__extras.rainTarget(); } catch { /* none */ }
  for (const n of Z.npcs()) {
    const g = n.g; if (!n.vis || !g.visible || n.fall > 0) { if (g.userData.__d) { g.rotation.z = 0; g.userData.__d = 0; } continue; }
    const d = hyp(n.x - P.x, n.z - P.z), u = n.u; if (d > 30) { if (g.userData.__d) { g.rotation.z = 0; g.userData.__d = 0; } if (u.head) u.head.rotation.y = 0; continue; }
    // turn the head toward the player
    if (u.head && d < 9 && !S.interior) { const a = angDiff(n.yaw, Math.atan2(P.x - n.x, P.z - n.z)); const want = Math.abs(a) < 1.9 ? clamp(a, -0.9, 0.9) : 0; u.head.rotation.y += (want - u.head.rotation.y) * Math.min(1, dt * 5); } else if (u.head) u.head.rotation.y *= 0.9;
    // dance to the music when standing near it
    const idle = n.wait > 0 || (n.spd || 0) < 0.3, dance = music && d < 14 && idle && n.panic <= 0;
    if (dance) { const k = n.phase || 0; const s = Math.sin(ph + k * 3); g.position.y = n.y + Math.abs(s) * 0.07; g.rotation.z = s * 0.07; g.userData.__d = 1; if (u.armed === false && u.pose === 'stand' && Math.random() < dt * 0.4 && n.sayCd === 0 && d < 8) { n.sayCd = 12; Z.say && Z.say(n.female ? 'npcf' : 'npcm', Z.pick(['This song na fire!', 'Turn it up, my guy!', 'Ah! Na this one I like!']), n); } }
    else if (g.userData.__d) { g.rotation.z = 0; g.userData.__d = 0; }
    // flinch from gunshots and crashes
    if (flinch > 0 && d < 22) { g.rotation.x = -flinch * 0.12; } else if (g.rotation.x) g.rotation.x = 0;
    // hurry in the rain
    if (rain > 0.5 && !S.interior && n.speed < 2.3) n.speed = Math.min(2.4, n.speed * 1.0 + dt * 0.3);
  }
};
(Z.phoneTabs = Z.phoneTabs || []).push({ k: 'h4d', n: '4D People', render() { return '<small style="color:#9aa">People feel the world around them.</small><br><div class="row"><div><b>4D people</b><small>They turn to look at you, dance when music plays, flinch at gunshots and crashes, and hurry in the rain.</small></div><button class="go ' + (on ? 'y' : '') + '" data-a="h4">' + (on ? 'On' : 'Off') + '</button></div>'; }, on(a) { if (a === 'h4') { on = !on; try { localStorage.setItem('zuri_4dh', on ? '1' : '0'); } catch { /* none */ } return true; } return false; } });
window.__extras7 = { musicOn };
})();
