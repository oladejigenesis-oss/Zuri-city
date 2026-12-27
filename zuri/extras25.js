// ZURI CITY extras 25: street life. Beggars, street sellers with a yellow buying ring, hooligan gangs, police uniforms,
// NPC voices quieter than Jason and Lucia (loud only when you walk up close), and nicer phone controls.
(() => {
'use strict';
const { S, P } = Z; const hyp = Math.hypot, T = THREE;
const pick = (a) => a[Math.floor(Math.random() * a.length)], rnd = (a, b) => a + Math.random() * (b - a);
const E23 = () => window.__extras23;
const free = (x, z, r = 0.5) => { for (let rad = 0; rad <= 7; rad += 0.5) for (let k = 0; k < 12; k++) { const a = k * 0.5236, px = x + Math.cos(a) * rad, pz = z + Math.sin(a) * rad; if (!Z.blocked(px, pz, r)) return [px, pz]; } return null; };
const face = (e, x, z) => { e.yaw = Math.atan2(x - e.x, z - e.z); };

/* ---------- 1) voices: Jason and Lucia loudest; NPCs only loud up close ---------- */
let ctxVol = 1;
const sayPrev = Z.say;
Z.say = (voice, text, actor, name) => {
  let v = 1;
  if (voice === 'npcf' || voice === 'npcm') { const d = actor && actor.x != null ? hyp(actor.x - P.x, actor.z - P.z) : 8; v = d < 2.8 ? 1 : Math.max(0.1, 0.5 - (d - 2.8) * 0.045); }
  else if (voice === 'girl' || voice === 'boy') v = 1;
  else v = 0.85;
  ctxVol = v; return sayPrev(voice, text, actor, name);
};
try { if ('speechSynthesis' in window) { const sp = speechSynthesis.speak.bind(speechSynthesis); speechSynthesis.speak = (u) => { try { u.volume = Math.min(1, u.volume * ctxVol); } catch { /* none */ } sp(u); }; } } catch { /* none */ }

/* ---------- 2) police uniforms ---------- */
const mNavy = new T.MeshStandardMaterial({ color: 0x0f1a33, roughness: 0.8 }), mBlack = new T.MeshStandardMaterial({ color: 0x0a0a0c, roughness: 0.6 }), mGold = new T.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.6, roughness: 0.4 });
function uniform(e) {
  if (e.__uni) return; e.__uni = 1; const u = e.u || {}, s = e.g.scale.y || 1;
  try { u.setTop && u.setTop(0x16264a); u.setBottom && u.setBottom(0x0c1222); u.setHair && u.setHair(0x111111); } catch { /* none */ }
  const cap = new T.Group(); const top = new T.Mesh(new T.CylinderGeometry(0.115, 0.125, 0.08, 14), mNavy); top.position.y = 1.72 * s; const brim = new T.Mesh(new T.BoxGeometry(0.2, 0.015, 0.12), mBlack); brim.position.set(0, 1.685 * s, 0.1); const badge = new T.Mesh(new T.BoxGeometry(0.04, 0.04, 0.01), mGold); badge.position.set(0, 1.725 * s, 0.125);
  const belt = new T.Mesh(new T.CylinderGeometry(0.19, 0.19, 0.06, 14), mBlack); belt.position.y = 0.98 * s; const gun = new T.Mesh(new T.BoxGeometry(0.05, 0.16, 0.12), mBlack); gun.position.set(0.2, 0.94 * s, 0.02); const star = new T.Mesh(new T.BoxGeometry(0.06, 0.06, 0.01), mGold); star.position.set(-0.1, 1.32 * s, 0.14);
  cap.add(top, brim, badge, belt, gun, star); e.g.add(cap);
}
const isCop = (e) => e && (e.nm === 'Police' || e.kind === 'cop' || (e.nm && /officer|police/i.test(e.nm)));

