// Seção Plutão Já Foi Planeta: três reels na vertical. Passam sem som enquanto estão na tela; o clique liga o som de um por vez
{ const sec = document.querySelector('#plutao'), data = window.SONNORA_PLUTAO || [], cards = [...sec.querySelectorAll('.reel')], calm = matchMedia('(prefers-reduced-motion:reduce)').matches || navigator.connection?.saveData;
  const all = cards.map((b, i) => { const p = data[i], tela = b.querySelector('.reel-v'), nome = b.querySelector('b').textContent; if (!p) { b.parentNode.remove(); return null; }
    const code = /\/(?:p|reel)\/([\w-]+)/.exec(p.link)[1]; let v = null, see = false, som = false, held = false;
    if (p.capa) { const img = new Image(); img.alt = ''; img.decoding = 'async'; img.onerror = () => img.remove(); img.loading = 'lazy'; tela.append(img); img.src = p.capa; }
    const paint = () => { const tem = som && v && !v.paused; b.classList.toggle('som-on', tem); b.setAttribute('aria-label', `${tem ? 'Tirar o som de' : 'Ouvir'} ${nome}`); };
    /* o endereço do Instagram vence: se o vídeo não abrir, entra o quadro oficial do post, recortado no vídeo */
    const oficial = () => { const f = document.createElement('iframe'); f.title = nome; f.allow = 'autoplay; encrypted-media; fullscreen'; f.scrolling = 'no'; f.src = `https://www.instagram.com/p/${code}/embed/`; tela.replaceChildren(f); v = null; b.classList.add('oficial'); const fit = () => { const s = tela.clientWidth / 281; f.style.transform = `translate(${-59.5 * s}px,${-54 * s}px) scale(${s})`; }; fit(); addEventListener('resize', fit); };
    const make = () => { v = document.createElement('video'); v.loop = v.muted = v.playsInline = true; v.preload = 'auto'; v.tabIndex = -1; v.onplaying = () => { tela.classList.add('viva'); paint(); }; v.onpause = paint; v.onerror = () => { if (/\.av1\.mp4/.test(v.src)) { videoLeve.nao = true; v.src = p.video; v.play().catch(() => {}); } else oficial(); }; v.src = videoLeve(p.video); tela.prepend(v); };
    const roda = () => { if (b.classList.contains('oficial')) return; if (!v) { if (!p.video) return oficial(); make(); } v.play().catch(() => {}); };
    const mudo = () => { som = false; if (v) v.muted = true; paint(); };
    /* o vídeo começa a vir um pouco antes de aparecer, para já entrar rodando */
    if (p.video && !calm) new IntersectionObserver((e, o) => { if (!e.at(-1).isIntersecting) return; o.disconnect(); if (!v && !b.classList.contains('oficial')) make(); }, { rootMargin: '700px 0px' }).observe(b);
    new IntersectionObserver(e => { see = e.at(-1).isIntersecting; if (see) { if (!calm || som) roda(); } else { if (som) mudo(); v?.pause(); } }, { threshold: .4 }).observe(b);
    b.onclick = () => { if (b.classList.contains('oficial')) return; if (som && !v.paused) { mudo(); if (calm) v.pause(); return; }
      all.forEach(x => x && x.b !== b && x.mudo()); if (window.Synth?.playing) document.querySelector('#play').click(); roda(); v.pause(); som = true; v.muted = false; v.currentTime = 0; v.play().catch(() => { mudo(); v.play().catch(() => {}); }); paint(); }; /* o evento de play com som para o disco, a TV e o telão */
    paint(); return { b, mudo }; });
  const cala = () => all.forEach(x => x?.mudo());
  document.addEventListener('play', e => { if (!e.target.muted && !e.target.closest?.('#plutao')) cala(); }, true);
  document.querySelector('#play').addEventListener('click', e => { if (e.isTrusted) cala(); }); document.querySelector('#telao .ouvir').addEventListener('click', cala);
  addEventListener('disco:play', cala); addEventListener('sala:play', cala);
}
