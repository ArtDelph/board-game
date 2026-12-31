# Bang! (id `bang`)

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
- [x] Wild West Show (10 cartas e 8 personagens)
- [x] Gold Rush (24 equipamentos, 8 personagens) e variante Pistoleiros Sombra
- [x] The Valley of Shadows (16 cartas, 8 personagens)
- [x] Armed & Dangerous (28 cartas, 8 personagens, cargas)
- [x] The Great Train Robbery (16 cartas, 16 vagões, 13 estações, 8 personagens)
- [x] Promos da Dynamite Box (Annie Versary, Claus "The Saint", Emiliano, Johnny Kisch, Uncle Will; Nova Identidade e Algemas entram com o High Noon)

## Corrigido pelo manual e FAQ (31/12/2026)
Testes em `games/bang/faq.test.ts`.
- Barril e Barnabé são opcionais, cada um uma vez por tiro.
- "Sorte!" virou um passo interrompível: Nico Trevo / Ferradura escolhem a carta (quando os resultados diferem); a Bola de Feno vale em qualquer sorte, de qualquer jogador, tendo dado certo ou não, gastando 1 carga por repetição (manual Armed & Dangerous).
- Tenório só guarda cartas da sorte até ter 6 e não recebe a da Helena (FAQ Wild West Show).
- O eliminado escolhe a ordem do descarte (FAQ base Q07); recompensa e punição vêm depois.
- Abutre + Vera escolhem um de cada vez, carta da mão ao acaso ou da mesa (FAQ Dodge City Q03).
- Pancadaria (inclusive repetida pelo Repique ou mandada pela Dona Fúria): quem joga escolhe o que sai de cada um.
- Dona Abigail decide se ignora; o Calibre Cinquenta pago apaga o poder.
- Por um Triz! vale em qualquer carta que atire (inclusive as de vários alvos), e só quando o tiro é todo desviado; não vale em tiro sem carta (manual Great Train Robbery). Volta-Volta continua só com cartas Tiro.
- Vagão Reservado protege só de cartas Tiro (agora também do Franco-Atirador); não de Metralhadora, Revólver-Faca ou Ivo.
- Reembolso vale em tudo que outro faz sair da sua mão ou mesa (Circo, Bandoleiros, Ventania, Escopeta, Pôquer, Cobrador, Firmino, Iolanda, Ricochete, Desvio), menos no Assalto ao Trem.
- Vagão-Leito: carta azul também vale como Tiro em Índios/Duelo, 1x por turno (manual).
- Nova Cara: o personagem reserva fica visível a todos (FAQ High Noon Q11).
- Dama da Rosa: no máximo tantas trocas seguidas quantos jogadores vivos (FAQ, recomendação).

## Cactus e Mordaça (a pedido do usuário)
Testes em `games/bang/extras.test.ts`.

**Cactus: efeito NÃO oficial.** Manual, FAQs e base de cartas não têm texto. Usamos o de duas listas de fãs ("If the card you just Missed! is a Heart or Diamond card, gain 1 life point"): marrom, vale como Errou!; se o tiro desviado veio de carta de copas ou ouros, recupera 1 vida. Escolhas nossas: a cura só sai quando o tiro é todo desviado (Caveira), e tiro sem carta não cura. Quantidade, valor e naipe da própria carta também são desconhecidos: escolhemos 1 cópia, 7♥. Nada disto sobre a Cactus é oficial.

**Mordaça (Gag do Wild West Show).** Texto segundo a bang.cz (informado pelo usuário): ninguém fala, pode gesticular e gemer; quem falar perde 1 vida.
- Cada mensagem de texto no chat da partida custa 1 vida de quem enviou (jogada `falar`, sempre do próprio autor); mensagem só de emojis é livre. As reações com palavras somem do menu.
- O chat avisa antes: faixa vermelha e botão "Enviar (−1 ♥)".
- O microfone fica travado (`src/games/vozTrava.ts`, também na voz do grupo); depois cada um religa o seu.
- A fala não pode ser desfeita, e depois dela não se desfaz o que veio antes (`server/storage.ts`).
- A vida sai entre um efeito e outro (na fase de jogar ou de descartar), para ninguém morrer no meio de uma resolução.
- Eliminados, fantasmas, sombras e assombrações não têm vida a perder: falam normalmente.
- Limites: o site não fiscaliza fala fora dele (mesma sala, outro app, chat entre amigos do site), e um cliente adulterado poderia mandar o texto sem a jogada.

## Simplificações e o que ficou de fora
O manual não define (mantido como estava):
- Enxotada/Surrupio não podem mirar você mesmo.
- Cacto Alucinante: a carta errada vai para o descarte.
- Dona Fúria: o descarte de custo da carta obrigada é automático; se a pessoa tem a carta mas não há jogada legal, a ordem é recusada.
- Poderes "uma vez" do Firmino, Dama da Rosa e Dona Fúria: uma vez por turno.
- Por um Triz! não pega carta no Tiro do Franco-Atirador (são 2 cartas), no Assalto ao Trem (o Tiro é efeito) nem com o Vagão de Bagagem (vagão não vai para a mão).
- Reembolso conta 1 compra por carta perdida.
- Assombração que perde a carta e Pistoleiro Sombra que sai não são "eliminação": o descarte não pergunta a ordem.

Leitura literal das faces ou do manual:
- Eventos (High Noon/Fistful) não entram com 3 jogadores: o manual os prende ao Xerife.
- Tocaia: só cartas na mesa mudam a distância (Paulina e Rosa não contam).
- Máximo Baralho sorteia só personagens do jogo base que ninguém está usando (FAQ).
- Gold Rush: o dono não paga para descartar o próprio equipamento (FAQ). Rum com Nico/Ferradura vira cartas a mais e conta até 4 naipes. Corrida do Ouro: cura, o turno acaba e começa outro.
- Pistoleiros Sombra não entra com 3 jogadores nem enquanto Cidade Fantasma/Campo-Santo estiverem valendo.
- Vale das Sombras: Bandoleiros e Ventania atingem também quem jogou; Pôquer só os outros. Fuga e Miguel Defesa valem contra Rajada de Leque.
- Vale: Assombração conta como jogador em jogo para o fim da partida. Escopeta e Cabeça a Prêmio só em tiros.
- Vale: Muralha não revida contra o Zé Rajada nem cartas pegas por Abutre; no Salvo! e no Pôquer o revide vem depois de as cartas irem para a mão. Fuga não vale contra a Metralhadora do Zé Rajada.
- Armados: a Bomba é conferida mesmo quando a Cadeia faz perder o turno. A cada carta azul e a cada descarte do fim do turno o jogo pergunta onde pôr a carga. Calibre Cinquenta vale só para o Tiro em que foi pago.
- Promos: Ana Festeira vale também em Duelo e Emboscada. Klaus com Sede/Chegou o Trem muda o que ele fica, não o que dá. Algemas prendem cartas jogadas e respostas, não descartes de custo. O personagem reserva sai dos não usados.

Fora:
- BANG! The Duel, BANG! The Dice Game e brindes de evento sem texto oficial conferido.

Pendências:
- Arte: Armados, Trem, promos e parte do lote 2 (pedido em `assets/bang/BRIEF.md`; o Codex está gerando). Sem arte, a carta aparece em papel com o nome.
- A tela nunca foi vista em navegador (inclui os botões novos: Barril, sorte, Abigail, ordem do descarte, partilha, o aviso da Mordaça no chat e a trava do microfone).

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
