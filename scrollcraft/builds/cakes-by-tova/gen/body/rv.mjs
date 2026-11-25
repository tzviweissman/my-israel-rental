import { chromium } from 'playwright';
import fs from 'fs';
const out='C:/Users/tzviw/AppData/Local/Temp/cbr2/'; fs.mkdirSync(out,{recursive:true});
const br=await chromium.launch();
const U='http://127.0.0.1:8993/cakes-by-tova/';
const sizes=[['lap',1366,800,false],['sm',1280,650,false],['ph',390,844,true]];
for(const [n,w,h,m] of sizes){
 const ctx=await br.newContext({viewport:{width:w,height:h},isMobile:m,hasTouch:m,deviceScaleFactor:1});
 for(const p of ['index','shop','gifts','contact']){
  const pg=await ctx.newPage(); const errs=[];
  pg.on('console',x=>{if(x.type()==='error')errs.push(x.text())}); pg.on('pageerror',e=>errs.push(String(e)));
  await pg.goto(U+p+'.html'); await pg.waitForTimeout(1200);
  const H=await pg.evaluate(()=>document.documentElement.scrollHeight);
  const sw=await pg.evaluate(()=>document.documentElement.scrollWidth);
  let i=0; for(let y=0;y<H;y+=h*0.85){await pg.evaluate(y=>window.scrollTo(0,y),y);await pg.waitForTimeout(350);await pg.screenshot({path:`${out}${n}-${p}-${String(i++).padStart(2,'0')}.png`});}
  console.log(n,p,'H',H,'sw',sw,'shots',i,errs.slice(0,3));
  await pg.close();
 }
 await ctx.close();
}
await br.close();
