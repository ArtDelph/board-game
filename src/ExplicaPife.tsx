import { Carta } from './games/baralho/Carta';
import type { Naipe, Valor } from './games/baralho/Carta';
import { GradePassos, Rot, Surge } from './ExplicaTruco';
import type { PassoBaralho } from './ExplicaTruco';

const C = ({ n, v, verso }: { n?: Naipe; v?: Valor | 'joker_red'; verso?: boolean }) => <Carta naipe={n} valor={v} verso={verso} />;

const PASSOS: PassoBaralho[] = [
  {
    titulo: 'Sua vez', sub: 'comprar e descartar',
    texto: 'Compre a carta de cima do monte ou do descarte e depois descarte uma. A mão volta a ter 9 cartas.',
    palco: (<>
      <Surge de={0.05}><C verso /><Rot>monte</Rot></Surge>
      <Surge de={0.25}><C n="heart" v="9" /><Rot>ou descarte</Rot></Surge>
      <Surge de={0.5}><C n="club" v="4" /><Rot ruim>descartar</Rot></Surge>
    </>),
  },
  {
    titulo: 'Trinca', sub: 'mesmo valor',
    texto: 'Três cartas do mesmo valor, cada uma de um naipe diferente.',
    palco: (<>
      <Surge de={0.05}><C n="spade" v="7" /></Surge>
      <Surge de={0.25}><C n="heart" v="7" /></Surge>
      <Surge de={0.45}><C n="diamond" v="7" /><Rot bom>trinca</Rot></Surge>
    </>),
  },
  {
    titulo: 'Sequência', sub: 'mesmo naipe',
    texto: 'Três cartas seguidas do mesmo naipe. O curinga substitui uma carta (no máximo um por jogo).',
    palco: (<>
      <Surge de={0.05}><C n="club" v="5" /></Surge>
      <Surge de={0.25}><C v="joker_red" /><Rot>curinga</Rot></Surge>
      <Surge de={0.45}><C n="club" v="7" /><Rot bom>5-6-7</Rot></Surge>
    </>),
  },
  {
    titulo: 'Bater', sub: '3 jogos + descarte',
    texto: 'Com 9 cartas em 3 jogos, descarte a 10ª e bata. Os rivais somam pontos das sobras; menos pontos vence.',
    palco: (<>
      <Surge de={0.05}><Rot bom>3 jogos</Rot></Surge>
      <Surge de={0.3}><Rot bom>BATEU!</Rot></Surge>
      <Surge de={0.55}><Rot ruim>rivais +pontos</Rot></Surge>
    </>),
  },
];

export function PifeAnimado() {
  return <GradePassos passos={PASSOS} />;
}
