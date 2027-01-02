import { useState, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { MARAVILHAS, NOME_REC, cidadeDe, type Carta, type Efeito, type Rec, type Tipo } from '../../../games/monumentos/cartas';

const ARTES = import.meta.glob<string>('../../../assets/monumentos/*.webp', { eager: true, query: '?url', import: 'default' });
const arte = (id: string) => ARTES[`../../../assets/monumentos/${id}.webp`];
const CIDADES_ARTE = ['cidade-porto-ambar', 'cidade-serra-do-sino', 'cidade-vila-das-mares', 'cidade-campo-dos-ventos', 'cidade-fornalha', 'cidade-lagoa-clara', 'cidade-alto-das-estrelas'];

const CARTAS_MARAVILHA = import.meta.glob<string>('../../../assets/monumentos/maravilhas/*.webp', { eager: true, query: '?url', import: 'default' });
const maravilha = (id: string) => CARTAS_MARAVILHA[`../../../assets/monumentos/maravilhas/${id}.webp`];

/** Carta inteira, usada na mesa e na janela ampliada. */
export const CartaMaravilha = ({ arte: m }: { arte: number }) => <img className="mnt-maravilha-carta" src={maravilha(MARAVILHAS[m].id)} alt="" width="400" height="614" />;

function Ilustracao({ id, className }: { id: string; className: string }) {
  const [falhou, setFalhou] = useState(false);
  const src = arte(id);
  if (!src || falhou) return null;
  return <img className={className} src={src} alt="" loading="lazy" onError={() => setFalhou(true)} />;
}

export const COR_TIPO: Record<Tipo, string> = { materia: '#cdb79a', cultura: '#f4b8a8', comercio: '#f7dc7a', guarda: '#e2725e', saber: '#bfd6f2', festa: '#b9d6bd' };

/** Icones proprios, em 24x24. */
const ICONES: Record<string, ReactNode> = {
  M: <><circle cx="12" cy="12" r="9" fill="#b8804f" /><circle cx="12" cy="12" r="5" fill="#e2b98a" /><circle cx="12" cy="12" r="1.5" fill="#b8804f" /></>,
  P: <><path d="M3 18L7 7L15 4L21 11L19 20H6Z" fill="#c3c7d1" /><path d="M7 7L12 12L21 11M12 12L11 20" fill="none" /></>,
  B: <><rect x="3" y="5" width="18" height="14" rx="1.5" fill="#d8764a" /><path d="M3 12H21M12 5V12M8 12V19M16 12V19" fill="none" /></>,
  F: <><path d="M2 9H15Q21 9 22 6V12Q18 14 15 14V16L18 20H6L9 16V14Q3 14 2 9Z" fill="#6c7691" /></>,
  S: <><path d="M4 5Q12 1 20 5V17Q16 21 12 17T4 17Z" fill="#d99ad0" /><path d="M9 4V17M15 4V18" fill="none" /></>,
  T: <><path d="M12 2Q20 11 20 15A8 7 0 0 1 4 15Q4 11 12 2Z" fill="#4a5cc0" /><path d="M8 15Q8 18 11 19" fill="none" stroke="#fff" /></>,
  moeda: <><circle cx="12" cy="12" r="9.500" fill="#f2b632" /><path d="M12 7V17M9 9H15M9 15H15" fill="none" /></>,
  escudo: <><path d="M4 4L12 2L20 4V12Q20 19 12 22Q4 19 4 12Z" fill="#d8432a" /><path d="M12 6V17M8 10H16" fill="none" stroke="#fffaf0" /></>,
  ponto: <><path d="M5 3H19V21L12 16L5 21Z" fill="#fffaf0" /><path d="M9 8H15M9 12H15" fill="none" /></>,
  astros: <><path d="M16 3A9.500 9.500 0 1 0 21 16A8 8 0 0 1 16 3Z" fill="#f7dc7a" /><path d="M19 6V10M17 8H21" fill="none" /></>,
  ervas: <><path d="M12 22V9" fill="none" /><path d="M12 14Q3 14 4 6Q11 6 12 14ZM12 11Q12 3 20 3Q21 10 12 11Z" fill="#4f8f72" /></>,
  maquinas: <><path d="M10 2H14V5L17 6L19 4L21 7L19 9V13L21 16L18 19L16 17L14 18V22H10V18L7 17L5 19L3 16L5 13V9L3 7L5 4L8 6L10 5Z" fill="#c3c7d1" /><circle cx="12" cy="12" r="3" fill="#fffaf0" /></>,
  '*': <><circle cx="12" cy="12" r="9.500" fill="#fffaf0" /><path d="M9 9Q9 6 12 6T15 9Q15 11 12 13V14M12 17V17.100" fill="none" /></>,
  etapa: <path d="M2 21V16H7V11H12V6H17V21Z" fill="#fffaf0" />,
  graca: <><path d="M3 10H21V21H3ZM12 10V21" fill="#b9d6bd" /><path d="M12 10Q4 9 7 4Q11 3 12 10Q13 3 17 4Q20 9 12 10Z" fill="#d8432a" /></>,
  materia: <path d="M3 20V10L9 5L15 10V20ZM15 20V13H21V20Z" fill="#cdb79a" />,
  cultura: <path d="M3 21H21V18H3ZM5 18V9M12 18V9M19 18V9M2 9L12 3L22 9Z" fill="#f4b8a8" />,
  comercio: <path d="M4 10V21H20V10M2 10L5 3H19L22 10Q19 13 17 10Q14 13 12 10Q10 13 7 10Q5 13 2 10Z" fill="#f7dc7a" />,
  guarda: <path d="M4 21V4H8V7H10V4H14V7H16V4H20V21H14V15H10V21Z" fill="#e2725e" />,
  saber: <path d="M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6ZV20" fill="#bfd6f2" />,
  festa: <path d="M2 4Q12 10 22 4M4 5L7 14L10 7M10 7L12 16L14 7M14 7L17 14L20 5" fill="#b9d6bd" />,
};
export const Icone = ({ n, rotulo }: { n: string; rotulo?: string }) => (
  <svg className="mnt-ic" viewBox="0 0 24 24" stroke="#1b2250" strokeWidth="1.600" strokeLinejoin="round" strokeLinecap="round" role={rotulo ? 'img' : undefined} aria-label={rotulo} aria-hidden={rotulo ? undefined : true}>{ICONES[n]}</svg>
);
export const Recursos = ({ u }: { u: string }) => <>{[...u].map((r, i) => <Icone key={i} n={r} rotulo={NOME_REC[r as Rec]} />)}</>;
const Unidade = ({ u }: { u: string }) => <span className="mnt-un">{[...u].map((r, i) => <span key={r}>{i > 0 && '/'}<Icone n={r} rotulo={NOME_REC[r as Rec]} /></span>)}</span>;

/** Efeito em simbolos. */
export function Simbolos({ e }: { e: Efeito }) {
  return (
    <span className="mnt-ef">
      {e.prod?.map((u, i) => <Unidade key={i} u={u} />)}
      {!!e.pts && <span className="mnt-un"><b>{e.pts}</b><Icone n="ponto" /></span>}
      {!!e.esc && <span className="mnt-un">{Array.from({ length: e.esc }, (_, i) => <Icone key={i} n="escudo" />)}</span>}
      {!!e.moedas && <span className="mnt-un"><b>+{e.moedas}</b><Icone n="moeda" /></span>}
      {e.saber && <Icone n={e.saber} />}
      {e.barato && <span className="mnt-un"><b>{e.barato.lado === 'dir' ? '' : '◀'}</b><Recursos u={e.barato.recs === 'basicos' ? 'MPBF' : 'ST'} /><b>{e.barato.lado === 'esq' ? '' : '▶'}</b><b>1</b><Icone n="moeda" /></span>}
      {e.por && <span className="mnt-un">{!!e.por.pts && <><b>{e.por.pts}</b><Icone n="ponto" /></>}{!!e.por.moedas && <><b>{e.por.moedas}</b><Icone n="moeda" /></>}<b>por</b><Icone n={e.por.o} />{e.por.de !== 'eu' && <b>{e.por.de === 'viz' ? '◀▶' : '◀●▶'}</b>}</span>}
      {e.graca && <Icone n="graca" />}
    </span>
  );
}

/** Pequenas gravuras originais para identificar cada família de construções. */
const CENAS: Record<Tipo, ReactNode> = {
  materia: <><path d="M4 65L28 37L44 53L67 24L96 65Z" fill="#c59b72"/><path d="M4 65H96M17 55L25 46M62 39L68 31M74 48L79 53"/><path d="M12 65V49M8 53L12 45L16 53M84 65V50M80 54L84 47L88 54"/></>,
  cultura: <><path d="M15 65H85M22 60H78M26 57V35H74V57M20 34L50 18L80 34Z" fill="#f4b8a8"/><path d="M34 57V38M45 57V38M55 57V38M66 57V38M46 26H54"/><circle cx="50" cy="26" r="2" fill="#f2b632"/></>,
  comercio: <><path d="M15 64H85M23 64V36H77V64M18 36L24 24H76L82 36Q76 42 70 36Q63 42 56 36Q50 42 44 36Q37 42 30 36Q24 42 18 36Z" fill="#f2b632"/><path d="M31 64V48H46V64M55 47H69V56H55Z"/><circle cx="62" cy="51" r="2" fill="#fffaf0"/></>,
  guarda: <><path d="M17 65H83M25 65V24H33V31H41V24H50V31H59V24H67V31H75V65Z" fill="#d87860"/><path d="M42 65V52Q50 43 58 52V65M32 40H36M64 40H68"/></>,
  saber: <><path d="M15 64H85M22 64V40Q22 16 50 16T78 40V64Z" fill="#bfd6f2"/><path d="M27 64V42Q27 22 50 22T73 42V64M50 26V57M40 34L60 49M60 34L40 49"/><circle cx="50" cy="42" r="9" fill="#fffaf0"/><circle cx="50" cy="42" r="3" fill="#f2b632"/></>,
  festa: <><path d="M10 23Q50 43 90 23M14 25L21 39L28 30L35 44L42 34L50 47L58 34L65 44L72 30L79 39L86 25" fill="#b9d6bd"/><path d="M20 65H80M28 65V55Q50 42 72 55V65M37 65V55M63 65V55"/><circle cx="50" cy="55" r="4" fill="#f2b632"/></>,
};
const Cena = ({ tipo }: { tipo: Tipo }) => <svg className="mnt-cena" viewBox="0 0 100 72" fill="none" stroke="#1b2250" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="50" cy="38" r="29" fill="#fffaf0" opacity=".65"/>{CENAS[tipo]}</svg>;

/** Rosto da carta: faixa do tipo com custo, efeito e nome. */
export const Rosto = ({ c }: { c: Carta }) => (
  <>
    <span className="mnt-faixa" style={{ background: COR_TIPO[c.tipo] }}><Icone n={c.tipo} /><span className="mnt-custo">{c.moedas > 0 && <><b>{c.moedas}</b><Icone n="moeda" /></>}<Recursos u={c.custo} />{!c.custo && !c.moedas && <b>grátis</b>}</span></span>
    <ArteCarta c={c} />
    <Simbolos e={c.ef} />
    <strong>{c.nome}</strong>
  </>
);

function ArteCarta({ c }: { c: Carta }) {
  const [falhou, setFalhou] = useState(false);
  const src = arte(c.id);
  return src && !falhou
    ? <img className="mnt-cena mnt-arte" src={src} alt="" loading="lazy" onError={() => setFalhou(true)} />
    : <Cena tipo={c.tipo} />;
}

/** Tres camadas de cada monumento, de baixo para cima, em 120x100. */
const PARTES: ReactNode[][] = [
  [<path key="a" d="M34 92L42 62H78L86 92Z" fill="#fffaf0" />, <path key="b" d="M44 62L49 34H71L76 62ZM46 50H74" fill="#d8432a" />, <><path d="M48 34V18L60 8L72 18V34Z" fill="#f2b632" /><path d="M36 22L20 16M84 22L100 16M36 30H18M84 30H102" /></>],
  [<path key="a" d="M4 92L36 54L52 70L70 50L116 92Z" fill="#8fae97" />, <path key="b" d="M34 68V24M86 66V24M28 24H92" strokeWidth="6" />, <><path d="M44 58Q50 52 50 40Q50 28 60 28T70 40Q70 52 76 58Z" fill="#f2b632" /><circle cx="60" cy="62" r="4" fill="#d8432a" /></>],
  [<path key="a" d="M4 78Q18 68 32 78T60 78T88 78T116 78V92H4Z" fill="#7fb9c4" />, <><circle cx="60" cy="48" r="32" fill="#e2b98a" /><circle cx="60" cy="48" r="22" fill="#f7f0df" /></>, <><path d="M60 16V80M28 48H92M37 25L83 71M83 25L37 71" strokeWidth="4" /><circle cx="60" cy="48" r="7" fill="#d8432a" /></>],
  [<path key="a" d="M8 92Q60 62 112 92Z" fill="#b9d6bd" />, <path key="b" d="M36 82V14Q60 30 84 22V80" strokeWidth="7" />, <path key="c" d="M44 78V24M52 76V27M60 75V28M68 76V28M76 78V27" stroke="#d8432a" />],
  [<path key="a" d="M10 92Q8 62 38 64Q70 68 78 84Q92 92 110 78L104 92Z" fill="#d8764a" />, <path key="b" d="M30 66Q34 36 58 34L74 28L82 40L66 48Q52 50 54 72Z" fill="#d8764a" />, <><path d="M36 60L14 34L46 44Z" fill="#f2b632" /><path d="M82 34Q94 24 90 14Q104 22 100 34Q98 42 82 40Z" fill="#f2b632" /><circle cx="70" cy="36" r="1.500" /></>],
  [<ellipse key="a" cx="60" cy="82" rx="54" ry="11" fill="#7fb9c4" />, <><path d="M24 80V44Q24 30 34 30T44 44V80ZM76 80V44Q76 30 86 30T96 44V80Z" fill="#bfd6f2" /><path d="M30 60L38 48M82 60L90 48" /></>, <><path d="M46 82V30Q46 10 60 10T74 30V82Z" fill="#e6f0fb" /><path d="M54 50L66 32M54 62L66 44" /></>],
  [<path key="a" d="M8 92V76H36V92Z" fill="#c3c7d1" />, <path key="b" d="M36 92V60H62V92ZM62 92V44H84V92Z" fill="#fffaf0" />, <><path d="M84 92V28H110V92Z" fill="#4a74b4" /><path d="M97 4L100 12H108L102 17L104 25L97 20L90 25L92 17L86 12H94Z" fill="#f2b632" /></>],
];
export function Monumento({ cidade, etapas, arte: m }: { cidade: number; etapas: number; arte?: number }) {
  const nome = cidadeDe({ cidade, arte: m });
  if (m !== undefined) return (
    <div className="mnt-des mnt-maravilha" role="img" aria-label={`${nome.nome}, ${nome.monumento}: ${etapas} de 3 etapas`}>
      <CartaMaravilha arte={m} />
      <span className="mnt-fichas">{[0, 1, 2].map((i) => <img key={i} src={maravilha('ficha')} alt="" width="128" height="128" data-feita={i < etapas || undefined} />)}</span>
    </div>
  );
  return (
    <div className="mnt-des mnt-monumento">
    <Ilustracao id={CIDADES_ARTE[cidade]} className="mnt-monumento-arte" />
    <svg className="mnt-monumento-etapas" viewBox="0 0 120 100" fill="none" stroke="#1b2250" strokeWidth="2.500" strokeLinejoin="round" strokeLinecap="round" role="img" aria-label={`${nome.monumento}: ${etapas} de 3 etapas`}>
      <path d="M2 94H118" />
      {PARTES[cidade].map((x, i) => (i < etapas
        ? <motion.g key={`${i}s`} initial={{ y: -26, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 20 }}>{x}</motion.g>
        : <g key={i} opacity=".16" strokeDasharray="4 5">{x}</g>))}
    </svg>
    </div>
  );
}