/* ---------- 3) beggars, sellers, hooligans ---------- */
const beggars = [], sellers = [], gangs = []; let built = false;
const BEG = ['Please, abeg, give me something to eat.', 'Oga, I never chop since morning. Help me.', 'Madam, please, anything small. God will bless you.', 'Abeg, give me what to eat. I am hungry.'];
const HOOL = ['Oga! Come here! You think say you fine?', 'Eh! Drop your money, my guy!', 'This is our area. You must pay.', 'You dey look us? Come, come!'];
const ITEMS = [['Bottled water', 5, 10], ['Zobo drink', 6, 12], ['Bread and akara', 8, 20], ['Suya, extra pepper', 15, 35], ['Roasted corn', 7, 15]];
function mkPerson(o, x, z) { const sp = free(x, z, 0.5); if (!sp) return null; const e = Z.person(o); e.place(sp[0], sp[1], rnd(0, 6.28)); e.sync(); return e; }
function build() {
  if (built || !Z.city || !Z.city.doors) return; built = true;
  const doors = Z.city.doors.filter((d) => d.x != null);
  // beggars sit near busy doors
  ['market', 'bank', 'hospital', 'hotel', 'school', 'party', 'beachbar', 'police', 'friend'].forEach((id, i) => {
    const d = doors.find((q) => q.id === id); if (!d) return;
    const e = mkPerson({ female: i % 3 === 0, skin: pick([0x6b4128, 0x8d5a3a, 0x4a2c1a]), shirt: pick([0x6e6a5f, 0x7a6a55, 0x55524b]), hair: 0x15110f, pants: 0x3b3830, scale: 0.97 }, d.x + (i % 2 ? 3.4 : -3.4), d.z + 3.2); if (!e) return;
    e.nm = 'Beggar'; e.kind = 'beggar'; e.u.pose = 'sit'; e.cd = rnd(0, 6); beggars.push(e);
  });
  // sellers with a stall and a yellow ring
  ['market', 'beachbar', 'school', 'party', 'hotel', 'bank'].forEach((id, i) => {
    const d = doors.find((q) => q.id === id); if (!d) return;
    const e = mkPerson({ female: i % 2 === 0, skin: pick([0x6b4128, 0x8d5a3a, 0xa8714a]), shirt: pick([0xf2c14e, 0x2f9a55, 0xd8342b, 0x2f6fd8]), hair: 0x15110f, pants: 0x2b2b35, scale: 1 }, d.x + (i % 2 ? -6 : 6), d.z + 5.5); if (!e) return;
    e.nm = 'Seller'; e.kind = 'seller'; const st = new T.Group(); const col = pick([0xd8342b, 0x2f9a55, 0xf2c14e, 0x2f6fd8]);
    const table = new T.Mesh(new T.BoxGeometry(1.8, 0.9, 0.8), new T.MeshStandardMaterial({ color: 0x7a5a3a, roughness: 0.9 })); table.position.y = 0.45; const awn = new T.Mesh(new T.BoxGeometry(2.2, 0.08, 1.4), new T.MeshStandardMaterial({ color: col, roughness: 0.8 })); awn.position.set(0, 2.2, 0); [[-1, -0.6], [1, -0.6], [-1, 0.6], [1, 0.6]].forEach(([a, b]) => { const p = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 2.2, 6), new T.MeshStandardMaterial({ color: 0x444444 })); p.position.set(a, 1.1, b); st.add(p); });
    const goods = new T.Mesh(new T.BoxGeometry(1.4, 0.18, 0.5), new T.MeshStandardMaterial({ color: pick([0xe8c07a, 0xc0392b, 0x6fcf97]), roughness: 0.7 })); goods.position.y = 0.99; st.add(table, awn, goods);
    const ring = new T.Mesh(new T.RingGeometry(1.5, 1.8, 32), new T.MeshBasicMaterial({ color: 0xffd400, transparent: true, opacity: 0.85, side: T.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06;
    const gp = new T.Group(); gp.add(st); gp.position.set(e.x, 0, e.z + 1.4); const rg = new T.Group(); rg.add(ring); rg.position.set(e.x, Z.groundY ? Z.groundY() : 0, e.z + 3.1);
    Z.scene.add(gp, rg); e.stall = gp; e.ring = rg; e.rx = e.x; e.rz = e.z + 3.1; e.face = 1; face(e, e.x, e.z + 5); e.sync(); sellers.push(e);
    // stall blocks walking
    try { Z.getWorld().boxes.push({ x: e.x, z: e.z + 1.4, hw: 1.1, hd: 0.5 }); } catch { /* none */ }
  });
  // hooligan gangs
  const spots = doors.filter((d) => ['party', 'beachbar', 'market'].includes(d.id)); spots.slice(0, 3).forEach((d, gi) => {
    const g = { m: [], x: d.x + (gi % 2 ? 12 : -12), z: d.z + 14, state: 'idle', cd: 0 };
    for (let k = 0; k < 3; k++) { const e = mkPerson({ female: false, skin: pick([0x6b4128, 0x8d5a3a, 0x4a2c1a]), shirt: pick([0x141414, 0x7a1f2b, 0x2b2b35, 0x3a3a3a]), hair: 0x0a0a0a, pants: pick([0x1b1b22, 0x2a2a30]), scale: rnd(1.0, 1.08) }, g.x + Math.cos(k * 2.1) * 1.6, g.z + Math.sin(k * 2.1) * 1.6); if (!e) continue; e.nm = 'Hooligan'; e.kind = 'gang'; e.hits = 0; e.down = 0; e.atk = 0; g.m.push(e); }
    if (g.m.length) gangs.push(g);
  });
}

/* ---------- panel for buying ---------- */
const box = document.createElement('div'); box.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(380px,92vw);z-index:60;display:none;background:#12161ff2;border:1px solid #ffd40088;border-radius:18px;padding:14px;color:#fff;font:15px system-ui;box-sizing:border-box';
document.body.appendChild(box); let shop = null, lock = null;
function openShop(s) { shop = s; box.innerHTML = '<div style="font:800 19px system-ui;color:#ffd400;margin-bottom:8px">' + (s.female ? 'Mama' : 'Brother') + ' sells things</div><div id="sg"></div><button id="sx" style="margin-top:10px;width:100%;padding:11px;border:0;border-radius:12px;background:#2a3246;color:#fff;font:700 15px system-ui">Leave</button>'; const sg = box.querySelector('#sg'); ITEMS.forEach(([n, p0, h]) => { const p = Z.priceHere ? Z.priceHere(p0) : p0; const b = document.createElement('button'); b.style.cssText = 'display:flex;justify-content:space-between;width:100%;margin:4px 0;padding:11px 12px;border:1px solid #ffffff22;border-radius:12px;background:#1b2130;color:#fff;font:600 15px system-ui'; b.innerHTML = '<span>' + n + '</span><span style="color:#8dff8d">$' + p + ' &nbsp;+' + h + ' hp</span>'; b.onclick = () => { if (S.money < p) return Z.toast('Not enough money.', 'warn'); S.money -= p; S.hp = Math.min(100, (S.hp || 0) + h); Z.toast('Bought ' + n + '. Health +' + h, 'good'); try { Z.say(s.female ? 'npcf' : 'npcm', pick(['Thank you, oga!', 'God bless you, come again.', 'Na fresh one, enjoy!']), s, 'Seller'); } catch { /* none */ } }; sg.appendChild(b); }); box.style.display = 'block'; Z.frozen = true; box.querySelector('#sx').onclick = closeShop; }
function closeShop() { box.style.display = 'none'; shop = null; Z.frozen = false; }

/* ---------- interaction ---------- */
function nearest(list, r) { let b = null, bd = r; for (const e of list) { const d = hyp(e.x - P.x, e.z - P.z); if (d < bd) { bd = d; b = e; } } return b; }
const interact = Z.interact; Z.interact = (...a) => {
  if (S.mode === 'play' && !S.inCar && !S.interior && !Z.frozen) {
    const bg = nearest(beggars, 2.6); if (bg) { if (S.money >= 10) { S.money -= 10; Z.toast('You gave $10.', 'good'); face(bg, P.x, P.z); bg.u.pose = 'stand'; setTimeout(() => { bg.u.pose = 'sit'; }, 4000); Z.say(bg.female ? 'npcf' : 'npcm', pick(['Thank you! God bless you, oga!', 'Chai, thank you. God go reward you.']), bg, 'Beggar'); } else Z.toast('You have no money to give.', 'warn'); return; }
    const sl = nearest(sellers, 3.4); if (sl) { openShop(sl); return; }
  }
  return interact && interact(...a);
};
const pr = document.createElement('div'); pr.style.cssText = 'position:fixed;left:50%;bottom:30%;transform:translateX(-50%);z-index:15;background:#000c;border:2px solid #ffd400;border-radius:12px;padding:9px 16px;font:700 16px system-ui;color:#fff;display:none;pointer-events:none'; document.body.appendChild(pr);

/* ---------- melee and shots vs hooligans ---------- */
function hitGang(dmg, reach, arc) { for (const g of gangs) for (const e of g.m) { if (e.down > 0) continue; const vx = e.x - P.x, vz = e.z - P.z, d = hyp(vx, vz); if (d > reach) continue; let a = Math.atan2(vx, vz) - P.yaw; a = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); if (a > arc) continue; e.hits += dmg; if (e.hits >= 2) { e.down = 7; e.hits = 0; Z.toast('One of the hooligans is down.', 'good'); } return true; } return false; }
addEventListener('keydown', (ev) => { if (ev.key && ev.key.toLowerCase() === 'q' && S.mode === 'play') hitGang(1, 2.4, 1.1); });
document.addEventListener('click', (ev) => { const t = ev.target; if (t && t.textContent && /Punch/.test(t.textContent) && S.mode === 'play') hitGang(1, 2.4, 1.1); }, true);
const sh = Z.shoot; if (sh) Z.shoot = (...a) => { const r = sh(...a); try { hitGang(2, 28, 0.12); } catch { /* none */ } return r; };

