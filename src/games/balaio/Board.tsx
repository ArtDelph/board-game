import type { BoardProps } from 'boardgame.io/react';
import { motion } from 'motion/react';
import { DADOS, LIMITE_PODRES, type BalaioState } from '../../../games/balaio/game';
import { Assentos, Comecar, Mesa, nomeDe, Placar, useSomAoMudar } from '../festa/Mesa';
import { Dado } from './Dado';
import './balaio.css';

export function BalaioBoard({ G, ctx, moves, playerID: eu, matchData }: BoardProps<BalaioState>) {
  const nome = nomeDe(matchData);
  const fim = !!ctx.gameover;
  const vez = ctx.currentPlayer;
  const minha = !fim && eu === vez;
  const faltam = matchData?.some((m) => !m.name);
  useSomAoMudar(`${G.rolagem}-${vez}-${fim}`, fim ? 'skVitoria' : G.tombo ? 'contestar' : 'virar');

  const status = fim ? `Venceu: ${(ctx.gameover.vencedores as string[]).map(nome).join(' e ')}` : minha ? (G.balaio ? 'Guardar ou colher mais?' : 'Sua vez: colha') : `Vez de ${nome(vez)}`;

  return (
    <Mesa titulo="Balaio" status={status} extra={G.ultima && !fim ? 'Última volta!' : `Meta: ${G.meta} frutas`}>
      <Assentos ids={Object.keys(G.pontos)} nome={nome} eu={eu} vez={fim ? null : vez} pontos={G.pontos} />
      {fim ? (
        <Placar pontos={G.pontos} nome={nome} />
      ) : (
        <section className="fs-cartao bl-centro">
          {G.tombo && <p className="bl-tombo" role="alert">{G.tombo === eu ? 'Você' : nome(G.tombo)} pegou {LIMITE_PODRES} podres e perdeu o balaio!</p>}
          <ul className="bl-dados" aria-label="Última colheita">
            {G.dados.map((v, i) => (
              <motion.li key={`${G.rolagem}-${i}`} initial={{ rotate: -90, scale: 0.5, opacity: 0 }} animate={{ rotate: 0, scale: 1, opacity: 1 }} transition={{ type: 'spring', bounce: 0.3, duration: 0.5, delay: i * 0.05 }}>
                <Dado v={v} />
              </motion.li>
            ))}
          </ul>
          <p className="bl-conta"><b>{G.balaio}</b> no balaio · <span data-perigo={G.podres === LIMITE_PODRES - 1 || undefined}>{G.podres}/{LIMITE_PODRES} podres</span> · {DADOS - G.podres} dados</p>
          {minha && (
            <div className="bl-acoes">
              <button type="button" className="ft-btn ft-btn--verm" disabled={!!faltam} onClick={() => moves.colher()}>Colher</button>
              <button type="button" className="ft-btn" disabled={!G.balaio} onClick={() => moves.guardar()}>Guardar {G.balaio || ''}</button>
            </div>
          )}
          {faltam && <p className="fs-mudo">Esperando todos entrarem.</p>}
        </section>
      )}
    </Mesa>
  );
}
