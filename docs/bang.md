# Poeira e Chumbo (id `bang`)

Faroeste de papéis ocultos, mecânica fiel ao BANG! da dV Giochi. Nome, personagens, arte e textos próprios.

## Fontes oficiais (dV Giochi)
- Manual base 4ª ed. e FAQ: `dvgiochi.com/giochi/bang/download/`
- Dodge City (manual + FAQ), Gold Rush (manual + FAQ), Armed & Dangerous, The Great Train Robbery, Bullet, Dynamite Box
- "Expansion Pack" (Wild West Show, Valley of Shadows, High Noon, A Fistful of Cards)
- Naipe, valor, quantidade e texto de cada carta: base de cartas oficial `bang.dvgiochi.com/cardslist.php`

## Andamento
- [x] Base (4–7) + 8 e 3 jogadores (regras de Dodge City)
- [x] Dodge City (40 cartas, 15 personagens; efeitos conferidos nas faces oficiais das cartas)
- [x] High Noon (13 eventos)
- [x] A Fistful of Cards (15 eventos)
- [x] Wild West Show (9 das 10 cartas e 8 personagens)
- [x] Gold Rush (24 equipamentos, 8 personagens) e variante Pistoleiros Sombra
- [x] The Valley of Shadows (16 cartas, 8 personagens)
- [x] Armed & Dangerous (28 cartas, 8 personagens, cargas)
- [x] The Great Train Robbery (15 das 16 cartas, 16 vagões, 13 estações, 8 personagens)
- [x] Promos da Dynamite Box (Annie Versary, Claus "The Saint", Emiliano, Johnny Kisch, Uncle Will; Nova Identidade e Algemas entram com o High Noon)

## Simplificações e o que ficou de fora
- Barril (e Barnabé) "compram!" sozinhos quando alguém atira em você (o manual diz "pode"; recusar não traz vantagem).
- Sortudo (Lucky Duke) fica automaticamente com a melhor das duas cartas.
- Enxotada/Surrupio não podem mirar você mesmo (o manual não confirma).
- Descarte do eliminado vai em ordem fixa (o manual deixa o eliminado escolher).
- Rapa/Brawl: quando a escolha não é informada, sai uma carta ao acaso da mão.
- Abutre + Vera copiando Abutre: as cartas se dividem ao acaso, na ordem horária a partir do morto (o FAQ deixa escolher cartas da mesa).
- Eventos (High Noon/Fistful) não entram com 3 jogadores: o manual os prende ao Xerife.
- Tocaia: só cartas na mesa mudam a distância (Paulina e Rosa não contam), como diz a face da carta.
- Cacto Alucinante: a carta errada vai para o descarte (a face não diz o destino).
- Wild West Show: a carta "Gag" (quem falar perde 1 vida) ficou de fora: o site não tem como fiscalizar fala.
- Dona Fúria: você nomeia o tipo da carta; descarte de custo da carta obrigada é automático. Se a pessoa tem a carta mas não há jogada legal, a ordem é recusada.
- Máximo Baralho sorteia entre os personagens do jogo base que ninguém está usando (FAQ: só do base).
- Poderes "uma vez" do Firmino, Dama da Rosa e Dona Fúria: uma vez por turno.
- Gold Rush: o dono não paga para descartar o próprio equipamento (FAQ). Rum com Nico/Ferradura vira cartas a mais e conta até 4 naipes. Corrida do Ouro: cura, o turno acaba (com descarte do excesso) e começa outro.
- Pistoleiros Sombra não entra com 3 jogadores nem enquanto Cidade Fantasma/Campo-Santo estiverem valendo.
- Vale das Sombras, leitura literal das faces: Bandoleiros e Ventania atingem também quem jogou ("each player"); Pôquer só os outros ("all other players"). Fuga e Miguel Defesa valem contra Rajada de Leque (não é carta Tiro).
- Vale: Assombração conta como jogador em jogo para o fim da partida ("in play for all purposes"). Escopeta e Cabeça a Prêmio só em tiros (não em Índios/Duelo).
- Vale: Muralha não revida contra o Zé Rajada nem cartas pegas por Abutre; no Salvo! e no Pôquer o revide vem depois de as cartas irem para a mão. Fuga não vale contra a Metralhadora do Zé Rajada.
- Armados: a Bola de Feno repete sozinha só as sortes do próprio dono que deram errado (a regra deixa repetir a de qualquer um). A Abigail ignora automaticamente. A Bomba é conferida mesmo quando a Cadeia faz perder o turno.
- Armados: a cada carta azul e a cada descarte do fim do turno o jogo pergunta onde pôr a carga (pode recusar). Calibre Cinquenta vale só para o Tiro em que foi pago.
- Trem: a carta Cactus ficou de fora (a face só tem ícones e não achamos texto oficial).
- Trem: Por um Triz! só devolve a carta em tiros de alvo único (não em Metralhadora e outros de área; a face diz "compre a carta que você desviou").
- Trem: Vagão Reservado bloqueia cartas Tiro, Flora, Vagão-Leito e o Tiro da Bagagem; os demais tiros por poder continuam valendo. Reembolso não vale no Assalto ao Trem nem no Vagão do Circo (quem escolhe é o dono).
- Promos (texto do manual da Dynamite Box e faces): Ana Festeira vale também em Duelo e Emboscada. Klaus com Sede/Chegou o Trem muda o que ele fica, não o que dá. Volta-Volta só em tiros de alvo único. Algemas prendem cartas jogadas e respostas, não descartes de custo. O personagem reserva da Nova Cara sai dos não usados.
- Fora do escopo: BANG! The Duel e BANG! The Dice Game (são outros jogos) e brindes de evento sem texto oficial que tenhamos conferido.
- Arte pendente: Armados, Trem, promos e parte do lote 2 (o Codex atingiu o limite de uso; pedido em assets/bang/BRIEF.md). Sem arte, a carta aparece em papel com o nome.
- A tela nunca foi vista em navegador.

