import type { Personagem } from '../../../games/quemsera/personagens';

const CORES = { preto: '#26222b', castanho: '#8a5230', loiro: '#f4cd4a', ruivo: '#dd5a22', branco: '#e9ebf2' };
const PELES = ['#f6cfa9', '#e6ad7c', '#bd7f55', '#fbdcc2'];
const TINTA = '#1b2250';

/** Rosto desenhado só a partir dos traços: tudo que se pergunta aparece aqui. */
export function Rosto({ x, i }: { x: Personagem; i: number }) {
  const cor = CORES[x.cor], tem = (a: (typeof x.tem)[number]) => x.tem.includes(a);
  const traco = { fill: cor, stroke: TINTA, strokeWidth: 2 };
  return (
    <svg className="qs-rosto" viewBox="0 0 100 100" aria-hidden="true">
      {x.tipo === 'longo' && <path d="M50 10C22 10 17 36 17 58L14 92h22l4-40h20l4 40h22l-3-34C83 36 78 10 50 10z" {...traco} />}
      {x.tipo === 'cacheado' && [[24, 28], [38, 18], [53, 16], [68, 20], [77, 32], [19, 42], [81, 46], [19, 57], [81, 61]].map(([cx, cy]) => <circle key={`${cx}.${cy}`} cx={cx} cy={cy} r="11" {...traco} />)}
      {x.tipo === 'chuquinha' && <><circle cx="14" cy="50" r="13" {...traco} /><circle cx="86" cy="50" r="13" {...traco} /><path d="M23 44l6 4M77 44l-6 4" stroke="#d8432a" strokeWidth="6" /></>}
      <path d="M32 100q0-18 18-18t18 18z" fill={['#2f7d6d', '#5566b5', '#a8507f'][i % 3]} stroke={TINTA} strokeWidth="2" />
      <ellipse cx="50" cy="52" rx="27" ry="32" fill={PELES[i % PELES.length]} stroke={TINTA} strokeWidth="2" />
      <path d="M23 50C20 10 80 10 77 50L71 36Q52 34 42 26Q38 35 29 37z" {...traco} />
      <circle cx="39" cy="49" r="3" fill={TINTA} /><circle cx="61" cy="49" r="3" fill={TINTA} />
      <path d="M50 52l-3 9h5" fill="none" stroke={TINTA} strokeWidth="1.8" strokeLinecap="round" />
      {tem('sardas') && [[31, 58], [36, 62], [30, 65], [69, 58], [64, 62], [70, 65]].map(([cx, cy]) => <circle key={`${cx}.${cy}`} cx={cx} cy={cy} r="1.9" fill="#8c3f1d" />)}
      {tem('barba') && <path d="M24 56q4 4 13 8 13-4 26 0 9-4 13-8 0 34-26 34T24 56z" {...traco} />}
      <path d="M42 72q8 6 16 0" fill="none" stroke={tem('barba') && x.cor === 'preto' ? '#fff' : TINTA} strokeWidth="2.5" strokeLinecap="round" />
      {tem('bigode') && <path d="M50 64q-8-6-17 4 9 5 17-1 8 6 17 1-9-10-17-4z" {...traco} stroke={tem('barba') && x.cor === 'preto' ? '#fff' : TINTA} />}
      {tem('oculos') && <g fill="#bfe3ff55" stroke={TINTA} strokeWidth="3"><circle cx="38" cy="49" r="9.5" /><circle cx="62" cy="49" r="9.5" /><path d="M47.500 48h5M28.500 48l-6-3M71.500 48l6-3" fill="none" /></g>}
      {tem('brinco') && <g fill="#ffd21f" stroke={TINTA} strokeWidth="2"><circle cx="23" cy="66" r="5.5" /><circle cx="77" cy="66" r="5.5" /></g>}
      {tem('cachecol') && <path d="M28 82q22 12 44 0l3 10q-10 6-20 6v2H42V97q-10-1-17-5z" fill="#d8432a" stroke={TINTA} strokeWidth="2" />}
      {tem('chapeu') && <g fill="#3d8b4f" stroke={TINTA} strokeWidth="2.500"><path d="M31 25V10q0-7 19-7t19 7v15z" /><rect x="17" y="21" width="66" height="8" rx="4" /></g>}
    </svg>
  );
}
