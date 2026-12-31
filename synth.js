// Motor de áudio da Sonnora: sequenciador + efeitos, tudo em Web Audio
(() => {
const pct = v => Math.round(v * 100) + '%';
const RATES = [['1/4', 4], ['1/8', 2], ['1/8 T', 4 / 3], ['1/16', 1], ['1/16 T', 2 / 3], ['1/32', .5]];
const ETIMES = [['1/16', 1], ['1/8', 2], ['1/8 D', 3], ['1/4', 4], ['1/2', 8]];
const LRATES = [['2 bars', 32], ['1 bar', 16], ['1/2', 8], ['1/4', 4], ['1/8', 2], ['1/16', 1]];
const WAVES = [['Saw', 'sawtooth'], ['Square', 'square'], ['Triangle', 'triangle'], ['Sine', 'sine']];
const MODES = ['Up', 'Down', 'Up/Down', 'Random', 'Chord'];
const opt = l => i => Array.isArray(l[i]) ? l[i][0] : l[i];
const D = {
  vol: ['Volume', 0, 1, .8, 0, pct], bpm: ['Tempo', 90, 180, (window.SONNORA || {}).musica ? SONNORA.musicaBpm : 118, 1, v => v], tom: ['Pitch', -12, 12, 0, 1, v => v > 0 ? '+' + v : v], swing: ['Swing', .5, .72, .5, 0, v => Math.round(v * 100)],
  cutoff: ['Cutoff', 0, 1, .84, 0, v => { const f = hz(v); return f > 999 ? (f / 1000).toFixed(1) + ' kHz' : Math.round(f) + ' Hz'; }], res: ['Resonance', 0, 1, .12, 0, pct], lfo: ['LFO', 0, 1, 0, 0, pct], lfoRate: ['LFO Rate', 0, 5, 3, 1, opt(LRATES)],
  wave: ['Wave', 0, 3, 1, 1, opt(WAVES)], detune: ['Detune', 0, 1, .2, 0, pct], attack: ['Attack', 0, 1, 0, 0, pct], release: ['Release', 0, 1, .25, 0, pct], bright: ['Bright', 0, 1, .6, 0, pct],
  arpMode: ['Mode', 0, 4, 0, 1, opt(MODES)], arpRate: ['Rate', 0, 5, 3, 1, opt(RATES)], arpOct: ['Octaves', 1, 4, 1, 1, v => v], arpGate: ['Length', .1, 1, .35, 0, pct], arpRep: ['Repeat', 1, 4, 1, 1, v => v], chance: ['Chance', 0, 1, 1, 0, pct], jump: ['Jump', 1, 5, 1, 1, v => v],
  echo: ['Echo', 0, 1, .22, 0, pct], echoTime: ['Echo Time', 0, 4, 2, 1, opt(ETIMES)], reverb: ['Reverb', 0, 1, .3, 0, pct], chorus: ['Chorus', 0, 1, .4, 0, pct]
};
function hz(v) { return 60 * Math.pow(300, v); }
const P = {}; for (const k in D) P[k] = D[k][3]; P.ftype = 'lowpass';
/* volume de cada instrumento, de 0 a 1. Em .8, o de fábrica, o som fica como foi mixado; em 1, um pouco mais alto */
const nivel = { drums: .8, bass: .8, chords: .8, arp: .8, lead: .8 }, ganho = k => Math.pow(nivel[k] / .8, 1.7);
const LAYERS = [['drums', 'Drums'], ['bass', 'Bass'], ['chords', 'Chords'], ['arp', 'Arp'], ['lead', 'Lead']];
const on = { drums: true, bass: true, chords: true, arp: true, lead: true };
const s = t => [...t].map(c => c === 'x');
const beat = { Kick: s('x.....x.x.......'), Snare: s('....x.......x...'), Hat: s('x.x.x.xxx.x.x.x.'), Tom: s('..............x.') };
// faixa original, synth pop sombrio em Ré menor: verso e refrão com harmonias próprias
let MOOD = 'dark', TONICA = [50, 0, 3, 7]; /* acorde de casa: é nele que a música termina */
let VERSE = [[50, 0, 3, 7], [50, 0, 3, 7], [50, 0, 3, 7], [48, 0, 4, 7], [50, 0, 3, 7], [50, 0, 3, 7], [46, 0, 4, 7], [48, 0, 4, 7]];
let CHORUS = [[46, 0, 4, 7], [41, 0, 4, 7], [48, 0, 4, 7], [50, 0, 3, 7], [46, 0, 4, 7], [41, 0, 4, 7], [43, 0, 3, 7], [45, 0, 7, 12]];
let LEAD = [[[0, 74, 4], [4, 77, 2], [6, 74, 6], [12, 72, 4]], [[0, 72, 6], [6, 69, 8]], [[0, 67, 4], [4, 72, 2], [6, 76, 6], [12, 74, 4]], [[0, 74, 12]], [[0, 74, 4], [4, 77, 2], [6, 79, 2], [8, 77, 8]], [[0, 77, 4], [4, 76, 2], [6, 72, 8]], [[0, 70, 4], [4, 74, 2], [6, 79, 6], [12, 77, 4]], [[0, 76, 10], [12, 69, 4]]];
let BASS = [0, null, null, 0, null, null, 0, null, 0, null, null, 0, null, null, 12, null];
// riff: índice da nota do acorde (0 fundamental, 1 terça, 2 quinta, 3 oitava)
let RIFF = [2, null, null, 3, null, null, 1, null, 2, null, null, 0, null, null, null, null];
// seções de canção: [último compasso, o que toca]. bat: linhas da batida (0 = todas); lead 2 = dobrado
const FORM = [
  [4, { nome: 'intro', bat: ['Hat'], baixo: 1, riff: 1 }],
  [12, { nome: 'verso', bat: 0, baixo: 1, riff: 1 }],
  [20, { nome: 'refrao', bat: 0, baixo: 1, cordas: 1, toque: 1, lead: 1, ref: 1 }],
  [28, { nome: 'verso2', bat: 0, baixo: 1, riff: 1, cordas: .55 }],
  [36, { nome: 'refrao2', bat: 0, baixo: 1, cordas: 1, toque: 1, lead: 1, ref: 1 }],
  [44, { nome: 'ponte', bat: ['Hat', 'Tom'], baixo: 0, riff: 1, cordas: 1, coro: 1 }],
  [52, { nome: 'final', bat: 0, baixo: 1, cordas: 1, coro: 1, toque: 1, lead: 2, ref: 1 }]
];
/* escolha do visitante por instrumento: [linha, timbre]; 0 é o original da música */
const sel = { bass: [0, 0], chords: [0, 0], arp: [0, 0], lead: [0, 0] };
const _n = null;
// linhas: baixo em semitons por passo; cordas [passo, duração]; solo [passo, nota do acorde, duração]; arpejo são posições dos botões
const LINES = {
  bass: [null,
    { n: [0, _n, 0, _n, 0, _n, 0, _n, 0, _n, 0, _n, 0, _n, 0, _n], len: 1.1 },
    { n: [0, _n, 12, _n, 0, _n, 12, _n, 0, _n, 12, _n, 0, _n, 12, _n], len: 1.1 },
    { n: [0, 0, _n, 0, 0, _n, 0, _n, 0, 0, _n, 0, 0, _n, 12, _n], len: .8 },
    { n: [0, _n, _n, 0, _n, _n, 7, _n, _n, 12, _n, _n, 7, _n, 0, _n], len: 1.6 },
    { n: [0, _n, _n, _n, _n, _n, _n, _n, 0, _n, _n, _n, 7, _n, _n, _n], len: 3.7 }],
  chords: [null, [[0, 16]], [[0, 7], [8, 7]], [[2, 1], [6, 1], [10, 1], [14, 1]], [[0, 2], [3, 2], [6, 3], [10, 1], [12, 3]], [0, 2, 4, 6, 8, 10, 12, 14].map(i => [i, 1])],
  arp: [null, { arpMode: 4, arpRate: 1, arpOct: 1, arpGate: .3, arpRep: 1, jump: 1 }, { arpMode: 1, arpRate: 1, arpOct: 2, arpGate: .6, arpRep: 1, jump: 1 }, { arpMode: 2, arpRate: 3, arpOct: 2, arpGate: .4, arpRep: 1, jump: 1 }, { arpMode: 0, arpRate: 3, arpOct: 3, arpGate: .3, arpRep: 1, jump: 4 }, { arpMode: 0, arpRate: 3, arpOct: 2, arpGate: .25, arpRep: 2, jump: 1 }],
  lead: [null, [[0, 3, 11], [12, 2, 4]], [[0, 2, 3], [3, 3, 3], [6, 4, 5], [12, 3, 4]], [[0, 3, 2], [2, 3, 2], [4, 2, 2], [6, 1, 2], [8, 2, 4], [12, 0, 3]], [[0, 4, 2], [3, 3, 2], [6, 2, 2], [8, 4, 2], [11, 3, 2], [14, 2, 2]], [[0, 0, 2], [2, 1, 2], [4, 2, 2], [6, 3, 2], [8, 4, 7]]]
};
// timbres: fm = razão, brilho, queda e sustentação; o resto troca parâmetros da voz analógica
const SOUNDS = {
  bass: [['Original'], ['Rubber', { type: 'triangle', cut: 380, env: 6, q: 11, fall: .07, sus: .7, det: 0, v: .8 }], ['Slap', { fm: [1, 5, .07, .35], v: 1 }], ['Sub', { type: 'sine', cut: 900, env: 0, q: 0, sus: 1, det: 0, v: .8 }], ['Growl', { type: 'sawtooth', cut: 420, env: 5, q: 9, fall: .13, sus: .7, det: 26, v: .75 }], ['Reese', { type: 'sawtooth', cut: 620, env: .4, q: 1, fall: .3, sus: .9, det: 44, v: .8 }]],
  chords: [['Original'], ['Choir', { choir: 1, type: 'sawtooth', cut: 3200, env: 0, sus: 1, det: 14, att: .09, rel: .5, v: 2.2 }], ['Organ', { type: 'square', cut: 1500, env: 0, q: .5, sus: 1, det: 4, att: .006, rel: .08, v: 1 }], ['E-piano', { fm: [1, 2.2, .35, .3], rel: .35, v: .75 }], ['Brass', { type: 'sawtooth', cut: 700, env: 4.5, q: 1, fall: .3, sus: 1.6, det: 16, att: .035, rel: .16, v: 1 }], ['Glass', { fm: [3.5, 1.6, .3, .12], rel: .6, v: 1 }]],
  arp: [['Original'], ['Pluck', { type: 'sawtooth', cut: 700, env: 7, q: 5, fall: .035, sus: .3, det: 6, rel: .1, v: 1.1 }], ['Bell', { fm: [3.5, 2.4, .16, .1], rel: .4, v: 1 }], ['Flute', { type: 'sine', cut: 5000, env: 0, q: 0, sus: 1, det: 0, att: .012, rel: .14, v: 1.1 }], ['Chip', { type: 'square', cut: 9000, env: 0, q: 0, sus: 1, det: 0, att: .001, rel: .03, v: 1.5 }], ['Metal', { fm: [1.41, 5, .09, .15], rel: .15, v: .9 }]],
  lead: [['Original'], ['Whistle', { type: 'sine', cut: 6000, env: 0, q: 0, sus: 1, det: 0, att: .03, rel: .2, vib: 16, v: .9 }], ['Reed', { type: 'square', cut: 1700, env: .5, q: 3, fall: .2, sus: .9, det: 0, att: .02, vib: 9, v: .9 }], ['Brass', { type: 'sawtooth', cut: 800, env: 4, q: 1, fall: .28, sus: 1.6, det: 15, att: .03, v: .85 }], ['Bell', { fm: [3.5, 2, .35, .2], rel: .5, v: .9 }], ['Wide', { type: 'sawtooth', cut: 4200, env: .4, q: 1, fall: .3, sus: .9, det: 38, att: .008, rel: .25, v: .75 }]]
};
const forced = k => !!(sel[k][0] || sel[k][1]);
const songBar = b => b < 52 ? b : 4 + (b - 4) % 48;

let A, N = {}, L = {}, noise, playing = false, timer, nextT = 0, step = 0, arpPos = 0, arpI = 0, fileBuf = null, fileSrc = null, fileBpm = (window.SONNORA || {}).musicaBpm || 118, xy = null;
const queue = [];
const six = () => 60 / P.bpm / 4;
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

let booting;
function boot() { return booting || (booting = init()); }
async function init() {
  A = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
  const g = (v = 1) => { const n = A.createGain(); n.gain.value = v; return n; };
  noise = A.createBuffer(1, A.sampleRate, A.sampleRate); const nd = noise.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  N.bus = g(.95); for (const [k] of LAYERS) { L[k] = g(on[k] ? ganho(k) : 0); L[k].connect(N.bus); }
  // coro: serras passando por três ressonâncias de vogal
  N.choir = g(1); for (const [f, q, v] of [[520, 5, 1.5], [1050, 7, 1], [2600, 8, .5]]) { const b = A.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; N.choir.connect(b).connect(g(v)).connect(L.chords); }
  N.file = g(1); N.file.connect(N.bus);
  N.f1 = A.createBiquadFilter(); N.f2 = A.createBiquadFilter();
  N.lfo = A.createOscillator(); N.lfoG = g(0); N.lfo.connect(N.lfoG); N.lfoG.connect(N.f1.detune); N.lfoG.connect(N.f2.detune); N.lfo.start();
  N.fx = g(1);
  N.bus.connect(N.f1).connect(N.f2).connect(N.fx);
  N.out = g(P.vol); N.comp = A.createDynamicsCompressor(); N.comp.threshold.value = -14; N.comp.ratio.value = 8; N.comp.attack.value = .004; N.comp.release.value = .16;
  N.an = A.createAnalyser(); N.an.fftSize = 2048; N.an.smoothingTimeConstant = .72;
  N.fx.connect(N.out);
  N.chD = A.createDelay(.05); N.chD.delayTime.value = .016; N.chL = A.createOscillator(); N.chL.frequency.value = .7; const cg = g(.004); N.chL.connect(cg).connect(N.chD.delayTime); N.chL.start(); N.chG = g(0); N.fx.connect(N.chD).connect(N.chG).connect(N.out);
  N.eS = g(0); N.eD = A.createDelay(4); N.eF = g(.35); const el = A.createBiquadFilter(); el.frequency.value = 3800; const eh = A.createBiquadFilter(); eh.type = 'highpass'; eh.frequency.value = 220;
  N.fx.connect(N.eS).connect(N.eD).connect(el).connect(eh); eh.connect(N.eF).connect(N.eD); eh.connect(N.out);
  N.rv = A.createConvolver(); const ir = A.createBuffer(2, A.sampleRate * 2.4, A.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2.8); } N.rv.buffer = ir;
  N.rS = g(0); N.fx.connect(N.rS).connect(N.rv).connect(N.out); eh.connect(N.rS);
  // limitador final: curva suave que nunca passa de 0,95
  N.lim = A.createWaveShaper(); const lc = new Float32Array(4097); for (let i = 0; i < 4097; i++) { const x = (i / 2048 - 1) * 4, a = Math.abs(x); lc[i] = Math.sign(x) * (a < .6 ? a : .6 + .35 * Math.tanh((a - .6) / .35)); } N.lim.curve = lc;
  N.out.connect(N.comp).connect(g(.25)).connect(N.lim).connect(N.fade = g(1)).connect(N.an).connect(A.destination);
  for (const k of [...Object.keys(D), 'ftype']) apply(k, true);
  const c = window.SONNORA || {};
  if (c.musica) try { fileBuf = await A.decodeAudioData(await (await fetch(c.musica)).arrayBuffer()); } catch (e) { S.onstatus('Could not open ' + c.musica + '. Playing the built-in track.'); }
}
const set = (p, v, t = .02) => p.setTargetAtTime(v, A.currentTime, t);

// valor em uso agora: o do botão ou, durante o arraste na tela, o do cursor
const val = k => !xy ? P[k] : k === 'cutoff' ? xy.x : k === 'res' ? Math.min(1, .15 + xy.y * .7) : k === 'echo' ? Math.max(P.echo, xy.y * .8) : P[k];
function filt() {
  const c = val('cutoff'), r = val('res'), f = Math.min(hz(c), A.sampleRate * .45);
  for (const n of [N.f1, N.f2]) { n.type = xy ? (P.ftype === 'lowpass' ? 'lowpass' : P.ftype) : P.ftype; set(n.frequency, f, .015); }
  const band = P.ftype === 'bandpass'; set(N.f1.Q, band ? .7 + r * 6 : r * 17); set(N.f2.Q, band ? .5 : r * 5);
}
function apply(k) {
  if (!A) return;
  switch (k) {
    case 'vol': set(N.out.gain, P.vol * P.vol * 1.05); break;
    case 'cutoff': case 'res': case 'ftype': filt(); break;
    case 'lfo': set(N.lfoG.gain, P.lfo * 3600); break;
    case 'bpm': tempo(); case 'lfoRate': set(N.lfo.frequency, 1 / (LRATES[P.lfoRate][1] * six())); if (k !== 'bpm') break;
    case 'echoTime': set(N.eD.delayTime, Math.min(3.9, ETIMES[P.echoTime][1] * six()), .06); break;
    case 'tom': tempo(); break;
    case 'echo': echo(); break;
    case 'reverb': set(N.rS.gain, Math.pow(P.reverb, 1.5) * 5); break;
    case 'chorus': set(N.chG.gain, P.chorus * .75); break;  }
}
function echo() { const e = val('echo'); set(N.eS.gain, e * .75); set(N.eF.gain, .2 + e * .58); }
function tempo() { if (fileSrc) { fileSrc.playbackRate.value = P.bpm / fileBpm; fileSrc.detune && (fileSrc.detune.value = P.tom * 100); } }

function voice(m, t, dur, o) {
  const { out, vol = .15, type = WAVES[P.wave][1], cut = 400 + P.bright * P.bright * 9000, env = 1, det = P.detune * 22, att = .003 + P.attack * P.attack * .5, rel = .03 + P.release * P.release * 1.6, q = 2, fall = .09, sus = .6, vib = 0 } = o;
  const f = A.createBiquadFilter(), g = A.createGain(), fr = mtof(m + P.tom); f.Q.value = q;
  f.frequency.setValueAtTime(Math.min(16000, cut * (1 + env)), t); f.frequency.setTargetAtTime(Math.max(120, cut * sus), t, fall);
  const comp = type === 'sine' ? 1.7 : type === 'triangle' ? 1.6 : type === 'square' ? .75 : 1, v = vol * comp;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + att); const end = t + Math.max(dur, att + .01);
  g.gain.setValueAtTime(v, end); g.gain.setTargetAtTime(0, end, rel / 4);
  const os = (det ? [-det / 2, det / 2] : [0]).map(d => { const x = A.createOscillator(); x.type = type; x.frequency.value = fr; x.detune.value = d; x.connect(f); x.start(t); x.stop(end + rel * 1.6 + .02); return x; });
  if (vib) { const l = A.createOscillator(), lg = A.createGain(); l.frequency.value = 5.4; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(vib, t + .35); l.connect(lg); for (const x of os) lg.connect(x.detune); l.start(t); l.stop(end + rel * 1.6 + .02); }
  f.connect(g).connect(out); os[0].onended = () => g.disconnect();
}
// timbres metálicos e percutidos: uma senoide modulando outra
function fm(m, t, dur, { out, vol, fm: [ratio, idx, dec, hold], rel = .08 }) {
  const c = A.createOscillator(), k = A.createOscillator(), kg = A.createGain(), g = A.createGain(), f = mtof(m + P.tom), end = t + Math.max(dur, .03), v = vol * 1.7;
  c.frequency.value = f; k.frequency.value = f * ratio; kg.gain.setValueAtTime(f * idx, t); kg.gain.setTargetAtTime(f * idx * .12, t, dec);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.setTargetAtTime(v * hold, t + .004, dec * 2.2); g.gain.setTargetAtTime(0, end, rel / 3);
  k.connect(kg).connect(c.frequency); c.connect(g).connect(out); c.start(t); k.start(t); c.stop(end + rel * 2.5); k.stop(end + rel * 2.5); c.onended = () => g.disconnect();
}
// toca uma nota com o timbre escolhido para o instrumento
function play(k, m, t, dur, o) {
  const x = SOUNDS[k][sel[k][1]][1]; if (!x) return voice(m, t, dur, o);
  const y = { ...o, ...x, vol: o.vol * x.v, out: x.choir ? N.choir : o.out }; if (x.fm) return fm(m, t, dur, y);
  if (y.att) y.att = Math.min(y.att, dur * .5); voice(m, t, dur, y);
}
function nz(t, len, type, fq, vol, decay) { const s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = noise; f.type = type; f.frequency.value = fq; g.gain.setValueAtTime(vol, t); g.gain.setTargetAtTime(0, t + len, decay); s.connect(f).connect(g).connect(L.drums); s.start(t, Math.random() * .4); s.stop(t + len + decay * 7); }
function thump(t, a, b, sw, vol, dec) { const o = A.createOscillator(), g = A.createGain(); o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + sw); g.gain.setValueAtTime(vol, t); g.gain.setTargetAtTime(0, t + .03, dec); o.connect(g).connect(L.drums); o.start(t); o.stop(t + dec * 8); }
function crash(t) { nz(t, .01, 'highpass', 6000, .2, .45); }
// batida metálica curta, para o clima sombrio
function metal(t) { for (const [f, v] of [[523, .07], [811, .06], [1370, .05], [2130, .03]]) { const o = A.createOscillator(), g = A.createGain(); o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.setTargetAtTime(0, t, .045); o.connect(g).connect(L.drums); o.start(t); o.stop(t + .4); } }
function bell(m, t, vol) { const c = A.createOscillator(), k = A.createOscillator(), kg = A.createGain(), v = A.createGain(), f = mtof(m + P.tom); c.frequency.value = f; k.frequency.value = f * 3.5; kg.gain.setValueAtTime(f * (1 + P.bright * 4), t); kg.gain.setTargetAtTime(0, t, .25); v.gain.setValueAtTime(vol, t); v.gain.setTargetAtTime(0, t, .45); k.connect(kg).connect(c.frequency); c.connect(v).connect(L.lead); c.start(t); k.start(t); c.stop(t + 2.6); k.stop(t + 2.6); c.onended = () => v.disconnect(); }
const HIT = {
  Kick: t => { thump(t, 150, 52, .045, .95, .065); nz(t, .002, 'highpass', 3000, .16, .004); },
  Snare: (t, st, v = 1) => { nz(t, .15 * Math.min(1, v + .2), 'bandpass', 1700, .72 * v, .012); nz(t, .12, 'highpass', 4200, .2 * v, .012); thump(t, 235, 165, .05, .5 * v, .05); },
  Hat: t => nz(t, .006, 'highpass', 8800, .15, .016),
  Tom: (t, st) => thump(t, 330 - st * 8, 85, .24, .6, .11),
  Clap: t => { for (const x of [0, .011, .023]) nz(t + x, .004, 'bandpass', 1250, .6, .006); nz(t + .034, .05, 'bandpass', 1350, .55, .05); },
  Eletro: (t, f) => { thump(t, f, f * .2, .26, .62, .12); nz(t, .004, 'highpass', 2600, .22, .008); }
};
/* viradas: [passo, peça, afinação, força]. A primeira metade segura o ritmo; a segunda é a virada em si */
const L_ = (peca, passos, a, v) => passos.map(x => [x, peca, a, v]);
const VIRADAS = [
  { nome: 'Toms', b: [1, 1, .8, .8, .55, .55, .3, .3], n: [...L_('Kick', [0, 8, 12]), ...L_('Hat', [0, 2, 4, 6]), ...L_('Snare', [4]), ...[8, 9, 10, 11, 12, 13, 14, 15].map(x => [x, 'Tom', (x - 8 >> 1) * 6.7])] },
  { nome: 'Auto', b: [.25, .3, .38, .48, .6, .72, .86, 1], n: [...L_('Kick', [0]), ...L_('Hat', [0, 2, 4, 6]), ...L_('Snare', [4]), ...[8, 9, 10, 11, 12, 13, 14, 14.5, 15, 15.5].map((x, i) => [x, 'Snare', 0, .3 + i * .08])] },
  { nome: 'Claps', b: [1, 0, 1, 0, 1, 1, 1, 0], n: [...L_('Kick', [0, 8, 12]), ...L_('Hat', [0, 2, 4, 6]), ...L_('Clap', [4, 8, 10, 12, 13, 14])] },
  { nome: 'Electro', b: [1, 0, .8, .7, 0, .55, .42, .3], n: [...L_('Kick', [0, 8]), ...L_('Hat', [0, 2, 4, 6]), ...L_('Snare', [4]), [8, 'Eletro', 640], [10, 'Eletro', 500], [11, 'Eletro', 420], [13, 'Eletro', 320], [14, 'Eletro', 240], [15, 'Eletro', 175]] },
  { nome: 'Shuffle', b: [.4, 1, .55, .4, 1, .55, 1, 1], n: [...L_('Kick', [0, 3, 6, 10, 13]), ...L_('Snare', [4, 7, 9, 12, 14, 15]), ...L_('Hat', [2, 5, 8, 11])] }
];
const NA_GRADE = { Clap: 'Snare', Eletro: 'Tom' };
let pede = -1, vira = null, acaba = 0, fimT = 0; /* virada pedida, virada tocando, pedido de final */
function peca(v, st, t, d) { return VIRADAS[v].n.filter(x => Math.floor(x[0]) === st).map(([x, k, a, f]) => { HIT[k](t + (x - st) * d, a, f); return NA_GRADE[k] || k; }); }
/* final: bumbo, prato e o acorde de casa soando até sumir */
function encerra(t, d) {
  crash(t); nz(t, .02, 'highpass', 4200, .16, .9); HIT.Kick(t); HIT.Tom(t, 24); clearInterval(timer);
  const [r, ...n] = TONICA, base = r < 45 ? r + 12 : r, l = d * 24;
  play('bass', r - 12, t, l, { out: L.bass, vol: .34, type: 'sawtooth', cut: 260 + P.bright * 400, env: 1.5, q: 3, fall: .4, sus: .7, det: 8, att: .004, rel: 1.2 });
  for (const i of [...n, 12]) play('chords', base + 12 + i, t, l, { out: L.chords, vol: .085, type: 'sawtooth', cut: 1500 + P.bright * 2600, env: .8, fall: .7, sus: .7, det: 9, att: .01, rel: 1.6 });
  play('lead', base + 24, t, l, { out: L.lead, vol: .13, type: 'square', cut: 1800, env: .5, fall: .5, sus: .7, det: 7, att: .02, rel: 1.6, vib: 9 });
  const g = N.fade.gain; g.cancelScheduledValues(t); g.setValueAtTime(1, t); g.setValueAtTime(1, t + d * 14); g.linearRampToValueAtTime(0, t + d * 34);
  queue.push({ t, st: 0, k: true, hit: true, bat: ['Kick', 'Tom'], vir: -1, fim: true });
  fimT = setTimeout(() => { S.stop(); S.onfim(); }, (t - A.currentTime + d * 35) * 1000);
}

