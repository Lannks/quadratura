// Esqueleto do homem de prata: calcula as juntas a cada quadro e devolve 28 cápsulas para o shader.
(function (g) {
  const PI = Math.PI, mix = (a, b, t) => a + (b - a) * t;
  const som = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  // direção no plano da corrida: 0 = para baixo, positivo = para a frente; ab = abertura lateral
  const dir = (a, ab = 0) => { const c = Math.cos(ab); return [Math.sin(ab), -Math.cos(a) * c, Math.sin(a) * c]; };
  const A = new Float32Array(28 * 4), B = new Float32Array(28 * 4);

  // f = fase da passada, c = quanto está correndo (0 flutua, 1 corre), vel = 0..1, t = tempo
  g.Homem = function (f, c, vel, t) {
    let n = 0; const pes = [];
    const magro = [.66, .66, .66, .66, .62, .62, .66, .70, .70, .74, .84, .84, .66, .66];
    const osso = (a, ra, b, rb) => { const m = n < 14 ? magro[n] : .66; A.set([a[0], a[1], a[2], ra * m], n * 4); B.set([b[0], b[1], b[2], rb * m], n * 4); n++; };
    const amp = mix(.75, 1.15, vel);
    const inc = mix(-.04, .20 + .26 * vel, c);                 // inclinação do tronco
    const quique = c * .026 * Math.cos(2 * f - .6) + (1 - c) * .02 * Math.sin(t * 1.3);
    const P = [0, quique, 0];
    const up = [0, Math.cos(inc), Math.sin(inc)], tras = [0, Math.sin(inc), -Math.cos(inc)];
    const gq = c * .20 * Math.cos(f), go = -c * .34 * Math.cos(f) + (1 - c) * .05 * Math.sin(t * .7);
    const eq = [Math.cos(gq), c * .05 * Math.sin(f), -Math.sin(gq)], eo = [Math.cos(go), -c * .04 * Math.sin(f), -Math.sin(go)];
    const qd = som(P, eq, .038), qe = som(P, eq, -.038);
    const cint = som(P, up, .115), peito = som(P, up, .225), topo = som(P, up, .305);
    const od = som(topo, eo, .108), oe = som(topo, eo, -.108);
    osso(som(qd, up, .01), .052, som(qe, up, .01), .052);                     // bacia
    osso(som(P, up, .03), .058, cint, .062);                                  // cintura
    osso(som(cint, eo, .024), .054, som(som(peito, eo, .044), tras, -.006), .068); // costelas
    osso(som(cint, eo, -.024), .054, som(som(peito, eo, -.044), tras, -.006), .068);
    osso(som(som(peito, eo, .050), tras, .016), .050, som(som(topo, eo, .068), tras, .010), .043); // dorsais
    osso(som(som(peito, eo, -.050), tras, .016), .050, som(som(topo, eo, -.068), tras, .010), .043);
    osso(od, .042, oe, .042);                                                 // ombros
    osso(som(qd, tras, .030), .047, som(som(qd, tras, .018), up, .03), .044); // glúteos
    osso(som(qe, tras, .030), .047, som(som(qe, tras, .018), up, .03), .044);
    const ic = inc * .45, uc = [0, Math.cos(ic), Math.sin(ic)];
    const pesc = som(topo, up, .022), cab = som(pesc, uc, .118);
    osso(pesc, .040, som(pesc, uc, .07), .034);                               // pescoço
    osso(som(cab, uc, -.022), .041, som(cab, uc, .024), .048);                // crânio
    osso(som(som(cab, uc, -.040), [0, -Math.sin(ic), Math.cos(ic)], .024), .026, som(cab, [0, 0, 1], .02), .036); // rosto
    osso(som(pesc, uc, .032), .030, som(od, eo, -.050), .040);                // trapézios
    osso(som(pesc, uc, .032), .030, som(oe, eo, .050), .040);
    for (const l of [1, -1]) {
      const fl = l > 0 ? f : f + PI, s = Math.cos(fl);
      // braço (oposto à perna)
      const bc = -s * .95 * amp - .10, bf = -.10 + .06 * Math.sin(t * .9 + l);
      const cc = 1.65 + .35 * -s, cf = .32 + .08 * Math.sin(t * 1.1 + l * 2);
      const ab = l * mix(.42, .20, c), a = mix(bf, bc, c), e = mix(cf, cc, c);
      const O = l > 0 ? od : oe;
      const cot = som(O, dir(a, ab), .165), pul = som(cot, dir(a + e, l * mix(.30, -.22, c)), .148);
      const mao = som(pul, dir(a + e + .1, l * mix(.2, -.25, c)), .058);
      osso(som(O, [0, -1, 0], .004), .050, cot, .034); osso(cot, .037, pul, .023); osso(pul, .022, mao, .019);
      // perna
      const Q = l > 0 ? qd : qe;
      const hc = .30 + .74 * amp * s + .16 * vel, hf = l > 0 ? .10 + .04 * Math.sin(t * .8) : .30 + .04 * Math.sin(t * .8 + 1);
      const kc = .28 + 1.75 * amp * Math.pow(Math.max(0, -Math.sin(fl + .42)), 1.25), kf = l > 0 ? .22 : .62;
      const h = mix(hf, hc, c), k = mix(kf, kc, c), al = l * mix(.05, .02, c);
      const joe = som(som(Q, [0, -1, 0], .012), dir(h, al), .225), tor = som(joe, dir(h - k, al * .6), .222);
      const pc = 1.42 - .75 * Math.max(0, -Math.cos(fl - .3)), pf = .62, fo = h - k + mix(pf, pc, c);
      const dedo = som(tor, dir(fo, al), .088);
      const tr = dir(h - k - PI / 2, 0);
      osso(som(Q, [0, -1, 0], .008), .058, joe, .041);
      osso(joe, .040, tor, .023);
      osso(som(som(joe, dir(h - k), .045), tr, .013), .033, som(som(joe, dir(h - k), .115), tr, .010), .027);
      osso(som(tor, dir(fo), -.012), .024, dedo, .017);
      pes.push(dedo);
    }
    return { A, B, n, pes };
  };
})(window);
