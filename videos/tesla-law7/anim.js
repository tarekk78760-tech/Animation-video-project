// Law 7 — Tesla (Bangla reel) — TR Universe 0.1
// Requires ../lib/core.js and timings.js (L[n] = [start, end] of script line n, 1-based; DUR).
const s_ = n => L[n][0], e_ = n => L[n][1];

const TESLA = { suit: '#2b2f3a', hair: 'tesla', stache: true, tie: '#7a2630' };
const OLD_TESLA = { suit: '#3b3d45', hair: 'teslaOld', stache: true, tie: '#4a3a3a' };
const EDISON = { suit: '#5a4634', hair: 'edison', bowtie: '#1e1a16' };
const TAKER = { suit: '#6b6f78', hair: null, tie: '#222' };

// ---------- backgrounds ----------
const STARS = (() => { const r = rng(5), a = []; for (let i = 0; i < 70; i++) a.push([r() * 720, r() * 620, r() * 1.8 + 0.6, r() * 6]); return a; })();
function nightSky(top = '#0b1430', bot = '#2a3a66', t = 0) {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, top); g.addColorStop(1, bot); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  for (const [x, y, r, p] of STARS) circ(x, y, r * (0.7 + 0.3 * Math.sin(t * 2 + p)), 'rgba(255,255,240,.8)');
}
const BUILDINGS = (() => { const r = rng(21), a = []; let x = -10; while (x < 730) { const w = 70 + r() * 70, h = 200 + r() * 340; a.push({ x, w, h, seed: Math.floor(r() * 1e6) }); x += w + 4; } return a; })();
function city(t, lit, base = 900) {
  for (const b of BUILDINGS) {
    box(b.x, base - b.h, b.w, b.h + 400, '#1a2440', 2, 3, '#0a0f1e');
    const r = rng(b.seed);
    for (let y = base - b.h + 22; y < base - 20; y += 38) for (let x = b.x + 12; x < b.x + b.w - 20; x += 26) {
      const on = r() < lit;
      ctx.fillStyle = on ? '#ffd877' : '#27345a'; ctx.fillRect(x, y, 14, 20);
      if (on) glow(x + 7, y + 10, 22, '255,210,110', 0.22);
    }
  }
}
function poles(t, k, base = 1000, glowOn = true) {
  const xs = [-40, 260, 560, 860];
  for (const x of xs) { line([[x, base], [x, base - 300]], 9, '#2b2118'); line([[x - 40, base - 280], [x + 40, base - 280]], 7, '#2b2118'); }
  for (let i = 0; i < xs.length - 1; i++) for (const dx of [-36, 36]) {
    const x1 = xs[i] + dx, x2 = xs[i + 1] + dx, y = base - 282;
    ctx.beginPath(); ctx.moveTo(x1, y); ctx.quadraticCurveTo((x1 + x2) / 2, y + 50, x2, y); ctx.lineWidth = 3; ctx.strokeStyle = '#1b1510'; ctx.stroke();
    if (glowOn && k > 0) for (let j = 0; j < 3; j++) {
      const u = ((t * 0.6 + j / 3 + i * 0.13) % 1), px = lerp(x1, x2, u), py = y + 50 * 2 * u * (1 - u) * 1.0;
      ctx.save(); ctx.globalAlpha = k; glow(px, py, 20, '150,230,255', 0.9); circ(px, py, 3, '#e8fbff'); ctx.restore();
    }
  }
}
const SNOW = (() => { const r = rng(8), a = []; for (let i = 0; i < 60; i++) a.push([r(), r(), 1 + r() * 2.5, r()]); return a; })();
function hotelRoom(t, o = {}) {
  const g = ctx.createLinearGradient(0, 0, 0, FLOOR); g.addColorStop(0, '#26304a'); g.addColorStop(1, '#1b2236'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, FLOOR);
  // wallpaper stripes
  ctx.fillStyle = 'rgba(255,255,255,0.025)'; for (let x = 0; x < W; x += 48) ctx.fillRect(x, 0, 22, FLOOR);
  const fg = ctx.createLinearGradient(0, FLOOR, 0, H); fg.addColorStop(0, '#3a2c26'); fg.addColorStop(1, '#241a16'); ctx.fillStyle = fg; ctx.fillRect(0, FLOOR, W, H - FLOOR);
  line([[0, FLOOR], [W, FLOOR]], 5, '#120c0a');
  // window with snow and moon
  const wx = 400, wy = 190, ww = 250, wh = 330;
  box(wx - 14, wy - 14, ww + 28, wh + 28, '#3a2e2a', 6, 5);
  ctx.save(); rr(wx, wy, ww, wh, 2); ctx.clip();
  const sg = ctx.createLinearGradient(0, wy, 0, wy + wh); sg.addColorStop(0, '#0a1124'); sg.addColorStop(1, '#22345e'); ctx.fillStyle = sg; ctx.fillRect(wx, wy, ww, wh);
  if (o.outside) o.outside(wx, wy, ww, wh);
  else { glow(wx + 180, wy + 80, 90, '220,230,255', 0.5); circ(wx + 180, wy + 80, 30, '#eef2ff'); for (let i = 0; i < 6; i++) { const bx = wx + i * 46; box(bx, wy + wh - 60 - (i % 3) * 40, 40, 200, '#141c33', 0, 0); } }
  for (const [u, v, r, p] of SNOW) { const y = wy + ((v + t * 0.06 * (1 + p)) % 1) * wh, x = wx + u * ww + Math.sin(t + p * 6) * 8; circ(x, y, r, 'rgba(255,255,255,.85)'); }
  ctx.restore();
  line([[wx + ww / 2, wy], [wx + ww / 2, wy + wh]], 6, '#3a2e2a'); line([[wx, wy + wh / 2], [wx + ww, wy + wh / 2]], 6, '#3a2e2a');
  box(wx - 24, wy + wh + 10, ww + 48, 16, '#4a3a33', 4, 4);
  // pigeon on the sill
  if (o.pigeon !== false) pigeon(wx + 40, wy + wh + 8, t, o.pigeonHop || 0);
  // bed
  box(30, 660, 26, 340, '#4a3530', 4, 4); // headboard post
  box(30, 640, 220, 110, '#5b4038', 10, 5);
  box(40, 820, 380, 60, '#c9d3e6', 14, 5); box(40, 870, 380, 40, '#5b4038', 6, 5);
  box(60, 790, 110, 44, '#eef2fa', 18, 4);
  line([[60, 910], [60, 1000]], 10, '#3a2a25'); line([[400, 910], [400, 1000]], 10, '#3a2a25');
  // single bulb (flicker)
  const fl = o.bulb ?? (0.75 + 0.25 * Math.sin(t * 23) * Math.sin(t * 7.3));
  line([[260, 0], [260, 150]], 3, '#111');
  glow(260, 170, 260 * fl, '255,200,120', 0.35 * fl);
  circ(260, 172, 18, `rgba(255,${Math.floor(200 + 50 * fl)},140,1)`, INK, 3);
}
function pigeon(x, y, t, hop = 0) {
  const by = y - 10 - Math.abs(Math.sin(t * 6)) * 6 * hop, peck = Math.max(0, Math.sin(t * 3)) * 0.4;
  ctx.save(); ctx.translate(x, by);
  ctx.beginPath(); ctx.ellipse(0, -12, 24, 15, -0.2, 0, Math.PI * 2); ctx.fillStyle = '#9aa1ad'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
  ctx.save(); ctx.translate(18, -26); ctx.rotate(peck); circ(0, 0, 10, '#8a92a0', INK, 3); circ(3, -2, 2.2, INK); ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(16, 3); ctx.lineTo(9, 4); ctx.fillStyle = '#e0a050'; ctx.fill(); ctx.restore();
  ctx.beginPath(); ctx.ellipse(-6, -14, 14, 8, -0.3, 0, Math.PI * 2); ctx.fillStyle = '#7d8592'; ctx.fill();
  line([[-4, 2], [-4, 10]], 2.5, '#d08a50'); line([[6, 2], [6, 10]], 2.5, '#d08a50');
  ctx.restore();
}
function sepiaRoom(t, o = {}) {
  const g = ctx.createLinearGradient(0, 0, 0, FLOOR); g.addColorStop(0, '#d9c19a'); g.addColorStop(1, '#c4a77c'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, FLOOR);
  if (o.brick) { ctx.strokeStyle = 'rgba(110,70,40,.25)'; ctx.lineWidth = 2; for (let y = 0; y < FLOOR; y += 34) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); for (let x = (y / 34) % 2 ? 0 : 40; x < W; x += 80) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 34); ctx.stroke(); } } }
  else { ctx.fillStyle = 'rgba(120,80,40,.10)'; for (let x = 0; x < W; x += 60) ctx.fillRect(x, 0, 26, FLOOR); }
  const fg = ctx.createLinearGradient(0, FLOOR, 0, H); fg.addColorStop(0, '#9c7650'); fg.addColorStop(1, '#7a5a3c'); ctx.fillStyle = fg; ctx.fillRect(0, FLOOR, W, H - FLOOR);
  line([[0, FLOOR], [W, FLOOR]], 5, '#5a3d24');
}
function sepiaGrade(a = 0.25) { tint('#b08850', a, 'multiply'); }
function generator(x, y, s, t, state) { // state: 'broken' | 'working' | 'off'
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const sh = state === 'broken' ? shake(t, 2) : [0, 0]; ctx.translate(sh[0], sh[1]);
  box(-90, 40, 180, 40, '#4b4f46', 6, 5);
  box(-70, -70, 140, 115, '#5f6b5a', 18, 5);
  for (let i = 0; i < 6; i++) box(-60 + i * 20, -58, 12, 92, '#b8763c', 4, 2.5);
  // wheel
  const wa = state === 'working' ? t * 8 : state === 'broken' ? Math.sin(t * 5) * 0.4 : 0;
  ctx.save(); ctx.translate(100, -10); circ(0, 0, 44, '#3d4238', INK, 5); ctx.rotate(wa);
  for (let i = 0; i < 6; i++) { ctx.rotate(Math.PI / 3); line([[0, 0], [38, 0]], 5, '#9aa08e'); } circ(0, 0, 9, '#9aa08e', INK, 3); ctx.restore();
  line([[70, -40], [100, -54]], 4); line([[70, 20], [100, 34]], 4);
  if (state === 'broken') {
    for (let i = 0; i < 3; i++) { const ph = (t * 0.7 + i / 3) % 1; ctx.save(); ctx.globalAlpha = 0.55 * (1 - ph); circ(-20 + i * 20 + Math.sin(ph * 5) * 10, -90 - ph * 140, 18 + ph * 30, '#6d6a66'); ctx.restore(); }
    if (Math.sin(t * 13) > 0.3) bolt(-50, -70, -90, -130, Math.floor(t * 13), '#ffe27a', 3);
    if (Math.sin(t * 11 + 2) > 0.4) bolt(40, -70, 80, -130, Math.floor(t * 11) + 5, '#ffe27a', 3);
    circ(0, -112, 22, '#e04848', INK, 4); txt('!', 0, -110, 32, '#fff');
  }
  if (state === 'working') { glow(0, -10, 150, '140,255,170', 0.35); circ(56, -104, 22, '#2e9e5b', INK, 4); check(56, -102, 10, '#fff', 5); }
  ctx.restore();
}
function moneyBag(x, y, s, t, label = '$৫০,০০০') {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  glow(0, 0, 150, '255,215,90', 0.5);
  ctx.beginPath(); ctx.moveTo(-30, -70); ctx.quadraticCurveTo(0, -55, 30, -70); ctx.lineTo(18, -48);
  ctx.bezierCurveTo(90, -20, 90, 75, 0, 75); ctx.bezierCurveTo(-90, 75, -90, -20, -18, -48); ctx.closePath();
  ctx.fillStyle = '#d9b46a'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
  line([[-22, -48], [22, -48]], 6, '#7a5a2c');
  txt('$', 0, 18, 70, '#5a3d14');
  ctx.restore();
  if (label) txt(label, x, y + 110 * s, 46 * s, '#ffd54a', { stroke: INK, sw: 10 });
}
function paper(x, y, w, h, a, lines = 4, stamp) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a);
  box(-w / 2, -h / 2, w, h, '#fbf6ea', 3, 3);
  for (let i = 0; i < lines; i++) line([[-w / 2 + 12, -h / 2 + 18 + i * 14], [w / 2 - 14 - (i % 2) * 20, -h / 2 + 18 + i * 14]], 2, '#a59a86');
  if (stamp) { ctx.save(); ctx.rotate(-0.25); box(-w * 0.38, h * 0.05, w * 0.76, h * 0.32, null, 4, 3, '#d33'); txt(stamp, 0, h * 0.21, h * 0.2, '#d33'); ctx.restore(); }
  ctx.restore();
}
function bubble(x, y, w, h, tailX, tailY, fill = '#fff') {
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, 26);
  ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 18, y + h / 2 - 3); ctx.lineTo(tailX, tailY); ctx.lineTo(x + 18, y + h / 2 - 3); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.stroke();
  ctx.fillRect(x - 15, y + h / 2 - 8, 30, 8);
}
function door(x, y, w, h, open, lightCol, label) {
  box(x - 10, y - 10, w + 20, h + 10, '#3b2a20', 6, 5);
  if (open > 0) { ctx.save(); rr(x, y, w, h, 2); ctx.clip(); const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, lightCol); g.addColorStop(1, '#fff6d8'); ctx.fillStyle = g; ctx.fillRect(x, y, w, h); ctx.restore(); }
  // door leaf swinging (perspective squash)
  const lw = w * (1 - open * 0.8);
  box(x, y, lw, h, '#7a5034', 3, 4); box(x + lw * 0.15, y + 30, lw * 0.7, h * 0.35, null, 3, 3, 'rgba(0,0,0,.35)'); box(x + lw * 0.15, y + h * 0.5, lw * 0.7, h * 0.4, null, 3, 3, 'rgba(0,0,0,.35)');
  circ(x + lw - 16, y + h * 0.52, 6, '#d9b27a', INK, 2);
  if (label) pill(label, x + w / 2, y - 46, 28, '#fff');
}
function spotlight(x, y, r, a = 0.85) {
  ctx.save(); ctx.fillStyle = '#0c0b10'; ctx.fillRect(0, 0, W, H);
  const g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r); g.addColorStop(0, 'rgba(255,240,200,0.35)'); g.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.beginPath(); ctx.moveTo(x - 40, 0); ctx.lineTo(x + 40, 0); ctx.lineTo(x + r, y + 80); ctx.lineTo(x - r, y + 80); ctx.closePath(); ctx.fillStyle = `rgba(255,240,200,${0.08 * a})`; ctx.fill();
  ctx.beginPath(); ctx.ellipse(x, y + 80, r, r * 0.18, 0, 0, Math.PI * 2); ctx.fillStyle = `rgba(255,240,200,${0.22 * a})`; ctx.fill();
  ctx.restore();
}
function warmRoom(t) {
  const g = ctx.createLinearGradient(0, 0, 0, FLOOR); g.addColorStop(0, '#f1e6d6'); g.addColorStop(1, '#e3d3bf'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, FLOOR);
  const fg = ctx.createLinearGradient(0, FLOOR, 0, H); fg.addColorStop(0, '#caa27a'); fg.addColorStop(1, '#a87f58'); ctx.fillStyle = fg; ctx.fillRect(0, FLOOR, W, H - FLOOR);
  ctx.strokeStyle = 'rgba(80,50,25,0.25)'; ctx.lineWidth = 2; for (let i = 1; i < 6; i++) { const y = FLOOR + i * i * 9; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  line([[0, FLOOR], [W, FLOOR]], 5, '#7b5536');
}
function bulbIcon(x, y, s, on) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (on) { glow(0, 0, 130, '255,225,120', 0.7 * on); rays(0, 0, 110, x * 0.01 + on * 3, `rgba(255,230,140,${0.4 * on})`, 10); }
  circ(0, -6, 40, on ? '#ffe27a' : '#eee', INK, 5);
  box(-18, 30, 36, 26, '#9aa0a6', 4, 4); line([[-18, 40], [18, 40]], 3); line([[-10, -8], [0, 8], [10, -8]], 3, '#c98a20');
  ctx.restore();
}
function headline(x, y, a, s, title) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(s, s);
  box(-90, -60, 180, 120, '#f2ead8', 3, 3);
  txt(title, 0, -32, 30, INK); line([[-78, -10], [78, -10]], 3);
  for (let i = 0; i < 4; i++) line([[-78, 6 + i * 13], [i % 2 ? 20 : 78, 6 + i * 13]], 2, '#8c8273');
  box(30, 4, 46, 42, '#bdb3a0', 2, 2);
  ctx.restore();
}

