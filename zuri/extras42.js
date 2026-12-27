// ZURI CITY extras 42: Jason and Lucia as real partners.
// (1) they remember what happened (food, missions, arrests, giving to beggars...) and mention it in the car and at home,
// (2) home activities: cook together, dance, play a game on the TV, a small argument and making up, planning the next mission,
// (3) smart following (no getting stuck on walls or doors) plus small help, (4) a relationship meter that unlocks conversations,
// (5) clear subtitles for every line, with an On/Off switch.
(() => {
'use strict';
const { S, P, hyp, clamp } = Z;
const angDiff = Z.angDiff;
const pick = (a) => a[Math.floor(Math.random() * a.length)], sleep = (ms) => new Promise((r) => setTimeout(r, ms)), rnd = (a, b) => a + Math.random() * (b - a);
const E19 = () => window.__extras19, E21 = () => window.__extras21, E22 = () => window.__extras22, CAMP = () => window.__camp;
const load = (k, d) => { try { return JSON.parse(localStorage.getItem('zuri_' + k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem('zuri_' + k, JSON.stringify(v)); } catch { /* none */ } };
const me = () => (S.name === 'Lucia' ? 'Lucia' : 'Jason'), other = () => (me() === 'Lucia' ? 'Jason' : 'Lucia');
const voiceOf = (n) => (n === 'Lucia' ? 'girl' : 'boy');
const BX = 6000;
const home = () => S.interior === 'home' && E21() && E21().H;

/* ================= subtitles: always on, coloured by speaker, with an On/Off switch ================= */
const css = document.createElement('style');
css.textContent = 'body.nosubs #sub{display:none!important}#sub{font-size:calc(clamp(16px,2.4vw,24px)*var(--subk,1))!important}#sub b{font-weight:800}'
  + '#relPill{position:fixed;left:8px;top:calc(env(safe-area-inset-top,0px) + 74px);z-index:19;background:#12161fe6;border:1px solid #ff8fb166;border-radius:14px;padding:5px 10px;color:#fff;font:700 13px system-ui;opacity:0;transition:opacity .4s;pointer-events:none;min-width:150px}'
  + '#relPill.on{opacity:1}#relPill i{display:block;height:6px;border-radius:4px;background:#ffffff22;margin-top:4px;overflow:hidden}#relPill i u{display:block;height:100%;background:linear-gradient(90deg,#ff8fb1,#ff4d79);width:0;transition:width .5s}'
  + '#pcAsk{position:fixed;inset:0;z-index:80;display:none;place-items:center;background:rgba(0,0,0,.55)}#pcAsk .bx{width:min(440px,92vw);background:#12161f;border:1px solid #ff8fb155;border-radius:18px;padding:16px;color:#fff;font:16px system-ui}'
  + '#pcAsk h3{margin:0 0 10px;font:800 18px system-ui}#pcAsk button{display:block;width:100%;margin:6px 0;padding:12px;border:0;border-radius:12px;background:#2a3246;color:#fff;font:700 15px system-ui}'
  + '#pcGame{position:fixed;inset:0;z-index:80;display:none;place-items:center;background:rgba(0,0,0,.7)}#pcGame canvas{width:min(420px,94vw);border-radius:14px;border:2px solid #4cc9f0;background:#10142a;touch-action:none}';
document.head.appendChild(css);
let subsOn = load('subs', true), subK = load('subk', 1);
const applySubs = () => { document.body.classList.toggle('nosubs', !subsOn); document.documentElement.style.setProperty('--subk', subK); };
applySubs();
const subEl = document.querySelector('#sub');
if (subEl) new MutationObserver(() => { const b = subEl.querySelector('b'); if (!b) return; const n = b.textContent.replace(':', '').trim(); b.style.color = n === 'Lucia' ? '#ff8fb1' : n === 'Jason' ? '#7fb2ff' : '#ffd400'; }).observe(subEl, { childList: true });
// keep the subtitle on screen for as long as the voice is still speaking
const sayBase = Z.say; let subTok = 0;
Z.say = function (v, t, a, n) {
  const p = sayBase.apply(this, arguments); const tok = ++subTok;
  try { if (p && p.then && subEl) { const iv = setInterval(() => { if (tok !== subTok) return clearInterval(iv); subEl.classList.add('on'); }, 400); const stop = () => { clearInterval(iv); if (tok === subTok) setTimeout(() => { if (tok === subTok) subEl.classList.remove('on'); }, 900); }; p.then(stop, stop); setTimeout(() => clearInterval(iv), 15000); } } catch { /* none */ }
  return p;
};
window.__menuAdd = window.__menuAdd || [];
window.__menuAdd.push((el, draw, btn) => {
  const a = document.createElement('button'); a.type = 'button'; a.style.cssText = btn + 'background:#2a3246'; const lab = () => { a.textContent = 'Subtitles: ' + (subsOn ? 'On' : 'Off'); };
  a.onclick = () => { subsOn = !subsOn; save('subs', subsOn); applySubs(); lab(); }; lab(); el.appendChild(a);
  const b = document.createElement('button'); b.type = 'button'; b.style.cssText = btn + 'background:#2a3246'; const lb = () => { b.textContent = 'Subtitle size: ' + (subK > 1.2 ? 'Large' : 'Normal'); };
  b.onclick = () => { subK = subK > 1.2 ? 1 : 1.4; save('subk', subK); applySubs(); lb(); }; lb(); el.appendChild(b);
});

/* ================= relationship meter (shares the "bond" the ending uses) ================= */
const LV = [['Tense', 0], ['Friends', 25], ['Close', 45], ['Trusting', 65], ['Inseparable', 85]];
const relGet = () => { try { return E19().bond; } catch { return 40; } };
const relSet = (v) => { try { E19().bond = v; } catch { /* none */ } };
const lvOf = (v) => { let k = 0; LV.forEach(([, m], i) => { if (v >= m) k = i; }); return k; };
const pill = document.createElement('div'); pill.id = 'relPill'; document.body.appendChild(pill); let pillT = 0;
function drawPill() { const v = relGet(); pill.innerHTML = '\u2764 ' + other() + ': ' + LV[lvOf(v)][0] + ' ' + Math.round(v) + '%<i><u style="width:' + v + '%"></u></i>'; }
const cool = {};
function relAdd(n, why, key) {
  const k = key || why, now = performance.now(); let g = n; if (n > 0 && now - (cool[k] || -1e9) < 90000) g = n * 0.25; cool[k] = now;
  relSet(relGet() + g); drawPill(); pill.classList.add('on'); pillT = 5;
  if (Math.abs(g) >= 1) Z.toast('\u2764 ' + (g > 0 ? '+' : '') + Math.round(g * 10) / 10 + ' with ' + other() + ': ' + why, g > 0 ? 'good' : 'warn');
  return g;
}

/* ================= shared memories ================= */
const MEM = load('pm', { ev: [], n: {}, h: {} });
const note = (k, d) => { MEM.ev.push({ k, d: d || {}, t: Date.now(), m: 0 }); MEM.n[k] = (MEM.n[k] || 0) + 1; while (MEM.ev.length > 30) MEM.ev.shift(); save('pm', MEM); };
const N = (s) => s.replace(/\{me\}/g, me()).replace(/\{pt\}/g, other());
const MS = {
  food: (d) => (d.alone
    ? [['P', 'You ate without me! I could smell the pepper from the sofa.'], ['Y', 'You were busy with your phone.'], ['P', 'I am never too busy for food.'], ['Y', 'Okay, okay. Next time I buy two.']]
    : [['P', 'That ' + (d.item || 'food') + ' you bought earlier was really good.'], ['Y', 'Food first, trouble later.'], ['P', 'Ha ha ha! That should be our motto.'], ['Y', 'We can put it on a T-shirt.']]),
  meal: () => [['P', 'I liked eating together the other day. No guns, no police, just rice.'], ['Y', 'We should do that more often.'], ['P', 'Yes. And you pay next time.'], ['Y', 'Ha ha! I will think about it.']],
  cooked: (d) => [['P', 'Your ' + (d.dish || 'cooking') + ' was better than I expected.'], ['Y', 'Better than you expected? Thank you very much.'], ['P', 'It is a compliment. A small one.'], ['Y', 'I will take it.']],
  mission: (d) => [['P', 'I keep thinking about "' + d.t + '". We were really good out there.'], ['Y', 'We were lucky and good. Mostly lucky.'], ['P', 'Then let us be lucky again.'], ['Y', 'Okay. But stay close to me.']],
  fail: (d) => [['P', 'That mess in "' + d.t + '" was not our best moment.'], ['Y', 'No. But we tried again, and that is what counts.'], ['P', 'Next time I watch the left side. You watch the right.'], ['Y', 'Deal.']],
  arrest: () => [['P', 'I am still not happy that the police caught you. I waited outside for ages.'], ['Y', 'I know. I am sorry. It cost me fifty dollars.'], ['P', 'Fifty dollars and my nerves.'], ['Y', 'Next time I run faster. I promise.']],
  down: () => [['P', 'You scared me when you went down. Please do not do that again.'], ['Y', 'It was not on purpose.'], ['P', 'I do not care. Stay alive. That is an order.'], ['Y', 'Yes, boss.']],
  beggar: () => [['P', 'I saw you give money to that man on the street.'], ['Y', 'He looked hungry.'], ['P', 'That was kind. Do not tell anyone, we have a bad reputation to protect.'], ['Y', 'Ha ha ha! My lips are sealed.']],
  beggar3: () => [['P', 'You give money to everybody now. Are you starting a charity?'], ['Y', 'Maybe. Zuri Charity.'], ['P', 'Then I want a salary.'], ['Y', 'Ha ha ha! You are fired.']],
  side: (d) => [['P', 'That ' + (d.t || 'side job') + ' paid well. We should do more of those.'], ['Y', 'Small jobs, small risks.'], ['P', 'And no one shoots at a taxi.'], ['Y', 'You never know in this city.']],
  dance: () => [['P', 'I cannot believe you danced like that. Do it again at the next party.'], ['Y', 'You were the one stepping on my toes!'], ['P', 'It was part of the dance.'], ['Y', 'Ha ha ha! Of course it was.']],
  game: (d) => [['P', d.won ? 'I still say I beat you fair and square at the kart game.' : 'You beat me at the kart game once. Do not get proud.'], ['Y', d.won ? 'You pushed the buttons too hard. That is cheating.' : 'Proud? I am the champion.'], ['P', 'We will play again. Winner chooses dinner.'], ['Y', 'Then I choose suya.']],
  argue: (d) => [['P', d.good ? 'I am glad we talked after our little fight.' : 'I was too hard on you in that argument. I am sorry.'], ['Y', 'It is fine. Small fights are normal.'], ['P', 'As long as we make up fast.'], ['Y', 'Always.']],
  plan: (d) => [['P', 'Our plan for "' + d.t + '" was clever. I hope it works.'], ['Y', 'It will. We are prepared this time.'], ['P', 'You said that last time.'], ['Y', 'And last time it nearly worked.']],
};
const PRI = { arrest: 5, down: 4, fail: 3, mission: 3, side: 2, beggar: 2, food: 2, meal: 2, cooked: 2, dance: 1, game: 1, argue: 1, plan: 1 };
function memScript(consume = true) {
  const fresh = MEM.ev.filter((e) => !e.m && MS[e.k]); if (!fresh.length) return null;
  fresh.sort((a, b) => (PRI[b.k] || 0) - (PRI[a.k] || 0) + (Math.random() - 0.5) * 3);
  const e = fresh[0]; if (consume) { e.m = 1; save('pm', MEM); }
  let k = e.k; if (k === 'beggar' && MEM.n.beggar >= 3 && !MEM.h.b3) { k = 'beggar3'; if (consume) { MEM.h.b3 = 1; save('pm', MEM); } }
  return MS[k](e.d || {});
}
const hasMemory = () => MEM.ev.some((e) => !e.m && MS[e.k]);

/* ---- observe toasts and cards to remember things ---- */
const tbox = document.querySelector('#toasts');
if (tbox) new MutationObserver((ms) => {
  for (const m of ms) for (const n of m.addedNodes) {
    const t = (n.textContent || '');
    let r;
    if ((r = t.match(/^Bought (.+?)\. Health \+/))) { note('food', { item: r[1].toLowerCase().replace(/^an? /, ''), alone: false }); relAdd(0.6, 'eating food', 'food'); }
    else if (/Food delivered and eaten/.test(t)) { note('food', { item: 'delivery food' }); relAdd(0.6, 'eating food', 'food'); }
    else if (/You ate alone/.test(t)) note('food', { alone: true });
    else if (/A good meal together/.test(t)) { note('meal'); relAdd(4, 'eating together', 'meal'); }
    else if (/You gave \$10/.test(t)) { note('beggar'); relAdd(1, 'you helped someone', 'beggar'); }
    else if (/BUSTED/.test(t)) { note('arrest'); relAdd(-1.5, 'you were arrested', 'arrest'); }
  }
}).observe(tbox, { childList: true });
new MutationObserver((ms) => {
  for (const m of ms) for (const n of m.addedNodes) {
    if (n.nodeType === 1 && n.classList && n.classList.contains('mcard')) { const ti = (n.textContent || '').trim().split('\n')[0]; const r = ti.match(/^(.+?) DONE/i); if (r) { note('side', { t: r[1].toLowerCase() }); relAdd(1, 'side job together', 'side'); } }
  }
}).observe(document.body, { childList: true });
{ const c = CAMP(); if (c) { const md = c.missionDone; c.missionDone = function (m) { try { note('mission', { t: m.t }); if (plan && plan.id === m.id) { S.money += 100; Z.toast('Plan bonus: +$100. Good teamwork.', 'good'); plan = null; save('plan', null); } } catch { /* none */ } return md && md.apply(this, arguments); };
  const nf = c.noteFail; if (nf) c.noteFail = function (m) { try { note('fail', { t: (m && m.t) || 'the last job' }); } catch { /* none */ } return nf.apply(this, arguments); }; } }

/* ================= talking: one line at a time with lip-sync, subtitles come from Z.say ================= */
const actorOf = (n) => { if (n === me()) return P.a; const d = home() && E21().duoFig; return d || Z.partner; };
async function line(n, text) { try { await Promise.race([Z.say(voiceOf(n), text, actorOf(n), n), sleep(9000)]); } catch { /* none */ } await sleep(220); }
async function play(sc) { for (const [w, t] of sc) await line(w === 'Y' ? me() : other(), N(t)); }
function chatActive() { const e = E22(); return !!(e && e.chatting); }
const calm = () => S.mode === 'play' && !Z.frozen && !chatActive() && !busy && !(E19() && E19().run && E19().run.lock) && !document.querySelector('#cutT.on');

/* ---- a small choice box ---- */
const askBox = document.createElement('div'); askBox.id = 'pcAsk'; askBox.innerHTML = '<div class="bx"><h3></h3><div class="o"></div></div>'; document.body.appendChild(askBox);
function ask(title, opts) { return new Promise((res) => { const h = askBox.querySelector('h3'), o = askBox.querySelector('.o'); h.textContent = title; o.innerHTML = ''; opts.forEach((t, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = () => { askBox.style.display = 'none'; res(i); }; o.appendChild(b); }); askBox.style.display = 'grid'; }); }
const black = document.createElement('div'); black.style.cssText = 'position:fixed;inset:0;background:#000;z-index:79;opacity:0;pointer-events:none;transition:opacity .45s'; document.body.appendChild(black);
const fade = async (on) => { black.style.opacity = on ? 1 : 0; await sleep(500); };

/* ================= hook into the older chat code: memories + unlockable talks ================= */
const UNLOCK = [
  { id: 'grew', min: 25, t: 'Where we grew up', s: () => [['P', 'Do you ever miss the street where you grew up?'], ['Y', 'Every day. The smell of the bread shop at six in the morning.'], ['P', 'Mine was the generator noise and my mother singing.'], ['Y', 'Singing over a generator? That is brave.'], ['P', 'She said if the light goes, the song must not.'], ['Y', 'Your mother sounds like a wise woman.'], ['P', 'She would like you. She likes people who eat a lot.']] },
  { id: 'rule', min: 25, t: 'Our first rule', s: () => [['Y', 'We need rules. A real list.'], ['P', 'Rule one: nobody gets left behind.'], ['Y', 'Rule two: share the food.'], ['P', 'Rule three: no secrets about the big stuff.'], ['Y', 'And rule four: no singing in the car.'], ['P', 'That one is only for you.'], ['Y', 'Ha ha ha! Fine. Rule one is the one that matters.']] },
  { id: 'million', min: 45, t: 'A million dollars', s: () => [['P', 'If we had one million dollars, what would you do first?'], ['Y', 'Pay off every debt and buy a quiet house.'], ['P', 'Boring. I would buy a boat.'], ['Y', 'A boat? You cannot even swim properly.'], ['P', 'I will learn. A boat, a cook, and a very big hammock.'], ['Y', 'Okay, that sounds better than my plan.'], ['P', 'Then we do my plan. Two hammocks.']] },
  { id: 'quit', min: 45, t: 'The night we nearly quit', s: () => [['Y', 'Do you remember the night we almost quit?'], ['P', 'The rain night. We had no money and no phone credit.'], ['Y', 'You said we should go home, to our families.'], ['P', 'And you said one more job and then we decide.'], ['Y', 'That one more job turned into all of this.'], ['P', 'I am not sorry that we stayed.'], ['Y', 'Me neither. I would not want anyone else next to me.']] },
  { id: 'fear', min: 65, t: 'What scares us', s: () => [['P', 'Can I tell you what really scares me?'], ['Y', 'Please do.'], ['P', 'Not the police. Not the guns. It is being alone again.'], ['Y', 'You are not alone. I am right here.'], ['P', 'Say it again, so I believe it.'], ['Y', 'You are not alone. Not tonight, not tomorrow.'], ['P', 'Thank you. Now tell me your fear, so we are even.'], ['Y', 'Losing you in the middle of a job and not knowing where you went.']] },
  { id: 'letter', min: 65, t: 'The letter from home', s: () => [['P', 'I got a message from home today.'], ['Y', 'Good news or bad news?'], ['P', 'They said they are proud of me. They do not know what I do.'], ['Y', 'Maybe they know more than you think.'], ['P', 'Maybe. I want to visit when this is over.'], ['Y', 'Then we visit. I will carry the bags and smile.'], ['P', 'And not say a word about banks.'], ['Y', 'Not one word.']] },
  { id: 'promise', min: 85, t: 'The promise', s: () => [['Y', 'I want to make you a promise.'], ['P', 'Those are dangerous words in this city.'], ['Y', 'When this is done, we leave together. A small place, a little shop, no more running.'], ['P', 'Together. Not "you first, I follow".'], ['Y', 'Together. Both names on the door.'], ['P', 'Then I promise too. Whatever happens, I come back for you.'], ['Y', 'And I come back for you.']] },
  { id: 'caught', min: 85, t: 'If one of us gets caught', s: () => [['P', 'If I get caught, you leave me and run. Promise.'], ['Y', 'No. That is the one promise I will not make.'], ['P', 'Jason, I mean it.'.replace('Jason', other() === 'Jason' ? me() : me())], ['Y', 'So do I. If the door closes on you, I wait outside until it opens.'], ['P', 'You are impossible.'], ['Y', 'I am your partner. It is the same thing.']] },
];
const seen = load('relseen', {});
const unlocked = (u) => relGet() >= u.min;
function playUnlock(u) { seen[u.id] = 1; save('relseen', seen); relAdd(1.5, 'deep talk', 'deep'); return u.s(); }
function hookChats() {
  const e = E22(); if (!e || e.__h42) return; e.__h42 = true;
  const wrap = (arr, kind) => { const orig = arr.slice(); arr.length = 0; orig.forEach((f, i) => arr.push((c) => { if (hasMemory() && Math.random() < (kind === 'car' ? 0.5 : 0.4)) { const s = memScript(); if (s) return s.map(([w, t]) => [w === 'Y' ? 'A' : 'B', N(t)]); } if (kind === 'car') relAdd(0.4, 'car ride', 'car'); return f(c); })); };
  wrap(e.CAR, 'car'); wrap(e.TOPICS, 'chat');
  const base = e.TOPICS.slice();
  UNLOCK.forEach((u) => e.TOPICS.push((c) => { if (unlocked(u) && !(Math.random() < 0.3 && seen[u.id])) { const sc = playUnlock(u); return sc.map(([w, t]) => [w === 'Y' ? 'A' : 'B', N(t)]); } return pick(base)(c); }));
}
// each line in a long chat grows the bond a little (capped so it cannot be farmed)
let chatWin = 0, chatWinT = 0;
const dlog = document.querySelector('#dlog');
if (dlog) new MutationObserver(() => { if (chatWinT <= 0) { chatWin = 0; chatWinT = 300; } if (chatWin < 5) { chatWin += 0.35; relSet(relGet() + 0.35); drawPill(); pill.classList.add('on'); pillT = 3; } }).observe(dlog, { childList: true });

/* ================= phone tab: "Together" ================= */
if (Z.phoneTabs) Z.phoneTabs.push({ k: 'together', n: 'Together', render() {
  const v = relGet(), L = lvOf(v), nx = LV[L + 1];
  let h = '<div class="row"><div><b>\u2764 ' + other() + ' and you: ' + LV[L][0] + ' (' + Math.round(v) + '%)</b><small>' + (nx ? 'Next level at ' + nx[1] + '%. ' : 'Highest level. ') + 'Eat, talk and do missions together to grow it.</small>'
    + '<div style="height:8px;border-radius:5px;background:#ffffff22;margin-top:6px;overflow:hidden"><div style="height:100%;width:' + v + '%;background:linear-gradient(90deg,#ff8fb1,#ff4d79)"></div></div></div></div>';
  h += '<b style="display:block;margin:10px 0 2px;color:#ffd400">Conversations</b>';
  for (const u of UNLOCK) { const ok = unlocked(u); h += '<div class="row" style="opacity:' + (ok ? 1 : 0.5) + '"><div><b>' + (ok ? '\u{1F4AC} ' : '\u{1F512} ') + u.t + '</b><small>' + (ok ? (seen[u.id] ? 'Heard. Tap to hear again.' : 'New! Tap to talk.') : 'Unlocks at ' + u.min + '%') + '</small></div>' + (ok ? '<button class="go y" data-a="talk" data-id="' + u.id + '">Talk</button>' : '') + '</div>'; }
  h += '<b style="display:block;margin:10px 0 2px;color:#ffd400">What we remember</b>';
  const ev = MEM.ev.slice(-6).reverse(); if (!ev.length) h += '<small style="color:#9aa">Nothing yet. Eat, finish a job or help someone.</small>';
  const LB = { food: 'We ate street food', meal: 'We ate together at home', cooked: 'We cooked together', mission: 'Mission done', fail: 'A mission went wrong', arrest: 'You were arrested', down: 'You went down', beggar: 'You helped a person in need', side: 'A side job', dance: 'We danced', game: 'We played the TV game', argue: 'A small argument, made up', plan: 'We made a plan' };
  for (const e of ev) h += '<div class="row"><div><b>' + (LB[e.k] || e.k) + (e.d && (e.d.t || e.d.item || e.d.dish) ? ': ' + (e.d.t || e.d.item || e.d.dish) : '') + '</b><small>' + (e.m ? 'We talked about it' : 'They may bring it up soon') + '</small></div></div>';
  return h;
}, on(a, b) {
  if (a === 'talk') { const u = UNLOCK.find((x) => x.id === b.dataset.id); if (!u) return false; if (S.interior !== 'home' && !S.inCar && !(Z.partner && Z.partner.g.visible && hyp(Z.partner.x - P.x, Z.partner.z - P.z) < 15)) { Z.toast('Stay close to ' + other() + ' to talk.', 'warn'); return false; }
    Z.closePhone && Z.closePhone(); setTimeout(async () => { if (busy) return; busy = true; try { await play(playUnlock(u)); } finally { busy = false; } }, 200); return true; }
  return false;
} });

/* ================= home activities ================= */
let busy = false, plan = load('plan', null);
const figSit = (f, on) => { if (f && f.u) f.u.pose = on ? 'sit' : 'stand'; };
async function beginScene(place) { busy = true; Z.frozen = true; await fade(true); const f = E21().duoFig; place(f); await fade(false); return f; }
async function endScene(old, f) { await fade(true); P.x = old.x; P.z = old.z; P.yaw = old.yaw; if (P.a && P.a.u) P.a.u.pose = 'stand'; if (f) { figSit(f, false); f.place(BX - 2.2, 4.4, Math.PI); f.y = 0.2; f.sync(); } await fade(false); Z.frozen = false; busy = false; }
const snap = () => ({ x: P.x, z: P.z, yaw: P.yaw });
const face = (f, x, z) => { f.yaw = Math.atan2(x - f.x, z - f.z); f.sync(); };

async function cookTogether() {
  const h = home(); if (!h || busy) return; if (h.eatCd > 0) return Z.toast('You are full for now.', 'warn');
  const old = snap(); const f = await beginScene((fig) => { P.x = BX + 8.6; P.z = 3.7; P.yaw = Math.PI / 2; fig.place(BX + 8.6, 1.5, Math.PI / 2); fig.y = 0.2; fig.sync(); });
  try {
    await play([['Y', 'Come, let us cook together tonight.'], ['P', 'Finally. I am the chef, you are the assistant.'], ['Y', 'We will see about that.']]);
    const dish = ['jollof rice', 'pepper soup', 'fried plantain and eggs'][await ask('What do we cook?', ['Jollof rice', 'Pepper soup', 'Fried plantain and eggs'])];
    await play([['P', 'Good choice. I will cut the onions. You do the pepper.']]);
    const sp = await ask('How much pepper?', ['A little', 'Normal', 'Plenty']);
    Z.toast('Chopping onions and tomatoes...', 'good'); await sleep(1800); Z.toast('Frying the base. It smells amazing.', 'good'); await sleep(1800);
    if (sp === 2) await play([['P', 'Ahh! My eyes! This is too hot!'], ['Y', 'You said plenty!'], ['P', 'I said plenty, not the whole market! Ha ha ha!']]);
    else if (sp === 1) await play([['P', 'Taste this. Mmm. Perfect.'], ['Y', 'See? I told you I am a good assistant.'], ['P', 'You are a good chef. Do not let it go to your head.']]);
    else await play([['P', 'It needs a bit more pepper, but it is nice.'], ['Y', 'Next time I add more, I promise.']]);
    Z.toast('Dinner is ready!', 'good'); await sleep(900);
    await play([['Y', 'Cheers. To not running away tonight.'], ['P', 'Cheers. To the best partner in Zuri.']]);
    h.eatCd = 45; S.hp = clamp((S.hp || 0) + 45, 0, 100); Z.toast('Health +45. A good meal cooked together.', 'good');
    relAdd(sp === 1 ? 5 : 4, 'cooking together', 'cook'); note('cooked', { dish });
  } finally { await endScene(old, f); }
}

let beatT = null, ac = null;
function music(kind, secs) {
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
    const bpm = kind === 2 ? 70 : kind === 1 ? 100 : 112, sp = 60 / bpm, t0 = ac.currentTime + 0.05, out = ac.createGain(); out.gain.value = 0.16; out.connect(ac.destination);
    const tone = (f, t, d, type, v) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.02); };
    const bass = kind === 2 ? [110, 110, 98, 98, 87, 87, 98, 98] : [110, 110, 131, 110, 98, 98, 123, 110], lead = [440, 523, 587, 523, 440, 392, 440, 523];
    for (let i = 0; i < secs / (sp / 2); i++) { const t = t0 + i * sp / 2;
      if (i % 2 === 0) { tone(55, t, 0.25, 'sine', 0.9); tone(bass[(i / 2) % bass.length | 0], t, sp * 0.8, 'triangle', 0.5); }
      if (kind !== 2 && i % 4 === 2) tone(180, t, 0.12, 'square', 0.15); tone(6000, t, 0.03, 'square', 0.05);
      if (i % 2 === 1 || kind === 2) tone(lead[(i / 1) % lead.length | 0], t, sp * 0.45, kind === 2 ? 'sine' : 'sawtooth', kind === 2 ? 0.18 : 0.1); }
    clearTimeout(beatT); beatT = setTimeout(() => { try { out.disconnect(); } catch { /* none */ } }, secs * 1000 + 500);
  } catch { /* none */ }
}
let dancing = null;
async function dance() {
  const h = home(); if (!h || busy) return;
  const old = snap(); const style = await ask('Pick the music', ['Afrobeats (fast)', 'Highlife (medium)', 'Slow song (slow dance)']);
  const slowOk = relGet() >= 65; let kind = style;
  const f = await beginScene((fig) => { P.x = BX + 3.0; P.z = 1.8; P.yaw = Math.PI / 2; fig.place(BX + 4.5, 1.8, -Math.PI / 2); fig.y = 0.2; fig.sync(); });
  try {
    if (style === 2 && !slowOk) { await play([['Y', 'Put on a slow song. Dance with me.'], ['P', 'Slow dancing? We are not there yet. Let us start with something faster.']]); kind = 0; }
    else if (relGet() < 25 && Math.random() < 0.5) await play([['Y', 'Dance with me?'], ['P', 'Fine. But do not step on my toes.']]);
    else await play([['Y', 'Music on. Come and dance with me!'], ['P', 'You asked for it. Do not complain if I am better than you.']]);
    music(kind, 16); dancing = { t: 0, kind, f };
    await sleep(5000); await play([['P', kind === 2 ? 'This is nice. Quiet, just us.' : 'Look at you go! Where did you learn that?'], ['Y', kind === 2 ? 'I will tell you if you do not let go.' : 'In the bathroom, when nobody is looking.']]);
    await sleep(4500); await play([['Y', 'Okay, I am out of breath.'], ['P', 'Already? Ha ha ha! One more spin!']]);
    await sleep(2500); dancing = null;
    relAdd(kind === 2 ? 5 : 3.5, kind === 2 ? 'slow dance' : 'dancing together', 'dance'); note('dance'); S.hp = clamp((S.hp || 0) + 10, 0, 100);
  } finally { dancing = null; await endScene(old, f); }
}

/* ---- a little kart game on the TV: left and right, 20 seconds ---- */
const gBox = document.createElement('div'); gBox.id = 'pcGame'; gBox.innerHTML = '<div><canvas width="420" height="300"></canvas><div style="text-align:center;color:#fff;font:700 14px system-ui;margin-top:6px">Tap left or right side, or use the arrow keys. Dodge the cars for 20 seconds.</div></div>'; document.body.appendChild(gBox);
function kart() { return new Promise((res) => {
  const cv = gBox.querySelector('canvas'), c = cv.getContext('2d'); gBox.style.display = 'grid';
  let lane = 1, t = 0, score = 0, obs = [], alive = true, spawn = 0, last = performance.now();
  const mv = (d) => { lane = clamp(lane + d, 0, 2); };
  const key = (e) => { if (e.key === 'ArrowLeft' || e.key === 'a') mv(-1); if (e.key === 'ArrowRight' || e.key === 'd') mv(1); };
  const tap = (e) => { const r = cv.getBoundingClientRect(); const x = (e.touches ? e.touches[0].clientX : e.clientX) - r.left; mv(x < r.width / 2 ? -1 : 1); e.preventDefault(); };
  addEventListener('keydown', key); cv.addEventListener('pointerdown', tap);
  const done = () => { removeEventListener('keydown', key); cv.removeEventListener('pointerdown', tap); gBox.style.display = 'none'; res(Math.round(score * 10) / 10); };
  (function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt; spawn -= dt;
    if (alive) { score = t; if (spawn <= 0) { spawn = Math.max(0.35, 0.9 - t * 0.03); obs.push({ l: Math.floor(Math.random() * 3), y: -40 }); } obs.forEach((o) => { o.y += dt * (200 + t * 14); if (o.y > 215 && o.y < 285 && o.l === lane) alive = false; }); obs = obs.filter((o) => o.y < 330); }
    c.fillStyle = '#10142a'; c.fillRect(0, 0, 420, 300); c.fillStyle = '#2a2f4a'; c.fillRect(60, 0, 300, 300); c.strokeStyle = '#ffd400'; c.setLineDash([20, 20]); c.lineDashOffset = -t * 160; for (const x of [160, 260]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 300); c.stroke(); } c.setLineDash([]);
    obs.forEach((o) => { c.fillStyle = '#4cc9f0'; c.fillRect(75 + o.l * 100, o.y, 70, 50); }); c.fillStyle = alive ? '#e63946' : '#777'; c.fillRect(75 + lane * 100, 230, 70, 50);
    c.fillStyle = '#fff'; c.font = 'bold 18px system-ui'; c.fillText('Time ' + Math.max(0, 20 - t).toFixed(1) + (alive ? '' : '   CRASH!'), 12, 24);
    if (t >= 20 || !alive) { setTimeout(done, alive ? 200 : 900); alive = false; t = 99; return; } requestAnimationFrame(loop);
  })(performance.now());
}); }
async function playGame() {
  const h = home(); if (!h || busy) return; const old = snap(); const e22 = E22();
  const f = await beginScene((fig) => { P.x = BX - 4.7; P.z = 5.5; P.yaw = Math.PI; fig.place(BX - 3.3, 5.5, Math.PI); fig.y = 0.3; fig.sync(); figSit(fig, true); if (P.a && P.a.u) P.a.u.pose = 'sit'; });
  try {
    const wasOn = h.tvOn, wasCh = e22.chan; h.tvOn = true; e22.chan = 5;
    await play([['P', 'Zuri Kart again? You always lose.'], ['Y', 'Not today. Press start.']]);
    const mine = await kart(); const theirs = Math.round((9 + Math.random() * 9 + relGet() / 40) * 10) / 10; const won = mine >= theirs;
    await play(won
      ? [['P', 'Hmm, ' + mine + ' seconds. That is good. I got ' + theirs + '.'], ['Y', 'Winner chooses dinner. I choose suya.'], ['P', 'Fine. But I want a rematch.']]
      : [['P', 'I lasted ' + theirs + ' seconds and you only ' + mine + '. Ha ha ha!'], ['Y', 'The car was slippery.'], ['P', 'Excuses. I choose dinner. Pepper soup.']]);
    h.tvOn = wasOn; e22.chan = wasCh; relAdd(won ? 3 : 3.5, 'playing together', 'game'); note('game', { won });
  } finally { await endScene(old, f); }
}

