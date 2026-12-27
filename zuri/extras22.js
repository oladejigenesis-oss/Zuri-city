// ZURI CITY extras 22: Jason and Lucia talk like real friends (long chats at home, banter in the car, jokes),
// eating together, TV channels with little "films", a bathroom flow with a clothes chooser, Jason-first control.
(() => {
'use strict';
const { S, P } = Z;
const T = THREE;
const pick = (a) => a[Math.floor(Math.random() * a.length)], sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rnd = (a, b) => a + Math.random() * (b - a);
const E19 = () => window.__extras19, E21 = () => window.__extras21;
const H = () => { const e = E21(); return e && e.H; };

/* ---------------- who is who ---------------- */
const me = () => S.name || 'Jason';
const other = () => (me() === 'Lucia' ? 'Jason' : 'Lucia');
const voiceOf = (n) => (n === 'Lucia' ? 'girl' : 'boy');
let voiceBusy = false;
async function line(n, text) { // one spoken line; resolves when done
  voiceBusy = true;
  try { await Promise.race([Z.say(voiceOf(n), text, null, n), sleep(9000)]); } catch { /* none */ }
  voiceBusy = false;
}

/* ---------------- context for talking about the game ---------------- */
function ctx() {
  const e = E19(); let next = null, prev = null;
  try { next = e.MIS[e.idx]; prev = e.MIS[e.idx - 1] || null; } catch { /* none */ }
  const h = S.hour || 12;
  return { next: next ? next.t : null, prev: prev ? prev.t : null, who: next ? next.w : 'J', h, night: h < 6 || h >= 19, money: S.money || 0, hp: S.hp || 100, wanted: S.wanted || 0 };
}

/* ---------------- topics: arrays of [speaker 'A'|'B', text]; A = Jason, B = Lucia ---------------- */
const TOPICS = [
  (c) => [['B', c.next ? 'So what is the plan? The next one is "' + c.next + '". Are we ready?' : 'So what is the plan, Jason?'], ['A', 'We keep it simple. Walk in, do the job, walk out. No heroes.'], ['B', 'That is what you said last time, and a bank got robbed.'], ['A', 'Ha. That one was not my fault.'], ['B', 'It never is. Just promise we are both coming home.'], ['A', 'I promise. Both of us.']],
  (c) => [['A', 'Honestly, I am hungry. Did you eat today?'], ['B', 'Two bites of bread and a lot of stress. That counts, right?'], ['A', 'No. We need proper jollof, with chicken.'], ['B', 'Now you are talking. Plantain too. Plenty plantain.'], ['A', 'I will cook after this. You can wash up.'], ['B', 'Hmm. Let me think about that deal.']],
  (c) => [['B', 'Jason, do you ever think about stopping all this?'], ['A', 'Every single day. Then the rent shows up.'], ['B', 'Money again. ' + (c.money > 500 ? 'But we have ' + c.money + ' dollars now, we are not doing badly.' : 'We have only ' + c.money + ' dollars. Not much, abeg.')], ['A', 'One good score and we sit down somewhere quiet.'], ['B', 'Somewhere with a sea view, no police.'], ['A', 'You are dreaming big. I like it.']],
  (c) => [['A', c.night ? 'It is late. The city is different at night, quieter.' : 'Look at the sun today. Zuri looks almost peaceful.'], ['B', 'Almost. Until somebody starts shouting at the junction.'], ['A', 'That is how you know it is home.'], ['B', 'Ha ha ha. True. Okada riders and all.'], ['A', 'Do not let them hear you. They will find us.']],
  (c) => [['B', 'Do you remember the first day we met?'], ['A', 'You stole my seat at the bus stop.'], ['B', 'Your seat? It was a public seat!'], ['A', 'It was my seat for twenty minutes before you came.'], ['B', 'Ha ha ha! Okay, okay, maybe I took it.'], ['A', 'Maybe. And look at us now.']],
  (c) => [['A', c.prev ? 'That last one, "' + c.prev + '", was a bit crazy, no?' : 'Things are about to get crazy, you know that?'], ['B', 'Crazy is normal for us.'], ['A', 'True. But this time, stay close, okay?'], ['B', 'I always stay close. You are the one who runs ahead.'], ['A', 'I do not run ahead!'], ['B', 'Jason, you ran ahead yesterday and a dog chased you.'], ['A', 'That dog was huge. Do not remind me.']],
  (c) => [['B', 'Tell me a joke. I need to laugh.'], ['A', 'Okay. Why did the thief bring a ladder to the bank?'], ['B', 'Why?'], ['A', 'He heard the money was on a high interest rate.'], ['B', 'Ha ha ha! That is a terrible joke, Jason.'], ['A', 'Terrible, but you laughed.'], ['B', 'I laughed at your face, not the joke.']],
  (c) => [['A', c.wanted > 0 ? 'Keep your head down, police are still looking for us.' : 'No police behind us today. I like this.'], ['B', c.wanted > 0 ? 'We should hide somewhere. The hotel maybe?' : 'Do not jinx it. The moment you say that, a siren shows up.'], ['A', 'Ha, you are superstitious now?'], ['B', 'I grew up with my grandmother. Everything is a sign.'], ['A', 'Then what is the sign for good luck on the next job?'], ['B', 'Bring me plantain chips and stay quiet.']],
  (c) => [['B', 'I was thinking, we should get new clothes. We have worn this for days.'], ['A', 'You are right. Check the wardrobe when we get home.'], ['B', 'And you are not wearing that shirt again. Please.'], ['A', 'What is wrong with my shirt?'], ['B', 'Nothing. If you are a tomato.'], ['A', 'Ha ha ha. Fine, I will change.']],
  (c) => [['A', 'Can I tell you something serious?'], ['B', 'Please do not say you are quitting.'], ['A', 'No. I just want to say thank you. For staying.'], ['B', 'Where else will I go? You cannot even cook.'], ['A', 'I can cook!'], ['B', 'Your rice is porridge, Jason.'], ['A', 'Ha ha. Okay, it is a bit soft.']],
  (c) => [['B', c.next ? 'About "' + c.next + '": who is meeting us there?' : 'Who are we meeting next?'], ['A', 'Nobody we can trust. Keep your phone on.'], ['B', 'And if it goes wrong?'], ['A', 'Then we run. Left, then right, then the market road.'], ['B', 'Got it. Left, right, market. Easy.'], ['A', 'I like that you listen.']],
  (c) => [['A', 'Do you think this city will ever change?'], ['B', 'It already changes every day. New buildings, new people.'], ['A', 'And the same traffic.'], ['B', 'Ha! The traffic will outlive us all.'], ['A', 'The danfo drivers will still be shouting in a hundred years.'], ['B', 'Conductor: "Oya, oya, enter, enter!"']],
  (c) => [['B', 'I am tired, Jason. A proper sleep would be good.'], ['A', 'Then we sleep tonight, no jobs, no calls.'], ['B', 'You said that last week.'], ['A', 'This time I mean it. Phone off.'], ['B', 'I will believe it when I hear you snoring.'], ['A', 'I do not snore.'], ['B', 'The neighbours complain.']],
  (c) => [['A', 'You know what I want after all this?'], ['B', 'A big car?'], ['A', 'A small shop. Fresh bread every morning.'], ['B', 'Jason the baker. I can see it already.'], ['A', 'And you would be my first customer.'], ['B', 'Only if the bread is free.'], ['A', 'Ha ha. For you, half price.']],
];

/* ---------------- car banter: short, funny, mission-aware ---------------- */
const CAR = [
  (c) => [['B', 'Jason, you drive like you are carrying eggs.'], ['A', 'The car is not mine. I am being careful.'], ['B', 'Ha ha ha! Careful? You hit a bin.'], ['A', 'The bin jumped out.']],
  (c) => [['A', 'What should we eat after this?'], ['B', 'Suya. With plenty pepper.'], ['A', 'Pepper again? Last time you cried.'], ['B', 'I did not cry, my eyes were sweating.']],
  (c) => [['B', c.next ? 'Tell me again about "' + c.next + '".' : 'Where are we going again?'], ['A', 'We go in, we do it clean, we come out.'], ['B', 'That is not a plan, that is a hope.'], ['A', 'Hope is a plan. Ha ha.']],
  (c) => [['A', 'Did you see that guy on the okada? Three people and a goat.'], ['B', 'Ha ha ha! A goat! Where was he going?'], ['A', 'To a very important meeting, I guess.'], ['B', 'The goat was the boss.']],
  (c) => [['B', 'Put on some music, Jason.'], ['A', 'You choose last time. It was all sad songs.'], ['B', 'They were not sad, they were deep.'], ['A', 'Deep? I nearly cried at the traffic light.']],
  (c) => [['A', 'I swear this road is longer than yesterday.'], ['B', 'Maybe because you keep taking the wrong turn.'], ['A', 'It is a shortcut.'], ['B', 'Shortcut, the long way round. Ha ha ha.']],
  (c) => [['B', c.wanted > 0 ? 'Jason, there are sirens. Please do not talk, just drive.' : 'No police today. I am almost scared of the peace.'], ['A', c.wanted > 0 ? 'I am driving, I am driving! Hold on tight.' : 'Enjoy it while it lasts.'], ['B', c.wanted > 0 ? 'If we survive, you are buying me suya.' : 'Ha ha. You are right.']],
  (c) => [['A', 'Funny story. My uncle once drove a bus into a market.'], ['B', 'Into the market? Jason, no.'], ['A', 'Straight into the tomatoes. Everybody ran.'], ['B', 'Ha ha ha! The tomato seller must have cursed him for a week.'], ['A', 'He did. In three languages.']],
  (c) => [['B', 'Look at that building. I always wanted to go to the top.'], ['A', 'Then we will, after this job.'], ['B', 'Promise me.'], ['A', 'I promise. Elevator is on me.']],
  (c) => [['A', c.night ? 'Night driving, my favourite. No traffic, only the streetlights.' : 'The sun is strong today. Pass me my sunglasses.'], ['B', 'You do not have sunglasses.'], ['A', 'Then pass me imagination.'], ['B', 'Ha ha ha! You are a clown.']],
];

/* ---------------- panel for the long chat ---------------- */
const box = document.createElement('div');
box.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:max(8px,env(safe-area-inset-bottom));width:min(620px,96vw);z-index:46;display:none;background:rgba(12,15,24,.93);border:1px solid #2d3a55;border-radius:16px;padding:10px 12px;color:#fff;font:15px system-ui;box-sizing:border-box';
box.innerHTML = '<div style="display:flex;align-items:center;gap:8px"><div id="dwho" style="flex:1;font-weight:800">Jason and Lucia are chatting</div><button id="dstop" style="padding:8px 16px;border:0;border-radius:10px;background:#d62828;color:#fff;font-weight:800;font-size:15px">Stop</button></div><div id="dlog" style="margin-top:8px;max-height:26vh;overflow:auto;line-height:1.5"></div>';
document.body.appendChild(box);
const dlog = box.querySelector('#dlog');
let chatting = false, chatId = 0;
function show(n, text) { const d = document.createElement('div'); d.innerHTML = '<b style="color:' + (n === 'Lucia' ? '#ff8fb1' : '#7fb2ff') + '">' + n + ':</b> '; d.appendChild(document.createTextNode(text)); dlog.appendChild(d); while (dlog.children.length > 7) dlog.removeChild(dlog.firstChild); dlog.scrollTop = 1e6; }
function face(fig) { try { if (fig) { fig.yaw = Math.atan2(P.x - fig.x, P.z - fig.z); fig.sync && fig.sync(); } } catch { /* none */ } }
async function playScript(sc, id, ui) {
  for (const [w, text] of sc) {
    if (id !== chatId || (ui && !chatting)) return false;
    const spk = w === 'A' ? 'Jason' : 'Lucia';
    if (ui) show(spk, text);
    await line(spk, text);
    await sleep(ui ? 450 : 250);
  }
  return true;
}
async function startLongChat() {
  if (chatting) return; chatting = true; const id = ++chatId; box.style.display = 'block'; dlog.innerHTML = ''; Z.frozen = false;
  let last = -1; const ctxNow = ctx();
  const fig = (E21() && E21().duoFig) || null;
  await playScript([['B', 'Hey, sit with me for a minute. Let us talk.'], ['A', 'Sure. What is on your mind?']], id, true);
  while (chatting && id === chatId) {
    let k; do { k = Math.floor(Math.random() * TOPICS.length); } while (k === last && TOPICS.length > 1); last = k;
    const ok = await playScript(TOPICS[k](ctx()), id, true);
    if (!ok) break; await sleep(rnd(900, 1800));
  }
  if (id === chatId) stopLongChat();
}
function stopLongChat() { chatting = false; chatId++; box.style.display = 'none'; try { speechSynthesis.cancel(); } catch { /* none */ } }
box.querySelector('#dstop').onclick = stopLongChat;
window.addEventListener('keydown', (e) => { if (chatting && (e.key === 'Escape' || e.key === 'Enter')) stopLongChat(); });

/* ---------------- in the car ---------------- */
let carT = 8, carBusy = false;
async function carBanter() {
  if (carBusy) return; carBusy = true;
  const k = Math.floor(Math.random() * CAR.length); const sc = CAR[k](ctx());
  const id = chatId;
  for (const [w, text] of sc) {
    if (!S.inCar || chatting) break;
    const spk = w === 'A' ? 'Jason' : 'Lucia';
    await line(spk, text); await sleep(300);
  }
  carBusy = false;
}

/* ---------------- TV channels ---------------- */
const CH = ['Zuri News', 'Zuri Football', 'Naija Music', 'Movie: Lagos Heist', 'Cartoon Time', 'Game: Zuri Kart'];
const cv = document.createElement('canvas'); cv.width = 320; cv.height = 176; const cx = cv.getContext('2d');
const tex = new T.CanvasTexture(cv); tex.minFilter = T.LinearFilter; tex.generateMipmaps = false;
let chan = 0, tvT = 0, tvFrame = 0;
const SUBS = ['Where is the money, Tunde?', 'The vault opens at midnight.', 'Wait. Somebody is following us.', 'Run! Take the back door!', 'We did it. We actually did it.', 'The police are outside.', 'Who told them? Who talked?', 'Drive, just drive!'];
function drawTV(t) {
  const W = 320, Hh = 176; cx.clearRect(0, 0, W, Hh);
  if (chan === 0) { cx.fillStyle = '#0b2a5b'; cx.fillRect(0, 0, W, Hh); cx.fillStyle = '#1b4aa8'; cx.fillRect(0, 120, W, 56); cx.fillStyle = '#d9a37a'; cx.beginPath(); cx.arc(160, 62, 20, 0, 7); cx.fill(); cx.fillStyle = '#111'; cx.fillRect(138, 82, 44, 40); cx.fillStyle = '#fff'; cx.fillRect(0, 150, W, 18); cx.fillStyle = '#c1121f'; cx.font = 'bold 12px sans-serif'; cx.fillText('LIVE', 8, 14); cx.fillStyle = '#111'; cx.font = 'bold 11px sans-serif'; const msg = '   ZURI NEWS: bank robbers still on the run   |   Fuel price drops   |   Weather: sunny in Zuri   '; cx.fillText(msg + msg, -((t * 40) % (msg.length * 6)), 163); }
  else if (chan === 1) { cx.fillStyle = '#1e8a3c'; cx.fillRect(0, 0, W, Hh); cx.strokeStyle = '#fff'; cx.lineWidth = 2; cx.strokeRect(10, 10, W - 20, Hh - 20); cx.beginPath(); cx.moveTo(W / 2, 10); cx.lineTo(W / 2, Hh - 10); cx.stroke(); cx.beginPath(); cx.arc(W / 2, Hh / 2, 22, 0, 7); cx.stroke(); const bx = W / 2 + Math.sin(t * 1.3) * 110, by = Hh / 2 + Math.sin(t * 2.1) * 50; for (let i = 0; i < 6; i++) { cx.fillStyle = i < 3 ? '#e63946' : '#f1faee'; cx.beginPath(); cx.arc(60 + i * 40 + Math.sin(t + i) * 14, 50 + (i % 3) * 40 + Math.cos(t * 1.2 + i) * 8, 6, 0, 7); cx.fill(); } cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(bx, by, 5, 0, 7); cx.fill(); cx.fillStyle = '#000a'; cx.fillRect(8, 8, 90, 18); cx.fillStyle = '#fff'; cx.font = 'bold 11px sans-serif'; cx.fillText('ZURI 2 - 1 LAGOS', 12, 21); }
  else if (chan === 2) { cx.fillStyle = '#240046'; cx.fillRect(0, 0, W, Hh); for (let i = 0; i < 24; i++) { const hgt = 20 + Math.abs(Math.sin(t * 3 + i * 0.7)) * 100; cx.fillStyle = 'hsl(' + ((i * 15 + t * 60) % 360) + ',90%,60%)'; cx.fillRect(14 + i * 12.2, 150 - hgt, 9, hgt); } cx.fillStyle = '#fff'; cx.font = 'bold 13px sans-serif'; cx.fillText('NAIJA MUSIC TOP 10', 90, 20); }
  else if (chan === 3) { const sc = Math.floor(t / 4) % SUBS.length, p = (t % 4) / 4; const g = cx.createLinearGradient(0, 0, 0, Hh); g.addColorStop(0, '#0d1b2a'); g.addColorStop(1, '#3a2a1a'); cx.fillStyle = g; cx.fillRect(0, 0, W, Hh); cx.fillStyle = '#16202c'; for (let i = 0; i < 8; i++) cx.fillRect(i * 42, 70 - (i * 13) % 40, 30, 110); cx.fillStyle = '#ffd166'; for (let i = 0; i < 20; i++) cx.fillRect(6 + ((i * 37) % 300), 50 + ((i * 29) % 90), 3, 4); const x = 40 + p * 220; cx.fillStyle = '#000'; cx.fillRect(x, 100, 14, 36); cx.beginPath(); cx.arc(x + 7, 94, 7, 0, 7); cx.fill(); cx.fillRect(x + 40 - p * 30, 104, 12, 32); cx.beginPath(); cx.arc(x + 46 - p * 30, 98, 6, 0, 7); cx.fill(); cx.fillStyle = '#000'; cx.fillRect(0, 0, W, 16); cx.fillRect(0, Hh - 16, W, 16); cx.fillStyle = '#fff'; cx.font = 'bold 12px sans-serif'; const s = SUBS[sc]; cx.fillText(s, Math.max(4, (W - cx.measureText(s).width) / 2), 150); cx.fillStyle = '#ffffff99'; cx.font = '9px sans-serif'; cx.fillText('LAGOS HEIST', 6, 11); }
  else if (chan === 5) { cx.fillStyle = '#10142a'; cx.fillRect(0, 0, W, Hh); cx.fillStyle = '#2a2f4a'; cx.beginPath(); cx.moveTo(130, 30); cx.lineTo(190, 30); cx.lineTo(300, Hh); cx.lineTo(20, Hh); cx.fill(); cx.strokeStyle = '#ffd400'; cx.lineWidth = 3; cx.setLineDash([14, 14]); cx.lineDashOffset = -t * 90; cx.beginPath(); cx.moveTo(160, 30); cx.lineTo(160, Hh); cx.stroke(); cx.setLineDash([]); cx.fillStyle = '#e63946'; cx.fillRect(140 + Math.sin(t * 2) * 40, 120, 30, 40); cx.fillStyle = '#4cc9f0'; cx.fillRect(150 - Math.sin(t * 1.6) * 50, 80, 20, 26); cx.fillStyle = '#fff'; cx.font = 'bold 14px system-ui'; cx.fillText('ZURI KART', 10, 20); }
  else { cx.fillStyle = '#7ad7f0'; cx.fillRect(0, 0, W, Hh); cx.fillStyle = '#58c458'; cx.fillRect(0, 130, W, 46); cx.fillStyle = '#ffe14d'; cx.beginPath(); cx.arc(40, 36, 18, 0, 7); cx.fill(); const x = (t * 60) % (W + 60) - 30, y = 120 - Math.abs(Math.sin(t * 4)) * 50; cx.fillStyle = '#ff6b6b'; cx.beginPath(); cx.arc(x, y, 18, 0, 7); cx.fill(); cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(x - 6, y - 4, 5, 0, 7); cx.arc(x + 7, y - 4, 5, 0, 7); cx.fill(); cx.fillStyle = '#000'; cx.beginPath(); cx.arc(x - 5, y - 4, 2, 0, 7); cx.arc(x + 8, y - 4, 2, 0, 7); cx.fill(); const x2 = W - ((t * 40) % (W + 60)); cx.fillStyle = '#9b5de5'; cx.fillRect(x2 - 14, 112, 28, 28); cx.fillStyle = '#fff'; cx.fillRect(x2 - 8, 120, 5, 5); cx.fillRect(x2 + 3, 120, 5, 5); }
  tex.needsUpdate = true;
}
function tvTick(dt) {
  const h = H(); if (!h || !h.anim || !h.anim.scr) return;
  const m = h.anim.scr.material;
  if (h.tvOn) { tvT += dt; tvFrame -= dt; if (tvFrame <= 0) { tvFrame = 0.12; drawTV(tvT); } if (m.map !== tex) { m.map = tex; m.needsUpdate = true; } m.color.setHex(0xffffff); if (chan !== 0) h.newsT = 99; }
  else { if (m.map) { m.map = null; m.needsUpdate = true; } }
}
function patchSpots() {
  const h = H(); if (!h || h.__p22) return; h.__p22 = true;
  for (const s of h.spots) {
    const lab = s.label();
    if (lab === 'Watch TV') { const orig = s.fn; s.fn = () => { orig(); if (h.tvOn) { tvT = 0; Z.toast('TV on: ' + CH[chan] + '. Use the remote on the coffee table to change channel.', 'good'); } }; }
    else if (lab === 'Eat at the dining table') s.fn = () => eatTogether();
    else if (lab === 'Open the fridge') { const orig = s.fn; s.fn = () => { orig(); fridgeChat(); }; }
    else if (lab === 'Take a bath') s.fn = () => bathFlow();
    else if (lab.startsWith('Talk to')) s.fn = () => { const fig = E21().duoFig; face(fig); startLongChat(); };
  }
  h.sp(-4, 4.2, 1.7, () => '\u{1F4FA} Change TV channel (now: ' + (h.tvOn ? CH[chan] : 'off') + ')', () => { if (!h.tvOn) { h.tvOn = true; } else chan = (chan + 1) % CH.length; tvT = 0; Z.toast('\u{1F4FA} ' + CH[chan], 'good'); });
}

/* ---------------- eating together ---------------- */
let eating = false, sitFig = null, sitP = false;
async function eatTogether() {
  const h = H(); if (!h || eating) return; if (h.eatCd > 0) return Z.toast('You are full for now.', 'warn'); eating = true;
  const fig = E21().duoFig, partner = other(), BX = 6000;
  Z.frozen = true; const old = { x: P.x, z: P.z, yaw: P.yaw };
  const ok = Math.random() < 0.7;
  Z.toast('You say: "I am hungry. Come and eat with me."', 'good');
  await line(me(), 'I am hungry. Come and eat with me.');
  if (!ok) {
    const no = pick(['No thanks, I am not hungry. Maybe later.', 'I already ate. You go ahead.', 'Not now, I am busy with my phone. Eat first.']);
    await line(partner, no); await line(me(), 'Okay, more for me.');
    P.x = BX - 8.9; P.z = 4.7; P.yaw = 0; sitP = true; await sleep(4500); sitP = false; P.x = old.x; P.z = old.z; P.yaw = old.yaw;
    h.eatCd = 45; S.hp = Math.min(100, (S.hp || 0) + 30); Z.toast('You ate alone. Health +30', 'good'); Z.frozen = false; eating = false; return;
  }
  await line(partner, pick(['Yes! I am starving. Let me wash my hands.', 'Okay, I will join you. Is there pepper?']));
  if (fig) { sitFig = fig; fig.place(BX - 8.9, 6.5, Math.PI); fig.y = 0.2; fig.sync(); }
  P.x = BX - 8.9; P.z = 4.7; P.yaw = 0; sitP = true;
  await sleep(600);
  await playScript([['B', 'This rice is good. You cooked it?'], ['A', 'No. The fridge did.'], ['B', 'Ha ha ha! Then tell the fridge thank you.'], ['A', 'Pass the pepper, abeg.']].map(([w, t]) => [partner === 'Lucia' ? w : (w === 'A' ? 'B' : 'A'), t]), ++chatId, false);
  await sleep(1500);
  sitP = false; if (fig) { sitFig = null; fig.place(BX - 7.4, 4.0, Math.PI); fig.y = 0.2; fig.sync(); if (fig.u) fig.u.pose = 'stand'; }
  P.x = old.x; P.z = old.z; P.yaw = old.yaw; h.eatCd = 45; S.hp = Math.min(100, (S.hp || 0) + 35); Z.toast('A good meal together. Health +35', 'good');
  Z.frozen = false; eating = false;
}
async function fridgeChat() {
  const partner = other(); if (eating) return; await sleep(400);
  if (Math.random() < 0.5) { await line(me(), 'Want a cold drink?'); await line(partner, pick(['Yes please!', 'No, I am fine, thanks.'])); }
}

/* ---------------- bathroom flow with clothes chooser ---------------- */
const black = document.createElement('div'); black.style.cssText = 'position:fixed;inset:0;background:#000;z-index:95;opacity:0;pointer-events:none;transition:opacity .6s'; document.body.appendChild(black);
let bathing = false;
async function bathFlow() {
  if (bathing) return; bathing = true; const e = E21();
  Z.toast('You walk into the bathroom and close the door.', 'good'); await sleep(500);
  black.style.opacity = 1; await sleep(650);
  const bp = e.bath(); await sleep(6500); black.style.opacity = 0; await bp; await sleep(300);
  bathing = false; openChooser();
}
const OUT = (() => { try { return JSON.parse(localStorage.getItem('zuri_outfits') || '{}'); } catch { return {}; } })();
const saveOut = () => { try { localStorage.setItem('zuri_outfits', JSON.stringify(OUT)); } catch { /* none */ } };
const TOPS = ['#c9486b', '#2f6fd8', '#f2c14e', '#2a9d8f', '#222222', '#d62828', '#7a3fd0', '#ff7a1a', '#ffffff', '#6b8e23'];
const BOTS = ['#20242c', '#2b3a5c', '#6b4a2b', '#1f5f3a', '#111111', '#d9d9d9', '#7a1f2b'];
const ch = document.createElement('div'); ch.style.cssText = 'position:fixed;inset:0;z-index:60;display:none;place-items:center;background:rgba(0,0,0,.6)';
ch.innerHTML = '<div style="width:min(520px,94vw);max-height:90vh;overflow:auto;background:#12161f;color:#fff;border:1px solid #2d3a55;border-radius:18px;padding:14px;font:15px system-ui"><div style="font:800 20px system-ui;margin-bottom:8px">Choose clothes</div><div id="chrows"></div><button id="chdone" style="margin-top:12px;width:100%;padding:12px;border:0;border-radius:12px;background:#2f9e44;color:#fff;font:800 16px system-ui">Done</button></div>';
document.body.appendChild(ch);
function actorU(n) { if (n === me()) return P.a && P.a.u; const f = E21() && E21().duoFig; if (f && f.u && f.nm === n) return f.u; const pr = Z.partner; return pr && pr.u; }
function applyOutfit(n) { const o = OUT[n]; if (!o) return; for (const u of [n === me() ? (P.a && P.a.u) : null, (E21() && E21().duoFig && E21().duoFig.nm === n) ? E21().duoFig.u : null, (Z.partner && Z.partner.nm === n) ? Z.partner.u : null]) { if (!u) continue; try { o.top && u.setTop && u.setTop(parseInt(o.top.slice(1), 16)); o.bot && u.setBottom && u.setBottom(parseInt(o.bot.slice(1), 16)); } catch { /* none */ } } }
function swatches(n, kind, list) { return list.map((c) => '<span data-n="' + n + '" data-k="' + kind + '" data-c="' + c + '" style="display:inline-block;width:34px;height:34px;border-radius:50%;background:' + c + ';margin:3px;border:2px solid #fff3"></span>').join(''); }
function openChooser() {
  const rows = ch.querySelector('#chrows'); rows.innerHTML = '';
  for (const n of ['Jason', 'Lucia']) { const d = document.createElement('div'); d.style.cssText = 'margin-bottom:10px;padding:8px;border-radius:12px;background:#1b2130'; d.innerHTML = '<b style="color:' + (n === 'Lucia' ? '#ff8fb1' : '#7fb2ff') + '">' + n + (n === me() ? ' (you)' : '') + '</b><div style="font-size:12px;color:#9fb0c8;margin-top:4px">Top</div>' + swatches(n, 'top', TOPS) + '<div style="font-size:12px;color:#9fb0c8">Trousers / skirt</div>' + swatches(n, 'bot', BOTS); rows.appendChild(d); }
  ch.style.display = 'grid'; Z.frozen = true;
}
ch.addEventListener('click', (e) => { const t = e.target; if (t.dataset && t.dataset.c) { const n = t.dataset.n; OUT[n] = OUT[n] || {}; OUT[n][t.dataset.k] = t.dataset.c; saveOut(); applyOutfit(n); } });
ch.querySelector('#chdone').onclick = () => { ch.style.display = 'none'; Z.frozen = false; Z.toast('Looking sharp.', 'good'); };

/* ---------------- per-frame ---------------- */
const prevU = Z.update; let oT = 0, lastLead = null, patched = null;
Z.update = (dt) => {
  prevU && prevU(dt);
  try {
    patchSpots(); tvTick(dt);
    if (sitP && P.a && P.a.u) P.a.u.pose = 'sit'; else if (P.a && P.a.u && P.a.u.pose === 'sit' && !sitP) P.a.u.pose = 'stand';
    if (sitFig && sitFig.u) sitFig.u.pose = 'sit';
    oT -= dt; if (oT <= 0) { oT = 2; applyOutfit('Jason'); applyOutfit('Lucia'); }
    if (S.mode === 'play' && S.inCar && !chatting) { carT -= dt; if (carT <= 0) { carT = rnd(9, 16); if (!carBusy && !voiceBusy && Math.random() < 0.9) carBanter(); } }
    if (chatting && Z.partnerWander && false) stopLongChat();
    if (chatting && !S.interior) stopLongChat();
  } catch { /* none */ }
};

window.__extras22 = { CH, get chatting() { return chatting; }, startLongChat, stopLongChat, carBanter, eatTogether, bathFlow, openChooser, TOPICS, CAR, get chan() { return chan; }, set chan(v) { chan = v; } };
})();
