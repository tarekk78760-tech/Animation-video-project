// Campaign documentary — Md. Rabiul Hossain (nephew of the late Farid Member)
// Requires ../lib/core.js, timings.js (L[n] = [start, end] for script line n), IMGS.uncle / IMGS.nephew.
const s_ = n => L[n][0], e_ = n => L[n][1];
const GOLD = '#f3cf7a', GOLD2 = '#d9a441', CREAM = '#fbf3e0';

// ---------- photos ----------
let UNCLE, NEPHEW, OFF, OCTX;
function prepare() {
  // uncle: crop face + shoulders, black & white with a warm memorial tone
  UNCLE = document.createElement('canvas'); UNCLE.width = 440; UNCLE.height = 600;
  let g = UNCLE.getContext('2d'); g.filter = 'grayscale(1) sepia(0.18) contrast(1.08) brightness(1.04)';
  g.drawImage(IMGS.uncle, 30, 120, 440, 600, 0, 0, 440, 600);
  // nephew: head + shoulders, colour
  NEPHEW = document.createElement('canvas'); NEPHEW.width = 700; NEPHEW.height = 800;
  g = NEPHEW.getContext('2d'); g.filter = 'contrast(1.04) saturate(1.05)';
  g.drawImage(IMGS.nephew, 65, 20, 700, 800, 0, 0, 700, 800);
  OFF = document.createElement('canvas'); OFF.width = 1080; OFF.height = 1920; OCTX = OFF.getContext('2d');
}
// draw a photo into a shape. shape: 'oval' (soft feathered edge) | 'round' (rounded rect with frame) | 'circle'
// kb: {z: zoom, dx, dy (fraction of size)} for a slow Ken Burns move
function photo(src, cx, cy, w, h, shape = 'round', o = {}) {
  const z = o.z || 1, dx = o.dx || 0, dy = o.dy || 0, a = o.alpha ?? 1;
  if (a <= 0) return;
  const sw = src.width, sh = src.height, cover = Math.max(w / sw, h / sh) * z;
  const iw = sw * cover, ih = sh * cover, ix = cx - iw / 2 + dx * w, iy = cy - ih / 2 + dy * h;
  if (shape === 'oval') {
    OCTX.setTransform(1, 0, 0, 1, 0, 0); OCTX.globalCompositeOperation = 'source-over'; OCTX.clearRect(0, 0, 1080, 1920);
    OCTX.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    OCTX.drawImage(src, ix, iy, iw, ih);
    OCTX.globalCompositeOperation = 'destination-in';
    OCTX.save(); OCTX.translate(cx, cy); OCTX.scale(w / 2, h / 2);
    const rg = OCTX.createRadialGradient(0, 0, 0, 0, 0, 1); rg.addColorStop(0, 'rgba(0,0,0,1)'); rg.addColorStop(o.feather ?? 0.72, 'rgba(0,0,0,1)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
    OCTX.fillStyle = rg; OCTX.beginPath(); OCTX.arc(0, 0, 1, 0, Math.PI * 2); OCTX.fill(); OCTX.restore();
    ctx.save(); ctx.globalAlpha *= a; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(OFF, 0, 0); ctx.restore();
    return;
  }
  ctx.save(); ctx.globalAlpha *= a;
  if (o.shadow !== false) { ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 12; rr(cx - w / 2, cy - h / 2, w, h, shape === 'circle' ? w / 2 : 18); ctx.fillStyle = '#000'; ctx.fill(); ctx.restore(); }
  ctx.save(); if (shape === 'circle') { ctx.beginPath(); ctx.arc(cx, cy, w / 2, 0, Math.PI * 2); } else rr(cx - w / 2, cy - h / 2, w, h, 18);
  ctx.clip(); ctx.drawImage(src, ix, iy, iw, ih);
  if (o.light) { const lg = ctx.createLinearGradient(cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2); lg.addColorStop(0, `rgba(255,220,150,${o.light})`); lg.addColorStop(0.6, 'rgba(255,220,150,0)'); ctx.fillStyle = lg; ctx.fillRect(cx - w / 2, cy - h / 2, w, h); }
  if (o.sweep !== undefined && o.sweep > 0 && o.sweep < 1) { const sx = cx - w / 2 + (w + 200) * o.sweep - 100; const sg = ctx.createLinearGradient(sx - 60, 0, sx + 60, 0); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,0.35)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = sg; ctx.fillRect(cx - w / 2, cy - h / 2, w, h); }
  ctx.restore();
  // frame
  ctx.lineWidth = o.frameW ?? 6; ctx.strokeStyle = o.frame || GOLD;
  if (shape === 'circle') { ctx.beginPath(); ctx.arc(cx, cy, w / 2, 0, Math.PI * 2); ctx.stroke(); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(cx, cy, w / 2 + 10, 0, Math.PI * 2); ctx.stroke(); }
  else { rr(cx - w / 2, cy - h / 2, w, h, 18); ctx.stroke(); ctx.lineWidth = 1.5; rr(cx - w / 2 - 10, cy - h / 2 - 10, w + 20, h + 20, 24); ctx.stroke(); }
  ctx.restore();
}

