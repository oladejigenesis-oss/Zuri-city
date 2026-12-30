// ZURI CITY: screens, HUD, GPS, missions (friend's house, bank, home), bank interior, police.
(() => {
'use strict';
const T = THREE, $ = (s) => document.querySelector(s);
const { rnd, angDiff, pick, clamp, lerp, hyp, S, P, cam, touch } = Z;
const GIRLS = ['Vicky', 'Ada', 'Zara', 'Amara', 'Faith', 'Chiamaka'], BOYS = ['David', 'Jayden', 'Michael', 'Chinedu', 'Kelvin', 'Zion'];
const SKINS = [0xc68a5e, 0xa8714a, 0x8d5a3a, 0x6b4128, 0x4a2c1a];
const load = (k, d) => { try { return JSON.parse(localStorage.getItem('zuri_' + k)) ?? d; } catch { return d; } }, save = (k, v) => { try { localStorage.setItem('zuri_' + k, JSON.stringify(v)); } catch { /* private mode */ } };
const sleep = (s) => new Promise((r) => setTimeout(r, s * 1000));
const fade = async (on, s = 0.6) => { const f = $('#fade'); f.style.transition = `opacity ${s}s`; f.classList.toggle('on', on); await sleep(s + 0.05); };
const myVoice = () => (S.gender === 'girl' ? 'girl' : 'boy');

/* ================================================= start screen */
function setupStart() {
  let gender = load('gender', 'girl'), name = load('name', ''), skin = load('skin', SKINS[3]);
  const names = $('#names'), nameIn = $('#nameIn'), sel = $('#voiceSel');
  const drawNames = () => { names.innerHTML = ''; (gender === 'girl' ? GIRLS : BOYS).forEach((n) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.className = name === n && !nameIn.value ? 'on' : ''; b.onclick = () => { name = n; nameIn.value = ''; drawNames(); }; names.appendChild(b); }); };
  const pickG = () => { document.querySelectorAll('#gender button').forEach((b) => b.classList.toggle('on', b.dataset.g === gender)); const list = gender === 'girl' ? GIRLS : BOYS; if (!list.includes(name) && !nameIn.value) name = list[3]; drawNames(); };
  document.querySelectorAll('#gender button').forEach((b) => { b.onclick = () => { gender = b.dataset.g; pickG(); }; });
  nameIn.oninput = () => { if (nameIn.value.trim()) { name = nameIn.value.trim(); } drawNames(); };
  const sk = $('#skins'); SKINS.forEach((c) => { const i = document.createElement('i'); i.style.background = '#' + c.toString(16).padStart(6, '0'); i.className = c === skin ? 'on' : ''; i.onclick = () => { skin = c; [...sk.children].forEach((x) => x.classList.toggle('on', x === i)); }; sk.appendChild(i); });
  const fillVoices = () => { const l = VOICE.list(); sel.innerHTML = '<option value="">Auto (best natural voice)</option>' + l.map((v) => `<option>${v}</option>`).join(''); const saved = load('voice', ''); if (saved && l.includes(saved)) sel.value = saved; }; fillVoices(); if ('speechSynthesis' in window) speechSynthesis.addEventListener('voiceschanged', fillVoices);
  $('#voiceTest').onclick = () => { VOICE.choose(sel.value); SFX.init(); VOICE.speak(gender === 'girl' ? 'girl' : 'boy', `Hello, I am ${name || 'ready'}. Welcome to Zuri City.`); };
  pickG();
  $('#startBtn').onclick = async () => {
    S.gender = gender; S.name = (nameIn.value.trim() || name || (gender === 'girl' ? 'Amara' : 'Kelvin')).slice(0, 14); S.skin = skin; VOICE.choose(sel.value); save('gender', gender); save('name', S.name); save('skin', skin); save('voice', sel.value);
    SFX.init(); SFX.click(); if (touch) { try { await document.documentElement.requestFullscreen(); } catch { /* not allowed */ } try { await screen.orientation.lock('landscape'); } catch { /* not supported */ } }
    $('#start').hidden = true; showTutorial();
  };
}
function showTutorial() {
  S.mode = 'tut'; const t = $('#tut'); t.hidden = false; $(touch ? '#tutPhone' : '#tutPc').classList.add('hl'); let n = 10; $('#tutCount').textContent = n;
  const done = () => { clearInterval(iv); t.hidden = true; beginGame(); }; const iv = setInterval(() => { n--; $('#tutCount').textContent = n; if (n <= 0) done(); }, 1000); $('#tutGo').onclick = done;
}

/* ================================================= game start and mission chain */
let mission = null, route = null, routeT = 0, hintT = 0, started = false, turnSaid = '', lastArea = '';
const door = (id) => Z.city.doors.find((d) => d.id === id);
const MISSIONS = {
  friend: { text: "Go to Chidi's House", door: 'friend' }, bank: { text: 'Go to Zuri Central Bank', door: 'bank', hint: 'Be quiet inside. No running, no shooting.' }, home: { text: 'Go back Home', door: 'home' },
};
let storyId = 'friend';
Z.setWaypoint = (x, z, text) => { mission = { id: 'wp', text: text || 'Waypoint', target: { x, z }, d: null }; route = NAV.setRoute({ x: P.x, z: P.z }, mission.target); routeT = 0; turnSaid = ''; };
Z.clearWaypoint = () => { if (mission && mission.id === 'wp') setMission(storyId); };
Z.storyId = () => storyId; Z.isWaypoint = () => !!(mission && mission.id === 'wp');
function setMission(id) {
  if (id && MISSIONS[id]) storyId = id;
  mission = id ? { id, ...MISSIONS[id] } : null; if (mission) { const d = door(mission.door); mission.target = { x: d.x, z: d.z }; mission.d = d; route = NAV.setRoute({ x: P.x, z: P.z }, mission.target); } else { NAV.setRoute(null); route = null; }
  routeT = 0; turnSaid = '';
}
async function beginGame() {
  Z.setPlayerLook(); const hd = Z.city.homeDoor; Z.teleport(hd.x, hd.z + 2.2, Math.PI); P.y = Z.groundY(); cam.yaw = Math.PI; cam.pitch = 0.3; S.hour = 9; S.mode = 'play'; S.money = 100; S.wanted = 0; S.ammo = 12; S.reserve = 60; started = true;
  $('#hud').hidden = false; if (touch) $('#touch').hidden = false; setMission('friend');
  $('#followHint').hidden = false; hintT = 14; Z.toast('Welcome to Zuri City, ' + S.name + '!', 'good'); SFX.chime();
  setTimeout(() => Z.say('friend', `${S.name}, come to my house. It is important. Just follow the yellow line.`, null, 'Chidi (phone)'), 1200);
}

/* ================================================= interaction */
function nearTargetDoor() { if (!mission || !mission.d || S.interior) return null; const d = mission.d; return hyp(P.x - d.x, P.z - d.z) < 5.5 ? d : null; }
Z.interact = () => {
  if (S.mode !== 'play' || Z.frozen) return; SFX.click();
  if (S.interior === 'bank') return bankInteract();
  if (S.inCar) return Z.exitCar();
  const d = nearTargetDoor(); if (d) { if (mission.id === 'friend') return friendScene(); if (mission.id === 'bank') return enterBank(); if (mission.id === 'home') return finishGame(); }
  const c = Z.nearestCar(); if (c && hyp(c.x - P.x, c.z - P.z) < 4.2) { if (!Z.canEnter || Z.canEnter(c)) return Z.enterCar(c); if (!Z.nearestNpc(3.2)) return Z.toast('That car is not yours. Use your own car.', 'warn'); }
  const n = Z.nearestNpc(3.2); if (n) { n.talkT = 3.5; Z.say(n.female ? 'npcf' : 'npcm', pick(n.female ? ['Hello! Lovely day in Zuri City, abi?', 'Hi! Please take care on the road.', 'Good day. Have you been to the beach?'] : ['How far? Everything dey fine?', 'Good day, my friend. Zuri City is a big place o!', 'Abeg, mind the traffic. These drivers are crazy.']), n, n.female ? 'Woman' : 'Man'); }
};
function promptText() {
  if (S.interior === 'bank') { if (bank.alarm) return ''; if (!bank.bag && hyp(P.x - bank.bagPos.x, P.z - bank.bagPos.z) < 2.4) return '<b>E</b> Take the cash bag'; if (bank.bag && hyp(P.x - bank.exit.x, P.z - bank.exit.z) < 2.8) return '<b>E</b> Leave the bank'; return ''; }
  if (S.inCar) return '<b>E</b> Get out';
  const d = nearTargetDoor(); if (d) return '<b>E</b> ' + (mission.id === 'friend' ? "Knock and enter Chidi's house" : mission.id === 'bank' ? 'Enter the bank quietly' : 'Go inside your home');
  const c = Z.nearestCar(); if (c && hyp(c.x - P.x, c.z - P.z) < 4.2 && (!Z.canEnter || Z.canEnter(c))) return '<b>E</b> Drive this car'; const n = Z.nearestNpc(3.2); if (n) return '<b>E</b> Talk'; return '';
}

/* ================================================= cutscene helpers */
const SKIP = { skip: true }; let pend = [], cutAbort = false;
const cwait = (s) => new Promise((res, rej) => { if (cutAbort) return rej(SKIP); const p = { rej, t: setTimeout(() => { pend = pend.filter((x) => x !== p); res(); }, s * 1000) }; pend.push(p); });
const csay = async (voice, actor, text, name) => { if (cutAbort) throw SKIP; await Z.say(voice, text, actor, name); if (cutAbort) throw SKIP; await cwait(0.25); };
const ccam = (pos, at, k = 2.2, snap = false) => { const v = new T.Vector3(...pos), a = new T.Vector3(...at); if (snap || !cam.fix) { Z.camera.position.copy(v); } cam.fix = { pos: v, at: a, k }; if (snap) { Z.camSnap(a); } };
Z.camSnap = (a) => { Z.camera.lookAt(a); };
async function runCut(fn) {
  cutAbort = false; Z.frozen = true; S.mode = 'cut'; $('#cutbar').hidden = false; $('#hud').hidden = true; $('#touch').hidden = true; $('#followHint').hidden = true; $('#skipCut').onclick = () => { cutAbort = true; pend.forEach((p) => { clearTimeout(p.t); p.rej(SKIP); }); pend = []; VOICE.stop(); };
  try { await fn(); } catch (e) { if (e !== SKIP) console.error(e); }
  VOICE.stop(); $('#sub').classList.remove('on'); $('#cutbar').hidden = true; cam.fix = null; Z.frozen = false; $('#hud').hidden = false; if (touch) $('#touch').hidden = false;
}

/* ================================================= scene 1: Chidi's house (self-action) */
let houseSet = null;
async function friendScene() {
  await fade(true, 0.5); if (S.inCar) Z.exitCar();
  const HX = 900, HZ = 0, FY = 0.2; if (!houseSet) houseSet = ZW.house(Z.scene, HX, HZ);
  const chidi = Z.person({ female: false, skin: 0x7a4a30, shirt: 0xf2c14e, hair: 0x15110f, pants: 0x2b3a5c, scale: 1.02 }); chidi.nm = 'Chidi'; chidi.place(HX + 4.6, HZ + 0.4, 0.2); chidi.y = FY; chidi.sync();
  const me = Z.pa; me.nm = S.name; me.g.visible = true; me.u.armed = false; me.u.aim = 0; me.place(HX + 1.6, HZ - 3.6, 0); me.y = FY; me.sync();
  const savedHour = S.hour; S.hour = 11.2; Z.fx.update(S.hour, { x: HX, y: 0, z: HZ }, 0.01);
  Z.hideCity && Z.hideCity(true);
  await runCut(async () => {
    ccam([HX + 0.5, 1.7, HZ + 8.5], [HX + 3, 1.3, HZ - 1.5], 3, true); await fade(false, 0.7); SFX.door();
    const walkTo = (a, tx, tz, spd = 1.5) => new Promise((res) => { const iv = setInterval(() => { if (cutAbort) { clearInterval(iv); return res(); } const dx = tx - a.x, dz = tz - a.z, d = hyp(dx, dz), dt = 0.033; if (d < 0.1) { clearInterval(iv); a.walkAnim(0, dt); return res(); } a.yaw = Math.atan2(dx, dz); a.x += dx / d * spd * dt; a.z += dz / d * spd * dt; a.sync(); a.walkAnim(spd, dt); }, 33); });
    const face = (a, b) => { a.yaw = Math.atan2(b.x - a.x, b.z - a.z); a.sync(); };
    const stepper = setInterval(() => { if (!cutAbort && Math.abs(me.u.speed) > 0.1) SFX.footstep('floor'); }, 480);
    csay('friend', chidi, `Ah! ${S.name}! My guy! You came on time!`, 'Chidi'); await walkTo(me, HX + 2.9, HZ + 1.2, 1.4); face(chidi, me); face(me, chidi); await cwait(1.2);
    ccam([HX + 3.6, 1.55, HZ + 5.6], [HX + 3.7, 1.4, HZ + 0.8], 1.4);
    await csay(myVoice(), me, 'Chidi, your message sounded serious. What is happening?', S.name);
    await csay('friend', chidi, 'Listen carefully. You know Zuri Central Bank? The big one on Bank Avenue?', 'Chidi');
    await csay(myVoice(), me, 'Of course. Everybody knows it.', S.name);
    ccam([HX + 5.2, 1.5, HZ + 3.4], [HX + 4.6, 1.5, HZ + 0.4], 1.6);
    await csay('friend', chidi, 'Tonight the vault door is open for maintenance. One bag of cash is sitting inside, and only two guards are watching the hall.', 'Chidi');
    ccam([HX + 2.4, 1.5, HZ + 3.6], [HX + 2.9, 1.5, HZ + 1.2], 1.6); me.u.mood = -0.4;
    await csay(myVoice(), me, 'Chai! Chidi, are you mad? That is a robbery!', S.name);
    chidi.u.mood = 0.3; await csay('friend', chidi, 'Calm down, my friend. No noise, no running, no gun. You walk in quietly like a customer, take the bag, and walk out.', 'Chidi');
    await csay(myVoice(), me, 'And if the guards hear me?', S.name);
    ccam([HX + 5.0, 1.5, HZ + 3.2], [HX + 4.6, 1.55, HZ + 0.4], 1.6);
    await csay('friend', chidi, 'Then the alarm will sound, and the police will be on you in seconds. So stay quiet. Walk. Do not run. Do not shoot.', 'Chidi');
    me.u.mood = 0; await csay(myVoice(), me, 'Hmm. Okay. Quiet it is.', S.name);
    await csay('friend', chidi, 'Good. Take the blue car outside if you want. I will wait for you at your house. Go, and be careful.', 'Chidi');
    clearInterval(stepper); await fade(true, 0.6);
  });
  Z.hideCity && Z.hideCity(false); chidi.g.visible = false; Z.scene.remove(chidi.g);
  S.hour = savedHour; const d = door('friend'); Z.teleport(d.x, d.z + 2.5, Math.PI); me.u.mood = 0; me.u.armed = true; Z.pa.yaw = Math.PI; S.mode = 'play';
  setMission('bank'); await fade(false, 0.6); Z.toast('New mission: Zuri Central Bank', 'good'); SFX.chime(); Z.say(myVoice(), 'Okay, the bank. Quiet, quiet. No noise.', Z.pa, S.name);
}

/* ================================================= scene 2: bank interior, stealth */
const bank = { built: false, alarm: false, bag: false, guards: [], extra: [], boxes: [], circles: [] }, BX = 1500, BZ = 0;
function buildBank() {
  if (bank.built) return; bank.built = true; const sc = Z.scene, g = new T.Group(); sc.add(g); const S0 = GFX.std, lin = GFX.lin;
  const mk = (w, h, d, mat, x, y, z, solid = true) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat); m.position.set(BX + x, y, BZ + z); m.castShadow = true; m.receiveShadow = true; g.add(m); if (solid) bank.boxes.push({ x: BX + x, z: BZ + z, hw: w / 2, hd: d / 2 }); return m; };
  const wall = S0(0xe9e2d0, 0.9), floorM = new T.MeshStandardMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#9d9a92'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#76736c'; x.fillRect(0, 0, 64, 64); x.fillRect(64, 64, 64, 64); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(12, 8); t.encoding = T.sRGBEncoding; return t; })(), roughness: 0.35 }), steel = S0(0x9aa3ad, 0.3, 0.8), wood = S0(0x4a3020, 0.55), gold = S0(0xe8c15a, 0.3, 0.8);
  mk(24, 0.2, 16, floorM, 0, 0.1, 0, false); mk(24, 0.3, 16, S0(0xf4f4f4, 0.9), 0, 4.6, 0, false); mk(7, 0.2, 6, S0(0x555a62, 0.5), -8, 0.1, -11, false); mk(7, 0.3, 6, S0(0x333, 0.9), -8, 4.6, -11, false);
  mk(0.6, 4.6, 16.6, wall, -12.3, 2.3, 0); mk(0.6, 4.6, 16.6, wall, 12.3, 2.3, 0); mk(17, 4.6, 0.6, wall, 3.5, 2.3, -8.3); mk(0.6, 4.6, 6, steel, -11.3, 2.3, -11); mk(0.6, 4.6, 6, steel, -4.7, 2.3, -11); mk(7, 4.6, 0.6, steel, -8, 2.3, -14.3);
  mk(3.2, 4.6, 0.6, wall, -10.9, 2.3, 8.3); mk(18.5, 4.6, 0.6, wall, 2.75, 2.3, 8.3);       // south wall with a door gap at x -9.3..-6.4
  mk(2.9, 0.6, 0.6, wall, -7.85, 4.3, 8.3, false);
  const lg = ZW.sign('ZURI CENTRAL BANK', 7, 1.2, '#0e3b2e', '#e8c15a'); lg.position.set(BX + 5, 3.4, BZ - 7.95); g.add(lg);
  mk(11, 1.1, 1.0, wood, 6, 0.65, -3.2); mk(11, 0.08, 1.3, S0(0x2a2d33, 0.4), 6, 1.24, -3.2, false);
  [3, 8].forEach((x) => { mk(0.9, 0.5, 0.06, S0(0x111111, 0.3), BX * 0 + x, 1.6, -3.6, false); });
  [[-1, 4.2], [4, 4.8], [9, 1.2]].forEach(([x, z]) => mk(2.2, 0.5, 0.7, wood, x, 0.45, z));
  const vd = mk(0.5, 3.4, 0.5, steel, -4.7, 2.2, -8.2, false); vd.scale.set(0.5, 1, 6); for (let k = 0; k < 3; k++) mk(0.15, 0.15, 5.6, gold, -11.0, 1 + k * 0.9, -11, false);
  // the cash bag
  const bagG = new T.Group(); const bm = new T.Mesh(new T.SphereGeometry(0.42, 14, 10), S0(0x1a1a1a, 0.7)); bm.scale.set(1, 0.8, 0.8); bm.position.y = 0.45; const dl = ZW.sign('$', 0.5, 0.5, '#111', '#8dff8d', 'bold 300px sans-serif'); dl.position.set(0, 0.5, 0.35); bagG.add(bm, dl); bagG.position.set(BX - 8, 0.2, BZ - 12.4); g.add(bagG); bank.bagMesh = bagG; bank.bagPos = { x: BX - 8, z: BZ - 12.4 };
  mk(1.6, 0.2, 1.6, S0(0x555a62, 0.5), -8, 0.3, -12.4, false);
  const beam = new T.Mesh(new T.CylinderGeometry(0.6, 0.6, 5, 16, 1, true), new T.MeshBasicMaterial({ color: new T.Color(2.4, 1.9, 0.2), transparent: true, opacity: 0.3, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide })); beam.position.set(BX - 8, 2.7, BZ - 12.4); g.add(beam); bank.beam = beam;
  bank.exit = { x: BX - 7.85, z: BZ + 7.2 }; const exitBeam = beam.clone(); exitBeam.material = beam.material.clone(); exitBeam.position.set(bank.exit.x, 2.7, BZ + 7.2); exitBeam.visible = false; g.add(exitBeam); bank.exitBeam = exitBeam;
  [[BX - 2, 4.2], [BX + 4, 3.6], [BX + 8, 3.6]].forEach(([x, y]) => { const l = new T.PointLight(0xfff0d0, 2.6, 24, 1.2); l.position.set(x, y, BZ - 1 + (x > BX + 2 ? 0 : 2)); g.add(l); });
  const lv = new T.PointLight(0xffe8b0, 1.2, 14, 1.4); lv.position.set(BX - 8, 3.6, BZ - 11); g.add(lv);
  const hemi = new T.HemisphereLight(0xfff4e0, 0x8a8478, 0.85); hemi.visible = false; g.add(hemi); bank.hemi = hemi; bank.group = g;
  // people: two guards, two tellers, two customers
  const mkp = (female, shirt, x, z, yaw, name) => { const e = Z.person({ female, skin: pick([0x8d5a3a, 0x6b4128, 0x4a2c1a]), shirt, hair: 0x15110f, pants: 0x2d3340, scale: 1 }); e.nm = name; e.place(BX + x, BZ + z, yaw); e.y = 0.2; e.sync(); e.g.visible = false; return e; };
  const gA = mkp(false, 0x3a5fae, 1, 5.6, Math.PI / 2, 'Guard'), gB = mkp(false, 0x3a5fae, -2, -4, 0, 'Guard');
  gA.pts = [[BX - 1.5, BZ + 5.8], [BX + 9, BZ + 5.8]]; gB.pts = [[BX - 2, BZ - 5.5], [BX - 2, BZ + 2.2]]; gA.pi = 1; gB.pi = 1; gA.spd = 1.2; gB.spd = 1.0; gA.kind = gB.kind = 'guard'; bank.guards = [gA, gB]; gA.u.armed = gB.u.armed = true;
  const t1 = mkp(true, 0xb3262e, 4, -5.3, 0, 'Teller'), t2 = mkp(false, 0xb3262e, 8.5, -5.3, 0, 'Teller'), c1 = mkp(true, 0xf2c14e, 4.2, -1.6, Math.PI, 'Customer'), c2 = mkp(false, 0x2f9a55, 8.4, -1.4, Math.PI, 'Customer');
  bank.extra = [t1, t2, c1, c2]; [t1, t2, c1, c2].forEach((e) => { e.kind = 'static'; e.r = 0.45; });
}
async function enterBank() {
  await fade(true, 0.5); buildBank(); if (S.inCar) Z.exitCar(); SFX.door();
  S.interior = 'bank'; bank.cops = bank.cops || []; bank.cops.forEach((e) => { e.g.visible = false; }); bank.guards = bank.guards.slice(0, 2); bank.alarm = false; bank.bag = false; bank.t = 0; bank.noiseT = 0; bank.bagMesh.visible = true; bank.beam.visible = true; bank.exitBeam.visible = false; bank.guards.forEach((e, i) => { e.g.visible = true; e.place(e.pts[0][0], e.pts[0][1], 0); e.u.talk = 0; e.chase = false; e.pi = 1; e.caught = 0; });
  bank.extra.forEach((e) => { e.g.visible = true; }); Z.extra = bank.extra.concat(bank.guards);
  Z.setWorld({ boxes: bank.boxes, circles: bank.circles }); Z.hideCity && Z.hideCity(true); NAV.setRoute(null); P.x = BX - 8; P.z = BZ + 6.2; P.y = 0.2; P.yaw = Math.PI; cam.yaw = Math.PI; cam.dist = 3.8; cam.pitch = 0.3; $('#stealth').hidden = false; Z.groundYSet && Z.groundYSet(0.2);
  bank.guards = bank.guards.slice(0, 2); bank.cops = bank.cops || []; bank.cops.forEach((e) => { e.g.visible = false; }); S.hour = 22.5; await fade(false, 0.6); Z.toast('Quiet. Walk, do not run. Do not shoot.', 'good');
  setTimeout(() => Z.say(myVoice(), Z.pa, 'Easy. Just walk to the vault and take the bag.', S.name), 800);
}
function alarmOn(why) {
  if (bank.alarm || S.interior !== 'bank') return; bank.alarm = true; bank.alarmT = 0; $('#alarm').hidden = false; $('#stealth').querySelector('span').textContent = 'LOUD!'; SFX.siren(); bank.sirenT = 0;
  Z.toast('ALARM! The police are on the way!', 'warn'); Z.wanted(3, 'story');
  bank.guards.forEach((e) => { e.chase = true; });
  setTimeout(() => { if (!bank.alarm || S.interior !== 'bank') return; for (let k = 0; k < 2; k++) { let e = bank.cops[k]; if (!e) { e = Z.person({ female: false, skin: pick([0x6b4128, 0x8d5a3a]), shirt: 0x3a6fd0, hair: 0x15110f, pants: 0x2b3a5c, scale: 1.03 }); e.nm = 'Police'; e.r = 0.45; e.kind = 'guard'; bank.cops[k] = e; } e.g.visible = true; e.place(bank.exit.x + k * 1.2, bank.exit.z + 0.2, Math.PI); e.u.armed = true; e.chase = true; e.caught = 0; if (!bank.guards.includes(e)) bank.guards.push(e); } Z.extra = bank.extra.concat(bank.guards); SFX.door(); Z.say('cop', 'Police! Nobody move! Hands up!', bank.cops[0], 'Police'); }, 2200);
  Z.say('guard', pick(['Hey! Stop right there!', 'Ewo! Thief! Somebody stop him!', 'Alarm! Alarm! Get down!']), bank.guards[0], 'Guard'); bank.why = why;
}
let reactCd = 0;
Z.onLoud = (kind) => {
  if (S.interior === 'bank') { alarmOn(kind); setTimeout(() => Z.say(myVoice(), pick(['Ewo! Chineke! I don spoil am!', 'Ah! Ah! Wahala don start!', 'Chai! Run, run, run!']), Z.pa, S.name), 1800); return; }
  if (performance.now() < reactCd) return; reactCd = performance.now() + 9000;
  setTimeout(() => Z.say(myVoice(), kind === 'crash' ? pick(['Ah! My head! Chineke!', 'Ewo! Na so I go crash?']) : pick(['Ah! Calm down, calm down.', 'Ewo! The noise is too much!']), Z.pa, S.name), 700);
};
function bankInteract() {
  if (bank.alarm) return; if (!bank.bag && hyp(P.x - bank.bagPos.x, P.z - bank.bagPos.z) < 2.4) { bank.bag = true; bank.bagMesh.visible = false; bank.beam.visible = false; bank.exitBeam.visible = true; SFX.coins(); Z.toast('Cash bag secured. Leave quietly!', 'good'); setTimeout(() => Z.say(myVoice(), Z.pa, 'Got it. Now back out the same way, slowly.', S.name), 500); return; }
  if (bank.bag && hyp(P.x - bank.exit.x, P.z - bank.exit.z) < 2.8) leaveBank(true);
}
async function leaveBank(passed) {
  await fade(true, 0.5); SFX.door(); S.interior = null; $('#alarm').hidden = true; $('#stealth').hidden = true; Z.extra = []; bank.group.visible = true; bank.guards.concat(bank.extra).forEach((e) => { e.g.visible = false; });
  Z.setWorld(Z.cityWorld()); Z.hideCity && Z.hideCity(false); Z.groundYSet && Z.groundYSet(0.035); const d = door('bank'); Z.teleport(d.x, d.z + 2.6, Math.PI); P.y = 0.035; cam.dist = 5.4; S.hour = 21.2; S.wanted = 0;
  await fade(false, 0.5); if (passed) missionPassed('MISSION PASSED', 500, 'home');
}
async function failMission(why) {
  if (S.mode === 'fail') return; S.mode = 'fail'; Z.frozen = true; VOICE.stop(); $('#failWhy').textContent = why; $('#fail').hidden = false; SFX.crash(); setTimeout(() => VOICE.speak('narrator', 'Mission failed.'), 150);
}
$('#replayBtn') && ($('#replayBtn').onclick = async () => { $('#fail').hidden = true; $('#alarm').hidden = true; $('#stealth').hidden = true; S.mode = 'play'; Z.frozen = false; SFX.click(); S.interior = null; Z.extra = []; bank.guards.concat(bank.extra).forEach((e) => { e.g.visible = false; }); Z.setWorld(Z.cityWorld()); Z.hideCity && Z.hideCity(false); Z.groundYSet && Z.groundYSet(0.035); const d = door('bank'); Z.teleport(d.x, d.z + 3, Math.PI); P.y = 0.035; cam.dist = 5.4; S.wanted = 0; S.hour = 21.2; setMission('bank'); Z.toast('Try again. Stay quiet this time.', 'good'); });
async function missionPassed(title, money, next) {
  $('#pass').querySelector('h1').textContent = title; $('#passTxt').textContent = money ? '+$' + money : ''; $('#pass').hidden = false; S.money += money || 0; SFX.coins(); SFX.chime(); VOICE.speak('narrator', money ? 'Mission passed. Respect plus five hundred dollars.' : 'Mission passed.'); await sleep(4); $('#pass').hidden = true; if (next) { setMission(next); Z.toast('New mission: ' + MISSIONS[next].text, 'good'); Z.say(myVoice(), next === 'home' ? 'Money in hand. Time to go home.' : 'Next stop. Follow the line.', Z.pa, S.name); }
}
async function finishGame() {
  await missionPassed('MISSION COMPLETE', 0, null); Z.storyDone = true; Z.toast('That is all for Part 1. Surprise missions will start calling you. Explore Zuri City freely!', 'good'); mission = null; NAV.setRoute(null);
}
Z.hideCity = (hide) => { Z.city.root.visible = !hide; Z.traffic().forEach((c) => { c.m.visible = !hide; }); Z.parked().forEach((c) => { c.m.visible = !hide; }); Z.npcs().forEach((n) => { if (hide) n.g.visible = false; }); };
Z.groundYSet = (y) => { Z.setGroundY && Z.setGroundY(y); };

