// ZURI CITY extras 9: "photoreal lighting" on the web. Ray-traced look without a ray tracer:
// live mirror reflections on wet roads (neon, street lamps, cars, sky), reflective car glass and paint, bright night neon signs.
(() => {
'use strict';
if (window.ZURI_LITE) return;
const T = THREE, { S, P } = Z; const ls = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch { return d; } };
let opt = { refl: ls('zuri_refl', '1') === '1', wet: ls('zuri_wet', 'rain'), neon: ls('zuri_neon', '1') === '1' };
const save = () => { try { localStorage.setItem('zuri_refl', opt.refl ? '1' : '0'); localStorage.setItem('zuri_wet', opt.wet); localStorage.setItem('zuri_neon', opt.neon ? '1' : '0'); } catch { /* none */ } };
const touch = matchMedia('(pointer:coarse)').matches;
let rtS = 0, rt = null, vcam = null, texMat = new T.Matrix4(), roads = [], wet = 0, plane = 0.03, env = null, pm = null, envKey = '', skip = 0, slow = 0, off = false;
const U = { tRefl: { value: null }, texMat: { value: texMat }, wet: { value: 0 }, time: { value: 0 }, nearOn: { value: 0 }, nearLim: { value: 0 }, plPos: { value: new T.Vector2() } };

/* ---------- wet road shader ---------- */
const NOISE = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`;
function wetten(m) {
  if (m.userData.wet) return; m.userData.wet = 1;
  m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U);
    sh.vertexShader = 'varying vec4 vRU;varying vec3 vWP;uniform mat4 texMat;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vec4 wp4 = modelMatrix * vec4(transformed,1.0); vWP = wp4.xyz; vRU = texMat * wp4;');
    sh.fragmentShader = 'varying vec4 vRU;varying vec3 vWP;uniform sampler2D tRefl;uniform float wet;uniform float time;uniform float nearOn;uniform float nearLim;uniform vec2 plPos;\n' + NOISE + '\n' + sh.fragmentShader
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n float nm = 1.0 - smoothstep(24.0, 44.0, distance(vWP.xz, plPos));\n float pud = wet * smoothstep(0.22, 0.5, vn(vWP.xz * 0.18) * 0.65 + vn(vWP.xz * 0.7) * 0.35 + wet * 0.28) * mix(1.0, nm, nearLim);\n float pudR = max(pud, nearOn * nm * 0.5);\n roughnessFactor = mix(roughnessFactor, 0.05, pudR);')
      .replace('#include <tonemapping_fragment>', `float fr = 0.03 + 0.97 * pow(1.0 - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0.0, 1.0), 4.0);
 vec2 ruv = vRU.xy / vRU.w + (vec2(vn(vWP.xz * 3.0 + time * 0.3), vn(vWP.zx * 3.0 - time * 0.2)) - 0.5) * 0.012 * (1.0 - pud * 0.7);
 vec3 rc = texture2D(tRefl, clamp(ruv, 0.001, 0.999)).rgb;
 gl_FragColor.rgb = gl_FragColor.rgb * (1.0 - 0.45 * pud) + rc * pudR * (0.35 + fr * 1.7) + rc * wet * 0.06 * mix(1.0, nm, nearLim);
#include <tonemapping_fragment>`); };
  m.customProgramCacheKey = () => 'wetroad'; m.needsUpdate = true;
}
function findRoads() { roads = []; Z.scene.traverse((o) => { if (o.isMesh && o.geometry && o.geometry.type === 'PlaneGeometry' && o.material && o.material.roughness === 0.92 && o.material.map && Math.min(o.geometry.parameters.width, o.geometry.parameters.height) === 14) { roads.push(o); wetten(o.material); plane = o.getWorldPosition(new T.Vector3()).y; } }); }

