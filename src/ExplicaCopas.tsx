import { Carta } from './games/baralho/Carta';
import type { Naipe, Valor } from './games/baralho/Carta';
import { GradePassos, Rot, Surge } from './ExplicaTruco';
import type { PassoBaralho } from './ExplicaTruco';

const C = ({ n, v, verso }: { n?: Naipe; v?: Valor; verso?: boolean }) => <Carta naipe={n} valor={v} verso={verso} />;

const PASSOS: PassoBaralho[] = [
  {
    titulo: 'Passe 3 cartas', sub: 'esquerda, direita, frente, sem passar',
    texto: 'Antes de jogar, escolha 3 cartas ruins e passe a um vizinho. A direção muda a cada mão.',
    palco: (<>
      <Surge de={0.05}><C n="spade" v="queen" /><Rot ruim>passe!</Rot></Surge>
      <Surge de={0.25}><C n="heart" v="1" /><Rot ruim>passe!</Rot></Surge>
      <Surge de={0.45}><C n="club" v="king" /><Rot ruim>passe!</Rot></Surge>
      <Surge de={0.65}><C verso /><Rot bom>recebe 3</Rot></Surge>
    </>),
  },
  {
    titulo: 'Evite pontos', sub: 'cada um por si',
    texto: 'Cada copa vale 1 ponto e a dama de espadas 13. Menos pontos é melhor.',
    palco: (<>
      <Surge de={0.05}><C n="heart" v="5" /><Rot ruim>1</Rot></Surge>
      <Surge de={0.3}><C n="heart" v="king" /><Rot ruim>1</Rot></Surge>
      <Surge de={0.55}><C n="spade" v="queen" /><Rot ruim>13</Rot></Surge>
    </>),
  },
  {
    titulo: 'Uma vaza', sub: 'assistir ao naipe',
    texto: 'Responda com o naipe da primeira carta. Ganha a maior desse naipe e leva os pontos da vaza.',
    palco: (<>
      <Surge de={0.05}><C n="club" v="2" /><Rot>abre ♣</Rot></Surge>
      <Surge de={0.22}><C n="club" v="9" /><Rot>assiste ♣</Rot></Surge>
      <Surge de={0.4}><C n="heart" v="3" /><Rot>sem ♣: descarta</Rot></Surge>
      <Surge de={0.58}><C n="club" v="queen" /><Rot bom>leva</Rot></Surge>
    </>),
  },
  {
    titulo: 'Atirar na lua', sub: 'levar tudo',
    texto: 'Quem pegar todas as copas e a dama de espadas fica com 0 e os outros três somam 26 cada.',
    palco: (<>
      <Surge de={0.05}><Rot>26 pontos</Rot></Surge>
      <Surge de={0.3}><Rot bom>você: 0</Rot></Surge>
      <Surge de={0.55}><Rot ruim>outros: +26</Rot></Surge>
    </>),
  },
];

export function CopasAnimado() {
  return <GradePassos passos={PASSOS} />;
}
