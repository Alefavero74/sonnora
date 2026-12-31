(() => {
const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const el = (t, p = {}, ...c) => { const e = Object.assign(document.createElement(t), p); e.append(...c); return e; };
const cfg = window.SONNORA || {}, S = window.Synth, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const press = (b, v) => b.setAttribute('aria-pressed', v);
S.onstatus = t => $('#status').textContent = t;

/* ---------- knobs ---------- */
const TAU = Math.PI * 2, A0 = .375 * TAU, SW = .75 * TAU, K = {};
const pol = (a, r) => [50 + Math.cos(a) * r, 50 + Math.sin(a) * r].map(n => n.toFixed(2)).join(' ');
const arc = (a, b) => `M${pol(a, 46)}A46 46 0 ${b - a > Math.PI ? 1 : 0} 1 ${pol(b, 46)}`;
$$('[data-k]').forEach(box => {
  const k = box.dataset.k, [label, min, max, def, st, fmt] = S.D[k];
  box.classList.add('knob');
  box.innerHTML = `<span class="lb" id="lb-${k}">${label}</span><div class="dial" tabindex="0" role="slider" aria-labelledby="lb-${k}" aria-valuemin="${min}" aria-valuemax="${max}"><svg viewBox="0 0 100 100" fill="none"><path class="bg" d="${arc(A0, A0 + SW)}"/><path class="fg"/></svg><span class="cap"><span class="rot"></span></span><output></output></div>`;
  const d = $('.dial', box), fg = $('.fg', box), out = $('output', box);
  let raw;
  const draw = () => { const v = S.val(k), n = (v - min) / (max - min), a = A0 + SW * n; fg.setAttribute('d', n > .002 ? arc(A0, a) : ''); d.style.setProperty('--a', (n * 270 - 135).toFixed(1) + 'deg'); out.textContent = fmt(v); d.setAttribute('aria-valuenow', +v.toFixed(3)); d.setAttribute('aria-valuetext', fmt(v)); };
  const put = n => { n = Math.max(0, Math.min(1, n)); let v = min + n * (max - min); if (st) v = Math.round(v / st) * st; if (v !== S.P[k]) { S.set(k, v); draw(); if (inst === 'arp') drawVoices(); if (k === 'lfoRate' && !S.P.lfo) { S.set('lfo', .5); K.lfo(); } } };
  const norm = () => (S.P[k] - min) / (max - min);
  let y0, x0;
  d.onpointerdown = e => { d.setPointerCapture(e.pointerId); raw = norm(); y0 = e.clientY; x0 = e.clientX; e.preventDefault(); d.focus({ preventScroll: true }); };
  d.onpointermove = e => { if (raw == null) return; raw = Math.max(0, Math.min(1, raw + (y0 - e.clientY + e.clientX - x0) / (e.shiftKey ? 900 : 190))); y0 = e.clientY; x0 = e.clientX; put(raw); };
  d.onpointerup = d.onpointercancel = () => raw = null;
  d.ondblclick = () => put((def - min) / (max - min));
  d.onkeydown = e => { const q = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 5, PageDown: -5 }[e.key], s1 = st ? st / (max - min) : .02; if (q) put(norm() + q * s1); else if (e.key === 'Home') put(0); else if (e.key === 'End') put(1); else return; e.preventDefault(); };
  K[k] = draw; draw();
});
const seg = $('[data-seg]'), FT = [['lowpass', 'Low'], ['bandpass', 'Band'], ['highpass', 'High']];
const drawSeg = () => $$('button', seg).forEach((b, i) => press(b, S.P.ftype === FT[i][0]));
FT.forEach(([v, t]) => seg.append(el('button', { type: 'button', textContent: t, onclick() { S.set('ftype', v); drawSeg(); } }))); drawSeg();

/* ---------- random music ---------- */
const base = {}; for (const k in S.D) base[k] = S.D[k][3];
const start = async rise => { await S.play(rise); ui(); };
let song = { seed: 0, name: 'D minor', p: base }; const bits = () => Object.values(S.beat).map(r => r.reduce((n, v) => n * 2 + (v ? 1 : 0), 0).toString(16).padStart(4, '0')).join(''); song.beat = bits();
const compose = seed => {
  const r = S.rng(seed ^ 0x5bd1e995), any = a => a[r() * a.length | 0], name = S.compose(seed);
  const abre = !seed;
  const dark = S.mood === 'dark', p = { ...base, vol: S.P.vol, bpm: (dark ? 108 : 118) + Math.round(r() * 14), wave: any(dark ? [0, 1, 1] : [1, 1, 2]), detune: .05 + r() * .3, bright: dark ? .35 + r() * .25 : .5 + r() * .3, release: .1 + r() * .25, cutoff: .78 + r() * .16, res: r() * .22,
    arpMode: any([0, 0, 1, 2]), arpRate: any(dark ? [1, 1, 3] : [3, 3, 1]), arpOct: any([1, 1, 2]), arpGate: .2 + r() * .25, jump: any([1, 1, 2]),
    echo: .12 + r() * .22, echoTime: any([1, 2, 2]), reverb: dark ? .28 + r() * .2 : .16 + r() * .16, chorus: .25 + r() * .4 };
  if (abre) Object.assign(p, base, { vol: S.P.vol });
  S.set('ftype', 'lowpass'); for (const k in p) { S.set(k, p[k]); K[k]?.(); } drawSeg(); drawGrid();
  if (!S.hasFile) for (const k in S.on) if (!S.on[k]) S.layer(k); drawLayers();
  song = { seed, name, p, beat: bits() }; drawVoices();
};
/* anterior e próxima: a fila guarda cada música do jeito que o visitante deixou. No fim da fila, a próxima é composta na hora.
   A atual some em 0,4 s e a outra entra em fade in de 3 s; vários cliques seguidos valem um só */
let trade = 0, vez = 0; const fila = [];
const troca = async d => {
  if (d < 0 && !vez) return;
  const me = ++trade; if (S.playing) { S.fade(false, .4); await new Promise(r => setTimeout(r, 420)); if (me !== trade) return; if (!S.playing) return; }
  fila[vez] = saveSong(); S.stop(); vez += d;
  if (fila[vez]) loadSong(fila[vez]); else compose((1 + Math.random() * 1e9 | 0) * 2 + (S.mood === 'dark' ? 0 : 1));
  $('#prev').disabled = !vez; await start(3); showName();
};
$('#random').onclick = () => troca(1); $('#prev').onclick = () => troca(-1);
const showName = () => { const h = $('#xyhint'); h.hidden = false; h.textContent = `${song.name}, ${S.P.bpm} BPM`; };

/* ---------- play ---------- */
const ui = () => { const p = S.playing; if (p) feito('play'); press($('#play'), p); $('#play').ariaLabel = p ? 'Pausar' : 'Tocar'; mostraVirada(-1); $('#fim').disabled = !p; };
$('#play').onclick = () => { if (S.playing) { S.pausa(); ui(); } else start(); };

/* ---------- viradas e final ---------- */
/* cada botão mostra o desenho da própria virada; as barras acendem passo a passo enquanto ela toca */
const viradas = S.VIRADAS.map((v, i) => { const b = el('button', { type: 'button', innerHTML: `<span lang="en">${v.nome}</span><i aria-hidden="true">${v.b.map(h => `<u style="--h:${h || .12}"></u>`).join('')}</i>`, async onclick() {
  if (!sounding('drums')) { S.layer('drums'); drawLayers(); }
  if (S.playing) { await S.virada(i); return mostraVirada(tocando); }
  const d = await S.virada(i), me = ++solo; if (!d) return;
  for (let st = 8; st < 17; st++) setTimeout(() => { if (me !== solo || S.playing) return; mostraVirada(st < 16 ? i : -1, st); if (st < 16) for (const k of new Set(v.n.filter(n => Math.floor(n[0]) === st).map(n => ({ Clap: 'Snare', Eletro: 'Tom' })[n[1]] || n[1]))) bate(k, st); }, (st - 8) * d * 1000 + 30); } }); $('#viradas').append(b); return b; });
let tocando = -1, solo = 0;
function mostraVirada(v, st = -1) { tocando = v; const fim = S.acabando; viradas.forEach((b, i) => { b.classList.toggle('vira-on', i === v && !fim); b.classList.toggle('vira-vem', S.pedida === i); if (i === v || b.dataset.v) { [...b.lastChild.children].forEach((u, n) => u.classList.toggle('on', i === v && n <= st - 8)); b.dataset.v = i === v ? 1 : ''; } }); $('#fim').classList.toggle('vira-on', fim); $('#fim span').textContent = fim ? 'Finalizando' : 'Finalizar'; }
$('#fim').onclick = () => { S.finaliza(); mostraVirada(tocando); }; S.onfim = () => ui();

/* ---------- camadas e batida ---------- */
/* o pad escolhe o instrumento e troca o painel ao lado; a chave embaixo liga e desliga o som dele */
let inst = 'drums'; const sounding = k => S.on[k] && (!S.hasFile || !!S.touched[k]);
const drawLayers = () => S.LAYERS.forEach(([k, n], i) => { const [pad, sw] = $$('button', $('#layers').children[i]), on = sounding(k); press(pad, k === inst); pad.classList.toggle('lit', on); press(sw, on); sw.textContent = on ? 'On' : 'Off'; });
/* volume de cada instrumento: a barra ao lado da grade mexe no escolhido; segurar e arrastar um pad para cima ou para baixo mexe no daquele pad */
const barra = el('div', { className: 'vol-i', tabIndex: 0 }, el('i')); barra.setAttribute('role', 'slider'); barra.setAttribute('aria-orientation', 'vertical'); barra.setAttribute('aria-valuemin', 0); barra.setAttribute('aria-valuemax', 100); $('.beat').append(barra);
const drawVol = () => { S.LAYERS.forEach(([k], i) => $('#layers').children[i].style.setProperty('--v', S.nivel[k])); const p = Math.round(S.nivel[inst] * 100); barra.style.setProperty('--v', S.nivel[inst]); barra.setAttribute('aria-valuenow', p); barra.setAttribute('aria-valuetext', p + '%'); barra.setAttribute('aria-label', `${S.LAYERS.find(l => l[0] === inst)[1]} volume`); };
const mudaVol = (k, v) => { S.volume(k, v); if (v > 0 && !sounding(k)) { S.layer(k); drawLayers(); } drawVol(); };
{ const vai = e => { const r = barra.firstChild.getBoundingClientRect(); mudaVol(inst, Math.max(0, Math.min(1, (r.bottom - e.clientY) / r.height))); };
  barra.onpointerdown = e => { if (e.button) return; e.preventDefault(); barra.classList.add('mouse'); barra.focus({ preventScroll: true }); barra.setPointerCapture(e.pointerId); barra.classList.add('mexe'); vai(e); }; barra.onpointermove = e => { if (barra.classList.contains('mexe')) vai(e); };
  barra.onpointerup = barra.onpointercancel = barra.onlostpointercapture = () => barra.classList.remove('mexe'); barra.ondblclick = () => mudaVol(inst, .8);
  barra.onblur = () => barra.classList.remove('mouse'); barra.onkeydown = e => { barra.classList.remove('mouse'); const d = { ArrowUp: .05, ArrowRight: .05, ArrowDown: -.05, ArrowLeft: -.05, PageUp: .2, PageDown: -.2, Home: -1, End: 1 }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); mudaVol(inst, Math.max(0, Math.min(1, S.nivel[inst] + d))); }; }
const arrasta = (pad, k) => { let a = null;
  pad.addEventListener('pointerdown', e => { if (e.button || e.pointerType !== 'mouse' && !$('#synth').classList.contains('aberta')) return; a = { id: e.pointerId, y: e.clientY, v: S.nivel[k], h: pad.clientHeight * .85, foi: false }; });
  pad.addEventListener('pointermove', e => { if (!a || e.pointerId !== a.id) return; const d = a.y - e.clientY; if (!a.foi) { if (Math.abs(d) < 7) return; a.foi = true; a.y = e.clientY; pad.setPointerCapture(e.pointerId); pad.classList.add('mexe'); return; }
    mudaVol(k, Math.max(0, Math.min(1, a.v + d / a.h))); });
  const solta = e => { if (!a || e.pointerId !== a.id) return; if (a.foi) { pad.classList.remove('mexe'); pad.dataset.foi = 1; setTimeout(() => delete pad.dataset.foi, 60); } a = null; }; pad.addEventListener('pointerup', solta); pad.addEventListener('pointercancel', solta);
  /* o fim do arraste não conta como toque no pad */
  pad.addEventListener('click', e => { if (pad.dataset.foi) { e.stopImmediatePropagation(); e.preventDefault(); } }, true); };
