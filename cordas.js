/* Synth bass e guitarra por modelo físico: a corda vibra num laço, a palheta e o captador têm posição, e o sinal passa por amplificador e caixa */
window.Cordas = (A, motor) => {
  const sr = A.sampleRate, hz = m => 440 * 2 ** ((m - 69) / 12), feitas = {}, B = b => Object.assign(A.createBiquadFilter(), { type: b[0] }), filtro = (...b) => { const f = B(b); f.frequency.value = b[1]; if (b[2] != null) f.Q.value = b[2]; if (b[3] != null) f.gain.value = b[3]; return f; }, ganho = v => { const g = A.createGain(); g.gain.value = v; return g; }, liga = (...n) => { n.reduce((a, b) => (a.connect(b), b)); return n[0]; };
  const forma = f => { const w = A.createWaveShaper(), c = new Float32Array(2049); for (let i = 0; i < 2049; i++) c[i] = f(i / 1024 - 1); w.curve = c; w.oversample = '4x'; return w; };

  /* uma polarização da corda. t60 no grave e t60a perto dos 3 kHz definem como o brilho morre antes do corpo da nota;
     rigidez: a corda de aço não dobra livre, então os harmônicos altos sobem um fio, o que dá o som metálico de verdade */
  const laco = (f, n, { toque, dureza, t60, t60a, rigidez, passes }, x, v) => {
    const g = 10 ** (-3 / (f * t60)), G = Math.min(.9999, 10 ** (-3 / (f * t60a)) / g), w = 2 * Math.PI * Math.min(3000, sr * .3) / sr, s = (1 - Math.sqrt(1 - 4 * Math.min(.249, (1 - G * G) / (2 * (1 - Math.cos(w)))))) / 2;
    const w0 = 2 * Math.PI * f / sr, r = rigidez, atraso = (a, w) => 1 + 2 * Math.atan2(-a * Math.sin(w), 1 + a * Math.cos(w)) / w, T = sr / f - Math.atan2(s * Math.sin(w0), 1 - s + s * Math.cos(w0)) / w0 - passes * atraso(r, w0), N = Math.floor(T - .3), fr = T - N, ap = (1 - fr) / (1 + fr), l = new Float32Array(N), d = Math.max(2, Math.round(N * toque)); let m = 0;
    for (let i = 0; i < N; i++) l[i] = i < d ? 1 - toque : -toque; for (let k = 0; k < 2; k++) { let p = l[N - 1]; for (let i = 0; i < N * 2; i++) { p += (l[i % N] - p) * dureza; if (i >= N) l[i % N] = p; } }
    for (const a of l) m += a / N; for (let i = 0; i < N; i++) l[i] += -m + (Math.random() - .5) * .04 * dureza;
    const px = new Float64Array(passes), py = new Float64Array(passes); let i = 0, x1 = 0, a1 = 0, y1 = 0;
    for (let k = 0; k < n; k++) { const o = l[i]; x[k] += o * v; let q = g * ((1 - s) * o + s * x1); x1 = o; for (let j = 0; j < passes; j++) { const y = r * q + px[j] - r * py[j]; px[j] = q; py[j] = y; q = y; } const y = ap * q + a1 - ap * y1; a1 = q; y1 = y; l[i] = y; if (++i === N) i = 0; } };

  /* três forças e duas versões de cada nota, para a repetição nunca soar igual */
  const nota = (m, tipo, v = 1) => { const nivel = v > .82 ? 2 : v > .6 ? 1 : 0, k = [m, tipo, nivel, Math.random() * 2 | 0].join(); if (feitas[k]) return feitas[k]; const f = hz(m), bx = tipo === 'baixo', n = Math.round(sr * (bx ? 4.6 : 5)), x = new Float32Array(n), b = A.createBuffer(1, n, sr), y = b.getChannelData(0), ac = () => .93 + Math.random() * .14;
    const c = bx ? { toque: .16 * ac(), dureza: [.42, .56, .70][nivel] * ac(), t60: 13 - (m - 28) * .16, t60a: 1.15, rigidez: -.72, passes: 4 } : { toque: .12 * ac(), dureza: [.46, .60, .76][nivel] * ac(), t60: 11 - (m - 40) * .10, t60a: 2.1 - (m - 40) * .022, rigidez: -.55, passes: 3 };
    /* a corda vibra em dois planos: um morre logo, o outro sustenta; daí a queda em duas etapas */
    laco(f, n, c, x, .66); laco(f * 1.00028, n, { ...c, t60: c.t60 * .3, t60a: c.t60a * .55 }, x, .42);
    /* captadores: a corda é ouvida em dois pontos, o que apaga e reforça harmônicos, e o ímã curva um pouco a onda */
    const P1 = Math.round(sr / f * (bx ? .27 : .25)), P2 = Math.round(sr / f * (bx ? .13 : .16)), k2 = bx ? .38 : .5; let pk = 0; for (let i = 0; i < n; i++) { const q = x[i] * (1 + k2) - (i < P1 ? 0 : x[i - P1] * .94) - (i < P2 ? 0 : x[i - P2] * .94 * k2); y[i] = q + .09 * q * q; }
    for (const a of y) pk = Math.max(pk, Math.abs(a));
    /* ataque: a madeira do braço responde, e a corda roça no dedo ou na palheta e encosta no traste */
    const F = (nivel + 1.4) / 3.4 * pk, modos = bx ? [[88, .030, .16], [173, .020, .10], [410, .009, .05], [1850, .004, .07], [2900, .003, .05]] : [[118, .022, .08], [236, .014, .06], [560, .007, .04], [2650, .003, .07], [4300, .002, .05]];
    for (const [h, q, a] of modos) { const w = 2 * Math.PI * h * ac() / sr, e = Math.exp(-1 / (q * sr)); let u = a * F; for (let i = 0, z = q * sr * 7 | 0; i < z; i++) { y[i] += Math.sin(w * i) * u; u *= e; } }
    let r = 0, q = 0; const E = Math.round(sr * (bx ? .016 : .007)); for (let i = 0; i < E; i++) { q += (Math.random() * 2 - 1 - q) * (bx ? .16 : .42); r += (q - r) * .05; y[i] += (q - r) * (bx ? .30 : .20) * F * (1 - i / E) ** 2; }
    pk = 0; for (let i = 0; i < 24; i++) y[i] *= i / 24; for (let i = 0; i < 4800; i++) y[n - 1 - i] *= i / 4800; for (const a of y) pk = Math.max(pk, Math.abs(a)); for (let i = 0; i < n; i++) y[i] *= .8 / pk; return feitas[k] = b; };

  /* ---- amplificadores ---- */
  const NIVEL = { guitarra: .92, baixo: .47 }, sai = ganho(1), sala = ganho(1);
  const comp = (th, ra, at, re) => { const c = A.createDynamicsCompressor(); c.threshold.value = th; c.ratio.value = ra; c.attack.value = at; c.release.value = re; c.knee.value = 12; return c; };
  /* caixa microfonada: da curva medida de um falante [Hz, dB] sai a resposta de fase mínima, com as irregularidades finas do cone */
  const fft = (re, im) => { const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } } for (let l = 2; l <= n; l <<= 1) { const a = -2 * Math.PI / l; for (let k = 0; k < l / 2; k++) { const c = Math.cos(a * k), s = Math.sin(a * k); for (let i = k; i < n; i += l) { const q = i + l / 2, x = re[q] * c - im[q] * s, y = re[q] * s + im[q] * c; re[q] = re[i] - x; im[q] = im[i] - y; re[i] += x; im[i] += y; } } } };
  const caixa = (curva, sem) => { const n = 4096, re = new Float64Array(n), im = new Float64Array(n), L = Math.log2; for (let i = 0; i <= n / 2; i++) { const f = Math.max(20, i * sr / n); let k = 1; while (k < curva.length - 1 && curva[k][0] < f) k++; const [f0, a] = curva[k - 1], [f1, b] = curva[k], p = Math.max(0, Math.min(1, L(f / f0) / L(f1 / f0))), o = L(f); let d = a + (b - a) * p * p * (3 - 2 * p); if (f > 180) d += 1.7 * Math.sin(o * 11 + sem) + 1.3 * Math.sin(o * 23.7 + sem * 2.1) + .9 * Math.sin(o * 47 + sem * 3.7); re[i] = re[(n - i) % n] = d * Math.LN10 / 20; }
    fft(re, im); for (let i = 0; i < n; i++) { const w = i === 0 || i === n / 2 ? 1 : i < n / 2 ? 2 : 0; re[i] *= w / n; im[i] = 0; } fft(re, im); for (let i = 0; i < n; i++) { const e = Math.exp(re[i]), q = im[i]; re[i] = e * Math.cos(q); im[i] = -e * Math.sin(q); } fft(re, im);
    const m = 2048, b = A.createBuffer(1, m, sr), x = b.getChannelData(0), c = A.createConvolver(); for (let i = 0; i < m; i++) x[i] = re[i] / n * (i > m - 400 ? (m - i) / 400 : 1); c.normalize = false; c.buffer = b; return c; };
  const DOZE = [[40, -26], [75, -7], [110, 2], [170, 2], [320, -2], [600, -2.5], [1100, 0], [2000, 3], [2900, 5], [3900, 2], [4800, -7], [6200, -22], [9000, -42], [16000, -60]], QUINZE = [[24, -16], [42, -3], [65, 2.5], [100, 3], [180, 0], [330, -3], [560, -1], [900, 2], [1500, 2], [2400, 1], [3300, -4], [4500, -16], [8000, -40], [16000, -60]];
  const valvula = (g, a) => forma(v => (Math.tanh(v * g + a) - Math.tanh(a)) / Math.tanh(g * .8 + a));

  /* guitarra: dois canais (limpo e no limiar da distorção) que se encontram no chorus estéreo de quatro vozes, no eco e na sala */
  const limpo = ganho(.50), crunch = ganho(.42), junta = ganho(NIVEL.guitarra), ch = ganho(1);
  liga(limpo, filtro('highpass', 78), filtro('peaking', 3400, 1.2, 3), valvula(1.1, .1), caixa(DOZE, 1.3), ganho(.95), junta);
  liga(crunch, filtro('highpass', 66), filtro('peaking', 760, .7, 2), filtro('lowpass', 6500, .6), ganho(1.5), valvula(2.6, .22), filtro('highpass', 60), filtro('lowpass', 7000, .6), valvula(1.7, -.12), caixa(DOZE, 4.1), filtro('lowshelf', 150, 0, 3), filtro('peaking', 420, .8, -2.5), ganho(.50), junta);
  junta.connect(ganho(.46)).connect(sai); junta.connect(ch);
  for (const [d, r, p, a] of [[.0072, .53, -.95, .00075], [.0113, .71, -.45, -.00055], [.0089, .61, .95, -.00075], [.0131, .47, .45, .00055]]) { const dl = A.createDelay(.1), o = A.createOscillator(), og = ganho(a), pn = A.createStereoPanner(); dl.delayTime.value = d; pn.pan.value = p; o.type = 'sine'; o.frequency.value = r; liga(o, og, dl.delayTime); o.start(); liga(ch, dl, filtro('highpass', 150), ganho(.52), pn, sai); }
  const ecoG = A.createDelay(1); { const dl = ecoG, fb = ganho(.28), e = ganho(.15); dl.delayTime.value = .405; liga(ch, dl, filtro('highpass', 260), filtro('lowpass', 2400, .5), e, sai); liga(dl, fb, dl); e.connect(sala); liga(ch, filtro('highpass', 170), ganho(1.1), sala); }

  /* synth bass: dois osciladores dente de serra, um quadrado e o fundamental puro, filtro de 24 dB que abre e fecha a cada nota */
  const grave = ganho(1), cola = comp(-18, 3, .008, .16), fim = ganho(NIVEL.baixo); liga(grave, valvula(1.5, .12), filtro('highpass', 28), cola, filtro('highshelf', 1200, 0, 4), fim, sai);
  for (const [d, r, p, a] of [[.0068, .55, -.85, .0006], [.0095, .67, .85, -.0006]]) { const dl = A.createDelay(.1), o = A.createOscillator(), og = ganho(a), pn = A.createStereoPanner(); dl.delayTime.value = d; pn.pan.value = p; o.frequency.value = r; liga(o, og, dl.delayTime); o.start(); liga(fim, filtro('highpass', 300), dl, ganho(.38), pn, sai); } liga(fim, filtro('highpass', 200), ganho(.14), sala);
  /* quatro baixos: dente de serra (o original), redondo e fundo, seco de sequenciador, e o metálico de modulação de frequência */
  const BX = [{ os: [['sawtooth', -5, .34], ['sawtooth', 5, .34], ['square', 0, .20], ['sine', 0, .24]], q: 5, pico: [1300, 2600], fica: [480, 380], cai: .13, sus: .72 },
    { os: [['triangle', 0, .52], ['square', 4, .12], ['sine', 0, .40]], q: 1.2, pico: [700, 900], fica: [340, 200], cai: .22, sus: .84 },
    { os: [['square', -4, .32], ['sawtooth', 6, .32], ['sine', 0, .30]], q: 9, pico: [1700, 3200], fica: [300, 160], cai: .055, sus: .5 },
    { os: [['sine', 0, .62], ['sine', 3, .20], ['sine', 0, .24]], q: .7, pico: [3200, 2600], fica: [1500, 700], cai: .16, sus: .6, fm: 1 }];
  /* com o motor novo, o baixo sai de lá; o de cima fica de reserva */
  if (motor) motor.sai.connect(cola);
  const synth = (m, t, d, v, tipo = 0) => { if (motor?.vale()) return void motor.nota('b' + tipo, Math.max(t, A.currentTime), hz(m), v * 1.15, d); const X = BX[tipo]; t = Math.max(t, A.currentTime); const f = hz(m), g = ganho(0), a = filtro('lowpass', 200, 1), b = filtro('lowpass', 200, X.q), fecha = t + d, pico = X.pico[0] + X.pico[1] * v, os = X.os.map(([tipo, c, q], i) => { const o = A.createOscillator(); o.type = tipo; o.frequency.value = f; o.detune.value = c; liga(o, ganho(q), tipo === 'sine' && !(X.fm && i < 2) ? g : a); return o; }); if (X.fm) { const mo = A.createOscillator(), mg = ganho(0); mo.frequency.value = f * 2; mg.gain.setValueAtTime(f * 5.5 * v, t); mg.gain.setTargetAtTime(f * .7, t, .07); mo.connect(mg); mg.connect(os[0].frequency); mg.connect(os[1].frequency); os.push(mo); } liga(a, b, g, grave);
    for (const x of [a, b]) { x.frequency.setValueAtTime(240, t); x.frequency.exponentialRampToValueAtTime(pico, t + .008); x.frequency.setTargetAtTime(X.fica[0] + X.fica[1] * v, t + .012, X.cai); }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.setTargetAtTime(v * X.sus, t + .01, .18); g.gain.setTargetAtTime(0, fecha, .022); const e = { q: 'baixo', g, s: { stop: x => os.forEach(o => o.stop(x)) } }; soando.push(e); for (const o of os) { o.start(t); o.stop(fecha + .25); } os[0].onended = () => { soando = soando.filter(x => x !== e); g.disconnect(); }; };

  /* toca: cada nota nasce e fica no tom, sem escorregar nem tremer; o dedo abafa no fim */
  let soando = []; const vez = {}; const abafa = (t, q) => { if (q === 'baixo') motor?.corta(t); soando = soando.filter(s => { if (s.q !== q) return true; s.g.gain.cancelScheduledValues(t); s.g.gain.setTargetAtTime(0, t, .018); s.s.stop(t + .15); return true; }); };
  const toca = (m, t, { v = 1, d = 3, tipo = 'guitarra', para = limpo, q = tipo, solto = .045, mais = 1 }) => { const s = A.createBufferSource(), g = ganho(v * mais); s.buffer = nota(m, tipo, v); t = Math.max(t, A.currentTime); g.gain.setValueAtTime(v * mais, t); g.gain.setTargetAtTime(0, t + d, solto); s.connect(g).connect(para); s.start(t); s.stop(t + d + solto * 8); soando.push({ s, g, q }); s.onended = () => { soando = soando.filter(e => e.s !== s); g.disconnect(); }; };
  /* ---- um compasso por clique, sempre no tempo e no acorde do momento ----
     guitarra: dedilhado sobre acordes com sétima e nona; [passo, cordas]. '~' = as seis cordas roladas, 'P' = power chord por baixo
     baixo: [passo, nota sobre a tônica, duração, força]; '>' = nota que leva ao próximo acorde */
  const FR = { guitarra: [
    [[0, [0]], [2, [2]], [4, [3]], [6, [4]], [8, [5]], [10, [4]], [12, [3]], [14, [2]]],
    [[0, [0, 3, 4]], [4, [2]], [6, [3]], [8, [1, 5]], [11, [4]], [14, [3]]],
    [[0, [0]], [3, [2]], [4, [3]], [6, [5]], [8, [1]], [10, [4]], [12, [5]], [14, [3]]],
    [[0, '~'], [8, [4]], [10, [5]], [12, [3]], [14, [4]]],
    [[0, [0, 5]], [2, [3]], [4, [4]], [6, [2]], [8, [1, 5]], [10, [3]], [12, [4]], [15, [2]]],
    [[0, 'P'], [4, [3]], [6, [4]], [8, [5]], [11, [4]], [14, [3]]]],
    baixo: [
    [[0, 0, 3], [3, 0, 3, .8], [6, 12, 2, .8], [8, 0, 3], [11, 0, 3, .8], [14, '>', 2, .8]],
    [[0, 0, 6], [6, 0, 2, .75], [8, 0, 4], [12, 7, 2, .8], [14, 12, 2, .8]],
    [[0, 0, 1.6], [2, 12, 1.4, .7], [4, 0, 1.6], [6, 12, 1.4, .7], [8, 0, 1.6], [10, 12, 1.4, .7], [12, 7, 1.6, .85], [14, '>', 1.6, .8]],
    [[0, 0, 10], [10, 12, 2, .8], [12, 7, 2, .8], [14, '>', 2, .8]],
    [[0, 0, 1.6], [2, 0, .9, .65], [3, 0, 1.6, .8], [6, 0, 1.6], [8, 0, 1.6], [10, 0, .9, .65], [11, 12, 2.6, .8], [14, 7, 1.6, .8]]] };
  const ult = {}, ESC = [0, 2, 4, 5, 7, 9, 11], sobe = (n, lim) => lim + ((n - lim) % 12 + 12) % 12;
  /* tônica, quinta, sétima, nona, terça e quinta de cima; no acorde de Sol, nona e sexta no lugar da sétima */
  const cordasDe = tr => { const r = sobe(tr[0], 40), ter = ((tr[1] - tr[0]) % 12 + 12) % 12, sol = tr[0] % 12 === 7 && ter === 4; return (sol ? [0, 7, 14, 16, 19, 21] : ter === 3 ? [0, 7, 10, 14, 15, 19] : [0, 7, 11, 14, 16, 19]).map(n => r + n); };
  /* zero = início do compasso 1 na linha do tempo; n0 = passo em que entra; ac(compasso) = acorde daquele compasso */
  const frase = (q, zero, n0, st, ac, op) => { const bx = q === 'baixo', n1 = op?.ate ?? n0 + 16; abafa(Math.max(A.currentTime, zero + n0 * st - .03), q); /* com uma música escolhida, as frases dela se alternam; sem isso, sorteio */ let k; if (op) k = op.k ?? 0; else do k = Math.random() * FR[q].length | 0; while (k === ult[q]); const esc = op?.tom != null ? [0, 2, 3, 5, 7, 8, 10].map(n => (n + op.tom) % 12) : ESC; ult[q] = k; const id = vez[q] = (vez[q] || 0) + 1, F = FR[q][k], fila = [];
    /* música com partitura própria: as notas vêm escritas sobre a tônica do acorde; cada corda soa até uma vizinha entrar */
    if (op?.notas) { const N = op.notas, b = n0 >> 4, r = sobe(ac(b)[0], bx ? 28 : 40); N.forEach(([p, o, d, f0, rola = .008], i) => { const n = b * 16 + p, t = zero + n * st; if (n < n0 || n >= n1) return;
        if (bx) return void fila.push(() => synth(r + o, t, Math.min(d, n1 - n) * st * .94, (p ? p % 4 ? .58 : .67 : .78), op.tipo)); o.forEach((e, j) => { const c = N.slice(i + 1).find(x => x[1].some(y => Math.abs(y - e) < 3)), f = c ? b * 16 + c[0] : n1 + 2; fila.push(() => toca(r + e, t + j * rola, { mais: 1, para: op.crunch ? crunch : limpo, v: (o.length > 2 ? .62 : p % 4 ? .68 : .82) * (f0 ?? 1) * (op.crunch ? .72 : 1) * (.93 + Math.random() * .1), d: (d ?? Math.min(f, n + 10) - n) * st, solto: d ? .07 : c ? .04 : .2 })); }); }); }
    else
    for (let b = n0 >> 4; b * 16 < n1; b++) F.forEach(([p, o, d, v = 1], i) => { const n = b * 16 + p, t = zero + n * st; if (n < n0 || n >= n1) return;
      if (bx) { const r = sobe(ac(b)[0], 28); let m = r + o; if (o === '>') { const x = sobe(ac(b + 1)[0], 28); m = x + (esc.includes((x + 2) % 12) ? 2 : 1); } fila.push(() => synth(m, t, Math.min(d, n1 - n) * st * .94, v * .9)); return; }
      const c = cordasDe(ac(b)), ult1 = (b + 1) * 16 >= n1, ate = ult1 ? n1 + 6 : (b + 1) * 16, fraco = p % 4 ? .66 : .82;
      if (o === 'P') [0, 1].concat(6).forEach((e, j) => fila.push(() => toca(e === 6 ? c[0] + 12 : c[e], t + j * .008, { v: .62, d: (ate - n) * st, para: crunch, solto: .22 })));
      else (o === '~' ? [0, 1, 2, 3, 4, 5] : o).forEach((e, j) => { const de = F.slice(i + 1).find(x => Array.isArray(x[1]) && x[1].includes(e)), f = de && b * 16 + de[0] < n1 ? b * 16 + de[0] : ate; fila.push(() => toca(c[e], t + j * (o === '~' ? .026 : .003), { v: (e < 2 ? .86 : fraco) * (.92 + Math.random() * .12), d: (f - n) * st, solto: f === ate ? .22 : .03 })); }); });
    const anda = () => { if (vez[q] !== id) return; fila.shift()?.(); if (fila.length) A.length ? anda() : setTimeout(anda, 0); }; anda(); return zero + n1 * st; };
  return { sai, sala, tempo(st) { ecoG.delayTime.setTargetAtTime(Math.min(.95, st * 4), A.currentTime, .02); }, canais: { guitarra: junta, baixo: fim }, vol(q, v, t = A.currentTime, k = .02) { ({ guitarra: junta, baixo: fim })[q].gain.setTargetAtTime(NIVEL[q] * v, t, k); }, guitarra: (...a) => frase('guitarra', ...a), baixo: (...a) => frase('baixo', ...a), para(so, t = A.currentTime) { for (const q of so ? [so] : ['guitarra', 'baixo']) { vez[q] = (vez[q] || 0) + 1; abafa(t, q); } } };
};
