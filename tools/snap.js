// node tools/snap.js t1 t2 ... -> build/snap_<t>.png
const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:+(process.env.VW||1920),height:+(process.env.VH||1080)}});
p.on('console',m=>console.log('console:',m.text()));p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+path.resolve(process.env.PAGE||'video/index.html'));await p.evaluate(()=>window.ready);
for(const t of process.argv.slice(2)){await p.evaluate(t=>seek(+t),t);await p.screenshot({path:`build/snap_${t}.jpg`,quality:70,type:'jpeg'})}
await b.close()})();
