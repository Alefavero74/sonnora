// Loja da Sonnora: uma linha por produto, na ordem em que aparecem.
//   nome, detalhe, preco (número, ex.: 89.9), tamanhos
//   estampa: a arte sem fundo, no lugar do nome (sai de estampas.py); sem ela, aparece o nome
//   frente / costas: imagem com fundo transparente. Com costas, o clique vira a camiseta
// As imagens saem de sonnora-guardado/camisetas/vestir.py
// A loja aparece sempre. Sem o número real do WhatsApp em config.js, o botão do pedido avisa em vez de abrir a conversa com um número errado
window.SONNORA_LOJA = [
  { nome: 'VHS vs. Betamax', detalhe: 'Preta', preco: 89.9, tamanhos: ['P', 'M', 'G', 'GG'], frente: 'assets/loja/vhs-betamax.avif?v=12', modelo: 'assets/loja/modelo-vhs-betamax.avif?v=4', estampa: 'assets/loja/estampa-vhs-betamax.avif?v=3', costas: '' },
  { nome: 'Nascido nos 70', detalhe: 'Preta', preco: 89.9, tamanhos: ['P', 'M', 'G', 'GG'], frente: 'assets/loja/criado-nos-80.avif?v=12', modelo: 'assets/loja/modelo-criado-nos-80.avif?v=4', estampa: 'assets/loja/estampa-criado-nos-80.avif?v=3', costas: '' },
  { nome: 'Cassete e caneta', detalhe: 'Preta', preco: 89.9, tamanhos: ['P', 'M', 'G', 'GG'], frente: 'assets/loja/cassete-caneta.avif?v=12', modelo: 'assets/loja/modelo-cassete-caneta.avif?v=4', estampa: 'assets/loja/estampa-cassete-caneta.avif?v=3', costas: '' },
  { nome: 'Meu passado', detalhe: 'Preta', preco: 89.9, tamanhos: ['P', 'M', 'G', 'GG'], frente: 'assets/loja/passado-analogico.avif?v=12', modelo: 'assets/loja/modelo-passado-analogico.avif?v=4', estampa: 'assets/loja/estampa-passado-analogico.avif?v=3', costas: '' },
  { nome: 'Life Control', detalhe: 'Preta', preco: 89.9, tamanhos: ['P', 'M', 'G', 'GG'], frente: 'assets/loja/faca-uma-pausa.avif?v=14', modelo: 'assets/loja/modelo-faca-uma-pausa.avif?v=6', estampa: 'assets/loja/estampa-faca-uma-pausa.avif?v=3', costas: '' },
  { nome: 'DJ de dois decks', detalhe: 'Preta', preco: 89.9, tamanhos: ['P', 'M', 'G', 'GG'], frente: 'assets/loja/dj-dois-decks.avif?v=12', modelo: 'assets/loja/modelo-dj-dois-decks.avif?v=4', estampa: 'assets/loja/estampa-dj-dois-decks.avif?v=3', costas: '' },
  { nome: 'Sem atualização', detalhe: 'Preta', preco: 89.9, tamanhos: ['P', 'M', 'G', 'GG'], frente: 'assets/loja/sem-atualizacao.avif?v=12', modelo: 'assets/loja/modelo-sem-atualizacao.avif?v=4', estampa: 'assets/loja/estampa-sem-atualizacao.avif?v=3', costas: '' },
  { nome: 'Born to rewind', detalhe: 'Preta', preco: 89.9, tamanhos: ['P', 'M', 'G', 'GG'], frente: 'assets/loja/born-to-rewind.avif?v=12', modelo: 'assets/loja/modelo-born-to-rewind.avif?v=4', estampa: 'assets/loja/estampa-born-to-rewind.avif?v=3', costas: '' },
  { nome: 'Synth happens', detalhe: 'Preta', preco: 89.9, tamanhos: ['P', 'M', 'G', 'GG'], frente: 'assets/loja/synth-happens.avif?v=12', modelo: 'assets/loja/modelo-synth-happens.avif?v=4', estampa: 'assets/loja/estampa-synth-happens.avif?v=3', costas: '' },
  { nome: 'Auge em VHS', detalhe: 'Preta', preco: 89.9, tamanhos: ['P', 'M', 'G', 'GG'], frente: 'assets/loja/auge-vhs.avif?v=12', modelo: 'assets/loja/modelo-auge-vhs.avif?v=4', estampa: 'assets/loja/estampa-auge-vhs.avif?v=3', costas: '' },
  { nome: 'Singularidade Groovitacional', detalhe: 'Preta', preco: 89.9, tamanhos: ['P', 'M', 'G', 'GG'], frente: 'assets/loja/singularidade.avif?v=12', modelo: 'assets/loja/modelo-singularidade.avif?v=4', estampa: 'assets/loja/estampa-singularidade.avif?v=3', costas: '' }
];
// No celular a loja não aparece. Para ela voltar, apague a linha abaixo
if (document.documentElement.classList.contains('cel')) window.SONNORA_LOJA = [];

