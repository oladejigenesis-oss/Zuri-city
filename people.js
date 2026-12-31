// PEOPLE: realistic VRM characters for the game (three r128, plain GLTFLoader, no build step).
// Falls back to the low-poly people in gfx.js when the .vrm files cannot load.
const PEOPLE = (() => {
'use strict';
const T = THREE;
const FILES = window.ZURI_LITE ? { B: 'models/lite/sample.vrm', C: 'models/lite/sample_C.vrm' } : { B: 'models/sample.vrm', C: 'models/sample_C.vrm' };
const lib = {};            // key -> { scene, bones:{humanoid:name}, vrm0 }
let ready = false, failed = false;
const lin = (hex) => new T.Color(hex).convertSRGBToLinear();
const SKIN_REF = lin(0xf6cfb2);
const XF0 = { joy: 0, sorrow: 0, angry: 0, surprised: 0, blinkHold: 0, mouthOpen: 0, round: 0 }; // face-expression channels (set by extras51)
const TIEP = [-0.3, 0.39, -2.15, -1.68, 1.3, 0.5]; // left-arm pose for tying the hair (right side mirrors it)

function loadOne(key, url, onProg) {
  return new Promise((resolve, reject) => {
    new T.GLTFLoader().load(url, async (gltf) => {
      try {
        const ext = gltf.parser.json.extensions || {};
        const vrm = ext.VRM; if (!vrm) throw new Error('not a VRM0 file');
        const bones = {};
        for (const h of vrm.humanoid.humanBones) { const n = await gltf.parser.getDependency('node', h.node); bones[h.bone] = n.name; }
        // convert unlit/MToon materials to lit standard ones so they react to sun, shadows and night
        gltf.scene.traverse((o) => {
          if (!o.isMesh) return;
          const conv = (m) => {
            const s = new T.MeshStandardMaterial({ name: m.name, map: m.map || null, color: m.color ? m.color.clone() : new T.Color(1, 1, 1), roughness: 0.82, metalness: 0, side: m.side, transparent: m.transparent, alphaTest: m.alphaTest || 0, opacity: m.opacity, depthWrite: m.depthWrite });
            if (/EyeHighlight|EyeExtra/i.test(m.name)) { s.emissive = new T.Color(1, 1, 1); s.emissiveMap = m.map; s.emissiveIntensity = 0.5; }
            if (/Eye(Iris|White)/i.test(m.name)) { s.emissive = new T.Color(1, 1, 1); s.emissiveMap = m.map; s.emissiveIntensity = 0.28; }
            s.skinning = !!o.isSkinnedMesh; s.morphTargets = !!(o.geometry.morphAttributes && o.geometry.morphAttributes.position);
            m.dispose(); return s;
          };
          o.material = Array.isArray(o.material) ? o.material.map(conv) : conv(o.material);
          o.frustumCulled = false;
        });
        // VRM blend shape groups (blink, mouth vowels, joy, sorrow...) -> morph target index + weight. The face morph targets in these files
        // are numbered, not named, so facial animation must go through this table.
        const blend = {}; try { for (const g of (vrm.blendShapeMaster && vrm.blendShapeMaster.blendShapeGroups) || []) { const k = (g.presetName && g.presetName !== 'unknown' ? g.presetName : g.name || '').toLowerCase(); if (k && g.binds) blend[k] = g.binds.map((b) => ({ index: b.index, weight: (b.weight == null ? 100 : b.weight) / 100 })); } } catch (e) { /* none */ }
        lib[key] = { scene: gltf.scene, bones, blend };
        resolve();
      } catch (e) { reject(e); }
    }, (ev) => onProg && onProg(ev), reject);
  });
}

function load(onProgress) {
  const loaded = {}; const total = {};
  const report = (k) => (ev) => { loaded[k] = ev.loaded; total[k] = ev.total || 14e6; const l = Object.values(loaded).reduce((a, b) => a + b, 0), t = Object.keys(FILES).length * 14.5e6; onProgress && onProgress(Math.min(0.99, l / t)); };
  return Promise.all(Object.entries(FILES).map(([k, u]) => loadOne(k, u, report(k)))).then(() => { ready = true; onProgress && onProgress(1); return true; }).catch((e) => { console.warn('VRM load failed, using simple people:', e); failed = true; return false; });
}

function make(o) {
  if (!ready) return null;
  const key = o.female ? 'B' : 'C';
  const src = lib[key];
  const model = T.SkeletonUtils.clone(src.scene);
  const mats = { skin: [], hair: [], top: [], bottom: [], shoe: [] };
  const faceMeshes = [];
  model.traverse((m) => {
    if (!m.isMesh) return;
    m.castShadow = true; m.receiveShadow = false;
    const arr = Array.isArray(m.material) ? m.material : [m.material];
    const cl = arr.map((x) => x.clone());
    m.material = Array.isArray(m.material) ? cl : cl[0];
    cl.forEach((x) => {
      const n = x.name;
      if (/_SKIN/.test(n)) mats.skin.push(x);
      else if (/HAIR/.test(n)) mats.hair.push(x);
      else if (/Tops/.test(n)) mats.top.push(x);
      else if (/Bottoms/.test(n)) mats.bottom.push(x);
      else if (/Shoes/.test(n)) mats.shoe.push(x);
    });
    if (m.morphTargetDictionary) faceMeshes.push(m);
  });
  const tintSkin = (hex) => { const c = lin(hex); mats.skin.forEach((x) => x.color.setRGB(Math.min(1, c.r / SKIN_REF.r), Math.min(1, c.g / SKIN_REF.g), Math.min(1, c.b / SKIN_REF.b))); };
  const setHair = (hex, grey) => mats.hair.forEach((x) => {
    if (x._map0 === undefined) x._map0 = x.map;
    if (grey) { x.map = null; x.color.copy(lin(hex)); } else { x.map = x._map0; const c = lin(hex); x.color.setRGB(Math.min(1, c.r * 5), Math.min(1, c.g * 5), Math.min(1, c.b * 5)); }
    x.needsUpdate = true;
  });
  const tintCloth = (arr, hex, gain = 1) => arr.forEach((x) => { const c = lin(hex); x.color.setRGB(Math.min(1.4, c.r * gain), Math.min(1.4, c.g * gain), Math.min(1.4, c.b * gain)); });
  tintSkin(o.skin); setHair(o.hair, false); tintCloth(mats.top, o.shirt, 1.5); tintCloth(mats.bottom, o.pants || 0x2b3a5c, 1.3); tintCloth(mats.shoe, 0x2a2420, 1.5);

  const find = (hn) => model.getObjectByName(src.bones[hn]);
  const names = ['hips', 'spine', 'chest', 'neck', 'head', 'leftUpperLeg', 'rightUpperLeg', 'leftLowerLeg', 'rightLowerLeg', 'leftUpperArm', 'rightUpperArm', 'leftLowerArm', 'rightLowerArm', 'leftHand', 'rightHand'];
  const FING = ['IndexProximal', 'IndexIntermediate', 'IndexDistal', 'MiddleProximal', 'MiddleIntermediate', 'MiddleDistal', 'RingProximal', 'RingIntermediate', 'RingDistal', 'LittleProximal', 'LittleIntermediate', 'LittleDistal', 'ThumbProximal', 'ThumbIntermediate', 'ThumbDistal'];
  ['left', 'right'].forEach((sd) => FING.forEach((f) => names.push(sd + f)));
  const B = {}; names.forEach((n) => { B[n] = src.bones[n] ? find(n) : null; });
  const rest = {}; Object.keys(B).forEach((n) => { if (B[n]) rest[n] = B[n].quaternion.clone(); });
  const qx = new T.Quaternion(), qz = new T.Quaternion(), qy = new T.Quaternion(), X = new T.Vector3(1, 0, 0), Y = new T.Vector3(0, 1, 0), Z = new T.Vector3(0, 0, 1);
  const rot = (n, ax, ay, az) => { const b = B[n]; if (!b) return; qx.setFromAxisAngle(X, ax); qy.setFromAxisAngle(Y, ay); qz.setFromAxisAngle(Z, az); b.quaternion.copy(qy).multiply(qx).multiply(qz).multiply(rest[n]); };
  // hair strands (spring-free sway driven by walking speed)
  const hairBones = []; model.traverse((n) => { if (n.isBone && /^HairJoint|J_Sec_.*Hair/i.test(n.name)) { let d = 0, p = n.parent; while (p && /^HairJoint|J_Sec_.*Hair/i.test(p.name)) { d++; p = p.parent; } hairBones.push({ b: n, d, q: n.quaternion.clone(), ph: Math.random() * 6 }); } });

  const root = new T.Group(), inner = new T.Group(); inner.rotation.y = Math.PI; inner.add(model); root.add(inner);
  // stand the feet exactly on the ground: measure the model and lift it so its lowest point is y = 0
  model.updateMatrixWorld(true); const bb = new T.Box3().setFromObject(model); const base = Number.isFinite(bb.min.y) ? -bb.min.y : 0;
  const u = { legL: new T.Object3D(), legR: new T.Object3D(), armL: new T.Object3D(), armR: new T.Object3D(), belly: new T.Object3D(), head: new T.Object3D(), isVRM: true, talk: 0, mood: 0, speed: 0, pose: 'stand', pray: false, armed: false, aim: 0, base };
  u.hairMat = { color: { set(hex) { u._grey = hex === 0xcfcfcf; setHair(hex, u._grey); return { convertSRGBToLinear() {} }; } } };
  u.setHair = setHair; u.tintSkin = tintSkin; u.tintTop = u.setTop = (hex) => tintCloth(mats.top, hex, 1.5); u.tintBottom = u.setBottom = (hex) => tintCloth(mats.bottom, hex, 1.3);
  u.belly.scale.setScalar(0.001); u.inner = inner; u.mats = mats; u.B = B;
  const sc = o.scale || 1; // sizes: baby 0.55 (0.9 m), child 0.7 (1.2 m), teen 0.88, adult 1.0 (1.76 m)
  if (sc < 0.95 && B.head) B.head.scale.setScalar(1 + (1 - sc) * 0.8);            // kids and babies: proportionally bigger head
  // a small pistol that sits in the right hand
  let gun = null; if (B.rightHand) { gun = new T.Group(); const gm = new T.MeshStandardMaterial({ color: 0x1b1d22, roughness: 0.35, metalness: 0.8 }); const bd = new T.Mesh(new T.BoxGeometry(0.025, 0.04, 0.16), gm), gr = new T.Mesh(new T.BoxGeometry(0.022, 0.07, 0.03), gm); gr.position.set(0, -0.05, 0.05); bd.position.set(0, 0, -0.04); gun.add(bd, gr); gun.position.set(0, -0.03, 0); gun.visible = false; B.rightHand.add(gun); u.gun = gun; }
  let blink = 2 + Math.random() * 3, blinkV = 0, t0 = Math.random() * 10, jaw = 0, hipDropCur = 0;
  const hipsRest = B.hips ? B.hips.position.clone() : null;
  const BL = src.blend || {}, ALIAS = { Fcl_EYE_Close: 'blink', Fcl_MTH_A: 'a', Fcl_MTH_I: 'i', Fcl_MTH_U: 'u', Fcl_MTH_E: 'e', Fcl_MTH_O: 'o', Fcl_ALL_Joy: 'joy', Fcl_ALL_Sorrow: 'sorrow', Fcl_ALL_Fun: 'fun', Fcl_ALL_Angry: 'angry', Fcl_ALL_Surprised: 'surprised' };
  const morph = (name, v) => {
    const bs = BL[ALIAS[name] || String(name).toLowerCase()];
    if (bs) { for (const m of faceMeshes) { if (!m.morphTargetInfluences) continue; for (const b of bs) if (b.index < m.morphTargetInfluences.length) m.morphTargetInfluences[b.index] = v * b.weight; } return; }
    for (const m of faceMeshes) { const i = m.morphTargetDictionary[name]; if (i !== undefined) m.morphTargetInfluences[i] = v; }
  };
  const curl = (c, thumb) => ['left', 'right'].forEach((sd) => { const s = sd === 'left' ? 1 : -1; FING.forEach((f, i) => { const k = f.startsWith('Thumb') ? thumb : c * (f.endsWith('Proximal') ? 0.9 : f.endsWith('Intermediate') ? 1.15 : 0.8); rot(sd + f, 0, 0, s * k); }); });

  // lip sync: every spoken word becomes a short run of vowel mouth shapes (A, I, U, E, O) in time with the voice
  const lipQ = []; let lipN = -1, lipFall = 0; const lipCur = { A: 0, I: 0, U: 0, E: 0, O: 0 }; const VMAP = { a: 'A', e: 'E', i: 'I', o: 'O', u: 'U', y: 'I' };
  const lipUpdate = (dt) => {
    if (!(u.talk > 0)) { lipQ.length = 0; let mx = 0; for (const k in lipCur) { lipCur[k] *= Math.max(0, 1 - dt * 14); mx = Math.max(mx, lipCur[k]); } u.vis = mx > 0.02 ? lipCur : null; lipN = u.wordN || 0; return; }
    if ((u.wordN || 0) !== lipN) { lipN = u.wordN || 0; lipFall = 0; lipQ.length = 0; const w = (u.word || '').toLowerCase(), dur = 0.07 + 0.055 * w.length, groups = w.match(/[aeiouy]+|[^aeiouy]+/g) || [], vs = groups.filter((g) => /[aeiouy]/.test(g)), per = dur / Math.max(1, vs.length + 0.5);
      groups.forEach((g) => { if (/[aeiouy]/.test(g)) lipQ.push({ v: VMAP[g[0]] || 'A', t: per, amp: 0.55 + Math.min(0.4, g.length * 0.12) }); else if (/[bmp]/.test(g)) lipQ.push({ v: null, t: 0.045, amp: 0 }); }); lipQ.push({ v: null, t: 0.03, amp: 0 }); }
    let tgt = null; if (lipQ.length) { const c = lipQ[0]; c.t -= dt; tgt = c; if (c.t <= 0) lipQ.shift(); } else if (performance.now() - (u.wordT || 0) > 700) { lipFall += dt; tgt = { v: ['A', 'O', 'E', 'I'][Math.floor(lipFall / 0.13) % 4], amp: 0.55 }; }
    for (const k in lipCur) { const want = tgt && tgt.v === k ? tgt.amp : 0; lipCur[k] += (want - lipCur[k]) * Math.min(1, dt * 22); } u.vis = lipCur;
  };
  u.sync = (dt) => {
    t0 += dt; const P = u.pose, ex = u.exert || 0, br = Math.sin(t0 * (1.6 + ex * 3.4)) * (0.012 + ex * 0.034), sp = u.speed;
    let hipDrop = 0; inner.rotation.x = u.tilt || 0; inner.position.y = base + (u.lift || 0);
    const gunOut = u.armed || u.aim > 0.05; if (gun) gun.visible = !!gunOut;
    if (P === 'sit' || P === 'kneel') {
      hipDrop = P === 'sit' ? 0.43 : 0.46; const k = P === 'sit', pr = u.pray ? 1 : 0;
      rot('leftUpperLeg', k ? 1.5 : 0.05, 0, 0.05); rot('rightUpperLeg', k ? 1.5 : 0.05, 0, -0.05); rot('leftLowerLeg', k ? -1.5 : -2.3, 0, 0); rot('rightLowerLeg', k ? -1.5 : -2.3, 0, 0);
      rot('leftUpperArm', 0.35 + pr * 0.75, 0, 1.0 - pr * 0.55); rot('rightUpperArm', 0.35 + pr * 0.75, 0, -1.0 + pr * 0.55); rot('leftLowerArm', -0.5 - pr * 1.1, 0, 0.1); rot('rightLowerArm', -0.5 - pr * 1.1, 0, -0.1);
      rot('neck', pr ? -0.35 : 0, u.head.rotation.y * 0.5, 0); rot('head', pr ? -0.25 : 0, u.head.rotation.y * 0.5, 0);
    } else if (P === 'sleep') {
      inner.rotation.x = -Math.PI / 2; inner.position.y = 0.16; rot('leftUpperArm', 0, 0, 1.3); rot('rightUpperArm', 0, 0, -1.3);
    } else if (P === 'crawl') {
      inner.rotation.x = 1.2; inner.position.y = 0.3; const s = Math.sin(t0 * 5) * 0.5;
      rot('leftUpperArm', 1.2 + s, 0, 0.3); rot('rightUpperArm', 1.2 - s, 0, -0.3); rot('leftUpperLeg', -0.3 - s, 0, 0); rot('rightUpperLeg', -0.3 + s, 0, 0); rot('leftLowerLeg', -1.2, 0, 0); rot('rightLowerLeg', -1.2, 0, 0); rot('neck', -0.9, 0, 0);
    } else if (P === 'swim') {
      // freestyle: body flat on the water, arms circle, legs flutter, head turns to breathe
      inner.rotation.x = 1.38; inner.position.y = 0.22; const ph = t0 * (2.6 + sp * 5), s1 = Math.sin(ph), c1 = Math.cos(ph), fl = Math.sin(ph * 2.4);
      rot('leftUpperArm', 2.5 + s1 * 1.2, 0, 0.18); rot('rightUpperArm', 2.5 - s1 * 1.2, 0, -0.18); rot('leftLowerArm', -0.2 - Math.max(0, c1) * 0.9, 0, 0); rot('rightLowerArm', -0.2 - Math.max(0, -c1) * 0.9, 0, 0);
      rot('leftUpperLeg', -0.1 + fl * 0.32, 0, 0.04); rot('rightUpperLeg', -0.1 - fl * 0.32, 0, -0.04); rot('leftLowerLeg', 0.25 + Math.max(0, -fl) * 0.3, 0, 0); rot('rightLowerLeg', 0.25 + Math.max(0, fl) * 0.3, 0, 0);
      rot('spine', -0.15, 0, 0); rot('neck', -0.95, Math.sin(ph * 0.5) * 0.5, 0); rot('head', -0.1, Math.sin(ph * 0.5) * 0.4, 0);
    } else {
      rot('leftUpperLeg', -u.legL.rotation.x, 0, 0); rot('rightUpperLeg', -u.legR.rotation.x, 0, 0);
      rot('leftLowerLeg', Math.max(0, u.legL.rotation.x) * 0.9, 0, 0); rot('rightLowerLeg', Math.max(0, u.legR.rotation.x) * 0.9, 0, 0);
      if (P === 'carry') { rot('leftUpperArm', 0.95, 0, 0.55); rot('rightUpperArm', 0.95, 0, -0.55); rot('leftLowerArm', -1.2, 0, 0.3); rot('rightLowerArm', -1.2, 0, -0.3); }
      else if (P === 'hold') { rot('leftUpperArm', 0.9, 0, 0.35); rot('rightUpperArm', 0.9, 0, -0.35); rot('leftLowerArm', -0.5, 0, 0.1); rot('rightLowerArm', -0.5, 0, -0.1); }
      else if (P === 'handsup') { rot('leftUpperArm', 0, 0, 1.22 - 2.4); rot('rightUpperArm', 0, 0, -1.22 + 2.4); rot('leftLowerArm', 0, 0, 0.5); rot('rightLowerArm', 0, 0, -0.5); }
      else {
        const a = u.aim; rot('leftUpperArm', -u.armL.rotation.x + a * 1.3, 0, 1.12 - a * 0.7); rot('rightUpperArm', -u.armR.rotation.x * (1 - a) + a * 1.5, 0, -1.12 + a * 1.05);
        rot('leftLowerArm', a * -0.7, 0, 0.12 + a * 0.2); rot('rightLowerArm', 0, 0, -0.12);
      }
      if (u.wipe > 0.01 && !(u.aim > 0.05) && P === 'stand') { const w = u.wipe, sw = Math.sin(t0 * 13) * 0.14 * w; rot('rightUpperArm', -2.6 * w, 0, -1.12 * (1 - w) - 2.0 * w + sw); rot('rightLowerArm', -2.25 * w, -1.6 * w, -0.12 + sw * 0.5); } // elbow up, hand to the forehead (found by measuring the hand-to-forehead distance)
      if (u.tie > 0.01 && !(u.aim > 0.05) && P === 'stand') { const w = u.tie, q = u.tieP || TIEP, sw = Math.sin(t0 * 10) * 0.05 * w; rot('leftUpperArm', q[0] * w, q[1] * w, 1.12 * (1 - w) + q[2] * w); rot('leftLowerArm', q[3] * w, q[4] * w + sw, 0.12 * (1 - w) + q[5] * w); rot('rightUpperArm', q[0] * w, -q[1] * w, -1.12 * (1 - w) - q[2] * w); rot('rightLowerArm', q[3] * w, -q[4] * w - sw, -0.12 * (1 - w) - q[5] * w); } // both hands up behind the head: tying the hair
      rot('spine', br, 0, 0); rot('chest', br * 1.5, 0, 0); rot('neck', u.wipe > 0.01 ? -0.18 * u.wipe : 0, u.head.rotation.y * 0.5, 0); rot('head', u.wipe > 0.01 ? -0.12 * u.wipe : 0, u.head.rotation.y * 0.5, 0);
      if (P === 'crouch' || P === 'land') {
        // knees bent, back leaning forward; a landing is the same squat that eases back up
        const q = P === 'land' ? Math.min(1, u.squat || 0) : 1; hipDrop = (P === 'land' ? 0.36 : 0.42) * q;
        rot('leftUpperLeg', 1.1 * q - u.legL.rotation.x * 0.5, 0, 0.07); rot('rightUpperLeg', 1.1 * q - u.legR.rotation.x * 0.5, 0, -0.07);
        rot('leftLowerLeg', -1.75 * q + Math.max(0, u.legL.rotation.x) * 0.5, 0, 0); rot('rightLowerLeg', -1.75 * q + Math.max(0, u.legR.rotation.x) * 0.5, 0, 0);
        rot('spine', 0.32 * q + br, 0, 0); rot('chest', 0.18 * q, 0, 0); rot('neck', -0.22 * q, u.head.rotation.y * 0.5, 0);
        if (P === 'land' && !(u.aim > 0.05)) { rot('leftUpperArm', 0.5 * q, 0, 0.75); rot('rightUpperArm', 0.5 * q, 0, -0.75); }
      } else if (P === 'air') {
        // jump: knees tuck going up, legs reach for the ground coming down, arms swing up
        const k = u.air || 0, up = Math.max(0, -k), dn = Math.max(0, k); hipDrop = 0.05 + up * 0.08;
        rot('leftUpperLeg', 0.95 - dn * 0.55, 0, 0.05); rot('rightUpperLeg', -0.3 + dn * 0.2, 0, -0.05); rot('leftLowerLeg', -1.25 + dn * 0.9, 0, 0); rot('rightLowerLeg', -0.55, 0, 0);
        if (!(u.aim > 0.05)) { rot('leftUpperArm', -2.0 * up - 0.5, 0, 0.55); rot('rightUpperArm', -2.0 * up - 0.5, 0, -0.55); rot('leftLowerArm', -0.35, 0, 0.1); rot('rightLowerArm', -0.35, 0, -0.1); }
        rot('spine', 0.12 + dn * 0.05, 0, 0);
      } else if (P === 'climb') {
        // vault: hands reach over the obstacle, one knee drives up
        const k = u.climb || 0; hipDrop = 0.1 + Math.sin(k * Math.PI) * 0.12; inner.rotation.x = 0.28 * Math.sin(k * Math.PI);
        rot('leftUpperArm', -1.9, 0, 0.35); rot('rightUpperArm', -1.9, 0, -0.35); rot('leftLowerArm', -0.25, 0, 0.1); rot('rightLowerArm', -0.25, 0, -0.1);
        rot('leftUpperLeg', 1.35 - k * 0.7, 0, 0.05); rot('rightUpperLeg', -0.2 + k * 0.3, 0, -0.05); rot('leftLowerLeg', -1.5 + k * 0.9, 0, 0); rot('rightLowerLeg', -0.5, 0, 0);
        rot('spine', 0.3, 0, 0);
      }
    }
    curl(P === 'sit' || P === 'kneel' ? 0.28 : 0.4, 0.22); if (u.pray) curl(0.1, 0.1);
    hipDropCur += (hipDrop - hipDropCur) * Math.min(1, dt * 12);
    if (hipsRest && B.hips) B.hips.position.set(hipsRest.x, hipsRest.y - hipDropCur, hipsRest.z);
    const pg = u.belly.scale.x > 0.5; if (B.spine) B.spine.scale.set(pg ? 1.04 : 1, 1, pg ? 1.25 : 1);
    // hair flows back and flutters when moving
    const wd = u.wind || 0; for (const h of hairBones) { const f = (1 + h.d * 0.7) * 0.08, ax = -(sp * 0.9) * f * 1.6 + Math.sin(t0 * 2 + h.ph) * 0.01 - wd * f * 0.9 * (0.65 + 0.35 * Math.sin(t0 * 1.7 + h.ph)), az = Math.sin(t0 * 9 + h.ph + h.d) * f * sp * 0.9 + Math.sin(t0 * (3 + wd * 3) + h.ph + h.d * 0.8) * f * wd * 0.55; qx.setFromAxisAngle(X, ax); qz.setFromAxisAngle(Z, az); h.b.quaternion.copy(qx).multiply(qz).multiply(h.q); }
    blink -= dt; if (blink < 0) { blinkV = 1; blink = (2.5 + Math.random() * 3.5) / (1 + (u.bright || 0) * 1.3 + ex * 0.8); } blinkV = Math.max(0, blinkV - dt * 7);
    const xf = u.xf || XF0; morph('Fcl_EYE_Close', Math.max(Math.sin(blinkV * Math.PI), u.eyesShut || 0, u.squint || 0, xf.blinkHold)); morph('Fcl_ALL_Fun', (u.squint || 0) * 0.3);
    jaw += (u.talk - jaw) * Math.min(1, dt * 14); lipUpdate(dt); if (u.vis) { morph('Fcl_MTH_A', Math.max(u.vis.A, xf.mouthOpen * 0.5)); morph('Fcl_MTH_I', u.vis.I); morph('Fcl_MTH_U', u.vis.U); morph('Fcl_MTH_E', u.vis.E); morph('Fcl_MTH_O', Math.max(u.vis.O, xf.round * 0.6)); } else { morph('Fcl_MTH_A', Math.max(xf.mouthOpen * 0.5, ex > 0.05 ? ex * 0.2 * (0.5 + 0.5 * Math.sin(t0 * (4 + ex * 4))) : 0)); morph('Fcl_MTH_I', 0); morph('Fcl_MTH_U', 0); morph('Fcl_MTH_E', 0); morph('Fcl_MTH_O', xf.round * 0.6); }
    morph('Fcl_ALL_Joy', Math.max(u.mood > 0 ? u.mood : 0, xf.joy)); morph('Fcl_ALL_Sorrow', Math.max(u.mood < 0 ? -u.mood : 0, xf.sorrow)); morph('Fcl_ALL_Angry', xf.angry); morph('Fcl_ALL_Surprised', xf.surprised);
  };
  u.morph = morph; u.blendKeys = Object.keys(BL); u.sync(0.016);
  root.userData = u; root.scale.setScalar(sc);
  return root;
}
return { load, make, get ready() { return ready; }, get failed() { return failed; } };
})();
