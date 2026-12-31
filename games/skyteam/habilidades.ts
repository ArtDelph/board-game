/** Cartas de habilidade (texto oficial: Flight Log p. 2 e Dized). A estrela do cenário diz quantas escolher. */
export type Habilidade = 'adaptacao' | 'antecipacao' | 'controle' | 'maestria' | 'sincronizacao' | 'equipe';

export const HABILIDADES: { id: Habilidade; nome: string; texto: string }[] = [
  { id: 'adaptacao', nome: 'Adaptação', texto: 'Uma vez por partida, cada um pode virar um dado não usado para o lado oposto.' },
  { id: 'antecipacao', nome: 'Antecipação', texto: 'Em cada rodada, antes do 1º dado, quem começa pode rerrolar um dos seus.' },
  { id: 'controle', nome: 'Controle', texto: 'Dois dados iguais no Eixo dão um café.' },
  { id: 'maestria', nome: 'Maestria', texto: 'Dois dados iguais nos Motores dão uma ficha de rerrolagem, se houver disponível.' },
  { id: 'sincronizacao', nome: 'Sincronização', texto: 'Com um dado no Trem e um nos Flapes, o copiloto rola o dado de tráfego e o põe em qualquer espaço livre, de qualquer cor.' },
  { id: 'equipe', nome: 'Trabalho em equipe', texto: 'Uma vez por rodada, um põe um dado na carta, o outro também, e os dois trocam os valores.' },
];
