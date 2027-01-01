import { useEffect, useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { motion, MotionConfig } from 'motion/react';
import { PISTAS, REVIRAVOLTAS, TROFEUS, porId } from '../../../games/olimpiada/dados';
import { aguardando, quantosEscolher, vencedoresDe, CORRIDAS, type OlimpiadaState } from '../../../games/olimpiada/game';
import { Assentos, Mesa, nomeDe, useSomAoMudar } from '../festa/Mesa';
import { Retrato } from './arte';
import './olimpiada.css';

const COLUNAS = 8;

function Carta({ id, marcada, aoTocar }: { id: string; marcada?: boolean; aoTocar?: () => void }) {
  const c = porId[id];
  const corpo = (
    <>
      <Retrato id={id} />
      <strong>{c.nome}</strong>
      <em>{c.poder}</em>
      <span>{c.texto}</span>
    </>
  );
  return aoTocar
    ? <button type="button" className="ol-carta" aria-pressed={marcada} onClick={aoTocar}>{corpo}</button>
    : <div className="ol-carta">{corpo}</div>;
}

function Pista({ G, cor, aoVer }: { G: OlimpiadaState; cor: (dono: string) => number; aoVer: (id: string) => void }) {
  const R = G.R!;
  const p = PISTAS[R.pista];
  const casaDe = (pos: number) => Math.max(0, Math.min(p.fim, R.invertida ? p.fim - pos : pos));
  return (
    <div className="ol-pista" data-pista={p.id} aria-label={`Pista ${p.nome}`}>
      {Array.from({ length: p.fim + 1 }, (_, i) => {
        const linha = Math.floor(i / COLUNAS);
        const col = linha % 2 ? COLUNAS - 1 - (i % COLUNAS) : i % COLUNAS;
        const casa = p.casas[i];
        const aqui = R.vagas.filter((v) => (!v.fora || v.lugar) && casaDe(v.pos) === i);
        const marca = i === 0 ? 'Largada' : i === p.fim ? 'Chegada' : casa?.tropeco ? '✖ cai' : casa?.estrela ? '★ +1'
          : casa?.seta ? `${casa.seta > 0 ? '▶' : '◀'} ${Math.abs(casa.seta)}` : casa?.redemoinho !== undefined ? `◎ ${casa.redemoinho}`
            : i === p.reviravolta ? '🌀' : i === p.curva1 ? '1ª curva' : i === p.curva2 ? '2ª curva' : '';
        const ponto = R.pinhata.includes(R.invertida ? p.fim - i : i);
        const fera = R.feraSolta !== null && casaDe(R.feraSolta) === i;
        return (
          <div key={i} className="ol-casa" style={{ gridRow: linha + 1, gridColumn: col + 1 }} data-tipo={casa?.tropeco ? 'tropeco' : casa?.estrela ? 'estrela' : casa?.seta ? 'seta' : casa?.redemoinho !== undefined ? 'giro' : i === 0 || i === p.fim ? 'ponta' : undefined}>
            <small>{i}{marca && <b> {marca}</b>}{ponto && <b> •1</b>}</small>
            <div className="ol-fichas">
              {aqui.map((v) => (
                <motion.button layoutId={`ol-${v.carta}`} key={v.carta} type="button" className="ol-ficha" data-assento={v.dono} data-cor={cor(v.dono)} data-caido={v.caido || undefined} data-chegou={v.lugar || undefined} onClick={() => aoVer(v.carta)} title={porId[v.carta].nome}>
                  <Retrato id={v.fera ? 'lobisboca-fera' : v.carta} />
                  {v.javalis > 0 && <i><Retrato id="javali-montaria" />{v.javalis > 1 ? v.javalis : ''}</i>}
                </motion.button>
              ))}
              {fera && <span className="ol-ficha" title="Lobisboca solto"><Retrato id="lobisboca-fera" /></span>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function OlimpiadaBoard({ G, ctx, moves, playerID: eu, matchData }: BoardProps<OlimpiadaState>) {
  const nome = nomeDe(matchData);
  const sou = eu != null && G.ordem.includes(eu) ? eu : null;
  const [marcadas, setMarcadas] = useState<string[]>([]);
  const [ver, setVer] = useState<string | null>(null);
  useEffect(() => setMarcadas([]), [G.n, G.fase]);
  useSomAoMudar(`${G.fase}:${G.dado?.seq ?? 0}`, G.fase === 'fim' ? 'skVitoria' : 'virar');

  const completa = !matchData?.some((m) => !m.name);
  const quem = aguardando(G);
  const minha = sou !== null && quem.includes(sou) && completa;
  const R = G.R;
  const k = quantosEscolher(G.ordem.length);
  const vaga = R && G.fase === 'corrida' ? R.vagas[R.vez] : null;
  const texto = (t: string) => t.replace(/Jogador (\d+)/g, (_, n: string) => nome(String(Number(n) - 1)));

  const status = G.fase === 'fim' ? `Fim! Venceu: ${vencedoresDe(G).map(nome).join(' e ')}`
    : G.fase === 'draft' ? (minha ? 'Sua vez: escolha um corredor' : `${nome(G.fila[0])} está escolhendo`)
      : G.fase === 'escolha' ? (minha ? `Escolha ${k === 1 ? 'quem corre' : `${k} corredores`}` : `Aguardando ${quem.map(nome).join(', ')}`)
        : G.pergunta ? (minha ? 'Sua decisão' : `${nome(G.pergunta.de)} está decidindo`)
          : minha ? 'Sua vez: jogue!' : `Vez de ${nome(vaga!.dono)} (${porId[vaga!.carta].nome})`;

  const titulo = G.fase === 'draft' ? 'Montando os times' : G.fase === 'fim' ? 'Pódio'
    : `Corrida ${Math.min(G.n + 1, CORRIDAS)} de ${CORRIDAS}`;
  const premio = TROFEUS[Math.min(G.n, CORRIDAS - 1)];
  const extra = R && G.fase !== 'draft' ? `${PISTAS[R.pista].nome} · 1º vale ${G.fase === 'escolha' ? premio[0] : TROFEUS[R.n][0]}, 2º vale ${G.fase === 'escolha' ? premio[1] : TROFEUS[R.n][1]}` : undefined;

  function marcar(id: string) {
    setMarcadas((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id].slice(-k)));
  }
  const mao = sou ? G.mao[sou] : [];

  return (
    <Mesa titulo={titulo} status={status} extra={extra}>
      <MotionConfig reducedMotion="user">
        <div className="ol-mesa">
          <Assentos ids={G.ordem} nome={nome} eu={eu} pontos={G.pontos} vez={quem.length === 1 ? quem[0] : null}
            marca={(p) => (G.fase === 'escolha' && G.escolhas[p] ? 'pronto' : `${G.mao[p].length} no banco`)} />

          {G.fase === 'draft' && (
            <div className="ol-cartas" aria-label="Corredores disponíveis">
              {G.oferta.map((id) => <Carta key={id} id={id} aoTocar={minha ? () => moves.draftar(id) : undefined} />)}
            </div>
          )}

          {R && G.fase !== 'draft' && <Pista G={G} cor={(d) => G.ordem.indexOf(d)} aoVer={(id) => setVer((v) => (v === id ? null : id))} />}

          {R && G.fase !== 'draft' && (
            <div className="ol-painel">
              {G.dado && (
                <motion.p key={G.dado.seq} className="ol-dado" initial={{ rotate: -40, scale: 0.6 }} animate={{ rotate: 0, scale: 1 }}>
                  {G.dado.valores.map((v, i) => <span key={i}>{v}</span>)} <small>{porId[G.dado.carta].nome}</small>
                </motion.p>
              )}
              {R.reviravoltas.map((id) => { const r = REVIRAVOLTAS.find((x) => x.id === id)!; return <p key={id} className="ol-aviso"><b>🌀 {r.nome}</b> {r.texto}</p>; })}
              <ul className="ol-corredores">
                {R.vagas.map((v) => (
                  <li key={v.carta} data-assento={v.dono} data-vez={v === vaga || undefined} data-fora={v.fora || undefined}>
                    <button type="button" onClick={() => setVer((x) => (x === v.carta ? null : v.carta))}>
                      <Retrato id={v.carta} /><span><strong>{porId[v.carta].nome}</strong><small>{nome(v.dono)} · {v.lugar ? `${v.lugar}º lugar` : v.fora ? 'eliminado' : `casa ${v.pos}${v.caido ? ' · caído' : ''}`}</small></span>
                    </button>
                  </li>
                ))}
              </ul>
              {ver && porId[ver] && (
                <p className="ol-aviso" role="status">
                  <b>{porId[ver].nome} · {porId[ver].poder}:</b> {porId[ver].texto}
                  {R.vagas.find((v) => v.carta === ver)?.poderes.filter((p) => p !== ver && porId[p]).map((p) => <span key={p}> Também: {porId[p].nome} ({porId[p].texto})</span>)}
                </p>
              )}
            </div>
          )}

          {minha && G.fase === 'corrida' && (
            <div className="ol-acoes">
              {G.pergunta ? (
                <>
                  <p>{texto(G.pergunta.texto)}</p>
                  {G.pergunta.opcoes.map((o) => <button key={o.v} type="button" className="botao" onClick={() => moves.responder(o.v)}>{o.r}</button>)}
                </>
              ) : <button type="button" className="botao ol-jogar" onClick={() => moves.jogar()}>🎲 Jogar a vez de {porId[vaga!.carta].nome}</button>}
            </div>
          )}

          {sou && mao.length > 0 && (
            <section className="ol-banco" aria-label="Meus corredores">
              <h3>Meu banco</h3>
              <div className="ol-cartas">
                {mao.map((id) => <Carta key={id} id={id} marcada={marcadas.includes(id)} aoTocar={G.fase === 'escolha' && minha ? () => marcar(id) : undefined} />)}
              </div>
              {G.fase === 'escolha' && minha && (
                <button type="button" className="botao ol-jogar" disabled={marcadas.length !== k} onClick={() => moves.escolher(marcadas)}>
                  Confirmar ({marcadas.length}/{k})
                </button>
              )}
            </section>
          )}

          {G.log.length > 0 && (
            <details className="ol-log" open>
              <summary>Narração</summary>
              <ul>{G.log.slice(-8).reverse().map((l, i) => <li key={`${ctx.numMoves}-${i}`}>{texto(l)}</li>)}</ul>
            </details>
          )}
        </div>
      </MotionConfig>
    </Mesa>
  );
}
