// O passeio: olhar para qualquer lado, correr com Shift, entrar no fractal para sempre.
{
const $ = id => document.getElementById(id), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// ---- opções guardadas neste navegador
const memo = (() => { try { return JSON.parse(localStorage.getItem('quadratura')) || {}; } catch { return {}; } })();
memo.op = Object.assign({ musica: .8, passos: .6, qualidade: 'auto', calmo: matchMedia('(prefers-reduced-motion:reduce)').matches }, memo.op);
const op = memo.op, guarda = () => { try { localStorage.setItem('quadratura', JSON.stringify({ op, mundo: memo.mundo, jogou: memo.jogou })); } catch {} };

// ---- estado
const J = { tela: 'menu', mundo: 0, alvo: 0, escuro: 0, t: 0, E: 0, rho: 0, vel: 0, corre: 0, passo: 0, esc: .4, nev: 30, fase: 0, bat: 0, onda: -1, funde: 0, niveis: 0, rx: 0, ry: 0, rz: 0, gy: 0, gp: 0, gr: 0, banco: 0, vb: 0, mao: 0, cal: 0, hx: 0, hy: 0, antes: null };
if (!(memo.mundo >= 0 && memo.mundo < MUNDOS.length)) memo.mundo = 2; J.mundo = J.alvo = memo.mundo;
const C = { shift: false, trava: false, t0: 0, teclas: new Set(), dedo: null, cx: 0, cy: 0, borda: false };

// Procura um lugar que tire o fôlego: perto de algo colossal, com distâncias muito diferentes no mesmo olhar.
function mirante(U, sem) {
  const rnd = k => mistura(sem + k * 131); let melhor = null, n = 0, R = U.rho;
  for (let i = 0; i < 170; i++) {
    const y = rnd(i) * 2 - 1, a = rnd(i + 5e3) * 6.2832, r = R * (.15 + .95 * Math.sqrt(rnd(i + 9e3))), w = Math.sqrt(1 - y * y), p = [Math.cos(a) * w * r, y * r, Math.sin(a) * w * r], c = U.dist(...p, .003); if (c < .022 * R || c > .30 * R) continue;
    for (let v = 0; v < 3; v++) {
      const b = rnd(++n + 2e4) * 6.2832, h = (rnd(n + 3e4) - .5) * 1.5, f = norma([Math.cos(b), h, Math.sin(b)]), u = norma([-f[0] * f[1], 1 - f[1] * f[1], -f[2] * f[1]]), d = [u[1] * f[2] - u[2] * f[1], u[2] * f[0] - u[0] * f[2], u[0] * f[1] - u[1] * f[0]], L = []; let ceu = 0;
      for (let q = 0; q < 14; q++) { const k = Math.sqrt(q / 14) * 1.25, x = Math.cos(q * 2.4) * k, z = Math.sin(q * 2.4) * k * .7, m = norma([0, 1, 2].map(j => d[j] * x + u[j] * z + f[j])); let t = c * .6; for (let s = 0; s < 34 && t < 9 * R; s++) { const e = U.dist(p[0] + m[0] * t, p[1] + m[1] * t, p[2] + m[2] * t, t * .02); if (e < t * .006) break; t += e; } if (t >= 9 * R) ceu++; else L.push(Math.log(t / c)); }
      if (L.length < 6) continue; const md = L.reduce((a, b) => a + b) / L.length, dp = Math.sqrt(L.reduce((a, b) => a + (b - md) ** 2, 0) / L.length), nota = dp * 1.6 + md * .55 - Math.abs(ceu / 14 - .16) * 2.6 + Math.log(c / R) * .28; if (!melhor || nota > melhor.nota) melhor = { nota, p, V: [d, u, f] };
    }
  }
  return melhor || { p: [0, 0, R * 1.3], V: [[-1, 0, 0], [0, 1, 0], [0, 0, -1]] };
}
function novoPasseio(m, demo, semente) {
  const sem = semente || (demo ? [11, 22, 11, 23, 22][m] : (Math.random() * 1e9) | 0); J.demo = demo; J.mundo = m; J.F = new Universo(MUNDOS[m], sem); J.mao = 0; J.banco = 0;
  const M = mirante(J.F, sem); J.p = M.p; J.V = M.V;
  // sol de lado e um pouco à frente: relevo forte e sombras longas
  J.sol = norma([0, 1, 2].map(i => J.V[0][i] * .72 + J.V[1][i] * .52 - J.V[2][i] * .25)); J.ceu = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]; J.po = [0, 0, 0];
  Object.assign(J, { E: 0, rho: 0, vel: 0, fase: 0, onda: -1, funde: 0, niveis: 0, rx: 0, ry: 0, rz: 0, antes: null, quadros: 0, vertigem: 0, minL: 0, revela: 0 });
  J.voo = new Voo(J.F, J.p); J.esc = J.voo.esc; J.minL = J.voo.L; J.nev = Math.min(J.esc * ALCANCE, 34 * J.F.rho); C.trava = C.shift = false;
}
const ALCANCE = 85; // até onde se enxerga, em múltiplos do espaço livre em volta