/* ---- a small argument, then making up ---- */
const FIGHTS = [
  { ok: () => true, s: () => [['P', 'You changed the channel again. I was watching my film!'], ['Y', 'It was the news. It is important.'], ['P', 'It is always important when I am enjoying something.']] },
  { ok: () => true, s: () => [['P', 'Those plates have been in the sink for three days.'], ['Y', 'I thought you were going to wash them.'], ['P', 'I did it last time! It is your turn.']] },
  { ok: () => true, s: () => [['P', 'You said you would be back in ten minutes. It was two hours.'], ['Y', 'The traffic was terrible.'], ['P', 'You could have called. I was worried.']] },
  { ok: () => (S.money || 0) < 150, s: () => [['P', 'We have almost no money left. Where did it all go?'], ['Y', 'Rent, food, bribes. It adds up.'], ['P', 'We must be smarter. I am tired of being broke.']] },
  { ok: () => MEM.n.arrest > 0 && !MEM.h.fightArrest, s: () => { MEM.h.fightArrest = 1; return [['P', 'I am still angry that you got arrested.'], ['Y', 'It was not on purpose.'], ['P', 'I know. But I was so scared. You must be more careful.']]; } },
];
async function argue(force) {
  const h = home(); if (!h || busy) return; busy = true; Z.frozen = true;
  try {
    const cands = FIGHTS.filter((f) => f.ok()); const fi = pick(cands); relSet(relGet() - 2); drawPill();
    const fig = E21().duoFig; if (fig) face(fig, P.x, P.z);
    Z.toast('A small argument at home...', 'warn'); await play(fi.s());
    const c = await ask(other() + ' is upset. What do you do?', ['Say sorry', 'Make a joke', 'Cook something for ' + other(), 'Walk away']);
    let good = true;
    if (c === 0) { await play([['Y', 'You are right. I am sorry.'], ['P', 'Thank you for saying that. I am sorry I shouted.'], ['Y', 'Come here.']]); relAdd(5, 'we made up', 'makeup'); }
    else if (c === 1) { if (Math.random() < 0.6) { await play([['Y', 'Okay, okay. Please do not hit me with the slipper.'], ['P', 'Ha ha ha! You are impossible.'], ['Y', 'But you love me.'], ['P', 'Sometimes. Today is a sometimes.']]); relAdd(5, 'we laughed and made up', 'makeup'); } else { await play([['Y', 'Okay, okay. Please do not hit me with the slipper.'], ['P', 'This is not funny, ' + me() + '.'], ['Y', 'Sorry. Bad timing.'], ['P', 'Very bad timing. We will talk later.']]); relAdd(1, 'a bad joke, a little better', 'makeup'); good = false; } }
    else if (c === 2) { await play([['Y', 'Let me cook for you. Peace offering.'], ['P', 'Jollof? Then I am listening.']]); busy = false; Z.frozen = false; note('argue', { good }); await cookTogether(); return; }
    else { await play([['Y', 'I need some air.'], ['P', 'Fine. Go.']]); relAdd(-3, 'you walked away', 'walk'); good = false; }
    note('argue', { good });
  } finally { Z.frozen = false; busy = false; }
}

