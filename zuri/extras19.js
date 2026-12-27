// ZURI CITY extras 19: the GTA 6-style campaign (37 story missions in 5 chapters, original Zuri names and places) and
// Jason & Lucia behaviour: switching rules, meet up / split up, a wandering partner, passenger seat, a relationship "bond", melee.
(() => {
'use strict';
const T = THREE, { S, P, hyp, clamp, angDiff } = Z;
const rnd = (a, b) => a + Math.random() * (b - a), pick = (a) => a[Math.floor(Math.random() * a.length)], sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const cur = () => (S.name === 'Lucia' ? 'Lucia' : 'Jason'), other = () => (cur() === 'Lucia' ? 'Jason' : 'Lucia');
const doorOf = (id) => (Z.city.doors.find((d) => d.id === id) || Z.city.doors[0]);
const load = (k, d) => { try { return JSON.parse(localStorage.getItem('zuri_' + k)) ?? d; } catch { return d; } }, save = (k, v) => { try { localStorage.setItem('zuri_' + k, JSON.stringify(v)); } catch { /* none */ } };

/* ================= the story: 5 chapters, 37 missions (J = Jason, L = Lucia, B = both) ================= */
const g = { go: (d, t, o) => ({ k: 'go', d, t, ...o }), car: (t) => ({ k: 'car', t }), drive: (d, t) => ({ k: 'drive', d, t }), hold: (d, n, t) => ({ k: 'hold', d, n, t }),
  wanted: (n) => ({ k: 'wanted', n }), lose: (t) => ({ k: 'lose', t: t || 'Lose the police' }), hit: (n, d, t) => ({ k: 'targets', n, d, t }), pay: (v) => ({ k: 'pay', v }) };
const CH = ['Fresh Out', 'Quiet Days', 'Easy Money, Hard Truths', 'Zuri Nights', 'Top of the World'];
// [chapter, title, who, cast, intro lines [speaker, text], steps, reward, outro]
const M = (c, t, w, cast, intro, steps, reward, outro) => ({ c, t, w, cast, intro, steps, reward, out: outro });
const MIS = [
  M(0, 'Release Day', 'J', 'Officer Danjuma', [['Jason', 'Lucia gets out today after eighteen months. I am picking her up myself.'], ['Officer Danjuma', 'Lucia Alade. Sign here. You are free to go.'], ['Lucia', 'Free. I will not be back in here, officer.']], [g.go('police', 'Collect your things at Zuri Police'), g.go('beachbar', 'Meet your ride at the Beach Bar')], 300, 'Fresh air. Sun. Lucia is out.'),
  M(0, 'Beach Hustle', 'J', 'Beach tourists', [['Jason', 'Tourists with new phones and loose pockets. Smile, sell the sunglasses, keep it light.']], [g.go('beachbar', 'Set up at the Beach Bar'), g.hold('beachbar', 7, 'Sell to the tourists')], 400, 'Rent money, easy. For one day.'),
  M(0, 'Clean Slate', 'B', 'Lucia, Jason', [['Lucia', 'Jason, I want a real flat. A door that locks from my side.'], ['Jason', 'Then let us go home and plan it.']], [g.go('home', 'Go home together')], 500, 'A flat, a plan, and each other. That is a start.'),
  M(1, 'First Coffee', 'J', 'Mama Tola', [['Mama Tola', 'Jason! You still owe me for last month.'], ['Jason', 'Today I pay in full. And I need a favour.']], [g.go('market', 'Buy coffee at the Supermarket'), g.hold('market', 5, 'Wait for Mama Tola')], 400, 'Switching is now unlocked. Press Tab to swap between Jason and Lucia.'),
  M(1, 'Prepare for the Trip', 'B', 'Chidi', [['Chidi', 'Zuri City is not like the village. Dress sharp, speak slow, trust nobody.']], [g.go('market', 'Shop for clothes'), g.go('hotel', 'Meet Chidi at the Grand Hotel')], 600, 'New clothes, new names.'),
  M(1, 'Ladies Afternoon', 'L', 'Zainab', [['Zainab', 'Lucia! Spa day. You need it after the year you had.']], [g.go('hotel', 'Meet Zainab at the Grand Hotel'), g.hold('hotel', 8, 'Enjoy the spa day')], 500, 'For one afternoon Lucia forgot everything.'),
  M(1, 'Check Out', 'J', 'Hotel manager', [['Lucia', 'We cannot afford this room another night. Get a car, then get out.']], [g.car('Take a car (press E near one)'), g.drive('home', 'Drive home')], 400, 'The bill is unpaid. The hotel will remember.'),
  M(2, 'Welcome to Zuri', 'J', 'Chidi', [['Chidi', 'You want work? Come to the bank. Someone will talk to you.']], [g.go('bank', 'Meet the contact at Zuri Central Bank')], 700, 'A door opened. A dangerous one.'),
  M(2, 'Meet the Bellos', 'J', 'Mr. Bello', [['Mr. Bello', 'My family owns half this hotel. The other half owns me. Sit.']], [g.go('hotel', 'Meet Mr. Bello at the Grand Hotel'), g.hold('hotel', 6, 'Listen to the offer')], 800, 'Bello pays well. Bello also bites.'),
  M(2, 'Fake Papers', 'L', 'Forger', [['Lucia', 'A name, an address, a clean record. How long?'], ['Forger', 'Stay near the school until it is dry.']], [g.go('school', 'Find the forger at Zuri Academy'), g.hold('school', 6, 'Wait for the papers')], 700, 'Lucia Alade is gone. Someone new has a passport.'),
  M(2, 'Top Billing', 'B', 'DJ Wale', [['DJ Wale', 'Opening night at the Party Hotel. Keep the VIP room safe.']], [g.go('party', 'Go to the Party Hotel'), g.hold('party', 8, 'Guard the VIP room')], 900, 'The club got louder. So did the rumours.'),
  M(2, 'First Impressions', 'J', 'Rauf', [['Rauf', 'You look like a man who can drive. Prove it.']], [g.car('Take a car'), g.drive('party', 'Drive to the Party Hotel')], 800, 'Rauf grinned. That is never good.'),
  M(2, 'Caught Slipping', 'J', 'Street thugs', [['Jason', 'Three guys, one alley, and they know my name. Handle it.']], [g.go('market', 'Go to the market'), g.hit(3, 'market', 'Deal with the three thugs')], 900, 'They will not follow again.'),
  M(2, 'Crosstown Traffic', 'J', 'Rauf', [['Rauf', 'Pick up the parcel and take it across town. Do not open it.']], [g.car('Take a car'), g.drive('hospital', 'Deliver the parcel to the hospital')], 1000, 'Lucia did not open it. Her fingers itched.'),
  M(2, 'Credit Check', 'J', 'Bank clerk', [['Rauf', 'Walk in clean. No guns, no cops, no scenes.']], [g.go('bank', 'Walk into the bank with no police on you', { quiet: true })], 1100, 'The clerk smiled. The ledger was copied.'),
  M(2, 'Steal the Silver Coupe', 'J', 'Randy', [['Randy', 'Silver coupe, parked by the beach. Mine by midnight, yes?']], [g.car('Steal a car'), g.drive('beachbar', 'Take it to the Beach Bar'), g.lose('Lose the police if they spotted you')], 1500, 'Randy paid in cash and said nothing.'),
  M(2, 'Zuri Union Job', 'B', 'Lucia, Jason', [['Lucia', 'Small bank, big vault. In and out in ten minutes.'], ['Jason', 'Ten minutes is a long time with sirens.']], [g.go('bank', 'Go to the bank'), g.hold('bank', 8, 'Crack the vault'), g.wanted(3), g.lose(), g.go('home', 'Go home')], 4000, 'A first big score. Jason counted twice.'),
  M(2, 'Security Expert', 'J', 'Okonkwo', [['Okonkwo', 'I wired every door in this bank. I can tell you which one never locks.']], [g.go('bank', 'Meet the security expert near the bank', { quiet: true }), g.hold('bank', 6, 'Study the vault doors')], 1200, 'The weak door is the third one.'),
  M(2, 'Company Property', 'J', 'Mr. Bello', [['Mr. Bello', 'Someone took my cars. Get them back, quietly.']], [g.car('Take a car'), g.drive('market', 'Chase the stolen cars to the market'), g.hold('market', 4, 'Take back the keys')], 1300, 'Bello nodded once. That is thanks.'),
  M(2, 'Safe Word', 'L', 'Hotel guests', [['Lucia', 'Room 912. A safe in the wall. When the alarm goes, run.']], [g.go('hotel', 'Go up to the hotel'), g.hold('hotel', 8, 'Open the safe'), g.wanted(2), g.lose()], 2500, 'The guests are very angry. The safe was heavy.'),
  M(2, 'Bricked Up', 'J', 'Boobie', [['Boobie', 'They want what is in the club basement. Go get it.']], [g.go('party', 'Go to the Party Hotel'), g.hit(2, 'party', 'Take out the two guards'), g.go('home', 'Go home')], 2000, 'Jason did not ask what was in the bricks.'),
  M(2, 'Hidden Charges', 'B', 'Lucia, Jason', [['Lucia', 'Someone is skimming our cut. Let us visit the bank again.']], [g.go('bank', 'Go to the bank'), g.wanted(3), g.lose()], 3000, 'Fees were paid. In full.'),
  M(2, 'The Cartel Job', 'B', 'Rauf, Lucia, Jason', [['Rauf', 'This is it. Everything you have learned. One truck, four guards, one chance.'], ['Jason', 'Together, then.'], ['Lucia', 'Together.']], [g.car('Take a car'), g.drive('market', 'Drive to the market'), g.hit(4, 'market', 'Take out the four guards'), g.wanted(4), g.lose(), g.go('home', 'Go home')], 25000, 'The biggest score of their lives. Rauf did not show up for his cut.'),
  M(3, 'Beach Road', 'J', 'Zainab', [['Zainab', 'Hot night, cold drinks, easy money. Come to the beach.']], [g.go('beachbar', 'Go to the Beach Bar')], 900, 'Lucia danced for the first time in years.'),
  M(3, 'Company Cars II', 'J', 'Mr. Bello', [['Mr. Bello', 'Two cars for the hotel garage. Do not scratch them.']], [g.car('Take a car'), g.drive('hotel', 'Drive to the Grand Hotel')], 1000, 'Not a scratch. Bello was almost impressed.'),
  M(3, 'Lawyer Up', 'L', 'Barrister Eze', [['Barrister Eze', 'The police have questions. I have a very expensive way of making them go away.']], [g.go('bank', 'Withdraw the cash at the bank', { quiet: true }), g.go('police', 'Meet the lawyer at Zuri Police')], 1000, 'Questions disappeared. So did the money.'),
  M(3, 'Party Hard', 'B', 'DJ Wale', [['DJ Wale', 'Free drinks all night. Keep the peace and keep the lights on.']], [g.go('party', 'Go to the Party Hotel'), g.hold('party', 10, 'Enjoy the party')], 1200, 'Everyone danced. Nobody was shot.'),
  M(3, 'Heavy Lifting', 'J', 'Hospital porter', [['Jason', 'A crate, a van and a very quiet hospital. Easy.']], [g.car('Take a car'), g.drive('hospital', 'Drive to the hospital')], 1200, 'Jason carried boxes all night.'),
  M(3, 'Photo Shoot', 'L', 'Photographer', [['Photographer', 'Lucia, the camera loves you. Beach, golden hour, ten minutes.']], [g.go('beachbar', 'Go to the beach'), g.hold('beachbar', 8, 'Pose for the shoot')], 1000, 'A magazine will print it. Maybe.'),
  M(3, 'Dirty Work', 'J', 'Bello\'s men', [['Mr. Bello', 'Three men owe me. Remind them.']], [g.go('hospital', 'Go to the hospital'), g.hit(3, 'hospital', 'Remind the three debtors')], 1500, 'They paid. Bello smiled.'),
  M(3, 'Child\'s Play', 'L', 'Headmistress', [['Lucia', 'A schoolyard, a stolen bag and a very small thief. We do this gently.']], [g.go('school', 'Go to Zuri Academy'), g.hold('school', 6, 'Talk the child down')], 900, 'He gave the bag back. Lucia gave him a snack.'),
  M(3, 'Headliners', 'B', 'DJ Wale', [['DJ Wale', 'The headliner is late, the crowd is angry, and some men are looking for him.']], [g.go('party', 'Go to the Party Hotel'), g.hit(2, 'party', 'Stop the men looking for the headliner')], 2000, 'The headliner played. The men left.'),
  M(3, 'Fully Catered', 'J', 'Caterer', [['Jason', 'Forty trays of jollof, one van, one hour. Let us move.']], [g.car('Take a car'), g.drive('party', 'Deliver the food to the Party Hotel')], 1200, 'Jason ate two trays on the way.'),
  M(3, 'Task Force Takedown', 'B', 'Agent Okoro', [['Agent Okoro', 'Zuri Task Force wants you both. Run, or end it here.']], [g.go('police', 'Go to Zuri Police'), g.hit(4, 'police', 'Defeat the four task-force officers'), g.wanted(4), g.lose()], 5000, 'The task force is broken. For now.'),
  M(3, 'Sunset', 'B', 'Lucia, Jason', [['Lucia', 'Whatever happens next, I want to see this sunset with you.']], [g.go('beachbar', 'Watch the sunset at the Beach Bar'), g.hold('beachbar', 8, 'Watch the sunset')], 1000, 'Warm sand. Cold bottles. A rare quiet.'),
  M(4, 'Bird in the Hand', 'J', 'Mr. Bello', [['Mr. Bello', 'Last job, Jason. A package at the hotel roof. Then we are even.']], [g.go('hotel', 'Go to the Grand Hotel'), g.hold('hotel', 6, 'Take the package'), g.wanted(3), g.lose()], 6000, 'The package was empty. Bello was waiting.'),
  M(4, 'Protective Custody', 'B', 'Lucia, Jason', [['Lucia', 'They have Rauf. They want to trade him for us.'], ['Jason', 'Then we take him back. All of him.']], [g.car('Take a car'), g.drive('hospital', 'Drive to the hospital'), g.hit(3, 'hospital', 'Rescue Rauf from the three guards'), g.wanted(4), g.lose(), g.go('home', 'Go home')], 50000, '')
];
MIS.forEach((m, i) => { m.id = i; const ends = m.steps.filter((s) => s.d); m.end = ends.length ? ends[ends.length - 1].d : 'home'; m.at = i === 0 ? 'home' : MIS[i - 1].end; });
// first missions start where the previous one ended; the first one starts at home

/* ================= state ================= */
let idx = load('camp', 0), run = null, failFlag = false, wpKey = '', wpT = 0, banner = null, bond = load('bond', 40), told = {}, lastMode = '';
const done = () => idx;
const chip = document.createElement('div'); chip.style.cssText = 'position:fixed;left:50%;top:max(64px,calc(env(safe-area-inset-top) + 56px));transform:translateX(-50%);z-index:29;max-width:86vw;padding:6px 12px;border-radius:10px;background:#000b;border:1px solid #ffd40088;color:#fff;font:13px system-ui,sans-serif;text-align:center;display:none';
document.body.appendChild(chip);
const pas = document.createElement('div'); pas.style.cssText = 'position:fixed;left:0;right:0;top:28%;z-index:60;text-align:center;pointer-events:none;display:none;text-shadow:0 3px 14px #000';
document.body.appendChild(pas);
function passed(m, text) { pas.innerHTML = '<div style="font:900 clamp(28px,7vw,70px) system-ui;color:#ffd400;letter-spacing:.08em">MISSION PASSED</div><div style="font:800 clamp(16px,3vw,28px) system-ui;color:#8dff8d">' + m.t + ' &middot; +$' + m.reward.toLocaleString() + '</div><div style="font:14px system-ui;color:#ddd;margin-top:6px">' + text + '</div>'; pas.style.display = 'block'; setTimeout(() => { pas.style.display = 'none'; }, 5200); }
const SPEAK = { Lucia: 'girl', Jason: 'boy' };
async function speak(lines, mission) {
  const CP = window.__camp; CP && CP.cutOn(); window.__cutSkip = false;
  try { await speak0(lines, mission); } finally { CP && CP.cutOff(); }
}
async function speak0(lines, mission) {
  for (const [who, text] of lines) {
    if (window.__cutSkip) return;
    const v = SPEAK[who] || (/mama tola|zainab|forger|headmistress/i.test(who) ? 'npcf' : 'npcm');
    const actor = who === cur() ? P.a : (who === other() ? Z.partner : null);
    try { Z.say(v, text, actor || null, who); } catch { /* none */ }
    for (let w = 0, ms = 2300 + text.length * 38; w < ms && !window.__cutSkip; w += 100) await sleep(100);
    if (mission && run && run.m !== mission) return;
  }
}
function leadBanner(a, b) { const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;z-index:80;display:grid;place-items:center;background:radial-gradient(ellipse,#000000aa,#000000dd);pointer-events:none;text-align:center;color:#fff;transition:opacity .6s'; d.innerHTML = '<div><div style="font:900 clamp(30px,8vw,84px) system-ui;letter-spacing:.08em;color:#ffd400;text-shadow:0 0 30px #ff9a00">' + a + '</div><div style="font:600 clamp(14px,3vw,24px) system-ui;margin-top:8px">' + b + '</div></div>'; document.body.appendChild(d); setTimeout(() => { d.style.opacity = 0; }, 2600); setTimeout(() => d.remove(), 3300); }
function setWp(x, z, text) { try { Z.setWaypoint(x, z, text); } catch { /* none */ } }
function refreshWp() {
  if (S.mode !== 'play') return; wpKey = '';
  if (!run) { const m = MIS[idx]; if (!m) return; const d = doorOf(m.at); setWp(d.x, d.z, 'Mission ' + (idx + 1) + ': ' + m.t); return; }
  if (run.lock) return; const s = run.steps[run.i]; if (!s) return;
  let x, z; if (s.d) { const d = doorOf(s.d); x = d.x; z = d.z; } else if (s.k === 'lose') { const d = doorOf('home'); x = d.x; z = d.z; } else if (s.k === 'car') { const c = (Z.parked ? Z.parked() : []).slice().sort((a, b) => hyp(a.x - P.x, a.z - P.z) - hyp(b.x - P.x, b.z - P.z))[0]; if (c) { x = c.x; z = c.z; } }
  if (x != null) setWp(x, z, s.t || run.m.t);
}
Z.clearWaypoint = () => refreshWp();
function beginMission(m, replay) {
  if (run || S.mode !== 'play') return;
  if (S.wanted > 0) { Z.toast('Lose the police first.', 'warn'); return; }
  run = { m, i: 0, t: 0, hold: 0, lock: true, tg: [], replay: !!replay, steps: m.steps.map((x) => ({ ...x })), cp: null, peak: S.wanted, start: { money: S.money, resp: (window.__camp ? __camp.respect() : 0), wanted: S.wanted } };
  if (m.w === 'L' && cur() !== 'Lucia') { Z.becomeLead('Lucia'); leadBanner('NOW PLAYING: LUCIA', 'Lucia leads this mission. Jason supports her.'); } else if (m.w !== 'L' && cur() !== 'Jason') { Z.becomeLead('Jason'); leadBanner('NOW PLAYING: JASON', 'Back to Jason.'); }
  Z.toast('Mission ' + (m.id + 1) + ' of ' + MIS.length + ': ' + m.t + '  (' + CH[m.c] + ')', 'good');
  speak([...((window.__camp && __camp.callback(m)) || []), ...m.intro], m).then(() => { if (run && run.m === m) { run.lock = false; run.i = 0; enter(); } });
}
function checkpoint() { if (run.steps.length >= 4 && ['go', 'car', 'hold'].includes(run.steps[run.i].k) && run.i > 0 && (!run.cp || run.cp.i < run.i)) { run.cp = { i: run.i }; Z.toast('Checkpoint saved', 'good'); try { SFX.chime && SFX.chime(); } catch { /* none */ } } }
function enter() { const s = run.steps[run.i]; if (!s) return; run.t = 0; run.hold = 0; run.act = false; checkpoint();
  if (s.k === 'choice') { run.lock = true; const CP = window.__camp; if (!CP) { run.steps.splice(run.i, 1); return enter(); } CP.choose(run, s, (branch) => { run.steps.splice(run.i, 1, ...branch); if (s.skip && branch.length) { const at = run.i + branch.length; if (run.steps[at] && run.steps[at].k === 'targets') run.steps.splice(at, 1); } run.lock = false; if (run.i >= run.steps.length) return win(); enter(); }); return; }
  if (s.k === 'targets') { run.tg = []; const list = (Z.npcs ? Z.npcs() : []).filter((n) => n && n.g && !n.fall).slice(0, s.n), d = doorOf(s.d);
    list.forEach((n, k) => { n.x = d.x + Math.cos(k * 2) * 7 + rnd(-2, 2); n.z = d.z + Math.sin(k * 2) * 7 + rnd(-2, 2); n.__tgt = true; n.__tfall = false; n.name = 'Target'; run.tg.push(n); const E = window.__extras18; try { E && E.trait(n) && (E.trait(n).t = 'hothead'); E && E.startFight(n); } catch { /* none */ } }); run.need = run.tg.length; }
  if (s.k === 'wanted') { S.wanted = Math.max(S.wanted, s.n); S.wantedT = 40; try { Z.onWanted && Z.onWanted(); } catch { /* none */ } Z.toast('ALARM! Police wanted level ' + s.n, 'warn'); }
  if (s.k === 'pay' && !s.done) { s.done = true; S.money = Math.max(0, S.money + s.v); Z.toast((s.v < 0 ? 'You paid $' + (-s.v) : 'You got $' + s.v), s.v < 0 ? 'warn' : 'good'); }
  refreshWp(); if (s.t) Z.toast(s.t, 'good'); }
function next() { run.i++; if (run.i >= run.steps.length) return win(); enter(); }
async function win() {
  const m = run.m; run.lock = true; run.win = true; chip.style.display = 'none';
  S.money += m.reward; try { SFX.coins && SFX.coins(); SFX.chime && SFX.chime(); } catch { /* none */ }
  bond = clamp(bond + (m.w === 'B' ? 4 : 2), 0, 100); save('bond', bond);
  let out = m.out; if (m.id === MIS.length - 1) out = bond < 35 ? 'Ending: Separate Ways. They freed Rauf, but Jason and Lucia drifted apart in the end.' : bond < 70 ? 'Ending: Uneasy Partners. Rauf is free. Jason and Lucia trust each other... mostly.' : 'Ending: Together for Good. They did it all as a team, and Zuri City will remember them.';
  const CP = window.__camp; if (CP) CP.missionDone(m);
  passed(m, out);
  if (!run.replay && idx === m.id) { idx = m.id + 1; save('camp', idx); }
  const t0 = performance.now(); if (CP) { CP.result(m, run); await speak(CP.post(m), null); }
  const left = 5200 - (performance.now() - t0); if (left > 0) await sleep(left);
  if (CP) CP.resultOff(); run = null; refreshWp();
  if (idx >= MIS.length && !told.end) { told.end = 1; Z.toast('Campaign complete: all 37 story missions!', 'good'); }
}
function tick(dt) {
  if (!run || run.lock) return; const s = run.steps[run.i]; if (!s) return; run.t += dt; const car = S.inCar; run.peak = Math.max(run.peak || 0, S.wanted);
  const near = (id, r) => { const d = doorOf(id); return hyp(P.x - d.x, P.z - d.z) < r; };
  if (s.k === 'go') { if (near(s.d, 9)) { if (s.quiet && S.wanted > 0) { chip.textContent = 'Too hot: lose the police first'; chip.style.display = 'block'; return; } chip.style.display = 'none'; next(); } }
  else if (s.k === 'car') { if (car) next(); else if (run.t > 12 && !run.nag) { run.nag = 1; Z.toast('Walk up to a car and press E', 'warn'); } }
  else if (s.k === 'drive') { if (!car) { if (run.t > 10 && !(run.nag2 > 0)) { run.nag2 = 1; Z.toast('Get back in a car and drive', 'warn'); } } else if (near(s.d, 15) && Math.abs(car.v) < 6) next(); }
  else if (s.k === 'hold') { if (near(s.d, 10) && !(car && Math.abs(car.v) > 8)) run.hold += dt; else run.hold = Math.max(0, run.hold - dt * 2); chip.textContent = (s.t || 'Hold') + '  ' + Math.min(100, Math.round(run.hold / s.n * 100)) + '%'; chip.style.display = 'block'; if (run.hold >= s.n) { chip.style.display = 'none'; next(); } }
  else if (s.k === 'talk') { if (near(s.d, 12)) run.hold += dt; else run.hold = Math.max(0, run.hold - dt * 2); chip.textContent = (s.t || 'Talk your way out') + '  ' + Math.min(100, Math.round(run.hold / s.n * 100)) + '%'; chip.style.display = 'block';
    if (run.hold >= s.n) { chip.style.display = 'none'; const CP = window.__camp; const ok = !CP || CP.talkRoll(); if (ok) { Z.toast('They believed you. Nobody gets hurt.', 'good'); next(); } else { Z.toast('They did not believe you! It is a fight.', 'warn'); run.steps.splice(run.i, 1, g.hit(2, s.d, 'They are attacking. Fight back!')); enter(); } } }
  else if (s.k === 'wanted') { next(); } else if (s.k === 'pay') { next(); }
  else if (s.k === 'lose') { if (S.wanted === 0) { run.z = (run.z || 0) + dt; if (run.z > 2.5) next(); } else run.z = 0; }
  else if (s.k === 'targets') {
    let alive = 0; for (const n of run.tg) { if (n.fall > 0) n.__tfall = true; if (!n.__tfall) alive++; }
    chip.textContent = (s.t || 'Defeat the targets') + ': ' + (run.need - alive) + ' / ' + run.need; chip.style.display = 'block';
    run.re = (run.re || 0) + dt; if (run.re > 6) { run.re = 0; for (const n of run.tg) if (!n.__tfall) { try { window.__extras18 && window.__extras18.startFight(n); } catch { /* none */ } if (hyp(n.x - P.x, n.z - P.z) > 70) { n.x = P.x + rnd(-8, 8); n.z = P.z + rnd(-8, 8); } } }
    if (alive === 0 || run.t > 130) { chip.style.display = 'none'; for (const n of run.tg) n.__tgt = false; if (S.wanted < 1 && s.n >= 2) { /* silent: the thugs were criminals */ } next(); }
  }
}
/* death / busted: a Mission Failed screen with the reason and a Retry button, then restart from the last checkpoint (or the start) */
function failCheck() {
  if (S.mode === 'fail') { if (!failFlag) { failFlag = true; if (run && !run.win && window.__camp) window.__camp.noteFail(); } }
  else if (failFlag && S.mode === 'play') {
    failFlag = false;
    if (run && !run.win) {
      const r = run, m = r.m, rp = r.replay; chip.style.display = 'none'; r.lock = true; if (r.fighters) r.fighters = null;
      const retry = () => { if (!run || run !== r) return; if (r.cp) { Z.toast('Restarting from your checkpoint', 'good'); r.i = r.cp.i; r.lock = false; S.wanted = 0; r.peak = 0; enter(); } else { run = null; beginMission(m, rp); } };
      if (window.__camp) window.__camp.failScreen(m, !!r.cp, retry, () => { run = null; chip.style.display = 'none'; refreshWp(); }); else setTimeout(retry, 1500);
    }
  }
}
/* the start marker: walk (or drive) into it to begin the next mission */
function trigger() {
  if (run || window.__sideActive || S.mode !== 'play' || S.interior || idx >= MIS.length || Z.frozen) return; const m = MIS[idx], d = doorOf(m.at);
  if (hyp(P.x - d.x, P.z - d.z) < 8 && S.wanted === 0) beginMission(m, false);
}

/* ================= Jason & Lucia behaviour ================= */
let free = false, wt = null, wait = 0, wtimer = 0, paxT = 25, cd = 0;
Z.partnerWander = () => free && !S.interior;
const unlocked = () => idx >= 4; const hideSw = document.createElement('style'); hideSw.textContent = 'button.__sw{display:none!important}'; document.head.appendChild(hideSw); setInterval(() => { document.querySelectorAll('body > button').forEach((b) => { if (/^\u21C4 /.test(b.textContent)) b.classList.add('__sw'); }); }, 1500);
const prevSwitch = Z.switchLead;
Z.switchLead = () => {
  if (S.mode !== 'play') return; if (!(run && run.m.w === 'L')) return Z.toast('You play as Jason. The story switches to Lucia for special missions.', 'good');
  if (!unlocked()) return Z.toast('Switching unlocks after the mission "First Coffee".', 'warn');
  if (run && run.m.w !== 'B' && run.m.w !== cur()[0]) return Z.toast('This mission needs ' + (run.m.w === 'J' ? 'Jason' : 'Lucia') + '.', 'warn');
  if (run && run.m.w !== 'B') return Z.toast('This mission is played as ' + cur() + ' only.', 'warn');
  if (S.interior) return Z.toast('You cannot switch indoors.', 'warn');
  prevSwitch && prevSwitch();
};
const nm = () => (Z.partner && Z.partner.nm) || other();
function meetSplit() {
  if (S.mode !== 'play' || S.interior) return; free = !free; wt = null; wait = 2;
  Z.toast(free ? 'Split up: ' + nm() + ' goes off on their own. Switch (Tab) to play as them.' : 'Meet up: ' + nm() + ' is coming back to you.', 'good');
  try { Z.say(other() === 'Lucia' ? 'girl' : 'boy', free ? 'I will see what trouble I can find. Call me.' : 'On my way. Wait for me.', Z.partner, nm()); } catch { /* none */ }
}
addEventListener('keydown', (e) => { if (e.target.tagName === 'INPUT' || S.mode !== 'play') return; const k = e.key.toLowerCase(); if (k === 'g') meetSplit(); if (k === 'q') melee(); });
function wanderPartner(dt) {
  const pr = Z.partner; if (!pr || !free || S.interior) return; pr.g.visible = !S.inCar || true;
  if (wait > 0) { wait -= dt; pr.walkAnim(0, dt); pr.y = P.y; pr.sync(); return; }
  if (!wt) { const ds = Z.city.doors.filter((d) => d.name && hyp(d.x - pr.x, d.z - pr.z) > 14 && hyp(d.x - pr.x, d.z - pr.z) < 160); const d = ds.length ? pick(ds) : null; wt = d ? { x: d.x + rnd(-3, 3), z: d.z + rnd(-3, 3) } : { x: pr.x + rnd(-40, 40), z: pr.z + rnd(-40, 40) }; wtimer = 0; }
  wtimer += dt; const dx = wt.x - pr.x, dz = wt.z - pr.z, d = hyp(dx, dz);
  if (d < 2 || wtimer > 40) { wt = null; wait = rnd(4, 10); return; }
  pr.yaw += angDiff(pr.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 6); const sp = 2.4; try { Z.slide(pr, Math.sin(pr.yaw) * sp * dt, Math.cos(pr.yaw) * sp * dt, 0.4); } catch { /* none */ } pr.y = P.y; pr.sync(); pr.walkAnim(sp, dt);
}
function melee() {
  if (S.inCar || S.interior || cd > 0) return; cd = 0.7; const lu = cur() === 'Lucia'; let best = null, bd = 9;
  for (const n of Z.npcs ? Z.npcs() : []) { if (!n.g.visible || n.fall > 0) continue; const vx = n.x - P.x, vz = n.z - P.z, d = hyp(vx, vz); if (d > 2.4) continue; const a = Math.abs(angDiff(P.yaw, Math.atan2(vx, vz))); if (a > 1.1) continue; if (d < bd) { bd = d; best = n; } }
  try { P.noise = 40; } catch { /* none */ }
  if (!best) return Z.toast(lu ? 'Lucia swings at the air.' : 'Jason throws a punch.', 'good');
  best.__hits = (best.__hits || 0) + 1;
  if (lu || best.__hits >= 2) { best.fall = lu ? 3 : 2.5; best.__hits = 0; Z.toast(lu ? 'Lucia, the prison-yard fighter, drops them in one hit!' : 'Jason finishes it with a second hit.', 'good'); } else Z.toast('Jason lands a hit. One more.', 'good');
  try { if (S.wanted < 1 && Z.witness) Z.witness(20); } catch { /* none */ }
}
const fb = document.createElement('button'); fb.textContent = '\u{1F44A} Punch'; fb.style.cssText = 'position:fixed;left:max(14px,env(safe-area-inset-left));top:max(116px,calc(env(safe-area-inset-top) + 108px));z-index:30;padding:8px 12px;border-radius:12px;border:1px solid #fff5;background:#000a;color:#fff;font:600 13px system-ui;display:none';
fb.addEventListener('click', melee); fb.addEventListener('touchend', (e) => { e.preventDefault(); melee(); }); document.body.appendChild(fb);
const mb = document.createElement('button'); mb.style.cssText = fb.style.cssText.replace(/top:[^;]+;/, 'top:max(160px,calc(env(safe-area-inset-top) + 152px));'); mb.addEventListener('click', meetSplit); mb.addEventListener('touchend', (e) => { e.preventDefault(); meetSplit(); }); document.body.appendChild(mb);
const pax = document.createElement('div'); pax.style.cssText = 'position:fixed;left:50%;bottom:max(70px,calc(env(safe-area-inset-bottom) + 64px));transform:translateX(-50%);z-index:29;padding:5px 12px;border-radius:999px;background:#000b;color:#fff;font:12px system-ui;display:none'; document.body.appendChild(pax);

/* ================= phone tabs ================= */
const tabs = (Z.phoneTabs = Z.phoneTabs || []); for (let i = tabs.length - 1; i >= 0; i--) if (tabs[i].k === 'duo') tabs.splice(i, 1);
const ST = (i) => (i < idx ? '✓' : i === idx ? '▶' : '\u{1F512}');
tabs.push({ k: 'story', n: 'Story', render() {
  let h = '<small style="color:#9aa">The Zuri story: 5 chapters, ' + MIS.length + ' missions inspired by GTA 6. ' + Math.min(idx, MIS.length) + ' done.</small><br>';
  h += '<div class="row"><div><b>' + (idx < MIS.length ? 'Next: ' + MIS[idx].t : 'Campaign complete') + '</b><small>' + (idx < MIS.length ? 'Marker is on your map. Walk into it to start.' : 'Replay any mission below.') + '</small></div></div>';
  let c = -1; MIS.forEach((m, i) => { if (m.c !== c) { c = m.c; h += '<b style="display:block;margin:10px 0 2px;color:#ffd400">Chapter ' + (c + 1) + ': ' + CH[c] + '</b>'; }
    h += '<div class="row" style="opacity:' + (i > idx ? 0.5 : 1) + '"><div><b>' + ST(i) + ' ' + (i + 1) + '. ' + m.t + '</b><small>' + (m.w === 'J' ? 'Jason' : m.w === 'L' ? 'Lucia' : 'Both') + ' &middot; $' + m.reward.toLocaleString() + (run && run.m === m ? ' &middot; in progress' : '') + '</small></div>' + (i <= idx ? '<button class="go y" data-a="ms" data-n="' + i + '">' + (i < idx ? 'Replay' : 'Start') + '</button>' : '') + '</div>'; });
  return h;
}, on(a, b) { if (a === 'ms') { const i = +b.dataset.n; Z.closePhone && Z.closePhone(); run = null; chip.style.display = 'none'; setTimeout(() => { if (i <= idx) beginMission(MIS[i], i < idx); }, 80); return true; } return false; } });
tabs.push({ k: 'duo', n: 'Jason & Lucia', render() {
  const lab = bond < 35 ? 'Distant' : bond < 70 ? 'Close' : 'Inseparable';
  return '<small style="color:#9aa">Like GTA 6: play as a couple or split up and cause chaos alone.</small><br>'
    + '<div class="row"><div><b>Playing: ' + cur() + '</b><small>' + (unlocked() ? 'Tap to switch to ' + other() + '.' : 'Switching unlocks after the mission "First Coffee".') + '</small></div><button class="go y" data-a="sw">Switch</button></div>'
    + '<div class="row"><div><b>' + (free ? 'Split up' : 'Together') + '</b><small>' + (free ? nm() + ' wanders the city on their own.' : nm() + ' follows you and rides in the passenger seat.') + '</small></div><button class="go y" data-a="ms2">' + (free ? 'Meet up (G)' : 'Split up (G)') + '</button></div>'
    + '<div class="row"><div><b>Bond: ' + lab + ' (' + Math.round(bond) + '%)</b><small>Stay close and finish missions together to raise it. It decides the ending.</small></div></div>'
    + '<div class="row"><div><b>Jason</b><small>Ex-military. Tougher (less damage), wider aim assist, needs two punches.</small></div></div>'
    + '<div class="row"><div><b>Lucia</b><small>Prison-yard fighter. Drops people in one punch (Q), police lose her faster.</small></div></div>';
}, on(a) { if (a === 'sw') { Z.closePhone && Z.closePhone(); setTimeout(() => Z.switchLead(), 50); return true; } if (a === 'ms2') { Z.closePhone && Z.closePhone(); setTimeout(meetSplit, 50); return true; } return false; } });

/* ================= per frame ================= */
Z.hasJob = () => true; Z.askWork = () => Z.toast('Story missions replace surprise jobs. Open Phone > Story.', 'good');
const sayO = Z.say; Z.say = function (v, t, a, n) { if (v === 'friend' && /come to my house/i.test(t || '')) return; return sayO.apply(this, arguments); };
const prev = Z.update;
Z.update = (dt) => {
  prev && prev(dt); cd = Math.max(0, cd - dt); const play = S.mode === 'play';
  fb.style.display = play && !S.interior && !S.inCar ? 'block' : 'none'; mb.style.display = play && !S.interior && unlocked() ? 'block' : 'none'; mb.textContent = free ? '\u{1F91D} Meet up' : '↔ Split up';
  failCheck(); if (!play) return;
  if (!told.start) { told.start = 1; if (cur() !== 'Jason' && !(run && run.m.w === 'L')) Z.becomeLead('Jason'); setTimeout(refreshWp, 400); setTimeout(() => Z.toast('Story missions: follow the marker. Phone > Story lists all ' + MIS.length + '.', 'good'), 3500); }
  wpT -= dt; if (wpT <= 0) { wpT = 2; if (!Z.isWaypoint()) refreshWp(); }
  if (!run) trigger(); else tick(dt);
  if (Z.partner) { wanderPartner(dt);
    const d = hyp(Z.partner.x - P.x, Z.partner.z - P.z); bond = clamp(bond + dt * (!free && d < 25 ? 0.008 : free ? -0.01 : -0.004), 0, 100);
    if (S.inCar && !free) { pax.textContent = '\u{1F4F1} ' + nm() + ' is in the passenger seat, scrolling the phone'; pax.style.display = 'block'; paxT -= dt; if (paxT <= 0) { paxT = rnd(30, 55); try { Z.say(other() === 'Lucia' ? 'girl' : 'boy', pick(['Slow down, Jason.', 'Nice driving. Not.', 'Watch the road, I am looking at my phone.', 'Turn left up here.']).replace('Jason', cur()), null, nm()); } catch { /* none */ } } } else pax.style.display = 'none'; }
  if (play && Math.floor(S.time || 0) % 20 === 0) save('bond', bond);
};
window.__extras19 = { g, MIS, doorOf, get idx() { return idx; }, set idx(v) { idx = v; }, get run() { return run; }, beginMission, tick, melee, meetSplit, get free() { return free; }, get bond() { return bond; }, set bond(v) { bond = clamp(v, 0, 100); save('bond', bond); } };
})();
