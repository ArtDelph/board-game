# Root

Motor e tela prontos; **falta só registrar** (ver "Registro" no fim). Nunca foi aberto num navegador.

## Feito
- Motor (`games/root/`): mapa de outono, preparo, batalha em passos, fabricação, favores, domínio, melhorias, Marquesa, Águias, Aliança, Malandro e Conspiração dos Corvos.
- Malandro: Ladrão, Funileiro, Andarilho (base), Árbitro, Patife, Vagante (cartas fornecidas), Aventureiro, Gavião e Ronin (texto da Lei, sem imagem).
- Tela (`src/games/root/`): mapa em SVG, painéis das facções, ações e decisões, cartas com a imagem original (tocar mostra a função; emboscada mostra o naipe).
- "Como jogar": `games/root/ajuda.ts` + `src/games/root/ExplicaRoot.tsx`.
- Testes: `games/root/*.test.ts` (regras e partidas aleatórias, 7 mesas) e `src/games/root/Board.test.tsx` (a tela desenha em cada fase e decisão; não testa cliques nem layout).
- Arte (`assets/root/`, gerada pelo Codex; pedido em `PEDIDO-ARTE.md`). Sem o arquivo, a tela usa um desenho simples.

Partida aleatória é lenta: rodar uma mesa por processo, em paralelo (`vitest run games/root/partida -t "marquesa\+aguias: "`).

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

## Ficou de fora
- **Mapa de inverno**: a Lei só traz a regra do rio; não achei caminhos, vagas e ruínas em texto. Para fazer: foto do tabuleiro de inverno.
- Mapas de lago e montanha.
- Facções: Companhia Ribeirinha, Culto dos Lagartos (Ribeirinhos); Ducado Subterrâneo (Submundo); Senhor das Centenas, Guardiões de Ferro (Saqueadores); as do Homeland. Precisam das trilhas/cartas dos tabuleiros.
- Baralho Exilados e Partidários; mercenários (hirelings), marcos, preparo avançado; robôs (Clockwork).
- Malandros do Homeland (Trapaceiro, Gladiador, Carcereiro) e partida com dois Malandros.

## Registro (arquivos compartilhados: ainda não editados)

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
