import { motion, useReducedMotion } from 'motion/react';
import { CLAS, META_TRILHA, type Carta, type Cla, type Ficha } from '../../../games/novecaudas/game';
import azul from '../../../assets/novecaudas/azul.webp';
import laranja from '../../../assets/novecaudas/laranja.webp';
import branca from '../../../assets/novecaudas/branca.webp';
import preta from '../../../assets/novecaudas/preta.webp';
import katana from '../../../assets/novecaudas/katana.webp';
import verso from '../../../assets/novecaudas/verso.webp';
import trilha from '../../../assets/novecaudas/trilha.webp';

export const CLAES: readonly Cla[] = [0, 1];

export const DESCRICAO_FICHA: Record<Ficha, string> = {
  troca: 'Inverte os totais dos dois clãs ao apurar a vaza.',
  oculta: 'Revela sua carta só no fim da vaza. Pode esconder um número ou uma Raposa Branca.',
  olhar: 'Traz para a sua mão uma carta disponível da última vaza.',
  parar: 'Mantém as duas raposas onde estão, qualquer que seja o total.',
  mais3: 'Soma 3 ao clã escolhido antes de aplicar as inversões.',
};

const ESPECIAIS = {
  branca: { nome: 'Raposa Branca', curto: 'Branca', arte: branca },
  preta: { nome: 'Raposa Preta', curto: 'Preta', arte: preta },
  katana: { nome: 'Katana', curto: 'Katana', arte: katana },
};

export function nomeCarta(carta: Carta | null): string {
  if (!carta) return 'Carta fechada';
  if (carta.tipo !== 'num') return ESPECIAIS[carta.tipo].nome;
  return carta.cor === null ? `${carta.valor}` : `${carta.valor} do clã ${CLAS[carta.cor]}`;
}

export function Emblema({ cla, grande = false }: { cla: Cla; grande?: boolean }) {
  return (
    <svg className={grande ? 'nc-icone nc-icone-grande' : 'nc-icone'} data-cla={cla}
      viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {cla === 0 ? (
        <path d="M2 9c3-4 6-4 10 0s7 4 10 0M2 15c3-4 6-4 10 0s7 4 10 0" />
      ) : (
        <>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2" />
        </>
      )}
    </svg>
  );
}

export function SeloCla({ cla }: { cla: Cla }) {
  return <span className="nc-selo" data-cla={cla}><Emblema cla={cla} />{CLAS[cla]}</span>;
}

const SIMBOLOS_FICHA = {
  troca: <path d="M3 7h17m-4-4 4 4-4 4m5 6H4m4-4-4 4 4 4" />,
  oculta: <><rect x="6" y="3" width="12" height="18" rx="2" /><path d="m12 8 3 4-3 4-3-4z" /></>,
  olhar: <><path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12Z" /><circle cx="12" cy="12" r="2.5" /></>,
  parar: <><rect x="4" y="4" width="16" height="16" rx="4" /><path d="M10 8v8m4-8v8" /></>,
  mais3: <><circle cx="12" cy="12" r="9" /><path d="M12 8v8m-4-4h8" /></>,
};

export function IconeFicha({ ficha, grande = false }: { ficha: Ficha; grande?: boolean }) {
  return (
    <svg className={grande ? 'nc-icone nc-icone-grande' : 'nc-icone'}
      viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {SIMBOLOS_FICHA[ficha]}
    </svg>
  );
}

function IconeEspecial({ tipo }: { tipo: keyof typeof ESPECIAIS }) {
  return (
    <svg className="nc-icone" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {tipo === 'katana'
        ? <path d="M4 20 19 5l2-2-1 5-10 10m-4-4 4 4" />
        : tipo === 'branca'
          ? <path d="m12 2 2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6z" />
          : <path d="M19 16A8 8 0 0 1 8 5a8 8 0 1 0 11 11Z" fill="currentColor" />}
    </svg>
  );
}

