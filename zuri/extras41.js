// ZURI CITY extras 41: better missions.
//  - short Jason & Lucia cutscene talk before and after every one of the 37 story missions (letterbox bars, Skip button)
//  - choices (fight / run / bribe / talk) in 8 missions; the story remembers them (later lines, the ending)
//  - Mission Failed screen with the reason and a Retry button; long missions restart from a checkpoint (see extras19)
//  - results card after each mission: money, respect and wanted level
//  - side missions: taxi driver, delivery rider, ambulance driver, police helper, racing (phone > Side jobs)
(() => {
'use strict';
const { S, P, hyp, clamp } = Z;
const E19 = () => window.__extras19;
const rnd = (a, b) => a + Math.random() * (b - a), pick = (a) => a[Math.floor(Math.random() * a.length)], sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const load = (k, d) => { try { return JSON.parse(localStorage.getItem('zuri_' + k)) ?? d; } catch { return d; } }, save = (k, v) => { try { localStorage.setItem('zuri_' + k, JSON.stringify(v)); } catch { /* none */ } };
const $css = document.createElement('style'); document.head.appendChild($css);
$css.textContent = `
.cutbar{position:fixed;left:0;right:0;height:11vh;background:#000;z-index:70;pointer-events:none;transition:transform .5s}
#cutT{top:0;transform:translateY(-100%)}#cutB{bottom:0;transform:translateY(100%)}
.cutOn #cutT,.cutOn #cutB{transform:none}
#cutSkip{position:fixed;right:max(14px,env(safe-area-inset-right));bottom:calc(11vh + 10px);z-index:72;padding:10px 16px;border:0;border-radius:10px;background:#000a;color:#fff;font:700 14px system-ui;display:none}
.cutOn #cutSkip{display:block}
.mcard{position:fixed;z-index:75;left:50%;transform:translateX(-50%);background:#0b0f18ee;border:1px solid #ffffff33;border-radius:16px;padding:14px 18px;color:#fff;font:15px system-ui;min-width:250px;max-width:92vw;text-align:left}
.mcard h3{margin:0 0 8px;font:800 16px system-ui;color:#ffd400;letter-spacing:.06em}
.mcard .r{display:flex;justify-content:space-between;gap:18px;padding:3px 0}
.mcard .up{color:#7dff9a;font-weight:800}.mcard .dn{color:#ff7d7d;font-weight:800}
#mfail,#mchoice{position:fixed;inset:0;z-index:90;display:none;place-items:center;background:radial-gradient(ellipse,#000000b0,#000000ee);color:#fff;font-family:system-ui,sans-serif;text-align:center}
#mfail h1{font:900 clamp(30px,8vw,70px) system-ui;color:#ff4a4a;margin:0 0 6px;letter-spacing:.06em}
.mbtn{display:block;width:min(340px,86vw);margin:8px auto;padding:14px;border:0;border-radius:12px;background:#2a3246;color:#fff;font:800 16px system-ui}
.mbtn.y{background:#ffd400;color:#111}.mbtn.r{background:#c8102e}.mbtn[disabled]{opacity:.4}
#sideBar{position:fixed;left:50%;transform:translateX(-50%);top:max(110px,calc(env(safe-area-inset-top) + 100px));z-index:28;max-width:88vw;background:#000c;border:2px solid #2f9a55;border-radius:12px;padding:6px 12px;color:#fff;font:700 13px system-ui;text-align:center;display:none}
#sideBar small{display:block;font-weight:400;opacity:.85}
`;
const mk = (id, cls, html) => { const d = document.createElement('div'); if (id) d.id = id; if (cls) d.className = cls; if (html) d.innerHTML = html; document.body.appendChild(d); return d; };
mk('cutT', 'cutbar'); mk('cutB', 'cutbar'); const skipB = document.createElement('button'); skipB.id = 'cutSkip'; skipB.type = 'button'; skipB.textContent = 'Skip \u25B8'; document.body.appendChild(skipB);
skipB.onclick = () => { window.__cutSkip = true; };
addEventListener('keydown', (e) => { if (document.body.classList.contains('cutOn') && (e.key === 'Enter' || e.key === ' ')) { window.__cutSkip = true; } });
let cutDepth = 0, wasFrozen = false;

/* ---------------- respect and the story's memory of your choices ---------------- */
let resp = load('resp', 0), mem = load('mem', { fight: 0, run: 0, bribe: 0, talk: 0, last: null });
const addResp = (n) => { resp = Math.max(0, resp + n); save('resp', resp); };
Z.respect = () => resp;

/* ---------------- the talk: 2 lines before, 2 lines after, every mission ---------------- */
const J = 'Jason', L = 'Lucia';
const PRE = [
  [[J, 'Okay. Deep breath. Today we start again.'], [L, 'I can see the gate from here. Do not be late, Jason.']],
  [[L, 'We need money before the end of the week.'], [J, 'Then I will sell sunglasses all day, if I have to.']],
  [[J, 'Let us look at flats tonight.'], [L, 'A small one. With a lock on the inside.']],
  [[L, 'Go and see Mama Tola. She is angry, but she is fair.'], [J, 'I will pay her back and buy us some peace.']],
  [[J, 'We have no good clothes for this city.'], [L, 'Then we shop smart. We do not want to look poor.']],
  [[J, 'You go and rest, Lucia. You deserve it.'], [L, 'I will. But keep your phone on, Jason.']],
  [[L, 'This hotel is too expensive for us.'], [J, 'I know. We leave today, with a car.']],
  [[J, 'Chidi says there is work at the bank.'], [L, 'Be careful. Work that starts at a bank never ends well.']],
  [[L, 'Mr. Bello has money and he has enemies.'], [J, 'Then we listen first and say yes later.']],
  [[J, 'How long will the papers take?'], [L, 'Long enough to be nervous. Stay calm for me.']],
  [[L, 'Tonight is a big night at the party hotel.'], [J, 'Big crowds and loud music. We stay close to each other.']],
  [[J, 'Rauf wants to see me drive.'], [L, 'Then drive like you want the job, Jason.']],
  [[L, 'I heard some men were asking about you.'], [J, 'Then I will find them first.']],
  [[J, 'A parcel across town and no questions.'], [L, 'Do not open it. I know that look in your eye.']],
  [[L, 'Inside the bank, keep your hands in your pockets.'], [J, 'No noise. No police. Just a quiet walk.']],
  [[J, 'A silver coupe, parked by the beach.'], [L, 'Take it. But please, do not let the police see you.']],
  [[L, 'This is the big one, Jason.'], [J, 'I know. Stay with me and we will both come home.']],
  [[J, 'Okonkwo knows every door in this bank.'], [L, 'Ask him about one door, not ten.']],
  [[L, 'Mr. Bello wants his cars back.'], [J, 'Then I will bring them back. Gently.']],
  [[J, 'A safe in a hotel room. It sounds simple.'], [L, 'Simple jobs are the ones that go wrong. Be quick.']],
  [[L, 'Boobie wants something from the club basement.'], [J, 'Then I will ask nicely first.']],
  [[J, 'Someone is taking our share.'], [L, 'Then we go to the bank and ask why.']],
  [[L, 'This job is bigger than anything we did before.'], [J, 'We have each other. That is enough.']],
  [[J, 'Zainab invited us to the beach tonight.'], [L, 'Good. I have not danced in a long time.']],
  [[L, 'Two cars for the hotel garage. Easy money.'], [J, 'Easy money is never easy, but I will try.']],
  [[J, 'The police have questions for you.'], [L, 'Then pay the lawyer and let us be done.']],
  [[L, 'A party tonight. Please, no fights.'], [J, 'I promise. I will smile and carry drinks.']],
  [[J, 'Heavy boxes and a quiet hospital.'], [L, 'Do not ask what is inside. We just deliver.']],
  [[L, 'They want photos of me on the beach.'], [J, 'You look good. Let them take the photos.']],
  [[J, 'Three men owe Mr. Bello money.'], [L, 'Be firm, Jason. Not cruel.']],
  [[L, 'A little boy took a woman\'s bag.'], [J, 'Be soft with him. He is only a child.']],
  [[J, 'The headliner is late and the crowd is loud.'], [L, 'Then find him, or find someone better.']],
  [[L, 'Forty trays of jollof rice, one hour.'], [J, 'Then we must not stop for traffic.']],
  [[J, 'The task force wants us. Both of us.'], [L, 'Then we face them together, or we run together.']],
  [[L, 'I only want one quiet evening with you.'], [J, 'Then let us go and watch the sunset.']],
  [[J, 'Bello says this is the last job.'], [L, 'That is what people say before the worst job.']],
  [[L, 'Rauf is in trouble because of us.'], [J, 'Then we bring him home. All of us.']],
];
const POST = [
  [[L, 'I can breathe again. Thank you for coming, Jason.'], [J, 'I would never leave you in there. Let us go.']],
  [[J, 'Four hundred dollars and a sunburn.'], [L, 'Not bad for one day. I am proud of you.']],
  [[L, 'A flat of our own. I still cannot believe it.'], [J, 'It is small, but it is ours.']],
  [[J, 'Mama Tola forgave me. I think.'], [L, 'She smiled twice. That means yes.']],
  [[L, 'You look sharp in those clothes.'], [J, 'And you look like someone who owns the city.']],
  [[L, 'That was the best afternoon I have had in years.'], [J, 'Good. You deserve many more like it.']],
  [[J, 'We got out without paying. We should not come back here.'], [L, 'Agreed. Let us keep moving.']],
  [[L, 'So the bank is where it begins.'], [J, 'Yes. Stay close to me from now on.']],
  [[J, 'Bello is generous, but I do not trust him.'], [L, 'Nobody should. Be careful, Jason.']],
  [[L, 'Now I have a new name and a new life.'], [J, 'You will always be Lucia to me.']],
  [[J, 'That party was loud, but we stayed safe.'], [L, 'Barely. My feet still hurt.']],
  [[L, 'Rauf looked pleased with your driving.'], [J, 'That worries me more than the road.']],
  [[J, 'Those men will not bother us again.'], [L, 'I hope you did not hurt anyone badly.']],
  [[L, 'Did you open the parcel?'], [J, 'No. I am not a fool. But I wanted to.']],
  [[J, 'Nobody saw anything. The bank was quiet.'], [L, 'Good. A quiet job is a good job.']],
  [[L, 'Randy paid in cash and left without a word.'], [J, 'I like clients who say nothing.']],
  [[J, 'We did it. The vault was heavy but it opened.'], [L, 'Count it twice. Then let us sleep.']],
  [[L, 'Okonkwo gave you something useful.'], [J, 'The third door. We will not forget it.']],
  [[J, 'Bello has his cars back.'], [L, 'And we are still alive. Good day.']],
  [[L, 'My hands are still shaking.'], [J, 'You were brilliant, Lucia. Let us go home.']],
  [[J, 'I did not ask what was in the bricks.'], [L, 'Good. Some answers cost too much.']],
  [[L, 'The fees are paid, in full.'], [J, 'Now nobody takes our share again.']],
  [[J, 'The cartel job is done. We are free of Rauf.'], [L, 'For now. People like him always come back.']],
  [[L, 'That was fun. We should do this more often.'], [J, 'Let us not make it a habit. The night was lucky.']],
  [[J, 'Not a single scratch on the cars.'], [L, 'Bello will smile at you for a day. Enjoy it.']],
  [[L, 'The police questions are gone. So is our money.'], [J, 'Money comes back. Freedom does not.']],
  [[J, 'Nobody got shot tonight. That is a record.'], [L, 'I will take a quiet night over a famous one.']],
  [[L, 'You carried a lot of boxes tonight.'], [J, 'I will feel it tomorrow, believe me.']],
  [[J, 'You looked amazing in those photos.'], [L, 'Stop it. But keep talking.']],
  [[L, 'They paid. I hope it ended there.'], [J, 'It did. Bello will be happy, which is a little scary.']],
  [[J, 'The boy gave the bag back.'], [L, 'I gave him a snack. Sometimes kindness is enough.']],
  [[L, 'The crowd is happy and the headliner played.'], [J, 'We should get paid for this more often.']],
  [[J, 'Two trays of jollof are missing.'], [L, 'I saw you eating, Jason. Do not lie.']],
  [[L, 'The task force is broken. For now.'], [J, 'For now. They will send more people.']],
  [[J, 'A quiet evening. I could stay here forever.'], [L, 'Then let us stay a little longer.']],
  [[L, 'The package was empty. It was a trap.'], [J, 'Then Bello is no friend of ours anymore.']],
  [[J, 'We did it, Lucia. Rauf is free.'], [L, 'Zuri City will not forget us. Let us go home.']],
];
// the choice moments: [mission id, step index, door, what happens, skips the fight step that follows?]
const CHOICES = { 8: [1, 'hotel', 'A Bello guard blocks the lift and asks why you are here.', 0], 12: [1, 'market', 'Three thugs block the alley. Their leader is smiling.', 1], 16: [1, 'bank', 'A bank guard stops you at the door and starts asking questions.', 0], 19: [1, 'hotel', 'A hotel guard spots you outside Room 912.', 0], 20: [1, 'party', 'Two club guards block the stairs to the basement.', 1], 21: [1, 'bank', 'The bank manager notices you and calls security.', 0], 29: [1, 'hospital', 'The debtors see you coming. One of them reaches for something.', 1], 36: [2, 'hospital', 'Three guards stand between you and Rauf.', 1] };
function setup() {
  const e = E19(); if (!e) return; const MIS = e.MIS;
  MIS.forEach((m, i) => { if (m.__cut) return; m.__cut = 1; m.intro = [...(PRE[i] || []), ...m.intro]; m.post = POST[i] || [];
    const c = CHOICES[i]; if (c) m.steps.splice(c[0], 0, { k: 'choice', d: c[1], t: c[2], skip: c[3], id: i }); });
}
setup();

/* ---------------- cutscene bars ---------------- */
const CAMP = {
  cutOn() { cutDepth++; if (cutDepth === 1) { wasFrozen = !!Z.frozen; Z.frozen = true; document.body.classList.add('cutOn'); } },
  cutOff() { cutDepth = Math.max(0, cutDepth - 1); if (cutDepth === 0) { document.body.classList.remove('cutOn'); if (!document.getElementById('mfail').style.display || document.getElementById('mfail').style.display === 'none') { if (!document.getElementById('mchoice').style.display || document.getElementById('mchoice').style.display === 'none') Z.frozen = wasFrozen; } } },
  respect: () => resp,
  post: (m) => { let l = (m.post || []).slice(); if (m.id === 36) { const st = style(); l = [...l, [L, st.line]]; } return l; },
  talkRoll: () => Math.random() < 0.6 + Math.min(0.25, resp / 400),
  missionDone(m) { addResp(4 + (m.w === 'B' ? 1 : 0)); },
  callback(m) {
    const l = mem.last; if (!l || m.id !== l.id + 1) return null;
    const t = { fight: [[L, 'People still talk about the fight. Maybe less noise this time, Jason.']], run: [[J, 'We ran last time. The police may still remember our faces.']], bribe: [[L, 'We paid our way out last time. That money is gone, Jason.']], talk: [[J, 'Talking worked last time. Let us try to be smart again.']] }[l.type];
    return t || null;
  },
};
function style() {
  const a = [['fight', mem.fight], ['run', mem.run], ['bribe', mem.bribe], ['talk', mem.talk]].sort((x, y) => y[1] - x[1]); const top = a[0];
  const line = !top[1] ? 'We did it our own way, Jason.' : { fight: 'We fought for every inch of this city. People fear us now.', run: 'We ran a lot, Jason. But we are still free.', bribe: 'We paid for peace many times. It was expensive, but nobody got hurt.', talk: 'We talked our way through. That is the best kind of power.' }[top[0]];
  return { top: top[1] ? top[0] : null, line };
}
CAMP.style = style;

/* ---------------- choices ---------------- */
const choiceBox = mk('mchoice', '', '<div><div style="font:800 13px system-ui;color:#ffd400;letter-spacing:.12em;margin-bottom:6px">YOU DECIDE</div><div id="mcT" style="font:700 clamp(18px,3.4vw,26px) system-ui;margin:0 18px 14px"></div><div id="mcB"></div></div>');
CAMP.choose = (run, s, done) => {
  const cost = 250 + 30 * run.m.id; Z.frozen = true; try { document.exitPointerLock && document.exitPointerLock(); } catch { /* none */ }
  const g = E19().g, opts = [
    ['fight', 'Fight them', 'y', () => (s.skip ? [] : [g.hit(2, s.d, 'Fight them off')])],
    ['run', 'Run for it', '', () => [g.wanted(2), g.lose('Lose the police')]],
    ['bribe', 'Bribe them  $' + cost, '', () => [g.pay(-cost)]],
    ['talk', 'Talk your way out', '', () => [{ k: 'talk', d: s.d, n: 5, t: 'Talk your way out' }]],
  ];
  choiceBox.querySelector('#mcT').textContent = s.t; const box = choiceBox.querySelector('#mcB'); box.innerHTML = '';
  opts.forEach(([id, label, cls, fn], i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'mbtn ' + cls; b.textContent = (i + 1) + '.  ' + label; if (id === 'bribe' && S.money < cost) { b.disabled = true; b.textContent += '  (not enough money)'; }
    b.onclick = () => pick1(id, fn); box.appendChild(b); });
  const keyH = (e) => { const n = +e.key; if (n >= 1 && n <= 4) { const o = opts[n - 1]; if (o[0] === 'bribe' && S.money < cost) return; pick1(o[0], o[3]); } };
  addEventListener('keydown', keyH);
  const pick1 = (id, fn) => { removeEventListener('keydown', keyH); choiceBox.style.display = 'none'; Z.frozen = false; mem[id]++; mem.last = { id: run.m.id, type: id }; save('mem', mem);
    const d = { fight: 3, run: -1, bribe: 0, talk: 3 }[id]; addResp(d);
    Z.toast({ fight: 'You chose to fight.', run: 'You chose to run.', bribe: 'You chose to bribe them.', talk: 'You chose to talk.' }[id], 'good');
    done(fn()); };
  choiceBox.style.display = 'grid';
};

/* ---------------- results card ---------------- */
let card = null;
function showCard(title, rows) { resultOff(); card = mk('', 'mcard', '<h3>' + title + '</h3>' + rows.map(([a, b, c]) => '<div class="r"><span>' + a + '</span><span class="' + (c || '') + '">' + b + '</span></div>').join('')); card.style.top = '52%'; }
function resultOff() { if (card) { card.remove(); card = null; } }
CAMP.resultOff = resultOff;
const stars = (n) => (n > 0 ? '\u2605'.repeat(n) : 'none');
CAMP.result = (m, run) => {
  const dm = S.money - run.start.money, dr = resp - run.start.resp;
  const wl = (run.peak || 0) > 0 ? 'peak ' + stars(run.peak) + ' \u2192 ' + (S.wanted > 0 ? stars(S.wanted) : 'cleared') : 'no police';
  showCard('RESULTS', [['Money', (dm >= 0 ? '+$' : '-$') + Math.abs(dm).toLocaleString(), dm >= 0 ? 'up' : 'dn'], ['Respect', (dr >= 0 ? '+' : '') + dr + '  (total ' + resp + ')', dr >= 0 ? 'up' : 'dn'], ['Wanted level', wl, run.peak > 0 ? 'dn' : 'up']].concat(window.__ecoRows ? window.__ecoRows(m) : []));
};
CAMP.showResult = showCard;

/* ---------------- Mission Failed ---------------- */
const failBox = mk('mfail', '', '<div><h1>MISSION FAILED</h1><div id="mfN" style="font:700 18px system-ui;color:#ddd;margin-bottom:4px"></div><div id="mfW" style="font:16px system-ui;color:#ffb0b0;margin:0 18px 6px"></div><div id="mfC" style="font:13px system-ui;color:#9fe0a8;margin-bottom:16px"></div><button class="mbtn y" id="mfR" type="button">RETRY</button><button class="mbtn" id="mfQ" type="button">Give up for now</button></div>');
let why = '';
CAMP.noteFail = () => { why = S.hp <= 0 ? 'You were killed. Stay out of gunfire and keep your health up.' : 'You were arrested. Lose the police before they catch you.'; };
CAMP.failScreen = (m, hasCp, retry, quit) => {
  Z.frozen = true; failBox.querySelector('#mfN').textContent = 'Mission ' + (m.id + 1) + ': ' + m.t; failBox.querySelector('#mfW').textContent = why || 'You failed the mission.';
  failBox.querySelector('#mfC').textContent = hasCp ? 'Checkpoint saved. You restart from your last checkpoint.' : 'You restart from the beginning of this mission.';
  failBox.querySelector('#mfR').textContent = hasCp ? 'RETRY FROM CHECKPOINT' : 'RETRY'; failBox.style.display = 'grid';
  failBox.querySelector('#mfR').onclick = () => { failBox.style.display = 'none'; Z.frozen = false; retry(); };
  failBox.querySelector('#mfQ').onclick = () => { failBox.style.display = 'none'; Z.frozen = false; quit(); };
};
window.__camp = CAMP;

/* ================= side missions ================= */
let side = null, bar = null, passenger = null, suspect = null, rival = null;
bar = mk('sideBar'); bar.onclick = () => { if (side) endSide(false, 'You cancelled.'); };
const doors = () => (Z.city.doors || []).filter((d) => d.name);
const fd = (d, off = 1.5) => ({ x: d.x + (d.face ? 2.5 : 0), z: d.z + (d.face || 1) * off });
function randDoor(minD, maxD, from) { const l = doors().filter((d) => { const h = hyp(d.x - from.x, d.z - from.z); return h > minD && h < maxD; }); return pick(l.length ? l : doors()); }
function person(x, z) { const e = Z.person({ female: Math.random() < 0.5, skin: pick([0x8d5a3a, 0x6b4128, 0xa8714a, 0x5a3a28]), shirt: pick([0xd8342b, 0x2f9a55, 0xf2c14e, 0x2f6fd8]), hair: 0x15110f, pants: 0x2b2b35, scale: 1 }); e.nm = 'Person'; e.kind = 'static'; e.r = 0.45; e.place(x, z, 0); e.sync(); return e; }
function dropPerson(e) { if (e) { try { Z.scene.remove(e.g); } catch { /* none */ } } }
function setWp() { const s = side.steps[side.i]; if (s) Z.setWaypoint(s.x, s.z, s.text); }
function canStart() {
  if (side) { Z.toast('Finish or cancel your side job first.', 'warn'); return false; }
  if (E19() && E19().run) { Z.toast('Finish your story mission first.', 'warn'); return false; }
  if (S.wanted > 0) { Z.toast('Lose the police first.', 'warn'); return false; } if (S.interior) { Z.toast('Go outside first.', 'warn'); return false; } return true;
}
function begin(o) { side = { i: 0, peak: 0, start: { money: S.money, resp, wanted: S.wanted, dmg: S.inCar ? S.inCar.dmg || 0 : 0 }, ...o }; side.t = side.limit; window.__sideActive = true; try { Z.closePhone && Z.closePhone(); } catch { /* none */ } closePhoneUI(); setWp(); Z.toast(side.title + ' started!', 'good'); try { SFX.chime(); } catch { /* none */ } }
function closePhoneUI() { const ph = document.querySelector('#phone'); if (ph && !ph.hidden) { ph.hidden = true; Z.frozen = false; } }
function endSide(ok, msg) {
  const s = side; side = null; window.__sideActive = false; bar.style.display = 'none'; dropPerson(passenger); passenger = null; dropPerson(suspect); suspect = null; if (rival) { try { Z.scene.remove(rival.m); } catch { /* none */ } rival = null; }
  try { Z.clearWaypoint(); } catch { /* none */ }
  if (ok) { const reward = s.pay ? s.pay() : s.reward, rs = s.resp || 3; S.money += reward; addResp(rs); try { SFX.coins(); SFX.chime(); } catch { /* none */ } Z.toast(s.title + ' complete! +$' + reward, 'good');
    const dm = S.money - s.start.money, dr = resp - s.start.resp; showCard(s.title.toUpperCase() + ' DONE', [['Money', '+$' + dm.toLocaleString(), 'up'], ['Respect', '+' + dr + '  (total ' + resp + ')', 'up'], ['Wanted level', s.peak > 0 ? 'peak ' + stars(s.peak) + ' \u2192 ' + (S.wanted > 0 ? stars(S.wanted) : 'cleared') : 'no police', s.peak > 0 ? 'dn' : 'up']]); setTimeout(resultOff, 6000); }
  else { addResp(-1); Z.toast(s.title + ' failed. ' + (msg || ''), 'warn'); try { SFX.crash(); } catch { /* none */ } showCard(s.title.toUpperCase() + ' FAILED', [['Reason', msg || 'Failed', 'dn'], ['Respect', '-1', 'dn']]); setTimeout(resultOff, 5000); }
}
function startSide(type) {
  if (!canStart()) return; const from = { x: P.x, z: P.z };
  if (type === 'taxi') {
    if (!S.inCar) return Z.toast('Get in a car first, then start the taxi job.', 'warn');
    const a = randDoor(50, 170, from), b = randDoor(160, 360, a), pa = fd(a, 4), pb = fd(b, 4), dist = hyp(pa.x - pb.x, pa.z - pb.z);
    passenger = person(pa.x, pa.z); begin({ type, title: 'Taxi driver', car: true, limit: 70 + (hyp(from.x - pa.x, from.z - pa.z) + dist) / 5.5, reward: 160 + Math.round(dist / 2.2), resp: 3,
      steps: [{ x: pa.x, z: pa.z, r: 9, text: 'Pick up your passenger at ' + a.name }, { x: pb.x, z: pb.z, r: 9, text: 'Drop your passenger at ' + b.name }],
      pay() { const tip = Math.round(clamp(this.t / this.limit, 0, 1) * 120), dmg = Math.max(0, (S.inCar ? S.inCar.dmg || 0 : 0) - this.start.dmg); return Math.max(60, this.reward + tip - Math.round(dmg * 2)); } });
  } else if (type === 'delivery') {
    const a = randDoor(30, 150, from), b = randDoor(100, 300, a), c = randDoor(100, 300, b), pa = fd(a), pb = fd(b), pc = fd(c); begin({ type, title: 'Delivery rider', limit: 110 + (hyp(from.x - pa.x, from.z - pa.z) + hyp(pa.x - pb.x, pa.z - pb.z) + hyp(pb.x - pc.x, pb.z - pc.z)) / 3.5, reward: 330, resp: 3,
      steps: [{ x: pa.x, z: pa.z, r: 4.5, text: 'Collect the order at ' + a.name }, { x: pb.x, z: pb.z, r: 4.5, text: 'Deliver order 1 to ' + b.name }, { x: pc.x, z: pc.z, r: 4.5, text: 'Deliver order 2 to ' + c.name }],
      pay() { return this.reward + Math.round(clamp(this.t / this.limit, 0, 1) * 150); } });
  } else if (type === 'ambulance') {
    if (!S.inCar) return Z.toast('Get in a car first. It acts as your ambulance.', 'warn');
    const a = randDoor(70, 200, from), pa = fd(a, 4), h = doors().find((d) => d.id === 'hospital') || randDoor(150, 400, a), ph = fd(h, 5), dist = hyp(pa.x - ph.x, pa.z - ph.z);
    passenger = person(pa.x, pa.z); begin({ type, title: 'Ambulance driver', car: true, limit: 80 + (hyp(from.x - pa.x, from.z - pa.z) + dist) / 7, reward: 450, resp: 5, cond: 100, sirenT: 0,
      steps: [{ x: pa.x, z: pa.z, r: 8, text: 'Reach the patient near ' + a.name }, { x: ph.x, z: ph.z, r: 10, text: 'Rush the patient to the hospital' }],
      pay() { return this.reward + Math.round(this.cond * 3); } });
  } else if (type === 'police') {
    const pd = doors().find((d) => d.id === 'police') || doors()[0], pp = fd(pd, 3);
    begin({ type, title: 'Police helper', limit: 300, reward: 520, resp: 5, phase: 'brief', hold: 0, steps: [{ x: pp.x, z: pp.z, r: 7, text: 'Report to Zuri Police for your briefing' }, { x: pp.x, z: pp.z, r: 6, text: 'Catch the suspect' }, { x: pp.x, z: pp.z, r: 9, text: 'Take the suspect to Zuri Police' }], pd, pp });
  } else if (type === 'race') {
    if (!S.inCar) return Z.toast('Get in a car first, then start the race.', 'warn');
    const RX = Z.city.ROADS_X, RZ = Z.city.ROADS_Z, near = (arr, v) => arr.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a));
    let cx = near(RX, P.x), cz = near(RZ, P.z); const sx = cx, sz = cz, pts = [];
    for (let i = 0; i < 5; i++) { for (let k = 0; k < 30; k++) { const x = pick(RX), z = pick(RZ), d = hyp(x - cx, z - cz); if (d > 70 && d < 190 && z < 215 && Math.abs(x - cx) > 10 && Math.abs(z - cz) > 10) { pts.push({ x, z, r: 11, text: 'Race checkpoint ' + (i + 1) + ' of 5' }); cx = x; cz = z; break; } } }
    if (pts.length < 4) return Z.toast('Could not set up a race here. Try again.', 'warn');
    const path = []; let px = sx, pz = sz; pts.forEach((p) => { path.push({ x: px, z: p.z }); path.push({ x: p.x, z: p.z }); px = p.x; pz = p.z; });
    const total = pts.reduce((a, p, i) => a + hyp(p.x - (i ? pts[i - 1].x : sx), p.z - (i ? pts[i - 1].z : sz)), 0) * 1.4;
    const rc = Z.carObj(pick([0xd8342b, 0xf2c14e, 0x7a3fd0, 0xffffff]), sx, sz, 0, 'sports'); rc.kind = 'rival'; rival = { c: rc, m: rc.m, path, pi: 0, x: sx, z: sz, v: 0, done: false, rate: rnd(0.95, 1.08) };
    begin({ type, title: 'Street race', car: true, limit: 50 + total / 13, reward: 700, resp: 6, steps: pts, pay() { return rival && rival.done ? 250 : this.reward + Math.round(clamp(this.t / this.limit, 0, 1) * 200); } });
  }
}
function sideUpdate(dt) {
  if (!side) return; if (S.mode === 'fail') { endSide(false, S.hp <= 0 ? 'You were killed.' : 'You were arrested.'); return; } if (S.mode !== 'play' || Z.frozen) return;
  side.t -= dt; side.peak = Math.max(side.peak, S.wanted); if (E19() && E19().run) { endSide(false, 'A story mission started.'); return; }
  const s = side.steps[side.i]; if (!s) return; if (!Z.isWaypoint()) setWp();
  const d = hyp(P.x - s.x, P.z - s.z), car = S.inCar, slow = !car || Math.abs(car.v) < 6; let extra = '';
  const adv = () => { side.i++; try { SFX.chime(); } catch { /* none */ } if (side.i >= side.steps.length) { endSide(true); return true; } setWp(); return false; };
  if (side.type === 'taxi') {
    if (d < s.r && car && slow) { if (side.i === 0) { dropPerson(passenger); passenger = null; Z.toast('Passenger on board. Drive safely!', 'good'); try { Z.say('npcm', 'To my destination, please. And no stress, I am in a hurry.', null, 'Passenger'); } catch { /* none */ } } if (adv()) return; }
    extra = car ? '' : ' \u00B7 get in a car!';
  } else if (side.type === 'delivery') { if (d < s.r && slow) { if (side.i === 0) Z.toast('Order collected. Keep it hot!', 'good'); else Z.toast('Delivered!', 'good'); if (adv()) return; } }
  else if (side.type === 'ambulance') {
    side.sirenT -= dt; if (car && side.sirenT <= 0) { side.sirenT = 4.5; try { SFX.siren(); } catch { /* none */ } }
    if (side.i === 1) { const dm = car ? car.dmg || 0 : side.lastDmg || 0; if (side.lastDmg != null && dm > side.lastDmg) side.cond -= (dm - side.lastDmg) * 0.9; side.lastDmg = dm; side.cond -= dt * 0.9; extra = ' \u00B7 patient ' + Math.max(0, Math.round(side.cond)) + '%'; if (side.cond <= 0) return endSide(false, 'The patient did not make it.'); } else side.lastDmg = car ? car.dmg || 0 : 0;
    if (d < s.r && car && slow) { if (side.i === 0) { dropPerson(passenger); passenger = null; Z.toast('Patient on board. Go, go, go!', 'good'); } if (adv()) return; }
    if (!car) extra += ' \u00B7 get in the car!';
  } else if (side.type === 'police') {
    if (side.i === 0) { if (d < s.r && slow) { side.hold += dt; extra = ' \u00B7 briefing ' + Math.round(side.hold / 3 * 100) + '%'; if (side.hold >= 3) { side.hold = 0; Z.toast('Suspect seen running near ' + 'the market. Catch him!', 'good'); spawnSuspect(); if (adv()) return; setWpSuspect(); } } else side.hold = 0; }
    else if (side.i === 1 && suspect) { s.x = suspect.x; s.z = suspect.z; moveSuspect(dt); if (suspect.caught) { Z.toast('Suspect caught! Take him to Zuri Police.', 'good'); Z.say('npcm', 'Okay, okay! I am coming. Do not shout.', suspect, 'Suspect'); side.steps[2].x = side.pp.x; side.steps[2].z = side.pp.z; if (adv()) return; } extra = ' \u00B7 stay close to him!'; }
    else if (side.i === 2 && suspect) { moveSuspect(dt); if (hyp(P.x - s.x, P.z - s.z) < s.r && hyp(suspect.x - s.x, suspect.z - s.z) < 12) { if (adv()) return; } extra = suspect && hyp(suspect.x - P.x, suspect.z - P.z) > 20 ? ' \u00B7 wait for the suspect!' : ''; }
  } else if (side.type === 'race') {
    if (d < s.r && car) { Z.toast('Checkpoint ' + (side.i + 1) + ' of 5', 'good'); if (adv()) return; }
    rivalUpdate(dt); if (rival && rival.done && side.i < side.steps.length) { return endSide(false, 'The rival finished first. You lost the race.'); }
    extra = rival ? ' \u00B7 rival checkpoint ' + Math.min(5, Math.floor(rival.pi / 2) + 1) + ' of 5' : '';
  }
  if (side.t <= 0) return endSide(false, 'Time ran out.');
  const cur = side.steps[side.i]; bar.innerHTML = '<b>' + side.title + '</b> &middot; $' + side.reward + '<small>' + (cur ? cur.text : '') + '</small><small>' + Math.ceil(side.t) + ' s left' + extra + ' &middot; tap to cancel</small>'; bar.style.borderColor = side.t < 20 ? '#ff3b3b' : '#2f9a55'; bar.style.display = 'block';
}
/* police suspect: runs away, then follows you once caught */
function spawnSuspect() {
  const from = { x: P.x, z: P.z }, d = randDoor(70, 150, from), sp = fd(d, 4); suspect = person(sp.x, sp.z); suspect.caught = false; suspect.goal = null; suspect.gT = 0; suspect.px = sp.x; suspect.pz = sp.z; suspect.stuck = 0; suspect.nm = 'Suspect';
}
function setWpSuspect() { if (suspect) { side.steps[1].x = suspect.x; side.steps[1].z = suspect.z; Z.setWaypoint(suspect.x, suspect.z, 'Catch the suspect'); } }
function moveSuspect(dt) {
  const e = suspect; if (!e) return; const dx = P.x - e.x, dz = P.z - e.z, dp = hyp(dx, dz);
  if (!e.caught) {
    if (dp < 2.4) { e.caught = true; e.walkAnim(0, dt); return; }
    e.gT -= dt; if (!e.goal || e.gT <= 0 || hyp(e.goal.x - e.x, e.goal.z - e.z) < 6) { const d = randDoor(60, 200, e); e.goal = { x: d.x, z: d.z + 4 }; e.gT = 6; }
    let vx = e.goal.x - e.x, vz = e.goal.z - e.z; const vl = hyp(vx, vz) || 1; vx /= vl; vz /= vl; if (dp < 22) { vx = vx * 0.5 - (dx / (dp || 1)) * 1.0; vz = vz * 0.5 - (dz / (dp || 1)) * 1.0; const l2 = hyp(vx, vz) || 1; vx /= l2; vz /= l2; }
    const sp = 5.0; e.yaw += Z.angDiff(e.yaw, Math.atan2(vx, vz)) * Math.min(1, dt * 8); try { Z.slide(e, vx * sp * dt, vz * sp * dt, e.r); } catch { e.x += vx * sp * dt; e.z += vz * sp * dt; }
    if (hyp(e.x - e.px, e.z - e.pz) < 0.4) { e.stuck += dt; if (e.stuck > 1.2) { e.stuck = 0; e.gT = 0; e.goal = null; e.x += rnd(-3, 3); e.z += rnd(-3, 3); } } else e.stuck = 0; e.px = e.x; e.pz = e.z;
    e.sync(); e.walkAnim(sp, dt); e.g.visible = true;
  } else { // follow the player at a short distance
    if (dp > 3.2) { const sp = Math.min(5.5, 2 + dp * 0.6); const vx = dx / dp, vz = dz / dp; e.yaw += Z.angDiff(e.yaw, Math.atan2(vx, vz)) * Math.min(1, dt * 8); try { Z.slide(e, vx * sp * dt, vz * sp * dt, e.r); } catch { e.x += vx * sp * dt; e.z += vz * sp * dt; } e.sync(); e.walkAnim(sp, dt); } else { e.walkAnim(0, dt); e.sync(); }
  }
}
/* racing rival: drives the road grid, with a gentle catch-up so the race stays close */
function rivalUpdate(dt) {
  const r = rival; if (!r || r.done) return; const t = r.path[r.pi]; if (!t) { r.done = true; return; }
  const dx = t.x - r.x, dz = t.z - r.z, d = hyp(dx, dz); const ahead = side.i - Math.floor(r.pi / 2), gap = hyp(P.x - r.x, P.z - r.z);
  let sp = 24 * r.rate * (ahead > 0 ? 1.1 : ahead < 0 ? 0.9 : 1); if (gap > 90 && ahead <= 0) sp *= 1.08; r.v += (sp - r.v) * Math.min(1, dt * 1.5);
  if (d < 3) { r.pi++; if (r.pi >= r.path.length) { r.done = true; return; } } else { r.x += (dx / d) * r.v * dt; r.z += (dz / d) * r.v * dt; r.c.x = r.x + (Math.abs(dx) > Math.abs(dz) ? 0 : 3.4); r.c.z = r.z + (Math.abs(dx) > Math.abs(dz) ? 3.4 : 0); r.c.yaw += Z.angDiff(r.c.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 6); r.c.v = r.v; Z.setCar(r.c); }
}
/* ---------------- the phone tab ---------------- */
const SIDE = [
  ['taxi', 'Taxi driver', 'Needs a car. Pick up a passenger and drop them across town. Tips for fast, careful driving. About $300.'],
  ['delivery', 'Delivery rider', 'Collect an order and deliver it to two customers before the food gets cold. About $400.'],
  ['ambulance', 'Ambulance driver', 'Needs a car. Reach a patient and rush them to the hospital. Crashes hurt the patient. About $600.'],
  ['police', 'Police helper', 'Get your briefing at Zuri Police, chase down a suspect and bring them in. About $520.'],
  ['race', 'Racing', 'Needs a car. Five checkpoints against a rival car. Win for $700 or more.'],
];
(Z.phoneTabs = Z.phoneTabs || []).push({ k: 'side', n: 'Side jobs', render() {
  const st = style(); const lines = [['fight', 'Fights'], ['run', 'Runs'], ['bribe', 'Bribes'], ['talk', 'Talks']].map(([k, n]) => n + ' ' + mem[k]).join(' \u00B7 ');
  return '<div class="row"><div><b>Respect</b><small>' + lines + '</small></div><span>' + resp + '</span></div>' + (side ? '<div class="row"><div><b>' + side.title + '</b><small>' + (side.steps[side.i] ? side.steps[side.i].text : '') + '</small></div><button class="go r" data-a="sjc">Cancel</button></div>' : '')
    + SIDE.map(([k, n, d]) => '<div class="row"><div><b>' + n + '</b><small>' + d + '</small></div><button class="go y" data-a="sj" data-n="' + k + '">Start</button></div>').join('');
}, on(a, b) { if (a === 'sj') { startSide(b.dataset.n); return true; } if (a === 'sjc') { if (side) endSide(false, 'You cancelled.'); return true; } return false; } });
const prev = Z.update; Z.update = (dt) => { prev && prev(dt); try { sideUpdate(dt); } catch (e) { window.__e41 = String(e && e.stack || e).slice(0, 300); } };
window.__extras41 = { CAMP, startSide, get side() { return side; }, get mem() { return mem; }, PRE, POST, CHOICES };
})();
