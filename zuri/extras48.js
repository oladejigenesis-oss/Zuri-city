// ZURI CITY extras 48: character detail (people only: Jason, Lucia, the player and every NPC). Nothing else in the game is touched.
//
// ALL DEVICES (cheap, only for people within ~28 m of the camera): heavy breathing and a red face after a sprint, panting, sweat that
// builds up while running and a hand wipe across the forehead when they stop, blinking more in bright sun, squinting at sunrise and
// sunset, hair that moves in the wind. (The face morphs themselves were fixed in people.js.)
//
// DESKTOP HIGH / ULTRA ONLY, only for people near the camera (High ~15 m, Ultra ~26 m, fading out smoothly with distance):
// skin that is not plastic (pores, uneven shine, a warm glow in the shade), sweat shine and beads, lips, nose tip and nostrils, ears with a
// red rim, glossy eyes that reflect the sky, bright teeth, shiny hair with strands, cloth wrinkles that grow when they run or sit, wet skin /
// hair / clothes in rain, sand on the feet after the beach, dust on the shoes after running.
// A phone never loads any of the shader part, so it stays light. Far people lose all of it automatically.
(() => {
'use strict';
const T = THREE, { S } = Z;
const lvl = () => (window.__zuriQ ? window.__zuriQ.level : 0);
const detailOn = () => !!(window.ZURI_DESKTOP && lvl() >= 2);
const RN = () => (lvl() === 3 ? 26 : 15);      // shader detail radius
const RB = 28;                                  // behaviour radius (all devices)
const BEACH_Z = 238;

/* ---------------- shader pieces (desktop High/Ultra) ---------------- */
const PRE = `varying vec3 vOP;
uniform float uNear; uniform float uSweat; uniform float uWet; uniform float uSand; uniform float uDust; uniform float uWr; uniform float uExert;
uniform vec4 uM; uniform vec2 uN; uniform vec3 uE; uniform vec3 uF;
float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 cdPerturb(vec3 sp, vec3 sn, vec2 dH){vec3 s1=dFdx(sp),s2=dFdy(sp);vec3 R1=cross(s2,sn),R2=cross(sn,s1);float fDet=dot(s1,R1);fDet*=(float(gl_FrontFacing)*2.0-1.0);vec3 vGrad=sign(fDet)*(dH.x*R1+dH.y*R2);return normalize(abs(fDet)*sn-vGrad);}
`;
const SKIN = `
float cdn = uNear; float px = length(fwidth(vOP)); float pf = 1.0 - smoothstep(0.0009, 0.0035, px);
float pore = n3(vOP * 430.0); float sm = smoothstep(0.7, 1.1, vOP.y); float bead = smoothstep(0.78, 0.86, n3(vOP * 640.0 + 7.0));
diffuseColor.rgb *= 1.0 + (pore - 0.5) * 0.12 * cdn * pf;
roughnessFactor *= 1.0 - 0.2 * cdn * pore * pf;
float sw = uSweat * sm * cdn;
roughnessFactor = mix(roughnessFactor, 0.13, sw * (0.5 + 0.5 * mix(1.0, bead, pf)));
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.1 + vec3(0.02), sw * 0.35);
float wt = uWet * cdn; roughnessFactor = mix(roughnessFactor, 0.16, wt * 0.85); diffuseColor.rgb *= 1.0 - 0.2 * wt;
float sd = (1.0 - smoothstep(0.07, 0.3, vOP.y)) * uSand * cdn * (0.55 + 0.45 * n3(vOP * 170.0));
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.55, 0.4, 0.2), sd * 0.85); roughnessFactor = mix(roughnessFactor, 0.95, sd);
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.1, 0.9, 0.88), uExert * 0.5 * cdn);
float eh = 0.0;
`;
const FACE = `
float fr = step(0.0, (vOP.z - uF.y) * uF.x) * uF.z;
vec2 lq = (vOP.xy - uM.xy) / uM.zw; float lip = (1.0 - smoothstep(0.5, 1.0, length(lq))) * fr;
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.22, 0.7, 0.74) + vec3(0.02, 0.0, 0.004), lip * 0.6 * cdn);
roughnessFactor = mix(roughnessFactor, 0.22, lip * cdn);
vec2 nq = (vOP.xy - uN) / vec2(0.012, 0.013); float tip = (1.0 - smoothstep(0.0, 1.0, length(nq))) * fr;
roughnessFactor = mix(roughnessFactor, 0.42, tip * cdn);
float nos = 0.0;
for (int k = 0; k < 2; k++) { float sg = k == 0 ? -1.0 : 1.0; vec2 nn = (vOP.xy - (uN + vec2(sg * 0.0075, -0.010))) / vec2(0.0045, 0.0032); nos = max(nos, (1.0 - smoothstep(0.3, 1.0, length(nn))) * fr); }
diffuseColor.rgb *= 1.0 - 0.5 * nos * cdn;
eh = smoothstep(uE.x * 0.86, uE.x * 0.98, abs(vOP.x)) * step(uE.y, vOP.y) * step(vOP.y, uE.z) * uF.z;
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.22, 0.74, 0.68), eh * 0.55 * cdn);
`;
const SKIN_NRM = `{ float hh = n3(vOP * 390.0) * 0.6 + n3(vOP * 140.0) * 0.4; normal = cdPerturb(-vViewPosition, normal, vec2(dFdx(hh), dFdy(hh)) * 0.00022 * cdn * pf); }`;
const SKIN_EMI = `totalEmissiveRadiance += (diffuseColor.rgb * vec3(0.07, 0.02, 0.01) + eh * vec3(0.1, 0.025, 0.015)) * cdn;`;
const HAIR = `
float cdn = uNear; roughnessFactor = mix(roughnessFactor, 0.5, cdn);
diffuseColor.rgb *= 1.0 - cdn * 0.14 + cdn * 0.26 * n3(vOP * vec3(70.0, 14.0, 70.0));
float wt = uWet * cdn; diffuseColor.rgb *= 1.0 - 0.25 * wt; roughnessFactor = mix(roughnessFactor, 0.3, wt);
`;
const CLOTH = `
float cdn = uNear; float wt = uWet * cdn; diffuseColor.rgb *= 1.0 - 0.3 * wt; roughnessFactor = mix(roughnessFactor, 0.5, wt);
float hem = (1.0 - smoothstep(0.1, 0.34, vOP.y)) * uDust * cdn * (0.4 + 0.6 * n3(vOP * 120.0)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.3, 0.22, 0.12), hem * 0.35);
`;
const CLOTH_NRM = `{ float wr = sin(vOP.y * 90.0 + 6.0 * n3(vOP * vec3(8.0, 3.0, 8.0)) + vOP.x * 24.0) * 0.5 + 0.5; float fn = n3(vOP * 55.0); float hh = wr * 0.7 + fn * 0.3; float pf2 = 1.0 - smoothstep(0.001, 0.006, length(fwidth(vOP))); normal = cdPerturb(-vViewPosition, normal, vec2(dFdx(hh), dFdy(hh)) * 0.0011 * (0.45 + uWr) * cdn * pf2); }`;
const SHOE = `
float cdn = uNear; float dm = 0.35 + 0.65 * n3(vOP * 150.0); float dd = clamp((uDust * 0.65 + uSand * 0.7) * dm, 0.0, 0.85) * cdn;
diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.3, 0.22, 0.12), vec3(0.55, 0.4, 0.2), clamp(uSand, 0.0, 1.0)), dd); roughnessFactor = mix(roughnessFactor, 0.95, dd);
float wt = uWet * cdn; diffuseColor.rgb *= 1.0 - 0.3 * wt; roughnessFactor = mix(roughnessFactor, 0.4, wt * (1.0 - dd));
`;
const KINDS = {
  skin: { col: SKIN, nrm: SKIN_NRM, emi: SKIN_EMI }, face: { col: SKIN + FACE, nrm: SKIN_NRM, emi: SKIN_EMI },
  hair: { col: HAIR, nrm: '', emi: '' }, cloth: { col: CLOTH, nrm: CLOTH_NRM, emi: '' }, shoe: { col: SHOE, nrm: '', emi: '' },
};
function inject(mat, kind, U) {
  if (!mat || mat.userData.__cd) return; mat.userData.__cd = kind; const K = KINDS[kind];
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'varying vec3 vOP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vOP = position;');
    let f = PRE + sh.fragmentShader;
    f = f.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + K.col);
    if (K.nrm) f = f.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + K.nrm);
    if (K.emi) f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + K.emi);
    sh.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => 'cd_' + kind; mat.needsUpdate = true;
}

