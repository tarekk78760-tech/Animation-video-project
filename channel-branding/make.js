const { chromium } = require('playwright');
const stars = n => Array.from({length:n},()=>`<i style="left:${Math.random()*100}%;top:${Math.random()*100}%;width:${1+Math.random()*3}px;height:${1+Math.random()*3}px;opacity:${0.3+Math.random()*0.7}"></i>`).join('');
const base = `*{margin:0;box-sizing:border-box}body{background:#0b0620;font-family:Arial Black,Arial,sans-serif;overflow:hidden}
.sky{position:absolute;inset:0;background:radial-gradient(circle at 30% 40%,#4b1fa0 0,#1a0b45 40%,#07031a 80%)}
.sky i{position:absolute;background:#fff;border-radius:50%}`;
const logo = `<style>${base}
.planet{position:absolute;left:150px;top:150px;width:500px;height:500px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#7b5cff,#2a0f7a 60%,#12053a);box-shadow:0 0 80px #7b5cff88}
.ring{position:absolute;left:60px;top:330px;width:680px;height:140px;border:14px solid #ffc94a;border-radius:50%;transform:rotate(-18deg);opacity:.9}
.tr{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:250px;color:#fff;letter-spacing:-8px;text-shadow:0 8px 0 #ffc94a,0 0 40px #000}
.n{position:absolute;bottom:95px;width:100%;text-align:center;color:#ffc94a;font-size:70px}</style>
<div class=sky>${stars(120)}</div><div class=planet></div><div class=ring></div><div class=tr>TR</div><div class=n>01</div>`;
const banner = `<style>${base}
.c{position:absolute;left:0;right:0;top:508px;height:423px;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff}
h1{font-size:150px;letter-spacing:2px;text-shadow:0 6px 0 #6a3cff,0 0 50px #7b5cff}
h1 span{color:#ffc94a}
p{font-family:Arial,sans-serif;font-weight:bold;font-size:52px;margin-top:18px;color:#d9ccff}
.p1{position:absolute;right:300px;top:250px;width:260px;height:260px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ffd27a,#e07b1a 60%,#7a3100)}
.p2{position:absolute;left:330px;bottom:280px;width:160px;height:160px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#7fe0ff,#1a6fd0 60%,#082a66)}</style>
<div class=sky>${stars(400)}</div><div class=p1></div><div class=p2></div>
<div class=c><h1>TR <span>UNIVERSE</span> 01</h1><p>Books • Science • History • Money • Mind — in Bangla</p></div>`;
(async()=>{const b=await chromium.launch();
for (const [html,w,h,f] of [[logo,800,800,'logo.png'],[banner,2560,1440,'banner.png']]){
 const p=await b.newPage({viewport:{width:w,height:h}});await p.setContent(html);await p.screenshot({path:f});}
await b.close();})();