const pickInst = k => { inst = k; const d = k === 'drums'; $('.beat').dataset.i = k; $('#deckName').textContent = d ? 'Beat' : S.LAYERS.find(l => l[0] === k)[1]; $('#grid').inert = !d; $('#voices').inert = d; $('#grid').classList.toggle('away', !d); $('#voices').classList.toggle('away', d); if (!d) drawVoices(); drawLayers(); drawVol(); };
const ICO = { drums: 'M4 9.500c0-2 3.600-3.500 8-3.500s8 1.500 8 3.500-3.600 3.500-8 3.500-8-1.500-8-3.500zM4 9.500V17c0 2 3.600 3.500 8 3.500s8-1.500 8-3.500V9.500M8 12.700v7.200M16 12.700v7.200M12 9 5 2M12 9l7-7', bass: 'M6 9.500a2 2 0 1 0 2-2.300C6.500 7 5.500 8.200 6 9.500zM6 9C5.500 5.500 8 3.500 11 3.500c3.500 0 5.500 2.500 5.500 5.700C16.500 14.500 12 18.500 6 21M20 7v.1M20 12v.1', chords: 'M3 5h18v14H3zM9 5v14M15 5v14M7.500 5v8h3V5M13.500 5v8h3V5', arp: 'M3 19h4.500v-5H12V9h4.500V4H21', lead: 'M2.500 15 8 6v12l6.500-12v12L21 7.500' };
let feito = () => { };
S.LAYERS.forEach(([k, n]) => $('#layers').append(el('div', { className: 'lay i-' + k }, el('button', { type: 'button', className: 'pad', innerHTML: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICO[k]}"/></svg><span>${n}</span><i></i>`, onclick() { if (!sounding(k)) S.layer(k); pickInst(k); feito('banda'); } }), el('button', { type: 'button', className: 'sw', ariaLabel: `${n} sound`, onclick() { S.layer(k); drawLayers(); feito('banda'); } }))));
/* linhas e timbres do instrumento escolhido. No arpejo, a linha gira os próprios botões do painel Arp */
const ARP = ['arpMode', 'arpRate', 'arpOct', 'arpGate', 'arpRep', 'jump'], own = () => song.p, lineOf = k => k === 'arp' ? S.LINES.arp.findIndex((l, i) => ARP.every(p => Math.abs((l || own())[p] - S.P[p]) < .001)) : S.sel[k][0];
const go = () => { if (!S.playing) start(); };
const drawVoices = () => {
  const k = inst; if (k === 'drums') return; const name = S.LAYERS.find(l => l[0] === k)[1], at = lineOf(k);
  $$('#lines button').forEach((b, i) => { press(b, i === at); b.ariaLabel = i ? `${name} line ${i + 1}` : `${name} original line`; b.innerHTML = `<svg viewBox="0 0 64 22" preserveAspectRatio="none" aria-hidden="true">${S.notes(k, i, own()).map(([a, l, h]) => `<rect x="${(a * 4).toFixed(1)}" y="${(18.5 - h * 17).toFixed(1)}" width="${Math.max(1.6, l * 4 - .8).toFixed(1)}" height="3"/>`).join('')}</svg>`; });
  $$('#sounds button').forEach((b, i) => { press(b, i === S.sel[k][1]); b.textContent = S.SOUNDS[k][i][0]; });
};
for (let i = 0; i < 6; i++) {
  $('#lines').append(el('button', { type: 'button', onclick() { if (inst === 'arp') { const l = S.LINES.arp[i] || own(); for (const p of ARP) { S.set(p, l[p]); K[p]?.(); } } else S.sel[inst][0] = i; if (!sounding(inst)) { S.layer(inst); drawLayers(); } drawVoices(); go(); } }));
  $('#sounds').append(el('button', { type: 'button', onclick() { S.sel[inst][1] = i; if (!sounding(inst)) { S.layer(inst); drawLayers(); } drawVoices(); go(); } }));
}
const cells = {};
const PECAS = { Kick: '#ff2f45', Snare: '#ff5a55', Hat: '#ff7d72', Tom: '#ffa08c' }, nomes = {};
const marca = (k, i, v) => { if (S.beat[k][i] === v) return; S.beat[k][i] = v; S.edited = true; press(cells[k][i], v); feito('batida'); if (v) { if (!S.playing) S.toca(k, i); bate(k, i); } };
const bate = (k, i) => { if (calm) return; cells[k][i].animate([{ transform: 'scale(1.16)', filter: 'brightness(1.7)' }, { transform: 'none', filter: 'none' }], { duration: 300, easing: 'cubic-bezier(.2,.7,.3,1)' }); nomes[k].animate([{ color: PECAS[k], textShadow: `0 0 12px ${PECAS[k]}` }, {}], { duration: 380, easing: 'ease-out' }); };
/* clique acende ou apaga; segurando e arrastando, pinta vários de uma vez */
let pinta = null, pintou = false;
for (const k in S.beat) { const row = el('div', { className: 'row' }, nomes[k] = el('span', { textContent: k })); row.style.setProperty('--cor', PECAS[k]); cells[k] = S.beat[k].map((_, i) => { const b = el('button', { type: 'button', ariaLabel: `${k}, step ${i + 1}`, onclick() { if (!pintou) marca(k, i, !S.beat[k][i]); } }); b.style.gridColumn = 2 + i + (i >> 2); b.casa = [k, i]; row.append(b); return b; }); $('#grid').append(row); }
{ const g = $('#grid'), fim = () => { pinta = null; setTimeout(() => pintou = false); };
  g.addEventListener('pointerdown', e => { const b = e.target.closest('button'); pintou = false; if (!b || e.button) return; pinta = { b, v: !S.beat[b.casa[0]][b.casa[1]] }; if (b.hasPointerCapture?.(e.pointerId)) b.releasePointerCapture(e.pointerId); });
  g.addEventListener('pointermove', e => { if (!pinta) return; const b = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('#grid button'); if (!b || b === pinta.b && !pintou) return; if (!pintou) { pintou = true; marca(...pinta.b.casa, pinta.v); pinta.u = pinta.b.casa; }
    const [k, i] = b.casa, [uk, ui] = pinta.u, d = Math.sign(i - ui); if (uk === k) for (let n = ui; n !== i; n += d) marca(k, n, pinta.v); /* arraste rápido: preenche o que ficou no caminho */
    marca(k, i, pinta.v); pinta.u = b.casa; });
  addEventListener('pointerup', fim); addEventListener('pointercancel', fim); }
const drawGrid = () => { for (const k in cells) cells[k].forEach((b, i) => press(b, S.beat[k][i])); }; drawGrid(); pickInst('drums');
window.Playground = { get inst() { return inst; }, escolhe: pickInst }; /* usado pela versão celular */

/* o medidor de cada instrumento pula quando ele toca */
S.LAYERS.forEach(([k], i) => arrasta($('.pad', $('#layers').children[i]), k));
const medidor = $$('#layers .pad i'), pulsa = st => { if (!calm && rackSeen) S.LAYERS.forEach(([k], i) => { if (sounding(k) && (k === 'drums' ? Object.values(S.beat).some(r => r[st]) : S.notes(k, Math.max(0, lineOf(k)), own()).some(n => Math.floor(n[0]) === st))) medidor[i].animate([{ clipPath: `inset(${k === 'drums' && !S.beat[Object.keys(S.beat)[0]][st] ? 40 : 0}% 0 0)` }, { clipPath: 'inset(86% 0 0)' }], { duration: 420, easing: 'cubic-bezier(.2,.6,.4,1)' }); }); };
let rackSeen = false; new IntersectionObserver(e => rackSeen = e[0].isIntersecting).observe($('.rack'));

/* ---------- a música no link: semente ~ botões mexidos ~ batida ~ camadas mudas ---------- */
const volumes = () => { const v = S.LAYERS.map(([k]) => Math.round(S.nivel[k] * 100)); return v.every(n => n === 80) ? '' : '~' + v.join('_'); };
const saveSong = () => [song.seed.toString(36), Object.keys(S.D).filter(k => k !== 'vol' && Math.abs(S.P[k] - song.p[k]) > .001).map(k => `${k}.${Math.round(S.P[k] * 1000)}`).concat(S.P.ftype === 'lowpass' ? [] : `ftype.${S.P.ftype}`).join('_'), bits() === song.beat ? '' : bits(), S.LAYERS.map(l => l[0]).filter(k => !S.on[k]).join('_'), Object.values(S.sel).flat().join('')].join('~').replace(/~0{8}$/, '~').replace(/~$/, volumes() ? '~00000000' : '') + volumes();
const loadSong = t => {
  const [sd, kn, bt, off, vc, vl] = t.split('~'), seed = parseInt(sd, 36); if (!(seed >= 0 && seed < 4e9)) return; compose(seed);
  for (const e of (kn || '').split('_')) { const [k, v] = e.split('.'); if (k === 'ftype') { if (FT.some(f => f[0] === v)) S.set(k, v); continue; } if (!Object.hasOwn(S.D, k) || k === 'vol' || !/^-?\d+$/.test(v)) continue; const [, min, max, , st] = S.D[k]; let n = Math.max(min, Math.min(max, v / 1000)); if (st) n = Math.round(n / st) * st; S.set(k, n); K[k]?.(); }
  if (/^[0-9a-f]{16}$/.test(bt || '')) { Object.keys(S.beat).forEach((k, r) => { const n = parseInt(bt.substr(r * 4, 4), 16); for (let i = 0; i < 16; i++) S.beat[k][i] = !!(n >> (15 - i) & 1); }); S.edited = true; }
  for (const k of (off || '').split('_')) if (Object.hasOwn(S.on, k) && S.on[k]) S.layer(k);
  if (/^[0-5]{8}$/.test(vc || '')) Object.keys(S.sel).forEach((k, i) => S.sel[k] = [+vc[i * 2], +vc[i * 2 + 1]]);
  { const v = /^\d{1,3}(_\d{1,3}){4}$/.test(vl || '') ? vl.split('_') : []; S.LAYERS.forEach(([k], i) => S.volume(k, (v[i] ?? 80) / 100)); }
  drawSeg(); drawGrid(); drawLayers(); drawVol(); showName();
};
{ const t = new URLSearchParams(location.search).get('m'); if (t) { loadSong(t); const go = () => $('#synth').scrollIntoView({ behavior: 'instant' }); go(); addEventListener('load', () => setTimeout(go, 60), { once: true }); } }

/* ---------- pad XY: os botões que ele comanda giram junto ---------- */
const xyc = $('#xy'), xg = xyc.getContext('2d'); let cur = null, trail = [];
const LIVE = ['cutoff', 'res', 'echo'], drive = v => { S.xy(v); for (const k of LIVE) { K[k](); $(`[data-k=${k}]`).classList.toggle('live', !!v); } };
let mexeu = 0; const mv = e => { $('#xyhint').hidden = true; if (++mexeu > 14) feito('tela'); const r = xyc.getBoundingClientRect(); cur = { x: Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), y: Math.max(0, Math.min(1, 1 - (e.clientY - r.top) / r.height)) }; drive(cur); };
xyc.onpointerdown = e => { xyc.setPointerCapture(e.pointerId); $('#xyhint').hidden = true; mv(e); if (!S.playing) start(); };
/* com a música tocando basta passar o mouse; parada, ou no toque, é clicar e arrastar */
xyc.onpointermove = e => { if (cur || e.pointerType === 'mouse' && S.playing) mv(e); }; const off = () => { cur = null; drive(null); }; xyc.onpointerup = xyc.onpointercancel = off; xyc.onblur = off; xyc.onpointerleave = e => { if (!xyc.hasPointerCapture(e.pointerId)) off(); };
xyc.onkeydown = e => { const q = { ArrowLeft: [-.05, 0], ArrowRight: [.05, 0], ArrowUp: [0, .05], ArrowDown: [0, -.05] }[e.key]; if (!q) return; e.preventDefault(); cur = cur || { x: .6, y: .3 }; cur = { x: Math.max(0, Math.min(1, cur.x + q[0])), y: Math.max(0, Math.min(1, cur.y + q[1])) }; drive(cur); };
/* dicas do Playground: ponto, linha e texto. Cada uma some quando o visitante faz o que ela ensina; o botão chama todas de volta */
{ const rk = $('.rack'), bt = $('.synth .dicas-bt'), mouse = matchMedia('(hover:hover)').matches; $('#xyhint').textContent = mouse ? 'Dê o Play e passe o mouse aqui para mudar o som' : 'Arraste o dedo aqui para mudar o som';
  const TX = { play: ['Comece pelo Play', 'A música toca na hora. As setas trocam de música.'], tela: ['Mude o som na tela', (mouse ? 'Passe o mouse' : 'Arraste o dedo') + ' por ela. Para os lados, o som abre e fecha. Para cima, ganha eco.'], banda: ['Escolha os instrumentos', (mouse ? 'Clique' : 'Toque') + ' em um deles para trocar a melodia e o timbre. A chave embaixo liga e desliga.'], batida: ['Monte a sua batida', (mouse ? 'Clique' : 'Toque') + ' em Drums e acenda os quadradinhos. Cada um é um tempo do ritmo.'] };
  let cx = null; const lembra = () => { try { localStorage.sonnoraPlay = 1; } catch { } }, fecha = () => { if (!cx) return; const v = cx; cx = null; press(bt, false); lembra(); v.classList.add('sai'); setTimeout(() => v.remove(), 400); };
  const abre = () => { cx = el('div', { className: 'ensina', innerHTML: Object.entries(TX).map(([k, [a, b]]) => `<div class="en-${k}"><i></i><u></u><p><b>${a}</b>${b}</p></div>`).join('') }); rk.append(cx); press(bt, true); };
  feito = k => { const d = cx?.querySelector('.en-' + k + ':not(.ok)'); if (!d) return; d.classList.add('ok'); if (!cx.querySelector('div:not(.ok)')) setTimeout(fecha, 500); };
  bt.onclick = () => cx ? fecha() : abre(); let nova = true; try { nova = !localStorage.sonnoraPlay; } catch { }
  if (nova) new IntersectionObserver((e, o) => { if (e.at(-1).isIntersecting) { o.disconnect(); if (!cx) abre(); lembra(); } }, { threshold: .35 }).observe(rk); }
/* arraste um mp3 sobre o synth para testar uma música */
const rack = $('.rack'); rack.ondragover = e => e.preventDefault();
rack.ondrop = async e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (!f) return; S.onstatus('Loading ' + f.name); try { await S.load(f); S.onstatus('Playing ' + f.name); drawLayers(); ui(); } catch { S.onstatus('That file did not open. Try MP3 or WAV.'); } };

/* ---------- logo: cada letra é uma faixa do espectro ---------- */
const LET = [['M58.500 0H233V117H58.500A58.500 58.500 0 0 1 58.500 0ZM0 117H174.500A58.500 58.500 0 0 1 174.500 234H0Z', 0, 234], ['M249 117a117 117 0 1 0 234 0a117 117 0 1 0-234 0Z', 248, 236], ['M500 234V5L605 112V0H703V45H651V161L545.500 54V234Z', 498, 206], ['M767 117a117 117 0 1 0 234 0a117 117 0 1 0-234 0Z', 766, 236], ['M1022 0H1160A92 92 0 0 1 1206 172L1258 234H1022Z', 1021, 238], ['M1388 0L1516 234H1260Z', 1259, 258]].map(([d, x, w]) => ({ p: new Path2D(d), x, w }));
const N2 = new Path2D('M548 231.500V60L654 168V48H750V231.500Z'), LW = 1516, LH = 234;
const spr = el('canvas', { width: 1524, height: 242 }), sg = spr.getContext('2d'), lv = [.08, .12, .16, .2, .24, .28]; /* altura fixa das listras de cada letra */
function sprite() {
  sg.setTransform(1, 0, 0, 1, 0, 0); sg.clearRect(0, 0, 1524, 242); sg.translate(4, 4); sg.globalCompositeOperation = 'source-over'; sg.fillStyle = sg.strokeStyle = '#fff1e8';
  LET.forEach(l => sg.fill(l.p));
  sg.globalCompositeOperation = 'destination-out'; const R = 9, h = LH / R;
  LET.forEach((l, i) => { for (let r = 0; r < R; r++) { const c = h * lv[i] * (.25 + .75 * r / (R - 1)); if (c > .4) sg.fillRect(l.x, (r + 1) * h - c, l.w, c); } });
  sg.globalCompositeOperation = 'source-over'; sg.lineWidth = 5; sg.stroke(N2);
  sg.globalCompositeOperation = 'source-atop'; const gr = sg.createLinearGradient(0, 0, 0, LH); gr.addColorStop(.25, 'rgba(255,60,60,0)'); gr.addColorStop(.75, 'rgba(255,34,50,.8)'); gr.addColorStop(1, 'rgba(120,4,24,.97)'); sg.fillStyle = gr; sg.fillRect(-4, -4, 1524, 242);
}
const lc = $('#logo'), lg = lc.getContext('2d'), bc = $('#band'), bg = bc.getContext('2d'), hero = $('.hero');
let W, H, dpr, lw, top0; const mob = () => innerWidth <= 760 && innerWidth / innerHeight < 1.3, emPe = () => document.documentElement.matches('.tab:not(.tab-deitado)'); /* tablet em pé: logo no centro e abaixo do menu de duas linhas */
/* no celular, a mesma composição do computador, reduzida para caber na largura da tela */
const cena = $('.scene.front'), redu = () => { const u = cena.offsetWidth / 2000; return .63 * Math.min(1, hero.clientWidth / u / 915); };
const size = () => { dpr = Math.min(2, devicePixelRatio || 1); W = hero.clientWidth; H = hero.clientHeight; if (lc.width !== Math.round(W * dpr) || lc.height !== Math.round(H * dpr)) { lc.width = Math.round(W * dpr); lc.height = Math.round(H * dpr); } lw = mob() ? W * .92 : Math.min(W * .92, H * 1.75); top0 = mob() ? cena.offsetTop + cena.offsetWidth / 2000 * (348 - 475 * redu()) : Math.max(emPe() ? 124 : 58, H * .105); const r = xyc.getBoundingClientRect(); xyc.width = r.width * dpr; xyc.height = r.height * dpr; };
{ const ro = new ResizeObserver(size); ro.observe(document.body); ro.observe(xyc); } size();
/* integrantes: [arquivo, x do centro e base na foto do fundo, escala, faixa do espectro, profundidade] */
const BX = 460, BY = -330, BWd = 1540;
// posições só do cartão de compartilhar em pé: vocalista ao centro e os outros quatro na frente [x, base, escala]
const MOB = { voz: [1255, 372, .47], bateria: [1155, 466, .23], teclas: [1345, 428, .35], baixo: [1057.5, 478, .31], guitarra: [1468, 440, .31] };
const CREW = [['voz', 1150, 445, .44, 3, .35], ['baixo', 663, 505, .46, 1, 1], ['bateria', 838, 502, .34, 0, .6], ['teclas', 1500, 432, .54, 2, .7], ['guitarra', 1705, 425, .46, 4, 1]]
  .map(([n, x, y, k]) => { const im = new Image(); im.onload = () => drawBand(); leve(im, `assets/${n}.avif?v=4`); return { n, im, x, y, k }; });

/* a banda fica parada: é desenhada uma vez, quando a foto chega ou a tela muda de tamanho */
function drawBand() {
  const q = bc.width / BWd; bg.setTransform(1, 0, 0, 1, 0, 0); bg.clearRect(0, 0, bc.width, bc.height); bg.setTransform(q, 0, 0, q, -BX * q, -BY * q);
  const f = mob() && redu();
  for (const m of CREW) { if (!m.im.complete || !m.im.width) continue; const [mx, my, mk] = f ? [1240 + (m.x - 1172) * f, 322 + (m.y - 366) * f, (m.n === 'voz' ? .35 : m.k) * f] : [m.x, m.y - (m.n === 'voz' ? 10 : 38), m.k], s = mk, w = m.im.width * s, h = m.im.height * s; bg.filter = 'none'; bg.drawImage(m.im, mx - w / 2, my - h, w, h); }
}
new ResizeObserver(drawBand).observe(document.body);
/* névoa, feixes, poeira e flare anamórfico */
const fc = $('#fx'), fg2 = fc.getContext('2d'), FW = 640; let FH = 360;
const fog = el('canvas', { width: 256, height: 256 }); (() => {
  const g = fog.getContext('2d'), im = g.createImageData(256, 256), G = {}; const rnd = (x, y, n) => G[n + ',' + x % n + ',' + y % n] ??= Math.random(), sm = t => t * t * (3 - 2 * t);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { let v = 0, a = .5; for (const n of [4, 8, 16, 32]) { const u = x / 256 * n, w = y / 256 * n, i = u | 0, j = w | 0, f = sm(u - i), k = sm(w - j); v += a * ((rnd(i, j, n) * (1 - f) + rnd(i + 1, j, n) * f) * (1 - k) + (rnd(i, j + 1, n) * (1 - f) + rnd(i + 1, j + 1, n) * f) * k); a /= 2; } const o = (y * 256 + x) * 4; im.data[o] = 255; im.data[o + 1] = 52; im.data[o + 2] = 62; im.data[o + 3] = Math.max(0, v - .42) * 420; }
  g.putImageData(im, 0, 0);
})();
const dust = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), z: .3 + Math.random() * .9, p: Math.random() * 9 }));
/* luz de palco: três refletores (esquerda, centro, direita) que trocam de cor devagar, um depois do outro, e varrem de leve a cena.
   Cada cena é [cor esquerda, cor centro, cor direita, força]; a primeira é o vermelho da foto. De tempos em tempos, três clarões curtos:
   menos de três por segundo e longe do branco total, dentro do limite seguro para quem é sensível a luz piscando */