// ---------- text ----------
function title(s, x, y, size, color = GOLD, o = {}) {
  ctx.save(); ctx.shadowColor = o.glow || 'rgba(255,200,110,0.55)'; ctx.shadowBlur = o.blur ?? 22;
  txt(s, x, y, size, color, { weight: o.weight || 700 }); ctx.restore();
}
function reveal(t, t0, t1, fn, o = {}) { // soft fade + rise, the documentary way
  const a = env(t, t0, t1, o.f || 0.6); if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(0, (1 - eo(P(t, t0, t0 + 0.9))) * (o.rise ?? 24)); fn(); ctx.restore();
}
function divider(x, y, w, a = 1) { ctx.save(); ctx.globalAlpha *= a; const g = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0); g.addColorStop(0, 'rgba(243,207,122,0)'); g.addColorStop(0.5, GOLD); g.addColorStop(1, 'rgba(243,207,122,0)'); ctx.fillStyle = g; ctx.fillRect(x - w / 2, y - 1.5, w, 3); ctx.beginPath(); ctx.moveTo(x, y - 7); ctx.lineTo(x + 7, y); ctx.lineTo(x, y + 7); ctx.lineTo(x - 7, y); ctx.closePath(); ctx.fillStyle = GOLD; ctx.fill(); ctx.restore(); }