// gira o olhar em torno dos próprios eixos da câmera: não existe "teto", dá para ir a qualquer direção
function gira(yaw, pitch, roll) {
  const [r, u, f] = J.V, R = (a, b, t) => { const c = Math.cos(t), s = Math.sin(t); for (let i = 0; i < 3; i++) { const x = a[i], y = b[i]; a[i] = x * c + y * s; b[i] = y * c - x * s; } };
  R(f, r, yaw); R(f, u, pitch); R(u, r, roll);
  const n = norma(f), d = dot(u, n); let v = norma([0, 1, 2].map(i => u[i] - n[i] * d)); const e = dot(r, n), g = dot(r, v); const w = norma([0, 1, 2].map(i => r[i] - n[i] * e - v[i] * g)); J.V = [w, v, n];
}

// ---- simulação
function passo(dt) {
  J.t += dt; const vivo = J.tela === 'jogo', k = C.teclas, correndo = vivo && (C.shift || C.trava), anda = vivo && k.has('KeyW');
  // Quanto mais tempo no Shift, mais rápido. Nunca para de crescer, só cresce mais devagar.
  if (correndo) J.E += dt; else J.E = Math.min(J.E, 30) * Math.exp(-dt * 1.7);
  const alvo = J.demo ? .32 : (correndo || J.E > .05 ? .9 * Math.min(1, J.E / 1.2) + 2.7 * Math.log(1 + J.E / 4.5) : 0) + (anda && !correndo ? .7 * Math.exp(-J.E) : 0);
  J.rho += (alvo - J.rho) * (1 - Math.exp(-dt * 2.2)); if (J.rho < .003 && !alvo) J.rho = 0;
  J.vel = clamp(J.rho / 11, 0, 1);
  J.corre += ((J.rho > .12 && !J.demo ? 1 : 0) - J.corre) * (1 - Math.exp(-dt * 4));

  // olhar: a pessoa manda; quando ela solta, a câmera se deixa levar pela curva do caminho
  let gy = 0, gp = 0, gr = 0;
  if (vivo) {
    gy = (k.has('KeyD') || k.has('ArrowRight')) - (k.has('KeyA') || k.has('ArrowLeft')); gp = k.has('ArrowUp') - k.has('ArrowDown'); gr = k.has('KeyE') - k.has('KeyQ');
    if (C.borda && !document.pointerLockElement) { const b = v => Math.sign(v) * Math.max(0, Math.abs(v) - .72) / .28; gy += b(C.cx); gp += b(C.cy); }
  } else if (J.demo) { gy = .10 * Math.sin(J.t * .13) + .05; gp = .07 * Math.sin(J.t * .17 + 1); }
  J.gy += (gy - J.gy) * (1 - Math.exp(-dt * 6)); J.gp += (gp - J.gp) * (1 - Math.exp(-dt * 6)); J.gr += (gr - J.gr) * (1 - Math.exp(-dt * 6));
  J.rx += J.gy * dt * 1.25; J.ry += J.gp * dt; J.rz += J.gr * dt * 1.1;
  const m = 1 - Math.exp(-dt * 8), a = J.rx * m, b = J.ry * m, c = J.rz * m; J.rx -= a; J.ry -= b; J.rz -= c;
  const guia = Math.min(1, Math.hypot(a, b) / dt * 1.6); J.mao += (guia - J.mao) * (1 - Math.exp(-dt * (guia > J.mao ? 10 : 1.3)));
  const [sy, sp] = J.voo.passo(dt, J.p, J.V, J.rho, vivo ? J.mao : 0); gira(a + sy * dt, b + sp * dt, c);
  // inclina de leve nas curvas, como um voo
  const alvoB = clamp(-(a / dt + sy) * .20, -.26, .26) * Math.min(1, J.rho); J.vb += ((alvoB - J.banco) * 9 - 6 * J.vb) * dt; J.banco += J.vb * dt;
  const F = J.F, p = J.p, O = J.voo; J.esc = O.esc; // muito fundo, o ar fecha um pouco: é o véu que esconde a troca de nível
  const veu = clamp(Math.log(F.rho / J.esc / 300) / 1.7, 0, 1); J.nev *= Math.exp(Math.log(Math.min(Math.max(J.esc, O.vao * (1 - .7 * veu)) * mix(ALCANCE, 42, veu), 34 * F.rho) / J.nev) * (1 - Math.exp(-dt * 1.3)));
  // vertigem: quando o lugar é muito maior que o vão por onde ele passa, a lente abre
  J.vertigem += (clamp(Math.log(O.vao / J.esc) / 1.7, 0, 1) - J.vertigem) * (1 - Math.exp(-dt * .9));
  // revelação: saiu do aperto para a imensidão -> uma onda de luz corre pelo lugar e mostra o tamanho dele
  J.minL = Math.min(J.minL, O.L); J.revela -= dt; if (O.L - J.minL > 1.5) { if (J.revela < 0 && J.onda < 0) { J.onda = 0; J.revela = 7; } J.minL = O.L - .3; } J.minL += dt * .06;
  // poeira de luz: anda com ele, medida na escala do lugar
  const du = [0, 1, 2].map(i => (J.V[0][i] * O.ur[0] + J.V[1][i] * O.ur[1] + J.V[2][i] * O.ur[2]) * dt / 7); for (let i = 0; i < 3; i++) J.po[i] = (J.po[i] + dot(J.ceu[i], du)) % 1;
  // desce um nível quando o de fora já sumiu no ar: é isso que torna a entrada infinita
  if (++J.quadros % 4 === 0 && J.nev < 1.1 * F.rho) {
    const aperto = F.rho / J.esc, ruim = F.igual(p, J.nev * .36);
    if (ruim <= (aperto > 2000 ? 89 : aperto > 1000 ? 5 : 2)) {
      const A = J.antes, vs = [...J.V, J.sol, ...J.ceu]; let de = null; if (A) { de = A.p.map((x, i) => x - p[i]); vs.push(de, ...A.V); }
      const { S } = F.desce(p, vs); if (A) A.p = de.map((x, i) => x * S + p[i]); const l = Math.log(S); O.L += l; J.minL += l; J.esc *= S; J.nev *= S; J.niveis++; J.funde = Math.max(J.funde, ruim ? 1 : .45);
    }
  }
  J.funde *= Math.exp(-dt * 3.5); if (J.funde < .02) J.funde = 0;

  // passada: a cadência acompanha a velocidade e cada pé tem seu som
  const cad = 6.2832 * mix(.9, 2.75, Math.pow(J.vel, .6)), ant = J.passo; J.passo += dt * cad;
  for (const l of [0, 1]) { const q = 1.15 + l * Math.PI, w = 2 * Math.PI; if (Math.floor((J.passo - q) / w) > Math.floor((ant - q) / w) && J.corre > .3 && vivo) Som.passo(l ? -1 : 1, J.vel * J.corre); }
  if (J.passo > 6283.18) J.passo -= 6283.18;

  // música -> luz
  if (Som.batida() || (!Som.tocando() && Math.floor(J.t / 11) !== Math.floor((J.t - dt) / 11))) { J.bat = 1; if (J.onda < 0) J.onda = 0; }
  J.bat *= Math.exp(-dt * 1.1); J.onda = J.onda < 0 || J.onda > 1 ? -1 : J.onda + dt * .22;
  J.fase = (J.fase + dt * (.004 + .010 * J.vel)) % 1;
}

