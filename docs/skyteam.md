# Sky Team (2 jogadores, cooperativo)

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

## Conferido no manual oficial (30/12/2026)
- Trilha de Montreal `0,0,1,2,1,3,2`; rolagem na 1ª e na 5ª rodada; 3 espaços de concentração; piloto começa nas rodadas ímpares.
- Falta conferir: parafuso em 3 de inclinação (o manual marca com um X no disco, sem número).
- Outros cenários: ver docs/skyteam-cenarios.md.

## Cenários (games/skyteam/cenarios.ts)
- `manual`: Montreal. `promo`: 14 trilhas transcritas do ST_Print&Play_EN.pdf oficial. `nosso`: 20, com os módulos do Flight Log e trilhas criadas por nós (não testadas em jogo).
- Cartas de habilidade implementadas (`games/skyteam/habilidades.ts`), escolhidas na mesa antes da 1ª rolagem. Fontes: Flight Log p. 2 (Maestria, Sincronização) e Dized (as outras quatro). Dado de tráfego: faces 2,3,3,4,4,5 (Dized). Leituras nossas: Adaptação pode ser usada a qualquer momento da fase de dados; a Sincronização dispara uma vez por rodada.
- A conferir: faces do dado de tráfego (usamos 1 a 6); lado vermelho/preto da trilha de altitude (usamos o verde/amarelo); limite da reserva de aviões (sem limite).
