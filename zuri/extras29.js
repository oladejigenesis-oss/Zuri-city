// ZURI CITY extras 29: everyone speaks plain English, the pause and settings menu, saving and continuing, no turn-by-turn text.
(() => {
'use strict';
const { S, P } = Z;
/* ---------- plain English (no Pidgin) ---------- */
const MAP = [[/abeg,?\s*wetin you dey find\??/gi, 'What are you looking for?'], [/wetin/gi, 'what'], [/god abeg/gi, 'God help me'], [/\babeg\b,?/gi, 'please'], [/\boga\b/gi, 'sir'], [/i dey wait for you/gi, 'I am waiting for you'], [/we dey push/gi, 'we keep pushing'], [/you dey look us\??/gi, 'Are you looking at us?'], [/\bdey\b/gi, 'is'], [/no waste time/gi, 'do not waste time'], [/now now/gi, 'right now'], [/\bhow far\b/gi, 'how are you'], [/\bwahala\b/gi, 'trouble'], [/\bchop\b/gi, 'eat'], [/i get something/gi, 'I have something'], [/,?\s*abi\?/gi, ', right?'], [/\bomo\b/gi, 'wow'], [/\bchai\b/gi, 'oh no'], [/\bewo\b/gi, 'oh no'], [/\bsha\b/gi, 'anyway'], [/\bwey\b/gi, 'that'], [/\bsef\b/gi, 'even'], [/\bjare\b|\bkuku\b/gi, ''], [/\bshey\b/gi, 'do'], [/\bsay you fine\b/gi, 'that you are so great'], [/\bthink say\b/gi, 'think that'], [/\buna\b/gi, 'you all']];
const clean = (t) => { if (!t || typeof t !== 'string') return t; let r = t; for (const [a, b] of MAP) r = r.replace(a, b); return r.replace(/\s{2,}/g, ' ').replace(/\s+([,.!?])/g, '$1').replace(/^[,\s]+/, '').replace(/^([a-z])/, (m) => m.toUpperCase()); };
const say = Z.say; Z.say = function (v, t, a, n) { const args = Array.from(arguments); args[1] = clean(t); return say.apply(this, args); };
const toast = Z.toast; if (toast) Z.toast = function (t, k) { const args = Array.from(arguments); args[0] = clean(t); return toast.apply(this, args); };
window.__clean = clean;

/* ---------- no turn-by-turn text, thinner road line ---------- */
const st = document.createElement('style'); st.textContent = '#turn{display:none!important}'; document.head.appendChild(st);

/* ---------- settings ---------- */
let cfg = { voice: 1, subs: 1, q: window.ZURI_LITE ? 1 : 2 }; try { Object.assign(cfg, JSON.parse(localStorage.getItem('zuri_set') || '{}')); } catch { /* none */ }
if (cfg.q > 2 && !window.ZURI_DESKTOP) cfg.q = 2; // Ultra exists on laptops and desktops only
const saveCfg = () => { try { localStorage.setItem('zuri_set', JSON.stringify(cfg)); } catch { /* none */ } };
try { if ('speechSynthesis' in window) { const sp = speechSynthesis.speak.bind(speechSynthesis); speechSynthesis.speak = (u) => { try { u.volume = Math.min(1, (u.volume == null ? 1 : u.volume) * cfg.voice); } catch { /* none */ } if (cfg.voice > 0.02) sp(u); }; } } catch { /* none */ }
const subStyle = document.createElement('style'); document.head.appendChild(subStyle);
window.__zuriQ = { level: cfg.q, set: (q, manual) => { cfg.q = (q > 2 && !window.ZURI_DESKTOP) ? 2 : q; if (manual) cfg.man = 1; saveCfg(); apply(); }, get cfg() { return cfg; } };
const apply = () => {
  if (cfg.q > 2 && !window.ZURI_DESKTOP) cfg.q = 2;
  subStyle.textContent = cfg.subs ? '' : '#sub{display:none!important}';
  try {
    // Ultra: pixel ratio up to 2 (supersampling on a normal screen), limited to about 9 million pixels so big screens stay playable
    const dpr = window.devicePixelRatio || 1, touchD = matchMedia('(pointer:coarse)').matches; const r = cfg.q === 3 ? Math.min(2, Math.max(Math.min(dpr, 2), Math.sqrt(9e6 / (innerWidth * innerHeight)))) : [0.75, 1, Math.min(dpr, window.ZURI_LITE ? 1.25 : (touchD ? 1.5 : 2))][cfg.q]; Z.renderer.setPixelRatio(r); Z.renderer.setSize(innerWidth, innerHeight); window.dispatchEvent(new Event('resize'));
    // shadows: Low = off, Medium = small soft area around you, High = larger and sharper
    const R = Z.renderer, on = cfg.q > 0 && !window.__zuriNoShadow, was = R.shadowMap.enabled;
    Z.scene.traverse((o) => { if (o.isDirectionalLight && o.shadow && o.shadow.camera && o.shadow.camera.right === (o.shadow.camera.right) && Math.abs(o.shadow.camera.right) <= 60) { o.castShadow = on && (o.castShadow || o.__wasSun); if (on) o.__wasSun = true; const sz = cfg.q === 3 ? ((Z.renderer.capabilities.maxTextureSize || 0) >= 16384 ? 8192 : 4096) : cfg.q === 2 && !window.ZURI_LITE ? 2048 : 1024, ext = cfg.q === 3 ? 48 : cfg.q === 2 ? 22 : 20; if (o.shadow.mapSize.x !== sz) { o.shadow.mapSize.set(sz, sz); if (o.shadow.map) { o.shadow.map.dispose(); o.shadow.map = null; } } Object.assign(o.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext }); o.shadow.camera.updateProjectionMatrix(); } });
    if (was !== on) { R.shadowMap.enabled = on; Z.scene.traverse((o) => { if (o.material) [].concat(o.material).forEach((m) => { m.needsUpdate = true; }); }); }
    window.__zuriQ.level = cfg.q; window.dispatchEvent(new Event('zuriquality'));
  } catch { /* none */ }
};
setTimeout(apply, 1500);
const box = document.createElement('div'); box.style.cssText = 'position:fixed;inset:0;z-index:80;display:none;place-items:center;background:rgba(0,0,0,.65);font:15px system-ui;color:#fff';
box.innerHTML = '<div style="width:min(420px,94vw);max-height:92vh;overflow:auto;background:#12161f;border:1px solid #2d3a55;border-radius:18px;padding:16px"><div style="font:800 22px system-ui;margin-bottom:10px">Paused</div><div id="pz"></div></div>';
document.body.appendChild(box); let open = false, wasFrozen = false;
function draw() {
  const el = box.querySelector('#pz'); const btn = 'width:100%;margin:5px 0;padding:12px;border:0;border-radius:12px;color:#fff;font:700 15px system-ui;';
  el.innerHTML = '<button id="pr" style="' + btn + 'background:#2f9e44">Resume</button>'
    + '<div style="margin:10px 0 2px">Voice volume</div><input id="pv" type="range" min="0" max="1" step="0.05" value="' + cfg.voice + '" style="width:100%">'
    + '<div style="margin:10px 0 4px">Subtitles</div><button id="ps" style="' + btn + 'background:#2a3246">' + (cfg.subs ? 'On (tap to turn off)' : 'Off (tap to turn on)') + '</button>'
    + (true ? '<div style="margin:10px 0 4px">Graphics quality</div><div style="font:12px system-ui;color:#9fb0c8;margin-bottom:6px">Device detected: <b style="color:#fff">' + (window.ZURI_DESKTOP ? 'Desktop' : 'Phone') + '</b> &middot; Now using: <b style="color:#fff">' + ['Low', 'Medium', 'High', 'Ultra'][cfg.q] + '</b>' + (cfg.man ? '' : ' (picked by Auto)') + '</div><div style="display:flex;gap:6px">' + ['Auto', 'Low', 'Medium', 'High'].concat(window.ZURI_DESKTOP ? ['Ultra'] : []).map((n, i) => { const on = i === 0 ? !cfg.man : (cfg.man && cfg.q === i - 1), cur = i > 0 && !cfg.man && cfg.q === i - 1; return '<button data-q="' + (i - 1) + '" style="flex:1;padding:11px 2px;border:0;border-radius:10px;color:#fff;background:' + (on ? '#c8102e' : '#2a3246') + ';' + (cur ? 'outline:2px solid #ffffff88;' : '') + 'font:700 13px system-ui">' + n + '</button>'; }).join('') + '</div><div style="margin-top:6px;font:12px system-ui;color:#9fb0c8">Reflection: ' + (window.__zuriReflLabel ? window.__zuriReflLabel(cfg.q) : '') + '</div>' : '')
    + '<button id="psv" style="' + btn + 'background:#2a3246;margin-top:12px">Save game now</button><button id="pre" style="' + btn + 'background:#5a1a22">Start over (erase my saved game)</button>'
    + '<div style="margin-top:10px;color:#9fb0c8;font-size:13px;line-height:1.5">Keys: W A S D move, Shift run, E talk and enter, F shoot, Q punch, M map, Esc pause. On a phone use the on-screen buttons.</div>';
  try { (window.__menuAdd || []).forEach((f) => f(el, draw, btn)); } catch { /* none */ }
  el.querySelector('#pr').onclick = close; el.querySelector('#pv').oninput = (e) => { cfg.voice = +e.target.value; saveCfg(); }; el.querySelector('#ps').onclick = () => { cfg.subs = cfg.subs ? 0 : 1; saveCfg(); apply(); draw(); };
  el.querySelectorAll('[data-q]').forEach((b) => { b.onclick = () => { const v = +b.dataset.q; if (v < 0) { if (window.__zuriQ.auto) window.__zuriQ.auto(); else { delete cfg.man; saveCfg(); } draw(); return; } cfg.q = v; cfg.man = 1; saveCfg(); apply(); draw(); }; });
  el.querySelector('#psv').onclick = () => { save(true); }; el.querySelector('#pre').onclick = () => { try { ['zuri_save', 'zuri_camp', 'zuri_bond', 'zuri_contacts', 'zuri_outfits', 'zuri_eco', 'zuri_assets', 'zuri_pm', 'zuri_outfit', 'zuri_resp', 'zuri_mem'].forEach((k) => localStorage.removeItem(k)); } catch { /* none */ } location.reload(); };
}
function openMenu() { if (open || S.mode !== 'play') return; open = true; wasFrozen = !!Z.frozen; Z.frozen = true; draw(); box.style.display = 'grid'; try { document.exitPointerLock && document.exitPointerLock(); } catch { /* none */ } }
function close() { open = false; box.style.display = 'none'; Z.frozen = wasFrozen; }
addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (open) close(); else openMenu(); } });
if ((navigator.maxTouchPoints || 0) > 0) { const b = document.createElement('button'); b.type = 'button'; b.textContent = '\u23F8'; b.style.cssText = 'position:fixed;z-index:14;top:calc(10px + env(safe-area-inset-top,0px));right:calc(120px + env(safe-area-inset-right,0px));width:40px;height:40px;border-radius:50%;border:1.5px solid #ffffff55;background:#0009;color:#fff;font-size:18px'; b.onclick = openMenu; document.body.appendChild(b); setInterval(() => { b.style.display = S.mode === 'play' ? 'block' : 'none'; }, 800); }

