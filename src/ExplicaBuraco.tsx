import { Carta } from './games/baralho/Carta';
import type { Naipe, Valor } from './games/baralho/Carta';
import { GradePassos, Rot, Surge } from './ExplicaTruco';
import type { PassoBaralho } from './ExplicaTruco';

const C = ({ n, v, verso }: { n?: Naipe; v?: Valor; verso?: boolean }) => <Carta naipe={n} valor={v} verso={verso} />;
const SEQ: Valor[] = ['3', '4', '5', '6', '7', '8', '9'];

const PASSOS: PassoBaralho[] = [
  {
    titulo: 'Trinca', sub: 'mesmo valor',
    texto: 'No mínimo 3 cartas do mesmo valor, de naipes diferentes.',
    palco: (<>
      <Surge de={0.05}><C n="heart" v="7" /></Surge><Surge de={0.2}><C n="spade" v="7" /></Surge>
      <Surge de={0.35}><C n="diamond" v="7" /></Surge><Surge de={0.5}><Rot bom>trinca</Rot></Surge>
    </>),
  },
  {
    titulo: 'Sequência', sub: 'mesmo naipe',
    texto: 'No mínimo 3 cartas seguidas do mesmo naipe. O Ás pode ser baixo ou alto.',
    palco: (<>
      <Surge de={0.05}><C n="heart" v="4" /></Surge><Surge de={0.2}><C n="heart" v="5" /></Surge>
      <Surge de={0.35}><C n="heart" v="6" /></Surge><Surge de={0.5}><Rot bom>sequência</Rot></Surge>
    </>),
  },
  {
    titulo: 'Canastra', sub: '7 ou mais cartas',
    texto: 'Limpa (sem curinga) vale +200; suja (com 2 ou joker) vale +100. Só 1 curinga por jogo.',
    palco: (<>
      {SEQ.map((v, i) => <Surge key={v} de={0.03 + i * 0.05}><C n="spade" v={v} /></Surge>)}
      <Surge de={0.45}><Rot bom>limpa +200</Rot></Surge>
      <Surge de={0.6}><Rot>suja: 1 curinga, +100</Rot></Surge>
    </>),
  },
  {
    titulo: 'Lixo', sub: 'pilha de descarte',
    texto: 'Em vez de comprar, pegue todo o lixo, se puder usar a carta de cima num jogo. Termine descartando 1 carta.',
    palco: (<>
      <Surge de={0.05}><C verso /><Rot>monte</Rot></Surge>
      <Surge de={0.25}><C n="club" v="9" /><Rot>lixo</Rot></Surge>
      <Surge de={0.5}><Rot bom>pegou o lixo!</Rot></Surge>
      <Surge de={0.7}><Rot ruim>descarte 1</Rot></Surge>
    </>),
  },
];

export function BuracoAnimado() {
  return <GradePassos passos={PASSOS} />;
}
