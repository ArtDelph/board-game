# Celular: o que ficou pronto e o que falta (26/12/2026, 00:30)

O agente do celular foi parado antes de terminar e não entregou relatório. Este resumo vem do diff que ele deixou.
`src/games/**` está liberado: ninguém mais edita esses arquivos no app.

## No diff (sem commit; os tipos passam, mas falta conferir na tela)
- Imobiliária: no celular em pé, a ficha do lugar sai do tabuleiro e vai para o painel; o texto do assento ganha linha própria; "1 lugar" no singular.
- Monumentos: cidades vizinhas em faixa que rola para o lado; efeitos com muitos ícones quebram a linha.
- Saboteur, Unstable e Unstable oficial: a faixa de adversários não encolhe mais na altura.
- Dixit, Exploding Kittens, Love Letter, Unstable e Unstable oficial: área de toque maior na lupa das cartas.

## Defeitos vistos antes e ainda sem correção
- Mochilão com 4 ou mais jogadores: a página pode abrir rolada para baixo, longe do tabuleiro e dos botões.
- Detetive: o quarto adversário ocupa uma linha inteira e empurra as ações para fora da primeira tela.
- Impostor: na votação, as dicas ficam fora da primeira tela.
- Imobiliária: as miniaturas das casas não apareceram a 375 px (pode ter sido só demora para carregar).

## Não se sabe
Quais outros jogos ele chegou a abrir. Considerar todos por conferir a 375x812, 360x640 e, nos de tabuleiro, 812x375.
As cenas de teste dele estão em `C:/Users/ARTHU/AppData/Local/Temp/claude/s/887677315308/scratchpad/celular/srv.mts` (porta 8100).
