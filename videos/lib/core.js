// Shared drawing engine for TR Universe 0.1 shorts.
// Logical canvas 720x1280, rendered at 1.5x (1080x1920). Scripts define SCENES, SUBS, DUR and call setup().
const W = 720, H = 1280, SCALE = 1.5;
const cv = document.getElementById('c'), ctx = cv.getContext('2d');
const INK = '#1e1a16', FLOOR = 1000;
const FONT = 'HS, "Hind Siliguri", sans-serif';
const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
const bn = s => String(s).replace(/\d/g, d => BN_DIGITS[d]);

// ---------- math ----------
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const P = (t, a, b) => clamp((t - a) / (b - a));
const sm = x => x * x * (3 - 2 * x);
const eo = x => 1 - Math.pow(1 - x, 3);
const ei = x => x * x * x;
const back = x => { const c1 = 1.9, c3 = c1 + 1; return x <= 0 ? 0 : x >= 1 ? 1 : 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const L2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const rot = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
// envelope: 0 before a, rises over fade, holds, falls after b
const env = (t, a, b, f = 0.3) => P(t, a, a + f) * (1 - P(t, b, b + f));

// ---------- primitives ----------
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function line(pts, w = 5, c = INK) { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.lineWidth = w; ctx.strokeStyle = c; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); }
function circ(x, y, r, fill, stroke, w = 5) { ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.lineWidth = w; ctx.strokeStyle = stroke; ctx.stroke(); } }
function box(x, y, w, h, fill, r = 8, lw = 4, stroke = INK) { rr(x, y, w, h, r); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); } }
function txt(s, x, y, size, color, o = {}) {
  ctx.save();
  ctx.font = `${o.weight || 700} ${size}px ${FONT}`;
  ctx.textAlign = o.align || 'center'; ctx.textBaseline = 'middle';
  if (o.stroke) { ctx.lineJoin = 'round'; ctx.lineWidth = o.sw || size * 0.18; ctx.strokeStyle = o.stroke; ctx.strokeText(s, x, y); }
  ctx.fillStyle = color; ctx.fillText(s, x, y);
  ctx.restore();
}
function pill(s, x, y, size, bg, fg = INK, o = {}) {
  ctx.save(); ctx.font = `${o.weight || 700} ${size}px ${FONT}`;
  const w = ctx.measureText(s).width + size * 1.2, h = size * 1.6; ctx.restore();
  box(x - w / 2, y - h / 2, w, h, bg, h / 2, o.lw ?? 4);
  txt(s, x, y + size * 0.05, size, fg, o);
}
function pop(t, t0, t1, fn, x, y, o = {}) {
  if (t < t0 || t > t1 + 0.35) return;
  const k = back(P(t, t0, t0 + (o.dur || 0.45))), out = 1 - P(t, t1, t1 + 0.35);
  ctx.save(); ctx.globalAlpha *= clamp(P(t, t0, t0 + 0.2)) * out;
  ctx.translate(x, y); const s = lerp(o.from ?? 0.4, 1, k); ctx.scale(s, s); fn(); ctx.restore();
}
function fadeIn(t, t0, t1, fn, o = {}) {
  const a = env(t, t0, t1, o.f || 0.4); if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; if (o.rise) ctx.translate(0, (1 - eo(P(t, t0, t0 + 0.5))) * o.rise); fn(); ctx.restore();
}
function star(x, y, r, c) { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r2 = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * r2, y + Math.sin(a) * r2); } ctx.closePath(); ctx.fillStyle = c; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke(); }
function check(x, y, s, c = '#2e9e5b', w = 7) { line([[x - s, y], [x - s * 0.3, y + s * 0.7], [x + s, y - s * 0.8]], w, c); }
function cross(x, y, s, c = '#e04848', w = 10) { line([[x - s, y - s], [x + s, y + s]], w, c); line([[x + s, y - s], [x - s, y + s]], w, c); }
function arrow(x1, y1, x2, y2, c = INK, w = 5, dash) {
  ctx.save(); if (dash) ctx.setLineDash(dash); line([[x1, y1], [x2, y2]], w, c); ctx.restore();
  const a = Math.atan2(y2 - y1, x2 - x1), h = 16;
  line([[x2 - Math.cos(a - 0.5) * h, y2 - Math.sin(a - 0.5) * h], [x2, y2], [x2 - Math.cos(a + 0.5) * h, y2 - Math.sin(a + 0.5) * h]], w, c);
}
function glow(x, y, r, c = '255,220,120', a = 0.6) { if (r <= 0) return; const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
function rays(x, y, r, t, c = 'rgba(255,230,150,0.35)', n = 14) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(t * 0.25); ctx.fillStyle = c;
  for (let i = 0; i < n; i++) { ctx.rotate(Math.PI * 2 / n); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(r, -r * 0.12); ctx.lineTo(r, r * 0.12); ctx.closePath(); ctx.fill(); }
  ctx.restore();
}
function cam(z, cx, cy, fn, dx = 0, dy = 0) { ctx.save(); ctx.translate(cx + dx, cy + dy); ctx.scale(z, z); ctx.translate(-cx, -cy); fn(); ctx.restore(); }
function shake(t, amt) { return [Math.sin(t * 61) * amt, Math.cos(t * 47) * amt]; }
function tint(c, a, mode = 'source-over') { if (a <= 0) return; ctx.save(); ctx.globalCompositeOperation = mode; ctx.globalAlpha = a; ctx.fillStyle = c; ctx.fillRect(0, 0, W, H); ctx.restore(); }
function bolt(x1, y1, x2, y2, seed, c = '#9fe3ff', w = 4) {
  const r = rng(seed), pts = [[x1, y1]], n = 8;
  for (let i = 1; i < n; i++) { const k = i / n; pts.push([lerp(x1, x2, k) + (r() - 0.5) * 40, lerp(y1, y2, k) + (r() - 0.5) * 40]); }
  pts.push([x2, y2]);
  ctx.save(); ctx.shadowColor = c; ctx.shadowBlur = 18; line(pts, w + 4, 'rgba(160,230,255,.35)'); line(pts, w, c); line(pts, 1.5, '#fff'); ctx.restore();
}

