import { Carta } from './games/baralho/Carta';
import { GradePassos, Rot, Surge } from './ExplicaTruco';
import type { PassoBaralho } from './ExplicaTruco';

const PASSOS: PassoBaralho[] = [
  {
    titulo: 'Cartas', sub: 'comprar e baixar',
    texto: 'Compre no monte ou distribua para todos. Baixe aberta ou fechada; só você vê a sua mão.',
    palco: (<>
      <Surge de={0.05}><Carta verso /><Rot>monte</Rot></Surge>
      <Surge de={0.35}><Carta naipe="heart" valor="king" /><Rot bom>aberta</Rot></Surge>
      <Surge de={0.65}><Carta verso /><Rot>fechada</Rot></Surge>
    </>),
  },
  {
    titulo: 'Arraste', sub: 'mesa compartilhada',
    texto: 'Mova cartas, fichas e dados. Toque numa peça para virar, pegar, rolar ou remover.',
    palco: (<>
      <Surge de={0.05}><Carta naipe="spade" valor="1" /><Rot>virar</Rot></Surge>
      <Surge de={0.35}><span style={{ fontSize: 56 }}>⚄</span><Rot bom>rolar</Rot></Surge>
      <Surge de={0.65}><span style={{ fontSize: 56, color: '#d8432a' }}>●</span><Rot>ficha</Rot></Surge>
    </>),
  },
  {
    titulo: 'Combinem', sub: 'as regras são suas',
    texto: 'Não há vez nem vencedor automático. Marquem pontos com − e + e usem "Recolher" para a próxima rodada.',
    palco: (<>
      <Surge de={0.05}><Rot bom>+1 ponto</Rot></Surge>
      <Surge de={0.45}><Rot>↩ Recolher</Rot></Surge>
    </>),
  },
];

export function LivreAnimado() {
  return <GradePassos passos={PASSOS} />;
}
