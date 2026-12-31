// Tablet: moldura da sala (a lista das dicas entra nela quando o aparelho está em pé) e o botão de compartilhar fora do caminho. Só roda em aparelho de toque grande (ver o topo do index.html)
if ('toque' in document.documentElement.dataset) {
  const sec = document.querySelector('#instagram'), rola = document.createElement('div'), dono = document.createElement('div'), fab = document.querySelector('#shareBtn');
  dono.className = 'sala-dono'; rola.className = 'sala-rola'; sec.before(dono); dono.append(rola); rola.append(sec);
  const perto = new Set(); const o = new IntersectionObserver(l => { l.forEach(e => e.isIntersecting ? perto.add(e.target) : perto.delete(e.target)); fab.classList.toggle('longe', perto.size > 0); }, { rootMargin: '-45% 0px -45% 0px' });
  ['#instagram', '#synth', '#spotify'].forEach(s => o.observe(document.querySelector(s)));
}
