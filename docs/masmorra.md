# 5-Minute Dungeon (id `masmorra`)

Cooperativo em tempo real, 2 a 5, com nome original. Personagens e arte próprios.
Fonte das regras: manual oficial (https://wiggles3d.com/instructions/5MD-EN.pdf).

## Regras (do manual)
- Sem turnos. Relógio de 5 min, começa ao virar a 1ª carta.
- Mão inicial: 2 jogadores 5 (cada um junta dois baralhos), 3 jogadores 4, 4-6 jogadores 3.
- Masmorra: N cartas de porta (do chefe) + 2 desafios por jogador, embaralhadas; chefe por último.
- Carta com símbolos cai quando as cartas jogadas no centro cobrem todos (de qualquer jogador), ou por carta de ação / habilidade do tipo. Some junto com as cartas jogadas.
- Pode jogar carta que não serve (só para girar a mão); no chefe, não pode, nem ação que derrota monstro/obstáculo/pessoa.
- Carta jogada não volta. Descarte pessoal = só habilidade e evento.
- Repor até a mão inicial após jogar/descartar; acima dela, não compra.
- Habilidade: descartar 3; tipo específico só diante dele; com o relógio parado, uma vez por pausa.
- Mini-chefe não é monstro/obstáculo/pessoa. Evento resolve na hora; Cancelar ou Granada impedem.
- Perde: tempo acabou ou todos sem cartas. Vence: 5 masmorras (jogo base, site oficial; o manual novo cita 7, com a expansão). Entre elas pode trocar de herói.
- Bomba = 1 de cada símbolo. Granada = derrota qualquer carta, inclusive chefe (a única). Escudo divino = pausa e todos compram 1. Cura = um jogador devolve o descarte ao baralho. Poção = todos recuperam 3 do descarte. Fúria = dois jogadores (pode ser você) compram 3. Doar = dá a mão e compra outra. Roubar = pega a mão de outro. Ervas = um jogador recupera 4. Curinga = 1 símbolo à escolha. Dupla = espada + outro.

## Supostos (o manual não diz; conferir se o usuário tiver a caixa)
- Composição dos baralhos (40 cartas), símbolos das portas e dos chefes, textos dos eventos.
- Portas por chefe: 20, 25 e 30 vêm de resenha; 35 e 40 supostos.
- Habilidades: só Mago (parar o tempo) e Caçadora (outro compra 4) são do manual.
- Qual baralho leva Bola de Fogo, Tiro Certeiro e Salto Estrondoso.

## Arte (`assets/masmorra/`, webp)
- `capa`
- Heróis `heroi-<id>`: barbaro, gladiadora (baralho vermelho) · paladino, valquiria (amarelo) · arqueiro, cacadora (verde) · mago, feiticeira (azul) · ladino, ninja (roxo)
- Chefes `chefe-<n>`: 1 Bebê Brutamontes · 2 Dona Morte de Pantufas · 3 Rainha das Medusas Míope · 4 Um Baita Dragão · 5 O Dono da Masmorra
- Portas `porta-<id>` monstros: gosma, morcego, esqueleto, aranha, mimico, lobisomem, golem, olho
- obstáculos: espinhos, pedra-rolante, ponte-podre, porta-trancada, lava, teia, fosso, nevoa
- pessoas: guarda, bruxa, cultista, mercenario, bardo, cobrador, necromante, cozinheiro
- Mini-chefes `mini-<id>`: minotauro, hidra, ogro, cavaleiro-negro
- Eventos `evento-<id>`: doenca, desabamento, ladroes, maldicao
- Ações `acao-<id>`: bola-de-fogo, bomba, cancelar, escudo-divino, granada, cura, pocao, furia, salto-estrondoso, golpe-traicoeiro, doar, roubar, tiro-certeiro, curinga, ervas
