/**
 * Campanha "Oficial": a mecânica das missões numeradas do Bomb Busters, com nomes e textos nossos.
 * Fontes e números que faltam: docs/bombbusters.md.
 */

/** [fios no painel, valores revelados como candidatos]. */
export type Cor = [number, number];

export interface Regras {
  /** 9/16: três números em ordem; quantos do anterior precisam sair. */
  ordem?: 2 | 4;
  /** 10: relógio (minutos com 2 / com 3+) e vez livre. */
  relogio?: [number, number];
  /** 11: um número sorteado explode como desencapado. */
  mortal?: boolean;
  /** 12: carta de número trancando cada equipamento. */
  trancado?: boolean;
  /** 13: os três desencapados são cortados juntos. */
  triplo?: boolean;
  /** 14: quem comanda explode no primeiro erro. */
  novato?: boolean;
  /** 15: equipamentos virados para baixo. */
  caixaFechada?: boolean;
  /** 17: fichas de quem comanda são sempre falsas. */
  mentiroso?: boolean;
  /** 18: radar escolhe o número; quem está na vez escolhe quem corta. */
  radarGuia?: boolean;
  /** 20/35: um fio marcado com X por suporte, fora de ordem. */
  marcadoX?: 'qualquer' | 'travado';
  /** Ficha mostra par/ímpar ou quantidade. */
  ficha?: 'paridade' | 'contagem';
  /** 22: fichas do que não se tem; presente depois dos 2 primeiros enrolados. */
  negativas?: boolean;
  /** 23/39: quatro fios do número aberto de uma vez. */
  juntos?: 'equipamento' | 'numeros';
  /** 25: ninguém fala números. */
  calado?: boolean;
  /** 26: cartas de número abertas, uma por corte. */
  grade?: boolean;
  /** 27: fichas sorteadas escolhidas depois dos 2 primeiros enrolados. */
  leilao?: boolean;
  /** 28: quem comanda sem detector nem equipamento, e erra uma vez só. */
  desastrado?: boolean;
  /** 29: aposta do colega à direita. */
  palpite?: boolean;
  /** 31: cada um escolhe uma restrição; 32: comum, trocada por quem comanda; 37: comum, troca ao completar; 34: secreta. */
  restricao?: 'propria' | 'capitao' | 'completar' | 'secreta';
  /** 36: cinco números em ordem, a seta muda de ponta. */
  seta?: boolean;
  /** 38: um fio de quem comanda virado ao contrário. */
  virado?: boolean;
  /** 41: enrolados são armadilhas cortadas uma a uma. */
  armadilhas?: boolean;
  /** Fichas iniciais sorteadas em vez de escolhidas. */
  fichaSorteada?: boolean;
  /** Quem comanda não põe ficha inicial ('dois' = só com 2 na mesa). */
  capitaoSemFicha?: 'sempre' | 'dois';
  semFichaInicial?: boolean;
  semDetector?: boolean;
  semEquip?: boolean;
  /** Números de equipamento que não entram. */
  fora?: number[];
}

export interface Oficial extends Regras {
  n: number;
  nome: string;
  texto: string;
  azul: number;
  amarelo: Cor;
  vermelho: Cor;
  amarelo2?: Cor;
  vermelho2?: Cor;
  min?: number;
}

const o = (n: number, nome: string, azul: number, amarelo: Cor, vermelho: Cor, texto: string, x: Partial<Oficial> = {}): Oficial =>
  ({ n, nome, azul, amarelo, vermelho, texto, ...x });
const Z: Cor = [0, 0];
const um: Cor = [1, 1], dois: Cor = [2, 2], tres: Cor = [3, 3], q: Cor = [4, 4];
const d3: Cor = [2, 3], m2: Cor = [1, 2], m3: Cor = [1, 3];

