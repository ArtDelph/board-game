import { Carta } from './games/baralho/Carta';
import type { Naipe, Valor } from './games/baralho/Carta';
import { GradePassos, Surge, Rot, type PassoBaralho } from './ExplicaTruco';

const C = ({ n, v, verso }: { n?: Naipe; v?: Valor; verso?: boolean }) => <Carta naipe={n} valor={v} verso={verso} />;

const PASSOS: PassoBaralho[] = [
  {
    titulo: 'Manilhas fixas', sub: 'as 4 mais fortes',
    texto: 'Zap (4 de paus), 7 de copas, Espadilha (A de espadas) e 7 de ouros, nessa ordem. Depois 3, 2, A, K, J, Q, 7, 6, 5, 4.',
    palco: (<>
      <Surge de={0.03}><C n="club" v="4" /><Rot bom>Zap</Rot></Surge>
      <Surge de={0.2}><C n="heart" v="7" /></Surge>
      <Surge de={0.37}><C n="spade" v="1" /><Rot bom>Espadilha</Rot></Surge>
      <Surge de={0.54}><C n="diamond" v="7" /></Surge>
      <Surge de={0.72}><C n="heart" v="3" /></Surge>
    </>),
  },
  {
    titulo: 'Uma rodada', sub: 'mão vale 2',
    texto: 'Cada um joga uma carta; a mais forte vence. Quem ganha 2 rodadas leva a mão (2 pontos). Empate (cangou): decide a outra rodada.',
    palco: (<>
      <Surge de={0.05}><C n="spade" v="king" /><Rot>você</Rot></Surge>
      <Surge de={0.25}><C n="club" v="5" /><Rot>rival</Rot></Surge>
      <Surge de={0.45}><C n="spade" v="1" /><Rot bom>vence!</Rot></Surge>
      <Surge de={0.65}><C verso /><Rot>coberta</Rot></Surge>
    </>),
  },
  {
    titulo: 'Pedir truco', sub: '4 > 6 > 10 > 12',
    texto: 'Na sua vez, grite Truco (4). O rival aceita, corre (você leva 2) ou aumenta: Seis, Dez, Doze.',
    palco: (<>
      <Surge de={0.05} ate={0.45}><Rot bom>TRUCO! (4)</Rot></Surge>
      <Surge de={0.3} ate={0.7}><Rot>Aceito</Rot></Surge>
      <Surge de={0.5} ate={0.9}><Rot ruim>Seis!</Rot></Surge>
      <Surge de={0.7}><Rot>Corro</Rot></Surge>
    </>),
  },
  {
    titulo: 'Mão de dez', sub: 'com 10 pontos',
    texto: 'Sua dupla vê as cartas do parceiro e decide: jogar valendo 4 ou correr (2 pontos ao rival). Os dois com 10: mão de ferro, vale 2, sem truco.',
    palco: (<>
      <Surge de={0.03}><Rot bom>10 pontos</Rot></Surge>
      <Surge de={0.2}><C n="club" v="4" /><Rot>parceiro</Rot></Surge>
      <Surge de={0.4}><C n="diamond" v="7" /></Surge>
      <Surge de={0.6}><Rot>Jogar (4)</Rot></Surge>
      <Surge de={0.75}><Rot ruim>ou correr</Rot></Surge>
    </>),
  },
];

export function TrucoMineiroAnimado() {
  return <GradePassos passos={PASSOS} />;
}
