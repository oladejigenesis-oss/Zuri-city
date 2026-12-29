// ZURI CITY extras 46: the extra things that only the Ultra graphics level (laptops and desktops) switches on.
// (Resolution, shadows, wet-road reflections, car glass/paint and the ten lamp lights are in extras29, extras9 and city.js.)
// Here: the sea reflects the sky and sun, every texture is sharpened with the best filtering the graphics card has,
// and the fog and sunset colours are pushed stronger. Everything here switches itself off again when the level is not Ultra.
(() => {
'use strict';
const T = THREE, { S } = Z;
const ultra = () => !!(window.ZURI_DESKTOP && window.__zuriQ && window.__zuriQ.level === 3);

/* ---------- the sea: reflects the sky and sun ---------- */
let sea = null, seaSave = null, seaT = 0, aniT = 0;
function findSea() { if (sea || !Z.scene) return; Z.scene.traverse((o) => { if (!sea && o.isMesh && o.geometry && o.geometry.parameters && o.geometry.parameters.width === 1800 && o.geometry.parameters.height === 700) sea = o; }); }
function seaTick() {
  const now = performance.now(); if (now < seaT) return; seaT = now + 1000; findSea(); if (!sea) return; const m = sea.material, on = ultra();
  if (on) {
    if (!seaSave) seaSave = { env: m.envMap, ei: m.envMapIntensity, r: m.roughness, mt: m.metalness };
    const env = window.__extras9env && window.__extras9env(); if (env && env.texture && m.envMap !== env.texture) { m.envMap = env.texture; m.needsUpdate = true; }
    m.envMapIntensity = 1.9; m.roughness = 0.05; m.metalness = 0.55;
  } else if (seaSave) { m.envMap = seaSave.env; m.envMapIntensity = seaSave.ei; m.roughness = seaSave.r; m.metalness = seaSave.mt; m.needsUpdate = true; seaSave = null; }
}

/* ---------- sharp textures ---------- */
const seen = new WeakSet(), SLOTS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap', 'alphaMap'];
function aniTick() {
  const now = performance.now(); if (now < aniT) return; aniT = now + 3000; if (!ultra() || !Z.scene || !Z.renderer) return;
  const an = Z.renderer.capabilities.getMaxAnisotropy ? Z.renderer.capabilities.getMaxAnisotropy() : 8; if (an <= 1) return;
  Z.scene.traverse((o) => { const ms = o.material; if (!ms) return; for (const m of [].concat(ms)) { if (!m) continue; for (const k of SLOTS) { const t = m[k]; if (t && !seen.has(t)) { seen.add(t); if (t.anisotropy < an) { t.anisotropy = an; t.needsUpdate = true; } } } } });
}

/* ---------- stronger fog and sunset ---------- */
let skyU = null;
function findSky() { if (skyU || !Z.scene) return; Z.scene.traverse((o) => { if (!skyU && o.material && o.material.uniforms && o.material.uniforms.turbidity && o.material.uniforms.rayleigh) skyU = o.material.uniforms; }); }
const warm = new T.Color(1.0, 0.5, 0.26);
// set obj[key] = base * mul + add on top of whatever the weather set this frame; if nobody reset the value since our last write
// (so it still holds our own number), undo our last change first, so the boost never piles up from frame to frame
const lastW = new Map();
function boost(obj, key, mul, add) { const id = obj, rec = lastW.get(id) || {}; let base = obj[key]; if (rec[key] && Math.abs(base - rec[key].w) < 1e-9) base = rec[key].b; const w = base * mul + add; (rec[key] = { b: base, w }); lastW.set(id, rec); obj[key] = w; }
function restore() { for (const [obj, rec] of lastW) for (const k of Object.keys(rec)) if (Math.abs(obj[k] - rec[k].w) < 1e-9) obj[k] = rec[k].b; lastW.clear(); }
function grade(hour) {
  if (!ultra()) { if (lastW.size) restore(); return; } if (!Z.scene || !Z.scene.fog) return; const f = Z.scene.fog, el = Math.sin(((hour - 6) / 12) * Math.PI);
  const nightF = T.MathUtils.clamp(-el * 5 + 0.15, 0, 1), duskF = T.MathUtils.clamp(1 - Math.abs(el) * 4.5, 0, 1);
  // deeper orange haze at sunrise and sunset, a little more haze all day (not in rooms, where the fog is switched off)
  if (f.near < 5000) { f.color.lerp(warm, duskF * 0.5); boost(f, 'near', 0.85, 0); boost(f, 'far', 0.9 - 0.2 * duskF - 0.08 * nightF, 0); }
  findSky(); if (skyU) { boost(skyU.turbidity, 'value', 1, 6 * duskF); boost(skyU.mieCoefficient, 'value', 1, 0.012 * duskF); boost(skyU.rayleigh, 'value', 1, 0.6 * duskF); }
  const sun = Z.fx && Z.fx.sun; if (sun) { sun.color.g *= 1 - 0.2 * duskF; sun.color.b *= 1 - 0.38 * duskF; }
}
// the picture is graded inside fx.update, so adjust right after it (same frame)
let hooked = false;
function hook() { if (hooked || !Z.fx || !Z.fx.update) return; hooked = true; const u = Z.fx.update; Z.fx.update = function (hour) { const r = u.apply(this, arguments); try { if (!S.interior) grade(hour); } catch { /* none */ } return r; }; }

const prev = Z.update;
Z.update = (dt) => { prev && prev(dt); hook(); try { seaTick(); aniTick(); } catch (e) { window.__e46 = String((e && e.stack) || e); } };
window.__extras46 = { ultra, grade };
})();
