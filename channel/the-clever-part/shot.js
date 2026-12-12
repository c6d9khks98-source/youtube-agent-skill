const {chromium}=require('playwright');const fs=require('fs');const D=__dirname,O=process.argv[2];
(async()=>{const b=await chromium.launch();
for(const [n,w,h] of [['icon',800,800],['banner',2560,1440]]){const p=await b.newPage({viewport:{width:w,height:h}});
await p.setContent('<body style="margin:0">'+fs.readFileSync(D+'/'+n+'.svg','utf8')+'</body>');await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(300);
await p.screenshot({path:O+'/'+n+'.png'});
if(n=='banner'){await p.evaluate(()=>{const d=document.createElement('div');d.style.cssText='position:absolute;left:507px;top:508px;width:1546px;height:423px;outline:6px solid red';document.body.appendChild(d)});await p.screenshot({path:D+'/safe.png'});}
if(n=='icon'){await p.evaluate(()=>{const d=document.createElement('div');d.style.cssText='position:absolute;left:0;top:0;width:800px;height:800px;border-radius:50%;box-shadow:0 0 0 400px rgba(255,255,255,.85)';document.body.appendChild(d)});await p.screenshot({path:D+'/iconcircle.png'});}}
await b.close()})();