// ---------- atmosphere ----------
function sky(stops) { const g = ctx.createLinearGradient(0, 0, 0, H); stops.forEach(([p, c]) => g.addColorStop(p, c)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
function sun(x, y, r, core = '255,214,140', a = 1) { glow(x, y, r * 4, core, 0.35 * a); glow(x, y, r * 1.8, core, 0.6 * a); circ(x, y, r, `rgba(255,236,190,${a})`); }
const MOTES = (() => { const r = rng(12), a = []; for (let i = 0; i < 70; i++) a.push([r(), r(), 0.6 + r() * 2, r() * 6, 0.3 + r() * 0.7]); return a; })();
function motes(t, col = '255,220,150', a = 0.7, speed = 0.02) {
  for (const [u, v, r, p, s] of MOTES) {
    const x = (u * W + Math.sin(t * 0.3 + p) * 30) % W, y = ((v - t * speed * s) % 1 + 1) % 1 * H;
    const tw = 0.5 + 0.5 * Math.sin(t * 2 + p * 3);
    circ(x, y, r, `rgba(${col},${a * tw})`); if (r > 2) glow(x, y, r * 6, col, 0.15 * tw * a);
  }
}
function birds(t, x0, y0, n = 4, sp = 30) {
  for (let i = 0; i < n; i++) {
    const x = x0 + t * sp + i * 38, y = y0 + Math.sin(i * 2.1) * 26 + Math.sin(t + i) * 4, f = Math.sin(t * 8 + i) * 6;
    line([[x - 12, y - f], [x, y], [x + 12, y - f]], 2.5, 'rgba(25,20,30,0.75)');
  }
}
// ---------- silhouettes ----------
const SIL = '#1d1622';
function land(y, col, amp = 18, seed = 1, freq = 0.008) {
  ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 10) ctx.lineTo(x, y + Math.sin(x * freq + seed) * amp + Math.sin(x * freq * 2.7 + seed * 2) * amp * 0.4);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fillStyle = col; ctx.fill();
}
function palm(x, y, s, col = SIL, t = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.beginPath(); ctx.moveTo(-6, 0); ctx.quadraticCurveTo(10, -120, 4, -240); ctx.lineTo(12, -240); ctx.quadraticCurveTo(20, -120, 8, 0); ctx.closePath(); ctx.fillStyle = col; ctx.fill();
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI / 2 + (i - 3) * 0.48 + Math.sin(t * 1.2 + i) * 0.04;
    ctx.save(); ctx.translate(8, -240); ctx.rotate(a);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(60, -24, 120, 18); ctx.quadraticCurveTo(60, -6, 0, 6); ctx.closePath(); ctx.fill(); ctx.restore();
  }
  ctx.restore();
}
function hut(x, y, s, col = SIL, lit = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = col;
  ctx.fillRect(-60, -70, 120, 70);
  ctx.beginPath(); ctx.moveTo(-80, -66); ctx.lineTo(0, -120); ctx.lineTo(80, -66); ctx.closePath(); ctx.fill();
  if (lit > 0) { ctx.fillStyle = `rgba(255,200,110,${lit})`; ctx.fillRect(-36, -50, 22, 26); glow(-25, -37, 50, '255,200,110', 0.4 * lit); }
  ctx.restore();
}
function tree(x, y, s, col = SIL, grow = 1, t = 0) { // banyan-like
  if (grow <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = col;
  const g = grow;
  ctx.beginPath(); ctx.moveTo(-26 * g, 0); ctx.quadraticCurveTo(-14 * g, -120 * g, -8 * g, -230 * g); ctx.lineTo(10 * g, -230 * g); ctx.quadraticCurveTo(18 * g, -120 * g, 30 * g, 0); ctx.closePath(); ctx.fill();
  // branches
  ctx.strokeStyle = col; ctx.lineCap = 'round';
  for (const [bx, by, w] of [[-150, -300, 14], [150, -310, 14], [-60, -380, 10], [80, -390, 10], [-200, -250, 8], [210, -250, 8]]) { ctx.lineWidth = w * g; ctx.beginPath(); ctx.moveTo(0, -200 * g); ctx.quadraticCurveTo(bx * 0.4 * g, -260 * g, bx * g, by * g); ctx.stroke(); }
  // canopy: many small overlapping leaf clusters for a soft edge
  const r = rng(3);
  for (let i = 0; i < 90; i++) { const a = r() * Math.PI, d = Math.sqrt(r()); const x = Math.cos(a) * d * 250, y = -340 - Math.sin(a) * d * 210 + (r() - 0.5) * 40;
    circ(x * g + Math.sin(t * 0.8 + i) * 1.5, y * g, (18 + r() * 26) * g, col); }
  ctx.restore();
}
// silhouette person. feet at (x,y). o: {s, dir, walk (phase or null), cap, child, arms:{near:[x,y], far:[x,y]} rel. to shoulder, col}
function person(x, y, o = {}) {
  const s = o.s || 1, dir = o.dir || 1, col = o.col || SIL;
  ctx.save(); ctx.translate(x, y); ctx.scale(s * dir, s); ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineCap = 'round';
  const ph = o.walk, sw = ph == null ? 0 : Math.sin(ph), bob = ph == null ? 0 : Math.abs(Math.cos(ph)) * 3;
  const hipY = -92 + bob, shY = -152 + bob;
  // legs
  ctx.lineWidth = 15;
  ctx.beginPath(); ctx.moveTo(0, hipY); ctx.lineTo(sw * 22, -2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, hipY); ctx.lineTo(-sw * 22, -2); ctx.stroke();
  // panjabi (long tunic)
  ctx.beginPath(); ctx.moveTo(-14, shY - 4); ctx.quadraticCurveTo(-24, shY - 2, -22, shY + 14); ctx.quadraticCurveTo(-26, hipY, -24, hipY + 34); ctx.lineTo(24, hipY + 34); ctx.quadraticCurveTo(26, hipY, 22, shY + 14); ctx.quadraticCurveTo(24, shY - 2, 14, shY - 4); ctx.closePath(); ctx.fill();
  ctx.fillRect(-6, shY - 12, 14, 12); // neck
  // arms
  ctx.lineWidth = 11;
  const near = o.arms?.near || [sw * -16 + 6, 60], far = o.arms?.far || [sw * 16 - 6, 60];
  for (const [ax, ay] of [far, near]) { ctx.beginPath(); ctx.moveTo(0, shY + 8); ctx.quadraticCurveTo(ax * 0.4 + 4, shY + 8 + ay * 0.5, ax, shY + 8 + ay); ctx.stroke(); }
  // head + cap
  circ(2, shY - 22, 19, col);
  if (o.cap) { ctx.beginPath(); ctx.ellipse(2, shY - 36, 17, 9, 0, Math.PI, 0); ctx.fill(); }
  if (o.beard) { ctx.beginPath(); ctx.ellipse(8, shY - 8, 12, 10, 0, 0, Math.PI); ctx.fill(); }
  ctx.restore();
}
function lamp(x, y, s, t, on = 1) { // hurricane lantern
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (on > 0) { glow(0, 0, 220, '255,190,90', 0.55 * on); glow(0, 0, 70, '255,230,170', 0.8 * on); }
  ctx.strokeStyle = '#2a2018'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(0, -52, 22, Math.PI, 0); ctx.stroke();
  rr(-26, -36, 52, 10, 4); ctx.fillStyle = '#3a2c20'; ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, 0, 22, 30, 0, 0, Math.PI * 2); ctx.fillStyle = `rgba(255,${200 + 30 * on},140,${0.25 + 0.6 * on})`; ctx.fill(); ctx.stroke();
  const f = Math.sin(t * 13) * 2; ctx.beginPath(); ctx.ellipse(f * 0.3, 2, 6, 12 + f, 0, 0, Math.PI * 2); ctx.fillStyle = `rgba(255,240,190,${on})`; ctx.fill();
  rr(-28, 26, 56, 12, 4); ctx.fillStyle = '#3a2c20'; ctx.fill();
  ctx.restore();
}
function hand(x, y, s, rotA, col = '#c99872', sleeve = '#f4f1ea', flip = 1) { // stylised hand reaching (palm up)
  ctx.save(); ctx.translate(x, y); ctx.rotate(rotA); ctx.scale(s * flip, s);
  rr(-260, -34, 200, 68, 30); ctx.fillStyle = sleeve; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-70, -26); ctx.quadraticCurveTo(-20, -40, 30, -22); ctx.quadraticCurveTo(70, -18, 78, -2); ctx.quadraticCurveTo(70, 12, 30, 10);
  ctx.quadraticCurveTo(0, 30, -70, 26); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-10, -30); ctx.quadraticCurveTo(20, -60, 44, -46); ctx.quadraticCurveTo(30, -30, 10, -22); ctx.fill(); ctx.stroke(); // thumb
  ctx.restore();
}

