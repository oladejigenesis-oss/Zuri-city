// ZURI CITY: the state. Six cities share one engine; each has its own seed, district layout and look.
// Loaded right after city.js so it can change the layout before the city is built. Only one city is in memory at a time (important on iPhones).
(() => {
'use strict';
const CITIES = [
  { id: 'zuri', name: 'Zuri City', blurb: 'Home. The one you know.', seed: 1, tint: [1, 1, 1], ground: null, hour: 9, shuffle: false },
  { id: 'neon', name: 'Neon Bay', blurb: 'Beach resort city. Pink and teal sunsets, neon, parties.', seed: 7, tint: [1.0, 0.78, 0.95], ground: 0xe6d3a0, hour: 18.6, shuffle: true },
  { id: 'dust', name: 'Harmattan', blurb: 'Hot dust-covered desert city. Dry, bright and busy.', seed: 13, tint: [1.12, 0.96, 0.78], ground: 0xdcbf86, hour: 14, shuffle: true },
  { id: 'frost', name: 'Frostgate', blurb: 'Cold white city under a pale sky.', seed: 21, tint: [0.82, 0.92, 1.1], ground: 0xf2f6fb, hour: 10, shuffle: true },
  { id: 'iron', name: 'Ironport', blurb: 'Smoky industrial harbour city.', seed: 33, tint: [0.72, 0.72, 0.76], ground: 0x6f6a62, hour: 16, shuffle: true },
  { id: 'green', name: 'Greenfall', blurb: 'Lush green hill city, always fresh and misty.', seed: 45, tint: [0.78, 1.05, 0.82], ground: 0x3f8a3f, hour: 8, shuffle: true },
];
let id = 'zuri'; try { id = localStorage.getItem('zuri_city') || 'zuri'; } catch { /* none */ }
const city = CITIES.find((c) => c.id === id) || CITIES[0];
window.ZURI_CITIES = CITIES; window.ZURI_CITY = city;
const mul = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
if (city.shuffle) { // move the districts around
  const A = CITY.AREAS.filter((a) => a.id !== 'beach'), slots = A.map((a) => a.c.slice()), R = mul(city.seed * 977);
  for (let i = slots.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [slots[i], slots[j]] = [slots[j], slots[i]]; }
  A.forEach((a, i) => { a.c = slots[i]; });
}
const ob = CITY.build; CITY.build = (scene) => { const keep = Math.random, R = mul(city.seed * 31 + 5); Math.random = R; try { return ob(scene); } finally { Math.random = keep; } };
})();
