// Cada mundo = uma foto de referência: cores, estampas preferidas e estruturas preferidas.
// estampas = peso de cada desenho [filamentos, barbante, quadrados em espiral, pontos, volutas]
// receitas = estruturas mais comuns (as outras também aparecem, mais raras)
(function (g) {
  const R = (...ids) => ids.map(i => RECEITAS.findIndex(r => r.id === i)).filter(i => i >= 0);
  g.MUNDOS = [
    { id: 'obsidiana', nome: 'Obsidiana', tom: [.90, .02, 250], realce: [.94, .01, 250], cinza: 1, ceu: 0, ceuK: .30, glow: .55,
      sobre: 'Prata sobre preto. A cor só aparece quando você acelera.',
      cores: [[0, .10, 0, 0], [.2, .45, 0, 0], [.45, .98, 0, 0], [.7, .5, 0, 0]], estampas: [7, 1, 1, .5, 1.5],
      receitas: R('canion19', 'templo3', 's18', 'espiral20', 'mandala20', 's131', 'espiral26', 'canion2') },
    { id: 'fios', nome: 'Fios', tom: [.62, .20, 265], realce: [.90, .22, 122], cinza: 0, ceu: .04, ceuK: .45, glow: .5,
      sobre: 'Linhas esticadas de azul a violeta, com núcleos limão.',
      cores: [[0, .42, .27, 266], [.14, .50, .28, 263], [.28, .44, .25, 300], [.40, .50, .24, 340], [.50, .60, .24, 28], [.60, .76, .19, 58], [.70, .93, .22, 118], [.80, .74, .14, 195], [.90, .52, .25, 258]], estampas: [1, 7, 1, .6, .6],
      receitas: R('mandala16', 'templo11', 's125', 'templo3', 'mandala14', 'canion2', 'espiral20', 's138') },
    { id: 'caracol', nome: 'Caracol', tom: [.80, .13, 205], realce: [.93, .19, 106], cinza: 0, ceu: .0, ceuK: .55, glow: .42,
      sobre: 'Espirais dentro de espirais, com o espectro inteiro.',
      cores: [[0, .28, .19, 274], [.14, .42, .25, 272], [.26, .80, .13, 205], [.38, .42, .25, 270], [.50, .62, .20, 145], [.58, .90, .19, 108], [.68, .72, .19, 52], [.80, .60, .23, 28], [.90, .36, .22, 290]], estampas: [.6, .8, 7, .6, 1.2],
      receitas: R('mandala14', 'espiral26', 'mandala22', 's214', 'canion8', 'mandala20', 'espiral13', 's22') },
    { id: 'luznegra', nome: 'Luz negra', tom: [.86, .20, 150], realce: [.66, .28, 350], cinza: 0, ceu: .35, ceuK: .20, glow: .75,
      sobre: 'Mandalas de pontos que brilham no escuro.',
      cores: [[0, .80, .27, 142], [.2, .72, .20, 160], [.38, .72, .14, 225], [.52, .50, .22, 262], [.66, .66, .27, 340], [.80, .70, .21, 40], [.92, .88, .20, 105]], estampas: [.6, 1, .6, 7, .8],
      receitas: R('templo20', 'mandala7', 'templo8', 's10', 'mandala1', 'mandala18', 'espiral13', 'mandala4') },
    { id: 'talha', nome: 'Talha', tom: [.72, .20, 350], realce: [.86, .14, 205], cinza: 0, ceu: .0, ceuK: .8, glow: .5,
      sobre: 'Volutas de magenta, vinho e turquesa em pedra viva.',
      cores: [[0, .20, .11, 288], [.14, .27, .14, 318], [.28, .46, .21, 340], [.42, .60, .25, 8], [.52, .74, .15, 50], [.60, .50, .19, 355], [.72, .30, .15, 300], [.84, .60, .13, 225], [.92, .40, .15, 262]], estampas: [.6, .5, .8, .8, 7],
      receitas: R('mandala18', 'templo2', 'mandala4', 'canion8', 's234', 'canion21', 'mandala27', 'templo3') }
  ];
})(typeof window === 'undefined' ? globalThis : window);
