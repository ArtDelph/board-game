import type { ReactElement, ReactNode } from 'react';
import type { CartaId } from '../../games/coup/content/cartas';
import type { PaletaCarta } from './tokens';

// Ilustracoes de busto em caixa 156x138 (origem no canto superior esquerdo), estilo
// quadrinho: contorno grosso (cor c.sombra), cores chapadas, sombra em bloco, cena de fundo.
// Cores vem de PaletaCarta (tokens); so materiais universais (aco, pergaminho, sangue) ficam aqui.
type Figura = (p: { c: PaletaCarta }) => ReactElement;

const ACO = '#e4e8ef';
const ACO_ESC = '#8d95a3';
const PERG = '#f6e9c6';
const SANGUE = '#d62839';

const ink = (c: PaletaCarta, w = 2.4) => ({
  stroke: c.sombra,
  strokeWidth: w,
  strokeLinejoin: 'round' as const,
  strokeLinecap: 'round' as const,
});

const Brilho = ({ x, y, s = 5, cor }: { x: number; y: number; s?: number; cor: string }) => (
  <path d={`M${x} ${y - s} Q${x} ${y} ${x + s} ${y} Q${x} ${y} ${x} ${y + s} Q${x} ${y} ${x - s} ${y} Q${x} ${y} ${x} ${y - s}Z`} fill={cor} />
);

const Moeda = ({ c, x, y, r = 6 }: { c: PaletaCarta; x: number; y: number; r?: number }) => (
  <g>
    <circle cx={x} cy={y} r={r} fill={c.acento} {...ink(c, 1.8)} />
    <circle cx={x} cy={y} r={r * 0.6} fill="none" stroke={c.sombra} strokeWidth="0.9" opacity="0.6" />
    <path d={`M${x - r * 0.5} ${y - r * 0.2} Q${x - r * 0.3} ${y - r * 0.55} ${x} ${y - r * 0.6}`} stroke="#fff" strokeWidth="1.2" fill="none" opacity="0.8" strokeLinecap="round" />
  </g>
);

/** Manga/braco: contorno por tras, cor por cima. */
const Braco = ({ c, d, w = 16, cor }: { c: PaletaCarta; d: string; w?: number; cor: string }) => (
  <g fill="none" strokeLinecap="round">
    <path d={d} stroke={c.sombra} strokeWidth={w + 5} />
    <path d={d} stroke={cor} strokeWidth={w} />
  </g>
);

const Mao = ({ c, x, y, r = 7, luva }: { c: PaletaCarta; x: number; y: number; r?: number; luva?: string }) => (
  <g>
    <circle cx={x} cy={y} r={r} fill={luva ?? c.pele} {...ink(c, 2.2)} />
    <path d={`M${x - r * 0.5} ${y - r * 0.3} v${r * 0.8} M${x} ${y - r * 0.4} v${r * 0.9} M${x + r * 0.5} ${y - r * 0.3} v${r * 0.8}`} stroke={c.sombra} strokeWidth="1.2" opacity="0.6" strokeLinecap="round" />
  </g>
);

const Ombros = ({ c, d = 'M2 138 Q6 98 48 92 L108 92 Q150 98 154 138 Z', cor }: { c: PaletaCarta; d?: string; cor?: string }) => (
  <g>
    <path d={d} fill={cor ?? c.roupa} {...ink(c, 2.6)} />
    <path d="M110 95 Q146 102 152 138 L116 138 Q120 112 110 95Z" fill={c.sombra} opacity="0.28" />
  </g>
);

const Olho = ({ c, x, y, r = 5.6, dx = 0, dy = 0, lid = 0 }: { c: PaletaCarta; x: number; y: number; r?: number; dx?: number; dy?: number; lid?: number }) => {
  const ry = r * 0.82;
  return (
    <g>
      <ellipse cx={x} cy={y} rx={r} ry={ry} fill="#fffdf6" {...ink(c, 1.8)} />
      <circle cx={x + dx} cy={y + dy} r={r * 0.52} fill={c.sombra} />
      <circle cx={x + dx - 1.2} cy={y + dy - 1.3} r="1.1" fill="#fff" />
      {lid > 0 && (
        <path d={`M${x - r} ${y} A${r} ${ry} 0 0 1 ${x + r} ${y} Q${x} ${y + lid * ry * 2} ${x - r} ${y}Z`} fill={c.pele} {...ink(c, 1.6)} />
      )}
    </g>
  );
};

const Sobr = ({ c, d, cor, w = 3.4 }: { c: PaletaCarta; d: string; cor?: string; w?: number }) => (
  <g fill="none" strokeLinecap="round">
    <path d={d} stroke={c.sombra} strokeWidth={w + 2.2} />
    <path d={d} stroke={cor ?? c.sombra} strokeWidth={w} />
  </g>
);