## Registro
Arquivos compartilhados que faltam editar (nenhum foi alterado por esta sessão). Depois: reiniciar `npm run server`.

`games/index.ts`
```ts
import { meta as bangMeta } from './bang/meta';
import { BangGame } from './bang/game';
// na lista de jogos:
  { meta: bangMeta, game: BangGame },
```

`games/metas.ts`
```ts
import { meta as bangMeta } from './bang/meta';
// na lista:
  { meta: bangMeta },
```

`games/ajuda.ts`
```ts
import { ajudaBang } from './bang/ajuda';
// no objeto ajuda:
  bang: ajudaBang,
```

`src/games/clientes.ts`
```ts
  'bang': () => import('./bang/Cliente').then((m) => m.BangClient),
```

`src/ComoJogar.tsx` (em `DEMOS`)
```tsx
  'bang': lazy(() => import('./games/bang/Explica').then((x) => ({ default: x.BangAnimado }))),
```

`src/inicio/dados.ts` (`CAPAS` é reexportado para `src/Lobby.tsx`; não precisa mexer no Lobby)
```ts
import capaBang from '../../assets/bang/capa.webp';
// em CAPAS:
  bang: capaBang,
// em SOBRE:
  bang: ['blefe', 'Faroeste com papéis secretos: descubra quem é quem antes do tiroteio.'],
```

`src/inicio/busca.ts`
```ts
  bang: 'faroeste xerife fora da lei renegado tiro papeis ocultos poeira chumbo',
```

`src/inicio/ritmo.tsx` (mesmo formato dos outros: [minutos, leve])
```ts
  bang: [40, false],
```

`src/inicio/Ficha.tsx`
```tsx
import { OpcoesBang } from '../games/bang/Opcoes';
import { EXPANSOES as EXP_BANG } from '../../games/bang/game';
// junto dos outros estados:
  const [bangExp, setBangExp] = useState<string[]>(() => varios<string>(ult.bangExp, EXP_BANG.map((e) => e.id)));
// no começo de setupData():
    if (id === 'bang') return bangExp.length ? { expansoes: bangExp } : undefined;
// na lista `extras`:
    id === 'bang' && bangExp.length > 0 && `${bangExp.length} ${bangExp.length > 1 ? 'expansões' : 'expansão'}`,
// no objeto passado a guardarOpcoes (as duas chamadas): acrescentar `bangExp`
// no formulário, ao lado de OpcoesLobisomem:
          {id === 'bang' && <OpcoesBang n={n} valor={bangExp} mudar={setBangExp} />}
```

`src/inicio/recentes.ts` (selo de jogo novo): acrescentar `'bang'` ao começo de `NOVOS`.
