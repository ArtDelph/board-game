# Revoada (id `wingspan`)

Jogo original no modelo de motor de aves: nome, aves (espécies reais, atributos inventados), bônus, poderes escritos, tabuleiro e arte são do projeto. Só a mecânica segue o manual; nenhum texto ou arte oficial entra no repositório.

## Fontes (só para conferir regra; PDFs fora do repositório)
Manuais da Stonemaier: base + Apêndice (cs.uwaterloo.ca), European r4 e Oceania r9 (desktopgames.com.ua), Automa do Oceania (tabletopia), Asia (kubix.com.ua), Automa do Asia (desktopgames.com.ua; traz o Automa do base) e Americas r12 (pasta oficial no Dropbox, ligada da página do produto). Valores dos tabuleiros pessoais lidos nas figuras dos manuais base (p. 4) e Oceania (p. 1).

## Pronto
- Base, 1-5: 4 rodadas (8/7/6/5), 4 ações, comedouro, bandeja, poderes ativados / ao entrar / entre turnos, metas, bônus, desempate por alimento. 110 aves brasileiras.
- Solo com Rival automático (regras do Automa), 3 dificuldades.
- `europa`: 50 aves, fim de rodada, roubo, renovação do comedouro, bandos, pagar com cartas, entrar por cima, vaga dupla, conta em dobro, 10 metas, 5 bônus.
- `oceania` (parcial): tabuleiro novo, néctar e dados novos, fim de jogo, aves que não voam, metas "sem meta" e "aves postas", 30 aves.
- `asia`: 18 aves e 2 poderes. `duet` (só com 2): mapa 6x6, fichas, casas com prêmio, reserva para renovar, metas 2/3/4/5 com empate amigável, maior bloco ligado.
- `americas` (só 2-5): jardim de 5, 40 beija-flores em 5 grupos, atrair/devolver, trilha (-3 a 10), néctar que se perde no fim da rodada, 16 aves, 6 metas.

## Próprio ou não confirmado
- Atributos das aves (inclusive o **bico**), faixas dos bônus e todos os textos são próprios. Bico: segue a ilustração (`games/wingspan/bico.ts`); as de número par são espelhadas na tela para equilibrar os lados; 8 de frente não servem em casa de bico.
- Metas do base: as 16 categorias do apêndice; o par frente/verso das fichas não foi confirmado, então sorteamos 4. Idem para os pares das 12 metas da dupla.
- Rival: baralho de 10 cartas (o oficial tem 11, só vistas em miniatura) e valores-base das metas próprios; bônus exclusivos viraram um só; não entra em "quem tem menos aves". No Oceania, os cubos do ajuste de néctar vêm das nossas cartas (seções 1-3 = floresta, campo, alagado).
- Americas: distribuição dos benefícios nas cartas de beija-flor é própria (não confirmada).

## Fora (e por quê)
- **Oceania**: metas de alimento no custo (pares das fichas), poderes numa fileira e bico virado (o atributo agora existe; falta só criar as metas); bônus do pacote; variante Automa's Hoard.
- **Asia**: modo Flock (6-7 jogadores, fora de 1-5), bônus do pacote.
- **Americas**: solo (Automa próprio do pacote não implementado), a maioria das 111 aves e os bônus do pacote.
- Duet e Americas no solo; outros produtos (Wyrmspan, Pocket etc.).
- Sem teste em navegador (sem dev server nem screenshot): layout conferido só por código.

