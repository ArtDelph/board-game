import type { BoardProps } from 'boardgame.io/react';
import { motion } from 'motion/react';
import { alvos, pontosDa, SETE, temCarta, type Evento, type Flip7State } from '../../../games/flip7/game';
import { Avatar, Mesa, nomeDe, Placar, useSomAoMudar } from '../festa/Mesa';
import { ACOES, CartaF7, rotulo } from './Carta';
import '../festa/novos.css';
import './flip7.css';

function frase(e: Evento, nome: (id: string) => string) {
  const p = nome(e.p), de = e.de && e.de !== e.p ? `${nome(e.de)} ` : '';
  switch (e.k) {
    case 'carta': return `${p} tirou ${rotulo(e.c!)}`;
    case 'parou': return `${p} parou`;
    case 'estourou': return `${p} estourou: ${e.c} repetido`;
    case 'salvou': return `A Segunda Chance salvou ${p} do ${e.c}`;
    case 'freeze': return de ? `${de}congelou ${p}` : `${p} se congelou`;
    case 'tres': return de ? `${de}mandou ${p} virar três` : `${p} vai virar três`;
    case 'segunda': return `${p} ganhou uma Segunda Chance${de ? ` de ${nome(e.de!)}` : ''}`;
    case 'flip7': return `${p} fez o Flip 7!`;
    default: return 'O descarte foi embaralhado';
  }
}

const PERGUNTA = { freeze: 'Quem vai congelar?', tres: 'Quem vira três cartas?', segunda: 'Para quem vai a Segunda Chance?' };

export function Flip7Board({ G, ctx, moves, playerID: eu, matchData }: BoardProps<Flip7State>) {
  const nome = nomeDe(matchData);
  const fim = !!ctx.gameover;
  const vez = ctx.currentPlayer;
  const minha = !fim && eu === vez;
  const faltam = !!matchData?.some((m) => !m.name);
  const ultimo = G.eventos[G.eventos.length - 1];
  useSomAoMudar(`${G.seq}-${fim}`, fim || G.fechou ? 'skVitoria' : ultimo?.k === 'estourou' ? 'contestar' : 'virar');

  const meu = eu != null ? G.mesa[eu] : undefined;
  const status = fim ? `Venceu: ${(ctx.gameover.vencedores as string[]).map(nome).join(' e ')}`
    : G.fase === 'dar' ? (minha ? 'Você dá as cartas' : `${nome(vez)} vai dar as cartas`)
      : G.escolha ? (minha ? PERGUNTA[G.escolha.carta] : `${nome(vez)} está escolhendo o alvo`)
        : minha ? 'Sua vez: pedir ou parar?' : `Vez de ${nome(vez)}`;

  const fileira = (p: string) => {
    const f = G.mesa[p];
    const selo = G.fechou === p ? 'Flip 7!' : f.status === 'estourou' ? 'Estourou' : G.fase === 'dar' ? null : f.status === 'parou' ? (f.acoes.includes('freeze') ? 'Congelado' : 'Parou') : null;
    return (
      <li key={p} className="f7-jogador" data-assento={p} data-eu={p === eu || undefined} data-vez={(!fim && p === vez) || undefined} data-status={f.status}>
        <header>
          <Avatar p={p} nome={nome(p)} /><strong>{nome(p)}</strong>
          {p === G.dealer && !fim && <i className="f7-dealer" title="Dá as cartas">D</i>}
          <span className="f7-total" aria-label="Pontos na partida">{G.pontos[p]}</span>
        </header>
        <div className="f7-cartas">
          {!temCarta(f) && f.repetida === undefined && <em className="f7-vazio">sem cartas</em>}
          {f.nums.map((n) => (
            <motion.span key={n} initial={{ rotateY: 90, y: -8 }} animate={{ rotateY: 0, y: 0 }} transition={{ type: 'spring', bounce: 0.25, duration: 0.45 }}><CartaF7 c={n} /></motion.span>
          ))}
          {f.repetida !== undefined && <CartaF7 c={f.repetida} queimada />}
          {f.mods.map((m) => <CartaF7 key={m} c={m} />)}
          {f.segunda && <CartaF7 c="segunda" />}
          {f.acoes.map((a, i) => <CartaF7 key={`${a}${i}`} c={a} />)}
        </div>
        <footer>
          <span>{G.fase === 'dar' && f.ganho !== undefined ? `+${f.ganho} na rodada` : G.fase === 'dar' ? '' : `${pontosDa(f)} na rodada · ${f.nums.length}/${SETE}`}</span>
          {selo && <em>{selo}</em>}
        </footer>
      </li>
    );
  };

  const outros = ctx.playOrder.filter((p) => p !== eu);

  return (
    <Mesa titulo="Flip 7" status={status} extra={`Meta: ${G.meta} pontos${G.rodada ? ` · Rodada ${G.rodada}` : ''}`}>
      {fim && <Placar pontos={G.pontos} nome={nome} />}
      <ul className="f7-adversarios" aria-label="Outros jogadores">{outros.map(fileira)}</ul>
      {!fim && (
        <section className="fs-cartao f7-centro">
          <div className="f7-monte">
            <span className="f7-verso" aria-hidden="true">7</span>
            <small>{G.restam ?? G.baralho.length} no monte</small>
          </div>
          <div className="f7-painel">
            <ul className="f7-log" aria-live="polite">
              {!G.eventos.length && <li>Peça cartas sem repetir números.</li>}
              {G.eventos.slice(-3).map((e, i, l) => <li key={G.seq - l.length + i} data-k={e.k}>{frase(e, nome)}</li>)}
            </ul>
            {minha && G.fase === 'dar' && <button type="button" className="ft-btn" disabled={faltam} onClick={() => moves.dar()}>Dar as cartas</button>}
            {minha && G.fase === 'jogo' && !G.escolha && meu && (
              <div className="f7-acoes">
                <button type="button" className="ft-btn ft-btn--verm" title="Receber mais uma carta" onClick={() => moves.pedir()}>+ Pedir carta</button>
                <button type="button" className="ft-btn" title="Sair da rodada e guardar os pontos" disabled={!temCarta(meu)} onClick={() => moves.parar()}>✋ Parar ({pontosDa(meu)})</button>
              </div>
            )}
            {minha && G.escolha && (
              <div className="f7-acoes">
                {alvos(G, ctx.playOrder, G.escolha).map((p) => (
                  <button key={p} type="button" className="ft-btn ft-btn--sec" onClick={() => moves.escolher(p)}>{ACOES[G.escolha!.carta][0]} {p === eu ? 'Eu' : nome(p)}</button>
                ))}
              </div>
            )}
            {faltam && <p className="fs-mudo">Esperando todos entrarem.</p>}
          </div>
        </section>
      )}
      {meu && <ul className="f7-eu" aria-label="Sua fileira">{fileira(eu!)}</ul>}
    </Mesa>
  );
}
