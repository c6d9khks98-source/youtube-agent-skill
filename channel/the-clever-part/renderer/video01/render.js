// node render.js <outDir> <fps> [start end] | [--times t1,t2,...]
const {chromium}=require('playwright');const fs=require('fs');
const a=process.argv.slice(2);const outDir=a[0],FPS=+a[1]||30;fs.mkdirSync(outDir,{recursive:true});
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1920,height:1080}});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(m.type()==='error')console.log('CERR',m.text())});
await p.goto('file://'+__dirname+'/page.html');
await p.addScriptTag({content:'window.TIMING='+fs.readFileSync(__dirname+'/timing.json','utf8')});
await p.addScriptTag({path:__dirname+'/node_modules/three/build/three.min.js'});
await p.addScriptTag({path:__dirname+'/scene.js'});await p.evaluate(()=>document.fonts.ready);
const D=await p.evaluate(()=>window.DURATION);
fs.writeFileSync(__dirname+'/sfx.json',JSON.stringify(await p.evaluate(()=>window.SFX)));
let frames;
if(a[2]==='--times'){frames=a[3].split(',').map((t,i)=>[i,+t]);}
else{const s=a[2]?+a[2]:0,e=a[3]?+a[3]:Math.round(D*FPS);frames=[];for(let i=s;i<e;i++)frames.push([i,i/FPS]);}
let n=0;for(const [i,t] of frames){await p.evaluate(t=>window.renderFrame(t),t);
 await p.screenshot({path:`${outDir}/f${String(i).padStart(5,'0')}.jpg`,type:'jpeg',quality:92});
 if(++n%300==0)console.log('frame',i);}
console.log('done',frames.length);await b.close();})();
