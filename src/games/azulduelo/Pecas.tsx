import { CORES, FICHAS } from '../../../games/azulduelo/game';
import { Ladrilho } from '../ladrilheiro/Pecas';
import '../ladrilheiro/ladrilheiro.css';

export { Marca } from '../ladrilheiro/Pecas';

const TINTA = ['#2b4bb5', '#f2b632', '#d8432a', '#2f7d5b', '#e8f2f4'];

/** Ladrilho comum ou o especial (5): medalhão. */
export function Peca({ cor }: { cor: number }) {
  if (cor < 5) return <Ladrilho cor={cor} />;
  return (
    <svg className="lq-peca" viewBox="0 0 40 40" aria-hidden="true">
      <rect x="1" y="1" width="38" height="38" rx="6" fill="#1b2250" />
      <circle cx="20" cy="20" r="12" fill="none" stroke="#f2b632" strokeWidth="3" />
      <path d="M20 12l8 8-8 8-8-8z" fill="#fffdf7" />
    </svg>
  );
}

/** Casa vazia de uma placa: cor (apagada), coringa (5 cores) ou especial. */
export function Vaga({ tipo }: { tipo: number }) {
  if (tipo < 5) return <span className="ad-vaga"><Ladrilho cor={tipo} /></span>;
  return (
    <svg className="lq-peca" viewBox="0 0 40 40" aria-hidden="true">
      <rect x="1" y="1" width="38" height="38" rx="6" fill="#fffdf7" stroke="#1b2250" strokeWidth="2" />
      {tipo === 5
        ? TINTA.map((t, i) => <circle key={t} cx={20 + 11 * Math.sin((i * 2 * Math.PI) / 5)} cy={20 - 11 * Math.cos((i * 2 * Math.PI) / 5)} r="5" fill={t} stroke="#1b2250" />)
        : <path d="M20 8l12 12-12 12L8 20z" fill="none" stroke="#1b2250" strokeWidth="2.5" strokeDasharray="5 3" />}
    </svg>
  );
}

export function Ficha({ id }: { id: number }) {
  const [a, b] = id >= 0 ? FICHAS[id] : [-1, -1];
  return (
    <svg className="lq-peca" viewBox="0 0 40 40" role="img" aria-label={id >= 0 ? `Ficha ${CORES[a]} e ${CORES[b]}` : 'Ficha virada'}>
      {id >= 0 ? <><path d="M20 2a18 18 0 000 36z" fill={TINTA[a]} /><path d="M20 2a18 18 0 010 36z" fill={TINTA[b]} /></> : <circle cx="20" cy="20" r="18" fill="#1b2250" />}
      <circle cx="20" cy="20" r="18" fill="none" stroke="#1b2250" strokeWidth="3" />
    </svg>
  );
}
