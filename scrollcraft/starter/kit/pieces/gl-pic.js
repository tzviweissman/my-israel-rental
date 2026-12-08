// kit piece: gl-pic (8 Dec 2026). Needs kit/base.js first. How it works: kit/README.md.
// A photo drawn through WebGL so it can bend, ripple or swell like the award sites' pictures (23 of 40 Awwwards
// winners run a WebGL canvas, docs/inspo/awwwards-2026-11-27). No library: one small shader. The <img> stays in the
// page for its alt text and is what shows with no WebGL, with less motion asked for, or before the canvas is ready.
//   <figure class="gl-pic" data-gl="ripple|bend|lens" data-gl-strength="1"><img src alt></figure>
//   ripple: rings spread from the pointer;  lens: the picture swells under the pointer;  bend: the picture bends with
//   scroll speed. On a laptop every mode also bends a little with scroll speed. A phone runs bend only (half size).
// The picture must come from the site's own address (a texture from another site is refused by the browser).
(() => {
  const { still, mouse } = window.kit;
  const figs = [...document.querySelectorAll('.gl-pic')];
  if (!figs.length || still) return;
  const MODES = { ripple: 0, bend: 1, lens: 2 };
  const VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  const FS = `precision mediump float;varying vec2 v;uniform sampler2D t;uniform vec2 m,res,img;
uniform float time,vel,mode,str,hov;
void main(){
  vec2 uv=v;float ra=res.x/res.y,ia=img.x/img.y;
  vec2 s=ra>ia?vec2(1.,ia/ra):vec2(ra/ia,1.);
  vec2 a=vec2(ra,1.);vec2 d=(uv-m)*a;float r=length(d);
  if(mode<.5){uv+=normalize(d+1e-5)/a*sin(r*30.-time*5.)*exp(-r*3.)*.03*str*hov*smoothstep(0.,.06,r);}
  else if(mode>1.5){float k=smoothstep(.32,0.,r)*.22*str*hov;uv-=d/a*k;}
  float b=vel*(mode>.5&&mode<1.5?1.:.35)*str;
  uv.y+=sin(uv.x*3.1416)*b*.09;
  vec2 q=(uv-.5)*s+.5;
  float sh=b*.012;
  vec4 c=texture2D(t,q);
  if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)c=vec4(0.);
  gl_FragColor=vec4(texture2D(t,q+vec2(0.,sh)).r,c.g,texture2D(t,q-vec2(0.,sh)).b,c.a);   // keeps a cut-out see-through
}`;
  let lastY = scrollY, vel = 0;

  const start = (fig) => {
    const img = fig.querySelector('img'); if (!img) return;
    if (!mouse && fig.dataset.gl !== 'bend') return;   // ripple and lens follow a pointer: a phone keeps the photo
    const cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true');
    const gl = cv.getContext('webgl', { premultipliedAlpha: false, antialias: false, alpha: true }); if (!gl) return;
    const sh = (type, src) => { const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return o; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return; gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const pl = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(pl); gl.vertexAttribPointer(pl, 2, gl.FLOAT, false, 0, 0);
    const u = Object.fromEntries(['m', 'res', 'img', 'time', 'vel', 'mode', 'str', 'hov'].map((k) => [k, gl.getUniformLocation(pr, k)]));
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); } catch { return; }   // another site's picture
    for (const [k, val] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, val);
    gl.uniform2f(u.img, img.naturalWidth, img.naturalHeight);
    gl.uniform1f(u.mode, MODES[fig.dataset.gl] ?? 0);
    gl.uniform1f(u.str, Number(fig.dataset.glStrength) || 1);
    fig.appendChild(cv); fig.classList.add('gl-on');

    const size = () => { const r = fig.getBoundingClientRect(), k = mouse ? Math.min(devicePixelRatio || 1, 1.5) : .5;   // a phone draws at half size: the bend is soft anyway
      cv.width = Math.round(r.width * k); cv.height = Math.round(r.height * k); gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(u.res, cv.width, cv.height); };
    size(); new ResizeObserver(() => { size(); kick(); }).observe(fig);

    let mx = .5, my = .5, hov = 0, hovTo = 0, seen = false, run = false, t0 = performance.now();
    fig.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; const r = fig.getBoundingClientRect();
      mx = (e.clientX - r.left) / r.width; my = 1 - (e.clientY - r.top) / r.height; hovTo = 1; kick(); });
    fig.addEventListener('pointerleave', () => { hovTo = 0; kick(); });
    const frame = (now) => {
      hov += (hovTo - hov) * .08; vel *= .9;
      gl.uniform2f(u.m, mx, my); gl.uniform1f(u.hov, hov); gl.uniform1f(u.vel, vel); gl.uniform1f(u.time, (now - t0) / 1000);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      run = seen && (hovTo > 0 || hov > .002 || Math.abs(vel) > .002);
      if (run) requestAnimationFrame(frame);
    };
    const kick = () => { if (!run && seen) { run = true; requestAnimationFrame(frame); } };
    fig.glKick = kick;
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) { run = false; kick(); } }).observe(fig);
    requestAnimationFrame(frame);
  };
  for (const fig of figs) { const img = fig.querySelector('img'); if (!img) continue;
    if (img.complete && img.naturalWidth) start(fig); else img.addEventListener('load', () => start(fig), { once: true }); }
  addEventListener('scroll', () => { const y = scrollY; vel = Math.max(-1, Math.min(1, vel + (y - lastY) / 900)); lastY = y;
    for (const f of figs) f.glKick && f.glKick(); }, { passive: true });
})();