/** Pescoco + cabeca (queixo largo, orelhas). Rosto nasce em (x,y)=centro. */
const Cabeca = ({ c, x = 78, y = 62, children, pescoco = true }: { c: PaletaCarta; x?: number; y?: number; children?: ReactNode; pescoco?: boolean }) => (
  <g>
    {pescoco && (
      <g>
        <path d={`M${x - 11} ${y + 16} L${x - 12} ${y + 44} L${x + 12} ${y + 44} L${x + 11} ${y + 16}Z`} fill={c.pele} {...ink(c)} />
        <path d={`M${x - 11} ${y + 26} Q${x} ${y + 36} ${x + 11} ${y + 26} L${x + 11} ${y + 16} L${x - 11} ${y + 16}Z`} fill={c.sombra} opacity="0.3" />
      </g>
    )}
    <ellipse cx={x - 24} cy={y + 2} rx="4.5" ry="6.5" fill={c.pele} {...ink(c, 2)} />
    <ellipse cx={x + 24} cy={y + 2} rx="4.5" ry="6.5" fill={c.pele} {...ink(c, 2)} />
    <path
      d={`M${x - 23} ${y - 8} Q${x - 25} ${y + 12} ${x - 12} ${y + 23} Q${x} ${y + 31} ${x + 12} ${y + 23} Q${x + 25} ${y + 12} ${x + 23} ${y - 8} Q${x + 22} ${y - 30} ${x} ${y - 30} Q${x - 22} ${y - 30} ${x - 23} ${y - 8}Z`}
      fill={c.pele}
      {...ink(c, 2.6)}
    />
    <path d={`M${x + 23} ${y - 8} Q${x + 25} ${y + 12} ${x + 12} ${y + 23} Q${x + 4} ${y + 28} ${x - 3} ${y + 29} Q${x + 12} ${y + 16} ${x + 15} ${y - 4} Q${x + 17} ${y - 14} ${x + 13} ${y - 27} Q${x + 23} ${y - 22} ${x + 23} ${y - 8}Z`} fill={c.sombra} opacity="0.2" />
    <path d={`M${x} ${y + 2} Q${x - 5} ${y + 11} ${x + 1} ${y + 12}`} stroke={c.sombra} strokeWidth="1.8" fill="none" strokeLinecap="round" opacity="0.75" />
    {children}
  </g>
);

/* ------------------------------ DUQUE ------------------------------ */
const Duque: Figura = ({ c }) => {
  const k = ink(c);
  const pelo = '#d4cdc4';
  return (
    <g>
      {/* cena: salao do trono */}
      <rect width="156" height="138" fill={c.cenaA} />
      <g fill={c.cenaC} opacity="0.2">
        {[-60, -30, 0, 30, 60].map((a) => (
          <path key={a} d={`M78 56 L${78 + a * 2 - 9} -10 L${78 + a * 2 + 9} -10Z`} />
        ))}
      </g>
      <path d="M32 138 V52 Q32 4 78 4 Q124 4 124 52 V138Z" fill={c.acento} {...k} />
      <path d="M40 138 V54 Q40 14 78 14 Q116 14 116 54 V138Z" fill={c.escuro} {...ink(c, 1.8)} />
      <g fill={c.cenaC} opacity="0.35">
        <path d="M78 14 L66 138 L90 138Z" />
      </g>
      <Brilho x={50} y={34} s={4} cor={c.cenaC} />
      <Brilho x={108} y={30} s={5} cor={c.cenaC} />
      {[0, 1].map((i) => (
        <g key={i} transform={i ? 'translate(156 0) scale(-1 1)' : undefined}>
          <path d="M0 0 H36 Q26 30 34 62 Q22 94 30 138 H0Z" fill={c.cenaB} {...k} />
          <path d="M12 0 Q8 60 12 138 M22 4 Q18 60 22 134" stroke={c.sombra} strokeWidth="1.6" fill="none" opacity="0.35" />
          <path d="M32 64 q4 6 0 12" stroke={c.acento} strokeWidth="3" fill="none" strokeLinecap="round" />
          <circle cx="32" cy="80" r="3.5" fill={c.acento} {...ink(c, 1.4)} />
        </g>
      ))}
      <Moeda c={c} x={47} y={20} r={6} />
      <Moeda c={c} x={110} y={12} r={5} />

      {/* corpo */}
      <Ombros c={c} />
      <path d="M70 100 L70 138 L86 138 L86 100Z" fill={c.acento} {...ink(c, 1.8)} />
      <Cabeca c={c}>
        {/* barba, bigode, sobrancelhas */}
        <path d="M55 58 Q52 80 62 92 Q58 74 60 58Z" fill={pelo} {...ink(c, 1.6)} />
        <path d="M101 58 Q104 80 94 92 Q98 74 96 58Z" fill={pelo} {...ink(c, 1.6)} />
        <path d="M66 84 Q78 80 90 84 Q88 102 78 108 Q68 102 66 84Z" fill={pelo} {...ink(c, 2)} />
        <Olho c={c} x={68} y={58} dx={1.5} />
        <Olho c={c} x={88} y={58} dx={1.5} />
        <Sobr c={c} d="M59 50 Q67 46 75 50" cor="#a39c93" />
        <Sobr c={c} d="M81 46 Q90 39 98 45" cor="#a39c93" />
        <path d="M71 81 Q79 86 89 77" stroke={c.sombra} strokeWidth="2.2" fill="none" strokeLinecap="round" />
        <path d="M57 74 Q52 70 53 63 Q61 70 70 70 Q78 72 78 76 Q70 80 62 79Z M99 74 Q104 70 103 63 Q95 70 86 70 Q78 72 78 76 Q86 80 94 79Z" fill={pelo} {...ink(c, 1.8)} />
        <path d="M60 44 Q57 36 62 32 Q60 42 66 44Z M96 44 Q99 36 94 32 Q96 42 90 44Z" fill={pelo} {...ink(c, 1.4)} />
      </Cabeca>
      {/* gola de arminho + corrente */}
      <path d="M24 112 Q78 78 132 112 L140 134 Q78 104 16 134 Z" fill={c.realce} {...k} />
      {[[36, 114], [50, 107], [64, 102], [92, 102], [106, 107], [120, 114], [30, 124], [126, 124]].map(([x, y]) => (
        <g key={`${x}${y}`} stroke={c.sombra} strokeWidth="2.4" strokeLinecap="round">
          <path d={`M${x} ${y} l1 6`} />
          <circle cx={x} cy={y} r="0.6" fill={c.sombra} />
        </g>
      ))}
      <path d="M44 108 Q78 152 112 108" fill="none" stroke={c.sombra} strokeWidth="6" strokeLinecap="round" />
      <path d="M44 108 Q78 152 112 108" fill="none" stroke={c.acento} strokeWidth="3" strokeDasharray="4 2.5" />
      <circle cx="78" cy="128" r="9" fill={c.acento} {...k} />
      <path d="M78 122 L80 126.5 L85 127 L81 130 L82 135 L78 132.5 L74 135 L75 130 L71 127 L76 126.5Z" fill={c.roupa} stroke={c.sombra} strokeWidth="0.8" />
      {/* cabelo + coroa */}
      <path d="M55 56 Q52 36 78 32 Q104 36 101 56 Q98 44 78 41 Q58 44 55 56Z" fill={pelo} {...ink(c, 2)} />
      <path d="M55 38 L51 10 L65 23 L78 3 L91 23 L105 10 L101 38Z" fill={c.acento} {...k} />
      <path d="M78 3 L91 23 L105 10 L101 38 L84 38Z" fill={c.sombra} opacity="0.2" />
      <rect x="54" y="33" width="48" height="9" rx="2" fill={c.acento} {...k} />
      <circle cx="78" cy="37.5" r="3.4" fill={SANGUE} {...ink(c, 1.4)} />
      <circle cx="65" cy="37.5" r="2.4" fill="#2f9bff" {...ink(c, 1.2)} />
      <circle cx="91" cy="37.5" r="2.4" fill="#2f9bff" {...ink(c, 1.2)} />
      {[[51, 9], [78, 2], [105, 9]].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="3.6" fill={c.realce} {...ink(c, 1.6)} />
      ))}
      {/* mao erguendo moeda grande */}
      <Braco c={c} d="M116 112 Q138 108 134 90" cor={c.roupa} />
      <circle cx="134" cy="62" r="13" fill={c.acento} {...k} />
      <circle cx="134" cy="62" r="8.5" fill="none" stroke={c.sombra} strokeWidth="1.4" opacity="0.7" />
      <path d="M134 56 L135.8 60.4 L140.5 60.8 L137 63.8 L138 68.4 L134 66 L130 68.4 L131 63.8 L127.5 60.8 L132.2 60.4Z" fill={c.sombra} opacity="0.75" />
      <path d="M125 56 Q127 50 133 49" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.8" />
      <Mao c={c} x={134} y={84} r={7.5} />
      <Brilho x={148} y={48} s={6} cor="#fff" />
      <Brilho x={120} y={46} s={4} cor="#fff" />
    </g>
  );
};

