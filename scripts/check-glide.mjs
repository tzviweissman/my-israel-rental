// glide.js's drift, checked on a bare page: at rest when it crosses the middle, 1.5 times the page's speed either side.  node scripts/check-glide.mjs  (exit 1 when wrong)
import { chromium } from 'playwright'; import fs from 'node:fs';
const js = fs.readFileSync('scrollcraft/starter/glide.js', 'utf8');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 800 } });
await p.setContent('<body style="margin:0;height:4000px"><img id="d" data-drift="1.5" data-spin alt="" style="position:absolute;top:1500px;left:100px;width:100px;height:100px"><script>' + js + '</script>');
const at = async (y) => { await p.evaluate((v) => scrollTo(0, v), y); await p.waitForTimeout(120); return p.evaluate(() => { const r = document.getElementById('d').getBoundingClientRect(); return [Math.round(r.top + r.height / 2), getComputedStyle(document.getElementById('d')).rotate]; }); };
const mid = await at(1150), up = await at(950), down = await at(1350);   // its middle (1550) is at the screen's middle when scrollY = 1150
const ok = mid[0] === 400 && up[0] === 700 && down[0] === 100;
console.log(ok ? 'drift ok' : 'DRIFT WRONG', 'screen y at rest', mid[0], '(400 wanted); 200 px of scroll before', up[0], '(700 wanted: 300 px away, 1.5 times 200); after', down[0], '(100 wanted); turn', up[1], down[1]);
await b.close(); process.exit(ok ? 0 : 1);
