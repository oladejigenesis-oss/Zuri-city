// ZURI CITY extras 20: (1) real conversations: press Talk / E near anyone and just keep chatting (voice or typing) until you press Stop or say "stop";
// (2) adaptive quality so older phones (iPhone 8 Plus, iOS 16) stay playable.
(() => {
'use strict';
const { S, P, hyp } = Z;
const pick = (a) => a[Math.floor(Math.random() * a.length)], sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const $ = (s) => document.querySelector(s);
const PLACES = { bank: ['bank'], hotel: ['hotel'], hospital: ['hospital', 'clinic', 'doctor'], school: ['school', 'academy'], market: ['market', 'supermarket', 'shop', 'buy food'], party: ['party', 'club', 'dance'], police: ['police', 'station'], beachbar: ['beach', 'bar', 'drink'], home: ['home', 'house', 'flat'] };
const NAMES = { bank: 'Zuri Central Bank', hotel: 'the Grand Hotel', hospital: 'Zuri General Hospital', school: 'Zuri Academy', market: 'the Supermarket', party: 'the Party Hotel', police: 'Zuri Police', beachbar: 'the Beach Bar', home: 'your home' };

/* ---------------- UI ---------------- */
const box = document.createElement('div');
box.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:max(8px,env(safe-area-inset-bottom));width:min(620px,96vw);z-index:45;display:none;background:rgba(12,15,24,.93);border:1px solid #ffffff33;border-radius:16px;padding:10px 12px;color:#fff;font:14px system-ui,sans-serif;backdrop-filter:blur(8px)';
box.innerHTML = '<div style="display:flex;align-items:center;gap:8px"><div id="cwho" style="flex:1;font-weight:800"></div><span id="cmic" style="font-size:12px;color:#9fb0c8"></span><button id="cmicb" type="button" style="border:0;border-radius:10px;padding:7px 11px;background:#2f9a55;color:#fff;font-weight:700">&#127908; Voice</button><button id="cstop" type="button" style="border:0;border-radius:10px;padding:7px 12px;background:#c8102e;color:#fff;font-weight:800">Stop</button></div>'
  + '<div id="clog" style="margin:8px 0;max-height:22vh;overflow:auto;font-size:14px;line-height:1.45"></div>'
  + '<div id="cchips" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px"></div>'
  + '<form id="cform" style="display:flex;gap:6px"><input id="cin" maxlength="160" autocomplete="off" placeholder="Type what you want to say..." style="flex:1;min-width:0;border-radius:10px;border:1px solid #ffffff33;background:#10151f;color:#fff;padding:9px 11px;font-size:16px"><button type="submit" style="border:0;border-radius:10px;padding:9px 14px;background:#ffd400;color:#111;font-weight:800">Say</button></form>';
document.body.appendChild(box);
const el = { who: $('#cwho') || box.querySelector('#cwho'), log: box.querySelector('#clog'), mic: box.querySelector('#cmic'), micb: box.querySelector('#cmicb'), stop: box.querySelector('#cstop'), form: box.querySelector('#cform'), inp: box.querySelector('#cin'), chips: box.querySelector('#cchips') };
['keydown', 'keyup'].forEach((t) => box.addEventListener(t, (e) => e.stopPropagation()));
const CHIPS = ['Hello!', 'Tell me about yourself', 'Any gossip?', 'Where is the bank?', 'How is your family?', 'Nice outfit!', 'Goodbye'];
CHIPS.forEach((c) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = c; b.style.cssText = 'border:1px solid #ffffff33;border-radius:999px;padding:5px 10px;background:#1a2030;color:#fff;font-size:12px'; b.onclick = () => userSays(c); el.chips.appendChild(b); });
const more = document.createElement('button'); more.type = 'button'; more.textContent = 'More...'; more.style.cssText = 'border:1px solid #ffd40088;border-radius:999px;padding:5px 10px;background:#1a2030;color:#ffd400;font-size:12px'; more.onclick = () => { if (chat && window.__extras18) window.__extras18.talkMenu(chat.n); }; el.chips.appendChild(more);

/* ---------------- state ---------------- */
let chat = null; // { n, name, hist:[{w,t}], busy, listening }
function addLine(who, text, me) { const d = document.createElement('div'); d.innerHTML = '<b style="color:' + (me ? '#27e1ff' : '#ffd400') + '">' + who + ':</b> '; d.appendChild(document.createTextNode(text)); el.log.appendChild(d); el.log.scrollTop = el.log.scrollHeight; while (el.log.children.length > 12) el.log.removeChild(el.log.firstChild); }
function nearestPerson() {
  let best = null, bd = 3.3;
  for (const n of Z.npcs ? Z.npcs() : []) { if (!n.g || !n.g.visible || n.fall > 0 || (n.life && n.life.state === 'inside')) continue; const d = hyp(n.x - P.x, n.z - P.z); if (d < bd) { bd = d; best = n; } }
  const pr = Z.partner; if (pr && pr.g && pr.g.visible && !(Z.partnerWander && Z.partnerWander()) ) { const d = hyp(pr.x - P.x, pr.z - P.z); if (d < Math.min(bd, 2.4)) { bd = d; best = pr; } }
  return best;
}
function persona(n) {
  if (n === Z.partner || n.__duo) { const lu = n.nm === 'Lucia'; return { name: n.nm, job: lu ? 'ex-prisoner and amateur fighter, ambitious and sharp-tongued' : 'ex-military man turned criminal, calm and protective', fam: 'your partner in crime and in love', goal: 'planning the next job together', trait: 'calm', partner: true, female: lu }; }
  const L = n.life || {}, tr = (window.__extras18 && window.__extras18.trait(n)) || { t: 'calm' };
  return { name: L.name || 'Local', job: L.job || 'resident', fam: L.fam || 'lives in Zuri City', goal: L.goal || 'out for a walk', trait: tr.t, female: !!n.female };
}
const clock = () => { const h = Math.floor(S.hour || 9); return h < 5 ? 'late night' : h < 12 ? 'morning' : h < 17 ? 'afternoon' : h < 21 ? 'evening' : 'night'; };

/* ---------------- the brain ---------------- */
function offline(p, text) {
  const t = text.toLowerCase(), has = (...w) => w.some((x) => t.includes(x));
  for (const id of Object.keys(PLACES)) if (has('where', 'direction', 'how do i get', 'way to', 'take me', 'find') && PLACES[id].some((k) => t.includes(k))) return 'Ah, ' + NAMES[id] + '? Just follow the yellow line, I have put it on your map. [GO:' + id + ']';
  if (has('bye', 'goodbye', 'see you', 'later', 'stop', 'leave')) return pick(['Alright, take care of yourself. [END]', 'Go well, my friend. [END]', 'Bye bye! Safe journey. [END]']);
  if (has('hello', 'hi ', 'hey', 'good morning', 'good evening', 'good afternoon', 'how far', 'how are') || t.length < 4) return 'Hello! Good ' + clock() + '. ' + pick(['How are you doing today?', 'How far? Everything dey fine?', 'What can I do for you?']);
  if (has('name', 'who are you', 'yourself')) return 'I am ' + p.name + ', a ' + p.job + '. ' + p.fam + '. Today I am ' + p.goal + '.';
  if (has('family', 'wife', 'husband', 'kids', 'children', 'mother', 'father')) return pick(['Family is everything. ' + p.fam + '.', 'Thank God for my people. ' + p.fam + '.']);
  if (has('job', 'work', 'do for a living')) return 'I work as a ' + p.job + '. It is not easy in Zuri City, but we dey push.';
  if (has('gossip', 'news', 'rumour', 'rumor', 'heard')) return pick(['They say Mr. Bello owns half the Grand Hotel and half the police.', 'I heard two strangers have been working the banks. Jason and Lucia, people say.', 'Somebody robbed a safe at the hotel. The alarm woke the whole street!', 'Rauf is looking for new drivers. Dangerous man, that one.', 'The Party Hotel opens late tonight. DJ Wale is playing.']);
  if (has('money', 'rich', 'job for me', 'work for me')) return 'Money? Abeg, I am looking for it too. Try the phone, check the Story tab.';
  if (has('nice', 'beautiful', 'handsome', 'love your', 'outfit', 'great', 'cool')) return pick(['Thank you! That made my day.', 'Ah, you are too kind!', 'Haha, you flatter me. I like you.']);
  if (has('stupid', 'idiot', 'ugly', 'shut up', 'fool', 'hate', 'fight')) { return (p.trait === 'hothead' ? 'Who are you calling that?! You want trouble? [FIGHT]' : p.trait === 'coward' ? 'Please, I do not want any trouble. Let me go. [END]' : 'Hmm. That was not nice. I will walk away now. [END]'); }
  if (has('police', 'cop')) return 'Police? I do not like them. They only come when it is too late.';
  if (has('weather', 'sun', 'rain', 'hot')) return pick(['The sun is hot today, God abeg.', 'The weather is fine, but my pocket is not.']);
  return pick(['Hmm, interesting. Tell me more.', 'Ah, is that so? I did not know that.', 'You talk too well, my friend. Go on.', 'Abeg, say that again?', 'Mm-hmm. And then?']);
}
async function brain(p, text, first) {
  let s = null; try { s = (window.claude && claude.use) ? await Promise.race([claude.use('sample'), sleep(2500).then(() => null)]) : null; } catch { s = null; }
  if (s) {
    const hist = chat.hist.slice(-10).map((h) => h.w + ': ' + h.t).join('\n');
    const rumours = 'Mr. Bello owns the Grand Hotel; Rauf runs shady jobs; DJ Wale plays the Party Hotel; two strangers named Jason and Lucia are rumoured to be hitting banks; Mama Tola sells coffee at the supermarket';
    const prompt = 'You are role-playing ' + p.name + ', a character in a video game set in Zuri City, a fictional Nigerian-style city. Job: ' + p.job + '. Family: ' + p.fam + '. Today you are ' + p.goal + '. Temperament: ' + p.trait + '. It is ' + clock() + '. ' + (p.partner ? 'You are the player\'s partner and care about them.' : 'The player (' + (S.name || 'a visitor') + ') walked up to you.') + ' Local rumours you may mention: ' + rumours + '.\n'
      + 'Rules: reply ONLY as the character, in one or two short spoken sentences, natural Nigerian English with a little Pidgin now and then, no emojis, no stage directions, no quotes. Stay in the game world. Keep it friendly unless provoked. Places you can point the player to: bank, hotel, hospital, school, market, party, police, beachbar, home; if the player asks for directions end your reply with a tag like [GO:bank]. If the conversation is over (goodbye, or you must leave), end with [END]. If you are a hothead and badly insulted, end with [FIGHT].\n'
      + 'Conversation so far:\n' + hist + '\n' + (first ? 'The player just walked up and is greeting you. Greet them first.' : 'The player says: ' + text) + '\nReply now as ' + p.name + '.';
    try { const r = await Promise.race([s(prompt, { modelTier: 'quick', cache: false }), sleep(11000).then(() => { throw new Error('timeout'); })]); const out = (r && (r.text || r)) + ''; if (out.trim()) return out.trim(); } catch { /* fall back to the built-in brain */ }
  }
  return first ? 'Hello! Good ' + clock() + '. How are you doing today?' : offline(p, text);
}

/* ---------------- speaking and listening ---------------- */
function holdNpc() { try { const E = window.__extras18; if (E && chat && chat.n !== Z.partner) { E.mode(chat.n, 'stay', 12, { face: P }); } if (chat && chat.n) { chat.n.yaw = Math.atan2(P.x - chat.n.x, P.z - chat.n.z); chat.n.sync && chat.n.sync(); } } catch { /* none */ } }
async function npcSays(raw) {
  if (!chat) return; let text = raw; const tags = []; text = text.replace(/\[(GO|END|FIGHT)(?::([a-z]+))?\]/gi, (m, a, b) => { tags.push([a.toUpperCase(), (b || '').toLowerCase()]); return ''; }).replace(/\s+/g, ' ').trim();
  if (!text) text = '...'; const c = chat; c.hist.push({ w: c.p.name, t: text }); addLine(c.p.name, text, false); stopListen(); c.busy = true;
  for (const [k, v] of tags) { if (k === 'GO' && NAMES[v]) { const d = Z.city.doors.find((q) => q.id === v); if (d) Z.setWaypoint(d.x, d.z, NAMES[v]); } if (k === 'FIGHT') { setTimeout(() => { end(); try { window.__extras18.startFight(c.n); } catch { /* none */ } }, 2500); } }
  try { await Z.say(c.p.female ? 'npcf' : 'npcm', text, c.n, c.p.name); } catch { /* none */ }
  if (chat !== c) return; c.busy = false; if (tags.some((t) => t[0] === 'END')) { await sleep(600); if (chat === c) end(); return; }
  if (c.voice) startListen();
}
async function userSays(text) {
  if (!chat || !text.trim() || chat.busy2) return; text = text.trim().slice(0, 160); const c = chat; el.inp.value = ''; c.hist.push({ w: S.name || 'You', t: text }); addLine(S.name || 'You', text, true);
  if (/^(stop|bye|goodbye|end|that'?s all|leave|enough|i have to go)\b/i.test(text) && text.length < 24) { try { Z.say(c.p.female ? 'npcf' : 'npcm', pick(['Alright, take care!', 'Bye bye, go well!']), c.n, c.p.name); } catch { /* none */ } return setTimeout(end, 900); }
  c.busy2 = true; el.mic.textContent = '...'; const r = await brain(c.p, text, false); c.busy2 = false; if (chat !== c) return; await npcSays(r);
}
const SR = window.SpeechRecognition || window.webkitSpeechRecognition; let rec = null, wantListen = false;
function stopListen() { wantListen = false; if (rec) { try { rec.onend = null; rec.abort(); } catch { /* none */ } rec = null; } if (chat) el.mic.textContent = chat.voice ? 'voice paused' : ''; el.micb.style.background = chat && chat.voice ? '#2f9a55' : '#555'; }
function startListen() {
  if (!chat || !SR) { el.mic.textContent = SR ? '' : 'Voice input is not supported here, type instead'; return; } if (rec) return; wantListen = true;
  try { rec = new SR(); rec.lang = 'en-NG'; rec.interimResults = false; rec.continuous = false; rec.maxAlternatives = 1;
    rec.onresult = (e) => { const t = e.results[e.results.length - 1][0].transcript; rec = null; if (t) userSays(t); };
    rec.onerror = (e) => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { chat && (chat.voice = false); wantListen = false; el.mic.textContent = 'Microphone not allowed here: type instead'; el.micb.style.background = '#555'; } };
    rec.onend = () => { rec = null; if (chat && chat.voice && wantListen && !chat.busy && !chat.busy2) setTimeout(() => { if (chat && chat.voice && !chat.busy && !chat.busy2) startListen(); }, 350); };
    rec.start(); el.mic.textContent = 'listening...'; el.micb.style.background = '#c8102e'; } catch { rec = null; el.mic.textContent = 'tap Voice to talk'; }
}
el.micb.onclick = () => { if (!chat) return; chat.voice = !chat.voice; if (chat.voice) startListen(); else { stopListen(); el.mic.textContent = 'voice off'; } };
el.form.onsubmit = (e) => { e.preventDefault(); userSays(el.inp.value); };
el.stop.onclick = () => end(); el.stop.addEventListener('touchend', (e) => { e.preventDefault(); end(); });

async function begin(n) {
  if (chat) return; const p = persona(n); chat = { n, p, hist: [], voice: !!SR, busy: true }; try { document.exitPointerLock && document.exitPointerLock(); } catch { /* none */ }
  el.who.textContent = p.name + ' · ' + p.job; el.log.innerHTML = ''; box.style.display = 'block'; holdNpc(); el.mic.textContent = ''; el.micb.style.display = SR ? '' : 'none';
  try { const E = window.__extras18; if (E && n !== Z.partner) { /* a good chat is friendly: small boost */ E.prof && (E.prof.v = Math.min(100, (E.prof.v || 0) + 0.2)); } } catch { /* none */ }
  const c = chat; const g = await brain(p, '', true); if (chat !== c) return; await npcSays(g);
}
function end() { if (!chat) return; stopListen(); try { VOICE.stop(); } catch { /* none */ } chat = null; box.style.display = 'none'; try { window.__extras18 && 0; } catch { /* none */ } Z.toast('Conversation ended. Continue with your mission.', 'good'); }
const oi = Z.interact;
Z.interact = () => {
  if (chat) { return end(); }
  if (S.mode !== 'play' || Z.frozen || S.inCar || S.interior) return oi && oi();
  const n = nearestPerson(); if (!n) return oi && oi();
  const door = (Z.city.doors || []).find((d) => hyp(d.x - P.x, d.z - P.z) < 3.2); if (door && n !== Z.partner) return oi && oi();
  begin(n);
};
const prev = Z.update; let hT = 0;
Z.update = (dt) => { prev && prev(dt); if (S.mode !== 'play') { if (chat) end(); } else if (chat) { hT -= dt; if (hT <= 0) { hT = 6; holdNpc(); } if (S.inCar || S.interior || hyp(chat.n.x - P.x, chat.n.z - P.z) > 9 || chat.n.fall > 0) end(); } adapt(dt); };

/* ---------------- adaptive quality for slow phones ---------------- */
let acc = 0, frames = 0, level = 0, warm = 4;
function adapt(dt) {
  if (S.mode !== 'play') return; if (warm > 0) { warm -= dt; return; } acc += dt; frames++;
  if (acc < 4) return; const fps = frames / acc; acc = 0; frames = 0; // (dt here is game time; compare real fps through the timer below)
}
let last = performance.now(), ra = 0, rf = 0;
(function loop() { const now = performance.now(), d = (now - last) / 1000; last = now; if (S.mode === 'play' && !document.hidden && d < 1) { ra += d; rf++; if (ra > 5) { const fps = rf / ra; ra = 0; rf = 0; if (fps < 22 && window.__zuriQ && window.__zuriQ.level === 3) { window.__zuriQ.set(2, false); try { Z.toast('Ultra was too heavy, back to High.', 'warn'); } catch { /* none */ } } else if (fps < 22 && level < 3) { level++; degrade(level, fps); } } } requestAnimationFrame(loop); })();
// the player's own cars (the one you drive, the starter car, any car you own) are never hidden or simplified
const mine = (c) => !!c && (c === S.inCar || c === Z.starter || c.owned || c.mine);
function degrade(l, fps) {
  try {
    const R = Z.renderer; const sc = Z.scene;
    if (l === 1) { sc && sc.traverse((o) => { if (o.isDirectionalLight && o.castShadow) { o.castShadow = false; } }); if (R && R.shadowMap) R.shadowMap.enabled = false; Z.toast('Slow device: shadows turned off to keep it smooth.', 'warn'); }
    else if (l === 2) { if (R) { R.setPixelRatio(0.75); R.setSize(innerWidth, innerHeight, false); } Z.toast('Slow device: lower resolution for speed.', 'warn'); }
    else if (l === 3) { for (const c of [...(Z.parked ? Z.parked() : [])]) { if (c.m && !mine(c) && hyp(c.x - P.x, c.z - P.z) > 60) c.m.visible = false; } window.__zuriFar = 60; Z.toast('Slow device: far cars hidden.', 'warn'); }
  } catch { /* none */ }
}
setInterval(() => { if (level >= 3 && S.mode === 'play') for (const c of [...(Z.parked ? Z.parked() : []), ...(Z.traffic ? Z.traffic() : [])]) { if (c.m && !mine(c)) c.m.visible = hyp(c.x - P.x, c.z - P.z) < 70; } }, 1000);
window.__extras20 = { begin, end, userSays, offline, get chat() { return chat; }, get level() { return level; } };
})();