function arpNote(t, chord) {
  const o = []; for (let k = 0; k < P.arpOct; k++) for (const i of chord.slice(1)) o.push((chord[0] < 45 ? chord[0] + 12 : chord[0]) + 12 + i + 12 * k);
  const n = o.length, i = Math.floor(arpI / P.arpRep) * P.jump, dur = RATES[P.arpRate][1] * six() * P.arpGate; arpI++;
  if (Math.random() > P.chance) return;
  const u = { out: L.arp, vol: .09, env: 2, fall: .05, sus: .4 };
  if (P.arpMode === 4) return o.slice(0, 5).forEach(m => play('arp', m, t, dur, { ...u, vol: .055 }));
  let q; if (P.arpMode === 0) q = i % n; else if (P.arpMode === 1) q = n - 1 - i % n; else if (P.arpMode === 2) { const c = Math.max(1, n * 2 - 2), z = i % c; q = z < n ? z : c - z; } else q = Math.random() * n | 0;
  play('arp', o[q], t, dur, u);
}
function sched() {
  while (nextT < A.currentTime + .13) {
    const d = six(), st = step % 16, pos = songBar(step >> 4), si = FORM.findIndex(f => pos < f[0]), sec = FORM[si][1], first = si ? FORM[si - 1][0] : 0, bar = (pos - first) % 8, ch = (sec.ref ? CHORUS : VERSE)[bar], dark = MOOD === 'dark', sw = st % 2 ? (P.swing - .5) * 2 * d : 0, t = nextT + sw;
    const live = k => S.edited || !sec.bat || sec.bat.includes(k), start = st === 0 && pos === first, fill = pos === FORM[si][0] - 1 && si > 0;
    if (st === 0 && vira) { const f = vira.fim; vira = null; if (f) return encerra(t, d); crash(t); }
    if (!vira && st <= 10) { if (acaba && !fileBuf) vira = { v: 0, fim: true }; else if (pede >= 0) { vira = { v: pede }; pede = -1; } } /* perto do fim do compasso, espera o próximo */
    const tocou = vira && on.drums ? peca(vira.v, st, t, d) : [];
    queue.push({ t, st, vir: vira ? vira.v : -1, k: (vira ? tocou.includes('Kick') : !!(beat.Kick[st] && live('Kick') && on.drums)) && !fileBuf, hit: start && !!sec.ref && on.drums && !fileBuf, bat: vira ? tocou : on.drums ? Object.keys(beat).filter(k => beat[k][st] && live(k)) : [] });
    if (!vira) for (const k in beat) if (beat[k][st] && live(k)) HIT[k](t, st);
    if (start && sec.ref) crash(t);
    if (!vira && dark && st === 12 && bar % 2 && live('Snare')) metal(t);
    if (!vira && fill && (st === 10 || st === 13 || st === 14)) HIT.Tom(t, (st - 10) * 4);
    const base = ch[0] < 45 ? ch[0] + 12 : ch[0], notes = [...ch.slice(1), 12 + ch[1]].sort((a, b) => a - b);
    // baixo sequenciado: filtro fechando rápido, uma nota por vez
    const bl = LINES.bass[sel.bass[0]], bn = (bl ? bl.n : BASS)[st];
    if ((sec.baixo || forced('bass')) && bn !== null) play('bass', ch[0] - 12 + bn, t, d * (bl ? bl.len : dark ? 1.1 : .85), { out: L.bass, vol: .34, type: dark ? 'sawtooth' : 'square', cut: 170 + P.bright * 520, env: 4.5, q: 6, fall: .055, sus: .8, det: P.detune * 14, att: .002 + P.attack * .07, rel: .04 + P.release * .12 });
    if (pos < 4 && pos >= 0 && st === 0 && dark && !forced('bass')) voice(ch[0] - 12, t, d * 15.5, { out: L.bass, vol: .1, type: 'sawtooth', cut: 240, env: 0, det: 8, att: .15, rel: .3 });
    // cordas: ritmo escolhido, ou o original (sustentadas, coro na ponte e toques curtos no refrão)
    const cl = LINES.chords[sel.chords[0]], cs = sec.cordas || (forced('chords') ? 1 : 0), pad = l => ({ out: L.chords, vol: .075 * (cl ? 1 : cs), type: 'sawtooth', cut: 1100 + P.bright * 2600, env: 0, sus: 1, det: 7 + P.detune * 14, att: l > 4 ? .16 + P.attack * .5 : .008, rel: l > 4 ? .5 + P.release : .1 + P.release * .3 });
    if (cl) { for (const [s0, l] of cl) if (s0 === st) for (const i of notes) play('chords', base + 12 + i, t, d * l * .92, pad(l)); }
    else {
      if (cs && st === 0) for (const i of notes) play('chords', base + 12 + i, t, d * 15, pad(15));
      if (sec.coro && st === 0 && !forced('chords')) for (const i of notes) voice(base + i, t, d * 15, { out: N.choir, vol: dark ? .15 : .08, type: 'sawtooth', cut: 900 + P.bright * 5000, env: 0, sus: 1, det: 14, att: .3 + P.attack * .6, rel: .6 + P.release });
      if (sec.toque && (dark ? st === 6 || st === 14 : st === 3 || st === 6 || st === 10)) for (const i of ch.slice(1)) play('chords', base + 12 + i, t, d * .9, { out: L.chords, vol: .075, env: 2, fall: .06, sus: .4 });
    }
    // riff
    const ll = LINES.lead[sel.lead[0]], lo = { out: L.lead, vol: .23, type: dark ? 'sawtooth' : 'square', cut: 900 + P.bright * 2600, env: .8, fall: .2, sus: .8, det: 5 + P.detune * 10, att: .012 + P.attack * .3 };
    if (ll) { const lb = base + 12 > 64 ? base : base + 12, tn = [ch[1], ch[2], ch[3], 12, 12 + ch[2]]; for (const [s0, i, l] of ll) if (s0 === st) play('lead', lb + tn[i], t, l * d * .92, lo); }
    if (!ll && sec.riff && RIFF[st] !== null && !(sec.nome === 'verso2' && bar % 2 === 0)) { const m = base + 12 + [ch[1], ch[2], ch[3], 12][RIFF[st]]; play('lead', m, t, d * 1.6, { out: L.lead, vol: .17, env: 2.5, fall: .08, sus: .45, det: 4 + P.detune * 12, rel: .12 + P.release * .5 }); if (dark && !sel.lead[1]) bell(m + 12, t, .045); }
    // voz principal: um só timbre, sem empilhar oitavas agudas
    if (!ll && sec.lead) for (const [s0, m, l] of LEAD[bar]) if (s0 === st) { play('lead', m, t, l * d * .92, lo); if (sec.lead === 2 && !sel.lead[1]) voice(m - 12, t, l * d * .92, { out: L.lead, vol: .09, cut: 1400, env: .4, det: 6, att: .02 }); }
    const r = RATES[P.arpRate][1]; if (arpPos < step - 4 || arpPos > step + 5) arpPos = step;
    while (arpPos < step + .999) { if (arpPos >= step - .001) arpNote(nextT + (arpPos - step) * d + (r >= 1 ? sw : 0), ch); arpPos += r; }    nextT += d; step++;
  }
}
function layerGains() { if (!A) return; for (const [k] of LAYERS) set(L[k].gain, on[k] && (!fileBuf || S.touched[k]) ? ganho(k) : 0); }
function startFile() { if (!fileBuf) return; const t = nextT; fileSrc = A.createBufferSource(); fileSrc.buffer = fileBuf; fileSrc.loop = true; fileSrc.loopStart = SONNORA.musicaInicio || 0; tempo(); fileSrc.connect(N.file); fileSrc.start(t, SONNORA.musicaInicio || 0); }

