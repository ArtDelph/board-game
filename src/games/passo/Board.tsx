import type { BoardProps } from 'boardgame.io/react';
import { motion } from 'motion/react';
import { contam, somaCartas, total, type PassoState } from '../../../games/passo/game';
import { Avatar, Mesa, nomeDe, useSomAoMudar } from '../festa/Mesa';
import '../festa/novos.css';
import './passo.css';

export const Abacaxi = ({ n }: { n: number }) => (
  <svg className="ps-abacaxi" viewBox="0 0 100 140" role="img" aria-label={`Abacaxi ${n}`}>
    <rect x="3" y="3" width="94" height="134" rx="12" fill="#fffdf7" stroke="#1b2250" strokeWidth="4" />
    <g stroke="#1b2250" strokeWidth="3" strokeLinejoin="round">
      <path d="M50 52L28 26l15 7-3-22 10 15 10-15-3 22 15-7z" fill="#8fbe6a" />
      <ellipse cx="50" cy="89" rx="33" ry="40" fill="#f2b632" />
      <path d="M22 70l52 52M20 96l30 30M38 52l43 43M78 70l-52 52M80 96l-30 30M62 52L19 95" fill="none" strokeWidth="1.5" opacity=".45" />
    </g>
    <circle cx="50" cy="90" r="23" fill="#fffdf7" stroke="#1b2250" strokeWidth="3" />
    <text x="50" y="101" textAnchor="middle" fontFamily="Fraunces, Georgia, serif" fontSize="30" fontWeight="800" fill="#1b2250">{n}</text>
  </svg>
);

export const Ficha = () => (
  <svg className="ps-ficha" viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="10" fill="#d8432a" stroke="#1b2250" strokeWidth="2" />
    <circle cx="12" cy="12" r="5" fill="none" stroke="#fffdf7" strokeWidth="2" strokeDasharray="3 2" />
  </svg>
);

/** Cartas em ordem, agrupadas por sequência: só a primeira de cada grupo conta. */
function Cartas({ cartas }: { cartas: number[] }) {
  if (!cartas.length) return <p className="ps-nada">nenhum abacaxi</p>;
  const grupos: number[][] = [];
  for (const c of cartas) {
    if (contam(cartas).includes(c)) grupos.push([c]);
    else grupos[grupos.length - 1].push(c);
  }
  return (
    <ul className="ps-cartas">
      {grupos.map((g) => (
        <li key={g[0]} aria-label={g.length > 1 ? `Sequência de ${g[0]} a ${g[g.length - 1]}, conta ${g[0]}` : `Abacaxi ${g[0]}`}>
          {g.map((c, i) => <b key={c} data-fora={i > 0 || undefined}>{c}</b>)}
        </li>
      ))}
    </ul>
  );
}

export function PassoBoard({ G, ctx, moves, playerID: eu, matchData }: BoardProps<PassoState>) {
  const nome = nomeDe(matchData);
  const fim = !!ctx.gameover;
  const vez = ctx.currentPlayer;
  const minha = !fim && eu === vez;
  const faltam = matchData?.some((m) => !m.name);
  const minhas = eu != null ? G.fichas[eu] ?? 0 : 0;
  useSomAoMudar(`${G.carta}-${G.naCarta}-${fim}`, fim ? 'skVitoria' : 'virar');

  const status = fim ? `Venceu: ${(ctx.gameover.vencedores as string[]).map(nome).join(' e ')}` : minha ? 'Sua vez: passa ou pega?' : `Vez de ${nome(vez)}`;
  const u = G.ultima;
  const quem = u && (u.p === eu ? 'Você' : nome(u.p));
  const recado = !u ? null : u.pegou === null ? `${quem} pagou 1 ficha.` : `${quem} ficou com o ${u.pegou}${u.fichas ? ` e ${u.fichas} ficha${u.fichas > 1 ? 's' : ''}` : ''}.`;

  const jogador = (p: string) => (
    <li key={p} className="ps-jogador" data-assento={p} data-eu={p === eu || undefined} data-vez={(!fim && p === vez) || undefined}>
      <header>
        <Avatar p={p} nome={nome(p)} />
        <strong>{p === eu ? 'Você' : nome(p)}</strong>
        <span title="Soma dos abacaxis que contam">{somaCartas(G.cartas[p])}</span>
      </header>
      <Cartas cartas={G.cartas[p]} />
    </li>
  );
  const ids = Object.keys(G.cartas);
  const placar = fim ? ids.map((p) => [p, total(G.cartas[p], G.fichas[p] ?? 0)] as const).sort((a, b) => a[1] - b[1]) : [];

  return (
    <Mesa titulo="No Thanks!" status={status} extra={fim ? 'Vence o menor total' : recado ?? 'Passe o abacaxi adiante'}>
      <ul className="ps-outros" aria-label="Jogadores">{ids.filter((p) => p !== eu).map(jogador)}</ul>

      {fim ? (
        <section className="fs-cartao" aria-label="Placar final">
          <h3>Placar final</h3>
          <ol className="fs-placar">
            {placar.map(([p, v]) => (
              <li key={p} data-lider={v === placar[0][1] || undefined}>
                <em>{placar.findIndex((x) => x[1] === v) + 1}º</em><Avatar p={p} nome={nome(p)} /><strong>{nome(p)}</strong>
                <span className="ps-conta"><small>{somaCartas(G.cartas[p])} − {G.fichas[p]} fichas =</small> {v}</span>
              </li>
            ))}
          </ol>
        </section>
      ) : (
        <section className="fs-cartao ps-centro">
          <div className="ps-mesa">
            <motion.div key={G.carta} initial={{ rotateY: 90, opacity: 0 }} animate={{ rotateY: 0, opacity: 1 }} transition={{ type: 'spring', bounce: 0.25, duration: 0.5 }}>
              <Abacaxi n={G.carta!} />
            </motion.div>
            <div className="ps-info">
              <p><Ficha /><motion.b key={G.naCarta} initial={{ scale: 1.4 }} animate={{ scale: 1 }}>{G.naCarta}</motion.b> no abacaxi</p>
              <p className="ps-monte">{G.resta ? `${G.resta} no monte` : 'É o último!'}</p>
            </div>
          </div>
          {minha && (
            <div className="ps-acoes">
              <button type="button" className="ft-btn" disabled={!!faltam || !minhas} onClick={() => moves.pagar()}>Passo! (1 ficha)</button>
              <button type="button" className="ft-btn ft-btn--verm" disabled={!!faltam} onClick={() => moves.pegar()}>Pegar o {G.carta}</button>
            </div>
          )}
          {minha && !minhas && <p className="fs-mudo">Sem fichas: você tem de pegar.</p>}
          {faltam && <p className="fs-mudo">Esperando todos entrarem.</p>}
        </section>
      )}

      {eu != null && G.cartas[eu] && (
        <>
          <ul className="ps-eu">{jogador(eu)}</ul>
          {!fim && <p className="ps-fichas"><Ficha /><b>{minhas}</b> {minhas === 1 ? 'ficha sua' : 'fichas suas'} (só você vê)</p>}
        </>
      )}
    </Mesa>
  );
}
