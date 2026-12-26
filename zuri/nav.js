// NAV: GPS route (yellow line on the road), turn-by-turn text, minimap and the big map.
const NAV = (() => {
'use strict';
const T = THREE;
let city = null, stat = null, K = 1.6, X0 = -330, Z0 = -330, route = null, ribbon = null, beacon = null, tex = null, tmark = null;
const hyp = Math.hypot;
const GC = () => window.__gpsCol || '#ffd400';
const gpsMats = {};
function recolor() {
  const cb = !!window.__gpsCol;
  try {
    if (gpsMats.ribbon && tex) { gpsMats.ribbon.color.set(cb ? new T.Color(0.3, 1.6, 2.4) : new T.Color(2.4, 2.1, 0.5)); const x = tex.image.getContext('2d'); x.clearRect(0, 0, 64, 128); x.fillStyle = GC(); x.beginPath(); x.moveTo(32, 6); x.lineTo(60, 52); x.lineTo(46, 52); x.lineTo(32, 30); x.lineTo(18, 52); x.lineTo(4, 52); x.closePath(); x.fill(); x.fillRect(12, 70, 40, 10); tex.needsUpdate = true; }
    if (gpsMats.beacon) gpsMats.beacon.color.set(cb ? new T.Color(0.2, 1.4, 2.4) : new T.Color(2.4, 1.9, 0.2));
    if (gpsMats.ring) gpsMats.ring.color.set(cb ? new T.Color(0.2, 1.4, 2.4) : new T.Color(2.4, 1.9, 0.2));
  } catch (e) { /* ignore */ }
}
function bigToWorld(cv, cx, cy) {
  const W = cv.width, H = cv.height, S = Math.min(W, H) * 0.96, ox = (W - S) / 2, oy = (H - S) / 2, sc = S / stat.width;
  return { x: ((cx - ox) / sc) / K + X0, z: ((cy - oy) / sc) / K + Z0 };
}

function init(c, scene) {
  city = c; const W = 1100; K = W / 660; stat = document.createElement('canvas'); stat.width = stat.height = W; const g = stat.getContext('2d');
  const px = (x) => (x - X0) * K, pz = (z) => (z - Z0) * K;
  g.fillStyle = '#31503a'; g.fillRect(0, 0, W, W);
  g.fillStyle = '#1b6f8a'; g.fillRect(0, pz(292), W, W); g.fillStyle = '#ece2b4'; g.fillRect(px(-300), pz(230), 600 * K, 62 * K);
  for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const a = city.areaOf(i, j); g.fillStyle = a.col; g.globalAlpha = 0.42; g.fillRect(px(i * 64 - 25), pz(j * 64 - 25), 50 * K, 50 * K); g.globalAlpha = 1; }
  g.fillStyle = '#3a3d44'; city.ROADS_X.forEach((x) => g.fillRect(px(x - 7), 0, 14 * K, pz(292))); city.ROADS_Z.forEach((z) => g.fillRect(0, pz(z - 7), W, 14 * K));
  g.strokeStyle = '#d9d9d2'; g.lineWidth = 1; g.setLineDash([6, 8]); city.ROADS_X.forEach((x) => { g.beginPath(); g.moveTo(px(x), 0); g.lineTo(px(x), pz(292)); g.stroke(); }); city.ROADS_Z.forEach((z) => { g.beginPath(); g.moveTo(0, pz(z)); g.lineTo(W, pz(z)); g.stroke(); }); g.setLineDash([]);
  g.fillStyle = 'rgba(15,16,20,.72)'; city.boxes.forEach((b) => { if (b.hw > 40) return; g.fillRect(px(b.x - b.hw), pz(b.z - b.hd), b.hw * 2 * K, b.hd * 2 * K); });
  // route ribbon in the 3D world
  const c2 = document.createElement('canvas'); c2.width = 64; c2.height = 128; const x = c2.getContext('2d'); x.clearRect(0, 0, 64, 128); x.fillStyle = GC(); x.beginPath(); x.moveTo(32, 6); x.lineTo(60, 52); x.lineTo(46, 52); x.lineTo(32, 30); x.lineTo(18, 52); x.lineTo(4, 52); x.closePath(); x.fill(); x.fillRect(12, 70, 40, 10);
  tex = new T.CanvasTexture(c2); tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.encoding = T.sRGBEncoding;
  const MAX = 700, geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array(MAX * 12), 3)); geo.setAttribute('uv', new T.BufferAttribute(new Float32Array(MAX * 8), 2)); const idx = new Uint16Array(MAX * 6); for (let i = 0; i < MAX; i++) idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6); geo.setIndex(new T.BufferAttribute(idx, 1));
  const mat = new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: T.DoubleSide, color: new T.Color(2.4, 2.1, 0.5), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  ribbon = new T.Mesh(geo, mat); gpsMats.ribbon = mat; ribbon.frustumCulled = false; ribbon.renderOrder = 5; ribbon.visible = false; scene.add(ribbon);
  const bm = new T.MeshBasicMaterial({ color: new T.Color(2.4, 1.9, 0.2), transparent: true, opacity: 0.32, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide });
  beacon = new T.Mesh(new T.CylinderGeometry(1.6, 1.6, 140, 20, 1, true), bm); gpsMats.beacon = bm; beacon.position.y = 70; beacon.visible = false; scene.add(beacon);
  const ring = new T.Mesh(new T.RingGeometry(1.4, 2.0, 32), new T.MeshBasicMaterial({ color: new T.Color(2.4, 1.9, 0.2), side: T.DoubleSide, transparent: true, opacity: 0.9 })); gpsMats.ring = ring.material; ring.rotation.x = -Math.PI / 2; ring.position.y = 0.12; beacon.add(ring); ring.position.y = -69.8; tmark = ring;
}