/* ---------------------------- ASSASSINO ---------------------------- */
const Assassino: Figura = ({ c }) => {
  const k = ink(c);
  return (
    <g>
      {/* cena: telhados sob lua */}
      <rect width="156" height="138" fill={c.cenaA} />
      <circle cx="112" cy="40" r="34" fill={c.cenaC} opacity="0.22" />
      <circle cx="112" cy="40" r="25" fill="#f6ecd2" {...k} />
      <g fill={c.sombra} opacity="0.14">
        <circle cx="104" cy="34" r="5" />
        <circle cx="120" cy="48" r="4" />
        <circle cx="116" cy="30" r="2.5" />
      </g>
      <path d="M0 24 L70 2 M0 44 L40 30" stroke={c.cenaC} strokeWidth="3" opacity="0.55" strokeLinecap="round" />
      <Brilho x={20} y={64} s={4} cor="#fff" />
      <Brilho x={44} y={14} s={3} cor="#fff" />
      <Brilho x={142} y={86} s={3} cor="#fff" />
      <path d="M0 112 L0 98 L16 86 L32 98 L32 88 L40 88 L40 100 L62 88 L88 102 L112 86 L134 100 L156 92 L156 138 L0 138Z" fill={c.cenaB} {...k} />
      <g fill={c.tinta} opacity="0.85">
        <rect x="10" y="104" width="5" height="6" />
        <rect x="70" y="100" width="5" height="6" />
        <rect x="120" y="102" width="5" height="6" />
      </g>

      {/* capa e capuz */}
      <Ombros c={c} d="M0 138 Q4 96 44 90 L112 90 Q152 96 156 138 Z" />
      <path d="M30 98 L100 138" stroke={c.sombra} strokeWidth="13" strokeLinecap="round" />
      <path d="M30 98 L100 138" stroke={c.realce} strokeWidth="8.5" strokeLinecap="round" />
      {[[52, 111], [72, 123], [90, 133]].map(([x, y]) => (
        <path key={x} d={`M${x} ${y} l-5 -9 l5 -2 l5 9z`} fill={ACO} {...ink(c, 1.4)} />
      ))}
      <path d="M38 106 Q18 40 78 8 Q138 40 118 106 Q100 88 78 90 Q56 88 38 106Z" fill={c.roupa} {...ink(c, 2.8)} />
      <path d="M102 20 Q136 46 118 106 Q112 94 102 90 Q118 52 102 20Z" fill={c.sombra} opacity="0.5" />
      <path d="M52 24 Q32 50 40 92" stroke={c.acento} strokeWidth="2" fill="none" opacity="0.7" strokeLinecap="round" />
      <path d="M78 12 Q66 30 64 40" stroke={c.realce} strokeWidth="2" fill="none" strokeLinecap="round" />
      {/* rosto na sombra */}
      <ellipse cx="78" cy="62" rx="26" ry="30" fill={c.escuro} {...ink(c, 2.4)} />
      <path d="M58 90 Q78 100 98 90" stroke={c.realce} strokeWidth="1.5" fill="none" opacity="0.5" />
      <circle cx="66" cy="57" r="11" fill={c.acento} opacity="0.3" />
      <circle cx="90" cy="57" r="11" fill={c.acento} opacity="0.3" />
      <path d="M56 52 Q66 50 75 59 Q64 63 56 52Z" fill={c.cenaC} {...ink(c, 1.6)} />
      <path d="M100 52 Q90 50 81 59 Q92 63 100 52Z" fill={c.cenaC} {...ink(c, 1.6)} />
      <ellipse cx="66" cy="57.5" rx="1.6" ry="2.4" fill={c.sombra} />
      <ellipse cx="90" cy="57.5" rx="1.6" ry="2.4" fill={c.sombra} />
      <path d="M60 76 Q78 100 96 76 Q78 85 60 76Z" fill={c.tinta} {...ink(c, 2)} />
      <path d="M66 80 l2 -3 l2 5 M74 83 l2 -4 l2 5 M82 83 l2 -4 l2 5 M90 80 l-2 -3 l-2 5" stroke={c.sombra} strokeWidth="1.1" fill="none" strokeLinecap="round" />
      {/* lenco */}
      <path d="M44 100 Q78 120 112 100 L116 114 Q78 136 40 114Z" fill={c.cenaC} {...k} />
      <path d="M76 114 L70 130 L80 126 L86 134 L84 118Z" fill={c.cenaC} {...ink(c, 2)} />
      {/* braco com adaga */}
      <Braco c={c} d="M110 114 Q132 112 130 94" w={15} cor={c.roupa} />
      <rect x="125.5" y="72" width="9" height="20" rx="3" fill="#5a3320" {...ink(c, 1.8)} />
      <path d="M118 72 L142 72" stroke={c.sombra} strokeWidth="9" strokeLinecap="round" />
      <path d="M118 72 L142 72" stroke={c.realce} strokeWidth="5" strokeLinecap="round" />
      <path d="M130 2 L140 36 L139 68 L121 68 L120 36Z" fill={ACO} {...k} />
      <path d="M130 2 L140 36 L139 68 L131 68 L131 12Z" fill={ACO_ESC} opacity="0.6" />
      <path d="M130 14 L130 64" stroke={c.sombra} strokeWidth="1.2" opacity="0.4" />
      <path d="M126 24 Q124 30 126 36" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" />
      <Mao c={c} x={130} y={90} r={8} luva={c.roupa} />
      <path d="M126 86 h8 M126 91 h8" stroke={c.realce} strokeWidth="1.2" opacity="0.7" strokeLinecap="round" />
      <Brilho x={118} y={22} s={7} cor="#fff" />
    </g>
  );
};