/* ---------------- face measurements (from the model itself) ---------------- */
function primBox(mesh) {
  const g = mesh.geometry, pos = g.attributes.position, idx = g.index, b = new T.Box3(); b.makeEmpty();
  const v = new T.Vector3(), n = idx ? idx.count : pos.count;
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(pos, idx ? idx.getX(i) : i); b.expandByPoint(v); }
  return b;
}
function faceInfo(g) {
  let mouth = null, skin = null, iris = null;
  g.traverse((o) => { if (!o.isMesh) return; const m = [].concat(o.material)[0]; const n = m && m.name || ''; if (/FaceMouth/.test(n)) mouth = o; else if (/Face_.*SKIN/.test(n) && !skin) skin = o; else if (/EyeIris/.test(n)) iris = o; });
  if (!mouth || !skin || !iris) return null;
  const mb = primBox(mouth), fb = primBox(skin), ib = primBox(iris), mc = mb.getCenter(new T.Vector3()), fc = fb.getCenter(new T.Vector3()), ic = ib.getCenter(new T.Vector3());
  const fwd = (mc.z - fc.z) >= 0 ? 1 : -1, halfW = (fb.max.x - fb.min.x) / 2;
  const rx = Math.max(0.006, (mb.max.x - mb.min.x) / 2 * 1.35), ry = Math.max(0.006, (mb.max.y - mb.min.y) / 2 * 1.9);
  const ok = [mc.x, mc.y, mc.z, ic.y, halfW, rx, ry].every(Number.isFinite) && halfW > 0.03 && halfW < 0.2;
  return { ok, mc, rx, ry, fwd, fz: fc.z, nose: new T.Vector2(mc.x, mc.y + (ic.y - mc.y) * 0.42), earX: halfW, ear0: ic.y - 0.03, ear1: mc.y + 0.015 };
}

