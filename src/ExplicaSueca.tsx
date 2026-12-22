import { Carta } from './games/baralho/Carta';
import type { Naipe, Valor } from './games/baralho/Carta';
import { GradePassos, Rot, Surge } from './ExplicaTruco';
import type { PassoBaralho } from './ExplicaTruco';

const C = ({ n, v, verso }: { n?: Naipe; v?: Valor; verso?: boolean }) => <Carta naipe={n} valor={v} verso={verso} />;
const ORDEM: [Valor, string][] = [['1', '11'], ['7', '10'], ['king', '4'], ['jack', '3'], ['queen', '2'], ['6', '0'], ['5', '0'], ['4', '0'], ['3', '0'], ['2', '0']];

const PASSOS: PassoBaralho[] = [
  {
    titulo: 'Ordem e pontos', sub: 'da mais forte à mais fraca',
    texto: 'Ás, 7, Rei, Valete, Dama, 6, 5, 4, 3, 2. Valem: Ás 11, 7 10, Rei 4, Valete 3, Dama 2 (120 no total).',
    palco: (<>{ORDEM.map(([v, p], i) => <Surge key={v} de={0.03 + i * 0.05}><C n="spade" v={v} /><Rot bom={p !== '0'}>{p}</Rot></Surge>)}</>),
  },
  {
    titulo: 'Trunfo', sub: 'última carta do distribuidor',
    texto: 'A carta virada no fim da distribuição define o naipe do trunfo, que vence os outros naipes.',
    palco: (<>
      <Surge de={0.05}><C verso /><Rot>10 cartas cada</Rot></Surge>
      <Surge de={0.3}><C n="heart" v="5" /><Rot bom>trunfo ♥</Rot></Surge>
    </>),
  },
  {
    titulo: 'Uma vaza', sub: 'assistir ao naipe',
    texto: 'Responda com o naipe da primeira carta. Sem ele, jogue qualquer uma. Maior trunfo ganha; sem trunfo, a maior do naipe.',
    palco: (<>
      <Surge de={0.05}><C n="spade" v="king" /><Rot>abre ♠</Rot></Surge>
      <Surge de={0.22}><C n="spade" v="3" /><Rot>assiste ♠</Rot></Surge>
      <Surge de={0.4}><C n="heart" v="2" /><Rot bom>sem ♠: trunfo</Rot></Surge>
      <Surge de={0.58}><C n="spade" v="1" /><Rot>assiste ♠</Rot></Surge>
    </>),
  },
  {
    titulo: 'Fim da mão', sub: 'após 10 vazas',
    texto: 'Soma-se os pontos das vazas de cada dupla: 61 a 90 vale 1 vitória, 91 a 119 vale 2, 120 vale 4.',
    palco: (<>
      <Surge de={0.05}><Rot>61–90</Rot><Rot bom>1 vitória</Rot></Surge>
      <Surge de={0.3}><Rot>91–119</Rot><Rot bom>2 vitórias</Rot></Surge>
      <Surge de={0.55}><Rot>120</Rot><Rot bom>4 vitórias</Rot></Surge>
    </>),
  },
];

export function SuecaAnimado() {
  return <GradePassos passos={PASSOS} />;
}
