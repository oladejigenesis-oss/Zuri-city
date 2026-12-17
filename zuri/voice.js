// VOICE: gives every character their own voice using the browser's free speech engine.
const VOICE = (() => {
'use strict';
const has = 'speechSynthesis' in window;
let voices = [], muted = false, chosen = null, current = null;
const MALE = /david|mark|daniel|george|james|guy|ryan|alex|fred|thomas|oliver|male|man\b|aaron|arthur|rishi|liam|eric|davis|tony|brian|christopher|roger|steffan|connor|mitchell|prabhat/i;
const FEMALE = /zira|samantha|karen|susan|hazel|jenny|aria|sonia|libby|ava|emma|female|woman|moira|tessa|fiona|victoria|allison|nicole|serena|michelle|natasha|clara|joanna|kendra|salli|ivy|amy|olivia/i;
function refresh() { if (!has) return; voices = speechSynthesis.getVoices().filter((v) => /^en/i.test(v.lang)); const rank = (v) => (/NG/i.test(v.lang) ? 0 : /natural|neural|online/i.test(v.name) ? 1 : /^en-(GB|ZA|IE|AU)/i.test(v.lang) ? 2 : 3); voices.sort((a, b) => rank(a) - rank(b)); }
if (has) { refresh(); speechSynthesis.onvoiceschanged = refresh; }
const MALE_NG = /abeo|male/i, FEMALE_NG = /ezinne|female/i;
const byGender = (g) => { const ng = voices.find((v) => /NG/i.test(v.lang) && (g === 'm' ? MALE_NG : FEMALE_NG).test(v.name)); if (ng) return ng; const re = g === 'm' ? MALE : FEMALE; return voices.find((v) => re.test(v.name) && !(g === 'f' && MALE.test(v.name))) || voices.find((v) => (g === 'f' ? !MALE.test(v.name) : !FEMALE.test(v.name))) || voices[0] || null; };
const PROFILE = {
  narrator: { g: 'm', pitch: 0.95, rate: 0.98 }, mom: { g: 'f', pitch: 1.0, rate: 1.0 }, dad: { g: 'm', pitch: 0.8, rate: 0.98 }, friend: { g: 'm', pitch: 0.9, rate: 1.08 }, guard: { g: 'm', pitch: 0.7, rate: 1.0 }, cop: { g: 'm', pitch: 0.75, rate: 1.05 },
  david: { g: 'm', pitch: 1.1, rate: 1.02 }, nurse: { g: 'f', pitch: 1.2, rate: 1.05 }, staff: { g: 'm', pitch: 0.95, rate: 1.0 }, girl: { g: 'f', pitch: 1.05, rate: 1.0 }, boy: { g: 'm', pitch: 0.92, rate: 1.07 },
  npcf: { g: 'f', pitch: 1.05, rate: 1.02 }, npcm: { g: 'm', pitch: 0.9, rate: 1.08 }, song: { g: 'f', pitch: 1.0, rate: 0.62 },
};
const SHOCK = /\b(ewo|chineke|ah+|chai|abeg|wahala|oh my god|omo)\b/i;
function speak(who, text, hooks = {}) {
  return new Promise((resolve) => {
    const p = PROFILE[who] || PROFILE.narrator; let done = false, started = false, idx = 0;
    const est = text.length * 62 + 900;
    const fin = () => { if (done) return; done = true; clearTimeout(t1); clearTimeout(t2); hooks.onEnd && hooks.onEnd(); current = null; resolve(); };
    const t2 = setTimeout(fin, est + 6000), t1 = setTimeout(() => { if (!started) fin(); }, est + 800);
    current = { fin };
    hooks.onStart && hooks.onStart();
    if (!has || muted) return;
    try {
      speechSynthesis.cancel();
      const v = ((who === 'narrator' || who === 'girl' || who === 'boy') && chosen && voices.find((x) => x.name === chosen)) || byGender(p.g);
      // short chunks with small pitch and speed changes sound like a person talking, not a reader
      const parts = text.match(/[^.!?,;:]+[.!?,;:]*/g) || [text];
      const jit = (x, k) => x * (1 + (Math.random() - 0.5) * k);
      parts.forEach((raw, i) => {
        const t = raw.trim(); if (!t) return; const shock = SHOCK.test(t) || /!$/.test(t);
        const u = new SpeechSynthesisUtterance(shock ? t.replace(/\bEwo\b/gi, 'Eh-wo').replace(/\bChineke\b/gi, 'Chi-neh-keh') : t); if (v) u.voice = v; u.lang = (v && v.lang) || 'en-US';
        const last = /[.!?]$/.test(t), q = /\?$/.test(t);
        u.pitch = clamp(jit(p.pitch * ((who === 'girl' || who === 'boy') && chosen ? 0.95 : 1) + (shock ? 0.14 : 0) + (q ? 0.08 : 0) - (last && !q ? 0.04 : 0), 0.06), 0.1, 2);
        u.rate = clamp(jit(p.rate * (shock ? 1.14 : 1) * (last ? 0.97 : 1.02), 0.05), 0.5, 1.6); u.volume = shock ? 1 : 0.92;
        u.onboundary = (ev) => { try { if (ev.name && ev.name !== 'word') return; const w = (t.substr(ev.charIndex, ev.charLength || 8).match(/[a-z']+/i) || [''])[0]; hooks.onWord && hooks.onWord(w); } catch { /* none */ } }; u.onstart = () => { started = true; clearTimeout(t1); }; u.onend = () => { idx++; if (idx >= count) fin(); }; u.onerror = () => { idx++; if (idx >= count) fin(); };
        speechSynthesis.speak(u);
      });
      var count = parts.filter((x) => x.trim()).length;
    } catch { /* speech unavailable, timer finishes the line */ }
  });
}
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
return {
  has, speak, PROFILE, setMuted(m) { muted = m; if (m && has) try { speechSynthesis.cancel(); } catch { /* none */ } },
  list() { refresh(); return voices.map((v) => v.name); }, choose(n) { chosen = n || null; }, get chosen() { return chosen; },
  stop() { if (has) try { speechSynthesis.cancel(); } catch { /* none */ } if (current) current.fin(); },
  preview(who, text) { return speak(who, text); },
};
})();
