// Motor gráfico: compila os mundos, controla a resolução automática e desenha cada quadro.
(function (g) {
  const cv = document.getElementById('tela');
  const gl = cv.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  const M = g.Motor = { ok: false, gl, cv };
  if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) return;
  gl.getExtension('EXT_color_buffer_half_float'); gl.getExtension('OES_texture_float_linear');
  const par = gl.getExtension('KHR_parallel_shader_compile'), tq = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  M.ok = true; M.erros = [];

  // ---- programas
  function prog(vs, fs) {
    const p = gl.createProgram(), sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); return x; };
    const a = sh(gl.VERTEX_SHADER, vs), b = sh(gl.FRAGMENT_SHADER, fs); gl.linkProgram(p);
    const u = {}; let certo = false;
    return {
      p, u: n => n in u ? u[n] : (u[n] = gl.getUniformLocation(p, n)),
      pronto() { return certo || !par || gl.getProgramParameter(p, par.COMPLETION_STATUS_KHR); },
      usa() {
        if (!certo) { if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { const e = (gl.getShaderInfoLog(a) || '') + (gl.getShaderInfoLog(b) || '') + gl.getProgramInfoLog(p); M.erros.push(e); throw new Error('shader: ' + e); } certo = true; }
        gl.useProgram(p); return this;
      }
    };
  }
  const P = {}; for (const [k, v, f] of [['taa', 'quad', 'taa'], ['sombra', 'quad', 'sombra'], ['homem', 'quad', 'homem'], ['cena', 'quad', 'cena'], ['pre', 'quad', 'pre'], ['poeira', 'poeiraV', 'poeiraF'], ['desce', 'quad', 'desce'], ['sobe', 'quad', 'sobe'], ['final', 'quad', 'final']]) P[k] = prog(GL[v], GL[f]);
  const mundos = MUNDOS.map(() => null);
  // um único programa desenha todos os mundos: trocar de fase é só trocar cores e genes
  M.prepara = i => {
    if (!mundos[i]) {
      const m = MUNDOS[i], t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      const f = Cores.faixa(m.cores), b = new Uint16Array(f.length); for (let k = 0; k < f.length; k++) b[k] = meio(f[k]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, 512, 1, 0, gl.RGBA, gl.HALF_FLOAT, b);
      for (const [a, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, v);
      mundos[i] = { pal: t };
    }
    return P.cena.pronto() && P.pre.pronto();
  };
  // genes na placa: enviados só quando o universo troca de quadro
  const ubo = gl.createBuffer(), dadosU = new Float32Array(4 * (42 * 8 + 24)); let versaoU = null;
  gl.bindBuffer(gl.UNIFORM_BUFFER, ubo); gl.bufferData(gl.UNIFORM_BUFFER, dadosU.byteLength, gl.DYNAMIC_DRAW); gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, ubo);
  function genes(e) {
    if (versaoU === e) return; versaoU = e; const G = e.G, { NG, F } = GEN;
    for (let i = 0; i < NG; i++) { const g = i * F, w = (b, v) => dadosU.set(v, 4 * (b * 42 + i)); w(0, [G[g], G[g + 1], G[g + 2], G[g + 3]]); w(1, [G[g + 17], G[g + 18], G[g + 19], G[g + 20]]); w(2, [Math.round(Math.PI / Math.acos(Math.min(1, Math.max(-1, -G[g + 4])))) || 0, G[g + 7], G[g + 4], G[g + 5]]);
      // espelhos da rosácea: com n pontas, bastam log2(n) reflexões em retas múltiplas de 180/n graus
      const E = [0, 0, 0, 0, 0, 0, 0, 0]; if (G[g] === 2) { const n0 = Math.round(2 * Math.PI / G[g + 4]); let n = n0, c = 0; while (n > 1 && c < 4) { n = Math.ceil(n / 2); const a = Math.PI * n / n0; E[c * 2] = -Math.sin(a); E[c * 2 + 1] = Math.cos(a); c++; } } w(6, E.slice(0, 4)); w(7, E.slice(4)); for (let c = 0; c < 3; c++) w(3 + c, [G[g + 8 + c * 3], G[g + 9 + c * 3], G[g + 10 + c * 3], 0]); }
    e.Q.forEach((q, i) => { for (let c = 0; c < 3; c++) dadosU.set([q[c * 3], q[c * 3 + 1], q[c * 3 + 2], 0], 4 * (42 * 8 + i * 3 + c)); });
    gl.bindBuffer(gl.UNIFORM_BUFFER, ubo); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, dadosU);
  }
  function universo(p, q) {
    if (!p.liga) { gl.uniformBlockBinding(p.p, gl.getUniformBlockIndex(p.p, 'Genes'), 0); p.liga = true; }
    const e = q.estado; gl.uniform4f(p.u('uGal'), e.h, q.vizinhos ? 1 : 0, e.rho, e.mar); gl.uniform4fv(p.u('uRhoE'), e.rhoE); gl.uniform3i(p.u('uOff'), ...e.off); gl.uniform1i(p.u('uSem'), e.sem); gl.uniform1i(p.u('uN'), q.n); gl.uniform1i(p.u('uZero'), 0);
    gl.uniform3fv(p.u('uCam'), q.cam); gl.uniformMatrix3fv(p.u('uView'), false, q.view); gl.uniform1f(p.u('uLente'), q.lente); gl.uniform1f(p.u('uNevoa'), q.nevoa);
  }
  function meio(v) { // float -> half
    if (v <= 0) return 0; const e = Math.floor(Math.log2(v)); if (e < -14) return Math.round(v / 2 ** -24);
    return ((e + 15) << 10) + Math.min(1023, Math.round((v / 2 ** e - 1) * 1024));
  }

  // ---- alvos de desenho: criados uma vez por tamanho de tela, nunca durante a corrida
  function alvo(w, h) {
    const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h);
    for (const [a, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t, f, w, h, livre() { gl.deleteTexture(t); gl.deleteFramebuffer(f); } };
  }
  let W = 0, H = 0, w = 0, h = 0, cena, pre, pre2, hist = [], cheia, flor = [], cur = 0, novo = 1, cw = 2, ch = 2;
  M.escalaMax = 1.5; M.saida = 1; M.k = .5; M.auto = true; M.fixo = .6; // k = fração da resolução em que o fractal é calculado
  const mede0 = () => { cw = Math.max(2, cv.clientWidth); ch = Math.max(2, cv.clientHeight); M.cw = cw; M.ch = ch; }; mede0(); new ResizeObserver(mede0).observe(cv);
  function dimensiona() {
    const d = Math.min(g.devicePixelRatio || 1, M.escalaMax); let s = d; if (cw * ch * s * s > 2.1e6) s = Math.sqrt(2.1e6 / (cw * ch)); s *= M.saida;
    const nw = Math.round(cw * s), nh = Math.round(ch * s);
    if (nw !== W || nh !== H) {
      W = nw; H = nh; cv.width = W; cv.height = H; for (const a of [cena, pre, pre2, cheia, ...hist, ...flor]) a && a.livre(); flor = [];
      cena = alvo(W, H); pre = alvo(Math.ceil(W / 8) + 1, Math.ceil(H / 8) + 1); pre2 = alvo(Math.ceil(W / 2) + 1, Math.ceil(H / 2) + 1); hist = [alvo(W, H), alvo(W, H)]; cheia = alvo(W, H); let a = W, b = H; for (let i = 0; i < 6; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); flor.push(alvo(a, b)); } novo = 1;
      M.kmin = Math.min(1, Math.sqrt(1.3e5 / (W * H)));
    }
    const k = Math.min(1, Math.max(M.kmin, M.auto ? M.k : M.fixo)) * (M.leve && M.auto ? .85 : 1); w = Math.max(2, Math.round(W * k)); h = Math.max(2, Math.round(H * k)); M.W = W; M.H = H; M.w = w; M.h = h;
  }

  // ---- desempenho: muda a resolução do fractal aos poucos, em passos que não se notam
  let consulta = null, gpu = 0, media = 16.7, tela = 16.7, amostras = [], quadros = 0, calma = 0, tetoK = 1, preso = 0;
  function mede(dt) {
    quadros++; const d = Math.min(dt, 100); media += (d - media) * .08; amostras.push(d); if (amostras.length > 90) { amostras.sort((a, b) => a - b); tela = Math.max(4, Math.min(17.5, amostras[9])); amostras = []; }
    if (tq && consulta && gl.getQueryParameter(consulta, gl.QUERY_RESULT_AVAILABLE)) {
      if (!gl.getParameter(tq.GPU_DISJOINT_EXT)) { const ms = gl.getQueryParameter(consulta, gl.QUERY_RESULT) / 1e6; if (ms > .05 && ms < 400) gpu = gpu ? gpu + (ms - gpu) * (ms > gpu ? .5 : .2) : ms; }
      gl.deleteQuery(consulta); consulta = null;
    }
    M.gpu = gpu; M.ms = media; if (!M.auto || quadros % 5) return;
    const quadro = tela * Math.ceil(11 / tela), verba = quadro * .70; // folga de 30% para nunca perder um quadro
    if (gpu) { const r = verba / gpu; if (r < .94) M.k *= Math.max(r < .5 ? .74 : .88, Math.sqrt(r)); else if (r > 1.18) M.k *= Math.min(1.012, Math.sqrt(r)); }
    else if (media > quadro * 1.22) { M.k *= .93; tetoK = Math.max(M.kmin, M.k); calma = 0; media = quadro; }
    else if (media < quadro * 1.07 && ++calma > 24) { if (calma > 300) tetoK = 1; if (M.k < tetoK) M.k *= 1.01; }
    M.k = Math.min(1, Math.max(M.kmin || .2, M.k));
    // no limite e ainda pesado: luz mais simples e resolução um pouco menor. Só muda números, nada é recriado
    if (!M.leve) { if (M.k <= M.kmin * 1.02 && (gpu || media) > quadro * (gpu ? .95 : 1.3)) { if (++preso > 14) M.leve = true; } else preso = 0; }
  }
  // no menu: se nem com o fractal em baixa resolução a placa dá conta, reduz a imagem final uma única vez
  M.calibra = () => { if (!M.auto) { M.saida = 1; M.leve = M.fixo < .4; return; } const q = tela * Math.ceil(11 / tela) * .8; if (M.k < .42 && (gpu || media) > q * .9 && (M.saida > .6 || !M.leve) && quadros > 90) { if (!M.leve) M.leve = true; else M.saida = Math.max(.6, M.saida * .85); M.k = .45; quadros = 0; gpu = 0; } };
  M.mede = mede; M.reiniciaMedida = () => { media = 16.7; gpu = 0; calma = 0; };

  // ---- utilidades
  const vazio = gl.createVertexArray();
  const tex = (p, n, u, t) => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(p.u(n), u); };
  const mira = a => { gl.bindFramebuffer(gl.FRAMEBUFFER, a ? a.f : null); gl.viewport(0, 0, a ? a.w : W, a ? a.h : H); };
  const tri = () => gl.drawArrays(gl.TRIANGLES, 0, 3);
  const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
  let nq = 0, ultimoMundo = -1;

  // ---- quadro
  M.desenha = q => {
    dimensiona(); nq++;
    gl.bindVertexArray(vazio); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    if (ultimoMundo !== q.mundo) { novo = 1; ultimoMundo = q.mundo; }
    let medindo = false; if (tq && !consulta && nq % 2 === 0) { consulta = gl.createQuery(); gl.beginQuery(tq.TIME_ELAPSED_EXT, consulta); medindo = true; }
    const fz = nq % 16 + 1, jx = halton(fz, 2) - .5, jy = halton(fz, 3) - .5, m = mundos[q.mundo];
    // 0. espaço vazio à frente, em blocos  1. fractal
    genes(q.estado); gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, ubo);
    let p = P.pre.usa(); gl.bindFramebuffer(gl.FRAMEBUFFER, pre.f); gl.viewport(0, 0, Math.ceil(w / 8), Math.ceil(h / 8)); universo(p, q); gl.uniform2f(p.u('uRes'), w, h); gl.uniform1f(p.u('uBloco'), 8); tex(p, 'uPre', 0, null); tri();
    gl.bindFramebuffer(gl.FRAMEBUFFER, pre2.f); gl.viewport(0, 0, Math.ceil(w / 2), Math.ceil(h / 2)); gl.uniform1f(p.u('uBloco'), 2); tex(p, 'uPre', 0, pre.t); tri();
    p = P.cena.usa(); gl.bindFramebuffer(gl.FRAMEBUFFER, cena.f); gl.viewport(0, 0, w, h); universo(p, q);
    gl.uniform2f(p.u('uRes'), w, h); gl.uniform2f(p.u('uJit'), jx, jy); gl.uniform3fv(p.u('uSol'), q.sol); gl.uniformMatrix3fv(p.u('uCeuM'), false, q.ceuM); gl.uniform3f(p.u('uCeu'), q.ceu[0], q.ceu[1], 0);
    for (const k of ['T', 'Bat', 'Fase', 'Vel', 'Onda', 'Nivel', 'Cinza']) gl.uniform1f(p.u('u' + k), q[k.toLowerCase()]);
    gl.uniform1i(p.u('uPassos'), 96); gl.uniform1i(p.u('uLeituras'), M.leve ? 10 : 15); gl.uniform1f(p.u('uFino'), Math.max(M.leve ? .9 : .72, Math.sqrt(w / W)));
    tex(p, 'uPal', 0, m.pal); tex(p, 'uPre', 1, pre2.t); tri();
    // 2. antisserrilha temporal
    const dest = 1 - cur; p = P.taa.usa(); mira(hist[dest]); tex(p, 'uCena', 0, cena.t); tex(p, 'uHist', 1, hist[cur].t);
    const a = q.antes || q; gl.uniform2f(p.u('uRes'), w, h); gl.uniform2f(p.u('uSai'), W, H); gl.uniform2f(p.u('uJit'), jx, jy); gl.uniformMatrix3fv(p.u('uView'), false, q.view); gl.uniformMatrix3fv(p.u('uViewA'), false, a.view);
    gl.uniform3f(p.u('uMov'), q.cam[0] - a.cam[0], q.cam[1] - a.cam[1], q.cam[2] - a.cam[2]); gl.uniform1f(p.u('uLente'), q.lente); gl.uniform1f(p.u('uLenteA'), a.lente); gl.uniform1f(p.u('uNovo'), q.antes ? novo : 1); gl.uniform1f(p.u('uFunde'), q.funde || 0); tri();
    cur = dest; novo = 0;
    // 3. tela cheia, com uma penumbra mínima atrás do homem
    const X = W / 2 + q.hx, Y = H / 2 + q.hy, K = 14, lh = H / (K * q.ha); // K = distância da lente: quase sem perspectiva
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, hist[cur].f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, cheia.f); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); mira(cheia);
    if (q.poeira > .01) {
      p = P.poeira.usa(); gl.uniformMatrix3fv(p.u('uView'), false, q.viewCeu); gl.uniform3fv(p.u('uPo'), q.po); gl.uniform2f(p.u('uRes'), W, H); gl.uniform1f(p.u('uLente'), q.lente); gl.uniform1f(p.u('uEsc'), q.esc); gl.uniform1f(p.u('uForca'), q.poeira); gl.uniform1f(p.u('uRastro'), q.rastro); gl.uniform3fv(p.u('uVelC'), q.velC); gl.uniform3fv(p.u('uTom'), q.tom); gl.uniform2f(p.u('uSub'), w / W, h / H); tex(p, 'uCena', 0, cena.t);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 420); gl.disable(gl.BLEND);
    }
    // 4. homem de prata: sempre no mesmo ponto da tela
    if (q.hv > .5) {
      const R = .74 * q.ha, x0 = Math.max(0, Math.floor(X - R)), y0 = Math.max(0, Math.floor(Y - R)), x1 = Math.min(W, Math.ceil(X + R)), y1 = Math.min(H, Math.ceil(Y + R));
      if (x1 > x0 && y1 > y0) {
        gl.enable(gl.SCISSOR_TEST); gl.scissor(x0, y0, x1 - x0, y1 - y0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        p = P.sombra.usa(); gl.uniform4f(p.u('uHom'), X, Y, .62 * q.ha, .62); tri(); p = P.homem.usa();
        gl.uniform2f(p.u('uRes'), W, H); gl.uniform3f(p.u('uPos'), q.hx / q.ha, q.hy / q.ha, K); gl.uniform3fv(p.u('uTom'), q.tom); gl.uniformMatrix3fv(p.u('uCorpo'), false, q.corpo);
        gl.uniform1f(p.u('uLente'), lh); gl.uniform1f(p.u('uBat'), q.bat); gl.uniform1i(p.u('uZero'), 0); gl.uniform4fv(p.u('uA[0]'), q.ossos.A); gl.uniform4fv(p.u('uB[0]'), q.ossos.B); tex(p, 'uAmb', 0, hist[cur].t); tri();
        gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND);
      }
    }
    // 6. brilho difuso
    p = P.desce.usa(); let src = cheia; for (let i = 0; i < flor.length; i++) { mira(flor[i]); tex(p, 'uTex', 0, src.t); gl.uniform2f(p.u('uPx'), 1 / src.w, 1 / src.h); gl.uniform1f(p.u('uCorte'), i ? 0 : .85); tri(); src = flor[i]; }
    p = P.sobe.usa(); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = flor.length - 1; i > 0; i--) { mira(flor[i - 1]); tex(p, 'uTex', 0, flor[i].t); gl.uniform2f(p.u('uPx'), 1 / flor[i].w, 1 / flor[i].h); tri(); } gl.disable(gl.BLEND);
    // 7. acabamento
    p = P.final.usa(); mira(null); tex(p, 'uTex', 0, cheia.t); tex(p, 'uGlow', 1, flor[0].t); gl.uniform2f(p.u('uRes'), W, H);
    
    gl.uniform1f(p.u('uVel'), q.vel); gl.uniform1f(p.u('uT'), q.t); gl.uniform1f(p.u('uGlowK'), q.glow); gl.uniform1f(p.u('uEfeito'), q.efeito); gl.uniform1f(p.u('uEscuro'), q.escuro); tri();
    if (medindo) gl.endQuery(tq.TIME_ELAPSED_EXT);
  };
})(window);