/* ---------- planar reflection ---------- */
const N = new T.Vector3(0, 1, 0), v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), rm = new T.Matrix4(), cp = new T.Vector3();
function reflect() {
  const cam = Z.camera, R = Z.renderer; const rs = (window.__zuriQ && window.__zuriQ.level === 3) ? 1 : (touch ? 0.35 : 0.5); if (rt && rtS !== rs) { rt.dispose(); rt = null; } if (!rt) { rtS = rs; const w = Math.round(innerWidth * rs), h = Math.round(innerHeight * rs); rt = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false }); vcam = new T.PerspectiveCamera(); U.tRefl.value = rt.texture; }
  cam.updateMatrixWorld(); cp.setFromMatrixPosition(cam.matrixWorld); const rp = v3.set(0, plane, 0); v1.subVectors(rp, cp); if (v1.dot(N) > 0) return false;
  v1.reflect(N).negate().add(rp); rm.extractRotation(cam.matrixWorld); v2.set(0, 0, -1).applyMatrix4(rm).add(cp); const tg = new T.Vector3().subVectors(rp, v2); tg.reflect(N).negate().add(rp);
  vcam.position.copy(v1); vcam.up.set(0, 1, 0).applyMatrix4(rm).reflect(N); vcam.lookAt(tg); vcam.far = cam.far; vcam.updateMatrixWorld(); vcam.projectionMatrix.copy(cam.projectionMatrix);
  texMat.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1); texMat.multiply(vcam.projectionMatrix).multiply(vcam.matrixWorldInverse);
  const vis = roads.map((r) => r.visible); roads.forEach((r) => { r.visible = false; }); const sa = R.shadowMap.autoUpdate, tm = R.toneMapping, oe = R.outputEncoding; R.shadowMap.autoUpdate = false; R.toneMapping = T.NoToneMapping; R.outputEncoding = T.LinearEncoding;
  const car = Z.camera; R.setRenderTarget(rt); R.clear(); R.render(Z.scene, vcam); R.setRenderTarget(null); R.shadowMap.autoUpdate = sa; R.toneMapping = tm; R.outputEncoding = oe; roads.forEach((r, i) => { r.visible = vis[i]; }); return !!car;
}

/* ---------- environment for glass and paint ---------- */
function envScene(key) {
  const sc = new T.Scene(), g = new T.SphereGeometry(40, 32, 16), pos = g.attributes.position, col = new Float32Array(pos.count * 3);
  const P3 = { day: [[0.3, 0.52, 0.95], [0.85, 0.92, 1.0], [0.22, 0.22, 0.2]], d: [[0.2, 0.26, 0.5], [1.0, 0.55, 0.28], [0.12, 0.1, 0.1]], n: [[0.015, 0.03, 0.09], [0.07, 0.09, 0.2], [0.01, 0.01, 0.015]] }[key], c = new T.Color();
  for (let i = 0; i < pos.count; i++) { const y = pos.getY(i) / 40, k = Math.abs(y); const a = y > 0 ? P3[0] : P3[2], h = P3[1], t = Math.pow(k, 0.6); c.setRGB(h[0] + (a[0] - h[0]) * t, h[1] + (a[1] - h[1]) * t, h[2] + (a[2] - h[2]) * t); col.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute('color', new T.BufferAttribute(col, 3)); sc.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, toneMapped: false })));
  const spot = (x, y, z, r, gg, b, s) => { const m = new T.Mesh(new T.BoxGeometry(s, s, s), new T.MeshBasicMaterial({ color: new T.Color(r, gg, b), toneMapped: false })); m.position.set(x, y, z); sc.add(m); };
  if (key === 'day') spot(20, 22, 10, 12, 11, 9, 7); else if (key === 'd') spot(28, 6, 8, 9, 4, 1.2, 9); else { spot(-22, 4, 14, 6, 0.6, 3.6, 3); spot(18, 5, -20, 0.6, 3.6, 6, 3); spot(10, 3, 26, 6, 4, 1, 3); spot(-12, 9, -26, 5, 5, 4.5, 2.5); }
  return sc;
}
function envUpdate(force) {
  const hr = S.hour || 12, key = hr < 5.5 || hr > 19 ? 'n' : hr < 8 || hr > 17 ? 'd' : 'day'; if (!force && key === envKey) return; envKey = key;
  try { pm = pm || new T.PMREMGenerator(Z.renderer); const old = env; env = pm.fromScene(envScene(key), 0.02, 0.5, 200); old && old.dispose(); carsDirty = true; } catch { /* no env */ }
}
const nearOn = () => !!(rOn() && !off && !S.interior && window.__zuriQ && window.__zuriQ.level === 2);
const rOn = () => !!(opt.refl && window.__zuriQ && window.__zuriQ.level >= 2); // real mirror only on High (near you) and Ultra (everywhere); Low and Medium use the fakes in extras47
window.__zuriReflReal = () => !!(rOn() && (!off || (window.__zuriQ && window.__zuriQ.level === 3)));
const U3 = () => !!(window.__zuriQ && window.__zuriQ.level === 3);
let carsDirty = true; addEventListener('zuriquality', () => { carsDirty = true; });
function shine(g) {
  g.traverse((o) => { if (!o.isMesh) return; for (const m of [].concat(o.material)) { if (!m || !m.isMeshStandardMaterial || m.userData.shine) continue; m.userData.shine = 1;
    const glass = m.transparent || m.roughness < 0.2; if (m.roughness > 0.7 && !glass) continue; m.envMap = env && env.texture; m.envMapIntensity = glass ? (U3() ? 2.8 : 2.0) : (U3() ? 1.1 : 0.55); if (glass) m.roughness = 0.04; else m.roughness = Math.min(m.roughness, 0.32); m.needsUpdate = true; } });
}
function cars() { const all = [...(Z.traffic ? Z.traffic() : []), ...(Z.parked ? Z.parked() : [])]; const c = Z.carObj && Z.carObj(); if (c) all.push(c); return all; }
function refreshCars() { for (const c of cars()) { const g = c && (c.m || c.g || c.mesh || c); if (g && g.traverse && !g.userData.__shine) { shine(g); g.userData.__shine = 1; } } }

