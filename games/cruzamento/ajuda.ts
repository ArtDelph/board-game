export const ajudaCruzamento = {
  objetivo: 'Todos juntos: preencher o maior número de casas da grade.',
  passos: [
    'Cada coluna (A, B, C...) e cada linha (1, 2, 3...) da grade tem uma palavra.',
    'Você recebe em segredo uma coordenada, como B3. Escreva uma única palavra que ligue a coluna B à linha 3.',
    'A dica não pode ser uma palavra da grade nem conter uma delas.',
    'Os outros conversam, escolhem a dica, marcam uma casa e um deles confirma. Quem deu a dica fica calado.',
    'Acertou: a casa fica preenchida. Errou: a carta é descartada sem revelar onde era. Nos dois casos quem deu a dica compra outra.',
    'Não há turnos: cada um pode ter uma dica aberta por vez. A partida acaba quando as cartas ou o tempo acabam.',
  ],
  dicas: ['Comece pelas ligações mais óbvias: cada casa preenchida reduz as dúvidas.', 'Pense também nas outras linhas e colunas para a dica não servir a duas casas.'],
};
