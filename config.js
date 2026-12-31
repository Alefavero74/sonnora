// Ajustes rápidos do site
window.SONNORA = {
  url: 'https://alefavero74.github.io/sonnora/',                 // endereço público do site, usado no link de compartilhar. Ex.: 'https://bandasonnora.com.br/'
  whatsapp: '55119999999', // PROVISÓRIO, trocar pelo número real. Só números, com DDI e DDD. Ex.: 5511999999999. O formulário de contato envia para cá
  telefones: [],           // telefones para ligação, com DDD. Ex.: ['(11) 99999-9999', '(11) 3333-3333']
  instagram: 'bandasonnora_oficial', // usuário da banda, sem @. A TV mostra o perfil ao vivo (precisa ser público). Vazio = seção escondida no site publicado
  telao: 'ZL9bpc_Xj04',    // código do vídeo do YouTube que passa no telão do show
  /* o que passa no telão antes do play: imagens ou vídeos curtos sem som (.mp4), na ordem */
  takes: ['assets/telao/fundo.mp4'], // montagem feita por sonnora-guardado/telao-original/cortar.py; a capa é o .webp de mesmo nome
  musica: '',              // ex.: 'assets/musica.mp3'. Vazio = base original gerada pelo synth
  musicaBpm: 118,          // andamento real da música acima
  musicaInicio: 0          // segundo em que cai o primeiro tempo
};
/* vídeos do próprio site: quem aceita AV1 recebe o arquivo .av1.mp4, com a mesma imagem e bem mais leve; os outros, o .mp4 comum */
window.videoLeve = src => /^assets\/(tv|plutao)\//.test(src || '') && !videoLeve.nao && document.createElement('video').canPlayType('video/mp4; codecs="av01.0.04M.08, mp4a.40.2"') === 'probably' ? src.replace(/\.mp4$/, '.av1.mp4') : src;
