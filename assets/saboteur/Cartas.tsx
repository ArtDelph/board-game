// Cartas do Saboteur desenhadas em SVG (estilo papelaria: creme, azul, vermelho, ouro).
export type Ferr = 'pica' | 'lanterna' | 'carrinho';
const AZ = '#1b2250', CR = '#f7f0df', VM = '#d8432a', OU = '#f2b632', MA = '#8a5a3c', VD = '#3d8a4a';

/** Icone da ferramenta, 48x48. */
export function IconeFerr({ f, className }: { f: Ferr; className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">
      {f === 'pica' && (<>
        <path d="M14 40L33 12" stroke={MA} strokeWidth="5" />
        <path d="M8 18C14 8 30 6 40 14C34 12 28 13 24 17C20 14 14 14 8 18Z" fill="#aab3c4" stroke={AZ} strokeWidth="2.5" />
      </>)}
      {f === 'lanterna' && (<>
        <path d="M18 12a6 6 0 0112 0" stroke={AZ} strokeWidth="2.5" />
        <rect x="14" y="12" width="20" height="4" rx="1" fill={AZ} />
        <path d="M16 16h16l2 20H14Z" fill="#fff3c4" stroke={AZ} strokeWidth="2.5" />
        <path d="M24 33c-5-3-4-8 0-12 4 4 5 9 0 12Z" fill={OU} stroke={VM} strokeWidth="1.5" />
        <rect x="12" y="36" width="24" height="5" rx="1.5" fill={AZ} />
      </>)}
      {f === 'carrinho' && (<>
        <path d="M6 16h36l-5 18H11Z" fill="#a8704b" stroke={AZ} strokeWidth="2.5" />
        <path d="M12 16c2-5 6-5 8 0 2-6 7-6 9 0 2-5 6-5 8 0" fill={OU} stroke={AZ} strokeWidth="2" />
        <circle cx="16" cy="39" r="4.5" fill={CR} stroke={AZ} strokeWidth="2.5" />
        <circle cx="32" cy="39" r="4.5" fill={CR} stroke={AZ} strokeWidth="2.5" />
      </>)}
    </svg>
  );
}

const rotulo: Record<Ferr, string> = { pica: 'Picareta', lanterna: 'Lanterna', carrinho: 'Carrinho' };

function Moldura({ cor, topo, children }: { cor: string; topo: string; children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 60 84" className="sb-svgcarta" aria-hidden="true">
      <rect x="1.5" y="1.5" width="57" height="81" rx="6" fill={CR} stroke={AZ} strokeWidth="3" />
      <path d="M4 7a4 4 0 014-4h44a4 4 0 014 4v11H4Z" fill={cor} />
      <text x="30" y="14.5" textAnchor="middle" fontSize="8.5" fontWeight="800" fill={CR} fontFamily="DM Sans,sans-serif" letterSpacing=".5">{topo}</text>
      {children}
    </svg>
  );
}

const Mini = ({ f, x, y, s }: { f: Ferr; x: number; y: number; s: number }) => (
  <svg x={x} y={y} width={s} height={s} viewBox="0 0 48 48"><IconeFerr f={f} /></svg>
);