// ---- quadro
const lin = c => { const f = Cores.faixa([[0, ...c], [.5, ...c]], 2); return [f[0], f[1], f[2]]; };
const CORES = MUNDOS.map(m => ({ tom: lin(m.tom), css: Cores.css(...m.realce) }));
const RX = a => [1, 0, 0, 0, Math.cos(a), Math.sin(a), 0, -Math.sin(a), Math.cos(a)];
function quadro() {
  const m = MUNDOS[J.mundo], cw = Motor.cw, ch = Motor.ch, asp = cw / ch, calmo = op.calmo, vv = J.vel * (calmo ? .3 : 1);
  const lente = (mix(1.66, 2.05, vv) + (calmo ? .05 : .30) * J.vertigem) * (asp < 1 ? mix(1.35, 1, asp) : 1);
  J.F.centra(J.p, J.antes); // números pequenos = mais precisão
  const cb = Math.cos(J.banco), sb = Math.sin(J.banco), R = J.V[0].map((x, i) => x * cb + J.V[1][i] * sb), U = J.V[1].map((x, i) => x * cb - J.V[0][i] * sb), V = new Float32Array([...R, ...U, ...J.V[2]]), A = J.antes;
  // homem: ponto fixo, 160 px na diagonal do centro (para baixo e para a direita)
  const k = Math.min(1, Math.min(cw, ch) / 620), px = Motor.W ? Motor.W / cw : 1, d = 113 * k, mx = J.demo ? 0 : d, my = J.demo ? ch * (asp < 1 ? .10 : .13) : -d;
  J.hx += (mx - J.hx) * (J.demo ? 1 : .06); J.hy += (my - J.hy) * (J.demo ? 1 : .06);
  Motor.desenha({
    mundo: J.mundo, estado: J.F.e, vizinhos: !J.F.naCentral() || J.F.h - Math.max(...J.p.map(Math.abs)) < J.nev, cam: J.p, view: V, sol: J.sol, lente, t: J.t % 6283.18, bat: J.bat * (calmo ? .3 : 1), fase: J.fase, vel: vv, nevoa: J.nev, onda: calmo ? -1 : J.onda, nivel: J.F.nivel % 1000,
    n: 18, cinza: m.cinza, ceu: [m.ceu, m.ceuK], ceuM: new Float32Array([0, 1, 2].flatMap(c => J.ceu.map(e => e[c]))), viewCeu: new Float32Array([R, U, J.V[2]].flatMap(v => J.ceu.map(e => dot(e, v)))),
    po: J.po, esc: J.esc, velC: J.voo.ur, rastro: calmo ? .004 : .020, poeira: (J.demo ? .5 : clamp(.25 + J.rho * .6, 0, 1)) * (calmo ? .4 : .85),
    antes: A && { cam: A.p, view: new Float32Array([...A.V[0], ...A.V[1], ...A.V[2]]), lente: A.lente }, funde: J.funde,
    hx: J.hx * px, hy: J.hy * px, ha: clamp(Math.min(ch, cw * 1.2) * .062, 30, 62) * px * (J.demo ? 1.25 : 1), hv: 1, corpo: new Float32Array(RX(.16)), ossos: Homem(J.passo, J.corre, J.vel, J.t), tom: CORES[J.mundo].tom,
    glow: (m.glow || .5) * .5, efeito: calmo ? .1 : 1, escuro: J.escuro
  });
  J.antes = { p: J.p.slice(), V: [R, U, J.V[2].slice()], lente };
}

