import { useEffect, useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { textoBonusAutoma } from '../../../games/wingspan/automa';
import { ACOES, TURNOS, fileira } from '../../../games/wingspan/motor';
import { GRUPOS, TEXTO_BENEFICIO, beija, pontosTrilha } from '../../../games/wingspan/americas';
import { ocupadas } from '../../../games/wingspan/apoio';
import { MAPA, METAS_DUET, PREMIO_DUET, habDe, textoSimbolo } from '../../../games/wingspan/duet';
import { bonus, meta, pontosBonus, textoBonus } from '../../../games/wingspan/objetivos';
import { AUTOMA, COMIDAS, HABS, NOME_COMIDA, NOME_HAB, type Comida as Tc, type Estado, type Jogador, type Opcao } from '../../../games/wingspan/tipos';
import { Mesa, nomeDe, useSomAoMudar } from '../festa/Mesa';
import { CartaAve, Comida, Dado, SeloHab } from './arte';
import './wingspan.css';

const TROCA = { f: 'descarte 1 carta: +1 dado', c: 'pague 1 alimento: +1 ovo', a: 'descarte 1 ovo: +1 carta' };

const TROCA_OC = { f: TROCA.f, c: 'pague 1 carta ou alimento: +1 ovo', a: TROCA.a };

function Reserva({ j }: { j: Jogador }) {
  const tipos: Tc[] = j.comida.n ? [...COMIDAS, 'n'] : COMIDAS;
  return <span className="wg-reserva">{tipos.map((c) => <span key={c} title={NOME_COMIDA[c]}><Comida c={c} />{j.comida[c]}</span>)}</span>;
}

function Montagem({ j, onPronto }: { j: Jogador; onPronto: (ficam: string[], comidas: Tc[], bonus: string) => void }) {
  const [ficam, setFicam] = useState<string[]>([]);
  const [pagas, setPagas] = useState<Tc[]>([]);
  const [b, setB] = useState('');
  const alterna = <T,>(a: T[], x: T) => (a.includes(x) ? a.filter((y) => y !== x) : [...a, x]);
  const ok = pagas.length === ficam.length && !!b;
  return (
    <div className="wg-caixa">
      <h3>Monte o começo</h3>
      <p>Toque nas aves que quer manter. Para cada uma, descarte 1 alimento.</p>
      <div className="wg-mao">{j.mao.map((c) => <CartaAve key={c} id={c} marcada={ficam.includes(c)} aoTocar={() => { setFicam(alterna(ficam, c)); }} />)}</div>
      <p>Alimentos a descartar: {pagas.length} de {ficam.length}</p>
      <div className="wg-botoes">{COMIDAS.map((c) => <button key={c} type="button" aria-pressed={pagas.includes(c)} onClick={() => setPagas(alterna(pagas, c))}><Comida c={c} /> {NOME_COMIDA[c]}</button>)}</div>
      <p>Escolha 1 bônus</p>
      <div className="wg-botoes">{j.inicial?.bonus.map((id) => <button key={id} type="button" aria-pressed={b === id} onClick={() => setB(id)}><strong>{bonus(id).nome}</strong><small>{bonus(id).desc} ({textoBonus(bonus(id))})</small></button>)}</div>
      <button type="button" className="wg-principal" disabled={!ok} onClick={() => onPronto(ficam, pagas, b)}>Começar</button>
    </div>
  );
}

export function WingspanBoard({ G, ctx, moves, playerID: eu, matchData }: BoardProps<Estado>) {
  const nomes = nomeDe(matchData);
  const nome = (p: string) => (p === AUTOMA ? 'Rival' : nomes(p));
  const meuId = eu != null && G.ordem.includes(eu) ? eu : G.ordem[0];
  const sou = eu === meuId;
  const [visto, setVisto] = useState(meuId);
  const [sel, setSel] = useState<string | null>(null);
  const q = G.pergunta;
  const minha = sou && !G.montando && !G.fim && q?.p === meuId;
  const chave = `${ctx.numMoves}:${ctx.turn}`;
  useEffect(() => { setSel(null); }, [chave]);
  useSomAoMudar(G.fim ? 'fim' : minha ? 'vez' : 'outro', G.fim ? 'skVitoria' : minha ? 'virar' : null);
  const eumesmo = G.jogadores[meuId];
  const escolher = (id: string) => moves.escolher(id);
  const ops = minha ? q!.opcoes : [];
  const opDe = (id: string): Opcao | undefined => ops.find((o) => o.id === id);
  const jogaveis = (c: string) => ops.filter((o) => o.id.startsWith(`jogar:${c}:`));
  const olhando = G.ordem.includes(visto) ? visto : meuId;
  const j = G.jogadores[olhando];
  const proprio = olhando === meuId;

  const status = G.fim
    ? `Fim de jogo: venceu ${G.fim.vencedores.map(nome).join(' e ')}`
    : G.montando
      ? (eumesmo.pronto ? 'Esperando os outros montarem o começo' : 'Escolha suas aves iniciais')
      : `Rodada ${G.rodada + 1} de 4 · ${minha ? q!.titulo : `vez de ${nome(q?.p ?? G.vez)}`}`;

  return (
    <Mesa titulo="Wingspan" status={status}>
      <div className="wg-mesa">
        <div className="wg-assentos">
          {G.ordem.map((p) => {
            const x = G.jogadores[p];
            return (
              <button key={p} type="button" className="wg-assento" data-assento={p} data-vez={q?.p === p || undefined} aria-pressed={olhando === p} onClick={() => setVisto(p)}>
                <strong>{nome(p)}{p === meuId && sou ? ' (você)' : ''}</strong>
                <span>{HABS.map((h) => <span key={h}><SeloHab h={h} />{x.mapa[h].length} </span>)}</span>
                <small>{x.cubos} turnos · {x.nMao ?? x.mao.length} cartas · metas {x.metas.reduce((s, n) => s + n, 0)}</small>
              </button>
            );
          })}
          {G.automa && (
            <div className="wg-assento">
              <strong>Rival</strong>
              <small>{G.automa.abertas.length} aves abertas · {G.automa.viradas} viradas · {G.automa.ovos} ovos</small>
              <small>metas {G.automa.metas.reduce((s, n) => s + n, 0)}</small>
              <small>Bônus: {textoBonusAutoma(G.automa)}</small>
            </div>
          )}
        </div>

        {G.fim && (
          <div className="wg-rola"><table className="wg-placar">
            <thead><tr><th>Jogador</th><th>Aves</th><th>Bônus</th><th>Metas</th><th>Ovos</th><th>Guardado</th><th>Sob</th>{G.cfg.oceania && <th>Néctar</th>}{G.jardim && <th>Trilha</th>}{G.duet && <th>Mapa</th>}<th>Total</th></tr></thead>
            <tbody>{G.fim.placar.map((x) => <tr key={x.p} data-venceu={G.fim!.vencedores.includes(x.p) || undefined}><th>{nome(x.p)}</th><td>{x.aves}</td><td>{x.bonus}</td><td>{x.metas}</td><td>{x.ovos}</td><td>{x.guardada}</td><td>{x.sob}</td>{G.cfg.oceania && <td>{x.nectar}</td>}{G.jardim && <td>{x.beija}</td>}{G.duet && <td>{x.mapa}</td>}<td><b>{x.total}</b></td></tr>)}</tbody>
          </table></div>
        )}

        <div className="wg-centro">
          <div className="wg-caixa">
            <h3>Comedouro</h3>
            <div className="wg-linha">{G.comedouro.map((f, i) => <Dado key={i} f={f} />)}</div>
            <small>{G.fora.length} dado(s) fora</small>
          </div>
          <div className="wg-caixa">
            <h3>Metas das rodadas</h3>
            <ol className="wg-metas">{G.metasRodada.map((m, i) => <li key={m} data-atual={i === G.rodada && !G.fim || undefined}>{G.duet ? METAS_DUET.find((x) => x.id === m)!.nome : meta(m).nome} <small>({TURNOS[i] + G.metasRodada.slice(0, i).filter((x) => x === 'semmeta').length} turnos{G.duet ? `, ${PREMIO_DUET[i]} pt para quem tiver mais` : ''})</small></li>)}</ol>
          </div>
          {G.duet && (
            <div className="wg-caixa wg-larga">
              <h3>Mapa da dupla</h3>
              <small>Fichas guardadas: {G.ordem.map((p) => `${nome(p)} ${G.duet!.reserva[p]}`).join(' · ')}</small>
              <div className="wg-duet">
                {MAPA.map((s, i) => {
                  const dono = G.duet!.mapa[i];
                  const pode = q?.tipo === 'duet' && opDe(String(i));
                  return (
                    <button key={i} type="button" data-hab={habDe(i)} data-desloca={Math.floor(i / 6) % 2 || undefined} data-assento={dono ?? undefined} data-dono={dono ?? undefined} disabled={!pode} onClick={() => escolher(String(i))}>
                      {dono !== null ? nome(dono) : textoSimbolo(s)}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          {G.jardim && (
            <div className="wg-caixa wg-larga">
              <h3>Jardim dos beija-flores</h3>
              <div className="wg-linha">
                {G.jardim.casas.map((c, i) => <span key={i} className="wg-beija">{c ? <><strong>{beija(c).nome}</strong><small>{GRUPOS[beija(c).grupo]} · {TEXTO_BENEFICIO[beija(c).beneficio]}</small></> : <small>vazia</small>}</span>)}
              </div>
            </div>
          )}
          <div className="wg-caixa wg-larga">
            <h3>Aves à vista · {G.nBaralho ?? G.baralho.length} no baralho</h3>
            <div className="wg-mao">{G.bandeja.map((c) => <CartaAve key={c} id={c} marcada={!!opDe(c)} aoTocar={opDe(c) ? () => escolher(c) : undefined} />)}</div>
          </div>
        </div>

        {G.montando && sou && !eumesmo.pronto && <Montagem j={eumesmo} onPronto={(f, c, b) => moves.montar(f, c, b)} />}

        {minha && (
          <div className="wg-caixa wg-acoes">
            <h3>{q!.titulo}</h3>
            {q!.aves && !['mao', 'carta'].includes(q!.tipo) && <div className="wg-mao">{q!.aves.map((c) => <CartaAve key={c} id={c} />)}</div>}
            {q!.tipo === 'carta' && q!.aves && q!.aves.some((c) => !G.bandeja.includes(c)) && <div className="wg-mao">{q!.aves.map((c) => <CartaAve key={c} id={c} aoTocar={() => escolher(c)} />)}</div>}
            <div className="wg-botoes">
              {ops.filter((o) => !o.id.startsWith('jogar:') && !(q!.tipo === 'duet' && /^\d+$/.test(o.id))).map((o) => <button key={o.id} type="button" onClick={() => escolher(o.id)}>{o.txt}</button>)}
            </div>
            {q!.tipo === 'duet' && <small>Toque numa casa acesa do mapa da dupla.</small>}
            {q!.tipo === 'acao' && <small>Para pôr uma ave, toque nela na sua mão.</small>}
          </div>
        )}

        <div className="wg-caixa wg-mapa">
          <h3>{proprio && sou ? 'Seu mapa' : `Mapa de ${nome(olhando)}`}</h3>
          <Reserva j={j} />
          {G.cfg.oceania && <small>Néctar gasto: {HABS.map((h) => `${NOME_HAB[h]} ${j.gasto?.[h] ?? 0}`).join(' · ')}{G.automa ? ` · Rival: ${HABS.map((h) => G.automa!.gasto?.[h] ?? 0).join('/')}` : ''}</small>}
          {j.trilha && <small>Trilha: {GRUPOS.map((g, i) => `${g} ${j.trilha![i]}`).join(' · ')} ({pontosTrilha(j)} pt)</small>}
          {HABS.map((h) => {
            const { n, trocas, reinicia } = fileira(G.cfg.oceania, h, ocupadas(j.mapa[h]));
            const acao = ACOES.find((a) => a.hab === h)!;
            return (
              <div key={h} className="wg-fileira" data-hab={h}>
                <button type="button" className="wg-acao" disabled={!proprio || !opDe(acao.id)} onClick={() => escolher(acao.id)}>
                  <SeloHab h={h} /><strong>{acao.txt}</strong>
                  <small>{n} {h === 'f' ? 'dado(s)' : h === 'c' ? 'ovo(s)' : 'carta(s)'}{trocas ? ` · ${(G.cfg.oceania ? TROCA_OC : TROCA)[h]}${trocas > 1 ? ` (até ${trocas}x)` : ''}` : ''}{reinicia ? ` · pague 1 alimento: renova ${h === 'f' ? 'o comedouro' : 'a bandeja'}` : ''}</small>
                </button>
                {j.bf && <span className="wg-beija" data-vazia={!j.bf[h] || undefined}>{j.bf[h] ? <><strong>{beija(j.bf[h]!).nome}</strong><small>{GRUPOS[beija(j.bf[h]!).grupo]}</small></> : <small>sem beija-flor</small>}</span>}
                <div className="wg-vagas">
                  {Array.from({ length: 5 - (ocupadas(j.mapa[h]) - j.mapa[h].length) }, (_, i) => {
                    const v = j.mapa[h][i];
                    const col = i + ocupadas(j.mapa[h]) - j.mapa[h].length;
                    if (!v) return <span key={i} className="wg-vazia">{[0, 1, 1, 2, 2][col] ? `custa ${[0, 1, 1, 2, 2][col]} ovo(s)` : NOME_HAB[h]}</span>;
                    const pode = proprio && opDe(v.ave);
                    return <CartaAve key={v.ave} id={v.ave} vaga={v} marcada={!!pode} aoTocar={pode ? () => escolher(v.ave) : undefined} />;
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {sou && !G.montando && (
          <div className="wg-caixa">
            <h3>Sua mão ({eumesmo.mao.length})</h3>
            <div className="wg-mao">
              {eumesmo.mao.map((c) => {
                const direto = opDe(c);
                const onde = jogaveis(c);
                return <CartaAve key={c} id={c} marcada={sel === c || !!direto} rotulo={onde.length ? 'pode jogar' : undefined} aoTocar={direto ? () => escolher(c) : onde.length ? () => setSel(sel === c ? null : c) : undefined} />;
              })}
            </div>
            {sel && <div className="wg-botoes">{jogaveis(sel).map((o) => <button key={o.id} type="button" className="wg-principal" onClick={() => escolher(o.id)}>Pôr {o.txt}</button>)}</div>}
            <ul className="wg-bonus">{eumesmo.bonus.map((id) => <li key={id}><strong>{bonus(id).nome}</strong>: {bonus(id).desc} ({textoBonus(bonus(id))}) · agora {bonus(id).conta(eumesmo)} = {pontosBonus(id, eumesmo)} pt</li>)}</ul>
          </div>
        )}

        <details className="wg-caixa wg-log">
          <summary>Histórico{G.log.length ? `: ${G.log[G.log.length - 1].replace(/\bJ(\d)\b/g, (_, n) => nome(String(+n - 1)))}` : ''}</summary>
          <ul>{[...G.log].reverse().map((t, i) => <li key={i}>{t.replace(/\bJ(\d)\b/g, (_, n) => nome(String(+n - 1)))}</li>)}</ul>
        </details>
      </div>
    </Mesa>
  );
}
