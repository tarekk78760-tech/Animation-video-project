// ===== Law 29 – Plan All the Way to the End: the mob (TR Universe 0.1) =====
const W = 1080, H = 1920;
const BRAND = 'TR Universe 0.1';
const SUB = [
  'ভিডিওটা রুবেল *নিজেই* ফেসবুকে দিয়েছিল,|~গর্ব করে~।',
  '*তিন দিন পর* সেই ভিডিও দেখেই|~পুলিশ~ তার বাসায় এল।',
  '*সাভারের* ছেলে রুবেল। বয়স *বাইশ*।',
  'এক সন্ধ্যায় *চায়ের দোকানে* বসে আছে।',
  'হঠাৎ ~চিৎকার~,',
  '“~চোর ধরা পড়ছে! চোর!~”',
  'রুবেল *দৌড়ে* গেল।',
  'দেখল, একটা লোককে ঘিরে ধরেছে|*অনেক মানুষ*।',
  'কেউ জানে না লোকটা ~কী চুরি~ করেছে।',
  'কেউ ~জিজ্ঞেসও~ করছে না।',
  'সবাই ~মারছে~।',
  'রুবেলও ~দুটো ঘুষি~ দিল।',
  'তারপর মোবাইল বের করে *ভিডিও* করল।',
  'রাতে *পোস্ট* দিল,',
  '“আজ এলাকার চোর ~শায়েস্তা~।”',
  'পরদিন জানা গেল, লোকটা *চোর না*।',
  'পাশের গ্রামের এক *দিনমজুর*।',
  '*রাস্তা ভুল করে*|এক বাড়ির উঠানে ঢুকে পড়েছিল।',
  'এখন হাসপাতালে, ~জীবন নিয়ে টানাটানি~।',
  'আর ভিড়ের সেই *চল্লিশজন*?',
  'সবাই ~হারিয়ে গেছে~।',
  'পুলিশের হাতে আছে শুধু *একটা ভিডিও*।',
  '~রুবেলের নিজের~ পোস্ট করা।',
  'রুবেল ভেবেছিল, সবাই মারছে,',
  'তাই দোষ ~কারো একার না~।',
  'কিন্তু আইনের চোখে *ভিড় বলে কিছু নেই*।',
  'আছে *আলাদা আলাদা মানুষ*,|*আলাদা আলাদা হাত*।',
  '*Robert Greene* তাঁর|*The 48 Laws of Power* বইয়ে|এটাকেই বলেছেন,',
  'Law 29',
  '*শেষ পর্যন্ত ভেবে* তারপর পা ফেলো।',
  'রাগের মুহূর্তে মানুষ|শুধু সামনের ~পাঁচ মিনিট~ দেখে।',
  'পরের *পাঁচ বছর* দেখে না।',
  'আর ~গুজব~ ঠিক এই দুর্বলতাটাকেই|কাজে লাগায়।',
  'তাই কোনো ভিড় দেখলে,|*হাত তোলার আগে একবার ভাবুন*।',
  '*আমি কি নিশ্চিত?*',
  '*এর শেষটা কোথায় গিয়ে দাঁড়াবে?*',
  '~সন্দেহ হলে মারবেন না~।|*পুলিশে খবর দিন*।',
  'আপনার এলাকায় কি কখনো|গুজবে এমন কিছু ঘটতে দেখেছেন?',
  '*কমেন্টে* লিখুন।',
  'আর এমন গল্প পেতে *ফলো* করে রাখুন।'
];
const HIDE_SUB = new Set([29, 35, 36, 38, 39, 40]);
const L = i => LINES[i - 1];
const lp = (i, f) => L(i).s + (L(i).e - L(i).s) * f;
function speakMouth(t, idxs, gain = 1.3) { for (const i of idxs) { const l = L(i); if (t >= l.s - .03 && t <= l.e + .05) { const f = Math.round(t * FPS); const e = ((ENV[f - 1] || 0) + (ENV[f] || 0) * 2 + (ENV[f + 1] || 0)) / 4; return clamp((e - .1) * gain * 1.4); } } return 0; }
function subHTML(i) { return SUB[i - 1].split('|').map(r => r.replace(/\*(.+?)\*/g, '<b class="a">$1</b>').replace(/~(.+?)~/g, '<b class="c">$1</b>')).join('<br>'); }
function pill(x, y, txt, bg, fg, sc = 1, fs = 44) { const w = txt.length * fs * .52 + 70; return `<g transform="translate(${x},${y}) scale(${sc})" opacity="${clamp(sc)}"><rect x="${-w / 2}" y="${-fs * .95}" width="${w}" height="${fs * 1.9}" rx="${fs * .95}" fill="${bg}"/><text y="${fs * .36}" text-anchor="middle" font-size="${fs}" font-weight="700" fill="${fg}">${txt}</text></g>`; }
function zoomG(cx, cy, z, inner) { return `<g transform="translate(${cx},${cy}) scale(${z}) translate(${-cx},${-cy})">${inner}</g>`; }
function bigText(y, txt, fs, col, op, dy = 0, stroke = '#14213D') { return `<text x="540" y="${y + dy}" text-anchor="middle" font-size="${fs}" font-weight="700" fill="${col}" opacity="${op}" stroke="${stroke}" stroke-width="${fs * .07}" paint-order="stroke">${txt}</text>`; }
function cursor() { return `<path d="M0,0 L0,80 L20,62 L36,98 L52,90 L36,56 L62,56Z" fill="#fff" stroke="#14213D" stroke-width="5" stroke-linejoin="round"/>`; }
function orbitLogo(t, r) { const a = t * 1.4; return `<circle r="${r * .42}" fill="${C.amber}"/><ellipse rx="${r}" ry="${r * .36}" fill="none" stroke="#fff" stroke-width="${r * .06}" transform="rotate(-24)"/><circle cx="${Math.cos(a) * r}" cy="${Math.sin(a) * r * .36}" r="${r * .1}" fill="${C.teal}" transform="rotate(-24)"/><text y="${r * .15}" text-anchor="middle" font-size="${r * .38}" font-weight="700" fill="#14213D">TR</text>`; }
function brandTag(dark) { return `<g transform="translate(60,96)"><g transform="translate(26,-12)">${orbitLogo(0, 26).replace(/<text.*<\/text>/, '')}</g><text x="70" y="0" font-size="34" font-weight="700" fill="#ffffff" stroke="#0E1730" stroke-width="5" paint-order="stroke" opacity=".95">${BRAND}</text></g>`; }
function heartIcon(x, y, s, col) { return `<path transform="translate(${x},${y}) scale(${s})" d="M0,12 C-22,-6 -30,-22 -16,-30 C-8,-35 0,-28 0,-22 C0,-28 8,-35 16,-30 C30,-22 22,-6 0,12Z" fill="${col}"/>`; }
function crossIcon(x, y, s, col) { return `<g transform="translate(${x},${y}) scale(${s})"><circle r="40" fill="${col}"/><path d="M-16,-16 L16,16 M16,-16 L-16,16" stroke="#fff" stroke-width="10" stroke-linecap="round"/></g>`; }
function shieldIcon(x, y, s, col) { return `<g transform="translate(${x},${y}) scale(${s})"><path d="M0,-90 L74,-60 C74,10 46,60 0,90 C-46,60 -74,10 -74,-60Z" fill="${col}"/><path d="M-30,0 L-8,24 L34,-24" stroke="#fff" stroke-width="14" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`; }
function bubbleT(x, y, w, txt, col, sc, fs = 50, tail = 'left') { return `<g transform="translate(${x},${y}) scale(${sc})" opacity="${clamp(sc)}">${bubble(-w / 2, -70, w, 130, '#fff', col, tail)}<text y="12" text-anchor="middle" font-size="${fs}" font-weight="700" fill="${col}">${txt}</text></g>`; }
function satWrap(sat, inner) { const k = Math.round(clamp(sat) * 10); return k >= 10 ? inner : `<g filter="url(#sat${k})">${inner}</g>`; }
function bgInk(t) { let s = `<rect width="${W}" height="${H}" fill="url(#gInk)"/>`; for (let i = 0; i < 26; i++) s += `<circle cx="${(i * 397) % W}" cy="${(i * 613) % H}" r="${1.5 + (i % 3)}" fill="#fff" opacity="${.25 + .25 * Math.sin(t * 1.4 + i)}"/>`; return s; }
function bgPaper(t) { return `<rect width="${W}" height="${H}" fill="${C.paper}"/><circle cx="${880 + Math.sin(t * .3) * 20}" cy="380" r="420" fill="${C.amber}" opacity=".08"/><circle cx="160" cy="1560" r="360" fill="${C.teal}" opacity=".07"/>`; }
const ROOM = (t, o) => messRoom(t, o);


