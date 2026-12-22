import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useAnimate, useReducedMotion } from 'motion/react';
import type { Disco as TDisco, SkullState } from '../../../games/skull/game';
import { Disco, Icone } from '../../../assets/skull';
import { escala, mola, molaViva, useAnterior, useTremor, type OrigemRef } from './Fx';

const DISCOS_INICIAIS = 4;

/** Placar: 2 marcadores (desafios vencidos); o ponto novo "acende" com pulso dourado. */
export function Placar({ pontos }: { pontos: number }) {
  return (
    <span className="sk-placar" role="img" aria-label={`${pontos} de 2 pontos`}>
      {[0, 1].map((i) => (
        <motion.span key={i} className="sk-marca" data-ganho={i < pontos || undefined} initial={false}
          animate={i < pontos ? { scale: [1, 1.6, 1], rotate: [0, -20, 0] } : { scale: 1, rotate: 0 }} transition={{ duration: 0.55, ease: 'easeOut', delay: 0.35 }} />
      ))}
    </span>
  );
}

/** Discos restantes do jogador (dos 4 iniciais); o disco perdido se desfaz sobre os marcadores. */
function Restantes({ n, mao, perdido }: { n: number; mao: number; perdido: { k: number; tipo: TDisco } | null }) {
  return (
    <span className="sk-rest" title={`${n} disco${n === 1 ? '' : 's'} restante${n === 1 ? '' : 's'}, ${mao} na mão`}>
      <span className="sk-pips" aria-hidden="true">
        {Array.from({ length: DISCOS_INICIAIS }, (_, i) => (
          <motion.span key={i} className="sk-pip" data-perdido={i >= n || undefined} initial={false} animate={{ scale: i >= n ? [1.6, 1] : 1 }} transition={mola} />
        ))}
      </span>
      <small>{n} disco{n === 1 ? '' : 's'} · {mao} na mão</small>
      <AnimatePresence>
        {perdido && (
          <motion.span key={perdido.k} className="sk-perdido" aria-hidden="true"
            initial={{ opacity: 1, scale: 1, rotate: 0, y: 0 }} animate={{ opacity: 0, scale: 1.5, rotate: 40, y: -18 }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}>
            <Disco tipo={perdido.tipo} />
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

const inclinacao = (i: number) => ((i * 37) % 9) - 4;

interface CamadaProps {
  p: string;
  i: number;
  d: TDisco;
  meu: boolean;
  revelado: boolean;
  atraso: number;
  caveira: boolean;
  voo: OrigemRef | undefined;
}

/** Disco da pilha: entra (voando da minha mao ou caindo), vira em 3D ao ser revelado e destaca rosa/caveira. */
function Camada({ i, d, meu, revelado, atraso, caveira, voo }: CamadaProps) {
  const reduzido = useReducedMotion();
  const [scope, anim] = useAnimate<HTMLSpanElement>();
  const [tremor, tremer] = useTremor<HTMLSpanElement>();
  // Captura a origem uma unica vez, no nascimento do disco.
  const [origem] = useState(() => (voo?.current && performance.now() - voo.current.t < 1500 ? voo.current.r : null));
  const [brilho, setBrilho] = useState(0);
  const antRev = useAnterior(revelado);

  useLayoutEffect(() => {
    if (!origem || !voo) return;
    voo.current = null;
    const el = scope.current;
    if (!el || reduzido) return;
    const r = el.getBoundingClientRect();
    const s = escala(el);
    const dx = (origem.left + origem.width / 2 - (r.left + r.width / 2)) / s;
    const dy = (origem.top + origem.height / 2 - (r.top + r.height / 2)) / s;
    anim(el, { x: [dx, 0], y: [dy, 0], scale: [origem.width / r.width || 1, 1], rotate: [-25, inclinacao(i)] }, { type: 'spring', bounce: 0.18, duration: 0.5 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!revelado || antRev) return;
    setBrilho((b) => b + 1);
    if (d === 'c' || caveira) tremer(atraso + 0.4);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revelado]);

  return (
    <motion.span ref={scope} className="sk-camada" style={{ zIndex: i }}
      initial={origem ? false : { opacity: 0, y: -28, scale: 0.7, rotate: inclinacao(i) - 10 }}
      animate={{ opacity: 1, y: revelado ? -4 : 0, scale: 1, rotate: inclinacao(i) }}
      exit={{ opacity: 0, y: 22, scale: 0.6, transition: { duration: 0.25, delay: (i % 4) * 0.04 } }} transition={molaViva}>
      <span ref={tremor} className="sk-camada__tremor">
        <motion.span className="sk-camada__giro" initial={false} animate={{ rotateY: revelado ? 180 : 0 }}
          transition={{ type: 'spring', bounce: 0.15, duration: 0.55, delay: revelado ? atraso : 0 }}>
          <span className="sk-face"><Disco tipo={meu ? d : 'x'} /></span>
          <span className="sk-face sk-face--verso"><Disco tipo={d} /></span>
        </motion.span>
        {brilho > 0 && (
          <motion.span key={brilho} className="sk-camada__brilho" data-tipo={d} aria-hidden="true" initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: [0, 1, 0], scale: [0.9, 1.15, 1.2] }} transition={{ duration: 1.1, delay: atraso + 0.3, ease: 'easeOut' }} />
        )}
      </span>
    </motion.span>
  );
}

interface Props {
  p: string;
  nome: string;
  G: SkullState;
  vez: boolean;
  eu?: boolean;
  podeRevelar: boolean;
  onRevelar: () => void;
  /** Origem do disco que saiu da minha mao (so no meu assento). */
  voo?: OrigemRef;
}

/** Assento de um jogador: nome, placar, selos de estado, pilha e discos restantes. */
export function Assento({ p, nome, G, vez, eu, podeRevelar, onRevelar, voo }: Props) {
  const pil = G.pilha[p];
  const fora = G.discos[p].length === 0;
  const desafiante = G.apostador === p;
  const passou = !!G.passou[p] && G.etapa === 'apostar';
  const visiveis = pil.length - G.reveladas[p];

  // Reveladas antes deste render: escalona a virada quando varios discos viram juntos.
  const revAnt = useRef(G.reveladas[p]);
  const revBase = G.reveladas[p] < revAnt.current ? 0 : revAnt.current;
  useEffect(() => { revAnt.current = G.reveladas[p]; }, [G.reveladas, p]);

  // Disco perdido: detectado pela queda de G.discos[p].
  const [perdido, setPerdido] = useState<{ k: number; tipo: TDisco } | null>(null);
  const discosAnt = useRef(G.discos[p]);
  useEffect(() => {
    const a = discosAnt.current, b = G.discos[p];
    discosAnt.current = b;
    if (b.length >= a.length) return;
    const tipo: TDisco = eu ? (a.filter((x) => x === 'c').length > b.filter((x) => x === 'c').length ? 'c' : 'r') : 'x';
    setPerdido({ k: Date.now(), tipo });
    const t = setTimeout(() => setPerdido(null), 950);
    return () => clearTimeout(t);
  }, [G.discos, p, eu]);

  return (
    <article data-assento={p} className="sk-assento" data-vez={vez || undefined} data-fora={fora || undefined} data-eu={eu || undefined} data-desafiante={desafiante || undefined} aria-label={`${nome}${eu ? ' (você)' : ''}`}>
      <header className="sk-assento__cab">
        <strong title={nome}>{nome}{eu && <em> (você)</em>}</strong>
        <Placar pontos={G.pontos[p]} />
      </header>
      <div className="sk-selos">
        <AnimatePresence initial={false}>
          {vez && !fora && <motion.span key="vez" className="sk-selo sk-selo--vez" initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.6 }} transition={molaViva}>Vez</motion.span>}
          {desafiante && <motion.span key="des" className="sk-selo sk-selo--desafio" initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.6 }} transition={molaViva}><Icone id="alvo" />Desafiante</motion.span>}
          {passou && <motion.span key="pas" className="sk-selo sk-selo--passou" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={mola}>Passou</motion.span>}
          {fora && <motion.span key="fora" className="sk-selo sk-selo--fora" initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={mola}>Eliminado</motion.span>}
        </AnimatePresence>
      </div>
      <button type="button" className="sk-pilha" disabled={!podeRevelar} data-alvo={podeRevelar || undefined} onClick={onRevelar}
        aria-label={`Pilha de ${nome}: ${pil.length} disco${pil.length === 1 ? '' : 's'}${podeRevelar ? '. Clique para revelar o disco do topo' : ''}`}>
        <AnimatePresence initial={false}>
          {pil.map((d, i) => {
            const revelado = i >= visiveis;
            const ordem = pil.length - 1 - i - revBase; // posicao entre os recem-revelados (0 = topo)
            return (
              <Camada key={`${p}-${i}`} p={p} i={i} d={d} meu={!!eu} revelado={revelado} atraso={revelado && ordem > 0 ? ordem * 0.18 : 0}
                caveira={G.caveiraDe === p && d === 'c'} voo={i === pil.length - 1 ? voo : undefined} />
            );
          })}
        </AnimatePresence>
        {!pil.length && <span className="sk-vazia">sem pilha</span>}
        {podeRevelar && <span className="sk-pilha__dica"><Icone id="revelar" />Revelar</span>}
      </button>
      <Restantes n={G.discos[p].length} mao={G.mao[p].length} perdido={perdido} />
    </article>
  );
}
