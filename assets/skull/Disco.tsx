import { useId } from 'react';
import { tokensSkull as T } from './tokens';

export type TipoDisco = 'r' | 'c' | 'x';
const c = T.cor;

/** Hachura de gravura (linhas diagonais) recortada por `clip`. */
function Hachura({ clip, x0, x1, y0, y1, passo = 3.2, op = 0.32 }: { clip: string; x0: number; x1: number; y0: number; y1: number; passo?: number; op?: number }) {
  const linhas = [];
  for (let x = x0 - (y1 - y0); x < x1; x += passo) linhas.push(<line key={x} x1={x} y1={y1} x2={x + (y1 - y0)} y2={y0} />);
  return <g clipPath={`url(#${clip})`} stroke={c.azul} strokeWidth="0.9" opacity={op}>{linhas}</g>;
}

/** Aro do disco: sombra de papel, borda azul, face creme com anel gravado. */
function Aro({ id, escuro }: { id: string; escuro?: boolean }) {
  return (
    <>
      <defs>
        <radialGradient id={`${id}f`} cx="40%" cy="35%" r="70%">
          <stop offset="0" stopColor={escuro ? c.azulClaro : c.papel} />
          <stop offset="1" stopColor={escuro ? c.azul : c.creme} />
        </radialGradient>
      </defs>
      <circle cx="51.5" cy="53" r="46" fill={c.azul} opacity="0.28" />
      <circle cx="50" cy="50" r="46" fill={c.azul} />
      <circle cx="50" cy="50" r="42" fill={`url(#${id}f)`} />
      <circle cx="50" cy="50" r="38.5" fill="none" stroke={escuro ? c.ouro : c.azul} strokeWidth="1" opacity={escuro ? 0.9 : 0.55} />
      <circle cx="50" cy="50" r="40.5" fill="none" stroke={escuro ? c.ouro : c.azul} strokeWidth="0.6" strokeDasharray="1.2 2.4" opacity={escuro ? 0.8 : 0.45} />
      <path d="M22 26 A36 36 0 0 1 44 12" fill="none" stroke={c.papel} strokeWidth="2" strokeLinecap="round" opacity={escuro ? 0.25 : 0.9} />
    </>
  );
}

function Rosa({ id }: { id: string }) {
  const cab = 'M30 43 C28 29 38 20 50 21 C62 20 72 29 70 43 C68 55 60 61 50 61 C40 61 32 55 30 43Z';
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <defs><clipPath id={`${id}c`}><path d={cab} /></clipPath></defs>
      {/* caule e espinhos */}
      <path d="M50 60 C51 70 48 79 44 88" fill="none" stroke={c.azul} strokeWidth="5.6" />
      <path d="M50 60 C51 70 48 79 44 88" fill="none" stroke={c.folhaEscura} strokeWidth="3.2" />
      <path d="M48.6 80 L45 79 L47.8 77Z M50.4 67 L54 66 L51 64.5Z" fill={c.azul} />
      {/* folhas */}
      <path d="M48 75 C41 66 31 67 25 72 C31 81 42 81 48 75Z" fill={c.folha} stroke={c.azul} strokeWidth="2" />
      <path d="M47 75 C40 73 33 73 27.5 72.3 M36 73.5 L33 70.5 M40 74 L38 77.6" fill="none" stroke={c.folhaEscura} strokeWidth="1.1" />
      <path d="M50 69 C57 62 67 63 72 67 C66 74 56 75 50 69Z" fill={c.folha} stroke={c.azul} strokeWidth="2" />
      <path d="M51 69 C57 67.6 64 67 70 67 M60 67.4 L62.6 64.6 M64 67.2 L66 70.4" fill="none" stroke={c.folhaEscura} strokeWidth="1.1" />
      {/* cabeca da rosa */}
      <path d={cab} fill={c.verm} stroke={c.azul} strokeWidth="2.6" />
      <Hachura clip={`${id}c`} x0={54} x1={72} y0={22} y1={62} />
      <path d="M33 39 C34 29 42 25 48 27.5 C42 31.5 38 37.5 38.5 46 C36 45 34 42.5 33 39Z" fill={c.vermEscuro} stroke={c.azul} strokeWidth="1.4" />
      <path d="M67 39 C66 29 58 25 52 27.5 C58 31.5 62 37.5 61.5 46 C64 45 66 42.5 67 39Z" fill={c.vermEscuro} stroke={c.azul} strokeWidth="1.4" />
      <path d="M41 39 C41 29 59 28 59 39 C59 46 53 49 50 49 C45 49 41 45 41 39Z" fill={c.verm} stroke={c.azul} strokeWidth="1.6" />
      <path d="M50 31.5 C56 31.5 57.5 37.5 54.5 40.5 C51.5 43.5 45.5 42 45.8 37.6 C46 34.6 49.4 33.6 51.2 35.6" fill="none" stroke={c.azul} strokeWidth="1.9" />
      <path d="M31 45 C34 60 66 60 69 45 C61 54 39 54 31 45Z" fill={c.vermClaro} stroke={c.azul} strokeWidth="2" />
      <path d="M36 51 C42 55 58 55 64 51" fill="none" stroke={c.vermEscuro} strokeWidth="1" opacity="0.7" />
      <path d="M36.5 32.5 C38.5 28.5 42 26.2 45.5 25.6" fill="none" stroke={c.papel} strokeWidth="1.6" opacity="0.8" />
    </g>
  );
}