/* ---------- per frame ---------- */
let scanT = 0, lastBeg = 0;
const prev = Z.update;
Z.update = (dt) => {
  prev && prev(dt);
  try {
    if (S.mode !== 'play') { pr.style.display = 'none'; return; }
    build();
    const outside = !S.interior;
    for (const g of [...beggars, ...sellers]) if (g.g) g.g.visible = outside;
    for (const gg of gangs) for (const e of gg.m) e.g.visible = outside;
    for (const s of sellers) { if (s.stall) s.stall.visible = outside; if (s.ring) { s.ring.visible = outside; s.ring.children[0].material.opacity = 0.55 + 0.3 * Math.sin(performance.now() / 300); } }
    // uniforms
    scanT -= dt; if (scanT <= 0) { scanT = 1.5; const all = [...(Z.extra || []), ...(Z.getCops ? Z.getCops() : []), ...(Z.npcs ? Z.npcs() : [])]; for (const e of all) if (isCop(e)) uniform(e); }
    if (!outside) return;
    // beggars beg when you walk up
    for (const b of beggars) { b.cd -= dt; const d = hyp(b.x - P.x, b.z - P.z); if (d < 5 && b.cd <= 0 && !S.inCar) { b.cd = 30; face(b, P.x, P.z); b.sync(); Z.say(b.female ? 'npcf' : 'npcm', pick(BEG), b, 'Beggar'); } if (b.u.pose === 'sit' && b.u.sync) { try { b.u.sync(dt); } catch { /* none */ } } }
    // sellers: stay at the stall, buy ring
    let tip = ''; for (const s of sellers) { const d = hyp(s.rx - P.x, s.rz - P.z); if (d < 1.9 && !S.inCar) { if (lock !== s && !shop) { openShop(s); lock = s; } } else if (lock === s && d > 3.2) lock = null; if (d < 3.4 && !S.inCar && !shop) tip = '<b>E</b> Buy from the seller'; }
    for (const b of beggars) if (hyp(b.x - P.x, b.z - P.z) < 2.6 && !S.inCar && !tip) tip = '<b>E</b> Give $10';
    if (tip && !Z.frozen) { pr.innerHTML = tip; pr.style.display = 'block'; } else pr.style.display = 'none';
    // gangs
    for (const g of gangs) { const near = hyp(g.x - P.x, g.z - P.z) < 90; if (!near) continue; for (const e of g.m) {
      if (e.down > 0) { e.down -= dt; e.g.rotation.x = -1.35; e.g.position.y = (e.y || 0) + 0.15; e.g.position.set(e.x, (e.y || 0) + 0.2, e.z); if (e.down <= 0) { e.g.rotation.x = 0; e.sync(); e.flee = 8; } continue; }
      const dx = P.x - e.x, dz = P.z - e.z, d = hyp(dx, dz); const aggro = !S.inCar && d < 16 && !e.flee; e.atk -= dt; e.cd = (e.cd || 0) - dt;
      if (e.flee > 0) { e.flee -= dt; const sp = 3.2 * dt; Z.slide(e, -dx / (d || 1) * sp, -dz / (d || 1) * sp, e.r || 0.42); face(e, e.x - dx, e.z - dz); e.walkAnim(3.2, dt); e.sync(); continue; }
      if (aggro) { if (d > 1.5) { const sp = (d > 6 ? 3.4 : 2.6) * dt; Z.slide(e, dx / d * sp, dz / d * sp, e.r || 0.42); face(e, P.x, P.z); e.walkAnim(3.4, dt); e.sync(); if (e.cd <= 0 && d < 12) { e.cd = rnd(7, 12); Z.say('npcm', pick(HOOL), e, 'Hooligan'); } } else { face(e, P.x, P.z); e.sync(); if (e.atk <= 0) { e.atk = 1.1; S.hp = Math.max(1, (S.hp || 100) - 3); Z.toast('A hooligan hits you!', 'warn'); try { P.noise = 30; } catch { /* none */ } } } }
      else { e.u.speed = 0; face(e, g.x, g.z); e.sync(); }
    } }
  } catch (err) { /* keep the game running */ }
};

