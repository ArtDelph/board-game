export const ajudaCruzamento = {
  objetivo: 'Todos juntos: preencher o maior número de casas da grade.',
  passos: [
    'Cada coluna (A, B, C...) e cada linha (1, 2, 3...) da grade tem uma palavra.',
    'Há uma casa em jogo por rodada. Quem está na vez vê em segredo a coordenada, como B3, e escreve uma única palavra que ligue a coluna B à linha 3.',
    'A dica não pode ser uma palavra da grade nem conter uma delas.',
    'Os outros conversam, marcam uma casa e um deles confirma. Quem deu a dica fica calado.',
    'Acertou: a casa fica preenchida. Errou: a carta é descartada sem revelar onde era. Nos dois casos a vez passa para a próxima pessoa.',
    'Se quem está na vez cair antes de dar a dica, o grupo pode passar a vez; a carta volta para o baralho.',
    'A partida acaba quando as cartas ou o tempo (se a sala tiver) acabam.',
  ],
  dicas: ['Comece pelas ligações mais óbvias: cada casa preenchida reduz as dúvidas.', 'Pense também nas outras linhas e colunas para a dica não servir a duas casas.'],
};
