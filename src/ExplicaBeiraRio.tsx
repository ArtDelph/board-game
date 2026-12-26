import { Resumo, usePasso } from './ExplicaResumo';
import { idx } from '../games/beirario/pecas';
import { Chapeu, Peca } from './games/beirario/Peca';

const CENAS = [
  'A estrada começa numa porteira. Toda borda precisa combinar.',
  'Encaixe a próxima peça e ponha seu chapéu na estrada.',
  'A outra porteira fecha a região.',
  'Estrada fechada: 2 pontos por peça (6) e o chapéu volta.',
];
const icone = (cod: string) => <span style={{ display: 'block', width: 40, height: 40 }}><Peca t={idx(cod)} r={0} /></span>;

export function BeiraRioAnimado() {
  const k = usePasso(CENAS.length, 2600);
  const pecas = [{ cod: 'e0', r: 1 }, { cod: 'e02', r: 1 }, { cod: 'e0', r: 3 }];
  return (
    <Resumo
      cartoes={[
        [icone('r02 e13'), 'Encaixe', 'Gire a peça até as bordas combinarem.'],
        [<svg viewBox="-18 -16 36 32" width="40" height="36"><Chapeu p="0" x={0} y={0} /></svg>, 'Reserve', 'Um chapéu por vez, só em região livre.'],
        [icone('v0123*'), 'Feche', 'Região sem ponta aberta vale pontos.'],
      ]}
      k={k} total={CENAS.length} legenda={CENAS[k]} altura={96}
    >
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 88px)', gridAutoRows: 88, justifyContent: 'center' }}>
        {pecas.map((q, i) => (
          <div key={i}>{i <= Math.min(k, 2) && <Peca t={idx(q.cod)} r={q.r} chapeus={i === 1 && k < 3 ? [{ seg: 0, p: '0' }] : []} />}</div>
        ))}
      </div>
    </Resumo>
  );
}