/* ---------- phone controls ---------- */
if ((navigator.maxTouchPoints || 0) > 0 && matchMedia('(pointer:coarse)').matches) {
  const st = document.createElement('style'); st.textContent = `
#touch button{width:60px!important;height:60px!important;border-radius:50%!important;border:1.5px solid #ffffff55!important;background:linear-gradient(160deg,#ffffff2e,#0000008a)!important;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);box-shadow:0 4px 14px #0008,inset 0 1px 0 #ffffff44;color:#fff!important;display:flex!important;flex-direction:column;align-items:center;justify-content:center;gap:1px;font:800 9px system-ui!important;letter-spacing:.06em;padding:0!important}
#touch button .ic{font-size:22px;line-height:1}
#touch button:active{transform:scale(.92);filter:brightness(1.3)}
#bShoot{width:88px!important;height:88px!important;right:calc(22px + env(safe-area-inset-right,0px))!important;bottom:calc(36px + env(safe-area-inset-bottom,0px))!important;background:linear-gradient(160deg,#ff5a6b,#8a0f22)!important;border-color:#ffb3bb!important}
#bShoot .ic{font-size:30px}
#bJump{right:calc(30px + env(safe-area-inset-right,0px))!important;bottom:calc(138px + env(safe-area-inset-bottom,0px))!important}
#bRun{right:calc(106px + env(safe-area-inset-right,0px))!important;bottom:calc(112px + env(safe-area-inset-bottom,0px))!important}
#bReload{right:calc(116px + env(safe-area-inset-right,0px))!important;bottom:calc(30px + env(safe-area-inset-bottom,0px))!important}
#bTalk{right:calc(196px + env(safe-area-inset-right,0px))!important;bottom:calc(50px + env(safe-area-inset-bottom,0px))!important;background:linear-gradient(160deg,#46d27a,#0f5a2c)!important;border-color:#b8f5cf!important}
#bMap{top:calc(76px + env(safe-area-inset-top,0px))!important;right:calc(14px + env(safe-area-inset-right,0px))!important;width:48px!important;height:48px!important}
#joy{left:calc(24px + env(safe-area-inset-left,0px))!important;bottom:calc(40px + env(safe-area-inset-bottom,0px))!important;width:132px!important;height:132px!important;background:radial-gradient(circle,#ffffff14,#00000066)!important;border:2px solid #ffffff55!important;box-shadow:0 6px 20px #0008}
#joy i{width:56px!important;height:56px!important;background:radial-gradient(circle at 35% 30%,#ffffffcc,#ffffff55)!important;box-shadow:0 3px 10px #0007}
#bAct{background:linear-gradient(160deg,#ffe45c,#d49a00)!important;color:#1a1400!important;border:2px solid #fff3b0!important;box-shadow:0 6px 18px #000a}`;
  document.head.appendChild(st);
  const IC = { bShoot: ['\u{1F52B}', 'SHOOT'], bReload: ['\u21BB', 'RELOAD'], bJump: ['\u2B06', 'JUMP'], bRun: ['\u{1F3C3}', 'RUN'], bTalk: ['\u{1F4AC}', 'TALK'], bMap: ['\u{1F5FA}', 'MAP'] };
  Object.keys(IC).forEach((id) => { const b = document.getElementById(id); if (b) b.innerHTML = '<span class="ic">' + IC[id][0] + '</span><span>' + IC[id][1] + '</span>'; });
}
window.__extras25 = { beggars, sellers, gangs, openShop, hitGang };
})();
