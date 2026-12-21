# Duvidas de regras

## Coup (docs/manuais/coup.md e resumo de terceiros; conferir no livreto oficial)
STATUS: itens 1, 5 (Tesouro) e 7 (setup 2p) conferidos em fontes; os demais (2, 3, 4, 6, 8 e todos os de Promos) aceitos como corretos pelo usuario. Unica divergencia aberta: Inquisidor x Taxar (Reforma, item 6).
1. Bloqueio apos contestacao falha: o manual diz so "contestacoes resolvem antes". Implementado: se a contestacao da acao falha, ainda abre janela de bloqueio (so para o alvo; ex.: Assassino contestado pelo alvo -> alvo ainda pode bloquear com Condessa). CONFERIDO: FAQ Dized: "A single action can be both challenged and (if the challenge fails) counter-acted. Resolve the challenge first."
2. "Nao tem (ou nao quer mostrar)": implementado como revelacao automatica se o jogador tem a carta. Permitir recusar mostrar mesmo tendo? Confirmar.
3. Perder influencia com 1 so carta oculta: revelada automaticamente (sem escolha possivel).
4. Ordem das janelas: implementado como janela simultanea; primeiro jogador que contestar/bloquear vence a corrida (ordem de chegada no servidor). Manual nao define prioridade.
5. Tesouro de 50 moedas nao e limitado no motor (manual nao diz o que ocorre se acabar). CONFERIDO: FAQ RulesPal (cita o designer): oferta tratada como ilimitada ("Tax still pays 3 coins when only two are left"); livreto so lista 50 moedas. Motor correto.
6. Extorquir alvo com 0 moedas: permitido (rouba 0). Manual nao proibe nem permite explicitamente.
7. Setup alternativo de 2 jogadores (3 conjuntos de 5): CONFERIDO: e variante oficial do livreto (3 conjuntos de 5, cada jogador guarda 1 do seu, recebe 1 do terceiro, sobras = Corte) e o 1o jogador com 1 moeda e regra oficial. IMPLEMENTADO como opcao de sala `setup2p` (so vale com 2 jogadores): os dois escolhem a carta inicial ao mesmo tempo (etapa `escolhaInicial`), recebem 1 do 3o conjunto sorteado, sobras = Corte de 3; 1o jogador com 1 moeda; usada so a regra "primeiro jogador comeca com 1 moeda". Primeiro jogador = assento 0 (manual: vencedor anterior ou aleatorio; fica a cargo do lobby).
8. Golpe obrigatorio "com 10+ moedas no inicio do turno": checado no momento da declaracao (moedas so mudam por acao propria antes disso).

### Promos oficiais (docs/expansoes-coup.md) — decisoes de interpretacao
1. Sem bloqueador na partida (ex.: Burgues no lugar do Duque), Ajuda Externa resolve na hora (nao abre janela).
2. Desordem: alvo com 1 carta oculta entrega sem escolha. O ator escolhe livremente qual das duas cartas (apos a troca opcional) volta ao alvo e qual vai a Corte. Alvo eliminado antes de resolver: so a parte da Corte acontece. Ator eliminado ao contestar o bloqueio do Bufao: nada acontece. Contestacao da Desordem bem-sucedida: a acao falha inteira (nem compra da Corte).
3. Cooperacao: alvo eliminado antes de resolver -> ator fica com +2 e a moeda do alvo fica no Tesouro.
4. Redistribuicao: considera todos os vivos, inclusive o ator (ele pode ser doador ou receptor). Doador/receptor sao fixados na declaracao; se um deles for eliminado antes de resolver, nada acontece. Todos com moedas iguais: acao invalida.
5. Dividendos: declaracoes simultaneas (cada outro vivo declara ou passa); depois cada reivindicacao (ator primeiro, depois declarantes em sentido horario = ordem de turno) abre uma janela onde qualquer outro vivo pode contestar (primeiro que contestar vence). Um jogador pode contestar varias reivindicacoes. Contestacao segue §Contestacao (quem provar troca a carta; quem errar perde 1).
6. Dividendos: ator pego no blefe -> acao falha inteira. Ator eliminado durante as contestacoes (ex.: contestou um declarante e errou) -> ninguem recebe. Declarante eliminado antes de receber -> nao recebe. Ator recebe +4 so ao fim e paga 1 a cada declarante aceito em ordem horaria, ate acabar suas moedas.
7. Variante "Desordem Ineficaz": implementada (setupData.desordemIneficaz); ver secao abaixo.