/* ---------- neon signs ---------- */
const neons = [];
function buildNeon() {
  const doors = (Z.city.doors || []).filter((d) => d.name); const words = ['BAR', 'CLUB', 'PIZZA', 'SUYA', 'HOTEL', 'OPEN 24H', 'TAXI', 'LOUNGE', 'MUSIC', 'CAFE'], cols = ['#ff2fa8', '#27e1ff', '#ffb02e', '#7dff5a', '#ff4d4d', '#b36bff'];
  doors.forEach((d, i) => { if (i % 2) return; const w = words[i % words.length], col = cols[i % cols.length], c = document.createElement('canvas'); c.width = 256; c.height = 96; const g = c.getContext('2d'); g.fillStyle = '#05060a'; g.fillRect(0, 0, 256, 96); g.strokeStyle = col; g.lineWidth = 7; g.shadowColor = col; g.shadowBlur = 14; g.strokeRect(10, 10, 236, 76); g.fillStyle = col; g.font = 'bold 44px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(w, 128, 50);
    const tex = new T.CanvasTexture(c); tex.encoding = T.sRGBEncoding; const mat = new T.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: new T.Color(1, 1, 1), emissiveIntensity: 0.8, roughness: 0.4 }); const m = new T.Mesh(new T.PlaneGeometry(2.6, 0.98), mat); const f = d.face || 1;
    m.position.set(d.x + 3.2, 3.9, d.z + f * 0.35); m.rotation.y = f === 1 ? 0 : Math.PI; Z.scene.add(m); neons.push(mat); });
}

