import { useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { motion } from 'motion/react';
import { alvos, linhasParaVencer, protegida, timeDe, type FileiraState } from '../../../games/fileira/game';
import { CANTO, TABULEIRO } from '../../../games/fileira/tabuleiro';
import { Carta, SIMBOLO, curta, faceDe, nomeCarta, type Naipe } from '../baralho/Carta';
import { Assentos, Mesa, nomeDe, useSomAoMudar } from '../festa/Mesa';
import './fileira.css';

export const TIMES = ['Vermelho', 'Azul', 'Ouro'];

export function FileiraBoard({ G, ctx, moves, playerID: eu, matchData }: BoardProps<FileiraState>) {
  const nome = nomeDe(matchData);
  const [sel, setSel] = useState<number | null>(null);
  const [zoom, setZoom] = useState(false);
  const fim = ctx.gameover as { time?: number; draw?: boolean } | undefined;
  const faltam = !!matchData?.some((m) => !m.name);
  const minha = !fim && !faltam && eu === ctx.currentPlayer;
  const meuTime = eu != null ? timeDe(G, eu) : null;
  const mao = eu != null ? G.maos[eu] ?? [] : [];
  const carta = sel != null ? mao[sel] : undefined;
  const marcadas = carta && meuTime != null ? alvos(G, carta, meuTime) : [];
  const jogaveis = meuTime != null ? mao.map((c) => alvos(G, c, meuTime).length > 0) : [];
  const podePassar = minha && !jogaveis.some(Boolean) && (G.trocou || !mao.length);
  useSomAoMudar(G.turnos, fim && !fim.draw ? 'skVitoria' : 'virar');

  const status = fim
    ? fim.draw ? 'Empate!' : fim.time === meuTime ? 'Seu time venceu!' : `Time ${TIMES[fim.time!]} venceu`
    : faltam ? 'Esperando os outros jogadores' : minha ? 'Sua vez: escolha uma carta' : `Vez de ${nome(ctx.currentPlayer)}`;
  const linhas = TIMES.slice(0, G.times).map((t, i) => `${t} ${G.linhas.filter((l) => l.time === i).length}/${linhasParaVencer(G.times)}`).join(' · ');

  const tocar = (i: number) => {
    if (!minha || !carta || !marcadas.includes(i)) return;
    moves.jogar(carta, i);
    setSel(null);
  };

  return (
    <Mesa titulo="Fileira" status={status} extra={`Linhas: ${linhas}`}>
      <Assentos ids={ctx.playOrder} nome={nome} eu={eu} vez={fim ? null : ctx.currentPlayer} marca={(p) => TIMES[timeDe(G, p)]} />
      <button type="button" className="fi-btn fi-zoom" aria-pressed={zoom} onClick={() => setZoom(!zoom)}>{zoom ? 'Ver tabuleiro inteiro' : 'Ampliar tabuleiro'}</button>
      <div className="fi-rolagem">
        <div className="fi-tabuleiro" data-zoom={zoom || undefined}>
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
