import { useId } from 'react';
import { Coroa } from './Emblemas';
import { Moldura, faixaTopoD } from './Moldura';
import { tokensClassico, type TokensArte } from './tokens';

export interface CartaVersoProps {
  tamanho?: number;
  tokens?: TokensArte;
}

const W = 200;

export function CartaVerso({ tamanho = 200, tokens = tokensClassico }: CartaVersoProps) {
  const uid = useId().replace(/:/g, '');
  const n = tokens.neutros;
  const H = W * tokens.razao;
  const cx = W / 2;
  const cy = H / 2 - 14;
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${W} ${H}`} width={tamanho} height={tamanho * tokens.razao} role="img" aria-label="Carta virada">
      <defs>
        <clipPath id={`${uid}c`}>
          <rect width={W} height={H} rx="14" />
        </clipPath>
        <clipPath id={`${uid}i`}>
          <rect x="20" y="24" width={W - 40} height={H - 56} rx="12" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${uid}c)`}>
        <Moldura W={W} H={H} n={n} />
        {/* campo interno com raios */}
        <rect x="20" y="24" width={W - 40} height={H - 56} rx="12" fill={n.verso} stroke={n.contorno} strokeWidth="4" />
        <g clipPath={`url(#${uid}i)`}>
          <g fill={n.molduraClara} opacity="0.7">
            {Array.from({ length: 16 }, (_, i) => (
              <path key={i} d={`M${cx} ${cy} L${cx - 14} -60 L${cx + 14} -60Z`} transform={`rotate(${i * 22.5} ${cx} ${cy})`} />
            ))}
          </g>
          <g fill={n.ouro} opacity="0.35">
            {[[44, 52], [156, 52], [44, H - 64], [156, H - 64]].map(([x, y]) => (
              <path key={`${x}${y}`} d={`M${x} ${y - 6} Q${x} ${y} ${x + 6} ${y} Q${x} ${y} ${x} ${y + 6} Q${x} ${y} ${x - 6} ${y} Q${x} ${y} ${x} ${y - 6}Z`} />
            ))}
          </g>
        </g>
        <rect x="23" y="27" width={W - 46} height={H - 62} rx="10" fill="none" stroke={n.ouro} strokeWidth="1.6" />
        {/* medalhao com coroa */}
        <circle cx={cx} cy={cy} r="54" fill={n.contorno} />
        <circle cx={cx} cy={cy} r="50" fill={n.versoEscuro} stroke={n.ouro} strokeWidth="3" />
        <circle cx={cx} cy={cy} r="42" fill="none" stroke={n.ouroEscuro} strokeWidth="1.4" strokeDasharray="3 3" />
        <g transform={`translate(${cx} ${cy}) scale(0.78)`}>
          <g stroke={n.contorno} strokeWidth="7" strokeLinejoin="round">
            <Coroa cor={n.ouroClaro} fundo={n.versoEscuro} />
          </g>
          <Coroa cor={n.ouroClaro} fundo={n.versoEscuro} />
        </g>
        {/* faixa com o nome do jogo */}
        <g transform={`translate(0 ${cy + 40})`}>
          <path d={faixaTopoD} fill={n.ouro} stroke={n.contorno} strokeWidth="2.8" strokeLinejoin="round" />
          <text x={cx} y="39" textAnchor="middle" fontFamily={tokens.fontes.titulo} fontSize="19" fontWeight="800" letterSpacing="6" fill={n.contorno}>
            COUP
          </text>
        </g>
      </g>
    </svg>
  );
}