/* ---- planning the next mission ---- */
async function planNext() {
  const h = home(); if (!h || busy) return; const e = E19(); const m = e && e.MIS[e.idx]; if (!m) return Z.toast('No mission waiting. Check Phone > Story.', 'warn');
  const old = snap(); const who = m.w === 'J' ? 'Jason' : m.w === 'L' ? 'Lucia' : 'both of us'; const ks = (m.steps || []).map((s) => s.k);
  const f = await beginScene((fig) => { P.x = BX - 8.9; P.z = 4.4; P.yaw = 0; fig.place(BX - 8.9, 6.6, Math.PI); fig.y = 0.2; fig.sync(); figSit(fig, true); if (P.a && P.a.u) P.a.u.pose = 'sit'; });
  try {
    const sc = [['Y', 'Okay, the next job is "' + m.t + '".'], ['P', m.w === 'B' ? 'We do this one together, side by side.' : 'It says ' + who + ' leads this one. ' + (m.w === (me() === 'Jason' ? 'J' : 'L') ? 'That is you, so I follow and cover you.' : 'That is me, so you follow and cover me.')]];
    if (ks.includes('car') || ks.includes('drive')) sc.push(['Y', 'We will need a car. Keep the tank full.']);
    if (ks.includes('hold')) sc.push(['P', 'There is a part where we must wait and stay quiet. No heroes.']);
    if (ks.includes('wanted') || ks.includes('lose')) sc.push(['Y', 'Police will chase us. Know your escape route.']);
    if (ks.includes('hit')) sc.push(['P', 'Somebody will fight us. I will take the left side.']);
    if (ks.includes('choice')) sc.push(['Y', 'There is a moment where we must choose how to act. Think before you decide.']);
    await play(sc);
    const st = await ask('How do we do it?', ['Careful and quiet (full health now)', 'Fast and loud (bigger bonus)']);
    if (st === 0) { S.hp = 100; await play([['Y', 'Slow, careful, no mistakes.'], ['P', 'Just how I like it. Eat something first.']]); Z.toast('Health is full. Plan bonus +$100 when the job is done.', 'good'); }
    else { await play([['Y', 'In fast, out fast. Nobody has time to react.'], ['P', 'Risky, but the money is bigger.']]); Z.toast('Fast and loud: +$150 when the job is done.', 'good'); }
    plan = { id: m.id, style: st }; save('plan', plan); relAdd(3, 'planning together', 'plan'); note('plan', { t: m.t });
    if (st === 1) plan.bonus = 150;
    if (Z.setWaypoint && e.doorOf) { try { Z.toast('The marker for "' + m.t + '" is on your map.', 'good'); } catch { /* none */ } }
  } finally { await endScene(old, f); }
}
// "Fast" plan pays $150 instead of $100
{ const c = CAMP(); if (c) { const md2 = c.missionDone; c.missionDone = function (m) { try { if (plan && plan.id === m.id && plan.style === 1) S.money += 50; } catch { /* none */ } return md2 && md2.apply(this, arguments); }; } }

