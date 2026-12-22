import { useEffect, useRef, useState } from 'react';
import { playSom, precarregarSons } from '../coup/som';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import type { BoardProps } from 'boardgame.io/react';
import type { Carta, ItoState } from '../../../games/ito/game';
import { TEMAS } from '../../../games/ito/temas';
import verso from '../../../assets/ito/verso.png';
import zero from '../../../assets/ito/zero.png';
import './ito.css';

const mola = { type: 'spring', bounce: 0, duration: 0.4 } as const;

/** Carta de numero: numero grande e fio ondulado com cor propria (so visual). */
function Numero({ n }: { n: number }) {
  const cor = `hsl(${(n * 47) % 360} 55% 52%)`;
  return (
    <div className="ito-carta ito-num" aria-label={`Carta ${n}`}>
      <b>{n}</b>
      <svg viewBox="0 0 100 20" aria-hidden="true"><path d="M0 12 C12 2 22 22 34 12 S58 2 70 12 S90 18 100 10" fill="none" stroke={cor} strokeWidth="3" strokeLinecap="round" /></svg>
    </div>
  );
}
const Verso = () => <img className="ito-carta ito-verso" src={verso} alt="Carta virada" draggable={false} />;

export function ItoBoard({ G, moves, playerID, matchData }: BoardProps<ItoState>) {
  const nome = (id: string) => matchData?.find((m) => String(m.id) === id)?.name ?? `Jogador ${Number(id) + 1}`;
  const [sel, setSel] = useState<number | null>(null);
  const [dicas, setDicas] = useState<Record<number, string>>({});
  useEffect(() => { precarregarSons(); }, []);
  const eu = playerID;
  const porId = (id: number) => G.cartas.find((c) => c.id === id) as Carta;
  const minhas = G.cartas.filter((c) => c.dono === eu);
  const area = G.areaTurma ?? TEMAS[Math.ceil(G.topo / 5) - 1];
  const temaAtual = G.tema !== null ? area[G.tema] : null;
  const ordenando = G.fase === 'tema' || G.fase === 'ordem';
  const algumPronto = Object.values(G.pronto).some(Boolean);
  const euPronto = !!eu && G.pronto[eu];
  const todasNaLinha = minhas.length > 0 && minhas.every((c) => G.linha.includes(c.id));

  const faseAnt = useRef(G.fase);
  const revAnt = useRef(G.reveladas);
  useEffect(() => {
    if (G.fase !== faseAnt.current) {
      if (G.fase === 'revelar') playSom('embaralhar');
      else if (G.fase === 'fim') playSom(G.resultado === 'vitoria' ? 'moedasPremio' : 'virar');
      else if (G.fase === 'tema') playSom('distribuir');
      faseAnt.current = G.fase;
    } else if (G.reveladas !== revAnt.current) playSom('virar');
    revAnt.current = G.reveladas;
  }, [G.fase, G.reveladas, G.resultado]);
  useEffect(() => { if (!ordenando) setSel(null); }, [ordenando]);

  const status =
    G.fase === 'tema' ? 'Escolham juntos um dos 5 temas'
    : G.fase === 'ordem' ? (euPronto ? 'Aguardando os outros marcarem Pronto…' : 'Deem dicas pelo tema e ordenem as cartas na linha')
    : G.fase === 'revelar' ? 'Virem as cartas uma a uma, da esquerda para a direita'
    : G.resultado === 'vitoria' ? 'Vitória! Todas em ordem 🎉' : 'Ops! Fora de ordem';

  const colocar = (pos: number) => { if (sel === null) return; moves.colocar(sel, pos); setSel(null); };

  const cartaNaLinha = (id: number) => {
    const c = porId(id);
    const minha = c.dono === eu;
    const visivel = c.n !== null;
    return (
      <motion.li layout transition={mola} key={id} className="ito-item" data-sel={sel === id || undefined} data-eu={minha || undefined}>
        <button type="button" className="ito-cbtn" disabled={!minha || !ordenando} onClick={() => setSel(sel === id ? null : id)} aria-label={minha ? 'Selecionar minha carta para mover' : 'Carta de outro jogador'}>
          {visivel ? <Numero n={c.n!} /> : <Verso />}
        </button>
        <small>{c.dono ? nome(c.dono) : '?'}</small>
        {c.dica && <em>{c.dica}</em>}
      </motion.li>
    );
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="ito-mesa">
        <header className="ito-topo">
          <h2>Ito</h2>
          <p className="ito-status" role="status" aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              <motion.span key={status} style={{ display: 'inline-block' }} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ ...mola, duration: 0.3 }}>{status}</motion.span>
            </AnimatePresence>
          </p>
          <p className="ito-rodada">Rodada {G.rodada} · Sequência {G.sequencia} · Recorde {G.recorde}{G.extremo ? ' · MODO EXTREMO' : ''}</p>
          {G.extremo && <p className="ito-extremo">Modo Extremo: ninguém vê de quem é cada carta nem as dicas escritas. Falem as dicas em voz alta e lembrem quem jogou o quê.</p>}
        </header>

        <ul className="ito-jogadores" aria-label="Jogadores">
          {Object.keys(G.pronto).map((p) => (
            <li key={p} data-assento={p} data-eu={p === eu || undefined} data-pronto={G.pronto[p] || undefined}>
              {nome(p)} · {G.cartas.filter((c) => c.dono === p).length} carta(s){G.pronto[p] ? ' ✓' : ''}
            </li>
          ))}
        </ul>

        <section className="ito-tema" aria-label="Temas">
          <p className="ito-topo-num">Carta do topo: <b>{G.topo}</b> · {G.areaTurma ? 'temas da turma' : `área ${Math.ceil(G.topo / 5) * 5 - 4}–${Math.ceil(G.topo / 5) * 5}`}</p>
          <div className="ito-temas">
            {area.map((t, i) => (
              <button key={i} type="button" className="ito-tbtn" data-ativo={G.tema === i || undefined} disabled={!ordenando || algumPronto || !eu} onClick={() => moves.escolherTema(i)}>{t[0]}</button>
            ))}
          </div>
          {temaAtual && <p className="ito-escala"><span>1 = {temaAtual[1]}</span><span>100 = {temaAtual[2]}</span></p>}
        </section>

        <section className="ito-linha-area" aria-label="Linha de cartas">
          <div className="ito-linha-rot"><span>1</span><i aria-hidden="true" /><span>100</span></div>
          <ol className="ito-linha">
            <li className="ito-item"><img className="ito-carta ito-zero" src={zero} alt="Carta zero" draggable={false} /><small>zero</small></li>
            {G.linha.map((id, i) => (
              [
                <li key={`s${i}`} className="ito-slot-li"><button type="button" className="ito-slot" disabled={sel === null || !ordenando} onClick={() => colocar(i)} aria-label={`Colocar na posição ${i + 1}`}>+</button></li>,
                cartaNaLinha(id),
              ]
            ))}
            <li key="sfim" className="ito-slot-li"><button type="button" className="ito-slot" disabled={sel === null || !ordenando} onClick={() => colocar(G.linha.length)} aria-label="Colocar no fim">+</button></li>
          </ol>
        </section>

        {G.fase === 'fim' && (
          <section className={`ito-resultado ito-resultado--${G.resultado}`}>
            <p>{G.resultado === 'vitoria' ? `Vitória! Sequência: ${G.sequencia}. Na próxima rodada, mais uma carta entra em jogo.` : 'A ordem estava errada. Sequência zerada.'}</p>
            <button type="button" className="ito-btn" disabled={!eu} onClick={() => moves.novaRodada()}>Próxima rodada</button>
          </section>
        )}

        {eu && (
          <section className="ito-minhas" aria-label="Minhas cartas">
            <h3>Suas cartas</h3>
            <ul>
              {minhas.map((c) => {
                const naLinha = G.linha.includes(c.id);
                return (
                  <li key={c.id} data-sel={sel === c.id || undefined}>
                    <button type="button" className="ito-cbtn" disabled={!ordenando} onClick={() => setSel(sel === c.id ? null : c.id)} aria-label={`Selecionar carta ${c.n}`}>
                      {c.n !== null && <Numero n={c.n} />}
                    </button>
                    <span className="ito-estado">{naLinha ? 'na linha' : 'na mão'}</span>
                    <form onSubmit={(e) => { e.preventDefault(); moves.dica(c.id, dicas[c.id] ?? c.dica); }}>
                      <input value={dicas[c.id] ?? c.dica} maxLength={60} placeholder="Dica (opcional)" disabled={G.fase !== 'ordem'} onChange={(e) => setDicas({ ...dicas, [c.id]: e.target.value })} onBlur={() => dicas[c.id] !== undefined && dicas[c.id] !== c.dica && moves.dica(c.id, dicas[c.id])} />
                    </form>
                    {naLinha && ordenando && <button type="button" className="ito-link" onClick={() => moves.tirar(c.id)}>tirar da linha</button>}
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <footer className="ito-base">
          {G.fase === 'ordem' && eu && <button type="button" className="ito-btn" disabled={!todasNaLinha} onClick={() => moves.pronto()}>{euPronto ? 'Cancelar pronto' : 'Pronto'}</button>}
          {G.fase === 'revelar' && <button type="button" className="ito-btn" disabled={!eu} onClick={() => moves.revelar()}>Virar próxima carta</button>}
          {G.fase === 'revelar' && G.reveladas === 0 && eu && <button type="button" className="ito-btn ito-btn--sec" onClick={() => moves.voltar()}>Voltar a ordenar</button>}
          {sel !== null && ordenando && <p className="ito-dica-uso">Toque em um “+” da linha para colocar a carta.</p>}
        </footer>
      </div>
    </MotionConfig>
  );
}