/* ----------------------------- CAPITAO ----------------------------- */
const Capitao: Figura = ({ c }) => {
  const k = ink(c);
  const bandana = '#e0293c';
  const cabelo = '#2c1a12';
  return (
    <g>
      {/* cena: convés ao mar, vela, sol */}
      <rect width="156" height="138" fill={c.cenaA} />
      <circle cx="120" cy="36" r="26" fill={c.cenaC} opacity="0.35" />
      <circle cx="120" cy="36" r="17" fill={c.cenaC} {...k} />
      <path d="M0 78 Q20 72 39 78 T78 78 T117 78 T156 78 V138 H0Z" fill={c.cenaB} {...k} />
      {[[18, 94], [60, 90], [104, 98], [138, 88]].map(([x, y]) => (
        <path key={x} d={`M${x} ${y} q6 -6 12 0 q6 -6 12 0`} stroke={c.cenaC} strokeWidth="2.4" fill="none" strokeLinecap="round" />
      ))}
      <path d="M14 4 L14 86" stroke={c.sombra} strokeWidth="5" strokeLinecap="round" />
      <path d="M17 10 Q58 30 54 78 L17 80Z" fill={PERG} {...k} />
      <path d="M17 10 Q40 22 46 44 Q36 40 17 44Z" fill={c.sombra} opacity="0.1" />
      <path d="M26 30 Q38 52 44 74 M17 56 H48" stroke={c.sombra} strokeWidth="1.2" fill="none" opacity="0.35" />
      <path d="M132 18 q4 -5 8 0 q4 -5 8 0 M110 8 q3 -4 6 0 q3 -4 6 0" stroke={c.sombra} strokeWidth="1.8" fill="none" strokeLinecap="round" />

      {/* espada atras do ombro esquerdo */}
      <path d="M12 4 Q38 28 38 72 L28 74 Q30 34 12 4Z" fill={ACO} {...k} />
      <path d="M12 4 Q38 28 38 72 L33 73 Q34 32 12 4Z" fill={ACO_ESC} opacity="0.55" />

      {/* corpo: casaco, camisa, faixa */}
      <Ombros c={c} />
      <path d="M62 94 L78 126 L94 94Z" fill={c.acento} {...ink(c, 2)} />
      <path d="M62 94 L70 98 M94 94 L86 98" stroke={c.sombra} strokeWidth="1.4" />
      <path d="M72 108 q3 3 6 0 M78 114 q3 3 6 0" stroke={c.sombra} strokeWidth="1.2" fill="none" opacity="0.4" />
      <path d="M34 96 L126 138 L104 138 L28 108Z" fill={bandana} {...k} />
      <circle cx="116" cy="124" r="6" fill={c.realce} {...ink(c, 1.8)} />
      {[34, 122].map((x) => (
        <g key={x}>
          <path d={`M${x - 16} 108 Q${x} 86 ${x + 16} 108 L${x + 13} 114 L${x - 13} 114Z`} fill={c.realce} {...k} />
          <path d={`M${x - 11} 114 v9 M${x - 5} 114 v10 M${x + 1} 114 v10 M${x + 7} 114 v10 M${x + 12} 114 v8`} stroke={c.sombra} strokeWidth="2.6" strokeLinecap="round" />
          <path d={`M${x - 11} 114 v9 M${x - 5} 114 v10 M${x + 1} 114 v10 M${x + 7} 114 v10 M${x + 12} 114 v8`} stroke={c.realce} strokeWidth="1.2" strokeLinecap="round" />
        </g>
      ))}
      {/* braco e guarda da espada */}
      <Braco c={c} d="M44 114 Q28 108 30 92" w={15} cor={c.roupa} />
      <rect x="25" y="78" width="9" height="18" rx="3" fill="#5a3320" {...ink(c, 1.8)} />
      <path d="M16 78 Q30 66 44 78 L41 83 Q30 74 19 83Z" fill={c.realce} {...k} />
      <Mao c={c} x={30} y={94} r={8} />

      <Cabeca c={c}>
        {/* barba por fazer */}
        <path d="M58 74 Q62 96 78 98 Q94 96 98 74 Q90 88 78 88 Q66 88 58 74Z" fill={cabelo} opacity="0.55" />
        <g stroke={c.sombra} strokeWidth="1" opacity="0.5" strokeLinecap="round">
          <path d="M64 84 l1 2 M70 90 l1 2 M78 92 l0 2 M86 90 l-1 2 M92 84 l-1 2 M66 77 l1 1 M90 77 l-1 1" />
        </g>
        <Olho c={c} x={68} y={58} dx={-1} dy={1} />
        <Olho c={c} x={88} y={58} dx={-1} dy={1} />
        <Sobr c={c} d="M59 51 Q68 48 76 54" cor={cabelo} w={3.6} />
        <Sobr c={c} d="M81 47 Q90 41 98 46" cor={cabelo} w={3.6} />
        <path d="M63 40 L72 66" stroke="#b5202e" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M65 49 l-4 2 M69 59 l-4 2" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" opacity="0.8" />
        <path d="M62 77 Q78 98 94 77 Q78 84 62 77Z" fill={c.tinta} {...ink(c, 2.2)} />
        <rect x="75" y="80" width="5" height="4.5" rx="1" fill={c.realce} stroke={c.sombra} strokeWidth="0.8" />
        <path d="M71 78 Q78 91 85 78" stroke={c.sombra} strokeWidth="0.9" fill="none" opacity="0.4" />
        <circle cx="53" cy="68" r="4.2" fill="none" stroke={c.sombra} strokeWidth="4.2" />
        <circle cx="53" cy="68" r="4.2" fill="none" stroke={c.realce} strokeWidth="2" />
      </Cabeca>
      {/* bandana */}
      <path d="M53 52 Q50 26 78 24 Q106 26 103 52 Q92 43 78 43 Q64 43 53 52Z" fill={bandana} {...ink(c, 2.6)} />
      <path d="M98 30 Q104 40 103 52 Q99 44 90 40Z" fill={c.sombra} opacity="0.25" />
      <g fill="#fff" opacity="0.9">
        {[[62, 36], [72, 31], [84, 30], [94, 35], [68, 44], [88, 42]].map(([x, y]) => (
          <circle key={`${x}${y}`} cx={x} cy={y} r="1.8" />
        ))}
      </g>
      <path d="M52 54 Q49 68 53 78 Q56 66 58 55Z M104 54 Q107 68 103 78 Q100 66 98 55Z" fill={cabelo} {...ink(c, 1.6)} />
      <path d="M100 38 Q118 30 124 44 Q114 44 104 50Z" fill={bandana} {...ink(c, 2.2)} />
      <path d="M121 42 Q140 36 146 56 Q132 50 122 54Z" fill={bandana} {...ink(c, 2.2)} />
      <path d="M118 48 Q134 62 130 82 Q124 66 114 56Z" fill={bandana} {...ink(c, 2.2)} />
      <circle cx="118" cy="46" r="4.5" fill={bandana} {...ink(c, 2.2)} />
    </g>
  );
};

