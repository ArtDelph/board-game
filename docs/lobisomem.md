# Lobisomem (6 a 18)

Jogo social de papéis escondidos inspirado em *Os Lobisomens de Miller's Hollow*, com narrador automático. Textos próprios.
Referência consultada: manual oficial da compilação "The Pact" (Asmodee, 2023): jogo base, Personagens, A Aldeia e Lua Nova.

## Objetivo
- **Vila:** eliminar todos os lobos.
- **Lobos:** eliminar todos os outros (não basta empatar em número).
- **Apaixonados de lados diferentes:** ser os dois últimos vivos.
- **Solitários:** Lobo Branco (último vivo), Flautista (todos os outros vivos encantados), Anjo (morrer na primeira votação ou noite), Sectário (o outro grupo todo morto).
- Se todos morrem, ninguém vence.

## Uma rodada
1. **Noite**, em etapas fixas: escolha (Ladrão, Ator) > preparo (Cupido, Criança Selvagem, Cão-Lobo) > poderes (Vidente, Protetor, Raposa, Fofoqueiro, Incendiário, Flautista, Cigana) > lobos (e a Menina) > lobos especiais (Pai Infecto, Lobo Mau, Lobo Branco) > Bruxa.
2. **Amanhecer:** mortes (anunciadas na ordem da mesa), urso, acusação, pergunta da Cigana.
3. **Xerife** (opcional, eleito na primeira manhã): voto vale 2, desempata e escolhe o sucessor.
4. **Debate**, depois **voto**. Mais votado morre.

Só entram as etapas que as cartas da sala pedem. Todos os vivos confirmam cada etapa (quem não age confirma "de fachada"), então ninguém descobre quem agiu. A etapa fecha quando todos confirmam ou o tempo acaba; se os lobos discordam, ela espera o tempo para eles se acertarem.

## Regras que valem a pena lembrar
- Lobos sem acordo (empate nas escolhas): ninguém é devorado.
- Empate na vila: o Bode Expiatório morre; sem ele, decide o voto do Xerife; senão ninguém sai.
- Apaixonado não vota no par; se um morre, o outro também.
- Caçador atira quando devorado, executado ou morto de amor (não quando envenenado ou por doença).
- Ancião: resiste a um ataque dos lobos (a infecção também só tira essa vida). Morto pelo voto, veneno ou tiro, a vila perde os poderes.
- Protetor não repete o alvo, não protege a Menina e não impede infecção nem encanto.
- Bruxa vê a vítima dos lobos; uma poção de cura e uma de veneno.
- Mortos só assistem; a única exceção é responder à Cigana.

## Cartas
A lista com nome, time, expansão e descrição está em `games/lobisomem/papeis.ts`. O Xerife não é carta, é um cargo (opção da sala).

## Opções de sala
`papeis` (quantidade por carta; faltando, completa com aldeões), `xerife`, `eventos`, `revelar` (mostrar a carta dos mortos), `tNoite`, `tDebate`, `tVoto`.
Pode haver mais cartas que jogadores (regra da casa): cada partida sorteia quais entram, com os lobos na quantidade da combinação sugerida; Irmãs e Irmãos entram juntos, e as etapas da noite seguem a sala inteira, para não entregar o que saiu.
Validação: pelo menos um lobo, lobos abaixo da metade (sem sobra de cartas), Irmãs são 2 cartas, Irmãos 3, as demais cartas especiais são únicas.
Combinações prontas por número de jogadores: `PRONTAS` / `sugestao(n)`.

## Eventos (opção, inspirados em Lua Nova)
Um por amanhecer a partir do segundo, sem repetir: **Sonambulismo** (o que a vidente vê é anunciado), **Cara ou Coroa** (o condenado pode escapar), **Entusiasmo** (lobo condenado dá segunda votação) e **Milagre** (ninguém morre na noite). Os dois primeiros foram conferidos no manual; os dois últimos são adaptação nossa.

## Adaptações para o digital
- **Menina Curiosa:** pode "espiar": vê dois nomes, um deles de lobo; 1 chance em 5 de ser apanhada e virar a vítima.
- **Incendiário:** no original depende dos prédios. Aqui cada um tem sua casa: se a queimada for a da vítima, ela escapa e o lobo à direita morre.
- **Cigana:** perguntas fixas próprias (até 5 vezes) no lugar das cartas de Espiritismo; o primeiro morto responde sim ou não.
- **Fofoqueiro:** a acusação anônima vira 2 votos extras, sem prédios.
- **Ator:** as três cartas são sorteadas entre Vidente, Protetor, Raposa, Fofoqueiro, Bruxa e Caçador que não estejam na sala.
- **Sectário:** os dois grupos são sorteados e públicos; a vitória dele encerra a partida.
- **Juiz:** o sinal é uma marca secreta junto do voto.
- **Regra da casa:** depois de `2 x jogadores + 10` noites, empate.
- Irmãs e irmãos só se reconhecem (não há novo encontro noturno).

## O que ficou de fora
- **Prédios de A Aldeia** e seus ofícios (fazendeiros, confessor, barbeiro etc.) e Vagabundos: seria uma segunda camada de regras com papéis públicos.
- **Arauto (Town Crier):** depende de um jogador escolher e ler as cartas de evento.
- **Demais eventos de Lua Nova:** vários pedem dados do mundo real (idade, gênero, sair da sala) ou controle da fala, e não os conferimos um a um.
- **Variantes** (Comunidade de Aldeias, Peste, cartas duplas etc.).
