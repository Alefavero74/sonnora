// Seção Plutão Já Foi Planeta: três reels na vertical. Passam sem som enquanto estão na tela; o clique liga o som de um por vez
{ const sec = document.querySelector('#plutao'), data = window.SONNORA_PLUTAO || [], cards = [...sec.querySelectorAll('.reel')], calm = matchMedia('(prefers-reduced-motion:reduce)').matches || navigator.connection?.saveData;
  const all = cards.map((b, i) => { const p = data[i], tela = b.querySelector('.reel-v'), nome = b.querySelector('b').textContent; if (!p) { b.parentNode.remove(); return null; }
    const code = /\/(?:p|reel)\/([\w-]+)/.exec(p.link)[1]; let v = null, see = false, som = false, held = false, capa = Promise.resolve();
    if (p.capa) { const img = new Image(); img.alt = ''; img.decoding = 'async'; img.loading = 'lazy'; img.fetchPriority = 'high'; capa = new Promise(r => { img.onload = r; img.onerror = () => { img.remove(); r(); }; }); tela.append(img); img.src = p.capa; }
    const paint = () => { const tem = som && v && (enche || !v.paused); b.classList.toggle('som-on', tem); b.setAttribute('aria-label', `${tem ? 'Tirar o som de' : 'Ouvir'} ${nome}`); };
    /* o endereço do Instagram vence: se o vídeo não abrir, entra o quadro oficial do post, recortado no vídeo */
    const oficial = () => { clearTimeout(relogio); clearTimeout(espera); enche = false; const f = document.createElement('iframe'); f.title = nome; f.allow = 'autoplay; encrypted-media; fullscreen'; f.scrolling = 'no'; f.src = `https://www.instagram.com/p/${code}/embed/`; tela.replaceChildren(f); v = null; b.classList.add('oficial'); const fit = () => { const s = tela.clientWidth / 281; f.style.transform = `translate(${-59.5 * s}px,${-54 * s}px) scale(${s})`; }; fit(); addEventListener('resize', fit); };
    /* medidor: o vídeo só começa quando há `meta` segundos já baixados à frente; a porcentagem é quanto disso já chegou.
       Se a internet parar o vídeo no meio, ele junta uma reserva maior antes de continuar */
    const med = document.createElement('span'); med.className = 'reel-med'; med.setAttribute('aria-hidden', 'true'); med.innerHTML = '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44"/><circle class="cheio" cx="50" cy="50" r="44" pathLength="100"/></svg><b>0%</b>';
    let meta = 1, pct = 0, enche = false, visto = false, relogio = 0, espera = 0, mudou = 0, antes = -1;
    const frente = () => { const t = v.currentTime, r = v.buffered; let ate = t; for (let k = 0; k < r.length; k++) if (r.start(k) <= t + .2 && r.end(k) > ate) ate = r.end(k); return ate - t; };
    const cota = () => { if (!v?.duration) return 0; const c = frente() / Math.max(.1, Math.min(meta, v.duration - v.currentTime - .3)); return c >= 1 || c > 0 && v.networkState === 1 ? 1 : c; }; /* 1 = o navegador já parou de baixar */
    const toca = () => { if (!enche) v?.play().catch(() => { if (som) { mudo(); v.play().catch(() => {}); } }); };
    const some = () => { visto = false; med.classList.remove('on'); };
    const mede = () => { const c = cota(), agora = performance.now(); if (c !== antes) { antes = c; mudou = agora; } else if (enche && !c && see && v?.networkState !== 2 && agora - mudou > 4000) { mudou = agora; v?.play().catch(() => {}); } /* iPhone: só baixa depois do play */
      if (enche && c >= 1 && !visto) { enche = false; if (see || som) toca(); }
      const a = enche && c < 1 ? Math.max(2, Math.min(99, c * 100)) : 100; if (a > pct) pct = Math.min(a, pct + Math.max(a < 100 ? .5 : 7, (a - pct) * .15)); med.style.setProperty('--p', pct); med.lastChild.textContent = Math.floor(pct) + '%';
      if (enche && pct >= 100) { enche = false; if (see || som) toca(); } /* com o anel na tela, o vídeo só entra no 100% */
      if (enche || visto && pct < 100) relogio = setTimeout(mede, 33); else some(); };
    const junta = ms => { clearTimeout(relogio); clearTimeout(espera); enche = true; pct = 0; antes = -1; mudou = performance.now(); mede(); espera = setTimeout(() => { if (enche) { visto = true; tela.append(med); med.offsetWidth; med.classList.add('on'); } }, ms); };
    const parou = () => { clearTimeout(espera); espera = setTimeout(() => { if (enche || !v || v.paused || v.readyState > 2) return; meta = Math.min(12, meta * 2); if (cota() >= 1) return; v.pause(); junta(0); }, 400); };
    const make = () => { v = document.createElement('video'); v.loop = v.muted = v.playsInline = true; v.preload = 'auto'; v.tabIndex = -1; v.onwaiting = parou; v.onplaying = () => { tela.classList.add('viva'); paint(); }; v.onpause = paint; v.onerror = () => { if (/\.av1\.mp4/.test(v.src)) { videoLeve.nao = true; v.src = p.video; } else oficial(); }; v.src = videoLeve(p.video); tela.prepend(v); junta(200); };
    const roda = () => { if (b.classList.contains('oficial')) return; if (!v) { if (!p.video) return oficial(); make(); } toca(); };
    const mudo = () => { som = false; if (v) v.muted = true; paint(); };
    /* o vídeo começa a vir um pouco antes de aparecer, para já entrar rodando. No celular, onde aparece um por vez, só o primeiro */
    if (p.video && !calm && !(i && document.documentElement.classList.contains('cel'))) new IntersectionObserver((e, o) => { if (!e.at(-1).isIntersecting) return; o.disconnect(); /* primeiro a capa, depois o vídeo */ capa.then(() => { if (!v && !b.classList.contains('oficial')) make(); }); }, { rootMargin: '700px 0px' }).observe(b);
    new IntersectionObserver(e => { see = e.at(-1).isIntersecting; if (see) { if (!calm || som) roda(); } else { if (som) mudo(); v?.pause(); } }, { threshold: .4 }).observe(b);
    b.onclick = () => { if (b.classList.contains('oficial')) return; if (som && (enche || !v.paused)) { mudo(); if (calm) v.pause(); return; }
      all.forEach(x => x && x.b !== b && x.mudo()); if (window.Synth?.playing) document.querySelector('#play').click(); roda(); v.pause(); som = true; v.muted = false; v.currentTime = 0; toca(); paint(); }; /* o evento de play com som para o disco, a TV e o telão */
    paint(); return { b, mudo }; });
  const cala = () => all.forEach(x => x?.mudo());
  document.addEventListener('play', e => { if (!e.target.muted && !e.target.closest?.('#plutao')) cala(); }, true);
  document.querySelector('#play').addEventListener('click', e => { if (e.isTrusted) cala(); }); document.querySelector('#telao .ouvir').addEventListener('click', cala);
  addEventListener('disco:play', cala); addEventListener('sala:play', cala);
}
