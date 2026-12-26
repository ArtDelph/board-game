import { Passos, usePasso } from './ExplicaResumo';
import { Peca } from './games/letreiro/Board';

/** [peças na grade 5x3 (posição: letra), legenda] */
const BASE = { 5: 'c', 6: 'a', 7: 's', 8: 'a' };
const CENAS: [Record<number, string>, string][] = [
  [BASE, 'A primeira palavra passa pelo centro: CASA.'],
  [{ ...BASE, 1: 's', 11: 'l' }, 'A próxima cruza uma letra que já está na mesa: SAL.'],
];

export function LetreiroAnimado() {
  const k = usePasso(CENAS.length, 3200);
  const [pecas, legenda] = CENAS[k];
  return (
    <div style={{ textAlign: 'center' }}>
      <div aria-hidden="true" style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 40px)', gap: 3, justifyContent: 'center' }}>
        {Array.from({ length: 15 }, (_, i) => <span key={i} style={{ position: 'relative', height: 40, borderRadius: 6, border: '1px dashed #1b225055', containerType: 'inline-size' }}>{pecas[i] && <Peca l={pecas[i]} />}</span>)}
      </div>
      <p style={{ minHeight: 44, margin: '8px 0 0' }}>{legenda}</p>
      <Passos k={k} total={CENAS.length} />
    </div>
  );
}
