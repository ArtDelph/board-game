# Letreiro

Jogo próprio de palavras cruzadas com peças (2 a 4). Nome, tabuleiro, arte, quantidades e valores são deste projeto.

- Regras: `games/letreiro/ajuda.ts`; pontuação em `regras.ts`.
- 112 peças: A13 E11 O10 I9 S7 U6 R6 M5 T5 D5 L4 C4 P4 N4 B3 F2 G2 H2 V2 J2 Q1 X1 Z1 e 3 coringas. Sem K, W, Y nem Ç (C vale como Ç).
- Dicionário: o mesmo do Bomb Party (só no servidor). Palavras de 2 letras vêm de lista fechada em `game.ts`; as demais precisam de vogal.
- Decisões: palavra recusada não custa a vez; troca exige 7 ou mais no saco; 6 vezes seguidas sem palavra encerram.
- A conferir: o dicionário desfaz sufixos e pode aceitar alguma forma estranha; não há contestação manual.
