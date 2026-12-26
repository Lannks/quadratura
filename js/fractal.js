// Universo infinito. Não há grade nem tamanho: estruturas colossais de estilos diferentes, espalhadas sem alinhamento.
// Cada estrutura é uma cadeia sem fim de níveis; cada nível dobra, inverte, gira e amplia o espaço (sempre preservando
// ângulos). A cada tantos níveis a receita muda: quem entra num cânion pode sair numa catedral, e dela numa rosácea.
(function (g) {
  const norma = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const giro = (a, b, c) => { // matriz em colunas, igual ao GLSL
    const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c);
    return [cb * cc, sa * sb * cc + ca * sc, -ca * sb * cc + sa * sc, -cb * sc, -sa * sb * sc + ca * cc, ca * sb * sc + sa * cc, sb, -sa * cb, ca * cb];
  };
  const mult = (A, B) => { const r = []; for (let c = 0; c < 3; c++) for (let l = 0; l < 3; l++) r.push(A[l] * B[c * 3] + A[3 + l] * B[c * 3 + 1] + A[6 + l] * B[c * 3 + 2]); return r; };
  const NC = 18, NE = 4, PE = 6, NG = NC + NE * PE, F = 21; // níveis da cadeia, estilos vizinhos, níveis por estilo, números por gene
  const mistura = n => { n = Math.imul(n ^ n >>> 15, 2246822519); n = Math.imul(n ^ n >>> 13, 3266489917); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
  const hash = (x, y, z, s) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2246822519) + s) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return (h ^ h >>> 16) >>> 0; };

  // grava um gene pronto para uso. fator = ajuste de tamanho na passagem de uma receita para outra
  function grava(A, i, gn, R, fator, est, raio) {
    const o = i * F, S = Math.abs(gn.S) * fator, M = R || [1, 0, 0, 0, 1, 0, 0, 0, 1], m = gn.S * fator; let z = 0, w = 0;
    if (gn.k === 1) z = gn.zc || 0; else if (gn.k === 2) z = 2 * Math.PI / gn.n; else if (gn.k === 3) { const c = Math.cos(Math.PI / gn.n); z = -c; w = Math.sqrt(Math.max(0, .75 - c * c)); }
    A.set([gn.k, S, gn.mr || .25, gn.fr || 0, z, w, 0, raio, ...M.map(x => x * m), gn.C[0] * fator, gn.C[1] * fator, gn.C[2] * fator, est], o);
  }

  // A cadeia de receitas de uma estrutura, gerada sob demanda e sempre igual para a mesma semente.
  class Cadeia {
    constructor(m, sem, rec) { this.m = m; this.sem = sem; this.segs = []; this.primeira = rec; }
    sorteia(i, evita) { const p = this.m.receitas, u = mistura(this.sem + i * 7919); for (let k = 0; k < 9; k++) { const v = mistura(this.sem + i * 7919 + k * 131 + 17), r = u < .72 ? p[Math.floor(v * p.length)] : Math.floor(v * RECEITAS.length); if (r !== evita) return r; } return p[0]; }
    seg(l) {
      for (;;) { const u = this.segs[this.segs.length - 1]; if (u && l < u.fim) break; const i = this.segs.length, rec = i ? this.sorteia(i, u.rec) : this.primeira, n = RECEITAS[rec].L.length, ini = u ? u.fim : 0, r = j => mistura(this.sem + i * 977 + j * 57) * 2 - 1;
        this.segs.push({ rec, ini, fim: ini + n * Math.ceil((5 + 3 * Math.abs(r(1))) / n), muta: giro(.07 * r(2), .07 * r(3), .07 * r(4)), dc: [r(5), r(6), r(7)] }); }
      for (let i = this.segs.length - 1; i >= 0; i--) if (l >= this.segs[i].ini) return this.segs[i];
    }
    rho(l) { const s = this.seg(l), r = RECEITAS[s.rec].rho; return r[(l - s.ini) % r.length]; }
    grava(A, i, l) {
      const s = this.seg(l), R = RECEITAS[s.rec], n = R.L.length, j = (l - s.ini) % n, gn = R.L[j], fator = l + 1 < s.fim ? 1 : this.rho(l + 1) / R.rho[(j + 1) % n];
      const C = gn.C.map((c, k) => c * (1 + .03 * s.dc[k])); grava(A, i, { ...gn, C }, mult(s.muta, gn.r ? giro(...gn.r) : [1, 0, 0, 0, 1, 0, 0, 0, 1]), fator, this.estampa(l), this.rho(l + 1) * 1.02);
    }
    estampa(l) { const w = this.m.estampas; let u = mistura(this.sem + l * 4447 + 3) * w.reduce((a, b) => a + b, 0); for (let i = 0; i < w.length; i++) if ((u -= w[i]) < 0) return i; return 0; }
  }

  // Um "quadro" do universo: a cadeia central a partir de um nível e as estruturas vizinhas em volta.
  class Estado {
    constructor(m, cad, nivel, sem) {
      this.m = m; this.cad = cad; this.nivel = nivel; this.sem = sem | 0; this.G = new Float64Array(NG * F); this.off = [0, 0, 0];
      for (let i = 0; i < NC; i++) cad.grava(this.G, i, nivel + i);
      this.rho = cad.rho(nivel); this.h = this.rho * 2.3; this.mar = this.rho * .22; this.R = this.rho * 1.04;
      this.viz = []; this.Q = [];
      for (let e = 0; e < NE; e++) { const c = new Cadeia(m, this.sem + 5147 * (e + 1), -1); c.primeira = c.sorteia(50 + e, -1); this.viz.push(c); const s = c.seg(0), R = RECEITAS[s.rec], n = R.L.length; for (let i = 0; i < PE; i++) { const gn = R.L[i % n]; grava(this.G, NC + e * PE + i, { ...gn, C: gn.C.map((x, k) => x * (1 + .03 * s.dc[k])) }, mult(s.muta, gn.r ? giro(...gn.r) : [1, 0, 0, 0, 1, 0, 0, 0, 1]), 1, c.estampa(i), R.rho[(i + 1) % n] * 1.02); } }
      this.rhoE = this.viz.map(c => c.rho(0)); for (let i = 0; i < 8; i++) this.Q.push(giro(mistura(this.sem + i * 3 + 900) * 6.28, mistura(this.sem + i * 3 + 901) * 6.28, mistura(this.sem + i * 3 + 902) * 6.28));
    }
    // estrutura que mora na célula (x,y,z): vazia, ou estilo, giro, tamanho e deslocamento próprios
    celula(x, y, z) { const h = hash(x, y, z, this.sem); if (!(h & 3)) return null; const e = .42 + .70 * (h >>> 7 & 255) / 255, j = Math.max(0, this.h - this.R * e - this.mar), v = b => ((h >>> b & 31) / 31 * 2 - 1) * j; return { st: h >>> 2 & 3, Q: this.Q[h >>> 4 & 7], e, d: [v(15), v(20), v(25)] }; }
    // distância suave até tudo; delta = menor detalhe que importa agora
    d(x, y, z, delta) {
      const G = this.G, H = 2 * this.h, ox = this.off, cx = Math.floor(x / H + .5), cy = Math.floor(y / H + .5), cz = Math.floor(z / H + .5); let a = x - H * cx, b = y - H * cy, c = z - H * cz, s = 1, o = 0, per = 0, fora = 0, borda = this.h - Math.max(Math.abs(a), Math.abs(b), Math.abs(c)) + this.mar;
      const X = cx + ox[0], Y = cy + ox[1], Z = cz + ox[2];
      if (X || Y || Z) {
        const q = this.celula(X, Y, Z); if (!q) return borda; a -= q.d[0]; b -= q.d[1]; c -= q.d[2]; const l = Math.sqrt(a * a + b * b + c * c) - this.R * q.e; fora = l; if (l > .12 * this.rho) return Math.min(l, borda);
        const M = q.Q, u = a * M[0] + b * M[1] + c * M[2], v = a * M[3] + b * M[4] + c * M[5]; c = a * M[6] + b * M[7] + c * M[8]; a = u; b = v; s = this.rhoE[q.st] / (this.rho * q.e); a *= s; b *= s; c *= s; o = NC + q.st * PE; per = PE;
      } else { const l = Math.sqrt(a * a + b * b + c * c) - this.R; fora = l; if (l > .12 * this.rho) return Math.min(l, borda); }
      const pele = Math.max(0, fora / (.12 * this.rho)), fim = v => Math.min(v + (Math.min(v, fora) - v) * pele, borda), lim = Math.max(delta, 1e-12); const r0 = per ? this.rhoE[(o - NC) / PE] : this.rho; let ant = (Math.sqrt(a * a + b * b + c * c) - r0) / s, za = r0 / s, t;
      for (let i = 0; i < 22; i++) {
        if (!per && i >= NC) break; const g = (o + (per ? i % per : i)) * F, k = G[g];
        if (k === 0) { a = a > 1 ? 2 - a : a < -1 ? -2 - a : a; b = b > 1 ? 2 - b : b < -1 ? -2 - b : b; c = c > 1 ? 2 - c : c < -1 ? -2 - c : c; }
        else if (k === 1) { a = Math.abs(a); b = Math.abs(b); c = Math.abs(c); if (a < b) { t = a; a = b; b = t; } if (a < c) { t = a; a = c; c = t; } if (b < c) { t = b; b = c; c = t; } const z0 = G[g + 4]; if (z0 > 0) c = z0 - Math.abs(c - z0); }
        else if (k === 2) { const S = G[g + 4], r = Math.sqrt(a * a + b * b), w = Math.atan2(b, a), n = Math.abs(w - S * Math.floor(w / S + .5)); a = r * Math.cos(n); b = r * Math.sin(n); c = Math.abs(c); }
        else { const ny = G[g + 4], nz = G[g + 5]; for (let j = 0; j < 5; j++) { a = Math.abs(a); b = Math.abs(b); t = 2 * Math.min(0, -.5 * a + ny * b + nz * c); a += .5 * t; b -= t * ny; c -= t * nz; } }
        const fr = G[g + 3]; if (fr > 0) { const m = Math.min(Math.max(fr / Math.max(a * a + b * b + c * c, 1e-12), 1), fr / G[g + 2]); a *= m; b *= m; c *= m; s *= m; }
        const A = G[g + 8] * a + G[g + 11] * b + G[g + 14] * c + G[g + 17], B = G[g + 9] * a + G[g + 12] * b + G[g + 15] * c + G[g + 18]; c = G[g + 10] * a + G[g + 13] * b + G[g + 16] * c + G[g + 19]; a = A; b = B; s *= G[g + 1];
        const z = G[g + 7] / s, v = Math.sqrt(a * a + b * b + c * c) / s - z;
        if (z <= lim) { const fr2 = za > z ? Math.min(1, Math.max(0, Math.log(za / lim) / Math.log(za / z))) : 1; return fim((ant + (v - ant) * fr2) * .8); }
        ant = v; za = z;
      }
      return fim(ant * .8);
    }
    // aplica a entrada da célula e o primeiro nível a um ponto e aos vetores que o acompanham
    entra(p, vs) {
      const H = 2 * this.h, c = p.map(x => Math.floor(x / H + .5)), abs = c.map((x, i) => x + this.off[i]); let s = 1, o = 0, st = -1; for (let i = 0; i < 3; i++) p[i] -= H * c[i]; const todos = [p, ...vs];
      if (abs[0] || abs[1] || abs[2]) { const q = this.celula(...abs); if (!q) return null; const M = q.Q; for (let i = 0; i < 3; i++) p[i] -= q.d[i]; for (const v of todos) { const a = v[0], b = v[1], d = v[2]; v[0] = a * M[0] + b * M[1] + d * M[2]; v[1] = a * M[3] + b * M[4] + d * M[5]; v[2] = a * M[6] + b * M[7] + d * M[8]; } s = this.rhoE[q.st] / (this.rho * q.e); for (let i = 0; i < 3; i++) p[i] *= s; o = NC + q.st * PE; st = q.st; }
      const G = this.G, g = o * F, k = G[g], neg = i => { p[i] = -p[i]; for (const v of vs) v[i] = -v[i]; }, reflete = n => { const t = 2 * (p[0] * n[0] + p[1] * n[1] + p[2] * n[2]); for (let i = 0; i < 3; i++) p[i] -= t * n[i]; for (const v of vs) { const u = 2 * (v[0] * n[0] + v[1] * n[1] + v[2] * n[2]); for (let i = 0; i < 3; i++) v[i] -= u * n[i]; } };
      if (k === 0) { for (let i = 0; i < 3; i++) if (Math.abs(p[i]) > 1) { p[i] = (p[i] > 0 ? 2 : -2) - p[i]; for (const v of vs) v[i] = -v[i]; } }
      else if (k === 1) { for (let i = 0; i < 3; i++) if (p[i] < 0) neg(i); const tr = (a, b) => { if (p[a] < p[b]) for (const v of todos) { const t = v[a]; v[a] = v[b]; v[b] = t; } }; tr(0, 1); tr(0, 2); tr(1, 2); const z = G[g + 4]; if (z > 0 && p[2] > z) { p[2] = 2 * z - p[2]; for (const v of vs) v[2] = -v[2]; } }
      else if (k === 2) { const S = G[g + 4], q = Math.floor(Math.atan2(p[1], p[0]) / S + .5) * S, C = Math.cos(q), N = Math.sin(q); for (const v of todos) { const x = v[0] * C + v[1] * N; v[1] = v[1] * C - v[0] * N; v[0] = x; } if (p[1] < 0) neg(1); if (p[2] < 0) neg(2); }
      else for (let j = 0; j < 5; j++) { if (p[0] < 0) neg(0); if (p[1] < 0) neg(1); const n = [-.5, G[g + 4], G[g + 5]]; if (p[0] * n[0] + p[1] * n[1] + p[2] * n[2] < 0) reflete(n); }
      const fr = G[g + 3]; if (fr > 0) { const r2 = p[0] * p[0] + p[1] * p[1] + p[2] * p[2], mr = G[g + 2]; let m = 1; if (r2 < mr) m = fr / mr; else if (r2 < fr) { m = fr / r2; for (const v of vs) { const u = 2 * (v[0] * p[0] + v[1] * p[1] + v[2] * p[2]) / r2; for (let i = 0; i < 3; i++) v[i] -= u * p[i]; } } for (let i = 0; i < 3; i++) p[i] *= m; s *= m; }
      const S = G[g + 1]; for (const v of todos) { const a = v[0], b = v[1], d = v[2], e = v === p ? 1 : 1 / S; v[0] = (G[g + 8] * a + G[g + 11] * b + G[g + 14] * d) * e; v[1] = (G[g + 9] * a + G[g + 12] * b + G[g + 15] * d) * e; v[2] = (G[g + 10] * a + G[g + 13] * b + G[g + 16] * d) * e; } for (let i = 0; i < 3; i++) p[i] += G[g + 17 + i];
      return { S: s * S, st };
    }
    filho(st) { const k = st + 1; this.fs = this.fs || {}; if (!this.fs[k]) this.fs[k] = st < 0 ? new Estado(this.m, this.cad, this.nivel + 1, this.sem + 7001) : new Estado(this.m, this.viz[st], 1, this.sem + 7001 + 13 * k); return this.fs[k]; }
  }

  class Universo {
    constructor(m, semente) { this.m = m; this.semente = semente | 0; const c = new Cadeia(m, this.semente, 0); c.primeira = m.receitas[Math.floor(mistura(this.semente + 5) * m.receitas.length)]; this.e = new Estado(m, c, 0, this.semente * 31); this.niveisTotais = 0; this.versao = 1; }
    get h() { return this.e.h; } get rho() { return this.e.rho; } get nivel() { return this.niveisTotais; }
    dist(x, y, z, delta) { return this.e.d(x, y, z, delta); }
    // mantém a posição na célula central (números pequenos = precisão)
    centra(p, A) { const H = 2 * this.e.h; for (let i = 0; i < 3; i++) { const c = Math.floor(p[i] / H + .5); if (c) { p[i] -= H * c; this.e.off[i] += c; if (A) A.p[i] -= H * c; } } }
    naCentral() { const o = this.e.off; return !(o[0] || o[1] || o[2]); }
    // Dá para trocar de nível sem ninguém notar? Compara a paisagem em volta, antes e depois.
    igual(p, alcance) {
      const q = p.slice(), E = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], r = this.e.entra(q, E); if (!r) return 99; const f = this.e.filho(r.st), S = r.S, dl = alcance * .02; if (Math.max(...q.map(Math.abs)) > f.h * .98) return 98; let ruim = 0;
      for (let i = 0; i < 40; i++) {
        const y = 1 - 2 * (i + .5) / 40, w = Math.sqrt(1 - y * y), a = i * 2.39996, d = [Math.cos(a) * w, y, Math.sin(a) * w], D = [0, 1, 2].map(k => E[0][k] * d[0] + E[1][k] * d[1] + E[2][k] * d[2]);
        for (let j = 0, t = alcance * .06; j < 5; j++, t *= 1.9) { const A = this.e.d(p[0] + d[0] * t, p[1] + d[1] * t, p[2] + d[2] * t, dl), B = f.d(q[0] + D[0] * t * S, q[1] + D[1] * t * S, q[2] + D[2] * t * S, dl * S) / S; if (Math.abs(A - B) > .10 * t) { ruim++; break; } }
      }
      return ruim;
    }
    desce(p, vs) { const r = this.e.entra(p, vs), f = this.e.filho(r.st); this.e.fs = null; this.e = f; this.niveisTotais++; this.versao++; return r; }
  }
  Object.assign(g, { Universo, Cadeia, Estado, norma, giro3: giro, mistura, GEN: { NC, NE, PE, NG, F } });
})(typeof window === 'undefined' ? globalThis : window);
