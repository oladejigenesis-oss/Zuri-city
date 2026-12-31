// ZURI CITY extras 51: face expressions (face only).
// Moods: happy, angry, scared, sad, surprised, tired, serious.  Eyebrows, eyes that look at things, head nod / shake.
// Triggers: speech (mood from the words), Jason + Lucia look at each other when one talks, everybody looks at danger (police, fights),
// the player looks down at the phone when a message comes, an NPC gets vexed if you bump into them and smiles if you greet them.
// Blinking and lip-sync from before are untouched.
// LAPTOP (High/Ultra): real rigged faces get eyebrows, cheeks and mouth corners moved by a small face shader, plus eye / jaw morphs.
// PHONE: simple. The anime face's built-in expressions (joy, sorrow, angry, surprised) + eyes + head turn, nod and shake. No shader.
(() => {
'use strict';
const T = THREE, { S, P, hyp, clamp, angDiff } = Z;
const DESK = () => !!window.ZURI_DESKTOP;
const HIGH = () => DESK() && !!window.__zuriQ && window.__zuriQ.level >= 2;
const now = () => performance.now() / 1000;

/* ---------------- expression table ----------------
   joy/sorrow/angry/surprised/blinkHold/mouthOpen/round -> anime face (u.xf, read in people.js)
   browUp/knit/inner/smile/frown/lid                    -> laptop face shader, mouthSmile/jawOpen/eyeBlink/viseme_O morphs
   pitch = head tilt (+ is chin down) */
const CH = ['joy', 'sorrow', 'angry', 'surprised', 'blinkHold', 'mouthOpen', 'round', 'browUp', 'knit', 'inner', 'smile', 'frown', 'lid'];
const EX = {
  happy:     { joy: 0.85, smile: 1, browUp: 0.15, pitch: -0.04 },
  angry:     { angry: 0.9, knit: 1, frown: 0.5, pitch: 0.07 },
  scared:    { surprised: 0.5, sorrow: 0.45, mouthOpen: 0.35, browUp: 0.8, inner: 1, frown: 0.3, pitch: -0.06 },
  sad:       { sorrow: 0.9, inner: 1, frown: 0.9, lid: 0.3, pitch: 0.16 },
  surprised: { surprised: 0.9, mouthOpen: 0.6, round: 0.4, browUp: 1, pitch: -0.1 },
  tired:     { blinkHold: 0.5, sorrow: 0.2, lid: 1, frown: 0.2, pitch: 0.14 },
  serious:   { angry: 0.22, knit: 0.55, pitch: 0.04 },
};
const NAMES = Object.keys(EX);

/* ---------------- per-person state ---------------- */
const states = new WeakMap();
function st(e) {
  let s = states.get(e);
  if (!s) { s = { cur: null, until: 0, ch: {}, pitch: 0, look: null, lookUntil: 0, lookPhone: 0, w: 0, yaw: 0, pit: 0, eyeY: 0, eyeP: 0, nodT: 0, shakeT: 0, nodA: 0, shakeA: 0, base: new Map(), rest: new Map(), bump: 0, inited: false }; CH.forEach((k) => { s.ch[k] = 0; }); states.set(e, s); }
  return s;
}
const okEnt = (e) => !!(e && e.g && e.g.userData && e.g.userData.B);
function express(e, name, dur, str) { if (!okEnt(e) || !EX[name]) return; const s = st(e); s.cur = name; s.str = str == null ? 1 : str; s.until = now() + (dur || 3); }
function lookAt(e, target, dur) { if (!okEnt(e) || !target) return; const s = st(e); s.look = target; s.lookUntil = now() + (dur || 2.5); }
function nod(e) { if (okEnt(e)) st(e).nodT = now(); }
function shake(e) { if (okEnt(e)) st(e).shakeT = now(); }
const headPos = (t) => (t && t.x !== undefined ? { x: t.x, y: (t.y || 0) + 1.6, z: t.z } : null);

/* ---------------- mood from words ---------------- */
const RX = {
  angry: /\b(shut up|get out|idiot|stupid|fool|nonsense|rubbish|useless|wahala|how dare|watch (it|where)|are you mad|don'?t touch|back off|i will (beat|slap|hit|deal)|who do you think|oya fight|fight me|you want (to )?fight|come outside)\b|!\s*!/i,
  scared: /\b(please,? no|help( me)?|police|gun|they'?re coming|run!?|hide|careful|danger|oh no|jesus|i'?m scared|don'?t shoot|ah+!)\b/i,
  sad: /\b(sorry|sad|miss you|lost|cry|crying|dead|died|funeral|pain|hurt|painful|i can'?t do this|hard time|no money|broke|alone)\b/i,
  surprised: /\b(wow|really\?|what\?!|no way|seriously\?|oh my|omg|you did what|is that so|ehn\?|haba)\b/i,
  tired: /\b(tired|sleep(y)?|exhausted|long day|weary|yawn|need rest|rest a bit)\b/i,
  serious: /\b(listen|plan|mission|focus|job|target|careful|stay sharp|keep (your )?eyes|first,|we need to|no mistakes|remember)\b/i,
  happy: /\b(hello|hi\b|hey\b|good (morning|afternoon|evening)|how far|how body|welcome|thank(s| you)|nice|great|happy|love|well done|congrat|bless|haha|lol|my pleasure|you're welcome|fine,? thank|wonderful|awesome)\b|:\)|😊|😄/i,
};
const ORDER = ['angry', 'scared', 'sad', 'surprised', 'tired', 'serious', 'happy'];
function mood(text) { if (!text) return null; for (const k of ORDER) if (RX[k].test(text)) return k; return null; }
const YES = /\b(yes|yeah|yep|okay|ok\b|sure|right|exactly|true|agreed|alright|let'?s go|deal|of course|good idea|i know|correct)\b/i;
const NO = /\b(no\b|nope|never|don'?t|can'?t|won'?t|not now|forget it|stop|no way|impossible)\b/i;
const GREET = /^\s*(hello|hi\b|hey\b|good (morning|afternoon|evening)|how far|how body|welcome|nice to|bless)/i;

/* ---------------- who is near ---------------- */
function people() {
  const out = [];
  if (okEnt(P.a)) out.push(P.a);
  if (okEnt(Z.partner)) out.push(Z.partner);
  let ns = []; try { ns = Z.npcs() || []; } catch { ns = []; }
  for (const n of ns) if (n && n.vis !== false && okEnt(n) && Math.abs(n.x - P.x) < 28 && Math.abs(n.z - P.z) < 28) out.push(n);
  return out;
}
const duoOther = (e) => (e === P.a ? Z.partner : e === Z.partner ? P.a : null);
const isDuo = (e) => e === P.a || e === Z.partner;

/* ---------------- speech hook ---------------- */
const sayO = Z.say;
Z.say = function (voice, text, actor, name) {
  try { onSay(voice, text, actor); } catch { /* none */ }
  return sayO.apply(this, arguments);
};
function onSay(voice, text, actor) {
  if (!actor || !okEnt(actor) || !text) return;
  const m = mood(text), dur = clamp(2.2 + text.length * 0.055, 2.5, 8);
  if (m) express(actor, m, dur);
  const isQ = /\?\s*$/.test(text);
  const listener = isDuo(actor) ? duoOther(actor) : P.a;
  if (actor.kind === 'npc') {
    lookAt(actor, P, dur); if (GREET.test(text)) { express(actor, 'happy', 3.5); nod(actor); }
    if (P.a) lookAt(P.a, actor, Math.min(dur, 4));
  } else if (listener && hyp(listener.x - actor.x, listener.z - actor.z) < 14) {
    lookAt(actor, listener, dur); lookAt(listener, actor, dur + 0.6);
  }
  if (listener && listener !== actor) {
    if (NO.test(text)) setTimeout(() => shake(listener), 700 + Math.random() * 500);
    else if (YES.test(text) || /\b(thank|good|great|nice)/i.test(text) || (!isQ && Math.random() < 0.4)) setTimeout(() => nod(listener), 600 + Math.random() * 600);
    if (m && m !== 'happy' && listener.nm !== undefined) { const lm = m === 'angry' ? 'serious' : m === 'scared' ? 'scared' : m === 'sad' ? 'sad' : null; if (lm) setTimeout(() => express(listener, lm, 2.5, 0.7), 900); }
  }
  if (NO.test(text) && !isQ) setTimeout(() => shake(actor), 300); else if (YES.test(text)) setTimeout(() => nod(actor), 250);
}

/* phone message arrives: look down at the phone */
const toastO = Z.toast;
if (toastO) Z.toast = function (t) { try { if (typeof t === 'string' && t.codePointAt(0) === 0x1F4AC && okEnt(P.a)) { st(P.a).lookPhone = now() + 2.4; } } catch { /* none */ } return toastO.apply(this, arguments); };

/* ---------------- gaze / head / eyes ---------------- */
const qT = new T.Quaternion(), qP = new T.Quaternion(), qW = new T.Quaternion(), vA = new T.Vector3(), vB = new T.Vector3(), AX_Y = new T.Vector3(0, 1, 0);
// rotate a bone by a rotation given in WORLD space (axis + angle), keeping its parent chain; the bone's own un-rotated pose is remembered so it never piles up
function prep(s, bone) {
  if (!bone) return;
  const lastAfter = s.base.get(bone.uuid + 'a');
  if (lastAfter && bone.quaternion.equals(lastAfter)) bone.quaternion.copy(s.base.get(bone.uuid)); else s.base.set(bone.uuid, bone.quaternion.clone());
}
function worldTurn(s, bone, axis, ang) {
  if (!bone || Math.abs(ang) < 1e-4) return;
  bone.parent.updateWorldMatrix(true, false); bone.parent.getWorldQuaternion(qP);
  qW.setFromAxisAngle(axis, ang);
  // local = P^-1 * W * P * local
  qT.copy(qP).invert().multiply(qW).multiply(qP); bone.quaternion.premultiply(qT);
}
function done(s, bone) { if (bone) s.base.set(bone.uuid + 'a', bone.quaternion.clone()); }
function bones(e) {
  const u = e.g.userData; let c = u.__x51;
  const real = e.__real && e.__real.root && e.__real.root.visible !== false && e.g.userData.inner && e.g.userData.inner.visible === false ? e.__real.root : null;
  if (c && c.real === real && c.u === u) return c;
  c = { u, real, head: null, neck: null, le: null, re: null, morphs: [], heads: [] };
  if (real) {
    c.head = real.getObjectByName('Head'); c.neck = real.getObjectByName('Neck'); c.le = real.getObjectByName('LeftEye'); c.re = real.getObjectByName('RightEye');
    real.traverse((o) => { if (!o.isMesh) return; if (o.morphTargetDictionary && o.morphTargetDictionary.eyeBlinkLeft !== undefined) c.morphs.push(o); if (/^(AvatarHead|Head_Mesh|AvatarEyelashes|Eyelash_Mesh)$/.test(o.name)) c.heads.push(o); });
  } else {
    c.head = u.B.head; c.neck = u.B.neck;
    e.g.traverse((o) => { if (!o.isBone) return; if (/L_FaceEye$/.test(o.name)) c.le = o; else if (/R_FaceEye$/.test(o.name)) c.re = o; });
  }
  u.__x51 = c; return c;
}
function aim(e, s, dt, t) {
  const c = bones(e); if (!c.head) return;
  const u = e.g.userData;
  // choose where to look
  let tgt = null;
  if (s.lookPhone > t) tgt = { x: e.x + Math.sin(e.yaw) * 0.35, y: (e.y || 0) + 1.0, z: e.z + Math.cos(e.yaw) * 0.35 };
  else if (s.look && s.lookUntil > t) tgt = headPos(s.look);
  else if (s.look) s.look = null;
  const want = tgt ? 1 : 0; s.w += (want - s.w) * Math.min(1, dt * 5);
  let wy = 0, wp = 0;
  if (tgt) {
    const dx = tgt.x - e.x, dz = tgt.z - e.z, d = Math.max(0.3, hyp(dx, dz));
    wy = clamp(angDiff(e.yaw, Math.atan2(dx, dz)), -1.15, 1.15); wp = clamp(Math.atan2((e.y || 0) + 1.6 - tgt.y, d), -0.45, 0.6);
  }
  s.yaw += (wy - s.yaw) * Math.min(1, dt * 6); s.pit += (wp - s.pit) * Math.min(1, dt * 6);
  // existing head turn (extras7 / people.js) is already in the anime head; the real head has none
  const cur = !c.real && u.head ? u.head.rotation.y : 0;
  // nod / shake
  const tn = t - s.nodT, ts = t - s.shakeT;
  const nodV = tn < 1.1 ? Math.sin(tn * 11) * Math.exp(-tn * 2.6) * 0.3 : 0;
  const shV = ts < 1.4 ? Math.sin(ts * 12) * Math.exp(-ts * 2.2) * 0.42 : 0;
  // talking bob + mood tilt
  const talkB = u.talk > 0 ? Math.sin(t * 3.4) * 0.035 + Math.sin(t * 5.7) * 0.02 : 0;
  const yawD = (s.yaw - cur * (s.w > 0.02 ? 1 : 0)) * 1 + shV, pitD = s.pit * 0.9 + nodV + talkB + s.pitch;
  const f = new T.Vector3(Math.sin(e.yaw), 0, Math.cos(e.yaw)), r = vA.set(Math.cos(e.yaw), 0, -Math.sin(e.yaw));
  prep(s, c.head); prep(s, c.neck);
  if (c.neck && c.neck !== c.head) { worldTurn(s, c.neck, AX_Y, yawD * 0.4); worldTurn(s, c.neck, r, pitD * 0.35); worldTurn(s, c.head, AX_Y, yawD * 0.6); worldTurn(s, c.head, r, pitD * 0.65); } else { worldTurn(s, c.head, AX_Y, yawD); worldTurn(s, c.head, r, pitD); }
  done(s, c.head); done(s, c.neck);
  // eyes take what the head did not: rest of the yaw/pitch, and straight down for the phone
  const eyeYaw = tgt ? clamp(s.yaw - (cur + yawD) + (s.w > 0.02 ? 0 : 0), -0.5, 0.5) : 0, eyePit = tgt ? clamp(s.pit * 0.6 + (s.lookPhone > t ? 0.35 : 0), -0.35, 0.5) : 0;
  s.eyeY += (eyeYaw - s.eyeY) * Math.min(1, dt * 9); s.eyeP += (eyePit - s.eyeP) * Math.min(1, dt * 9);
  for (const eye of [c.le, c.re]) {
    if (!eye) continue;
    if (!s.rest.has(eye.uuid)) s.rest.set(eye.uuid, eye.quaternion.clone());
    eye.quaternion.copy(s.rest.get(eye.uuid));
    if (Math.abs(s.eyeY) + Math.abs(s.eyeP) > 0.01 && s.w > 0.02) { eye.updateWorldMatrix(true, false); worldTurn(s, eye, AX_Y, s.eyeY); worldTurn(s, eye, r, s.eyeP); }
  }
}

/* ---------------- expressions on the faces ---------------- */
const U51 = { uXI: { value: new T.Matrix4() }, uXR: { value: new T.Matrix4() }, uXM: { value: new T.Matrix3() }, uXE: { value: new T.Vector3() }, uXa: { value: new T.Vector4() }, uXb: { value: new T.Vector4() }, uXs: { value: 1 } };
const SHADER_FN = `
uniform mat4 uXI;uniform mat4 uXR;uniform mat3 uXM;uniform vec3 uXE;uniform vec4 uXa;uniform vec4 uXb;uniform float uXs;
float xG(vec2 p,vec2 c,vec2 s){vec2 q=(p-c)/s;return exp(-dot(q,q));}
vec3 xDisp(vec3 p){
  p/=uXs;
  float front=smoothstep(-0.07,-0.03,p.z);
  if(front<0.001) return vec3(0.0);
  float sx=p.x<0.0?-1.0:1.0, ax=abs(p.x); vec2 q=vec2(ax,p.y);
  float brow=xG(q,vec2(0.034,0.030),vec2(0.030,0.014));
  float inner=smoothstep(0.05,0.012,ax), outer=smoothstep(0.02,0.055,ax);
  float fh=xG(q,vec2(0.03,0.058),vec2(0.05,0.024));
  float dy=brow*(0.013*uXa.x-0.009*uXa.y+0.012*uXa.z*inner-0.007*uXa.z*outer)+fh*0.006*uXa.x-fh*0.003*uXa.y;
  float dx=-sx*brow*0.007*uXa.y*inner;
  float dz=brow*0.004*uXa.y;
  float mc=xG(q,vec2(0.027,-0.07),vec2(0.016,0.013));
  dy+=mc*(0.012*uXa.w-0.010*uXb.x); dx+=sx*mc*0.005*uXa.w;
  float ck=xG(q,vec2(0.042,-0.036),vec2(0.026,0.02)); dy+=ck*0.007*uXa.w;
  float lid=xG(q,vec2(0.032,0.006),vec2(0.022,0.008)); dy-=lid*0.0045*uXb.z;
  float bag=xG(q,vec2(0.032,-0.016),vec2(0.024,0.007)); dy-=bag*0.002*uXb.z;
  return vec3(dx,dy,dz)*front*uXs*1.5;
}`;
function installFace(mat) {
  window.__zuriFx.install(mat, 'x51', (sh) => {
    Object.assign(sh.uniforms, U51);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + SHADER_FN).replace('#include <skinning_vertex>', '#include <skinning_vertex>\n{vec3 xp=(uXI*modelMatrix*vec4(transformed,1.0)).xyz-uXE;vec3 xd=xDisp(xp);transformed+=uXM*(uXR*vec4(xd,0.0)).xyz;}');
  });
}
const mM = new T.Matrix4(), tp = new T.Vector3(), tq = new T.Quaternion(), ts1 = new T.Vector3(), one = new T.Vector3(1, 1, 1);
function faceShader(e, s) {
  const c = bones(e); if (!c.real || !c.head || !c.heads.length || !c.le || !c.re) return;
  const a = s.ch, any = a.browUp + a.knit + a.inner + a.smile + a.frown + a.lid;
  if (any < 0.015 && !c.fxOn) return;
  if (!HIGH()) { U51.uXa.value.set(0, 0, 0, 0); U51.uXb.value.set(0, 0, 0, 0); return; }
  c.head.updateWorldMatrix(true, false); c.head.matrixWorld.decompose(tp, tq, ts1);
  U51.uXI.value.compose(tp, tq, one).invert(); U51.uXR.value.makeRotationFromQuaternion(tq);
  const lp = c.le.getWorldPosition(vA.clone()), rp = c.re.getWorldPosition(vB.clone());
  U51.uXE.value.copy(lp).add(rp).multiplyScalar(0.5).applyMatrix4(U51.uXI.value); U51.uXs.value = clamp(lp.distanceTo(rp) / 0.062, 0.6, 1.5);
  U51.uXa.value.set(a.browUp, a.knit, a.inner, a.smile); U51.uXb.value.set(a.frown, 0, a.lid, 0);
  for (const m of c.heads) { m.updateWorldMatrix(true, false); mM.copy(m.matrixWorld).invert(); U51.uXM.value.setFromMatrix4(mM); installFace([].concat(m.material)[0]); }
  c.fxOn = any > 0.015;
}
function morphsReal(e, s) {
  const c = bones(e); if (!c.real) return; const a = s.ch;
  for (const m of c.morphs) {
    const d = m.morphTargetDictionary, inf = m.morphTargetInfluences, put = (k, v) => { if (d[k] !== undefined && v > 0.001) inf[d[k]] = Math.max(inf[d[k]] || 0, v); };
    put('eyeBlinkLeft', a.blinkHold + a.lid * 0.15); put('eyeBlinkRight', a.blinkHold + a.lid * 0.15);
    put('jawOpen', a.mouthOpen * 0.5); put('viseme_O', a.round * 0.5); put('mouthSmile', a.smile * 0.7);
    put('eyeWideLeft', a.browUp * 0.4); put('eyeWideRight', a.browUp * 0.4); put('browInnerUp', a.inner * 0.8); put('browDownLeft', a.knit * 0.8); put('browDownRight', a.knit * 0.8);
  }
}

/* ---------------- ambient moods + reactions ---------------- */
let px = 0, pz = 0, psp = 0, bumpT = new WeakMap(), fightSeen = 0;
function ambient(e, s, t, dt) {
  if (s.cur && s.until > t) return;
  s.cur = null;
  const u = e.g.userData;
  if (isDuo(e)) {
    if ((S.wanted || 0) > 0) { s.amb = 'serious'; s.ambStr = Math.min(1, 0.4 + 0.15 * S.wanted); }
    else if ((u.exert || 0) > 0.6) { s.amb = 'tired'; s.ambStr = 0.5; }
    else if (S.hour !== undefined && (S.hour >= 23 || S.hour < 4)) { s.amb = 'tired'; s.ambStr = 0.35; }
    else s.amb = null;
  } else s.amb = null;
}
function danger(t) {
  const duo = [P.a, Z.partner].filter(okEnt); if (!duo.length) return;
  let tg = null, dBest = 40;
  if ((S.wanted || 0) > 0) { let cs = []; try { cs = Z.getCops() || []; } catch { cs = []; } for (const c of cs) { if (!c || c.x === undefined) continue; const d = hyp(c.x - P.x, c.z - P.z); if (d < dBest) { dBest = d; tg = c; } } }
  let ns = []; try { ns = Z.npcs() || []; } catch { ns = []; }
  for (const n of ns) { if (!n.m || n.m.k !== 'fight') continue; const d = hyp(n.x - P.x, n.z - P.z); if (d < Math.min(dBest, 25)) { dBest = d; tg = n; } }
  if (!tg) return;
  for (const e of duo) { const s = st(e); if (!(s.lookPhone > t) && !(s.look && s.lookUntil > t + 0.4 && s.lookDanger !== true)) { lookAt(e, tg, 1.2); s.lookDanger = true; } if (e === Z.partner && dBest < 28 && !(s.cur && s.until > t)) express(e, 'scared', 1.6, 0.55); }
}
function bumps(t, dt) {
  const sp = hyp(P.x - px, P.z - pz) / Math.max(dt, 0.001); px = P.x; pz = P.z; psp = psp * 0.7 + sp * 0.3;
  if (S.inCar || S.interior || psp < 1.0) return;
  let ns = []; try { ns = Z.npcs() || []; } catch { ns = []; }
  for (const n of ns) {
    if (!n || !okEnt(n) || n.vis === false || (n.m && n.m.k === 'fight')) continue;
    const d = hyp(n.x - P.x, n.z - P.z); if (d > 0.95) continue;
    const last = bumpT.get(n) || -99; if (t - last < 6) continue; bumpT.set(n, t);
    express(n, 'angry', 3.6); lookAt(n, P, 3.6); setTimeout(() => shake(n), 350);
    if (P.a) { lookAt(P.a, n, 1.2); express(P.a, 'surprised', 0.9, 0.5); }
  }
}

/* ---------------- frame ---------------- */
const prev = Z.update;
Z.update = (dt) => {
  prev && prev(dt);
  if (S.mode !== 'play' || !P.a) return;
  const t = now(); dt = Math.min(dt || 0.016, 0.1);
  try { danger(t); bumps(t, dt); } catch { /* none */ }
  for (const e of people()) {
    try {
      const s = st(e), u = e.g.userData; if (!u) continue;
      ambient(e, s, t, dt);
      const nm = s.cur && s.until > t ? s.cur : s.amb, str = s.cur && s.until > t ? (s.str == null ? 1 : s.str) : (s.ambStr || 0), tab = nm ? EX[nm] : null;
      const k = Math.min(1, dt * (nm ? 7 : 4)); let pit = 0;
      for (const key of CH) { const tv = tab && tab[key] ? tab[key] * str : 0; s.ch[key] += (tv - s.ch[key]) * k; }
      s.pitch += ((tab && tab.pitch ? tab.pitch * str : 0) - s.pitch) * k;
      if (!u.xf) u.xf = {}; for (const key of CH) u.xf[key] = s.ch[key]; for (const key of ['joy', 'sorrow', 'angry', 'surprised', 'blinkHold', 'mouthOpen', 'round']) u.xf[key] = s.ch[key];
      aim(e, s, dt, t);
      if (DESK() && e.__real) { morphsReal(e, s); faceShader(e, s); }
    } catch { /* never break the game for a face */ }
  }
};

window.__extras51 = { EX, NAMES, express, lookAt, nod, shake, mood, st, bones, U51 };
})();
