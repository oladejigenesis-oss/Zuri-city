// ZURI CITY extras 13: two leads, Jason and Lucia (switch any time), and the story "The Easy Score" where an easy job goes wrong.
(() => {
'use strict';
const T = THREE, { S, P, hyp, clamp, angDiff } = Z;
const WHO = {
  Jason: { name: 'Jason', gender: 'boy', skin: 0x5a3622, voice: 'boy' },
  Lucia: { name: 'Lucia', gender: 'girl', skin: 0x8d5a3a, voice: 'girl' },
};
let partner = null, started = false, swapCd = 0;
const cur = () => (S.name === 'Lucia' ? 'Lucia' : 'Jason'), other = () => (cur() === 'Lucia' ? 'Jason' : 'Lucia');
function look(w) { const f = w.gender === 'girl'; return { female: f, skin: w.skin, shirt: f ? 0xc9486b : 0x2f6fd8, hair: 0x15110f, pants: f ? 0x2b3a5c : 0x20242c, scale: 1 }; }
function makePartner(w) {
  if (partner) { Z.scene.remove(partner.g); partner = null; }
  partner = Z.person(look(w)); partner.nm = w.name; partner.x = P.x - 1.5; partner.z = P.z - 1.5; partner.yaw = P.yaw; partner.sync(); Z.partner = partner;
}
function become(name) {
  const w = WHO[name]; S.gender = w.gender; S.name = w.name; S.skin = w.skin; Z.setPlayerLook(); P.a.g.visible = !S.inCar;
  try { localStorage.setItem('zuri_lead', name); } catch { /* none */ }
}
function ensure() { if (!partner || partner.nm !== other()) makePartner(WHO[other()]); }
function switchLead() {
  if (S.mode !== 'play' || swapCd > 0 || S.interior) return; swapCd = 1.2;
  ensure(); const from = cur(), px = partner.x, pz = partner.z, pyaw = partner.yaw;
  const ox = P.x, oz = P.z, oyaw = P.yaw;
  become(other()); makePartner(WHO[from]);
  if (!S.inCar) { P.x = px; P.z = pz; P.yaw = pyaw; partner.x = ox; partner.z = oz; partner.yaw = oyaw; partner.sync(); if (Z.cam) Z.cam.yaw = pyaw; }
  else partner.g.visible = false;
  Z.toast('Now playing as ' + cur(), 'good'); updBtn();
}
Z.switchLead = switchLead; Z.becomeLead = (n) => { if (WHO[n] && cur() !== n) { become(n); partner = null; ensure(); updBtn(); } };
/* ---------- UI */
const btn = document.createElement('button'); btn.style.cssText = 'position:fixed;left:max(14px,env(safe-area-inset-left));top:max(70px,calc(env(safe-area-inset-top) + 62px));z-index:30;padding:8px 12px;border-radius:12px;border:1px solid #fff5;background:#000a;color:#fff;font:700 13px system-ui;display:none';
document.body.appendChild(btn);
function updBtn() { btn.textContent = '⇄ ' + cur() + ' → ' + other(); }
btn.addEventListener('click', () => Z.switchLead()); btn.addEventListener('touchend', (e) => { e.preventDefault(); Z.switchLead(); });
addEventListener('keydown', (e) => { if (e.target.tagName === 'INPUT' || S.mode !== 'play') return; if (e.key === 'Tab') { e.preventDefault(); Z.switchLead(); } });
/* ---------- story: The Easy Score */
const doorOf = (id) => Z.city.doors.find((d) => d.id === id);
const say = (who, text, actor) => Z.say(WHO[who].voice, text, actor || (cur() === who ? P.a : partner), who);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let st = { on: false, step: 0, t: 0, done: false };
function obj(text, id) { st.text = text; const d = id && doorOf(id); if (d) Z.setWaypoint(d.x, d.z, text); else Z.clearWaypoint && Z.clearWaypoint(); Z.toast(text, 'good'); }
async function startStory() {
  if (S.mode !== 'play' || st.on) return; st = { on: true, step: 0, t: 0, done: false, lock: true };
  if (!started) { started = true; }
  Z.closePhone && Z.closePhone();
  say('Lucia', 'Jason, listen. Mama Tola\'s cash shop at the market. Every Friday the day\'s takings sit in one back safe. One old guard, no cameras.', null); await sleep(5200);
  say('Jason', 'Easy? Nothing is easy in Zuri City, Lucia.', null); await sleep(3200);
  say('Lucia', 'Trust me. In, out, five minutes. First, get us a car. Tab switches between us any time.', null); await sleep(4800);
  st.lock = false; st.step = 1; obj('Get a car (go near one and press E)', null);
}
function finishStep(n) { st.step = n; st.t = 0; }
async function story(dt) {
  if (!st.on || st.lock || S.mode !== 'play') return; st.t += dt; const m = doorOf('market'), home = doorOf('home');
  if (st.step === 1 && S.inCar) { st.lock = true; say(cur(), 'Nice and quiet. To the market.', P.a); await sleep(2500); st.lock = false; finishStep(2); obj('Drive to the Market', 'market'); }
  else if (st.step === 2 && hyp(P.x - m.x, P.z - m.z) < 14 && S.inCar && Math.abs(S.inCar.v) < 4) { finishStep(3); obj('Get out. Stand at the back door of the cash shop', 'market'); }
  else if (st.step === 3 && !S.inCar && hyp(P.x - m.x, P.z - m.z) < 5) { finishStep(4); st.hold = 0; Z.toast('Cracking the safe... stay near the door', 'warn'); }
  else if (st.step === 4) {
    if (S.inCar || hyp(P.x - m.x, P.z - m.z) > 8) { st.hold = Math.max(0, st.hold - dt * 2); } else st.hold += dt;
    if (st.hold >= 7) { st.lock = true; Z.setWaypoint && Z.clearWaypoint();
      say(cur() === 'Lucia' ? 'Lucia' : 'Jason', cur() === 'Lucia' ? 'It is open... wait. It is empty. The safe was already open!' : 'Safe is open... and it is empty. Lucia, somebody got here first!', P.a); await sleep(4200);
      Z.toast('ALARM! The guard called the police!', 'warn'); Z.wanted(4, 'story'); S.money += 25000; Z.toast('You grabbed a bag of cash: $25,000', 'good');
      say(other(), 'It is a setup! Run, run, run! Back to the car!', partner); await sleep(3800); st.lock = false; finishStep(5); obj('Escape! Lose the police', null); }
  }
  else if (st.step === 5 && S.wanted === 0) { st.lock = true; say('Lucia', 'We lost them. Go to the safehouse, now. We need to see what is in that bag.', null); await sleep(4800); st.lock = false; finishStep(6); obj('Go to the safehouse (Your Home)', 'home'); }
  else if (st.step === 6 && hyp(P.x - home.x, P.z - home.z) < 7) {
    st.lock = true; Z.clearWaypoint && Z.clearWaypoint();
    say('Jason', 'Open the bag.', null); await sleep(2200); say('Lucia', 'Dye pack. Every note is red... and there is a card. "THANKS FOR THE EASY SCORE. K."', null); await sleep(5600);
    say('Jason', 'K... Kola? Our own friend set us up!', null); await sleep(3600); S.money = Math.max(0, S.money - 25000 + 1500); Z.toast('The money is ruined. You keep $1,500 for the trouble.', 'warn'); await sleep(2500);
    Z.toast('THE EASY SCORE complete. To be continued: Part 2, "Who Is K?"', 'good'); st.on = false; st.done = true; st.lock = false; try { localStorage.setItem('zuri_easyscore', '1'); } catch { /* none */ }
  }
}
/* ---------- phone tab */
(Z.phoneTabs = Z.phoneTabs || []).push({ k: 'duo', n: 'Jason & Lucia', render() {
  const stp = st.on ? 'In progress: ' + (st.text || '') : st.done ? 'Completed' : 'Not started';
  return '<small style="color:#9aa">Two leads, one story. Switch any time with Tab or the top-left button.</small><br>'
    + '<div class="row"><div><b>Playing: ' + cur() + '</b><small>Tap to switch to ' + other() + '. The other one follows you.</small></div><button class="go y" data-a="sw">Switch</button></div>'
    + '<div class="row"><div><b>Story: The Easy Score</b><small>' + stp + '. An easy job at the market goes very wrong.</small></div><button class="go y" data-a="st">' + (st.on ? 'Restart' : 'Start') + '</button></div>';
}, on(a) { if (a === 'sw') { Z.closePhone && Z.closePhone(); setTimeout(switchLead, 50); return true; } if (a === 'st') { st.on = false; setTimeout(startStory, 60); return true; } return false; } });
/* ---------- partner follows */
const prev = Z.update;
Z.update = (dt) => {
  prev && prev(dt); swapCd = Math.max(0, swapCd - dt); btn.style.display = (S.mode === 'play' && !S.interior) ? 'block' : 'none';
  if (S.mode !== 'play') return;
  if (!partner) { if (S.name !== 'Jason' && S.name !== 'Lucia') become(S.gender === 'girl' ? 'Lucia' : 'Jason'); ensure(); updBtn(); }
  if (partner.nm !== other()) { ensure(); updBtn(); }
  const pr = partner; if (!pr) return;
  if (S.inCar || S.interior) { pr.g.visible = false; story(dt); return; }
  pr.g.visible = true; if (Z.partnerWander && Z.partnerWander()) { story(dt); return; } const dx = P.x - pr.x, dz = P.z - pr.z, d = hyp(dx, dz);
  if (d > 50) { pr.x = P.x - Math.sin(P.yaw) * 3; pr.z = P.z - Math.cos(P.yaw) * 3; }
  let sp = 0; if (Z.followStep) { sp = Z.followStep(pr, dt, d, dx, dz); } else if (d > 3.2) { sp = clamp(1.5 + (d - 3.2) * 1.2, 0, 6.5); pr.yaw += angDiff(pr.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 8); Z.slide(pr, Math.sin(pr.yaw) * sp * dt, Math.cos(pr.yaw) * sp * dt, 0.4); }
  else if (d < 2.0) { pr.yaw += angDiff(pr.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 3); }
  pr.y = P.y; pr.sync(); pr.walkAnim(sp, dt); story(dt);
};
window.__extras13 = { switchLead, startStory, get partner() { return partner; }, get st() { return st; } };
})();
