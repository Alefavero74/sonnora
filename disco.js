// Player do disco Singularidade Groovitacional: músicas completas, tocadas do canal da banda no YouTube
{ const sec = document.querySelector('#spotify'), $q = s => sec.querySelector(s), som = $q('.som'), slot = $q('.toca'), list = $q('.lista'), pp = $q('.s-play'), bar = $q('.s-bar'), note = $q('.s-nota'), host = 'https://www.youtube-nocookie.com';
  /* título, segundos, vídeo no canal da banda, reserva (faixa oficial da distribuidora), convidado */
  const T = [['Em Algum Lugar', 245, 'Sym0coBVN0c', 'CTtySl98xz0', 'Plutão Já Foi Planeta'], ['Festa', 223, 'nNWFsmu26cI', 'pHACCfs6Gyw'], ['Juro', 230, 'fFr2CA99GtE', 'cIo985fsLco'], ['Não Temos Pressa', 230, 'eytPRYhv9Tw', 'GU-tEMzLvr8'], ['Pequenas Caixas de Rancor', 224, 'jBJnMt9CcoE', 'O_DkQ5jNwyk'],
    ['Pra Te Levar Dançando', 221, 'aRY75wMyZ5o', 'jDDOvFiZgzY'], ['Sei', 220, 'E9SaWBm_s_Q', '3Ze8Xot8Qxs'], ['Tudo Bem', 245, '78BAlwnboDA', 'Yhr7FJ3VtHE'], ['Valeu a Pena', 208, 'n5hzmd-Z-Xk', 'HD_rKeLCZ0s'], ['Vem', 216, 'vFBs7y1bVPk', 'zcgwmQtSak8']];
  const clock = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  let f = null, ready = false, at = 0, take = 2, on = false, want = false, drag = false, loaded = '', dur = T[0][1], pos = 0, seek = null, since = 0;
  const post = o => f?.contentWindow?.postMessage(JSON.stringify({ id: 1, channel: 'widget', ...o }), host), send = (func, ...args) => post({ event: 'command', func, args });
  const rows = T.map(([t, s], i) => { const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.innerHTML = `<i aria-hidden="true"><em>${i + 1}</em><u></u><u></u><u></u></i><b>${t}</b><time>${clock(s)}</time>`; b.onclick = () => i === at ? toggle() : go(i); li.append(b); list.append(li); return b; });
  const paint = () => { som.classList.toggle('on', on); som.classList.toggle('abrindo', want && !on); pp.setAttribute('aria-label', on ? 'Pausar' : 'Tocar');
    rows.forEach((b, i) => { b.classList.toggle('esta', i === at); b.setAttribute('aria-label', `${i === at && on ? 'Pausar' : 'Tocar'} ${T[i][0]}, ${clock(T[i][1])}`); if (i === at) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    $q('.s-nome').textContent = T[at][0]; $q('.s-quem').textContent = T[at][4] ? `Sonnora e ${T[at][4]}` : 'Sonnora'; };
  const prog = () => { bar.max = Math.round(dur); if (!drag) bar.value = pos; bar.style.setProperty('--p', (bar.value / bar.max * 100 || 0) + '%'); $q('.s-now').textContent = clock(+bar.value); $q('.s-end').textContent = clock(dur); bar.setAttribute('aria-valuetext', `${clock(+bar.value)} de ${clock(dur)}`); };
  /* um som por vez no site */
  const quiet = () => { dispatchEvent(new Event('disco:play')); if (window.Synth?.playing) document.querySelector('#play').click(); document.querySelectorAll('.shot video').forEach(v => { if (!v.muted) v.pause(); }); };
  /* vídeo limpo: a capa cobre os segundos em que o YouTube mostra título, logo e botões (início, pausa e salto) */
  let limpo = 0; const cobre = () => { clearTimeout(limpo); som.classList.remove('video'); if (on) limpo = setTimeout(() => { if (on) som.classList.add('video'); }, 4500); };
  const pause = () => { setTimeout(cobre); want = on = false; send('pauseVideo'); paint(); };
  const play = () => { want = true; since = Date.now(); note.textContent = ''; quiet(); paint(); if (!f) wire(); if (!ready) return; /* começa assim que o vídeo responder */
    send('unMute'); send('setVolume', 100); if (loaded === T[at][take]) send('playVideo'); else { loaded = T[at][take]; send('loadVideoById', loaded, 0); } };
  const go = (i, start = true) => { at = (i + T.length) % T.length; take = 2; dur = T[at][1]; pos = 0; seek = null; on = false; cobre(); if (start) play(); else { want = false; send('pauseVideo'); paint(); } prog(); };
  const toggle = () => on || want ? pause() : play();
  const jump = s => { cobre(); seek = pos = s; send('seekTo', s, true); prog(); };
  pp.onclick = toggle; $q('.s-ant').onclick = () => pos > 4 ? jump(0) : go(at - 1, on || want); $q('.s-prox').onclick = () => go(at + 1, on || want);
  bar.oninput = () => { drag = true; prog(); }; bar.onchange = () => { drag = false; if (loaded === T[at][take]) jump(+bar.value); else prog(); };
  const passa = () => { if (at < T.length - 1) go(at + 1); else go(0, false); };
  const falha = () => { if (take === 2) { take = 3; if (want || on) play(); } else { note.textContent = `${T[at][0]} não abriu agora. Escolha outra música.`; pause(); } };
  const state = s => { if (loaded !== T[at][take]) return;
    if (s === 1) { if (!on) { if (!want) quiet(); on = true; want = false; cobre(); send('unloadModule', 'captions'); paint(); } } else if (s === 2 && on) { on = false; cobre(); paint(); } else if (s === 0 && on) passa(); };
  const wire = () => { f = document.createElement('iframe'); f.title = 'Vídeo da música que está tocando'; f.allow = 'autoplay; encrypted-media'; loaded = T[at][take];
    f.src = `${host}/embed/${loaded}?` + new URLSearchParams({ enablejsapi: 1, controls: 0, disablekb: 1, fs: 0, rel: 0, playsinline: 1, iv_load_policy: 3, origin: location.origin });
    const ping = setInterval(() => post({ event: 'listening' }), 200);
    addEventListener('message', e => { if (e.origin !== host || e.source !== f.contentWindow) return; let d; try { d = JSON.parse(e.data); } catch { return; }
      if (!ready) { ready = true; clearInterval(ping); ['onStateChange', 'onError'].forEach(x => send('addEventListener', x)); if (want) play(); }
      if (d.event === 'onError') return falha();
      const i = d.event === 'onStateChange' ? { playerState: d.info } : d.info; if (!i || typeof i !== 'object') return;
      const cur = i.videoData?.video_id; if (cur && cur !== loaded) return;
      if (i.playerState != null) state(i.playerState);
      if (!on) return; if (i.duration > 1) dur = i.duration;
      if (i.currentTime != null) { if (seek != null && Math.abs(i.currentTime - seek) > 3) return; seek = null; pos = Math.min(i.currentTime, dur); prog(); if (dur > 20 && pos > dur - .7) passa(); } }); /* sai antes das sugestões do YouTube */
    slot.append(f); };
  setInterval(() => { if (want && !on && Date.now() - since > 12000) { want = false; note.textContent = 'A música não abriu. Confira a conexão e tente de novo.'; paint(); } }, 1000);
  paint(); prog();
  new IntersectionObserver((e, o) => { if (e.at(-1).isIntersecting) { o.disconnect(); if (!f) wire(); } }, { rootMargin: '60% 0px' }).observe(sec);
  document.querySelector('#play').addEventListener('click', e => { if (e.isTrusted && (on || want)) pause(); });
  document.querySelector('#telao .ouvir').addEventListener('click', () => { if (on || want) pause(); });
  document.addEventListener('play', e => { if (!e.target.muted && e.target.closest?.('.shot,.reel') && (on || want)) pause(); }, true);
  addEventListener('sala:play', () => { if (on || want) pause(); });

  /* clipes: cada janelinha passa um trecho sem som, só enquanto está na tela; a imagem de capa cobre os primeiros segundos, quando o YouTube mostra o título */
  const START = 45, calm = matchMedia('(prefers-reduced-motion:reduce)').matches || navigator.connection?.saveData, box = document.querySelector('#clipe');
  /* o YouTube escolhe a qualidade pelo tamanho do player: ele é montado grande e reduzido na tela, e já começa em alta */
  const largo = (f, el, alvo) => f.style.setProperty('--k', Math.max(1, alvo / (el.clientWidth * devicePixelRatio || alvo)).toFixed(3)), HD = innerWidth > 700 ? 1920 : 1280;
  const wins = [...sec.querySelectorAll('[data-clipe]')].map(b => { const id = b.dataset.clipe, tela = b.querySelector('.tela'); let v = null, ok = false, see = false, run = 0, dur = 0;
    const tell = o => v?.contentWindow?.postMessage(JSON.stringify({ id: 1, channel: 'widget', ...o }), host), cmd = (func, ...args) => tell({ event: 'command', func, args }), rest = () => { clearTimeout(run); run = 0; tela.classList.remove('viva'); };
    const make = () => { v = document.createElement('iframe'); v.tabIndex = -1; v.title = 'Trecho do clipe, sem som'; v.setAttribute('aria-hidden', 'true'); v.allow = 'autoplay; encrypted-media';
      v.src = `${host}/embed/${id}?` + new URLSearchParams({ enablejsapi: 1, autoplay: 1, mute: 1, start: START, controls: 0, disablekb: 1, fs: 0, rel: 0, playsinline: 1, iv_load_policy: 3, origin: location.origin });
      const ping = setInterval(() => tell({ event: 'listening' }), 250);
      addEventListener('message', e => { if (e.origin !== host || e.source !== v.contentWindow) return; let d; try { d = JSON.parse(e.data); } catch { return; }
        if (!ok) { ok = true; clearInterval(ping); cmd('addEventListener', 'onStateChange'); if (!see || box.open) cmd('pauseVideo'); }
        const i = d.event === 'onStateChange' ? { playerState: d.info } : d.info; if (!i || typeof i !== 'object') return; if (i.duration) dur = i.duration;
        if (i.playerState === 1 && !run) { cmd('unloadModule', 'captions'); run = setTimeout(() => tela.classList.add('viva'), 4500); } else if (i.playerState === 2 || i.playerState === 0) rest();
        if (dur > 60 && i.currentTime > dur - 14) { rest(); cmd('seekTo', START, true); cmd('playVideo'); } });
      largo(v, tela, 854); tela.prepend(v); };
    const set = on => { see = on; if (calm) return; if (on && !v) make(); else if (ok) cmd(on && !box.open ? 'playVideo' : 'pauseVideo'); };
    new IntersectionObserver(e => set(e.at(-1).isIntersecting), { threshold: .25 }).observe(b);
    b.onclick = () => abre(b);
    return () => set(see); });
  /* clipe aberto: cresce da janelinha até o centro, com os mesmos controles do telão; clique fora, Esc ou o fim do vídeo devolvem ao lugar */
  const q = box.querySelector('.quadro'), cv = box.querySelector('.cv'), ui = document.querySelector('#telao .tl').cloneNode(true), $u = c => ui.querySelector('.tl-' + c), vb = $u('bar'), vv = $u('vol'), meio = document.querySelector('#telao .tl-meio').cloneNode(true);
  q.append(meio, ui); ui.classList.remove('aceso');
  let c = null, fechando = false, dormeT = 0, nevoaT = 0, luzT = 0;
  const diz = o => c?.f.contentWindow?.postMessage(JSON.stringify({ id: 1, channel: 'widget', ...o }), host), faz = (func, ...args) => diz({ event: 'command', func, args });
  const enche = r => r.style.setProperty('--p', (r.value / r.max * 100 || 0) + '%'), cheio = () => document.fullscreenElement === q || q.classList.contains('cheia');
  const nevoa = () => { q.classList.add('cobre'); clearTimeout(nevoaT); if (!c?.pausa) nevoaT = setTimeout(() => q.classList.remove('cobre'), 4200); };
  const pinta = () => { if (!c) return; const mudo = c.mudo || +vv.value === 0, d = Math.max(0, c.dur - 1); q.classList.toggle('pausado', c.pausa); ui.classList.toggle('mudo', mudo);
    $u('play').setAttribute('aria-label', c.pausa ? 'Tocar' : 'Pausar'); $u('mute').setAttribute('aria-label', mudo ? 'Ligar o som' : 'Tirar o som'); $u('full').setAttribute('aria-label', cheio() ? 'Sair da tela cheia' : 'Tela cheia');
    vb.max = Math.round(d) || 100; if (!c.puxa) vb.value = c.t; $u('now').textContent = clock(+vb.value); $u('end').textContent = clock(d); vb.setAttribute('aria-valuetext', `${clock(+vb.value)} de ${clock(d)}`); enche(vb); enche(vv); };
  const acorda = () => { q.classList.remove('sumiu'); clearTimeout(dormeT); dormeT = setTimeout(() => c?.pausa ? acorda() : q.classList.add('sumiu'), 10000); };
  const troca = () => { if (!c) return; c.pausa = !c.pausa; faz(c.pausa ? 'pauseVideo' : 'playVideo'); pinta(); nevoa(); acorda(); };
  const som1 = () => { c.mudo = false; faz('unMute'); faz('setVolume', +vv.value); };
  const tela = v => { if (!v) { if (document.fullscreenElement) document.exitFullscreen(); q.classList.remove('cheia'); } else if (q.requestFullscreen) q.requestFullscreen().catch(() => q.classList.add('cheia')); else q.classList.add('cheia'); setTimeout(pinta, 200); };
  /* transformação que põe o quadro exatamente em cima da janelinha */
  const sobre = b => { const a = b.querySelector('.tela').getBoundingClientRect(), z = q.getBoundingClientRect(); return `translate(${a.left - z.left}px,${a.top - z.top}px) scale(${a.width / z.width},${a.height / z.height})`; };
  const anda = (de, ate) => q.animate([{ transform: de }, { transform: ate }], { duration: calm ? 1 : 520, easing: 'cubic-bezier(.22,.9,.24,1)', fill: 'backwards' });
  const abre = b => { if (box.open) return; if (on || want) pause(); quiet(); const id = b.dataset.clipe, img = new Image(), f = document.createElement('iframe'); img.src = b.querySelector('img').src; img.alt = '';
    box.setAttribute('aria-label', 'Clipe de ' + b.querySelector('b').textContent); q.style.setProperty('--r', id === 'xNAsD1NTRgM' ? '2.32' : 'calc(16/9)'); /* este clipe tem barras pretas: a janela fica no formato do filme */
    c = { b, f, t: 0, dur: 0, mudo: false, pausa: false, puxa: false, salto: null, ok: false, foi: false, em: Date.now() }; const eu = c;
    f.title = 'Clipe da Sonnora: ' + b.querySelector('b').textContent; f.tabIndex = -1; f.allow = 'autoplay; encrypted-media; fullscreen';
    f.src = `${host}/embed/${id}?` + new URLSearchParams({ enablejsapi: 1, autoplay: 1, controls: 0, disablekb: 1, fs: 0, rel: 0, playsinline: 1, iv_load_policy: 3, origin: location.origin });
    if (+vv.value < 5) vv.value = 85; q.className = 'quadro'; cv.replaceChildren(f, img); box.showModal(); largo(f, cv, HD);
    /* capa em alta, quando o vídeo tem uma */
    if (id !== 'xNAsD1NTRgM') { const g = new Image(); g.onload = () => { if (g.naturalWidth > 640) img.src = g.src; }; g.src = `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`; } else img.src = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`; wins.forEach(w => w()); const de = sobre(b); b.classList.add('fora'); box.classList.add('aberto');
    anda(de, 'none').finished.then(() => { if (c === eu && !fechando) { q.classList.add('pronto'); $u('play').focus({ preventScroll: true }); } }, () => 0); acorda(); pinta();
    eu.ping = setInterval(() => diz({ event: 'listening' }), 200);
    /* navegador que barra o som: começa mudo, e o botão de som resolve */
    eu.plano = setTimeout(() => { if (c === eu && !eu.foi) { eu.mudo = true; faz('mute'); faz('playVideo'); pinta(); } }, 5000); };
  addEventListener('message', e => { if (!c || fechando || e.origin !== host || e.source !== c.f.contentWindow) return; let d; try { d = JSON.parse(e.data); } catch { return; }
    if (!c.ok) { c.ok = true; clearInterval(c.ping); ['onStateChange', 'onError'].forEach(x => faz('addEventListener', x)); faz('setVolume', +vv.value); if (!c.pausa) faz('playVideo'); }
    if (d.event === 'onError') return fecha();
    const i = d.event === 'onStateChange' ? { playerState: d.info } : d.info; if (!i || typeof i !== 'object') return;
    if (i.duration) c.dur = i.duration; if (i.currentTime != null) { if (c.salto == null || Math.abs(i.currentTime - c.salto) < 3) { c.salto = null; c.t = i.currentTime; } }
    if (!c.foi && c.t > .05 && !c.pausa) { c.foi = true; c.ini = Date.now(); faz('unloadModule', 'captions'); }
    /* a capa só sai quando a imagem já chegou em alta, ou depois de 2,5 s */
    if (i.playbackQuality) c.hd = /^(hd|high)/.test(i.playbackQuality); if (c.foi && !q.classList.contains('corre') && Date.now() - c.ini > (c.hd ? 900 : 2500)) { q.classList.add('corre'); nevoa(); }
    if (i.playerState === 0 || c.dur > 20 && c.t > c.dur - .9) return fecha(); /* sai antes das sugestões do YouTube */
    pinta(); });
  const fecha = () => { if (!box.open || fechando || !c) return; fechando = true; tela(false); const { b } = c; faz('pauseVideo'); clearInterval(c.ping); clearTimeout(c.plano); clearTimeout(nevoaT); clearTimeout(dormeT); q.className = 'quadro'; box.classList.remove('aberto');
    const fim = () => { fechando = false; c = null; b.classList.remove('fora'); cv.replaceChildren(); box.close(); b.focus({ preventScroll: true }); wins.forEach(w => w()); };
    requestAnimationFrame(() => anda('none', sobre(b)).finished.then(fim, fim)); };
  $u('play').onclick = meio.onclick = cv.onclick = troca; q.addEventListener('click', e => { if (e.target === q) troca(); }); /* clique que começa com os controles escondidos */ $u('full').onclick = () => tela(!cheio());
  vb.oninput = () => { c.puxa = true; pinta(); }; vb.onchange = () => { c.puxa = false; c.salto = c.t = +vb.value; faz('seekTo', c.t, true); nevoa(); pinta(); };
  vv.oninput = () => { som1(); pinta(); }; $u('mute').onclick = () => { if (c.mudo || +vv.value === 0) { if (+vv.value === 0) vv.value = 85; som1(); } else { c.mudo = true; faz('mute'); } pinta(); };
  ['pointermove', 'pointerdown', 'focusin', 'keydown'].forEach(x => box.addEventListener(x, acorda));
  box.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; ui.classList.add('aceso'); clearTimeout(luzT); luzT = setTimeout(() => ui.classList.remove('aceso'), 3500); });
  box.addEventListener('click', e => { if (e.target === box) fecha(); }); box.addEventListener('cancel', e => { e.preventDefault(); if (q.classList.contains('cheia')) tela(false); else fecha(); }); box.querySelector('.sr').onclick = fecha;
  document.addEventListener('fullscreenchange', pinta); ['wheel', 'touchmove'].forEach(x => box.addEventListener(x, e => { if (!e.target.closest('input')) e.preventDefault(); }, { passive: false })); /* o site não rola por trás */
}
