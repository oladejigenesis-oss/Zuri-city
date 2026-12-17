// SFX: every sound is synthesised live with WebAudio, so there are no audio files to download.
const SFX = (() => {
'use strict';
let c = null, master = null, noiseBuf = null, muted = false;
const rnd = (a, b) => a + Math.random() * (b - a);
function init() {
  if (c) { if (c.state === 'suspended') c.resume(); return; }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  c = new C(); master = c.createGain(); master.gain.value = 0.85; master.connect(c.destination);
  noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
const ok = () => c && !muted;
function env(g, t, a, dur, vol) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
function tone(freq, dur, type = 'sine', vol = 0.2, when = 0, slideTo = null, dest) {
  if (!ok()) return; const t = c.currentTime + when, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t); if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  env(g, t, 0.008, dur, vol); o.connect(g); g.connect(dest || master); o.start(t); o.stop(t + dur + 0.05);
}
function noise(dur, ftype, freq, vol = 0.3, when = 0, q = 1, slideTo = null, dest) {
  if (!ok()) return; const t = c.currentTime + when, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = noiseBuf; f.type = ftype; f.frequency.setValueAtTime(freq, t); f.Q.value = q; if (slideTo) f.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  env(g, t, 0.004, dur, vol); s.connect(f); f.connect(g); g.connect(dest || master); s.start(t, Math.random()); s.stop(t + dur + 0.05);
}
const api = {
  init, get ready() { return !!c; }, get ctx() { return c; }, get out() { return master; },
  setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : 0.85; },
  footstep(surface = 'floor') { noise(0.09, 'lowpass', surface === 'grass' ? 500 : 900, 0.22, 0, 0.7); tone(surface === 'floor' ? 90 : 70, 0.07, 'sine', 0.12); },
  plate() { [0, 0.07, 0.13].forEach((w, i) => { tone(2400 + i * 900, 0.22, 'triangle', 0.1, w); tone(3600 + i * 500, 0.14, 'sine', 0.05, w); }); noise(0.05, 'highpass', 4000, 0.1); },
  cup() { tone(1900, 0.3, 'sine', 0.1); tone(2850, 0.2, 'sine', 0.05, 0.02); },
  door() { noise(0.18, 'lowpass', 240, 0.5); tone(110, 0.2, 'sine', 0.3, 0, 55); tone(420, 0.35, 'sawtooth', 0.03, 0.05, 300); },
  kiss() { noise(0.07, 'bandpass', 2200, 0.2, 0, 2); tone(900, 0.07, 'sine', 0.09, 0.05, 1400); },
  fridge() { noise(0.25, 'lowpass', 400, 0.25); tone(140, 0.2, 'square', 0.04, 0.1); },
  bed() { noise(0.35, 'lowpass', 300, 0.1); },
  chime() { [880, 1320, 1760].forEach((f, i) => tone(f, 0.9, 'sine', 0.1, i * 0.12)); },
  phoneRing() { for (let i = 0; i < 4; i++) { tone(880, 0.12, 'square', 0.07, i * 0.5); tone(1100, 0.12, 'square', 0.07, i * 0.5 + 0.15); } },
  click() { tone(700, 0.05, 'square', 0.06); },
  babyCoo() { if (!ok()) return; const t = c.currentTime, o = c.createOscillator(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(520, t); o.frequency.linearRampToValueAtTime(680, t + 0.4); l.frequency.value = 7; lg.gain.value = 18; l.connect(lg); lg.connect(o.frequency); env(g, t, 0.08, 0.7, 0.11); o.connect(g); g.connect(master); o.start(t); l.start(t); o.stop(t + 0.8); l.stop(t + 0.8); },
  babyCry() { for (let i = 0; i < 3; i++) { if (!ok()) return; const t = c.currentTime + i * 0.75, o = c.createOscillator(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(600, t); o.frequency.linearRampToValueAtTime(430, t + 0.6); l.frequency.value = 9; lg.gain.value = 25; l.connect(lg); lg.connect(o.frequency); const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1800; env(g, t, 0.05, 0.62, 0.07); o.connect(f); f.connect(g); g.connect(master); o.start(t); l.start(t); o.stop(t + 0.7); l.stop(t + 0.7); } },
  babyFeed() { for (let i = 0; i < 7; i++) { noise(0.09, 'bandpass', 700 + (i % 2) * 150, 0.08, i * 0.26, 3); } api.babyCoo(); },
  laugh() { for (let i = 0; i < 4; i++) tone(620 + (i % 2) * 90, 0.14, 'triangle', 0.08, i * 0.17); },
  shot() { noise(0.4, 'lowpass', 3200, 0.7, 0, 0.6, 300); noise(0.09, 'highpass', 2500, 0.5); tone(150, 0.3, 'sine', 0.8, 0, 38); noise(0.9, 'lowpass', 500, 0.18, 0.05, 0.5, 120); },
  shell() { [0, 0.11, 0.2].forEach((w, i) => tone(4800 - i * 600, 0.12, 'triangle', 0.09 / (i + 1), 0.35 + w, 4200 - i * 500)); },
  reload() { noise(0.05, 'highpass', 3000, 0.25); tone(300, 0.06, 'square', 0.1, 0); noise(0.05, 'highpass', 3500, 0.28, 0.45); tone(220, 0.06, 'square', 0.12, 0.45); noise(0.07, 'highpass', 2000, 0.3, 0.7); },
  empty() { tone(1500, 0.03, 'square', 0.09); },
  horn(n = 1) { for (let i = 0; i < n; i++) { tone(440, 0.35, 'square', 0.07, i * 0.45); tone(554, 0.35, 'square', 0.06, i * 0.45); } },
  siren() { for (let i = 0; i < 4; i++) { tone(700, 0.4, 'sine', 0.06, i * 0.8, 1000); tone(1000, 0.4, 'sine', 0.06, i * 0.8 + 0.4, 700); } },
  crash() { noise(0.5, 'lowpass', 1400, 0.6, 0, 0.5, 200); tone(90, 0.4, 'sawtooth', 0.3, 0, 40); },
  pour() { noise(0.9, 'bandpass', 3000, 0.08, 0, 1.5); },
  tvOn() { noise(0.25, 'highpass', 5000, 0.12); tone(1200, 0.12, 'sine', 0.05); },
  coins() { for (let i = 0; i < 4; i++) tone(2400 + i * 300, 0.12, 'triangle', 0.07, i * 0.05); },
  // engine: only the ignition sound (starter crank, then the engine catching). No running drone, and nothing when it is switched off.
  engine: (() => {
    return {
      start() { if (!ok()) return; const t = c.currentTime;
        // starter motor: 4 rough cranks
        for (let i = 0; i < 4; i++) { const o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(70 + i * 6, t + i * 0.2); o.frequency.exponentialRampToValueAtTime(45, t + i * 0.2 + 0.16); f.type = 'lowpass'; f.frequency.value = 420; g.gain.setValueAtTime(0.0001, t + i * 0.2); g.gain.linearRampToValueAtTime(0.16, t + i * 0.2 + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.2 + 0.18); o.connect(f); f.connect(g); g.connect(master); o.start(t + i * 0.2); o.stop(t + i * 0.2 + 0.2); }
        // the engine catches, revs once and settles away to silence
        const o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter(); o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.setValueAtTime(300, t + 0.85); f.frequency.linearRampToValueAtTime(900, t + 1.15); f.frequency.linearRampToValueAtTime(350, t + 1.9);
        o.frequency.setValueAtTime(40, t + 0.85); o.frequency.linearRampToValueAtTime(115, t + 1.15); o.frequency.exponentialRampToValueAtTime(44, t + 1.9); o2.frequency.setValueAtTime(20, t + 0.85); o2.frequency.linearRampToValueAtTime(58, t + 1.15); o2.frequency.exponentialRampToValueAtTime(22, t + 1.9);
        g.gain.setValueAtTime(0.0001, t + 0.85); g.gain.linearRampToValueAtTime(0.2, t + 0.95); g.gain.linearRampToValueAtTime(0.16, t + 1.15); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.95); o.connect(f); o2.connect(f); f.connect(g); g.connect(master); o.start(t + 0.85); o2.start(t + 0.85); o.stop(t + 2); o2.stop(t + 2); },
      update() { /* silent while driving */ },
      stop() { /* silent when switched off */ },
    };
  })(),
  // soft city bed: low rumble + wind
  ambience: (() => {
    let s, g, on = false;
    return {
      start(vol = 0.05) { if (!ok()) return; if (on) { g.gain.setTargetAtTime(vol, c.currentTime, 0.5); return; } on = true; s = c.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 260; g = c.createGain(); g.gain.value = 0; s.connect(f); f.connect(g); g.connect(master); s.start(); g.gain.setTargetAtTime(vol, c.currentTime, 1); },
      stop() { if (!on) return; on = false; g.gain.setTargetAtTime(0, c.currentTime, 0.4); const x = s; setTimeout(() => { try { x.stop(); } catch { /* done */ } }, 1500); },
    };
  })(),
  // trailer-style beat for the showcase; returns a stop function
  beat(bpm = 104) {
    if (!ok()) return () => {}; let step = 0, next = c.currentTime + 0.1, alive = true; const spb = 60 / bpm / 4; const bass = [55, 55, 82.4, 55, 65.4, 65.4, 98, 65.4];
    const timer = setInterval(() => {
      if (!alive) return;
      while (next < c.currentTime + 0.3) {
        const w = next - c.currentTime, s = step % 16;
        if (s % 4 === 0) { tone(120, 0.22, 'sine', 0.5, w, 40); }
        if (s % 2 === 0) noise(0.04, 'highpass', 8000, 0.06, w);
        if (s === 4 || s === 12) { noise(0.18, 'bandpass', 1800, 0.18, w, 0.8); }
        if (s % 2 === 0) tone(bass[(step >> 1) % 8], spb * 2, 'sawtooth', 0.12, w);
        if (s === 0) { [220, 277, 330].forEach((f) => tone(f * (step % 64 < 32 ? 1 : 1.19), spb * 14, 'triangle', 0.045, w)); }
        step++; next += spb;
      }
    }, 80);
    return () => { alive = false; clearInterval(timer); };
  },
  // gentle hymn bed for the family prayer
  hymnBed() { [196, 247, 294].forEach((f) => tone(f, 6, 'triangle', 0.05)); [147, 196, 247].forEach((f) => tone(f, 6, 'triangle', 0.045, 6)); },
};
return api;
})();
