/* Guitarra e baixo por modelo físico: a corda vibra num laço, a palheta e o captador têm posição, e o sinal passa por amplificador e caixa */
window.Cordas = A => {
  const sr = A.sampleRate, hz = m => 440 * 2 ** ((m - 69) / 12), feitas = {}, B = b => Object.assign(A.createBiquadFilter(), { type: b[0] }), filtro = (...b) => { const f = B(b); f.frequency.value = b[1]; if (b[2] != null) f.Q.value = b[2]; if (b[3] != null) f.gain.value = b[3]; return f; }, ganho = v => { const g = A.createGain(); g.gain.value = v; return g; }, liga = (...n) => { n.reduce((a, b) => (a.connect(b), b)); return n[0]; };
  const forma = f => { const w = A.createWaveShaper(), c = new Float32Array(2049); for (let i = 0; i < 2049; i++) c[i] = f(i / 1024 - 1); w.curve = c; w.oversample = '4x'; return w; };

  /* uma polarização da corda; t60 no grave e t60a perto dos 3 kHz definem como o brilho morre antes do corpo da nota */
  const laco = (f, n, { toque, dureza, t60, t60a }, x, v) => {
    const g = 10 ** (-3 / (f * t60)), G = Math.min(.9999, 10 ** (-3 / (f * t60a)) / g), w = 2 * Math.PI * Math.min(3000, sr * .3) / sr, s = (1 - Math.sqrt(1 - 4 * Math.min(.249, (1 - G * G) / (2 * (1 - Math.cos(w)))))) / 2;
    const T = sr / f - s, N = Math.floor(T - .3), fr = T - N, ap = (1 - fr) / (1 + fr), l = new Float32Array(N), d = Math.max(2, Math.round(N * toque)); let m = 0;
    for (let i = 0; i < N; i++) l[i] = i < d ? 1 - toque : -toque; for (let k = 0; k < 2; k++) { let p = l[N - 1]; for (let i = 0; i < N * 2; i++) { p += (l[i % N] - p) * dureza; if (i >= N) l[i % N] = p; } }
    for (const a of l) m += a / N; for (let i = 0; i < N; i++) l[i] += -m + (Math.random() - .5) * .05 * dureza;
    let i = 0, x1 = 0, a1 = 0, y1 = 0; for (let k = 0; k < n; k++) { const o = l[i]; x[k] += o * v; const q = g * ((1 - s) * o + s * x1); x1 = o; const y = ap * q + a1 - ap * y1; a1 = q; y1 = y; l[i] = y; if (++i === N) i = 0; } };

  const nota = (m, tipo, forte) => { const k = [m, tipo, forte].join(); if (feitas[k]) return feitas[k]; const f = hz(m), bx = tipo === 'baixo', n = Math.round(sr * (bx ? 2.2 : 3.2)), x = new Float32Array(n), b = A.createBuffer(1, n, sr), y = b.getChannelData(0);
    const c = bx ? { toque: .19, dureza: forte ? .30 : .2, t60: 5.5 - (m - 28) * .07, t60a: .42 } : { toque: .13, dureza: forte ? .62 : .44, t60: 6 - (m - 40) * .07, t60a: 1.1 - (m - 40) * .012 };
    laco(f, n, c, x, .74); laco(f * 1.0005, n, { ...c, t60: c.t60 * .45, t60a: c.t60a * .7 }, x, .3);
    /* captador: a corda é ouvida num ponto só, o que apaga alguns harmônicos */
    const P = Math.max(1, Math.round(sr / f * (bx ? .24 : .17))); let pk = 0; for (let i = 0; i < n; i++) { const q = x[i] - (i < P ? 0 : x[i - P] * .92); y[i] = q + .1 * q * q; }
    /* contato do dedo ou da palheta */
    let r = 0, q = 0; const E = Math.round(sr * (bx ? .012 : .006)); for (let i = 0; i < E; i++) { q += (Math.random() * 2 - 1 - q) * (bx ? .12 : .4); r += (q - r) * .05; y[i] += (q - r) * (bx ? .5 : .28) * (1 - i / E) ** 2 * (forte ? 1 : .6); }
    for (let i = 0; i < 24; i++) y[i] *= i / 24; for (let i = 0; i < 2400; i++) y[n - 1 - i] *= i / 2400; for (const a of y) pk = Math.max(pk, Math.abs(a)); for (let i = 0; i < n; i++) y[i] *= .8 / pk; return feitas[k] = b; };

  /* ---- amplificadores ---- */
  const sai = ganho(1), sala = ganho(1);
  const comp = (th, ra, at, re) => { const c = A.createDynamicsCompressor(); c.threshold.value = th; c.ratio.value = ra; c.attack.value = at; c.release.value = re; c.knee.value = 12; return c; };
  /* limpo dos anos 80: compressor, chorus estéreo e um eco curto */
  const limpo = ganho(.55), seco = ganho(.72), fim = comp(-22, 3.5, .006, .16);
  liga(limpo, filtro('highpass', 95), filtro('peaking', 480, .8, -4), filtro('peaking', 2700, .9, 5), forma(v => Math.tanh(v * 1.5) / 1.35), filtro('lowpass', 5200, .8), filtro('highshelf', 6500, 0, -9), fim, seco, sai);
  for (const [d, r, p, a] of [[.011, .62, -.85, .0021], [.0155, .81, .85, .0025]]) { const dl = A.createDelay(.1), o = A.createOscillator(), og = ganho(a), pn = A.createStereoPanner(); dl.delayTime.value = d; pn.pan.value = p; o.frequency.value = r; liga(o, og, dl.delayTime); o.start(); liga(fim, dl, ganho(.5), pn, sai); }
  { const dl = A.createDelay(1), fb = ganho(.26), e = ganho(.17); dl.delayTime.value = .33; liga(fim, dl, filtro('lowpass', 2600, .5), e, sai); liga(dl, fb, dl); fim.connect(sala); }
  /* distorção em dois estágios e caixa de quatro falantes */
  const sujo = ganho(1.5), f2 = ganho(.23);
  liga(sujo, filtro('highpass', 150), filtro('peaking', 850, .7, 6), ganho(4.5), forma(v => Math.tanh(v * 3 + .25) - .245), filtro('highpass', 70), filtro('lowpass', 6000, .5), ganho(2.4), forma(v => Math.tanh(v * 2.2)), filtro('highpass', 85, .9), filtro('peaking', 130, 1, 3), filtro('peaking', 420, .9, -5), filtro('peaking', 2500, 1, 5), filtro('lowpass', 4300, .9), filtro('lowpass', 5200, .7), f2, sai); f2.connect(sala);
  /* baixo: compressor, leve saturação de válvula e caixa de 15 polegadas */
  const grave = ganho(.95), g2 = ganho(.95); liga(grave, filtro('highpass', 34), filtro('lowshelf', 95, 0, 3), filtro('peaking', 330, .9, -3), filtro('peaking', 1100, .8, 4), comp(-24, 4, .012, .14), forma(v => Math.tanh(v * 1.9 + .08) / 1.4 - .057), filtro('lowpass', 3000, .7), filtro('lowpass', 4600, .6), g2, sai); g2.connect(ganho(.12)).connect(sala);

  /* toca: a nota nasce um fio acima do tom, como na corda puxada, e o dedo abafa no fim */
  let soando = []; const abafa = (t, q) => { soando = soando.filter(s => { if (s.q !== q) return true; s.g.gain.cancelScheduledValues(t); s.g.gain.setTargetAtTime(0, t, .018); s.s.stop(t + .15); return false; }); };
  const toca = (m, t, { v = 1, d = 3, tipo = 'guitarra', forte = v > .7, para = limpo, de = 0, vib = false, q = tipo }) => { const s = A.createBufferSource(), g = ganho(v), r = s.playbackRate; s.buffer = nota(m, tipo, forte); r.setValueAtTime(de ? 2 ** (de / 12) : 1 + .0022 * v, t); r.exponentialRampToValueAtTime(1, t + (de ? .09 : .16)); g.gain.setValueAtTime(v, t); g.gain.setTargetAtTime(0, t + d, tipo === 'baixo' ? .014 : .03); if (vib) { const o = A.createOscillator(), og = ganho(0); o.frequency.value = 5.1; og.gain.setValueAtTime(0, t + .18); og.gain.linearRampToValueAtTime(9, t + .5); o.connect(og).connect(s.detune); o.start(t); o.stop(t + d + .3); } s.connect(g).connect(para); s.start(t); s.stop(t + d + .3); soando.push({ s, g, q }); s.onended = () => { soando = soando.filter(e => e.s !== s); g.disconnect(); }; };
  /* frases próprias em menor natural: [passo, semitons a partir da tônica, duração, força, de onde escorrega] */
  const FR = { guitarra: [
    [[0, 0, 3], [3, 3, 3], [6, 7, 4, 1, -2], [10, 5, 2, .8], [12, 3, 4], [16, -2, 3], [19, 0, 3], [22, 3, 2, .8], [24, 2, 2], [26, 0, 9]],
    [[0, 7, 2], [2, 7, 2, .7], [4, 8, 4, 1, -1], [8, 7, 4], [12, 3, 4], [16, 5, 6], [22, 3, 2, .8], [24, 2, 4], [28, 0, 9]],
    [[0, -12, 6], [6, -9, 2, .8], [8, -5, 6], [14, -7, 2, .8], [16, -12, 4], [20, -2, 4], [24, -4, 4], [28, -5, 9, 1, 2]],
    [[0, 0, 4], [2, 7, 4, .7], [4, 12, 4], [6, 15, 4, .8], [8, 14, 4], [10, 12, 4, .7], [12, 7, 4], [14, 3, 4, .7], [16, -4, 4], [18, 3, 4, .7], [20, 8, 4], [22, 12, 4, .8], [24, 10, 4], [26, 7, 4, .7], [28, 2, 4], [30, -2, 3, .7], [32, 0, 9]],
    [[0, 12, 3], [3, 10, 3], [6, 7, 4], [10, 8, 2, .8], [12, 7, 6], [18, 3, 2, .8], [20, 5, 4, 1, -2], [24, 3, 3], [27, 2, 1, .7], [28, 0, 9]],
    [[0, 0, 2], [3, 0, 2, .7], [6, 3, 3], [10, 2, 2, .8], [12, -2, 5], [19, -2, 2, .7], [22, 0, 2], [24, 7, 3, 1, -2], [27, 5, 3], [30, 3, 9]]],
    baixo: [
    [[0, 0, 1.7], [2, 0, 1.6, .75], [4, 0, 1.7], [6, 3, 1.6, .8], [8, 0, 1.7], [10, 0, 1.6, .75], [12, -2, 1.7], [14, -2, 1.6, .75], [16, -4, 1.7], [18, -4, 1.6, .75], [20, -4, 1.7], [22, 0, 1.6, .8], [24, -2, 1.7], [26, -2, 1.6, .75], [28, -2, 1.7], [30, 2, 1.8, .85], [32, 0, 7]],
    [[0, 0, 2.6], [3, 0, 2, .8], [6, 12, .9], [7, 10, .9, .7], [8, 7, 2.6], [11, 3, 2, .8], [14, 5, 1.8, .85, -2], [16, 0, 2.6], [19, 0, 2, .8], [22, 12, .9], [23, 10, .9, .7], [24, 7, 1.8], [26, 5, 1.8, .85], [28, 3, 1.8], [30, 2, 1.8, .85], [32, 0, 7]],
    [[0, 12, 4], [4, 12, 1.8, .8], [6, 14, 1.8, .85], [8, 15, 5.5, 1, -1], [14, 14, 1.8, .85], [16, 12, 4], [20, 10, 4], [24, 7, 4], [28, 8, 2], [30, 7, 2, .85], [32, 0, 8]],
    [[0, 0, 5.5], [6, 0, 1.6, .75], [8, 3, 4], [12, 2, 4], [16, -4, 5.5], [22, -4, 1.6, .75], [24, -2, 5.5], [30, -2, 1.6, .8, -1], [32, 0, 8]],
    [[0, 0, 1.4], [3, 0, 1.4, .75], [4, 0, 1.6], [7, 3, .9, .8], [8, 5, 2.6], [11, 3, .9, .8], [12, 0, 3], [16, 0, 1.4], [19, 0, 1.4, .75], [20, 7, 1.6], [23, 5, .9, .8], [24, 3, 2.6], [27, 2, .9, .8], [28, -2, 3.6], [32, 0, 7]]] };
  const ult = {}, embaixo = (tom, lim) => lim + ((tom - lim) % 12 + 12) % 12;
  /* sorteia outra frase a cada clique, muda detalhes e encosta as notas fortes no acorde do momento */
  const improvisa = (q, base, t, st, ac, cada) => { abafa(t, q); let k; do k = Math.random() * FR[q].length | 0; while (k === ult[q]); ult[q] = k; const F = FR[q][k];
    F.forEach(([p, s, d, v = 1, de = 0], i) => { const fraca = v < .8; if (fraca && Math.random() < .2) return; let m = base + s; if (ac && p % 8 === 0) { const c = ac(p).map(n => n % 12); for (const e of [0, -1, 1, -2, 2]) if (c.includes((m + e + 120) % 12)) { m += e; break; } } cada(m, t + p * st + Math.random() * .005, d * st, v * (.93 + Math.random() * .1), de, i === F.length - 1); }); };
  return { sai, sala,
    guitarra(tom, t, st, suja, ac) { const para = suja ? sujo : limpo, f = suja ? .6 : .92; improvisa('guitarra', embaixo(tom, 52), t, st, ac, (m, q, d, v, de, fim) => { toca(m, q, { v: v * f, d: d * 1.15, para, de, vib: d > .45 }); if (suja && fim) toca(m - 5, q + .008, { v: .4, d, para }); if (!suja && fim && !ac) [m + 7, m + 12, m + 15].forEach((n, i) => toca(n, q + .03 + i * .03, { v: .45, d: d * 1.1, para })); }); },
    baixo(tom, t, st, _s, ac) { improvisa('baixo', embaixo(tom, 33), t, st, ac, (m, q, d, v, de) => toca(m < 28 ? m + 12 : m, q, { v: v * .85, d, tipo: 'baixo', para: grave, de })); },
    nota };
};
