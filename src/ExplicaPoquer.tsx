import { Carta } from './games/baralho/Carta';
import type { Naipe, Valor } from './games/baralho/Carta';
import { GradePassos, Rot, Surge } from './ExplicaTruco';
import type { PassoBaralho } from './ExplicaTruco';

const C = ({ n, v, verso }: { n?: Naipe; v?: Valor; verso?: boolean }) => <Carta naipe={n} valor={v} verso={verso} />;

const PASSOS: PassoBaralho[] = [
  {
    titulo: 'Suas cartas', sub: 'pré-flop',
    texto: 'Cada um recebe 2 cartas fechadas. Os dois jogadores depois do botão pagam as blinds e a primeira rodada de apostas começa.',
    palco: (<>
      <Surge de={0.05}><C n="spade" v="1" /></Surge><Surge de={0.15}><C n="heart" v="1" /></Surge>
      <Surge de={0.35}><Rot>blinds 10/20</Rot></Surge><Surge de={0.55}><Rot bom>pagar 20</Rot></Surge>
    </>),
  },
  {
    titulo: 'Flop, turn e river', sub: 'cartas comunitárias',
    texto: 'Três cartas abertas (flop), depois a 4ª (turn) e a 5ª (river), com uma rodada de apostas entre cada uma.',
    palco: (<>
      <Surge de={0.05}><C n="spade" v="king" /></Surge><Surge de={0.12}><C n="club" v="7" /></Surge><Surge de={0.19}><C n="heart" v="1" /></Surge>
      <Surge de={0.4}><C n="diamond" v="1" /><Rot>turn</Rot></Surge>
      <Surge de={0.65}><C n="spade" v="2" /><Rot>river</Rot></Surge>
    </>),
  },
  {
    titulo: 'Sua vez', sub: 'ações',
    texto: 'Passar se ninguém apostou, pagar para igualar, aumentar, all-in com tudo, ou desistir e largar a mão.',
    palco: (<>
      <Surge de={0.05}><Rot>Passar</Rot></Surge><Surge de={0.2}><Rot>Pagar 40</Rot></Surge>
      <Surge de={0.4}><Rot bom>Aumentar</Rot></Surge><Surge de={0.6}><Rot bom>All-in</Rot></Surge><Surge de={0.8}><Rot ruim>Desistir</Rot></Surge>
    </>),
  },
  {
    titulo: 'Showdown', sub: 'melhor mão ganha',
    texto: 'Cada um usa a melhor combinação de 5 entre as 7 cartas. Empate divide o pote.',
    palco: (<>
      <Surge de={0.05}><C n="spade" v="1" /><Rot bom>trinca de ases</Rot></Surge>
      <Surge de={0.3}><C n="heart" v="1" /></Surge>
      <Surge de={0.55}><C n="club" v="king" /><Rot>par de reis</Rot></Surge>
      <Surge de={0.75}><C n="heart" v="king" /></Surge>
    </>),
  },
];

export function PoquerAnimado() {
  return <GradePassos passos={PASSOS} />;
}
