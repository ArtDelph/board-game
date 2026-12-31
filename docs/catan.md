# Sesmaria (id `catan`)

Jogo próprio (nome, arte e textos) com a mecânica fiel. Fontes: manuais oficiais em catan.com,
edição 2025 (CN3081 a CN3090); o almanaque 2020 só completa casos-limite.

## Nomes
| Manual | Sesmaria |
|---|---|
| brick / lumber / wool / grain / ore | barro / madeira / lã / trigo / ferro |
| robber / knight | onça / vaqueiro |
| Road Building / Invention / Monopoly / VP | Estradas Novas / Fartura / Atravessador / Marco |
| Longest Route / Largest Army | Maior Caminho / Maior Comitiva |
| settlement / city / harbor | vila / cidade / porto |

## Base (conferido)
- Custos: estrada barro+madeira; vila barro+madeira+lã+trigo; cidade 3 ferro+2 trigo; carta ferro+lã+trigo.
- 19 hexes (4 mata, 4 pasto, 4 roça, 3 barreiro, 3 serra, 1 sertão), 18 fichas, 9 portos (4 3:1 + 5 2:1),
  19 cartas de cada recurso, 25 cartas (14 vaqueiros, 2+2+2, 5 marcos), 15 estradas, 5 vilas, 4 cidades.
- Preparação aleatória: fichas em ordem aleatória sem 6/8 vizinhos (almanaque). Rodada 2 em ordem inversa,
  recursos da 2ª vila.
- Falta de recurso na reserva: ninguém recebe aquele tipo, salvo se só um jogador o receberia.
- 7: quem tem mais de 7 descarta metade (arredonda p/ baixo); onça tem de mudar de hex.
- 1 carta de desenvolvimento por turno, nunca a comprada no turno; pode antes dos dados.
- Maior caminho: 5+, vila alheia corta; dono mantém no empate; se perde e há empate, ninguém fica.
- Vitória: 10 pontos, só na própria vez.
- Troca: nada de doação nem de mesmo recurso por mesmo recurso.

## Extensão 5-6 (conferido)
Automática com 5 ou 6 jogadores: 30 hexes (2 sertões), 28 fichas, 11 portos, 24 cartas por recurso, 34 cartas de
desenvolvimento, "jogadores em par" (o 3º à esquerda age sem trocar com jogadores). A divisão das 28 fichas
(2 e 12 duas vezes; 3 a 11 três vezes) vem das figuras, não do texto.

## Navegadores (opção `expansao: 'mar'`, 3-6)
Regras: navio lã+madeira (15), mover 1 navio aberto por vez (nunca o recém-feito), pirata no 7/Vaqueiro
(bloqueia os navios do hex e rouba de quem tem navio ali), garimpo à escolha, rota mista só via construção,
Estradas Novas vale estrada e/ou navio. Mapas próprios (`cenario`): `ilhas` (14 pts, +2 por ilha nova),
`arquipelago` (13, +2), `neblina` (12, descoberta rende 1 recurso). Com 5-6, tabuleiro de raio 5 e jogo em par.
**De fora:** mapas oficiais; cenários especiais The Forgotten Tribe, Cloth for Catan, The Pirate Islands e
The Wonders of Catan; variante New World.

## Cidades e Cavaleiros (opção `expansao: 'cidades'`, 3-6)
13 pontos; 2ª construção inicial é cidade; mercadorias (12, ou 18 com 5-6); sem cartas de desenvolvimento nem
Maior Comitiva; dado de evento; bárbaros; muralhas (máx. 3, +2 no limite); 3 trilhas com metrópoles e
habilidades no nível 3; cavaleiros; 54 cartas de progresso; onça parada até o 1º ataque; defensor/imprensa/
constituição como pontos. Custos conferidos no manual 2020 (no de 2025 são figura).
**Só em figura:** a trilha dos bárbaros foi feita com 7 casas; o dado de evento com 3 navios e 1 de cada portão.
**De fora:** combinar com Navegadores.

## Mercadores e Bárbaros (opções da sala)

Fonte: manual oficial *Traders & Barbarians*.

**Variantes** (combinam com base, Navegadores e Cidades e Cavaleiros):
- `amigavel`, Onça amiga: não vai a terreno vizinho de quem tem só 2 pontos; sem lugar válido, volta ao sertão.
- `portosFortes`, Capitão dos Portos: 3 pontos em construções sobre portos (vila 1, cidade 2) valem 2 pontos; quem passar toma a peça. Meta +1.

**Cenários** (`expansao: 'mercadores'`, só 3-4 jogadores):
- `pesca` (Pescaria, 10): lagoa (2, 3, 11, 12) no miolo, 6 pesqueiros (4, 5, 6, 8, 9, 10), 11/10/8 fichas de 1/2/3 peixes e a botina; gasto 2/3/4/5/7 na fase de ação, sem troco; máximo 7 fichas (troca a menor de 1 ficha ao passar disso); a onça começa fora.
- `rios` (Os Rios, 10): 2 brejos sem ficha, o 2 divide o hex do 12, 7 locais de ponte, moedas, mais rico +1 e mais pobres -2.
- `caravanas` (12): olho-d'água no centro, 22 camelos em 3 caravanas, votação com lã e trigo (um lance por jogador, a começar pela vez).

Mapas próprios (o manual desenha os terrenos dos rios só na arte).