export const OFICIAIS: Oficial[] = [
  o(1, 'Primeiro dia', 6, Z, Z, 'Só fios comuns, de 1 a 6. Corte em dupla e sozinho.'),
  o(2, 'Fios que se enrolam', 8, dois, Z, 'Entram 2 fios enrolados: qualquer um combina com qualquer um.'),
  o(3, 'Primeiro susto', 10, Z, um, 'Um desencapado. Equipamentos entram na bancada.', { fora: [11, 12] }),
  o(4, 'Primeiro chamado', 12, dois, um, 'O painel inteiro, de 1 a 12.', { amarelo2: q }),
  o(5, 'Campo minado', 12, d3, um, 'Enrolados incertos: 2 entre 3 números.', { vermelho2: dois }),
  o(6, 'Nó cego', 12, q, um, 'Quatro enrolados.', { vermelho2: dois }),
  o(7, 'Último dia de aula', 12, Z, m2, 'Um desencapado, e só se sabe que é um entre dois (três com 2 na mesa).', { vermelho2: m3 }),
  o(8, 'Prova final', 12, d3, m2, 'Tudo do treinamento junto.', { amarelo2: q, vermelho2: m3 }),
  o(9, 'Fila de prioridade', 12, dois, um, 'Três números saem em ordem: só se mexe no seguinte com 2 do anterior cortados.', { ordem: 2, amarelo2: q, vermelho2: dois }),
  o(10, 'Contra o relógio', 12, q, um, 'Há um relógio e não há ordem de vez: quem gritar "Corto!" joga (ninguém duas seguidas).', { relogio: [12, 15], fora: [11] }),
  o(11, 'Azul traiçoeiro', 12, dois, Z, 'Um número azul sorteado explode como desencapado. Quem comanda não dá ficha inicial.', { mortal: true, amarelo2: q, capitaoSemFicha: 'sempre' }),
  o(12, 'Papelada', 12, q, um, 'Cada equipamento tem uma segunda tranca: cortem 2 do número dele e 2 do número da carta em cima.', { trancado: true, vermelho2: dois }),
  o(13, 'Três de uma vez', 12, Z, tres, 'Três desencapados, um para cada pessoa a partir de quem comanda (com 2 na mesa, quem comanda fica com dois). Na vez, apontem os três juntos; errar um explode. Fichas iniciais sorteadas.', { triplo: true, fichaSorteada: true, capitaoSemFicha: 'dois' }),
  o(14, 'Novato em campo', 12, d3, dois, 'Quem comanda é novato: se errar um corte em dupla, explode. E não usa o Estabilizador.', { novato: true, amarelo2: q, vermelho2: tres }),
  o(15, 'Maleta trocada', 12, Z, m3, 'Equipamentos virados: cada número aberto que sair inteiro revela um, pronto para usar.', { caixaFechada: true, vermelho2: d3 }),
  o(16, 'Prioridade total', 12, d3, um, 'Três números em ordem: os 4 do anterior antes de mexer no seguinte.', { ordem: 4, amarelo2: q, vermelho2: dois }),
  o(17, 'Conversa fiada', 12, Z, d3, 'As fichas de quem comanda mentem: dizem o que o fio NÃO é. Essa pessoa não usa detector nem equipamento.', { mentiroso: true, vermelho2: tres }),
  o(18, 'Radar morcego', 12, Z, dois, 'Sem fichas iniciais. A cada vez abre-se um número, o radar responde e quem está na vez escolhe quem vai cortá-lo.', { radarGuia: true, semFichaInicial: true, semEquip: true, vermelho2: tres }),
  o(20, 'O fio do lobo', 12, dois, dois, 'O último fio de cada suporte fica fora de ordem, marcado com X. Equipamentos não o alcançam.', { marcadoX: 'qualquer', fora: [2], amarelo2: q, vermelho2: d3 }),
  o(21, 'Par ou ímpar', 12, Z, m2, 'As fichas só dizem se o número é par ou ímpar.', { ficha: 'paridade', vermelho2: dois }),
  o(22, 'Pelo avesso', 12, q, um, 'Cada um mostra 2 números que não tem. Saindo 2 enrolados, cada um dá uma ficha a quem está à esquerda.', { negativas: true }),
  o(23, 'Sem bagagem', 12, Z, m3, 'Os 4 fios do número aberto saem juntos, por identificação. Os equipamentos chegam só depois, e um se perde a cada rodada.', { juntos: 'equipamento', semEquip: true, vermelho2: d3 }),
  o(24, 'Conta certa', 12, Z, dois, 'As fichas dizem quantas vezes aquele número aparece no suporte (×1, ×2, ×3).', { ficha: 'contagem', vermelho2: tres }),
  o(25, 'Orelhas em pé', 12, Z, dois, 'Proibido falar números em voz alta. Falou, o medidor anda (usem o botão: o jogo não ouve).', { calado: true, vermelho2: tres }),
  o(26, 'Fala do lobo', 12, Z, dois, 'Os 12 números ficam abertos: cada corte usa e vira um deles. Sem abertos, desviram.', { grade: true, fora: [10] }),
  o(27, 'Massinha', 12, q, um, 'Sem detector duplo. Saindo 2 enrolados, fichas sorteadas são escolhidas uma a uma.', { leilao: true, semDetector: true, fora: [7], capitaoSemFicha: 'dois' }),
  o(28, 'Chefe desastrado', 12, q, dois, 'Quem comanda não tem detector nem equipamento, e explode se errar um corte em dupla.', { desastrado: true, vermelho2: tres }),
  o(29, 'Palpite do vizinho', 12, Z, tres, 'Quem está à direita põe um número virado. Se o corte foi daquele número, o medidor anda.', { palpite: true, capitaoSemFicha: 'dois' }),
  o(31, 'Uma mão amarrada', 12, Z, d3, 'Cada um escolhe uma restrição. Quem não conseguir cumprir no começo da vez fica livre dela.', { restricao: 'propria' }),
  o(32, 'Trote', 12, Z, dois, 'Uma restrição vale para todos; quem comanda pode trocá-la no começo de cada vez.', { restricao: 'capitao', vermelho2: tres }),
  o(33, 'Cassino', 12, Z, d3, 'Fichas de par ou ímpar.', { ficha: 'paridade', vermelho2: tres }),
  o(34, 'Elo fraco', 12, Z, um, 'Alguém tem uma restrição secreta. Acusem certo para liberar os detectores; errar custa.', { restricao: 'secreta', min: 3 }),
  o(35, 'Fio solteiro', 12, q, d3, 'Um fio azul por suporte, marcado com X, só sai depois dos 4 enrolados.', { marcadoX: 'travado', fora: [2], vermelho2: tres }),
  o(36, 'Entre as palmeiras', 12, dois, m3, 'Cinco números em fila saem na ordem da seta; a cada um resolvido ela pode mudar de ponta.', { seta: true, amarelo2: q, vermelho2: d3 }),
  o(37, 'Coringa', 12, Z, dois, 'A restrição comum muda a cada número completo.', { restricao: 'completar', vermelho2: tres }),
  o(38, 'Ponto de vista', 12, Z, dois, 'Um fio de quem comanda está virado para os outros. Só essa pessoa o corta, sem ajuda; errar explode.', { virado: true, vermelho2: tres }),
  o(39, 'Os quatro nobres', 12, q, d3, 'Sem equipamentos. Os 4 fios do número aberto saem juntos; a cada rodada some uma carta do monte que viraria fichas.', { juntos: 'numeros', semEquip: true, fichaSorteada: true, vermelho2: tres }),
  o(40, 'Duto de ar', 12, Z, tres, 'Fichas de quantidade (×1, ×2, ×3).', { ficha: 'contagem', capitaoSemFicha: 'dois' }),
  o(41, 'Passos armadilha', 12, q, m3, 'Cada um esconde um enrolado-armadilha, apontado um a um. O medidor começa a um erro do fim; achar uma armadilha o afasta.', { armadilhas: true, fichaSorteada: true, fora: [13], amarelo2: dois, vermelho2: d3 }),
];

