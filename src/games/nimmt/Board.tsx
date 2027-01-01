import type { BoardProps } from 'boardgame.io/react';
import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { CABEM, soma, type NimmtState, type Passo } from '../../../games/nimmt/game';
import { Assentos, Mesa, nomeDe, Placar, useSomAoMudar } from '../festa/Mesa';
import { Boi, CartaN } from './Carta';
import '../festa/novos.css';
import './nimmt.css';

/** Quantos passos da revelação já foram mostrados (nunca repete ao abrir a tela). */
function useReplay(jogada: number, total: number) {
  const [v, setV] = useState({ jogada, k: total });
  const k = v.jogada === jogada ? v.k : 0;
  useEffect(() => {
    if (k >= total) return;
    const id = setTimeout(() => setV({ jogada, k: k + 1 }), 900);
    return () => clearTimeout(id);
  }, [jogada, k, total]);
  return k;
}

export function NimmtBoard({ G, ctx, moves, playerID: eu, matchData }: BoardProps<NimmtState>) {
  const nome = nomeDe(matchData);
  const k = useReplay(G.jogada, G.passos.length);
  const mostrando = k < G.passos.length;
  const filas = mostrando ? (k ? G.passos[k - 1].filas : G.antes) : G.filas;
  const fim = !!ctx.gameover && !mostrando;
  const faltam = !!matchData?.some((m) => !m.name);
  const mao = eu != null ? G.maos[eu] ?? [] : [];
  const minha = eu != null ? G.escolhidas[eu] ?? null : null;
  const escolhendo = !mostrando ? G.escolhendo : null;
  const pegando = escolhendo !== null && escolhendo === eu;
  const ultimo = G.passos[k - 1];
  useSomAoMudar(`${G.jogada}-${k}-${fim}`, fim ? 'skVitoria' : ultimo?.levou.length ? 'contestar' : 'virar');

  const frase = (s: Passo) => s.levou.length
    ? `${nome(s.p)} jogou ${s.c} e recolheu ${soma(s.levou)} ${soma(s.levou) === 1 ? 'boi' : 'bois'}`
    : `${nome(s.p)} colocou ${s.c} na fila ${s.fila + 1}`;

  const status = fim ? `Venceu: ${(ctx.gameover.vencedores as string[]).map(nome).join(' e ')}`
    : mostrando ? 'Virando as cartas…'
      : faltam ? 'Esperando todos entrarem'
        : escolhendo !== null ? (pegando ? 'Sua carta é baixa demais: recolha uma fila' : `${nome(escolhendo)} está escolhendo uma fila`)
          : eu == null ? 'Escolhendo as cartas'
            : minha === null ? 'Escolha uma carta' : 'Aguardando os outros (dá para trocar)';

  // Cartas viradas que ainda não entraram nas filas.
  const naMesa = mostrando ? [...G.passos.slice(k), ...G.pendentes] : G.pendentes;

  return (
    <Mesa titulo="6 nimmt!" status={status} extra={`Rodada ${G.rodada} · Fim quando alguém passar de ${G.limite} bois`}>
      {fim && <Placar pontos={G.pontos} nome={nome} />}
      <div className="nb-assentos">
        <Assentos ids={ctx.playOrder} nome={nome} eu={eu} pontos={G.pontos} marca={(p) => (!mostrando && G.escolhendo === null && G.escolhidas[p] !== null ? 'Pronto' : null)} />
        <p className="nb-legenda"><Boi /> número ao lado do nome = bois recolhidos (quanto menos, melhor)</p>
      </div>

      <ol className="fs-cartao nb-filas" aria-label="Filas">
        {filas.map((f, i) => (
          <li key={i}>
            <div className="nb-fila">
              {f.map((c) => (
                <motion.span key={c} initial={{ scale: 0.6, y: -14 }} animate={{ scale: 1, y: 0 }} transition={{ type: 'spring', bounce: 0.3, duration: 0.45 }}><CartaN c={c} /></motion.span>
              ))}
              {Array.from({ length: CABEM - f.length }, (_, j) => <span key={j} className="nb-vaga" />)}
              <span className="nb-vaga nb-sexta" title="A sexta carta recolhe a fila">6ª</span>
            </div>
            {pegando
              ? <button type="button" className="ft-btn ft-btn--verm nb-pegar" onClick={() => moves.pegar(i)}>Pegar {soma(f)} <Boi /></button>
              : <span className="nb-soma" aria-label={`${soma(f)} bois na fila`}>{soma(f)} <Boi /></span>}
          </li>
        ))}
      </ol>

      {naMesa.length > 0 && (
        <ul className="nb-reveladas" aria-label="Cartas viradas, na ordem">
          {naMesa.map((x) => <li key={x.c}><CartaN c={x.c} /><small>{nome(x.p)}</small></li>)}
        </ul>
      )}

      {eu != null && !fim && (
        <ul className="nb-mao" aria-label="Sua mão">
          {mao.map((c) => (
            <li key={c}>
              <button type="button" aria-pressed={minha === c} disabled={faltam || mostrando || G.escolhendo !== null} onClick={() => moves.escolher(c, G.jogada)}><CartaN c={c} /></button>
            </li>
          ))}
        </ul>
      )}

      <ul className="nb-log" aria-live="polite">
        {G.passos.slice(Math.max(0, k - 3), k).map((s) => <li key={s.c} data-levou={!!s.levou.length || undefined}>{frase(s)}</li>)}
      </ul>
    </Mesa>
  );
}
