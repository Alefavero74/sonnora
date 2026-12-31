// Seção Fala Régis Tadeu!: um vídeo só, que baixa e toca com som no clique. Original em sonnora-guardado/regis-original
{ const sec = document.querySelector('#regis'), cx = sec.querySelector('.reel'), bt = sec.querySelector('.reel-v'), bar = sec.querySelector('.s-bar'), ini = sec.querySelector('.s-now'), fim = sec.querySelector('.s-end'), DUR = 187.6;
  const hora = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'); let v = null, mexe = false, quer = false;
  const pinta = () => { const d = v?.duration || DUR, t = mexe ? +bar.value : v?.currentTime || 0; bar.max = Math.floor(d); if (!mexe) bar.value = t; bar.style.setProperty('--p', t / d * 100 + '%'); bar.setAttribute('aria-valuetext', `${hora(t)} de ${hora(d)}`); ini.textContent = hora(t); fim.textContent = hora(d);
    const on = !!v && !v.paused; cx.classList.toggle('rg-roda', on); cx.classList.toggle('rg-puxa', quer && on && v.readyState < 3); bt.setAttribute('aria-label', on ? 'Pausar o vídeo do Regis Tadeu' : 'Assistir ao vídeo do Regis Tadeu'); };
  const cria = () => { v = document.createElement('video'); v.playsInline = true; v.preload = 'auto'; v.tabIndex = -1; v.src = 'assets/regis/01.mp4';
    for (const e of ['play', 'pause', 'playing', 'waiting', 'timeupdate', 'loadedmetadata', 'seeked']) v.addEventListener(e, pinta);
    v.addEventListener('playing', () => cx.classList.add('rg-viva')); v.addEventListener('ended', () => { quer = false; cx.classList.remove('rg-viva'); v.currentTime = 0; pinta(); });
    v.onerror = () => { quer = false; v.remove(); v = null; cx.classList.remove('rg-viva'); pinta(); open('https://www.instagram.com/reel/DDps3HOypgw/', '_blank', 'noopener'); }; bt.prepend(v); };
  const para = () => { quer = false; v?.pause(); };
  const toca = () => { if (window.Synth?.playing) document.querySelector('#play').click(); if (!v) cria(); quer = true; v.play().catch(() => { quer = false; pinta(); }); pinta(); };
  bt.onclick = () => v && !v.paused ? para() : toca();
  bar.oninput = () => { mexe = true; pinta(); }; bar.onchange = () => { mexe = false; if (!v) { const t = +bar.value; toca(); v?.addEventListener('loadedmetadata', () => v.currentTime = t, { once: true }); } else v.currentTime = +bar.value; pinta(); };
  /* um som por vez no site; fora da tela, pausa */
  document.addEventListener('play', e => { if (e.target !== v && !e.target.muted) para(); }, true);
  document.querySelector('#play').addEventListener('click', e => { if (e.isTrusted) para(); }); document.querySelector('#telao .ouvir').addEventListener('click', para);
  addEventListener('disco:play', para); addEventListener('sala:play', para);
  new IntersectionObserver(e => { if (!e.at(-1).isIntersecting) para(); }, { threshold: .1 }).observe(bt);
  pinta();
}
