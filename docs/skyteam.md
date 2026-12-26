# Sky Team (2 jogadores, cooperativo) — cenário Montreal

Resumo próprio das regras, para o motor em `games/skyteam/`.

## Rodada
1. Conversa livre (sem falar de dados) e cada um confirma; os 4 dados de cada um rolam escondidos.
2. Silêncio. Alternando, cada um põe 1 dado num espaço livre da própria cor que aceite o valor.
3. Fim: eixo e motores precisam ter 1 dado de cada (senão perdem); desce 1000 pés (7 rodadas).

## Espaços
- Eixo (obrigatório): inclina para quem pôs o maior, pela diferença; acumula. No limite = parafuso.
- Motores (obrigatório): soma até a marca azul = 0 casas; até a laranja = 1; acima = 2. Azul começa em 4|5, laranja em 8|9.
- Rádio (piloto 1, copiloto 2): valor N tira um avião da N-ésima casa (1 = a atual).
- Trem (piloto): 1/2, 3/4, 5/6, qualquer ordem; cada um sobe a marca azul em 1.
- Flapes (copiloto): 1/2, 2/3, 4/5, 5/6, em ordem; cada um sobe a laranja em 1.
- Freios (piloto): 2, 4, 6, em ordem.
- Concentração: qualquer dado, dá 1 café (máx. 3). Café muda um dado em ±1 por ficha, sem dar a volta.
- Rolagem: ao gastar, os dois rerolam uma vez os dados que quiserem.
- Repetir um interruptor já ligado é permitido e não faz nada.

## Perdas
Parafuso; avançar com avião na casa atual (colisão); avançar já no aeroporto; faltar eixo/motores; começar a 7ª rodada fora do aeroporto.

## Pouso (7ª rodada)
Motores não avançam: a soma deve ser no máximo o último freio ligado. Vence sem aviões, trem e flapes completos, eixo em 0.

## A CONFERIR na caixa (o manual só mostra em figura; valores de memória)
- Trilha de Montreal: aviões por casa `0,0,1,2,1,3,2`.
- Fichas de rolagem na 1ª rodada (6000) e na 5ª (2000).
- Parafuso ao chegar a 3 de inclinação.
- 3 espaços de concentração.
- Quem começa: alterna (piloto nas rodadas ímpares).
