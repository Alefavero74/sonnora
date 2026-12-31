/* Sala viva: liga o motor 3D (sala3d.js) à página. A câmera é fixa e o desenho só acontece quando algo muda. Cuida da resolução, das luzes e do movimento de cada peça.
   A TV do site (vídeos do Instagram, canais, cor, videowall) fica por cima e não é tocada. */
window.SalaViva = async (base, tv, modo, { calm = false, progresso = () => {} } = {}) => {
  const js = s => new Promise((ok, no) => { if (document.querySelector(`script[data-s="${s}"]`)) return ok(); const e = document.createElement('script'); e.src = `${s}.js?v=${SalaViva.v}`; e.dataset.s = s; e.onload = ok; e.onerror = no; document.head.append(e); });
  progresso(.02); for (const s of ['sala-cena', 'sala3d-mat', 'sala3d', 'sala-pista']) await js(s); progresso(.08);
  const cv = document.createElement('canvas'); cv.className = 'sala3d'; const sec = tv.closest('section'), S = await Sala3D(cv, modo, { v: SalaViva.v, progresso: p => progresso(.08 + p * .92) }); await S.luzes(); progresso(.93);
  const { est, anim, WIN } = S, { PARTES, CUBO, F } = S.C, ids = {}; PARTES.forEach((p, i) => (ids[p.nome] ??= []).push(i + 1));

  /* ---------- peças ---------- */
  /* `pedaco`: a parte da tela que mudou desde a última imagem completa. Com som tocando ou um clique, só ela é redesenhada */
  let pedaco = null, jan = WIN; const soma4 = (a, b, c, d) => { const k = .012, e = [a - k, b - k, c + k, d + k]; pedaco = pedaco ? [Math.min(pedaco[0], e[0]), Math.min(pedaco[1], e[1]), Math.max(pedaco[2], e[2]), Math.max(pedaco[3], e[3])] : e; };
  const naTela = (x, y) => [(x - jan[0]) / (jan[1] - jan[0]), (y - jan[3]) / (jan[2] - jan[3])], area = n => { const p = window.SONNORA_SALA?.[modo]?.areas?.[n]; if (!p) return; const X = p.map(q => q[0]), Y = p.map(q => q[1]), f = (x, y) => naTela(WIN[0] + x / 100 * (WIN[1] - WIN[0]), WIN[2] - y / 100 * (WIN[2] - WIN[3])); soma4(...f(Math.min(...X), Math.max(...Y)), ...f(Math.max(...X), Math.min(...Y))); };
  const formas = {}, mexe = (id, m) => { for (const q of formas[id] ??= S.C.P.filter(q => q.parte === id)) { const r = Math.hypot(...q.s), c = q.c; for (const [x, y, z] of [c, [0, 1, 2].map(i => m[i * 4] * c[0] + m[i * 4 + 1] * c[1] + m[i * 4 + 2] * c[2] + m[i * 4 + 3])]) { const k = S.EZ / Math.max(.4, S.EZ - z), a = naTela(S.EX + (x - S.EX) * k, S.EY + (y - S.EY) * k), rx = r * k / (jan[1] - jan[0]), ry = r * k / (jan[2] - jan[3]); soma4(a[0] - rx, a[1] - ry, a[0] + rx, a[1] + ry); } } };
  const poe = (id, { x = 0, y = 0, z = 0, a = 0, e, a2 = 0, e2 } = {}) => { const o = PARTES[id - 1].o, gira = (n, w) => { const c = Math.cos(w), s = Math.sin(w), k = 1 - c, [i, j, l] = n; return [c + i * i * k, i * j * k - l * s, i * l * k + j * s, j * i * k + l * s, c + j * j * k, j * l * k - i * s, l * i * k - j * s, l * j * k + i * s, c + l * l * k]; }; let R = gira(e || PARTES[id - 1].eixo || [0, 0, 1], a); if (a2) { const B = gira(e2, a2); R = [0, 1, 2].flatMap(i => [0, 1, 2].map(j => B[i * 3] * R[j] + B[i * 3 + 1] * R[3 + j] + B[i * 3 + 2] * R[6 + j])); }
    const t = [x, y, z], m = []; for (let i = 0; i < 3; i++) { m.push(R[i * 3], R[i * 3 + 1], R[i * 3 + 2]); m.push(o[i] + t[i] - R[i * 3] * o[0] - R[i * 3 + 1] * o[1] - R[i * 3 + 2] * o[2]); } S.parte(id, m); mexe(id, m); };
  const cada = (n, f) => ids[n]?.forEach(f), vivos = {};
  /* mola amortecida: x volta a alvo; cada chamada soma um impulso */
  const mola = (n, impulso, k, c, f, alvo) => { let m = vivos[n]; if (m) { m.v += impulso; if (alvo != null) m.a = alvo; return m; } m = vivos[n] = { x: alvo != null ? mola[n] || 0 : 0, v: impulso, a: alvo ?? 0 }; anim.add(dt => { for (let q = 0; q < 4; q++) { const d = Math.min(dt, .05) / 4; m.v += (-k * (m.x - m.a) - c * m.v) * d; m.x += m.v * d; } if (Math.abs(m.v) + Math.abs(m.x - m.a) * 9 < .002) { m.x = m.a; f(m.x); mola[n] = m.x; delete vivos[n]; return false; } f(m.x); }); return m; };
  const tempo = (n, dur, f, fim) => { if (vivos[n]) return false; vivos[n] = 1; let t = 0; anim.add(dt => { t += dt; const p = Math.min(1, t / dur); f(p, dt); if (p >= 1) { delete vivos[n]; fim?.(); return false; } }); return true; };
  const sua = p => p * p * p * (p * (p * 6 - 15) + 10);
  let nivel = 0, tocando = 0, giro = 0, vel = 0, tvLigada = 1, acel = 0, ritmo = 0;
  const CEN = { cordas: { guitarra: 0, baixo: 0 } };
  /* rotina de fundo: carretéis, cones, TV e oscilação da luz */
  /* brilho do visor do rádio; jogo do fliperama, com a alavanca acompanhando o volante */
  let volante = null, prova = null, aoBater = null; const pista = modo === 'd' ? SalaPista({ bateu: () => aoBater?.() }) : null; if (pista) { pista.passo(.05, null, null); S.jogo(pista.canvas); }
  anim.add(dt => { const m = est.mx, quer = tocando ? 1 : 0; m[0] = Math.abs(quer - m[0]) < .004 ? quer : m[0] + (quer - m[0]) * (1 - Math.exp(-dt * 5)); if (!pista) return; 
    if (pista.passo(dt, volante, prova)) S.jogo(pista.canvas); if ((volante != null || prova) && !vivos.alavanca) cada('alavanca', id => poe(id, { a: 0, e: [1, 0, 0], a2: -pista.meu() * .3, e2: [0, 0, 1] })); });
  anim.add(dt => { const t = est.t; ritmo += (acel - ritmo) * (1 - Math.exp(-dt * 4)); est.fx[2] += ritmo * dt * 15; vel += ((tocando ? 3.4 : 0) - vel) * (1 - Math.exp(-dt * 3)); if (vel > .01) { giro += vel * dt; ids.carretel?.forEach((id, i) => poe(id, { a: -giro * (i % 2 ? 1 : .8) })); }
    est.som += ((tocando ? nivel : 0) - est.som) * (1 - Math.exp(-dt * 14)); if (tocando) for (const n of ['cone0', 'cone1']) if (!vivos[n]) cada(n, id => poe(id, { z: est.som * .010 * Math.sin(t * 61) + est.som * .005 }));
    for (const [i, n] of [[0, 'guitarra'], [1, 'baixo']]) { const a = CEN.cordas[n]; est.fx[i] = a > .0002 ? a : 0; CEN.cordas[n] = a * Math.exp(-dt * (i ? 1.5 : 2)); }
    est.alvoLuz[3] = tvLigada; });

  const faz = {
    /* presa = true segura a tecla, false solta; sem isso, é um toque curto */
    tecla(preta, i, presa) { const n = (preta ? 'p' : 'b') + i, vai = alvo => mola(n, 0, 900, 46, x => cada(n, id => poe(id, { a: x })), alvo), solta = faz.tecla.t ??= {}; clearTimeout(solta[n]); if (presa !== false) vai(preta ? .045 : .036); if (presa === false) vai(0); else if (!presa) solta[n] = setTimeout(() => vai(0), 120); },
    corda(n) { CEN.cordas[n] = n === 'baixo' ? .0062 : .0042; mola(n, n === 'baixo' ? .16 : -.2, 70, 5, x => cada(n, id => poe(id, { a: x * .5 }))); },
    cone(i) { const n = 'cone' + i; mola(n, 1.1, 2600, 34, x => cada(n, id => poe(id, { z: Math.max(-.009, Math.min(.016, x)) }))); },
    abajur(on) { mola('cordinha', -1.1, 240, 9, x => cada('cordinha', id => poe(id, { y: x, a: x * 1.4 }))); mola('cupula', .5, 120, 4.2, x => cada('cupula', id => poe(id, { a: x * .6 }))); setTimeout(() => est.alvoLuz[1] = on ? 1 : 0, 90); },
    neon(on) { est.alvoLuz[2] = on ? 1 : 0; if (on && !calm) tempo('neon', .75, p => { est.luz[2] = p < .08 ? .9 : p < .2 ? .05 : p < .32 ? .8 : p < .46 ? .15 : p < .6 ? 1 : .7 + .3 * p; }); },
    cubo() { return tempo('cubo', 1.9, p => { const a = sua(p) * Math.PI * 2, h = Math.sin(p * Math.PI) ** .8 * .085; [2, -1, 3].forEach((n, i) => cada('cubo' + i, id => poe(id, { y: h + (i - 1) * .004 * Math.sin(p * Math.PI), a: a * n, e: [0, 1, 0], a2: Math.sin(p * Math.PI) * .42, e2: [1, 0, 0] }))); if (p > .45 && !faz.cubo.ok) { faz.cubo.ok = 1; const c = ['#d61f2c', '#f07a1a', '#1d5fd0', '#1f9d4d', '#f2efe8', '#f2c21a'], res = faz.cubo.feito = !faz.cubo.feito; CUBO.forEach(([i, f]) => S.cor(i, c[res ? f : Math.random() * 6 | 0])); } }, () => faz.cubo.ok = 0); },
    lata() { mola('lata', 3.2, 190, 5, x => cada('lata', id => poe(id, { a: x, y: Math.abs(x) * .05 }))); },
    /* enquanto a capa está na mão do visitante, o lugar do disco fica vazio */
    disco(fora) { if (!fora) mola.disco = .10; cada('disco', id => poe(id, fora ? { y: -9 } : { z: .10 })); if (!fora) mola('disco', 0, 170, 22, x => cada('disco', id => poe(id, { z: x })), 0); },
    fita() { tempo('fita', .9, p => { const h = Math.sin(p * Math.PI); cada('fita', id => poe(id, { z: h * .13, y: h * .018, a: h * .22, e: [0, 1, 0] })); }); },
    tela(n) { area('teclado'); S.tela(n); },
    /* 808: as teclas marcadas ficam acesas de leve e a do passo atual brilha; sem som, tudo apaga */
    passo808(p, pads) { const L = S.C.LEDS808; if (!L.length) return; area('tr808'); L.forEach((i, n) => { const on = p >= 0 && n === p, m = p >= 0 && pads?.some(l => l[n]), c = on ? '#ff5a3a' : m ? '#5a0d08' : '#160403'; if (faz.passo808[n] !== c) { faz.passo808[n] = c; S.cor(i, c); } }); },
    pista(v) { acel = v; },
    /* x de -1 a 1 na tela do fliperama; null solta o volante */
volante(x) { const solta = x == null && volante != null; volante = x == null ? null : Math.max(-1, Math.min(1, x)); if (solta && !vivos.alavanca) cada('alavanca', id => poe(id)); },
    prova(c) { prova = c; }, bateu(f) { aoBater = f; },
    fliper() { },
    joga(qual = ['joy0', 'joy1'], seg = 2.2) { for (const [i, n] of qual.entries()) tempo(n, seg, p => { const k = Math.min(1, (1 - p) * 4) * .26, a = Math.floor(p * seg * (seg > 5 ? 1.7 : 4) + i) * 2.4; const m = faz[n] ??= { x: 0, z: 0 }; m.x += (Math.sin(a) * k - m.x) * .3; m.z += (Math.cos(a) * k - m.z) * .3; cada(n, id => poe(id, p >= 1 ? {} : { a: m.x, e: [1, 0, 0], a2: m.z, e2: [0, 0, 1] })); }); },
    poster() { mola('poster', .55, 60, 3, x => cada('poster', id => poe(id, { a: x * .5 }))); },
    radio(on) { tocando = on ? 1 : 0; mola('volume', 0, 90, 13, x => cada('volume', id => poe(id, { a: x })), on ? -2.1 : 0); if (!on) for (const n of ['cone0', 'cone1']) cada(n, id => poe(id)); },
    assiste() { },
    tv(on) { tvLigada = on ? 1 : 0; }, nivel(x) { nivel = x; },
    luzes(l, n) { est.alvoLuz[1] = est.luz[1] = l ? 1 : 0; est.alvoLuz[2] = est.luz[2] = n ? 1 : 0; S.suja(); } };

  /* ---------- tamanho: desenha só o pedaço da cena que aparece na seção ---------- */
  /* a imagem final é maior que a tela (1,5x), para ficar nítida; `fina` só diminui durante o movimento, em máquina lenta */
  let fina = 1, dens = 1;
  let w = 0, h = 0, larguraSala = 1, alturaSala = 1;
  const mede = () => { const b = base.getBoundingClientRect(), s = sec.getBoundingClientRect(); if (!b.width) return; const l = Math.max(b.left, s.left), r = Math.min(b.right, s.right), t = Math.max(b.top, s.top), f = Math.min(b.bottom, s.bottom), X = x => WIN[0] + (x - b.left) / b.width * (WIN[1] - WIN[0]), Y = y => WIN[2] - (y - b.top) / b.height * (WIN[2] - WIN[3]); w = r - l; h = f - t; larguraSala = b.width; alturaSala = b.height; if (w < 2 || h < 2) return;
    dens = Math.min((devicePixelRatio || 1) * 1.4, modo === 'd' ? 2.5 : 2, Math.sqrt((modo === 'd' ? 5e6 : 3e6) / (w * h))) * fina; cv.style.cssText = `left:${(l - b.left) / b.width * 100}%;top:${(t - b.top) / b.height * 100}%;width:${w / b.width * 100}%;height:${h / b.height * 100}%`; S.tamanho(w, h, dens, jan = [X(l), X(r), Y(t), Y(f)]); limpos = 0; };
  /* ---------- quadro a quadro, com resolução que se adapta à máquina ---------- */
  /* Parada, a sala é desenhada na resolução da tela e LIMPOS quadros se somam em uma imagem nítida; depois o desenho para.
     Cada quadro é feito em `faixas`, tantas quantas a máquina precisar para não travar a página. `mov`: resolução enquanto a luz da sala inteira muda */
  const LIMPOS = 36; let raf = 0, visto = false, limpos = 0, faixa = 0, faixas = 4, movendo = 0, chamada = 0, ult = 0, soma = 0, qtd = 0, ruim = 0, morto = false, mov = modo === 'm' ? .6 : .62, longe = 0;
  try { const e = +localStorage.salaEscala, f = +localStorage.salaFaixas; if (e >= .5 && e <= .8) mov = e; if (f >= 1 && f <= 12) faixas = f; sessionStorage.removeItem('salaFina'); } catch { }
  const nitida = () => { if (fina < 1) { fina = 1; mede(); } S.escala = Math.min(1, Math.min(devicePixelRatio || 1, 1.5) / dens); };
  /* uma faixa do quadro parado; true quando a imagem ficou pronta */
  const apura = dt => { if (limpos >= LIMPOS) return true; nitida(); S.quadro(dt, [0, faixa / faixas, 1, (faixa + 1) / faixas, 1], faixa > 0); if (++faixa >= faixas) { faixa = 0; if (++limpos >= LIMPOS) pedaco = null; } };
  const passo = t => { raf = 0; if (morto) return; if (!visto || document.hidden) { ult = 0; if (!document.hidden) adianta(); return; }
    const dt = ult ? (t - ult) / 1000 : .016, d = calm ? .0001 : Math.min(dt, .05), geral = acel || est.luz.some((l, i) => Math.abs(l - est.alvoLuz[i]) > .004), local = tocando || vel > .01 || est.fx[0] || est.fx[1] || prova || volante != null || Object.keys(vivos).length;
    movendo = geral || local ? .25 : Math.max(0, movendo - Math.min(dt, .1)); if (movendo) limpos = faixa = 0; else if (limpos >= LIMPOS) { ult = 0; return; }
    raf = requestAnimationFrame(passo); ult = t; const vale = dt < .3; if (geral) inteira = .25; else inteira = Math.max(0, inteira - Math.min(dt, .1));
    if (inteira) { if (vale) { soma += dt; qtd++; } if (qtd >= 30) { const m = soma / qtd; soma = qtd = 0; if (m > .027 && mov > .5) mov = Math.max(.5, mov * .87); else if (m < .0175 && mov < .8 && !ruim) mov = Math.min(.8, mov * 1.08); try { localStorage.salaEscala = mov; } catch { }
      /* no mínimo e ainda lenta: a imagem final encolhe enquanto a luz muda, antes de desistir do 3D */ if (m > .030 && mov <= .5 && fina > .5) { fina = Math.max(.5, fina * .8); mede(); } else if (m > .085 && mov <= .5 && ++ruim > 4) return api.fim(); }
      S.escala = Math.min(1, mov * Math.min(devicePixelRatio || 1, 1.5) / dens); pedaco = null; return S.quadro(d); }
    if (movendo) { soma = qtd = 0; if (tocando || vel > .01) ['receiver', 'caixaE', 'caixaD'].forEach(area); if (est.fx[0]) area('guitarra'); if (est.fx[1]) area('baixo'); if (prova || volante != null) area('fliper'); nitida(); return S.quadro(d, pedaco || [0, 0, 1, 1]); }
    if (vale) { soma += dt; qtd++; } if (qtd >= 16 && !faixa) { const m = soma / qtd; soma = qtd = 0; { const f = m > .021 ? Math.min(12, Math.ceil(faixas * 1.4)) : m < .0178 ? Math.max(1, faixas - 1) : faixas; if (f !== faixas) { faixas = f; try { localStorage.salaFaixas = f; } catch { } } } }
    apura(d); };
  let inteira = 0;
  /* antes de o visitante chegar, a imagem já vai ficando nítida aos poucos */
  const adianta = () => { clearTimeout(longe); longe = setTimeout(() => { if (morto || visto || document.hidden || limpos >= LIMPOS) return; apura(.016); adianta(); }, 45); };
  /* chamadas seguidas (som tocando, sequência da 808) contam como movimento */
  const anda = () => { if (!raf) raf = requestAnimationFrame(passo); }, acorda = () => { const t = performance.now(); if (t - chamada < 700) movendo = Math.max(movendo, .5); chamada = t; limpos = faixa = 0; anda(); };
  document.addEventListener('visibilitychange', anda); const ro = new ResizeObserver(() => { mede(); limpos = faixa = 0; anda(); }); ro.observe(sec); ro.observe(base); const io = new IntersectionObserver(e => { visto = e.at(-1).isIntersecting; anda(); }); io.observe(sec);
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); api.fim(); });
  const api = { S, faz: new Proxy(faz, { get: (o, k) => (...a) => { acorda(); return o[k]?.(...a); } }), canvas: cv, mede, fim() { if (morto) return; morto = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', anda); base.classList.remove('viva'); cv.remove(); S.gl.getExtension('WEBGL_lose_context')?.loseContext(); api.aoFim?.(); } };
  base.append(cv); mede(); S.quadro(.016); progresso(1); return api;
};
SalaViva.v = 28;
