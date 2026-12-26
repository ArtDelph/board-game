export const ajudaGrampo = {
  objetivo: 'Transmita códigos para a sua equipe sem que a outra decifre. Duas interceptações vencem; dois erros da própria equipe perdem.',
  passos: [
    'Montem duas equipes, a Linha Vermelha e a Linha Azul, com pelo menos 2 pessoas cada.',
    'Cada equipe recebe 4 palavras secretas, numeradas de 1 a 4. A outra equipe não as vê.',
    'A cada rodada, uma pessoa de cada equipe é o codificador: recebe um código de 3 números diferentes e escreve 3 dicas, na ordem do código.',
    'A dica não pode ser uma das palavras secretas da própria equipe.',
    'A equipe (menos o codificador) tenta acertar o próprio código. Errou, conta um erro.',
    'A partir da 2ª rodada, a adversária também tenta interceptar o código, olhando as dicas antigas de cada número.',
    'Com 2 interceptações a equipe vence; com 2 erros, perde.',
    'Se ninguém fechar em 8 rodadas, ou se as duas fecharem juntas, vence quem tiver mais interceptações menos erros. Igual? Empate.',
    'Se o tempo acabar, quem não transmitiu ou não decifrou erra a rodada; interceptação em branco não pontua.',
  ],
  dicas: [
    'Codificador: dica óbvia demais entrega o número para quem está ouvindo.',
    'Todos ouvem a conversa: combinem o palpite sem dizer as palavras secretas em voz alta nem no chat.',
  ],
};
