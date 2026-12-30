/* Sintetizador da sala, na linha de áudio (AudioWorklet). Osciladores sem serrilhado (PolyBLEP) com uníssono e deriva, dois filtros de estado variável
   em série (24 dB) com saturação, modulação de frequência, formantes de voz, chorus de dois braços e uma placa com 8 linhas que se realimentam */
const PI2 = Math.PI * 2, K = 8, rr = (a, b) => a + (b - a) * Math.random();
const blep = (t, d) => t < d ? (t /= d, t + t - t * t - 1) : t > 1 - d ? (t = (t - 1) / d, t * t + t + t + 1) : 0;
/* seno por tabela: a modulação de frequência usa muitos por amostra */
const TS = Float32Array.from({ length: 2049 }, (_, i) => Math.sin(i / 2048 * PI2)), sn = p => { p = (p - Math.floor(p)) * 2048; const i = p | 0; return TS[i] + (TS[i + 1] - TS[i]) * (p - i); };
const sat = x => x > 3 ? 1 : x < -3 ? -1 : x * (27 + x * x) / (27 + 9 * x * x);
/* os: [onda, semitons, volume, vozes em uníssono, abertura em cents]; ondas: 0 serra, 1 pulso, 2 triângulo, 3 seno
   ft: [corte em Hz, oitavas que o envelope abre, ressonância 0-1, saturação, quanto segue o teclado]; fe e ae: ataque, queda, sustentação, soltura
   fm: [portadora, moduladora, índice, queda do brilho, volume, queda do corpo] */