### Reforma e Inquisicao (variantes opt-in; regra oficial passada pelo coordenador, transcrita em docs/manuais/coup.md)
Regra base: "Um jogador nao pode aplicar Golpe, Assassinar, Extorquir ou bloquear a Ajuda Externa de outro da mesma Religiao, a menos que todos sejam da mesma Religiao." Conversao (1 propria / 2 de outro, ao Asilo); Corrupcao (alega NAO ter o Duque, pega o Asilo); Subverter (1 ao Tesouro, vira o marcador); Inquisidor x Taxar (paga 1 ao alegante, recebe 2).
1. Religioes iniciais: alternadas pela ordem de turno (playOrder[0] = catolico, seguinte protestante...), sem escolha do primeiro jogador.
2. "Todos da mesma Religiao" considera so os jogadores vivos. Outras acoes com alvo (Examinar, Desordem, Cooperacao) nao sofrem restricao (a regra so cita Golpe/Assassinar/Extorquir/bloqueio da Ajuda Externa).
3. Conversao: acao geral, nao contestavel/bloqueavel, termina o turno; proibida com 10+ moedas (Golpe obrigatorio). Alvo deve estar vivo.
4. Corrupcao: "carta do Duque" = a carta da vaga do Duque (Duque/Burocrata/Burgues). Contestacao com o ator possuindo a carta: ator perde 1 (escolhe), Asilo fica, contestador nada perde (ator nao troca a carta). Sem possuir: mostra TODAS as ocultas, que vao a Corte e sao substituidas ao acaso; contestador perde 1; ator pega o Asilo. Sem bloqueio. Permitida com Asilo 0. Na UI: G.contestacao.negacao = true e `verdade` = "de fato nao tinha".
5. Inquisicao: liga o Inquisidor e ignora promos das vagas do Embaixador e do Duque. Marcador comeca no Inquisidor. Subverter: acao geral, resolve na hora.
6. Inquisidor x Taxar (marcador no Inquisidor): modelado como bloqueio especial contestavel. A janela espera todos responderem (alegar/passar/contestar o Taxar); vale a alegacao de quem tem menos moedas e, no empate, o Duque (ator) escolhe (etapa `escolherAlegante`). SIMPLIFICACAO restante: nao ha segunda alegacao se a primeira cair (se o bloqueio cai por contestacao, Taxar paga 3 normal). Alegacao valida: ator recebe 3 e paga 1 ao alegante (= 2 do Tesouro + 1 ao alegante). Ator eliminado ao contestar o alegante: nada recebe.
7. Taxar pode receber a alegacao do Inquisidor mesmo apos contestacao falha do Duque (mesmo fluxo de bloqueio apos contestacao, item 1 do Coup).
8. Desordem Ineficaz: bloqueio valido da Desordem encerra o turno sem compra/troca com a Corte (G.desordenou.bloqueada = true, trocou = false). Flag guardada mesmo sem Bufao (sem efeito nesse caso).