// ---------- scenes ----------
// 1. Light in every home
function sHook(t) {
  const lit = eo(P(t, 0.2, 3.6));
  const z = lerp(1.08, 1, eo(P(t, 0, 4)));
  cam(z, 360, 640, () => {
    nightSky('#08102a', '#1f2c52', t);
    glow(560, 180, 120, '230,235,255', 0.4); circ(560, 180, 40, '#eef1ff');
    city(t, lit * 0.85, 960);
    poles(t, lit, 1080);
    ctx.fillStyle = '#0d1222'; ctx.fillRect(0, 1080, W, 200);
  });
  pop(t, 1.2, s_(2) + 0.1, () => { bulbIcon(0, 0, 1, 0.6 + 0.4 * Math.sin(t * 3)); }, 360, 300);
}
// 2–3. Died alone, in debt
function sAlone(t) {
  const z = lerp(1.0, 1.08, sm(P(t, s_(2), e_(3) + 0.5)));
  cam(z, 260, 800, () => {
    hotelRoom(t, { pigeonHop: 0 });
    // bills piling up
    const r = rng(4);
    for (let i = 0; i < 9; i++) {
      const t0 = s_(3) + i * 0.13, k = eo(P(t, t0, t0 + 0.5)); if (k <= 0) continue;
      const tx = 420 + r() * 200, ty = 960 - i * 9, a = (r() - 0.5) * 0.5;
      paper(lerp(tx, tx, k), lerp(-80, ty, k), 120, 80, a * k, 3, i % 3 === 0 ? 'বকেয়া' : null);
    }
    drawChar(Object.assign({}, OLD_TESLA, { x: 210, y: 832, flip: true, t, dir: -1, lean: -0.22, slump: 18, feet: SIT.feet, hands: [[-62, 28], [-50, 22]], mood: 'sad', look: [0, 0.7], seed: 1 }));
  });
  tint('#0a1840', 0.18, 'multiply');
  pop(t, s_(2) + 0.6, e_(2), () => pill('একা', 0, 0, 40, '#e8eefc'), 560, 120);
  pop(t, s_(3) + 0.2, e_(3) + 0.3, () => pill('ঋণের বোঝা', 0, 0, 38, '#e04848', '#fff'), 520, 120);
}
// 4. Name reveal
function sName(t) {
  const a = s_(4) - 0.45; // lightning strikes in the pause before the name
  ctx.fillStyle = '#05060c'; ctx.fillRect(0, 0, W, H);
  const k = P(t, a, a + 0.25);
  if (t > a && t < a + 0.35) tint('#cfe9ff', 0.6 * (1 - P(t, a, a + 0.35)));
  glow(360, 560, 420 * k, '120,190,255', 0.35);
  if (Math.sin(t * 17) > 0.2) { bolt(80, 0, 250, 420, Math.floor(t * 17), '#9fe3ff', 4); bolt(660, 0, 480, 420, Math.floor(t * 17) + 9, '#9fe3ff', 4); }
  ctx.save(); ctx.globalAlpha = k;
  drawChar(Object.assign({}, TESLA, { x: 360, y: 780, s: 1.25, t, dir: 1, face: 0, feet: STAND.feet, hands: [[30, -40], [-30, -40]], mood: 'focus', look: [0, 0], seed: 2 }));
  ctx.restore();
  pop(t, a + 0.15, e_(4) + 0.5, () => {
    ctx.save(); ctx.shadowColor = '#7cd3ff'; ctx.shadowBlur = 30; txt('নিকোলা টেসলা', 0, 0, 78, '#ffffff', { stroke: '#123', sw: 8 }); ctx.restore();
    txt('NIKOLA TESLA', 0, 60, 26, '#9fd8ff', { weight: 600 });
  }, 360, 230);
}
// 5. 1884
function sYear(t) {
  const a = s_(5);
  sepiaRoom(t);
  // sea + ship
  ctx.fillStyle = '#a98e66'; ctx.fillRect(0, 760, W, 240);
  for (let i = 0; i < 6; i++) { ctx.beginPath(); for (let x = 0; x <= W; x += 20) ctx.lineTo(x, 790 + i * 36 + Math.sin(x * 0.04 + t * 2 + i) * 5); ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(90,60,35,.4)'; ctx.stroke(); }
  for (let i = 0; i < 7; i++) box(380 + i * 48, 760 - 60 - (i % 3) * 50, 42, 200, 'rgba(110,80,50,.45)', 0, 0);
  const sx = lerp(-160, 300, eo(P(t, a - 0.4, e_(5))));
  ctx.save(); ctx.translate(sx, 800 + Math.sin(t * 2) * 4);
  ctx.beginPath(); ctx.moveTo(-150, -20); ctx.lineTo(150, -20); ctx.lineTo(120, 40); ctx.lineTo(-130, 40); ctx.closePath(); ctx.fillStyle = '#3d2a1c'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
  box(-80, -70, 150, 50, '#e8dcc4', 4, 4); for (let i = 0; i < 5; i++) circ(-60 + i * 28, -45, 7, '#7a6a52', INK, 2);
  box(-20, -150, 30, 80, '#7a2630', 3, 4); box(30, -130, 26, 60, '#7a2630', 3, 4);
  for (let i = 0; i < 3; i++) { const ph = (t * 0.5 + i / 3) % 1; ctx.save(); ctx.globalAlpha = 0.5 * (1 - ph); circ(-5 - ph * 60, -170 - ph * 120, 16 + ph * 26, '#8c7b66'); ctx.restore(); }
  ctx.restore();
  // big stamped year (lands in the pause before it is spoken)
  const sa = a - 0.45, k = P(t, sa, sa + 0.3), sc = lerp(2.4, 1, eo(k));
  if (k > 0) { const [dx, dy] = t < sa + 0.5 ? shake(t, 6 * (1 - P(t, sa + 0.3, sa + 0.5))) : [0, 0];
    ctx.save(); ctx.globalAlpha = k; ctx.translate(360 + dx, 330 + dy); ctx.scale(sc, sc); ctx.rotate(-0.06);
    box(-170, -80, 340, 160, 'rgba(250,240,220,.9)', 12, 7, '#7a2630'); txt('১৮৮৪', 0, 6, 110, '#7a2630'); ctx.restore(); }
  sepiaGrade(0.22);
}
// 6–7. Tesla arrives at Edison's company
function sArrive(t) {
  sepiaRoom(t, { brick: true });
  // building facade
  box(300, 260, 420, 740, '#8a5a3c', 0, 5);
  box(330, 300, 360, 70, '#2a2420', 6, 4); txt('EDISON MACHINE WORKS', 510, 337, 26, '#f0d9a0', { weight: 700 });
  for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) box(350 + j * 110, 420 + i * 150, 70, 100, '#f3d993', 4, 4);
  door(560, 760, 120, 240, 0, null);
  const a = s_(6), b = s_(7);
  // Tesla walks in from the left
  const walkK = P(t, a - 0.3, a + 2.0), wx = lerp(-60, 250, eo(walkK));
  const walking = walkK > 0 && walkK < 0.95;
  const wp = walkPose(t, 7, 1);
  drawChar(Object.assign({}, TESLA, { x: wx, y: FLOOR - 190 - (walking ? wp.bob : 0), t, dir: 1, face: 0.5,
    feet: walking ? wp.feet : STAND.feet, hands: walking ? [wp.hands[0], [-26, -30]] : (t > b ? [[40, -24], [-30, -30]] : STAND.down),
    mood: t > b ? 'wow' : 'happy', look: t > b ? [0.8, -0.6] : [0.6, 0], seed: 3,
    holding: () => { box(-6, 6, 70, 50, '#7a4a2c', 6, 4); line([[18, 6], [18, -4], [44, -4], [44, 6]], 4); } }));
  // Edison, famous, at the door
  const ek = back(P(t, b - 0.2, b + 0.4));
  if (ek > 0) {
    ctx.save(); ctx.globalAlpha = clamp(ek);
    glow(560, 640, 220, '255,225,140', 0.5);
    drawChar(Object.assign({}, EDISON, { x: 560, y: FLOOR - 190, t, dir: -1, face: -0.4, feet: STAND.feet, hands: [[-30, -22], [40, -150]], mood: 'smug', seed: 4 }));
    bulbIcon(608, 600 + Math.sin(t * 3) * 6, 0.6, 1);
    // camera flashes
    for (let i = 0; i < 3; i++) { const ph = (t * 1.3 + i * 0.37) % 1; if (ph < 0.08) tint('#fff', 0.18); }
    ctx.restore();
    pop(t, b + 0.3, e_(7) + 0.3, () => pill('সবচেয়ে বিখ্যাত আবিষ্কারক', 0, 0, 32, '#ffd54a'), 400, 200);
    pop(t, b + 1.0, e_(7) + 0.3, () => txt('টমাস এডিসন', 0, 0, 44, '#fff', { stroke: INK, sw: 9 }), 560, 470);
  }
  sepiaGrade(0.2);
}
// 8–9. Tesla's own words; generators had problems
function sProblems(t) {
  const a = s_(8), b = s_(9);
  if (t < b) {
    sepiaRoom(t);
    glow(260, 640, 200, '255,200,110', 0.6);
    box(60, 760, 460, 26, '#6b4329', 5, 5); line([[90, 786], [90, FLOOR]], 14, '#4a2e1c'); line([[490, 786], [490, FLOOR]], 14, '#4a2e1c');
    // candle
    box(110, 700, 24, 60, '#f2ead8', 4, 3); const fl = Math.sin(t * 20) * 2; ctx.beginPath(); ctx.ellipse(122 + fl * 0.3, 690, 7, 14, 0, 0, Math.PI * 2); ctx.fillStyle = '#ffcf5a'; ctx.fill();
    // open journal with writing appearing
    box(220, 724, 220, 40, '#f8f0dc', 4, 4); line([[330, 724], [330, 764]], 3);
    const wk = P(t, a, b);
    for (let i = 0; i < 3; i++) line([[230, 734 + i * 10], [230 + 90 * clamp(wk * 3 - i), 734 + i * 10]], 2, '#4a3a2a');
    drawChar(Object.assign({}, TESLA, { x: 560, y: 832, t, dir: -1, lean: -0.15, feet: SIT.feet, hands: [[-230 + Math.sin(t * 9) * 8, -100], [-150, -76]], mood: 'focus', look: [-0.8, 0.8], seed: 5,
      holding: () => line([[0, 0], [-14, -36]], 3, '#2a1d12') }));
    box(470, 836, 140, 16, '#7a5034', 5, 4); line([[590, 852], [590, FLOOR]], 12, '#5a3a24'); line([[490, 852], [490, FLOOR]], 12, '#5a3a24');
    pop(t, a + 0.2, b, () => pill('টেসলার নিজের লেখা', 0, 0, 34, '#f8f0dc'), 360, 260);
    sepiaGrade(0.22);
  } else {
    sepiaRoom(t, { brick: true });
    const [dx, dy] = shake(t, 2);
    cam(1, 360, 640, () => {
      generator(170, 760, 1, t, 'broken'); generator(470, 820, 0.9, t + 1, 'broken'); generator(290, 560, 0.7, t + 2, 'broken');
    }, dx, dy);
    pop(t, b + 0.4, e_(9) + 0.4, () => pill('অনেক সমস্যা!', 0, 0, 40, '#e04848', '#fff'), 360, 250);
    sepiaGrade(0.18);
  }
}
// office with Edison's desk (used by 10–11 and 14–16)
function office(t, behind) {
  sepiaRoom(t);
  box(40, 150, 220, 300, '#3a2a20', 6, 5); ctx.save(); rr(50, 160, 200, 280, 2); ctx.clip(); ctx.fillStyle = '#e8d6b0'; ctx.fillRect(50, 160, 200, 280); for (let i = 0; i < 4; i++) box(60 + i * 48, 330 - (i % 2) * 50, 40, 200, '#b8986c', 0, 0); ctx.restore();
  line([[150, 160], [150, 440]], 5, '#3a2a20');
  box(300, 180, 160, 110, '#f0e2c0', 4, 5); txt('EDISON', 380, 235, 30, '#5a3d24');
  if (behind) behind();
  // desk
  box(380, 760, 320, 30, '#5a3a24', 6, 5); box(400, 790, 280, 210, '#6b4329', 4, 5);
  for (let i = 0; i < 2; i++) box(420 + i * 130, 812, 110, 70, null, 4, 3, 'rgba(0,0,0,.35)');
  paper(470, 750, 80, 20, 0.05, 0);
}
function sPromise(t) {
  const a = s_(10), b = s_(11);
  office(t, () => drawChar(Object.assign({}, EDISON, { x: 560, y: FLOOR - 190, t, dir: -1, face: -0.4, feet: STAND.feet, hands: t > a + 0.3 ? [[-110, -120], [40, -30]] : STAND.down, mood: 'smug', look: [-0.6, 0], seed: 6 })));
  const wow = t > b;
  drawChar(Object.assign({}, TESLA, { x: 200, y: FLOOR - 190 - (wow ? Math.abs(Math.sin(t * 8)) * 6 : 0), t, dir: 1, face: 0.5, feet: STAND.feet, hands: wow ? [[60, -170], [-50, -160]] : STAND.down, mood: wow ? 'joy' : 'focus', look: [0.7, -0.2], seed: 7 }));
  pop(t, a + 0.2, e_(11) + 0.3, () => { bubble(0, 0, 330, 120, 90, 110); txt('ঠিক করতে পারলে...', 0, 4, 34, INK); }, 420, 520);
  if (t > b - 0.1) { const k = back(P(t, b - 0.1, b + 0.5)); moneyBag(360, 290 + Math.sin(t * 3) * 6, k * 1.0, t); }
  sepiaGrade(0.15);
}
// 12–13. Months of day-and-night work, then done
function sWork(t) {
  const a = s_(12), b = s_(13);
  sepiaRoom(t, { brick: true });
  // window with day/night cycling
  const cyc = t < b ? (t - a) * 0.9 : (b - a) * 0.9, day = 0.5 + 0.5 * Math.cos(cyc * Math.PI * 2);
  box(470, 150, 200, 220, '#3a2a20', 6, 5);
  ctx.save(); rr(480, 160, 180, 200, 2); ctx.clip();
  ctx.fillStyle = `rgb(${lerp(20, 240, day)},${lerp(30, 210, day)},${lerp(70, 150, day)})`; ctx.fillRect(480, 160, 180, 200);
  const ang = cyc * Math.PI * 2; circ(570 + Math.sin(ang) * 60, 260 - Math.cos(ang) * 70, 24, '#ffd45a');
  circ(570 - Math.sin(ang) * 60, 260 + Math.cos(ang) * 70, 18, '#eef1ff');
  ctx.restore();
  line([[570, 160], [570, 360]], 5, '#3a2a20');
  // calendar flipping
  box(80, 160, 140, 150, '#fff', 8, 5); box(80, 160, 140, 40, '#7a2630', 8, 5);
  const months = ['জানু', 'ফেব্রু', 'মার্চ', 'এপ্রিল', 'মে', 'জুন'];
  txt(months[Math.min(5, Math.floor(clamp((t - a) / (b - a + 0.01)) * 6))], 150, 255, 34, INK);
  const done = t > b;
  generator(250, 780, 1.1, t, done ? 'working' : 'broken');
  const swing = Math.sin(t * 10);
  const tired = !done && Math.sin(t * 0.9) > 0.6;
  drawChar(Object.assign({}, TESLA, { x: 520, y: FLOOR - 190, t, dir: -1, face: -0.5, feet: STAND.feet,
    hands: done ? [[60, -150], [-30, -170]] : [[-110 + swing * 20, -90 - swing * 40], [-60, -40]],
    mood: done ? 'proud' : tired ? 'sad' : 'focus', sweat: done ? 0 : 1, look: done ? [0, -0.3] : [-0.8, 0.4], seed: 8, lean: done ? 0 : -0.12,
    holding: done ? null : () => { ctx.rotate(-0.6 + swing * 0.3); line([[0, 0], [-10, -50]], 6, '#6b4329'); box(-30, -66, 40, 18, '#777', 3, 3); } }));
  if (!done && swing > 0.85) { glow(160, 720, 40, '255,230,120', 0.9); }
  pop(t, a + 0.3, b, () => pill('মাসের পর মাস, দিনরাত', 0, 0, 34, '#f8f0dc'), 300, 440);
  pop(t, b + 0.1, e_(13) + 0.4, () => { circ(0, 0, 60, '#2e9e5b', INK, 5); check(0, 2, 26, '#fff', 9); }, 250, 560);
  sepiaGrade(0.15);
}
// 14–16. Asks for the money -> "American humor"
function sBetrayal(t) {
  const a = s_(14), b = s_(15), c = s_(16), d = e_(16), h = c - 0.4; // h: the crack, in the pause before the quote
  const hit = P(t, h, h + 0.25);
  const zoom = t < b ? 1 : t < h ? lerp(1, 1.18, sm(P(t, b, h))) : lerp(1.18, 1.05, eo(P(t, h, h + 0.6)));
  const [sx, sy] = t > h && t < h + 0.6 ? shake(t, 7 * (1 - P(t, h + 0.05, h + 0.6))) : [0, 0];
  cam(zoom, 520, 560, () => {
    const laughing = t > h;
    office(t, () => drawChar(Object.assign({}, EDISON, { x: 560, y: FLOOR - 190 + (laughing ? Math.abs(Math.sin(t * 14)) * 4 : 0), t, dir: -1, face: -0.4, feet: STAND.feet,
      hands: laughing ? [[-20, -10 + Math.sin(t * 14) * 6], [30, -10]] : t > b ? [[-30, -22], [40, -30]] : STAND.down, lean: laughing ? 0.08 : 0,
      mood: laughing ? 'laugh' : t > b ? 'smug' : 'neutral', look: [-0.6, 0], seed: 9 })));
    const shocked = t > h + 0.15;
    const step = eo(P(t, a, a + 1.0));
    drawChar(Object.assign({}, TESLA, { x: lerp(140, 240, step), y: FLOOR - 190, t, dir: 1, face: 0.5, feet: STAND.feet,
      hands: shocked ? [[34, -24], [-30, -24]] : [[100, -80], [-30, -26]], mood: shocked ? (t > c + 1.2 ? 'cry' : 'shock') : 'happy', tears: shocked ? P(t, c + 1.2, c + 1.8) : 0, look: [0.8, 0], seed: 10, slump: shocked ? 10 * P(t, c + 1, c + 2) : 0 }));
    // hopeful thought bubble of money that pops
    if (t > a + 0.4 && t < h + 0.4) {
      const popK = P(t, h - 0.02, h + 0.25);
      ctx.save(); ctx.globalAlpha = 1 - popK;
      circ(200, 560, 8, '#fff', INK, 3); circ(222, 520, 12, '#fff', INK, 3);
      const k = back(P(t, a + 0.4, a + 0.9)) * (1 + popK * 0.4);
      ctx.save(); ctx.translate(260, 420); ctx.scale(k, k); circ(0, 0, 80, '#fff', INK, 4); moneyBag(0, 0, 0.45, t, null); ctx.restore();
      ctx.restore();
    }
  }, sx, sy);
  if (t > h && t < h + 0.4) for (let i = 0; i < 10; i++) { const a2 = i * 0.63, r = 60 + P(t, h, h + 0.4) * 120; circ(260 + Math.cos(a2) * r, 420 + Math.sin(a2) * r, 5, '#ffd54a'); }
  pop(t, b + 0.05, h, () => txt('...', 0, 0, 90, INK), 560, 480);
  if (t > h) {
    pop(t, c + 0.05, d + 0.3, () => { bubble(0, 0, 560, 150, 120, 130); txt('"টেসলা, তুমি আমাদের', 0, -24, 34, INK); txt('আমেরিকান রসিকতা বোঝো না।"', 0, 24, 34, INK); }, 330, 330, { dur: 0.35 });
    // desaturate + crack
    ctx.save(); ctx.globalCompositeOperation = 'saturation'; ctx.globalAlpha = 0.75 * hit; ctx.fillStyle = '#888'; ctx.fillRect(0, 0, W, H); ctx.restore();
    if (hit > 0) { ctx.save(); ctx.globalAlpha = 0.8 * hit; const r = rng(31); for (let i = 0; i < 7; i++) { const ang = r() * Math.PI * 2; const pts = [[360, 640]]; let x = 360, y = 640; for (let j = 0; j < 5; j++) { x += Math.cos(ang + (r() - 0.5)) * 70; y += Math.sin(ang + (r() - 0.5)) * 70; pts.push([x, y]); } line(pts, 2.5, 'rgba(255,255,255,.75)'); } ctx.restore(); }
  } else sepiaGrade(0.15);
}
// 17–21. Question to the viewer
function sQuestion(t) {
  const a = s_(17), b = s_(18), c = s_(19), d = s_(20), e = s_(21);
  spotlight(360, 820, 230, 1);
  const showDoors = P(t, c - 0.2, c + 0.3);
  if (showDoors > 0) {
    ctx.save(); ctx.globalAlpha = showDoors * (t > d ? 0.55 + 0.45 * (t > e ? 0.6 + 0.4 * Math.sin(t * 4) : 0) : 1);
    door(20, 560, 150, 300, 0, null, null);
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(95, 620 + i * 34, 16, 11, 0, 0, Math.PI * 2); ctx.lineWidth = 5; ctx.strokeStyle = '#9aa0a6'; ctx.stroke(); }
    ctx.restore();
    pop(t, c, 999, () => pill('মুখ বুজে চাকরি', 0, 0, 28, '#cfd3da'), 110, 500);
  }
  const showD2 = P(t, d - 0.2, d + 0.3);
  if (showD2 > 0) { ctx.save(); ctx.globalAlpha = showD2; glow(625, 700, 200, '255,230,160', 0.4 + 0.2 * Math.sin(t * 3)); door(550, 560, 150, 300, 0.75, '#ffe9a8', null); ctx.restore(); pop(t, d, 999, () => pill('বেরিয়ে আসা', 0, 0, 28, '#ffd54a'), 615, 500); }
  // Tesla silhouette morphs into "you"
  const morph = P(t, b + 0.3, b + 1.3);
  const look = t > e ? [Math.sin(t * 1.6), -0.3] : t > d ? [0.9, 0] : t > c ? [-0.9, 0] : [0, 0];
  const pose = t > e ? { hands: [[-20, -170], [30, -26]], mood: 'worried' } : t > c ? { hands: STAND.down, mood: 'worried' } : { hands: STAND.down, mood: 'neutral' };
  if (morph < 1) { ctx.save(); ctx.globalAlpha = 1 - morph; drawChar(Object.assign({}, TESLA, { x: 360, y: 710, t, dir: 1, face: 0, feet: STAND.feet, hands: STAND.down, mood: 'sad', seed: 11 })); ctx.restore(); }
  if (morph > 0) { ctx.save(); ctx.globalAlpha = morph; drawChar({ x: 360, y: 710, t, dir: 1, face: look[0] * 0.5, feet: STAND.feet, hands: pose.hands, mood: pose.mood, look, sweat: t > c ? 1 : 0, seed: 12 }); ctx.restore(); }
  pop(t, b + 0.6, c - 0.1, () => pill('আপনি', 0, 0, 40, '#ffd54a'), 360, 410);
  pop(t, a, b + 0.4, () => { txt('?', 0, 0, 180, '#ffd54a', { stroke: INK, sw: 10 }); }, 360, 330);
  // ticking clock while deciding
  pop(t, e, e_(21) + 0.3, () => {
    circ(0, 0, 50, '#fff', INK, 5); const ang = (t * 6) % (Math.PI * 2); line([[0, 0], [Math.sin(ang) * 36, -Math.cos(ang) * 36]], 4, '#e04848'); circ(0, 0, 5, INK);
  }, 360, 330);
}
// 22. Tesla walks out
function sLeave(t) {
  const a = s_(22);
  spotlight(360, 820, 260, 0.4);
  const open = eo(P(t, a - 0.3, a + 0.4));
  glow(470, 700, 380 * open, '255,230,160', 0.55);
  door(400, 480, 170, 380, open, '#ffe9a8', null);
  const wk = P(t, a, e_(22) + 0.6), wp = walkPose(t, 7, 1);
  const x = lerp(140, 470, eo(wk));
  ctx.save(); ctx.globalAlpha = 1 - P(t, e_(22) + 0.2, e_(22) + 0.7);
  drawChar(Object.assign({}, TESLA, { x, y: 860 - 190 - wp.bob, s: 1, t, dir: 1, face: 0.5, feet: wp.feet, hands: wp.hands, mood: 'focus', look: [0.8, 0], seed: 13 }));
  ctx.restore();
}
// 23. His invention became the base of today's power system
function sAC(t) {
  const a = s_(23);
  nightSky('#0a1534', '#24407a', t);
  const lit = eo(P(t, a + 0.6, e_(23)));
  city(t, lit * 0.9, 980);
  poles(t, 1, 1100);
  ctx.fillStyle = '#0c1326'; ctx.fillRect(0, 1100, W, 200);
  // AC sine wave
  ctx.save(); ctx.shadowColor = '#7cd3ff'; ctx.shadowBlur = 16; ctx.beginPath();
  for (let x = 0; x <= W * P(t, a - 0.2, a + 1.2); x += 6) { const y = 300 + Math.sin(x * 0.03 - t * 4) * 60; x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
  ctx.lineWidth = 7; ctx.strokeStyle = '#9fe3ff'; ctx.stroke(); ctx.restore();
  // foreground hill with Tesla coil
  ctx.beginPath(); ctx.moveTo(0, 860); ctx.quadraticCurveTo(220, 820, 400, 900); ctx.lineTo(400, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fillStyle = '#0b1020'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#3a5a9a'; ctx.stroke();
  box(70, 660, 40, 190, '#b8763c', 6, 4); circ(90, 645, 36, '#c7ccd4', INK, 5);
  if (Math.sin(t * 15) > -0.3) { bolt(90, 645, 20, 520, Math.floor(t * 15), '#bff0ff', 3); bolt(90, 645, 200, 560, Math.floor(t * 15) + 3, '#bff0ff', 3); }
  glow(90, 645, 160, '150,220,255', 0.35); glow(240, 720, 170, '150,200,255', 0.45);
  drawChar(Object.assign({}, TESLA, { x: 240, y: 845 - 167, s: 0.9, t, dir: 1, face: 0.4, feet: STAND.feet, hands: [[60, -170], [-30, -26]], mood: 'proud', look: [0.4, -0.6], seed: 14 }));
  pop(t, a + 1.2, e_(23) + 0.4, () => pill('আজকের বিদ্যুৎ ব্যবস্থার ভিত্তি', 0, 0, 32, '#9fe3ff'), 360, 180);
}
// 24–25. Business, publicity, name -> he never won
function sFame(t) {
  const a = s_(24), b = s_(25);
  spotlight(470, 780, 240, 1);
  // curtain
  ctx.fillStyle = '#5a1418'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.ellipse(i * 130, -40, 80, 260, 0, 0, Math.PI); ctx.fill(); }
  // flying newspapers
  for (let i = 0; i < 5; i++) { const t0 = a + i * 0.35, k = eo(P(t, t0, t0 + 0.8)); if (k <= 0) continue; headline(lerp(470, [150, 600, 120, 620, 380][i], k), lerp(700, [260, 300, 520, 560, 200][i], k), (i - 2) * 0.15 * k, 0.8 * k, 'EDISON'); }
  drawChar(Object.assign({}, EDISON, { x: 470, y: 700, t, dir: -1, face: 0, feet: STAND.feet, hands: [[-70, -160 + Math.sin(t * 4) * 10], [70, -160 - Math.sin(t * 4) * 10]], mood: 'laugh', seed: 15 }));
  for (let i = 0; i < 4; i++) { const ph = (t * 1.7 + i * 0.29) % 1; if (ph < 0.06) glow([380, 560, 430, 600][i], [520, 560, 900, 840][i], 120, '255,255,255', 0.8); }
  ['ব্যবসা', 'প্রচার', 'নাম'].forEach((w, i) => pop(t, a + 0.3 + i * 0.6, e_(25) + 0.3, () => pill(w, 0, 0, 30, '#ffd54a'), 470 + (i - 1) * 150, 440));
  // Tesla in the dark corner
  ctx.save(); ctx.globalAlpha = 0.85;
  drawChar(Object.assign({}, TESLA, { x: 110, y: 830, s: 0.7, t, dir: 1, face: 0.3, feet: STAND.feet, hands: STAND.down, mood: 'sad', look: [0.5, 0.3], seed: 16, slump: t > b ? 14 : 0, lean: t > b ? 0.1 : 0 }));
  ctx.restore();
  tint('#000', 0.35 * P(t, b, b + 0.5), 'source-over'); // feels darker as he loses
  if (t > b) { ctx.save(); ctx.globalAlpha = P(t, b, b + 0.5); glow(110, 760, 120, '160,190,255', 0.35); ctx.restore(); }
  pop(t, b + 0.2, e_(25) + 0.4, () => pill('কখনো জিততে পারেননি', 0, 0, 32, '#e8eefc'), 230, 1000);
}
// 26–27. End of life: no money, no companion; Edison's name everywhere
function sEnd(t) {
  const a = s_(26), b = s_(27);
  const outside = t > b ? (wx, wy, ww, wh) => {
    ctx.fillStyle = '#0d1430'; ctx.fillRect(wx, wy, ww, wh);
    for (let i = 0; i < 3; i++) { const k = back(P(t, b + 0.2 + i * 0.3, b + 0.6 + i * 0.3)); if (k > 0) headline(wx + 60 + i * 70, wy + 90 + i * 80, (i - 1) * 0.2, 0.55 * k, 'EDISON'); }
    glow(wx + ww / 2, wy + 60, 120, '255,220,120', 0.4 * P(t, b, b + 1));
  } : null;
  hotelRoom(t, { outside, pigeonHop: 1 });
  // empty wallet
  if (t > a) pop(t, a + 0.1, b + 0.2, () => {
    box(-60, -36, 120, 72, '#6b4329', 10, 4); line([[-60, -6], [60, -6]], 3);
    for (let i = 0; i < 2; i++) { const ph = (t * 0.8 + i * 0.5) % 1; ctx.save(); ctx.globalAlpha = 1 - ph; ctx.translate(10 + i * 20, -40 - ph * 80); ctx.beginPath(); ctx.ellipse(-6, 0, 8, 5, -0.5, 0, Math.PI * 2); ctx.ellipse(6, 0, 8, 5, 0.5, 0, Math.PI * 2); ctx.fillStyle = '#ccc'; ctx.fill(); ctx.restore(); }
  }, 520, 720);
  pop(t, a + 0.2, b + 0.2, () => { pill('টাকা নেই', 0, 0, 30, '#e8eefc'); cross(90, 0, 14, '#e04848', 6); }, 200, 300);
  pop(t, a + 1.3, b + 0.2, () => { pill('সঙ্গী নেই', 0, 0, 30, '#e8eefc'); cross(90, 0, 14, '#e04848', 6); }, 200, 380);
  drawChar(Object.assign({}, OLD_TESLA, { x: 210, y: 832, flip: true, t, dir: -1, lean: -0.2, slump: 16, feet: SIT.feet,
    hands: [[-110, -40 + Math.sin(t * 2) * 6], [-50, 22]], mood: t > b ? 'cry' : 'sad', tears: P(t, b + 0.6, b + 1.4), look: [0, 0.6], seed: 17,
    holding: () => { for (let i = 0; i < 4; i++) circ(-4 + i * 4, -6, 2.5, '#e8d6a0'); } }));
  tint('#0a1840', 0.2, 'multiply');
  pop(t, b + 0.8, e_(27) + 0.4, () => pill('সারা পৃথিবীর মুখে মুখে: এডিসন', 0, 0, 28, '#ffd54a'), 360, 130);
}
// 28–29. Robert Greene, The 48 Laws of Power — Law 7
function sLaw(t) {
  const a = s_(28), b = s_(29);
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1a0a0c'); g.addColorStop(1, '#3a0e12'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  rays(360, 520, 900, t * 0.5, 'rgba(255,120,90,0.06)', 16);
  const bk = back(P(t, a - 0.35, a + 0.25)), move = sm(P(t, b - 0.8, b - 0.2));
  ctx.save(); ctx.translate(360, lerp(540, 300, move)); ctx.scale(bk * lerp(1, 0.6, move), bk * lerp(1, 0.6, move)); ctx.rotate(Math.sin(t) * 0.03);
  glow(0, 0, 300, '255,160,100', 0.35);
  box(-150 + 12, -210 + 10, 300, 420, '#e8dcc4', 8, 4);
  box(-150, -210, 300, 420, '#121010', 8, 5);
  box(-130, -190, 260, 380, null, 4, 3, '#c9a24a');
  txt('THE', 0, -120, 30, '#c9a24a'); txt('48 LAWS', 0, -60, 54, '#f0e2c0'); txt('OF POWER', 0, 0, 44, '#f0e2c0');
  line([[-80, 50], [80, 50]], 3, '#c9a24a'); txt('ROBERT GREENE', 0, 110, 26, '#c9a24a', { weight: 600 });
  ctx.restore();
  pop(t, a + 0.5, b, () => pill('Robert Greene', 0, 0, 32, '#c9a24a', '#1a0a0c'), 360, 900);
  if (t > b - 0.4) {
    const k = P(t, b - 0.38, b - 0.12), sc = lerp(2.6, 1, eo(k)); // LAW 7 slams in the pause before it is spoken
    const [dx, dy] = shake(t, 8 * (1 - P(t, b - 0.12, b + 0.4)));
    ctx.save(); ctx.globalAlpha = k; ctx.translate(360 + dx, 640 + dy); ctx.scale(sc, sc);
    box(-170, -70, 340, 140, '#c0392b', 14, 6); txt('LAW 7', 0, 6, 92, '#fff');
    ctx.restore();
    fadeIn(t, b + 0.9, e_(29) + 0.4, () => { txt('Get Others to Do the Work for You,', 360, 790, 30, '#f0e2c0', { weight: 600 }); }, { rise: 20 });
    fadeIn(t, b + 3.2, e_(29) + 0.4, () => { txt('but Always Take the Credit.', 360, 840, 36, '#ffd54a', { weight: 700 }); }, { rise: 20 });
  }
}
// 30–31. People will put their name on your work
function sTaker(t) {
  const a = s_(30), b = s_(31);
  warmRoom(t);
  // tower of blocks built by "you"
  const n = Math.floor(clamp((t - a + 0.6) / 0.22, 0, 9));
  const cols = ['#f4c64e', '#f29b4b', '#e2574c', '#7cc39a', '#4f7ca8'];
  for (let i = 0; i < n; i++) box(300 - (i % 2) * 6, FLOOR - 56 - i * 56, 96, 54, cols[i % 5], 6, 4);
  const top = FLOOR - 56 * Math.max(n, 1);
  drawChar({ x: 520, y: FLOOR - 190, t, dir: -1, face: -0.5, feet: STAND.feet, hands: t > b + 0.4 ? [[-40, -170], [40, -170]] : [[-110, -60 + Math.sin(t * 8) * 30], [-60, -30]], mood: t > b + 0.4 ? 'shock' : 'focus', sweat: t > b + 0.4 ? 0 : 1, look: [-0.8, -0.4], seed: 18 });
  // the credit taker sneaks in from left and plants a flag
  const sk = eo(P(t, b - 0.4, b + 0.5));
  drawChar(Object.assign({}, TAKER, { x: lerp(-100, 150, sk), y: FLOOR - 190, t, dir: 1, face: 0.5, feet: STAND.feet, hands: t > b + 0.4 ? [[80, -200], [-30, -26]] : STAND.down, mood: 'smug', look: [0.6, -0.4], seed: 19 }));
  if (t > b + 0.4) { const k = back(P(t, b + 0.4, b + 0.8)); ctx.save(); ctx.translate(348, top); ctx.scale(k, k); line([[0, 0], [0, -110]], 5); ctx.beginPath(); ctx.moveTo(0, -110); ctx.lineTo(110, -90); ctx.lineTo(0, -66); ctx.closePath(); ctx.fillStyle = '#6b6f78'; ctx.fill(); ctx.lineWidth = 3; ctx.stroke(); txt('আমার!', 46, -88, 24, '#fff'); ctx.restore(); }
  pop(t, a + 0.3, b - 0.2, () => pill('আপনার পরিশ্রম', 0, 0, 30, '#fff'), 350, 300);
}
// 32–33. Talent is not enough; protect your work
function sProtect(t) {
  const a = s_(32), b = s_(33);
  warmRoom(t);
  const cols = ['#f4c64e', '#f29b4b', '#e2574c', '#7cc39a', '#4f7ca8'];
  for (let i = 0; i < 9; i++) box(300 - (i % 2) * 6, FLOOR - 56 - i * 56, 96, 54, cols[i % 5], 6, 4);
  const shield = back(P(t, b, b + 0.5));
  drawChar({ x: 520, y: FLOOR - 190, t, dir: -1, face: -0.5, feet: STAND.feet, hands: t > b ? [[-90, -110], [40, -26]] : [[30, -24], [-30, -24]], mood: t > b ? 'focus' : 'happy', look: [-0.4, -0.3], seed: 20,
    holding: t > b ? () => { ctx.save(); ctx.scale(shield, shield); ctx.beginPath(); ctx.moveTo(0, -80); ctx.quadraticCurveTo(70, -70, 70, -40); ctx.quadraticCurveTo(70, 50, 0, 90); ctx.quadraticCurveTo(-70, 50, -70, -40); ctx.quadraticCurveTo(-70, -70, 0, -80); ctx.fillStyle = '#4f7ca8'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(); check(0, 0, 26, '#fff', 9); ctx.restore(); } : null });
  bulbIcon(520, 300 + Math.sin(t * 3) * 6, 0.8, P(t, a, a + 0.4));
  pop(t, a + 0.2, b, () => pill('প্রতিভা', 0, 0, 32, '#ffd54a'), 360, 180);
  pop(t, a + 0.8, b, () => txt('যথেষ্ট নয়', 0, 0, 40, '#e04848', { stroke: '#fff', sw: 8 }), 360, 250);
  pop(t, b + 0.3, e_(33) + 0.4, () => pill('নিজের কাজ রক্ষা করুন', 0, 0, 32, '#7cc39a'), 360, 200);
}
// 34–36. Three tips
function sTips(t) {
  const a = s_(34), b = s_(35), c = s_(36);
  warmRoom(t);
  const card = (i, t0, title, draw) => {
    const y = 160 + i * 205, k = back(P(t, t0, t0 + 0.45)); if (k <= 0) return;
    const act = t >= t0 && (i === 2 || t < [b, c][i]);
    ctx.save(); ctx.translate(360, y); ctx.scale(k, k);
    box(-310, -95, 620, 190, act ? '#fff8e0' : '#fff', 18, 5); if (act) box(-310, -95, 620, 190, null, 18, 7, '#ffd54a');
    circ(-250, 0, 34, '#e2574c', INK, 4); txt(bn(i + 1), -250, 2, 36, '#fff');
    ctx.save(); ctx.translate(-130, 0); draw(t - t0); ctx.restore();
    txt(title, 95, 2, 36, INK, { align: 'center' });
    if (t > t0 + 1.0) check(272, 0, 16, '#2e9e5b', 8);
    ctx.restore();
  };
  card(0, a, 'লিখিত চুক্তি', u => { paper(0, 0, 100, 130, -0.05, 5); ctx.beginPath(); for (let x = 0; x < 70 * clamp(u / 0.8); x += 3) ctx.lineTo(-34 + x, 42 + Math.sin(x * 0.3) * 6); ctx.lineWidth = 3; ctx.strokeStyle = '#2a4fb0'; ctx.stroke(); });
  card(1, b, 'কাজের প্রমাণ', u => { box(-60, -40, 120, 90, '#e9b44c', 6, 4); box(-60, -54, 50, 18, '#e9b44c', 4, 4); for (let i = 0; i < 2; i++) paper(-10 + i * 16, -30 - i * 6 - Math.min(u, 0.5) * 20, 70, 50, (i - 0.5) * 0.2, 2); });
  card(2, c, 'কৃতিত্ব দাবি করুন', u => { star(0, 0, 50, '#ffd54a'); });
  // mascot proudly raising hand at the bottom on the third tip
  if (t > c) {
    const k = eo(P(t, c, c + 0.5));
    drawChar({ x: 360, y: lerp(1300, FLOOR - 190 + 120, k), s: 0.85, t, dir: 1, face: 0, feet: STAND.feet, hands: [[70, -230], [-40, -26]], mood: 'proud', blush: 1, look: [0, -0.3], seed: 21 });
  }
}
// 37–39. CTA
function sCTA(t) {
  const a = s_(37), b = s_(38), c = s_(39);
  spotlight(360, 840, 260, 0.8);
  ctx.save(); ctx.globalAlpha = 0.5; drawChar(Object.assign({}, TESLA, { x: 160, y: 760, s: 0.8, t, dir: 1, face: 0.4, feet: STAND.feet, hands: STAND.down, mood: 'sad', seed: 22 })); ctx.restore();
  drawChar({ x: 470, y: 760, t, dir: -1, face: -0.3, feet: STAND.feet, hands: t < b ? [[-40, -150], [30, -26]] : [[-100, -170], [30, -26]], mood: t < b ? 'worried' : 'happy', look: [-0.4, -0.2], seed: 23 });
  pop(t, a + 0.2, e_(37) + 0.3, () => { txt('টেসলার জায়গায়', 0, -36, 44, '#fff'); txt('আপনি কী করতেন?', 0, 30, 54, '#ffd54a', { stroke: INK, sw: 10 }); }, 360, 260);
  pop(t, b, c + 0.2, () => {
    bubble(0, 0, 360, 120, -70, 100, '#fff');
    for (let i = 0; i < 3; i++) circ(-40 + i * 40, 0, 12 + 4 * Math.max(0, Math.sin(t * 8 - i)), '#9aa0a6');
  }, 360, 280);
  pop(t, b + 0.1, c + 0.2, () => pill('কমেন্টে লিখুন', 0, 0, 36, '#ffd54a'), 360, 420);
  if (t > c) {
    const k = back(P(t, c, c + 0.45)), press = t > c + 1.0 && t < c + 1.25;
    ctx.save(); ctx.translate(360, 330); ctx.scale(k * (press ? 0.92 : 1), k * (press ? 0.92 : 1));
    const followed = t > c + 1.2;
    box(-170, -50, 340, 100, followed ? '#3a3f4a' : '#e2574c', 50, 5);
    txt(followed ? 'ফলো করা হয়েছে ✓' : 'ফলো করুন', 0, 2, 40, '#fff');
    ctx.restore();
    if (t > c + 1.3) { const r2 = (t - c - 1.3) * 3; ctx.save(); ctx.translate(560, 260); ctx.rotate(Math.sin(r2 * 6) * 0.4 * Math.max(0, 1 - r2 / 3)); ctx.beginPath(); ctx.moveTo(-22, 18); ctx.quadraticCurveTo(-22, -26, 0, -26); ctx.quadraticCurveTo(22, -26, 22, 18); ctx.closePath(); ctx.fillStyle = '#ffd54a'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke(); circ(0, 24, 6, '#ffd54a', INK, 3); ctx.restore(); }
  }
}

const SCENES = [
  [0, sHook],
  [s_(2) - 0.15, sAlone, 0.6],
  [s_(4) - 0.5, sName, 0.15],
  [s_(5) - 0.5, sYear, 0.2],
  [s_(6) - 0.1, sArrive],
  [s_(8) - 0.1, sProblems],
  [s_(10) - 0.1, sPromise],
  [s_(12) - 0.1, sWork],
  [s_(14) - 0.1, sBetrayal],
  [s_(17) - 0.1, sQuestion, 0.6],
  [s_(22) - 0.15, sLeave],
  [s_(23) - 0.1, sAC],
  [s_(24) - 0.1, sFame],
  [s_(26) - 0.1, sEnd, 0.6],
  [s_(28) - 0.45, sLaw, 0.3],
  [s_(30) - 0.1, sTaker],
  [s_(32) - 0.1, sProtect],
  [s_(34) - 0.1, sTips],
  [s_(37) - 0.1, sCTA],
];
window.render = makeRender({ SCENES, SUBS, DUR });
window.DUR = DUR;
