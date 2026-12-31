# Root

Motor e tela prontos e registrados no site; faltam colar as opções de mapa e marcos (ver "Registro"). Nunca foi aberto num navegador.

## Feito
- Motor (`games/root/`): mapa de outono, preparo, batalha em passos, fabricação, favores, domínio, melhorias, Marquesa, Águias, Aliança, Malandro e Conspiração dos Corvos.
- Malandro: Ladrão, Funileiro, Andarilho (base), Árbitro, Patife, Vagante (cartas fornecidas), Aventureiro, Gavião, Ronin, Trapaceiro, Gladiador e Carcereiro (texto da Lei, sem imagem).
- Tela (`src/games/root/`): mapa em SVG, painéis das facções, ações e decisões, cartas com a imagem original (tocar mostra a função; emboscada mostra o naipe).
- "Como jogar": `games/root/ajuda.ts` + `src/games/root/ExplicaRoot.tsx`.
- Testes: `games/root/*.test.ts` (regras e partidas aleatórias, 7 mesas) e `src/games/root/Board.test.tsx` (a tela desenha em cada fase e decisão; não testa cliques nem layout).
- Arte (`assets/root/`, gerada pelo Codex; pedido em `PEDIDO-ARTE.md`). Sem o arquivo, a tela usa um desenho simples.

Partida aleatória é lenta: rodar uma mesa por processo, em paralelo (`vitest run games/root/partida -t "marquesa\+aguias: "`).

