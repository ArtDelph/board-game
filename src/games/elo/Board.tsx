import { useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { motion } from 'motion/react';
import { achadas, alvo, erroDica, membros, type Cor, type EloState, type Time } from '../../../games/elo/game';
import { Comecar, Mesa, nomeDe, useRelogio, useSomAoMudar } from '../festa/Mesa';
import './elo.css';

const NOME: Record<Time, string> = { sol: 'Sol', lua: 'Lua' };
const DESCR: Record<Cor, string> = { sol: 'do Sol', lua: 'da Lua', nada: 'de ninguém', eclipse: 'Eclipse' };

/** Símbolo de cada cor: a carta nunca depende só da cor. */
export function Simbolo({ cor }: { cor: Cor }) {
  return (
    <svg className="el-simb" viewBox="0 0 24 24" aria-hidden="true">
      {cor === 'sol' && <><circle cx="12" cy="12" r="5" fill="currentColor" /><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></>}
      {cor === 'lua' && <path d="M19 15.5A8.5 8.5 0 0 1 9 4a8.5 8.5 0 1 0 10 11.5z" fill="currentColor" />}
      {cor === 'nada' && <circle cx="12" cy="12" r="6" fill="none" stroke="currentColor" strokeWidth="2.2" />}
      {cor === 'eclipse' && <><circle cx="12" cy="12" r="10" fill="#f2b632" /><circle cx="12" cy="12" r="7.5" fill="#1b2250" /></>}
    </svg>
  );
}

function DarDica({ G, onDar }: { G: EloState; onDar: (t: string, n: number) => void }) {
  const [t, setT] = useState('');
  const [n, setN] = useState(2);
  const erro = t.trim() ? erroDica(G, t) : null;
  return (
    <form className="fs-form" onSubmit={(e) => { e.preventDefault(); if (t.trim() && !erro) onDar(t.trim(), n); }}>
      <input value={t} maxLength={24} autoFocus autoComplete="off" aria-label="Dica de uma palavra" placeholder="Dica de uma palavra" onChange={(e) => setT(e.target.value)} />
      <select value={n} aria-label="Quantas cartas a dica liga" onChange={(e) => setN(Number(e.target.value))}>{[1, 2, 3, 4, 5, 6, 7, 8].map((x) => <option key={x} value={x}>{x} {x === 1 ? 'carta' : 'cartas'}</option>)}</select>
      <button type="submit" className="ft-btn" disabled={!t.trim() || !!erro}>Dar dica</button>
      {erro && <p className="fs-erro" role="alert">{erro}</p>}
    </form>
  );
}

export function EloBoard({ G, moves, playerID: eu, matchData }: BoardProps<EloState>) {
  const nome = nomeDe(matchData);
  const seg = useRelogio(G, eu, () => moves.tempo());
  const abertas = G.cartas.filter((c) => c.aberta).length;
  const ult = G.ultima !== null ? G.cartas[G.ultima] : null;
  useSomAoMudar(`${G.fase}-${G.vez}-${abertas}`, G.fase === 'fim' ? (G.motivo === 'eclipse' ? 'ekExplode' : 'skVitoria') : G.fase === 'dica' && G.dica === null && abertas === 0 ? 'distribuir' : ult?.cor === 'nada' ? 'skColocar' : 'virar');

  const meu = eu ? G.times[eu] : null;
  const souGuia = !!eu && !!meu && G.guias[meu] === eu;
  const espera = G.fase === 'espera';
  const guiaVejo = souGuia && !espera && G.fase !== 'fim';
  const palpito = G.fase === 'palpite' && !!eu && meu === G.vez && !souGuia;
  const marcada = eu != null ? G.marcas[eu] : undefined;
  const status =
    espera ? 'Montem as equipes'
    : G.fase === 'fim' ? `${G.venceu === 'sol' ? 'O Sol' : 'A Lua'} venceu${G.motivo === 'eclipse' ? ': abriram o Eclipse!' : '!'}`
    : G.fase === 'dica' ? (souGuia && meu === G.vez ? 'Sua vez: ligue várias cartas com uma dica' : `${nome(G.guias[G.vez])} prepara a dica`)
    : palpito ? 'Aponte uma carta e confirme' : `Equipe ${NOME[G.vez]} está escolhendo`;

  const equipe = (t: Time) => (
    <section key={t} className="el-time" data-time={t} data-vez={(!espera && G.fase !== 'fim' && G.vez === t) || undefined}>
      <h3><Simbolo cor={t} /> {NOME[t]} <span>{achadas(G, t)}/{alvo(t)}</span></h3>
      <div className="el-pontos" aria-hidden="true">{Array.from({ length: alvo(t) }, (_, k) => <i key={k} data-cheio={k < achadas(G, t) || undefined} />)}</div>
      <ul>
        {membros(G, t).map((p) => <li key={p} data-assento={p} data-eu={p === eu || undefined}><strong>{nome(p)}</strong>{G.guias[t] === p && <em>guia</em>}</li>)}
      </ul>
    </section>
  );

  return (
    <Mesa titulo="Código Secreto" status={status} seg={seg} extra={G.dica ? <span className="el-dica"><b>{G.dica.t}</b> liga {G.dica.n} · {G.restam === 1 ? 'resta 1 palpite' : `restam ${G.restam} palpites`}</span> : undefined}>
      <div className="el-times">{equipe('sol')}{equipe('lua')}</div>

      {espera && (
        <>
          {eu && (
            <div className="fs-btns">
              <button type="button" className="ft-btn ft-btn--sec" disabled={membros(G, meu!).length <= 1} onClick={() => moves.trocarTime()}>Ir para {meu === 'sol' ? 'a Lua' : 'o Sol'}</button>
              <button type="button" className="ft-btn ft-btn--sec" disabled={souGuia} onClick={() => moves.serGuia()}>{souGuia ? 'Você é o guia' : 'Quero ser o guia'}</button>
            </div>
          )}
          <Comecar arte="elo" matchData={matchData} eu={eu} onClick={() => moves.comecar()} texto="Só os guias veem a cor das cartas. Sua equipe precisa achar todas as dela sem abrir o Eclipse." impede={membros(G, 'sol').length < 2 || membros(G, 'lua').length < 2 ? 'Cada equipe precisa de pelo menos 2 pessoas' : null} />
        </>
      )}

      {!espera && (
        <>
          {G.fase === 'dica' && souGuia && meu === G.vez && <section className="fs-cartao"><DarDica key={G.historico.length} G={G} onDar={(t, n) => moves.dica(t, n)} /></section>}
          {palpito && (
            <div className="fs-btns">
              <button type="button" className="ft-btn" disabled={marcada === undefined} onClick={() => moves.abrir(marcada)}>{marcada === undefined ? 'Toque numa carta' : `Abrir "${G.cartas[marcada].t}"`}</button>
              <button type="button" className="ft-btn ft-btn--sec" disabled={G.abriu === 0} title={G.abriu === 0 ? 'Abra pelo menos uma carta antes' : undefined} onClick={() => moves.passar()}>Parar por aqui</button>
            </div>
          )}
          <ul className="el-grade" aria-label="Cartas">
            {G.cartas.map((c, i) => {
              const quem = Object.keys(G.marcas).filter((p) => G.marcas[p] === i);
              return (
                <li key={i}>
                  <motion.button type="button" className="el-carta" data-cor={c.cor ?? undefined} data-aberta={c.aberta || undefined} data-minha={marcada === i || undefined} disabled={!palpito || c.aberta} onClick={() => moves.marcar(i)}
                    initial={false} animate={{ rotateY: c.aberta ? 360 : 0 }} transition={{ type: 'spring', bounce: 0, duration: 0.6 }}
                    aria-label={`${c.t}${c.cor ? `, ${DESCR[c.cor]}` : ''}${c.aberta ? ', aberta' : ''}`}>
                    {c.cor && <Simbolo cor={c.cor} />}
                    <b>{c.t}</b>
                    <small>{quem.map(nome).join(', ')}</small>
                  </motion.button>
                </li>
              );
            })}
          </ul>
          {guiaVejo && <p className="fs-mudo">Você é o guia: as cores aparecem só para os dois guias. Não comente as cartas.</p>}
          {G.historico.length > 0 && (
            <section className="fs-cartao el-hist" aria-label="Dicas anteriores">
              <h3>Dicas</h3>
              <ol>{G.historico.map((h, i) => <li key={i}><Simbolo cor={h.time} /><b>{h.t} {h.n}</b> <span>{h.abertas.join(', ') || 'nada aberto'}</span></li>)}</ol>
            </section>
          )}
        </>
      )}
    </Mesa>
  );
}