const CENAS = [[[255, 30, 52], [255, 36, 60], [255, 40, 110], .25], [[255, 40, 150], [214, 40, 255], [96, 70, 255], .8], [[255, 138, 30], [255, 60, 40], [255, 40, 130], .75], [[40, 110, 255], [120, 70, 255], [255, 40, 150], .85], [[255, 36, 60], [255, 50, 120], [255, 150, 40], .6], [[20, 190, 230], [60, 100, 255], [190, 50, 255], .85]];
const pc = $('#palcoLuz'), pg = pc.getContext('2d'), luzes = CENAS[0].slice(0, 3).map(c => c.slice()), DURA = 9; let forcaLuz = .25, palcoT = 0, estrobo = 24, clarao = 0;
function drawPalco(dt) {
  palcoT += Math.max(0, dt); const k = Math.floor(palcoT / DURA), p = palcoT % DURA, a = CENAS[k % CENAS.length], b = CENAS[(k + 1) % CENAS.length], sua = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  for (let i = 0; i < 3; i++) { const f = sua((p - 4 - i * .7) / 3.4); for (let c = 0; c < 3; c++) luzes[i][c] = a[i][c] + (b[i][c] - a[i][c]) * f; } forcaLuz = a[3] + (b[3] - a[3]) * sua((p - 4) / 4.5);
  /* clarões: 0,42 s entre um e outro */
  const e = palcoT - estrobo; clarao = 0; if (e >= 0) { for (let i = 0; i < 3; i++) { const q = e - i * .42; if (q >= 0) clarao = Math.max(clarao, Math.exp(-q * 13) * (1 - i * .12)); } if (e > 1.6) estrobo = palcoT + 26 + Math.random() * 18; }
  const w = pc.width, h = pc.height; pg.globalCompositeOperation = 'source-over'; pg.clearRect(0, 0, w, h);
  [[.12, .30], [.55, .16], [.94, .34]].forEach(([x, y], i) => { const cx = w * (x + Math.sin(palcoT * (.21 + i * .04) + i * 2) * .07), cy = h * (y + Math.sin(palcoT * .17 + i) * .06), r = w * .5, g = pg.createRadialGradient(cx, cy, 0, cx, cy, r), c = luzes[i].map(Math.round).join(); g.addColorStop(0, `rgba(${c},${forcaLuz})`); g.addColorStop(.55, `rgba(${c},${forcaLuz * .72})`); g.addColorStop(1, `rgba(${c},0)`); pg.fillStyle = g; pg.fillRect(0, 0, w, h); });
}
function drawFx(T, dt, live) {
  drawPalco(dt);
  FH = Math.round(FW * H / W); if (fc.height !== FH) { fc.width = FW; fc.height = FH; }
  const g = fg2, e = live ? .35 + kick * .65 : .45; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, FW, FH); g.globalCompositeOperation = 'lighter';
  const pf = FH * 1.1; for (const [sp, al, yo] of [[9, .34, .12], [-15, .24, .42]]) { g.globalAlpha = al * (.75 + e * .4); const o = ((T * sp) % (pf * 1.6) + pf * 1.6) % (pf * 1.6); for (let x = o - pf * 1.6; x < FW; x += pf * 1.6) g.drawImage(fog, x, FH * yo, pf * 1.6, pf * .75); }
  for (let i = 0; i < 6; i++) { const x0 = FW * (.08 + i * .17), a = Math.sin(T * (.22 + i * .05) + i * 2.1) * .42, L = FH * .85, s = .05 + lv[i] * .05, gr = g.createLinearGradient(x0, 0, x0 + a * L, L), c = luzes[i >> 1].map(Math.round).join(); gr.addColorStop(0, `rgba(${c},${.34 * (.4 + lv[i])})`); gr.addColorStop(1, `rgba(${c},0)`); g.globalAlpha = 1; g.fillStyle = gr; g.beginPath(); g.moveTo(x0 - 2, -4); g.lineTo(x0 + 2, -4); g.lineTo(x0 + (a + s) * L, L); g.lineTo(x0 + (a - s) * L, L); g.fill(); }
  /* a cor dos refletores também acende os brilhos; o clarão é um banho rápido de luz fria vindo do alto */
  for (const [i, x] of [[0, .06], [2, .96]]) { const r = FW * .46, g3 = g.createRadialGradient(FW * x, FH * .12, 0, FW * x, FH * .12, r), c = luzes[i].map(Math.round).join(); g3.addColorStop(0, `rgba(${c},.30)`); g3.addColorStop(1, `rgba(${c},0)`); g.globalAlpha = 1; g.fillStyle = g3; g.fillRect(0, 0, FW, FH); }
  if (clarao > .01) { const g4 = g.createLinearGradient(0, 0, 0, FH); g4.addColorStop(0, 'rgba(214,226,255,.46)'); g4.addColorStop(.6, 'rgba(214,226,255,.20)'); g4.addColorStop(1, 'rgba(214,226,255,0)'); g.globalAlpha = clarao; g.fillStyle = g4; g.fillRect(0, 0, FW, FH); }
  for (const d of dust) { d.y -= dt * .018 * d.z; d.x += dt * .012 * Math.sin(T * .4 + d.p); if (d.y < 0) { d.y = 1; d.x = Math.random(); } g.globalAlpha = (.18 + .3 * Math.sin(T * 1.3 + d.p) ** 2) * d.z; g.fillStyle = '#ffb3a0'; g.fillRect(d.x * FW, d.y * FH, d.z * 1.5, d.z * 1.5); }
  const fy = FH * (mob() ? .47 : .46), fx = FW * .66, fl = g.createLinearGradient(0, 0, FW, 0); fl.addColorStop(0, 'rgba(255,30,50,0)'); fl.addColorStop(Math.max(.1, Math.min(.9, fx / FW)), 'rgba(255,150,140,1)'); fl.addColorStop(1, 'rgba(255,30,50,0)');
  g.fillStyle = fl; g.globalAlpha = .1 + .6 * (live ? kick : .12); g.fillRect(0, fy, FW, 1.2); g.globalAlpha *= .22; g.fillRect(0, fy - 5, FW, 11); g.globalAlpha = 1;
}

