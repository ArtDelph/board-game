# Vila Fornalha (id `flamecraftduals`)

Versão com nome, arte, personagens e textos próprios das regras de *Flamecraft Duals* (Cardboard Alchemy). 1 a 2 jogadores.
Fonte: <https://cardboardalchemy.com/downloads/FlamecraftDuals_Rulebook.pdf> (16 p.).

## Regras implementadas
- Tabuleiro de 19 hexágonos (raio 2). Começa com 1 dragão de cada cor nas 6 casas em volta do centro; 6 ficam de reserva; 30 no saco (24 simples + 6 duplas em anel: pão-cristal-ferro-poção-planta-carne-pão).
- 2 cartas e 3 moedas. Começa quem puxar o ofício mais alto (pão > cristal > carne > ferro > poção > planta; dupla vale o maior e desempata).
- Turno: puxar e colocar (pilha máx. 3) > ativar (opcional) > pontuar (rotação sim, espelho não; só o topo) > completar a mão.
- Moeda: 1 por turno, a qualquer momento: compra 2, devolve 2 ao fundo.
- Fim: última ficha do saco ou última carta; o turno termina, o outro ainda pontua e gasta moeda. Reserva entra se o saco faltar.
- Placar: corações + 1 por moeda; empate por número de cartas; depois vitória dividida.
- **Chafariz** (opção): tira mais 6 fichas; 6 cartas abertas (4 iguais em linha, 3 ♥, 1 por turno); a miniatura bloqueia a casa; numa pilha, guarda-se 1 ficha para o próximo turno.
- **Mimos** (opção, modo fancy): cada um escolhe 1 de 8.
- **Solo**: chafariz no centro, 1 carta de chafariz aberta por vez; completar os 6 antes de o monte ou o saco acabar.

| Aqui | Original | Aqui | Original |
|---|---|---|---|
| Fagulha | Starburst | Chamego | Buddy |
| Joia | Precious | Prateado | Sterling |
| Floreio | Flair | Trindade | Trinity |
| Alfaiate | Taylor | Vidente | Oracle |

## Conferência de 31/12/2026
Fonte: [manual oficial](https://cardboardalchemy.com/downloads/FlamecraftDuals_Rulebook.pdf), p.13, 14 e 16 (renderizadas).

| Item | Situação |
|---|---|
| Joia: precisa ter ficha na mão | confirmado (manual) |
| Joia: escolher qualquer ficha do saco | não confirmado; só a resenha da [Wargamer](https://www.wargamer.com/flamecraft-duals/review) |
| Floreio: mover entre uma pontuação e outra | confirmado (manual) |
| Floreio: distância de 1 casa | não confirmado |
| Alfaiate: a outra ficha volta ao saco | confirmado (manual) |
| Alfaiate: puxar exatamente 1 a mais | não confirmado |
| Solo: completar 1 carta ou gastar moeda; comprar cartas reduz os turnos | confirmado (manual p.16) |
| Solo: o limite de 1 moeda por turno não inclui essa | não confirmado |
| Fagulha e Trindade | confirmado pelo texto das cartas na figura (p.13) |
| Prateado: quem sobra com moeda marca 0 por elas | confirmado (manual p.14) |
| Prateado: cara ou coroa ao gastar e +3 para quem zerar | não confirmado |
| 42 cartas de loja (cores, formas, corações) | não confirmado; desenho nosso |
| Nomes dos títulos do solo | nossos; só as faixas 40 a 100 são do manual |

Páginas da editora, Dized (404) e Kickstarter (403) não trouxeram o texto das cartas Joia, Floreio, Alfaiate e Prateado.

**Teste falhando (31/12, fora desta conferência):** `src/games/flamecraftduals/tela.test.tsx` espera "Vila Fornalha", mas uma
edição sem commit em `meta.ts` mudou o nome para "Flamecraft Duals". Ajustar o teste ou o nome.

## Não confirmado (conferir com o jogo físico)
O manual não imprime o texto de todas as cartas.
- **Joia**: só há o esclarecimento "precisa ter ficha na mão" e uma resenha ([Wargamer](https://www.wargamer.com/flamecraft-duals/review)): trocar a ficha puxada por uma à escolha. Implementado: escolhe qualquer ficha **do saco**.
- **Floreio**: o manual diz só "pode mover uma ficha entre pontuar cartas". Implementado: mover 1 ficha **1 casa** na pontuação.
- **Alfaiate**: o manual diz só "devolva a outra ficha ao saco". Implementado: puxa mais 1 e fica com uma das duas.
- **Solo**: "completar 1 carta ou gastar 1 moeda para ter novo turno" foi lido como pagamento à parte da moeda de compra.

## Desenho nosso (o manual não publica)
As 42 cartas de loja (cores, formas linha/curva/triângulo e 2 ou 3 ♥) em `games/flamecraftduals/dados.ts`, e os nomes dos títulos do solo (as faixas 40 a 100 são as do manual).

## Observação
O botão Desfazer das salas vale aqui: quem desfaz já viu a ficha ou carta que saiu (o sorteio se repete igual).

## Registro
Trechos a inserir pela orquestradora.

`games/index.ts` (imports e item na lista `games`):
```ts
import { meta as flamecraftdualsMeta } from './flamecraftduals/meta';
import { FcGame } from './flamecraftduals/game';
  { meta: flamecraftdualsMeta, game: FcGame },
```

`games/metas.ts` (mesma posição relativa da lista de `index.ts`; há teste que compara a ordem):
```ts
import { meta as flamecraftdualsMeta } from './flamecraftduals/meta';
  { meta: flamecraftdualsMeta },
```

`games/ajuda.ts`:
```ts
import { ajudaFlamecraftduals } from './flamecraftduals/ajuda';
  flamecraftduals: ajudaFlamecraftduals,
```

`src/games/clientes.ts`:
```ts
  'flamecraftduals': () => import('./flamecraftduals/Cliente').then((m) => m.FlamecraftdualsClient),
```

`src/ComoJogar.tsx` (em `DEMOS`):
```ts
  'flamecraftduals': lazy(() => import('./games/flamecraftduals/Explica').then((m) => ({ default: m.FlamecraftdualsAnimado }))),
```

`src/Lobby.tsx` (em `OPC_BARALHO`) e `src/inicio/Ficha.tsx` (mesma tabela de opções):
```ts
  flamecraftduals: [{ k: 'chafariz', nome: 'Chafariz', padrao: false }, { k: 'mimos', nome: 'Mimos (modo avançado)', padrao: false }],
```

`src/inicio/dados.ts` (capa em `CAPAS`, frase em `SOBRE`):
```ts
import capaFornalha from '../../assets/flamecraftduals/capa.webp';
  flamecraftduals: capaFornalha,
  flamecraftduals: ['tabuleiro', 'Duelo de dragõezinhos: empilhe, empurre e troque fichas para abrir suas lojas.'],
```

`src/inicio/busca.ts` (em `TERMOS`):
```ts
  flamecraftduals: 'vila fornalha flamecraft duals dragao dragoes feira hexagono duelo solo',
```

`src/inicio/recentes.ts`: acrescentar `'flamecraftduals'` em `NOVOS`.
`src/inicio/ritmo.tsx` (em `RITMO`): `flamecraftduals: [30, false],`

Depois de registrar, reiniciar `npm run server`.