// ---- interface
const UI = { menu: $('menu'), hud: $('hud'), pausa: $('pausa'), dica: $('dica') };
function tela(n) {
  J.tela = n; document.body.dataset.tela = n; UI.menu.inert = n !== 'menu'; UI.pausa.inert = n !== 'pausa'; UI.hud.inert = n !== 'jogo';
  C.shift = false; C.teclas.clear(); C.borda = false; if (n !== 'jogo') C.trava = false; $('correr').classList.remove('on');
  if (n !== 'jogo' && document.pointerLockElement) document.exitPointerLock();
  if (n === 'pausa') $('continuar').focus({ preventScroll: true }); if (n === 'jogo') { document.activeElement && document.activeElement.blur(); J.dicaT = 0; quieto(); }
}
function escolhe(i, foca) {
  i = (i + MUNDOS.length) % MUNDOS.length; memo.mundo = J.alvo = i; Motor.prepara(i); document.documentElement.style.setProperty('--cor', CORES[i].css);
  document.querySelectorAll('.fase').forEach((b, k) => { b.setAttribute('aria-checked', k === i); b.tabIndex = k === i ? 0 : -1; if (k === i) { if (foca) b.focus({ preventScroll: true }); const p = b.parentNode; p.scrollTo({ left: b.offsetLeft - (p.clientWidth - b.offsetWidth) / 2, behavior: op.calmo ? 'auto' : 'smooth' }); } });
  $('jogar').textContent = 'Entrar em ' + MUNDOS[i].nome; $('sobre').textContent = MUNDOS[i].sobre;
}
// prende o mouse para olhar sem limite; se o navegador recusar, arrastar até a borda da tela continua girando
function prende() { if (document.body.classList.contains('toque')) return; try { const r = Motor.cv.requestPointerLock({ unadjustedMovement: false }); if (r && r.catch) r.catch(() => {}); } catch {} }
function comeca() { Som.liga(); if (!Motor.prepara(J.alvo)) { J.querJogar = true; return; } prende(); memo.jogou = true; guarda(); novoPasseio(J.alvo, false); tela('jogo'); J.escuro = Math.min(J.escuro, .1); }
function pausa() { if (J.tela === 'jogo') tela('pausa'); }
function fecha() { if (document.body.dataset.aj) { delete document.body.dataset.aj; $('tit').textContent = 'Pausado'; $('continuar').textContent = 'Continuar'; tela('menu'); $('ajustes').focus({ preventScroll: true }); } else if (J.tela === 'pausa') { tela('jogo'); prende(); } }
function menu() { novoPasseio(J.mundo, true); tela('menu'); escolhe(J.mundo, true); }

