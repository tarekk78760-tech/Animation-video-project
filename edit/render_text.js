// Renders subtitle / title overlays as transparent 1080x1920 PNGs using Chromium
// (Chromium shapes Bengali script correctly). Usage: node render_text.js plan.json outdir
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const [planPath, outDir, scaleArg] = process.argv.slice(2);
const scale = Number(scaleArg || 1);  // 1 -> 1080x1920, 4/3 -> 1440x2560
const plan = JSON.parse(fs.readFileSync(planPath, 'utf8'));
fs.mkdirSync(outDir, { recursive: true });

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\n/g, '<br>');
// subtitles: let the browser wrap into balanced lines
const escSub = s => esc(s.replace(/\n/g, ' '));

const css = `
  html,body{margin:0;width:1080px;height:1920px;background:transparent;overflow:hidden}
  body{font-family:'Hind Siliguri','Noto Sans Bengali',sans-serif;position:relative}
  .sub{position:absolute;left:60px;right:60px;bottom:330px;text-align:center}
  .sub span{display:inline-block;max-width:900px;text-wrap:balance;font-size:52px;line-height:1.45;font-weight:600;color:#fff;
    background:rgba(0,0,0,.45);padding:10px 26px;border-radius:18px;
    text-shadow:0 2px 6px rgba(0,0,0,.9)}
  .top{position:absolute;left:0;right:0;top:250px;text-align:center}
  .top span{display:inline-block;font-size:82px;font-weight:700;color:#ffd54a;line-height:1.3;
    text-shadow:0 4px 14px rgba(0,0,0,.85),0 0 3px #000}
  .label{position:absolute;left:0;right:0;top:300px;text-align:center}
  .label span{display:inline-block;font-size:66px;font-weight:700;color:#fff;line-height:1.3;
    background:rgba(0,0,0,.38);padding:10px 36px;border-radius:22px;
    text-shadow:0 3px 10px rgba(0,0,0,.8)}
  .q{position:absolute;left:70px;right:70px;top:720px;text-align:center}
  .q span{display:inline-block;font-size:70px;font-weight:700;color:#222;line-height:1.35;
    background:#ffd54a;padding:22px 40px;border-radius:28px;box-shadow:0 10px 30px rgba(0,0,0,.55)}
  .pin{position:absolute;left:60px;top:260px}
  .pin span{display:inline-block;font-size:48px;font-weight:700;color:#222;background:#ffd54a;
    padding:12px 30px 12px 26px;border-radius:40px;box-shadow:0 6px 18px rgba(0,0,0,.5)}
  .pin b{color:#c62828;margin-right:12px}
`;

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: scale });
  const jobs = [];
  (plan.show_subs === false ? [] : plan.subs).forEach((s, i) => jobs.push([`sub_${String(i).padStart(2, '0')}.png`,
    `<div class="sub"><span>${escSub(s[2])}</span></div>`]));
  plan.titles.forEach((t, i) => jobs.push([`title_${i}.png`, t[3] === 'pin'
    ? `<div class="pin"><span><b>●</b>${esc(t[2])}</span></div>`
    : `<div class="${t[3]}"><span>${esc(t[2])}</span></div>`]));
  for (const [name, body] of jobs) {
    await page.setContent(`<!DOCTYPE html><html><head><meta charset="utf-8"><style>${css}</style></head><body>${body}</body></html>`);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(outDir, name), omitBackground: true });
  }
  await browser.close();
  console.log(`rendered ${jobs.length} overlays`);
})();