/* a música de abertura, guardada para o botão de voltar */
const ABRE = { TONICA, VERSE, CHORUS, LEAD, BASS, RIFF, beat: Object.fromEntries(Object.entries(beat).map(([k, v]) => [k, v.slice()])) };
let volta = 0; /* passo em que a pausa parou */
const S = window.Synth = {
  LINES, SOUNDS, sel,
  // desenho de cada linha para a tela: [passo, duração, altura de 0 a 1]
  notes(k, i, own) {
    const x = LINES[k][i];
    if (k === 'bass') return (x ? x.n : BASS).flatMap((v, st) => v === null ? [] : [[st, x ? x.len : 1, v / 12]]);
    if (k === 'chords') return (x || [[0, 15]]).flatMap(([a, l]) => [0, .45, .9].map(h => [a, l * .92, h]));
    if (k === 'lead') return x ? x.map(([a, n, l]) => [a, l * .92, n / 4]) : LEAD[0].map(([a, m, l]) => [a, l * .92, Math.max(0, Math.min(1, (m - 62) / 18))]);
    const p = x || own, r = RATES[p.arpRate][1], n = 3 * p.arpOct, out = [];
    for (let j = 0; j * r < 15.99; j++) { const i2 = Math.floor(j / p.arpRep) * p.jump, c = Math.max(1, n * 2 - 2), z = i2 % c, q = p.arpMode === 1 ? n - 1 - i2 % n : p.arpMode === 2 ? (z < n ? z : c - z) : p.arpMode === 3 ? i2 * 7 % n : i2 % n; for (const h of p.arpMode === 4 ? [0, 1, 2] : [q]) out.push([j * r, r * .8, h / Math.max(2, n - 1)]); }
    return out;
  },
  D, P, LAYERS, on, beat, queue, touched: {}, edited: false, from: 0, get mood() { return MOOD; },
  // sorteio com semente: o mesmo número gera sempre a mesma música, e por isso ela cabe num link
  rng(a) { return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }, onstatus() { },
  get playing() { return playing; }, get ctx() { return A; }, get an() { return N.an; }, get hasFile() { return !!fileBuf; },
  set(k, v) { P[k] = v; apply(k); },
  /* volume da troca de música: sobe devagar no começo da nova (up) e desce antes de a atual parar */
  fade(up, sec) { if (!N.fade) return; const p = N.fade.gain, t = A.currentTime, v = p.value; p.cancelScheduledValues(t); p.setValueAtTime(up ? 0 : v, t); if (up) p.linearRampToValueAtTime(.25, t + sec * .4); p.linearRampToValueAtTime(up ? 1 : 0, t + sec); },
  async play(rise = 0) { await boot(); await A.resume(); if (playing) return; if (rise) S.fade(true, rise); else { N.fade.gain.cancelScheduledValues(0); N.fade.gain.value = 1; } playing = true; step = volta || S.from * 16 || 0; volta = 0; arpPos = step; arpI = 0; queue.length = 0; nextT = A.currentTime + .08; layerGains(); startFile(); timer = setInterval(sched, 25); sched(); },
  /* uma batida só, para ouvir a peça ao acender um passo com a música parada */
  async toca(k, st) { await boot(); await A.resume(); if (playing) return; N.fade.gain.cancelScheduledValues(0); N.fade.gain.value = 1; layerGains(); HIT[k](A.currentTime + .01, st); },
  VIRADAS, onfim() { },
  get pedida() { return pede; }, get acabando() { return !!acaba; },
  /* com a música tocando, a virada entra na hora (ou no próximo compasso, se este já está no fim); parada, toca sozinha e devolve quanto dura cada passo */
  async virada(v) { if (playing) { if (!acaba) pede = v; return 0; } await boot(); await A.resume(); N.fade.gain.cancelScheduledValues(0); N.fade.gain.value = 1; layerGains(); const d = six(), t = A.currentTime + .03; for (let st = 8; st < 16; st++) peca(v, st, t + (st - 8) * d, d); crash(t + 8 * d); HIT.Kick(t + 8 * d); return d; },
  finaliza() { if (!playing || acaba) return; acaba = 1; pede = -1; if (vira) vira.fim = true; if (fileBuf) { S.fade(false, 3); fimT = setTimeout(() => { S.stop(); S.onfim(); }, 3100); } },
  /* pausa: o som some rápido e o play continua do mesmo ponto */
  pausa() { const p = acaba ? 0 : step; S.stop(); S.fade(false, .15); volta = p; },
  stop() { volta = 0; clearTimeout(fimT); pede = -1; vira = null; acaba = 0; playing = false; clearInterval(timer); if (fileSrc) { fileSrc.stop(); fileSrc = null; } queue.length = 0; },
  nivel, volume(k, v) { nivel[k] = Math.max(0, Math.min(1, v)); layerGains(); },
  layer(k) { if (fileBuf && !S.touched[k]) { S.touched[k] = true; on[k] = true; } else on[k] = !on[k]; layerGains(); },
  // compõe uma canção nova, alternando clima sombrio (menor) e luminoso (maior)
  compose(seed) {
    volta = 0;
    if (!seed) { MOOD = 'dark'; ({ TONICA, VERSE, CHORUS, LEAD, BASS, RIFF } = ABRE); for (const k in beat) beat[k] = ABRE.beat[k].slice(); S.edited = false; S.from = 0; for (const k in sel) sel[k] = [0, 0]; return 'D minor'; }
    const r = S.rng(seed), any = a => a[r() * a.length | 0], key = r() * 12 | 0, _ = null;
    MOOD = seed & 1 ? 'dark' : 'bright'; const dark = MOOD === 'dark', SC = dark ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11];
    const Q = { i: [0, 0, 3, 7], III: [3, 0, 4, 7], iv: [5, 0, 3, 7], IVm: [5, 0, 4, 7], v: [7, 0, 3, 7], V5: [7, 0, 7, 12], VI: [8, 0, 4, 7], VII: [10, 0, 4, 7], I: [0, 0, 4, 7], ii: [2, 0, 3, 7], iii: [4, 0, 3, 7], IV: [5, 0, 4, 7], V: [7, 0, 4, 7], vi: [9, 0, 3, 7] };
    const prog = txt => txt.split(' ').map(n => { let b = 36 + key + Q[n][0]; while (b > 50) b -= 12; while (b < 39) b += 12; return [b, ...Q[n].slice(1)]; });
    TONICA = prog(dark ? 'i' : 'I')[0];
    VERSE = prog(any(dark ? ['i i i VII i i VI VII', 'i i III VII i i III IVm', 'i VII i VII VI VI VII VII', 'i i iv iv i i VI v'] : ['I I IV V I I IV V', 'I vi IV V I vi ii V', 'vi vi IV IV I I V V', 'I iii IV IV I iii ii V']));
    CHORUS = prog(any(dark ? ['VI III VII i VI III iv V5', 'i VI III VII i VI iv VII', 'VI VII i III VI VII i i', 'iv VI i VII iv VI III VII'] : ['IV V iii vi IV V I I', 'I V vi IV I V IV V', 'vi IV I V vi IV ii V', 'IV I V vi IV I ii V']));
    BASS = any(dark ? [[0, _, _, 0, _, _, 0, _, 0, _, _, 0, _, _, 12, _], [0, _, 0, _, 12, _, 0, _, 0, _, 0, _, 7, _, 12, _], [0, 0, _, 0, _, _, 7, _, 0, 0, _, 0, _, _, 12, _], [0, _, _, _, 0, _, 0, _, _, _, 0, _, 7, _, _, _]]
      : [[0, _, 0, _, 0, _, 12, _, 0, _, 0, _, 7, _, 12, _], [0, _, _, 12, _, _, 0, _, 0, _, _, 12, _, _, 7, _], [0, _, 0, 0, _, 0, 12, _, 0, _, 0, 0, _, 0, 7, _], [0, _, 7, _, 12, _, 7, _, 0, _, 7, _, 12, _, 7, _]]);
    RIFF = any(dark ? [[2, _, _, 3, _, _, 1, _, 2, _, _, 0, _, _, _, _], [0, _, _, 1, _, _, 2, _, _, _, 1, _, 0, _, _, _], [3, _, 2, _, _, _, 1, _, 2, _, _, _, 0, _, 1, _], [0, _, _, _, 2, _, 1, _, _, _, 0, _, 2, _, _, _]]
      : [[0, _, 1, _, 2, _, 3, _, 2, _, 1, _, 2, _, _, _], [3, _, _, 2, _, _, 1, _, 2, _, _, 1, _, _, 0, _], [2, _, 2, _, 3, _, 2, _, 1, _, 1, _, 2, _, 0, _], [0, _, 2, _, _, 1, _, 2, _, _, 3, _, 2, _, 1, _]]);
    const tone = (m, c) => c.slice(1).some(i => (m - c[0] - i + 120) % 12 === 0);
    const soft = (m, c) => SC.includes((m - key + 120) % 12) && !c.slice(1).some(i => [1, 11].includes((m - c[0] - i + 120) % 12));
    const near = (m, ok) => { for (let d = 0; d < 12; d++) for (const q of [m + d, m - d]) if (q >= 64 && q <= 79 && ok(q)) return q; return 72; };
    // melodia cantável: frase de dois compassos, resposta, frase de novo e fecho longo
    const RH = [[[0, 4], [4, 2], [6, 6], [12, 4]], [[0, 6], [6, 2], [8, 6]], [[0, 3], [3, 3], [6, 2], [8, 8]], [[0, 4], [4, 4], [8, 4], [12, 4]], [[2, 2], [4, 4], [8, 6], [14, 2]]], END = [[[0, 12]], [[0, 6], [6, 10]]];
    const ra = any(RH), rb = any(RH), rc = any(RH), rhythm = [ra, rb, ra, any(END), ra, rb, rc, any(END)], ini = 68 + (r() * 7 | 0), mv = Array.from({ length: 8 }, () => any([-3, -2, -2, 0, 2, 2, 3, 5]));
    LEAD = rhythm.map((R, b) => { let m = ini + [0, 2, 0, -2, 0, 4, 5, 0][b]; return R.map(([s0, l], i) => { m = near(m + (i ? mv[(b % 2) * 4 + i] : 0), i === 0 || l > 5 ? q => tone(q, CHORUS[b]) : q => soft(q, CHORUS[b])); return [s0, m, l]; }); });
    beat.Kick = s(any(dark ? ['x.....x.x.......', 'x.......x.x.....', 'x..x....x.......', 'x.......x.....x.'] : ['x.......x.......', 'x.....x.x.......', 'x.......x.x.....', 'x...x...x...x...']));
    beat.Snare = s('....x.......x...'); beat.Hat = s(any(['x.x.x.x.x.x.x.x.', 'x.x.x.xxx.x.x.x.', 'x.xxx.x.x.xxx.x.', '..x...x...x...x.'])); beat.Tom = s(any(['................', '..............x.', '.......x........', '..........x.....']));
    S.edited = false; S.from = 0; for (const k in sel) sel[k] = [0, 0];
    return ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'][key] + (dark ? ' minor' : ' major');
  },
  val, async xy(v) { xy = v; await boot(); filt(); echo(); },
  async load(file) { await boot(); S.stop(); fileBuf = await A.decodeAudioData(await file.arrayBuffer()); fileBpm = P.bpm; S.touched = {}; for (const k in on) on[k] = false; layerGains(); await S.play(); }
};
})();