function Osso({ x1, y1, x2, y2 }: { x1: number; y1: number; x2: number; y2: number }) {
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const px = Math.sin(ang) * 2.6, py = -Math.cos(ang) * 2.6;
  const nos = [[x1, y1], [x2, y2]].flatMap(([x, y]) => [[x + px, y + py], [x - px, y - py]]);
  return (
    <g>
      {nos.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="4" fill={c.azul} />)}
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={c.azul} strokeWidth="7.6" />
      {nos.map(([x, y], i) => <circle key={`o${i}`} cx={x} cy={y} r="2.6" fill={c.osso} />)}
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={c.osso} strokeWidth="4.4" />
    </g>
  );
}

function Caveira({ id }: { id: string }) {
  const cranio = 'M50 17 C33 17 24 29 25 43 C25.5 50 29.5 54 31.5 58 C33 61 32 65 35 67 L39 68 L39 73 L61 73 L61 68 L65 67 C68 65 67 61 68.5 58 C70.5 54 74.5 50 75 43 C76 29 67 17 50 17Z';
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <defs><clipPath id={`${id}k`}><path d={cranio} /></clipPath></defs>
      <Osso x1={30} y1={62} x2={70} y2={84} />
      <Osso x1={70} y1={62} x2={30} y2={84} />
      <path d={cranio} fill={c.osso} stroke={c.azul} strokeWidth="2.8" />
      <path d="M61 20 C70 25 74 34 73 44 C72 51 68 55 66.5 59 C67 52 69 44 66 35 C64.5 29 62.5 24 61 20Z" fill={c.ossoSombra} />
      <Hachura clip={`${id}k`} x0={60} x1={76} y0={18} y1={70} passo={3} op={0.28} />
      <path d="M50 17 L48.4 22.5 L51.6 26.5 L49 31.5" fill="none" stroke={c.azul} strokeWidth="1.2" />
      <path d="M33.5 44 C33.5 37 45 36 46 43 C46.5 50 40.5 53 36.5 51 C34.5 50 33.5 47 33.5 44Z" fill={c.azul} />
      <path d="M66.5 44 C66.5 37 55 36 54 43 C53.5 50 59.5 53 63.5 51 C65.5 50 66.5 47 66.5 44Z" fill={c.azul} />
      <circle cx="38.6" cy="42.4" r="1.5" fill={c.verm} />
      <circle cx="58.6" cy="42.4" r="1.5" fill={c.verm} />
      <path d="M50 51.5 L46.2 59.5 C48 60.6 52 60.6 53.8 59.5Z" fill={c.azul} />
      <path d="M39 68 H61 M43.4 64.6 V73 M47.8 65.6 V73 M52.2 65.6 V73 M56.6 64.6 V73" fill="none" stroke={c.azul} strokeWidth="1.5" />
      <path d="M30 34 C31 27 36 22.5 42 20.6" fill="none" stroke={c.papel} strokeWidth="1.8" />
    </g>
  );
}

function Verso() {
  const raios = Array.from({ length: 16 }, (_, i) => i * 22.5);
  return (
    <g>
      <g stroke={c.ouro} strokeWidth="0.8" opacity="0.35">
        {raios.map((a) => <line key={a} x1="50" y1="50" x2="50" y2="14" transform={`rotate(${a} 50 50)`} />)}
      </g>
      <circle cx="50" cy="50" r="22" fill={c.azul} stroke={c.ouro} strokeWidth="1.6" />
      <path d="M50 30 L54 46 L70 50 L54 54 L50 70 L46 54 L30 50 L46 46Z" fill={c.ouro} stroke={c.azul} strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M50 38 L52.4 47.6 L62 50 L52.4 52.4 L50 62 L47.6 52.4 L38 50 L47.6 47.6Z" fill={c.ouroClaro} transform="rotate(45 50 50)" opacity="0.9" />
      <circle cx="50" cy="50" r="5.6" fill={c.verm} stroke={c.azul} strokeWidth="1.4" />
      <circle cx="48.6" cy="48.6" r="1.4" fill={c.papel} opacity="0.8" />
    </g>
  );
}

const ROTULO: Record<TipoDisco, string> = { r: 'Rosa', c: 'Caveira', x: 'Disco virado' };

/** Disco do Skull em SVG (gravura de papelaria): rosa, caveira ou verso. */
export function Disco({ tipo, className = '' }: { tipo: TipoDisco; className?: string }) {
  const id = `sk${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <svg className={`sk-disco ${className}`} viewBox="0 0 100 100" role="img" aria-label={ROTULO[tipo]}>
      <Aro id={id} escuro={tipo === 'x'} />
      {tipo === 'r' && <Rosa id={id} />}
      {tipo === 'c' && <Caveira id={id} />}
      {tipo === 'x' && <Verso />}
    </svg>
  );
}
