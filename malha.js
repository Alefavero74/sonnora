/* SonnoraMalha: desenha as camisetas da arara. A silhueta é a da foto, sem deformar: as dobras já vêm pintadas na imagem (vestir.py).
   A malha só dá peso: presa nos ombros, a barra atrasa um pouco quando o cabide corre, assenta logo e borra conforme a velocidade. Sem WebGL2 devolve null e ficam as fotos. */
window.SonnoraMalha = (tela, n) => {
  const gl = tela.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true }); if (!gl) return null;
  const NX = 31, NY = 28, N = NX * NY, M = .12, AL = 1199 / 1312, H = 1 / 120;
  const VS = `#version 300 es
layout(location=0) in vec3 p;layout(location=1) in vec3 nn;layout(location=2) in vec2 dd;layout(location=3) in vec2 uv;layout(location=4) in vec2 vv;out vec2 W;
uniform vec4 q;uniform vec2 t,o;uniform float w;out vec2 u;out vec3 N;out vec2 D;out float Z;
void main(){vec3 a=p*w;float k=1./(1.-a.z/1300.);vec2 s=(q.xy+a.xy*k+o)/t;gl_Position=vec4(s.x*2.-1.,1.-s.y*2.,q.z,1.);u=uv;W=vv;N=nn;D=dd;Z=p.z;}`;
  const FS = `#version 300 es
precision highp float;in vec2 u;in vec3 N;in vec2 D;in vec2 W;in float Z;out vec4 c;uniform sampler2D m;uniform float s,sombra;uniform vec2 g;
float ha(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
// borrão de movimento: média da estampa ao longo do caminho que aquele ponto do pano percorreu com o obturador aberto
vec4 foto(vec2 x){vec2 b=W*.016/vec2(max(g.x,.45),${AL})/${1 + 2 * M};b*=min(1.,.085/max(length(b),1e-5));vec2 X=dFdx(u),Y=dFdy(u);if(length(b)<.0016)return textureGrad(m,x,X,Y);
 float r=ha(gl_FragCoord.xy)-.5;vec4 s=vec4(0);float p=0.;for(int i=0;i<13;i++){float f=(float(i)+r)/12.-.5,k=1.-abs(f)*.9;s+=textureGrad(m,x+b*f,X,Y)*k;p+=k;}return s/p;}
void main(){if(sombra>.5){float a=0.;for(int i=0;i<25;i++)a+=textureLod(m,u+(vec2(i%5,i/5)-2.)*.017,3.6).a*(1.-.16*length(vec2(i%5,i/5)-2.));c=vec4(0,0,0,smoothstep(.02,1.,a/17.6)*.6);return;}
 vec4 k=foto(u);if(k.a<.004)discard;
 // parada, a malha é lisa; quando a barra atrasa, nascem dobras compridas na medida do puxão e somem quando ela assenta
 float x=u.x-.5,f=min(1.,length(D)*15.)*smoothstep(.28,.95,u.y),d=(cos(x*25.+s+u.y*2.+D.x*30.)*.62+cos(x*41.+s*2.-u.y*3.)*.38)*f;
 c=vec4(k.rgb*(.52+.58*max(dot(normalize(N),vec3(-.3,-.34,.89)),0.))*(1.+d*.34),k.a);}`;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); return x; };
  const pr = gl.createProgram(); try { gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(pr)); } catch (e) { console.warn('malha:', e.message); return null; }
  gl.useProgram(pr); const U = Object.fromEntries(['q', 't', 'o', 'w', 's', 'g', 'sombra', 'm'].map(k => [k, gl.getUniformLocation(pr, k)]));
  const uv = new Float32Array(N * 2), idx = new Uint16Array((NX - 1) * (NY - 1) * 6);
  for (let j = 0, k = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * NX + i; uv[a * 2] = i / (NX - 1); uv[a * 2 + 1] = j / (NY - 1); if (i < NX - 1 && j < NY - 1) { idx.set([a, a + 1, a + NX, a + 1, a + NX + 1, a + NX], k); k += 6; } }
  const buf = (d, uso, t = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, uso); return b; };
  const V = new Float32Array(n * N * 10), bv = buf(V, gl.DYNAMIC_DRAW), bu = buf(uv, gl.STATIC_DRAW), bi = gl.createBuffer(), vaos = [];
  for (let i = 0; i < n; i++) { const a = gl.createVertexArray(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, bv); [[0, 3, 0], [1, 3, 12], [2, 2, 24], [4, 2, 32]].forEach(([l, c, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, c, gl.FLOAT, false, 40, i * N * 40 + o); }); gl.bindBuffer(gl.ARRAY_BUFFER, bu); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bi); if (!i) gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); vaos.push(a); }
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  /* o corte da peça: onde há pano, quanto cada ponto está longe do ombro (quanto mais longe, mais solto) e quem segura quem */
  const om = new Float32Array(N); let fora = []; let dentro = null, lig = null;
  const corta = img => { const k = 164, c = document.createElement('canvas'); c.width = c.height = k; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, k * M / (1 + 2 * M), k * M / (1 + 2 * M), k / (1 + 2 * M), k / (1 + 2 * M)); const d = x.getImageData(0, 0, k, k).data; dentro = new Uint8Array(N);
    for (let a = 0; a < N; a++) { const cx = uv[a * 2] * (k - 1), cy = uv[a * 2 + 1] * (k - 1); for (let j = -3; j <= 3; j += 3) for (let i = -3; i <= 3; i += 3) { const X = Math.round(cx + i), Y = Math.round(cy + j); if (X >= 0 && Y >= 0 && X < k && Y < k && d[(Y * k + X) * 4 + 3] > 120) dentro[a] = 1; }
      const px = (uv[a * 2] * (1 + 2 * M) - M) * 1312, py = (uv[a * 2 + 1] * (1 + 2 * M) - M) * 1199, l = Math.abs(px - 656), D = l < 435 ? Math.max(0, py - Math.max(0, l - 175) * .42) / 1199 : .03 + Math.hypot(l - 435, Math.max(0, py - 115)) / 1199; om[a] = D < .055 ? 0 : 5.6 + 52 * Math.exp(-(D - .055) * 13); }
    // o vazio em volta acompanha a média dos vizinhos, do mais perto do pano para o mais longe
    const feito = Uint8Array.from(dentro); fora = []; for (let v = 0; v < 40; v++) { const vez = []; for (let a = 0; a < N; a++) if (!feito[a]) { const c = a % NX, viz = []; for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const b = a + y * NX + x; if (b >= 0 && b < N && Math.abs(b % NX - c) < 2 && feito[b]) viz.push(b); } if (viz.length) vez.push([a, viz]); } if (!vez.length) break; vez.forEach(z => { feito[z[0]] = 1; fora.push(z); }); }
    lig = []; for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) [[1, 0, .8, .22], [0, 1, .9, .3], [1, 1, .3, .12], [-1, 1, .3, .12], [2, 0, .12, .1], [0, 2, .16, .16]].forEach(([x, y, e, c]) => { const I = i + x, J = j + y; if (I < 0 || I >= NX || J >= NY) return; const a = j * NX + i, b = J * NX + I; if (dentro[a] && dentro[b]) lig.push([a, b, e, c]); }); };

  const sm = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const peca = Array.from({ length: n }, (_, i) => ({ s: 1.7 + i * 2.39, pose: new Float32Array(N * 3), p: new Float32Array(N * 3), a: new Float32Array(N * 3), alvo: new Float32Array(N * 3), L: null, tex: null, novo: true, h: null }));
  let medida = null, relogio = 0;
  /* a peça como ela é na foto, com um leve arredondado de corpo */
  const cai = q => { for (let a = 0; a < N; a++) { const u = uv[a * 2] * (1 + 2 * M) - M, v = uv[a * 2 + 1] * (1 + 2 * M) - M; const x = u - .5; q.pose[a * 3] = x; q.pose[a * 3 + 1] = v * AL + medida.topo; q.pose[a * 3 + 2] = -x * x * .1; }
    q.L = new Float32Array(lig.length); lig.forEach(([a, b], k) => q.L[k] = Math.hypot(q.pose[a * 3] - q.pose[b * 3], q.pose[a * 3 + 1] - q.pose[b * 3 + 1], q.pose[a * 3 + 2] - q.pose[b * 3 + 2])); q.novo = true; };
  let LA, LB, LE, LC;
  const passo = (q, h, x, g, r, vento) => { const { p, a, alvo, pose, L, s } = q, cg = Math.cos(g), sg = Math.sin(g), cr = Math.cos(r) * h.e, sr = Math.sin(r) * h.e;
    for (let k = 0, i = 0; k < N; k++, i += 3) { const X = pose[i] * cr - pose[i + 1] * sr, Y = pose[i] * sr + pose[i + 1] * cr, Z = pose[i + 2] * h.e; alvo[i] = x + X * cg + Z * sg; alvo[i + 1] = Y; alvo[i + 2] = -X * sg + Z * cg; }
    if (q.novo || !vento) { p.set(alvo); a.set(alvo); q.novo = false; return; }
    const pg = h.puxa || 0;
    for (let k = 0, i = 0; k < N; k++, i += 3) { if (!dentro[k]) continue; const w = om[k]; if (!w) { a[i] = p[i]; a[i + 1] = p[i + 1]; a[i + 2] = p[i + 2]; p[i] = alvo[i]; p[i + 1] = alvo[i + 1]; p[i + 2] = alvo[i + 2]; continue; }
      const solta = Math.max(0, 1 - w / 30), c = 1 - (2.6 + w * .24) * H, w2 = w * w; let fx = w2 * (alvo[i] - p[i]), fy = w2 * 1.6 * (alvo[i + 1] - p[i + 1]), fz = w2 * (alvo[i + 2] - p[i + 2]);
      if (pg) { const dx = pose[i] - h.pu, dy = pose[i + 1] - h.pv, m = Math.exp(-(dx * dx + dy * dy) * 20) * 60; fx += m * (alvo[i] + pg - p[i]); fz += m * (alvo[i + 2] - p[i + 2]); }
      for (let e = 0; e < 3; e++) { const f = e ? e > 1 ? fz : fy : fx, o = p[i + e]; p[i + e] = o + (o - a[i + e]) * c + f * H * H; a[i + e] = o; }
      const X = p[i] - alvo[i], Y = p[i + 1] - alvo[i + 1], Z = p[i + 2] - alvo[i + 2], d = Math.sqrt(X * X + Y * Y + Z * Z), lim = .002 + .085 * solta; if (d > lim) { const m = (lim + (d - lim) * .9) / d; p[i] = alvo[i] + X * m; p[i + 1] = alvo[i + 1] + Y * m; p[i + 2] = alvo[i + 2] + Z * m; } }
    for (let k = 0; k < LA.length; k++) { const A = LA[k] * 3, B = LB[k] * 3, dx = p[B] - p[A], dy = p[B + 1] - p[A + 1], dz = p[B + 2] - p[A + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, R = L[k] * h.e, f = (d - R) / d * (d > R ? LE[k] : LC[k]), ma = om[LA[k]] ? 1 : 0, mb = om[LB[k]] ? 1 : 0, t = ma + mb; if (!t) continue; const wa = f * ma / t, wb = f * mb / t; p[A] += dx * wa; p[A + 1] += dy * wa; p[A + 2] += dz * wa; p[B] -= dx * wb; p[B + 1] -= dy * wb; p[B + 2] -= dz * wb; } };
  const monta = (q, i, x) => { const { p, a, alvo } = q, b = i * N * 10; for (const [k, viz] of fora) for (let e = 0; e < 3; e++) { let d = 0; for (const v of viz) d += p[v * 3 + e] - alvo[v * 3 + e]; let m = 0; for (const v of viz) m += p[v * 3 + e] - a[v * 3 + e]; p[k * 3 + e] = alvo[k * 3 + e] + d / viz.length; a[k * 3 + e] = p[k * 3 + e] - m / viz.length; }
    for (let j = 0; j < NY; j++) for (let c = 0; c < NX; c++) { const k = j * NX + c, o = b + k * 10, P = k * 3, l = (c ? k - 1 : k) * 3, r = (c < NX - 1 ? k + 1 : k) * 3, u = (j ? k - NX : k) * 3, d = (j < NY - 1 ? k + NX : k) * 3; const ax = p[r] - p[l], ay = p[r + 1] - p[l + 1], az = p[r + 2] - p[l + 2], bx = p[d] - p[u], by = p[d + 1] - p[u + 1], bz = p[d + 2] - p[u + 2], nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, m = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      V[o] = p[P] - x; V[o + 1] = p[P + 1]; V[o + 2] = p[P + 2]; V[o + 3] = nx / m; V[o + 4] = ny / m; V[o + 5] = nz / m; V[o + 6] = p[P] - alvo[P]; V[o + 7] = p[P + 2] - alvo[P + 2]; V[o + 8] = (p[P] - a[P]) / H; V[o + 9] = (p[P + 1] - a[P + 1]) / H; } };
  let sobra = 0;
  return {
    pronta: i => !!peca[i].tex && !!medida,
    veste(i, img) { const q = peca[i]; if (!dentro) { corta(img); LA = Int16Array.from(lig, l => l[0]); LB = Int16Array.from(lig, l => l[1]); LE = Float32Array.from(lig, l => l[2]); LC = Float32Array.from(lig, l => l[3]); if (medida) peca.forEach(cai); }
      const K = innerWidth < 761 && n > 1 ? 512 : 1024, c = document.createElement('canvas'); c.width = c.height = K; const f = K / (1 + 2 * M); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, f * M, f * M, f, f); q.tex ||= gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, q.tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); },
    /* larg/alt da tela, w = largura da peça, ox/oy = onde fica o cabide na posição zero, topo = do cabide à gola (tudo em px) */
    mede(m) { medida = { ...m, topo: m.topo / m.w }; const d = Math.min(2, devicePixelRatio || 1); tela.style.width = m.larg + 'px'; tela.style.height = m.alt + 'px'; tela.width = Math.round(m.larg * d); tela.height = Math.round(m.alt * d); if (lig) peca.forEach(cai); },
    quadro(dt, cab, vento = 1) { if (!lig || !medida) return; const w = medida.w; sobra = Math.min(sobra + dt, .05); const k = Math.floor(sobra / H); sobra -= k * H;
      cab.forEach((h, i) => { const q = peca[i]; if (!q.tex) return; const x = h.x / w, o = q.h || { x, g: h.g, r: h.r }; for (let j = 1; j <= Math.max(1, k); j++) { if (k) relogio += H / n; const f = k ? j / k : 1; if (k || q.novo) passo(q, h, o.x + (x - o.x) * f, (o.g + (h.g - o.g) * f) * Math.PI / 180, (o.r + (h.r - o.r) * f) * Math.PI / 180, vento); } if (k) q.h = { x, g: h.g, r: h.r }; q.x = k ? x : o.x; monta(q, i, q.x); }); },
    desenha(cab, ordem) { if (!lig || !medida) return; const m = medida; gl.viewport(0, 0, tela.width, tela.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); let prof = .9; gl.bindBuffer(gl.ARRAY_BUFFER, bv); gl.bufferSubData(gl.ARRAY_BUFFER, 0, V); gl.uniform2f(U.t, m.larg, m.alt); gl.uniform1f(U.w, m.w);
      for (const i of ordem) { const q = peca[i]; if (!q.tex) continue; const g = cab[i].g * Math.PI / 180; gl.bindVertexArray(vaos[i]); gl.bindTexture(gl.TEXTURE_2D, q.tex); gl.uniform4f(U.q, m.ox + q.x * m.w, m.oy, prof -= .05, 0); gl.uniform1f(U.s, q.s); gl.uniform2f(U.g, Math.cos(g), Math.sin(g)); gl.uniform1f(U.sombra, 1); gl.enable(gl.DEPTH_TEST); /* onde a malha dobra, a sombra não soma duas vezes */ gl.uniform2f(U.o, -m.w * .035, m.w * .035); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0); gl.disable(gl.DEPTH_TEST); gl.uniform1f(U.sombra, 0); gl.uniform2f(U.o, 0, 0); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0); } }
  };
};