/* ---------------- people list and per-person state ---------------- */
let list = [], scanAt = 0;
function rescan() {
  const old = new Map(list.map((p) => [p.g, p])); list = [];
  Z.scene.children.forEach((c) => { if (c.isGroup && c.userData && c.userData.isVRM && c.userData.sync) { let p = old.get(c); if (!p) { const u = c.userData; p = { g: c, u, x: c.position.x, z: c.position.z, v: 0, exert: 0, sweat: 0, sand: 0, dust: 0, wet: 0, wipeT: 0, wipeCool: 3 + Math.random() * 5, att: false, U: null, eye: null }; } list.push(p); } });
}
const mkU = () => ({ uNear: { value: 0 }, uSweat: { value: 0 }, uWet: { value: 0 }, uSand: { value: 0 }, uDust: { value: 0 }, uWr: { value: 0.3 }, uExert: { value: 0 }, uM: { value: new T.Vector4(0, 0, 1, 1) }, uN: { value: new T.Vector2() }, uE: { value: new T.Vector3(1, 0, 0) }, uF: { value: new T.Vector3(1, 0, 0) } });
function attach(p) {
  p.att = true; const U = p.U = mkU(), u = p.u, fi = faceInfo(p.g);
  if (fi && fi.ok) { U.uM.value.set(fi.mc.x, fi.mc.y, fi.rx, fi.ry); U.uN.value.copy(fi.nose); U.uE.value.set(fi.earX, fi.ear0, fi.ear1); U.uF.value.set(fi.fwd, fi.fz, 1); }
  p.face = fi;
  const eye = [];
  p.g.traverse((o) => { if (!o.isMesh) return; for (const m of [].concat(o.material)) {
    const n = m.name || '';
    if (/_SKIN/.test(n)) inject(m, /Face_/.test(n) ? 'face' : 'skin', U);
    else if (/HAIR/.test(n)) inject(m, 'hair', U);
    else if (/Tops|Bottoms/.test(n)) inject(m, 'cloth', U);
    else if (/Shoes/.test(n)) inject(m, 'shoe', U);
    else if (/EyeWhite|EyeIris|EyeHighlight|EyeExtra/.test(n) || /FaceMouth/.test(n)) eye.push(m);
  } });
  p.eye = eye.map((m) => ({ m, r: m.roughness, e: m.envMap, ei: m.envMapIntensity, em: m.emissive ? m.emissive.clone() : null, emap: m.emissiveMap, eint: m.emissiveIntensity }));
}
function eyes(p, on) { // glossy eyes that reflect the sky, bright teeth
  if (!p.eye || p.eyeOn === on) return; const env = window.__extras9env && window.__extras9env(); if (on && !(env && env.texture)) return; p.eyeOn = on;
  for (const o of p.eye) { const m = o.m, n = m.name || '';
    if (on) { if (/FaceMouth/.test(n)) { m.emissive = new T.Color(1, 1, 1); m.emissiveMap = m.map; m.emissiveIntensity = 0.22; } else { m.roughness = /Extra/.test(n) ? 0.02 : 0.08; m.envMap = env.texture; m.envMapIntensity = /Extra/.test(n) ? 1.2 : /White/.test(n) ? 0.55 : 0.9; } }
    else { m.roughness = o.r; m.envMap = o.e; m.envMapIntensity = o.ei; if (o.em) { m.emissive.copy(o.em); m.emissiveMap = o.emap; m.emissiveIntensity = o.eint; } }
    m.needsUpdate = true; }
}