/* ---------- quadro a quadro ---------- */
const fq = new Uint8Array(1024), tm = new Uint8Array(2048);
let last = performance.now(), kick = 0, cs = -1;
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now; const T = now / 1000, live = S.playing && S.an;
  if (S.an) { S.an.getByteFrequencyData(fq); S.an.getByteTimeDomainData(tm); }
  if (live) while (S.queue.length && S.queue[0].t <= S.ctx.currentTime) { const q = S.queue.shift(); if (cs >= 0) for (const k in cells) cells[k][cs].classList.remove('now'); cs = q.st; for (const k in cells) cells[k][cs].classList.add('now'); $('#lines').style.setProperty('--s', cs); pulsa(cs); if (q.vir >= 0 || tocando >= 0 || S.pedida >= 0) mostraVirada(q.vir, cs); if (rackSeen) q.bat.forEach(k => bate(k, cs)); if (q.k || S.hasFile && cs % 4 === 0) kick = 1; if (q.hit) kick = 1.7; }
  else if (cs >= 0) { for (const k in cells) cells[k][cs].classList.remove('now'); cs = -1; $('#lines').style.setProperty('--s', -9); }
  kick *= Math.exp(-dt * 7);
  if (rackSeen) scope(dt);
  requestAnimationFrame(frame);
}
/* letreiro: atravessa o analisador acendendo as próprias células dele. Fonte 5x7, um número por linha */
const FONT = { B: [30, 17, 17, 30, 17, 17, 30], A: [14, 17, 17, 31, 17, 17, 17], N: [17, 25, 25, 21, 19, 19, 17], D: [30, 17, 17, 17, 17, 17, 30], S: [15, 16, 16, 14, 1, 1, 30], O: [14, 17, 17, 17, 17, 17, 14], R: [30, 17, 17, 30, 20, 18, 17], ' ': [0, 0, 0, 0, 0, 0, 0] };
const SIGN = calm ? 'SONNORA' : 'BANDA SONNORA', EVERY = 24, SPEED = 17; let signT = EVERY - 3;
/* pad do celular: radar. Uma volta da varredura é um compasso; cada batida acesa na grade é um ponto (bumbo no centro, tom na borda).
   O dedo é o alvo: para os lados, filtro; para cima, eco */
let volta = 0, passo = -1; const brilho = {};
function radar(dt, w, h, g) {
  const cx = w / 2, cy = h / 2, R = Math.min(w, h) * .47, d = dpr, arco = (x, y, r, a = 0, b = TAU) => { g.beginPath(); g.arc(x, y, Math.max(.1, r), a, b); }, linha = (x0, y0, x1, y1) => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
  $('#xyhint').style.opacity = 1;
  if (S.playing) { volta += dt * S.P.bpm / 240; if (cs >= 0 && cs !== passo) { let e = cs / 16 - volta % 1; e -= Math.round(e); volta += e * .6; } } else if (!calm) volta += dt / 9; passo = cs;
  const ang = volta * TAU - TAU / 4;
  /* fundo, anéis, mira e marcas dos 16 tempos */
  let f = g.createRadialGradient(cx, cy, 0, cx, cy, R * 1.5); f.addColorStop(0, `rgba(150,16,40,${.34 + kick * .16})`); f.addColorStop(.7, 'rgba(70,6,22,.3)'); f.addColorStop(1, 'rgba(10,2,5,0)'); g.fillStyle = f; g.fillRect(0, 0, w, h);
  g.lineWidth = d; g.strokeStyle = '#ff5a6a'; for (let i = 1; i <= 6; i++) { g.globalAlpha = i === 4 ? .75 : i > 4 ? .13 : .3; arco(cx, cy, R * i / 4); g.stroke(); }
  g.globalAlpha = .3; linha(cx, 0, cx, h); linha(0, cy, w, cy);
  for (let i = 0; i < 64; i++) { const t = i / 64 * TAU - TAU / 4, l = i % 16 ? i % 4 ? .03 : .06 : .1; g.globalAlpha = i % 4 ? .35 : .8; linha(cx + Math.cos(t) * R, cy + Math.sin(t) * R, cx + Math.cos(t) * R * (1 - l), cy + Math.sin(t) * R * (1 - l)); }
  /* varredura com rastro */
  const F = 30, leque = TAU * .28; g.fillStyle = '#ff2f4a'; for (let i = 0; i < F; i++) { g.globalAlpha = .34 * (1 - i / F) ** 2; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R, ang - leque * (i + 1) / F, ang - leque * i / F + .004); g.fill(); }
  g.globalAlpha = .95; g.strokeStyle = '#fff1e8'; g.lineWidth = 1.6 * d; linha(cx, cy, cx + Math.cos(ang) * R, cy + Math.sin(ang) * R);
  /* pontos da batida: acendem quando a varredura passa */
  Object.keys(S.beat).forEach((k, r) => S.beat[k].forEach((v, i) => { const id = k + i; if (v && S.playing && cs === i) brilho[id] = 1; const b = brilho[id] = (brilho[id] || 0) * Math.exp(-dt * 3.2); if (!v) return;
    const t = i / 16 * TAU - TAU / 4, rr = R * (.27 + r * .2), x = cx + Math.cos(t) * rr, y = cy + Math.sin(t) * rr; g.fillStyle = PECAS[k]; if (b > .03) { g.globalAlpha = b * .35; arco(x, y, (3 + b * 8) * d); g.fill(); } g.globalAlpha = .42 + b * .58; arco(x, y, (2 + b * 1.6) * d); g.fill(); }));
  /* onda do som em volta do centro */
  g.globalAlpha = .9; g.strokeStyle = '#fff1e8'; g.lineWidth = 1.5 * d; g.beginPath(); for (let i = 0; i <= 120; i++) { const v = S.an ? (tm[i % 120 * 8] - 128) / 128 : 0, t = i / 120 * TAU, r = R * (.13 + v * .11 * Math.sin(Math.PI * (i % 120) / 120)); g.lineTo(cx + Math.cos(t) * r, cy + Math.sin(t) * r); } g.stroke();
  /* nomes dos eixos */
  g.globalAlpha = 1;
  /* alvo */
  if (cur) trail.push({ ...cur }); if (trail.length > (cur ? 22 : 0)) trail.shift();
  trail.forEach((p, i) => { g.globalAlpha = (i + 1) / trail.length * .4; g.fillStyle = '#ff2f3f'; arco(p.x * w, (1 - p.y) * h, (2 + i * .3) * d); g.fill(); });
  if (cur) { const x = cur.x * w, y = (1 - cur.y) * h, p = performance.now() / 700 % 1; g.strokeStyle = '#fff1e8'; g.lineWidth = d; g.globalAlpha = .55; linha(x, 0, x, h); linha(0, y, w, y); g.lineWidth = 2 * d; g.globalAlpha = 1; arco(x, y, 13 * d); g.stroke(); g.globalAlpha = 1 - p; arco(x, y, (13 + p * 26) * d); g.stroke(); g.globalAlpha = 1; g.fillStyle = '#fff1e8'; arco(x, y, 4.5 * d); g.fill(); }
  g.globalAlpha = 1;
}
function scope(dt) {
  const w = xyc.width, h = xyc.height, g = xg; g.clearRect(0, 0, w, h);
  if (w < h * 1.6) return radar(dt, w, h, g);
  const n = 72, bw = w / n, rh = h / 17, cols = SIGN.length * 6 - 1, pass = calm ? 6 : (n + cols) / SPEED;
  signT += dt; if (signT > EVERY + pass) signT = 0; const sign = signT >= EVERY; $('#xyhint').style.opacity = sign ? 0 : 1;
  g.globalAlpha = sign ? .5 : 1; for (let i = 0; i < n; i++) { const v = S.an ? fq[Math.floor(2 * Math.pow(300, i / n))] / 255 : 0, c = Math.round(v * 16); for (let r = 0; r < c; r++) { g.fillStyle = r > 11 ? '#ff2f3f' : r > 6 ? '#a30f24' : '#56081a'; g.fillRect(i * bw + 1, h - (r + 1) * h / 17, bw - 3, h / 17 - 3); } }
  if (sign) {
    const x0 = calm ? (n - cols) >> 1 : n - Math.floor((signT - EVERY) * SPEED), rp = bw > rh * 1.4 ? 2 : 1, y0 = rp > 1 ? 1 : 3; g.globalAlpha = 1; g.fillStyle = '#fff1e8';
    for (let i = 0; i < SIGN.length; i++) for (let c = 0; c < 5; c++) { const x = x0 + i * 6 + c; if (x < 0 || x >= n) continue; FONT[SIGN[i]].forEach((b, r) => { if (b >> (4 - c) & 1) for (let q = 0; q < rp; q++) g.fillRect(x * bw + 1, (y0 + r * rp + q) * rh, bw - 3, rh - 3); }); }
    g.globalAlpha = .3;
  }
  g.strokeStyle = '#fff1e8'; g.lineWidth = 2.5 * dpr; g.beginPath(); for (let i = 0; i < 700; i++) { const v = S.an ? (tm[i * 2] - 128) / 128 : 0; g.lineTo(i / 699 * w, h * .45 - v * h * .42); } g.stroke(); g.globalAlpha = 1;
  if (cur) trail.push({ ...cur }); if (trail.length > (cur ? 26 : 0)) trail.shift();
  trail.forEach((p, i) => { g.globalAlpha = (i + 1) / trail.length * .6; g.strokeStyle = '#ff2f3f'; g.lineWidth = 3 * dpr; g.beginPath(); g.arc(p.x * w, (1 - p.y) * h, (6 + i * 1.3) * dpr, 0, TAU); g.stroke(); }); g.globalAlpha = 1;
  if (cur) { g.strokeStyle = '#fff1e8'; g.lineWidth = dpr; g.beginPath(); g.moveTo(cur.x * w, 0); g.lineTo(cur.x * w, h); g.moveTo(0, (1 - cur.y) * h); g.lineTo(w, (1 - cur.y) * h); g.stroke(); }
}
/* topo parado: letras, luzes e névoa são desenhadas uma vez e de novo só quando a janela muda de tamanho */
function drawTopo() { size(); sprite(); lg.setTransform(dpr, 0, 0, dpr, 0, 0); lg.clearRect(0, 0, W, H); lg.drawImage(spr, (W - lw) / 2 + (mob() || emPe() ? 0 : W * .033), top0, lw, lw * 242 / 1524); hero.style.setProperty('--kick', .3); drawFx(4, 0, false); }
new ResizeObserver(drawTopo).observe(hero);
requestAnimationFrame(frame);

