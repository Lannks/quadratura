# Quadratura

![Um homem de prata minúsculo diante de uma estrutura fractal colossal](capa.jpg)

**[Jogar agora](https://lannks.github.io/quadratura/)**

Um passeio infinito dentro de fractais psicodélicos, direto no navegador. Não tem obstáculo, ponto nem fim: só a imensidão, a trilha e os passos dele.

Quanto mais tempo você segura Shift, mais rápido ele corre. Cada estrutura esconde outra dentro, e uma família de padrões vira outra pelo caminho: planície, abismo, catedral, espiral, mandala.

![Quatro das cinco fases: Obsidiana, Fios, Caracol e Talha](telas.jpg)

## Controles

| Tecla | O que faz |
| --- | --- |
| Shift ou Espaço | Segure para correr. Um toque curto trava a corrida |
| Mouse | Olhar e escolher a direção |
| W | Andar devagar |
| A, D e setas | Virar e inclinar o olhar |
| S | Meia-volta |
| Q, E | Rolar a câmera |
| H | Esconder a interface |
| F | Tela cheia |
| M | Ligar ou desligar a música |
| Esc | Pausar |

No celular, arraste para olhar e segure o botão Correr.

Se travar, abra **Ajustes > Qualidade > Leve**. O jogo tem cores fortes e movimento rápido: quem é sensível a luzes pode ligar **Reduzir efeitos** no menu.

## Rodar no seu computador

Não precisa instalar nem compilar nada. Na pasta do projeto:

```
python -m http.server 8000
```

Depois abra `http://localhost:8000`. É preciso um navegador com WebGL2 (Chrome, Edge, Firefox ou Safari atuais).

## Como funciona

JavaScript puro e WebGL2, sem bibliotecas.

| Arquivo | Papel |
| --- | --- |
| `js/receitas.js` | As 35 famílias de fractal |
| `js/mundos.js` | As cinco fases: cores, estampas e famílias de cada uma |
| `js/fractal.js` | O universo infinito e a troca de escala |
| `js/shaders.js` | O desenho na placa de vídeo |
| `js/motor.js` | Quadros, resolução automática e brilho |
| `js/voo.js` | O movimento, sem colisão |
| `js/homem.js` | A animação do homem de prata |
| `js/cores.js` | As paletas |
| `js/som.js` | Trilha em loop sem emenda e passos |
| `js/jogo.js` | Menu, controles e laço principal |

## Créditos

- Trilha: "Third Eye Chakra Singing Bowl", de Zibra Inguzu. Os direitos da música são do autor dela.
- Fontes: [Monoton](https://fonts.google.com/specimen/Monoton) e [Chakra Petch](https://fonts.google.com/specimen/Chakra+Petch), sob a SIL Open Font License (textos na pasta `fontes`).
