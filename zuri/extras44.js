// ZURI CITY extras 44: a better phone.
// Home screen with big app icons (Contacts, Chat, Bank, Map, Camera, Gallery, Music, News), full-screen on small phones,
// a Map app with tap-to-GPS, a Gallery for photos from the camera, a News app that reports what you did,
// and contacts who message you first: invites, requests for help and small side missions.
(() => {
'use strict';
const T = THREE, { S, P, hyp, clamp } = Z;
const pick = (a) => a[Math.floor(Math.random() * a.length)], rnd = (a, b) => a + Math.random() * (b - a), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fm = (n) => '$' + Math.round(n).toLocaleString();
const load = (k, d) => { try { return JSON.parse(localStorage.getItem('zuri_' + k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem('zuri_' + k, JSON.stringify(v)); } catch { /* none */ } };
const esc = (s) => String(s).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
const CT = () => window.__contacts, doors = () => (Z.city && Z.city.doors) || [], AREAS = () => (Z.city && Z.city.areas) || [];
const me = () => (S.name === 'Lucia' ? 'Lucia' : 'Jason'), other = () => (me() === 'Lucia' ? 'Jason' : 'Lucia');
const areaOfDoor = (d) => AREAS().find((a) => a.id === d.area);
function areaAt(x, z) { let b = null, bd = 1e9; for (const d of doors()) { if (!d.area) continue; const q = hyp(d.x - x, d.z - z); if (q < bd) { bd = q; b = d; } } const a = b && areaOfDoor(b); return a ? a.name : 'the city'; }
const clockLabel = () => String(Math.floor(S.hour)).padStart(2, '0') + ':' + String(Math.floor((S.hour % 1) * 60)).padStart(2, '0');
let day = load('nday', 1); const dayLabel = () => 'Day ' + day + ', ' + clockLabel();

/* ================= CSS: home screen, small-screen layout ================= */
const css = document.createElement('style');
css.textContent = '#phone .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(74px,1fr));gap:12px 8px;margin:6px 0 12px}'
  + '#phone .app{position:relative;display:flex;flex-direction:column;align-items:center;gap:5px;background:none;border:0;color:#fff;font:700 12px Inter,system-ui,sans-serif;padding:2px;min-height:76px}'
  + '#phone .app .ic{width:56px;height:56px;border-radius:16px;display:grid;place-items:center;font-size:28px;box-shadow:0 3px 8px #0006}#phone .app:active .ic{transform:scale(.93)}'
  + '#phone .app i{position:absolute;top:-2px;right:calc(50% - 34px);min-width:20px;height:20px;padding:0 5px;border-radius:10px;background:#ff3b3b;color:#fff;font:800 12px system-ui;display:grid;place-items:center;font-style:normal}'
  + '#phone .nav2{align-items:center;gap:8px}#phone .nav2 b{flex:1;font:800 16px Inter,system-ui,sans-serif;text-align:center}#phone .nav2 button{min-height:36px}'
  + '#phone h4{margin:12px 0 4px;color:#ffd400;font:800 13px Inter,system-ui,sans-serif;letter-spacing:.04em;text-transform:uppercase}'
  + '@media (max-width:560px),(max-height:520px){#phone .body{width:100vw!important;height:100vh!important;height:100dvh!important;max-height:none!important;border-radius:0!important;border:0!important;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}'
  + '#phone .row{padding:12px!important}#phone .go{padding:10px 14px!important;font-size:14px!important;min-height:40px}#phone .x{padding:11px 36px!important;min-height:44px;margin:6px auto 8px!important}#phone .pg{padding:8px max(12px,env(safe-area-inset-left,0px))}#phone .tabs button{min-height:40px}#pmap{height:34vh!important}}'
  + '#galV{position:fixed;inset:0;z-index:90;background:#000e;display:none;flex-direction:column;align-items:center;justify-content:center;gap:10px;color:#fff;font:600 14px system-ui;padding:12px;padding-bottom:max(12px,env(safe-area-inset-bottom,0px))}#galV img{max-width:96vw;max-height:70vh;border-radius:10px;border:3px solid #fff}#galV button,#galV a{padding:11px 18px;border:0;border-radius:12px;background:#2a3246;color:#fff;font:700 15px system-ui;text-decoration:none}'
  + '#qBar{position:fixed;top:calc(8px + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);z-index:17;display:none;background:#12161fe6;border:2px solid #2f9a55;border-radius:14px;padding:8px 14px;color:#fff;font:700 14px system-ui;text-align:center;max-width:92vw}#qBar small{display:block;color:#9fd;font-weight:600}'
  + '#cbq{display:flex;flex-wrap:wrap;gap:8px;padding:8px 10px;background:#161c2b}#cbq button{flex:1 1 40%;padding:12px;border:0;border-radius:12px;background:#2a3246;color:#fff;font:700 15px system-ui}#cbq button.y{background:#ffd400;color:#111}';
document.head.appendChild(css);

/* ================= home screen ================= */
const MAIN = [['contacts', '\u{1F465}', 'Contacts', '#2f7bff'], ['chat', '\u{1F4AC}', 'Chat', '#2fb45a'], ['bank', '\u{1F3E6}', 'Bank', '#1aa37a'], ['map', '\u{1F5FA}', 'Map', '#e8863a'], ['@cam', '\u{1F4F7}', 'Camera', '#7a3fd0'], ['gallery', '\u{1F5BC}', 'Gallery', '#d9468a'], ['music', '\u{1F3B5}', 'Music', '#e0435a'], ['news', '\u{1F4F0}', 'News', '#4a5568']];
const MORE = [['jobs', '\u{1F4BC}', 'Jobs'], ['side', '\u{1F6A8}', 'Side jobs'], ['work', '\u{1F528}', 'Work'], ['taxi', '\u{1F695}', 'Taxi'], ['gps', '\u{1F4CD}', 'Places'], ['calls', '\u{1F4DE}', 'Calls'], ['myassets', '\u{1F697}', 'My stuff'], ['together', '\u2764\uFE0F', 'Partner'], ['life', '\u{1F3E0}', 'Life'], ['travel', '\u2708\uFE0F', 'Travel'], ['style', '\u{1F457}', 'Style'], ['me', '\u{1F4CA}', 'Stats'], ['awards', '\u{1F3C6}', 'Awards'], ['prof', '\u{1F464}', 'Profile'], ['story', '\u{1F4D6}', 'Story']];
const NAMES = {}; [...MAIN, ...MORE].forEach((a) => { NAMES[a[0]] = a[2]; });
const tabKeys = () => ['gps', 'calls', 'taxi', 'jobs', 'music', 'style', 'me', ...(Z.phoneTabs || []).map((t) => t.k)];
const unreadChat = () => ((CT() && CT().list) || []).reduce((s, c) => s + (c.unread || 0), 0);
const unreadNews = () => NEWS.filter((n) => n.nw).length;
const badge = (k) => { const n = k === 'chat' ? unreadChat() : k === 'news' ? unreadNews() : 0; return n ? '<i>' + (n > 9 ? '9+' : n) + '</i>' : ''; };
const tile = (k, ic, n, col) => '<button class="app" ' + (k[0] === '@' ? 'data-a="cam"' : 'data-t="' + k + '"') + '><span class="ic" style="background:' + (col || '#2a3246') + '">' + ic + '</span>' + n + badge(k) + '</button>';
Z.phoneHome = () => {
  const keys = tabKeys(), known = new Set([...MAIN, ...MORE].map((a) => a[0])), extra = (Z.phoneTabs || []).filter((t) => !known.has(t.k) && t.k !== 'home' && t.k !== 'duo').map((t) => [t.k, '\u2728', t.n]);
  return '<div class="row" style="margin-top:4px"><div><b>' + fm(S.money) + '</b><small>Wallet' + (window.__extras43 ? ' &middot; Savings ' + fm(window.__extras43.eco.bank) : '') + '</small></div><span style="text-align:right"><b>' + dayLabel() + '</b><small>' + (S.wanted ? '\u2605'.repeat(S.wanted) + ' wanted' : 'No police') + '</small></span></div>'
    + '<div class="grid">' + MAIN.map((a) => tile(a[0], a[1], a[2], a[3])).join('') + '</div><h4>More</h4><div class="grid">' + MORE.concat(extra).filter((a) => keys.includes(a[0])).map((a) => tile(a[0], a[1], a[2], '#2a3246')).join('') + '</div>'; };
Z.phoneNav = (tab) => (tab === 'home' ? '<div class="tabs nav2"><b>Home</b>' : '<div class="tabs nav2"><button data-t="home" class="on">\u2039 Home</button><b>' + esc(NAMES[tab] || ((Z.phoneTabs || []).find((t) => t.k === tab) || {}).n || '') + '</b>');
(Z.phoneTabs = Z.phoneTabs || []).push({ k: 'home', n: 'Home', render: () => Z.phoneHome(), on(a) { if (a === 'cam') { Z.closePhone(); if (S.interior) return Z.toast('Go outside to use the camera.', 'warn'), false; setTimeout(() => { try { window.__extras5.enterPhoto(); } catch { /* none */ } }, 80); return false; } return false; } });
const openApp = (k) => { Z.phoneStartTab = k; Z.togglePhone && Z.togglePhone(); };

/* ================= gallery: photos saved on the phone ================= */
let gallery = [], idb = null;
const idbOpen = () => new Promise((res) => { try { const r = indexedDB.open('zuri_gallery', 1); r.onupgradeneeded = () => r.result.createObjectStore('p', { keyPath: 'id' }); r.onsuccess = () => res(r.result); r.onerror = () => res(null); } catch { res(null); } });
const idbDo = (mode, fn) => new Promise((res) => { if (!idb) return res(null); try { const tx = idb.transaction('p', mode), st = tx.objectStore('p'), rq = fn(st); tx.oncomplete = () => res(rq && rq.result); tx.onerror = () => res(null); } catch { res(null); } });
(async () => { idb = await idbOpen(); const all = await idbDo('readonly', (s) => s.getAll()); if (all) gallery = all.sort((a, b) => b.id - a.id); })();
const shrink = (url, w) => new Promise((res) => { const im = new Image(); im.onload = () => { const k = Math.min(1, w / im.width), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', 0.82)); }; im.onerror = () => res(url); im.src = url; });
window.__gallerySave = async (url, filter) => {
  const rec = { id: Date.now(), url: await shrink(url, 960), th: await shrink(url, 200), place: areaAt(P.x, P.z), time: dayLabel(), filter: filter && filter !== 'None' ? filter : '' };
  gallery.unshift(rec); await idbDo('readwrite', (s) => s.put(rec)); while (gallery.length > 40) { const o = gallery.pop(); await idbDo('readwrite', (s) => s.delete(o.id)); }
  Z.toast('\u{1F5BC} Saved to Gallery (Phone > Gallery)', 'good'); news('Photo', null);
};
const gv = document.createElement('div'); gv.id = 'galV'; document.body.appendChild(gv); let gvId = null;
function showPhoto(id) { const r = gallery.find((g) => g.id === id); if (!r) return; gvId = id; gv.innerHTML = '<img src="' + r.url + '" alt="Photo"><div>' + esc(r.place) + ' &middot; ' + esc(r.time) + (r.filter ? ' &middot; ' + esc(r.filter) : '') + '</div><div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center"><a href="' + r.url + '" download="zuri-photo-' + r.id + '.jpg">Download</a><button id="gvd" style="background:#c92a2a">Delete</button><button id="gvx" style="background:#ffd400;color:#111">Close</button></div><small style="color:#9aa">On iPhone: press and hold the photo to save it.</small>'; gv.style.display = 'flex';
  gv.querySelector('#gvx').onclick = () => { gv.style.display = 'none'; }; gv.querySelector('#gvd').onclick = async () => { await idbDo('readwrite', (s) => s.delete(gvId)); gallery = gallery.filter((g) => g.id !== gvId); gv.style.display = 'none'; Z.drawPhone && Z.drawPhone(); }; }
(Z.phoneTabs).push({ k: 'gallery', n: 'Gallery', render() { return '<div class="row"><div><b>' + gallery.length + ' photo' + (gallery.length === 1 ? '' : 's') + '</b><small>Take pictures with the Camera app. They save here.</small></div><button class="go y" data-a="cam">Camera</button></div>'
    + (gallery.length ? '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px">' + gallery.map((g) => '<img data-a="view" data-n="' + g.id + '" src="' + g.th + '" alt="Photo" style="width:100%;aspect-ratio:1;object-fit:cover;border-radius:8px;cursor:pointer">').join('') + '</div>' : ''); },
  on(a, b) { if (a === 'view') { showPhoto(+b.dataset.n); return false; } if (a === 'cam') return Z.phoneTabs.find((t) => t.k === 'home').on('cam'); return false; } });

/* ================= news ================= */
let NEWS = load('news', []); const FT = load('ftbl', { pts: {}, gf: {}, ga: {}, pl: {}, last: null });
const TEAMS = ['Zuri United', 'Beach Rovers', 'Market Stars', 'Bank City', 'Hotel Town', 'Harbour FC'];
const lastNews = {};
function news(cat, h, b, key, cd) {
  if (!h) return; const k = key || h, now = Date.now(); if (lastNews[k] && now - lastNews[k] < (cd || 60000)) return; lastNews[k] = now;
  NEWS.unshift({ id: now, cat, h, b, t: dayLabel(), nw: 1 }); while (NEWS.length > 40) NEWS.pop(); save('news', NEWS); Z.toast('\u{1F4F0} ' + h, ''); }
(Z.phoneTabs).push({ k: 'news', n: 'News', render() {
  const tb = TEAMS.slice().sort((a, b) => (FT.pts[b] || 0) - (FT.pts[a] || 0) || ((FT.gf[b] || 0) - (FT.ga[b] || 0)) - ((FT.gf[a] || 0) - (FT.ga[a] || 0)));
  const next = TEAMS[1 + (day % 5)];
  let h = '<div class="row" style="flex-direction:column;align-items:stretch"><b>\u26BD Zuri League</b>' + (FT.last ? '<small>Last match: ' + esc(FT.last) + '</small>' : '') + '<small>Next: Zuri United vs ' + next + ' at 20:00</small>' + tb.slice(0, 4).map((t, i) => '<div style="display:flex;justify-content:space-between;font-size:13px;margin-top:3px"><span>' + (i + 1) + '. ' + t + '</span><b>' + (FT.pts[t] || 0) + ' pts</b></div>').join('') + '</div>';
  h += NEWS.length ? NEWS.map((n) => '<div class="row" style="flex-direction:column;align-items:stretch;' + (n.nw ? 'border-left:4px solid #ff3b3b' : '') + '"><div style="display:flex;justify-content:space-between"><small style="color:#ffd400">' + esc(n.cat).toUpperCase() + '</small><small>' + esc(n.t) + '</small></div><b>' + esc(n.h) + '</b><small style="color:#cfd6e2">' + esc(n.b || '') + '</small></div>').join('') : '<small style="color:#9aa">No news yet. What you do in Zuri City makes the headlines.</small>';
  setTimeout(() => { NEWS.forEach((n) => { n.nw = 0; }); save('news', NEWS); }, 1500); return h; }, on() { return false; } });
const stars = (n) => '\u2605'.repeat(Math.max(1, n));
// hooks: police chase, arrest, hospital, missions, purchases, weather, football
let chase = null, lastWanted = 0, hpPrev = 100, arrested = false;
const tbox = document.querySelector('#toasts');
if (tbox) new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) { const t = (n.textContent || '').trim(); let r;
  if ((r = t.match(/BUSTED! You paid a \$([\d,]+) fine/))) { arrested = true; news('Police', 'Suspect arrested in ' + areaAt(P.x, P.z), 'Police caught a suspect after a chase and issued a fine of $' + r[1] + '.', 'arr', 20000); }
  else if ((r = t.match(/You now own the (.+?)!/))) news('Business', 'New owner for the ' + r[1], 'Zuri Estates confirms the sale. The buyer wants to stay private.', 'own' + r[1], 5000);
  else if ((r = t.match(/You bought an? (.+?)! It is parked/))) news('Business', 'Zuri Motors sells a ' + r[1], 'A buyer drove away happy. Cars are getting expensive in Zuri City.', 'car' + r[1], 5000);
  else if (/Clean mission/.test(t)) news('City', 'Witnesses: "They left no trace"', 'Police are puzzled by how clean the last job was.', 'clean', 120000); } }).observe(tbox, { childList: true });
{ const c = window.__camp; if (c) { const md = c.missionDone; c.missionDone = function (m) { try { const who = m.w === 'J' ? 'a man' : m.w === 'L' ? 'a woman' : 'a man and a woman'; news('Crime', 'Incident: "' + m.t + '"', 'Police are investigating near ' + areaAt(P.x, P.z) + '. Witnesses saw ' + who + ' leave the scene. No suspects yet.', 'm' + m.id, 5000); } catch { /* none */ } return md && md.apply(this, arguments); }; } }
new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) { if (n.nodeType !== 1 || !n.classList || !n.classList.contains('mcard')) continue; const r = (n.textContent || '').match(/^\s*(.+?) DONE/i); if (r && !/RESULTS/.test(r[1])) news('Local', 'Helper praised: ' + r[1].toLowerCase(), 'Residents thank a local worker for helping out around ' + areaAt(P.x, P.z) + '.', 'job' + r[1], 30000); } } ).observe(document.body, { childList: true });
let nxtSeen = null, rainSeen = false;
function newsTick(dt) {
  const w = S.wanted || 0;
  if (w >= 2 && !chase) { chase = { area: areaAt(P.x, P.z), peak: w, t: Date.now() }; arrested = false; news('Police', 'Police chase in ' + chase.area, 'Officers are chasing a suspect. A ' + stars(w).length + '-star response. Drivers are asked to keep clear.', 'chase', 30000); }
  if (chase) { chase.peak = Math.max(chase.peak, w); if (w === 0 && S.mode === 'play') { news('Police', arrested ? 'Chase ends: suspect in custody' : 'Suspect escapes police chase', arrested ? 'The ' + chase.area + ' chase ended with an arrest.' : 'After a ' + stars(chase.peak).length + '-star chase in ' + chase.area + ', the suspect slipped away. Police promise to keep looking.', 'chase-end', 30000); chase = null; } }
  if (S.hp <= 0 && hpPrev > 0) news('Hospital', 'Gunfire victim taken to Zuri General', 'A person was rushed to hospital from ' + areaAt(P.x, P.z) + '. Doctors say they will recover.', 'down', 40000); hpPrev = S.hp;
  const W = window.__weather && window.__weather.W; if (W) { const nx = W.nxt; if (nx && nx !== nxtSeen && nx !== W.state) { nxtSeen = nx; if (nx === 'rain') news('Weather', 'Rain is coming to Zuri City', 'Forecasters expect rain within a minute or two. Drive slowly, roads get slippery.', 'rain', 90000); else if (nx === 'storm') news('Weather', 'Storm warning for Zuri City', 'A storm is coming. Strong rain, thunder and poor visibility are expected. Stay safe.', 'storm', 90000); } if (!nx) nxtSeen = null;
    if ((W.state === 'rain' || W.state === 'storm') && !rainSeen) { rainSeen = true; news('Weather', W.state === 'storm' ? 'Storm hits Zuri City' : 'It is raining in Zuri City', 'Roads are wet. Cars take longer to stop.', 'rain-now', 90000); } if (W.state === 'clear') rainSeen = false; }
}
let hrPrev = null;
function dayTick() {
  if (hrPrev == null) hrPrev = S.hour; if (hrPrev > 20 && S.hour < 4) { day++; save('nday', day); }
  if (hrPrev < 20 && S.hour >= 20) playMatch(); if (hrPrev < 17 && S.hour >= 17) news('Sport', 'Match day: Zuri United vs ' + TEAMS[1 + (day % 5)], 'Kick-off is at 8 pm. Fans are heading to the stadium.', 'pre' + day, 60000);
  if (hrPrev < 7.5 && S.hour >= 7.5) { const g = pick([['Traffic', 'Heavy traffic on the main roads', 'Taxi drivers say the morning rush is worse than last week.'], ['Market', 'Prices up at the Market', 'Traders blame fuel costs. Zobo and bread are a little dearer today.'], ['Health', 'Hospital asks drivers to slow down', 'Doctors say they treated several crash victims this week.'], ['City', 'Beach clean-up this weekend', 'Volunteers will meet at the beach. Bring gloves and a bag.']]); news(g[0], g[1], g[2], 'daily' + day, 60000); }
  hrPrev = S.hour; }
function playMatch() {
  const opp = TEAMS[1 + (day % 5)], g = () => pick([0, 0, 1, 1, 1, 2, 2, 3, 4]), a = g(), b = g(); const upd = (t, f, c) => { FT.gf[t] = (FT.gf[t] || 0) + f; FT.ga[t] = (FT.ga[t] || 0) + c; FT.pl[t] = (FT.pl[t] || 0) + 1; FT.pts[t] = (FT.pts[t] || 0) + (f > c ? 3 : f === c ? 1 : 0); };
  upd('Zuri United', a, b); upd(opp, b, a); const others = TEAMS.filter((t) => t !== 'Zuri United' && t !== opp), x = pick(others), y = pick(others.filter((t) => t !== x)); const ga = g(), gb = g(); upd(x, ga, gb); upd(y, gb, ga);
  FT.last = 'Zuri United ' + a + '-' + b + ' ' + opp; save('ftbl', FT); const sc = pick(['Obi', 'Tunde', 'Musa', 'Eze', 'Bako', 'Dele']);
  news('Sport', 'Full time: Zuri United ' + a + '-' + b + ' ' + opp, a > b ? 'Goals from ' + sc + ' sent the home fans wild. Zuri United climb the table.' : a === b ? 'A fair draw. Both sides had chances.' : opp + ' were too strong tonight. ' + sc + ' scored a late consolation.', 'match' + day, 60000); }

/* ================= map app ================= */
const MV = { cx: 0, cz: 40, k: 0.5 }; let lastWp = null;
{ const sw = Z.setWaypoint, cw = Z.clearWaypoint; Z.setWaypoint = function (x, z, l) { lastWp = { x, z, l }; return sw && sw.apply(this, arguments); }; Z.clearWaypoint = function () { lastWp = null; return cw && cw.apply(this, arguments); }; }
function paintMap() {
  const cv = document.querySelector('#pmap'); if (!cv || !Z.city) return; { const rc = cv.getBoundingClientRect(); if (rc.width > 20 && rc.height > 20 && (cv.width !== Math.round(rc.width) || cv.height !== Math.round(rc.height))) { cv.width = Math.round(rc.width); cv.height = Math.round(rc.height); } } const c = cv.getContext('2d'), W = cv.width, H = cv.height, sx = (x) => (x - MV.cx) * MV.k + W / 2, sz = (z) => (z - MV.cz) * MV.k + H / 2;
  c.fillStyle = '#16301f'; c.fillRect(0, 0, W, H); const B = Z.city.BOUNDS; c.fillStyle = '#243040'; c.fillRect(sx(B.x0), sz(B.z0), (B.x1 - B.x0) * MV.k, (B.z1 - B.z0) * MV.k);
  c.strokeStyle = '#586272'; c.lineWidth = Math.max(2, 9 * MV.k); Z.city.ROADS_X.forEach((x) => { c.beginPath(); c.moveTo(sx(x), sz(B.z0)); c.lineTo(sx(x), sz(B.z1)); c.stroke(); }); Z.city.ROADS_Z.forEach((z) => { c.beginPath(); c.moveTo(sx(B.x0), sz(z)); c.lineTo(sx(B.x1), sz(z)); c.stroke(); });
  for (const d of doors()) { if (!d.name) continue; const a = areaOfDoor(d); c.fillStyle = a ? a.col : '#aaa'; c.fillRect(sx(d.x) - 3, sz(d.z) - 3, 6, 6); }
  c.fillStyle = '#fff'; c.font = '700 11px system-ui'; c.textAlign = 'center'; for (const a of AREAS()) { const ds = doors().filter((d) => d.area === a.id && d.name); if (!ds.length) continue; const mx = ds.reduce((s, d) => s + d.x, 0) / ds.length, mz = ds.reduce((s, d) => s + d.z, 0) / ds.length; c.fillStyle = '#000a'; c.fillText(a.name, sx(mx) + 1, sz(mz) - 7); c.fillStyle = '#fff'; c.fillText(a.name, sx(mx), sz(mz) - 8); }
  const dot = (x, z, col, r, t) => { c.fillStyle = col; c.beginPath(); c.arc(sx(x), sz(z), r, 0, 6.3); c.fill(); c.strokeStyle = '#000'; c.lineWidth = 1.5; c.stroke(); if (t) { c.fillStyle = '#fff'; c.font = '700 10px system-ui'; c.fillText(t, sx(x), sz(z) - r - 3); } };
  const X43 = window.__extras43; if (X43) { for (const s of Object.values(X43.sites)) if (s) dot(s.x, s.z, '#ffd400', 5, s.n.split(' ')[1] || s.n); X43.live.forEach((car) => dot(car.x, car.z, '#4cc9f0', 5, 'My car')); for (const id of X43.eco.props) { const p = X43.PROPS.find((q) => q.id === id), dd = doors().find((d) => d.area === p.area && d.name); if (dd) dot(dd.x, dd.z, '#33dd77', 5, p.n); } }
  if (Q && Q.cur) dot(Q.cur.x, Q.cur.z, '#ff8f1f', 6, 'Mission'); if (lastWp) dot(lastWp.x, lastWp.z, '#ff3b3b', 6, 'GPS');
  c.save(); c.translate(sx(P.x), sz(P.z)); c.rotate(-P.yaw + Math.PI); c.fillStyle = '#2f7bff'; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -9); c.lineTo(7, 8); c.lineTo(0, 4); c.lineTo(-7, 8); c.closePath(); c.fill(); c.stroke(); c.restore();
  if (!cv.__b) { cv.__b = 1; let d0 = null; cv.onpointerdown = (e) => { d0 = { x: e.clientX, y: e.clientY, cx: MV.cx, cz: MV.cz, m: 0 }; cv.setPointerCapture(e.pointerId); }; cv.onpointermove = (e) => { if (!d0) return; const r = cv.getBoundingClientRect(), f = cv.width / r.width, dx = (e.clientX - d0.x) * f, dy = (e.clientY - d0.y) * f; if (Math.hypot(dx, dy) > 6) d0.m = 1; if (d0.m) { MV.cx = d0.cx - dx / MV.k; MV.cz = d0.cz - dy / MV.k; paintMap(); } };
    cv.onpointerup = (e) => { if (d0 && !d0.m) { const r = cv.getBoundingClientRect(), f = cv.width / r.width, x = ((e.clientX - r.left) * f - cv.width / 2) / MV.k + MV.cx, z = ((e.clientY - r.top) * f - cv.height / 2) / MV.k + MV.cz; Z.setWaypoint(x, z, 'Map pin'); Z.toast('GPS pin set: ' + areaAt(x, z), 'good'); paintMap(); } d0 = null; }; }
}
(Z.phoneTabs).push({ k: 'map', n: 'Map', render() { setTimeout(paintMap, 0); return '<canvas id="pmap" width="640" height="560" style="width:100%;height:min(60vh,560px);border-radius:12px;touch-action:none;background:#16301f;display:block"></canvas><div style="display:flex;gap:8px;margin:8px 0;flex-wrap:wrap"><button class="go y" data-a="me" style="flex:1">Centre on me</button><button class="go" data-a="zin" style="flex:1">+ Zoom</button><button class="go" data-a="zout" style="flex:1">\u2212 Zoom</button><button class="go r" data-a="clr" style="flex:1">Clear pin</button></div><small style="color:#9aa">Tap the map to set a GPS pin. Drag to move. Blue arrow is you, orange is a mission, yellow are shops, light blue is your car.</small>'; },
  on(a) { if (a === 'me') { MV.cx = P.x; MV.cz = P.z; return true; } if (a === 'zin') { MV.k = Math.min(2.4, MV.k * 1.4); return true; } if (a === 'zout') { MV.k = Math.max(0.25, MV.k / 1.4); return true; } if (a === 'clr') { Z.clearWaypoint(); return true; } return false; } });

