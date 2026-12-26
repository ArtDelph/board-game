/** Ladrilho: cada cor tem um desenho próprio, para não depender só da cor. */
const FUNDO = ['#2b4bb5', '#f2b632', '#d8432a', '#2f7d5b', '#e8f2f4'];
const TRACO = ['#fffdf7', '#1b2250', '#fffdf7', '#fffdf7', '#1b2250'];
const DESENHO = [
  <path d="M20 6l4 10 10 4-10 4-4 10-4-10-10-4 10-4z" fill="currentColor" />,
  <><circle cx="20" cy="20" r="7" fill="currentColor" /><path d="M20 5v5M20 30v5M5 20h5M30 20h5M9 9l4 4M27 27l4 4M31 9l-4 4M13 27l-4 4" /></>,
  <><g fill="currentColor"><circle cx="20" cy="11" r="6" /><circle cx="29" cy="20" r="6" /><circle cx="20" cy="29" r="6" /><circle cx="11" cy="20" r="6" /></g><circle cx="20" cy="20" r="3.5" fill="#f2b632" stroke="none" /></>,
  <><path d="M8 32C8 14 18 8 32 8c0 16-8 24-24 24z" fill="currentColor" /><path d="M8 32L26 14" stroke="#2f7d5b" /></>,
  <path d="M6 15q7-8 14 0t14 0M6 27q7-8 14 0t14 0" />,
];

export function Ladrilho({ cor }: { cor: number }) {
  return (
    <svg className="lq-peca" viewBox="0 0 40 40" aria-hidden="true">
      <rect x="1" y="1" width="38" height="38" rx="6" fill={FUNDO[cor]} stroke="#1b2250" strokeWidth="2" />
      <g color={TRACO[cor]} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">{DESENHO[cor]}</g>
    </svg>
  );
}

export const Marca = () => (
  <svg className="lq-peca" viewBox="0 0 40 40" aria-hidden="true">
    <rect x="1" y="1" width="38" height="38" rx="6" fill="#fffdf7" stroke="#d8432a" strokeWidth="3" />
    <text x="20" y="28" textAnchor="middle" fontSize="22" fontWeight="800" fill="#d8432a" fontFamily="Fraunces, Georgia, serif">1º</text>
  </svg>
);