// ---------- character ----------
function ik(a, b, l1, l2, bend) {
  let dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy);
  const L = l1 + l2 - 0.5;
  if (d > L) { b = [a[0] + dx / d * L, a[1] + dy / d * L]; d = L; }
  const ang = Math.atan2(dy, dx) + bend * Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  return [[a[0] + Math.cos(ang) * l1, a[1] + Math.sin(ang) * l1], b];
}
// o: {x,y hip, s, lean, dir(-1 faces left/+1 right), face(-1..1), look:[x,y], mood, hands:[near,far], feet:[near,far] (hip-relative),
//     t, seed, suit:'#color', hair:'tesla'|'edison'|'old', stache, bowtie, tie, tears(0..1), sweat, headphones, holding:fn(ctx at near hand)}
function drawChar(o) {
  const t = o.t || 0, dir = o.dir || -1, lean = o.lean || 0;
  const breath = Math.sin(t * 2.4 + (o.seed || 0)) * 2;
  ctx.save(); ctx.translate(o.x, o.y); ctx.scale((o.s || 1) * (o.flip ? -1 : 1), o.s || 1);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const head = rot(0, -150 - 56 - breath + (o.slump || 0), lean);
  const sh = rot(0, -118 - breath + (o.slump || 0) * 0.6, lean);
  const hip = [0, 6];
  const kb = o.kneeBend ?? (dir < 0 ? 1 : -1);
  const eb = o.elbowBend || [dir < 0 ? -1 : 1, dir < 0 ? -1 : 1];
  const limbC = o.suit ? o.suit : INK;
  const leg = (f) => { const [k, e] = ik(hip, f, 88, 100, kb); line([hip, k, e], o.suit ? 9 : 5.5, limbC); if (o.suit) line([hip, k, e], 0.01); ctx.beginPath(); ctx.ellipse(e[0] + dir * 9, e[1] + 2, 21, 10, 0, 0, Math.PI * 2); ctx.fillStyle = o.suit ? '#2a2220' : '#fff'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke(); };
  const arm = (h, b, near) => { const [el, e] = ik(sh, h, 72, 70, b); line([sh, el, e], o.suit ? 8 : 5, limbC); circ(e[0], e[1], 12, '#fff', INK, 3.5); if (near && o.holding) { ctx.save(); ctx.translate(e[0], e[1]); o.holding(); ctx.restore(); } };
  leg(o.feet[1]); arm(o.hands[1], eb[1], false);
  leg(o.feet[0]);
  // torso
  ctx.save(); ctx.rotate(lean); ctx.translate(0, (o.slump || 0) * 0.3);
  const top = -150 - breath + (o.slump || 0) * 0.7;
  ctx.beginPath(); ctx.moveTo(-25, 0);
  ctx.bezierCurveTo(-30, -60, -24, top + 30, -16, top);
  ctx.quadraticCurveTo(0, top - 14, 16, top);
  ctx.bezierCurveTo(24, top + 30, 30, -60, 25, 0);
  ctx.quadraticCurveTo(0, 26, -25, 0); ctx.closePath();
  if (o.suit) { ctx.fillStyle = o.suit; ctx.fill(); }
  else { const g = ctx.createLinearGradient(-25, 0, 25, 0); g.addColorStop(0, '#fff'); g.addColorStop(1, '#e4e4e4'); ctx.fillStyle = g; ctx.fill(); }
  ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
  if (o.suit) {
    // shirt V + tie/bowtie
    ctx.beginPath(); ctx.moveTo(-12, top + 4); ctx.lineTo(0, top + 40); ctx.lineTo(12, top + 4); ctx.closePath(); ctx.fillStyle = '#f4f1ea'; ctx.fill(); ctx.lineWidth = 2.5; ctx.stroke();
    if (o.bowtie) { ctx.beginPath(); ctx.moveTo(0, top + 10); ctx.lineTo(-13, top + 3); ctx.lineTo(-13, top + 17); ctx.closePath(); ctx.moveTo(0, top + 10); ctx.lineTo(13, top + 3); ctx.lineTo(13, top + 17); ctx.closePath(); ctx.fillStyle = o.bowtie; ctx.fill(); ctx.lineWidth = 2; ctx.stroke(); }
    else { ctx.beginPath(); ctx.moveTo(0, top + 8); ctx.lineTo(-5, top + 14); ctx.lineTo(0, top + 44); ctx.lineTo(5, top + 14); ctx.closePath(); ctx.fillStyle = o.tie || '#7a2630'; ctx.fill(); ctx.lineWidth = 2; ctx.stroke(); }
    line([[-4, -40], [-4, -36]], 3, 'rgba(255,255,255,.5)');
  } else { line([[dir * 8, -62], [dir * 12, -56]], 3); line([[dir * 6, -48], [dir * 11, -43]], 3); }
  ctx.restore();
  arm(o.hands[0], eb[0], true);
  // head
  const [hx, hy] = head, R = 60;
  const hg = ctx.createRadialGradient(hx - 18, hy - 22, 10, hx, hy, R);
  hg.addColorStop(0, '#ffffff'); hg.addColorStop(0.7, '#f3f3f3'); hg.addColorStop(1, '#d6d6d6');
  circ(hx, hy, R, hg, INK, 6);
  const fx = (o.face ?? dir * 0.45);
  hair(o.hair, hx, hy, R, fx);
  if (o.headphones) {
    ctx.beginPath(); ctx.arc(hx, hy, R + 8, Math.PI * 1.05, Math.PI * 1.95); ctx.lineWidth = 9; ctx.strokeStyle = '#e2574c'; ctx.stroke();
  }
  const cx = hx + fx * 18 + (o.look ? o.look[0] * 6 : 0), cy = hy + (o.look ? o.look[1] * 7 : 0);
  drawFace(cx, cy, o.mood || 'neutral', t, o.seed || 0, o);
  ctx.restore();
}
function hair(kind, hx, hy, R, fx) {
  if (!kind) return;
  ctx.save(); ctx.lineWidth = 4; ctx.strokeStyle = INK;
  if (kind === 'tesla' || kind === 'teslaOld') { // dark hair, centre parting (greyer when old)
    ctx.beginPath(); ctx.arc(hx, hy, R + 2, Math.PI * 1.08, Math.PI * 1.92);
    ctx.quadraticCurveTo(hx + R * 0.55, hy - R * 0.55, hx + fx * 10, hy - R * 0.62);
    ctx.quadraticCurveTo(hx - R * 0.55, hy - R * 0.55, hx - R * 0.98, hy - R * 0.25);
    ctx.closePath(); ctx.fillStyle = kind === 'tesla' ? '#26211f' : '#8a8580'; ctx.fill(); ctx.stroke();
    line([[hx + fx * 10, hy - R * 0.62], [hx + fx * 6, hy - R - 2]], 2.5, '#5a504a');
  } else if (kind === 'edison' || kind === 'old') { // grey hair, fuller on the sides
    const c = kind === 'edison' ? '#d9d6d0' : '#e8e6e2';
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) circ(hx + s * (R * 0.82 + i * 2), hy - R * 0.35 + i * 18, 16 - i * 2, c, INK, 3);
    ctx.beginPath(); ctx.arc(hx, hy, R + 3, Math.PI * 1.15, Math.PI * 1.85); ctx.lineWidth = 12; ctx.strokeStyle = c; ctx.stroke();
    ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.beginPath(); ctx.arc(hx, hy, R + 9, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
  }
  ctx.restore();
}
function drawFace(x, y, mood, t, seed, o = {}) {
  const ex = 19, ey = y - 6;
  const blink = ((t + seed * 0.7) % 3.4) < 0.11 ? 0.12 : 1;
  ctx.fillStyle = INK; ctx.strokeStyle = INK;
  const closed = ['joy', 'laugh', 'smug', 'cry', 'peace'].includes(mood);
  if (closed) {
    for (const s of [-1, 1]) {
      ctx.beginPath();
      if (mood === 'cry' || mood === 'peace') ctx.arc(x + s * ex, ey - 2, 8, Math.PI * 0.15, Math.PI * 0.85);
      else if (mood === 'smug') { ctx.moveTo(x + s * ex - 8, ey); ctx.lineTo(x + s * ex + 8, ey); }
      else ctx.arc(x + s * ex, ey + 4, 8, Math.PI * 1.1, Math.PI * 1.9);
      ctx.lineWidth = 4.5; ctx.stroke();
    }
  } else {
    const big = mood === 'wow' || mood === 'shock';
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(x + s * ex, ey, big ? 7 : 5.5, (big ? 10 : 8) * blink, 0, 0, Math.PI * 2); ctx.fill(); }
    if (blink === 1 && mood !== 'shock') for (const s of [-1, 1]) circ(x + s * ex + 1.5, ey - 3, 1.8, '#fff');
  }
  const bw = o.hair === 'edison' ? 6 : 4;
  const brow = (a, b) => line([a, b], bw);
  const by = ey - 19;
  if (['sad', 'worried', 'cry', 'shock'].includes(mood)) { brow([x - ex - 9, by + 4], [x - ex + 8, by - 4]); brow([x + ex - 8, by - 4], [x + ex + 9, by + 4]); }
  else if (['focus', 'angry', 'smug'].includes(mood)) { const k = mood === 'angry' ? 6 : 3; brow([x - ex - 9, by - k], [x - ex + 8, by + k]); brow([x + ex - 8, by + k], [x + ex + 9, by - k]); }
  else if (mood === 'wow') { for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(x + s * ex, by + 2, 9, Math.PI * 1.15, Math.PI * 1.85); ctx.lineWidth = bw; ctx.stroke(); } }
  else { for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(x + s * ex, by + 6, 9, Math.PI * 1.2, Math.PI * 1.8); ctx.lineWidth = bw; ctx.stroke(); } }
  const my = y + 24;
  if (o.stache) { ctx.beginPath(); ctx.moveTo(x - 20, my - 4); ctx.quadraticCurveTo(x - 10, my - 14, x, my - 9); ctx.quadraticCurveTo(x + 10, my - 14, x + 20, my - 4); ctx.quadraticCurveTo(x + 8, my - 7, x, my - 5); ctx.quadraticCurveTo(x - 8, my - 7, x - 20, my - 4); ctx.fillStyle = '#26211f'; ctx.fill(); }
  ctx.beginPath(); ctx.lineWidth = 4; ctx.strokeStyle = INK;
  if (mood === 'sad' || mood === 'cry') { ctx.arc(x, my + 12, 13, Math.PI * 1.2, Math.PI * 1.8); ctx.stroke(); }
  else if (mood === 'worried') { ctx.moveTo(x - 12, my + 2); ctx.quadraticCurveTo(x - 6, my - 4, x, my + 1); ctx.quadraticCurveTo(x + 6, my + 6, x + 12, my); ctx.stroke(); }
  else if (mood === 'neutral' || mood === 'focus' || mood === 'peace') { ctx.moveTo(x - 9, my); ctx.lineTo(x + 9, my); ctx.stroke(); }
  else if (mood === 'angry') { ctx.moveTo(x - 12, my + 4); ctx.quadraticCurveTo(x, my - 6, x + 12, my + 4); ctx.stroke(); }
  else if (mood === 'shock' || mood === 'wow') { ctx.ellipse(x, my + 4, mood === 'shock' ? 10 : 7, mood === 'shock' ? 14 : 9, 0, 0, Math.PI * 2); ctx.fillStyle = '#3b2020'; ctx.fill(); }
  else if (mood === 'happy') { ctx.arc(x, my - 8, 15, Math.PI * 0.18, Math.PI * 0.82); ctx.stroke(); }
  else if (mood === 'smug') { ctx.moveTo(x - 14, my - 2); ctx.quadraticCurveTo(x + 2, my + 10, x + 18, my - 8); ctx.stroke(); }
  else { // joy / laugh
    ctx.moveTo(x - 17, my - 4); ctx.quadraticCurveTo(x, my + (mood === 'laugh' ? 30 : 26), x + 17, my - 4); ctx.closePath();
    ctx.fillStyle = '#4a2222'; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(x, my + 8, 7, 4, 0, 0, Math.PI * 2); ctx.fillStyle = '#e8837a'; ctx.fill();
  }
  if (o.tears > 0) { // tears sliding down
    for (const s of [-1, 1]) {
      const ph = ((t * 0.9 + (s > 0 ? 0.5 : 0)) % 1);
      ctx.save(); ctx.globalAlpha *= o.tears * (1 - ph * 0.6);
      const tx = x + s * (ex + 4), ty = ey + 8 + ph * 46;
      ctx.beginPath(); ctx.moveTo(tx, ty - 9); ctx.quadraticCurveTo(tx + 6, ty, tx, ty + 5); ctx.quadraticCurveTo(tx - 6, ty, tx, ty - 9); ctx.fillStyle = '#7cc4ff'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#2a6fa8'; ctx.stroke(); ctx.restore();
    }
  }
  if (o.sweat > 0) { ctx.save(); ctx.globalAlpha *= o.sweat; const sx = x + 52, sy = y - 40 + ((t * 0.6) % 1) * 14; ctx.beginPath(); ctx.moveTo(sx, sy - 10); ctx.quadraticCurveTo(sx + 7, sy, sx, sy + 6); ctx.quadraticCurveTo(sx - 7, sy, sx, sy - 10); ctx.fillStyle = '#9fd6ff'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#2a6fa8'; ctx.stroke(); ctx.restore(); }
  if (o.blush) { ctx.save(); ctx.globalAlpha *= o.blush; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(x + s * 30, y + 12, 10, 5, 0, 0, Math.PI * 2); ctx.fillStyle = '#f2a0a0'; ctx.fill(); } ctx.restore(); }
}
const STAND = { feet: [[-14, 186], [14, 186]], down: [[-38, -24], [30, -26]] };
const SIT = { feet: [[-82, 150], [-64, 152]], lap: [[-62, 22], [-48, 18]], desk: [[-120, -68], [-104, -72]] };
// walking feet/hands for a standing character moving in direction dir
function walkPose(t, speed = 7, dir = 1) {
  const ph = t * speed, a = Math.sin(ph), b = Math.sin(ph + Math.PI);
  return { feet: [[dir * a * 34, 186 - Math.max(0, Math.cos(ph)) * 16], [dir * b * 34, 186 - Math.max(0, Math.cos(ph + Math.PI)) * 16]], hands: [[dir * b * 34, -26], [dir * a * 34, -26]], bob: Math.abs(Math.cos(ph)) * 5 };
}