/* ---------------- main loop ---------------- */
let last = performance.now(), gust = 0;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const prev = Z.update;
Z.update = (dt0) => {
  prev && prev(dt0);
  const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now; if (dt <= 0) return;
  if (now - scanAt > 1500) { scanAt = now; rescan(); }
  const W = window.__weather && window.__weather.W || { wet: 0, rain: 0, storm: 0, cloud: 0.1 }, hr = S.hour || 12, cam = Z.camera.position, on = detailOn(), rn = RN();
  gust += (Math.random() - 0.5) * dt * 2; gust = clamp(gust, -0.3, 0.3);
  const wind = clamp(0.25 + 0.45 * W.cloud + 0.9 * (W.storm || 0) + 0.3 * W.rain + gust + 0.12 * Math.sin(now / 2300), 0, 1.4);
  const sunUp = sstep(5.2, 6.4, hr) * (1 - sstep(19.2, 20.2, hr));
  const lowSun = Math.max(sstep(16.6, 17.8, hr) * (1 - sstep(19.2, 19.9, hr)), sstep(5.3, 6.0, hr) * (1 - sstep(7.2, 8.0, hr)));
  const clear = clamp(1 - W.cloud / 0.45, 0, 1) * (1 - clamp(W.rain * 4, 0, 1));
  const bright = sstep(8.5, 10, hr) * (1 - sstep(16, 17, hr)) * clear;
  const squintT = S.interior ? 0 : clamp(Math.max(lowSun * 0.45 * (0.4 + 0.6 * clear) * sunUp, bright * 0.1), 0, 0.5);
  for (const p of list) {
    const g = p.g, u = p.u; if (!g.visible || !u) continue;
    const dx = g.position.x - cam.x, dz = g.position.z - cam.z, d = Math.hypot(dx, dz);
    // speed from real movement
    const mx = g.position.x - p.x, mz = g.position.z - p.z; p.x = g.position.x; p.z = g.position.z; const inst = Math.hypot(mx, mz) / dt; p.v += ((inst > 18 ? p.v : inst) - p.v) * Math.min(1, dt * 6);
    if (d > RB) { u.exert = 0; u.wind = 0; u.squint = 0; u.bright = 0; u.wipe = 0; continue; }
    const run = p.v > 3.3, beach = g.position.z > BEACH_Z && g.position.z < 292;
    p.exert = clamp(p.exert + (run ? dt * 0.22 : -dt * 0.07), 0, 1);
    p.sweat = clamp(p.sweat + (run ? dt * 0.045 : -dt / 50), 0, 1);
    p.sand = clamp(p.sand + (beach && p.v > 0.3 ? dt * 0.1 * Math.min(1, p.v / 2) : -dt * (p.v > 0.3 ? 0.012 : 0.004)), 0, 1);
    p.dust = clamp(p.dust + (!beach && run && W.wet < 0.3 ? dt * 0.07 : -dt / 70 - dt * W.wet * 0.15), 0, 1);
    p.wet += ((S.interior ? 0 : W.wet) - p.wet) * Math.min(1, dt * 0.4);
    // wipe the forehead after running, when standing still
    p.wipeCool -= dt;
    if (p.wipeT > 0) { p.wipeT -= dt; p.sweat = Math.max(0, p.sweat - dt * 0.2); } else if (p.sweat > 0.45 && p.v < 0.4 && p.wipeCool <= 0 && !(u.talk > 0) && !(u.aim > 0.05) && u.pose === 'stand') { p.wipeT = 1.5; p.wipeCool = 7 + Math.random() * 6; }
    const wt = p.wipeT > 0 ? clamp(Math.sin(Math.PI * (1 - p.wipeT / 1.5)) * 1.6, 0, 1) : 0;
    u.exert = p.exert; u.wind = wind; u.squint = (u.squint || 0) + (squintT - (u.squint || 0)) * Math.min(1, dt * 0.8); u.bright = bright; u.wipe = wt;
    // desktop High / Ultra detail
    if (on && d < rn * 1.1) { if (!p.att) attach(p); }
    if (p.att && p.U) {
      const U = p.U, near = on ? 1 - sstep(rn * 0.55, rn, d) : 0; U.uNear.value = near;
      if (near > 0.001) { U.uSweat.value = p.sweat; U.uWet.value = p.wet; U.uSand.value = p.sand; U.uDust.value = p.dust; U.uExert.value = p.exert; const crouch = u.pose === 'sit' || u.pose === 'kneel' || u.pose === 'crouch' ? 1 : 0; U.uWr.value += ((crouch ? 1 : p.exert * 0.8 + 0.2) - U.uWr.value) * Math.min(1, dt * 3); }
      eyes(p, on && near > 0.3);
    }
  }
};
window.__extras48 = { rescan, get list() { return list; }, detailOn, stats: () => ({ people: list.length, attached: list.filter((p) => p.att).length }) };
})();