// ================= scenes =================
// 1–3: a man walks away at dusk; memories rise
function sDusk(t) {
  sky([[0, '#2a2140'], [0.45, '#b4566a'], [0.62, '#f0a36a'], [0.75, '#f6c789'], [1, '#3a2433']]);
  sun(360, 760 + t * 6, 90, '255,190,120');
  birds(t, 80, 380, 5, 22);
  land(820, '#4a2c3c', 14, 2); land(860, '#2e1d2a', 10, 5);
  palm(80, 860, 0.9, '#2e1d2a', t); palm(640, 870, 0.7, '#2e1d2a', t); hut(560, 865, 0.6, '#2e1d2a', 0.6);
  // path to the horizon
  ctx.beginPath(); ctx.moveTo(240, H); ctx.quadraticCurveTo(330, 980, 352, 860); ctx.lineTo(368, 860); ctx.quadraticCurveTo(420, 980, 560, H); ctx.closePath(); ctx.fillStyle = '#6a4048'; ctx.fill();
  land(1120, SIL, 8, 9);
  // the man walking away (gets smaller)
  const k = P(t, 0, e_(3) + 1), py = lerp(1150, 900, eo(k)), ps = lerp(1.3, 0.42, eo(k));
  person(lerp(380, 362, k), py, { s: ps, dir: 1, walk: t * 5.5, cap: true, col: SIL });
  // memories rising as light
  if (t > s_(2) - 0.2) for (let i = 0; i < 14; i++) {
    const t0 = s_(2) - 0.2 + i * 0.25, u = P(t, t0, t0 + 4); if (u <= 0) continue;
    const x = 362 + Math.sin(i * 2.3) * (40 + u * 160), y = lerp(900, 300, eo(u));
    glow(x, y, 26, '255,220,150', 0.8 * (1 - u)); circ(x, y, 4, `rgba(255,240,200,${1 - u})`);
  }
  reveal(t, s_(2) + 0.3, e_(2) + 0.3, () => { title('স্মৃতি', 220, 420, 44, CREAM); title('ভালোবাসা', 500, 480, 44, CREAM); });
  reveal(t, s_(3) + 0.4, e_(3) + 0.8, () => { title('আদর্শ', 360, 300, 96); divider(360, 370, 260); });
  motes(t, '255,210,150', 0.5);
  tint('#1a0f1e', 0.15 + 0.25 * P(t, e_(3) - 0.5, e_(3) + 0.7));
}
// 4–5: pages of history, and a place in the heart
const HEART = (() => { const a = []; for (let i = 0; i < 90; i++) { const th = i / 90 * Math.PI * 2; a.push([16 * Math.pow(Math.sin(th), 3), -(13 * Math.cos(th) - 5 * Math.cos(2 * th) - 2 * Math.cos(3 * th) - Math.cos(4 * th))]); } return a; })();
function sBook(t) {
  sky([[0, '#140e14'], [1, '#2a1a16']]);
  glow(360, 760, 520, '255,180,100', 0.25);
  const lift = sm(P(t, s_(5) - 0.4, s_(5) + 0.6));
  // open book
  ctx.save(); ctx.translate(360, lerp(780, 900, lift)); ctx.scale(lerp(1, 0.8, lift), lerp(1, 0.8, lift));
  ctx.fillStyle = '#4a2a1c'; rr(-290, -20, 580, 210, 14); ctx.fill();
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(side * 140, -40, side * 270, -10); ctx.lineTo(side * 270, 170); ctx.quadraticCurveTo(side * 140, 140, 0, 180); ctx.closePath();
    const g = ctx.createLinearGradient(0, 0, side * 270, 0); g.addColorStop(0, '#d9c8a6'); g.addColorStop(0.15, '#f3e8cf'); g.addColorStop(1, '#efe0bf'); ctx.fillStyle = g; ctx.fill();
    for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.moveTo(side * 40, 18 + i * 17); ctx.quadraticCurveTo(side * 140, -16 + i * 17, side * (230 - (i % 3) * 30), 8 + i * 17); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(90,60,40,.35)'; ctx.stroke(); }
  }
  // a page turning
  const pg = ((t - s_(4)) * 0.8) % 1; if (t > s_(4) - 0.3 && t < s_(5)) { const a = pg * Math.PI; ctx.save(); ctx.scale(Math.cos(a), 1); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(140, -40 - Math.sin(a) * 30, 270, -10); ctx.lineTo(270, 170); ctx.quadraticCurveTo(140, 140, 0, 180); ctx.closePath(); ctx.fillStyle = Math.cos(a) > 0 ? '#f6ecd6' : '#e6d6b4'; ctx.fill(); ctx.restore(); }
  ctx.restore();
  reveal(t, s_(4) + 0.2, e_(4) + 0.2, () => title('ইতিহাসের পাতায়', 360, 360, 56, CREAM));
  // particles fly up from the book and form a heart
  const hk = P(t, s_(5) - 0.3, s_(5) + 1.6);
  if (hk > 0) {
    const pulse = 1 + 0.04 * Math.sin(t * 5);
    HEART.forEach(([hx, hy], i) => {
      const k = eo(clamp(hk * 1.3 - (i % 12) * 0.025)); const sx = 360 + Math.sin(i * 7.1) * 200, sy = 860;
      const x = lerp(sx, 360 + hx * 15 * pulse, k), y = lerp(sy, 470 + hy * 15 * pulse, k);
      glow(x, y, 14, '255,120,110', 0.5); circ(x, y, 3, '#ffd8c8');
    });
    glow(360, 470, 260 * hk, '255,120,100', 0.25 * hk);
    reveal(t, s_(5) + 0.4, e_(5) + 0.6, () => title('মানুষের হৃদয়ে', 360, 760, 54, '#ffe2cf', { glow: 'rgba(255,140,120,.6)' }));
  }
  motes(t, '255,200,140', 0.4);
}
// 6–8: the late Farid Member
function sUncle(t) {
  const a = s_(6);
  sky([[0, '#18141a'], [1, '#2b2320']]);
  glow(360, 520, 520, '255,210,150', 0.22);
  const z = lerp(1.0, 1.08, P(t, a - 0.5, e_(8) + 1));
  photo(UNCLE, 360, 520, 470, 640, 'oval', { z, dy: lerp(0.0, -0.02, P(t, a, e_(8))), alpha: P(t, a - 0.6, a + 0.6), feather: 0.68 });
  reveal(t, a + 0.3, e_(8) + 1.2, () => {
    txt('মরহুম', 360, 860, 36, '#d9cfc0', { weight: 600 });
    title('ফরিদ মেম্বার', 360, 920, 76);
    divider(360, 975, 300);
  }, { rise: 18 });
  motes(t, '255,220,170', 0.45, 0.012);
}
function chips(t) {
  ['পরিচয়', 'পরিবার', 'অসংখ্য স্মৃতি'].forEach((w, i) => {
    const t0 = [s_(7) + 0.9, s_(8) + 0.1, s_(8) + 1.0][i];
    reveal(t, t0, e_(8) + 1.2, () => { ctx.save(); ctx.translate(150 + i * 210, 1040); ctx.lineWidth = 2; pill(w, 0, 0, 34, 'rgba(255,240,210,0.12)', CREAM, { lw: 0 }); ctx.restore(); }, { rise: 14 });
  });
}
// 9: he is no longer among us — the empty chair
function sAbsent(t) {
  const a = s_(9);
  sky([[0, '#0c1020'], [1, '#1a1e2c']]);
  // window with moonlight
  ctx.fillStyle = '#26304a'; rr(400, 180, 220, 300, 6); ctx.fill();
  glow(510, 280, 160, '200,215,255', 0.35); circ(540, 260, 32, '#e8eeff');
  line([[510, 180], [510, 480]], 6, '#0c1020'); line([[400, 330], [620, 330]], 6, '#0c1020');
  // light beam to the floor
  ctx.beginPath(); ctx.moveTo(400, 480); ctx.lineTo(620, 480); ctx.lineTo(480, 1100); ctx.lineTo(160, 1100); ctx.closePath(); ctx.fillStyle = 'rgba(190,205,255,0.08)'; ctx.fill();
  ctx.fillStyle = '#121624'; ctx.fillRect(0, 1000, W, 280);
  // empty chair
  ctx.save(); ctx.translate(300, 1000); ctx.fillStyle = '#05070d'; ctx.strokeStyle = 'rgba(190,205,255,0.35)'; ctx.lineWidth = 2;
  ctx.fillRect(-70, -150, 150, 18); ctx.fillRect(-70, -150, 14, 150); ctx.fillRect(64, -150, 14, 150); ctx.fillRect(64, -330, 16, 200); ctx.fillRect(-70, -132, 10, 0);
  for (let i = 0; i < 4; i++) ctx.fillRect(66, -320 + i * 44, -0, 0);
  ctx.fillRect(66, -330, 16, 200); ctx.fillRect(-58, -330, 136, 16); ctx.fillRect(-58, -330, 12, 180);
  ctx.restore();
  // framed photo on the wall, fading
  photo(UNCLE, 200, 360, 150, 200, 'round', { alpha: 0.85 * (1 - P(t, e_(9) - 0.3, e_(9) + 0.6)), frame: '#8a7a60', frameW: 4, shadow: false });
  motes(t, '200,215,255', 0.35, 0.008);
  tint('#000', 0.15);
}
// 10–13: memory passes into the nephew; dawn
function sLegacy(t) {
  const dawn = P(t, s_(10), e_(13));
  sky([[0, lerp2('#141a2e', '#2c3f6e', dawn)], [0.6, lerp2('#3a2c3a', '#f0a36a', dawn)], [1, lerp2('#1a1420', '#6a3a30', dawn)]]);
  sun(580, lerp(1200, 1000, eo(dawn)), 70, '255,200,130', dawn);
  land(1060, '#1d1622', 12, 3);
  // uncle (top-left, b/w) -> light ribbon -> nephew (colour)
  photo(UNCLE, 180, 250, 220, 280, 'oval', { alpha: env(t, s_(10) - 0.4, e_(13) + 1), z: 1.02, feather: 0.6 });
  const rib = P(t, s_(11), s_(12) + 0.8);
  if (rib > 0) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 22; i++) { const u = clamp(rib * 1.2 - i * 0.02); if (u <= 0) continue; const k = (i / 22 + t * 0.25) % 1; const x = lerp(230, 380, k), y = lerp(330, 470, k) + Math.sin(k * 6 + t * 3) * 30; glow(x, y, 22, '255,210,140', 0.5 * u); }
    ctx.restore();
  }
  const nk = P(t, s_(12) - 0.2, s_(12) + 1.0);
  photo(NEPHEW, 400, 600, 340, 390, 'round', { alpha: nk, z: lerp(1.08, 1.0, eo(nk)), light: 0.2, sweep: P(t, s_(13), s_(13) + 1.2) });
  reveal(t, s_(12) + 0.2, s_(13) - 0.75, () => txt('তাঁরই ভাতিজা', 400, 850, 38, CREAM, { weight: 600 }), { rise: 12 });
  reveal(t, s_(13) - 0.05, e_(13) + 1.0, () => { txt('মোহাম্মদ', 360, 870, 40, CREAM, { weight: 600 }); title('রবিউল হোসেন', 360, 932, 78); divider(360, 990, 320); }, { rise: 18 });
  reveal(t, s_(10) + 0.1, s_(12) - 0.2, () => { const words = ['স্মৃতি', 'আদর্শ', 'দায়িত্ববোধ']; words.forEach((w, i) => { const t0 = [s_(10) + 0.4, s_(10) + 1.2, s_(11) + 0.6][i]; ctx.save(); ctx.globalAlpha *= P(t, t0, t0 + 0.5); title(w, 360 + (i - 1) * 200, 760, 42, CREAM); ctx.restore(); }); });
  motes(t, '255,220,160', 0.5);
}
function lerp2(a, b, k) { const p = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); const A = p(a), B = p(b); return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], k))).join(',')})`; }
// 14–17: carrying the lamp forward
function sLamp(t) {
  sky([[0, '#1a1214'], [1, '#2e1c16']]);
  const pass = eo(P(t, s_(15), s_(16) + 0.6));
  glow(360, 620, 420, '255,170,80', 0.18 + 0.12 * pass);
  // older hand from the left gives, younger hand from the right receives
  land(1060, '#0e0a0c', 6, 2);
  // the elder (uncle) offers the lamp; the young man receives it. The elder slowly fades into light.
  const S = 2.1, reach = 0.5 + 0.5 * pass;
  ctx.save(); ctx.globalAlpha *= 1 - 0.55 * P(t, s_(16) + 0.6, e_(17) + 0.6);
  person(170, 1060, { s: S, dir: 1, cap: true, beard: true, col: '#0a0708', arms: { near: [62, -6], far: [-8, 60] } });
  ctx.restore();
  person(560, 1060, { s: S, dir: -1, col: '#0a0708', arms: { near: [lerp(40, 66, reach), lerp(40, -6, reach)], far: [-8, 60] } });
  const hy = 1060 + (-152 + 8 - 6) * S, hx = lerp(170 + 62 * S, 560 - 66 * S, pass);
  lamp(hx, hy + 58 * 1.1 + Math.sin(t * 2) * 2, 1.1, t, 0.6 + 0.4 * P(t, s_(16), s_(17)));
  reveal(t, s_(14) + 0.3, e_(15) + 0.2, () => { title('চাচার রেখে যাওয়া আদর্শ', 360, 250, 46, CREAM); });
  reveal(t, s_(15) + 0.1, s_(16) - 0.1, () => { txt('শুধু মুখে নয়', 360, 340, 40, '#d8cfc4', { weight: 600 }); });
  reveal(t, s_(16) + 0.1, e_(17) + 0.8, () => { title('কাজের মাধ্যমে', 360, 330, 54, CREAM); });
  reveal(t, s_(17), e_(17) + 0.8, () => { title('প্রকৃত সম্মান', 360, 960, 72); divider(360, 1020, 300); });
  motes(t, '255,200,130', 0.5);
}
// 18–22: politics means standing with people
function villagers(t, list) { list.forEach(p => person(p[0], p[1], Object.assign({ s: p[2], dir: p[3] }, p[4] || {}))); }
function sPeople(t) {
  const a = s_(18), b = s_(19);
  const morning = P(t, b - 0.5, e_(22));
  sky([[0, lerp2('#3a4a72', '#8fb4d9', morning)], [0.55, lerp2('#e9a27a', '#fbe0b0', morning)], [1, '#5a3a2a']]);
  sun(560, lerp(880, 760, morning), 70, '255,215,150');
  birds(t, 40, 300, 5, 18);
  land(860, '#6f7a4a', 10, 4); // paddy field
  for (let i = 0; i < 40; i++) { const x = (i * 19) % W, y = 880 + (i % 5) * 26; line([[x, y], [x - 4, y - 14]], 2, 'rgba(60,80,30,.6)'); line([[x, y], [x + 5, y - 12]], 2, 'rgba(60,80,30,.6)'); }
  palm(60, 900, 1.0, '#2b2228', t); palm(660, 880, 0.8, '#2b2228', t); hut(140, 880, 0.55, '#2b2228', 0.3);
  land(1080, '#241b20', 8, 7);
  // 18: just a chair labelled "পদ" -> dissolves
  if (t < b + 0.4) {
    const k = 1 - P(t, e_(18) - 0.3, b + 0.4);
    ctx.save(); ctx.globalAlpha = k; tint('#0d0b12', 0.75 * k);
    glow(360, 700, 260, '255,240,210', 0.35);
    ctx.fillStyle = '#e8dcc6'; ctx.fillRect(290, 640, 140, 18); ctx.fillRect(296, 658, 12, 150); ctx.fillRect(412, 658, 12, 150); ctx.fillRect(412, 470, 14, 190); ctx.fillRect(300, 470, 126, 16); ctx.fillRect(300, 470, 12, 170);
    pill('পদ', 360, 560, 34, GOLD, '#1d1622', { lw: 0 });
    title('শুধু একটি পদ নয়', 360, 330, 52, CREAM);
    ctx.restore();
  }
  // the candidate among people
  const ck = P(t, b - 0.2, b + 0.8);
  if (ck > 0) {
    ctx.save(); ctx.globalAlpha = ck;
    const walkOut = P(t, s_(22), e_(22) + 1);
    const cx = lerp(360, 470, eo(walkOut));
    villagers(t, [[150, 1090, 1.05, 1, { cap: true, beard: true, arms: { near: [10, 70], far: [-6, 64] } }], [235, 1100, 0.8, 1, {}], [560, 1095, 1.0, -1, { cap: true }], [640, 1100, 0.7, -1, {}]]);
    const listen = env(t, s_(20) - 0.1, s_(21) + 0.3), comfort = env(t, s_(21), e_(21) + 0.2);
    person(cx, 1110, { s: 1.25, dir: listen > 0.5 ? -1 : 1, walk: walkOut > 0 && walkOut < 1 ? t * 5 : null, col: '#151018',
      arms: comfort > 0.5 ? { near: [-90, -6], far: [-10, 60] } : { near: [14, 64], far: [-10, 62] } });
    ctx.restore();
    // speech/heart glyphs
    if (listen > 0) { ctx.save(); ctx.globalAlpha = listen; for (let i = 0; i < 3; i++) circ(205 + i * 22, 880 - Math.sin(t * 6 + i) * 4, 6, CREAM); ctx.restore(); }
    if (comfort > 0) { ctx.save(); ctx.globalAlpha = comfort; glow(300, 900, 90, '255,150,140', 0.5); ctx.restore(); }
  }
  // the three meanings
  const items = [[s_(19), 'মানুষের পাশে দাঁড়ানো'], [s_(20), 'মানুষের কথা শোনা'], [s_(21), 'সুখে-দুঃখে পাশে থাকা']];
  reveal(t, b - 0.1, e_(22) + 1, () => { txt('রাজনীতি মানে', 360, 200, 40, '#fff8e8', { weight: 600 }); divider(360, 240, 240); });
  items.forEach(([t0, w], i) => reveal(t, t0 + 0.1, e_(22) + 1, () => { ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 12; txt(w, 360, 300 + i * 62, 42, i === items.findIndex(x => t >= x[0] && t < (items[items.indexOf(x) + 1]?.[0] ?? 999)) ? '#fff2c8' : '#fffaf0'); ctx.restore(); }, { rise: 14 }));
  reveal(t, s_(22) + 0.2, e_(22) + 1, () => pill('এই প্রত্যয়ে এগিয়ে চলা', 360, 520, 34, GOLD, '#1d1622', { lw: 0 }));
  motes(t, '255,235,190', 0.35);
}
// 23–25: candidate card
function sCard(t) {
  const a = s_(23);
  sky([[0, '#0f1a2e'], [0.6, '#1f2c48'], [1, '#0b0f1a']]);
  rays(360, 520, 900, t * 0.4, 'rgba(255,220,150,0.05)', 18);
  glow(360, 520, 420, '255,210,140', 0.25);
  const k = eo(P(t, a - 0.4, a + 0.8));
  photo(NEPHEW, 360, 450, 420, 480, 'round', { alpha: k, z: lerp(1.1, 1.0, k) + 0.02 * P(t, a, e_(25)), light: 0.15, sweep: P(t, s_(25), s_(25) + 1.4) });
  const info = [[s_(23), '৭ নং মোকাম ইউনিয়ন', 36, CREAM], [s_(24) - 0.1, '৭ নং ওয়ার্ড', 40, CREAM], [s_(24) + 1.0, 'মেম্বার পদপ্রার্থী', 44, GOLD]];
  info.forEach(([t0, s, sz, c], i) => reveal(t, t0, e_(25) + 1, () => txt(s, 360, 750 + i * 56, sz, c, { weight: 700 }), { rise: 14 }));
  reveal(t, s_(25) - 0.1, e_(25) + 1, () => { divider(360, 912, 380); txt('মোহাম্মদ', 360, 952, 36, CREAM, { weight: 600 }); title('রবিউল হোসেন', 360, 1010, 70); }, { rise: 14 });
  motes(t, '255,220,160', 0.45);
}
// 26–28: the uncle in the sky, the path ahead at dawn
function sPath(t) {
  const a = s_(26);
  const k = P(t, a, e_(28));
  sky([[0, '#4a5a86'], [0.5, '#e8a07a'], [0.72, '#fbd9a0'], [1, '#3a2a2a']]);
  photo(UNCLE, 360, 300, 380, 470, 'oval', { alpha: 0.42 * env(t, a - 0.6, e_(28) + 1), z: 1.05 + 0.04 * k, feather: 0.55 });
  sun(360, 820, 80, '255,210,140');
  land(840, '#7a5a5a', 10, 1); land(880, '#4a3238', 8, 6);
  ctx.beginPath(); ctx.moveTo(180, H); ctx.quadraticCurveTo(320, 1000, 352, 870); ctx.lineTo(368, 870); ctx.quadraticCurveTo(410, 1000, 600, H); ctx.closePath(); ctx.fillStyle = '#c98a6a'; ctx.fill();
  // glowing footsteps ahead
  for (let i = 0; i < 8; i++) { const u = i / 8, y = lerp(1180, 900, u), x = 360 + Math.sin(i * 1.7) * 6 + (i % 2 ? 10 : -10) * (1 - u); const on = P(t, s_(28) + i * 0.25, s_(28) + i * 0.25 + 0.3); if (on > 0) { glow(x, y, 26 * (1 - u * 0.6), '255,220,150', 0.7 * on); ctx.save(); ctx.globalAlpha = on; ctx.beginPath(); ctx.ellipse(x, y, 7 * (1 - u * 0.6), 12 * (1 - u * 0.6), 0, 0, Math.PI * 2); ctx.fillStyle = '#fff1d0'; ctx.fill(); ctx.restore(); } }
  palm(70, 900, 0.9, '#2b2228', t); palm(650, 910, 0.75, '#2b2228', t);
  const wk = P(t, s_(27), e_(28) + 1);
  person(lerp(372, 362, wk), lerp(1200, 1000, eo(wk)), { s: lerp(1.2, 0.75, eo(wk)), dir: 1, walk: wk > 0 && wk < 1 ? t * 5 : null, col: '#1d1622' });
  reveal(t, s_(27) + 0.3, e_(28) + 0.8, () => { title('তাঁর দেখানো পথে', 360, 620, 54, '#fff4dc', { glow: 'rgba(120,60,30,.6)' }); });
  motes(t, '255,230,180', 0.4);
}
// 29–31: what endures — a tree and generations
function sTree(t) {
  const a = s_(29);
  sky([[0, '#f0b27a'], [0.55, '#fbe2b5'], [1, '#6a4a32']]);
  sun(560, 520, 70, '255,225,170');
  land(960, '#6a5a3a', 8, 2);
  const g = sm(P(t, a - 0.3, s_(30) + 1.5));
  tree(270, 980, 1.05, '#2e2420', 0.15 + 0.85 * g, t);
  land(1000, '#2e2420', 6, 8);
  const gen = [[s_(31), 500, 0.95, { cap: true, beard: true }], [s_(31) + 0.5, 580, 1.05, {}], [s_(31) + 1.0, 650, 0.62, {}]];
  gen.forEach(([t0, x, sc, o]) => { const k = P(t, t0, t0 + 0.6); if (k > 0) { ctx.save(); ctx.globalAlpha = k; person(x, 1000, Object.assign({ s: sc, dir: -1, col: '#2e2420' }, o)); ctx.restore(); } });
  reveal(t, s_(30) + 0.3, e_(31) + 1, () => { title('ভালো কাজ ও আদর্শ', 360, 240, 52, '#4a2a18', { glow: 'rgba(255,240,200,.8)' }); });
  reveal(t, s_(31) + 0.2, e_(31) + 1, () => { txt('প্রজন্মের পর প্রজন্ম', 360, 312, 42, '#3a2414', { weight: 700 }); });
  birds(t, 120, 420, 3, 16);
  motes(t, '255,240,200', 0.35);
}
// 32–36: final
function sFinal(t) {
  const a = s_(32);
  sky([[0, '#0f1a2e'], [0.65, '#24324f'], [1, '#0b0f1a']]);
  rays(360, 600, 1000, t * 0.3, 'rgba(255,220,150,0.05)', 20);
  glow(400, 620, 460, '255,205,140', 0.25);
  // uncle small, top-left
  photo(UNCLE, 150, 220, 190, 240, 'oval', { alpha: P(t, a - 0.4, a + 0.6), feather: 0.62 });
  reveal(t, a, 999, () => { txt('মরহুম', 150, 352, 24, '#d9cfc0', { weight: 600 }); txt('ফরিদ মেম্বার', 150, 384, 30, GOLD, { weight: 700 }); });
  // light from uncle to nephew
  const lk = P(t, a + 0.6, s_(33) + 0.6);
  if (lk > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 16; i++) { const k = ((i / 16) + t * 0.2) % 1; glow(lerp(210, 330, k), lerp(290, 400, k), 18, '255,210,140', 0.4 * lk); } ctx.restore(); }
  reveal(t, a + 0.4, 999, () => txt('ভাতিজা', 450, 200, 30, CREAM, { weight: 600 }));
  const nk = eo(P(t, a + 0.2, s_(33) + 0.4));
  photo(NEPHEW, 450, 450, 360, 420, 'round', { alpha: nk, z: 1.02, light: 0.15, sweep: P(t, s_(33), s_(33) + 1.2) });
  reveal(t, s_(33) - 0.1, 999, () => { txt('মোহাম্মদ', 360, 728, 34, CREAM, { weight: 600 }); title('রবিউল হোসেন', 360, 784, 68); divider(360, 834, 360); }, { rise: 14 });
  reveal(t, s_(34), 999, () => txt('চাচার আদর্শকে ধারণ করে', 360, 884, 36, '#fff4dc', { weight: 600 }), { rise: 12 });
  reveal(t, s_(35), 999, () => txt('মানুষের ভালোবাসা ও দোয়া নিয়ে', 360, 932, 36, '#fff4dc', { weight: 600 }), { rise: 12 });
  reveal(t, s_(36), 999, () => { pill('মেম্বার পদপ্রার্থী · ৭ নং ওয়ার্ড', 360, 996, 30, GOLD, '#1d1622', { lw: 0 }); txt('৭ নং মোকাম ইউনিয়ন', 360, 1048, 28, CREAM, { weight: 600 }); }, { rise: 12 });
  motes(t, '255,220,160', 0.5);
}

const SCENES = [
  [0, sDusk],
  [s_(4) - 0.4, sBook, 0.9],
  [s_(6) - 0.5, (t) => { sUncle(t); chips(t); }, 0.9],
  [s_(9) - 0.3, sAbsent, 0.8],
  [s_(10) - 0.3, sLegacy, 0.9],
  [s_(14) - 0.3, sLamp, 0.8],
  [s_(18) - 0.3, sPeople, 0.8],
  [s_(23) - 0.3, sCard, 0.8],
  [s_(26) - 0.3, sPath, 0.9],
  [s_(29) - 0.3, sTree, 0.9],
  [s_(32) - 0.3, sFinal, 0.9],
];
window.prepare = prepare;
window.render = makeRender({ SCENES, SUBS, DUR, sub: { style: 'doc', y: 1170, size: 38 }, mark: false, grade: { grain: 0.06, vignette: 0.45 } });
window.DUR = DUR;