const TIMBRES = {
  /* teclado: os 12 do visor */
  t0: { os: [[0, 0, .5, 3, 9], [1, 0, .34, 2, 6], [1, -12, .22, 1, 0]], pwm: .32, ft: [1144, 1.9, .12, 1.1, .5], fe: [.35, 1.4, .55, .5], ae: [.09, .8, .85, .45], coro: 1, g: 0.242 },
  t1: { os: [[0, 0, .6, 5, 16], [0, -12, .3, 2, 7], [0, 12, .10, 2, 9]], ft: [714, 3.4, .10, 1.7, .4], fe: [.018, .28, .34, .16], ae: [.004, .5, .75, .13], coro: .35, g: 0.291 },
  t2: { fm: [[1, 1, 1.35, .9, .62, 1.5], [1.002, 1, .9, .6, .3, 1.8], [1, 14, .55, .06, .20, .30], [2, 1, .4, .3, .10, .5]], ae: [.002, 2, 1, .16], coro: .55, trem: 1, g: 0.19 },
  t3: { os: [[1, 0, .5, 2, 8], [0, 0, .42, 3, 13], [2, -12, .3, 1, 0]], pwm: .25, ft: [1440, 2.2, .28, 1.5, .5], fe: [.01, .5, .4, .2], ae: [.006, .5, .8, .16], coro: .4, g: 0.267 },
  t4: { os: [[0, 0, .6, 3, 11], [1, 0, .4, 1, 0], [0, 12, .16, 2, 7]], ft: [576, 4.1, .42, 1.5, .55], fe: [.001, .11, .06, .10], ae: [.001, .26, .22, .14], coro: .3, g: 0.319 },
  t5: { os: [[0, 0, .5, 5, 20], [0, 7, .10, 2, 9], [1, -12, .24, 2, 8]], pwm: .3, ft: [520, 3.7, .45, 1.3, .35], fe: [1.7, 1.6, .45, .8], ae: [.12, .8, .9, .6], coro: .7, g: 0.235 },
  t6: { os: [[0, 0, .55, 5, 17], [1, 0, .25, 2, 9]], pwm: .2, rui: .05, ft: [3640, .8, 0, 1, .2], fe: [.3, 1, .7, .4], ae: [.14, .6, .95, .42], vib: 9, voz: 1, coro: .8, g: 0.368 },
  t7: { os: [[1, 0, .5, 2, 7], [0, 12, .3, 2, 10], [3, 24, .10, 1, 0]], pw: .24, ft: [840, 3.6, .5, 1.3, .6], fe: [.001, .07, .05, .08], ae: [.001, .17, .12, .16], coro: .45, g: 0.451 },
  t8: { os: [[3, 0, .5, 1, 0], [3, -12, .36, 1, 0], [3, 12, .30, 2, 3], [3, 19, .16, 1, 0], [3, 24, .13, 1, 0], [0, 0, .07, 2, 6]], ft: [6240, 0, 0, 1.6, .1], fe: [.01, 1, 1, .1], ae: [.003, .12, .82, .06], coro: 1, g: 0.22 },
  t9: { fm: [[1, 4, 1.5, .035, .75, .30], [1, 1, .5, .12, .35, .42], [2, 9.2, .8, .02, .12, .08]], ae: [.001, 2, 1, .12], coro: .4, g: 0.193 },
  t10: { fm: [[1, 3.5, 1.7, .32, .46, .75], [1.003, 1.41, .8, .5, .30, 1.0], [2, 7.07, .6, .10, .12, .28]], ae: [.001, 2, 1, .30], coro: .5, g: 0.232 },
  t11: { os: [[0, 0, .42, 5, 14], [0, 12, .30, 4, 12], [0, -12, .16, 2, 6]], ft: [4600, .6, 0, 1.1, .3], fe: [.2, 1, .7, .4], ae: [.11, .8, .92, .38], vib: 4, coro: 1, g: 0.276 },
  /* cama de cordas por baixo dos arpejos */
  cama: { os: [[0, 0, .45, 5, 18], [1, -12, .26, 2, 6]], pwm: .3, ft: [924, 1.4, .05, 1, .3], fe: [.9, 2, .6, .7], ae: [.35, 1, .9, .7], coro: 1, g: 0.169 },
  /* cantos: a frase da estrofe e a melodia do refrão */
  seq: { os: [[0, 0, .5, 2, 8], [1, 0, .4, 1, 0], [1, -12, .28, 1, 0]], pw: .4, ft: [768, 3.3, .46, 1.7, .5], fe: [.001, .13, .10, .09], ae: [.001, .30, .34, .08], coro: .25, g: 0.407 },
  sino: { fm: [[1, 3.5, 1.2, .22, .45, .7], [1, 1, .9, .5, .45, 1], [2, 14, .3, .04, .12, .2]], ae: [.001, 2, 1, .22], coro: .5, g: 0.44 },
  solo: { os: [[0, 0, .5, 7, 19], [1, 0, .22, 2, 6], [0, 12, .16, 3, 13]], pwm: .2, ft: [1755, 2.0, .16, 1.6, .5], fe: [.02, .5, .55, .2], ae: [.008, .5, .85, .15], vib: 13, desl: .035, coro: .35, g: 0.499 },
  pulso: { os: [[1, 0, .55, 2, 9], [1, 12, .16, 2, 8], [2, -12, .28, 1, 0]], pw: .34, pwm: .22, ft: [1650, 1.9, .24, 1.4, .5], fe: [.01, .4, .5, .18], ae: [.010, .4, .85, .14], vib: 15, desl: .03, coro: .5, g: 0.523 },
  flauta: { os: [[2, 0, .7, 2, 5], [1, 0, .16, 2, 8], [3, 12, .16, 1, 0]], rui: .05, ft: [2250, 1.3, .05, 1.2, .5], fe: [.05, .5, .6, .2], ae: [.035, .4, .9, .16], vib: 16, desl: .04, coro: .6, g: 0.497 },
  /* baixos */
  b0: { os: [[0, 0, .46, 2, 7], [1, 0, .28, 1, 0], [3, 0, .42, 1, 0]], ft: [418, 3.5, .30, 2.0, .35], fe: [.001, .15, .16, .07], ae: [.001, .5, .72, .045], mono: 1, g: 0.518 },
  b1: { os: [[2, 0, .5, 1, 0], [1, 0, .16, 1, 0], [3, 0, .5, 1, 0]], ft: [442, 1.9, .05, 1.5, .3], fe: [.002, .26, .2, .08], ae: [.003, .7, .85, .05], mono: 1, g: 0.353 },
  b2: { os: [[0, 0, .5, 1, 0], [1, 0, .34, 1, 0], [3, 0, .36, 1, 0]], pw: .3, ft: [330, 4.3, .58, 2.2, .35], fe: [.001, .075, .06, .05], ae: [.001, .22, .5, .035], mono: 1, g: 0.669 },
  b3: { os: [[3, 0, .4, 1, 0]], fm: [[1, 1, 2.6, .10, .55, .9], [1, 2, 1.6, .05, .30, .5], [1, 7, .5, .018, .12, .06]], ae: [.001, 2, 1, .045], mono: 1, g: 0.249 } };

