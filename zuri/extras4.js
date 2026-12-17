// ZURI CITY extras 4: play any real song from YouTube in the car, outfit shop, rest until morning.
(() => {
'use strict';
const $ = (s) => document.querySelector(s), { S, clamp } = Z;
/* ------------------------------------------------ YouTube songs */
const css = document.createElement('style');
css.textContent = `#ytBox{position:fixed;right:max(10px,env(safe-area-inset-right,0px));bottom:calc(60px + env(safe-area-inset-bottom,0px));width:210px;z-index:13;border-radius:10px;overflow:hidden;background:#000;border:1px solid #fff3;box-shadow:0 6px 24px #000a}
#ytBox iframe{display:block;width:100%;aspect-ratio:16/9;border:0}#ytBox button{position:absolute;top:2px;right:2px;width:22px;height:22px;border-radius:50%;border:0;background:#000b;color:#fff;cursor:pointer;font-size:12px}`;
document.head.appendChild(css);
const box = document.createElement('div'); box.id = 'ytBox'; box.hidden = true; document.body.appendChild(box); let frame = null, inCarPlay = false;
const ytId = (t) => { const m = String(t).match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/))([\w-]{11})/i); return m ? m[1] : null; };
let ytBlocked = false; document.addEventListener('securitypolicyviolation', (e) => { if (/youtube|piped|invidious|yewtu|nadeko/i.test(e.blockedURI || '')) ytBlocked = true; });
const timed = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
const HOSTS = ['https://pipedapi.kavin.rocks/search?filter=videos&q=', 'https://pipedapi.adminforge.de/search?filter=videos&q=', 'https://api.piped.private.coffee/search?filter=videos&q=', 'https://inv.nadeko.net/api/v1/search?type=video&q=', 'https://yewtu.be/api/v1/search?type=video&q='];
async function searchList(q) {
  return Promise.any(HOSTS.map(async (h) => { const j = await timed(fetch(h + encodeURIComponent(q)).then((r) => r.json()), 6000); const out = [];
    for (const v of (j.items || j)) { const id = v.videoId || (v.url && (String(v.url).match(/v=([\w-]{11})/) || [])[1]); const len = v.duration || v.lengthSeconds || 0; if (id && !v.isShort && len > 45 && len < 900) out.push({ id, title: String(v.title || 'Song'), by: String(v.uploaderName || v.author || '').replace(/ - Topic$/, ''), len }); if (out.length >= 12) break; }
    if (!out.length) throw new Error('none'); return out; }));
}
const search = async (q) => (await searchList(q + ' official audio'))[0];
const YT = Z.yt = { q: '', list: [], busy: false, err: '', playing: '' };
Z.ytLoad = async (q) => { if (ytBlocked) Z.ytBlocked = true; YT.q = q; YT.busy = true; YT.err = ''; Z.drawPhone && Z.drawPhone(); try { YT.list = await searchList(q); } catch { YT.list = []; YT.err = 'Could not reach YouTube search from here.'; Z.ytBlocked = true; } YT.busy = false; Z.drawPhone && Z.drawPhone(); };
Z.ytPlay = (i) => { const r = YT.list[i]; if (!r) return; YT.playing = r.id; embed(r.id, r.title + (r.by ? ' - ' + r.by : '')); Z.drawPhone && Z.drawPhone(); };
function embed(id, title) {
  box.innerHTML = ''; frame = document.createElement('iframe'); frame.allow = 'autoplay; encrypted-media; picture-in-picture'; frame.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&playsinline=1&rel=0&enablejsapi=1&loop=1&playlist=${encodeURIComponent(id)}`; frame.title = title || 'Song';
  const x = document.createElement('button'); x.textContent = '✕'; x.onclick = () => { box.hidden = true; box.innerHTML = ''; frame = null; }; box.append(frame, x); box.hidden = false; inCarPlay = true; if (Z.music) Z.music.pause();
  Z.toast('♪ ' + (title || 'Playing song').slice(0, 60), 'good'); ytPaused = false;
  setTimeout(() => { if (!ytBlocked) return; box.hidden = true; box.innerHTML = ''; frame = null; Z.ytBlocked = true; Z.toast('This page cannot play YouTube inside the game. Opening the song in YouTube...', 'warn'); try { window.open('https://www.youtube.com/watch?v=' + encodeURIComponent(id), '_blank', 'noopener'); } catch { /* use the Open button */ } Z.drawPhone && Z.drawPhone(); }, 900);
}
Z.playYouTube = async (text) => {
  const q = String(text || '').trim(); if (!q) return Z.toast('Type a song or artist, or paste a YouTube link.', 'warn'); const id = ytId(q); if (id) return embed(id, 'YouTube song');
  Z.toast('Searching for ' + q + '...', 'good'); try { const r = await search(q); embed(r.id, r.title); } catch { Z.toast('Could not search right now. Paste a YouTube link instead.', 'warn'); }
};
const cmd = (fn) => { if (fn === 'pauseVideo') ytPaused = true; else if (fn === 'playVideo') ytPaused = false; try { frame && frame.contentWindow.postMessage(JSON.stringify({ event: 'command', func: fn, args: '' }), '*'); } catch { /* none */ } };
let wasCar = false, ytPaused = false;
Z.ytOn = () => !!frame && !box.hidden && !ytPaused;

/* ------------------------------------------------ outfit shop */
const COLS = { top: [0xc9486b, 0x2f6fd8, 0xf2c14e, 0x2f9a55, 0xffffff, 0x111111, 0xd8342b, 0x7a3fd0], pants: [0x20242c, 0x2b3a5c, 0x6b4a2b, 0xdddddd, 0x1f5f3a, 0x8a1f1f, 0x111111, 0x3a6fe0], hair: [0x15110f, 0x3a2414, 0x7a4a20, 0xcfcfcf, 0xb3262e, 0x2f6fd8, 0xffd400, 0xff2fa8] };
Z.COLS = COLS; let outfit = {}; try { outfit = JSON.parse(localStorage.getItem('zuri_outfit') || '{}'); } catch { /* none */ }
let appliedTo = null; const applyOutfit = () => { const u = Z.pa && Z.pa.u; if (!u) return; if (outfit.top != null) u.tintTop(outfit.top); if (outfit.pants != null) u.tintBottom(outfit.pants); if (outfit.hair != null) u.setHair(outfit.hair, false); appliedTo = Z.pa; };
Z.buyStyle = (k, c) => { if (S.money < 25) return Z.toast('A new look costs $25.', 'warn'); S.money -= 25; outfit[k] = c; try { localStorage.setItem('zuri_outfit', JSON.stringify(outfit)); } catch { /* none */ } applyOutfit(); SFX.coins(); Z.toast('Looking good!', 'good'); };

/* ------------------------------------------------ rest */
Z.rest = async () => {
  if (S.wanted > 0 || S.inCar || S.interior || S.mode !== 'play') return Z.toast('You cannot rest right now.', 'warn'); const f = $('#fade'); Z.frozen = true; f.classList.add('on'); await new Promise((r) => setTimeout(r, 900));
  S.hour = 7; S.hp = 100; f.classList.remove('on'); Z.frozen = false; Z.toast('You slept well. Good morning, Zuri City!', 'good'); Z.say('mom', 'Good morning, my dear. Come and eat before you go out.', null, 'Mom');
};

const prev = Z.update;
Z.update = (dt) => {
  prev && prev(dt); if (S.mode !== 'play') return; if (Z.pa && appliedTo !== Z.pa) applyOutfit();
  if (S.inCar && !wasCar) { wasCar = true; if (frame && inCarPlay) cmd('playVideo'); } else if (!S.inCar && wasCar) { wasCar = false; if (frame) cmd('pauseVideo'); }
};
window.__extras4 = { search, embed, ytId, outfit: () => outfit };
})();
