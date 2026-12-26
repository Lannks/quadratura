// Trilha em loop sem emenda e, por baixo dela, os passos do corredor. Mais nada.
(function (g) {
  // A gravação toca inteira (221 s). A próxima cópia entra aos 210,5 s: é o instante em que a tigela
  // bateria de novo no ritmo da própria música, enquanto a cauda da cópia anterior ainda soa.
  const VOLTA = 210.5;
  const BATIDAS = [.08, 14.07, 25.06, 36.24, 50.24, 61.26, 72.16, 75.69, 79.01, 82.21, 94.81, 105.81, 111.24, 115.11, 127.66, 138.49, 152.49, 163.52, 175.6, 179.04, 182.45, 185.86, 199.51];
  let cx, mus, pas, sala, ruido, buf, inicio = 0, prox = 0, ultima = -1, carregando, bytes;
  const vol = { musica: .8, passos: .6 };
  const S = {
    VOLTA, BATIDAS, vol, erro: false,
    async liga() {
      if (cx) { if (cx.state === 'suspended' && !document.hidden) cx.resume().catch(() => {}); if (!buf) S.carrega(); return; }
      try {
        cx = new (window.AudioContext || window.webkitAudioContext)();
        cx.resume().catch(() => {});
        mus = cx.createGain(); mus.gain.value = vol.musica; mus.connect(cx.destination);
        pas = cx.createGain(); pas.gain.value = vol.passos; pas.connect(cx.destination);
        // eco longo e baixo: os passos soam num espaço imenso
        const n = Math.floor(cx.sampleRate * 2.2), ir = cx.createBuffer(2, n, cx.sampleRate);
        for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let b = 0; for (let i = 0; i < n; i++) { b += .22 * (Math.random() * 2 - 1 - b); d[i] = b * Math.pow(1 - i / n, 3.2); } }
        sala = cx.createConvolver(); sala.buffer = ir; const g = cx.createGain(); g.gain.value = .55; sala.connect(g).connect(pas);
        ruido = cx.createBuffer(1, cx.sampleRate >> 1, cx.sampleRate); const r = ruido.getChannelData(0); for (let i = 0; i < r.length; i++) r[i] = Math.random() * 2 - 1;
      } catch (e) { S.erro = true; return; }
      S.carrega();
    },
    // o arquivo começa a baixar junto com a página; a música entra no primeiro clique ou tecla
    baixa() { return bytes = bytes || fetch('som/trilha.mp3').then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }); },
    async carrega() {
      if (carregando) return; carregando = true;
      try {
        const copia = (await S.baixa()).slice(0);
        buf = await cx.decodeAudioData(copia); bytes = Promise.resolve(null);
        inicio = prox = cx.currentTime + .1; S.agenda();
      } catch (e) { S.erro = true; carregando = false; bytes = null; }
    },
    // mantém sempre a próxima cópia marcada no relógio do áudio (precisão de amostra)
    agenda() {
      if (!buf) return;
      while (prox < cx.currentTime + 20) {
        const s = cx.createBufferSource(); s.buffer = buf; s.connect(mus); s.start(prox); prox += VOLTA;
      }
    },
    // devolve true no quadro em que a tigela bate
    batida() {
      if (!buf) return false; S.agenda();
      const t = cx.currentTime - inicio; if (t < 0) return false;
      const v = Math.floor(t / VOLTA), u = t - v * VOLTA; let i = -1;
      while (i + 1 < BATIDAS.length && BATIDAS[i + 1] <= u) i++;
      const id = v * 100 + i; if (i >= 0 && id !== ultima) { const nova = u - BATIDAS[i] < .4; ultima = id; return nova; }
      return false;
    },
    tocando: () => !!buf,
    volume(q, v) { vol[q] = v; const n = q === 'musica' ? mus : pas; if (n) n.gain.setTargetAtTime(v, cx.currentTime, .05); },
    pausa(p) { if (cx) (p ? cx.suspend() : cx.resume()).catch(() => {}); },
    // um pé tocando o chão: baque surdo + roçar curto. "v" vai de 0 (silêncio) a 1 (velocidade alta)
    passo(lado, v) {
      if (!cx || cx.state !== 'running' || v < .015) return;
      const t = cx.currentTime + .005, q = Math.pow(v, 1.25) * (.85 + .3 * Math.random()), pan = cx.createStereoPanner(); pan.pan.value = lado * .22; pan.connect(pas); pan.connect(sala);
      const o = cx.createOscillator(), a = cx.createGain(), f = 88 + 18 * v + 8 * Math.random(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .55, t + .09);
      a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(.17 * q, t + .006); a.gain.exponentialRampToValueAtTime(.0001, t + .13); o.connect(a).connect(pan); o.start(t); o.stop(t + .15);
      const b = cx.createBufferSource(), l = cx.createBiquadFilter(), g = cx.createGain(); b.buffer = ruido; l.type = 'bandpass'; l.frequency.value = 520 + 900 * v + 200 * Math.random(); l.Q.value = .7;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.085 * q, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + .07 + .03 * (1 - v)); b.connect(l).connect(g).connect(pan); b.start(t, Math.random() * .3, .12);
      S.passos++;
    }, passos: 0
  };
  g.Som = S;
})(window);
