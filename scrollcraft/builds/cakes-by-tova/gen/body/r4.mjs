import { chromium } from 'playwright';
const br=await chromium.launch();
for(const [n,w,h,m] of [['lap',1366,800,false],['ph',390,844,true]]){
 const ctx=await br.newContext({viewport:{width:w,height:h},isMobile:m,hasTouch:m});const pg=await ctx.newPage();
 for(const p of ['shop','gifts']){await pg.goto('http://127.0.0.1:8993/cakes-by-tova/'+p+'.html');await pg.waitForTimeout(900);
  await pg.getByRole('button',{name:/^Add/}).first().click();await pg.waitForTimeout(500);await pg.keyboard.press('Escape');
  const b=pg.locator('header button').filter({hasText:/Basket|Added/}).first();await pg.waitForTimeout(2500);await b.click();await pg.waitForTimeout(800);
  const t=await pg.evaluate(()=>document.body.innerText);console.log(n,p,'pickup:',/pick ?up/i.test(t),'|',(t.match(/Next:[^\n]*/g)||[]).join(' ; '),'sw',await pg.evaluate(()=>document.documentElement.scrollWidth));}
 await ctx.close();}
await br.close();
