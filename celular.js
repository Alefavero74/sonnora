/* Versão celular. Em pé, as partes que pedem precisão viram um convite; com o celular deitado, elas abrem em tela cheia.
   A classe "cel" é posta no <html> pelo script do topo do index.html. Computador e tablet não passam por aqui.
   Para testar no computador: ?cel no endereço, com a janela no tamanho de um celular */
(() => {
  const raiz = document.documentElement; if (!raiz.classList.contains('cel')) return;
  const $ = (q, r = document) => r.querySelector(q), teste = /[?&]cel\b/.test(location.search);
  const mk = (t, c, h = '') => { const e = document.createElement(t); e.className = c; e.innerHTML = h; if (t === 'button') e.type = 'button'; return e; };
  /* pelo sensor, e não pela janela: com o teclado de digitação aberto, a janela em pé também fica mais larga do que alta */
  const deitado = () => teste ? innerWidth > innerHeight : screen.orientation?.type ? screen.orientation.type.startsWith('landscape') : Math.abs(window.orientation) === 90;
  const partes = []; let aberta = null, antes = deitado();

  const AJUDA = 'Se a tela não virar, desligue o bloqueio de rotação do celular.';
  /* convite numa seção: girar o celular já abre. O toque no cartão serve a quem chegou com ele deitado ou, no Android, está com o giro bloqueado. abre e fecha são avisados quando a tela cheia entra e sai */
  const convite = (sec, onde, { titulo, abre, fecha }) => {
    const c = mk('div', 'gira', `<span class="gira-cel"><img src="assets/synth-celular.avif?v=6" alt="" width="740" height="342" loading="lazy" decoding="async"></span><p><b class="em-pe">${titulo}</b><b class="de-lado">Toque aqui para abrir</b></p>`), aj = mk('p', 'gira-ajuda', AJUDA); c.tabIndex = 0; c.setAttribute('role', 'button');
    c.append(aj); onde.after(c);
    const p = { sec, visto: false, abre, fecha, aj }; partes.push(p);
    /* no Android o toque deita a tela; no iPhone só a pessoa pode girar */
    c.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); c.click(); } };
    c.onclick = async () => { if (deitado()) return entra(p); try { await raiz.requestFullscreen(); await screen.orientation.lock('landscape'); entra(p); vigia(); } catch { if (document.fullscreenElement) { await document.exitFullscreen().catch(() => { }); volta(p); } } };
    return p;
  };
  /* sem botão de sair: virar o celular de volta para a vertical fecha. Com a tela travada deitada pelo toque (Android), ela não gira sozinha,
     então o sensor de movimento diz quando o aparelho deitou e depois voltou a ficar em pé por meio segundo */
  const vigia = () => { let deitou = false, desde = 0;
    const f = e => { if (!aberta) return removeEventListener('devicemotion', f); const g = e.accelerationIncludingGravity; if (!g || g.x == null) return; const x = Math.abs(g.x), y = Math.abs(g.y);
      if (x > 5 && x > y * 1.5) { deitou = true; desde = 0; } else if (deitou && y > 6 && y > x * 1.5) { desde ||= performance.now(); if (performance.now() - desde > 500) { removeEventListener('devicemotion', f); lugar = null; sai(); } } else desde = 0; };
    addEventListener('devicemotion', f); };
  const entra = p => { if (aberta) return; aberta = p; raiz.classList.add('tela-cheia'); p.sec.classList.add('aberta'); p.abre(); };
  const sai = () => { const p = aberta; if (!p) return; aberta = null; p.fecha(); p.sec.classList.remove('aberta'); raiz.classList.remove('tela-cheia'); if (document.fullscreenElement) document.exitFullscreen().catch(() => { });
    /* volta ao mesmo ponto da página, também depois que a tela termina de girar */
    volta(p); };
  const volta = p => { const f = () => { if (!aberta) p.sec.scrollIntoView({ behavior: 'instant', block: 'start' }); }; f(); requestAnimationFrame(f); setTimeout(f, 350); };

  /* antes de cada giro: qual parte estava na tela e em que ponto da página a pessoa estava */
  const secs = [...document.querySelectorAll('main > section, footer')]; let lugar = null, larg = innerWidth;
  const olha = () => { if (aberta || innerWidth !== larg) return; const m = innerHeight / 2; lugar = null;
    for (const e of secs) { const r = e.getBoundingClientRect(); if (r.top <= m && r.bottom > m) { lugar = { e, f: (m - r.top) / r.height }; break; } }
    for (const p of partes) { const r = p.sec.getBoundingClientRect(); p.visto = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0) > innerHeight * .4; } };
  const repoe = l => { if (aberta || !l) return; const r = l.e.getBoundingClientRect(); scrollBy({ top: r.top + r.height * l.f - innerHeight / 2, behavior: 'instant' }); };
  addEventListener('scroll', olha, { passive: true }); addEventListener('load', olha);
  let giro = 0;
  const girou = () => { const d = deitado(); raiz.classList.toggle('deitado', d); if (d === antes) { if (!giro) larg = innerWidth; return; } antes = d; const l = lugar, p = d && !$('dialog[open]') && partes.find(p => p.visto);
    clearTimeout(giro); giro = setTimeout(() => { giro = 0; larg = innerWidth; repoe(l); olha(); }, 450);
    if (p) entra(p); else if (aberta) { sai(); lugar = null; clearTimeout(giro); giro = setTimeout(() => { giro = 0; larg = innerWidth; olha(); }, 500); } else requestAnimationFrame(() => repoe(l)); };
  raiz.classList.toggle('deitado', antes); addEventListener('resize', girou); addEventListener('orientationchange', girou); screen.orientation?.addEventListener?.('change', girou);
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && aberta && !deitado()) sai(); });
  addEventListener('keydown', e => { if (e.key === 'Escape') sai(); });
  /* o giro sozinho não pode esconder a barra do navegador: isso só é permitido num toque, então vai no primeiro toque depois de abrir (Android) */
  addEventListener('click', e => { if (teste || !aberta || document.fullscreenElement || !raiz.requestFullscreen || e.target.closest('.gira')) return; raiz.requestFullscreen().catch(() => { }); }, true);

  /* ---------- Playground 80 ---------- */
  { const sec = $('#synth'), rack = $('.rack', sec), PG = window.Playground, ABAS = [['batida', 'Beat'], ['banda', 'Band'], ['filtro', 'Filter'], ['arpejo', 'Arp'], ['geral', 'Controls']];
    const topo = mk('div', 'abas'); topo.setAttribute('role', 'group'); topo.setAttribute('aria-label', 'Partes do sintetizador'); topo.lang = 'pt-BR'; let ultimo = 'bass';
    const vai = a => { rack.dataset.aba = a; for (const b of topo.querySelectorAll('[data-a]')) b.setAttribute('aria-pressed', b.dataset.a === a);
      if (PG.inst !== 'drums') ultimo = PG.inst; if (a === 'batida') PG.escolhe('drums'); else if (a === 'banda' && PG.inst === 'drums') PG.escolhe(ultimo); };
    for (const [a, n] of ABAS) { const b = mk('button', '', n); b.lang = 'en'; b.dataset.a = a; b.onclick = () => vai(a); topo.append(b); }
    rack.prepend(topo); vai('batida');
    /* a bateria se edita na aba Batida */
    $('#layers').addEventListener('click', e => { if (e.target.closest('.i-drums .pad') && rack.dataset.aba === 'banda') vai('batida'); });
    convite(sec, $('.convite', sec), { titulo: 'Gire o celular para tocar', abre() { }, fecha() { if (window.Synth.playing) $('#play').click(); } }); }
  /* ---------- menu ---------- */
  { const nav = $('.nav'), b = mk('button', 'hamb', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>'); b.setAttribute('aria-label', 'Abrir o menu'); b.setAttribute('aria-haspopup', 'dialog'); nav.append(b);
    const m = mk('dialog', '', '<div class="menu-topo"><img src="assets/logo-sonnora-bloco.svg" alt="Sonnora" width="732" height="483"><button type="button" class="menu-x" aria-label="Fechar o menu"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div><nav aria-label="Seções da página"></nav><a class="btn solid" href="#contato">Contato</a>'); m.id = 'menuCel'; m.lang = 'pt-BR'; m.setAttribute('aria-label', 'Menu'); document.body.append(m);
    /* Contato abre o WhatsApp da banda. Enquanto config.js tiver o número provisório (curto demais), leva ao formulário */
    { const n = String(window.SONNORA?.whatsapp || '').replace(/\D/g, ''), c = $('.btn', m); if (n.length > 11) { c.href = `https://wa.me/${n}?text=${encodeURIComponent('Olá, Sonnora! Quero levar a banda para o meu evento.')}`; c.target = '_blank'; c.rel = 'noopener'; } }
    b.onclick = () => { const l = $('nav', m); l.replaceChildren(); for (const a of nav.querySelectorAll('nav a')) { const alvo = $(a.getAttribute('href')); if (!alvo || alvo.hidden || a.hash === '#instagram') continue; const c = a.cloneNode(true); if (lugar?.e === alvo) c.setAttribute('aria-current', 'true'); l.append(c); } m.showModal(); };
    $('.menu-x', m).onclick = () => m.close(); m.addEventListener('click', e => { if (e.target.closest('a')) m.close(); }); }

  /* ---------- agenda: todas as datas em uma tela, só para ler ---------- */
  { const box = $('#agenda .months'), its = [...box.querySelectorAll('li')]; if (its.length) { const l = mk('ul', 'ag-mural');
    for (const li of its) { const [, me, d] = $('time', li).dateTime.split('-'), e = mk('li', 'm-data ' + li.className), t = mk('time', ''), b = mk('span', ''); t.dateTime = $('time', li).dateTime; t.textContent = `${d}/${me}`; b.textContent = $('b', li).textContent; e.append(t, ' ', b); l.append(e); }
    box.replaceWith(l); } }
  /* ---------- Plutão: um vídeo por vez no centro, com setas de anterior e próximo ---------- */
  { const ul = $('#plutao .reels'), lis = [...ul.children]; if (lis.length > 1) { const cx = mk('div', 'reels-cx'); ul.before(cx); cx.append(ul);
    const seta = (c, nome, d) => { const b = mk('button', 'seta ' + c, `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`); b.setAttribute('aria-label', nome); cx.append(b); return b; };
    const ant = seta('seta-ant', 'Vídeo anterior', 'M15 5l-7 7 7 7'), seg = seta('seta-seg', 'Próximo vídeo', 'M9 5l7 7-7 7'), calma = matchMedia('(prefers-reduced-motion:reduce)').matches; let n = 0;
    const pos = i => lis[i].offsetLeft + lis[i].offsetWidth / 2 - ul.offsetLeft - ul.clientWidth / 2;
    const marca = () => { n = lis.reduce((m, _, i) => Math.abs(pos(i) - ul.scrollLeft) < Math.abs(pos(m) - ul.scrollLeft) ? i : m, 0); ant.setAttribute('aria-disabled', n === 0); seg.setAttribute('aria-disabled', n === lis.length - 1); lis.forEach((l, i) => l.classList.toggle('atual', i === n)); };
    const vai = d => { const i = Math.max(0, Math.min(lis.length - 1, n + d)); ul.scrollTo({ left: pos(i), behavior: calma ? 'instant' : 'smooth' }); };
    ant.onclick = () => vai(-1); seg.onclick = () => vai(1); ul.addEventListener('scroll', marca, { passive: true }); addEventListener('resize', marca); marca(); } }
  olha();
})();