## Dixit (docs/manuais/dixit.md; conferir no livreto oficial)
1. RESOLVIDO: fim da partida ao chegar a 30 pontos (meta oficial); limite de seguranca de 6 narracoes por jogador.
2. RESOLVIDO: bonus de +1 por voto vale tambem quando ninguem acerta (regra oficial).
3. Todos acertam: bonus 0 (2 pontos para cada um dos outros, narrador 0). Conferido.
4. Primeiro narrador = assento 0 (assentos ja sao por ordem de entrada; sem sorteio extra).
5. Pista: ate 80 caracteres, qualquer texto; nao ha como validar online.
6. Baralho de 36 cartas (oficial 84). Descarte reciclado; falta arte para mais cartas.
7. RESOLVIDO: so o narrador avanca a rodada.
8. Desconexao: sem timeout; rodada trava ate o jogador voltar (depende da conectividade).
9. RESOLVIDO: 3 jogadores usam a regra oficial (7 cartas na mao, 2 cartas jogadas por nao narrador, mesa de 5).

## Unstable Unicornio (docs/manuais/unstable.md e unstable-cartas.md)
1. Textos do catalogo sao da 1a ed./2a impressao; as cartas listadas na duvida de edicoes (Base 3) tem variante 2a ed. (`id~2`) com texto novo. Cartas novas da 2a ed. (Mother Goose, Unicorn Oracle, Necromancer, Dark Angel, Kiss of Life, Claw Machine, Stable Artillery, Caffeine Overload, Rainbow Lasso) usam parafrase (`verificada:false`); confirmar texto.
2. Composicao: baralho = cartas nao retiradas + 9 novas = 107; a caixa tem 114. Faltam cartas (Pandamonium/Tiny Stable?) e quantidades da 2a ed.
3. Rhinocorn "immediately skip your End of Turn phase": implementado como encerrar o turno na hora (sem compra/acao/fim). Confirmar.
4. Baralho acabou: implementado quando alguem precisa comprar e o baralho esta vazio (nao quando chega a 0).
5. Desempate por letras: contado no nome EN da carta (so letras A-Z). Confirmar qual nome vale na edicao PT.
6. Declaracao de alvo (§6.10): implementada so a opcao 2 (nitrido antes de escolher alvo).
7. Blinding Light: bloqueia efeitos disparados e as substituicoes (Flying volta a mao, Phoenix, Black Knight); nao bloqueia Ginormous contar 2.
8. Magical Kittencorn "cannot be destroyed or otherwise affected by Magic": implementado como indestrutivel por qualquer fonte + imune a Magias.
9. Janela de Nitrido: quem tem 0 cartas na mao ou Ginormous/Slowdown passa automaticamente; os demais precisam passar (nao revela quem tem Nitrido).
10. Ordem de efeitos simultaneos (ex.: varios efeitos obrigatorios de inicio): na ordem das cartas no estabulo.

## Caça ao Unicórnio / unstable-solo (docs/manuais/unstable-solo.md)
1. ADJACENT em "DESTRUA 2/3 ADJACENTES": implementado como grupo conectado (cada nova carta adjacente a uma já destruída no efeito), não exige linha reta.
2. Embaralhar o Campo: cartas trocadas só entre as posições ocupadas (espaços vazios continuam vazios); fileira do Narval fica fora.
3. Fim do jogo: após resolver a carta que esvaziou o baralho (inclui DESCARTE do topo); não há Fim/Início extra.
4. Instantânea vai ao Descarte só depois de resolver (Fênix/Sedutor não podem escolher a própria carta).
5. Memória: o app guarda o que o jogador já REVELOU/DEVOLVEU (conhecidas) até o Campo ser embaralhado.
6. Regra opcional: exige 4 Básicos no Cemitério e Câmara ocupada; só no turno (Ação/Compra), sem efeito pendente.
7. Moeda: Die(2) (1 = cara). Cavaleiro Negro e 2ª revelação do Ganancioso são opcionais (move pular).

