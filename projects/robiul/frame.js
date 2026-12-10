// Renders the campaign frame (background + text, with a transparent window
// for the video) as two 1080x1920 PNGs: bg.png (behind) and frame.png (on top).
// Usage: node projects/robiul/frame.js <outdir>
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const outDir = process.argv[2];
fs.mkdirSync(outDir, { recursive: true });

// video window (must match build.py)
const BOX = { x: 70, y: 400, w: 940, h: 1175 };

const css = `
  *{margin:0;padding:0;box-sizing:border-box}
  html,body{width:1080px;height:1920px;overflow:hidden;background:transparent}
  body{font-family:'Hind Siliguri','Noto Sans Bengali',sans-serif;position:relative}
  .bg{position:absolute;inset:0;
    background:
      radial-gradient(ellipse at 50% 0%, rgba(255,255,255,.18), transparent 55%),
      linear-gradient(180deg,#0b6b3a 0%,#08552e 38%,#064424 62%,#0b6b3a 100%)}
  .rays{position:absolute;inset:0;opacity:.10;
    background:repeating-conic-gradient(from 0deg at 50% 18%, #fff 0deg 6deg, transparent 6deg 18deg)}
  .sun{position:absolute;left:50%;top:1600px;width:820px;height:820px;margin-left:-410px;border-radius:50%;
    background:radial-gradient(circle,#e8343a 0%,#c8102e 60%,rgba(200,16,46,0) 72%);opacity:.55}
  .stripe{position:absolute;left:0;right:0;height:14px;background:linear-gradient(90deg,#c8102e,#ffd54a,#c8102e)}
  .top{position:absolute;top:44px;left:0;right:0;text-align:center;color:#fff}
  .pill{display:inline-block;font-size:44px;font-weight:600;color:#0b4d2a;background:#ffd54a;
    padding:4px 34px 8px;border-radius:40px;box-shadow:0 6px 16px rgba(0,0,0,.35)}
  .name{font-size:118px;font-weight:700;line-height:1.15;margin-top:10px;color:#fff;
    text-shadow:0 5px 0 #c8102e,0 10px 26px rgba(0,0,0,.6)}
  .union{font-size:46px;font-weight:600;color:#ffe9a6;margin-top:2px;text-shadow:0 3px 8px rgba(0,0,0,.6)}
  .win{position:absolute;left:${BOX.x}px;top:${BOX.y}px;width:${BOX.w}px;height:${BOX.h}px;border-radius:28px}
  .frame{border:10px solid #ffd54a;box-shadow:0 0 0 4px #c8102e,0 18px 50px rgba(0,0,0,.55)}
  .bottom{position:absolute;top:${BOX.y + BOX.h + 34}px;left:0;right:0;text-align:center}
  .say{font-size:44px;font-weight:600;color:#ffe9a6;text-shadow:0 3px 8px rgba(0,0,0,.6)}
  .speaker{display:inline-block;margin-top:12px;font-size:70px;font-weight:700;color:#fff;
    background:#c8102e;padding:6px 46px 14px;border-radius:22px;border:4px solid #ffd54a;
    box-shadow:0 10px 28px rgba(0,0,0,.5)}
`;

const top = `
  <div class="top">
    <div class="pill">৭ নং ওয়ার্ডের মেম্বার পদপ্রার্থী</div>
    <div class="name">রবিউল হোসেন</div>
    <div class="union">৭ নং মোকাম ইউনিয়ন</div>
  </div>
  <div class="bottom">
    <div class="say">প্রবাস থেকে বক্তব্য রাখছেন</div>
    <div class="speaker">মোহাম্মদ কামাল হোসেন</div>
  </div>`;

const pages = {
  // behind the video: background + text
  'bg.png': `<div class="bg"></div><div class="rays"></div><div class="sun"></div>
             <div class="stripe" style="top:0"></div><div class="stripe" style="bottom:0"></div>${top}`,
  // on top of the video: only the golden border around the window
  'frame.png': `<div class="win frame"></div>`,
  // rounded-corner mask for the video window (white = video visible)
  'mask.png': `<div class="win" style="background:#fff"></div>`,
};

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  for (const [name, body] of Object.entries(pages)) {
    await page.setContent(`<!DOCTYPE html><html><head><meta charset="utf-8"><style>${css}</style></head><body>${body}</body></html>`);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(outDir, name), omitBackground: name !== 'bg.png' });
  }
  await browser.close();
  console.log('frame rendered');
})();