/* ================= contacts and chat ================= */
const SEED = [{ name: 'Chidi', num: '0803 555 0101', female: false, persona: 'friend', fr: 40 }, { name: 'Ayo (cousin)', num: '0803 555 0142', female: false, persona: 'cousin', fr: 30 }, { name: 'Mom', num: '0803 555 0100', female: true, persona: 'mom', fr: 60 }];
const PERS = { friend: ['Oga, no wahala. I dey come.', 'You know how it is. We go see.', 'Ha ha! Na you sabi.'], cousin: ['Guy! You dey try. Make we link up soon.', 'Haha, true true. Zuri City is wild.', 'I hear you, my guy.'], mom: ['Eat well, my dear.', 'Be careful out there, okay? God will protect you.', 'Call me tonight. I miss you.'] };
function seedContacts() { const L = CT() && CT().list; if (!L || load('seeded', 0)) return; for (const s of SEED) if (!L.some((c) => c.name === s.name)) L.push({ ...s, log: [{ me: 0, t: s.persona === 'mom' ? 'Have you eaten today? Do not forget to eat.' : 'Oga, I have your number now. Message me anytime.', ts: Date.now() }], unread: 0 }); save('seeded', 1); CT().save(); }
window.__replyHook = (c, txt, vn, r) => {
  c.fr = clamp((c.fr || 10) + 1, 0, 100); const x = (txt || '').toLowerCase();
  if (c.offer && !c.offer.done && /(yes|ok|okay|sure|coming|i will come|on my way|send)/.test(x)) { setTimeout(() => resolveOffer(c, 0), 1800); return pick(['Great, thank you!', 'Perfect, see you there!', 'You are the best.']); }
  if (c.offer && !c.offer.done && /(no|sorry|cannot|can't|busy|broke)/.test(x)) { setTimeout(() => resolveOffer(c, 1), 1800); return 'Okay, no problem.'; }
  if (c.persona && PERS[c.persona]) return pick(PERS[c.persona]); return null; };
const lastOf = (c) => (c.log && c.log[c.log.length - 1]) || { t: '' };
function openChatFor(c) { const ct = CT(); if (!ct) return; c.unread = 0; ct.save(); Z.closePhone(); ct.open(c); setTimeout(() => chips(c), 30); }
function chips(c) {
  const box = CT().box; let q = box.querySelector('#cbq'); if (!q) { q = document.createElement('div'); q.id = 'cbq'; const row = box.querySelector('#cbi').parentNode; row.parentNode.insertBefore(q, row); }
  const o = c.offer && !c.offer.done ? c.offer : null; if (!o) { q.style.display = 'none'; return; } q.style.display = 'flex';
  q.innerHTML = o.opts.map((t, i) => '<button class="' + (i === 0 ? 'y' : '') + '" data-i="' + i + '">' + esc(t) + '</button>').join(''); q.querySelectorAll('button').forEach((b) => { b.onclick = () => resolveOffer(c, +b.dataset.i, true); });
}
function say(c, text) { c.log.push({ me: 0, t: text, ts: Date.now() }); CT().save(); }
function resolveOffer(c, i, fromChip) {
  const o = c.offer; if (!o || o.done) return; o.done = 1; const ct = CT(); if (fromChip) c.log.push({ me: 1, t: o.opts[i], ts: Date.now() });
  if (i === 1) { c.fr = clamp((c.fr || 10) - 3, 0, 100); c.offer = null; setTimeout(() => { say(c, pick(['Okay, maybe next time.', 'No wahala. I understand.', 'Alright. Talk later.'])); if (ct.cur === c) ct.paint(); }, 1200); }
  else if (o.type === 'loan') { if (S.money < o.amt) { Z.toast('You do not have ' + fm(o.amt) + '.', 'warn'); o.done = 0; chips(c); return; } S.money -= o.amt; Z.toast('You gave ' + fm(o.amt) + ' to ' + c.name, 'good'); c.fr = clamp((c.fr || 10) + 6, 0, 100); c.repay = { amt: Math.round(o.amt * 1.5), at: Date.now() + 200000 }; c.offer = null; setTimeout(() => { say(c, 'Thank you so much! I will pay you back, with something extra.'); if (ct.cur === c) ct.paint(); }, 1200); }
  else if (o.type === 'care') { c.offer = null; }
  else { c.offer = null; if (Q) { say(c, 'You already have a job going. Finish it first.'); } else startQuest(c, o); setTimeout(() => { say(c, Q && Q.c === c ? pick(['Thank you! I will be waiting.', 'You are a lifesaver.']) : 'Okay.'); if (ct.cur === c) ct.paint(); }, 1000); }
  ct.save(); if (ct.cur === c) { ct.paint(); chips(c); }
}
(Z.phoneTabs).push({ k: 'chat', n: 'Chat', render() { const L = ((CT() && CT().list) || []).slice().sort((a, b) => (lastOf(b).ts || 0) - (lastOf(a).ts || 0)); return L.length ? L.map((c) => { const i = CT().list.indexOf(c), l = lastOf(c); return '<div class="row" data-a="chat" data-n="' + i + '" style="cursor:pointer"><div style="min-width:0"><b>' + esc(c.name) + (c.offer && !c.offer.done ? ' \u2757' : '') + '</b><small style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:200px">' + esc((l.me ? 'You: ' : '') + (l.vn ? 'Voice note' : l.t || '')) + '</small></div>' + (c.unread ? '<i style="background:#ff3b3b;border-radius:10px;min-width:22px;height:22px;display:grid;place-items:center;font:800 12px system-ui;font-style:normal">' + c.unread + '</i>' : '') + '</div>'; }).join('') : '<small style="color:#9aa">No chats yet.</small>'; },
  on(a, b) { if (a === 'chat') { const c = CT().list[+b.dataset.n]; if (c) openChatFor(c); return false; } return false; } });
const hearts = (fr) => '\u2764'.repeat(Math.max(1, Math.round((fr || 10) / 25)));
const tabContacts = Z.phoneTabs.find((t) => t.k === 'contacts');
if (tabContacts) { tabContacts.render = () => { seedContacts(); const L = (CT() && CT().list) || []; return '<small style="color:#9aa">People you know. Friends message you first, invite you out, or ask for help.</small><br>' + L.map((c, i) => '<div class="row" style="flex-wrap:wrap"><div style="display:flex;gap:10px;align-items:center"><span style="width:42px;height:42px;border-radius:50%;background:' + (c.female ? '#d9468a' : '#2f7bff') + ';display:grid;place-items:center;font:800 18px system-ui">' + esc(c.name[0]) + '</span><div><b>' + esc(c.name) + (c.unread ? ' \u{1F534}' : '') + '</b><small>' + esc(c.num) + ' &middot; ' + hearts(c.fr) + '</small></div></div><span><button class="go y" data-a="chat" data-n="' + i + '">Message</button> <button class="go" data-a="call" data-n="' + i + '">Call</button> <button class="go" data-a="cgps" data-n="' + i + '">Home</button></span></div>').join(''); };
  tabContacts.on = (a, b) => { const c = CT().list[+b.dataset.n]; if (!c) return false; if (a === 'chat') { openChatFor(c); return false; }
    if (a === 'call') { Z.closePhone(); try { SFX.phoneRing && SFX.phoneRing(); } catch { /* none */ } const o = c.offer && !c.offer.done ? c.offer : null; setTimeout(() => Z.say(c.female ? 'npcf' : 'npcm', o ? o.call : pick(PERS[c.persona] || ['Hello! Nice to hear from you.', 'Hey you! I was about to call you.', 'Hi! How is Zuri City treating you?']), null, c.name + ' (phone)'), 900); c.fr = clamp((c.fr || 10) + 1, 0, 100); return false; }
    if (a === 'cgps') { if (!c.hx) { const d = pick(doors().filter((q) => q.name)); c.hx = d.x; c.hz = d.z + (d.face || 1) * 4; c.hn = d.name; } Z.setWaypoint(c.hx, c.hz, c.name + "'s place"); Z.toast('GPS set to ' + c.name + "'s place (" + c.hn + ')', 'good'); return false; } return false; }; }

/* ================= NPCs message you first ================= */
const FUN = ['beachbar', 'party', 'hotel', 'market', 'supermarket'];
function pickPlace(minD, maxD, fun) { const l = doors().filter((d) => d.name && (!fun || FUN.includes(d.id)) && hyp(d.x - P.x, d.z - P.z) > minD && hyp(d.x - P.x, d.z - P.z) < maxD); const d = pick(l.length ? l : doors().filter((q) => q.name)); return { x: d.x, z: d.z + (d.face || 1) * 4.5, name: d.name, area: (areaOfDoor(d) || {}).name || '' }; }
function makeOffer(c) {
  const pr = c.persona; if (pr === 'mom') return { type: 'care', msg: pick(['Have you eaten today? Do not forget to eat, my dear.', 'Please be careful in the city tonight. Call me when you can.', 'I made your favourite soup. Come and eat when you are free.']), opts: [] };
  const r = Math.random(), friendish = pr !== 'cousin';
  if (r < 0.3) return null; // plain chat
  if (r < 0.58 && friendish) { const p = pickPlace(80, 260, true); return { type: 'meetup', place: p, msg: pick(['Are you free? Come to ' + p.name + ' in ' + p.area + '. I will buy you a drink!', 'Hey! Let us hang out at ' + p.name + '. I am already here.']), opts: ['Yes, I am coming', 'Not today'], call: 'Come to ' + p.name + ', I am waiting for you!', title: 'Meet ' + c.name, limit: 300 }; }
  if (r < 0.74) { const p = pickPlace(70, 240, false); return { type: 'bag', place: p, msg: pick(['HELP! A thief just snatched my bag near ' + p.name + '! Please come!', 'Someone stole my bag at ' + p.name + ' and ran away. Can you catch him?']), opts: ['I am coming!', 'Sorry, cannot'], call: 'A thief took my bag near ' + p.name + '! Please help me!', title: "Catch the bag thief", limit: 260 }; }
  if (r < 0.88) { const a = pickPlace(60, 200, false), b = pickPlace(80, 260, false); return { type: 'deliver', place: a, dest: b, msg: 'Please help me deliver a parcel. Take it from ' + a.name + ' to ' + b.name + '. I will pay you well.', opts: ['I will do it', 'Not now'], call: 'I need a parcel taken from ' + a.name + ' to ' + b.name + '. Can you do it?', title: 'Parcel for ' + c.name, limit: 280 }; }
  const amt = pick([50, 100, 150, 200, 300]); return { type: 'loan', amt, msg: 'Abeg, can you lend me ' + fm(amt) + '? I will pay you back with extra. I am in a small mess.', opts: ['Send ' + fm(amt), 'Sorry, I am broke'], call: 'Please, I need ' + fm(amt) + '. I will pay you back!', title: 'Loan' };
}
function sendFirst(c) {
  let o = makeOffer(c); const txt = o ? o.msg : pick(c.persona === 'friend' ? ['Oga, how far? Wetin dey happen?', 'You dey hide from me? Come greet your guy.'] : ['Hey! I was just thinking about you. How is your day?', 'Hi stranger! Zuri City has been crazy today. You okay?', 'Good evening! Just checking on you.']);
  if (o) { o.at = Date.now(); o.exp = Date.now() + 360000; } c.offer = o && o.opts.length ? o : null; c.log.push({ me: 0, t: txt, ts: Date.now() }); c.unread = (c.unread || 0) + 1; CT().save();
  try { SFX.phoneRing ? SFX.phoneRing() : SFX.chime(); } catch { /* none */ } Z.toast('\u{1F4AC} ' + c.name + ': ' + txt.slice(0, 48) + (txt.length > 48 ? '...' : ''), 'good');
  const ct = CT(); if (ct.cur === c) { ct.paint(); chips(c); }
}
let msgT = 45, repayT = 0;
function messageTick(dt) {
  const L = (CT() && CT().list) || []; if (!L.length) return; msgT -= dt; if (msgT <= 0) { if (S.mode !== 'play' || Z.frozen || Q || window.__sideActive || (window.__extras19 && window.__extras19.run) || S.wanted) { msgT = 15; } else { const ok = L.filter((c) => !(c.offer && !c.offer.done)); if (ok.length) sendFirst(pick(ok)); msgT = rnd(110, 200); } }
  repayT -= dt; if (repayT <= 0) { repayT = 5; for (const c of L) { if (c.offer && !c.offer.done && c.offer.exp && Date.now() > c.offer.exp) { c.offer = null; say(c, pick(['Never mind, I sorted it out.', 'Too late, I found another way.'])); c.fr = clamp((c.fr || 10) - 1, 0, 100); } if (c.repay && Date.now() > c.repay.at && S.mode === 'play') { S.money += c.repay.amt; say(c, 'I sent you ' + fm(c.repay.amt) + '. Thank you for helping me!'); Z.toast('\u{1F4B0} ' + c.name + ' paid you back ' + fm(c.repay.amt), 'good'); c.repay = null; CT().save(); } } }
}

/* ================= side missions from messages ================= */
let Q = null; const qbar = document.createElement('div'); qbar.id = 'qBar'; document.body.appendChild(qbar);
const mkPerson = (x, z, o) => { const e = Z.person(Object.assign({ female: false, skin: pick([0x8d5a3a, 0x6b4128, 0xa8714a]), shirt: pick([0xd8342b, 0x2f9a55, 0xf2c14e, 0x2f6fd8]), hair: 0x15110f, pants: 0x2b2b35, scale: 1 }, o)); e.kind = 'static'; e.r = 0.45; e.place(x, z, rnd(0, 6.28)); e.sync(); return e; };
const dropNpc = (e) => { if (e) { try { Z.scene.remove(e.g); } catch { /* none */ } } };
function startQuest(c, o) {
  const p = o.place; let steps;
  if (o.type === 'meetup') steps = [{ k: 'go', x: p.x, z: p.z, r: 10, text: 'Go to ' + p.name }, { k: 'meet', x: p.x + 2, z: p.z + 1, r: 3.2, text: 'Meet ' + c.name }];
  else if (o.type === 'bag') steps = [{ k: 'go', x: p.x, z: p.z, r: 14, text: 'Go to ' + p.name }, { k: 'chase', x: p.x, z: p.z, text: 'Catch the thief!' }, { k: 'meet', x: p.x + 2, z: p.z + 1, r: 3.2, text: 'Return the bag to ' + c.name }];
  else steps = [{ k: 'meet', x: p.x + 2, z: p.z + 1, r: 3.2, text: 'Collect the parcel from ' + c.name + ' at ' + p.name, spawn: true }, { k: 'go', x: o.dest.x, z: o.dest.z, r: 8, text: 'Deliver the parcel to ' + o.dest.name }];
  Q = { c, o, type: o.type, title: o.title, steps, i: 0, t: o.limit || 260, npc: null, thief: null, reward: Math.round((o.type === 'meetup' ? rnd(120, 240) : o.type === 'bag' ? rnd(180, 320) : rnd(220, 360)) / 10) * 10, cur: steps[0], extra: 0, pay: 0, lock: false, start: { money: S.money } };
  window.__sideActive = true; Z.closePhone && Z.closePhone(); enterStep(); Z.toast('Mission started: ' + Q.title, 'good');
}
function enterStep() { const s = Q.steps[Q.i]; Q.cur = s; Z.setWaypoint(s.x, s.z, s.text);
  if (s.k === 'meet' && !Q.npc) Q.npc = mkPerson(s.x, s.z, { female: !!Q.c.female }), Q.npc.nm = Q.c.name;
  if (s.k === 'chase' && !Q.thief) { const t = mkPerson(s.x + 12, s.z + 4, { female: false, shirt: 0x141414 }); t.nm = 'Thief'; t.goal = null; t.gT = 0; Q.thief = t; Q.thief.px = t.x; Q.thief.pz = t.z; Q.thief.stuck = 0; Z.say('npcm', 'Hey, stop! Give me that!', null, Q.c.name); } }
function endQuest(ok, why) {
  const q = Q; Q = null; window.__sideActive = false; qbar.style.display = 'none'; Z.clearWaypoint(); dropNpc(q.npc); dropNpc(q.thief);
  if (ok) { S.money += q.reward + q.extra; q.c.fr = clamp((q.c.fr || 10) + 10, 0, 100); try { SFX.coins(); SFX.chime(); } catch { /* none */ } Z.toast(q.title + ' complete! +$' + (q.reward + q.extra), 'good');
    try { window.__camp.showResult(q.title.toUpperCase() + ' DONE', [['Money', '+$' + (S.money - q.start.money).toLocaleString(), 'up'], ['Friendship with ' + q.c.name.split(' ')[0], hearts(q.c.fr), 'up']]); setTimeout(() => { try { window.__camp.resultOff(); } catch { /* none */ } }, 6000); } catch { /* none */ }
    say(q.c, pick(['Thank you so much! You are a true friend.', 'I owe you one. Really.'])); news('Local', 'Good Samaritan: ' + q.title.toLowerCase(), 'A local helped a friend near ' + areaAt(P.x, P.z) + '. Neighbours say people like that keep Zuri City going.', 'q' + q.title, 30000); }
  else { q.c.fr = clamp((q.c.fr || 10) - 3, 0, 100); Z.toast(q.title + ' failed. ' + (why || ''), 'warn'); say(q.c, pick(['Where were you? Never mind.', 'I waited, but you did not come.'])); }
  CT().save(); if (CT().cur === q.c) CT().paint();
}
async function meetScene(q) {
  q.lock = true; Z.frozen = true; const c = q.c, nm = c.name.split(' ')[0], ask = window.__extras42 && window.__extras42.ask; const v = c.female ? 'npcf' : 'npcm', sp = async (who, t) => { try { await Promise.race([Z.say(who === 'me' ? (me() === 'Lucia' ? 'girl' : 'boy') : v, t, who === 'me' ? P.a : q.npc, who === 'me' ? me() : nm), sleep(8000)]); } catch { /* none */ } await sleep(200); };
  try {
    if (q.type === 'meetup') { await sp('npc', 'You came! I am so happy to see you.'); await sp('me', 'Of course. What is the plan?'); const k = ask ? await ask(nm + ' invites you for drinks', ['Pay for the drinks ($40)', 'Split the bill ($20)', 'Just talk']) : 2;
      if (k === 0 && S.money >= 40) { S.money -= 40; q.extra += 60; Z.toast('You paid $40 for drinks.', 'good'); await sp('npc', 'Ah, you are generous! Next time I pay. Here is a little something.'); } else if (k === 1 && S.money >= 20) { S.money -= 20; q.extra += 10; await sp('npc', 'Fair enough. Thanks for coming.'); } else await sp('npc', 'Okay, just talking is fine. It is good to see a friendly face.'); await sp('npc', pick(['By the way, I heard the police are watching the Market. Be careful.', 'I heard a rich man is selling a car cheap at Zuri Motors.', 'Rain is coming soon. Keep an umbrella close.'])); }
    else if (q.type === 'bag') { await sp('npc', 'You got my bag! Thank you, thank you!'); await sp('me', 'Count your things. Everything there?'); await sp('npc', 'Everything! Please, take this for your trouble.'); }
    else { await sp('npc', 'Thank you for the parcel. Please greet ' + nm + ' for me.'); }
  } finally { Z.frozen = false; }
  next();
}
function next() { Q.i++; if (Q.i >= Q.steps.length) return endQuest(true); enterStep(); }
function questTick(dt) {
  if (!Q) { qbar.style.display = 'none'; return; } if (S.mode !== 'play') return; if (S.interior) { qbar.style.display = 'none'; return; }
  const s = Q.steps[Q.i]; Q.t -= dt; const d = hyp(P.x - s.x, P.z - s.z); if (!Z.isWaypoint || !Z.isWaypoint()) Z.setWaypoint(s.x, s.z, s.text);
  if (!Q.lock) {
    if (s.k === 'go' && d < s.r) { if (Q.type === 'deliver') { Z.toast('Parcel delivered!', 'good'); } next(); }
    else if (s.k === 'meet' && Q.npc && d < s.r) { if (Q.type === 'deliver' && s.spawn) { Z.toast('Got the parcel.', 'good'); dropNpc(Q.npc); Q.npc = null; next(); } else meetScene(Q); }
    else if (s.k === 'chase' && Q.thief) { moveThief(Q.thief, dt); s.x = Q.thief.x; s.z = Q.thief.z; if (hyp(P.x - Q.thief.x, P.z - Q.thief.z) < 2.3) { Z.toast('You caught the thief and got the bag!', 'good'); dropNpc(Q.thief); Q.thief = null; next(); } }
  }
  if (Q && Q.t <= 0) return endQuest(false, 'Time ran out.');
  if (Q) { qbar.innerHTML = '<b>' + esc(Q.title) + '</b> &middot; ' + fm(Q.reward) + '<small>' + esc(s.text) + ' &middot; ' + Math.ceil(Q.t) + ' s' + (s.k !== 'chase' ? ' &middot; ' + Math.round(d) + ' m' : '') + '</small>'; qbar.style.display = 'block'; qbar.style.borderColor = Q.t < 25 ? '#ff3b3b' : '#2f9a55'; }
}
function moveThief(e, dt) {
  const dx = P.x - e.x, dz = P.z - e.z, dp = hyp(dx, dz); e.gT -= dt; if (!e.goal || e.gT <= 0 || hyp(e.goal.x - e.x, e.goal.z - e.z) < 6) { const d = pick(doors().filter((q) => q.name && hyp(q.x - e.x, q.z - e.z) > 40 && hyp(q.x - e.x, q.z - e.z) < 160)) || doors()[0]; e.goal = { x: d.x, z: d.z + 4 }; e.gT = 6; }
  let vx = e.goal.x - e.x, vz = e.goal.z - e.z; const vl = hyp(vx, vz) || 1; vx /= vl; vz /= vl; if (dp < 24) { vx = vx * 0.5 - (dx / (dp || 1)); vz = vz * 0.5 - (dz / (dp || 1)); const l2 = hyp(vx, vz) || 1; vx /= l2; vz /= l2; }
  const sp = 4.8; e.yaw += Z.angDiff(e.yaw, Math.atan2(vx, vz)) * Math.min(1, dt * 8); try { Z.slide(e, vx * sp * dt, vz * sp * dt, e.r); } catch { e.x += vx * sp * dt; e.z += vz * sp * dt; }
  if (hyp(e.x - e.px, e.z - e.pz) < 0.4) { e.stuck += dt; if (e.stuck > 1.2) { e.stuck = 0; e.gT = 0; e.goal = null; e.x += rnd(-3, 3); e.z += rnd(-3, 3); } } else e.stuck = 0; e.px = e.x; e.pz = e.z; e.sync(); e.walkAnim(sp, dt); e.g.visible = true;
}

/* ================= per frame ================= */
let seeded = false; const prevU = Z.update; let t0 = 0, nT = 0;
Z.update = (dt) => {
  prevU && prevU(dt);
  try {
    if (S.mode !== 'play') return; t0 += dt; if (t0 > 2 && !seeded) { seeded = true; seedContacts(); }
    nT -= dt; if (nT <= 0) { nT = 0.5; newsTick(0.5); dayTick(); } messageTick(dt); questTick(dt);
  } catch (e) { window.__e44 = String(e && e.stack || e); }
};
window.__extras44 = { news, NEWS: () => NEWS, FT, gallery: () => gallery, startQuest, sendFirst, makeOffer, resolveOffer, endQuest, get Q() { return Q; }, openApp, playMatch, areaAt, MV, paintMap, showPhoto };
})();
