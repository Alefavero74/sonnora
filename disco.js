// Player do disco Singularidade Groovitacional: músicas completas, tocadas do canal da banda no YouTube
{ const sec = document.querySelector('#spotify'), $q = s => sec.querySelector(s), som = $q('.som'), slot = $q('.toca'), list = $q('.lista'), pp = $q('.s-play'), bar = $q('.s-bar'), note = $q('.s-nota'), host = 'https://www.youtube-nocookie.com';
  /* título, segundos, vídeo no canal da banda, reserva (faixa oficial da distribuidora), convidado */
  const T = [['Em Algum Lugar', 245, 'Sym0coBVN0c', 'CTtySl98xz0', 'Plutão Já Foi Planeta'], ['Festa', 223, 'nNWFsmu26cI', 'pHACCfs6Gyw'], ['Juro', 230, 'fFr2CA99GtE', 'cIo985fsLco'], ['Não Temos Pressa', 230, 'eytPRYhv9Tw', 'GU-tEMzLvr8'], ['Pequenas Caixas de Rancor', 224, 'jBJnMt9CcoE', 'O_DkQ5jNwyk'],
    ['Pra Te Levar Dançando', 221, 'aRY75wMyZ5o', 'jDDOvFiZgzY'], ['Sei', 220, 'E9SaWBm_s_Q', '3Ze8Xot8Qxs'], ['Tudo Bem', 245, '78BAlwnboDA', 'Yhr7FJ3VtHE'], ['Valeu a Pena', 208, 'n5hzmd-Z-Xk', 'HD_rKeLCZ0s'], ['Vem', 216, 'vFBs7y1bVPk', 'zcgwmQtSak8']];
  /* anel com a porcentagem até o vídeo aparecer. O YouTube não informa os bytes do player, só avisa cada etapa (página, player, dados, segundos baixados):
     `marco(a, b)` leva o anel até a etapa cumprida e segue devagar rumo à próxima, sem passar dela */
  const anel = onde => { const el = document.createElement('span'); el.className = 'reel-med'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44"/><circle class="cheio" cx="50" cy="50" r="44" pathLength="100"/></svg><b>0%</b>';
    let p = 0, piso = 0, teto = 12, vivo = true, t = 0, chegou = null; const tira = () => { vivo = false; clearTimeout(t); el.classList.remove('on'); setTimeout(() => el.remove(), 400); };
    const anda = () => { if (!vivo) return; if (p < piso) p = Math.min(piso, p + Math.max(piso === 100 ? 14 : .8, (piso - p) * .16)); else p += (teto - p) * .012; el.style.setProperty('--p', p); el.lastChild.textContent = Math.floor(p) + '%'; if (p >= 100) { tira(); return chegou?.(); } t = setTimeout(anda, 33); };
    onde.append(el); el.offsetWidth; el.classList.add('on'); anda();
    return { /* fecha em 100% e só então chama `f`, que solta som e imagem; com a aba escondida não há anel para esperar */
      fim: f => { if (chegou || !vivo) return; chegou = f; piso = teto = 100; if (document.hidden) { p = 100; clearTimeout(t); anda(); } }, marco: (a, b = 100) => { if (a > piso) { piso = a; teto = Math.max(b, a); } }, tira, baixou: (i, dur) => { if (i.videoLoadedFraction > 0 && dur) { const s = Math.min(1, i.videoLoadedFraction * dur / 6); piso = Math.max(piso, 60 + 28 * s); teto = Math.max(teto, 92); } } }; };
  /* no computador não há anel: música e clipes ficam prontos antes do clique (tocam mudos um instante, escondidos, e voltam ao começo) */
  const CEL = document.documentElement.classList.contains('cel'), LEVE = CEL || navigator.connection?.saveData, SEM = { marco() { }, baixou() { }, tira() { }, fim: f => f() };
  const clock = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  let f = null, ready = false, at = 0, take = 2, on = false, want = false, drag = false, loaded = '', dur = T[0][1], pos = 0, seek = null, since = 0;
  let proximo = () => { }; /* fila do preparo: a música primeiro, depois um clipe de cada vez */
  const post = o => f?.contentWindow?.postMessage(JSON.stringify({ id: 1, channel: 'widget', ...o }), host), send = (func, ...args) => post({ event: 'command', func, args });
  const rows = T.map(([t, s], i) => { const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.innerHTML = `<i aria-hidden="true"><em>${i + 1}</em><u></u><u></u><u></u></i><b>${t}</b><time>${clock(s)}</time>`; b.onclick = () => i === at ? toggle() : go(i); li.append(b); list.append(li); return b; });
  let med = null, novo = true, pre = 0, st = -1; /* pre: 1 aquecendo, 2 pronta e parada no começo */ /* novo: esta música ainda não tocou, então espera o anel; retomar depois da pausa é na hora */ const mede = () => { if (CEL && want && !on && novo) { if (!med) { med = anel(slot); if (ready) med.marco(40, 58); } } else if (med) { med.tira(); med = null; } };
  const paint = () => { mede(); som.classList.toggle('on', on); som.classList.toggle('abrindo', want && !on); pp.setAttribute('aria-label', on ? 'Pausar' : 'Tocar');
    rows.forEach((b, i) => { b.classList.toggle('esta', i === at); b.setAttribute('aria-label', `${i === at && on ? 'Pausar' : 'Tocar'} ${T[i][0]}, ${clock(T[i][1])}`); if (i === at) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    $q('.s-nome').textContent = T[at][0]; $q('.s-quem').textContent = T[at][4] ? `Sonnora e ${T[at][4]}` : 'Sonnora'; };
  const prog = () => { bar.max = Math.round(dur); if (!drag) bar.value = pos; bar.style.setProperty('--p', (bar.value / bar.max * 100 || 0) + '%'); $q('.s-now').textContent = clock(+bar.value); $q('.s-end').textContent = clock(dur); bar.setAttribute('aria-valuetext', `${clock(+bar.value)} de ${clock(dur)}`); };
  /* um som por vez no site */
  const quiet = () => { dispatchEvent(new Event('disco:play')); if (window.Synth?.playing) document.querySelector('#play').click(); document.querySelectorAll('.shot video').forEach(v => { if (!v.muted) v.pause(); }); };
  /* vídeo limpo: a capa cobre os segundos em que o YouTube mostra título, logo e botões (início, pausa e salto) */
  let limpo = 0; const cobre = () => { clearTimeout(limpo); som.classList.remove('video'); if (on) limpo = setTimeout(() => { if (on) som.classList.add('video'); }, 4500); };
  const pause = () => { setTimeout(cobre); want = on = false; send('pauseVideo'); paint(); };
  const play = () => { want = true; since = Date.now(); note.textContent = ''; quiet(); paint(); if (!f) wire(); if (!ready) return; const ja = pre === 1 && st === 1; pre = 0; /* começa assim que o vídeo responder */
    send('unMute'); send('setVolume', CEL && novo ? 0 : 100); if (loaded === T[at][take]) { send('playVideo'); if (ja) state(1); } else { loaded = T[at][take]; send('loadVideoById', loaded, 0); } };
  const go = (i, start = true) => { at = (i + T.length) % T.length; take = 2; dur = T[at][1]; pos = 0; seek = null; on = false; novo = true; med?.tira(); med = null; cobre(); if (start) play(); else { want = false; send('pauseVideo'); paint(); } prog(); };
  const toggle = () => on || want ? pause() : play();
  const jump = s => { cobre(); seek = pos = s; send('seekTo', s, true); prog(); };
  pp.onclick = toggle; $q('.s-ant').onclick = () => pos > 4 ? jump(0) : go(at - 1, on || want); $q('.s-prox').onclick = () => go(at + 1, on || want);
  bar.oninput = () => { drag = true; prog(); }; bar.onchange = () => { drag = false; if (loaded === T[at][take]) jump(+bar.value); else prog(); };
  const passa = () => { if (at < T.length - 1) go(at + 1); else go(0, false); };
  const falha = () => { if (take === 2) { take = 3; if (want || on) play(); } else { note.textContent = `${T[at][0]} não abriu agora. Escolha outra música.`; pause(); } };
  const state = s => { if (loaded !== T[at][take]) return; st = s;
    if (pre) { if (pre === 1 && s === 1) { pre = 2; proximo(); send('pauseVideo'); send('seekTo', 0, true); } return; }
    if (s === 1) { if (!on && med) { const m = med; /* já dá para tocar: o anel fecha num instante e o som entra */ return m.fim(() => { if (med !== m || !want) return; med = null; novo = false; send('setVolume', 100); if (pos > 1) jump(pos); state(1); }); }
      if (!on) { if (!want) quiet(); on = true; novo = false; want = false; cobre(); send('unloadModule', 'captions'); paint(); } } else if (s === 2 && on) { on = false; cobre(); paint(); } else if (s === 0 && on) passa(); };
  const wire = () => { f = document.createElement('iframe'); f.title = 'Vídeo da música que está tocando'; f.allow = 'autoplay; encrypted-media'; loaded = T[at][take];
    f.src = `${host}/embed/${loaded}?` + new URLSearchParams({ enablejsapi: 1, controls: 0, disablekb: 1, fs: 0, rel: 0, playsinline: 1, iv_load_policy: 3, origin: location.origin });
    const ping = setInterval(() => post({ event: 'listening' }), 200);
    addEventListener('message', e => { if (e.origin !== host || e.source !== f.contentWindow) return; let d; try { d = JSON.parse(e.data); } catch { return; }
      if (!ready) { ready = true; med?.marco(40, 58); clearInterval(ping); ['onStateChange', 'onError'].forEach(x => send('addEventListener', x)); if (want) play(); else if (!LEVE) { pre = 1; send('mute'); send('playVideo'); } }
      if (d.event === 'onError') return falha();
      const i = d.event === 'onStateChange' ? { playerState: d.info } : d.info; if (!i || typeof i !== 'object') return;
      const cur = i.videoData?.video_id; if (cur && cur !== loaded) return;
      if (i.playerState === 3) med?.marco(60, 88); med?.baixou(i, i.duration || dur);
      if (i.playerState != null) state(i.playerState);
      if (!on) return; if (i.duration > 1) dur = i.duration;
      if (i.currentTime != null) { if (seek != null && Math.abs(i.currentTime - seek) > 3) return; seek = null; pos = Math.min(i.currentTime, dur); prog(); if (dur > 20 && pos > dur - .7) passa(); } }); /* sai antes das sugestões do YouTube */
    slot.append(f); };
  setInterval(() => { if (want && !on && Date.now() - since > 12000) { want = false; note.textContent = 'A música não abriu. Confira a conexão e tente de novo.'; paint(); } }, 1000);
  paint(); prog();
  new IntersectionObserver((e, o) => { if (e.at(-1).isIntersecting) { o.disconnect(); if (!f) wire(); } }, { rootMargin: LEVE ? '60% 0px' : '200% 0px' }).observe(sec);
  /* a capa vem do servidor do Spotify, que é lento: é pedida logo depois da abertura, para não disputar com ela, ou antes se a pessoa já chegou perto */
  { const c = slot.querySelector('img[data-src]'), traz = () => { if (!c.dataset.src) return; const u = c.dataset.src; delete c.dataset.src; c.loading = 'eager'; c.src = u; sec.style.setProperty('--capa-disco', `url(${u})`); };
    const depois = () => setTimeout(traz, 1500); document.readyState === 'complete' ? depois() : addEventListener('load', depois);
    new IntersectionObserver((e, o) => { if (!e.at(-1).isIntersecting) return; o.disconnect(); traz(); }, { rootMargin: '1200px 0px' }).observe(sec); }
  document.querySelector('#play').addEventListener('click', e => { if (e.isTrusted && (on || want)) pause(); });
  document.querySelector('#telao .ouvir').addEventListener('click', () => { if (on || want) pause(); });
  document.addEventListener('play', e => { if (!e.target.muted && e.target.closest?.('.shot,.reel') && (on || want)) pause(); }, true);
  addEventListener('sala:play', () => { if (on || want) pause(); });

  /* clipes: a capa fica na janelinha; o YouTube só abre no clique */
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches || navigator.connection?.saveData, box = document.querySelector('#clipe');
  /* o YouTube escolhe a qualidade pelo tamanho do player: ele é montado grande e reduzido na tela, e já começa em alta */
  const largo = (f, el, alvo) => f.style.setProperty('--k', Math.max(1, alvo / (el.clientWidth * devicePixelRatio || alvo)).toFixed(3)), HD = innerWidth > 700 ? 1920 : 1280;
  sec.querySelectorAll('[data-clipe]').forEach(b => b.onclick = () => abre(b));
  /* clipe aberto: cresce da janelinha até o centro, com os mesmos controles do telão; clique fora, Esc ou o fim do vídeo devolvem ao lugar */
  const q = box.querySelector('.quadro'), cv = box.querySelector('.cv'), ui = document.querySelector('#telao .tl').cloneNode(true), $u = c => ui.querySelector('.tl-' + c), vb = $u('bar'), vv = $u('vol'), meio = document.querySelector('#telao .tl-meio').cloneNode(true);
  q.append(meio, ui); ui.classList.remove('aceso');
  /* clipes prontos: cada player nasce escondido no quadro, baixa o começo mudo e espera parado no zero */
  const G = new Map(), fala = (g, func, ...args) => g.f.contentWindow?.postMessage(JSON.stringify({ id: 1, channel: 'widget', event: 'command', func, args }), host);
  const monta = (b, auto) => { const f = document.createElement('iframe'); f.title = 'Clipe da Sonnora: ' + b.querySelector('b').textContent; f.tabIndex = -1; f.allow = 'autoplay; encrypted-media; fullscreen';
    f.src = `${host}/embed/${b.dataset.clipe}?` + new URLSearchParams({ enablejsapi: 1, autoplay: auto, controls: 0, disablekb: 1, fs: 0, rel: 0, playsinline: 1, iv_load_policy: 3, origin: location.origin }); return f; };
  const prepara = b => { if (LEVE || G.has(b)) return; const g = { f: monta(b, 0), ok: false, pronto: false, dur: 0 }; G.set(b, g); cv.append(g.f); largo(g.f, cv, HD);
    g.ping = setInterval(() => g.f.contentWindow?.postMessage(JSON.stringify({ id: 1, channel: 'widget', event: 'listening' }), host), 200); };
  addEventListener('message', e => { if (e.origin !== host) return; for (const [b, g] of G) { if (g.f.contentWindow !== e.source || c?.b === b) continue; let d; try { d = JSON.parse(e.data); } catch { return; }
      if (!g.ok) { g.ok = true; clearInterval(g.ping); ['onStateChange', 'onError'].forEach(x => fala(g, 'addEventListener', x)); fala(g, 'mute'); fala(g, 'playVideo'); }
      if (d.event === 'onError') { clearInterval(g.ping); g.f.remove(); G.delete(b); return; }
      const i = d.event === 'onStateChange' ? { playerState: d.info } : d.info; if (i?.duration) g.dur = i.duration;
      if (i?.playerState === 1) { if (!g.pronto) { g.pronto = true; fala(g, 'unloadModule', 'captions'); proximo(); } fala(g, 'pauseVideo'); fala(g, 'seekTo', 0, true); } return; } });
  if (!LEVE) { const bs = [...sec.querySelectorAll('[data-clipe]')]; new IntersectionObserver((e, o) => { if (!e.at(-1).isIntersecting) return; o.disconnect(); let espera = 0;
      proximo = () => { clearTimeout(espera); const b = bs.shift(); if (!b) return; prepara(b); espera = setTimeout(proximo, 7000); }; if (pre === 2 || on || want) proximo(); else espera = setTimeout(proximo, 7000); }, { rootMargin: '200% 0px' }).observe(sec); }
  let c = null, fechando = false, dormeT = 0, nevoaT = 0, luzT = 0;
  const diz = o => c?.f.contentWindow?.postMessage(JSON.stringify({ id: 1, channel: 'widget', ...o }), host), faz = (func, ...args) => diz({ event: 'command', func, args });
  const enche = r => r.style.setProperty('--p', (r.value / r.max * 100 || 0) + '%'), cheio = () => document.fullscreenElement === q || q.classList.contains('cheia');
  const nevoa = () => { q.classList.add('cobre'); clearTimeout(nevoaT); if (!c?.pausa) nevoaT = setTimeout(() => q.classList.remove('cobre'), 4200); };
  const pinta = () => { if (!c) return; const mudo = c.mudo || +vv.value === 0, d = Math.max(0, c.dur - 1); q.classList.toggle('pausado', c.pausa); ui.classList.toggle('mudo', mudo);
    $u('play').setAttribute('aria-label', c.pausa ? 'Tocar' : 'Pausar'); $u('mute').setAttribute('aria-label', mudo ? 'Ligar o som' : 'Tirar o som'); $u('full').setAttribute('aria-label', cheio() ? 'Sair da tela cheia' : 'Tela cheia');
    vb.max = Math.round(d) || 100; if (!c.puxa) vb.value = c.solto ? c.t : c.alvo || 0; $u('now').textContent = clock(+vb.value); $u('end').textContent = clock(d); vb.setAttribute('aria-valuetext', `${clock(+vb.value)} de ${clock(d)}`); enche(vb); enche(vv); };
  const acorda = () => { q.classList.remove('sumiu'); clearTimeout(dormeT); dormeT = setTimeout(() => c?.pausa ? acorda() : q.classList.add('sumiu'), 10000); };
  const troca = () => { if (!c) return; c.pausa = !c.pausa; faz(c.pausa ? 'pauseVideo' : 'playVideo'); pinta(); nevoa(); acorda(); };
  const som1 = ja => { c.mudo = false; if (!c.solto && ja !== true) return; faz('unMute'); faz('setVolume', +vv.value); };
  const tela = v => { if (!v) { if (document.fullscreenElement) document.exitFullscreen(); q.classList.remove('cheia'); } else if (q.requestFullscreen) q.requestFullscreen().catch(() => q.classList.add('cheia')); else q.classList.add('cheia'); setTimeout(pinta, 200); };
  /* transformação que põe o quadro exatamente em cima da janelinha */
  const sobre = b => { const a = b.querySelector('.tela').getBoundingClientRect(), z = q.getBoundingClientRect(); return `translate(${a.left - z.left}px,${a.top - z.top}px) scale(${a.width / z.width},${a.height / z.height})`; };
  const anda = (de, ate) => q.animate([{ transform: de }, { transform: ate }], { duration: calm ? 1 : 520, easing: 'cubic-bezier(.22,.9,.24,1)', fill: 'backwards' });
  const abre = b => { if (box.open) return; if (on || want) pause(); quiet(); const id = b.dataset.clipe, img = new Image(), g = G.get(b), f = g ? g.f : monta(b, 1); img.src = b.querySelector('img').currentSrc || b.querySelector('img').src; img.alt = '';
    box.setAttribute('aria-label', 'Clipe de ' + b.querySelector('b').textContent); q.style.setProperty('--r', id === 'xNAsD1NTRgM' ? '2.32' : 'calc(16/9)'); /* este clipe tem barras pretas: a janela fica no formato do filme */
    c = { b, f, t: 0, dur: g?.dur || 0, mudo: false, pausa: false, puxa: false, salto: null, ok: !!g?.ok, foi: false, em: Date.now() }; const eu = c;
    if (+vv.value < 5) vv.value = 85; q.className = 'quadro'; G.forEach((o, k) => o.f.classList.toggle('vez', k === b)); if (!g) { f.classList.add('vez'); cv.append(f); } cv.append(img); box.showModal(); eu.med = CEL ? anel(cv) : SEM; f.onload = () => eu.med.marco(28, 42); largo(f, cv, HD);
    const de = sobre(b); b.classList.add('fora'); box.classList.add('aberto');
    anda(de, 'none').finished.then(() => { if (c === eu && !fechando) { q.classList.add('pronto'); $u('play').focus({ preventScroll: true }); } }, () => 0); acorda(); pinta();
    if (eu.ok) { som1(true); faz('playVideo'); } else eu.ping = setInterval(() => diz({ event: 'listening' }), 200);
    /* navegador que barra o som: começa mudo, e o botão de som resolve */
    const plano = () => { if (c !== eu || eu.foi || eu.pausa) return; if (!eu.ok || eu.st === 3) { eu.plano = setTimeout(plano, 2500); return; } /* só está carregando: não é bloqueio */ eu.mudo = true; faz('mute'); faz('playVideo'); pinta(); }; eu.plano = setTimeout(plano, 5000); };
  addEventListener('message', e => { if (!c || fechando || e.origin !== host || e.source !== c.f.contentWindow) return; let d; try { d = JSON.parse(e.data); } catch { return; }
    if (!c.ok) { c.ok = true; c.med.marco(45, 58); clearInterval(c.ping); ['onStateChange', 'onError'].forEach(x => faz('addEventListener', x)); if (CEL) faz('setVolume', 0); else som1(true); if (!c.pausa) faz('playVideo'); }
    if (d.event === 'onError') { const g = G.get(c.b); if (g) { clearInterval(g.ping); G.delete(c.b); } return fecha(); }
    const i = d.event === 'onStateChange' ? { playerState: d.info } : d.info; if (!i || typeof i !== 'object') return;
    if (i.playerState != null) c.st = i.playerState;
    if (!c.foi) { if (i.playerState === 3) c.med.marco(60, 88); c.med.baixou(i, i.duration || c.dur); }
    if (i.duration) c.dur = i.duration; if (i.currentTime != null) { if (c.salto == null || Math.abs(i.currentTime - c.salto) < 3) { c.salto = null; c.t = i.currentTime; } }
    if (!c.foi && c.t > .05 && !c.pausa) { c.foi = true; faz('unloadModule', 'captions'); }
    /* não espera baixar tudo: assim que o começo roda, o anel fecha e som e imagem entram juntos */
    if (c.foi && !c.solto) { const eu = c; eu.med.fim(() => { if (c !== eu || fechando) return; eu.solto = true; if (eu.alvo) { eu.salto = eu.t = eu.alvo; faz('seekTo', eu.t, true); } if (!eu.mudo) som1(); q.classList.add('corre'); nevoa(); pinta(); }); }
    if (i.playerState === 0 || c.dur > 20 && c.t > c.dur - .9) return fecha(); /* sai antes das sugestões do YouTube */
    pinta(); });
  const fecha = () => { if (!box.open || fechando || !c) return; fechando = true; tela(false); c.med.tira(); const { b } = c; faz('pauseVideo'); clearInterval(c.ping); clearTimeout(c.plano); clearTimeout(nevoaT); clearTimeout(dormeT); q.className = 'quadro'; box.classList.remove('aberto');
    const fim = () => { fechando = false; const g = G.get(b), { f } = c; c = null; b.classList.remove('fora'); [...cv.children].forEach(x => { if (![...G.values()].some(o => o.f === x)) x.remove(); }); if (g) { f.classList.remove('vez'); fala(g, 'pauseVideo'); fala(g, 'seekTo', 0, true); } box.close(); b.focus({ preventScroll: true }); };
    requestAnimationFrame(() => anda('none', sobre(b)).finished.then(fim, fim)); };
  $u('play').onclick = meio.onclick = cv.onclick = troca; q.addEventListener('click', e => { if (e.target === q) troca(); }); /* clique que começa com os controles escondidos */ $u('full').onclick = () => tela(!cheio());
  vb.oninput = () => { c.puxa = true; pinta(); }; vb.onchange = () => { c.puxa = false; if (!c.solto) { c.alvo = +vb.value; return pinta(); } c.salto = c.t = +vb.value; faz('seekTo', c.t, true); nevoa(); pinta(); };
  vv.oninput = () => { som1(); pinta(); }; $u('mute').onclick = () => { if (c.mudo || +vv.value === 0) { if (+vv.value === 0) vv.value = 85; som1(); } else { c.mudo = true; faz('mute'); } pinta(); };
  ['pointermove', 'pointerdown', 'focusin', 'keydown'].forEach(x => box.addEventListener(x, acorda));
  box.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; ui.classList.add('aceso'); clearTimeout(luzT); luzT = setTimeout(() => ui.classList.remove('aceso'), 3500); });
  box.addEventListener('click', e => { if (e.target === box) fecha(); }); box.addEventListener('cancel', e => { e.preventDefault(); if (q.classList.contains('cheia')) tela(false); else fecha(); }); box.querySelector('.sr').onclick = fecha;
  document.addEventListener('fullscreenchange', pinta); ['wheel', 'touchmove'].forEach(x => box.addEventListener(x, e => { if (!e.target.closest('input')) e.preventDefault(); }, { passive: false })); /* o site não rola por trás */
}
