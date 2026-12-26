import { useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { motion } from 'motion/react';
import { alta, FASES, nomeCarta, NAIPES } from '../../../games/igarape/cartas';
import { radios, status, validas, type IgarapeState, type Missao } from '../../../games/igarape/game';
import { Assentos, Mesa, nomeDe, useSomAoMudar } from '../festa/Mesa';
import { Carta, Simbolo } from './Carta';
import '../festa/novos.css';
import './igarape.css';

const texto = (m: Missao) => ({
  capturar: () => `${m.ordem ? `${m.ordem}º: ` : ''}capturar ${nomeCarta(m.carta!)}`,
  vazas: () => `levar exatamente ${m.n} ${m.n === 1 ? 'vaza' : 'vazas'}`,
  naipe: () => `juntar ${m.n} cartas de ${NAIPES[m.naipe!]}`,
  seco: () => `não levar carta de ${NAIPES[m.naipe!]}`,
  primeira: () => 'levar a primeira vaza',
  ultima: () => 'levar a última vaza',
  nenhuma: () => 'não levar nenhuma vaza',
})[m.tipo]();
const MARCA = { ok: '✓', falha: '✗', aberta: '○' };

export function IgarapeBoard({ G, ctx, moves, playerID: eu, matchData }: BoardProps<IgarapeState>) {
  const nome = nomeDe(matchData);
  const quem = (p: string) => (p === eu ? 'Você' : nome(p));
  const fim = !!ctx.gameover;
  const faltam = !!matchData?.some((m) => !m.name);
  const jogando = !fim && G.etapa === 'jogo' && !faltam;
  const minha = jogando && eu === G.vez;
  const [canal, setCanal] = useState<number | null>(null);
  useSomAoMudar(`${G.fase}-${G.tentativa}-${G.vazas.length}-${G.mesa.length}-${fim}`, fim ? 'skVitoria' : 'virar');

  const fase = FASES[G.fase - 1];
  const livres = radios(G, ctx.numPlayers);
  const possiveis = eu != null ? validas(G, eu) : [];
  const anterior = G.vazas[G.vazas.length - 1];
  const naMesa = G.mesa.length || !anterior ? G.mesa : anterior.cartas;
  const podeRadio = jogando && eu != null && !G.mesa.length && livres > 0 && !G.sinais.some((s) => s.p === eu);

  const status_ = fim ? 'Vocês chegaram à nascente!'
    : faltam ? 'Esperando todos entrarem'
      : G.etapa === 'resultado' ? (G.venceu ? 'Fase cumprida!' : 'A missão falhou')
        : minha ? (G.mesa.length ? 'Sua vez' : 'Sua vez: abra a vaza') : `Vez de ${nome(G.vez)}`;

  return (
    <Mesa titulo="The Crew" status={status_} extra={`Fase ${G.fase}/${FASES.length}: ${fase.nome}${G.tentativa > 1 ? ` · tentativa ${G.tentativa}` : ''} · rádios: ${Math.max(0, livres)}`}>
      <Assentos ids={ctx.playOrder} nome={nome} eu={eu} vez={jogando ? G.vez : null} marca={(p) => String(G.maos[p].length)} />
      <ul className="ig-lista" aria-label="Missões">
        {G.missoes.map((m, i) => {
          const s = status(G, ctx.playOrder, m);
          return <li key={i} data-status={s} data-eu={m.p === eu || undefined}><i aria-label={s}>{MARCA[s]}</i><span><strong>{quem(m.p)}</strong> {texto(m)}</span></li>;
        })}
      </ul>
      {!!G.sinais.length && (
        <ul className="ig-lista ig-radios" aria-label="Mensagens de rádio">
          {G.sinais.map((s) => <li key={s.p}><Simbolo n={s.naipe} /><span><strong>{quem(s.p)}</strong>: {s.n} {s.tipo === 'quantas' ? 'de' : `alta(s), ${alta(s.naipe, ctx.numPlayers)}+, de`} {NAIPES[s.naipe]}</span></li>)}
        </ul>
      )}
      {G.etapa === 'resultado' && !fim && (
        <button type="button" className="ft-btn" disabled={eu == null} onClick={() => moves.continuar()}>{G.venceu ? 'Seguir para a próxima fase' : 'Tentar de novo'}</button>
      )}
      <section className="ig-vaza ic-mao" aria-label={G.mesa.length ? 'Vaza atual' : 'Vaza anterior'}>
        <div className="ig-fila">
          {naMesa.map((j) => <motion.figure key={j.c} initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: G.mesa.length ? 1 : 0.65 }}><Carta c={j.c} /><figcaption>{quem(j.p)}</figcaption></motion.figure>)}
        </div>
        <p className="fs-mudo" role="status">{!G.mesa.length && anterior ? `${quem(anterior.p)} levou a vaza ${G.vazas.length}.` : !naMesa.length ? 'A mesa está vazia.' : ''}</p>
      </section>
      {eu != null && !fim && (
        <section className="ig-eu" aria-label="Minha mão">
          <div className="ig-fila">
            {G.maos[eu].map((c) => <Carta key={c} c={c} disabled={!minha || !possiveis.includes(c)} onClick={() => moves.jogar(c)} />)}
          </div>
          {podeRadio && (
            <div className="ig-radio" role="group" aria-label="Usar o rádio">
              <div className="ig-fila">
                {NAIPES.map((n, i) => <button key={n} type="button" className="ft-btn ft-btn--sec" aria-pressed={canal === i} onClick={() => setCanal(i)}>{n}</button>)}
              </div>
              {canal != null && (
                <div className="ig-fila">
                  <button type="button" className="ft-btn" onClick={() => { moves.sinal(canal, 'quantas'); setCanal(null); }}>Dizer quantas tenho</button>
                  <button type="button" className="ft-btn" onClick={() => { moves.sinal(canal, 'altas'); setCanal(null); }}>Dizer quantas são {alta(canal, ctx.numPlayers)}+</button>
                </div>
              )}
              <p className="fs-mudo">Rádio: escolha um naipe (uma vez por fase).</p>
            </div>
          )}
        </section>
      )}
    </Mesa>
  );
}