/* ---------------------------- EMBAIXADOR --------------------------- */
const Embaixador: Figura = ({ c }) => {
  const k = ink(c);
  const barba = '#f4f0e8';
  const livros = [c.realce, SANGUE, PERG, c.cenaC, '#2f7be0', c.realce];
  return (
    <g>
      {/* cena: biblioteca com mapa-mundi */}
      <rect width="156" height="138" fill={c.cenaA} />
      <circle cx="78" cy="58" r="50" fill={c.cenaC} opacity="0.4" {...ink(c, 2.4)} />
      <circle cx="78" cy="58" r="40" fill="none" stroke={c.sombra} strokeWidth="1.4" opacity="0.35" />
      <ellipse cx="78" cy="58" rx="18" ry="40" fill="none" stroke={c.sombra} strokeWidth="1.4" opacity="0.35" />
      <path d="M38 58 H118 M44 38 H112 M44 78 H112" stroke={c.sombra} strokeWidth="1.4" opacity="0.35" />
      {[0, 1].map((i) => (
        <g key={i} transform={i ? 'translate(156 0) scale(-1 1)' : undefined}>
          <rect x="0" y="0" width="26" height="138" fill={c.cenaB} {...k} />
          {[0, 1, 2, 3].map((row) => (
            <g key={row}>
              <path d={`M0 ${row * 34 + 33} H26`} stroke={c.sombra} strokeWidth="3" />
              {livros.slice(0, 5).map((cor, j) => (
                <rect key={j} x={1 + j * 4.8} y={row * 34 + 8 + (j % 3) * 2} width="4.2" height={24 - (j % 3) * 2} fill={cor} {...ink(c, 1.1)} />
              ))}
            </g>
          ))}
        </g>
      ))}

      {/* corpo: batina verde com estolas */}
      <Ombros c={c} />
      <path d="M60 94 L54 138 M96 94 L102 138" stroke={c.sombra} strokeWidth="14" strokeLinecap="round" />
      <path d="M60 94 L54 138 M96 94 L102 138" stroke={c.realce} strokeWidth="9.5" strokeLinecap="round" />
      <path d="M58.5 112 h6 M57.5 122 h6 M97.5 112 h6 M98.5 122 h6" stroke={c.sombra} strokeWidth="1.6" opacity="0.6" />
      {/* fitas da mitra */}
      <path d="M54 48 Q40 70 44 98" stroke={c.sombra} strokeWidth="9" fill="none" strokeLinecap="round" />
      <path d="M54 48 Q40 70 44 98" stroke={c.realce} strokeWidth="5.5" fill="none" strokeLinecap="round" />
      <path d="M102 48 Q116 70 112 98" stroke={c.sombra} strokeWidth="9" fill="none" strokeLinecap="round" />
      <path d="M102 48 Q116 70 112 98" stroke={c.realce} strokeWidth="5.5" fill="none" strokeLinecap="round" />

      <Cabeca c={c}>
        <Olho c={c} x={68} y={58} dx={1} />
        <Olho c={c} x={88} y={58} dx={1} />
        <circle cx="68" cy="59" r="7.2" fill="#fff" opacity="0.18" />
        <circle cx="88" cy="59" r="7.2" fill="#fff" opacity="0.18" />
        <path d="M54 58 Q50 54 52 48" stroke={c.sombra} strokeWidth="1.6" fill="none" />
        <circle cx="68" cy="59" r="7.2" fill="none" stroke={c.sombra} strokeWidth="4" />
        <circle cx="88" cy="59" r="7.2" fill="none" stroke={c.sombra} strokeWidth="4" />
        <circle cx="68" cy="59" r="7.2" fill="none" stroke={c.realce} strokeWidth="2" />
        <circle cx="88" cy="59" r="7.2" fill="none" stroke={c.realce} strokeWidth="2" />
        <path d="M75 58 Q78 55 81 58" stroke={c.sombra} strokeWidth="3.6" fill="none" />
        <path d="M75 58 Q78 55 81 58" stroke={c.realce} strokeWidth="1.8" fill="none" />
        <Sobr c={c} d="M57 47 Q66 38 76 45" cor={barba} w={4.2} />
        <Sobr c={c} d="M80 45 Q90 38 99 47" cor={barba} w={4.2} />
        <circle cx="64" cy="72" r="4.5" fill="#ff8a8a" opacity="0.4" />
        <circle cx="92" cy="72" r="4.5" fill="#ff8a8a" opacity="0.4" />
        <path d="M56 62 Q52 100 78 114 Q104 100 100 62 Q96 88 78 88 Q60 88 56 62Z" fill={barba} {...ink(c, 2.2)} />
        <path d="M78 96 L78 110 M68 94 Q66 104 72 110 M88 94 Q90 104 84 110" stroke={c.sombra} strokeWidth="1.1" fill="none" opacity="0.3" />
        <path d="M71 80 Q78 89 85 80 Q78 83 71 80Z" fill={c.sombra} {...ink(c, 1.4)} />
        <path d="M60 76 Q68 68 78 75 Q88 68 96 76 Q88 82 78 78 Q68 82 60 76Z" fill={barba} {...ink(c, 1.8)} />
      </Cabeca>
      {/* mitra */}
      <path d="M51 44 Q56 16 78 2 Q100 16 105 44Z" fill={c.realce} {...ink(c, 2.6)} />
      <path d="M78 2 Q100 16 105 44 L90 44 Q92 20 78 2Z" fill={c.sombra} opacity="0.22" />
      <path d="M69 44 Q75 22 78 8 Q81 22 87 44Z" fill={c.roupa} {...ink(c, 2)} />
      <path d="M78 18 v16 M71 26 h14" stroke={c.acento} strokeWidth="3" strokeLinecap="round" />
      <rect x="49" y="42" width="58" height="10" rx="3" fill={c.roupa} {...ink(c, 2.4)} />
      <circle cx="78" cy="47" r="3.4" fill={SANGUE} {...ink(c, 1.4)} />
      <circle cx="62" cy="47" r="2.2" fill={c.acento} />
      <circle cx="94" cy="47" r="2.2" fill={c.acento} />
      {/* pergaminho aberto + maos */}
      <path d="M32 110 Q78 100 124 110 L124 132 Q78 122 32 132Z" fill={PERG} {...ink(c, 2.4)} />
      <path d="M40 116 Q78 108 116 116 M40 122 Q78 114 108 122 M40 127.5 Q70 120 96 127" stroke={c.sombra} strokeWidth="1.6" fill="none" opacity="0.55" strokeLinecap="round" />
      <ellipse cx="32" cy="121" rx="6" ry="12" fill="#e1cf9b" {...ink(c, 2.2)} />
      <ellipse cx="124" cy="121" rx="6" ry="12" fill="#e1cf9b" {...ink(c, 2.2)} />
      <path d="M32 116 a3 4 0 1 0 0 8" stroke={c.sombra} strokeWidth="1.2" fill="none" opacity="0.6" />
      <circle cx="104" cy="126" r="6" fill={SANGUE} {...ink(c, 1.8)} />
      <path d="M100 130 L98 138 L104 134 L108 138 L107 130" fill={SANGUE} {...ink(c, 1.6)} />
      <Mao c={c} x={24} y={122} r={7} />
      <Mao c={c} x={132} y={122} r={7} />
      <Brilho x={22} y={22} s={5} cor={c.cenaC} />
      <Brilho x={136} y={30} s={4} cor={c.cenaC} />
    </g>
  );
};