/* ---------- routing on the road grid */
function snap(p) {
  const rx = city.ROADS_X.reduce((a, b) => (Math.abs(b - p.x) < Math.abs(a - p.x) ? b : a)), rz = city.ROADS_Z.reduce((a, b) => (Math.abs(b - p.z) < Math.abs(a - p.z) ? b : a));
  const zc = Math.max(city.BOUNDS.z0 + 10, Math.min(city.ROADS_Z[city.ROADS_Z.length - 1], p.z)), xc = Math.max(city.BOUNDS.x0 + 10, Math.min(city.BOUNDS.x1 - 10, p.x));
  const dv = Math.abs(p.x - rx), dh = Math.abs(p.z - rz);
  return dv <= dh ? { x: rx, z: zc, v: true, road: rx } : { x: xc, z: rz, v: false, road: rz };
}
function findRoute(from, to) {
  const RX = city.ROADS_X, RZ = city.ROADS_Z, nodes = [], at = {}, key = (x, z) => x + '|' + z;
  RX.forEach((x) => RZ.forEach((z) => { at[key(x, z)] = nodes.length; nodes.push({ x, z }); }));
  const s = snap(from), e = snap(to), si = nodes.length; nodes.push({ x: s.x, z: s.z }); const ei = nodes.length; nodes.push({ x: e.x, z: e.z });
  const adj = nodes.map(() => []); const link = (a, b) => { const d = hyp(nodes[a].x - nodes[b].x, nodes[a].z - nodes[b].z); adj[a].push([b, d]); adj[b].push([a, d]); };
  RX.forEach((x) => { const list = []; nodes.forEach((n, i) => { if (Math.abs(n.x - x) < 0.01 && (i < RX.length * RZ.length || ((i === si && s.v && s.road === x) || (i === ei && e.v && e.road === x)))) list.push(i); }); list.sort((a, b) => nodes[a].z - nodes[b].z); for (let k = 0; k + 1 < list.length; k++) link(list[k], list[k + 1]); });
  RZ.forEach((z) => { const list = []; nodes.forEach((n, i) => { if (Math.abs(n.z - z) < 0.01 && (i < RX.length * RZ.length || ((i === si && !s.v && s.road === z) || (i === ei && !e.v && e.road === z)))) list.push(i); }); list.sort((a, b) => nodes[a].x - nodes[b].x); for (let k = 0; k + 1 < list.length; k++) link(list[k], list[k + 1]); });
  const dist = nodes.map(() => 1e9), prev = nodes.map(() => -1), done = nodes.map(() => false); dist[si] = 0;
  for (let it = 0; it < nodes.length; it++) { let u = -1; for (let i = 0; i < nodes.length; i++) if (!done[i] && (u < 0 || dist[i] < dist[u])) u = i; if (u < 0 || dist[u] >= 1e9) break; done[u] = true; if (u === ei) break; for (const [v, w] of adj[u]) if (dist[u] + w < dist[v]) { dist[v] = dist[u] + w; prev[v] = u; } }
  const path = []; for (let v = ei; v >= 0; v = prev[v]) path.push(nodes[v]); path.reverse();
  const pts = [{ x: from.x, z: from.z }, ...path.map((n) => ({ x: n.x, z: n.z })), { x: to.x, z: to.z }];
  // drop zero-length and collinear duplicates
  const clean = [pts[0]]; for (let i = 1; i < pts.length; i++) if (hyp(pts[i].x - clean[clean.length - 1].x, pts[i].z - clean[clean.length - 1].z) > 0.05) clean.push(pts[i]);
  let len = 0; for (let i = 1; i < clean.length; i++) len += hyp(clean[i].x - clean[i - 1].x, clean[i].z - clean[i - 1].z);
  return { pts: clean, len, to };
}
function setRoute(from, to) { route = to ? findRoute(from, to) : null; buildRibbon(); return route; }
function buildRibbon() {
  if (!route) { ribbon.visible = false; beacon.visible = false; return; }
  const pos = ribbon.geometry.attributes.position, uv = ribbon.geometry.attributes.uv; let n = 0, acc = 0; const w = 0.3, y = 0.1;
  for (let i = 1; i < route.pts.length && n < 690; i++) {
    const a = route.pts[i - 1], b = route.pts[i], dx = b.x - a.x, dz = b.z - a.z, L = hyp(dx, dz); if (L < 0.01) continue; const nx = -dz / L * w, nz = dx / L * w, step = 6;
    for (let t0 = 0; t0 < L && n < 690; t0 += step) { const t1 = Math.min(L, t0 + step), f0 = t0 / L, f1 = t1 / L, k = n * 4;
      pos.setXYZ(k, a.x + dx * f0 - nx, y, a.z + dz * f0 - nz); pos.setXYZ(k + 1, a.x + dx * f0 + nx, y, a.z + dz * f0 + nz); pos.setXYZ(k + 2, a.x + dx * f1 + nx, y, a.z + dz * f1 + nz); pos.setXYZ(k + 3, a.x + dx * f1 - nx, y, a.z + dz * f1 - nz);
      // arrow points along the travel direction (v increases with travel)
      uv.setXY(k, 0, 0); uv.setXY(k + 1, 1, 0); uv.setXY(k + 2, 1, (t1 - t0) / step); uv.setXY(k + 3, 0, (t1 - t0) / step); n++; }
    acc += L;
  }
  ribbon.geometry.setDrawRange(0, n * 6); pos.needsUpdate = true; uv.needsUpdate = true; ribbon.visible = true; beacon.visible = true; beacon.position.set(route.to.x, 70, route.to.z);
}
function update(dt, p, force) {
  if (!route) return null; if (tex) tex.offset.y -= dt * 0.9;
  if (beacon) beacon.rotation.y += dt * 0.5;
  // distance left and next turn
  const r = route; if (r.pts.length < 2) return { left: 0, direct: hyp(p.x - r.to.x, p.z - r.to.z), turn: { text: 'You have arrived', dist: 0, kind: 'arrive' }, off: false };
  let best = 0, bd = 1e9, bt = 0;
  for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], b = r.pts[i], dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / L2)), d = hyp(p.x - (a.x + dx * t), p.z - (a.z + dz * t)); if (d < bd) { bd = d; best = i; bt = t; } }
  let left = 0; { const a = r.pts[best - 1], b = r.pts[best]; left += hyp(b.x - a.x, b.z - a.z) * (1 - bt); for (let i = best + 1; i < r.pts.length; i++) left += hyp(r.pts[i].x - r.pts[i - 1].x, r.pts[i].z - r.pts[i - 1].z); }
  const direct = hyp(p.x - r.to.x, p.z - r.to.z);
  let turn = { text: 'Go Straight', dist: 0, kind: 'straight' }; let acc = (() => { const a = r.pts[best - 1], b = r.pts[best]; return hyp(b.x - a.x, b.z - a.z) * (1 - bt); })();
  for (let i = best; i + 1 < r.pts.length; i++) { const a = r.pts[i - 1], b = r.pts[i], c = r.pts[i + 1]; const d1x = b.x - a.x, d1z = b.z - a.z, d2x = c.x - b.x, d2z = c.z - b.z, l1 = hyp(d1x, d1z), l2 = hyp(d2x, d2z); if (l1 < 0.5 || l2 < 0.5) { acc += l2; continue; } const cr = (d1x * d2z - d1z * d2x) / (l1 * l2), dt2 = (d1x * d2x + d1z * d2z) / (l1 * l2); if (i + 1 === r.pts.length - 1 && dt2 > 0.7) break; if (Math.abs(cr) > 0.5 && dt2 < 0.7 && i < r.pts.length - 2) { turn = { kind: cr > 0 ? 'right' : 'left', text: cr > 0 ? 'Turn Right' : 'Turn Left', dist: acc }; break; } acc += l2; }
  if (direct < 14) turn = { text: 'You have arrived', dist: 0, kind: 'arrive' };
  else if (turn.kind !== 'straight' && turn.dist > 150) turn = { text: 'Go Straight', dist: turn.dist, kind: 'straight' };
  return { left, direct, turn, off: bd };
}
function arrowDraw(g, col) { g.fillStyle = col; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -11); g.lineTo(8, 9); g.lineTo(0, 4); g.lineTo(-8, 9); g.closePath(); g.fill(); g.stroke(); }
function drawRoute(g, scale) { if (!route) return; g.strokeStyle = GC(); g.lineWidth = Math.max(2.5, 5 * scale / K); g.lineJoin = 'round'; g.beginPath(); route.pts.forEach((p, i) => { const x = (p.x - X0) * K, z = (p.z - Z0) * K; i ? g.lineTo(x, z) : g.moveTo(x, z); }); g.stroke(); }
function dot(g, x, z, col, r) { g.fillStyle = col; g.strokeStyle = '#000'; g.lineWidth = 2; g.beginPath(); g.arc(x, z, r, 0, 7); g.fill(); g.stroke(); }
/* st: { pos, yaw (direction the player/car faces; forward = (sin,cos)), mode: 'city' | 'local', target } */
function drawMini(cv, st) {
  const g = cv.getContext('2d'), S = cv.width; g.clearRect(0, 0, S, S); g.save(); g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 3, 0, 7); g.clip(); g.fillStyle = '#10151a'; g.fillRect(0, 0, S, S);
  const fx = Math.sin(st.yaw), fz = Math.cos(st.yaw), alpha = Math.atan2(fz, fx);
  if (st.mode === 'city') { const sc = S / (stat.width * 0.97); g.drawImage(stat, 0, 0, stat.width, stat.width, 0, 0, stat.width * sc, stat.width * sc); g.save(); g.scale(sc, sc); drawRoute(g, sc); g.restore(); const px = (st.pos.x - X0) * K * sc, pz = (st.pos.z - Z0) * K * sc; if (st.target) dot(g, (st.target.x - X0) * K * sc, (st.target.z - Z0) * K * sc, GC(), 6); g.save(); g.translate(px, pz); g.rotate(alpha + Math.PI / 2); arrowDraw(g, '#2f7bff'); g.restore(); }
  else {
    const R = 150, sc = (S / 2) / (R * K); g.translate(S / 2, S / 2); g.rotate(-Math.PI / 2 - alpha); g.scale(sc, sc); g.translate(-(st.pos.x - X0) * K, -(st.pos.z - Z0) * K); g.drawImage(stat, 0, 0); drawRoute(g, sc);
    if (st.target) { const tx = (st.target.x - X0) * K, tz = (st.target.z - Z0) * K; dot(g, tx, tz, GC(), 7 / sc); }
    g.setTransform(1, 0, 0, 1, 0, 0); g.translate(S / 2, S / 2); arrowDraw(g, '#2f7bff');
    if (st.target) { const dx = st.target.x - st.pos.x, dz = st.target.z - st.pos.z, d = hyp(dx, dz); if (d > R * 0.92) { const a2 = Math.atan2(dz, dx) - alpha - Math.PI / 2 + Math.PI / 2 * 0; const ang = Math.atan2(dz, dx) + (-Math.PI / 2 - alpha); g.save(); g.rotate(ang + Math.PI / 2); g.translate(0, -(S / 2 - 12)); g.fillStyle = GC(); g.strokeStyle = '#000'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -8); g.lineTo(8, 6); g.lineTo(-8, 6); g.closePath(); g.fill(); g.stroke(); g.restore(); } }
  }
  g.restore(); g.strokeStyle = '#ffffffcc'; g.lineWidth = 3; g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 3, 0, 7); g.stroke();
  if (st.mode === 'local') { g.save(); g.translate(S / 2, S / 2); g.rotate(-Math.PI / 2 - alpha + Math.PI / 2 * 0); g.fillStyle = '#fff'; g.font = 'bold 12px system-ui'; g.textAlign = 'center'; g.fillText('N', 0, 0); g.restore(); }
}
function drawBig(cv, st) {
  const g = cv.getContext('2d'), W = cv.width, H = cv.height, S = Math.min(W, H) * 0.96, ox = (W - S) / 2, oy = (H - S) / 2, sc = S / stat.width; g.fillStyle = '#0b0e12'; g.fillRect(0, 0, W, H);
  g.save(); g.translate(ox, oy); g.scale(sc, sc); g.drawImage(stat, 0, 0); drawRoute(g, sc);
  g.textAlign = 'center'; g.lineJoin = 'round'; city.areas.forEach((a) => { const x = (a.id === 'beach' ? 0 : a.c[0] * 64 - X0 * 0 - X0 * 0), z = a.id === 'beach' ? 262 : a.c[1] * 64; const px = ((a.id === 'beach' ? 0 : a.c[0] * 64) - X0) * K, pz = (z - Z0) * K; g.font = 'bold ' + 26 + 'px system-ui'; g.lineWidth = 6; g.strokeStyle = '#000c'; g.strokeText(a.name.toUpperCase(), px, pz); g.fillStyle = '#fff'; g.fillText(a.name.toUpperCase(), px, pz); });
  city.doors.forEach((d) => { if (['bank', 'home', 'friend', 'hospital', 'hotel', 'party', 'school', 'police', 'market'].includes(d.id)) dot(g, (d.x - X0) * K, (d.z - Z0) * K, '#fff', 5); });
  if (st.target) { const tx = (st.target.x - X0) * K, tz = (st.target.z - Z0) * K; dot(g, tx, tz, GC(), 11); }
  g.save(); g.translate((st.pos.x - X0) * K, (st.pos.z - Z0) * K); g.rotate(Math.atan2(Math.cos(st.yaw), Math.sin(st.yaw)) + Math.PI / 2); g.scale(2, 2); arrowDraw(g, '#2f7bff'); g.restore(); g.restore();
}
return { init, setRoute, update, drawMini, drawBig, bigToWorld, recolor, get route() { return route; }, snap };
})();
