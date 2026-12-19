// ZURI CITY extras 11: realistic game-style people. Real rigged characters (a woman and a man) with Idle, Walk and Run animations replace the anime VRM people.
// Free assets: "brunette" and "readyplayer.me" avatars from the three.js / TalkingHead sample files, Soldier animations (Mixamo).
(() => {
'use strict';
if (window.ZURI_LITE && !window.ZURI_MID) return;
const T = THREE, { S, P, hyp, clamp } = Z; let on = true; try { on = localStorage.getItem('zuri_realppl') !== '0'; } catch { /* none */ }
const touch = matchMedia('(pointer:coarse)').matches, MAXN = touch ? 3 : 14, R = { woman: null, man: null, anim: null };
let loading = false, clips = null, sweep = 0;
const SKINS = [[0.62, 0.42, 0.32], [0.5, 0.33, 0.25], [0.72, 0.52, 0.4], [0.42, 0.28, 0.2], [0.56, 0.38, 0.28]];
const TOPS = [0xc9486b, 0x2f6fd8, 0xf2c14e, 0x2f9a55, 0xe9e9e9, 0x222222, 0xd8342b, 0x7a3fd0, 0x3a6fe0, 0xff7a1a, 0x7a1f2b, 0x1b3a5c, 0xb8860b, 0x6fcf97, 0x8ecae6, 0xe63946, 0x9b5de5, 0xf4a261, 0x2a9d8f, 0xcdb4db, 0xffd166, 0x118ab2, 0xe9c46a, 0x588157, 0xf72585], BOTS = [0x20242c, 0x2b3a5c, 0x6b4a2b, 0xbbbbbb, 0x1f5f3a, 0x3a3a3a, 0x111111, 0x5c4033, 0x264653, 0x9a8c98, 0x355070, 0xe5e5e5, 0xbfa77a, 0x7a1f2b];
const pickR = (a) => a[Math.floor(Math.random() * a.length)];
function load() { if (loading) return; loading = true; const L = new T.GLTFLoader(); [['woman', 'models/real/p_woman.glb'], ['man', 'models/real/p_man.glb'], ['anim', 'models/real/p_anim.glb']].forEach(([k, u]) => L.load(u, (g) => { R[k] = g; if (R.woman && R.man && R.anim) clips = { woman: buildClips(R.woman.scene), man: buildClips(R.man.scene) }; }, undefined, () => { /* keep VRM people */ })); }
const bare = (n) => n.replace(/^mixamorig:?/, '');
function buildClips(tgt) {
  // world-space retarget: sample the source animation, keep each bone's world rotation change, write local rotations for the target rig
  const srcRoot = R.anim.scene, out = {}, wq = (o) => o.getWorldQuaternion(new T.Quaternion());
  srcRoot.updateMatrixWorld(true); tgt.updateMatrixWorld(true);
  const src = {}; srcRoot.traverse((o) => { src[bare(o.name)] = o; });
  const order = []; tgt.traverse((o) => { if (o.name && src[o.name] && o.name !== 'Armature') order.push(o); });
  const srcRest = {}, tgtRest = {}, tgtPos = {}; order.forEach((o) => { srcRest[o.name] = wq(src[o.name]).invert(); tgtRest[o.name] = wq(o); tgtPos[o.name] = o.getWorldPosition(new T.Vector3()); });
  const hipS = src.Hips.getWorldPosition(new T.Vector3()).y, hip = tgt.getObjectByName('Hips'), hipT = hip.getWorldPosition(new T.Vector3()).y, hipLocal = hip.position.clone();
  const lx = (o) => o.getWorldPosition(new T.Vector3()).x, flip = lx(src.LeftUpLeg) * lx(tgt.getObjectByName('LeftUpLeg')) < 0, F = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), flip ? Math.PI : 0), Fi = F.clone().invert();
  const AIM = { Spine: 'Spine1', Spine1: 'Spine2', Spine2: 'Neck', Neck: 'Head', LeftShoulder: 'LeftArm', RightShoulder: 'RightArm', LeftArm: 'LeftForeArm', RightArm: 'RightForeArm', LeftForeArm: 'LeftHand', RightForeArm: 'RightHand', LeftUpLeg: 'LeftLeg', RightUpLeg: 'RightLeg', LeftLeg: 'LeftFoot', RightLeg: 'RightFoot' };
  const mx = new T.AnimationMixer(srcRoot), v1 = new T.Vector3(), v2 = new T.Vector3();
  for (const c of R.anim.animations) { if (!/^(Idle|Walk|Run)$/.test(c.name)) continue;
    const n = Math.max(2, Math.round(c.duration * 30)), times = new Float32Array(n), qv = {}, hv = new Float32Array(n * 3); order.forEach((o) => { qv[o.name] = new Float32Array(n * 4); });
    const act = mx.clipAction(c); act.play();
    for (let i = 0; i < n; i++) { const t = (i / (n - 1)) * c.duration * 0.999; times[i] = t; mx.setTime(t); srcRoot.updateMatrixWorld(true); const W = {};
      for (const o of order) { const nm = o.name; let Wt;
        if (AIM[nm] && src[AIM[nm]] && tgtPos[AIM[nm]]) { const dS = src[AIM[nm]].getWorldPosition(v1).sub(src[nm].getWorldPosition(v2)).normalize().applyQuaternion(F), dT = tgtPos[AIM[nm]].clone().sub(tgtPos[nm]).normalize(); Wt = new T.Quaternion().setFromUnitVectors(dT, dS).multiply(tgtRest[nm]); }
        else if (nm === 'Hips') { Wt = F.clone().multiply(wq(src[nm]).multiply(srcRest[nm])).multiply(Fi).multiply(tgtRest[nm]); }
        else { const pn = o.parent && o.parent.name; Wt = (W[pn] ? W[pn].clone().multiply(tgtRest[pn].clone().invert()).multiply(tgtRest[nm]) : tgtRest[nm].clone()); }
        W[nm] = Wt; let par = o.parent, pq = null; while (par) { if (W[par.name]) { pq = W[par.name]; break; } if (par.name === 'Armature' || !par.parent) { pq = wq(par); break; } par = par.parent; } const l = (pq || new T.Quaternion()).clone().invert().multiply(Wt); qv[nm].set([l.x, l.y, l.z, l.w], i * 4); }
      const hy = src.Hips.getWorldPosition(new T.Vector3()).y; hv.set([hipLocal.x, hipT * (hy / hipS), hipLocal.z], i * 3); }
    act.stop(); mx.uncacheAction(c);
    const tracks = order.map((o) => new T.QuaternionKeyframeTrack(o.name + '.quaternion', times, qv[o.name])); tracks.push(new T.VectorKeyframeTrack('Hips.position', times, hv)); out[c.name] = new T.AnimationClip(c.name, c.duration, tracks); }
  return out;
}
function dress(root, female, p) {
  const sk = p.skin || pickR(SKINS);
  root.traverse((o) => { if (!o.isMesh) return; o.castShadow = true; o.frustumCulled = false;
    const arr = [].concat(o.material).map((m) => { const n = (m.name || '').toLowerCase(); let c = null;
      if (/^body$|^head$|avatarbody|avatarhead/.test(n)) { c = m.clone(); c.color.setRGB(sk[0], sk[1], sk[2]); }
      else if (/outfit_top/.test(n)) { c = m.clone(); c.map = null; c.color.set(p.top); }
      else if (/outfit_bottom/.test(n)) { c = m.clone(); c.color.set(p.bottom); }
      else if (/avaturn_look/.test(n)) { c = m.clone(); c.color.set(p.top).lerp(new T.Color(1, 1, 1), 0.55); }
      else if (/hair/.test(n)) { c = m.clone(); c.color.setRGB(0.3, 0.22, 0.2); }
      return c || m; }); o.material = Array.isArray(o.material) ? arr : arr[0]; });
}
function attach(e) {
  const female = e === P.a ? S.gender === 'girl' : !!(e.o && e.o.female); const src = R[female ? 'woman' : 'man']; if (!src || !clips) return; const root = (T.SkeletonUtils || window.SkeletonUtils).clone(src.scene); const H = female ? 1.64 : 1.76;
  root.scale.setScalar(H / (female ? 1.888 : 1.852)); root.rotation.y = e.__faceFix == null ? 0 : e.__faceFix; const o = e.o || {}, hx = (v) => new T.Color(v); dress(root, female, { top: o.shirt != null ? o.shirt : pickR(TOPS), bottom: o.pants != null ? o.pants : pickR(BOTS), skin: o.skin != null ? (() => { const c = hx(o.skin).multiplyScalar(1.45); return [c.r, c.g, c.b]; })() : null });
  const hid = []; e.g.children.forEach((c) => { if (c.visible) { c.visible = false; hid.push(c); } }); e.g.add(root); const mx = new T.AnimationMixer(root), act = {}, cl = clips[female ? 'woman' : 'man'];
  for (const k of ['Idle', 'Walk', 'Run']) { const a = mx.clipAction(cl[k]); a.play(); a.setEffectiveWeight(k === 'Idle' ? 1 : 0); act[k] = a; }
  const morphs = []; root.traverse((o) => { if (o.isMesh && o.morphTargetDictionary) morphs.push(o); }); const legs = []; ['Left', 'Right'].forEach((sd) => { const up = root.getObjectByName(sd + 'UpLeg'), kn = root.getObjectByName(sd + 'Leg'); if (up && kn) { const ax = kn.position.clone().normalize(); legs.push({ up, kn, upR: up.quaternion.clone(), knR: kn.quaternion.clone(), ax }); } });
  e.__real = { legs, root, hid, mx, act, px: e.x, pz: e.z, sp: 0, ph: Math.random() * 2, morphs, blink: 1 + Math.random() * 3, bl: 0 };
}
Z.reattach = (e) => { detach(e); attach(e); };
function detach(e) { const r = e.__real; if (!r) return; e.g.remove(r.root); r.hid.forEach((c) => { c.visible = true; }); e.__real = null; }
const _q = new T.Quaternion(), _d = new T.Quaternion(), _t = new T.Quaternion(), _id = new T.Quaternion(), _v = new T.Vector3();
function fixLegs(r) { // keep knees as real hinges and remove sideways twist of the thighs so legs do not bend wrong
  for (const L of r.legs) {
    _d.copy(L.upR).invert().multiply(L.up.quaternion); _v.set(_d.x, _d.y, _d.z); const k = _v.dot(L.ax); _t.set(L.ax.x * k, L.ax.y * k, L.ax.z * k, _d.w).normalize();
    _q.copy(_id).slerp(_t, 0.85).invert(); _d.multiply(_q); L.up.quaternion.copy(L.upR).multiply(_d);
    _d.copy(L.knR).invert().multiply(L.kn.quaternion); let a = 2 * Math.atan2(_d.x, _d.w); if (a > Math.PI) a -= 2 * Math.PI; a = clamp(a, -2.3, 0.02); _d.set(Math.sin(a / 2), 0, 0, Math.cos(a / 2)); L.kn.quaternion.copy(L.knR).multiply(_d);
  }
}
function animate(e, dt) {
  const r = e.__real; if (!r) return; const d = hyp(e.x - r.px, e.z - r.pz); r.px = e.x; r.pz = e.z; const sp = dt > 0 ? Math.min(12, d / dt) : 0; r.sp += (sp - r.sp) * Math.min(1, dt * 8); const s = r.sp;
  const wI = clamp(1 - s / 0.6, 0, 1), wW = s < 0.6 ? clamp(s / 0.6, 0, 1) : clamp(1 - (s - 2.6) / 1.4, 0, 1), wR = clamp((s - 2.6) / 1.4, 0, 1);
  r.act.Idle.setEffectiveWeight(wI); r.act.Walk.setEffectiveWeight(wW); r.act.Run.setEffectiveWeight(wR); r.act.Walk.timeScale = clamp(s / 1.5, 0.6, 1.5); r.act.Run.timeScale = clamp(s / 5, 0.8, 1.4); r.mx.update(dt); fixLegs(r);
  // mouth: follow the same vowel shapes the voice engine makes for the old model
  const V = e.u && e.u.vis, set = (k, v) => { for (const m of r.morphs) { const i = m.morphTargetDictionary[k]; if (i !== undefined) m.morphTargetInfluences[i] = v; } };
  set('viseme_aa', V ? V.A : 0); set('viseme_E', V ? V.E : 0); set('viseme_I', V ? V.I : 0); set('viseme_O', V ? V.O : 0); set('viseme_U', V ? V.U : 0); set('jawOpen', V ? Math.max(V.A, V.O) * 0.35 : 0);
  r.blink -= dt; if (r.blink < 0) { r.bl = 1; r.blink = 2.5 + Math.random() * 3.5; } r.bl = Math.max(0, r.bl - dt * 7); const bv = Math.sin(r.bl * Math.PI); set('eyeBlinkLeft', bv); set('eyeBlinkRight', bv);
  // arms hold a gun in the old model: show it again while aiming
  const aim = e === P.a && e.u && e.u.aim > 0.25; r.root.visible = !aim; r.hid.forEach((c) => { c.visible = aim; });
}
function everyone() { const a = [P.a]; if (Z.partner) a.push(Z.partner); (Z.roomPeople || []).forEach((r) => { if (r.g.visible) a.push(r); }); (Z.npcs ? Z.npcs() : []).forEach((n) => a.push(n)); return a; }
const prev = Z.update;
Z.update = (dt) => {
  prev && prev(dt); if (S.mode === 'start' || !on) return; if (!loading) load(); if (!clips) return;
  for (const e of everyone()) if (e && e.__real) animate(e, dt);
  sweep -= dt; if (sweep > 0) return; sweep = 0.5; const pa = P.a; if (pa && pa.g && !pa.__real && !pa.__no) attach(pa); const pr = Z.partner; if (pr && pr.g && !pr.__real && !pr.__no) attach(pr); (Z.roomPeople || []).forEach((r) => { if (r.g.visible && !r.__real && !r.__no) attach(r); });
  if (pa && pa.__real && pa.g.children.indexOf(pa.__real.root) < 0) pa.__real = null;
  const near = (Z.npcs ? Z.npcs() : []).filter((n) => n && n.g && n.g.visible && n.g.scale.y > 0.92 && !n.__no).map((n) => [n, hyp(n.x - P.x, n.z - P.z)]).sort((a, b) => a[1] - b[1]); let k = 0, add = 0;
  for (const [n, d] of near) { if (n.__real) { if (d > 48) detach(n); else k++; } else if (d < 34 && k < MAXN && add < 2) { attach(n); k++; add++; } }
  for (const [n, d] of near) if (n.__real && k > MAXN) { detach(n); k--; }
};
window.__extras11 = { R, attach, detach, get clips() { return clips && clips.woman; } };
})();
