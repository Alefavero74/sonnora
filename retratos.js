/* retratos: com o mouse em cima (ou um toque), a foto vira desenho a lápis animado. Cada traco-N.webp traz três painéis lado a lado: contorno, tom e silhueta */
{ const sec = document.querySelector('.retratos'), imgs = [...sec.querySelectorAll('img')], cv = document.createElement('canvas'), gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true });
  const VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;v.y=1.-v.y;gl_Position=vec4(p,0.,1.);}';
  const FS = `precision highp float;varying vec2 v;uniform sampler2D t;uniform vec2 z,o,k,c,m;uniform float s,q,n,d;
  float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float N(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float T(vec2 u,float i){u=clamp(u,.002,.998);return texture2D(t,vec2((u.x+i)/3.,u.y)).r;}
  /* uma camada de riscos: ângulo, espaçamento e pressão irregular ao longo de cada risco */
  float R(vec2 p,float a,float e,float w){float C=cos(a),S=sin(a);vec2 r=vec2(C*p.x+S*p.y,C*p.y-S*p.x);r.y+=(N(r*.018+n*7.)-.5)*7.;float l=floor(r.y/e),y=abs(fract(r.y/e)-.5)*e,g=N(vec2(r.x*.03+h(vec2(l,n))*90.,l*3.7+n));return smoothstep(w,w-1.1,y)*smoothstep(.2,.55,g);}
  void main(){
    vec2 px=v*z,b=px/d;
    vec2 j=vec2(N(b*.045+n*13.),N(b*.045+40.+n*17.))-.5,j2=vec2(N(b*.03+90.+n*11.),N(b*.03+150.+n*5.))-.5;
    vec2 u=o+v*k,un=1./z*k*d;float M=T(u,2.);
    vec2 g=u-(m-.5)*vec2(.03,.018)*M;g.x+=sin(s*1.7+u.y*5.)*.0035*M;g.y+=sin(s*2.3)*.0025*M;
    float L=max(T(g+j*un*3.4,0.),T(g+j2*un*6.5,0.)*.62),t0=T(g+j*un*4.,1.);
    float ink=L*(.7+.45*N(b*.35+n*3.));
    ink=max(ink,R(b,-.82,4.3,1.2)*smoothstep(.72,.5,t0)*.5);
    ink=max(ink,R(b+31.,-.6,3.7,1.35)*smoothstep(.45,.25,t0)*.68);
    ink=max(ink,R(b+77.,.7,4.,1.3)*smoothstep(.25,.08,t0)*.75);
    ink+=smoothstep(.4,.0,t0)*.4;
    float gr=N(b*.9)*.6+N(b*2.1+9.)*.4;ink*=.72+.5*gr;
    vec3 pa=vec3(.945,.93,.9)-(gr-.5)*.06-.07*N(b*.012+3.);
    vec3 col=mix(pa,vec3(.13,.125,.14),clamp(ink,0.,.94));
    /* entra a partir do ponto do mouse, com a borda rabiscada */
    float D=length((v-c)*z)/length(z),e=(N(b*.05+n)-.5)*.13+(R(b,-.8,9.,3.)-.5)*.07,a=smoothstep(0.,.012,q*1.35-.1-D-e);
    float bo=a*(1.-smoothstep(0.,.05,q*1.35-.1-D-e));col=mix(col,vec3(.13),bo*.55);
    gl_FragColor=vec4(col*a,a);}`;
  const sh = (k, s) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); return o; };
  if (gl) {
    const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, P = gl.createProgram(), U = {};
    gl.attachShader(P, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(P); gl.useProgram(P);
    for (const k of 'tzokcmsqnd') U[k] = gl.getUniformLocation(P, k);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(P, 0, 'p'); gl.linkProgram(P); gl.useProgram(P); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    for (const k of 'tzokcmsqnd') U[k] = gl.getUniformLocation(P, k);
    gl.enable(gl.SCISSOR_TEST); cv.className = 'lapis'; cv.setAttribute('aria-hidden', 'true'); sec.append(cv);
    const S = imgs.map(im => ({ im, q: 0, on: false, c: [.5, .5], m: [.5, .5], g: [.5, .5], tx: null }));
    const load = (s, i) => { const t = new Image(); t.onload = () => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, t); for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b); s.tx = x; s.q = s.q || .001; /* primeiro quadro invisível, para o efeito já estar pronto quando o mouse chegar */ wake(); }; t.fetchPriority = 'low'; leve(t, `assets/traco-${i + 1}.avif?v=1`); };
    const near = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { near.disconnect(); S.forEach(load); } }, { rootMargin: '600px' }); near.observe(sec);
    let run = false, last = 0, dpr = 1; const size = () => { const a = imgs[0], b = imgs[4]; dpr = Math.min(1.5, devicePixelRatio || 1); const w = b.offsetLeft + b.offsetWidth, h = b.offsetTop + b.offsetHeight - a.offsetTop; cv.style.top = a.offsetTop + 'px'; cv.style.height = h + 'px'; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); wake(); };
    const draw = now => {
      /* desenho já aberto: 24 quadros por segundo bastam, como na animação quadro a quadro */
      if (now - last < 40 && S.every(s => s.on ? s.q === 1 : !s.q)) return requestAnimationFrame(draw);
      const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; let busy = false; gl.scissor(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      const T = now / 1000, st = Math.floor(T * 8), box = im => [Math.round(im.offsetLeft * dpr), Math.round((im.offsetLeft + im.offsetWidth) * dpr)];
      for (const s of S) {
        s.q = calm ? +(s.on && !!s.tx) : Math.max(0, Math.min(1, s.q + (s.on && s.tx ? dt / 1.1 : -dt / .8))); if (s.on || s.q > 0) busy = true; if (!s.q || !s.tx) continue;
        for (const a of [0, 1]) s.g[a] += (s.m[a] - s.g[a]) * .09;
        const im = s.im, [x0, x1] = box(im), w = x1 - x0, y0 = Math.round((im.offsetTop - imgs[0].offsetTop) * dpr), h = Math.min(cv.height - y0, Math.round(im.offsetHeight * dpr)), yb = cv.height - y0 - h, iw = im.naturalWidth || 500, ih = im.naturalHeight || 860, f = Math.max(w / iw, h / ih), kx = w / (iw * f), ky = h / (ih * f), [ox, oy] = getComputedStyle(im).objectPosition.split(' ').map(a => parseFloat(a) / 100);
        gl.viewport(x0, yb, w, h); gl.scissor(x0, yb, w, h); gl.bindTexture(gl.TEXTURE_2D, s.tx);
        gl.uniform2f(U.z, w, h); gl.uniform2f(U.k, kx, ky); gl.uniform2f(U.o, (1 - kx) * ox, (1 - ky) * oy); gl.uniform2f(U.c, ...s.c); gl.uniform2f(U.m, ...(calm ? [.5, .5] : s.g));
        gl.uniform1f(U.s, calm ? 0 : Math.floor(T * 12) / 12); gl.uniform1f(U.q, 1 - (1 - s.q) ** 2); gl.uniform1f(U.n, calm ? 1 : 1 + st % 6); gl.uniform1f(U.d, dpr * Math.max(.6, Math.min(1.3, w / dpr / 370))); gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      if (busy && !(calm && S.every(s => !s.on || s.tx))) requestAnimationFrame(draw); else run = false;
    };
    const wake = () => { if (!run) { run = true; last = performance.now(); requestAnimationFrame(draw); } };
    const at = (s, e) => { const r = s.im.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
    for (const s of S) {
      s.im.addEventListener('pointerenter', e => { if (e.pointerType === 'touch') return; if (s.q < .05) { s.c = at(s, e); s.g = at(s, e); } s.m = at(s, e); s.on = true; wake(); });
      s.im.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') s.m = at(s, e); });
      s.im.addEventListener('pointerleave', e => { if (e.pointerType === 'touch') return; s.c = at(s, e); s.on = false; wake(); });
      /* toque: o Safari do iPhone não diz no clique se veio do dedo, então isso é guardado quando o dedo encosta */
      let dedo = false; s.im.addEventListener('pointerdown', e => dedo = e.pointerType !== 'mouse');
      s.im.addEventListener('click', e => { if (!dedo) return; const on = !s.on; S.forEach(x => x.on = false); s.on = on; s.c = at(s, e); s.m = [.5, .5]; wake(); });
    }
    new ResizeObserver(size).observe(sec); size();
  } }