## Unstable Unicorns Oficial / unstable-oficial (catalogo/catalogo.json; regras gerais de docs/manuais/estabulo-selvagem.md)
1. Conferido com o livreto oficial da 2a edicao (PDF): meta 7 (6 com 6-8), mao inicial 5, limite 7, desempate por total de LETRAS dos nomes dos Unicorns no estabulo (todos empatam = todos perdem). Neigh nao anula efeitos de cartas ja no estabulo; Instants podem ser encadeados. Alvos: a sala escolhe (setupData.alvo): Opcao 2 (padrao, avancada) = Neigh antes e alvo depois; Opcao 1 (alvo: antes) = Magic que escolhe jogador declara o alvo antes do Neigh (G.alvoAntes). So vale para o jogador alvo de Magic; alvos de carta (destruir etc.) seguem sendo escolhidos depois.
2. 2 jogadores (livreto 2a edicao, secao 2-Player Rules): sem Basic Unicorns nem Queen Bee, Seductive, Rainbow, Nanny Cam, Sadistic Ritual, Slowdown, Yay!, Mother Goose e Necromancer; 1 Neigh a cada jogador antes de embaralhar (mao inicial 6). Meta 7. Listas de expansoes: UnstableGames.com (nao conferidas).
3. Quantidades: conferidas com a lista oficial da 2a edicao (UnstableGames Wiki, "Base Deck - 2nd Edition - Inventory List": 127 cartas = 13 Babies + 114). Corrigido no catalogo: 7 Basic Unicorns x3, Chainsaw 1, Narwhal Torpedo 1, Glitter Tornado/Re-Target/Unicorn Swap 2 (base passa de 95 para 110 pretas; oficial = 114). RESOLVIDA: opcao de sala edicao (setupData.edicao '2' padrao | '1'), validada no Lobby e no setup; so muda o baralho Base (campo ed no catalogo). 2a ed.: Mother Goose, Unicorn Oracle (sem arte), Necromancer, Dark Angel, Kiss of Life, Claw Machine x3, Stable Artillery x3, Caffeine Overload, Rainbow Lasso (efeitos implementados). 1a ed.: Extremely Fertile, Puppicorn, Zombie, Angel, Shrinkray, Extra Tail x3, Rainbow Mane x3, Summoning Ritual, Unicorn Lasso. Super Neigh x1 nas duas. Alignment Change, Survivalist, Vagabond e Steampunk NAO sao do base. Sharing is Caring fora do base nas duas (movida para o pacote rainbow). CORRECAO: o catalogo e os efeitos do Base eram os da 1a ed./2a impressao (nao os da 2a). Agora variante por edicao (EFEITOS[id].ed2 em cartas.ts): na ed. '2' (padrao) entra a carta `id~2` com texto/efeito da 2a ed.; na ed. '1' a original (comportamento antigo, inalterado). VARIANTE MECANICA (2a ed.): Annoying Flying (outro jogador), Back Kick e Mermaid (carta de ESTABULO de outro jogador; Mermaid obrigatoria), Chainsaw e Targeted Destruction (destroi so Upgrade alheio / sacrifica so Downgrade proprio), Ginormous e Slowdown (so Neigh bloqueado; Instants que nao sao Neigh podem ser jogadas), Swift Flying (pega Neigh do descarte), Seductive (descartar 1, entao roubar; permanente, sem devolver), Blinding Light (Unicorns do dono viram Basics sem efeitos nem passivos: Ginormous conta 1; aproximado: Unicorn continua com o tipo Magical para filtros e passivos 'intocavel' do Puppicorn seguem), Shark With a Horn (sacrifica antes, depois destroi), Queen Bee (Basic nao entra em nenhum estabulo alheio, inclusive roubo/mover). SO TEXTO (efeito ja identico): Americorn, Blatant Thievery, Unicorn Swap, Sadistic Ritual. SEM MUDANCA (ja conforme): Llamacorn (sem embaralhar o descarte), Kittencorn, Phoenix, Glitter Tornado, Mystical Vortex e Reset Button (incluem voce). Nao conferidas/nao feitas: textos de redacao das demais cartas (Greedy/Magical/Majestic Flying, Black Knight etc.) seguem o texto antigo nas duas edicoes. Nota: Chainsaw/Targeted nao destroem Upgrade do proprio estabulo (destruir so mira outros estabulos no motor). Oracle e Kiss of Life: efeitos obrigatorios conforme o texto; Oracle pega 1 das 3 do topo e devolve 2 em qualquer ordem.
4. Baby Gnomicorn (id 310-cb...) esta marcado como pacote base no catalogo; entrou no Bercario (13 Babies).
5. Sharing is Caring: os Unicorns escolhidos sao redistribuidos so entre os jogadores que cederam um (1 para cada, aleatorio).
6. Puppicorn: move no fim do turno do dono; se o turno acabar por Rhinocorn (encerra na hora), nao move.
7. Pandamonium: Pandas nao contam para a vitoria, nao disparam Barbed Wire/Tiny Stable e nao sao alvo de efeitos que citam Unicorn; Rainbow Aura nao os protege.
8. Tiny Stable: ao passar de 5 Unicorns o dono sacrifica ate 5 (Ginormous conta 2); para vitoria conta no maximo 5.
9. Queen Bee: bloqueia so JOGAR Basic Unicorns; trazer direto (Rainbow Unicorn/Rainbow Mane) e permitido.
10. Unicorn Phoenix: o dono escolhe na hora (sim/nao) descartar 1 carta no lugar de sair.
11. Dragons: o catalogo tinha 4 copias extras sem numero (dragonsblessing/breath/curse/fire), removidas; o pacote fica com 31 cartas (UU-Drag-001 a 031).
12. "Dragon" no nome = substring (inclui Dragoncorn e Dragon-Scorched). Dragon Slayer bloqueia so efeitos que alcancam os Unicorns do dono (destruir, sacrificar, devolver, roubar, embaralhar); nao funciona sob Blinding Light.
13. Dragon Protection: "triggered effects" = efeitos de Unicorn/Upgrade/Downgrade (nao Magic); "other player's cards" = cartas no estabulo de outro jogador quando o efeito disparou. Ex.: Extremely Destructive de outro jogador nao obriga a sacrificar seus Unicorns.
14. Dragon's Blessing: Downgrades no estabulo do dono ficam sem passivos e sem efeitos de inicio (Blinding Light, Pandamonium, Curse, Skies etc.).
15. Dragon Unicorn ("leaves your Stable"): dispara em qualquer saida (destruida, sacrificada, devolvida, roubada, movida), resolvido depois do resto do efeito que a tirou; quem escolhe e o dono anterior; alvo so em estabulos alheios (como Stabby). Shrinkray nao dispara (troca sem efeitos).
16. Dragon Kiss: a Magic buscada e jogada sem gastar acao e abre janela de Neigh normal. Dragon Skies: Baby embaralhado vai ao Bercario (§5.1); sem Unicorn, nao compra ("then"). Friendly Dragoncorn: cada jogador, na ordem a partir do dono, confirma se compra.
17. Baby Dragoncorn: sem regra extra (todo Baby ja volta ao Bercario ao sair, §5.1). Neigh, Foul Beast = Neigh.
18. Adventures "A. OR B.": quem dispara escolhe o ramo (botoes); so aparecem ramos cujo 1o passo e possivel; "you may" permite pular. Magic com OR e obrigatoria se algum ramo for possivel.
19. Glowing Horn "Bring a card from the discard pile into your Stable": so Unicorn/Upgrade/Downgrade (Magic/Instant nao ficam em estabulo). Cartas Magic que buscam no descarte nao podem pegar a propria carta.
20. Fishing Rod, Flare Gun e Unicorn Net (decisao do usuario): janela de EVENTO para todos com carta na mao (passar/responder, como a de Neigh), para nao revelar quem as tem. So abre com o pacote Adventures e se alguma copia ainda estiver no baralho ou numa mao (zonas nao publicas); base/dragons/legends sem Adventures nao mudam. Nessas janelas a cadeia comeca com a Instant do evento e depois aceita so Neighs; nas janelas de carta jogada (§7) as 3 nao valem como Neigh.
21. Unicorn Survival Kit: oferecido so se o dono tiver 2+ cartas; se o Unicorn tambem for Phoenix, vale so a escolha da Phoenix (recusar = sai). Unicorn Overboard: descarta tambem quando o Unicorn salvo por "volta a mao" (Flying) sai.
22. Extremely Small Backpack: 1 descarte por compra de qualquer tamanho (fase de compra, acao, efeitos, Shake Up, Stowaway); "puxar" da mao alheia nao e compra. Mao vazia: o dono escolhe o estabulo; se o novo dono tambem estiver sem mao, ela segue andando.
23. Royal Hooves: usado como efeito opcional de Inicio de Turno; se o alvo nao tiver cartas, compra normal. Broken Sundial: pula todos os efeitos de inicio (inclusive Royal Hooves e Downgrades obrigatorios).
24. The Black Spot: com Basic Unicorn (Panda nao conta) o dono nao vence nem no fim do baralho; se ninguem puder vencer, empate (todos perdem).
25. Silver Tongue (revelar): a mao dos outros aparece so para quem jogou, numa lista que se fecha com Pular. Dar carta: cada outro jogador escolhe a carta que da. Survivalist/Vagabond: o descarte e o custo; sem Downgrade/alvo com mao, o resto falha.
26. Legends: Babies (Elficorn/Dwarficorn/Orcicorn) sem regra extra (todo Baby ja volta ao Bercario, §5.1). Neigh, Scoundrel = Neigh. Neigh, M'Lord/Peasant: o texto extra vale so se o Neigh resolver (nao for anulado), aplicado a quem teve a carta parada.
27. Critical Hit: oferecido depois que a Magic resolve (nao se ela foi anulada por Neigh); a Magic jogada de novo abre nova janela de Neigh e nao gasta acao. Vale tambem para Magic jogada por Wizard Unicorn/Dragon Kiss.
28. Medieval Sanitation: bloqueia gatilhos (entrar/inicio/fim/sair/destruida) e substituicoes (volta a mao, Phoenix, Black Knight) dos Unicorns do dono; continuos (Ginormous conta 2, Paladin nao rouba, Dragon Slayer) seguem valendo. Paladin "nao rouba" tambem nao e desligado por Blinding Light.
29. Divine Peace: "your card effects" = efeitos de cartas do dono (inclui a 2a parte do Chain Lightning se a Chain Lightning for dele). Raze/Chainsaw: o dono ainda pode SACRIFICAR.
30. Hex: aplicado na fase de compra (pula a compra; Broken Sundial anula). Mao vazia: o dono escolhe o estabulo, como a Extremely Small Backpack.
31. Warlock Unicorn: escolhe um numero (0 = nao usar) ate o total de cartas sacrificaveis; depois DESTROI o mesmo numero (destruicoes sem alvo sao perdidas). Pode sacrificar a propria Warlock.
32. Prismatic Bray: escolhe 0-2 descartes; "players" inclui voce (o texto nao diz "other"). Jogadores sao distintos.
33. Chain Lightning: o 1o alvo escolhe (opcional) qualquer outro jogador, inclusive quem jogou; a 2a destruicao nao exige que a 1a tenha acontecido.
34. Charming Bardicorn: pode roubar de volta a propria Bardicorn (o texto nao proibe). Orcicorn Raider: pode roubar de volta o Upgrade/Downgrade que acabou de mover.
35. Beast Master: pula a compra mesmo se o Bercario estiver vazio (o jogador decide). Elficorn Scout: devolve as cartas uma a uma (a ultima escolhida fica no topo).
36. Wall of Horns: "pull" = carta aleatoria da mao de quem destruiu; nao dispara se o Unicorn foi salvo (Phoenix/Survival Kit/Black Knight) e, por limitacao, nem quando o dono recusa a Phoenix/Survival Kit (destruicao adiada).
37. Unicorn Net/Fishing Rod: a janela vem ANTES das substituicoes (Phoenix, Survival Kit, voltaMao); Black Knight e escolhido antes (a janela cobre o sacrificio do Knight ou a destruicao). "Tries to" = a tentativa conta: se a Instant valer, o resto do efeito (inclusive "then") segue. Varios sacrificios de uma vez (Dragon-Scorched) = uma janela por carta.
38. Unicorn Net: "any player" = qualquer um, inclusive quem sacrifica/destroi e o dono. A carta sai sem ser sacrificada/destruida (sem gatilhos de morte; "deixar" dispara); Baby vai ao Bercario (§5.1).
39. Fishing Rod: "another player" exclui so o ladrao (o dono pode usar e manter a carta). A carta entra no estabulo de quem jogou com gatilhos de entrada; se nao puder entrar, fica onde esta. Vinculos (Seductive/Lasso) da carta sao desfeitos.
40. Flare Gun: janela no inicio de cada turno, antes dos efeitos de Inicio (passivo errante ja moveu); exclui o jogador da vez. Valendo: pula efeitos de Inicio (obrigatorios e opcionais) e a compra, indo direto para a acao.
41. Cadeia de evento: Neigh sobre a Instant de evento a anula (paridade como §7.3); Yay do dono da Instant impede o Neigh. Super Neigh encerra a janela.
42. Rainbow (Pugicorn / A Cute Attack): Pugicorn = todos escolhem a carta antes e as cartas passam juntas para a esquerda (proximo na ordem, como Puppicorn). A Cute Attack = escolhe 0-3 Unicorns do alvo (qualquer jogador, inclusive voce); Baby movido vai ao Bercario (§5.1, como Shrinkray); os Babies que entram sao os primeiros do Bercario (sem escolha).
43. "Choose any number of players": Unicorn Rainbow Princess inclui voce (como 32); Unicorn of War so outros jogadores (o texto fala em destruir "in your Stable" depois). War: suas destruicoes primeiro, depois cada escolhido pode destruir 1 Unicorn seu (efeito ainda e da sua carta: Divine Peace sua bloqueia). Cotton Candy Llamacorn: "then DRAW" por jogador; quem nao pode SACRIFICAR nao compra (§6.7).
44. The Tiniest Unicorn: "triggered card effects" = efeitos de cartas em estabulo (nao-Magic), como Dragon Protection; Magic (ex.: Unicorn Poison) ainda destroi.
45. Cupcakes for Everyone: Upgrades do estabulo com Cupcakes passam a valer para cada outro jogador (passivos como Rainbow Aura/Yay/Double Dutch/Saddlebag e efeitos de Inicio de Turno, usados pelo jogador da vez). Efeitos com "SACRIFICE this card" de Upgrade alheio nao podem ser pagos (a carta nao e sua) e falham.
46. Apocalypse "Search the deck for a \"X\" card": nome exato. "Kittencorn" nao existe no catalogo: usado Magical Kittencorn. "SACRIFICE all of your Unicorn cards, then ..." com 0 Unicorns = passo impossivel, nada mais acontece (§6.7). Busca falha (carta fora do baralho) so perde a busca.
47. Unicorns of the Apocalypse: exige 4 Unicorns sacrificaveis; com menos, nada acontece (§6.7). O catalogo tinha uma copia extra (sem numero), removida. Nenhuma carta destes pacotes tem tipo 'outro'.
48. Unicorn Nap: "any player" inclui voce. Turno pulado = nada acontece nele (nem Inicio, nem compra, nem Fim). Special Delivery: "skip your Action phase" = zera as acoes (a compra continua). Rainbow Sprinkles: pula compra e acao (como Zombie Unicorn).
49. Neigh, Thank You: so quando o Neigh resolve (para a carta); primeiro quem jogou o Neigh decide se compra, depois o jogador parado.
50. Oh, Deer (Christmas): mesmo texto de Pandamonium trocando Pandas por Reindeer; tratado igual (Reindeer nao contam para vencer e nao sao afetados por cartas de Unicorn).
51. Helper Elficorn: "4 or fewer Unicorn cards" conta cartas (Ginormous = 1 carta), nao o valor de vitoria. Com mais de 4, o efeito opcional de Inicio falha.
52. Friendly Snowmancorn / Naughty List: disparam na tentativa de ROUBAR/DESTRUIR (mesmo se Black Knight, Unicorn Net ou Fishing Rod mudarem o resultado) e so depois do efeito atual. "You" = quem executa o passo (ex.: Chain Lightning/War: quem destroi). Puxar da mao, mover e sacrificar nao contam.
53. Gingerbread Stable / Winter Wondercorn: valem para qualquer entrada no estabulo (jogada, roubo, movimento, Babies de Shrinkray/A Cute Attack), nao so para cartas jogadas.
54. Unicorn Caroler: cada Neigh jogado contra uma carta sua (inclusive contra seu Neigh) obriga quem jogou a te dar 1 carta, resolva o Neigh ou nao; quem da escolhe a carta. Fishing Rod/Unicorn Net/Flare Gun nao sao Neigh.
55. Jingle All the Neigh: "You may DRAW" so quando o Neigh resolve (como Neigh, Thank You, 49). Not-So-Secret Santacorn: voce escolhe para quem dar a outra carta. Gift Receipt: qualquer carta do seu estabulo; puxar e aleatorio (como Americorn).
56. Humbug: impede novas entradas de Magical Unicorns (jogar, roubar, mover, buscar); os que ja estavam ficam. Nutcrackercorn/Ugly Holiday Sweater nao impedem mover nem devolver a mao (so sacrificar/destruir/roubar).