/* ---------------------------- INQUISIDOR --------------------------- */
const Inquisidor: Figura = ({ c }) => {
  const k = ink(c);
  return (
    <g>
      {/* cena: sala escura com arcos e vela */}
      <rect width="156" height="138" fill={c.cenaA} />
      {[0, 1].map((i) => (
        <g key={i} transform={i ? 'translate(156 0) scale(-1 1)' : undefined}>
          <path d="M6 138 V54 Q6 30 24 30 Q42 30 42 54 V138Z" fill={c.cenaB} {...k} />
          <path d="M14 138 V56 Q14 40 24 40 Q34 40 34 56 V138Z" fill={c.cenaC} opacity="0.35" />
        </g>
      ))}
      <rect x="108" y="82" width="8" height="22" fill={PERG} {...ink(c, 1.8)} />
      <path d="M112 66 Q106 76 112 80 Q118 76 112 66Z" fill={c.cenaC} {...ink(c, 1.6)} />

      {/* corpo: manto vermelho-escuro com gola alta */}
      <Ombros c={c} />
      <path d="M58 94 L78 118 L98 94" fill={c.realce} {...ink(c, 2.4)} />
      <path d="M78 118 V138" stroke={c.sombra} strokeWidth="2" />
      <circle cx="78" cy="122" r="3.2" fill={c.acento} {...ink(c, 1.4)} />

      {/* capuz */}
      <path d="M40 100 Q30 40 78 18 Q126 40 116 100 Q100 80 78 80 Q56 80 40 100Z" fill={c.base} {...ink(c, 2.6)} />
      <path d="M78 18 Q126 40 116 100 Q108 90 100 86 Q112 50 78 18Z" fill={c.sombra} opacity="0.3" />
      <Cabeca c={c} y={64}>
        <Olho c={c} x={68} y={60} dx={1.4} />
        <Olho c={c} x={88} y={60} dx={1.4} />
        <Sobr c={c} d="M60 52 Q68 47 75 52" w={3.4} />
        <Sobr c={c} d="M81 52 Q88 47 96 52" w={3.4} />
        <path d="M70 80 Q78 84 86 80" stroke={c.sombra} strokeWidth="2.2" fill="none" strokeLinecap="round" />
      </Cabeca>
      <path d="M52 46 Q60 30 78 28 Q96 30 104 46 Q92 36 78 36 Q64 36 52 46Z" fill={c.base} {...ink(c, 2.4)} />

      {/* lupa na mao direita */}
      <Braco c={c} d="M132 138 Q134 122 122 110" w={13} cor={c.roupa} />
      <path d="M118 106 L106 90" stroke={c.sombra} strokeWidth="6" strokeLinecap="round" />
      <path d="M118 106 L106 90" stroke={c.realce} strokeWidth="3" strokeLinecap="round" />
      <circle cx="98" cy="80" r="14" fill="#cfe9f2" fillOpacity="0.55" stroke={c.acento} strokeWidth="4" />
      <circle cx="98" cy="80" r="14" fill="none" stroke={c.sombra} strokeWidth="1.6" />
      <path d="M90 74 Q94 70 99 71" stroke="#fff" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <Mao c={c} x={121} y={110} r={6.5} />
      <Brilho x={24} y={20} s={5} cor={c.cenaC} />
      <Brilho x={136} y={24} s={4} cor={c.cenaC} />
    </g>
  );
};

