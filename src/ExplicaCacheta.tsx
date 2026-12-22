import { Carta } from './games/baralho/Carta';
import type { Naipe, Valor } from './games/baralho/Carta';
import { GradePassos, Rot, Surge } from './ExplicaTruco';
import type { PassoBaralho } from './ExplicaTruco';

const C = ({ n, v, verso }: { n?: Naipe; v?: Valor; verso?: boolean }) => <Carta naipe={n} valor={v} verso={verso} />;

const PASSOS: PassoBaralho[] = [
  {
    titulo: 'Jogos', sub: 'trinca e sequência',
    texto: 'Trinca: 3 ou 4 cartas do mesmo valor, naipes diferentes. Sequência: 3 ou mais cartas seguidas do mesmo naipe.',
    palco: (<>
      <Surge de={0.05}><C n="heart" v="7" /></Surge><Surge de={0.12}><C n="spade" v="7" /></Surge><Surge de={0.19}><C n="club" v="7" /></Surge>
      <Surge de={0.3}><Rot bom>trinca</Rot></Surge>
      <Surge de={0.45}><C n="diamond" v="4" /></Surge><Surge de={0.52}><C n="diamond" v="5" /></Surge><Surge de={0.59}><C n="diamond" v="6" /></Surge>
      <Surge de={0.7}><Rot bom>sequência</Rot></Surge>
    </>),
  },
  {
    titulo: 'Comprar', sub: 'monte ou descarte',
    texto: 'Na sua vez, compre 1 carta: a do topo do monte (virada) ou a do descarte. Você fica com 10 cartas.',
    palco: (<>
      <Surge de={0.05}><C verso /><Rot>monte</Rot></Surge>
      <Surge de={0.3}><C n="club" v="queen" /><Rot>descarte</Rot></Surge>
      <Surge de={0.55}><Rot bom>10 cartas</Rot></Surge>
    </>),
  },
  {
    titulo: 'Descartar', sub: 'fechar a vez',
    texto: 'Escolha 1 carta que não ajuda e jogue no descarte. Volta a ter 9 cartas e passa a vez.',
    palco: (<>
      <Surge de={0.05}><C n="spade" v="2" /><Rot ruim>sobra</Rot></Surge>
      <Surge de={0.35}><Rot>vai ao descarte</Rot></Surge>
      <Surge de={0.65}><Rot bom>9 cartas</Rot></Surge>
    </>),
  },
  {
    titulo: 'Bater', sub: 'vencer a partida',
    texto: 'Se as 9 cartas (ex.: 3+3+3, 4+5 ou 3+6) formam só jogos, descarte a 10ª e bata. Curinga substitui qualquer carta.',
    palco: (<>
      <Surge de={0.05}><Rot>3 + 3 + 3</Rot></Surge>
      <Surge de={0.3}><Rot>4 + 5</Rot></Surge>
      <Surge de={0.5}><C n="heart" v="king" /><Rot>curinga</Rot></Surge>
      <Surge de={0.7}><Rot bom>BATI!</Rot></Surge>
    </>),
  },
];

export function CachetaAnimado() {
  return <GradePassos passos={PASSOS} />;
}
