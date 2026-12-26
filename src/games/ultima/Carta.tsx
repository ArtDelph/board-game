import type { ReactNode } from 'react';
import { corDe, valorDe } from '../../../games/ultima/game';

export const TINTAS: Record<string, string> = { amora: '#7b3f8c', pimenta: '#c2412b', mar: '#1d6f86', folha: '#4a7a24', x: '#1b2250' };
export const NOMES_COR: Record<string, string> = { amora: 'Amora', pimenta: 'Pimenta', mar: 'Mar', folha: 'Folha' };
const NOMES: Record<string, string> = { pula: 'Cancela', vira: 'Volta', todos: 'Passa todos', limpa: 'Vassoura', caca: 'Caça-cor', cor: 'Escolher cor' };
export const nomeCarta = (c: string) => `${NOMES[valorDe(c)] ?? valorDe(c)}${corDe(c) === 'x' ? ' (curinga)' : ` ${NOMES_COR[corDe(c)]}`}`;

/** Forma de cada cor (ajuda quem não distingue as cores). */
export function Forma({ cor, x, y, r = 7 }: { cor: string; x: number; y: number; r?: number }) {
  const f = TINTAS[cor];
  if (cor === 'amora') return <circle cx={x} cy={y} r={r} fill={f} />;
  if (cor === 'pimenta') return <path d={`M${x} ${y - r}l${r} ${r * 1.8}h${-r * 2}z`} fill={f} />;
  if (cor === 'mar') return <path d={`M${x} ${y - r}l${r} ${r}l${-r} ${r}l${-r} ${-r}z`} fill={f} />;
  return <rect x={x - r * 0.85} y={y - r * 0.85} width={r * 1.7} height={r * 1.7} fill={f} />;
}

const Flor = () => <>{['amora', 'pimenta', 'mar', 'folha'].map((c, i) => <path key={c} d="M50 74q-22-8-18-24 18-4 18 24z" fill={TINTAS[c]} stroke="#fffdf7" strokeWidth="2" transform={`rotate(${i * 90} 50 74)`} />)}</>;

const risco = { fill: 'none', stroke: '#fffdf7', strokeWidth: 6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
const ICONES: Record<string, ReactNode> = {
  pula: <path d="M28 94V58M28 66h46M28 80h46M44 66l-8 14M62 66l-8 14" {...risco} />,
  vira: <path d="M34 94V68a16 16 0 0 1 32 0v18M55 78l11 12 11-12" {...risco} />,
  todos: <path d="M27 58l14 16-14 16M45 58l14 16-14 16M63 58l14 16-14 16" {...risco} />,
  limpa: <path d="M70 46L50 70M40 62l20 17M40 62L26 88l20 10 14-19M38 80l-4 10M48 84l-4 10" {...risco} />,
  caca: <><circle cx="45" cy="67" r="17" {...risco} /><path d="M58 80l15 16" {...risco} /></>,
};

export function Carta({ c }: { c: string }) {
  if (c === '?') {
    return (
      <svg className="ul-carta" viewBox="0 0 100 144" role="img" aria-label="Carta virada">
        <rect x="3" y="3" width="94" height="138" rx="13" fill="#1b2250" stroke="#1b2250" strokeWidth="4" />
        <rect x="12" y="12" width="76" height="120" rx="8" fill="none" stroke="#f2b632" strokeWidth="3" strokeDasharray="7 5" />
        <text x="50" y="96" textAnchor="middle" fontFamily="Fraunces, Georgia, serif" fontSize="74" fontWeight="800" fill="#f2b632">!</text>
      </svg>
    );
  }
  const cor = corDe(c), v = valorDe(c), curinga = cor === 'x';
  const texto = /^(\d|\+\d+)$/.test(v) ? v : null;
  return (
    <svg className="ul-carta" viewBox="0 0 100 144" role="img" aria-label={nomeCarta(c)}>
      <rect x="3" y="3" width="94" height="138" rx="13" fill="#fffdf7" stroke="#1b2250" strokeWidth="4" />
      {/* arco: a janela da carta */}
      <path d="M13 132V56a37 37 0 0 1 74 0v76z" fill={TINTAS[cor]} />
      {texto && <text x="50" y={curinga ? 122 : 100} textAnchor="middle" fontFamily="Fraunces, Georgia, serif" fontSize={curinga ? 36 : texto.length > 2 ? 38 : texto.length > 1 ? 46 : 62} fontWeight="800" fill="#fffdf7">{texto}</text>}
      {texto === '6' || texto === '9' ? <path d="M36 112h28" {...risco} strokeWidth="4" /> : null}
      {ICONES[v]}
      {curinga && <g transform={v === 'cor' ? 'translate(0 6)' : v === 'caca' ? 'translate(25 75) scale(.5)' : 'translate(0 -12)'}><Flor /></g>}
      {curinga ? null : <><Forma cor={cor} x={17} y={18} /><Forma cor={cor} x={83} y={18} /></>}
    </svg>
  );
}
