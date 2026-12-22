# Pôquer Texas Hold'em (`poquer`)
2 a 8 jogadores, fichas virtuais (sem dinheiro real). Opções de sala: `fichas` (200..100000, padrão 1000) e `maosPorNivel` (1..20, padrão 5).
- Cada mão: 2 cartas fechadas, 5 comunitárias (flop 3, turn 1, river 1); 4 rodadas de apostas.
- Blinds: SB = metade da BB; BB começa em 20 e dobra a cada `maosPorNivel` mãos (limite 20480). Com 2 jogadores o botão é a SB e age primeiro no pré-flop.
- Ações: desistir, passar, pagar, apostar/aumentar (valor total da rodada, mínimo = maior aposta + último aumento), all-in. Sem limite de aposta.
- Showdown: melhor mão de 5 entre 7 (royal/straight flush, quadra, full house, flush, sequência, trinca, dois pares, par, carta alta); A-2-3-4-5 vale como sequência. Empates dividem (ficha sobrando vai ao primeiro após o botão).
- Side pots: cada nível de all-in forma um pote disputado só por quem cobriu; aposta não coberta volta ao dono.
- Eliminado quem zera as fichas; vence o último com fichas. "Próxima mão" é clicada pelo jogador da vez (primeiro após o botão com fichas).
