# Fio a Fio (id `bombbusters`)

Dedução cooperativa (2 a 5) baseada no Bomb Busters: fios numerados em ordem, cortados em equipe.
Tema (bichos eletricistas num parque), arte, personagens e textos são nossos.

## Duas campanhas
A sala lista as 30 missões próprias (ids 1–30) e, depois, **39 missões "Oficial"** (ids 101+n). Nomes, textos e arte são nossos; nada do livreto foi transcrito.

## Campanha oficial
Código em `games/bombbusters/oficial/` (`dados.ts` missões e cartas, `motor.ts` regras) e tela em `src/games/bombbusters/Oficial.tsx`. As 30 próprias não mudaram.

Base (livreto oficial): com 2 pessoas, 2 suportes cada; com 3, o capitão tem 2; o medidor explode no n-ésimo erro (n = pessoas, até 5); todos têm o detector duplo; 12 equipamentos numerados + o Fundo falso (13, da missão 9 em diante); desencapados ordenam em x,5 e enrolados em x,1.

### Entraram
1–18, 20–29 e 31–41.
- **25** depende da honra: o jogo não ouve ninguém; há um botão "Falei um número!".
- **10** tem relógio do servidor (12 min com 2, 15 com mais) e vez livre pelo botão "Corto!". O relógio **continua correndo com a sala pausada**.
- **34** exige 3 ou mais; com 2 a partida encerra ao começar, com o aviso.

### Faltam
| Missões | Motivo | O que é preciso |
|---|---|---|
| 19, 30, 42 | A regra vive na faixa de áudio da editora, que não podemos usar. | Decidir se vale uma versão com relógio e avisos nossos (seria regra nossa). |
| 43–66 | Não achei texto confiável das regras especiais (só a preparação e trechos do FAQ para 44, 46, 49, 54, 56, 63, 64, 66). | Foto nítida da **frente e do verso de cada carta de missão 43 a 66**, e das peças/cartas que só elas usam (Nano, oxigênio, desafios, restrições, peça da 66). |
| 11 do The Pro Kit | Sem regras publicadas que desse para conferir. | Foto do **livreto do Pro Kit** e da frente e verso das 11 cartas. |

### De onde vieram as regras
- **Oficiais:** [livreto em inglês](https://www.cocktailgames.com/wp-content/uploads/2023/10/BombBusters_rules_EN.pdf) e [FAQ de 11/07/2025](https://cdn.pegasus.de/public/media/28/6f/b3/1767819082/Bomb%20Busters%20FAQ%202025-0711.pdf).
- **Cartas de missão:** não vimos as cartas. As regras vêm de transcrições e implementações de fãs, cruzadas quando havia mais de uma: [linda-pei/boba-game-server](https://github.com/linda-pei/boba-game-server) (9–42), [kuwizard/bga-bombbusters](https://github.com/kuwizard/bga-bombbusters) (parte de 1–29), [FireSquid6/bomb-busters](https://github.com/FireSquid6/bomb-busters) (1–19) e a tabela de preparação do [script de Tabletop Simulator](https://github.com/Brawlboxgaming/Bomb-Busters-Scripted). Da 31 à 41 há praticamente uma fonte só para as regras especiais (mais o FAQ): são as de **menor confiança**.

### Divergências e escolhas a conferir nas cartas
- Missão 3: equipamentos fora são #11 e #12 (duas fontes); uma terceira diz #2 e #12.
- Missão 40: a transcrição está ilegível no trecho das fichas; segui a 24 (×1/×2/×3).
- Missão 18: o radar roda sozinho a cada vez, sem carta de radar na bancada.
- Missão 28: a carta tira o capitão do radar e da troca; segui a carta.
- Missão 39: descarta-se só a carta do topo do monte a cada rodada.
- Missão 41: apontar um desencapado como armadilha explode (decisão de uma implementação de fã).
- Restrições A–F deixam os enrolados livres (não aparece nas missões que entraram).
- Missões 26 e 36: quem não puder agir é pulado sem custo. Se ninguém puder, a 26 desvira todos os números e a 36 encerra em derrota; para esses dois casos não achei regra.
- Missão 38: quem tem o fio virado pode passar (medidor anda) em vez de ser obrigado a revelar às cegas.
- Escolhas automáticas: o fio que recebe ficha sorteada, de presente ou de leilão é sorteado entre os iguais; nos rádios, o fio recebido vai para o suporte de onde saiu o outro.

### Testes
`npx vitest run games/bombbusters` (10 arquivos em paralelo, cerca de 1,5 min): um teste por mecânica em `oficial/regras.test.ts` e partidas automáticas das 39 missões em 2–5 pessoas (`partidas1–8`), conferindo que terminam, podem ser vencidas e não vazam informação. O jogador automático **espia os fios**: nada dizem sobre a dificuldade.

### Arquivos compartilhados
Nenhum precisa mudar: a lista de `src/inicio/Ficha.tsx` lê `MISSOES`, que já traz as oficiais como "101. Oficial 1: …". Opcional, para mostrar "Oficial 1" sem o 101, trocar a linha do `bombbusters` em `OPC_BARALHO` por:
```ts
  bombbusters: [{ k: 'missao', nome: 'Missão', padrao: '1', sel: MISSOES.map((m) => [String(m.id), m.id > 100 ? `${m.area}: ${m.nome}` : `${m.id}. ${m.area}: ${m.nome}`] as [string, string]) }],
```
Na campanha oficial a vez fica em `G.of.vez` (`ctx.currentPlayer` não muda, porque há jogadas fora da vez).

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
- Campanha oficial: não vista em navegador; a explicação animada (`Explica.tsx`) mostra só a campanha própria.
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