/* ---- add the new spots to the home ---- */
function patchHome() {
  const h = home(); if (!h || h.__p42) return; h.__p42 = true;
  for (const s of h.spots) { if (/^Cook jollof/.test(s.label())) { s.label = () => 'Cook together with ' + other(); s.fn = () => cookTogether(); } }
  h.sp(-5.6, 3.9, 1.3, () => 'Play Zuri Kart on the TV with ' + other(), () => playGame());
  h.sp(2.8, 2.0, 2.2, () => 'Dance with ' + other(), () => dance());
  h.sp(-8.9, 3.3, 1.3, () => 'Plan the next mission with ' + other(), () => planNext());
}

/* ================= smart follower: goes around walls, never stays stuck ================= */
function freeSpotNear(x, z, yaw, r0) {
  for (const r of [r0, r0 + 0.8, r0 + 1.8, r0 + 3]) for (let k = 0; k < 12; k++) { const a = yaw + Math.PI + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.55, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r; if (!Z.blocked(px, pz, 0.45)) return [px, pz]; }
  return null;
}
Z.followStep = (pr, dt, d) => {
  const f = pr.f || (pr.f = { side: Math.random() < 0.5 ? 1 : -1, st: 0, chk: 0, lx: pr.x, lz: pr.z, det: 0, dir: 1, rescues: 0, lastSp: 0 });
  if (d > 40 || f.st >= 3) { const s = freeSpotNear(P.x, P.z, P.yaw, 2.4); if (s) { pr.x = s[0]; pr.z = s[1]; f.rescues++; } f.st = 0; f.det = 0; return 0; }
  const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), idle = P.spd < 0.6 && !S.inCar;
  let tx = P.x - fx * 2.3 + fz * f.side * 1.3, tz = P.z - fz * 2.3 - fx * f.side * 1.3;
  if (Z.blocked(tx, tz, 0.4)) { tx = P.x - fx * 1.6; tz = P.z - fz * 1.6; if (Z.blocked(tx, tz, 0.4)) { tx = P.x; tz = P.z; } }
  if (idle && d < 4.2) { tx = pr.x; tz = pr.z; }
  const tdx = tx - pr.x, tdz = tz - pr.z, td = hyp(tdx, tdz);
  let sp = 0;
  if (td > 0.7 && (d > 3.0 || !idle)) {
    sp = clamp(1.3 + td * 1.2, 0, 7); if (P.spd > 3 && d > 3) sp = Math.max(sp, Math.min(7.5, P.spd * 1.05));
    let hd = Math.atan2(tdx, tdz) + (f.det > 0 ? f.dir * 1.5 : 0); if (f.det > 0) f.det -= dt;
    let best = null; for (const o of [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9]) { const a = hd + o * f.dir; if (!Z.blocked(pr.x + Math.sin(a) * 0.9, pr.z + Math.cos(a) * 0.9, 0.38)) { best = a; break; } }
    if (best == null) best = hd + Math.PI / 2 * f.dir;
    pr.yaw += angDiff(pr.yaw, best) * Math.min(1, dt * 9);
    Z.slide(pr, Math.sin(pr.yaw) * sp * dt, Math.cos(pr.yaw) * sp * dt, 0.4);
  } else if (d < 5) pr.yaw += angDiff(pr.yaw, Math.atan2(P.x - pr.x, P.z - pr.z)) * Math.min(1, dt * 3);
  f.chk += dt;
  if (f.chk >= 0.5) { const moved = hyp(pr.x - f.lx, pr.z - f.lz), exp = f.lastSp * 0.5; if (td > 1.2 && exp > 0.5 && moved < exp * 0.3) { f.st += 0.5; f.side *= -1; f.det = 1.1; f.dir = Math.random() < 0.5 ? 1 : -1; } else f.st = Math.max(0, f.st - 0.5); f.lx = pr.x; f.lz = pr.z; f.chk = 0; }
  f.lastSp = sp; return sp;
};

