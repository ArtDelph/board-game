import { useEffect, useRef, useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { motion } from 'motion/react';
import { chave } from '../../../games/festa';
import { comecaCom, notasDaCategoria, recusada, type StopState } from '../../../games/stop/game';
import { Assentos, Comecar, Mesa, nomeDe, Placar, useRelogio, useSomAoMudar } from '../festa/Mesa';
import './stop.css';

/** Folha de respostas: guarda o texto aqui e manda ao servidor logo depois de cada pausa na digitação. */
function Folha({ G, eu, moves, seg }: { G: StopState; eu: string; moves: BoardProps<StopState>['moves']; seg: number | null }) {
  const [t, setT] = useState<string[]>(() => G.respostas[eu]);
  const enviado = useRef<string[]>([...G.respostas[eu]]);
  const atual = useRef(t);
  atual.current = t;
  const mandar = () => atual.current.forEach((x, i) => { if (x !== enviado.current[i]) { enviado.current[i] = x; moves.escrever(i, x); } });
  const acabando = G.fase === 'parando' || (seg !== null && seg <= 3);
  useEffect(() => { const id = setTimeout(mandar, acabando ? 60 : 450); return () => clearTimeout(id); }, [t, acabando]); // eslint-disable-line react-hooks/exhaustive-deps
  const ok = t.map((x) => !!chave(x) && comecaCom(x, G.letra));
  return (
    <form className="st-folha" onSubmit={(e) => e.preventDefault()}>
      {G.categorias.map((c, i) => (
        <label key={c} data-ok={ok[i] || undefined} data-errado={(!!chave(t[i]) && !ok[i]) || undefined}>
          <span>{c}{!!chave(t[i]) && !ok[i] && <small> começa com {G.letra}</small>}</span>
          <input value={t[i]} maxLength={40} autoComplete="off" autoCorrect="off" enterKeyHint="next" onBlur={mandar} onChange={(e) => setT(t.map((x, j) => (j === i ? e.target.value : x)))}
            onKeyDown={(e) => { if (e.key !== 'Enter') return; const l = [...e.currentTarget.form!.querySelectorAll('input')]; l[l.indexOf(e.currentTarget) + 1]?.focus(); }} />
        </label>
      ))}
      {G.fase === 'escrever' && <button type="button" className="ft-btn ft-btn--verm st-stop" disabled={!ok.every(Boolean)} onClick={() => { mandar(); moves.parar(); }}>STOP!</button>}
    </form>
  );
}

export function StopBoard({ G, moves, playerID: eu, matchData }: BoardProps<StopState>) {
  const nome = nomeDe(matchData);
  const seg = useRelogio(G, eu, () => moves.tempo());
  useSomAoMudar(`${G.fase}-${G.rodada}-${G.cat}`, G.fase === 'escrever' ? 'distribuir' : G.fase === 'parando' ? 'contestar' : G.fase === 'fim' ? 'skVitoria' : 'virar');
  const ids = Object.keys(G.pontos);
  const escrevendo = G.fase === 'escrever' || G.fase === 'parando';
  const status =
    G.fase === 'espera' ? 'Esperando começar'
    : G.fase === 'escrever' ? `Letra ${G.letra}: preencha tudo e grite Stop`
    : G.fase === 'parando' ? `${G.quemParou === eu ? 'Você' : nome(G.quemParou!)} gritou Stop! Últimos segundos`
    : G.fase === 'votar' ? 'Confiram as respostas e recusem as inventadas'
    : G.fase === 'placar' ? `Resultado da rodada ${G.rodada}` : 'Fim de jogo';
  const notas = G.fase === 'votar' ? notasDaCategoria(G) : {};
  const total = (p: string) => (G.notas[p] ?? []).reduce((a, b) => a + b, 0);

  return (
    <Mesa titulo="Stop" status={status} seg={seg} extra={G.rodada ? `Rodada ${G.rodada} de ${G.rodadas}` : undefined}>
      <Assentos ids={ids} nome={nome} eu={eu} pontos={G.pontos} marca={(p) => (escrevendo ? `${G.feitas[p]}/${G.categorias.length}` : G.fase === 'votar' && G.pronto.includes(p) ? 'pronto' : null)} />

      {G.fase === 'espera' && <Comecar arte="stop" matchData={matchData} eu={eu} onClick={() => moves.comecar()} texto={`Uma letra, ${G.categorias.length} categorias: ${G.categorias.join(', ')}.`} />}

      {escrevendo && (
        <div className="st-jogo">
          <motion.div key={G.letra} className="st-letra" initial={{ scale: 0.4, rotate: -20, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: 'spring', bounce: 0.35, duration: 0.6 }} aria-label={`Letra ${G.letra}`}>{G.letra}</motion.div>
          {eu ? <Folha key={G.rodada} G={G} eu={eu} moves={moves} seg={seg} /> : <p className="fs-mudo">As respostas aparecem na conferência.</p>}
        </div>
      )}

      {G.fase === 'votar' && (
        <section className="fs-cartao">
          <h3>{G.categorias[G.cat]} com {G.letra} <small className="fs-mudo">({G.cat + 1} de {G.categorias.length})</small></h3>
          <ul className="st-conf">
            {ids.map((p) => {
              const t = G.respostas[p][G.cat], vale = comecaCom(t, G.letra), contra = G.contra[p] ?? [];
              return (
                <li key={p} data-fora={!notas[p] || undefined}>
                  <small>{nome(p)}</small>
                  <b>{t || 'em branco'}</b>
                  <span>{notas[p]} pts{contra.length ? ` · ${contra.length} contra` : ''}{!vale && t ? ' · letra errada' : recusada(G, p) ? ' · recusada' : ''}</span>
                  {eu && p !== eu && vale && <button type="button" className="st-recusar" aria-pressed={contra.includes(eu)} onClick={() => moves.contestar(p)}>{contra.includes(eu) ? 'Recusei' : 'Recusar'}</button>}
                </li>
              );
            })}
          </ul>
          {eu && <button type="button" className="ft-btn" disabled={G.pronto.includes(eu)} onClick={() => moves.pronto(G.cat)}>{G.pronto.includes(eu) ? 'Esperando os outros' : 'Conferi'}</button>}
        </section>
      )}

      {G.fase === 'placar' && (
        <section className="fs-cartao">
          <h3>Rodada {G.rodada}, letra {G.letra}</h3>
          <div className="st-rolar" tabIndex={0} role="region" aria-label="Pontos por categoria">
            <table className="st-tab">
              <thead><tr><th scope="col">Jogador</th>{G.categorias.map((c) => <th key={c} scope="col">{c}</th>)}<th scope="col">Total</th></tr></thead>
              <tbody>{[...ids].sort((a, b) => total(b) - total(a)).map((p) => (
                <tr key={p}><th scope="row">{nome(p)}</th>{G.categorias.map((c, i) => <td key={c} data-zero={!G.notas[p][i] || undefined}>{G.respostas[p][i] || 'em branco'}<b>{G.notas[p][i]}</b></td>)}<td><b>{total(p)}</b></td></tr>
              ))}</tbody>
            </table>
          </div>
          {eu && <button type="button" className="ft-btn" onClick={() => moves.proxima()}>{G.rodada >= G.rodadas ? 'Ver placar final' : 'Próxima rodada'}</button>}
        </section>
      )}
      {G.fase === 'fim' && <Placar pontos={G.pontos} nome={nome} />}
    </Mesa>
  );
}