/* ---------- loop ---------- */
let ready = false, t0 = 0, signs = [];
const prev = Z.update;
Z.update = (dt) => {
  prev && prev(dt); if (S.mode !== 'play' || !Z.scene || !Z.city) return; t0 += dt;
  if (!ready) { ready = true; findRoads(); envUpdate(true); try { buildNeon(); } catch { /* none */ } (Z.city.signs || []).forEach((s) => { if (s.material && s.material.emissiveMap) signs.push(s.material); }); }
  const night = clamp01((((S.hour || 12) > 18 || (S.hour || 12) < 6) ? 1 : Math.max(0, 1 - Math.abs(((S.hour || 12) - 18.5)) / 1.5) * 1) + 0);
  neons.forEach((m) => { m.emissiveIntensity = opt.neon ? 0.7 + night * 2.3 : 0.5; }); signs.forEach((m) => { m.emissiveIntensity = 1; m.emissive.setScalar(0.55 + (opt.neon ? night * 0.9 : 0)); });
  let rk = 0; try { rk = S.interior ? 0 : (window.__weather ? window.__weather.wetness() / 1.5 : window.__extras.rainTarget()); } catch { /* none */ } const tgt = S.interior ? 0 : opt.wet === 'always' ? 0.9 : opt.wet === 'rain' ? Math.min(1, rk * 1.5) : 0; wet += (((U3() && !S.interior) ? Math.max(tgt, 0.6) : tgt) - wet) * Math.min(1, dt * 0.25); U.wet.value = (rOn() || U3()) ? wet : 0; U.time.value = t0; const HN = nearOn(); U.nearOn.value += ((HN ? 1 : 0) - U.nearOn.value) * Math.min(1, dt * 2); U.nearLim.value = (window.__zuriQ && window.__zuriQ.level === 2) ? 1 : 0; U.plPos.value.set(P.x, P.z);
  envUpdate(false); if (carsDirty) { carsDirty = false; cars().forEach((c) => { const g = c && (c.m || c.g || c.mesh || c); if (g && g.userData) g.userData.__shine = 0; [].concat(g).forEach((x) => x && x.traverse && x.traverse((o) => { if (o.isMesh) [].concat(o.material).forEach((m) => { if (m && m.userData) m.userData.shine = 0; }); })); }); } refreshCars();
  if ((rOn() || U3()) && (!off || U3()) && (wet > 0.03 || HN) && !S.interior && roads.length) { skip = (skip + 1) % ((touch || (HN && wet < 0.2)) ? 2 : 1); if (!skip) { const a = performance.now(); reflect(); const ms = performance.now() - a; slow = ms > 14 ? slow + dt : Math.max(0, slow - dt); if (slow > 4 && !U3()) { off = true; opt.refl = false; U.wet.value = 0; Z.toast('Wet road reflections turned off to keep the game smooth. Turn on again in Phone > Photoreal.', 'warn'); } } }
};
const clamp01 = (x) => Math.max(0, Math.min(1, x));
(Z.phoneTabs = Z.phoneTabs || []).push({ k: 'photo', n: 'Photoreal', render() {
  const row = (n, d, b, a) => `<div class="row"><div><b>${n}</b><small>${d}</small></div><button class="go y" data-a="${a}">${b}</button></div>`;
  return '<small style="color:#9aa">Lighting that looks ray traced: the road mirrors neon, street lamps, cars and sky.</small><br>' + row('Wet road reflections', 'Live mirror on the road. Heavy on weak phones.', opt.refl ? 'On' : 'Off', 'pr') + row('Wet roads', 'When the road is wet', opt.wet === 'always' ? 'Always' : opt.wet === 'rain' ? 'Rain only' : 'Dry', 'pw') + row('Neon signs', 'Bright glowing signs at night', opt.neon ? 'On' : 'Off', 'pn') + '<br><small style="color:#9aa">This is a ray traced look made for the web. It is not real ray tracing or Lumen.</small>'; },
  on(a) { if (a === 'pr') { opt.refl = !opt.refl; off = false; slow = 0; } else if (a === 'pw') opt.wet = opt.wet === 'always' ? 'rain' : opt.wet === 'rain' ? 'dry' : 'always'; else if (a === 'pn') opt.neon = !opt.neon; else return false; save(); return true; } });
window.__extras9env = () => env; window.__extras9wet = () => wet;
Z.shineCar = (g) => { try { g.userData.__shine = 0; shine(g); g.userData.__shine = 1; } catch { /* none */ } };
window.__extras9 = { opt, U, reflect, get roads() { return roads.length; }, get neons() { return neons.length; }, envUpdate };
})();
