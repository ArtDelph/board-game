import { useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { motion } from 'motion/react';
import { alvos, linhasParaVencer, membros, protegida, timeDe, timesIguais, timesPossiveis, type FileiraState } from '../../../games/fileira/game';
import { CANTO, TABULEIRO } from '../../../games/fileira/tabuleiro';
import { Carta, SIMBOLO, curta, faceDe, nomeCarta, type Naipe } from '../baralho/Carta';
import { Assentos, Mesa, nomeDe, useSomAoMudar } from '../festa/Mesa';
import './fileira.css';

export const TIMES = ['Vermelho', 'Azul', 'Ouro'];

export function FileiraBoard({ G, ctx, moves, playerID: eu, matchData }: BoardProps<FileiraState>) {
  const nome = nomeDe(matchData);
  const [sel, setSel] = useState<number | null>(null);
  const fim = ctx.gameover as { time?: number; draw?: boolean } | undefined;
  const faltam = !!matchData?.some((m) => !m.name);
  const espera = G.fase === 'times';
  const minha = !espera && !fim && !faltam && eu === ctx.currentPlayer;
  const meuTime = eu != null ? timeDe(G, eu) : null;
  const mao = eu != null ? G.maos[eu] ?? [] : [];
  const carta = sel != null ? mao[sel] : undefined;
  const marcadas = carta && meuTime != null ? alvos(G, carta, meuTime) : [];
  const jogaveis = meuTime != null ? mao.map((c) => alvos(G, c, meuTime).length > 0) : [];
  const podePassar = minha && !jogaveis.some(Boolean) && (G.trocou || !mao.length);
  useSomAoMudar(G.turnos, fim && !fim.draw ? 'skVitoria' : 'virar');

  const status = espera ? 'Montem os times'
    : fim
    ? fim.draw ? 'Empate!' : fim.time === meuTime ? 'Seu time venceu!' : `Time ${TIMES[fim.time!]} venceu`
    : faltam ? 'Esperando os outros jogadores' : minha ? 'Sua vez: escolha uma carta' : `Vez de ${nome(ctx.currentPlayer)}`;
  const linhas = TIMES.slice(0, G.times).map((t, i) => `${t} ${G.linhas.filter((l) => l.time === i).length}/${linhasParaVencer(G.times)}`).join(' · ');

  const tocar = (i: number) => {
    if (!minha || !carta || !marcadas.includes(i)) return;
    moves.jogar(carta, i);
    setSel(null);
  };

  if (espera) {
    const dono = eu === '0';
    const impede = faltam ? `Falta entrar: ${matchData!.filter((m) => !m.name).length}` : !timesIguais(G) ? 'Os times precisam ter o mesmo número de pessoas' : null;
    return (
      <Mesa titulo="Sequence" status={status}>
        <div className="fi-times">
          {TIMES.slice(0, G.times).map((t, i) => (
            <section key={t} className="fi-time" data-time={i} aria-label={`Time ${t}`}>
              <h3>Time {t} ({membros(G, i).length}/{ctx.numPlayers / G.times})</h3>
              <Assentos ids={membros(G, i)} nome={nome} eu={eu} />
              {eu != null && meuTime !== i && <button type="button" className="ft-btn ft-btn--sec" onClick={() => moves.entrar(i)}>Ir para o {t}</button>}
            </section>
          ))}
        </div>
        <section className="fs-cartao fs-comecar">
          <p>Cada um escolhe o seu time. As cartas só são distribuídas quando a partida começar, e a vez alterna entre os times.</p>
          {dono && (
            <div className="fs-btns">
              {timesPossiveis(ctx.numPlayers).length > 1 && <button type="button" className="ft-btn ft-btn--sec" onClick={() => moves.numTimes(G.times === 2 ? 3 : 2)}>Jogar com {G.times === 2 ? 3 : 2} times</button>}
              <button type="button" className="ft-btn ft-btn--sec" onClick={() => moves.sortear()}>Sortear times</button>
              <button type="button" className="ft-btn" disabled={!!impede} onClick={() => moves.comecar()}>Começar</button>
            </div>
          )}
          {impede ? <p className="fs-mudo">{impede}</p> : !dono && <p className="fs-mudo">{nome('0')} começa a partida.</p>}
        </section>
      </Mesa>
    );
  }

  return (
    <Mesa titulo="Sequence" status={status} extra={`Linhas: ${linhas}`}>
      <Assentos ids={ctx.playOrder} nome={nome} eu={eu} vez={fim ? null : ctx.currentPlayer} marca={(p) => TIMES[timeDe(G, p)]} />
      <div className="fi-area">
        <div className="fi-tabuleiro">
          {TABULEIRO.map((face, i) => {
            const f = G.fichas[i];
            const [naipe] = face.split('_') as [Naipe];
            const rotulo = face === CANTO ? 'Canto livre' : nomeCarta(faceDe(face));
            return (
              <button key={i} type="button" className="fi-casa" data-naipe={face === CANTO ? undefined : naipe} data-alvo={(minha && marcadas.includes(i)) || undefined} data-ultima={G.ultima?.casa === i || undefined}
                onClick={() => tocar(i)} aria-label={f === null ? rotulo : `${rotulo}, ficha ${TIMES[f]}`}>
                {face === CANTO ? <b>★</b> : <><b>{curta(faceDe(face)).slice(0, -1)}</b><i>{SIMBOLO[naipe]}</i></>}
                {f !== null && <motion.span className="fi-ficha" data-time={f} data-fechada={protegida(G, i) || undefined} initial={G.ultima?.casa === i ? { scale: 1.8, opacity: 0 } : false} animate={{ scale: 1, opacity: 1 }} />}
              </button>
            );
          })}
        </div>
      </div>
      {eu != null && (
        <section className="fi-mao" aria-label="Sua mão">
          {mao.map((c, i) => (
            <button key={`${c}-${i}`} type="button" className="fi-carta" aria-pressed={sel === i} data-morta={!jogaveis[i] || undefined} onClick={() => setSel(sel === i ? null : i)}>
              <Carta {...faceDe(c)} style={{ width: '100%' }} />
            </button>
          ))}
        </section>
      )}
      <div className="fi-acoes">
        {minha && carta && !jogaveis[sel!] && !G.trocou && <button type="button" className="fi-btn" onClick={() => { moves.trocar(carta); setSel(null); }}>Trocar carta sem casa</button>}
        {podePassar && <button type="button" className="fi-btn" onClick={() => moves.passar()}>Passar a vez</button>}
        {G.ultima && <p>Última carta: {curta(faceDe(G.ultima.carta))}{G.ultima.tirou ? ' (tirou uma ficha)' : ''}</p>}
      </div>
    </Mesa>
  );
}
