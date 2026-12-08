// Renders the video covers with Chromium (Bengali shaping + Hind Siliguri).
// Usage: node edit/thumbnail.js <glass_frame.png> <bg_vertical.png> <friends.png> <outdir>
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const [glass, bgV, friends, outDir] = process.argv.slice(2);
const uri = f => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');
fs.mkdirSync(outDir, { recursive: true });

const base = `
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:'Hind Siliguri',sans-serif;overflow:hidden;position:relative;background:#000}
  .stroke{text-shadow:0 0 2px #000,0 4px 0 #000,0 8px 24px rgba(0,0,0,.85),3px 3px 0 #000,-3px -3px 0 #000,3px -3px 0 #000,-3px 3px 0 #000}
`;

const vertical = `
<style>${base}
  body{width:1080px;height:1920px}
  .bg{position:absolute;inset:0;background:url(${uri(bgV)}) center/cover}
  .shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.72) 0%,rgba(0,0,0,.15) 30%,rgba(0,0,0,0) 55%,rgba(0,0,0,.25) 75%,rgba(0,0,0,.8) 100%)}
  .top{position:absolute;top:150px;left:0;right:0;text-align:center;line-height:1.12}
  .l1{font-size:104px;font-weight:700;color:#fff}
  .l2{font-size:132px;font-weight:700;color:#ffd54a}
  .tag{position:absolute;top:1180px;left:0;right:0;text-align:center}
  .tag span{display:inline-block;transform:rotate(-3deg);font-size:76px;font-weight:700;color:#fff;
    background:#e53935;padding:10px 44px 16px;border-radius:24px;box-shadow:0 12px 30px rgba(0,0,0,.6)}
  .pin{position:absolute;top:1355px;left:0;right:0;text-align:center}
  .pin span{display:inline-block;font-size:52px;font-weight:600;color:#222;background:#ffd54a;
    padding:10px 34px;border-radius:50px;box-shadow:0 8px 22px rgba(0,0,0,.55)}
  .pin b{color:#c62828;margin-right:12px}
</style>
<div class="bg"></div><div class="shade"></div>
<div class="top stroke"><div class="l1">এক গ্লাস খাঁটি</div><div class="l2">খেজুরের রসের জন্য</div></div>
<div class="tag"><span>ভোরবেলা ঘুম বিসর্জন!</span></div>
<div class="pin"><span><b>●</b>বিবির বাজার, কুমিল্লা</span></div>`;

const wide = `
<style>${base}
  body{width:1280px;height:720px}
  .bgblur{position:absolute;inset:-40px;background:url(${uri(glass)}) center 55%/cover;filter:blur(26px) brightness(.55) saturate(1.3)}
  .left{position:absolute;left:0;top:0;width:600px;height:720px;background:url(${uri(glass)}) center 58%/cover;
    filter:contrast(1.08) saturate(1.25);box-shadow:16px 0 40px rgba(0,0,0,.6)}
  .right{position:absolute;left:640px;right:36px;top:60px;line-height:1.1}
  .l1{font-size:76px;font-weight:700;color:#fff}
  .l2{font-size:92px;font-weight:700;color:#ffd54a}
  .tag{margin-top:22px}
  .tag span{display:inline-block;transform:rotate(-2deg);font-size:50px;font-weight:700;color:#fff;
    background:#e53935;padding:4px 26px 10px;border-radius:16px;box-shadow:0 8px 20px rgba(0,0,0,.6)}
  .friends{position:absolute;right:40px;bottom:36px;width:250px;height:250px;border-radius:50%;
    border:8px solid #ffd54a;background:url(${uri(friends)}) center 30%/cover;box-shadow:0 10px 30px rgba(0,0,0,.6)}
  .pin{position:absolute;left:640px;bottom:52px}
  .pin span{display:inline-block;font-size:36px;font-weight:600;color:#222;background:#ffd54a;padding:6px 24px;border-radius:40px}
  .pin b{color:#c62828;margin-right:8px}
</style>
<div class="bgblur"></div><div class="left"></div>
<div class="right stroke"><div class="l1">এক গ্লাস রসের জন্য</div><div class="l2">ঘুম বিসর্জন!</div>
  <div class="tag"><span>ভোর থেকে অভিযান</span></div></div>
<div class="pin"><span><b>●</b>বিবির বাজার, কুমিল্লা</span></div>
<div class="friends"></div>`;

(async () => {
  const browser = await chromium.launch();
  for (const [name, w, h, html] of [['cover-vertical-1080x1920.jpg', 1080, 1920, vertical],
                                     ['thumbnail-youtube-1280x720.jpg', 1280, 720, wide]]) {
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    await page.setContent(`<!DOCTYPE html><html><head><meta charset="utf-8"></head><body>${html}</body></html>`);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(outDir, name), type: 'jpeg', quality: 92 });
    await page.close();
  }
  await browser.close();
  console.log('covers written to', outDir);
})();
