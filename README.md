# Terroir

Jogo de tabuleiro de colonizar uma ilha (regras clássicas: recursos, troca, ladrão, cartas de desenvolvimento, maior estrada e maior exército), contra 3 bots, na estética Winer.

Nos mapas com mar há **navios** (da expansão Navegantes): custam 1 madeira e 1 lã, vão pelo mar saindo de uma aldeia no litoral ou de outro navio, e contam na maior estrada. Em mapas com várias ilhas, a primeira aldeia em cada ilha nova vale +1 ponto.

Expansões (liga ou desliga na tela inicial, versões leves para o jogo continuar rápido): pirata, rios de ouro e mover navio; cavaleiros e bárbaros (com muralhas); pescadores; nuvem amigável; mestre do porto; cartas de evento no lugar dos dados; névoa (ilhas escondidas); e mesa grande com 5 ou 6 jogadores. A regra de cada uma está em `jogo/js/expansoes.js`.

11 formatos de ilha: Clássico, Serra, Lua crescente, Estrela, Atol, Rio, Duas ilhas, Ampulheta, Arquipélago e dois sorteados do zero (Continente surpresa e Ilhas surpresa). Cada ilha tem um código para repetir.

## Jogar

Abra `jogo/index.html` no navegador. Funciona no PC e no celular (em pé): no celular os jogadores ficam numa faixa no topo, o registro e os detalhes abrem em gavetas e dá para dar zoom no tabuleiro com dois dedos.

A partida é salva sozinha no navegador do aparelho; ao abrir de novo, aparece "Continuar".

## Pastas

| Pasta | O que é |
| --- | --- |
| `jogo/` | o jogo |
| `jogo/js/mapa.js` | formatos de ilha e gerador de mapas com código (ex.: `TRR-0427`) |
| `jogo/js/regras.js` | regras clássicas e dados de verdade (sorteio criptográfico, dois d6 independentes) |
| `jogo/js/bots.js` | os bots: Sommelier, Mercadora e Desbravador (ajustados em milhares de partidas simuladas) |
| `jogo/js/partida.js` | fluxo da partida (fundação, turnos, 7, nuvem de chuva) |
| `jogo/js/arte.js` | desenhos em SVG (terrenos, peças, cartas, portos) |
| `jogo/js/ui.js` | interface: tabuleiro, painel lateral, mão, dados 3D, comércio |
| `modelos/` | modelos visuais aprovados durante o projeto |

Os bots só usam informação pública: quantas cartas cada um tem e o que dá para deduzir das jogadas. Ninguém vê a sua mão.