**De fora:**
- Rios: no manual as moedas podem entrar nas trocas entre jogadores; aqui só se compram e gastam com a reserva.
- Cartas de evento: a correspondência carta-número só está impressa nas cartas.
- Catan para Dois: pede 2 jogadores (a sala é de 3 a 6).
- *Barbarian Attack* e o cenário *Traders & Barbarians* (carroças): regras de bordas de castelo e caminhos internos grandes demais para esta versão.
- Cenários em 5-6 jogadores: a extensão 5-6 deste manual quase não detalha os mapas; com 5-6 a sala cai no jogo base.
- Combinar os cenários com Navegadores ou Cidades e Cavaleiros.

## Exploradores e Piratas (opção da sala, 3-4)

Fonte: *Explorers & Pirates* (livro de regras e guia de missões). Módulo separado: `games/catan/exploradores.ts`.

| Cenário (`cenario`) | Missões | Meta |
|---|---|---|
| `terra` (Terra à Vista) | nenhuma; sem pirata | 8 |
| `covis` | covis piratas | 12 |
| `peixe` | covis + peixe | 15 |
| `especiarias` | peixe + especiarias | 15 |
| `completo` | as três | 17 |

Custos: estrada barro+madeira; vila ou colono barro+madeira+lã+trigo; porto 2 trigo+2 ferro; navio madeira+lã; tripulante lã+ferro. Trilhas: covis e peixe 1,1,2,2,2,3,3; especiarias 1,1,2,2,3,3; líder +1 (empate: quem chegou antes).

**Escolhas nossas (não são do manual):**
- Mapa próprio (ilha de 14 hexes a oeste, um canal, duas regiões encobertas) e distribuição dos números da ilha.
- **Números das 6 fichas de covil: 3, 4, 6, 8, 9, 11.** Os manuais não os listam; conferir com uma caixa física.
- Dados de bônus contra o pirata nas aldeias: 5 e 4 (o manual diz que com as duas se expulsa com 4, 5 ou 6); qual região tem qual é escolha nossa.
- Âncoras do Conselho: qualquer ponta do hex do Conselho.
- Terra à Vista usa a mesma preparação livre dos outros cenários (o manual fixa as peças iniciais).

**De fora:** extensão 5-6 de Exploradores (com 5-6 a sala cai no jogo base), variante de 2 jogadores, combinação com outras expansões e com as variantes `amigavel`/`portosFortes`.

## Registro
Trechos para os arquivos compartilhados (nenhum foi editado por esta sessão).

`games/index.ts`
```ts
import { meta as catanMeta } from './catan/meta';
import { CatanGame } from './catan/game';
// na lista `games`:
  { meta: catanMeta, game: CatanGame },
```
`games/metas.ts`
```ts
import { meta as catanMeta } from './catan/meta';
  { meta: catanMeta },
```
`src/games/clientes.ts`
```ts
  'catan': () => import('./catan/Cliente').then((m) => m.CatanClient),
```
`games/ajuda.ts`
```ts
import { ajudaSesmaria } from './catan/ajuda';
  'catan': ajudaSesmaria,
```
`src/ComoJogar.tsx` (em `DEMOS`)
```ts
  'catan': lazy(() => import('./games/catan/Explica').then((x) => ({ default: x.SesmariaAnimado }))),
```
`src/inicio/dados.ts`
```ts
import capaCatan from '../../assets/catan/capa.webp';
// em CAPAS:
  catan: capaCatan,
// em SOBRE:
  catan: ['tabuleiro', 'Povoe a sesmaria: colha, troque e construa antes dos vizinhos.'],
```
`src/inicio/busca.ts`: `catan: 'sesmaria colonos ilha recursos troca estrada vila cidade dados hexagono',`
`src/inicio/recentes.ts`: acrescentar `'catan'` no início de `NOVOS`.
`src/inicio/ritmo.tsx`: `catan: [90, false],`

`src/inicio/Ficha.tsx` (em `OPC_BARALHO`; o `lerConfig` ignora cenário de outra expansão)
```ts
  catan: [
    { k: 'mapa', nome: 'Mapa', padrao: 'sorteado', sel: [['sorteado', 'Sorteado'], ['primeira', 'Primeira partida (fixo)']] },
    { k: 'expansao', nome: 'Expansão', padrao: 'base', sel: [['base', 'Só o jogo base'], ['mar', 'Navegadores'], ['cidades', 'Cidades e Cavaleiros'], ['mercadores', 'Mercadores e Bárbaros (3-4)'], ['exploradores', 'Exploradores e Piratas (3-4)']] },
    { k: 'cenario', nome: 'Cenário (Navegadores, Mercadores ou Exploradores)', padrao: 'ilhas', sel: [['ilhas', 'Navegadores: Ilhas'], ['arquipelago', 'Navegadores: Arquipélago'], ['neblina', 'Navegadores: Serração'], ['pesca', 'Mercadores: Pescaria'], ['rios', 'Mercadores: Os Rios'], ['caravanas', 'Mercadores: Caravanas'], ['terra', 'Exploradores: Terra à Vista'], ['covis', 'Exploradores: Covis'], ['peixe', 'Exploradores: Peixe'], ['especiarias', 'Exploradores: Especiarias'], ['completo', 'Exploradores: Completo']] },
    { k: 'amigavel', nome: 'Onça amiga', padrao: false },
    { k: 'portosFortes', nome: 'Capitão dos Portos (meta +1)', padrao: false }, // as variantes não valem em Exploradores
  ],
```
