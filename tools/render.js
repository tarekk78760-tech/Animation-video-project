// node tools/render.js <page.html> <W> <H> <name> <workers> [fps] -> build/<name>_noaudio.mp4 + build/<name>_sfx.json
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');const {spawn,execFileSync}=require('child_process');
const [PAGE,VW,VH,NAME]=[process.argv[2],+process.argv[3],+process.argv[4],process.argv[5]];const WORKERS=+process.argv[6]||3, FPS=+process.argv[7]||30;
(async()=>{
  const b=await chromium.launch();
  const url='file://'+path.resolve(PAGE);
  const probe=await b.newPage({viewport:{width:VW,height:VH}});await probe.goto(url);await probe.evaluate(()=>window.ready);
  const dur=await probe.evaluate(()=>TL.duration);fs.writeFileSync(`build/${NAME}_sfx.json`,JSON.stringify(await probe.evaluate(()=>SFX)));await probe.close();
  const N=Math.ceil(dur*FPS),per=Math.ceil(N/WORKERS);const t0=Date.now();let done=0;
  await Promise.all([...Array(WORKERS)].map(async(_,w)=>{
    const p=await b.newPage({viewport:{width:VW,height:VH}});p.on('pageerror',e=>console.log('ERR',e.message));
    await p.goto(url);await p.evaluate(()=>window.ready);
    const ff=spawn('ffmpeg',['-y','-v','error','-f','image2pipe','-framerate',String(FPS),'-c:v','mjpeg','-i','-','-c:v','libx264','-preset','medium','-crf','18','-pix_fmt','yuv420p',`build/${NAME}_seg_${w}.mp4`]);
    const s=w*per,e=Math.min(N,s+per);
    for(let f=s;f<e;f++){await p.evaluate(t=>seek(t),f/FPS);const buf=await p.screenshot({type:'jpeg',quality:93});
      if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r));
      if(++done%300===0)console.log(`${done}/${N} frames, ${((Date.now()-t0)/1000).toFixed(0)}s`)}
    ff.stdin.end();await new Promise(r=>ff.on('close',r));await p.close()}));
  await b.close();
  fs.writeFileSync(`build/${NAME}_segs.txt`,[...Array(WORKERS)].map((_,w)=>`file '${NAME}_seg_${w}.mp4'`).join('\n'));
  execFileSync('ffmpeg',['-y','-v','error','-f','concat','-safe','0','-i',`build/${NAME}_segs.txt`,'-c','copy',`build/${NAME}_noaudio.mp4`]);
  console.log('video done',((Date.now()-t0)/1000).toFixed(0)+'s');
})();