/* ---------- save and continue ---------- */
function save(msg) { try { if (S.mode !== 'play' || S.interior) { if (msg) Z.toast('You can save outside buildings.', 'warn'); return; } localStorage.setItem('zuri_save', JSON.stringify({ money: S.money, hp: S.hp, hour: S.hour, x: P.x, z: P.z, name: S.name })); if (msg) Z.toast('Game saved.', 'good'); } catch { /* none */ } }
let cont = false, applied = false, sT = 0;
try { const raw = localStorage.getItem('zuri_save'); const sb = document.getElementById('startBtn'); if (raw && sb) { const b = document.createElement('button'); b.type = 'button'; b.className = 'mini'; b.style.cssText = 'display:block;width:100%;margin-top:10px;background:#1c4d2a'; b.textContent = 'Continue my saved game'; b.onclick = () => { cont = true; window.__zuriCont = true; sb.click(); }; sb.parentNode.insertBefore(b, sb); } } catch { /* none */ }
const prev = Z.update;
Z.update = (dt) => {
  prev && prev(dt);
  try {
    if (S.mode !== 'play') return;
    if (cont && !applied) { applied = true; const d = JSON.parse(localStorage.getItem('zuri_save') || 'null'); if (d) { S.money = d.money; S.hp = d.hp; S.hour = d.hour; if (!Z.blocked(d.x, d.z, 0.5)) Z.teleport(d.x, d.z, P.yaw); Z.toast('Welcome back.', 'good'); } }
    sT += dt; if (sT > 15) { sT = 0; save(false); }
  } catch { /* keep playing */ }
};
window.__extras29 = { clean, openMenu, save };
})();