function fbPost(t, opts = {}) { // phone feed with Rubel's post
  return `<rect x="-172" y="-350" width="344" height="700" fill="#F0F2F5"/><rect x="-172" y="-350" width="344" height="70" fill="#3B5BA9"/><text x="-150" y="-305" font-size="26" font-weight="700" fill="#fff">ফেসবুক</text>
  <circle cx="-130" cy="-240" r="24" fill="#1F6E6A"/><text x="-96" y="-246" font-size="24" font-weight="700" fill="#14213D">রুবেল</text><text x="-96" y="-218" font-size="18" font-weight="500" fill="#8A8F9C">${opts.time || 'এইমাত্র'}</text>
  <text x="-150" y="-170" font-size="22" font-weight="700" fill="#14213D">আজ এলাকার চোর শায়েস্তা।</text>
  <rect x="-160" y="-150" width="320" height="230" rx="10" fill="#2A2A3E"/>${mobRing(0, 30, .3, t, { beat: true, n: 9 })}<g transform="translate(0,-36)"><circle r="34" fill="#fff" opacity=".85"/><path d="M-12,-18 L20,0 L-12,18Z" fill="#2A2A3E"/></g>
  <text x="-150" y="120" font-size="20" font-weight="600" fill="#8A8F9C">${opts.stats || ''}</text>`;
}
const SCENES = [
  { from: 1, dark: true, draw(t, lt) { // Rubel posted the video himself, proudly
      let s = `<rect width="${W}" height="${H}" fill="#14182A"/>`;
      s += person({ kind: 'rubel', x: 540, y: 1250, s: 1.2, expr: 'smirk', look: [0, -1], blink: blinkAt(t, 1) });
      s += `<g transform="translate(0,${(1 - eo(prog(lt, 0, .5))) * 300})">${phone(540, 700, .95, fbPost(t, { stats: '👁 ' + bn(Math.round(prog(lt, .3, 2.5) * 2400)) }), 0)}</g>`;
      s += `<path d="M540,1050 L380,1250 L700,1250Z" fill="#7FB3D5" opacity=".1"/>`;
      s += pill(540, 300, 'গর্ব করে পোস্ট', C.amber, C.ink, pop(t, lp(1, .6), .4), 46);
      return s;
  } },
  { from: 2, dark: true, draw(t, lt) { // 3 days later the police came to his house
      let s = houseDoor(t, { night: true, knock: t > lp(2, .5) });
      s += `<rect width="${W}" height="${H}" fill="${Math.sin(t * 8) > 0 ? '#E53935' : '#1E88E5'}" opacity="${.12 * eo(prog(lt, .2, .5))}"/>`;
      s += person({ kind: 'police', x: 290, y: 1260, s: .85, expr: 'stern', look: [1, 0], blink: blinkAt(t, 2) }) + person({ kind: 'police', x: 830, y: 1280, s: .8, expr: 'stern', look: [-1, 0], blink: blinkAt(t, 3) });
      s += pill(540, 330, '৩ দিন পর', C.coral, '#fff', pop(lt, 0, .4), 50);
      return s;
  } },
  { from: 3, xf: true, draw(t, lt) { // Rubel from Savar, 22
      let s = teaStall(t);
      s += sitRubel(540, 1330, .8, t, { expr: 'smile', blink: blinkAt(t, 1) });
      s += `<g transform="translate(540,420) scale(${pop(lt, .1, .45)})">${`<rect x="-280" y="-84" width="560" height="168" rx="22" fill="#fff" filter="url(#shadow)"/><text x="0" y="-6" text-anchor="middle" font-size="58" font-weight="700" fill="${C.ink}">রুবেল · ২২</text><text x="0" y="50" text-anchor="middle" font-size="32" font-weight="600" fill="${C.teal}">সাভার</text>`}</g>`;
      return s;
  } },
  { from: 4, draw(t, lt) { // evening at the tea stall
      let s = teaStall(t);
      s += person({ kind: 'shop', x: 820, y: 1060, s: .7, expr: 'smile', look: [-1, 0], blink: blinkAt(t, 3) });
      s += sitRubel(430, 1330, .8, t, { expr: 'neutral', cupUp: Math.sin(t * 1.2) > .3, blink: blinkAt(t, 1) });
      return s;
  } },
  { from: 5, draw(t, lt) { // suddenly, shouting
      let s = teaStall(t) + `<rect width="${W}" height="${H}" fill="#000" opacity=".2"/>`;
      s += zoomG(430, 1100, 1 + lt * .12, sitRubel(430, 1330, .8, t, { expr: 'worried', look: [1, -.3] }));
      for (let i = 0; i < 3; i++) { const q = (lt * 1.6 + i / 3) % 1; s += `<path d="M${940 - q * 120},${700 + i * 60} q-30,-30 0,-60" stroke="${C.coral}" stroke-width="${8 * (1 - q)}" fill="none" opacity="${1 - q}"/>`; }
      return s;
  } },
  { from: 6, draw(t, lt) { // "Thief caught! Thief!"
      let s = villageLane(t);
      s += mobRing(540, 1250, .85, t, { beat: false });
      s += `<g transform="translate(260,1060)">${person({ kind: 'customer', x: 0, y: 0, s: .75, expr: 'shout', mouth: speakMouth(t, [6]) || .6, look: [1, 0] })}</g>`;
      s += bubbleT(620, 640, 600, 'চোর ধরা পড়ছে! চোর!', C.coral, pop(t, L(6).s, .3), 50);
      return s;
  } },
  { from: 7, draw(t, lt) { // Rubel ran there
      let s = villageLane(t);
      s += walkingRubel(lerp(-150, 640, eo(prog(lt, 0, 1))), 1650, 1.2, t, { run: true });
      return s;
  } },
  { from: 8, draw(t, lt) { // a man surrounded by many people
      let s = villageLane(t) + `<rect width="${W}" height="${H}" fill="#000" opacity=".15"/>`;
      s += zoomG(540, 1200, 1 + lt * .05, mobRing(540, 1240, .9, t, { beat: false, n: 16 }) + `<g transform="translate(540,1050)">${person({ kind: 'poor', x: 0, y: 0, s: .55, expr: 'worried', look: [0, -.4], sweat: 1, t })}</g>` + crowdFront(t));
      return s;
  } },
  { from: 9, dark: true, draw(t, lt) { // nobody knows what he stole
      let s = `<rect width="${W}" height="${H}" fill="#14161E"/>`;
      for (let i = 0; i < 6; i++) s += silhouetteP(130 + i * 165, 1200, .7, '#262A36');
      for (let i = 0; i < 6; i++) { const p = pop(lt, i * .1, .3); s += `<text x="${130 + i * 165}" y="${830}" text-anchor="middle" font-size="${90 * p}" font-weight="700" fill="${C.amber}">?</text>`; }
      s += pill(540, 500, 'কী চুরি?', '#fff', C.ink, pop(lt, .4, .4), 52);
      return s;
  } },
  { from: 10, dark: true, draw(t, lt) { // nobody even asks
      let s = `<rect width="${W}" height="${H}" fill="#14161E"/>`;
      for (let i = 0; i < 6; i++) s += silhouetteP(130 + i * 165, 1200, .7, '#262A36');
      s += `<g transform="translate(540,700) scale(${pop(lt, .1, .4)})"><rect x="-220" y="-80" width="440" height="160" rx="30" fill="#fff"/><text x="40" y="22" text-anchor="middle" font-size="56" font-weight="700" fill="${C.ink}">প্রশ্ন</text>${crossIcon(-140, 0, 1, C.coral)}</g>`;
      return s;
  } },
  { from: 11, draw(t, lt) { // everyone is beating (non-graphic)
      let s = villageLane(t) + `<rect width="${W}" height="${H}" fill="#3A0A0A" opacity=".2"/>`;
      s += mobRing(540, 1240, .9, t, { beat: true, n: 16 }) + crowdFront(t, { beat: true });
      for (let i = 0; i < 3; i++) s += impactStar(400 + i * 140, 1000 + (i % 2) * 60, .8, t + i * .3, true);
      s += `<rect width="${W}" height="${H}" fill="#fff" opacity="${Math.max(0, Math.sin(t * 14)) * .05}"/>`;
      return s;
  } },
  { from: 12, draw(t, lt) { // Rubel threw two punches too
      let s = villageLane(t) + `<rect width="${W}" height="${H}" fill="#3A0A0A" opacity=".2"/>`;
      s += mobRing(640, 1240, .8, t, { beat: true, n: 12 });
      const sw = clamp(Math.sin((lt) * 6.5) * 1.2);
      s += punchRubel(320, 1700, 1.25, t, Math.max(0, sw));
      if (sw > .7) s += impactStar(560, 1260, 1, t, true);
      s += pill(540, 380, '২টা ঘুষি', C.coral, '#fff', pop(lt, .3, .4), 50);
      return s;
  } },
  { from: 13, draw(t, lt) { // then recorded on the phone
      let s = villageLane(t) + `<rect width="${W}" height="${H}" fill="#000" opacity=".35"/>`;
      s += `<g opacity=".5">${mobRing(540, 1100, .8, t, { beat: true })}</g>`;
      const inner = `<rect x="-172" y="-350" width="344" height="700" fill="#2A2A3E"/>${mobRing(0, 120, .42, t, { beat: true, n: 10 })}<g transform="translate(-140,-310)"><circle r="10" fill="#E53935" opacity="${Math.sin(t * 6) > 0 ? 1 : .3}"/><text x="20" y="10" font-size="26" font-weight="700" fill="#fff">REC ০০:${bn(String(Math.min(59, Math.floor(lt * 7))).padStart(2, '0'))}</text></g>`;
      s += `<g transform="translate(0,${(1 - eo(prog(lt, 0, .5))) * 500})">${hand(640, 1500, 1.6, -6, '#A86F48').replace('#4A6FA5', '#185A56')}${phone(560, 1080, 1.05, inner, -6)}</g>`;
      return s;
  } },
  { from: 14, xf: true, dark: true, draw(t, lt) { // at night he posted
      let s = `<rect width="${W}" height="${H}" fill="#14182A"/>`;
      s += sitRubel(540, 1500, .7, t, { expr: 'smirk', look: [0, -.4] }).replace(/<rect x="-300" y="56".*?<\/rect>/, '');
      const inner = t < L(15).s ? `<rect x="-172" y="-350" width="344" height="700" fill="#F0F2F5"/><text x="-150" y="-280" font-size="26" font-weight="700" fill="#14213D">নতুন পোস্ট</text><rect x="-150" y="-250" width="300" height="200" fill="#2A2A3E"/>${mobRing(0, -110, .3, t, { beat: true, n: 9 })}<rect x="-150" y="0" width="300" height="20" rx="10" fill="#DDE1E7"/><rect x="-150" y="0" width="${300 * eo(prog(lt, .1, .8))}" height="20" rx="10" fill="${C.teal}"/>` : fbPost(t);
      s += phone(540, 760, 1.15, inner, 0);
      return s;
  } },
  { from: 16, xf: true, draw(t, lt) { // next day: he was not a thief
      let s = bgPaper(t);
      s += person({ kind: 'poor', x: 540, y: 1060, s: 1.25, expr: 'neutral', blink: blinkAt(t, 3) });
      const st = prog(t, lp(16, .5), .25);
      if (st > 0) s += `<g opacity="${clamp(st * 2)}">${stamp(540, 520, lerp(1.6, 1, eo(st)), 'চোর না', C.teal, -8)}</g>`;
      s += pill(540, 300, 'পরদিন', C.ink, '#fff', pop(lt, 0, .4), 46);
      return s;
  } },
  { from: 17, draw(t, lt) { // a day labourer from the next village
      let s = villageLane(t + 20).replace('url(#gDusk2)', '#C9DCE6');
      s += person({ kind: 'poor', x: 540, y: 1060, s: 1.15, expr: 'neutral', blink: blinkAt(t, 3) });
      s += `<g transform="translate(830,1240) rotate(-20)"><rect x="-8" y="-120" width="16" height="200" fill="#6E5236"/><path d="M-60,-140 L60,-140 L40,-110 L-40,-110Z" fill="#8A9AA4"/></g>`;
      s += pill(540, 400, 'দিনমজুর', C.teal, '#fff', pop(lt, .1, .4), 52);
      return s;
  } },
  { from: 18, draw(t, lt) { // lost his way and entered a courtyard
      let s = villageLane(t);
      const p = clamp(lt / (L(18).e - L(18).s + .3));
      s += `<path d="M120,1700 C300,1500 500,1600 640,1300" stroke="#F2C94C" stroke-width="10" fill="none" stroke-dasharray="20 16" opacity=".8"/><text x="200" y="1500" font-size="80" font-weight="700" fill="#F2C94C">?</text>`;
      s += walkerJ(lerp(140, 640, p), lerp(1720, 1340, p), lerp(1.1, .7, p), t, { col: '#A89A80', skin: '#8E5A38', beard: '#2A2220', seed: 1 });
      s += pill(540, 380, 'পথ ভুল', C.amber, C.ink, pop(lt, .3, .4), 50);
      return s;
  } },
  { from: 19, xf: true, draw(t, lt) { // now in hospital, fighting for life
      let s = hospitalRoom(t) + hospitalBed(560, 1250, 1.1, t);
      return s;
  } },
  { from: 20, dark: true, draw(t, lt) { // and the forty in the crowd?
      let s = `<rect width="${W}" height="${H}" fill="#14161E"/>`;
      for (let r = 0; r < 4; r++) for (let c = 0; c < 10; c++) s += silhouetteP(60 + c * 106, 700 + r * 220, .32, '#3A3F4E');
      s += pill(540, 380, '৪০ জন', C.amber, C.ink, pop(lt, .1, .4), 56);
      return s;
  } },
  { from: 21, dark: true, draw(t, lt) { // all vanished
      let s = `<rect width="${W}" height="${H}" fill="#14161E"/>`;
      for (let r = 0; r < 4; r++) for (let c = 0; c < 10; c++) { const i = r * 10 + c, f = clamp(prog(lt, (i % 7) * .08, .4)); s += `<g opacity="${1 - f}" transform="translate(0,${-f * 40})">${silhouetteP(60 + c * 106, 700 + r * 220, .32, '#3A3F4E')}</g>`; }
      s += bigText(1100, 'উধাও', 120, '#9AA6BF', eo(prog(lt, .4, .4)), 0, '#14161E');
      return s;
  } },
  { from: 22, xf: true, draw(t, lt) { // police have only one video
      let s = `<rect width="${W}" height="${H}" fill="#E6EAF0"/><rect y="1240" width="${W}" height="${H - 1240}" fill="#8A6A48"/>`;
      s += person({ kind: 'police', x: 300, y: 1000, s: 1.0, expr: 'stern', look: [1, .3], blink: blinkAt(t, 2) });
      s += phone(760, 900, .85, fbPost(t, { time: '৩ দিন আগে' }), 4);
      s += pill(540, 330, 'একটাই প্রমাণ', C.ink, '#fff', pop(lt, .2, .4), 48);
      return s;
  } },
  { from: 23, draw(t, lt) { // posted by Rubel himself
      let s = `<rect width="${W}" height="${H}" fill="#E6EAF0"/>`;
      s += zoomG(540, 820, lerp(1, 1.5, eo(prog(lt, 0, 1))), phone(540, 820, .95, fbPost(t, { time: '৩ দিন আগে' }), 0));
      s += `<circle cx="${lerp(540, 470, 0)}" cy="${lerp(820, 640, 0)}" r="0"/>`;
      s += pill(540, 1350, 'নিজের পোস্ট', C.coral, '#fff', pop(lt, .4, .4), 54);
      return s;
  } },
  { from: 24, xf: true, draw(t, lt) { // Rubel thought: everyone was beating, so it's nobody's fault alone
      let s = `<rect width="${W}" height="${H}" fill="#1E2230"/>`;
      s += person({ kind: 'rubel', x: 540, y: 1250, s: 1.1, expr: t > L(25).s ? 'smirk' : 'neutral', look: [0, -.6], blink: blinkAt(t, 1) });
      const p = pop(lt, .1, .5);
      s += `<g transform="translate(560,620) scale(${p})" opacity="${clamp(p)}"><ellipse rx="380" ry="230" fill="#fff"/><circle cx="-230" cy="250" r="26" fill="#fff"/>${[0, 1, 2, 3, 4].map(i => silhouetteP(-240 + i * 120, 40, .3, '#5A606C')).join('')}<text y="160" text-anchor="middle" font-size="40" font-weight="700" fill="${C.ink}">${t > L(25).s ? 'দোষ কারো একার না' : 'সবাই মারছে'}</text></g>`;
      return s;
  } },
  { from: 26, xf: true, dark: true, draw(t, lt) { // in the eyes of the law there's no crowd
      let s = bgInk(t);
      s += lawScale(540, 760, 1.3, Math.sin(t) * 3);
      if (t < L(27).s) { s += `<g opacity="${eo(prog(lt, .4, .5))}">${[0, 1, 2, 3, 4, 5].map(i => silhouetteP(190 + i * 140, 1350, .5, '#3A3F4E')).join('')}</g>`; const c = pop(t, lp(26, .5), .4); s += `<g transform="translate(540,1290) scale(${c})" opacity="${clamp(c)}">${crossIcon(0, 0, 2.2, C.coral)}</g>`; }
      else { [0, 1, 2, 3].forEach(i => { const p = pop(t, L(27).s + i * .3, .35); s += `<g transform="translate(${200 + i * 230},1380) scale(${p})" opacity="${clamp(p)}">${silhouetteP(0, 0, .45, '#9AA6BF')}${handIcon(0, -320, .8, C.amber)}<text y="150" text-anchor="middle" font-size="30" font-weight="700" fill="#fff">মানুষ ${bn(i + 1)}</text></g>`; }); }
      return s;
  } },
  { from: 28, xf: true, dark: true, draw(t, lt) { // 48 Laws: Law 29
      const l29 = L(29), l30 = L(30);
      let s = bgInk(t);
      const up = eo(prog(t, l29.s - .1, .6)), bp = eo(prog(lt, .1, .7));
      s += `<g transform="translate(540,${lerp(900, 430, up)}) scale(${lerp(1, .5, up)}) rotate(${lerp(-6, 0, bp)})" opacity="${bp}"><rect x="-250" y="-340" width="500" height="680" rx="14" fill="#1F3A2E"/><rect x="-250" y="-340" width="40" height="680" rx="8" fill="#16291F"/><rect x="-200" y="-300" width="420" height="600" fill="none" stroke="${C.amber}" stroke-width="4"/><text x="10" y="-180" text-anchor="middle" font-size="30" font-weight="600" fill="${C.amber}" letter-spacing="6">ROBERT GREENE</text><text x="10" y="-40" text-anchor="middle" font-size="84" font-weight="700" fill="#F6EFE4">The 48</text><text x="10" y="50" text-anchor="middle" font-size="84" font-weight="700" fill="#F6EFE4">Laws of</text><text x="10" y="140" text-anchor="middle" font-size="84" font-weight="700" fill="#F6EFE4">Power</text><rect x="-40" y="200" width="100" height="5" fill="${C.amber}"/></g>`;
      const p = pop(t, l29.s + .1, .45);
      s += `<g transform="translate(540,900) scale(${p})" opacity="${clamp(p)}"><rect x="-170" y="-80" width="340" height="160" rx="24" fill="${C.amber}"/><text y="30" text-anchor="middle" font-size="96" font-weight="700" fill="${C.ink}">LAW 29</text></g>`;
      const q = eo(prog(t, lp(29, .35), .5));
      s += `<text x="540" y="${1090 + (1 - q) * 30}" text-anchor="middle" font-size="58" font-weight="700" fill="#fff" opacity="${q}">Plan All the Way to the End.</text>`;
      return s;
  } },
  { from: 30, dark: true, draw(t, lt) { // think it through to the end before you step
      let s = bgInk(t);
      const p = clamp(lt / (L(30).e - L(30).s + .2));
      s += `<path d="M140,1400 C340,1200 600,1300 940,700" stroke="#9AA6BF" stroke-width="10" fill="none" stroke-dasharray="22 18"/><circle cx="940" cy="700" r="40" fill="${C.amber}"/><text x="940" y="620" text-anchor="middle" font-size="40" font-weight="700" fill="${C.amber}">শেষ</text>`;
      s += `<circle cx="${lerp(140, 940, eio(p))}" cy="${lerp(1400, 700, eio(p)) - Math.sin(p * Math.PI) * 120}" r="22" fill="#fff"/>`;
      s += walkingRubel(160, 1520, .9, t * .2, {});
      return s;
  } },
  { from: 31, xf: true, draw(t, lt) { // in anger people see only the next 5 minutes, not 5 years
      let s = bgPaper(t);
      const a = pop(lt, .1, .4), b = pop(t, L(32).s, .4);
      s += `<g transform="translate(300,800) scale(${a})" opacity="${clamp(a)}"><circle r="190" fill="#fff" stroke="${C.coral}" stroke-width="10"/>${wallClock(0, -10, 1.2, t * 20, {})}<text y="250" text-anchor="middle" font-size="46" font-weight="700" fill="${C.coral}">৫ মিনিট</text></g>`;
      s += `<g transform="translate(780,800) scale(${b})" opacity="${clamp(b) * .9}"><circle r="190" fill="#fff" stroke="${C.mute}" stroke-width="10" stroke-dasharray="20 14"/>${calendarPage(0, 0, .8, '৫', 'বছর', C.mute)}<text y="250" text-anchor="middle" font-size="46" font-weight="700" fill="${C.mute}">৫ বছর</text></g>`;
      if (t > L(32).s) s += `<g transform="translate(780,800)" opacity="${eo(prog(t, L(32).s + .3, .4))}">${crossIcon(140, -140, 1, C.coral)}</g>`;
      return s;
  } },
  { from: 33, dark: true, draw(t, lt) { // rumours exploit this weakness
      let s = `<rect width="${W}" height="${H}" fill="#1E2230"/>`;
      const words = ['চোর!', 'ধর!', 'মার!', 'চোর!', 'ধর!'];
      words.forEach((w, i) => { const p = pop(lt, .1 + i * .3, .3); s += bubbleT(200 + (i % 3) * 330, 560 + Math.floor(i / 3) * 200 + (i % 2) * 40, 260, w, C.coral, p, 52, i % 2 ? 'right' : 'left'); });
      for (let i = 0; i < 6; i++) s += silhouetteP(110 + i * 172, 1350, .6, '#3A3F4E');
      s += pill(540, 330, 'গুজব', C.coral, '#fff', pop(lt, 0, .4), 56);
      return s;
  } },
  { from: 34, xf: true, draw(t, lt) { // before raising a hand, think once
      let s = bgPaper(t);
      s += person({ kind: 'rubel', x: 540, y: 1100, s: 1.15, expr: 'stern', look: [0, 0], blink: blinkAt(t, 1) });
      const p = pop(t, lp(34, .45), .4);
      s += `<g transform="translate(540,460) scale(${p})" opacity="${clamp(p)}"><circle r="120" fill="${C.amber}"/><rect x="-70" y="-70" width="40" height="140" rx="16" fill="#fff"/><rect x="30" y="-70" width="40" height="140" rx="16" fill="#fff"/></g>`;
      s += pill(540, 640, 'থামুন, ভাবুন', C.ink, '#fff', p, 46);
      return s;
  } },
  { from: 35, dark: true, draw(t, lt) { // "Am I sure?" "Where will this end?"
      let s = bgInk(t);
      s += bigText(760, 'আমি কি নিশ্চিত?', 96, '#fff', eo(prog(t, L(35).s, .3)), 0, '#0E1730');
      s += bigText(980, 'এর শেষটা কোথায়', 86, C.amber, eo(prog(t, L(36).s, .3)), 0, '#0E1730');
      s += bigText(1080, 'গিয়ে দাঁড়াবে?', 86, C.amber, eo(prog(t, L(36).s + .2, .3)), 0, '#0E1730');
      return s;
  } },
  { from: 37, xf: true, draw(t, lt) { // if in doubt don't beat; call the police
      let s = bgPaper(t);
      const a = pop(lt, .05, .4), b = pop(t, lp(37, .5), .4);
      s += `<g transform="translate(540,620) scale(${a})" opacity="${clamp(a)}"><rect x="-380" y="-110" width="760" height="220" rx="40" fill="#fff" filter="url(#shadow)"/>${handIcon(-250, 10, 1.1, C.coral)}${crossIcon(-250, 10, .9, C.coral)}<text x="60" y="22" text-anchor="middle" font-size="58" font-weight="700" fill="${C.coral}">মারবেন না</text></g>`;
      s += `<g transform="translate(540,960) scale(${b})" opacity="${clamp(b)}"><rect x="-380" y="-110" width="760" height="220" rx="40" fill="${C.teal}"/><g transform="translate(-250,0)"><rect x="-44" y="-74" width="88" height="148" rx="14" fill="#fff"/><text y="16" text-anchor="middle" font-size="40" font-weight="700" fill="${C.teal}">৯৯৯</text></g><text x="60" y="22" text-anchor="middle" font-size="56" font-weight="700" fill="#fff">পুলিশে খবর দিন</text></g>`;
      s += person({ kind: 'police', x: 540, y: 1460, s: .7, expr: 'smile', blink: blinkAt(t, 2) });
      return s;
  } },
  { from: 38, xf: true, draw(t, lt) { // CTA
      let s = bgPaper(t);
      const a = eo(prog(lt, .05, .5));
      s += `<g opacity="${a}"><text x="540" y="400" text-anchor="middle" font-size="64" font-weight="700" fill="${C.ink}">আপনার এলাকায় কি কখনো</text><text x="540" y="500" text-anchor="middle" font-size="64" font-weight="700" fill="${C.ink}"><tspan fill="${C.coral}">গুজবে</tspan> এমন কিছু ঘটতে</text><text x="540" y="600" text-anchor="middle" font-size="64" font-weight="700" fill="${C.ink}">দেখেছেন?</text></g>`;
      for (let i = 0; i < 5; i++) s += silhouetteP(170 + i * 185, 1350, .55, '#9AA6BF');
      const p = pop(t, L(39).s - .1, .4);
      s += `<g transform="translate(540,800) scale(${p})" opacity="${clamp(p)}"><rect x="-260" y="-58" width="520" height="116" rx="58" fill="${C.teal}"/><path d="M-200,-22 h60 a12,12 0 0 1 12,12 v30 a12,12 0 0 1 -12,12 h-34 l-16,14 v-14 h-10 a12,12 0 0 1 -12,-12 v-30 a12,12 0 0 1 12,-12z" fill="#fff"/><text x="30" y="18" text-anchor="middle" font-size="50" font-weight="700" fill="#fff">কমেন্টে লিখুন</text></g>`;
      const k = eo(prog(t, L(39).s + .2, .4)); if (k > 0) s += `<g transform="translate(${lerp(820, 660, k)},${lerp(1000, 840, k)})">${cursor()}</g>`;
      return s;
  } },
  { from: 40, dark: true, draw(t, lt) { // end card
      let s = bgInk(t);
      s += `<g transform="translate(540,760) scale(${pop(lt, .05, .5)})">${orbitLogo(t, 120)}</g>`;
      const b = eo(prog(lt, .3, .5));
      s += `<g opacity="${b}"><text x="540" y="1020" text-anchor="middle" font-size="96" font-weight="700" fill="#fff">${BRAND}</text><text x="540" y="1100" text-anchor="middle" font-size="40" font-weight="500" fill="#ffffffaa">গল্পে গল্পে জীবনের কৌশল</text></g>`;
      const p = pop(lt, .7, .45), clicked = lt > 1.6;
      s += `<g transform="translate(540,1280) scale(${p * (lt > 1.45 && lt < 1.6 ? .92 : 1)})" opacity="${clamp(p)}"><rect x="${clicked ? -290 : -210}" y="-62" width="${clicked ? 580 : 420}" height="124" rx="62" fill="${clicked ? '#fff' : C.amber}"/><text y="20" text-anchor="middle" font-size="54" font-weight="700" fill="${C.ink}">${clicked ? '✓ ফলো করা হয়েছে' : '+ ফলো করুন'}</text></g>`;
      const k = eo(prog(lt, .9, .5)); if (k > 0) s += `<g transform="translate(${lerp(820, 600, k)},${lerp(1500, 1300, k)})">${cursor()}</g>`;
      s += `<rect width="${W}" height="${H}" fill="#000" opacity="${eo(prog(t, LINES[LINES.length - 1].e + 1.0, .6))}"/>`;
      return s;
  } }
];