/** Carta de acao: k = 'q:<f>' | 'c:<f>' | 'c2:<f1>+<f2>' | 'desaba' | 'mapa'. */
export function CartaAcao({ k }: { k: string }) {
  if (k.startsWith('q:')) {
    const f = k.slice(2) as Ferr;
    return (
      <Moldura cor={VM} topo="QUEBRAR">
        <Mini f={f} x={8} y={22} s={44} />
        <path d="M10 26L50 62M50 26L10 62" stroke={VM} strokeWidth="5" opacity=".85" strokeLinecap="round" />
        <text x="30" y="78" textAnchor="middle" fontSize="8" fontWeight="700" fill={AZ} fontFamily="DM Sans,sans-serif">{rotulo[f]}</text>
      </Moldura>
    );
  }
  if (k.startsWith('c2:')) {
    const [a, b] = k.slice(3).split('+') as Ferr[];
    return (
      <Moldura cor={VD} topo="CONSERTAR">
        <Mini f={a} x={3} y={28} s={30} />
        <Mini f={b} x={27} y={42} s={30} />
        <text x="30" y="40" textAnchor="middle" fontSize="9" fontWeight="800" fill={VD} fontFamily="DM Sans,sans-serif">ou</text>
        <text x="30" y="79" textAnchor="middle" fontSize="6.5" fontWeight="700" fill={AZ} fontFamily="DM Sans,sans-serif">{rotulo[a]} / {rotulo[b]}</text>
      </Moldura>
    );
  }
  if (k.startsWith('c:')) {
    const f = k.slice(2) as Ferr;
    return (
      <Moldura cor={VD} topo="CONSERTAR">
        <Mini f={f} x={8} y={22} s={44} />
        <circle cx="46" cy="30" r="8" fill={VD} stroke={CR} strokeWidth="2" />
        <path d="M42 30l3 3 5-6" stroke={CR} strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <text x="30" y="78" textAnchor="middle" fontSize="8" fontWeight="700" fill={AZ} fontFamily="DM Sans,sans-serif">{rotulo[f]}</text>
      </Moldura>
    );
  }
  if (k === 'desaba') {
    return (
      <Moldura cor={MA} topo="DESABAMENTO">
        <path d="M10 66l8-24 10 8 8-18 14 14 6 20Z" fill="#8d96a8" stroke={AZ} strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M24 66l6-12 8 6M34 44l4 8" stroke={AZ} strokeWidth="1.8" fill="none" />
        <circle cx="16" cy="32" r="3.5" fill="#6d768a" stroke={AZ} strokeWidth="1.5" />
        <circle cx="44" cy="30" r="2.5" fill="#6d768a" stroke={AZ} strokeWidth="1.5" />
        <text x="30" y="79" textAnchor="middle" fontSize="7" fontWeight="700" fill={AZ} fontFamily="DM Sans,sans-serif">Remove um caminho</text>
      </Moldura>
    );
  }
  return (
    <Moldura cor={AZ} topo="MAPA">
      <path d="M8 30l14-5 16 5 14-5v36l-14 5-16-5-14 5Z" fill="#efe0b4" stroke={AZ} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M22 25v36M38 30v36" stroke={AZ} strokeWidth="1.5" />
      <path d="M14 48c6-8 10 4 16-2s10 2 16-4" stroke={VM} strokeWidth="2" strokeDasharray="3 3" fill="none" />
      <path d="M44 38l-5 5M39 38l5 5" stroke={VM} strokeWidth="3" strokeLinecap="round" />
      <text x="30" y="79" textAnchor="middle" fontSize="7" fontWeight="700" fill={AZ} fontFamily="DM Sans,sans-serif">Espie um destino</text>
    </Moldura>
  );
}

/** Pepita (simbolo) e carta de ouro (1-3 pepitas). */
export function Pepita({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return <path transform={`translate(${x} ${y}) scale(${s})`} d="M0 6L6 0l9 2 4 8-4 7-10 1-6-6Z" fill={OU} stroke={AZ} strokeWidth="1.8" strokeLinejoin="round" />;
}
export function CartaOuro({ n }: { n: number }) {
  const pos: [number, number][] = n === 1 ? [[20, 36]] : n === 2 ? [[8, 28], [30, 46]] : [[8, 24], [32, 28], [20, 50]];
  return (
    <svg viewBox="0 0 60 84" className="sb-svgcarta" role="img" aria-label={`${n} pepita${n > 1 ? 's' : ''}`}>
      <rect x="1.5" y="1.5" width="57" height="81" rx="6" fill="#fff3c4" stroke={AZ} strokeWidth="3" />
      {pos.map(([x, y], i) => <Pepita key={i} x={x} y={y} s={1.1} />)}
      <text x="30" y="77" textAnchor="middle" fontSize="12" fontWeight="800" fill={AZ} fontFamily="Fraunces,serif">{n}</text>
    </svg>
  );
}

/** Carta de destino: oculta (?), ouro ou carvao. */
export function Destino({ ouro }: { ouro: boolean | null }) {
  return (
    <svg viewBox="0 0 40 40" className="sb-destino" aria-hidden="true">
      <rect x="1" y="1" width="38" height="38" rx="4" fill={ouro === null ? AZ : ouro ? '#fff3c4' : '#4a5068'} stroke={AZ} strokeWidth="2" />
      {ouro === null && <text x="20" y="28" textAnchor="middle" fontSize="22" fontWeight="800" fill={OU} fontFamily="Fraunces,serif">?</text>}
      {ouro === true && (<><Pepita x={7} y={13} s={1.2} /><Pepita x={19} y={21} s={.9} /></>)}
      {ouro === false && (<><path d="M8 30l6-12 7 6 5-9 6 15Z" fill="#2c3042" stroke={CR} strokeWidth="1.5" strokeLinejoin="round" /></>)}
    </svg>
  );
}