## Mapas (31/12/2026)
Inverno, lago e montanha jogáveis (opção de sala `mapa`). Dados em `games/root/mapas.ts`: caminhos, vagas, ruínas e rio lidos nas figuras oficiais (inverno: [Learning to Play](https://cdn.shopify.com/s/files/1/0106/0162/7706/files/Root_Base_Learn_to_Play_web_Oct_15_2020.pdf) p. 23; lago e montanha: [Learning to Play do Submundo](https://cdn.shopify.com/s/files/1/0106/0162/7706/files/Root_Underworld_Learn_to_Play_web_Oct_15_2020.pdf) p. 6-7); florestas calculadas dos caminhos. Naipes sorteados (4 de cada). Regras da Lei M.2-M.4: rio do inverno, balsa e margem do lago, caminhos fechados e torre da montanha.
- Malandros do Homeland: vale a Lei V.10-V.12. A carta do Gladiador na biblioteca traz outro texto (é o da habilidade de capitão dos Patifes); o do Trapaceiro diz "ignorando os itens", a Lei pede dois itens quaisquer.
- **A confirmar:** o Malandro e os Corvos usam a balsa sem governar (são Ágeis); a Lei só diz que os Nadadores precisam governar.
- Lago e montanha não têm arte de fundo (ver `assets/root/PEDIDO-ARTE.md`).
- Pântano e Desfiladeiro (Homeland): não feitos.

## Fontes
- Cartas: `Downloads/root cards`, PDF "cartas de root traduzidas" (recortes em `assets/originais/root/`, sem alteração). Os demais PDFs são do Root RPG ou duplicam em inglês.
- Base e expansões: [Lei do Root de outubro/2025](https://cdn.shopify.com/s/files/1/0106/0162/7706/files/Root_Base_Law_Oct_2025.pdf) (oficial; traz também Malandro e Corvos, conferidos nela em 31/12/2026); [app de regras da Leder](https://rules.ledergames.com/?product=root) (personagens); [biblioteca de cartas da Leder](https://cards.ledergames.com) (texto e errata); trilhas do kit oficial; vagas do guia Walking Through Root ([recursos](https://ledergames.com/resources/)).

## Divergências entre carta/tradução e a regra (vale a regra)
- Cartas 37-38 (Better Burrow Bank): imagem diz "Vendinha de Bolos" e "início do Dia". Vale: Amanhecer (confirmado na biblioteca de cartas); no catálogo, "Banco da Toca".
- Patife: a carta diz que destrói os edifícios; vale "todas as peças inimigas" (confirmado no app de regras).
- Vagante: a carta fala em remover acertos para os dois; vale forçar um jogador a batalhar outro, e construções/fichas removidas contam como do Vagante (confirmado no app e na errata).

## Conferência das escolhas (31/12/2026)
| Item | Resultado | Fonte |
|---|---|---|
| Sapateiro e Comando da Toca não gastam bota/espada do Malandro | sem FAQ: **não confirmado**, mantido (leitura da Lei: o custo está nas ações 9.5.1/9.5.2, não no movimento/batalha genéricos; a bota extra em clareira hostil vale mesmo forçada, 9.2.9.IIIb) | Lei 4.2, 4.3, 9.2.9 |
| Chá, moedas e bolsas vão sozinhos para as trilhas | confirmado | Lei 9.2.5.I |
| 30 PV ao mesmo tempo: vence quem pontuou primeiro | confirmado (empate: o mais próximo no sentido horário a partir do jogador da vez; na prática só ocorre na batalha, em que o atacante pontua primeiro) | Lei 3.1.1 |
| Incursão com reserva curta colocava em ordem de clareira | **corrigido**: o jogador da vez escolhe as clareiras | Lei 1.1.3 e 1.5.4 |
| Extorsão compra 1 a mais além da compra normal | confirmado | Lei 13.6.2 |
| Emboscada antes da pergunta do Árbitro | confirmado | Lei 4.3.1-4.3.2; app de regras |
| Os 9 personagens do Malandro implementados | confirmado | app de regras |

## Marcos (31/12/2026)
Cinco dos seis em `games/root/marcos.ts` (opção de sala `marcos`: nenhum, um, dois), pelas cartas da [biblioteca oficial](https://cards.ledergames.com) e Lei A.5/L. Simplificação na Copa Anciã: "a construção da vaga extra" é a que sai com a clareira cheia.

## Expansões da Ludopedia (25 itens, lida em 31/12/2026)
| Item | Situação | O que falta / fotografar |
|---|---|---|
| Ribeirinhos | Árbitro, Patife e Vagante feitos; Companhia Ribeirinha e Culto dos Lagartos não | Os 2 tabuleiros (trilhas de entrepostos, preços, jardins) e as 4 cartas de espião |
| Submundo | Corvos, mapas de lago e montanha feitos; Ducado não | Tabuleiro do Ducado e os 9 ministros |
| Saqueadores (e edição Kickstarter) | Não | Guardiões de Ferro: regras completas na Lei 15; falta só saber os dois tipos de relíquia de cada uma das 3 estações (foto das estações). Senhor das Centenas: tabuleiro (trilhas do Tesouro) |
| Expansão Origens | 3 Malandros feitos; Diáspora, Conselho, Patifes, pântano, desfiladeiro e 3 marcos não | Os 3 tabuleiros e o mapa pântano/desfiladeiro |
| Pacote do Malandro | Feito | |
| Pacote de Marcos | 5 de 6 | Cidade Perdida (vale os três naipes): sem falta de fonte, só não foi feita |
| Baralho de Exilados e Partisans | Não | Textos estão na biblioteca; faltam os custos (nas imagens) e **quantas cópias de cada**: fotografar as 54 cartas |
| Baralho de Escudeiros e Discípulos | Não | Igual: fotografar as 54 cartas |
| Capangas (Ribeirinhos, Submundo, Saqueadores, Homeland x2) | Não | Textos na biblioteca; dá para fazer, é um sistema novo |
| Autômata e Autômata 2 | Não | A Lei dos robôs é oficial; faltam os tabuleiros dos robôs |
| Marcadores de resina e de sapo, playmats (3), sleeves, sacos GeekUp, Upgrade Kit | Nada a implementar | Só componentes físicos |
| The Outsiders | Não | Expansão de fã, sem fonte oficial |

Têm fonte e só não foram implementados: Cidade Perdida, partida com dois Malandros, preparo avançado, capangas. Antes de pedir foto de tabuleiro, vale procurar o número nas páginas em tamanho real e nas fotos de componentes dos media kits (só vi miniaturas).

Também fora: preparo avançado (Lei A, texto completo, dá para fazer), partida com dois Malandros (Lei 9.7, idem).

A Ludopedia mostrou uma verificação contra robôs no navegador sem janela; na janela visível abriu direto.

## Registro (arquivos compartilhados: já colados por outra sessão; faltam só as opções de mapa e marcos em `Ficha.tsx`)

`games/index.ts`
```ts
import { meta as rootMeta } from './root/meta';
import { RootGame } from './root/game';
// na lista:
  { meta: rootMeta, game: RootGame },
```

`games/metas.ts`
```ts
import { meta as rootMeta } from './root/meta';
// na lista:
  { meta: rootMeta },
```

`games/ajuda.ts`
```ts
import { ajudaRoot } from './root/ajuda';
// em `ajuda`:
  root: ajudaRoot,
```

`src/games/clientes.ts` (em `partes`)
```ts
  'root': () => import('./root/Cliente').then((m) => m.RootClient),
```

`src/games/chat.tsx` (senão o aviso de "sua vez" toca para todos, pois no Root todos ficam ativos)
```tsx
import { vezNoRoot } from '../../games/root/vez';
// na linha do <SuaVez>, trocar `vezNaCabine(jogo, props.G, eu) ??` por:
(jogo === 'root' ? vezNoRoot(props.G, eu) : null) ?? vezNaCabine(jogo, props.G, eu) ??
```

`src/ComoJogar.tsx` (em `DEMOS`)
```tsx
  'root': lazy(() => import('./games/root/ExplicaRoot').then((m) => ({ default: m.RootAnimado }))),
```

`src/inicio/dados.ts`
```ts
import capaRoot from '../../assets/root/capa.webp';
// em CAPAS:
  root: capaRoot,
// em SOBRE:
  root: ['tabuleiro', 'Guerra na floresta: cada facção com regras próprias disputa 30 pontos.'],
```

`src/inicio/Ficha.tsx` (em `OPC_BARALHO`; é a escolha de facções da sala)
```ts
  root: [{ k: 'mesa', nome: 'Facções (os lugares são sorteados)', padrao: 'padrao', sel: [
    ['padrao', 'Base: Marquesa, Águias, + Aliança (3), + Malandro (4)'],
    ['marquesa,aguias,malandro', '3: Marquesa, Águias, Malandro'],
    ['marquesa,alianca,malandro', '3: Marquesa, Aliança, Malandro'],
    ['marquesa,aguias,corvos', '3: Marquesa, Águias, Corvos'],
    ['marquesa,aguias,alianca,corvos', '4: Marquesa, Águias, Aliança, Corvos'],
    ['marquesa,aguias,malandro,corvos', '4: Marquesa, Águias, Malandro, Corvos'],
  ] }],
```

E, na mesma lista `root` do `OPC_BARALHO`, a escolha de mapa (falta colar):
```ts
  , { k: 'marcos', nome: 'Marcos (sorteados)', padrao: 'nenhum', sel: [['nenhum', 'Nenhum'], ['um', 'Um'], ['dois', 'Dois']] }
  , { k: 'mapa', nome: 'Mapa', padrao: 'outono', sel: [['outono', 'Outono'], ['inverno', 'Inverno'], ['lago', 'Lago'], ['montanha', 'Montanha']] }
```

`src/inicio/busca.ts`
```ts
  root: 'root floresta marquesa aguias alianca malandro corvos guerra animais tabuleiro',
```

`src/inicio/recentes.ts`: acrescentar `'root'` em `NOVOS`.

`src/inicio/ritmo.tsx` (em `RITMO`)
```ts
  root: [60, false],
```

`CLAUDE.md` (lista de jogos): `Root (2-4, docs/root.md)`.

A capa (`assets/root/capa.webp`) precisa existir antes de colar o trecho de `dados.ts`.

Depois: `npx tsc --noEmit`, `npm run build` e reiniciar `npm run server`.