### Conferido na wiki (UnstableGames Wiki)
- Kiss of Life e Unicorn Oracle: texto sem "may" = efeito obrigatorio (Kiss so joga se houver Unicorn no descarte). Necromancer: descartar 2 e opcional; a carta descartada pode ser a escolhida. Rainbow Lasso: rouba de forma permanente (sem devolver). Legends 2a ed.: 50 pretas + 4 Babies = 54.
- 2 jogadores: lista da 2a ed. confere com o livreto. Na 1a ed. (lista comunitaria da wiki) sai Extremely Fertile em vez de Rainbow Unicorn/Mother Goose/Necromancer (REMOVIDAS_2J_1A). Listas de 2 jogadores das expansoes da wiki sao comunitarias (nao oficiais) e NAO estao implementadas.

## Saboteur (docs/saboteur.md; regras conferidas com o manual oficial Amigo 02402)
- [ ] **Conferir com as cartas físicas os caminhos o1-o15 do Saboteur 2** (`TIPOS` em `games/saboteur/game.ts`; imagens em `assets/saboteur/s2-cam-o*.jpg`). Aberturas/grupos foram lidos de scans não oficiais. Mais suspeitas: o1-o5 (caminhos separados dentro da carta), o8/o9/o13/o14/o15 (assumidos todos T ESW com cristal) e a quantidade de 10 cartas com cristal. Conferir também portas, escadas, ponte e curvas duplas.
- Decisão de interpretação (manual não diz): geólogo preso não ganha cristais; os cristais são divididos por todos os geólogos da rodada (arredonda para baixo).
- Verificado no manual da 2a ed. (UnstableGames Wiki, Second Edition Rules): DESTROY = carta do estabulo de OUTRO jogador; SACRIFICE = do proprio. Logo Chainsaw/Targeted Destruction (DESTROY Upgrade ou SACRIFICE Downgrade) funcionam como o motor ja faz (nao e limitacao). Puppicorn nao existe na 2a ed., entao a ressalva do `intocavel` com Blinding Light 2a ed. nao se aplica; resta so Unicorns contarem como Magical em filtros (aproximacao menor).
