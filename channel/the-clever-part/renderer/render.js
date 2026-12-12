const {chromium}=require('playwright');const fs=require('fs');
const [,,outDir,fpsArg,onlyT]=process.argv;const FPS=+fpsArg||30;fs.mkdirSync(outDir,{recursive:true});
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1920,height:1080}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+__dirname+'/page.html');
await p.addScriptTag({path:__dirname+'/node_modules/three/build/three.min.js'});
await p.addScriptTag({path:__dirname+'/scene.js'});await p.evaluate(()=>document.fonts.ready);
const ts= onlyT? onlyT.split(',').map(Number) : null;
const D=await p.evaluate(()=>window.DURATION);const N=ts?ts.length:Math.round(D*FPS);
for(let i=0;i<N;i++){const t=ts?ts[i]:i/FPS;await p.evaluate(t=>window.renderFrame(t),t);
 await p.screenshot({path:`${outDir}/f${String(i).padStart(5,'0')}.jpg`,type:'jpeg',quality:92});
 if(i%150==0)console.log('frame',i,'/',N);}
await b.close();})();