$('fases').innerHTML = MUNDOS.map((m, i) => `<button class="fase" role="radio" id="fase${i}" aria-checked="false" style="--c:${CORES[i].css}"><span class="q"><img src="fases/${m.id}.jpg" alt="" width="240" height="240" draggable="false"></span><b>${m.nome}</b></button>`).join('');
document.querySelectorAll('.fase').forEach((b, i) => b.addEventListener('click', () => { if (J.alvo === i && J.mundo === i) comeca(); else escolhe(i); }));
$('jogar').onclick = comeca; $('continuar').onclick = fecha; $('sair').onclick = menu; $('bpausa').onclick = pausa;
$('ajustes').onclick = () => { document.body.dataset.aj = '1'; $('tit').textContent = 'Ajustes'; $('continuar').textContent = 'Pronto'; tela('pausa'); };
const tcheia = () => { const d = document; (d.fullscreenElement ? d.exitFullscreen() : d.documentElement.requestFullscreen ? d.documentElement.requestFullscreen() : Promise.reject()).catch(() => { $('cheia').textContent = 'Tela cheia indisponível aqui'; }); };
$('cheia').onclick = tcheia;
for (const k of ['musica', 'passos']) { const e = $(k); e.value = op[k] * 100; Som.vol[k] = op[k]; e.oninput = () => { op[k] = e.value / 100; Som.volume(k, op[k]); guarda(); }; }
const calmoUI = v => { op.calmo = v; $('calmo').checked = $('calmo2').checked = v; guarda(); }; for (const i of ['calmo', 'calmo2']) $(i).onchange = e => calmoUI(e.target.checked);
const qual = v => { op.qualidade = v; const n = { auto: null, leve: .34, media: .52, alta: .75, maxima: 1 }[v]; Motor.auto = n == null; if (n != null) Motor.fixo = n; Motor.reiniciaMedida(); guarda(); }; $('qualidade').value = op.qualidade; $('qualidade').onchange = e => qual(e.target.value);

