import { useId } from 'react';
import { Coroa } from './Emblemas';
import { tokensClassico, type TokensArte } from './tokens';

export interface MoedaProps {
  tamanho?: number;
  tokens?: TokensArte;
}

export function Moeda({ tamanho = 40, tokens = tokensClassico }: MoedaProps) {
  const uid = useId().replace(/:/g, '');
  const n = tokens.neutros;
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="-50 -50 100 100" width={tamanho} height={tamanho} role="img" aria-label="Moeda">
      <defs>
        <radialGradient id={uid} cx="35%" cy="30%" r="80%">
          <stop offset="0" stopColor={n.ouroClaro} />
          <stop offset="0.6" stopColor={n.ouro} />
          <stop offset="1" stopColor={n.ouroEscuro} />
        </radialGradient>
      </defs>
      <circle r="48" fill={`url(#${uid})`} stroke={n.ouroEscuro} strokeWidth="2" />
      <circle r="39" fill="none" stroke={n.ouroEscuro} strokeWidth="2" strokeDasharray="3 4" />
      <g transform="scale(0.5)">
        <Coroa cor={n.ouroEscuro} fundo={n.ouro} />
      </g>
    </svg>
  );
}
