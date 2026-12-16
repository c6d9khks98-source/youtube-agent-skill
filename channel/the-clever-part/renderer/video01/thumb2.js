const {chromium}=require('playwright');const fs=require('fs');
const css=`*{margin:0;padding:0}body{width:1280px;height:720px;overflow:hidden;background:#0d1524;position:relative;font-family:'Inter Display',Inter,sans-serif}
img{position:absolute;width:1700px;left:-282px;top:12px;filter:brightness(1.25) contrast(1.1)}
.g{position:absolute;inset:0;background:linear-gradient(180deg,rgba(13,21,36,.85) 0%,rgba(13,21,36,0) 42%)}
.t{position:absolute;left:44px;top:34px;font:900 124px 'Inter Display',Inter,sans-serif;line-height:.95;color:#fff;text-shadow:0 6px 30px #000;letter-spacing:-2px}
.t b{color:#ff7a1a}.s{position:absolute;left:50px;font:700 40px 'JetBrains Mono',monospace;color:#cfe0f5;letter-spacing:3px;text-shadow:0 3px 14px #000}
svg{position:absolute;left:0;top:0}`;
const ring=(cx,cy)=>`<div style="position:absolute;left:${cx-230}px;top:${cy-230}px;width:460px;height:460px;border-radius:50%;background:radial-gradient(circle,rgba(255,122,26,.45) 0%,rgba(255,122,26,0) 65%)"></div><div style="position:absolute;left:${cx-105}px;top:${cy-105}px;width:198px;height:198px;border-radius:50%;border:12px solid #ff2d2d;box-shadow:0 0 24px rgba(0,0,0,.8)"></div>`;
const V={
 A:`<img src=src.jpg><div class=g></div>${ring(1010,430)}<div class=t>NO CHIP.<br><b>IT STILL<br>REMEMBERS.</b></div>`,
 B:`<img src=src.jpg><div class=g></div>${ring(1010,430)}<div class=t>THIS IS<br>THE <b>MEMORY</b></div>`,
 C:`<img src=src.jpg><div class=g></div>${ring(1010,430)}<div class=t>NO CHIP.<br><b>NO BATTERY.</b></div><div class=s style="top:300px">SO HOW DOES IT REMEMBER?</div>`,
};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:720}});
for(const [k,h] of Object.entries(V)){fs.writeFileSync(__dirname+'/'+k+'.html',`<!doctype html><html><head><meta charset=utf-8><style>${css}</style></head><body>${h}</body></html>`);
await p.goto('file://'+__dirname+'/'+k+'.html');await p.waitForTimeout(300);await p.screenshot({path:__dirname+'/'+k+'.png'});}
await b.close();})();