class Voz {
  constructor(m, sr, de) { const p = this.p = TIMBRES[m.p]; this.id = m.id; this.v = m.v; this.f = m.f; this.sr = sr; this.t0 = m.t; this.fim = m.t + m.d; this.solto = false; this.a = 0; this.e = 0; this.sobe = true; this.sobeF = true; this.t = 0; this.fase = rr(0, 6); this.mp = rr(0, 1); this.gl = p.desl && de ? de / m.f : 1; this.amp = 0; this.dr = rr(-2.5, 2.5); this.rt = Math.random() * 1000;
    this.o = []; for (const [w, s, g, n = 1, ab = 0] of p.os || []) for (let i = 0; i < n; i++) { const x = n > 1 ? i / (n - 1) * 2 - 1 : 0, pan = p.mono ? 0 : x * (i % 2 ? .9 : -.9) * .9, k = g / Math.sqrt(n), an = (pan + 1) * Math.PI / 4; this.o.push({ w, r: 2 ** ((s + (x * ab + (n > 1 ? rr(-1, 1) : 0)) / 100) / 12), f: p.mono ? 0 : Math.random(), l: k * Math.cos(an) * 1.414, d: k * Math.sin(an) * 1.414, pf: Math.random() }); }
    this.m = (p.fm || []).map(([c, m, i, q, g, cq], n) => ({ c, m, i, kq: Math.exp(-K / (q * sr)), g, kc: Math.exp(-K / (cq * (this.f < 440 ? 1 : 440 / this.f) * sr)), em: 1, ec: 1, pc: 0, pm: 0, l: p.mono ? 1 : n % 2 ? .75 : 1.2, d: p.mono ? 1 : n % 2 ? 1.2 : .75 }));
    this.s = new Float64Array(8); this.fo = p.voz ? [[660, 7, 1.7], [1120, 9, 1.25], [2550, 10, .8], [3400, 10, .45]].map(([f, q, g]) => ({ g1: Math.tan(Math.PI * f / sr), k: 1 / q, g, s: new Float64Array(4) })) : null; }
  larga(t) { this.fim = Math.min(this.fim, t); }
  /* soma n amostras em L e R (seco) e no braço do chorus */
  toca(L, R, C, i0, n, agora) { const { p, sr, s } = this, dt = 1 / sr, [at, dc, su, re] = p.ae, kk = K / sr, vel = this.v, abre = .78 + .30 * Math.min(1.2, vel); let vivo = true;
    for (let b = 0; b < n; b += K) { const q = Math.min(K, n - b), t = agora + b * dt; if (!this.solto && t >= this.fim) this.solto = true; this.t += kk;
      if (this.solto) this.a += (0 - this.a) * (1 - Math.exp(-kk / re)); else if (this.sobe) { this.a += kk / Math.max(at, kk); if (this.a >= 1) { this.a = 1; this.sobe = false; } } else this.a += (su - this.a) * (1 - Math.exp(-kk / dc));
      let c1 = 0, k1 = 1.35, k2 = 1.35; const ft = p.ft;
      if (ft) { const [ea, ed, es, er] = p.fe; if (this.solto) this.e += (0 - this.e) * (1 - Math.exp(-kk / er)); else if (this.sobeF) { this.e += kk / Math.max(ea, kk); if (this.e >= 1) { this.e = 1; this.sobeF = false; } } else this.e += (es - this.e) * (1 - Math.exp(-kk / ed)); const fc = Math.max(30, Math.min(sr * .40, ft[0] * 2 ** (ft[1] * this.e * abre) * (this.f / 262) ** ft[4])); c1 = Math.tan(Math.PI * fc / sr); k2 = 1.35 * (1 - ft[2]) + .12 * ft[2]; }
      this.gl += (1 - this.gl) * (p.desl ? 1 - Math.exp(-kk / p.desl) : 1); const lf = Math.sin(this.fase + this.t * PI2 * 5.3), vb = p.vib ? p.vib * Math.min(1, Math.max(0, (this.t - .22) * 3)) * lf : 0, de = this.dr + 1.6 * Math.sin(this.rt + this.t * 1.7), fr = this.f * this.gl * 2 ** ((vb + (p.mono ? de * .4 : de)) / 1200), am = this.a * vel * p.g, da = (am - this.amp) / q, tr = p.trem ? .22 * Math.sin(this.t * PI2 * 4.6 + 1) : 0;
      const a1 = 1 / (1 + c1 * (c1 + k1)), a2 = c1 * a1, b1 = 1 / (1 + c1 * (c1 + k2)), b2 = c1 * b1, dr = ft ? ft[3] : 1, co = p.coro || 0, pw0 = p.pw || .5;
      for (const o of this.o) o.i = fr * o.r * dt; for (const o of this.m) { o.em *= o.kq; o.ec *= o.kc; o.ix = o.i * (.12 + .88 * o.em) * abre * Math.min(1, (520 / this.f) ** .45); }
      for (let j = 0; j < q; j++) { let x = 0, y = 0;
        for (const o of this.o) { const i = o.i; if (i > .45) continue; let f = o.f + i; if (f >= 1) f -= 1; o.f = f; let z; if (o.w === 0) z = 2 * f - 1 - blep(f, i); else if (o.w === 1) { const w = p.pwm ? pw0 + p.pwm * .9 * (.5 * Math.sin(this.t * 3.1 + o.pf * 6) + .0) : pw0; let h = f - w; if (h < 0) h += 1; z = (f < w ? 1 : -1) + blep(f, i) - blep(h, i) - (2 * w - 1); z *= .7; } else if (o.w === 2) z = 4 * Math.abs(f - .5) - 1; else z = sn(f); x += z * o.l; y += z * o.d; }
        if (p.rui) { const z = (Math.random() * 2 - 1) * p.rui; x += z; y += z; }
        if (ft) { x = sat(x * dr) / Math.sqrt(dr); y = sat(y * dr) / Math.sqrt(dr);
          let v3 = x - s[1], v1 = a1 * s[0] + a2 * v3, v2 = s[1] + c1 * v1; s[0] = 2 * v1 - s[0]; s[1] = 2 * v2 - s[1]; v3 = v2 - s[3]; v1 = b1 * s[2] + b2 * v3; x = s[3] + c1 * v1; s[2] = 2 * sat(v1 * .5) * 2 - s[2]; s[3] = 2 * x - s[3];
          if (p.mono) y = x; else { v3 = y - s[5]; v1 = a1 * s[4] + a2 * v3; v2 = s[5] + c1 * v1; s[4] = 2 * v1 - s[4]; s[5] = 2 * v2 - s[5]; v3 = v2 - s[7]; v1 = b1 * s[6] + b2 * v3; y = s[7] + c1 * v1; s[6] = 2 * sat(v1 * .5) * 2 - s[6]; s[7] = 2 * y - s[7]; } }
        for (const o of this.m) { o.pm += fr * o.m * dt; if (o.pm >= 1) o.pm -= o.pm | 0; o.pc += fr * o.c * dt; if (o.pc >= 1) o.pc -= o.pc | 0; const z = sn(o.pc + o.ix / PI2 * sn(o.pm)) * o.g * o.ec; x += z * o.l; y += z * o.d; }
        if (this.fo) { let u = 0, w = 0; for (const f of this.fo) { const a = 1 / (1 + f.g1 * (f.g1 + f.k)), h = f.g1 * a, S = f.s; let v3 = x - S[1], v1 = a * S[0] + h * v3, v2 = S[1] + f.g1 * v1; S[0] = 2 * v1 - S[0]; S[1] = 2 * v2 - S[1]; u += v1 * f.k * f.g; v3 = y - S[3]; v1 = a * S[2] + h * v3; v2 = S[3] + f.g1 * v1; S[2] = 2 * v1 - S[2]; S[3] = 2 * v2 - S[3]; w += v1 * f.k * f.g; } x = u + x * .06; y = w + y * .06; }
        this.amp += da; x *= this.amp * (1 + tr); y *= this.amp * (1 - tr); const k = i0 + b + j; L[k] += x; R[k] += y; C[k] += (x + y) * .5 * co; }
      if (this.solto && this.a < 2e-4 || p.fm && !p.os && this.m.every(o => o.ec < 2e-4)) { vivo = false; break; } } return vivo; }
}
class Sint extends AudioWorkletProcessor {
  constructor(o) { super(); this.fila = []; this.vozes = []; this.sr = globalThis.sampleRate; this.c = new Float32Array(4096); this.w = 0; this.lf = 0; this.C = new Float32Array(128); this.lp = [0, 0]; this.max = o?.processorOptions?.vozes || 18; this.ult = {};
    this.port.onmessage = ({ data: m }) => { if (m.corta != null) { this.fila = this.fila.filter(x => x.t < m.corta); for (const v of this.vozes) v.larga(m.corta); for (const x of this.fila) x.d = Math.min(x.d, Math.max(.01, m.corta - x.t)); } else if (m.larga != null) { const v = this.vozes.find(v => v.id === m.larga), x = this.fila.find(x => x.id === m.larga); v?.larga(m.t); if (x) x.d = Math.max(.02, m.t - x.t); } else { this.fila.push(m); this.fila.sort((a, b) => a.t - b.t); } }; }
  process(_, [[L, R]]) { const n = L.length, sr = this.sr, t0 = globalThis.currentTime, C = this.C; C.fill(0); L.fill(0); R.fill(0); if (this.vozes.length || this.fila.length) this.q = 0; else if ((this.q = (this.q || 0) + 1) > 60) return true;
    let novas = null; while (this.fila.length && this.fila[0].t < t0 + n / sr) { const m = this.fila.shift(), i = Math.max(0, Math.round((m.t - t0) * sr)), v = new Voz(m, sr, this.ult[m.p]); if (m.t < t0) v.fim += t0 - m.t; this.ult[m.p] = m.f; (novas ??= []).push([v, Math.min(i, n - 1)]); }
    this.vozes = this.vozes.filter(v => v.toca(L, R, C, 0, n, t0)); if (novas) for (const [v, i] of novas) { if (this.vozes.length >= this.max) this.vozes.shift(); if (v.toca(L, R, C, i, n - i, t0 + i / sr)) this.vozes.push(v); }
    /* chorus: dois atrasos que andam em sentidos opostos, um para cada lado */
    const c = this.c, M = 4095, le = (d) => { const p = this.w - d * sr, i = Math.floor(p), f = p - i; return c[i & M] * (1 - f) + c[(i + 1) & M] * f; }; for (let i = 0; i < n; i++) { c[this.w & M] = C[i]; this.lf += .52 / sr; if (this.lf > 1) this.lf -= 1; const q = Math.abs(this.lf * 4 - 2) - 1; this.lp[0] += (le(.0038 + .0019 * q) - this.lp[0]) * .62; this.lp[1] += (le(.0038 - .0019 * q) - this.lp[1]) * .62; L[i] += this.lp[0] * .85; R[i] += this.lp[1] * .85; this.w++; }
    return true; }
}
/* placa: difusores na entrada e 8 linhas misturadas por reflexão, com leve movimento para a cauda não soar metálica */
class Placa extends AudioWorkletProcessor {
  constructor() { super(); const sr = this.sr = globalThis.sampleRate, L = s => Math.round(s * sr); this.pre = new Float32Array(L(.022)); this.ip = 0; this.d = [[.0047, .72], [.0036, .72], [.0127, .62], [.0093, .62]].flatMap(([t, g]) => [t, t * 1.071].map(q => ({ b: new Float32Array(L(q)), i: 0, g }))); const T = [.0311, .0373, .0419, .0467, .0533, .0593, .0661, .0719]; this.l = T.map((t, i) => ({ n: L(t), b: new Float32Array(L(t) + 64), i: 0, g: 10 ** (-3 * t / 2.3), lp: 0, hp: 0, f: i / 8, v: .31 + i * .07 })); this.o = new Float32Array(8); }
  process([e], [[A, B]]) { const l = e[0], r = e[1] || l, n = A.length, o = this.o, sr = this.sr; let ha = 0; if (l) for (let k = 0; k < n; k += 4) ha += Math.abs(l[k]) + Math.abs(r[k]); if (ha > 1e-6) this.q = 0; else if ((this.q = (this.q || 0) + 1) > 1500) return true; for (let k = 0; k < n; k++) { const x0 = this.pre[this.ip], xl = l ? l[k] : 0, xr = r ? r[k] : 0; this.pre[this.ip] = (xl + xr) * .5; if (++this.ip === this.pre.length) this.ip = 0; let a = x0 + (xl - xr) * .25, b = x0 - (xl - xr) * .25;
      for (let j = 0; j < 8; j++) { const d = this.d[j], z = d.b[d.i], x = j % 2 ? b : a, y = z - d.g * x; d.b[d.i] = x + d.g * y; if (++d.i === d.b.length) d.i = 0; if (j % 2) b = y; else a = y; }
      let s = 0; for (let j = 0; j < 8; j++) { const w = this.l[j]; w.f += w.v / sr; if (w.f > 1) w.f -= 1; const m = 8 + 7 * (Math.abs(w.f * 4 - 2) - 1), N = w.b.length; let p = w.i - w.n - m; if (p < 0) p += N; const i = p | 0, f = p - i, z = w.b[i] * (1 - f) + w.b[(i + 1) % N] * f; w.lp += (z - w.lp) * .46; w.hp += (w.lp - w.hp) * .012; o[j] = (w.lp - w.hp) * w.g; s += o[j]; }
      s *= .25; for (let j = 0; j < 8; j++) { const w = this.l[j]; w.b[w.i] = o[j] - s + (j % 2 ? b : a) * .35; if (++w.i === w.b.length) w.i = 0; } A[k] = (o[0] - o[2] + o[4] - o[6] + o[1] * .4) * .62; B[k] = (o[1] - o[3] + o[5] - o[7] + o[0] * .4) * .62; } return true; }
}
registerProcessor('sonnora-sint', Sint); registerProcessor('sonnora-placa', Placa);
