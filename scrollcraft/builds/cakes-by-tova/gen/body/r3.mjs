import { chromium } from 'playwright';
const out='C:/Users/tzviw/AppData/Local/Temp/cbr3/';import fs from 'fs';fs.mkdirSync(out,{recursive:true});
const br=await chromium.launch();
for(const [n,w,h,m] of [['lap',1366,800,false],['sm',1280,650,false],['ph',390,844,true]]){
 const ctx=await br.newContext({viewport:{width:w,height:h},isMobile:m,hasTouch:m});const pg=await ctx.newPage();
 const U='http://127.0.0.1:8993/cakes-by-tova/';
 await pg.goto(U+'index.html');await pg.waitForTimeout(1500);
 const ch=pg.locator('#chanukah');await ch.scrollIntoViewIfNeeded();
 const tap=async t=>{await ch.getByText(t,{exact:true}).first().click();await pg.waitForTimeout(300)};
 const note=async l=>console.log(n,l,'|',(await ch.innerText()).match(/\d+ [^\n]*doughnuts[^\n]*\n+₪\d+\n+about[^\n]*|A dozen is[^\n]*/g));
 await note('start');await tap('Dozen');await note('dozen');await tap('Assorted');await note('assorted dz');await tap('Half dozen');await note('assorted half');
 await tap('Jelly');await tap('Dozen');await note('jelly dz');
 await ch.getByText('Add the box').click();await pg.waitForTimeout(600);
 console.log(n,'h1',await pg.locator('h1').first().innerText());
 await pg.screenshot({path:out+n+'-home-badge.png'});
 for(const p of ['shop','gifts']){await pg.goto(U+p+'.html');await pg.waitForTimeout(1200);
  if(p==='gifts'){await pg.getByRole('button',{name:/^Add/}).first().click().catch(()=>{});await pg.waitForTimeout(800);await pg.keyboard.press('Escape');}
  await pg.evaluate(()=>window.scrollTo(0,0));await pg.waitForTimeout(400);await pg.screenshot({path:out+`${n}-${p}-top.png`,clip:{x:0,y:0,width:w,height:110}});
  console.log(n,p,'pickup?',/pickup/i.test(await pg.evaluate(()=>document.body.innerText)),'sw',await pg.evaluate(()=>document.documentElement.scrollWidth));}
 await ctx.close();}
await br.close();
