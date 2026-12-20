import { tokensUnstable as T } from './tokens';

/** Verso da carta em SVG (64x90). `bercario` = verso rosado do Bercario; senao, verso do baralho. */
export function Verso({ bercario = false, className = 'un-verso' }: { bercario?: boolean; className?: string }) {
  const c = T.cor;
  const fundo = bercario ? c.rosaClaro : c.azul;
  const traco = bercario ? c.azul : c.ouro;
  const pid = bercario ? 'un-v-b' : 'un-v-d';
  return (
    <svg className={className} viewBox="0 0 64 90" role="img" aria-label={bercario ? 'Berçário' : 'Baralho'}>
      <defs>
        <pattern id={pid} width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <path d="M0 5h10" stroke={traco} strokeOpacity=".22" strokeWidth="2" />
        </pattern>
      </defs>
      <rect x="1" y="1" width="62" height="88" rx="6" fill={fundo} stroke={c.azul} strokeWidth="2" />
      <rect x="1" y="1" width="62" height="88" rx="6" fill={`url(#${pid})`} />
      <rect x="6" y="6" width="52" height="78" rx="4" fill="none" stroke={traco} strokeWidth="1.5" strokeDasharray="3 2" />
      {/* arco-iris */}
      <g fill="none" strokeWidth="3" strokeLinecap="round">
        <path d="M14 58a18 18 0 0 1 36 0" stroke={c.verm} />
        <path d="M18 58a14 14 0 0 1 28 0" stroke={c.ouro} />
        <path d="M22 58a10 10 0 0 1 20 0" stroke={c.menta} />
        <path d="M26 58a6 6 0 0 1 12 0" stroke={c.ceu} />
      </g>
      {/* chifre */}
      <path d="M32 18l5 22h-10Z" fill={c.ouroClaro} stroke={c.azul} strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M29.4 33.5l5.4-2M30.4 28.5l3.6-1.4M31.2 24l2-.8" stroke={c.azul} strokeWidth="1.2" strokeLinecap="round" />
      <text x="32" y="74" textAnchor="middle" fill={bercario ? c.azul : c.creme} fontFamily={T.fonte.titulo} fontWeight="800" fontSize="7.5" letterSpacing=".4">
        {bercario ? 'BERÇÁRIO' : 'UNSTABLE'}
      </text>
    </svg>
  );
}
