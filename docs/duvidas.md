# Duvidas de regras

## Coup (docs/manuais/coup.md e resumo de terceiros; conferir no livreto oficial)
1. Bloqueio apos contestacao falha: o manual diz so "contestacoes resolvem antes". Implementado: se a contestacao da acao falha, ainda abre janela de bloqueio (so para o alvo; ex.: Assassino contestado pelo alvo -> alvo ainda pode bloquear com Condessa). Confirmar.
2. "Nao tem (ou nao quer mostrar)": implementado como revelacao automatica se o jogador tem a carta. Permitir recusar mostrar mesmo tendo? Confirmar.
3. Perder influencia com 1 so carta oculta: revelada automaticamente (sem escolha possivel).
4. Ordem das janelas: implementado como janela simultanea; primeiro jogador que contestar/bloquear vence a corrida (ordem de chegada no servidor). Manual nao define prioridade.
5. Tesouro de 50 moedas nao e limitado no motor (manual nao diz o que ocorre se acabar).
6. Extorquir alvo com 0 moedas: permitido (rouba 0). Manual nao proibe nem permite explicitamente.
7. Setup alternativo de 2 jogadores (3 conjuntos de 5): opcional no manual, nao implementado; usada so a regra "primeiro jogador comeca com 1 moeda". Primeiro jogador = assento 0 (manual: vencedor anterior ou aleatorio; fica a cargo do lobby).
8. Golpe obrigatorio "com 10+ moedas no inicio do turno": checado no momento da declaracao (moedas so mudam por acao propria antes disso).

### Promos oficiais (docs/expansoes-coup.md) — decisoes de interpretacao
1. Sem bloqueador na partida (ex.: Burgues no lugar do Duque), Ajuda Externa resolve na hora (nao abre janela).
2. Desordem: alvo com 1 carta oculta entrega sem escolha. O ator escolhe livremente qual das duas cartas (apos a troca opcional) volta ao alvo e qual vai a Corte. Alvo eliminado antes de resolver: so a parte da Corte acontece. Ator eliminado ao contestar o bloqueio do Bufao: nada acontece. Contestacao da Desordem bem-sucedida: a acao falha inteira (nem compra da Corte).
3. Cooperacao: alvo eliminado antes de resolver -> ator fica com +2 e a moeda do alvo fica no Tesouro.
4. Redistribuicao: considera todos os vivos, inclusive o ator (ele pode ser doador ou receptor). Doador/receptor sao fixados na declaracao; se um deles for eliminado antes de resolver, nada acontece. Todos com moedas iguais: acao invalida.
5. Dividendos: declaracoes simultaneas (cada outro vivo declara ou passa); depois cada reivindicacao (ator primeiro, depois declarantes em sentido horario = ordem de turno) abre uma janela onde qualquer outro vivo pode contestar (primeiro que contestar vence). Um jogador pode contestar varias reivindicacoes. Contestacao segue §Contestacao (quem provar troca a carta; quem errar perde 1).
6. Dividendos: ator pego no blefe -> acao falha inteira. Ator eliminado durante as contestacoes (ex.: contestou um declarante e errou) -> ninguem recebe. Declarante eliminado antes de receber -> nao recebe. Ator recebe +4 so ao fim e paga 1 a cada declarante aceito em ordem horaria, ate acabar suas moedas.
7. Variante "Desordem Ineficaz": implementada (setupData.desordemIneficaz); ver secao abaixo.

### Reforma e Inquisicao (variantes opt-in; regra oficial passada pelo coordenador, ainda nao transcrita em docs/manuais/coup.md)
Regra base: "Um jogador nao pode aplicar Golpe, Assassinar, Extorquir ou bloquear a Ajuda Externa de outro da mesma Religiao, a menos que todos sejam da mesma Religiao." Conversao (1 propria / 2 de outro, ao Asilo); Corrupcao (alega NAO ter o Duque, pega o Asilo); Subverter (1 ao Tesouro, vira o marcador); Inquisidor x Taxar (paga 1 ao alegante, recebe 2).
1. Religioes iniciais: alternadas pela ordem de turno (playOrder[0] = catolico, seguinte protestante...), sem escolha do primeiro jogador.
2. "Todos da mesma Religiao" considera so os jogadores vivos. Outras acoes com alvo (Examinar, Desordem, Cooperacao) nao sofrem restricao (a regra so cita Golpe/Assassinar/Extorquir/bloqueio da Ajuda Externa).
3. Conversao: acao geral, nao contestavel/bloqueavel, termina o turno; proibida com 10+ moedas (Golpe obrigatorio). Alvo deve estar vivo.
4. Corrupcao: "carta do Duque" = a carta da vaga do Duque (Duque/Burocrata/Burgues). Contestacao com o ator possuindo a carta: ator perde 1 (escolhe), Asilo fica, contestador nada perde (ator nao troca a carta). Sem possuir: mostra TODAS as ocultas, que vao a Corte e sao substituidas ao acaso; contestador perde 1; ator pega o Asilo. Sem bloqueio. Permitida com Asilo 0. Na UI: G.contestacao.negacao = true e `verdade` = "de fato nao tinha".
5. Inquisicao: liga o Inquisidor e ignora promos das vagas do Embaixador e do Duque. Marcador comeca no Inquisidor. Subverter: acao geral, resolve na hora.
6. Inquisidor x Taxar (marcador no Inquisidor): modelado como bloqueio especial contestavel. SIMPLIFICACAO: o primeiro alegante processado pelo servidor fica com a alegacao; a preferencia oficial (quem tem menos moedas; empate = o Duque escolhe) NAO e aplicada, e nao ha segunda alegacao se a primeira cair (se o bloqueio cai por contestacao, Taxar paga 3 normal). Alegacao valida: ator recebe 3 e paga 1 ao alegante (= 2 do Tesouro + 1 ao alegante). Ator eliminado ao contestar o alegante: nada recebe.
7. Taxar pode receber a alegacao do Inquisidor mesmo apos contestacao falha do Duque (mesmo fluxo de bloqueio apos contestacao, item 1 do Coup).
8. Desordem Ineficaz: bloqueio valido da Desordem encerra o turno sem compra/troca com a Corte (G.desordenou.bloqueada = true, trocou = false). Flag guardada mesmo sem Bufao (sem efeito nesse caso).

## Dixit (docs/manuais/dixit.md; conferir no livreto oficial)
1. Fim da partida: implementado como duracao fixa (cada jogador narra 2 vezes). O jogo oficial usa pontuacao-alvo no tabuleiro. Trocar? Confirmar.
2. Bonus de +1 por voto na propria carta: implementado tambem quando ninguem acerta (soma ao 2 de consolo). Confirmar.
3. Todos acertam: nao ha voto em cartas alheias, entao o bonus e 0 (2 pontos para cada um dos outros, narrador 0). Conferido com o manual.
4. Primeiro narrador = assento 0 (oficial: quem quiser/aleatorio). Sorteio fica a cargo do lobby?
5. Pista: ate 80 caracteres, qualquer texto (inclui frase e som descrito). Oficial permite palavra, frase, som ou gesto; nao ha como validar na mesa online.
6. Baralho de 36 cartas (oficial tem mais). Com 6 jogadores o descarte e reciclado ja na 2a rodada; cartas repetem com frequencia. Adicionar mais cartas?
7. Quem avanca para a proxima rodada: qualquer jogador pode clicar "Proxima rodada" (sem confirmar leitura do resultado). Restringir ao narrador?
8. Desconexao no meio da rodada: sem timeout; a rodada trava ate o jogador voltar (depende da reconexao da Fase 1).