## Conferência de 31/12/2026 (fontes oficiais)
| Item | Resultado | Fonte |
|---|---|---|
| 6 faces dos dados do Oceania (peixe, rato, larva, larva/semente, semente/néctar, fruta/néctar) | confirmado; néctar ligado | [fotos da editora](https://stonemaiergames.com/games/wingspan/wingspan-oceania-expansion/) |
| Fluxo do néctar (começa com 1, curinga, perde no fim da rodada, gasto pontua 5/2, fora da troca 2:1) | implementado | [manual Oceania r9, p. 1-3](https://www.dropbox.com/sh/f2tekc23yvb27w3/AAD5_JSbWVuEujhwS5anbWCIa?dl=0) |
| Néctar só com Americas não se perde no fim da rodada | corrigido | manual Americas r12, p. 7 (mesma pasta) |
| Rival no Oceania (3/4/5 gastos; ajuste 2x por rodada; dados com néctar) | implementado | Automa Oceania r2, p. 2 |
| Rival não ganha nada dos poderes; desempata com 2 alimentos | corrigido (saiu a "reserva") | Automa base r5, p. 4 |
| Rival: cartas e valores-base das metas | não confirmado | só miniaturas no manual |
| Mapa da dupla (36 casas, regiões, 9 prêmios, casas de bico) | corrigido (era próprio) | manual Asia r9, p. 10 |
| Vizinhança no mapa: pelas linhas (até 6), não só 4 lados | corrigido | manual Asia r9, p. 10 e texto do fim de jogo |
| Metas da dupla: 12, com "menos fichas em prêmio" | corrigido (eram 5) | apêndice Asia r7, p. 1 |
| Marcas de ação extra na trilha de beija-flores | corrigido | manual Americas r12, p. 5 |
| Pares das fichas de meta; benefícios das cartas de beija-flor | não confirmado | - |
| Apêndices Oceania/Americas sobre cartas específicas | não se aplica (aves e cartas próprias) | - |

Arquivo compartilhado a ajustar (não editado): em `src/inicio/Ficha.tsx`, trocar o nome da opção por `'Pacote Oceania (tabuleiro, néctar e fim de jogo)'`.

## Arte
`assets/wingspan/<id>.webp` (`b` base, `e` Europa, `o` Oceania, `a` Asia, `m` Americas) e `capa.webp`, geradas pelo Codex via Orca. Pedido: capa e base (`b1`…`b110`). Sem arquivo, a carta usa a silhueta SVG.

## Testes
`npx vitest run games/wingspan src/games/wingspan` (54 testes, com centenas de partidas aleatórias por combinação) e `npx tsc --noEmit`.

## Registro
Arquivos compartilhados **não** foram editados. Inserir:

`games/index.ts`
```ts
import { meta as wingspanMeta } from './wingspan/meta';
import { WingspanGame } from './wingspan/game';
// na lista:
  { meta: wingspanMeta, game: WingspanGame },
```

`games/metas.ts`
```ts
import { meta as wingspanMeta } from './wingspan/meta';
// na lista:
  { meta: wingspanMeta },
```

`games/ajuda.ts`
```ts
import { ajudaWingspan } from './wingspan/ajuda';
// no objeto:
  wingspan: ajudaWingspan,
```

`src/games/clientes.ts`
```ts
  'wingspan': () => import('./wingspan/Cliente').then((m) => m.WingspanClient),
```

`src/ComoJogar.tsx` (em `DEMOS`)
```ts
  'wingspan': lazy(() => import('./games/wingspan/Explica').then((m) => ({ default: m.WingspanAnimado }))),
```

`src/Lobby.tsx`: nada a inserir.

`src/inicio/dados.ts`
```ts
import capaWingspan from '../../assets/wingspan/capa.webp';
// em CAPAS:
  wingspan: capaWingspan,
// em SOBRE:
  wingspan: ['tabuleiro', 'Revoada: atraia aves para floresta, campo e alagado e monte combinações.'],
```

`src/inicio/busca.ts`
```ts
  wingspan: 'revoada wingspan aves passaros ninho ovos floresta campo alagado solo cartas motor',
```

`src/inicio/ritmo.tsx` (em `RITMO`): `wingspan: [60, false],` · `src/inicio/recentes.ts` (em `NOVOS`): `'wingspan',`

`src/inicio/Ficha.tsx` (em `OPC_BARALHO`)
```ts
  wingspan: [
    { k: 'europa', nome: 'Pacote Europa', padrao: false },
    { k: 'oceania', nome: 'Pacote Oceania (tabuleiro e fim de jogo, sem néctar)', padrao: false },
    { k: 'asia', nome: 'Pacote Ásia (cartas)', padrao: false },
    { k: 'americas', nome: 'Pacote Américas (beija-flores, 2+)', padrao: false },
    { k: 'duet', nome: 'Modo em dupla (só 2 jogadores)', padrao: false },
    { k: 'metaAzul', nome: 'Metas: 1 ponto por item (sem disputa)', padrao: false },
    { k: 'dificuldade', nome: 'Rival no solo', padrao: '1', sel: [['0', 'Fácil'], ['1', 'Normal'], ['2', 'Difícil']] },
  ],
```

Depois: `npx tsc --noEmit -p .`, `npm run build` e reiniciar `npm run server`.
