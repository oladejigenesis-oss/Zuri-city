// ZURI CITY extras: health + WASTED, police gunfire, area-name popups, car radio, rain.
(() => {
'use strict';
const T = THREE, $ = (s) => document.querySelector(s), { S, P, cam, hyp, clamp, pick } = Z;
const css = document.createElement('style');
css.textContent = `
#vitals{position:fixed;top:calc(112px + env(safe-area-inset-top,0px));right:max(16px,env(safe-area-inset-right,0px));width:150px;z-index:11;pointer-events:none}
#vitals b{display:block;height:9px;border-radius:5px;background:#0008;overflow:hidden;border:1px solid #fff3}#vitals i{display:block;height:100%;width:100%;background:linear-gradient(#ff5a5a,#c21f1f);transition:width .25s}
#hurt{position:fixed;inset:0;z-index:14;pointer-events:none;background:radial-gradient(ellipse,#f000 45%,#e00a);opacity:0;transition:opacity .35s}
#areaPop{position:fixed;right:max(24px,env(safe-area-inset-right,0px));bottom:calc(120px + env(safe-area-inset-bottom,0px));z-index:12;pointer-events:none;font:800 clamp(26px,5vw,52px)/1 'Space Grotesk',Inter,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#fff;text-shadow:0 2px 14px #000c,0 0 2px #000;opacity:0;transform:translateX(30px);transition:opacity .6s,transform .6s}
#areaPop.on{opacity:1;transform:none}#areaPop small{display:block;font:600 14px Inter,sans-serif;letter-spacing:.25em;color:#ffd400;margin-bottom:6px}
#radio{position:fixed;left:50%;top:calc(70px + env(safe-area-inset-top,0px));transform:translate(-50%,-8px);z-index:12;padding:8px 18px;border-radius:30px;background:#000a;color:#fff;font:600 14px Inter,sans-serif;border:1px solid #ffd40088;opacity:0;transition:.4s;cursor:pointer}
#radio.on{opacity:1;transform:translate(-50%,0)}#radio b{color:#ffd400}
#wasted{position:fixed;inset:0;z-index:70;display:grid;place-items:center;background:radial-gradient(ellipse,#0000 20%,#000b);backdrop-filter:grayscale(1) brightness(.7);font:900 clamp(60px,16vw,190px)/1 'Space Grotesk',Inter,sans-serif;color:#d11;letter-spacing:.08em;text-shadow:0 0 40px #000}
`; document.head.appendChild(css);
const mk = (id, html, parent = document.body) => { const d = document.createElement('div'); d.id = id; d.innerHTML = html || ''; parent.appendChild(d); return d; };
const vit = mk('vitals', '<b><i id="hpFill"></i></b>'), hurtEl = mk('hurt'), pop = mk('areaPop'), radioEl = mk('radio'), wastedEl = mk('wasted', 'WASTED'); wastedEl.hidden = true; vit.style.display = 'none';
S.hp = 100; let lastHit = -99, shotCd = 0, lastArea = '', popT = 0;

/* ------------------------------------------------ health */
Z.onHurt = (n) => { if (S.mode !== 'play' || S.interior) return; S.hp = Math.max(0, S.hp - n); lastHit = S.time || 0; hurtEl.style.opacity = clamp(n / 20, 0.25, 0.9); setTimeout(() => { hurtEl.style.opacity = 0; }, 160); };
async function wasted() {
  S.mode = 'fail'; Z.frozen = true; VOICE.stop(); wastedEl.hidden = false; SFX.crash(); setTimeout(() => VOICE.speak('narrator', 'Wasted.'), 200);
  await new Promise((r) => setTimeout(r, 3200)); const f = $('#fade'); f.classList.add('on'); await new Promise((r) => setTimeout(r, 700));
  if (S.inCar) Z.exitCar(); const bill = Z.hospitalBill ? Z.hospitalBill() : 100; S.money = Math.max(0, S.money - bill); S.wanted = 0; S.hp = 100; Z.setCops && Z.setCops([]); const h = Z.city.doors.find((d) => d.id === 'hospital'); Z.teleport(h.x, h.z + 3, Math.PI); wastedEl.hidden = true; S.mode = 'play'; Z.frozen = false;
  await new Promise((r) => setTimeout(r, 300)); f.classList.remove('on'); Z.toast('You woke up at Zuri General Hospital. Bill: $' + bill.toLocaleString() + '.', 'warn'); Z.say('nurse', 'Easy, easy. You are lucky. Please be careful out there.', null, 'Nurse');
}

/* ------------------------------------------------ car radio: your own songs, plus a few original beats */
const music = { files: [], i: 0, audio: new Audio(), db: null }; Z.music = music; music.audio.preload = 'auto'; music.audio.volume = 0.85;
const AUD = /\.(mp3|m4a|aac|wav|ogg|oga|opus|flac|webm|weba)$/i;
const idb = () => new Promise((res) => { try { const r = indexedDB.open('zuri-music', 1); r.onupgradeneeded = () => r.result.createObjectStore('songs', { autoIncrement: true }); r.onsuccess = () => res(r.result); r.onerror = () => res(null); } catch { res(null); } });
music.add = async (list) => { let n = 0; for (const f of list) { if (!(f.type.startsWith('audio') || AUD.test(f.name))) continue; music.files.push({ name: f.name.replace(/\.[^.]+$/, ''), url: URL.createObjectURL(f), blob: f }); n++; if (music.db) { try { music.db.transaction('songs', 'readwrite').objectStore('songs').add({ name: f.name, blob: f }); } catch { /* storage full */ } } } if (n) Z.toast(n + ' song' + (n > 1 ? 's' : '') + ' added to My Music', 'good'); else Z.toast('Those files are not songs. Pick mp3, m4a, wav or ogg.', 'warn'); return n; };
music.remove = (i) => { const f = music.files[i]; if (!f) return; URL.revokeObjectURL(f.url); music.files.splice(i, 1); if (music.db) { const st = music.db.transaction('songs', 'readwrite').objectStore('songs'); const q = st.openCursor(); q.onsuccess = () => { const c = q.result; if (c) { if (c.value.name === f.blob.name && c.value.blob.size === f.blob.size) c.delete(); else c.continue(); } }; } };
idb().then((db) => { music.db = db; if (!db) return; const q = db.transaction('songs').objectStore('songs').getAll(); q.onsuccess = () => { q.result.forEach((r) => music.files.push({ name: r.name.replace(/\.[^.]+$/, ''), url: URL.createObjectURL(r.blob), blob: r.blob })); }; });
const picker = document.createElement('input'); picker.type = 'file'; picker.accept = 'audio/*,.mp3,.m4a,.wav,.ogg,.flac'; picker.multiple = true; picker.style.display = 'none'; document.body.appendChild(picker); picker.onchange = () => { music.add([...picker.files]); picker.value = ''; };
Z.pickSongs = () => picker.click();
music.play = (i) => { if (!music.files.length) return; music.i = (i + music.files.length) % music.files.length; music.audio.src = music.files[music.i].url; music.audio.play().catch(() => {}); radioEl.innerHTML = `\u266A <b>${music.files[music.i].name.slice(0, 40)}</b> &middot; My Music`; radioEl.classList.add('on'); banner = 3.6; };
music.audio.onended = () => { if (S.inCar && STATIONS[st].music) music.play(music.i + 1); };
music.pause = () => { try { music.audio.pause(); } catch { /* none */ } };
const STATIONS = [{ n: 'My Music', g: '', music: true }, { n: 'Zuri FM 104', g: 'Afrobeat (original beat)', bpm: 104 }, { n: 'Island Wave 98', g: 'Highlife (original beat)', bpm: 96 }, { n: 'Lagos Night 112', g: 'Amapiano (original beat)', bpm: 112 }, { n: 'Radio Off', g: '', bpm: 0 }];
let st = 4, stopBeat = null, banner = 0;
function tune(k) {
  if (stopBeat) { stopBeat(); stopBeat = null; } music.pause(); st = k; let s = STATIONS[st];
  if (s.music && !music.files.length) { radioEl.innerHTML = '\u266A No songs yet. Open the phone, tap Music, then Add songs.'; radioEl.classList.add('on'); banner = 4; st = 4; return; }
  if (s.music) { music.play(music.i); return; }
  if (s.bpm) { try { stopBeat = SFX.beat(s.bpm); } catch { /* no audio */ } } radioEl.innerHTML = s.bpm ? `\u266A <b>${s.n}</b> &middot; ${s.g}` : '\u266A Radio off'; radioEl.classList.add('on'); banner = 3.2;
}
radioEl.onclick = () => tune((st + 1) % STATIONS.length);
addEventListener('keydown', (e) => { if (!S.inCar || S.mode !== 'play' || e.target.tagName === 'INPUT') return; if (e.key === 'n' || e.key === 'N') tune((st + 1) % STATIONS.length); else if (e.key === '.' && STATIONS[st].music) music.play(music.i + 1); else if (e.key === ',' && STATIONS[st].music) music.play(music.i - 1); });
let wasCar = false;

/* ------------------------------------------------ rain */
const N = window.ZURI_LITE ? 600 : 1400, pos = new Float32Array(N * 6), drops = []; for (let i = 0; i < N; i++) drops.push([Math.random() * 60 - 30, Math.random() * 22, Math.random() * 60 - 30]);
const rg = new T.BufferGeometry(); rg.setAttribute('position', new T.BufferAttribute(pos, 3)); const rm = new T.LineBasicMaterial({ color: 0xb8cfff, transparent: true, opacity: 0, depthWrite: false, fog: false });
const rain = new T.LineSegments(rg, rm); rain.frustumCulled = false; rain.renderOrder = 5; let rainK = 0, hiss = false, rainAdded = false;
const rainTarget = () => { if (window.__weather) return window.__weather.rainTarget(); const t = (S.time || 0) / 170; return clamp((Math.sin(t) + Math.sin(t * 2.3 + 1)) * 0.9 - 0.2, 0, 1); };
function updateRain(dt) {
  if (!rainAdded && Z.scene) { Z.scene.add(rain); rainAdded = true; }
  const tgt = S.interior ? 0 : rainTarget(); rainK += (tgt - rainK) * Math.min(1, dt * 0.4); rain.visible = rainK > 0.04; rm.opacity = rainK * 0.45;
  if (rainK > 0.12 && !hiss) { hiss = true; SFX.ambience.start(0.1); } else if (rainK < 0.06 && hiss) { hiss = false; SFX.ambience.stop(); }
  if (!rain.visible) return; const cx = Z.camera.position.x, cy = Z.camera.position.y, cz = Z.camera.position.z, n = Math.floor(N * rainK);
  for (let i = 0; i < N; i++) { const d = drops[i]; d[1] -= 38 * dt; if (d[1] < -2) { d[1] = 20 + Math.random() * 4; d[0] = Math.random() * 60 - 30; d[2] = Math.random() * 60 - 30; } const x = cx + d[0], y = d[1] + cy - 8, z = cz + d[2], k = i < n ? 1 : 0; pos.set([x, y, z, x - 0.05 * k, y + 0.9 * k, z], i * 6); }
  rg.attributes.position.needsUpdate = true;
}

/* ------------------------------------------------ per frame */
const prev = Z.update;
Z.update = (dt) => {
  prev && prev(dt); if (S.mode === 'start' || S.mode === 'tut') return; vit.style.display = S.interior ? 'none' : 'block'; updateRain(dt);
  $('#hpFill').style.width = S.hp + '%';
  if (S.mode === 'play') {
    if ((S.time || 0) - lastHit > 8 && S.hp < 100) S.hp = Math.min(100, S.hp + 5 * dt);
    if (S.hp <= 0) wasted();
    // police on foot shoot at you once the heat is 2 stars or more
    if (S.wanted >= 2 && !S.interior) { shotCd -= dt; const cops = Z.getCops ? Z.getCops() : []; if (shotCd <= 0) for (const c of cops) { const d = hyp(c.x - P.x, c.z - P.z); if (d < 26 && d > 2) { shotCd = 1.3 + Math.random() * 1.2; SFX.shot(); Z.onHurt(S.inCar ? 3 : 5 + Math.random() * 3); break; } } }
  }
  if (S.inCar && !wasCar) { wasCar = true; if (music.files.length) tune(0); else { st = 4; Z.toast('Add your own songs: Phone > Music', 'good'); } } else if (!S.inCar && wasCar) { wasCar = false; if (stopBeat) { stopBeat(); stopBeat = null; } music.pause(); radioEl.classList.remove('on'); }
  if (banner > 0) { banner -= dt; if (banner <= 0 && S.inCar) radioEl.classList.remove('on'); }
  // area name popup, GTA style
  const a = $('#area').textContent; if (a && a !== lastArea && !S.interior) { lastArea = a; pop.innerHTML = '<small>NOW ENTERING</small>' + a; pop.classList.add('on'); popT = 3.4; }
  if (popT > 0) { popT -= dt; if (popT <= 0) pop.classList.remove('on'); }
};
Z.rainLevel = () => rainK;
window.__extras = { wasted, tune, rainTarget, music };
})();
