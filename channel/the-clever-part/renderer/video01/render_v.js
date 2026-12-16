// node render_v.js <cfg.json> <outDir>  (portrait Short: renders cfg.a..cfg.b of the long timeline)
const {chromium}=require('playwright');const fs=require('fs');
const a=process.argv.slice(2);const C=JSON.parse(fs.readFileSync(a[0],'utf8'));const outDir=a[1],FPS=30;fs.mkdirSync(outDir,{recursive:true});
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1080,height:1920}});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(m.type()==='error')console.log('CERR',m.text())});
await p.goto('file://'+__dirname+'/page_v.html');
await p.addScriptTag({content:`window.PW=1080;window.PH=1920;window.PZOOM=${C.zoom};window.CAPW=4;`});await p.addScriptTag({content:'window.TIMING='+fs.readFileSync(__dirname+'/timing.json','utf8')});
await p.addScriptTag({path:__dirname+'/node_modules/three/build/three.min.js'});
await p.addScriptTag({path:__dirname+'/scene.js'});await p.evaluate(()=>document.fonts.ready);
await p.evaluate(C=>{const o=window.renderFrame;window.renderFrame=t=>{o(t);const ov=document.getElementById('ov');ov.insertAdjacentHTML('beforeend',`<div class=hl>${C.hl}</div>`+(t>C.b-C.ec?`<div class=ec>${C.ect}</div>`:''));};},C);
const D=await p.evaluate(()=>window.DURATION);

let frames;
if(C.times){frames=C.times.map((t,i)=>[i,t]);}else{frames=[];const n=Math.round((C.b-C.a)*FPS);const s=C.s||0,e=C.e||n;for(let i=s;i<e;i++)frames.push([i,C.a+i/FPS]);}
let n=0;for(const [i,t] of frames){await p.evaluate(t=>window.renderFrame(t),t);
 await p.screenshot({path:`${outDir}/f${String(i).padStart(5,'0')}.jpg`,type:'jpeg',quality:92});
 if(++n%300==0)console.log('frame',i);}
console.log('done',frames.length);await b.close();})();
