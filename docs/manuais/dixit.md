# Dixit - regras (como implementadas)

AVISO: resumo das regras conforme o motor em `games/dixit/game.ts` (fonte: dixit_pnp_rules_en.pdf). Conferir contra o livreto oficial se algo for critico. Fontes em docs/fontes.md.

## Componentes (nesta versao)
36 cartas ilustradas (`assets/dixit/01..36.jpeg`) e verso. 3-6 jogadores (ideal 4-5). Sem tabuleiro de pontos: o placar fica na tela.

## Objetivo
Ter mais pontos ao fim da partida. Empate gera varios vencedores.

## Preparacao
1. Embaralhe as 36 cartas e de 6 a cada jogador (so ele ve a propria mao). O resto forma o baralho.
2. Todos comecam com 0 pontos. O primeiro jogador e o primeiro narrador.

## Rodada (4 etapas)
1. **Pista (narrador):** escolhe uma carta da mao e diz uma pista (palavra, frase, som; ate 80 caracteres). A carta vai virada para a mesa.
2. **Escolher (demais):** cada um escolhe da propria mao a carta que melhor combina com a pista, virada para baixo.
3. **Votar (demais):** as cartas jogadas (incluindo a do narrador) sao embaralhadas e reveladas, sem dono. Cada jogador exceto o narrador vota na que acha ser a do narrador. Nao se pode votar na propria carta.
4. **Resultado:** donos e votos sao revelados, os pontos sao dados e o narrador avanca para a proxima rodada.

Depois do resultado, as cartas da mesa vao ao descarte e cada jogador compra ate ter 6. Se o baralho acabar, o descarte e embaralhado e vira o novo baralho. O narrador passa ao jogador seguinte.

## Pontuacao
- **Todos acertam ou ninguem acerta** a carta do narrador: narrador 0; cada um dos outros ganha 2.
- **Acerto parcial:** narrador e quem acertou ganham 3 cada; quem errou ganha 0.
- **Bonus:** cada jogador (exceto o narrador) ganha +1 por cada voto recebido na propria carta. O bonus soma ao caso acima (inclusive no "ninguem acerta").

Exemplo (narrador J0; J1 vota em J0; J2 vota em J3; J3 vota em J1): acerto parcial. J0 = 3, J1 = 3 + 1 (voto de J3) = 4, J2 = 0, J3 = 0 + 1 (voto de J2) = 1.

## Fim da partida
Termina quando alguem chega a 30 pontos (ao fim da rodada); limite de seguranca de 6 narracoes por jogador. Vence quem tiver mais pontos.

## Informacao oculta (implementada)
Cada jogador ve so a propria mao. Durante a votacao ninguem ve o dono das cartas (exceto as proprias) nem os votos alheios; tudo e revelado no resultado.

## Decisoes de implementacao
- Meta de 30 pontos, sem tabuleiro; 3 jogadores seguem a regra oficial: 7 cartas na mao e cada nao narrador joga 2 cartas (mesa de 5).
- Com 36 cartas e 6 jogadores todas ficam em maos na 1a rodada; o descarte e reciclado a partir da 2a.
- Pista vazia e rejeitada; a carta jogada e a pista nao podem ser trocadas depois de confirmadas.
