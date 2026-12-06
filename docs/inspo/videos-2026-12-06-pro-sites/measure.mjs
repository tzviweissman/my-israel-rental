import { createRequire } from 'node:module';
const { chromium } = createRequire(process.cwd() + '/')('playwright');
const url = process.argv[2], waitS = +(process.argv[3]||30);
const b = await chromium.launch();
const ctx = await b.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:3, isMobile:true, hasTouch:true });
const p = await ctx.newPage();
const cdp = await ctx.newCDPSession(p);
await cdp.send('Network.enable');
await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:1.6*1024*1024/8,uploadThroughput:750*1024/8});
await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
const reqs = {}; const t0 = {};
cdp.on('Network.requestWillBeSent', e => { reqs[e.requestId] = { url:e.request.url, t:e.timestamp, type:e.type, blocking:e.request.initialPriority }; });
cdp.on('Network.responseReceived', e => { if (reqs[e.requestId]) reqs[e.requestId].mime=e.response.mimeType; });
cdp.on('Network.loadingFinished', e => { if (reqs[e.requestId]) { reqs[e.requestId].bytes=e.encodedDataLength; reqs[e.requestId].end=e.timestamp; } });
await p.addInitScript(() => {
  window.__m = { lcp:[], fcp:null, cls:0 };
  new PerformanceObserver(l => l.getEntries().forEach(e => window.__m.lcp.push({t:Math.round(e.startTime), url:e.url, el:e.element&&e.element.tagName+'.'+e.element.className}))).observe({type:'largest-contentful-paint',buffered:true});
  new PerformanceObserver(l => l.getEntries().forEach(e => { if(e.name==='first-contentful-paint') window.__m.fcp=Math.round(e.startTime); })).observe({type:'paint',buffered:true});
  new PerformanceObserver(l => l.getEntries().forEach(e => { if(!e.hadRecentInput) window.__m.cls+=e.value; })).observe({type:'layout-shift',buffered:true});
});
const start = Date.now();
let loadAt=null; p.on('load',()=>{loadAt=Date.now()-start});
await p.goto(url,{waitUntil:'commit'});
const snaps=[];
for (let s=1;s<=waitS;s++){ await new Promise(r=>setTimeout(r,1000)); if([3,5,8,10,15,20,30,45,60].includes(s)) snaps.push([s, Object.values(reqs).reduce((a,r)=>a+(r.bytes||0),0)]); }
const m = await p.evaluate(()=>window.__m);
const nav = await p.evaluate(()=>{const n=performance.getEntriesByType('navigation')[0];return {dcl:Math.round(n.domContentLoadedEventEnd),load:Math.round(n.loadEventEnd)}});
const all = Object.values(reqs).filter(r=>r.bytes!=null||0);
const total = all.reduce((a,r)=>a+r.bytes,0);
const lastLcp = m.lcp[m.lcp.length-1];
// bytes finished before LCP (relative to nav start)
const base = Math.min(...all.map(r=>r.t));
const before = all.filter(r=>(r.end-base)*1000 <= (lastLcp?lastLcp.t:0)).reduce((a,r)=>a+r.bytes,0);
const byType={}; all.forEach(r=>{const k=r.type; byType[k]=(byType[k]||0)+r.bytes});
console.log(JSON.stringify({url,loadAt,nav,fcp:m.fcp,lcp:m.lcp,cls:m.cls,reqCount:all.length,totalKB:Math.round(total/1024),beforeLcpKB:Math.round(before/1024),byTypeKB:Object.fromEntries(Object.entries(byType).map(([k,v])=>[k,Math.round(v/1024)])),snapsKB:snaps.map(([s,b])=>[s,Math.round(b/1024)])},null,1));
console.log('BIGGEST'); all.sort((a,b)=>b.bytes-a.bytes).slice(0,10).forEach(r=>console.log(Math.round(r.bytes/1024)+'KB',r.type,r.url.replace(/^http:\/\/localhost:\d+/,'')));
console.log('FONTS/SCRIPTS/CSS'); all.filter(r=>/Font|Script|Stylesheet/.test(r.type)).forEach(r=>console.log(Math.round(r.bytes/1024)+'KB',r.type,r.url.slice(0,110), Math.round((r.end-r.t)*1000)+'ms'));
await b.close();
