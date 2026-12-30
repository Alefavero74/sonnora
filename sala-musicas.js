/* Músicas autorais da sala: 14 temas de synth pop anos 80. Cada uma tem 16 compassos: estrofe (8, com frase curta de sequenciador) e refrão (8, com melodia aberta).
   Harmonia simples, a pedido: só tríades menores do próprio tom, 1º (i), 4º (iv) e 5º (v) graus, em voltas de quatro compassos.
   Notas em passo.altura(.duração), com o passo em semicolcheias e a altura em semitons sobre o tom */
window.SalaMusicas = (() => {
  const N = { C: 48, Db: 49, D: 50, Eb: 51, E: 52, F: 53, Gb: 54, G: 55, Ab: 56, A: 57, Bb: 58, B: 59 }, GRAU = { i: 0, iv: 5, v: 7 };
  /* baixos de um compasso: passo.intervalo.duração sobre a tônica do acorde */
  const BX = { oitava: '0.0.2 2.12.1 4.0.2 6.12.1 8.0.2 10.12.1 12.0.2 14.12.1', colcheia: '0.0.2 2.0.2 4.0.2 6.0.2 8.0.2 10.0.2 12.0.2 14.0.2', galope: '0.0.2 2.0.1 3.0.1 4.0.2 6.0.1 7.0.1 8.0.2 10.0.1 11.0.1 12.12.2 14.7.1 15.0.1', corrente: '0.0.1 1.0.1 2.12.1 3.0.1 4.0.1 5.0.1 6.12.1 7.0.1 8.0.1 9.0.1 10.12.1 11.0.1 12.0.1 13.0.1 14.12.1 15.7.1',
    quebrado: '0.0.3 3.0.3 6.0.2 8.0.3 11.0.3 14.12.2', dance: '0.0.3 3.0.2 6.12.1 8.0.2 10.0.1 11.12.2 14.7.2', contra: '2.0.2 3.12.1 6.0.2 7.12.1 10.0.2 11.12.1 14.0.2 15.12.1', meio: '0.0.5 6.0.2 8.7.4 12.12.2 14.7.2', longo: '0.0.11 12.7.2 14.12.2', fundo: '0.0.7 8.0.5 14.0.2', anda: '0.0.3 4.0.2 7.12.1 8.7.3 12.0.2 14.12.2' };
  /* guitarra: n nota abafada na corda grave, s batida curta, c acorde, r acorde rolado */
  const GT = { abafa: 'n0.1 n2.1 n4.1 n6.1 n8.1 n10.1 n12.1 n14.1', contra: 's2.1 s6.1 s10.1 s14.1', funk: 's2.1 s3.1 s6.1 s10.1 s11.1 s14.1', palma: 's4.1 s12.1 s14.1', abre: 'c0.14', rola: 'r0.15', duas: 'c0.7 c8.7', quebra: 'c0.3 s3.2 s6.2 c8.6 s14.1', galopa: 'n0.1 n3.1 s4.2 n6.1 n8.1 n11.1 s12.2 n14.1', solta: 's0.2 s3.2 s6.4 s11.2 s14.1' };
  /* nome, tom, andamento, volta da estrofe, volta do refrão, ritmo da 808, peças da 808, timbre do teclado, baixo [timbre, estrofe, refrão], guitarra [estrofe, refrão],
     batidas do acorde [estrofe, refrão] ('' = sustentado), vozes [frase, melodia], arpejo, frase da estrofe (2 compassos), melodia do refrão (4 compassos) */
  const T = [
    ['RED MIDNIGHT', 'A', 112, 'i i iv iv', 'iv v i i', 0, '110000', 0, [0, 'colcheia', 'oitava'], ['abafa', 'abre'], ['', '0 6 12'], ['seq', 'solo'], '0 7 12 15 19 15 12 7',
      '0.0 3.0 6.3 8.7 11.7 14.5 16.3 19.3 22.5 24.0 28.-2', '0.8.3 3.8.3 6.7.2 8.5.7 16.10.3 19.10.3 22.8.2 24.7.7 32.12.6 38.10.2 40.7.8 48.3.4 52.5.4 56.7.7'],
    ['COLD NEON', 'E', 126, 'i i iv i', 'i v iv iv', 11, '100000', 11, [2, 'galope', 'corrente'], ['contra', 'solta'], ['', '0 3 6 10'], ['seq', 'pulso'], '0 12 7 7 15 12 7 3',
      '0.12 2.0 4.12 6.10 8.12 10.0 12.7 14.10 16.12 18.0 20.15 22.12 24.10 26.7 28.3 30.5', '0.7.2 2.7.2 4.10.4 8.7.4 12.3.4 16.2.6 22.3.2 24.7.7 32.8.4 36.7.4 40.5.7 48.0.4 52.3.4 56.5.7'],
    ['EMPTY FLOOR', 'D', 120, 'i i v v', 'iv i v i', 2, '111000', 3, [2, 'contra', 'oitava'], ['palma', 'funk'], ['0 3 6 10', '0 3 6 8 11 14'], ['sino', 'solo'], '0 0 12 0 15 12 19 12',
      '4.7 6.7 7.10 10.7 12.5 20.7 22.7 23.3 26.5 28.0', '0.12.4 4.8.4 8.12.4 12.10.4 16.7.11 28.10.4 32.14.4 36.10.4 40.14.4 44.12.4 48.12.7 56.7.7'],
    ['STREETLIGHT RAIN', 'Gb', 98, 'i iv i v', 'iv iv i v', 16, '010000', 2, [1, 'fundo', 'meio'], ['rola', 'duas'], ['', '0 10'], ['sino', 'flauta'], '0 7 15 19 19 15 7 15',
      '0.7 3.12 6.15 8.14 14.12 16.7 19.10 22.12 24.7', '0.12.6 6.8.2 8.12.7 16.15.4 20.14.4 24.12.7 32.7.6 38.10.2 40.12.7 48.14.6 54.12.2 56.10.7'],
    ['BLACK SILK', 'C', 104, 'i i i v', 'i iv v v', 3, '010000', 6, [3, 'dance', 'quebrado'], ['funk', 'solta'], ['', '2 7 10'], ['seq', 'pulso'], '0 7 15 15 19 15 15 7',
      '0.0 2.0 5.3 8.0 10.-2 13.0 16.0 18.0 21.7 24.5 26.3 29.-2', '2.7.2 4.7.2 6.8.2 8.7.6 18.12.2 20.12.2 22.10.2 24.8.6 34.10.2 36.10.2 38.12.2 40.14.6 48.10.6 54.8.2 56.7.7'],
    ['WORN TAPE', 'G', 108, 'i v iv i', 'i i iv v', 1, '110000', 1, [0, 'anda', 'colcheia'], ['galopa', 'quebra'], ['0 6 8', '0 3 6 8 14'], ['flauta', 'solo'], '12 7 3 0 7 7 3 7',
      '0.7 2.5 4.3 8.0 10.3 12.5 16.7 18.8 20.7 24.3', '0.3.3 3.5.3 6.7.6 12.3.4 16.7.3 19.8.3 22.7.6 28.3.4 32.8.3 35.10.3 38.12.6 44.8.4 48.10.3 51.12.3 54.14.9'],
    ['LAST PLATFORM', 'B', 134, 'i i iv i', 'iv v i i', 31, '110000', 7, [2, 'corrente', 'corrente'], ['abafa', 'duas'], ['', ''], ['seq', 'solo'], '0 7 0 12 0 12 12 7',
      '0.0 2.7 4.0 6.10 8.0 10.7 12.3 14.5 16.0 18.7 20.0 22.12 24.10 26.7 28.5 30.3', '0.5.2 3.5.2 6.8.4 12.12.4 16.10.2 19.10.2 22.7.4 28.2.4 32.3.6 38.2.2 40.0.7 48.0.2 51.3.2 54.7.9'],
    ['NEON DRIZZLE', 'F', 96, 'iv i iv i', 'iv v i iv', 14, '010000', 10, [1, 'longo', 'meio'], ['rola', 'abre'], ['', ''], ['sino', 'flauta'], '0 15 24 19 19 15 19 7',
      '0.15 6.14 8.12 14.7 16.12 22.10 24.8 30.7', '0.12.4 4.15.4 8.12.7 16.14.4 20.10.4 24.7.7 32.15.4 36.14.4 40.12.7 48.8.4 52.7.4 56.5.7'],
    ['VACANT HOTEL', 'E', 110, 'i i iv v', 'i iv i v', 13, '110000', 8, [0, 'quebrado', 'colcheia'], ['duas', 'quebra'], ['', '0 6 8 14'], ['flauta', 'solo'], '0 3 7 12 15 12 7 3',
      '0.0 4.3 8.7 12.3 16.8 20.7 24.3 28.2', '0.12.7 8.10.4 12.7.4 16.8.11 28.5.4 32.7.7 40.3.4 44.0.4 48.2.11 60.-2.4'],
    ['BLUE GLASS', 'A', 118, 'i v i iv', 'v iv i i', 10, '101000', 3, [3, 'dance', 'oitava'], ['funk', 'contra'], ['0 4 7 10', '0 3 6 10 14'], ['seq', 'pulso'], '24 19 15 12 19 19 15 7',
      '0.12 2.12 3.15 6.12 8.7 11.10 14.12 16.12 18.12 19.10 22.7 24.3 27.5', '0.14.3 3.14.3 6.10.2 8.7.5 14.10.2 16.12.3 19.12.3 22.8.2 24.5.5 30.7.2 32.3.3 35.7.3 38.12.8 48.15.3 51.14.3 54.12.9'],
    ['WINTER LETTER', 'Db', 92, 'i iv iv i', 'i v iv i', 14, '110000', 5, [1, 'longo', 'fundo'], ['rola', 'duas'], ['', ''], ['sino', 'solo'], '0 7 12 7 7 7 12 19',
      '0.3 4.7 8.12 12.7 16.3 20.8 24.12 28.8', '0.7.6 6.3.2 8.7.7 16.10.6 22.7.2 24.14.7 32.12.6 38.8.2 40.5.7 48.7.4 52.5.4 56.3.7'],
    ['SLEEPLESS CITY', 'D', 136, 'i i iv i', 'i i v iv', 2, '111000', 4, [2, 'galope', 'corrente'], ['abafa', 'funk'], ['', ''], ['seq', 'pulso'], '0 12 0 12 3 15 7 19',
      '0.0 3.0 4.3 6.0 8.5 11.0 12.3 14.-2 16.0 19.0 20.3 22.0 24.7 27.5 28.3 30.-2', '0.0.2 2.3.2 4.7.4 8.7.2 10.5.2 12.3.4 16.0.2 18.3.2 20.7.4 24.12.7 32.10.2 34.10.2 36.14.4 40.10.2 42.7.2 44.10.4 48.8.4 52.7.4 56.5.7'],
    ['LIGHTHOUSE', 'G', 102, 'i i v iv', 'iv iv i i', 0, '010000', 0, [0, 'fundo', 'quebrado'], ['duas', 'abre'], ['', '0 6'], ['sino', 'solo'], '0 7 7 15 15 15 7 7',
      '0.7 6.7 8.10 12.12 16.7 22.5 24.3 28.5', '0.8.4 4.12.4 8.15.7 16.12.4 20.8.4 24.5.7 32.7.4 36.12.4 40.15.7 48.14.4 52.12.4 56.7.7'],
    ['CHAMPAGNE GHOST', 'Bb', 116, 'i iv v i', 'iv i iv v', 1, '111000', 1, [3, 'quebrado', 'dance'], ['contra', 'quebra'], ['0 6 12', '0 3 6 11 14'], ['seq', 'pulso'], '0 12 7 19 15 19 12 7',
      '2.7 3.7 6.10 8.7 11.5 14.3 18.7 19.7 22.12 24.10 27.7 30.5', '0.12.3 3.12.1 4.15.4 8.12.5 14.8.2 16.7.3 19.7.1 20.12.4 24.7.7 32.8.3 35.8.1 36.12.4 40.8.5 46.7.2 48.10.4 52.14.4 56.10.7']
  ];
  const ESCALA = [0, 2, 3, 5, 7, 8, 10], mod = n => (n % 12 + 12) % 12, lim = (n, l) => l + mod(n - l), le = x => x.split(' ').map(n => n.split('.').map(Number)), batidas = x => x ? x.split(' ').map(Number) : null;
  const partitura = m => { const base = lim(m.tom, 55), frase = le(m.frase), mel = le(m.mel), out = Array.from({ length: 16 }, () => []);
    /* nota que esbarra a meio tom de uma nota do acorde vai para ela; o resto fica como foi escrito */
    const acerta = (n, c, firme) => { const r = m.ac[c][0], d = mod(n - r), T = [0, 3, 7]; if (T.includes(d) || !firme) return n; const x = T.find(t => mod(d - t) === 1 || mod(t - d) === 1); return x == null ? n : n + (mod(d - x) === 1 ? -1 : 1); };
    for (let k = 0; k < 4; k++) frase.forEach(([p, h], i) => { const c = k * 2 + (p >> 4); if (k === 3 && p > 25) return; const d = Math.min((frase[i + 1]?.[0] ?? 32) - p, m.vozes[0] === 'seq' ? 2 : 5); out[c].push([p % 16, acerta(base + h, c, true), d * .92, p % 4 ? .8 : 1]); });
    /* duas notas da escala puxam para a entrada do refrão */
    { let n = base + mel[0][1]; const v = []; while (v.length < 2) { n--; if (ESCALA.includes(mod(n - m.tom))) v.push(n); } out[7].push([12, v[1], 1.8, .9], [14, v[0], 1.8, 1]); }
    for (let k = 0; k < 2; k++) mel.forEach(([p, h, d], i) => { const c = 8 + k * 4 + (p >> 4), fim = k && i === mel.length - 1; let n = acerta(base + h, c, d > 2); if (fim) { const a = lim(m.ac[c][0], n - 6); n = a; } out[c].push([p % 16, n, d * .96, p % 4 ? .85 : 1]); }); return out; };
  /* a posição de cada acorde é a mais próxima do meio do braço, então a mão quase não sai do lugar */
  const base = m => m.ac.map((a, c) => { const r = lim(a[0], 40), v = [[0, 3, 7], [3, 7, 12], [7, 12, 15], [12, 15, 19], [15, 19, 24]].reduce((b, x) => Math.abs(r + x[1] - 61) < Math.abs(r + b[1] - 61) ? x : b);
    return m.guitarra[c >> 3].map(([tipo, p, d]) => tipo === 'n' ? [p, [0, 7], .8, p % 4 ? .7 : .9] : tipo === 's' ? [p, v.slice(1), d * .8, .8] : tipo === 'r' ? [p, [r + v[0] > 54 ? v[0] - 5 - (v[0] % 12 === 7 ? 2 : v[0] % 12 === 3 ? 3 : 0) : v[0], ...v].filter((x, i, l) => l.indexOf(x) === i && [0, 3, 7].includes((x + 24) % 12)), d, .8, .05] : [p, v, d, .85, .02]); });
  return T.map(([nome, tom, bpm, va, vb, bat, kit, tim, [bxTipo, b1, b2], gt, rit, vozes, arp, frase, mel]) => { const volta = v => { const l = v.split(' ').map(g => N[tom] + GRAU[g]).map(n => n > 59 ? n - 12 : n); return [...l, ...l]; };
    const m = { nome, tom: N[tom] % 12, st: 15 / bpm, bat, kit: [...kit].map(Number), tim, tec: [0, 3, 7], bxTipo, crunch: 0, vozes, frase, mel, rit: rit.map(batidas), arp: arp.split(' ').map(Number), ac: [...volta(va), ...volta(vb)].map(n => [n, n + 3, n + 7]), baixo: [le(BX[b1]), le(BX[b2])], guitarra: gt.map(g => GT[g].split(' ').map(x => { const [p, d] = x.slice(1).split('.'); return [x[0], +p, +d]; })) }; m.baixoV = m.baixo.map(b => [...b.filter(([p]) => p < 12).map(([p, n, d]) => [p, n, Math.min(d, 12 - p)]), [12, 12, 1.6], [14, 7, 1.6]]); m.canta = partitura(m); m.base = base(m); return m; });
})();
