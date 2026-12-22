import { Carta } from './games/baralho/Carta';
import type { Naipe, Valor } from './games/baralho/Carta';
import { GradePassos, Rot, Surge } from './ExplicaTruco';
import type { PassoBaralho } from './ExplicaTruco';

const C = ({ n, v, verso }: { n?: Naipe; v?: Valor; verso?: boolean }) => <Carta naipe={n} valor={v} verso={verso} />;

const PASSOS: PassoBaralho[] = [
  {
    titulo: 'Vira e manilha', sub: 'a carta seguinte manda',
    texto: 'Vira-se uma carta; a manilha é a seguinte na ordem 4, 5, 6, 7, Dama, Valete, Rei, Ás, 2, 3. Entre manilhas: ouros, espadas, copas, paus.',
    palco: (<>
      <Surge de={0.05}><C n="spade" v="5" /><Rot>vira</Rot></Surge>
      <Surge de={0.3}><C n="diamond" v="6" /><Rot bom>manilha 6</Rot></Surge>
      <Surge de={0.5}><C n="club" v="6" /><Rot bom>paus: a maior</Rot></Surge>
    </>),
  },
  {
    titulo: 'Aposta', sub: 'quantas vazas você fará',
    texto: 'Na ordem, cada um aposta. O último (distribuidor) não pode fechar a soma igual ao número de cartas.',
    palco: (<>
      <Surge de={0.05}><Rot>Ana: 1</Rot></Surge>
      <Surge de={0.25}><Rot>Beto: 0</Rot></Surge>
      <Surge de={0.45}><Rot ruim>Caio: 2 não pode</Rot></Surge>
      <Surge de={0.65}><Rot bom>Caio: 1 ou 3</Rot></Surge>
    </>),
  },
  {
    titulo: 'Rodada de 1 carta', sub: 'jogo às cegas',
    texto: 'Com 1 carta, você não vê a sua, só a dos outros. A rodada sobe até o máximo e volta a descer.',
    palco: (<>
      <Surge de={0.05}><C verso /><Rot>a sua</Rot></Surge>
      <Surge de={0.3}><C n="heart" v="king" /><Rot>do outro</Rot></Surge>
      <Surge de={0.55}><Rot bom>1, 2, 3 ... e desce</Rot></Surge>
    </>),
  },
  {
    titulo: 'Vidas', sub: 'errou, perde',
    texto: 'Perde-se a diferença entre apostado e feito. Zerou, está fora. O último vivo vence.',
    palco: (<>
      <Surge de={0.05}><Rot>aposta 2, fez 2</Rot><Rot bom>−0</Rot></Surge>
      <Surge de={0.3}><Rot>aposta 1, fez 3</Rot><Rot ruim>−2 vidas</Rot></Surge>
      <Surge de={0.55}><Rot>0 vidas</Rot><Rot ruim>eliminado</Rot></Surge>
    </>),
  },
];

export function FodinhaAnimado() {
  return <GradePassos passos={PASSOS} />;
}
