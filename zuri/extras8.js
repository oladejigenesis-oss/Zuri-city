// ZURI CITY extras 8: "UE5 look" for every human: skin with soft light scattering and warm rim light, glossy eyes, shiny hair, cloth sheen.
(() => {
'use strict';
if (window.ZURI_LITE) return;
const T = THREE, { S } = Z; let on = true; try { on = localStorage.getItem('zuri_ue5') !== '0'; } catch { /* none */ }
const kind = (m) => { const n = (m.name || '').toLowerCase(); if (/iris|eye|highlight|white|lash|brow/.test(n)) return /iris|eye(?!lash|brow)|highlight/.test(n) ? 'eye' : 'face'; if (/skin|face|body|mouth|nose|ear|hand|arm|leg/.test(n)) return 'skin'; if (/hair/.test(n)) return 'hair'; return 'cloth'; };
const RIM = { skin: [1.0, 0.55, 0.38, 0.34], hair: [0.7, 0.8, 1.0, 0.22], cloth: [0.8, 0.85, 1.0, 0.16], eye: [1, 1, 1, 0.1], face: [1, 1, 1, 0.05] };
function upgrade(g) {
  g.traverse((o) => { if (!o.isMesh) return; const arr = Array.isArray(o.material) ? o.material : [o.material]; for (const m of arr) {
    if (!m || !m.isMeshStandardMaterial || m.userData.ue5) continue; const k = kind(m); m.userData.ue5 = k; m.userData.orig = { r: m.roughness, e: m.envMapIntensity };
    m.userData.set = (v) => { const o2 = m.userData.orig; m.roughness = v ? ({ skin: 0.5, hair: 0.36, eye: 0.08, cloth: 0.78, face: 0.6 }[k]) : o2.r; m.userData.rimK.value = v ? 1 : 0; };
    m.userData.rimK = { value: 1 }; const c = RIM[k];
    m.onBeforeCompile = (sh) => { sh.uniforms.rimK = m.userData.rimK; sh.uniforms.rimC = { value: new T.Vector4(c[0], c[1], c[2], c[3]) };
      sh.fragmentShader = 'uniform float rimK;uniform vec4 rimC;\n' + sh.fragmentShader.replace('#include <tonemapping_fragment>', 'float ue5f = pow(1.0 - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0.0, 1.0), 2.6);\n gl_FragColor.rgb += rimC.rgb * ue5f * rimC.a * rimK;\n#include <tonemapping_fragment>'); };
    m.customProgramCacheKey = () => 'ue5' + k; m.userData.set(on); m.needsUpdate = true; } });
  g.userData.__ue5 = 1;
}
const prev = Z.update; let sweep = 0;
Z.update = (dt) => {
  prev && prev(dt); if (S.mode === 'start') return; sweep -= dt; if (sweep > 0) return; sweep = 0.6; let budget = 6;
  const all = [Z.pa, ...(Z.extra || []), ...(Z.getCops ? Z.getCops() : []), ...(Z.npcs ? Z.npcs() : [])]; for (const e of all) { if (!e || !e.g || e.g.userData.__ue5) continue; upgrade(e.g); if (--budget <= 0) break; }
};
function apply(v) { on = v; try { localStorage.setItem('zuri_ue5', v ? '1' : '0'); } catch { /* none */ } const all = [...(Z.npcs ? Z.npcs() : []), ...(Z.getCops ? Z.getCops() : []), ...(Z.extra || []), Z.pa]; for (const e of all) e && e.g && e.g.traverse((o) => { if (!o.isMesh) return; for (const m of (Array.isArray(o.material) ? o.material : [o.material])) m && m.userData && m.userData.set && m.userData.set(v); }); }
(Z.phoneTabs = Z.phoneTabs || []).push({ k: 'ue5', n: 'UE5 Look', render() { return '<small style="color:#9aa">Cinematic skin, eyes, hair and clothes for every person.</small><br><div class="row"><div><b>UE5 look</b><small>Soft skin glow, warm rim light, glossy eyes, shiny hair, cloth sheen. Switch off if your phone is slow.</small></div><button class="go ' + (on ? 'y' : '') + '" data-a="u5">' + (on ? 'On' : 'Off') + '</button></div><small style="color:#9aa">This is the Unreal Engine 5 style on the web, not the real engine.</small>'; }, on(a) { if (a === 'u5') { apply(!on); return true; } return false; } });
window.__extras8 = { upgrade, apply };
})();
