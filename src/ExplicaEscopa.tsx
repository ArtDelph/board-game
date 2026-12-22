import { Carta } from './games/baralho/Carta';
import type { Naipe, Valor } from './games/baralho/Carta';
import { GradePassos, Rot, Surge } from './ExplicaTruco';
import type { PassoBaralho } from './ExplicaTruco';

const C = ({ n, v, verso }: { n?: Naipe; v?: Valor; verso?: boolean }) => <Carta naipe={n} valor={v} verso={verso} />;

const PASSOS: PassoBaralho[] = [
  {
    titulo: 'Valores', sub: '40 cartas',
    texto: 'Sem 8, 9 e 10: Valete vale 8, Dama 9 e Rei 10. Cada um recebe 3 cartas e 4 ficam abertas na mesa.',
    palco: (<>
      <Surge de={0.05}><C n="club" v="jack" /><Rot>8</Rot></Surge>
      <Surge de={0.2}><C n="heart" v="queen" /><Rot>9</Rot></Surge>
      <Surge de={0.35}><C n="spade" v="king" /><Rot>10</Rot></Surge>
      <Surge de={0.5}><C verso /><Rot>3 na mão</Rot></Surge>
    </>),
  },
  {
    titulo: 'Capturar por igual', sub: 'valor igual é obrigatório',
    texto: 'Se há na mesa uma carta do mesmo valor da sua, você a captura.',
    palco: (<>
      <Surge de={0.03}><C n="heart" v="4" /><C n="club" v="6" /><Rot>mesa</Rot></Surge>
      <Surge de={0.3}><C n="spade" v="6" /><Rot>sua carta</Rot></Surge>
      <Surge de={0.55}><Rot bom>captura o 6</Rot></Surge>
    </>),
  },
  {
    titulo: 'Capturar por soma', sub: 'sem igual',
    texto: 'Sem carta igual, capture cartas da mesa cuja soma seja o valor da sua. Sem captura, a carta fica na mesa.',
    palco: (<>
      <Surge de={0.03}><C n="diamond" v="3" /><C n="club" v="4" /><Rot>3 + 4</Rot></Surge>
      <Surge de={0.3}><C n="spade" v="7" /><Rot>sua carta</Rot></Surge>
      <Surge de={0.55}><Rot bom>captura os dois</Rot></Surge>
    </>),
  },
  {
    titulo: 'Escopa e pontos', sub: 'fim da mão',
    texto: 'Limpar a mesa é 1 ponto (escopa). No fim: mais cartas, mais ouros, 7 de ouros e primiera valem 1 cada. Alvo padrão: 11.',
    palco: (<>
      <Surge de={0.05}><Rot bom>Escopa +1</Rot></Surge>
      <Surge de={0.25}><C n="diamond" v="7" /><Rot bom>7 de ouros +1</Rot></Surge>
      <Surge de={0.5}><Rot>Cartas +1</Rot><Rot>Ouros +1</Rot><Rot>Primiera +1</Rot></Surge>
    </>),
  },
];

export function EscopaAnimado() {
  return <GradePassos passos={PASSOS} />;
}