// ---- teclado: segurar Shift corre; um toque curto trava a corrida
const liga = () => { if (J.tela !== 'jogo' || C.shift) return; C.shift = true; C.t0 = performance.now(); C.eraTrava = C.trava; };
const desliga = () => { if (!C.shift) return; C.shift = false; C.trava = performance.now() - C.t0 < 230 ? !C.eraTrava : false; $('correr').classList.toggle('on', C.trava); };
addEventListener('keydown', e => {
  const k = e.code;
  if (J.tela === 'jogo') {
    if (/^(Shift|Space)/.test(k)) { if (!e.repeat) liga(); e.preventDefault(); }
    else if (/^(Key[WADQE]|Arrow)/.test(k)) { C.teclas.add(k); e.preventDefault(); }
    else if (k === 'KeyS') { if (!e.repeat) J.rx += Math.PI; e.preventDefault(); }
    else if (k === 'Escape' || k === 'KeyP') pausa(); else if (k === 'KeyH') document.body.classList.toggle('limpo'); else if (k === 'KeyF') tcheia();
    else if (k === 'KeyM') Som.volume('musica', Som.vol.musica > 0 ? 0 : (op.musica || .8));
  } else if (J.tela === 'menu') {
    if (k === 'ArrowRight' || k === 'ArrowLeft') { escolhe(J.alvo + (k === 'ArrowRight' ? 1 : -1), true); e.preventDefault(); }
    else if (k === 'Enter' && !/^(jogar|ajustes|calmo2)$/.test(document.activeElement.id)) { comeca(); e.preventDefault(); } else if (/^Digit[1-9]$/.test(k) && MUNDOS[+k[5] - 1]) escolhe(+k[5] - 1, true);
  } else if (k === 'Escape' || k === 'KeyP') fecha();
});
addEventListener('keyup', e => { C.teclas.delete(e.code); if (/^(Shift|Space)/.test(e.code)) desliga(); });

// ---- mouse e toque
let tq = 0; const quieto = () => { document.body.classList.remove('parado'); clearTimeout(tq); tq = setTimeout(() => { if (J.tela === 'jogo') document.body.classList.add('parado'); }, 2200); };
addEventListener('pointermove', e => {
  if (J.tela !== 'jogo') return;
  if (e.pointerType === 'mouse') { quieto(); J.rx += clamp(e.movementX, -160, 160) * .0023; J.ry -= clamp(e.movementY, -160, 160) * .0023; C.cx = e.clientX / innerWidth * 2 - 1; C.cy = 1 - e.clientY / innerHeight * 2; C.borda = true; }
  else if (C.dedo && C.dedo.id === e.pointerId) { J.rx -= (e.clientX - C.dedo.x) * .0058; J.ry += (e.clientY - C.dedo.y) * .0058; C.dedo.x = e.clientX; C.dedo.y = e.clientY; }
});
document.addEventListener('pointerleave', () => { C.borda = false; });
document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) C.preso = true; else { if (C.preso && J.tela === 'jogo') pausa(); C.preso = false; } });
const tl = $('tela');
tl.addEventListener('pointerdown', e => { if (J.tela !== 'jogo') return; if (e.pointerType === 'mouse') { if (!document.pointerLockElement) prende(); } else { document.body.classList.add('toque'); C.dedo = { id: e.pointerId, x: e.clientX, y: e.clientY }; } });
const solta = e => { if (C.dedo && C.dedo.id === e.pointerId) C.dedo = null; }; addEventListener('pointerup', solta); addEventListener('pointercancel', solta);
const bc = $('correr'); bc.addEventListener('pointerdown', e => { e.preventDefault(); bc.setPointerCapture(e.pointerId); liga(); bc.classList.add('on'); }); for (const n of ['pointerup', 'pointercancel']) bc.addEventListener(n, () => { bc.classList.remove('on'); desliga(); });
bc.addEventListener('contextmenu', e => e.preventDefault()); if (matchMedia('(pointer:coarse)').matches) { document.body.classList.add('toque'); $('lema').textContent = $('lema').textContent.replace('Shift', 'Correr'); }
for (const n of ['pointerup', 'click', 'keydown']) addEventListener(n, () => Som.liga(), true);
addEventListener('blur', () => { C.shift = false; C.teclas.clear(); C.borda = false; });
document.addEventListener('visibilitychange', () => { if (document.hidden) { pausa(); Som.pausa(true); } else Som.pausa(false); });

