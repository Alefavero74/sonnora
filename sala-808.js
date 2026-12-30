/* Painel da 808: seis sons por dezesseis passos. A máquina fica no chão da sala; o painel abre por cima dela */
window.Sala808 = (sec, { liga, muda, ouve }) => {
  const SONS = [['b8', 'Bumbo', .86], ['c8', 'Caixa', .56], ['palma', 'Palma', .46], ['chimbal', 'Chimbal', .22], ['aberto', 'Aberto', .24], ['cowbell', 'Cowbell', .20]];
  /* três timbres por peça: [som, força] */
  const TIMBRES = [[['b8', 1], ['bumbo', .8], ['b9', .85]], [['c8', 1], ['caixa', 1.1], ['c9', 1]], [['palma', 1], ['p2', 1.1], ['p3', .9]], [['chimbal', 1], ['h2', .8], ['h3', 1]], [['aberto', 1], ['a2', .8], ['a3', .9]], [['cowbell', 1], ['ago', 1.2], ['blo', 1.6]]], qual = SONS.map(() => 0); let trocou = false; const som = l => { const [n, g] = TIMBRES[l][qual[l]]; return [n, SONS[l][2] * g]; };
  /* 32 ritmos: bumbo/caixa/palma/chimbal/aberto/cowbell, cada passo em hexadecimal. E = colcheias, T = todos, O = contratempos, N = todos menos os contratempos */
  const RITMOS = `SYNTH POP=048c/4c/c/N/O/
NEW WAVE=068/4c//E/e/36c
ITALO DISCO=048c/4c/cf/T//25ad
ELECTRO=07a/4c/4c/E/6/ce
ELECTRO FUNK=036a/4c/c/T/e/37b
FREESTYLE=035a/4c/47c/0234678abcef/a/6e
HOUSE=048c//4c/E/O/
CHICAGO=048c/c/4c/T/O/36b
TECHNO=048c///T/O/
ACID=048c/7f/4c/T/O/3b
DISCO=048c/4c//N/O/
HI-NRG=048c/4c/4c/T/O/E
ROCK=08a/4c//E//
ROCK ARENA=08/4c/4c/048c/e/
BALADA=0a/8/8/E//
SLOW JAM=07a/4c/c/02346789abce/e/
RNB 80=027a/4c/4c/T/6/
MIAMI BASS=036a/4c/c/T//
HIP HOP=027a/4c//E/e/
BOOM BAP=029a/4c//E/7/
TRAP=067e/8/8/0234678abcdef/a/
FUNK=02ad/479cf//T/6/
FUNK CARIOCA=08b/36ce/c/E//36ce
REGGAETON=048c/36be/be/E//
DEMBOW=08/36be/3/T//7f
REGGAE=8/8//E/e/
DUB=08/8/8/O//4
BOSSA NOVA=0378bf/036ad//T//
SAMBA=0378bf/4c//T//02579bce
CHA CHA=08ae//4c/E//048c
BREAKBEAT=02ab/479cf//E/a/
MOTORIK=0268ae/4c//E//`.split('\n').map(l => { const [nome, p] = l.split('='), A = { E: '02468ace', T: '0123456789abcdef', O: '26ae', N: '01345789bcdf' }; return { nome, pads: p.split('/').map(q => { const s = A[q] || q; return Array.from({ length: 16 }, (_, i) => +s.includes(i.toString(16))); }) }; }), DO_TEMA = window.SalaMusicas.map(m => m.bat);
  let ritmo = 0, seu = null, pads = RITMOS[0].pads.map(l => [...l]), mexeu = false, on = false, foco; const mk = (t, c, h = '') => { const e = document.createElement(t); e.className = c; e.innerHTML = h; return e; };
  const e = mk('div', 'tr8', '<header><b>SNR <em>808</em></b><button type="button" class="tr8-ir"></button><button type="button" class="tr8-limpa">Limpar</button><button type="button" class="tr8-x" aria-label="Fechar o painel"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header><div class="tr8-visor"><button type="button" aria-label="Ritmo anterior"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><canvas width="1236" height="108" role="img"></canvas><button type="button" aria-label="Próximo ritmo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button><span role="status"></span></div><div class="tr8-luz" aria-hidden="true"><span></span></div>'); e.hidden = true; e.setAttribute('role', 'group'); e.setAttribute('aria-label', 'Bateria 808: monte o seu beat'); sec.append(e);
  const luz = e.querySelector('.tr8-luz'), leds = Array.from({ length: 16 }, () => luz.appendChild(mk('i', ''))), ir = e.querySelector('.tr8-ir');
  const dizem = [], teclas = SONS.map(([, nome], l) => { const r = e.appendChild(mk('div', 'tr8-l', '')), n = r.appendChild(mk('button', 'tr8-n', `<b>${nome}</b><i></i><i></i><i></i>`)), diz2 = () => { n.dataset.t = qual[l]; n.setAttribute('aria-label', `${nome}: timbre ${qual[l] + 1} de 3. Trocar`); }; n.type = 'button'; dizem.push(diz2); diz2(); n.onclick = () => { trocou = true; qual[l] = (qual[l] + 1) % 3; diz2(); ouve(l); }; return Array.from({ length: 16 }, (_, i) => { const b = mk('button', `p${i >> 2}`); b.type = 'button'; b.dataset.l = l; b.dataset.i = i; b.setAttribute('aria-label', `${nome}, passo ${i + 1}`); r.append(b); return b; }); });
  /* visor de pontos: os apagados também aparecem, como no vidro de verdade. Zero é o beat do visitante */
  const [antes, depois] = e.querySelectorAll('.tr8-visor button'), vis = e.querySelector('canvas'), diz = e.querySelector('.tr8-visor span'), mostra = () => { const nome = ritmo < 0 ? 'SEU BEAT' : RITMOS[ritmo].nome, txt = String(ritmo + 1).padStart(2, '0') + ' ' + nome.padEnd(14); if (vis.dataset.t === txt) return; vis.dataset.t = txt; const x = vis.getContext('2d'); x.clearRect(0, 0, 1236, 108); [...txt].forEach((l, i) => { for (let a = 0; a < 6; a++) for (let b = 0; b < 7; b++) { x.fillStyle = a < 5 && FONTE8[l]?.[a] >> b & 1 ? '#ff4a2a' : '#ff4a2a1a'; x.beginPath(); x.arc((i * 6 + a) * 12 + 12, b * 13 + 15, 5.2, 0, 7); x.fill(); } }); vis.setAttribute('aria-label', `Ritmo: ${nome}`); diz.textContent = nome; };
  const poe = n => { const min = seu ? -1 : 0, q = RITMOS.length - min; ritmo = ((n - min) % q + q) % q + min; pads = (ritmo < 0 ? seu : RITMOS[ritmo].pads.map(l => [...l])); pinta(); muda(); };
  antes.onclick = () => { mexeu = true; poe(ritmo - 1); }; depois.onclick = vis.onclick = () => { mexeu = true; poe(ritmo + 1); };
  /* mexeu num passo: vira o beat do visitante, que fica guardado ao passear pelos ritmos */
  const criou = () => { mexeu = true; seu = pads; ritmo = -1; mostra(); };
  const pinta = () => { mostra(); teclas.forEach((r, l) => r.forEach((b, i) => b.setAttribute('aria-pressed', !!pads[l][i]))); ir.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${on ? 'M6 4h4.500v16H6zM13.500 4H18v16h-4.500z' : 'M7 4l13 8-13 8z'}"/></svg>`; ir.ariaLabel = on ? 'Pausar' : 'Tocar'; ir.classList.toggle('on', on); };
  /* arrastar por cima dos passos liga ou desliga todos no caminho */
  let val = null; const marca = b => { if (!b?.dataset?.i || !e.contains(b)) return; const l = +b.dataset.l, i = +b.dataset.i; if (pads[l][i] === val) return; pads[l][i] = val; criou(); b.setAttribute('aria-pressed', !!val); muda(); };
  e.addEventListener('pointerdown', v => { const b = v.target; if (!b.dataset.i) return; val = pads[+b.dataset.l][+b.dataset.i] ? 0 : 1; marca(b); b.releasePointerCapture?.(v.pointerId); });
  e.addEventListener('pointerover', v => { if (val !== null && v.buttons) marca(v.target); }); addEventListener('pointerup', () => val = null); addEventListener('pointercancel', () => val = null);
  e.addEventListener('click', v => { if (v.target.dataset.i && !v.detail) { val = pads[+v.target.dataset.l][+v.target.dataset.i] ? 0 : 1; marca(v.target); val = null; } });
  ir.onclick = () => liga(); e.querySelector('.tr8-limpa').onclick = () => { pads.forEach(l => l.fill(0)); criou(); pinta(); muda(); }; const fecha = () => { if (e.hidden) return; const f = e.contains(document.activeElement); e.hidden = true; if (f) foco?.focus({ preventScroll: true }); }; e.querySelector('.tr8-x').onclick = fecha; addEventListener('keydown', v => { if (v.key === 'Escape' && !e.hidden && !document.querySelector('dialog[open]')) fecha(); });
  pinta(); let ult = -1;
  return { SONS, som, get pads() { return pads; }, get aberto() { return !e.hidden; }, abre(de) { foco = de; e.hidden = false; pinta(); }, fecha,
    get livre() { return ritmo >= 0; }, tema(i) { const k = window.SalaMusicas[i].kit; if (!trocou && k) { k.forEach((v, l) => qual[l] = v); dizem.forEach(f => f()); } if (!mexeu) { poe(DO_TEMA[i]); } }, estado(v) { on = v; pinta(); if (!v) this.passo(-1); }, passo(n) { if (n === ult) return; leds[ult]?.classList.remove('on'); leds[n]?.classList.add('on'); ult = n; } };
};
