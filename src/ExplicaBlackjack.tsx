import { Carta } from './games/baralho/Carta';
import type { Naipe, Valor } from './games/baralho/Carta';
import { GradePassos, Rot, Surge } from './ExplicaTruco';
import type { PassoBaralho } from './ExplicaTruco';

const C = ({ n, v, verso }: { n?: Naipe; v?: Valor; verso?: boolean }) => <Carta naipe={n} valor={v} verso={verso} />;

const PASSOS: PassoBaralho[] = [
  {
    titulo: 'Aposte e receba', sub: 'antes da mão',
    texto: 'Faça sua aposta. Você recebe 2 cartas abertas; a banca, uma aberta e uma fechada.',
    palco: (<>
      <Surge de={0.05}><Rot>aposta 50</Rot></Surge>
      <Surge de={0.25}><C n="spade" v="1" /><C n="heart" v="king" /><Rot bom>você: 21</Rot></Surge>
      <Surge de={0.5}><C n="club" v="6" /><C verso /><Rot>banca</Rot></Surge>
    </>),
  },
  {
    titulo: 'Valores', sub: 'chegue perto de 21',
    texto: 'Ás vale 1 ou 11, figuras valem 10, as outras o número. Passou de 21, você estoura e perde.',
    palco: (<>
      <Surge de={0.05}><C n="spade" v="1" /><Rot>1 ou 11</Rot></Surge>
      <Surge de={0.3}><C n="heart" v="queen" /><Rot>10</Rot></Surge>
      <Surge de={0.55}><C n="diamond" v="7" /><Rot>7</Rot></Surge>
      <Surge de={0.75}><Rot ruim>22 estoura</Rot></Surge>
    </>),
  },
  {
    titulo: 'Sua vez', sub: 'pedir, parar, dobrar, dividir',
    texto: 'Pedir recebe uma carta; Parar mantém; Dobrar dobra a aposta e dá só 1 carta; Dividir separa um par em 2 mãos.',
    palco: (<>
      <Surge de={0.05}><Rot>＋ Pedir</Rot></Surge>
      <Surge de={0.25}><Rot>■ Parar</Rot></Surge>
      <Surge de={0.45}><Rot bom>×2 Dobrar</Rot></Surge>
      <Surge de={0.65}><C n="club" v="8" /><C n="heart" v="8" /><Rot>⇔ Dividir</Rot></Surge>
    </>),
  },
  {
    titulo: 'A banca joga', sub: 'compra até 17',
    texto: 'A banca vira a carta e compra até 17 ou mais. Ganhar paga 1:1; blackjack (Ás + 10) paga 3:2; empate devolve a aposta.',
    palco: (<>
      <Surge de={0.05}><C n="club" v="6" /><C n="diamond" v="queen" /><Rot>16: compra</Rot></Surge>
      <Surge de={0.35}><C n="heart" v="3" /><Rot>19: para</Rot></Surge>
      <Surge de={0.6}><Rot bom>21 vence 19</Rot></Surge>
      <Surge de={0.8}><Rot bom>blackjack 3:2</Rot></Surge>
    </>),
  },
];

export function BlackjackAnimado() {
  return <GradePassos passos={PASSOS} />;
}
