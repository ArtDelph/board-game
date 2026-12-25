# Imobiliária Brasil (`games/imobiliaria`)

Jogo no estilo do Banco Imobiliário (marca da Estrela), com nome, textos, cartas, valores e desenhos próprios. 2 a 6 jogadores.

- 40 casas em `casas.ts`: 22 lugares em 8 cores, 4 transportes, 2 empresas, Sorte ou Azar, impostos e cantos.
- Opções de sala: `rodadas` (0 a 100; 0 = até sobrar um; padrão 30) e `leilao` (padrão ligado). Com limite, vence o maior patrimônio: dinheiro + preço dos lugares (metade se hipotecado) + obras pelo custo.
- Escolhas da casa: sem limite de casas no banco; resgate custa 55% do preço; até 3 propostas de troca por turno; lugar hipotecado trocado continua hipotecado, sem taxa; carta de aniversário leva só o que cada um tem; na falência as obras são vendidas pela metade e tudo vai ao credor (ou volta ao banco).
- Fotos: `assets/imobiliaria/<casa>.webp`, do Wikimedia Commons; autor, licença e página em `creditos.json`, mostrados na ficha do lugar. As fotos foram recortadas em 480x320. Casa sem foto usa o desenho de `Desenhos.tsx`.
