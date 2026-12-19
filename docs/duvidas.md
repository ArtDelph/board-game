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

## Dixit (docs/manuais/dixit.md; conferir no livreto oficial)
1. Fim da partida: implementado como duracao fixa (cada jogador narra 2 vezes). O jogo oficial usa pontuacao-alvo no tabuleiro. Trocar? Confirmar.
2. Bonus de +1 por voto na propria carta: implementado tambem quando ninguem acerta (soma ao 2 de consolo). Confirmar.
3. Todos acertam: nao ha voto em cartas alheias, entao o bonus e 0 (2 pontos para cada um dos outros, narrador 0). Conferido com o manual.
4. Primeiro narrador = assento 0 (oficial: quem quiser/aleatorio). Sorteio fica a cargo do lobby?
5. Pista: ate 80 caracteres, qualquer texto (inclui frase e som descrito). Oficial permite palavra, frase, som ou gesto; nao ha como validar na mesa online.
6. Baralho de 36 cartas (oficial tem mais). Com 6 jogadores o descarte e reciclado ja na 2a rodada; cartas repetem com frequencia. Adicionar mais cartas?
7. Quem avanca para a proxima rodada: qualquer jogador pode clicar "Proxima rodada" (sem confirmar leitura do resultado). Restringir ao narrador?
8. Desconexao no meio da rodada: sem timeout; a rodada trava ate o jogador voltar (depende da reconexao da Fase 1).
