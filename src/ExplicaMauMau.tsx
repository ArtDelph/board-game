import { Carta } from './games/baralho/Carta';
import type { Naipe, Valor } from './games/baralho/Carta';
import { GradePassos, Rot, Surge } from './ExplicaTruco';
import type { PassoBaralho } from './ExplicaTruco';

const C = ({ n, v, verso }: { n?: Naipe; v?: Valor; verso?: boolean }) => <Carta naipe={n} valor={v} verso={verso} />;

const PASSOS: PassoBaralho[] = [
  {
    titulo: 'Combine', sub: 'naipe ou valor',
    texto: 'Jogue uma carta do mesmo naipe ou do mesmo valor da carta de cima. Sem jogada, compre uma.',
    palco: (<>
      <Surge de={0.05}><C n="heart" v="8" /><Rot>carta de cima</Rot></Surge>
      <Surge de={0.3}><C n="heart" v="3" /><Rot bom>mesmo naipe</Rot></Surge>
      <Surge de={0.55}><C n="spade" v="8" /><Rot bom>mesmo valor</Rot></Surge>
    </>),
  },
  {
    titulo: 'Cartas especiais', sub: '7, Ás, Dama, Valete',
    texto: '7: próximo compra 2 (acumula). Ás: pula o próximo. Dama: inverte o sentido. Valete: escolhe o naipe.',
    palco: (<>
      <Surge de={0.05}><C n="club" v="7" /><Rot>+2</Rot></Surge>
      <Surge de={0.25}><C n="club" v="1" /><Rot>pula</Rot></Surge>
      <Surge de={0.45}><C n="club" v="queen" /><Rot>inverte</Rot></Surge>
      <Surge de={0.65}><C n="club" v="jack" /><Rot bom>escolhe naipe</Rot></Surge>
    </>),
  },
  {
    titulo: 'Acumular 7', sub: 'passe a conta adiante',
    texto: 'Com um 7 na mão, jogue outro 7 sobre o 7 pendente: o próximo compra 4. Sem 7, compre tudo.',
    palco: (<>
      <Surge de={0.05}><C n="diamond" v="7" /><Rot>+2</Rot></Surge>
      <Surge de={0.3}><C n="spade" v="7" /><Rot bom>+4</Rot></Surge>
      <Surge de={0.55}><C verso /><C verso /><Rot ruim>compra tudo</Rot></Surge>
    </>),
  },
  {
    titulo: 'Mau-Mau!', sub: 'última carta',
    texto: 'Ao jogar a penúltima carta, ative "Mau-Mau!". Se esquecer, compra 2. Quem zerar a mão vence.',
    palco: (<>
      <Surge de={0.05}><C n="heart" v="5" /><C n="heart" v="9" /><Rot>2 cartas</Rot></Surge>
      <Surge de={0.35}><Rot bom>Mau-Mau!</Rot></Surge>
      <Surge de={0.65}><C n="heart" v="9" /><Rot bom>última</Rot></Surge>
    </>),
  },
];

export function MauMauAnimado() {
  return <GradePassos passos={PASSOS} />;
}
