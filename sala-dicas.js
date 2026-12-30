/* Dicas da sala: um ponto no objeto, uma linha e um texto curto. Aparecem sozinhas na primeira visita e saem no primeiro clique; o botão "Como tocar" chama de volta.
   Posições em % da imagem da sala, por tamanho de tela: [título, texto, ponto, linha até o texto, canto do texto, largura, texto acima ('b') ou abaixo ('t') do canto] */
window.SalaDicas = (sec, camada) => {
  const TX = { teclado: 'Clique em uma tecla para começar a tocar e clique de novo para parar. Para mudar o som, clique na telinha azul.', mixer: 'Ligue um instrumento e o mixer abre aqui na TV. Nele você muda o volume, pausa e troca de música.' };
  const MAPA = {
    d: [['Teclado', TX.teclado, [25.3, 71], [[23.6, 67.4]], [20.6, 67.4], 21, 'b'], ['Baixo', 'Clique para tocar e clique de novo para parar.', [38.4, 24], [[33, 15.6]], [21.6, 15.6], 12.5, 'b'],
      ['Mixer', TX.mixer, [61.2, 24.8], [[61.2, 17.2]], [45.2, 17.2], 17.6, 'b'], ['Guitarra', 'Clique para ligar e desligar. Ela toca junto com os outros.', [76.4, 37], [[82.4, 30], [82.4, 14.6]], [71.6, 14.6], 12.5, 'b'],
      ['SNR 808', 'É a bateria. Clique para abrir, escolha uma das 32 batidas ou crie a sua.', [85.4, 67], [[88.2, 58.8]], [84.6, 58.8], 13.2, 'b'], ['Rádio', 'Clique para ligar. Depois, segure uma tecla do teclado e deslize para tocar junto.', [68.4, 64], [[68.4, 68.8]], [55, 68.8], 16, 't']],
    t: [['Mixer', TX.mixer, [62, 28.2], [[62, 26.4]], [54.8, 26.4], 27, 'b'], ['Teclado', TX.teclado + ' Com o rádio ligado, segure e deslize.', [40, 70.5], [[37.5, 65.4]], [34.6, 65.4], 34, 'b'], ['Baixo', 'Clique para tocar e de novo para parar.', [18.8, 69.2], [[18.8, 58]], [17.9, 53.6], 14, 't'], ['Guitarra', 'Clique para tocar e de novo para parar.', [82, 65.4], [[82, 58]], [69.3, 53.6], 14, 't']],
    m: [['Teclado', 'Toque em uma tecla para começar e de novo para parar. A telinha azul muda o som. Com o rádio ligado, segure e deslize.', [34, 84], [[27, 80.6]], [17.5, 80.6], 65, 'b'], ['Guitarra e baixo', 'Toque para ligar e desligar. O mixer abre na TV.', [25.8, 90.6], [[43, 90.6]], [42.9, 86.4], 41, 't']] };
  const mk = (t, c, h = '') => { const e = document.createElement(t); e.className = c; e.innerHTML = h; return e; }, bt = mk('button', 'dicas-bt', 'Como tocar'); bt.type = 'button'; bt.setAttribute('aria-expanded', false);
  let e = null; const guarda = () => { try { localStorage.sonnoraDicas = 1; } catch { } }, nova = () => { try { return !localStorage.sonnoraDicas; } catch { return true; } };
  const fecha = () => { if (!e) return; const v = e; e = null; bt.setAttribute('aria-expanded', false); guarda(); v.classList.add('sai'); setTimeout(() => v.remove(), 300); };
  const abre = () => { if (e) return; const k = matchMedia('(max-width:760px)').matches ? 'm' : matchMedia('(max-width:1000px)').matches ? 't' : 'd', r = camada.clientWidth / camada.clientHeight; e = mk('div', 'dicas'); e.setAttribute('role', 'status');
    e.innerHTML = `<svg viewBox="0 0 ${100 * r} 100" preserveAspectRatio="none" aria-hidden="true">${MAPA[k].map(([, , p, l], i) => `<polyline style="--i:${i}" points="${[p, ...l].map(([x, y]) => `${x * r},${y}`).join(' ')}"/>`).join('')}</svg>` + MAPA[k].map(([t, x, p, , c, w, a], i) => `<i style="--i:${i};left:${p[0]}%;top:${p[1]}%"></i><p class="${a}" style="--i:${i};left:${c[0]}%;top:${c[1]}%;width:${w}%"><b>${t}</b>${x}</p>`).join(''); camada.append(e); bt.setAttribute('aria-expanded', true); };
  bt.onclick = () => e ? fecha() : abre(); sec.firstElementChild.append(bt);
  /* o primeiro clique em qualquer lugar da sala já toca e recolhe as dicas */
  sec.addEventListener('pointerdown', v => { if (!bt.contains(v.target)) fecha(); }, true); addEventListener('keydown', v => { if (v.key === 'Escape') fecha(); }); new ResizeObserver(() => { if (e && camada.clientWidth !== larg) { e.remove(); e = null; abre(); } larg = camada.clientWidth; }).observe(camada); let larg = camada.clientWidth;
  if (nova()) { let t = 0; const o = new IntersectionObserver(([x]) => { clearTimeout(t); if (x.isIntersecting) t = setTimeout(() => { if (nova()) abre(); o.disconnect(); }, 1400); }, { threshold: .5 }); o.observe(sec.querySelector('.tv')); }
  return { abre, fecha };
};
