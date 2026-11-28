# Terroir

Jogo de tabuleiro de colonizar uma ilha (regras clássicas: recursos, troca, ladrão, cartas de desenvolvimento, maior estrada e maior exército), contra 3 bots, na estética Winer.

## Jogar

Abra `jogo/index.html` no navegador (Chrome, Edge ou Firefox no PC). Não precisa instalar nada.

## Pastas

| Pasta | O que é |
| --- | --- |
| `jogo/` | o jogo |
| `jogo/js/mapa.js` | formatos de ilha e gerador de mapas com código (ex.: `TRR-0427`) |
| `jogo/js/regras.js` | regras clássicas e dados de verdade (sorteio criptográfico, dois d6 independentes) |
| `jogo/js/bots.js` | os bots: Sommelier, Mercadora e Desbravador |
| `jogo/js/partida.js` | fluxo da partida (fundação, turnos, 7, nuvem de chuva) |
| `jogo/js/arte.js` | desenhos em SVG (terrenos, peças, cartas, portos) |
| `jogo/js/ui.js` | interface: tabuleiro, painel lateral, mão, dados 3D, comércio |
| `modelos/` | modelos visuais aprovados durante o projeto |

Os bots só usam informação pública: quantas cartas cada um tem e o que dá para deduzir das jogadas. Ninguém vê a sua mão.