export const PRIMEIRO_ID = 100;
export const oficial = (n: number) => OFICIAIS.find((x) => x.n === n)!;

/** Para que serve cada carta da bancada. `quando`: a qualquer hora, na vez ou no começo dela. */
export const CARTAS: Record<number, { nome: string; texto: string; quando: 'sempre' | 'vez' }> = {
  1: { nome: 'Etiqueta ≠', texto: 'Marque 2 fios seus, vizinhos, que são diferentes.', quando: 'sempre' },
  2: { nome: 'Rádios de troca', texto: 'Troque um fio seu por um de um colega.', quando: 'sempre' },
  3: { nome: 'Detector triplo', texto: 'No corte, aponte 3 fios do mesmo suporte.', quando: 'vez' },
  4: { nome: 'Bilhete', texto: 'Ponha uma ficha num fio azul seu.', quando: 'sempre' },
  5: { nome: 'Superdetector', texto: 'No corte, aponte um suporte inteiro.', quando: 'vez' },
  6: { nome: 'Volta-ponteiro', texto: 'O medidor volta um passo.', quando: 'sempre' },
  7: { nome: 'Pilhas reservas', texto: 'Devolve o detector duplo a até 2 pessoas.', quando: 'sempre' },
  8: { nome: 'Radar geral', texto: 'Diga um número: cada suporte responde se tem.', quando: 'sempre' },
  9: { nome: 'Estabilizador', texto: 'Antes do corte: se errar, o medidor não anda e nem um desencapado explode.', quando: 'vez' },
  10: { nome: 'Raio X ou Y', texto: 'No corte, diga 2 valores que você tem.', quando: 'vez' },
  11: { nome: 'Cafezinho', texto: 'Passe a vez e escolha quem joga.', quando: 'vez' },
  12: { nome: 'Etiqueta =', texto: 'Marque 2 fios seus, vizinhos, que são iguais.', quando: 'sempre' },
  13: { nome: 'Fundo falso', texto: 'Põe mais 2 equipamentos na bancada (abre com 2 enrolados cortados).', quando: 'sempre' },
};

export interface Restricao { texto: string; vale?: (v: number) => boolean }
export const RESTRICOES: Record<string, Restricao> = {
  A: { texto: 'Só corta números pares.', vale: (v) => v % 2 === 0 },
  B: { texto: 'Só corta números ímpares.', vale: (v) => v % 2 === 1 },
  C: { texto: 'Só corta de 1 a 6.', vale: (v) => v <= 6 },
  D: { texto: 'Só corta de 7 a 12.', vale: (v) => v >= 7 },
  E: { texto: 'Só corta de 4 a 9.', vale: (v) => v >= 4 && v <= 9 },
  F: { texto: 'Não corta de 4 a 9.', vale: (v) => v < 4 || v > 9 },
  G: { texto: 'Sem equipamentos nem detector.' },
  H: { texto: 'Erro não deixa ficha, e não se aponta fio com ficha.' },
  I: { texto: 'Não aponta o fio mais à direita de um suporte.' },
  J: { texto: 'Não aponta o fio mais à esquerda de um suporte.' },
  K: { texto: 'Não corta sozinho.' },
  L: { texto: 'Erro anda 2 no medidor.' },
};
