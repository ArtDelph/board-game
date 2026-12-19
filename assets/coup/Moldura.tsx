import type { TokensArte } from './tokens';

// Moldura escura art-nouveau compartilhada por frente e verso (200 x 200*razao).
// `faixaD` desenha a faixa curva (banner) usada no nome e na habilidade.
export const faixaTopoD = 'M24 15 H176 Q187 15 187 26 Q180 32 187 44 Q178 50 168 48 H32 Q22 50 13 44 Q20 32 13 26 Q13 15 24 15Z';

const CANTO =
  'M8 56 C8 28 18 12 44 8 C30 20 28 32 32 42 C34 30 42 22 56 22 C44 28 42 38 48 46 M8 56 C14 46 22 44 30 50';

export function Moldura({ W, H, n }: { W: number; H: number; n: TokensArte['neutros'] }) {
  return (
    <g>
      <rect width={W} height={H} fill={n.contorno} />
      <rect x="3" y="3" width={W - 6} height={H - 6} rx="12" fill={n.moldura} stroke={n.ouroEscuro} strokeWidth="1.6" />
      <rect x="9" y="9" width={W - 18} height={H - 18} rx="8" fill="none" stroke={n.molduraClara} strokeWidth="2.4" />
      {/* trepadeiras laterais */}
      <g fill="none" stroke={n.molduraClara} strokeWidth="3" strokeLinecap="round">
        <path d={`M9 70 Q18 ${H * 0.35} 9 ${H * 0.5} Q0 ${H * 0.65} 9 ${H - 70}`} />
        <path d={`M${W - 9} 70 Q${W - 18} ${H * 0.35} ${W - 9} ${H * 0.5} Q${W} ${H * 0.65} ${W - 9} ${H - 70}`} />
      </g>
      {/* cantos em chicote */}
      {[
        'translate(0 0)',
        `translate(${W} 0) scale(-1 1)`,
        `translate(0 ${H}) scale(1 -1)`,
        `translate(${W} ${H}) scale(-1 -1)`,
      ].map((t) => (
        <g key={t} transform={t} fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d={CANTO} stroke={n.contorno} strokeWidth="5.2" />
          <path d={CANTO} stroke={n.ouro} strokeWidth="2.4" />
          <circle cx="8" cy="56" r="3" fill={n.ouroClaro} stroke={n.contorno} strokeWidth="1.4" />
        </g>
      ))}
      {/* ornamento inferior */}
      <path d={`M${W / 2 - 34} ${H - 12} Q${W / 2} ${H - 24} ${W / 2 + 34} ${H - 12} Q${W / 2} ${H - 2} ${W / 2 - 34} ${H - 12}Z`} fill={n.ouro} stroke={n.contorno} strokeWidth="2.2" />
      <circle cx={W / 2} cy={H - 12} r="3.6" fill={n.ouroClaro} stroke={n.contorno} strokeWidth="1.4" />
    </g>
  );
}