/* ---- small help from the partner ---- */
let aidCd = 0, callCd = 0, lastW = 0, lastLead = null, scT = 0;
const sw = Z.switchLead; if (sw) Z.switchLead = function () { const r = sw.apply(this, arguments); setTimeout(() => { if (!busy && S.mode === 'play' && !S.inCar && !S.interior) play([['Y', 'My turn to lead. Stay close behind me.'], ['P', 'Right behind you. I will watch your back.']]); }, 900); return r; };

/* ================= per frame ================= */
let lastHp = 100, wasHome = false, homeT = 0, lastLv = null, carT = 0, wasCar = false;
const prevU = Z.update;
Z.update = (dt) => {
  prevU && prevU(dt);
  try {
    hookChats(); patchHome();
    if (pillT > 0) { pillT -= dt; if (pillT <= 0 && !home()) pill.classList.remove('on'); } if (home()) { drawPill(); pill.classList.add('on'); }
    chatWinT -= dt; aidCd -= dt; callCd -= dt;
    if (S.mode !== 'play') { lastHp = S.hp; return; }
    // dance moves
    if (dancing && P.a && dancing.f) { dancing.t += dt; const t = dancing.t, k = dancing.kind === 2 ? 0.45 : 1; const a = P.a, b = dancing.f;
      a.g.position.y = 0.2 + Math.abs(Math.sin(t * 6 * k)) * 0.12; b.g.position.y = 0.2 + Math.abs(Math.sin(t * 6 * k + 1)) * 0.12; a.g.rotation.y = a.yaw + Math.sin(t * 3 * k) * 0.7; b.g.rotation.y = b.yaw + Math.sin(t * 3 * k + 2) * 0.7;
      a.walkAnim && a.walkAnim(dancing.kind === 2 ? 1 : 3.2, dt); b.walkAnim && b.walkAnim(dancing.kind === 2 ? 1 : 3.2, dt); }
    // level changes unlock talks
    const lv = lvOf(relGet()); if (lastLv == null) lastLv = lv; else if (lv > lastLv) { lastLv = lv; const u = UNLOCK.filter((x) => x.min <= relGet() && !seen[x.id])[0]; Z.toast('\u2764 Level up: ' + LV[lv][0] + '.' + (u ? ' New conversation: "' + u.t + '". Open Phone > Together.' : ''), 'good'); pill.classList.add('on'); pillT = 6; drawPill(); } else if (lv < lastLv) lastLv = lv;
    // you went down
    if (lastHp > 0 && S.hp <= 0) note('down'); lastHp = S.hp;
    // home: greet with a memory, or have a small argument
    const inHome = !!home(); if (inHome && !wasHome) homeT = 5; wasHome = inHome;
    if (inHome && homeT > 0) { homeT -= dt; if (homeT <= 0 && calm()) { if (hasMemory() && Math.random() < 0.8) { busy = true; const s = memScript(); play(s).finally(() => { busy = false; }); } else if (relGet() >= 8 && Math.random() < 0.3 && Date.now() - (load('lastfight', 0)) > 360000) { save('lastfight', Date.now()); argue(); } } }
    // car: the partner brings up what happened
    if (S.inCar && !wasCar) carT = rnd(12, 22); wasCar = !!S.inCar;
    // help: first aid and warnings
    const pr = Z.partner; if (pr && pr.g.visible && !S.interior && !S.inCar && calm()) {
      const d = hyp(pr.x - P.x, pr.z - P.z);
      if (S.hp > 0 && S.hp < 40 && aidCd <= 0 && d < 12) { aidCd = 90; S.hp = Math.min(100, S.hp + 30); Z.toast(other() + ' patches you up. Health +30', 'good'); relAdd(1, 'being looked after', 'aid'); Z.say(voiceOf(other()), 'Hold still. I got you.', pr, other()); }
      if ((S.wanted || 0) > lastW && callCd <= 0) { callCd = 40; Z.say(voiceOf(other()), pick(['Police! Keep moving, I am right behind you.', 'They saw us. Do not stop!', 'Stay with me. We lose them together.']), pr, other()); }
    }
    lastW = S.wanted || 0;
  } catch (e) { window.__e42 = String(e && e.stack || e); }
};

window.__extras42 = { relAdd, relGet, lvOf, LV, note, MEM, memScript, hasMemory, cookTogether, dance, playGame, argue, planNext, UNLOCK, playUnlock, play, ask, get busy() { return busy; }, set busy(v) { busy = v; }, get plan() { return plan; }, kart };
})();
