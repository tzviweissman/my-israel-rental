// A word spelled in the business's own product: small cut-outs packed into the letters, each with its own soft shadow
// (from Boxed Israel, 7 Dec 2026: the opening's treats spelling the customer's name and the chosen box's name). An
// option, not a default: use it when the product comes in small pieces that read as a texture (treats, beads, flowers).
//   treatWord(host, word, full)  draws into host's canvas.tw (made if missing); full: use the host's whole width.
// When the word changes, the pieces settle into the new word left to right over about half a second; the first word
// and reduced motion are drawn at once.
// Set before loading: window.TREATWORD_SRC = ['img/a.png', ...] (cut-outs on a clear ground, 4 to 8 kinds) and
// window.TREATWORD_FONT = '900 {s}px <the site heading face>' (a heavy face: thin letters hold too few pieces).
(function(){
const SRC=window.TREATWORD_SRC||[];
const FONT=window.TREATWORD_FONT||'900 {s}px sans-serif';
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
const ready=Promise.all(SRC.map(u=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=u;})));
const fontP=document.fonts.load(FONT.replace('{s}','200'));
const font=s=>FONT.replace('{s}',s);
async function draw(sec,word,full){const im=await ready;await fontP;
 let c=sec.querySelector('canvas.tw'),first=false;if(!c){first=true;c=document.createElement('canvas');c.className='tw';c.setAttribute('aria-hidden','true');sec.prepend(c);}
 const changed=!first&&c.dataset.w&&c.dataset.w!==word;c.dataset.w=word;
 const lap=innerWidth>1024,Wc=Math.floor(full?sec.clientWidth:lap?Math.min(620,sec.clientWidth*.48):sec.clientWidth-40);
 let fs=Math.min(lap?190:150,Wc*1.42/Math.max(3,word.length));
 const o=document.createElement('canvas'),g=o.getContext('2d');o.width=Wc;o.height=400;
 g.font=font(fs);g.letterSpacing=(fs*.08)+'px';const tw0=g.measureText(word).width;if(tw0>Wc*.84)fs*=Wc*.84/tw0;
 const Hc=Math.ceil(fs*.82),D=Math.min(2,devicePixelRatio||1);c.width=Wc*D;c.height=Hc*D;c.style.height=Hc+'px';c.style.width=Wc+'px';
 o.height=Hc;g.font=font(fs);g.letterSpacing=(fs*.08)+'px';g.textBaseline='alphabetic';g.lineWidth=fs*.07;g.lineJoin='round';
 g.fillText(word,fs*.1,Hc-fs*.08);g.strokeText(word,fs*.1,Hc-fs*.08);  // fattened, so a T's stem holds treats too
 const d=g.getImageData(0,0,Wc,Hc).data,st=Math.max(8,fs/13),x=c.getContext('2d');x.setTransform(D,0,0,D,0,0);
 // each piece drawn once with its own soft shadow, lit from the top left like the opening's; packed close, turned only a little
 const s2=Math.round(st*1.55),spr=im.map(m=>{if(!m)return null;const q=document.createElement('canvas');q.width=q.height=Math.ceil(s2*1.5*D);const z=q.getContext('2d');z.scale(D,D);
  z.shadowColor='rgba(30,40,40,.45)';z.shadowBlur=s2*.18;z.shadowOffsetX=s2*.06;z.shadowOffsetY=s2*.12;z.drawImage(m,s2*.25,s2*.25,s2,s2);return q;});
 const P=[];let k=0;
 for(let y=0;y<Hc;y+=st)for(let X=(Math.round(y/st)%2)*st/2;X<Wc;X+=st){const i=(Math.round(y)*Wc+Math.round(X))*4+3;if(d[i]<128)continue;
  k=(k*5+3)%SRC.length;if(spr[k])P.push([X,y,spr[k],((X*13+y*7)%11-5)/30]);}
 const paint=(t)=>{x.clearRect(0,0,Wc,Hc);for(const [X,y,q,a] of P){
  // t: ms since the change; a piece starts by its place from the left and settles in 260 ms, dropping st*.8 and growing from .7
  const u=t===null?1:Math.max(0,Math.min(1,(t-X/Wc*300)/260));if(u<=0)continue;const e=1-Math.pow(1-u,3),sc=.7+.3*e;
  x.save();x.globalAlpha=e;x.translate(X,y-(1-e)*st*.8);x.rotate(a);x.drawImage(q,-s2*.75*sc,-s2*.75*sc,s2*1.5*sc,s2*1.5*sc);x.restore();}};
 if(!changed||still){paint(null);return;}
 const t0=performance.now(),step=()=>{const t=performance.now()-t0;paint(t);if(t<600)requestAnimationFrame(step);else paint(null);};requestAnimationFrame(step);
}
window.treatWord=draw;
})();