// ---- dicas: só no começo, depois a tela fica limpa
function dicas(dt) {
  const q = document.body.classList.contains('toque'); let d = ''; if (J.E > 2.5) J.dicaT += dt;
  if (J.E < 1.2 && !J.dicaT) d = q ? 'Segure Correr. Quanto mais tempo, mais rápido.' : 'Segure Shift para correr. Quanto mais tempo, mais rápido.'; else if (J.dicaT < 4.5 && J.dicaT >= 0 && !J.viu) d = q ? 'Arraste para olhar e ir a qualquer direção.' : 'Mova o mouse para ir a qualquer direção.'; else J.viu = true;
  if (J.viu) d = ''; if (UI.dica.dataset.d !== d) { UI.dica.dataset.d = d; UI.dica.classList.toggle('some', !d); if (d) UI.dica.textContent = d; }
}

// ---- laço principal
let ult = 0, fila = [], mdt = 1 / 60, erro = 0;
// o monitor avança em passos iguais; o relógio do navegador treme. Suaviza o tempo para o movimento sair liso.
function ritmo(real) { if (real > .1) { erro = 0; return .034; } mdt += (real - mdt) * (Math.abs(real - mdt) > mdt * .5 ? .25 : .06); const dt = clamp(mdt + clamp(erro * .12, -.12 * mdt, .12 * mdt), .002, .05); erro = clamp(erro + real - dt, -.05, .05); return dt; }
function laco(agora) { requestAnimationFrame(laco); if (J.manual) return; const real = ult ? agora - ult : 16.7; ult = agora; avanca(ritmo(real / 1000)); Motor.mede(real); }
function avanca(dt) {
  const pronto = Motor.prepara(J.alvo);
  if (J.tela === 'menu' && J.mundo !== J.alvo && pronto) { J.escuro -= dt * 5; if (J.escuro <= 0) { J.escuro = 0; novoPasseio(J.alvo, true); } }
  else if (J.pode || (J.pode = Motor.prepara(J.mundo))) J.escuro = Math.min(1, J.escuro + dt * 1.6);
  $('espera').hidden = pronto; if (!J.pode) return;
  if (J.querJogar && pronto) { J.querJogar = false; comeca(); }
  if (pronto && fila.length && J.tela === 'menu' && J.t > 1.2 && Motor.prepara(fila[0])) { fila.shift(); Motor.reiniciaMedida(); }
  if (J.tela === 'menu' && !fila.length && ++J.cal % 45 === 0) Motor.calibra();
  if (J.tela !== 'pausa') passo(dt); quadro(); if (J.tela === 'jogo') dicas(dt);
}
Som.baixa().catch(() => {});
if (!Motor.ok) document.body.dataset.tela = 'erro';
else {
  qual(op.qualidade); calmoUI(op.calmo); novoPasseio(J.mundo, true); tela('menu'); escolhe(J.mundo); fila = MUNDOS.map((_, i) => i).filter(i => i !== J.mundo);
  Motor.cv.addEventListener('webglcontextlost', e => { e.preventDefault(); document.body.dataset.tela = 'erro'; $('erro').textContent = 'A placa de vídeo reiniciou. Recarregue a página para voltar.'; });
  requestAnimationFrame(laco);
}
window.__jogo = { J, C, op, passo, quadro, avanca, comeca, escolhe, menu, pausa, fecha, tela, novoPasseio, gira, memo };
}
