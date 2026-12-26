# Drácula vs Van Helsing (2 jogadores)

Inspirado no jogo de Maxime Rambourg e Théo Rivière (Mandoo, 2023). Arte e textos próprios.
Regras para o jogador: `games/dracula/ajuda.ts`. Motor: `games/dracula/game.ts`.

Fontes (não foi possível ler o manual da editora):
- https://en.doc.boardgamearena.com/Gamehelpdraculahelsing
- https://misutmeeple.com/en/2024/06/review-dracula-vs-van-helsing/

Interpretações a conferir no manual:
- Distritos resolvidos sempre de 1 a 5.
- Quadro de naipes: uma posição é o trunfo; as outras três desempatam em ordem (lido das setas nas fotos).
- Cartas trocadas pelo poder 6 ficam à mostra (os dois as conhecem).
- O 8 exige 6 cartas já no descarte antes dele.
- O lado de cada jogador é sorteado.

## Situação dos testes (26/12/2026)
Coberto em `games/dracula/partida.test.ts`: duelo, poderes 1 a 8, pedido de fim, três formas de vitória, argumentos malformados, 300 partidas simuladas sem vazar carta.
Pela tela (manual, navegador): partida completa e tamanhos de celular a monitor.

Falta:
- [ ] Conferir as interpretações acima no manual da editora.
- [ ] Ver os poderes 2, 5 e 8 pela tela.
- [ ] Olhar as ilustrações e a mesa (nada foi visto, só medido pelo código).
- [ ] Jogar num celular de verdade.
- [ ] Clicar em "Revanche" ao fim da partida.