/* ================================================= police on foot */
let cops = [], copT = 0;
function updatePolice(dt) {
  if (S.mode !== 'play' || S.interior) { return; }
  if (!(Z.copSeen && Z.copSeen())) S.wantedT = (S.wantedT || 0) - dt; else S.wantedT = Math.max(S.wantedT || 0, 12); if (S.wanted > 0 && S.wantedT <= 0) { S.wanted--; S.wantedT = 18; }
  if (S.wanted > 0) {
    copT -= dt; if (copT <= 0 && cops.length < Math.min(4, 1 + S.wanted)) { copT = 7; for (let k = 0; k < 24; k++) { const a = rnd(0, 6.28), d = rnd(42, 60), x = P.x + Math.cos(a) * d, z = P.z + Math.sin(a) * d; if (Z.blocked(x, z, 0.5)) continue; const e = Z.person({ female: false, skin: pick([0x6b4128, 0x8d5a3a]), shirt: 0x3a6fd0, hair: 0x15110f, pants: 0x2b3a5c, scale: 1.03 }); e.nm = 'Police'; e.kind = 'cop'; e.place(x, z, 0); e.u.armed = true; e.catchT = 0; cops.push(e); Z.setCops(cops); SFX.siren(); Z.say('cop', 'Police! Stop right there!', e, 'Police'); break; } }
  } else if (cops.length) { cops.forEach((e) => Z.scene.remove(e.g)); cops = []; Z.setCops(cops); }
  for (const e of cops) {
    const ct = Z.copTarget ? Z.copTarget() : P, dx = ct.x - e.x, dz = ct.z - e.z, d = hyp(dx, dz); let yaw = Math.atan2(dx, dz); const sp = d > 1.3 ? 5.4 : 0; e.yaw += Z.angDiff(e.yaw, yaw) * Math.min(1, dt * 8);
    if (sp) { const mx = Math.sin(e.yaw) * sp * dt, mz = Math.cos(e.yaw) * sp * dt; if (!Z.slide(e, mx, mz, e.r)) { e.yaw += 0.9; Z.slide(e, Math.sin(e.yaw) * sp * dt, Math.cos(e.yaw) * sp * dt, e.r); } }
    e.sync(); e.walkAnim(sp, dt, 1.1); const dp = hyp(P.x - e.x, P.z - e.z); if (dp < 1.6 && !S.inCar) { e.catchT += dt; if (e.catchT > 1.4) { busted(); return; } } else e.catchT = Math.max(0, e.catchT - dt);
    if (S.inCar && dp < 2.5 && Math.abs(S.inCar.v) < 3) { e.catchT += dt; if (e.catchT > 2) { busted(); return; } }
  }
}
async function busted() {
  S.mode = 'fail'; Z.frozen = true; VOICE.stop(); const fineAmt = Z.arrestFine ? Z.arrestFine() : 50; Z.toast('BUSTED! You paid a $' + fineAmt.toLocaleString() + ' fine.', 'warn'); SFX.siren(); await fade(true, 0.6); S.money = Math.max(0, S.money - fineAmt); S.wanted = 0; cops.forEach((e) => Z.scene.remove(e.g)); cops = []; Z.setCops(cops); if (S.inCar) Z.exitCar(); const hd = Z.city.homeDoor; Z.teleport(hd.x, hd.z + 2.4, Math.PI); S.mode = 'play'; Z.frozen = false; await fade(false, 0.6); setMission(mission ? mission.id : null);
}

