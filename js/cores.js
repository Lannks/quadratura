// Cores: tudo é definido em OKLCH (L, C, H) para manter a saturação máxima sem "sujar" as misturas.
// Cada mundo recebe uma lista cíclica de paradas; daqui sai uma faixa de 512 cores em luz linear.
(function (g) {
  function oklch(L, C, H) {
    const a = C * Math.cos(H * Math.PI / 180), b = C * Math.sin(H * Math.PI / 180);
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3;
    return [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s];
  }
  // Reduz só o croma até caber no monitor, sem mudar o matiz nem a luminosidade.
  function dentroDoMonitor(L, C, H) {
    const ok = c => c.every(v => v > -0.0005 && v < 1.0005);
    let c = oklch(L, C, H);
    if (ok(c)) return c;
    let lo = 0, hi = C;
    for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; ok(oklch(L, m, H)) ? lo = m : hi = m; }
    return oklch(L, lo, H).map(v => Math.min(1, Math.max(0, v)));
  }
  // paradas: [posição 0..1, L, C, H]. O matiz anda pelo caminho mais curto do círculo de cores.
  function faixa(paradas, n = 512) {
    const out = new Float32Array(n * 4);
    const P = paradas.slice().sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < n; i++) {
      const t = i / n;
      let k = P.length - 1;
      for (let j = 0; j < P.length; j++) if (P[j][0] <= t) k = j;
      if (t < P[0][0]) k = P.length - 1;
      const A = P[k], B = P[(k + 1) % P.length];
      let span = B[0] - A[0]; if (span <= 0) span += 1;
      let u = t - A[0]; if (u < 0) u += 1;
      u /= span; u = u * u * (3 - 2 * u);
      let dh = ((B[3] - A[3] + 540) % 360) - 180;
      const c = dentroDoMonitor(A[1] + (B[1] - A[1]) * u, A[2] + (B[2] - A[2]) * u, A[3] + dh * u);
      out.set([c[0], c[1], c[2], 1], i * 4);
    }
    return out;
  }
  const css = (L, C, H) => 'rgb(' + dentroDoMonitor(L, C, H).map(v => Math.round(255 * (v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055))).join(' ') + ')';
  g.Cores = { faixa, css };
})(window);