function sceneStart(i) { return i === 0 ? 0 : Math.max(0, L(SCENES[i].from).s - .08); }
function sceneAt(t) { let k = 0; for (let i = 0; i < SCENES.length; i++) if (t >= sceneStart(i)) k = i; return k; }
const DEFS = `<defs>
<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .9 0"/></filter>
<radialGradient id="vig" cx="50%" cy="45%" r="75%"><stop offset="58%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity=".6"/></radialGradient>
${Array.from({ length: 10 }, (_, k) => `<filter id="sat${k}"><feColorMatrix type="saturate" values="${(k / 10).toFixed(2)}"/></filter>`).join('')}
<linearGradient id="gInk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1A2B50"/><stop offset="1" stop-color="#0E1730"/></linearGradient>
<linearGradient id="gSkyL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8EC3E6"/><stop offset="1" stop-color="#F7E2BE"/></linearGradient>
<linearGradient id="gNightL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0E1530"/><stop offset="1" stop-color="#2E2A50"/></linearGradient>
<linearGradient id="gGrime" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#3A2A1A" stop-opacity=".35"/></linearGradient>
<linearGradient id="gWallStain" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".1"/><stop offset="1" stop-color="#3A3020" stop-opacity=".25"/></linearGradient>
<linearGradient id="gDusk2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2A2A4E"/><stop offset=".6" stop-color="#8A4A5A"/><stop offset="1" stop-color="#E0915A"/></linearGradient><linearGradient id="gPanel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".08"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient>
<linearGradient id="gGrade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFB86B" stop-opacity=".10"/><stop offset=".55" stop-color="#FFB86B" stop-opacity="0"/><stop offset="1" stop-color="#1E5A6E" stop-opacity=".16"/></linearGradient>
<filter id="shadow" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="14" stdDeviation="18" flood-color="#14213D" flood-opacity=".2"/></filter>
</defs>`;
function frameSVG(t) {
  _pid = 0;
  const k = sceneAt(t), sc = SCENES[k], st = sceneStart(k);
  let body = sc.draw(t, t - st);
  if (sc.xf && k > 0 && t - st < .35) { const pv = SCENES[k - 1]; body = pv.draw(st, st - sceneStart(k - 1)) + `<g opacity="${eio((t - st) / .35)}">${body}</g>`; }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Hind Siliguri">${DEFS}${body}<rect width="${W}" height="${H}" fill="url(#gGrade)"/>${vignette(sc.dark ? .5 : .3)}${grain(.045)}${brandTag(sc.dark)}</svg>`;
}
function subAt(t) {
  for (let i = 1; i <= LINES.length; i++) {
    const l = L(i), next = LINES[i] ? LINES[i].s : l.e + .4, end = Math.min(next - .02, l.e + .35);
    if (t >= l.s - .05 && t < end) return HIDE_SUB.has(i) ? null : { i, p: clamp((t - l.s + .05) / .18) };
  }
  return null;
}
function renderFrame(t) {
  document.getElementById('stage').innerHTML = frameSVG(t);
  const sb = document.getElementById('sub'), s = subAt(t);
  if (!s) { sb.style.opacity = 0; return; }
  if (sb.dataset.i != s.i) { sb.innerHTML = subHTML(s.i); sb.dataset.i = s.i; }
  sb.style.opacity = s.p; sb.style.transform = `translateX(-50%) scale(${.94 + .06 * eo(s.p)})`;
}
