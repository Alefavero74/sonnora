/* Sala dos anos 80: cada objeto reage ao clique. O mapa dos contornos (sala-mapa.js) sai do mesmo cenário 3D das imagens */
{ const sec = document.querySelector('#instagram'), tv = sec.querySelector('.tv'), base = tv.querySelector('.sala'), crt = sec.querySelector('#crt'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const mk = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; }, $ = s => document.querySelector(s);
  const NS = 'http://www.w3.org/2000/svg', sv = (t, a = {}) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); return e; };

  /* ---------- som ---------- */
  let A, out, eco, amb, an, ruido; const hz = m => 440 * 2 ** ((m - 69) / 12);
  const som = () => { if (A) { if (A.state !== 'running') A.resume(); return A; } A = new (window.AudioContext || window.webkitAudioContext)(); const c = A.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 6; an = A.createAnalyser(); an.fftSize = 256; an.smoothingTimeConstant = .55;
    out = A.createGain(); out.gain.value = .62; out.connect(c); c.connect(A.destination);
    ruido = A.createBuffer(1, A.sampleRate * 2, A.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const ir = A.createBuffer(2, A.sampleRate * 1.8, A.sampleRate); for (let k = 0; k < 2; k++) { const x = ir.getChannelData(k); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / x.length) ** 2.6; }
    amb = A.createConvolver(); amb.buffer = ir; const ag = A.createGain(); ag.gain.value = .32; amb.connect(ag); ag.connect(out);
    eco = A.createDelay(1); eco.delayTime.value = .36; const fb = A.createGain(), eg = A.createGain(); fb.gain.value = .36; eg.gain.value = .32; eco.connect(fb); fb.connect(eco); eco.connect(eg); eg.connect(out); return A; };
  const osc = (t, f, type, d, v, o = {}) => { const g = A.createGain(), q = A.createBiquadFilter(), n = o.det ? 2 : 1; q.type = o.ft || 'lowpass'; q.frequency.setValueAtTime(o.c0 || 9000, t); if (o.c1) q.frequency.exponentialRampToValueAtTime(o.c1, t + (o.cd || d)); q.Q.value = o.q || .7;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + (o.a || .004)); if (o.sus) g.gain.setValueAtTime(v, t + d - .06); g.gain[o.sus ? 'linearRampToValueAtTime' : 'exponentialRampToValueAtTime'](o.sus ? 0 : .0008, t + d);
    for (let i = 0; i < n; i++) { const s = A.createOscillator(); s.type = type; s.frequency.setValueAtTime(f, t); if (o.f1) s.frequency.exponentialRampToValueAtTime(o.f1, t + (o.fd || d)); s.detune.value = n > 1 ? (i ? o.det : -o.det) : 0; s.connect(q); s.start(t); s.stop(t + d + .05); }
    q.connect(g); g.connect(o.to || out); if (o.amb) g.connect(amb); if (o.eco) g.connect(eco); return g; };
  const chi = (t, d, v, f, o = {}) => { const s = A.createBufferSource(), q = A.createBiquadFilter(), g = A.createGain(); s.buffer = ruido; q.type = o.ft || 'highpass'; q.frequency.setValueAtTime(f, t); if (o.f1) q.frequency.exponentialRampToValueAtTime(o.f1, t + d); q.Q.value = o.q || .7; g.gain.setValueAtTime(o.a ? .0001 : v, t); if (o.a) g.gain.linearRampToValueAtTime(v, t + o.a); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(q); q.connect(g); g.connect(o.to || out); if (o.amb) g.connect(amb); s.start(t, Math.random()); s.stop(t + d + .02); };
  const bumbo = (t, to, v = .95) => osc(t, 150, 'sine', .34, v, { f1: 44, fd: .11, to }), caixa = (t, to) => { chi(t, .2, .42, 1500, { to, amb: 1 }); osc(t, 210, 'triangle', .13, .42, { f1: 150, to }); }, prato = (t, to, v = .11, d = .045) => chi(t, d, v, 7800, { to });
  /* ---------- rádio: uma música própria, tocada na hora ---------- */
  const _ = null, MUS = [
    { nome: 'Neon na pista', bpm: 118, ac: [[57, 60, 64], [53, 57, 60], [48, 52, 55, 60], [55, 59, 62]], baixo: [0, _, 12, _, 0, _, 12, 12, 0, _, 12, _, 0, 7, 12, _], k: [0, 4, 8, 12], s: [4, 12], h: [2, 6, 10, 14], arp: 'sawtooth',
      lead: [[0, 76, 3], [3, 74, 3], [6, 72, 4], [10, 69, 6], [16, 72, 3], [19, 74, 3], [22, 76, 4], [26, 77, 6], [32, 79, 6], [38, 76, 4], [42, 72, 6], [48, 74, 6], [54, 71, 4], [58, 74, 6]] }];
  let est = -1, relogio, passo = 0, prox = 0, canal, acorde = [57, 60, 64];
  const cala = () => { if (est < 0) return; clearInterval(relogio); const c = canal; c.gain.cancelScheduledValues(0); c.gain.setTargetAtTime(0, A.currentTime, .05); setTimeout(() => c.disconnect(), 500); est = -1; cenaSom(); };
  const outros = () => { dispatchEvent(new Event('sala:play')); if (window.Synth?.playing) $('#play').click(); document.querySelectorAll('.shot video').forEach(v => v.pause()); };
  const toca = i => { som(); cala(); outros(); est = i; const M = MUS[i], d = 60 / M.bpm / 4; canal = A.createGain(); canal.gain.value = .5; canal.connect(out); canal.connect(an); passo = 0; prox = A.currentTime + .12; chi(A.currentTime, .1, .12, 900, { ft: 'bandpass', f1: 4000 });
    const bate = () => { const longe = document.hidden ? 1.4 : .16; while (prox < A.currentTime + longe) { const p = passo % 16, comp = (passo >> 4) % 4, volta = (passo >> 6) % 4, t = prox, a = M.ac[comp], to = canal; acorde = a;
      const vira = volta % 2 && comp === 3 && p > 11;
      if (M.k.includes(p) && !(volta === 2 && comp === 3)) bumbo(t, to); if (M.s.includes(p)) caixa(t, to); if (M.h.includes(p)) prato(t, to, .12, p % 4 === 2 ? .09 : .04); if (M.metal?.includes(p)) { osc(t, 640 + p * 37, 'square', .09, .05, { ft: 'bandpass', c0: 2600, q: 7, to, amb: 1 }); chi(t, .05, .12, 3200, { ft: 'bandpass', q: 6, to, amb: 1 }); }
      if (vira) osc(t, 240 - (p - 12) * 38, 'sine', .22, .5, { f1: 70, to, amb: 1 });
      const b = M.baixo[p]; if (b !== _) osc(t, hz(a[0] - 24 + (a[0] < 50 ? 12 : 0) + b), M.bw || 'sawtooth', d * (M.bw === 'triangle' ? 3 : 1.5), M.bw === 'triangle' ? .5 : M.bw ? .24 : .34, { c0: M.bc || 1500, c1: 260, q: M.bw ? 2 : 5, to });
      const pd = M.almofada ?? .042; if (!p && pd) a.forEach(n => osc(t, hz(n + 12), 'sawtooth', d * 15.6, pd, { a: .12, c0: 700, c1: 2300, det: 9, sus: 1, to, amb: 1 }));
      if (M.golpe?.includes(p)) a.forEach(n => osc(t, hz(n + 12), 'sawtooth', d * 1.6, .06, { c0: 4200, c1: 900, det: 7, to, amb: 1 }));
      if (M.arp && (volta || comp)) { const n = a[[0, 1, 2, 1][p % 4] % a.length] + 12 + (p % 8 > 3 ? 12 : 0); osc(t, hz(n), M.arp, d * 1.3, M.arp === 'triangle' ? .12 : M.arp === 'sine' ? .1 : .05, { c0: 3800, c1: 900, to, eco: 1 }); }
      if (volta !== 2) for (const [q, n, l] of M.lead) if (q === passo % 64) osc(t, hz(n), M.lw || 'square', d * l, M.lv || .085, { a: .015, c0: 3400, det: 6, sus: 1, to, amb: 1, eco: 1 });
      prox += d; passo++; } };
    bate(); relogio = setInterval(bate, 30); cenaSom(); };
  /* um clique liga, outro desliga */
  const ciclo = () => { if (est < 0) { toca(0); solta('♪', 5); } else { cala(); chi(som().currentTime, .08, .2, 1200, { ft: 'bandpass' }); } };

  /* ---------- camadas ---------- */
  const camada = mk('div', 'sala toques'), luz = sv('svg', { class: 'brilhos', preserveAspectRatio: 'none', 'aria-hidden': 'true' }); camada.setAttribute('role', 'group'); camada.setAttribute('aria-label', 'Objetos da sala para clicar'); tv.prepend(camada); base.after(camada);
  let M, lay, areas = {}, hora, quem;
  const caixaDe = p => { const x = p.map(q => q[0]), y = p.map(q => q[1]); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; };
  const pol = p => p.map(([x, y]) => `${x * M.razao},${y}`).join(' ');
  const acende = (p, c, ms = 260) => { const e = sv('polygon', { points: pol(p), class: c }); luz.append(e); setTimeout(() => e.remove(), ms); return e; };
  const solta = (t, n, de = quem) => { if (calm) return; const b = areas[de].cx; for (let i = 0; i < n; i++) setTimeout(() => { const s = mk('i', 'voa', t); s.style.left = b[0] + (b[2] - b[0]) * Math.random() + '%'; s.style.top = b[1] + (b[3] - b[1]) * .25 + '%'; s.style.setProperty('--x', (Math.random() * 60 - 30) + 'px'); camada.append(s); s.onanimationend = () => s.remove(); }, i * 170); };
  /* o próprio objeto treme: uma cópia da imagem recortada no contorno dele */
  const treme = (de = quem, gira = 1.2) => { if (calm) return; const p = areas[de].p, c = base.querySelector('.cena:last-of-type').cloneNode(true), b = areas[de].cx; c.className = 'cena copia'; c.style.clipPath = `polygon(${p.map(([x, y]) => `${x}% ${y}%`)})`; c.style.transformOrigin = `${(b[0] + b[2]) / 2}% ${b[3]}%`; camada.prepend(c); c.animate([{ transform: 'none' }, { transform: `rotate(${gira}deg)` }, { transform: `rotate(${-gira}deg)` }, { transform: `rotate(${gira * .5}deg)` }, { transform: 'none' }], { duration: 480, easing: 'ease-in-out' }).onfinish = () => c.remove(); };

  /* ---------- luzes: abajur e neon ---------- */
  const luzes = { l: true, n: true }; let troca = 0;
  const cenario = async pisca => { const id = ++troca, v = (luzes.l ? '' : 'l') + (luzes.n ? '' : 'n'), velha = [...base.querySelectorAll('.cena')], nova = velha.at(-1).cloneNode(true), f = s => s.replace(/(sala(?:-[mt])?)(?:-(?:ln|l|n))?(-tv)?\.webp/, (_, a, b) => a + (v ? '-' + v : '') + (b || '') + '.webp');
    nova.querySelectorAll('source').forEach(s => s.srcset = f(s.getAttribute('srcset'))); nova.querySelectorAll('img').forEach(i => { i.loading = 'eager'; i.src = f(i.getAttribute('src')); }); nova.style.opacity = 0; base.append(nova);
    await Promise.all([...nova.querySelectorAll('img')].map(i => i.decode().catch(() => {}))); if (id !== troca || [...nova.querySelectorAll('img')].some(i => !i.naturalWidth)) return nova.remove();
    const fim = () => { velha.forEach(e => e.remove()); nova.style.opacity = ''; }; if (calm) return fim();
    nova.animate(pisca ? [{ opacity: 0 }, { opacity: .9, offset: .12 }, { opacity: .1, offset: .2 }, { opacity: 1, offset: .38 }, { opacity: .3, offset: .46 }, { opacity: 1 }] : [{ opacity: 0 }, { opacity: 1 }], { duration: pisca ? 700 : 180 }).onfinish = fim; };

  /* ---------- instrumentos ---------- */
  let amp = false, timbre = 0;
  /* improviso em tom menor. Com o rádio, a frase segue o tom, os acordes e o tempo da faixa; sem rádio, guitarra e baixo dividem o mesmo compasso */
  let cd, grade = 0, ate = 0;
  const frase = (q, suja) => { som(); if (!cd) { cd = Cordas(A); cd.sai.connect(out); cd.sala.connect(amb); } const on = est >= 0, st = on ? 60 / MUS[est].bpm / 4 : .135, ag = A.currentTime + .03; let t;
    if (on) { const al = (4 - passo % 4) % 4, p0 = passo + al, ac = MUS[est].ac; t = prox + al * st; cd[q](57, t, st, suja, s => ac[((p0 + s) >> 4) % 4]); }
    else { outros(); if (ag > ate) grade = t = ag; else t = grade + Math.ceil((ag - grade) / (st * 4)) * st * 4; ate = Math.max(ate, t + st * 34); cd[q](57, t, st, suja); } };
  const vibra = (nome, n, larg) => { const c = M.cordas[nome]; if (!c || calm) return; const [a, b] = c, x0 = a[0] * M.razao, y0 = a[1], x1 = b[0] * M.razao, y1 = b[1], L = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / L, ny = (x1 - x0) / L, g = sv('g', { class: 'fios' }), ps = Array.from({ length: n }, () => { const p = sv('path'); g.append(p); return p; }), t0 = performance.now(); luz.append(g);
    const f = t => { const k = (t - t0) / 1000; if (k > 1.1) return g.remove(); g.style.opacity = 1 - k / 1.1; ps.forEach((p, i) => { const o = (i - (n - 1) / 2) * larg, am = Math.sin(k * (70 + i * 9)) * L * .02 * (1 - k / 1.1) ** 2; p.setAttribute('d', `M${x0 + nx * o} ${y0 + ny * o}Q${(x0 + x1) / 2 + nx * (o + am * 2)} ${(y0 + y1) / 2 + ny * (o + am * 2)} ${x1 + nx * o * .7} ${y1 + ny * o * .7}`); }); requestAnimationFrame(f); }; requestAnimationFrame(f); };
  const TIM = [['Cordas', (t, f, g) => osc(t, f, 'sawtooth', 1.6, .13, { a: .03, c0: 2600, c1: 900, det: 10, amb: 1, eco: 1 })], ['Metais', t => 0], ['Sino', t => 0], ['Lead', t => 0]];
  TIM[1][1] = (t, f) => osc(t, f, 'sawtooth', .9, .2, { a: .02, c0: 500, c1: 3400, cd: .12, det: 7, q: 2, amb: 1 }); TIM[2][1] = (t, f) => { osc(t, f * 4, 'sine', .35, .06, { amb: 1 }); osc(t, f, 'triangle', 1.8, .26, { amb: 1, eco: 1 }); return osc(t, f * 2, 'sine', 1.3, .12, { amb: 1 }); }; TIM[3][1] = (t, f) => osc(t, f, 'square', 1.1, .12, { a: .01, c0: 3000, det: 5, amb: 1, eco: 1 });
  const nota = k => { som(); const [preta, i] = k, m = 36 + 12 * (i / 7 | 0) + [0, 2, 4, 5, 7, 9, 11][i % 7] + preta; TIM[timbre][1](A.currentTime, hz(m)); acende(k.slice(2), 'tecla', 320); };
  const dentro = (p, [x, y]) => { let s = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) s = !s; return s; };
  const tecla = e => { const r = camada.getBoundingClientRect(), q = [(e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100]; return M.teclas.filter(k => k[0]).find(k => dentro(k.slice(2), q)) || M.teclas.find(k => !k[0] && dentro(k.slice(2), q)); };

  /* ---------- videogame: a TV vira fliperama ---------- */
  let jogo = null;
  const joga = () => { if (jogo) return jogo.fim(); som(); cala(); if (crt.classList.contains('off')) $('#tvPw').click(); if (!$('#tvAll').disabled) $('#tvAll').click(); const c = mk('canvas', 'jogo'); c.tabIndex = 0; c.setAttribute('role', 'application'); c.setAttribute('aria-label', 'Jogo de rebater a bola. Mova com o mouse, o dedo ou as setas. Esc sai'); c.width = 400; c.height = Math.round(400 * crt.clientHeight / crt.clientWidth); const x = c.getContext('2d'), W = 400, H = c.height, COR = ['#ff2f5a', '#ff7a28', '#ffc83a', '#25c4b8', '#8a4cff'], bip = (f, d = .06) => osc(A.currentTime, f, 'square', d, .09); let px = 200, b, vx, vy, t0, pts = 0, vidas = 3, est2 = 'pronto', raf, dir = 0;
    const muro = () => { t0 = []; for (let r = 0; r < 5; r++) for (let i = 0; i < 8; i++) t0.push({ x: 14 + i * 47, y: 40 + r * 15, r }); }, saque = () => { b = [px, H - 40]; vx = (Math.random() < .5 ? -1 : 1) * 120; vy = -210; est2 = 'pronto'; }; muro(); saque();
    let ant = 0; const quadro = t => { const d = Math.min(.03, (t - ant) / 1000 || 0); ant = t; if (dir) px += dir * 330 * d; px = Math.max(38, Math.min(W - 38, px)); if (est2 === 'pronto') b = [px, H - 40]; else if (est2 === 'joga') { b[0] += vx * d; b[1] += vy * d; if (b[0] < 6 || b[0] > W - 6) { vx = Math.abs(vx) * (b[0] < 6 ? 1 : -1); bip(300); } if (b[1] < 30) { vy = Math.abs(vy); bip(300); } if (vy > 0 && b[1] > H - 34 && b[1] < H - 18 && Math.abs(b[0] - px) < 40) { vy = -Math.min(360, Math.abs(vy) * 1.03); vx = (b[0] - px) * 7; bip(420); }
        const k = t0.findIndex(q => b[0] > q.x - 3 && b[0] < q.x + 47 && b[1] > q.y - 3 && b[1] < q.y + 15); if (k >= 0) { pts += (5 - t0[k].r) * 10; bip(900 - t0[k].r * 90); t0.splice(k, 1); vy = -vy; if (!t0.length) { muro(); vy *= 1.1; } } if (b[1] > H) { bip(110, .3); if (--vidas) saque(); else est2 = 'fim'; } }
      x.fillStyle = '#0a0414'; x.fillRect(0, 0, W, H); x.strokeStyle = '#ff2f8a33'; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(0, H * .6 + i * i * 3); x.lineTo(W, H * .6 + i * i * 3); x.stroke(); } t0.forEach(q => { x.fillStyle = COR[q.r]; x.fillRect(q.x, q.y, 44, 12); }); x.fillStyle = '#fff1e8'; x.fillRect(px - 34, H - 26, 68, 8); x.fillRect(b[0] - 4, b[1] - 4, 8, 8); x.font = '700 18px Antonio,sans-serif'; x.textAlign = 'left'; x.fillText(String(pts).padStart(4, '0'), 14, 25); x.textAlign = 'right'; x.fillText('Vidas ' + vidas, W - 14, 25); if (est2 !== 'joga') { x.textAlign = 'center'; x.font = '700 30px Antonio,sans-serif'; x.fillText(est2 === 'fim' ? 'Fim de jogo' : 'Clique para lançar', W / 2, H * .62); } raf = requestAnimationFrame(quadro); };
    const lanca = () => { if (est2 === 'fim') { pts = 0; vidas = 3; muro(); saque(); } else if (est2 === 'pronto') { est2 = 'joga'; bip(600); } }, mira = e => { const r = c.getBoundingClientRect(); px = (e.clientX - r.left) / r.width * W; }, fim = () => { cancelAnimationFrame(raf); c.remove(); jogo = null; removeEventListener('keydown', tc); removeEventListener('keyup', solt); $('#tvPan').removeEventListener('click', fim); quem = 'jogo'; };
    const tc = e => { if (e.key === 'Escape') fim(); else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { dir = e.key === 'ArrowLeft' ? -1 : 1; e.preventDefault(); } else if (e.target === c && (e.key === ' ' || e.key === 'Enter')) { lanca(); e.preventDefault(); } }, solt = e => { if (e.key.startsWith('Arrow')) dir = 0; };
    c.onpointermove = mira; c.onpointerdown = e => { mira(e); lanca(); }; crt.append(c); c.focus({ preventScroll: true }); addEventListener('keydown', tc); addEventListener('keyup', solt); $('#tvPan').addEventListener('click', fim); jogo = { fim }; [523, 659, 784, 1047].forEach((f, i) => osc(A.currentTime + i * .07, f, 'square', .1, .08)); raf = requestAnimationFrame(quadro); if (c.getBoundingClientRect().top < 0) crt.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); };

  /* ---------- pôster ampliado ---------- */
  const cartaz = mk('dialog', 'cartaz', '<img alt="Os cinco integrantes da Sonnora com visual dos anos 80">'); cartaz.setAttribute('aria-label', 'Pôster da banda'); document.body.append(cartaz); cartaz.onclick = () => cartaz.close();

  /* ---------- o que cada objeto faz ---------- */
  let dataT = 0, girando = false;
  const FAZ = {
    tapete: ['Tapete', 'Abrir a pista', () => { som(); const t = A.currentTime; for (let i = 0; i < 8; i++) (i % 2 ? caixa : bumbo)(t + i * .25); if (calm) return; const p = mk('div', 'pista'); for (let i = 0; i < 26; i++) { const s = mk('i'); s.style.cssText = `left:${Math.random() * 100}%;top:${Math.random() * 100}%;--c:hsl(${[340, 280, 190, 40][i % 4]} 95% 62%);--d:${-Math.random() * 6}s`; p.append(s); } camada.querySelector('.pista')?.remove(); camada.append(p); setTimeout(() => p.remove(), 7000); }],
    abajur: ['Abajur', 'Acender ou apagar', () => { som(); luzes.l = !luzes.l; chi(A.currentTime, .03, .4, 2500); cenario(); }],
    neon: ['Neon', 'Ligar ou desligar', () => { som(); luzes.n = !luzes.n; const t = A.currentTime; if (luzes.n) [0, .12, .26].forEach(d => osc(t + d, 120, 'sawtooth', .09, .1, { c0: 2200 })); else chi(t, .05, .3, 1800); cenario(luzes.n); }],
    vinis: ['Discos', 'Tirar um da estante', () => { som(); const t = A.currentTime, g = 'bandpass'; [0, .13, .24, .4].forEach((d, i) => chi(t + d, .12, .5, i % 2 ? 2600 : 700, { ft: g, f1: i % 2 ? 600 : 2800, q: 3 })); camada.querySelector('.lp')?.remove(); const b = areas[quem].cx, a = mk('button', 'lp', '<i></i><span>Ouvir o disco da Sonnora</span>'); a.type = 'button'; a.style.left = (b[0] + b[2]) / 2 + '%'; a.style.top = b[1] + '%'; a.onclick = () => { a.remove(); $('.ouvir-faixa').click(); }; camada.append(a); setTimeout(() => a.classList.add('vai'), 7000); setTimeout(() => a.remove(), 7500); }],
    video: ['Videocassete', 'Ver a data', () => { som(); osc(A.currentTime, 1900, 'square', .07, .05); dataT = Date.now() + 4000; tic(); }],
    fitas: ['Fitas VHS', 'Trocar o canal da TV', () => { som(); const t = A.currentTime; osc(t, 90, 'triangle', .09, .8, { f1: 50 }); chi(t + .05, .3, .14, 1400, { ft: 'bandpass', f1: 300 }); jogo?.fim(); treme(); setTimeout(() => $('#tvNext').click(), 260); }],
    receiver: ['Rádio', 'Ligar ou desligar', () => ciclo()],
    guitarra: ['Guitarra', 'Tocar', () => { frase('guitarra', amp); vibra('guitarra', 6, .16); }],
    baixo: ['Baixo', 'Tocar um groove', () => { frase('baixo'); vibra('baixo', 4, .26); }],
    amp: ['Amplificador', 'Ligar a distorção', () => { som(); amp = !amp; const t = A.currentTime; osc(t, 100, 'sawtooth', amp ? .5 : .12, .05, { c0: 900 }); chi(t, .03, .3, 1800); treme(quem, .5); }],
    caixaE: ['Caixa de som', 'Bater o bumbo', () => { som(); bumbo(A.currentTime); pulsa(0); }],
    caixaD: ['Caixa de som', 'Bater a caixa', () => { som(); caixa(A.currentTime); pulsa(1); }],
    cubo: ['Cubo mágico', 'Girar', () => { if (girando) return; girando = true; som(); for (let i = 0; i < 6; i++) chi(A.currentTime + i * .15, .035, .35, 2400, { ft: 'bandpass' }); const b = areas.cubo.cx, c = mk('div', 'cubo', '<div>' + '<span></span>'.repeat(6) + '</div>'), cs = ['#d61f2c', '#f2c21a', '#1d5fd0', '#1f9d4d', '#f07a1a', '#f2efe8']; c.style.cssText = `left:${(b[0] + b[2]) / 2}%;top:${(b[1] + b[3]) / 2}%;--l:${(b[2] - b[0]) / 100 * camada.clientWidth * .8}px`; const f = [...c.querySelectorAll('span')], pinta = k => f.forEach((e, i) => e.style.background = cs.length && Array.from({ length: 9 }, (_, q) => `linear-gradient(${k ? cs[i] : cs[Math.random() * 6 | 0]} 0 0) ${q % 3 * 50}% ${(q / 3 | 0) * 50}%/29% 29% no-repeat`).join() + ',#0a0a0a'); pinta(0); camada.append(c); const m = setInterval(() => pinta(0), 170); setTimeout(() => { clearInterval(m); pinta(1); [784, 988, 1175].forEach((h, i) => osc(A.currentTime + i * .08, h, 'triangle', .3, .16, { amb: 1 })); }, 1050); setTimeout(() => { c.remove(); girando = false; }, 2300); }],
    poster: ['Pôster da banda', 'Ver de perto', () => { som(); chi(A.currentTime, .06, .4, 3000); chi(A.currentTime + .09, .05, .25, 1800); const i = cartaz.firstChild; if (!i.src) i.src = 'assets/poster-banda.webp'; cartaz.showModal(); }],
    fliper: ['Fliperama', 'Jogar na TV', () => joga()], jogo: ['Videogame', 'Jogar na TV', () => joga()],
    lata: ['Refrigerante', 'Abrir', () => { som(); const t = A.currentTime; chi(t, .04, .7, 1200); chi(t + .05, .9, .26, 5200, { a: .02 }); treme(quem, 3); solta('<b class="bolha"></b>', 9); }],
    teclado: ['Teclado', 'Tocar as teclas', (e) => { if (e?.detail) return; som(); [0, 4, 7, 11].forEach((k, i) => setTimeout(() => nota(M.teclas.find(q => !q[0] && q[1] === 14 + [0, 2, 4, 6][i])), i * 110)); }] };
  const ORDEM = ['tapete', 'abajur', 'baixo', 'guitarra', 'vinis', 'video', 'fitas', 'receiver', 'caixaE', 'caixaD', 'cubo', 'poster', 'neon', 'fliper', 'amp', 'jogo', 'lata', 'teclado'];

  /* ---------- hora real no videocassete ---------- */
  const SEG = ['1110111', '0010010', '1011101', '1011011', '0111010', '1101011', '1101111', '1010010', '1111111', '1111011'], FORMA = ['M12 6H48L42 14H18Z', 'M8 10L16 18V44L10 50L6 44V14Z', 'M52 10L44 18V44L50 50L54 44V14Z', 'M14 51L20 46H40L46 51L40 56H20Z', 'M10 52L16 58V84L8 92L6 88V58Z', 'M50 52L44 58V84L52 92L54 88V58Z', 'M18 88H42L48 96H12Z'];
  const tic = () => { if (!hora) return; const d = new Date(), dt = Date.now() < dataT, a = String(dt ? d.getDate() : d.getHours()).padStart(2, '0') + String(dt ? d.getMonth() + 1 : d.getMinutes()).padStart(2, '0'), k = a + (dt ? 'd' : d.getSeconds() % 2); if (hora.dataset.k === k) return; hora.dataset.k = k; hora.dataset.hora = a;
    hora.innerHTML = `<svg viewBox="-6 0 300 102" aria-hidden="true"><g transform="skewX(-7) translate(8)">${[...a].map((n, i) => `<g transform="translate(${i * 64 + (i > 1 ? 26 : 0)})">${FORMA.map((f, j) => `<path d="${f}" class="${SEG[n][j] === '1' ? 'on' : ''}"/>`).join('')}</g>`).join('')}${dt ? '<path class="on" d="M136 84L148 18H154L142 84Z"/>' : `<path class="${d.getSeconds() % 2 ? '' : 'on'}" d="M136 28h10v12h-10zM136 62h10v12h-10z"/>`}</g></svg>`; };
  setInterval(tic, 250);

  /* ---------- cones das caixas ---------- */
  let cones = []; const pulsa = i => cones.filter(c => c.lado === i).forEach(c => c.e.animate([{ transform: 'translate(-50%,-50%) scale(1.22)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 0 }], { duration: 320, easing: 'ease-out' }));
  let bate = 0; const dados = new Uint8Array(128), cenaSom = () => { cancelAnimationFrame(bate); camada.classList.toggle('tocando', est >= 0); cones.forEach(c => c.e.style.cssText = c.css); if (est < 0) return; let ult = 0; const f = t => { an.getByteFrequencyData(dados); const n = Math.max(0, (dados[0] + dados[1] + dados[2]) / 765 - .35) * 1.5; if (!calm) cones.forEach(c => { c.e.style.opacity = Math.min(1, n * 1.4); c.e.style.transform = `translate(-50%,-50%) scale(${1 + n * .13})`; }); if (t - ult > 900) { ult = t; solta('♪', 1, 'receiver'); } bate = requestAnimationFrame(f); }; bate = requestAnimationFrame(f); };

  /* ---------- montagem por tamanho de tela ---------- */
  const monta = () => { const k = matchMedia('(max-width:760px)').matches ? 'm' : matchMedia('(max-width:1000px)').matches ? 't' : 'd'; if (k !== lay) { lay = k; M = window.SONNORA_SALA[k]; const foco = camada.contains(document.activeElement); camada.replaceChildren(luz); luz.replaceChildren(); luz.setAttribute('viewBox', `0 0 ${100 * M.razao} 100`); areas = {}; if (amp) amp = false; if (foco) document.activeElement?.blur();
      for (const n of ORDEM) { const p = M.areas[n]; if (!p) continue; const b = caixaDe(p), w = b[2] - b[0], h = b[3] - b[1], e = mk('button', 'objeto'), [nome, acao, faz] = FAZ[n]; e.type = 'button'; e.dataset.o = n; e.setAttribute('aria-label', `${nome}: ${acao.toLowerCase()}`); e.style.cssText = `left:${b[0]}%;top:${b[1]}%;width:${w}%;height:${h}%;clip-path:polygon(${p.map(([x, y]) => `${((x - b[0]) / w * 100).toFixed(1)}% ${((y - b[1]) / h * 100).toFixed(1)}%`)})`; areas[n] = { p, cx: b, b: e }; let br;
        /* contorno só para quem navega pelo teclado do computador */
        e.onfocus = () => { if (e.matches(':focus-visible')) { br = sv('polygon', { points: pol(p), class: 'foco' }); luz.append(br); } }; e.onblur = () => br?.remove();
        e.onclick = v => { quem = n; faz(v); };
        if (n === 'teclado') { let ult; e.style.touchAction = 'pan-y'; e.onpointerdown = v => { quem = n; som(); const t = tecla(v); if (t) { nota(ult = t); e.setPointerCapture(v.pointerId); } else { timbre = (timbre + 1) % TIM.length; osc(A.currentTime, 1200, 'square', .03, .05); } }; e.onpointermove = v => { if (!e.hasPointerCapture(v.pointerId)) return; const t = tecla(v); if (t && t !== ult) nota(ult = t); }; }
        camada.append(e); }
      hora = mk('div', 'hora'); hora.style.cssText = `left:${M.hora[0][0]}%;top:${M.hora[0][1]}%;width:${M.hora[1][0] - M.hora[0][0]}%;height:${M.hora[1][1] - M.hora[0][1]}%`; camada.append(hora); tic();
      cones = M.cones.flatMap((l, lado) => l.map(([c, r]) => { const e = mk('i', 'cone'); e.style.cssText = `left:${c[0]}%;top:${c[1]}%;width:${r * 2}%`; camada.append(e); return { e, lado, css: e.style.cssText }; })); if (est >= 0) cenaSom(); }
    const s = sec.getBoundingClientRect(), r = camada.getBoundingClientRect(); for (const a of Object.values(areas)) { const e = Math.max(s.left, r.left + a.cx[0] / 100 * r.width), d = Math.min(s.right, r.left + a.cx[2] / 100 * r.width); a.b.hidden = d - e < Math.min(34, (a.cx[2] - a.cx[0]) / 100 * r.width * .6); } };
  new ResizeObserver(monta).observe(sec); monta();
  new IntersectionObserver(e => { if (!e.at(-1).isIntersecting) { cala(); jogo?.fim(); } }, { threshold: .05 }).observe(sec);
  document.addEventListener('play', e => { if (!e.target.muted) cala(); }, true); $('#play').addEventListener('click', e => { if (e.isTrusted) cala(); }); addEventListener('disco:play', cala);
}