/* ---------- cartão para compartilhar ---------- */
const photo = leve(new Image(), 'assets/hero.avif?v=2');
async function card(w, h) {
  await Promise.all([photo, ...CREW.map(m => m.im)].map(i => i.decode())); await Promise.all(['700 90px Antonio', '400 40px Antonio', '400 37px "Hanken Grotesk"'].map(f => document.fonts.load(f)));
  const c = el('canvas', { width: w, height: h }), g = c.getContext('2d'), tall = h > w, q = tall ? 1.36 : .84, cx = tall ? 1255 : 1235, by = tall ? 895 : 430, X = x => w / 2 + (x - cx) * q, Y = y => by + (y - 430) * q;
  const shot = () => g.drawImage(photo, X(0), Y(0), 2000 * q, 1118 * q), fill = (s, y = 0, k = h) => { g.fillStyle = s; g.fillRect(0, y, w, k); }, grad = (y0, y1, ...st) => { const l = g.createLinearGradient(0, y0, 0, y1); st.forEach(([o, s]) => l.addColorStop(o, s)); return l; };
  fill('#150308'); shot(); fill(grad(Y(0), Y(260), [0, '#150308'], [1, '#15030800']), 0, Y(260));
  const gl = g.createRadialGradient(w / 2, by * .55, 0, w / 2, by * .55, w * .62); gl.addColorStop(0, '#ff1c34b0'); gl.addColorStop(1, '#ff1c3400'); g.globalCompositeOperation = 'screen'; fill(gl); g.globalCompositeOperation = 'source-over';
  const keep = lv.slice(); [.25, .5, .35, .6, .4, .55].forEach((v, i) => lv[i] = v); sprite(); keep.forEach((v, i) => lv[i] = v);
  const lwd = w * (tall ? .93 : .86); g.drawImage(spr, (w - lwd) / 2, tall ? 64 : 30, lwd, lwd * 242 / 1524);
  for (const m of CREW) { const [mx, my, mk] = tall ? (m.n === 'voz' ? [1262, 385, .375] : MOB[m.n]) : m.n === 'voz' ? [m.x, m.y, .37] : [m.x, m.y, m.k * .9], iw = m.im.width * mk * q, ih = m.im.height * mk * q; g.drawImage(m.im, X(mx) - iw / 2, Y(my) - ih, iw, ih); }
  g.save(); g.beginPath(); [[24.8, 36.4], [99.3, 28.2], [100, 28.2], [100, 100], [0, 100], [0, 56], [1.2, 55]].forEach(([x, y]) => g.lineTo(X(x * 20), Y(y * 11.18))); g.clip(); shot(); g.restore();
  fill(grad(by - 40 * q, h, [0, '#08020400'], [tall ? .42 : .5, '#080204d0'], [1, '#080204']), by - 40 * q);
  /* apresentação da banda */
  const pad = tall ? 64 : 48, text = (s, y, px, color, f = 'Antonio', wt = 400) => { const fit = () => g.font = `${wt} ${px}px "${f}"`; fit(); const larg = g.measureText(s).width; if (larg > w - 2 * pad) { px *= (w - 2 * pad) / larg; fit(); } g.fillStyle = color; g.fillText(s, pad, y); }; g.textBaseline = 'alphabetic'; g.shadowColor = '#000c'; g.shadowBlur = 18;
  if (tall) { text('80s synth pop, ao vivo', h - 150, 128, '#fff1e8', 'Antonio', 700); text('A noite em que todo mundo volta para a melhor época de suas vidas.', h - 74, 47, '#86eb19'); }
  else { text('80s synth pop, ao vivo', h - 112, 90, '#fff1e8', 'Antonio', 700); text('A noite em que todo mundo volta para a melhor época de suas vidas.', h - 52, 37, '#86eb19'); }
  g.shadowBlur = 0;
  return c;
}
window.sonnoraCard = card; // gera a prévia do link: assets/compartilhar.jpg
const dlg = $('#share'), link = () => cfg.url || location.origin + location.pathname, MSG = 'Conheça a Sonnora, banda de synth pop dos anos 80 ao vivo:';
let cardFile = null, cardURL = '';
$('#shareBtn').onclick = async () => {
  const st = $('#shareMsg'); st.textContent = 'Montando o cartão…'; cardFile = null; $('#cardImg').hidden = true; $('#shSend').disabled = true; dlg.showModal();
  try {
    const b = await new Promise(async (ok, no) => { try { (await card(1080, 1350)).toBlob(x => x ? ok(x) : no(), 'image/jpeg', .92); } catch (e) { no(e); } });
    cardFile = new File([b], 'banda-sonnora.jpg', { type: 'image/jpeg' }); URL.revokeObjectURL(cardURL); cardURL = URL.createObjectURL(b);
    $('#cardImg').src = cardURL; $('#cardImg').hidden = false; st.textContent = 'Envie esse cartão para quem curte o melhor dos anos 80 ao vivo!';
  } catch { st.textContent = 'O cartão não carregou, mas o link pode ser enviado.'; }
  $('#shSend').disabled = false;
};
// abre o compartilhamento do aparelho; onde ele não existe, baixa o cartão e copia o link
$('#shSend').onclick = async () => {
  const st = $('#shareMsg'), u = link(), data = { title: 'Banda Sonnora', text: `${MSG} ${u}` }; if (cardFile && navigator.canShare?.({ files: [cardFile] })) data.files = [cardFile];
  if (navigator.share && (data.files || !cardFile)) try { return await navigator.share(data); } catch (e) { if (e.name === 'AbortError') return; }
  let copied = true; try { await navigator.clipboard.writeText(`${MSG} ${u}`); } catch { copied = false; }
  if (cardFile) el('a', { href: cardURL, download: cardFile.name }).click();
  st.textContent = (cardFile ? 'Cartão baixado. ' : '') + (copied ? 'Link copiado: é só colar na conversa.' : `Copie o link: ${u}`);
};
$('#shClose').onclick = () => dlg.close(); dlg.onclick = e => { if (e.target === dlg) dlg.close(); };