/* ================================================= per-frame (HUD, GPS, bank AI) */
function bankUpdate(dt) {
  if (bank.hemi) bank.hemi.visible = S.interior === 'bank';
  if (S.interior !== 'bank') return; bank.t += dt; const st = $('#stealth i');
  let vis = 0; for (const e of bank.guards) {
    const dxp = P.x - e.x, dzp = P.z - e.z, d = hyp(dxp, dzp);
    if (!bank.alarm) { const t = e.pts[e.pi], dx = t[0] - e.x, dz = t[1] - e.z, dd = hyp(dx, dz); if (dd < 0.3) e.pi = 1 - e.pi; else { e.yaw += Z.angDiff(e.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 5); e.x += dx / dd * e.spd * dt; e.z += dz / dd * e.spd * dt; } e.sync(); e.walkAnim(e.spd, dt, 0.9);
      const cone = Math.cos(Z.angDiff(e.yaw, Math.atan2(dxp, dzp))); const run = P.noise >= 60; const seen = (d < 4.4 && cone > 0.45) || d < 1.9; const heard = run && d < 9.5; vis = Math.max(vis, clamp(1 - d / 9, 0, 1) * (run ? 1 : 0.55)); if (seen || heard) alarmOn(seen ? 'seen' : 'noise'); }
    else { const sp = d > 1.1 ? 4.6 : 0; e.yaw += Z.angDiff(e.yaw, Math.atan2(dxp, dzp)) * Math.min(1, dt * 8); if (sp) Z.slide(e, Math.sin(e.yaw) * sp * dt, Math.cos(e.yaw) * sp * dt, e.r); e.sync(); e.walkAnim(sp, dt, 1.1); if (d < 1.4) { e.caught += dt; if (e.caught > 1) failMission('The guards caught you.'); } }
  }
  st.style.width = (bank.alarm ? 100 : Math.round(vis * 100)) + '%'; st.style.background = bank.alarm ? '#ff2a2a' : vis > 0.55 ? '#ffb020' : '#2f9a55';
  if (bank.alarm) { bank.alarmT += dt; bank.sirenT += dt; if (bank.sirenT > 3.2) { bank.sirenT = 0; SFX.siren(); } if (bank.alarmT > 7) failMission(bank.why === 'shot' ? 'You fired a weapon. That was loud, and the police arrived.' : 'You were loud. The police surrounded the bank.'); }
  if (bank.beam.visible) bank.beam.rotation.y += dt; if (bank.exitBeam.visible) bank.exitBeam.rotation.y += dt;
  // objective text inside
  $('#obj').innerHTML = bank.alarm ? '<b>ALARM!</b><small>Escape now!</small>' : bank.bag ? '<b>Leave the bank quietly</b><small>Walk to the front door</small>' : '<b>Take the cash bag from the vault</b><small>Stay quiet: walk, do not run</small>';
}
const ar = $('#area'), mini = $('#mini'); let miniMode = null, bigOpen = false, bigT = 0;
mini && mini.addEventListener('click', () => { miniMode = (miniMode === 'local' ? 'city' : 'local'); }); mini && mini.addEventListener('touchstart', () => { miniMode = (miniMode === 'local' ? 'city' : 'local'); }, { passive: true });
Z.toggleMap = () => { if (!started || S.mode === 'cut' || S.mode === 'fail') return; bigOpen = !bigOpen; $('#bigmap').hidden = !bigOpen; if (bigOpen) { document.exitPointerLock && document.exitPointerLock(); Z.frozen = true; drawBig(); } else Z.frozen = false; };
$('#bmClose') && ($('#bmClose').onclick = () => Z.toggleMap());
function drawBig() { const cv = $('#bm'); const r = cv.getBoundingClientRect(); if (cv.width !== Math.round(r.width) || cv.height !== Math.round(r.height)) { cv.width = Math.round(r.width); cv.height = Math.round(r.height); } NAV.drawBig(cv, { pos: P, yaw: P.yaw, target: mission && mission.target }); }
(function legend() { const l = $('#legend'); l.innerHTML = '<b>ZURI CITY</b>' + CITY.AREAS.map((a) => `<div><i style="background:${a.col}"></i>${a.name}</div>`).join('') + '<div><i style="background:#ffd400"></i>Mission</div><div><i style="background:#2f7bff"></i>You</div>'; })();
let hudT = 0;
Z.update = (dt) => {
  if (!started) return; updatePolice(dt); bankUpdate(dt);
  if (bigOpen) { bigT += dt; if (bigT > 0.15) { bigT = 0; drawBig(); } }
  hudT += dt; if (hudT < 0.05) return; const hdt = hudT; hudT = 0;
  if (S.mode === 'fail') return;
  const h = Math.floor(S.hour), m = Math.floor((S.hour % 1) * 60); $('#clock').textContent = String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') + (S.hour >= 6 && S.hour < 18 ? '  ☀' : '  ☾');
  $('#money').textContent = '$' + S.money; $('#stars').innerHTML = [0, 1, 2, 3, 4].map((i) => (i < S.wanted ? '<b>★</b>' : '★')).join('');
  $('#ammo').innerHTML = P.reloadT > 0 ? 'RELOADING' : S.ammo + ' <small>/ ' + S.reserve + '</small>';
  const p = promptText(); const pe = $('#prompt'); pe.hidden = !p; if (p) pe.innerHTML = p;
  if (hintT > 0) { hintT -= hdt; if (hintT <= 0 || (mission && route && hyp(P.x - route.pts[0].x, P.z - route.pts[0].z) > 25)) { $('#followHint').hidden = true; hintT = 0; } }
  if (S.interior) { $('#minimap').style.opacity = 0.35; $('#turn').hidden = true; return; } $('#minimap').style.opacity = 1;
  if (mission) {
    routeT += hdt; if (routeT > 1.0) { routeT = 0; route = NAV.setRoute({ x: P.x, z: P.z }, mission.target); }
    const info = NAV.update(hdt, P); if (info) { $('#obj').innerHTML = `<b>${mission.text}</b><small>${Math.round(info.direct)} m${mission.hint ? ' &middot; ' + mission.hint : ''}</small>`; $('#turnTxt').textContent = info.turn.text; $('#turnDist').textContent = info.turn.kind === 'straight' || info.turn.kind === 'arrive' ? (info.turn.kind === 'arrive' ? '' : Math.round(info.left) + ' m left') : 'in ' + Math.round(info.turn.dist) + ' m';
      if (S.inCar && info.turn.kind !== 'straight' && info.turn.kind !== 'arrive' && info.turn.dist < 110 && turnSaid !== info.turn.text + Math.round(route.len / 50)) { turnSaid = info.turn.text + Math.round(route.len / 50); VOICE.speak('narrator', info.turn.text + ' in one hundred metres.'); } }
    $('#turn').hidden = false;
  } else { $('#obj').innerHTML = '<b>Free roam</b><small>Explore Zuri City</small>'; $('#turn').hidden = true; }
  const mode = miniMode || (S.inCar ? 'local' : 'city'); NAV.drawMini(mini, { pos: P, yaw: S.inCar ? S.inCar.yaw : cam.yaw, mode: S.inCar ? 'local' : mode, target: mission && mission.target });
  const bi = Math.round(P.x / 64), bj = Math.round(P.z / 64), a = P.z > 232 ? CITY.AREAS[2] : CITY.areaOf(clamp(bi, -4, 4), clamp(bj, -4, 4)); if (a.name !== lastArea) { lastArea = a.name; ar.textContent = a.name; }
};

/* ================================================= boot */
(async () => {
  const ld = $('#ldBar'), tx = $('#ldTxt'); const ok = await PEOPLE.load((p) => { ld.style.width = Math.round(p * 70) + '%'; tx.textContent = 'Loading characters ' + Math.round(p * 100) + '%'; });
  tx.textContent = 'Building Zuri City...'; ld.style.width = '80%'; await sleep(0.05);
  await Z.boot(); ld.style.width = '100%'; await sleep(0.2); $('#loading').hidden = true; setupStart(); $('#start').hidden = false; S.mode = 'start'; if (!ok) Z.toast('Realistic characters could not load, using simple ones.', 'warn');
  window.__zuri = { Z, S, P, setMission, beginGame, enterBank, friendScene, bank: () => bank, mission: () => mission, failMission, alarmOn };
})();
})();
