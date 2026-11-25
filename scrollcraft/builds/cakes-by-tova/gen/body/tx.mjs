import { chromium } from 'playwright';
const br=await chromium.launch();const pg=await br.newPage({viewport:{width:1366,height:800}});
for(const p of ['index','shop','gifts','contact']){await pg.goto('http://127.0.0.1:8993/cakes-by-tova/'+p+'.html');await pg.waitForTimeout(800);
console.log('=====',p);console.log(await pg.evaluate(()=>document.body.innerText));}
await br.close();
