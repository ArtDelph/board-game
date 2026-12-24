# Relatório da noite (24/12/2026)

Tudo está só no computador: sem commit e sem publicar. Conferido por código, 487 testes e build. **Ninguém viu em tela**, nem em celular.

## Antes de publicar
1. Rodar `server/migracao-erros.sql` no Supabase (SQL Editor, uma vez). Sem isso o site funciona, mas os erros só aparecem no log do servidor.
2. Abrir no celular: início, criar sala, uma mesa de cartas, Buraco, Saboteur e a faixa de fim de partida.
3. O push na `main` publica. Agora os testes rodam antes (Render e Vercel); teste que falha barra a publicação.

## O que mudou
- **Início**: "Quantos vão jogar hoje?" filtra os jogos; busca, sorteio, favoritos e opções da sala numa ficha.
- **Grupo**: jogos com capa, os que cabem primeiro; placar da noite (some se o servidor reiniciar).
- **Todas as mesas**: aviso de vez (som, vibração, título da aba), tela não apaga, espera por jogadores, revanche.
- **Celular**: as mesas eram cortadas sem rolagem; agora rolam e reservam espaço para os botões fixos.
- **Cartas e peças**: movimento de compra, jogada e captura, com versão calma para quem reduz animações.
- **Velocidade**: o código inicial caiu de 2.351 kB para 385 kB; cada jogo carrega ao abrir.
- **Celular como app**: ícone e manifesto para "Adicionar à tela inicial".

## Defeitos corrigidos
- Buraco travava ao pegar o lixo sem ter como usar a carta de cima.
- Skull e Copas: o histórico enviado ao navegador revelava o disco e as cartas do passe.
- Blackjack mostrava carta falsa por um instante.
- "Pausar sala" falhava sempre. O servidor não validava o número de jogadores (Buraco e Escopa abriam com 3).
- Dixit com cartas minúsculas; Saboteur com trecho de código no mapa; Pôquer não deixava digitar o valor.

## Decisões minhas, para você manter ou desfazer
- No celular, em vários jogos de cartas, o primeiro toque levanta e o segundo joga.
- All-in no Pôquer e voto no Dixit pedem confirmação.
- Buraco recusa a jogada que deixaria a carta do lixo sem uso.

## Regras para você decidir (não mexi)
| Jogo | Texto que temos | Como está |
|---|---|---|
| Skull | O desafiante revela todos os próprios discos | Para assim que completa a aposta |
| Buraco | Não pode ficar com 1 carta sem morto e sem canastra | Baixar respeita; descartar permite |
| Love Letter | Comandante vence o jogo na hora | Em um caso raro vai para desempate |
| Saboteur 2 | Conferir "Trocar mão" no manual da expansão | Quem joga fica com 7 cartas |
| Mau-Mau | Compra só sem carta jogável; joga a comprada | Pode comprar sempre e jogar qualquer uma |
| Escopa | "Pode-se capturar" por soma | Captura por soma é obrigatória |
| Truco Mineiro | 2 ou 4 jogadores | Aceita 3 |
| Xadrez | Empate por repetição (regra usual) | Não existe |

As quatro primeiras têm teste marcado como `it.fails`: ao corrigir a regra, trocar por `it`.

## Pontos fracos conhecidos
- Buraco em celular pequeno (360x640) deixa pouco espaço para os jogos baixados; a área rola.
- Mãos com 11 ou mais cartas têm faixa de toque de uns 28 px.
- Ideias não feitas: `docs/inspiracao.md`.