/* ---------- repertório ---------- */
/* ---------- estrada à noite, na seção do synth ---------- */
(() => {
  const still = true; /* a estrada é um cenário parado; false faz ela andar de novo */
  const rc = $('#road'), r2 = rc.getContext('2d'); const dashEl = $('.rack'); let near = false; let RW = 0, RH = 0, HZ = 0, RD = 0, Z0 = 1, city = null, dist = 0, push = 0, prevT = 0;
  const rnd = S.rng(1984), towers = Array.from({ length: 46 }, (_, i) => ({ x: i / 45 + (rnd() - .5) * .02, w: .014 + rnd() * .026, h: .16 + rnd() * .5 * (1 - Math.abs(i / 45 - .5) * .9), s: rnd() * 1e6 | 0 })), stars = Array.from({ length: 70 }, () => [rnd(), rnd() * .8, rnd()]);
  const roadSize = () => {
    const d = Math.min(devicePixelRatio || 1, 2); RW = rc.clientWidth; RH = rc.clientHeight; if (!RW || !RH) return; const top = dashEl.offsetTop || RH * (RH > RW ? .61 : .5); /* no celular o equipamento fica guardado até a tela cheia */ HZ = top * .76; RD = top * .6; Z0 = RD / (RH - HZ); rc.width = RW * d; rc.height = RH * d; r2.setTransform(d, 0, 0, d, 0, 0);
    city = el('canvas', { width: RW * d, height: RH * d }); const c = city.getContext('2d'); c.scale(d, d); const hz = HZ, sky = c.createLinearGradient(0, 0, 0, hz); sky.addColorStop(0, '#070103'); sky.addColorStop(.55, '#2a0510'); sky.addColorStop(1, '#c21a2c'); c.fillStyle = sky; c.fillRect(0, 0, RW, RH);
    for (const [x, y, v] of stars) { c.fillStyle = `rgba(255,225,215,${.15 + v * .5})`; c.fillRect(x * RW, y * hz * .7, 1.3, 1.3); }
    const glow = c.createRadialGradient(RW / 2, hz, 0, RW / 2, hz, RW * .42); glow.addColorStop(0, 'rgba(255,96,70,.75)'); glow.addColorStop(1, 'rgba(255,40,50,0)'); c.fillStyle = glow; c.fillRect(0, 0, RW, hz);
    for (const b of towers) { const x = b.x * RW, w = Math.max(9, b.w * RW), th = b.h * hz * (dashEl.offsetTop || RW > RH ? .8 : .44), q = S.rng(b.s); c.fillStyle = '#0b0205'; c.fillRect(x - w / 2, hz - th, w, th); for (let y = hz - th + 5; y < hz - 5; y += 6) for (let k = x - w / 2 + 3; k < x + w / 2 - 4; k += 5) if (q() > .66) { c.fillStyle = q() > .3 ? 'rgba(255,190,120,.62)' : 'rgba(255,70,80,.75)'; c.fillRect(k, y, 2, 2.6); } }
    c.fillStyle = '#060103'; c.fillRect(0, hz, RW, RH - hz); road();
  };
  const road = () => {
    if (!city) return; const c = r2, hz = HZ, cx = RW / 2, D = RD, half = Math.max(RW * .42, 260), Y = z => hz + D / z, X = (x, z) => cx + x * half / z; c.globalCompositeOperation = 'source-over'; c.drawImage(city, 0, 0, RW, RH);
    const as = c.createLinearGradient(0, hz, 0, RH); as.addColorStop(0, '#5c0f1b'); as.addColorStop(.25, '#1c070c'); as.addColorStop(1, '#0c0507'); c.fillStyle = as; c.beginPath(); c.moveTo(X(-1.6, 40), Y(40)); c.lineTo(X(1.6, 40), Y(40)); c.lineTo(X(1.6, Z0), RH); c.lineTo(X(-1.6, Z0), RH); c.fill();
    const strip = (x, w, z0, z1, col) => { z0 = Math.max(Z0, z0); if (z1 <= z0) return; c.fillStyle = col; c.beginPath(); c.moveTo(X(x - w, z0), Y(z0)); c.lineTo(X(x + w, z0), Y(z0)); c.lineTo(X(x + w, z1), Y(z1)); c.lineTo(X(x - w, z1), Y(z1)); c.fill(); };
    for (const s of [-1, 1]) strip(s * 1.45, .022, Z0, 40, '#ffd9c8'); for (let i = 0; i < 13; i++) { const z = i * 3 - dist % 3; for (const x of [-.48, .48]) strip(x, .02, z, z + 1.3, '#fff1e8'); }
    c.globalCompositeOperation = 'lighter';
    for (let i = 11; i >= 0; i--) { const z = i * 3.2 + 3.2 - dist % 3.2 + .35; for (const s of [-1, 1]) { const x = X(s * 1.95, z), y = Y(z), t = y - RD * 2 / z, arm = X(s * 1.55, z), k = 1 / z; c.globalAlpha = Math.min(1, z / 1.4); c.strokeStyle = '#4a1a20'; c.lineWidth = Math.max(1, 7 * k); c.beginPath(); c.moveTo(x, y); c.lineTo(x, t); c.lineTo(arm, t - 4 * k); c.stroke(); const R = 90 * k + 3, gl = c.createRadialGradient(arm, t, 0, arm, t, R); gl.addColorStop(0, '#fff0d8'); gl.addColorStop(.18, 'rgba(255,170,90,.8)'); gl.addColorStop(1, 'rgba(255,90,40,0)'); c.fillStyle = gl; c.fillRect(arm - R, t - R, R * 2, R * 2); } }
    c.globalAlpha = 1; for (const [x, z0, a] of [[-.95, 9, .7], [0, 14, 1.1], [.96, 6.4, .5]]) { const z = z0 + Math.sin(dist * .045 * a + x * 4) * 1.6; for (const s of [-1, 1]) { const px = X(x + s * .17, z), py = Y(z) - RD * .16 / z, R = 34 / z + 2, gl = c.createRadialGradient(px, py, 0, px, py, R); gl.addColorStop(0, '#ffd0c8'); gl.addColorStop(.3, 'rgba(255,30,40,.95)'); gl.addColorStop(1, 'rgba(255,0,30,0)'); c.fillStyle = gl; c.fillRect(px - R, py - R, R * 2, R * 2); } }
  };
  const drive = t => { const dt = Math.min(.05, (t - prevT) / 1000 || 0); prevT = t; push += ((S.playing ? .5 + kick : 0) - push) * Math.min(1, dt * 3); dist += dt * (34 + push * 80) * .075; road(); };
  const ro = new ResizeObserver(roadSize); ro.observe(rc); ro.observe(dashEl);
  /* a estrada roda na seção do synth e acelera com a música que a pessoa toca */
  const ride = t => { if (!near) return; drive(t); requestAnimationFrame(ride); };
  new IntersectionObserver(e => { const v = e.at(-1).isIntersecting; if (v && !near && !still) { near = true; requestAnimationFrame(ride); } else if (!v) near = false; }).observe($('#synth'));
})();
/* o ícone de compartilhar fica sempre na tela; no celular, só depois da hero, para não cobrir o texto */
new IntersectionObserver(e => $('#shareBtn').classList.toggle('top', e.at(-1).isIntersecting), { rootMargin: '-15% 0px -60% 0px' }).observe($('#topo'));
/* ---------- instagram: perfil incorporado pelo próprio Instagram, carregado só quando a seção se aproxima ---------- */
(() => {
  const user = (cfg.instagram || '').replace(/[^\w.]/g, ''), crt = $('#crt'), IG = 'https://www.instagram.com'; if (!user && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return;
  $('#instagram').hidden = false; if (!user) { crt.append(el('div', { className: 'bars' }, el('p', { textContent: 'Falta o @ da banda' }))); return; }
  $('#igCh').textContent = `@${user}`;
  const data = (window.SONNORA_POSTS || []).filter(p => /\/(?:p|reel)\/[\w-]+/.test(p.link)).slice(0, 12), posts = data.map(p => /\/(?:p|reel)\/([\w-]+)/.exec(p.link)[1]);
  if (!posts.length) { // sem lista: mostra o perfil do Instagram como ele é
    const fr = el('iframe', { title: `Posts de @${user} no Instagram`, scrolling: 'no' }); crt.append(fr); // já ocupa o espaço final, sem empurrar a página
    new IntersectionObserver((e, o) => { if (!e.some(x => x.isIntersecting)) return; o.disconnect(); fr.src = `${IG}/${user}/embed/`; crt.classList.add('on'); }, { rootMargin: '500px' }).observe($('#instagram'));
    return;
  }
  /* cada post é o quadro oficial do Instagram (400 px de largura). Cabeçalho de 54 px; cabeçalho e rodapé somam 208 px */
  const BW = 400, TOP = 54, EXTRA = 208, frames = new Map(), all = $('#tvAll'), prev = $('#tvPrev'), next = $('#tvNext'), label = $('#igCh'); let at = -1, shot = null, osdT;
  const fit = (box, f) => {
    const w = box.clientWidth, h = box.clientHeight, H = f.H || 608; if (!w) return; let s, x, y;
    if (box === shot) { // primeiro o post inteiro; depois cresce até ficar só o vídeo (faixa de 281 px no meio do quadro)
      const low = w < 480 ? 50 : 0, big = box.classList.contains('full'), mh = H - EXTRA, vw = Math.min(BW, mh * 9 / 16), vis = H - 110;
      s = big ? Math.min(w / vw, (h - low) / mh) : Math.min(w / BW, (h * .94 - low) / vis); x = (w - BW * s) / 2; y = big ? (h - low - mh * s) / 2 - TOP * s : Math.max(h * .03, (h - low - vis * s) / 2);
      f.style.clipPath = big ? `inset(${TOP}px ${(BW - vw) / 2}px ${H - TOP - mh}px)` : 'inset(0 0 110px)';
    } else { const mh = H - EXTRA; s = Math.max(w / (box.dataset.v ? 280 : BW), h / mh) * 1.015; x = (w - BW * s) / 2; y = (h - mh * s) * .35 - TOP * s; }
    f.style.height = H + 'px'; f.style.transform = `translate(${x}px,${y}px) scale(${s})`;
  };
  const frame = (code, box, n) => {
    const f = el('iframe', { title: `Post ${n} da Banda Sonnora no Instagram`, scrolling: 'no', allow: 'autoplay; encrypted-media; fullscreen; picture-in-picture; web-share' }); f.allowFullscreen = true; f.src = `${IG}/p/${code}/embed/`; box.append(f); frames.set(f, box); fit(box, f);
    f.onload = () => setTimeout(() => box.classList.add('ok'), 2500); return f; // o normal é aparecer antes, quando chega a altura
  };
  addEventListener('message', e => { if (e.origin !== IG) return; for (const [f, box] of frames) if (f.contentWindow === e.source) try { const d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data, h = +d.details?.height; if (d.type === 'MEASURE' && h > 260 && h < 1600) { f.H = h; fit(box, f); box.classList.add('ok'); } } catch {} });
  /* canal: só a capa e um play discreto. O vídeo é pedido no clique e entra por cima da capa quando o primeiro quadro está pronto. Se o endereço venceu, entra o quadro do Instagram */
  const avisa = on => dispatchEvent(new CustomEvent('tv:video', { detail: on }));
  /* o que mais demora é abrir a conexão com o servidor do Instagram: ela é aberta antes do clique, sem baixar o vídeo */
  const liga = i => { if (!/^http/.test(data[i]?.video || '')) return; const l = el('link', { rel: 'preconnect', href: new URL(data[i].video).origin }); document.head.append(l); setTimeout(() => l.remove(), 9000); };
  const capa = (i, box) => { liga(i);
    const bt = el('button', { type: 'button', className: 'tvplay', ariaLabel: `Assistir ao vídeo ${i + 1}` }); bt.innerHTML = '<span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg></span>'; box.classList.add('ok');
    if (data[i].capa) { const g = el('img', { alt: '', decoding: 'sync', src: data[i].capa }); g.onerror = () => g.remove(); box.append(g); } box.append(bt); let v = null;
    const oficial = () => { v?.remove(); v = null; avisa(false); bt.remove(); box.classList.remove('ok', 'tv-puxa'); frame(posts[i], box, i + 1); grow(box); };
    let quer = false, vezes = 0, relogio = 0;
    /* mouse na tela da TV: busca só o começo do arquivo. No clique, o resto */
    const prepara = tudo => { if (v || !data[i].video) return; v = el('video', { src: videoLeve(data[i].video), loop: true, playsInline: true, preload: tudo ? 'auto' : 'metadata' }); v.setAttribute('aria-label', `Vídeo ${i + 1} da Banda Sonnora`); const eu = v;
      v.onplaying = () => { if (shot !== box) return; clearInterval(relogio); box.classList.remove('tv-puxa'); box.classList.add('tv-roda', 'tv-vivo'); bt.ariaLabel = 'Pausar o vídeo'; avisa(true); };
      v.onwaiting = () => shot === box && quer && box.classList.add('tv-puxa'); v.onpause = () => { if (shot !== box || !v.currentTime) return; box.classList.remove('tv-roda', 'tv-puxa'); bt.ariaLabel = 'Continuar o vídeo'; avisa(false); };
      v.onerror = () => { if (/\.av1\.mp4/.test(eu.src) && v === eu) { videoLeve.nao = true; eu.src = data[i].video; if (quer) sound(eu); return; } shot === box && v === eu && (quer ? oficial() : (v.remove(), v = null)); }; bt.before(v); };
    bt.onpointerenter = e => e.pointerType === 'mouse' && prepara(false);
    bt.onclick = () => { if (quer && v) return v.paused ? sound(v) : v.currentTime ? v.pause() : 0; if (!data[i].video) return oficial(); quer = true; prepara(true); v.preload = 'auto'; box.classList.add('tv-puxa'); avisa(true); sound(v);
      /* conexão presa: em 4 s sem resposta, tenta por outra */
      relogio = setInterval(() => { if (shot !== box || !v || v.readyState > 0 || ++vezes > 3) return clearInterval(relogio); v.load(); sound(v); }, 4000); };
    return bt;
  };
  /* ao sair do canal, o vídeo é solto de verdade: sem isso o navegador segue baixando */
  const solta = () => { if (!shot) return; for (const [f, box] of frames) if (box === shot) frames.delete(f); const v = $('video', shot), s = shot; shot = null; s.remove(); if (v) { v.onerror = v.onpause = null; v.pause(); v.removeAttribute('src'); v.load(); avisa(false); } };
  const grow = now => { if (shot !== now) return; if (!now.classList.contains('ok')) return setTimeout(grow, 150, now); setTimeout(() => { if (shot !== now) return; now.classList.add('full'); frames.forEach((b, f) => b === now && fit(b, f)); }, 900); };
  let view = false;
  const sound = v => { if (S.playing) { S.stop(); ui(); } v.play().catch(e => { if (e.name === 'AbortError') return; v.muted = true; v.play().catch(() => {}); }); };
  /* mural parado, só com as capas: nenhum vídeo é baixado até o visitante escolher um. Fora da tela, o do canal pausa */
  const sync = () => { const s = shot && $('video', shot); if (s && !view) s.pause(); };
  /* link na barra: sempre a página da banda no Instagram */
  function insta(i) { const a = $('#igLink'); a.href = `${IG}/${user}/`; a.innerHTML = '<svg class="iglogo" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5.2"/><circle cx="12" cy="12" r="4.1"/><circle cx="17.1" cy="6.9" r="1.25" fill="currentColor" stroke="none"/></svg>'; a.append('@' + user); a.ariaLabel = `Abrir a página da banda no Instagram, @${user}`; const off = crt.classList.contains('off'); a.hidden = false; $('#igCh').hidden = i < 0 && !off; }
  insta(-1);
  crt.classList.add('wall'); const mural = el('div', { className: 'mural' }); crt.append(mural);
  const cells = posts.map((c, i) => { const box = el('div', { className: 'cell' }, el('button', { type: 'button', innerHTML: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>', ariaLabel: `Tocar o vídeo ${i + 1} na TV`, onpointerenter: () => liga(i), onclick: () => tune(i, true) })); if (data[i].tipo === 'video') box.dataset.v = 1; mural.append(box); return box; });
  const ICO = { v: 'M7 4v16l13-8z', c: 'M12 21C5 15.500 2.500 12.500 2.500 8.800A5 5 0 0 1 12 6.600a5 5 0 0 1 9.500 2.200C21.500 12.500 19 15.500 12 21z', m: 'M12 3C6.500 3 2.500 6.600 2.500 11c0 2.500 1.300 4.700 3.400 6.200L5 21.500l4.600-2.700c.8.2 1.600.2 2.400.2 5.500 0 9.500-3.600 9.500-8S17.500 3 12 3z' };
  const stats = p => { const d = el('div', { className: 'st' }); [[p.views, 'v', 'visualizações', 'visualização'], [p.curtidas, 'c', 'curtidas', 'curtida'], [p.comentarios, 'm', 'comentários', 'comentário']].forEach(([n, k, t, t1]) => { if (n === '' || n == null) return; const r = el('p'); r.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICO[k]}"/></svg>`; r.append(el('b', { textContent: n }), el('span', { textContent: +n === 1 ? t1 : t })); d.append(r); }); return d; };
  /* seletor: 0 é o mural, os outros são os posts */
  const ch = $('#tvCh'), cor = $('#tvCor'), pw = $('#tvPw'), pos = posts.length + 1, marks = Array.from({ length: pos }, (_, i) => { const b = el('b', { textContent: i || '•' }), a = i / pos * TAU; b.style.left = 50 + Math.sin(a) * 41 + '%'; b.style.top = 50 - Math.cos(a) * 41 + '%'; ch.append(b); return b; }); let turn = 0;
  const dial = () => { const t = (at + 1) / pos * 360; turn += ((t - turn) % 360 + 540) % 360 - 180; ch.style.setProperty('--a', turn + 'deg'); marks.forEach((b, i) => b.classList.toggle('on', i === at + 1)); };
  const power = on => { if (on === !crt.classList.contains('off')) return; crt.classList.toggle('off', !on); press(pw, on); $('.dot', crt)?.remove(); mural.inert = !on; if (!on) crt.append(el('div', { className: 'dot' })); label.textContent = on ? `@${user}` : 'Desligada'; insta(-1); };
  pw.onclick = () => { if (crt.classList.contains('off')) power(true); else { if (at >= 0) tune(-1); power(false); } sync(); };
  ch.onclick = () => tune(at + 1 < posts.length ? at + 1 : -1);
  const CORES = [['', 'Cor', 'normal', 0], ['vivo', 'Vivo', 'viva', 60], ['pb', 'P&B', 'preto e branco', -60]]; let ci = 0;
  cor.onclick = () => { ci = (ci + 1) % 3; const [k, t, n, a] = CORES[ci]; crt.dataset.cor = k; $('#corT').textContent = t; cor.ariaLabel = `Cor: ${n}`; cor.style.setProperty('--a', a + 'deg'); };
  $('#tvPan').hidden = false; all.disabled = true;
  const tune = (i, ja) => {
    solta(); const was = at; at = i; const on = i >= 0; power(true); mural.inert = on; mural.style.visibility = on ? 'hidden' : ''; all.disabled = !on; dial(); sync(); $('.osd', crt)?.remove(); label.textContent = on ? `Canal ${i + 1} de ${posts.length}` : `@${user}`; insta(i);
    if (!on) { if (was >= 0 && document.activeElement === all) $('button', cells[was]).focus({ preventScroll: true }); return; }
    shot = el('div', { className: 'shot' }); crt.append(shot); const bt = capa(i, shot); shot.append(stats(data[i])); const o = el('div', { className: 'osd', textContent: `CH ${i + 1}` }); o.setAttribute('aria-hidden', 'true'); crt.append(o); clearTimeout(osdT); osdT = setTimeout(() => o.remove(), 2200); if (mural.contains(document.activeElement) || document.activeElement === document.body) (ja ? bt : next).focus({ preventScroll: true }); bt.click(); /* trocou de canal, o vídeo já toca */
  }; dial();
  all.onclick = () => tune(-1); prev.onclick = () => tune(at > 0 ? at - 1 : posts.length - 1); next.onclick = () => tune((at + 1) % posts.length);
  $('#tv').onkeydown = e => { if (at < 0) return; if (e.key === 'Escape') tune(-1); else if (e.key === 'ArrowRight') next.click(); else if (e.key === 'ArrowLeft') prev.click(); };
  new ResizeObserver(() => frames.forEach((box, f) => fit(box, f))).observe(crt);
  /* carregando: barras de cores até as capas do videowall, ou o do canal, estarem prontos (no máximo 5 s no videowall) */
  { const bars = el('div', { className: 'bars' }); bars.setAttribute('role', 'status'); bars.innerHTML = '<div class="wait"><span class="chomp" aria-hidden="true"><i></i><i></i><b></b></span><span class="wt"></span></div>'; crt.append(bars);
    let late = false, clock = 0; const text = $('.wt', bars);
    const check = () => { const wall = at < 0, busy = !crt.classList.contains('off') && (wall ? !late && cells.some(c => !c.classList.contains('ok')) : !!shot && !shot.classList.contains('ok'));
      const t = !busy ? '' : wall ? 'Carregando a TV' : 'Carregando o vídeo'; if (text.textContent !== t) text.textContent = t; crt.classList.toggle('loading', busy); };
    new MutationObserver(check).observe(crt, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
    new IntersectionObserver((e, o) => { if (!e.at(-1).isIntersecting || clock) return; o.disconnect(); clock = setTimeout(() => { late = true; check(); }, 5000); }).observe(crt);
    check(); }
  new IntersectionObserver(e => { view = e.at(-1).isIntersecting; sync(); }, { threshold: .15 }).observe(crt);
  /* mural: uma miniatura leve por vídeo (NN-mini), pedida assim que a página termina de abrir, para já estar pronta quando a pessoa chega. A capa grande só entra no canal escolhido */
  const enche = () => posts.forEach((c, i) => { const box = cells[i], g = el('img', { alt: '', decoding: 'async' }), local = /^assets\/.*\.webp$/.test(data[i].capa || ''); g.onload = () => box.classList.add('ok'); g.onerror = () => { if (local && /-mini/.test(g.src)) return g.src = data[i].capa; g.remove(); box.classList.add('ok'); };
    if (!data[i].capa) return box.classList.add('ok'); g.fetchPriority = 'high'; g.src = local ? data[i].capa.replace('.webp', '-mini.avif') : data[i].capa; box.prepend(g); });
  let cheio = false; const mostra = () => { if (cheio || document.documentElement.classList.contains('cel')) return; /* no celular a TV não aparece */ cheio = true; enche(); }; document.readyState === 'complete' ? mostra() : addEventListener('load', mostra, { once: true });
  new IntersectionObserver((e, o) => { if (!e.some(x => x.isIntersecting)) return; o.disconnect(); crt.classList.add('on'); mostra(); }, { rootMargin: '500px' }).observe($('#instagram'));
})();
/* contato: canais do config.js e formulário que abre o WhatsApp com o pedido pronto */
{ const zap = String(cfg.whatsapp || '').replace(/\D/g, ''), num = zap.length > 11 ? zap : '', ig = (cfg.instagram || '').replace(/[^\w.]/g, ''), f = $('#ask'), out = $('#askMsg');
  const wa = t => `https://wa.me/${num}?text=${encodeURIComponent(t)}`, OLA = 'Olá, Sonnora! Quero levar a banda para o meu evento.';
  /* Contato do topo abre a conversa direto; sem número em config.js, continua levando ao formulário */
  if (num) Object.assign($('.nav .pilula'), { href: wa(OLA), target: '_blank', rel: 'noopener' });
  $('#ano').textContent = new Date().getFullYear();
  const d = new Date(); f.data.min = new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  f.onsubmit = e => { e.preventDefault(); const v = k => f.elements[k].value.trim();
    if (!num) { out.textContent = ig ? `O WhatsApp ainda não está disponível. Escreva para @${ig} no Instagram.` : 'O WhatsApp ainda não está disponível.'; return; }
    const text = [OLA, `Nome: ${v('nome')}`, `Data: ${v('data') ? v('data').split('-').reverse().join('/') : 'a definir'}`, `Cidade: ${v('cidade')}`, `Evento: ${v('tipo')}`, v('msg') && `Mensagem: ${v('msg')}`].filter(Boolean).join('\n');
    open(wa(text), '_blank', 'noopener'); out.textContent = ''; };
}
})();

/* agenda (agenda.js): marca o próximo show e apaga os que já passaram; com o ano encerrado, mostra tudo igual */
{ const ag = window.SONNORA_AGENDA, box = document.querySelector('#agenda');
  if (ag?.shows.length) {
    const mk = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
    const names = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
    const now = new Date(); now.setHours(0, 0, 0, 0);
    const list = ag.shows.map(([d, place, city]) => { const [day, mon] = d.split('/').map(Number); return { d, mon, place, city, at: new Date(ag.ano, mon - 1, day) }; });
    const next = list.find(s => s.at >= now), months = new Map();
    box.querySelector('h2').textContent = `Agenda ${ag.ano}`;
    /* a linha só existe quando há show pela frente */
    { const p = box.querySelector('p'); if (next) p.textContent = `Próximo show: ${next.d}, ${next.place}, ${next.city}.`; else p.remove(); }
    list.forEach(s => {
      if (!months.has(s.mon)) { const g = mk('details'), sm = mk('summary', '', names[s.mon - 1]), ol = mk('ol'); g.append(sm, ol); months.set(s.mon, g); box.querySelector('.months').append(g); }
      const li = mk('li', s === next ? 'next' : next && s.at < now ? 'past' : ''), t = mk('time', '', s.d.slice(0, 2)); t.dateTime = `${ag.ano}-${s.d.slice(3)}-${s.d.slice(0, 2)}`;
      li.append(t, mk('b', '', s.place), mk('span', '', s.city)); months.get(s.mon).lastChild.append(li);
    });
    /* computador e tablet: todos os meses abertos; celular: abre só o mês do próximo show, ou o primeiro */
    const small = matchMedia('(max-width:760px)'), first = next ? next.mon : list[0].mon;
    const lay = () => months.forEach((g, k) => { g.open = !small.matches || k === first || document.documentElement.classList.contains('cel'); g.firstChild.tabIndex = small.matches ? 0 : -1; });
    months.forEach(g => g.firstChild.addEventListener('click', e => { if (!small.matches) e.preventDefault(); }));
    small.addEventListener('change', lay); lay(); box.hidden = false;
  } }

/* telão: com um .mp4 em takes (config.js), o fundo é esse arquivo do próprio site e o YouTube só entra no play. Sem ele, antes do play passam trechos dos filmes, sem som, em duas camadas: uma mostra a cena, a outra prepara a próxima escondida e entra em fusão.
   Por baixo ficam as imagens de config.js, que abrem na hora e cobrem qualquer espera. Fora da tela, tudo para. No play o texto some e o vídeo começa do início, com som */
{ const sec = document.querySelector('#telao'), box = document.querySelector('#palco'), head = sec.querySelector('header'), play = sec.querySelector('.ouvir'), ui = sec.querySelector('.tl'), $t = c => ui.querySelector('.tl-' + c), pp = $t('play'), bar = $t('bar'), vol = $t('vol'), id = window.SONNORA?.telao;
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches || navigator.connection?.saveData, local = (window.SONNORA?.takes || []).some(x => /\.(mp4|webm)$/i.test(x)), quieto = calm || local;
  const FADE = 1800, HOLD = 14000, CLEAN = 4500, scenes = [36, 113, 228, 168, 66]; /* fusão, tempo de cada cena e tempo escondida até o YouTube recolher os controles, em ms; início de cada cena, em segundos */
  const lay = [...box.querySelectorAll('.filme:not(.take)')].map(el => ({ el, yt: null, ready: false, since: 0, want: false }));
  let front = null, next = null, shownAt = 0, n = 0, vis = false, near = false, show = false, held = false, drag = false, t0 = 0, asked = false, dead = false;
  let custo = 0, carga = 0, pediu = 0; /* ms medidos: do pedido até a cena andar; da página até o primeiro vídeo tocar */
  const cue = (l, at) => { l.want = true; l.since = 0; l.t = Date.now(); l.yt.seekTo(at, true); l.yt.playVideo(); };
  const rest = l => { l.want = false; l.since = 0; if (l.ready) l.yt.pauseVideo(); };
  const other = l => lay[l === lay[0] ? 1 : 0];
  const swap = () => { const old = front; front = next; next = null; shownAt = Date.now();
    if (old) old.el.className = 'filme sob';
    front.el.className = 'filme on'; box.classList.remove('espera');
    setTimeout(() => { if (old && old !== front) { old.el.className = 'filme'; rest(old); } }, FADE + 100); };
  const live = () => front, clock = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  /* tela cheia; onde o navegador não deixa (iPhone), a seção ocupa a janela toda */
  const isFull = () => document.fullscreenElement === sec || sec.classList.contains('cheia');
  const full = on => { const fake = f => { sec.classList.toggle('cheia', f); document.documentElement.classList.toggle('travada', f); $t('full').setAttribute('aria-label', isFull() ? 'Sair da tela cheia' : 'Tela cheia'); };
    if (on) { if (!sec.requestFullscreen) return fake(true); sec.requestFullscreen().catch(() => 0); setTimeout(() => { if (show && document.fullscreenElement !== sec) fake(true); }, 600); }
    else { if (document.fullscreenElement === sec) document.exitFullscreen(); fake(false); } };
  /* ao pausar, retomar ou pular, o YouTube põe um ícone no centro por uns 3 s: uma névoa desfoca esse ponto (na pausa, é o nosso botão que cobre) */
  let hideT = 0; const mask = () => { sec.classList.add('cobre'); clearTimeout(hideT); if (!held) hideT = setTimeout(() => sec.classList.remove('cobre'), 4200); };
  const fill = r => r.style.setProperty('--p', (r.value / r.max * 100 || 0) + '%');
  /* contagem regressiva: aparece se o vídeo não entrar logo após o clique. Começa no número de segundos que ele deve levar, pelo que já foi medido
     nesta visita ou na anterior. Se chegar antes, os números correm; se atrasar, os últimos passam mais devagar e o 1 espera */
  let k = 0, vira = 0, surge = 0; const tela = box.querySelector('.regressiva'), num = tela.querySelector('b');
  const estima = () => { const c = navigator.connection, rede = c?.downlink && c.downlink < 1.5 ? 12000 : c?.downlink < 5 ? 7000 : 4500; let antes = 0; try { antes = +localStorage.telaoCarga || 0; } catch { }
    const ms = lay.some(l => l.ready) ? custo || 1500 : (antes || rede) - (Date.now() - pediu) + 1500; return Math.max(3, Math.min(20, Math.round(ms * 1.2 / 1000))); };
  const numero = (now, ms) => { vira = now + ms; num.textContent = k; tela.style.setProperty('--volta', ms + 'ms'); tela.style.animation = 'none'; tela.offsetWidth; tela.style.animation = ''; };
  const count = on => { k = 0; surge = Date.now() + 600; box.classList.remove('contando'); };
  const passo = (pronto, now) => { if (!k) { if (now >= surge) { k = estima(); box.classList.add('contando'); numero(now, 1000); } return false; }
    if (pronto && vira - now > 450) vira = now + 450; if (now < vira) return false;
    if (k > 1) { k--; numero(now, pronto ? 450 : k < 3 ? 1700 : 1000); return false; }
    if (!pronto) numero(now, 1700); return pronto; };
  const mode = s => { show = s; held = false; count(false); sec.classList.remove('pronto', 'pausado', 'cobre'); if (!s) full(false); sec.classList.toggle('tocando', s); head.inert = s; if (s) clearTimeout(troca); else setTimeout(roda, 60); };
  /* player: mostra o estado real do vídeo */
  const paint = () => { const y = live()?.yt; if (!y) return; const d = Math.max(0, y.getDuration() - 2), mute = y.isMuted() || +vol.value === 0; /* os segundos finais ficam de fora */
    sec.classList.toggle('pausado', held); ui.classList.toggle('mudo', mute); pp.setAttribute('aria-label', held ? 'Tocar' : 'Pausar'); $t('mute').setAttribute('aria-label', mute ? 'Ligar o som' : 'Tirar o som');
    if (!drag) { bar.max = Math.round(d) || 100; bar.value = y.getCurrentTime(); }
    $t('now').textContent = clock(+bar.value); $t('end').textContent = clock(d); bar.setAttribute('aria-valuetext', clock(+bar.value) + ' de ' + clock(d)); fill(bar); fill(vol); };
  /* no clique: a outra camada toca do segundo 0, já com som, e aparece assim que o vídeo anda; a névoa disfarça o ícone do YouTube */
  const start = () => { if (show || dead) return; if (!asked) load();
    if (window.Synth?.playing) document.querySelector('#play').click(); document.querySelectorAll('.shot video').forEach(x => x.pause());
    mode(true); count(true); if (+vol.value < 5) vol.value = 85; let l = null, pronto = false, final = false; const t = Date.now();
    const roll = () => { t0 = Date.now(); l.yt.setVolume(+vol.value); l.yt.unMute(); cue(l, 0); };
    const go = setInterval(() => { if (!show) return clearInterval(go); const now = Date.now(), fim = !final && passo(pronto, now); if (now - t > 32000) { clearInterval(go); return stop(); }
      if (!l) { l = [front && other(front), front, ...lay].find(x => x && x.ready); if (!l) return; /* ainda carregando: a contagem segue */
        if (l !== front) l.el.className = 'filme'; next = l; roll(); if (k) l.yt.mute(); return; }
      const at = l.yt.getCurrentTime(), runs = l.yt.getPlayerState() === 1 && at > 0;
      if (k && !final) { if (!l.yt.isMuted()) l.yt.mute(); if (runs) pronto = true; if (!fim) return; final = true; return roll(); } /* fim da contagem: volta ao zero, já carregado e com som */
      if (runs && at < 8) { clearInterval(go); open(); } }, 40); };
  const open = () => { count(false); takes.forEach(x => x.m.pause?.()); if (next === front) front = null; swap(); front.el.classList.add('ja'); sec.classList.add('pronto'); wake(); paint(); mask(); pp.focus({ preventScroll: true }); };
  const stop = () => { if (!show) return; const f = ui.contains(document.activeElement); mode(false); lay.forEach(l => { if (l.ready) l.yt.mute(); }); next = null; shownAt = Date.now(); if (quieto || !vis) sai(); if (f && near) play.focus({ preventScroll: true }); };
  /* saiu da tela: as duas camadas param e as imagens voltam a cobrir */
  const sai = () => { lay.forEach(l => { if (l.ready) rest(l); l.el.className = 'filme'; }); front = next = null; };
  const tick = () => { if (dead || next && show) return; const now = Date.now();
    if (show) { if (!front || !sec.classList.contains('pronto')) return; paint(); if (front.yt.getDuration() > 20 && front.yt.getCurrentTime() > front.yt.getDuration() - 1.8) stop(); return; } /* sai antes do fim, para não abrir sugestões */
    if (quieto || !vis) return;
    if (next) { if (next.since && now - next.since > (front ? CLEAN : 600) && (!front || now - shownAt > HOLD)) { const abre = !front; swap(); if (abre) mask(); } return; }
    if (front && now - shownAt < HOLD - CLEAN - 1500) return;
    const l = front ? other(front) : lay[0]; if (!l.ready) return; next = l; l.yt.mute(); cue(l, scenes[n++ % scenes.length]); };
  /* takes: imagem ou vídeo curto (.mp4/.webm), um por vez, em fusão e com a câmera andando devagar; fora da tela, param */
  const takes = []; let vez = -1, troca = 0;
  const roda = () => { clearTimeout(troca); if (!near || show || front) return; const ok = takes.filter(x => x.pronto); if (!ok.length) return;
    const i = (vez + 1) % ok.length, x = ok[i], de = ok[vez]; if (x !== de) { takes.forEach(y => y.el.classList.toggle('sob', y === de)); x.el.classList.remove('vai'); x.el.offsetWidth; x.el.classList.add('vai'); de?.el.classList.remove('on'); x.el.classList.add('on'); if (!calm) x.m.play?.().catch(() => 0); setTimeout(() => { if (de && de !== ok[vez]) { de.el.classList.remove('sob', 'vai'); de.m.pause?.(); } }, 1700); vez = i; } else if (!calm) x.m.play?.().catch(() => 0);
    box.classList.remove('espera'); if (!calm) troca = setTimeout(roda, 5200); };
  (window.SONNORA?.takes || []).forEach((src, i) => { const el = document.createElement('div'), v = /\.(mp4|webm)$/i.test(src), m = document.createElement(v ? 'video' : 'img'), x = { el, m, pronto: false }; el.className = 'filme take'; el.style.setProperty('--lado', i % 2 ? -1 : 1); if (v) { m.muted = m.loop = m.playsInline = true; m.preload = 'none'; m.poster = src.replace(/\.\w+$/, '.webp'); m.tabIndex = -1; m.setAttribute('aria-hidden', 'true'); } else { m.alt = ''; m.decoding = 'async'; }
    /* vídeo: a capa (mesmo nome, .webp) abre na hora; o arquivo só é pedido quando a seção chega perto */
    const capa = v ? new Image() : m; capa.onload = capa.onerror = () => { if (x.pronto) return; x.pronto = true; if (vez < 0 || takes.filter(y => y.pronto).length === 2) { if (vez < 0) roda(); else { clearTimeout(troca); troca = setTimeout(roda, 3500); } } }; m.src = v ? videoLeve(src) : src; if (v) { m.onerror = () => { if (/\.av1\.mp4/.test(m.src)) { videoLeve.nao = true; m.src = src; if (near && !show && !calm) m.play().catch(() => 0); } }; capa.src = m.poster; } el.append(m); lay[0].el.before(el); takes.push(x); });
  const fail = () => { dead = true; if (show) mode(false); front = next = null; lay.forEach(l => l.el.className = 'filme'); play.hidden = true; };
  /* conversa direto com o vídeo incorporado, sem baixar os scripts do YouTube: a primeira cena entra bem antes */
  const host = 'https://www.youtube-nocookie.com';
  const wire = (l, auto) => { const f = document.createElement('iframe'), p = { state: -1, time: 0, dur: 0, muted: true, vol: 100, seek: null }; f.title = 'Vídeo do telão'; f.tabIndex = -1; f.allow = 'autoplay; encrypted-media';
    f.src = `${host}/embed/${id}?` + new URLSearchParams({ enablejsapi: 1, autoplay: auto ? 1 : 0, mute: 1, start: local ? 0 : scenes[0], controls: 0, disablekb: 1, fs: 0, rel: 0, playsinline: 1, iv_load_policy: 3, origin: location.origin });
    const post = o => f.contentWindow?.postMessage(JSON.stringify({ id: 1, channel: 'widget', ...o }), host), send = (func, ...args) => post({ event: 'command', func, args });
    const state = s => { if (s === p.state) return; p.state = s;
      if (s === 1) { if (l.t) { custo = Date.now() - l.t; l.t = 0; } if (!carga && auto) { carga = Date.now() - pediu; try { localStorage.telaoCarga = carga; } catch { } } if (!l.since) l.since = Date.now(); if (l === front && sec.classList.contains('cobre')) mask(); if (auto) first(l); }
      else if (s === 2 && l.want && near) { l.since = 0; if (show && Date.now() - t0 < 2500) l.yt.mute(); l.yt.playVideo(); } }; /* navegador que barra o som: segue mudo */
    l.yt = { getPlayerState: () => p.state, getCurrentTime: () => p.time, getDuration: () => p.dur, isMuted: () => p.muted, playVideo: () => send('playVideo'), pauseVideo: () => send('pauseVideo'),
      seekTo: t => { p.seek = p.time = t; p.state = 3; send('seekTo', t, true); }, mute: () => { p.muted = true; send('mute'); }, unMute: () => { p.muted = false; send('unMute'); }, setVolume: v => { p.vol = v; send('setVolume', v); } };
    /* se o YouTube não responder em 7 s, pede de novo */
    let abriu = false, vezes = 0; f.onload = () => abriu = true; const ping = setInterval(() => abriu && post({ event: 'listening' }), 200), denovo = setInterval(() => { if (l.ready || dead || ++vezes > 4) return clearInterval(denovo); abriu = false; f.src = f.src; }, 7000);
    addEventListener('message', e => { if (e.origin !== host || e.source !== f.contentWindow) return; let d; try { d = JSON.parse(e.data); } catch { return; }
      if (!l.ready) { l.ready = true; clearInterval(ping); ['onStateChange', 'onError'].forEach(x => send('addEventListener', x)); }
      if (d.event === 'onError') return fail();
      const i = d.event === 'onStateChange' ? { playerState: d.info } : d.info; if (!i || typeof i !== 'object') return;
      if (i.duration) p.dur = i.duration;
      if (i.currentTime != null) { if (p.seek == null) p.time = i.currentTime; else if (i.currentTime > p.seek + .02 && i.currentTime < p.seek + 8) { p.seek = null; p.time = i.currentTime; if (!held || l !== front) state(1); } }
      if (i.playerState != null && !(p.seek != null && i.playerState === 1)) state(i.playerState); });
    /* player grande, reduzido na tela: o YouTube já começa em alta */ if (innerWidth > 700) f.style.setProperty('--k', Math.max(1, 1920 / (l.el.clientWidth * devicePixelRatio || 1920)).toFixed(3)); l.el.replaceChildren(f); };
  /* a primeira camada chega tocando a cena de abertura; se a seção ainda não está na tela, espera parada. A segunda só carrega depois */
  const first = l => { if (!lay[1].yt && !quieto) setTimeout(() => lay[1].yt || dead || wire(lay[1], false), 1500); if (show || front || next) return; if (!vis || quieto) return rest(l); n = 1; l.want = true; l.since = Date.now(); next = l; };
  /* fundo local: só deixa a conexão com o YouTube aberta, sem carregar o player */
  const avisaYT = () => { const l = document.createElement('link'); l.rel = 'preconnect'; l.href = host; document.head.append(l); setTimeout(() => l.remove(), 9000); };
  const load = () => { if (asked || dead || !id) return; asked = true; pediu = Date.now(); wire(lay[0], true); setInterval(tick, 250); };
  ['pointerenter', 'focus', 'touchstart'].forEach(x => play.addEventListener(x, load, { passive: true }));
  box.classList.add('espera'); if (!id) play.hidden = true;
  play.onclick = start;
  pp.onclick = () => { const l = live(); held = !held; l.want = !held; if (held) { l.since = 0; l.yt.pauseVideo(); } else l.yt.playVideo(); paint(); mask(); };
  sec.querySelector('.tl-meio').onclick = () => pp.click();
  bar.oninput = () => { drag = true; paint(); };
  bar.onchange = () => { drag = false; live().yt.seekTo(+bar.value, true); mask(); };
  vol.oninput = () => { const y = live().yt; y.unMute(); y.setVolume(+vol.value); paint(); };
  $t('mute').onclick = () => { const y = live().yt; if (y.isMuted() || +vol.value === 0) { if (+vol.value === 0) vol.value = 85; y.unMute(); y.setVolume(+vol.value); } else y.mute(); setTimeout(paint, 120); };
  $t('full').onclick = () => full(!isFull());
  document.addEventListener('fullscreenchange', () => { if (document.fullscreenElement === sec) { sec.classList.remove('cheia'); document.documentElement.classList.remove('travada'); } $t('full').setAttribute('aria-label', isFull() ? 'Sair da tela cheia' : 'Tela cheia'); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && sec.classList.contains('cheia')) full(false); });
  /* o player some 10 s depois do play ou do último movimento; volta com o mouse na seção, no toque ou pelo teclado. Em pausa, fica */
  let goneT = 0; const wake = () => { sec.classList.remove('sumiu'); clearTimeout(goneT); goneT = setTimeout(() => held ? wake() : sec.classList.add('sumiu'), 10000); };
  ['pointermove', 'pointerdown', 'focusin', 'keydown'].forEach(x => sec.addEventListener(x, wake));
  /* sem mouse: um toque na seção mostra o player por inteiro por uns segundos */
  let lit = 0; sec.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; ui.classList.add('aceso'); clearTimeout(lit); lit = setTimeout(() => ui.classList.remove('aceso'), 3500); });
  new IntersectionObserver(e => { near = e.at(-1).isIntersecting; if (near) { roda(); if (local) avisaYT(); if (!quieto) setTimeout(() => near && load(), 2500); } else { clearTimeout(troca); takes.forEach(x => x.m.pause?.()); stop(); } }, { rootMargin: '25% 0px' }).observe(sec);
  new IntersectionObserver(e => { vis = e.at(-1).isIntersecting; sec.classList.toggle('perto', vis); if (vis) { if (!quieto) load(); else if (!calm) setTimeout(() => vis && load(), 1500); /* fundo local: um só player, pronto e parado, para o play abrir rápido */ roda(); if (asked) tick(); } else { stop(); sai(); } }).observe(sec);
  new IntersectionObserver(e => { if (!e.at(-1).isIntersecting) stop(); }, { threshold: .15 }).observe(sec);
  /* synth ou canal da TV com som: o telão para */
  document.querySelector('#play').addEventListener('click', e => { if (e.isTrusted) stop(); });
  document.addEventListener('play', e => { if (!e.target.muted && e.target.closest?.('.shot,.reel')) stop(); }, true); addEventListener('sala:play', stop);
}

/* projetos: o botão já deixa o show escolhido escrito na mensagem do formulário */
document.querySelectorAll('[data-show]').forEach(a => a.addEventListener('click', () => {
  const msg = document.querySelector('#ask [name=msg]'); if (!msg.value.trim() || msg.value === msg.dataset.auto) msg.value = msg.dataset.auto = `Tenho interesse no show ${a.dataset.show}.`;
}));

/* menu: surge com a rolagem, sobre vidro fosco, e some quando a página para. No alto da página fica sempre à vista; com o mouse ou o teclado nele, espera */
{ const nav = document.querySelector('.nav'); let fim = 0;
  const usa = () => nav.matches(':hover') && matchMedia('(hover:hover)').matches || nav.matches(':has(:focus-visible)');
  const some = () => { if (scrollY > 40 && !usa()) nav.classList.add('some'); }, espera = ms => { clearTimeout(fim); fim = setTimeout(some, ms); };
  const surge = () => { nav.classList.toggle('vidro', scrollY > 40); nav.classList.remove('some'); espera(1300); };
  addEventListener('scroll', surge, { passive: true }); nav.addEventListener('focusin', surge); nav.addEventListener('focusout', () => espera(900)); nav.addEventListener('pointerleave', () => espera(900)); nav.addEventListener('scroll', () => espera(1800), true);
  if (scrollY > 40) surge(); }