// ---------- subtitles ----------
const subLayout = new Map();
function layoutSub(s, size) {
  if (subLayout.has(s)) return subLayout.get(s);
  ctx.font = `700 ${size}px ${FONT}`;
  const words = s.split(' ').filter(Boolean).map(w => ({ w: w.replace(/\*/g, ''), key: w.startsWith('*') }));
  const space = ctx.measureText(' ').width, maxW = 620, lines = [[]]; let lw = 0;
  for (const w of words) { w.width = ctx.measureText(w.w).width; if (w.w === '|') { lines.push([]); lw = 0; continue; } if (lw + w.width > maxW && lines[lines.length - 1].length) { lines.push([]); lw = 0; } lines[lines.length - 1].push(w); lw += w.width + space; }
  const all = lines.flat(), total = all.reduce((a, w) => a + w.w.length, 0);
  let acc = 0; for (const w of all) { w.at = acc / total; acc += w.w.length; }
  const res = { lines: lines.filter(l => l.length), space }; subLayout.set(s, res); return res;
}
function subtitles(t, SUBS, o = {}) {
  const i = SUBS.findIndex((s, k) => t >= s[0] && t < (SUBS[k + 1] ? Math.min(SUBS[k + 1][0] - 0.03, s[1] + 0.5) : s[1] + 0.6));
  if (i < 0) return;
  const [a, b, s] = SUBS[i], size = o.size || 40, lh = size * 1.45;
  const { lines, space } = layoutSub(s, size);
  const y0 = (o.y || 1140) - (lines.length - 1) * lh / 2;
  const inK = eo(P(t, a, a + 0.2));
  ctx.save(); ctx.globalAlpha = inK; ctx.translate(0, (1 - inK) * 16);
  const maxLine = Math.max(...lines.map(l => l.reduce((x, w) => x + w.width, 0) + space * (l.length - 1)));
  if (o.style !== 'doc') { rr(360 - maxLine / 2 - 26, y0 - lh / 2 - 8, maxLine + 52, lines.length * lh + 16, 22); ctx.fillStyle = 'rgba(15,12,10,0.66)'; ctx.fill(); }
  else { ctx.shadowColor = 'rgba(0,0,0,0.85)'; ctx.shadowBlur = 14; }
  ctx.font = `700 ${size}px ${FONT}`; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  const spoken = P(t, a, b);
  lines.forEach((l, li) => {
    const lwid = l.reduce((x, w) => x + w.width, 0) + space * (l.length - 1);
    let x = 360 - lwid / 2; const y = y0 + li * lh;
    for (const w of l) {
      const on = spoken >= w.at * 0.97;
      ctx.globalAlpha = inK * (on ? 1 : 0.42);
      if (o.style !== 'doc') { ctx.lineJoin = 'round'; ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.strokeText(w.w, x, y); }
      ctx.fillStyle = w.key ? (o.key || '#ffd54a') : '#ffffff'; ctx.fillText(w.w, x, y);
      x += w.width + space;
    }
  });
  ctx.restore();
}