{ const sec = document.querySelector('#loja'), dev = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), digitos = String(window.SONNORA?.whatsapp || '').replace(/\D/g, ''), num = digitos.length > 11 ? digitos : '', lista = window.SONNORA_LOJA.filter(p => p.frente && p.preco);
  const arara = sec.querySelector('.loja-arara'), ped = sec.querySelector('.loja-pedido'), jan = sec.querySelector('.loja-janela'), $j = c => jan.querySelector('.loja-' + c), calma = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const mk = (t, p = {}, ...c) => { const e = Object.assign(document.createElement(t), p); e.append(...c); return e; }, reais = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  sec.hidden = !lista.length;

  /* pedido: cada camiseta e tamanho é uma linha; o texto sai pronto no WhatsApp */
  const itens = new Map(), corpo = ped.querySelector('ul'), total = ped.querySelector('.loja-total'), aviso = sec.querySelector('.loja-aviso'), por = $j('por'); let atual = 0;
  const muda = (p, t, d) => { const k = p.nome + '|' + t, x = itens.get(k) || { p, t, n: 0 }; x.n = Math.min(20, x.n + d); x.n > 0 ? itens.set(k, x) : itens.delete(k); aviso.textContent = ''; pinta(); };
  const pinta = () => { ped.hidden = !itens.size; const foco = document.activeElement?.dataset?.k, meu = [...itens.values()].reduce((s, x) => s + (x.p === lista[atual] ? x.n : 0), 0); por.textContent = meu ? `No pedido: ${meu}. Colocar mais uma` : 'Colocar no pedido'; por.classList.toggle('loja-tem', !!meu);
    corpo.replaceChildren(...[...itens].map(([k, { p, t, n }]) => { const b = (s, d, nome) => { const e = mk('button', { type: 'button', textContent: s, ariaLabel: `${nome} ${p.nome}, tamanho ${t}`, onclick: () => muda(p, t, d) }); e.dataset.k = k + d; return e; };
      return mk('li', {}, mk('b', { textContent: p.nome }), mk('span', { textContent: `Tamanho ${t}` }), mk('span', { className: 'loja-qtd' }, b('−', -1, 'Tirar uma'), mk('em', { textContent: n }), b('+', 1, 'Mais uma'))); }));
    if (foco) corpo.querySelector(`[data-k="${CSS.escape(foco)}"]`)?.focus({ preventScroll: true });
    const v = [...itens.values()], q = v.reduce((s, x) => s + x.n, 0); total.textContent = `${q} ${q === 1 ? 'camiseta' : 'camisetas'}, ${reais(v.reduce((s, x) => s + x.n * x.p.preco, 0))}, frete grátis`; };
  ped.querySelector('.btn').onclick = () => { if (!num) return aviso.textContent = 'Os pedidos pelo WhatsApp abrem em breve.';
    const txt = ['Olá, Sonnora! Quero comprar:', ...[...itens.values()].map(({ p, t, n }) => `${n} x camiseta ${p.nome}, tamanho ${t}`), `Total: ${total.textContent}`, 'Pagamento via PIX.'].join('\n'); open(`https://wa.me/${num}?text=${encodeURIComponent(txt)}`, '_blank', 'noopener'); aviso.textContent = ''; };

  /* janela: a camiseta grande, com preço, e tamanho */
  const marca = u => $j('ver').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === u));
  const ve = ([nome, u]) => { const p = lista[atual], im = $j('grande'), corpo = u === p.modelo, foto = im.closest('.loja-foto'); foto.classList.add('loja-espera'); im.onload = im.onerror = () => foto.classList.remove('loja-espera'); im.src = u; if (im.complete && im.naturalWidth) foto.classList.remove('loja-espera'); im.alt = corpo ? `Casal vestindo a camiseta ${p.nome}` : `Camiseta ${p.nome}, ${p.detalhe.toLowerCase()}`; im.closest('.loja-foto').classList.toggle('loja-vestida', corpo); im.style.animation = 'none'; im.offsetWidth; im.style.animation = ''; marca(u); };
  const mostra = i => { atual = (i + lista.length) % lista.length; const p = lista[atual], vistas = [['A peça', p.frente], ['Costas', p.costas], ['No corpo', p.modelo]].filter(v => v[1]); ve(vistas[0]);
    $j('ver').replaceChildren(...vistas.map(v => { const b = mk('button', { type: 'button', ariaLabel: v[0], onclick: () => ve(v) }, mk('span', { textContent: v[0] })); b.dataset.v = v[1]; return b; })); marca(vistas[0][1]);
    $j('nome').replaceChildren(p.estampa ? mk('img', { src: p.estampa, alt: p.nome }) : p.nome); $j('preco').textContent = reais(p.preco);
    $j('tam').replaceChildren(...p.tamanhos.map((t, j) => mk('label', {}, mk('input', { type: 'radio', name: 'loja-tamanho', value: t, checked: j === Math.min(1, p.tamanhos.length - 1) }), mk('span', { textContent: t }))));
    pinta(); };
  const abre = i => { mostra(i); if (lista[i].modelo) new Image().src = lista[i].modelo; /* a foto no corpo já vem vindo */ document.documentElement.classList.add('loja-aberta'); jan.showModal(); $j('nome').focus(); };
  jan.addEventListener('close', () => { document.documentElement.classList.remove('loja-aberta'); peca[atual]?.b.focus({ preventScroll: true }); });
  jan.onclick = e => { if (e.target === jan) jan.close(); }; $j('fecha').onclick = () => jan.close(); $j('ant').onclick = () => mostra(atual - 1); $j('seg').onclick = () => mostra(atual + 1);
  jan.onkeydown = e => { if (e.target.type === 'radio') return; if (e.key === 'ArrowLeft') mostra(atual - 1); else if (e.key === 'ArrowRight') mostra(atual + 1); };
  por.onclick = () => muda(lista[atual], $j('tam').querySelector(':checked').value, 1);

  /* arara: todas a 35 graus na mesma barra. Arrastar desliza a peça no varão, empurra as vizinhas e faz balançar; só o arrasto revela as de trás (o foco do teclado também vira a peça, para quem não usa mouse).
     Onde não cabem todas (celular), a barra inteira desliza com o dedo */
  const GRAU = 35, peca = lista.map((p, i) => { const b = mk('button', { type: 'button', ariaLabel: `${p.nome}, ${reais(p.preco)}. Ver de perto` }); b.innerHTML = '<svg class="loja-gancho" viewBox="0 0 60 64" aria-hidden="true"><path d="M30 64V40c0-9 14-11 14-23a14 14 0 0 0-28-1" fill="none" stroke="#c9ccd3" stroke-width="4" stroke-linecap="round"/></svg>';
    b.className = 'loja-vem'; b.append(mk('img', { alt: '', width: 900, height: 822, decoding: 'async', draggable: false }), mk('span', { className: 'loja-molde' })); b.style.zIndex = i + 2; arara.append(mk('li', {}, b)); return { b, x: 0, vx: 0, g: GRAU, e: 1, r: 0, vr: 0, alvo: 0 }; });
  /* espera: os cabides já nascem com a silhueta das peças, o varão acende conforme elas chegam e o contador diz quantas faltam. As imagens começam a vir antes de a seção aparecer */
  const espera = () => { const trilho = arara.parentNode, fio = mk('i', { className: 'loja-fio' }), diz = mk('p', { className: 'loja-carga' }), fim = new Set(), falhou = new Set(); diz.setAttribute('role', 'status'); trilho.append(fio, diz);
    const conta = () => { const n = fim.size, t = peca.length; trilho.style.setProperty('--chegou', n / t); trilho.classList.toggle('loja-pronta', n === t);
      if (n < t && n + falhou.size === t) { const r = mk('button', { type: 'button', textContent: 'Tentar de novo', onclick: () => { const f = [...falhou]; falhou.clear(); conta(); f.forEach(i => traz(i, 0)); } }); diz.replaceChildren(falhou.size === 1 ? 'Uma camiseta não carregou. ' : `${falhou.size} camisetas não carregaram. `, r); }
      else diz.textContent = n < t ? `Pendurando as camisetas: ${n} de ${t}` : ''; };
    const traz = (i, vez) => { const q = peca[i], im = q.b.querySelector('img'); im.onload = () => { fim.add(i); q.b.classList.remove('loja-vem'); if (!calma) { q.vr += i % 2 ? 34 : -34; anda(); } conta(); };
      im.onerror = () => { if (vez < 2) setTimeout(traz, 1200 * (vez + 1), i, vez + 1); else { falhou.add(i); conta(); } }; im.src = lista[i].frente + (vez ? '&de-novo=' + vez : ''); };
    conta(); new IntersectionObserver((e, o) => { if (!e.at(-1).isIntersecting) return; o.disconnect(); peca.forEach((_, i) => traz(i, 0)); }, { rootMargin: '1800px' }).observe(trilho); };
  /* som: o gancho raspando no varão (ruído em grãos, passado pela ressonância do ferro) e o toque de um cabide no outro. Baixinho, e nunca duas vezes igual */
  const som = (() => { let c, sai, vol, fonte, ult = 0; const ac = (a, b) => a + Math.random() * (b - a);
    const liga = () => { if (c) return void (c.state === 'suspended' && c.resume()); const A = window.AudioContext || window.webkitAudioContext; if (!A) return; c = new A(); sai = c.createGain(); sai.gain.value = .5; const topo = c.createBiquadFilter(); topo.type = 'lowpass'; topo.frequency.value = 7800; sai.connect(topo).connect(c.destination);
      const n = c.sampleRate * 3, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let e = 0, prox = 0, base = 0; for (let i = 0; i < n; i++) { if (i >= prox) { e = ac(.25, 1) ** 2; prox = i + c.sampleRate * ac(.004, .022); } e *= .9965; base += (Math.random() - .5) * .002; base *= .9995; d[i] = (Math.random() * 2 - 1) * (e + .12 + Math.abs(base)); }
      fonte = c.createBufferSource(); fonte.buffer = b; fonte.loop = true; vol = c.createGain(); vol.gain.value = 0; [[1450, 2.5, .5], [2650, 9, 1], [4300, 12, .7]].forEach(([f, q, g]) => { const x = c.createBiquadFilter(), y = c.createGain(); x.type = 'bandpass'; x.frequency.value = f; x.Q.value = q; y.gain.value = g; fonte.connect(x).connect(y).connect(vol); }); vol.connect(sai); fonte.start(); };
    return { liga, raspa(v) { if (!c) return; const t = c.currentTime; vol.gain.setTargetAtTime(v < .05 ? 0 : Math.min(.8, .2 + v * .24), t, v < .05 ? .05 : .03); fonte.playbackRate.setTargetAtTime(.72 + Math.min(.5, v * .13), t, .06); },
      toque(f) { if (!c || c.currentTime - ult < .07) return; const t = ult = c.currentTime, tom = ac(.94, 1.07), g0 = .05 + f * .11; [[1870, .30, .5], [2960, .22, 1], [4410, .13, .55], [6230, .07, .3]].forEach(([fr, dur, g]) => { const o = c.createOscillator(), y = c.createGain(); o.frequency.value = fr * tom * ac(.995, 1.005); y.gain.setValueAtTime(0, t); y.gain.linearRampToValueAtTime(g * g0, t + .0015); y.gain.exponentialRampToValueAtTime(.0001, t + dur * ac(.8, 1.15)); o.connect(y).connect(sai); o.start(t); o.stop(t + dur * 1.3); }); },
      get ctx() { return c; }, get saida() { return sai; } }; })();
  if (dev) window.lojaSom = som;
  let W = 0, w = 0, sobre = -1, pega = null, roda = 0, antes = 0, naTela = false, ativo = 0;
  /* o pano: a malha desenha as camisetas; os botões continuam ali para clique, teclado e gancho */
  const tela = mk('canvas'), malha = !!lista.length && window.SonnoraMalha?.(tela, peca.length); if (malha) { const li = mk('li', { className: 'loja-tela' }, tela); li.setAttribute('aria-hidden', 'true'); arara.prepend(li);
    peca.forEach((q, i) => { const im = q.b.querySelector('img'), ve = () => { malha.veste(i, im); q.b.classList.add('loja-viva'); anda(); }; im.complete && im.naturalWidth ? setTimeout(ve) : im.addEventListener('load', ve, { once: true }); }); }
  const estende = () => { if (!malha) return; const b = peca[0].b, im = b.querySelector('img'), ro = arara.classList.contains('loja-rola'), piv = parseFloat(getComputedStyle(b).transformOrigin.split(' ')[1]), m = ro ? b.offsetLeft : w * .2; tela.style.left = b.offsetLeft - m + 'px'; tela.style.top = b.offsetTop + 'px'; malha.mede({ larg: W + m * 2, alt: im.offsetTop + w * 1.12, w, ox: m + w / 2, oy: piv, topo: im.offsetTop - piv }); };
  const mede = () => { if (!peca.length) return; w = peca[0].b.offsetWidth; const cabe = arara.parentNode.clientWidth, n = Math.max(1, peca.length - 1), passo = Math.max((cabe - w) / n, w * .24); W = passo * n + w; const rola = W > cabe + 1; arara.classList.toggle('loja-rola', rola); arara.style.setProperty('--larg', W + 'px'); peca.forEach((q, i) => q.x = q.alvo = i * passo); estende(); anda(); };
  const empurra = i => { const min = w * .17, n = peca.length; peca[i].alvo = Math.max(i * min, Math.min(W - w - (n - 1 - i) * min, peca[i].alvo)); for (let j = i + 1; j < n; j++) peca[j].alvo = Math.max(peca[j].alvo, peca[j - 1].alvo + min); for (let j = i - 1; j >= 0; j--) peca[j].alvo = Math.min(peca[j].alvo, peca[j + 1].alvo - min); };
  const junto = new Set(), encosta = () => { for (let j = 1; j < peca.length; j++) { const c = peca[j].x - peca[j - 1].x < w * .185; if (c && !junto.has(j)) { junto.add(j); if (pega?.moveu) som.toque(Math.min(1, Math.abs(peca[pega.i].vx) / w / 3)); } else if (!c && peca[j].x - peca[j - 1].x > w * .2) junto.delete(j); } };
  const quadro = now => { const dt = Math.min(.04, (now - antes) / 1000 || .016); antes = now; let vivo = !!pega || !!malha && naTela && !calma && now - ativo < 2200; 
    peca.forEach((q, i) => { const d = i - sobre, abreu = sobre >= 0 && !pega && d ? Math.sign(d) * w * .16 / Math.abs(d) : 0, ax = q.alvo + abreu, ag = i === sobre && !pega ? 8 : i === pega?.i ? 28 : GRAU, x0 = q.x;
      // cabide com peso: arranca devagar e chega sem passar do ponto; na mão ele responde mais rápido
      if (calma) { q.x = ax; q.g = ag; } else { const kx = pega ? 15 : 7, kg = 6; q.ux = ((q.ux || 0) + (ax - q.x) * kx * kx * dt) / (1 + 2 * kx * dt); q.ug = ((q.ug || 0) + (ag - q.g) * kg * kg * dt) / (1 + 2 * kg * dt); q.x += q.ux * dt; q.g += q.ug * dt; } const v = (q.x - x0) / dt; if (!calma) { q.vr += (-q.r * 60 - q.vr * 9 + Math.max(-260, Math.min(260, (q.vx - v) * .3))) * dt; q.r = Math.max(-2, Math.min(2, q.r + q.vr * dt)); } q.vx = v;
      if (Math.abs(ax - q.x) > .2 || Math.abs(ag - q.g) > .1 || Math.abs(q.r) > .04 || Math.abs(q.vr) > .4) vivo = true;
      q.b.style.transform = `translateX(${q.x.toFixed(2)}px) perspective(1300px) rotateY(${q.g.toFixed(2)}deg) rotateZ(${q.r.toFixed(2)}deg) scale(${q.e.toFixed(3)})`; });
    encosta();
    if (malha) { peca.forEach((q, i) => { const m = pega?.i === i && pega.moveu; q.puxa = m ? Math.max(-.3, Math.min(.3, (q.alvo - q.x) / w)) : 0; if (m) { q.pu = pega.u - .5; q.pv = pega.v * .914; } });
      malha.quadro(dt, peca, calma ? 0 : 1); som.raspa(pega?.moveu ? Math.abs(peca[pega.i].vx) / w : 0); malha.desenha(peca, peca.map((_, i) => i).sort((a, b) => peca[a].b.style.zIndex - peca[b].b.style.zIndex)); }
    roda = vivo ? requestAnimationFrame(quadro) : 0; };
  const anda = () => { ativo = performance.now(); if (!roda) { antes = performance.now(); roda = requestAnimationFrame(quadro); } };
  const ponto = (e, b) => { const r = b.getBoundingClientRect(), y = b.querySelector('img').offsetTop / b.offsetHeight; return { u: (e.clientX - r.left) / r.width, v: ((e.clientY - r.top) / r.height - y) / (1 - y) }; };
  const foca = i => { if (sobre === i) return; if (sobre >= 0) peca[sobre].b.style.zIndex = sobre + 2; sobre = i; if (i >= 0) peca[i].b.style.zIndex = 40; anda(); };
  peca.forEach((q, i) => { const b = q.b; let arrastou = false;
    b.onfocus = () => b.matches(':focus-visible') && foca(i); b.onblur = () => !pega && foca(-1);
    b.onpointerdown = e => { arrastou = false; if (e.button || e.pointerType !== 'mouse' && arara.classList.contains('loja-rola')) return; pega = { i, x: e.clientX, de: q.alvo, id: e.pointerId, moveu: false, ...ponto(e, b) }; };
    b.onpointermove = e => { if (pega?.i !== i) return; const d = e.clientX - pega.x; if (!pega.moveu) { if (Math.abs(d) < 6) return; pega.moveu = arrastou = true; som.liga(); b.setPointerCapture(pega.id); arara.classList.add('loja-pega'); } q.alvo = pega.de + d; empurra(i); anda(); };
    b.onpointerup = b.onpointercancel = () => { if (pega?.i !== i) return; if (pega.moveu) som.toque(.12); som.raspa(0); pega = null; arara.classList.remove('loja-pega'); anda(); };
    b.onclick = () => { if (arrastou) return arrastou = false; abre(i); };
    b.onkeydown = e => { const d = { ArrowLeft: -30, ArrowRight: 30 }[e.key]; if (!d) return; e.preventDefault(); q.alvo += d; empurra(i); anda(); }; });
  addEventListener('pointerup', () => { if (pega) { som.raspa(0); pega = null; arara.classList.remove('loja-pega'); anda(); } });
  if (lista.length) { espera(); new ResizeObserver(mede).observe(arara.parentNode); new IntersectionObserver(([e]) => { naTela = e.isIntersecting; if (naTela) anda(); }, { rootMargin: '80px' }).observe(arara); }
}
