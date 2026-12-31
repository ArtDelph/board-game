# Brasa & Ofício (id `flamecraft`)

Jogo no modelo de Flamecraft (1 a 5 jogadores), com nome, arte, personagens e textos próprios. Não tem relação com `flamecraftduals`.

## Fontes (manuais oficiais da Cardboard Alchemy)
- Base: https://cardboardalchemy.com/wp-content/uploads/FC_EN_Rulebook_sm.pdf
- Dragons & Dragons: https://cardboardalchemy.com/downloads/Flamecraft_DragonsDragons_Rulebook.pdf

## O que é fiel e o que é nosso
**Do manual:** turno (visitar, colher ou encantar), pedágio, ordem das etapas, 6 poderes dos dragões, lojas lotadas, limites, fim e desempate, sol e lua, 7 companheiros base (texto completo na pág. 17), solo, quantidades de dragões por número de jogadores, Parque das Artes (Parks and Crafts), Casa das Duplas (Double Dragons), mecânica das Escamas Anciãs (Elder Enchanted) e regra de troca da expansão.

**Desenhado por nós (os manuais não listam as cartas):** ícones e prêmios dos espaços das lojas, custos e prêmios dos 36 encantamentos (mantendo 3 por ofício em cada baralho), metas e valores dos 36 visitantes, prêmios do Beco, custos das Escamas (só Carne + Poção da "Deep Scale" está no manual). Habilidades de loja e de carta foram reconstruídas a partir das notas de esclarecimento; onde o esclarecimento não dizia o custo ou o número, o valor é nosso.

## Ficou de fora
- **Dragons of the Past e promos:** não há manual oficial publicado.
- **Lojas sem habilidade descrita o bastante:** Draconic Tonic, Draggin' Tail Roost, Dragon Hoard Bank, Full Plate Buffet, Funky Brewsters, Gnome Depot, Guilty Treasures, Maw & Paw's, Oh My Gourd!, Pizza Coven, Saving Throw, Sew Cute, Spellfire Springs, The Savage Beat, Touch o' Glass.
- **Hidras sem texto:** Bonesaw, Calzone, Chowder, Donut, Dutch, Matcha, Pearl, Pipette, Razorclaw, Shimmerleaf, Trellis, Waffle. Por isso não há os 5 times: o módulo usa 2 cópias de cada uma das três confirmadas (Venus, Tank, Rosemary), 6 como no manual.
- **Companheiros novos:** Judy, Lauren, Rozie e Han (solo). Entraram Chris, Luke e Nicole.
- **Escamas:** os efeitos Bark/Cold, Shock/Astral e Star/Thunder. Há 18 cartas com os três efeitos confirmados (6 de cada).
- **Conquistas do solo** (base e expansão): precisam guardar progresso entre partidas.

## Adaptações digitais e leituras nossas
- A escolha do visitante inicial, o bem do 4º/5º e a reserva do Bento são feitos no primeiro turno de cada um.
- Companheiros e módulos desligam no solo (Duplas e companheiros), como manda o manual. A cor do solo é sorteada.
- Vizinhas (Nina) são as lojas ao lado na mesma rua.
- Se a Poção trocar por outra Poção ou Encanação, acender a nova é opcional (evita vai e volta sem fim).
- A regra "não trocar dentro da mesma loja" vale quando algum módulo da expansão está ligado.
- O Talismã devolve sozinho, no fim, o que renderia menos de 3.
- Excesso de bens (7) é descartado automaticamente; o de dragões, o jogador escolhe.
- Ofícios da Alecrim (Rosemary) são nossos.

## Código
`games/flamecraft/` (dados, regras, testes, `candidatos.ts` para partidas simuladas), `src/games/flamecraft/` (tela), `assets/flamecraft/` (arte; `ARTE.md` é o pedido feito ao Codex).

Testes: `npx vitest run games/flamecraft/ src/games/flamecraft/`.

## Registro
Trechos a inserir nos arquivos compartilhados. Depois, reiniciar `npm run server`. O `Lobby.tsx` não precisa de mudança. O duelo já exporta um `FcGame`, por isso o apelido.

`games/index.ts`
```ts
import { meta as flamecraftMeta } from './flamecraft/meta';
import { FcGame as FlamecraftGame } from './flamecraft/game';
// na lista:
  { meta: flamecraftMeta, game: FlamecraftGame },
```

`games/metas.ts`
```ts
import { meta as flamecraftMeta } from './flamecraft/meta';
// na lista:
  { meta: flamecraftMeta },
```

`games/ajuda.ts`
```ts
import { ajudaFlamecraft } from './flamecraft/ajuda';
// no objeto:
  'flamecraft': ajudaFlamecraft,
```

`src/games/clientes.ts`
```ts
  'flamecraft': () => import('./flamecraft/Cliente').then((x) => x.FlamecraftClient),
```

`src/ComoJogar.tsx`
```ts
  'flamecraft': lazy(() => import('./games/flamecraft/Explica').then((x) => ({ default: x.FlamecraftAnimado }))),
```

`src/inicio/dados.ts`
```ts
import capa_flamecraft from '../../assets/flamecraft/capa.webp';
// em CAPAS:
  'flamecraft': capa_flamecraft,
// em SOBRE:
  'flamecraft': ["tabuleiro", "Dragõezinhos artesãos: visite lojas, junte bens, lance encantamentos e ganhe fama na vila."],
```

`src/inicio/Ficha.tsx` (em `OPC_BARALHO`)
```ts
  'flamecraft': [
    { k: 'baralho', nome: 'Encantamentos', padrao: 'roxo', sel: [['roxo', 'Roxos (primeira partida)'], ['dourado', 'Dourados']] },
    { k: 'companheiros', nome: 'Companheiros (2+)', padrao: 'nao', sel: [['nao', 'Sem'], ['base', 'Do jogo base'], ['dd', 'Base + expansão']] },
    { k: 'parques', nome: 'Parque das Artes', padrao: false },
    { k: 'duplas', nome: 'Casa das Duplas (2+)', padrao: false },
    { k: 'ancioes', nome: 'Escamas Anciãs', padrao: false },
    { k: 'hidras', nome: 'Dragões híbridos', padrao: false },
    { k: 'extra', nome: 'Partida mais longa (+1 conjunto de dragões, 2+)', padrao: false },
  ],
```

`src/inicio/ritmo.tsx` (em `RITMO`)
```ts
  'flamecraft': [60, false],
```

`src/inicio/busca.ts` (em `TERMOS`)
```ts
  'flamecraft': "brasa e oficio flamecraft dragao dragoes artesaos lojas vila encantamentos solo",
```

`src/inicio/recentes.ts`: acrescentar `'flamecraft'` no começo de `NOVOS`.
