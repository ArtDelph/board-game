# Fio a Fio (id `bombbusters`)

Jogo próprio de dedução cooperativa (2 a 5), inspirado na ideia do Bomb Busters: fios numerados em ordem, cortados em equipe.
**Não é uma cópia.** Nome, tema (bichos eletricistas num parque), arte, personagens, equipamentos, textos e as 30 missões são nossos.

## O que ficou de fora do jogo da editora
- As missões do livreto/cartas (o original tem 66; a 66 usa uma peça própria) **não foram transcritas**. Nenhuma delas está aqui.
- Expansão oficial: *The Pro Kit* (Cocktail Games / Pegasus), anunciada para novembro/2026 com 11 missões novas e dois fios especiais, segundo a busca em lojas e na página da editora (conteúdo não conferido). Também não incluída.
- Referência oficial para jogar o original: https://pegasus.de/en/anleitungen

## Regras da nossa versão
- Fios de 1 a N (N por missão), 4 de cada. **Enrolados** (∿) combinam entre si; **desencapados** (⚡) derrubam a turma.
- 2 jogadores: 2 suportes cada. 3 a 5: 1 cada. Ordem crescente dentro do suporte.
- Turno: corte em dupla, corte sozinho (todos os restantes do número são seus) ou isolar (só restam desencapados).
- Erro: +1 curto e dica no fio apontado. Limite = maior entre 3 e o número de jogadores, + folga da missão.
- Equipamentos: tantos quanto jogadores; liberam com 2 fios do número cortados. 8 tipos (`games/bombbusters/equipamentos.ts`).
- Turma: habilidade 1x por missão, fixa pelo assento.
- Missões (`games/bombbusters/missoes.ts`): Bilheteria 1–6, Carrossel 7–12, Trem-fantasma 13–18, Montanha-russa 19–24, Roda-gigante 25–30.
- A missão é escolhida na criação da sala (`setupData.missao`). Não há progresso salvo.

## A conferir
- Dificuldade das 30 missões: testadas só por partidas automáticas, que espiam os fios escondidos: provam que terminam sem travar, não dizem nada sobre a dificuldade.
- Layout não visto em navegador.
- Arte: 14 WEBP gerados pelo Codex via Orca em `assets/bombbusters/`, não conferidos visualmente.

## Registro

### games/index.ts
```ts
import { meta as bombbustersMeta } from './bombbusters/meta';
import { FioGame } from './bombbusters/game';
// na lista `games`:
  { meta: bombbustersMeta, game: FioGame },
```

### games/metas.ts (mesma posição da lista do index.ts: o teste compara a ordem)
```ts
import { meta as bombbustersMeta } from './bombbusters/meta';
// na lista `catalogo`:
  { meta: bombbustersMeta },
```

### src/games/clientes.ts
```ts
  'bombbusters': () => import('./bombbusters/Cliente').then((m) => m.BombbustersClient),
```

### games/ajuda.ts
```ts
import { ajudaBombbusters } from './bombbusters/ajuda';
// no objeto `ajuda`:
  bombbusters: ajudaBombbusters,
```

### src/ComoJogar.tsx (objeto `DEMOS`)
```ts
  'bombbusters': lazy(() => import('./games/bombbusters/Explica').then((m) => ({ default: m.BombbustersAnimado }))),
```

### src/Lobby.tsx
Nada: as capas e opções vêm de `src/inicio/`.

### src/inicio/dados.ts
```ts
import capaBombbusters from '../../assets/bombbusters/capa.webp';
// em CAPAS:
  bombbusters: capaBombbusters,
// em SOBRE:
  bombbusters: ['tabuleiro', 'Cooperativo de 2 a 5: a turma corta os fios do parque deduzindo o que cada um tem.'],
```

### src/inicio/Ficha.tsx
```ts
import { MISSOES } from '../../games/bombbusters/missoes';
// em OPC_BARALHO:
  bombbusters: [{ k: 'missao', nome: 'Missão', padrao: '1', sel: MISSOES.map((m) => [String(m.id), `${m.id}. ${m.area}: ${m.nome}`] as [string, string]) }],
```

### src/inicio/busca.ts
```ts
  bombbusters: 'fio a fio bomb busters bomba fios cortar deducao cooperativo parque eletricista',
```

### src/inicio/recentes.ts
Acrescentar `'bombbusters'` no começo de `NOVOS`.

### src/inicio/ritmo.tsx (em `RITMO`)
```ts
  bombbusters: [30, false],
```

### server/storage.ts (recomendado)
O botão Desfazer deixaria apagar um corte errado depois de ver a resposta. Em `desfazer`, antes do `pilha.pop()`:
```ts
    if ((atual.G as any)?.reguas) return { erro: 'Neste jogo não dá para desfazer: a jogada revela fios.' };
```

Depois de inserir: `npm test`, `npm run build` e reiniciar `npm run server`.
