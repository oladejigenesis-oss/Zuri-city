// ZURI CITY extras 28: self actions. Wherever Jason goes (every building, every door) he and Lucia react by themselves:
// a short look-around scene inside buildings, and a quick chat when you walk up to any door.
(() => {
'use strict';
const { S, P } = Z; const hyp = Math.hypot;
const pick = (a) => a[Math.floor(Math.random() * a.length)], sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const me = () => S.name || 'Jason', other = () => (me() === 'Lucia' ? 'Jason' : 'Lucia'); const vOf = (n) => (n === 'Lucia' ? 'girl' : 'boy');
async function say(n, t) { try { await Promise.race([Z.say(vOf(n), t, null, n), sleep(8000)]); } catch { /* none */ } await sleep(200); }
const IN = {
  bank: ['Stay calm. Act like a normal customer.', 'Count the cameras. I see four.', 'The guard is watching the door. Let us not stare.'],
  hospital: ['Keep your voice down, people are sick here.', 'It smells like disinfectant. I hate hospitals.', 'Ask at the desk. Be polite.'],
  school: ['Look at those tiny chairs. We were that small once.', 'Quiet. A teacher is coming.', 'I never liked school. Too much homework.'],
  club: ['It is loud in here. Stay close to me.', 'Do not accept any drink from strangers.', 'Nice music though. Look at the lights.'],
  bar: ['One cold drink, then business.', 'The barman is watching us. Smile.', 'Sit near the exit, just in case.'],
  shop: ['Prices are crazy these days.', 'Grab what we need and go.', 'Smells like fresh bread in here.'],
  stalls: ['So many sellers. Mind your pockets.', 'Haggle hard, my friend.', 'Pepper, tomatoes, fish. Everything is here.'],
  station: ['Police inside. Walk slowly. Hands where they can see them.', 'Do not look nervous. Be natural.', 'This is the last place I want to be.'],
  hotel: ['Fancy place. Look at that chandelier.', 'Keep it quiet, the receptionist is watching.', 'Nice. I could stay here one week.'],
  office: ['Everyone is typing like their life depends on it.', 'Keep walking. We belong here.', 'Look busy.'],
  home: ['Home sweet home. Finally.', 'Take your shoes off. Lucia just cleaned.', 'I could sleep for a week.'],
  flat: ['Someone lives here. Be respectful.', 'Careful with the furniture.', 'Cosy place, actually.']
};
const OUT = ['This is the place. Ready?', 'Okay. Stay close and follow my lead.', 'Let me check around first.', 'Eyes open. You never know who is inside.', 'Right. In and out. Quick.'];
let inT = 0, lastG = null, busy = false; const seen = {};
async function arrive(G) {
  busy = true; const a = me(), b = other(); const L = IN[G.kind] || IN.shop;
  Z.frozen = true; const y0 = Z.cam.yaw; const t0 = performance.now(); const sweep = setInterval(() => { Z.cam.yaw = y0 + Math.sin((performance.now() - t0) / 1100) * 0.9; }, 30);
  await say(b, pick(L)); await say(a, pick(['I see it. Let us move.', 'Got it.', 'Quiet now, I am looking.', 'Okay, okay.']));
  clearInterval(sweep); Z.cam.yaw = y0; if (S.interior) Z.frozen = false; busy = false;
}
async function outside(d) { const a = me(), b = other(); if (Math.random() < 0.5) { await say(a, pick(OUT)); await say(b, pick(['Always ready.', 'Lead the way.', 'Let us be quick.', 'I will watch your back.'])); } else { await say(b, pick(OUT)); await say(a, pick(['Understood.', 'Right behind you.', 'Let us go.'])); } }
const prev = Z.update; let dT = 0, busyT = 0;
Z.update = (dt) => {
  prev && prev(dt);
  try {
    if (S.mode !== 'play') return;
    const e = window.__extras14, G14 = e && e.G, h21 = window.__extras21 && window.__extras21.H; const G = S.interior ? (G14 || (h21 ? (h21.__g = h21.__g || { kind: 'home' }) : null)) : null;
    if (S.interior && G && G !== lastG) { lastG = G; inT = 0; } if (!S.interior) lastG = null;
    if (S.interior && G && G === lastG && !busy && !G.__act) { inT += dt; if (inT > 0.8 && !Z.frozen) { G.__act = 1; arrive(G).catch(() => { busy = false; }); } }
    if (busy) { busyT += dt; if (busyT > 30) { busy = false; busyT = 0; Z.frozen = false; } } else busyT = 0;
    dT -= dt; if (dT <= 0) { dT = 1; if (!S.interior && !S.inCar && !Z.frozen && !busy) { for (const d of (Z.city.doors || [])) { if (d.x == null || /^hut/.test(d.id)) continue; if (hyp(d.x - P.x, d.z - P.z) < 6 && Date.now() - (seen[d.id] || 0) > 150000) { seen[d.id] = Date.now(); busy = true; outside(d).then(() => { busy = false; }, () => { busy = false; }); break; } } } }
  } catch { /* keep playing */ }
};
window.__extras28 = { arrive };
})();