// ---------- overlays ----------
const grainCanvas = (() => { const c = document.createElement('canvas'); c.width = 360; c.height = 640; const g = c.getContext('2d'), d = g.createImageData(360, 640); const r = rng(99); for (let i = 0; i < d.data.length; i += 4) { const v = 110 + r() * 145; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); return c; })();
function overlays(t, o = {}) {
  ctx.save(); ctx.globalAlpha = o.grain ?? 0.07; ctx.globalCompositeOperation = 'multiply';
  const f = Math.floor(t * 12), ox = (f * 37) % 180, oy = (f * 53) % 320;
  ctx.drawImage(grainCanvas, -ox, -oy, 720 + 360, 1280 + 640); ctx.restore();
  const v = ctx.createRadialGradient(360, 640, 380, 360, 640, 900); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(20,10,5,${o.vignette ?? 0.35})`); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
}
function watermark(name = 'TR Universe 0.1') {
  ctx.save(); ctx.font = `600 22px ${FONT}`; const tw = ctx.measureText(name).width;
  rr(W - tw - 70, 24, tw + 52, 40, 20); ctx.fillStyle = 'rgba(20,16,12,0.45)'; ctx.fill();
  circ(W - tw - 48, 44, 11, '#ffd54a'); txt('TR', W - tw - 48, 45, 11, INK, { weight: 700 });
  ctx.globalAlpha = 0.92; txt(name, W - 30, 45, 22, '#fff', { weight: 600, align: 'right' }); ctx.restore();
}

// ---------- main loop ----------
// scenes: [[start, fn], ...]; xf crossfade seconds
function makeRender({ SCENES, SUBS, DUR, XF = 0.4, post, sub = {}, mark = true, grade }) {
  return function render(t) {
    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    let k = 0; for (let i = 0; i < SCENES.length; i++) if (t >= SCENES[i][0]) k = i;
    const [start, fn] = SCENES[k];
    ctx.save(); fn(t); ctx.restore();
    const xf = SCENES[k][2] ?? XF;
    if (k > 0 && t < start + xf) { ctx.save(); ctx.globalAlpha = 1 - P(t, start, start + xf); SCENES[k - 1][1](t); ctx.restore(); ctx.globalAlpha = 1; }
    if (post) post(t);
    overlays(t, grade || {});
    if (sub.style === 'doc') { const g = ctx.createLinearGradient(0, H - 330, 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.7)'); ctx.fillStyle = g; ctx.fillRect(0, H - 330, W, 330); }
    subtitles(t, SUBS, sub);
    if (mark) watermark();
    if (t < 0.25) { ctx.fillStyle = `rgba(0,0,0,${1 - t / 0.25})`; ctx.fillRect(0, 0, W, H); }
    if (t > DUR - 0.6) { ctx.fillStyle = `rgba(0,0,0,${P(t, DUR - 0.6, DUR)})`; ctx.fillRect(0, 0, W, H); }
  };
}
