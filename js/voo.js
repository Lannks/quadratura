// Voo harmônico: não existe colisão. Ele olha o caminho em várias direções, sente onde o fractal se abre
// e curva para lá com inércia, muito antes de chegar perto. Tudo é medido em relação à escala do lugar,
// então a sensação de velocidade é a mesma num salão imenso ou dentro de um furo minúsculo.
(function (g) {
  const DIRS = [[0, 0, 1, 0]];
  for (const [graus, n, fase] of [[14, 6, 0], [30, 9, .3], [48, 11, .1], [68, 12, .25], [92, 8, 0]]) for (let i = 0; i < n; i++) { const t = graus * Math.PI / 180, a = (i / n + fase / n) * 2 * Math.PI; DIRS.push([Math.cos(a) * Math.sin(t), Math.sin(a) * Math.sin(t), Math.cos(t), t]); }
  const suave = (x, a, b) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

  const mixv = (a, b, t) => a + (b - a) * t;

  class Voo {
    constructor(F, p) { this.F = F; this.L = Math.log(Math.max(F.dist(p[0], p[1], p[2], .01), 1e-4)); this.dL = 0; this.u = [0, 0, 0]; this.f = [0, 0, 1]; this.fv = [0, 0, 0]; this.g = [0, 0, 0]; this.giro = [0, 0]; this.aberto = 1; this.limite = 0; this.resp = 0; this.frente = 0; this.vm = 40; this.visto = 0; this.vao = this.esc; this.ur = [0, 0, 0]; this.freio = 1; this.olhos = new Float32Array(12); this.vez = 0; this.vazio = 0; this.ima = [0, 0, 0]; }
    get esc() { return Math.exp(this.L); }
    // dt em segundos; rho = velocidade em "espaços livres por segundo"; mao = 0..1, quanto a pessoa está guiando agora
    passo(dt, p, V, rho, mao) {
      const F = this.F, [r, u, f] = V, esc = this.esc, dl = .30 * esc, D = esc * Math.min(6.6, 3.6 + .5 * rho);
      const D1 = (x, y, z) => F.dist(x, y, z, dl), fino = Math.max(1e-9, esc * .004), c0 = Math.max(F.dist(p[0], p[1], p[2], fino), 1e-7);

      // 1. escala do lugar, com antecipação: mede também o espaço logo adiante, na direção em que vai
      const w = [0, 1, 2].map(i => r[i] * this.f[0] + u[i] * this.f[1] + f[i] * this.f[2]);
      const a1 = 1.2 * esc, a2 = 3 * esc, c1 = Math.max(D1(p[0] + w[0] * a1, p[1] + w[1] * a1, p[2] + w[2] * a1), .3 * c0), c2 = Math.max(D1(p[0] + w[0] * a2, p[1] + w[1] * a2, p[2] + w[2] * a2), .3 * c0);
      const alvo = Math.min(.55 * Math.log(c0) + .28 * Math.log(c1) + .17 * Math.log(c2), Math.log(c0 * 2.2)), sobe = alvo > this.L, om = sobe ? 1.25 + .10 * rho : 2.4 + .22 * rho;
      this.dL += ((alvo - this.L) * om * om - 2 * om * this.dL) * dt; this.dL = Math.min(1.35, Math.max(-4.5, this.dL)); this.L += this.dL * dt;

      // horizonte: vale o vão mais aberto das redondezas, não a parede em que ele está passando rente
      let mx = c0; const R3 = 3 * esc; for (const [e, q] of [[r, 1], [r, -1], [u, 1], [u, -1], [f, 1]]) mx = Math.max(mx, D1(p[0] + e[0] * q * R3, p[1] + e[1] * q * R3, p[2] + e[2] * q * R3)); for (const [e, q] of [[r, 1], [r, -1], [u, 1], [f, 1]]) mx = Math.max(mx, D1(p[0] + e[0] * q * R3 * 4, p[1] + e[1] * q * R3 * 4, p[2] + e[2] * q * R3 * 4) * .8); this.vao = Math.min(mx, esc * 20);

      if (rho > .01) {
        // 2. para onde o espaço se abre: média de todas as direções, pesada pela distância livre e por quão à frente está
        // respiração lenta: ora ele prefere mergulhar nos furos, ora voltar ao céu aberto (a pessoa guiando sempre vence)
        this.resp += dt * (.16 + .012 * rho); const onda = suave(.5 + .5 * Math.sin(this.resp - .6), .25, .75); this.onda = onda;
        const pLivre = 6 - 2.5 * onda, fome = 2 + 6 * onda, fiel = 1.5 + 1.2 * mao;
        let X = 0, Y = 0, Z = 0, W = 1e-30, ab = 0;
        for (const d of DIRS) {
          const x = r[0] * d[0] + u[0] * d[1] + f[0] * d[2], y = r[1] * d[0] + u[1] * d[1] + f[1] * d[2], z = r[2] * d[0] + u[2] * d[1] + f[2] * d[2];
          let t = .25 * esc, mn = 9e9; for (let k = 0; k < 8 && t < D; k++) { const q = D1(p[0] + x * t, p[1] + y * t, p[2] + z * t); if (k) mn = Math.min(mn, q); t += Math.max(q, .04 * esc); }
          const livre = Math.min(t / D, 1), xe = this.L - Math.log(Math.max(mn, 1e-9)), estreito = xe > 0 ? Math.exp(-((xe - .95) ** 2) / .45) * suave(t / esc, 1.3, 2.4) : 0;
          const k = suave(mn / esc, .02, .2) * Math.exp(pLivre * livre + fome * estreito - fiel * d[3] * d[3]); X += d[0] * k; Y += d[1] * k; Z += d[2] * k; W += k; ab += livre * k;
        }
        if (W < 1e-6) { Z += 1; W += 1; } X /= W; Y /= W; Z /= W; ab /= W; const n = Math.hypot(X, Y, Z) || 1;
        // De frente para uma superfície, ele não desvia: mergulha onde a pessoa olha e o fractal se abre.
        // De lado, a câmera inteira curva junto com o caminho. "frente" passa de um caso ao outro sem degrau.
        const H = .6 * esc, gs = [r, u, f].map(e => D1(p[0] + e[0] * H, p[1] + e[1] * H, p[2] + e[2] * H) - D1(p[0] - e[0] * H, p[1] - e[1] * H, p[2] - e[2] * H)), gm = Math.hypot(...gs) || 1, cs = -gs[2] / gm * Math.min(1, gm / (1.2 * H));
        this.frente += (suave(cs, .42 - .22 * onda, .80 - .25 * onda) - this.frente) * (1 - Math.exp(-dt * (2.2 + .55 * rho))); const fr = this.frente;
        const alvoF = [X / n * (1 - .8 * fr), Y / n * (1 - .8 * fr), mixv(Math.max(.12, Z / n), 1, fr)], m = Math.hypot(...alvoF);
        // 3. a direção muda como um leme: mola amortecida, sem degrau nem de posição nem de velocidade
        const of = 3.2 + .55 * rho; for (let i = 0; i < 3; i++) { this.fv[i] += ((alvoF[i] / m - this.f[i]) * of * of - 2 * of * this.fv[i]) * dt; this.f[i] += this.fv[i] * dt; }
        const nn = Math.hypot(...this.f) || 1; for (let i = 0; i < 3; i++) this.f[i] /= nn;
        this.aberto += (ab - this.aberto) * (1 - Math.exp(-dt * 2.5));
      }

      // 4. velocidade com inércia. Perto de uma superfície o avanço vira mergulho: a aproximação tem um ritmo
      // máximo e o resto do movimento escorre de lado, então nunca há freio nem batida.
      const h = .45 * c0, n1 = .4 * c0, G = [r, u, f].map(e => F.dist(p[0] + e[0] * h, p[1] + e[1] * h, p[2] + e[2] * h, n1) - F.dist(p[0] - e[0] * h, p[1] - e[1] * h, p[2] - e[2] * h, n1)), gn = Math.hypot(...G) || 1, forca = Math.min(1, gn / (1.4 * h));
      const og = 1 - Math.exp(-dt * (9 + rho)); for (let i = 0; i < 3; i++) this.g[i] += (G[i] / gn * forca - this.g[i]) * og;
      const v = rho * (.75 + .25 * this.aberto) * (1 + .8 * this.vazio / (1 + rho * .16)), // no vazio, atravessa mais depressa
         k0 = c0 / this.esc, al = this.f.map(x => x * v), ap = -(al[0] * this.g[0] + al[1] * this.g[1] + al[2] * this.g[2]) / k0, teto = Math.min(1.9, .6 + .2 * rho), w1 = .5, x1 = (ap - teto) / w1;
      const sobra = (x1 > 30 ? x1 : Math.log1p(Math.exp(x1))) * w1 * k0; for (let i = 0; i < 3; i++) al[i] += this.g[i] * sobra;
      const va = Math.hypot(...al); if (va > 1e-6 && rho > .01) { const q = Math.min(1.6, v / va); for (let i = 0; i < 3; i++) al[i] *= mixv(1, q, .75 * (1 - this.frente)); } // mantém a velocidade ao escorrer
      // se afasta de leve do que está raspando
      const perto = (1 - suave(k0, .12, .55)) * (1 - .7 * this.frente) * suave(rho, .05, .6); for (let i = 0; i < 3; i++) al[i] += this.g[i] * perto * (.5 + .28 * rho);
      const ov = 1 - Math.exp(-dt * (4.5 + .6 * rho)); for (let i = 0; i < 3; i++) this.u[i] += (al[i] - this.u[i]) * ov;
      // enxerga até onde o caminho está livre e chega lá desacelerando em curva exponencial: nunca encosta
      const un = Math.hypot(...this.u);
      if (un > 1e-4) {
        const dir = [0, 1, 2].map(i => (r[i] * this.u[0] + u[i] * this.u[1] + f[i] * this.u[2]) / un), lim = 3 * esc; let t = 0; for (let k = 0; k < 14 && t < lim; k++) { const q = F.dist(p[0] + dir[0] * t, p[1] + dir[1] * t, p[2] + dir[2] * t, Math.max(fino, t * .003)); if (q < .004 * t + 1e-9) break; t += q; }
        this.visto = t; const vm = Math.max(.4, teto * 1.3) * t / this.esc; this.vm += (Math.min(vm, 40) - this.vm) * (vm < this.vm ? 1 - Math.exp(-dt * 40) : 1 - Math.exp(-dt * 6));
        const s1 = un / Math.max(this.vm, 1e-6), q = 1 / Math.pow(1 + Math.pow(s1, 4), .25); this.freio = q; for (let i = 0; i < 3; i++) this.ur[i] = this.u[i] * q;
      } else this.ur = this.u.slice();
      if (rho < .005) for (let i = 0; i < 3; i++) this.u[i] *= Math.exp(-dt * 3);

      // 5. anda, sempre dentro do espaço livre
      const e2 = this.esc; let dx = 0, dy = 0, dz = 0; dx = this.ur[0] * e2 * dt; dy = this.ur[1] * e2 * dt; dz = this.ur[2] * e2 * dt;
      const pas = Math.hypot(dx, dy, dz), max = Math.max(.55 * c0, .6 * this.visto); let q = 1; if (pas > max) { q = max / pas; this.limite++; }
      for (let i = 0; i < 3; i++) p[i] += (r[i] * dx + u[i] * dy + f[i] * dz) * q;

      // 6. o olhar acompanha a curva, como quem se deixa levar; se a pessoa está guiando, ela manda
      const sg = (1 - this.frente) * (1 - .8 * mao) * (.5 + .16 * rho) * suave(rho, .2, 1.5), oq = 1 - Math.exp(-dt * 3.2); let gyA = Math.atan2(this.u[0], Math.max(.3 * rho, this.u[2]) + 1e-6) * sg, gpA = Math.atan2(this.u[1], Math.max(.3 * rho, this.u[2]) + 1e-6) * sg;
      // vista vazia: procura com o olhar o colosso mais próximo e se deixa atrair por ele, devagar
      { const i = this.vez = (this.vez + 5) % 12, k = Math.sqrt((i + .5) / 12) * 1.05, x = Math.cos(i * 2.4) * k * 1.4, y = Math.sin(i * 2.4) * k * .8, d = [0, 1, 2].map(j => (r[j] * x + u[j] * y + f[j]) / Math.sqrt(1 + x * x + y * y)); let t = .3 * e2, h = 0; for (let k = 0; k < 26 && t < 45 * e2; k++) { const q = F.dist(p[0] + d[0] * t, p[1] + d[1] * t, p[2] + d[2] * t, t * .03); if (q < t * .02) { h = 1; break; } t += q; } this.olhos[i] = 1 - h; }
      let vz = 0; for (const x of this.olhos) vz += x / 12; this.vazio += (suave(vz, .5, .95) - this.vazio) * (1 - Math.exp(-dt * 1.3));
      for (let i = 0; i < 3; i++) this.ima[i] *= Math.exp(-dt * 1.6);
      if (vz > .3) for (let n = 0; n < 2; n++) { // sonda a esfera inteira, dois raios por quadro
        this.sonda = ((this.sonda || 0) + 1) % 4096; const z = 1 - 2 * ((this.sonda * .7548777 + .3) % 1), a = this.sonda * 3.5806, w = Math.sqrt(1 - z * z), x = Math.cos(a) * w, y = Math.sin(a) * w, d = [0, 1, 2].map(j => r[j] * x + u[j] * y + f[j] * z); let t = .3 * e2, h = 0; for (let k = 0; k < 30 && t < 90 * e2; k++) { const q = F.dist(p[0] + d[0] * t, p[1] + d[1] * t, p[2] + d[2] * t, t * .04); if (q < t * .03) { h = 1; break; } t += q; }
        if (h) { const k = (1.6 + z) * dt * 20 / (1 + t / e2 * .15); this.ima[0] += x * k; this.ima[1] += y * k; this.ima[2] += z * k; }
      }
      const im = this.ima, pq = Math.hypot(im[0], im[1]) + 1e-3, at = 1.15 * this.vazio * (1 - mao) * suave(rho, .2, 1.2) * Math.min(1, Math.atan2(pq, im[2]) / .5) * Math.min(1, pq * 6) / pq; gyA += im[0] * at; gpA += im[1] * at;
      this.giro[0] += (gyA - this.giro[0]) * oq; this.giro[1] += (gpA - this.giro[1]) * oq;
      return this.giro;
    }
  }
  g.Voo = Voo;
})(typeof window === 'undefined' ? globalThis : window);
