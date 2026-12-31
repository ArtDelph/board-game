import { motion, MotionConfig } from 'motion/react';
import { Resumo, usePasso } from '../../ExplicaResumo';
import { arte } from './arte';

const Img = ({ n }: { n: string }) => (arte(n) ? <img src={arte(n)} alt="" style={{ width: 40, height: 40 }} /> : <b style={{ fontSize: 26 }}>✂</b>);
const Fio = ({ t, cortado, sel }: { t: string; cortado?: boolean; sel?: boolean }) => (
  <motion.b animate={{ opacity: cortado ? 0.45 : 1, y: sel ? -8 : 0 }}
    style={{ width: 32, height: 50, borderRadius: 7, border: `2px ${cortado ? 'dashed' : 'solid'} #1b2250`, background: t === '?' ? '#1f8a7d' : t === '⚡' ? '#d8432a' : '#fffdf7', color: t === '?' || t === '⚡' ? '#fff' : '#1b2250', display: 'grid', placeItems: 'center', fontSize: 17 }}>{t}</motion.b>
);

interface F { t: string; cortado?: boolean; sel?: boolean }
const CENAS: { legenda: string; colega: F[]; meu: F[] }[] = [
  { legenda: 'Você vê os seus fios, em ordem. Os do colega estão escondidos.', colega: [{ t: '?' }, { t: '?' }, { t: '?' }], meu: [{ t: '3' }, { t: '5' }, { t: '8' }] },
  { legenda: 'Corte em dupla: escolha o seu 5 e aponte um fio do colega.', colega: [{ t: '?' }, { t: '?', sel: true }, { t: '?' }], meu: [{ t: '3' }, { t: '5', sel: true }, { t: '8' }] },
  { legenda: 'Era um 5: os dois fios são cortados.', colega: [{ t: '?' }, { t: '5', cortado: true }, { t: '?' }], meu: [{ t: '3' }, { t: '5', cortado: true }, { t: '8' }] },
  { legenda: 'Se o fio apontado for desencapado, a turma perde. Use a ordem para deduzir.', colega: [{ t: '⚡', sel: true }, { t: '5', cortado: true }, { t: '?' }], meu: [{ t: '3' }, { t: '5', cortado: true }, { t: '8' }] },
];

export function BombbustersAnimado() {
  const k = usePasso(CENAS.length, 3200);
  const c = CENAS[k];
  const linha = (rotulo: string, fios: F[]) => (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
      <small style={{ width: 52, textAlign: 'right' }}>{rotulo}</small>
      {fios.map((f, i) => <Fio key={i} {...f} />)}
    </div>
  );
  return (
    <MotionConfig reducedMotion="user">
      <Resumo k={k} total={CENAS.length} legenda={c.legenda} altura={140} cartoes={[[<Img n="faisca" />, 'Turno', 'Um corte em dupla ou sozinho.'], [<Img n="fita" />, 'Curtos', 'Cada erro sobe o medidor.'], [<Img n="testador" />, 'Equipamento', 'Libera com 2 fios do número.']]}>
        <div style={{ display: 'grid', gap: 14, padding: '10px 0' }}>
          {linha('Colega', c.colega)}
          {linha('Você', c.meu)}
        </div>
      </Resumo>
    </MotionConfig>
  );
}
