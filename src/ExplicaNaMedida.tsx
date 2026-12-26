import { Resumo, usePasso } from './ExplicaResumo';
import { Palco } from './games/namedida/Figura';
import { ITENS } from '../games/namedida/itens';
import './games/namedida/namedida.css';

const achar = (nome: string) => ITENS.find((i) => i.nome === nome)!;
const CENAS = [
  { cm: 250, texto: 'A pessoa mede 1,70 m. E a girafa?' },
  { cm: 800, texto: 'Estique a régua: grande demais.' },
  { cm: 480, texto: 'Ajuste até ficar na medida e confirme.' },
  { cm: 520, texto: 'Revelado: 5,2 m. Erro de 8% vale 3 pontos.' },
];

export function NaMedidaAnimado() {
  const k = usePasso(CENAS.length, 3000);
  const pessoa = achar('Pessoa adulta');
  const girafa = achar('Girafa adulta');
  return (
    <Resumo k={k} total={CENAS.length} legenda={CENAS[k].texto} altura={260} cartoes={[
      [<b key="a" style={{ fontSize: '2rem' }}>🧍</b>, 'Comparar', 'Um item tem o tamanho escrito.'],
      [<b key="b" style={{ fontSize: '2rem' }}>↕</b>, 'Esticar', 'Mude o outro até parecer certo.'],
      [<b key="c" style={{ fontSize: '2rem' }}>🎯</b>, 'Acertar', 'Quanto mais perto, mais pontos.'],
    ]}>
      <div style={{ width: 'min(360px,100%)' }}>
        <Palco figuras={[
          { item: pessoa, cm: pessoa.cm, tipo: 'ref', legenda: 'Referência' },
          { item: girafa, cm: CENAS[k].cm, tipo: k === 3 ? 'real' : 'palpite', legenda: k === 3 ? 'Real' : 'Palpite' },
        ]} />
      </div>
    </Resumo>
  );
}