export function CartaIlustrada({ carta }: { carta: Carta | null }) {
  const tipo = carta?.tipo;
  const cla = tipo === 'num' ? carta?.cor ?? null : null;
  const especial = tipo && tipo !== 'num' ? ESPECIAIS[tipo] : null;
  const imagem = especial?.arte ?? (cla === 0 ? azul : cla === 1 ? laranja : verso);
  const rotulo = especial?.curto ?? (cla !== null && carta ? `${carta.valor} ${CLAS[cla]}` : 'Fechada');

  return (
    <span className="nc-carta" data-cla={cla ?? undefined}>
      <img src={imagem} alt="" width={360} height={540} draggable={false} />
      <span className="nc-carta-rotulo">
        {cla !== null && <Emblema cla={cla} />}
        {tipo && tipo !== 'num' && <IconeEspecial tipo={tipo} />}
        <span aria-label={nomeCarta(carta)}>{rotulo}</span>
      </span>
    </span>
  );
}

function useMovimentoCalmo() {
  const reduzido = useReducedMotion();
  return reduzido === true || (
    typeof document !== 'undefined' && document.documentElement.hasAttribute?.('data-calma')
  );
}

export function CartaDaVaza({
  carta, destruida = false, oculta = false,
}: {
  carta: Carta | null;
  destruida?: boolean;
  oculta?: boolean;
}) {
  const calmo = useMovimentoCalmo();

  return (
    <span className="nc-carta-vaza" data-destruida={destruida || undefined}>
      <motion.span style={{ display: 'block' }} initial={false}
        animate={{ rotateY: destruida && !calmo ? [0, 85, 0] : 0 }}
        transition={{ duration: calmo ? 0 : 0.34 }}>
        <CartaIlustrada carta={destruida ? null : carta} />
      </motion.span>
      {destruida && <small>Destruída · {nomeCarta(carta)}</small>}
      {!destruida && oculta && carta && <small>Oculta aos demais</small>}
    </span>
  );
}

function Raposa({ cla }: { cla: Cla }) {
  return (
    <svg viewBox="0 0 36 30" aria-hidden="true" fill="none"
      stroke="currentColor" strokeWidth="1.65" strokeLinejoin="round">
      <path d="M3 3l11 6h8l11-6-2 13c-1 5-8 9-13 12C13 25 6 21 5 16Z" fill="#fffdf7" />
      <path d="m3 3 11 6-5 6-4 1Zm30 0L22 9l5 6 4 1Z" fill="currentColor" />
      {cla === 0 ? <path d="M13 13q2-3 5 0t5 0" /> : <circle cx="18" cy="13" r="2.2" fill="currentColor" />}
      <path d="m10 18 4 2m12-2-4 2m-6 3 2 2 2-2" strokeLinecap="round" />
    </svg>
  );
}

const CASAS = Array.from({ length: META_TRILHA + 1 }, (_, i) => i);
const LARGURA_CASA = 100 / CASAS.length;

export function Trilha({ posicoes }: { posicoes: readonly [number, number] }) {
  const calmo = useMovimentoCalmo();

  const faixa = (cla: Cla) => (
    <div className="nc-faixa" data-cla={cla} aria-hidden="true">
      <motion.span className="nc-raposa" style={{ width: `${LARGURA_CASA}%` }}
        initial={false} animate={{ x: `${posicoes[cla] * 100}%` }}
        transition={{ duration: calmo ? 0 : 0.46, ease: 'easeInOut' }}>
        <Raposa cla={cla} />
      </motion.span>
    </div>
  );

  return (
    <figure className="nc-trilha" aria-label="Trilha da Sabedoria, da casa 0 à casa 13">
      <img className="nc-paisagem" src={trilha} alt="" width={1200} height={400} draggable={false} />
      <div className="nc-tabua">
        {faixa(0)}
        <ol className="nc-casas" style={{ gridTemplateColumns: `repeat(${CASAS.length}, minmax(0, 1fr))` }}
          aria-label="Casas da trilha">
          {CASAS.map((casa) => <li key={casa}>{casa}</li>)}
        </ol>
        {faixa(1)}
      </div>
      <figcaption className="nc-posicoes">
        {CLAES.map((cla) => (
          <span key={cla}><SeloCla cla={cla} /> casa {posicoes[cla]}</span>
        ))}
      </figcaption>
    </figure>
  );
}
