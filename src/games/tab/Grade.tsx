import { useState, type ReactNode } from 'react';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'motion/react';
import './tab.css';

interface Props {
  tab: (string | null)[];
  virado: boolean;
  render: (p: string) => ReactNode;
  /** nome da peca para leitor de tela */
  descrever: (p: string) => string;
  sel: number | null;
  destinos: Set<number>;
  ultimo: number[] | null;
  /** casa em perigo (rei em xeque) */
  alerta?: number | null;
  /** pecas que podem (ou devem) jogar agora */
  moveis?: Set<number>;
  onClick: (sq: number) => void;
  rotulo: string;
}

/** `rota` = casas percorridas ate aqui (a ultima e a posicao atual). */
interface Movel { id: number; p: string; rota: number[] }
interface Pecas { tab: (string | null)[]; lista: Movel[]; prox: number; saidas: Record<number, number> }

const PASSO = 0.2; // segundos por salto numa captura em sequencia
const casa = (m: Movel) => m.rota[m.rota.length - 1];
const novas = (tab: (string | null)[]): Pecas => {
  const lista = tab.flatMap((p, sq) => (p ? [{ id: sq, p, rota: [sq] }] : []));
  return { tab, lista, prox: 64, saidas: {} };
};

/** Casa `q` fica entre `a` e `b` na mesma diagonal/reta? */
function entre(a: number, b: number, q: number) {
  const [ar, ac, br, bc, qr, qc] = [a >> 3, a & 7, b >> 3, b & 7, q >> 3, q & 7];
  return (qr - ar) * (bc - ac) === (qc - ac) * (br - ar) && Math.min(ar, br) <= qr && qr <= Math.max(ar, br) && Math.min(ac, bc) <= qc && qc <= Math.max(ac, bc);
}

/** Descobre quem andou comparando dois tabuleiros: a identidade da peca e so visual, as regras nao a conhecem. */
function seguir(ant: Pecas, tab: (string | null)[], ultimo: number[] | null): Pecas {
  const sobra = new Map(ant.lista.map((m) => [casa(m), m]));
  const lista: Movel[] = [], falta: number[] = [];
  let prox = ant.prox;
  tab.forEach((p, sq) => {
    if (!p) return;
    const m = sobra.get(sq);
    if (m?.p === p) { sobra.delete(sq); lista.push(m.rota.length > 1 ? { ...m, rota: [sq] } : m); } else falta.push(sq);
  });
  if (!falta.length && !sobra.size) return { ...ant, tab }; // mesma posicao: mantem o movimento em curso
  const fim = ultimo?.[ultimo.length - 1];
  for (const sq of falta) {
    const p = tab[sq]!;
    const origem = sq === fim ? sobra.get(ultimo![0]) : [...sobra.values()].find((m) => m.p === p);
    if (origem) { sobra.delete(casa(origem)); lista.push({ id: origem.id, p, rota: sq === fim && ultimo!.length > 2 ? ultimo! : [casa(origem), sq] }); }
    else lista.push({ id: prox++, p, rota: [sq] });
  }
  // Capturadas somem quando a peca passa por elas.
  const saidas: Record<number, number> = {};
  for (const sq of sobra.keys()) {
    const i = ultimo ? ultimo.findIndex((a, k) => k + 1 < ultimo.length && entre(a, ultimo[k + 1], sq)) : 0;
    saidas[sq] = Math.max(i, 0) * PASSO + 0.1;
  }
  return { tab, lista: lista.sort((a, b) => a.id - b.id), prox, saidas };
}

/** Grade 8x8 compartilhada (xadrez/dama). `virado` gira para as pretas. As pecas ficam numa camada propria e deslizam da origem ao destino. */
export function Grade({ tab, virado, render, descrever, sel, destinos, ultimo, alerta, moveis, onClick, rotulo }: Props) {
  const [pecas, setPecas] = useState(() => novas(tab));
  if (pecas.tab !== tab) setPecas(seguir(pecas, tab, ultimo));
  const calmo = useReducedMotion();
  const idx = Array.from({ length: 64 }, (_, i) => (virado ? 63 - i : i));
  const pos = (sq: number) => ({ x: `${(virado ? 7 - (sq & 7) : sq & 7) * 100}%`, y: `${(virado ? 7 - (sq >> 3) : sq >> 3) * 100}%` });

  return (
    <MotionConfig reducedMotion="user">
      <div className="tab-grade" role="group" aria-label={rotulo}>
        <div className="tab-casas">
          {idx.map((sq) => {
            const p = tab[sq];
            const col = sq & 7, lin = sq >> 3;
            return (
              <button
                key={sq}
                type="button"
                className="tab-casa"
                data-escura={(lin + col) % 2 === 1 || undefined}
                data-sel={sq === sel || undefined}
                data-dest={destinos.has(sq) || undefined}
                data-cap={(destinos.has(sq) && !!p) || undefined}
                data-ult={ultimo?.includes(sq) || undefined}
                data-alerta={sq === alerta || undefined}
                data-movel={moveis?.has(sq) || undefined}
                aria-pressed={sq === sel}
                aria-label={`${'abcdefgh'[col]}${8 - lin}${p ? `, ${descrever(p)}` : ''}${destinos.has(sq) ? ', destino possível' : ''}`}
                onClick={() => onClick(sq)}
              >
                {(virado ? col === 7 : col === 0) && <span className="tab-coord tab-coord--lin">{8 - lin}</span>}
                {(virado ? lin === 0 : lin === 7) && <span className="tab-coord tab-coord--col">{'abcdefgh'[col]}</span>}
              </button>
            );
          })}
        </div>
        <div className="tab-pecas" aria-hidden="true">
          <AnimatePresence initial={false} custom={pecas.saidas}>
            {pecas.lista.map((m) => {
              const sq = casa(m), pts = m.rota.map(pos), saltos = m.rota.length - 1;
              const emRota = saltos > 1 && !calmo;
              return (
                <motion.span
                  key={m.id}
                  className="tab-movel"
                  data-sel={sq === sel || undefined}
                  data-andou={saltos > 0 || undefined}
                  custom={pecas.saidas}
                  variants={{ sai: (s: Record<number, number>) => ({ opacity: 0, scale: 0.55, transition: { duration: 0.18, delay: s[sq] ?? 0.1 } }) }}
                  initial={{ ...pos(sq), opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1, x: emRota ? pts.map((q) => q.x) : pts[saltos].x, y: emRota ? pts.map((q) => q.y) : pts[saltos].y }}
                  exit="sai"
                  transition={emRota ? { duration: PASSO * saltos, ease: 'easeInOut' } : { type: 'spring', bounce: 0, duration: 0.34 }}
                >
                  <span className="tab-peca">{render(m.p)}</span>
                </motion.span>
              );
            })}
          </AnimatePresence>
        </div>
      </div>
    </MotionConfig>
  );
}

/** Faixa de um jogador: nome, cor, pecas que capturou e indicador de vez. */
export function Jogador({ id, nome, cor, vez, eu, capturadas, children }: { id: string; nome: string; cor: 'w' | 'b'; vez: boolean; eu?: boolean; capturadas: string[]; children?: ReactNode }) {
  return (
    <div className="tab-jogador" data-assento={id} data-vez={vez || undefined} data-eu={eu || undefined}>
      <i className="tab-jogador__cor" data-cor={cor} aria-hidden="true" />
      <strong>{nome}{eu && <em> (você)</em>}</strong>
      <span className="tab-jogador__capt" role="img" aria-label={`${capturadas.length} peças capturadas`}>{children}</span>
    </div>
  );
}
