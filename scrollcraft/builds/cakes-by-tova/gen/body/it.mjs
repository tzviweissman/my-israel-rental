import { chromium } from 'playwright';
const out='C:/Users/tzviw/AppData/Local/Temp/cbr2/';
const br=await chromium.launch();
const ctx=await br.newContext({viewport:{width:1366,height:800}});
const pg=await ctx.newPage();
await pg.goto('http://127.0.0.1:8993/cakes-by-tova/index.html');await pg.waitForTimeout(1500);
await pg.locator('#menu').scrollIntoViewIfNeeded();
for(const t of ['Sesame','Streusel','Mocha','Funfetti Sugar','Pecan']){await pg.getByRole('button',{name:t}).first().click().catch(e=>console.log('noclick',t));await pg.waitForTimeout(200);}
console.log('SLIP',(await pg.locator('#menu').innerText()).split('Your order')[1]);
await pg.evaluate(()=>window.scrollBy(0,-200));await pg.screenshot({path:out+'i-slip.png'});
await pg.locator('#chanukah').scrollIntoViewIfNeeded();
const t=async l=>{console.log(l,'|',(await pg.locator('#chanukah').innerText()).replace(/\n+/g,' / ').slice(0,420))};
await pg.screenshot({path:out+'i-ch0.png'});
for(const c of ['Dozen','Cookies N Cream','Assorted','Half dozen','Lemon Meringue','Dozen']){await pg.locator('#chanukah').getByText(c,{exact:true}).first().click();await pg.waitForTimeout(500);await t(c);await pg.screenshot({path:out+'i-ch-'+c.replace(/ /g,'')+'.png'});}
await pg.locator('#chanukah').getByText('Add the box').click();await pg.waitForTimeout(600);
await pg.screenshot({path:out+'i-added.png'});
await pg.goto('http://127.0.0.1:8993/cakes-by-tova/shop.html');await pg.waitForTimeout(1000);
console.log('SHOP',(await pg.evaluate(()=>document.body.innerText)).split('Weekly menu')[0].slice(-300));
console.log(await pg.evaluate(()=>[...document.querySelectorAll('[class*=bask],[id*=bask]')].map(e=>e.className+':'+e.innerText.slice(0,200)).join('\n')));
await pg.screenshot({path:out+'i-shop.png'});await pg.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));await pg.waitForTimeout(500);await pg.screenshot({path:out+'i-shop2.png'});
// phone menu
const m=await br.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p2=await m.newPage();
await p2.goto('http://127.0.0.1:8993/cakes-by-tova/index.html');await p2.waitForTimeout(1500);
await p2.screenshot({path:out+'p-top.png'});
console.log(await p2.evaluate(()=>[...document.querySelectorAll('header button,nav button,button[aria-controls]')].map(b=>b.outerHTML.slice(0,150))));
await br.close();