/* ----------------------------- CONDESSA ---------------------------- */
const Condessa: Figura = ({ c }) => {
  const k = ink(c);
  const cabelo = '#2a0f1c';
  const batom = '#c4143a';
  const leque = [0, 1, 2, 3, 4, 5, 6].map((i) => {
    const r = 36;
    const px = 118;
    const py = 118;
    const a1 = ((-165 + i * 20) * Math.PI) / 180;
    const a2 = ((-165 + (i + 1) * 20) * Math.PI) / 180;
    return {
      i,
      d: `M${px} ${py} L${(px + r * Math.cos(a1)).toFixed(1)} ${(py + r * Math.sin(a1)).toFixed(1)} A${r} ${r} 0 0 1 ${(px + r * Math.cos(a2)).toFixed(1)} ${(py + r * Math.sin(a2)).toFixed(1)}Z`,
    };
  });
  return (
    <g>
      {/* cena: salao com moldura oval e petalas */}
      <rect width="156" height="138" fill={c.cenaA} />
      <path d="M-20 0 L156 138 M20 -20 L176 100 M-60 0 L110 138 M156 0 L0 138 M116 -20 L-30 100 M196 0 L50 138" stroke={c.cenaB} strokeWidth="1.8" opacity="0.4" />
      <ellipse cx="78" cy="60" rx="52" ry="64" fill={c.cenaC} opacity="0.4" />
      <ellipse cx="78" cy="60" rx="52" ry="64" fill="none" stroke={c.sombra} strokeWidth="8.5" />
      <ellipse cx="78" cy="60" rx="52" ry="64" fill="none" stroke={c.realce} strokeWidth="5" />
      {[[16, 28, 20], [138, 20, -30], [20, 100, 40], [140, 96, -20]].map(([x, y, a]) => (
        <ellipse key={x} cx={x} cy={y} rx="5" ry="3" fill={SANGUE} {...ink(c, 1.4)} transform={`rotate(${a} ${x} ${y})`} />
      ))}

      {/* gola de renda, cabelo, veu de tras */}
      <path d="M8 138 Q2 60 36 44 Q78 28 120 44 Q154 60 148 138Z" fill={c.acento} {...ink(c, 2.6)} />
      <g stroke={c.base} strokeWidth="1.2" opacity="0.5" fill="none">
        <path d="M78 52 L22 138 M78 52 L46 138 M78 52 L78 138 M78 52 L110 138 M78 52 L134 138" />
      </g>
      <path d="M8 138 Q2 60 36 44 Q78 28 120 44 Q154 60 148 138" fill="none" stroke={c.realce} strokeWidth="2" strokeDasharray="1 5" strokeLinecap="round" />
      <ellipse cx="78" cy="54" rx="29" ry="34" fill={cabelo} {...k} />
      <circle cx="78" cy="18" r="13" fill={cabelo} {...k} />
      <path d="M70 14 Q78 8 86 14 M68 22 Q78 16 88 22" stroke="#6b2d4d" strokeWidth="1.6" fill="none" strokeLinecap="round" />

      {/* vestido e decote */}
      <path d="M22 138 Q26 102 56 97 L100 97 Q130 102 134 138Z" fill={c.roupa} {...ink(c, 2.6)} />
      <path d="M108 100 Q130 106 133 138 L114 138 Q116 114 108 100Z" fill={c.sombra} opacity="0.3" />
      <Cabeca c={c}>
        {/* olhos sedutores */}
        <Olho c={c} x={68} y={59} dx={2} lid={0.55} />
        <Olho c={c} x={88} y={59} dx={2} lid={0.55} />
        <path d="M61 57 l-4 -3 M62 60 l-4 0 M95 57 l4 -3 M94 60 l4 0" stroke={c.sombra} strokeWidth="1.8" strokeLinecap="round" />
        <Sobr c={c} d="M59 50 Q68 45 76 51" cor={cabelo} w={2.6} />
        <Sobr c={c} d="M81 47 Q90 40 98 46" cor={cabelo} w={2.6} />
        <circle cx="62" cy="71" r="4.6" fill="#ff7a9c" opacity="0.5" />
        <circle cx="94" cy="71" r="4.6" fill="#ff7a9c" opacity="0.5" />
        <path d="M69 79 Q74 74 78 77 Q82 74 87 78 Q88 80 86 82 Q78 90 70 82Z" fill={batom} {...ink(c, 1.6)} />
        <path d="M71 80 Q78 83 85 79" stroke={c.sombra} strokeWidth="1" fill="none" opacity="0.5" />
        <path d="M88 82 q3 -1 4 -4" stroke={c.sombra} strokeWidth="1.8" fill="none" strokeLinecap="round" />
        <circle cx="90" cy="71" r="1.5" fill={c.sombra} />
        <path d="M54 68 v5" stroke={c.sombra} strokeWidth="3.4" strokeLinecap="round" />
        <path d="M54 68 v5" stroke={c.realce} strokeWidth="1.6" strokeLinecap="round" />
        <path d="M54 78 L51 74 L54 71 L57 74Z" fill={SANGUE} {...ink(c, 1.4)} />
        <path d="M102 68 v5" stroke={c.sombra} strokeWidth="3.4" strokeLinecap="round" />
        <path d="M102 68 v5" stroke={c.realce} strokeWidth="1.6" strokeLinecap="round" />
        <path d="M102 78 L99 74 L102 71 L105 74Z" fill={SANGUE} {...ink(c, 1.4)} />
      </Cabeca>
      <path d="M56 97 Q78 124 100 97 Q78 108 56 97Z" fill={c.pele} {...ink(c, 2)} />
      <path d="M56 97 Q78 124 100 97" fill="none" stroke={c.realce} strokeWidth="3" strokeLinecap="round" />
      {/* colar de perolas e rubi */}
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
        const t = i / 7;
        return <circle key={i} cx={(60 + t * 36).toFixed(1)} cy={(100 + Math.sin(t * Math.PI) * 14).toFixed(1)} r="2.8" fill="#fffaf0" {...ink(c, 1.1)} />;
      })}
      <path d="M78 117 L86 126 L78 138 L70 126Z" fill={SANGUE} {...ink(c, 2)} />
      <path d="M75 123 L78 120 L80 124" stroke="#fff" strokeWidth="1.4" fill="none" strokeLinecap="round" opacity="0.85" />
      {/* franja e tiara */}
      <path d="M58 52 Q58 34 78 33 Q98 34 98 52 Q90 41 78 41 Q66 41 58 52Z" fill={cabelo} {...ink(c, 2)} />
      <path d="M58 40 Q78 24 98 40" fill="none" stroke={c.sombra} strokeWidth="6.5" strokeLinecap="round" />
      <path d="M58 40 Q78 24 98 40" fill="none" stroke={c.realce} strokeWidth="3.6" strokeLinecap="round" />
      <path d="M78 18 L84 32 L78 38 L72 32Z" fill={SANGUE} {...ink(c, 1.8)} />
      <circle cx="63" cy="37" r="2.6" fill={c.acento} {...ink(c, 1.2)} />
      <circle cx="93" cy="37" r="2.6" fill={c.acento} {...ink(c, 1.2)} />
      {/* veu translucido */}
      <path d="M62 24 Q28 44 22 104 Q40 92 54 66 Q50 44 62 24Z" fill={c.tinta} opacity="0.4" />
      <path d="M62 24 Q28 44 22 104 Q40 92 54 66" fill="none" stroke={c.sombra} strokeWidth="1.8" opacity="0.7" strokeLinecap="round" />
      <path d="M94 24 Q128 44 134 104 Q116 92 102 66 Q106 44 94 24Z" fill={c.tinta} opacity="0.4" />
      <path d="M94 24 Q128 44 134 104 Q116 92 102 66" fill="none" stroke={c.sombra} strokeWidth="1.8" opacity="0.7" strokeLinecap="round" />
      {/* leque na mao */}
      {leque.map((s) => (
        <path key={s.i} d={s.d} fill={s.i % 2 ? c.acento : c.realce} {...ink(c, 1.8)} />
      ))}
      <Braco c={c} d="M132 138 Q132 126 120 120" w={13} cor={c.roupa} />
      <Mao c={c} x={118} y={118} r={6.5} />
      <circle cx="121" cy="115" r="2.6" fill={SANGUE} {...ink(c, 1.2)} />
      <Brilho x={30} y={14} s={5} cor="#fff" />
      <Brilho x={138} y={62} s={4} cor="#fff" />
    </g>
  );
};

export const PERSONAGENS: Record<CartaId, Figura> = {
  duque: Duque,
  assassino: Assassino,
  capitao: Capitao,
  embaixador: Embaixador,
  condessa: Condessa,
  inquisidor: Inquisidor,
  bufao: Condessa,
  burocrata: Embaixador,
  burgues: Duque,
  benfeitor: Capitao,
};
