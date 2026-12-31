import { useEffect, useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { cartaDe, pontuar, vazias, type Jogador, type WildState } from '../../../games/wildventure/game';
import { ESPECIES, INICIAIS, textoEfs, type Especie } from '../../../games/wildventure/cartas';
import { destinos, NOME_ENCANTO, SIMBOLO } from '../../../games/wildventure/mapa';
import { arte } from '../../../assets/wildventure';
import { Mesa, nomeDe, useSomAoMudar } from '../festa/Mesa';
import { Carta } from './Carta';
import { Mapa } from './Mapa';
import './wildventure.css';

const ARTE_INICIAL: Record<Especie, string> = { corvo: 'ninho', sapo: 'vitoria-regia', coelho: 'toca' };

export function WildVentureBoard({ G, ctx, moves, playerID: eu, matchData }: BoardProps<WildState>) {
  const nome = nomeDe(matchData);
  const [sel, setSel] = useState<string[]>([]);
  const [quantia, setQuantia] = useState(0);
  const item = G.fila[0];
  const vez = ctx.currentPlayer;
  const euSou = eu != null && G.jog[eu] ? eu : null;
  const outro = ctx.playOrder.find((p) => p !== (euSou ?? '0'))!;
  const baixo = euSou ?? '0';
  const minha = euSou === vez && G.fase !== 'fim' && !matchData?.some((m) => !m.name);
  const j = G.jog[baixo];
  const passo = `${item?.ef.t}-${item?.etapa}-${G.fila.length}-${G.acoes}-${vez}`;
  useEffect(() => { setSel([]); setQuantia(item?.ef.t === 'investe' ? Math.min(item.ef.n, G.jog[vez].moedas) : 0); }, [passo]); // eslint-disable-line react-hooks/exhaustive-deps
  useSomAoMudar(G.log.join('|'), G.fase === 'fim' ? 'skVitoria' : 'virar');

  const livre = minha && G.fase === 'turno' && !item;
  const principal = livre && G.acoes > 0;
  const ler = (t: string) => t.replace(/\{(\d)\}/g, (_, p) => nome(p));
  const alternar = (uid: string, max: number) => setSel((s) => (s.includes(uid) ? s.filter((x) => x !== uid) : s.length < max ? [...s, uid] : max === 1 ? [uid] : s));

  const status = G.fase === 'fim' ? `${G.vencedores!.map(nome).join(' e ')} ${G.vencedores!.length > 1 ? 'dividem a taça' : 'leva a taça'}!`
    : G.fase === 'escolha' ? (minha ? 'Escolha seu aprendiz' : `${nome(vez)} está escolhendo o aprendiz`)
    : !minha ? `Vez de ${nome(vez)}` : G.fase === 'arrumar' ? 'Fim do turno: guardando cartas' : item ? 'Resolva o efeito' : G.acoes ? `Sua vez: ${G.acoes} ${G.acoes === 1 ? 'ação' : 'ações'}` : 'Encerre o turno';

  const alvos = minha && item?.ef.t === 'aventura' ? destinos(j.pos, item.ef.n) : [];

  /** Escolha de cartas com botão de confirmar. */
  const escolher = (titulo: string, lista: string[], n: number, confirmar: () => void) => <>
    <h3>{titulo}</h3>
    <div className="wv-fileira">{lista.map((u) => <button type="button" key={u} className="wv-alvo" aria-pressed={sel.includes(u)} onClick={() => alternar(u, n)}><Carta uid={u} sel={sel.includes(u) ? sel.indexOf(u) : undefined} /></button>)}</div>
    <button type="button" className="wv-btn wv-btn--forte" disabled={sel.length !== n} onClick={confirmar}>Confirmar ({sel.length}/{n})</button>
  </>;

  function painel() {
    if (!minha) return null;
    if (G.fase === 'escolha') return <><h3>Escolha seu aprendiz</h3><div className="wv-fileira">{G.aprendizes.map((u) => <button type="button" key={u} className="wv-alvo" onClick={() => moves.escolherAprendiz(u)}><Carta uid={u} /></button>)}</div></>;
    if (!item) {
      if (G.fase !== 'arrumar') return null;
      return <><h3>Qual guardar primeiro?</h3><div className="wv-fileira">{vazias(j).map((c) => <button type="button" key={c.uid} className="wv-alvo" onClick={() => moves.recolherCarta(c.uid)}><Carta uid={c.uid} jogo={c} /></button>)}</div></>;
    }
    const e = item.ef;
    const origem = item.fonte ? `${cartaDe(item.fonte).nome}: ` : '';
    switch (e.t) {
      case 'guarda': case 'descarta': case 'troca':
        return escolher(`${origem}${e.t === 'guarda' ? 'Escolha o que guardar' : 'Escolha o que descartar'}`, j.mao, e.n, () => moves.resolver({ cartas: sel }));
      case 'considera': {
        const visto = item.visto!;
        const n = item.etapa === 'ordem' ? visto.length : Math.min(e[item.etapa!] ?? 0, visto.length);
        const titulo = item.etapa === 'ordem' ? 'Toque na ordem de volta ao topo do baralho' : `Espiando: escolha o que ${item.etapa === 'compra' ? 'comprar' : item.etapa === 'guarda' ? 'guardar' : 'descartar'}`;
        return escolher(titulo, visto, n, () => moves.resolver({ cartas: sel }));
      }
      case 'aventura': return <h3>Toque numa casa destacada no mapa (até {e.n} {e.n === 1 ? 'passo' : 'passos'}).</h3>;
      case 'investe': return <><h3>{origem}investir quantas moedas?</h3><div className="wv-linha">{Array.from({ length: Math.min(e.n, j.moedas) + 1 }, (_, n) => <button type="button" key={n} className="wv-btn" aria-pressed={quantia === n} onClick={() => setQuantia(n)}>{n}</button>)}<button type="button" className="wv-btn wv-btn--forte" onClick={() => moves.resolver({ n: quantia })}>Investir {quantia}</button></div></>;
      case 'suprimento': case 'ativa':
        return <><h3>{origem}{e.t === 'ativa' ? 'Qual habitante ativar?' : 'Qual habitante reabastecer?'}</h3><div className="wv-fileira">{j.habitantes.map((c) => <button type="button" key={c.uid} className="wv-alvo" onClick={() => moves.resolver({ alvo: c.uid })}><Carta uid={c.uid} jogo={c} /></button>)}</div></>;
      case 'inicial': return <><h3>{INICIAIS[e.especie].nome}</h3><div className="wv-linha"><button type="button" className="wv-btn" onClick={() => moves.resolver({ acao: 'ativar' })}>Ativar ({textoEfs(INICIAIS[e.especie].basico)})</button><button type="button" className="wv-btn wv-btn--forte" onClick={() => moves.resolver({ acao: 'melhorar' })}>Melhorar ({textoEfs(INICIAIS[e.especie].melhorado)})</button></div></>;
      case 'escolha': return <><h3>Escolha a recompensa</h3><div className="wv-linha">{e.opcoes.map((op, i) => <button type="button" key={i} className="wv-btn" onClick={() => moves.resolver({ opcao: i })}>{textoEfs(op)}</button>)}</div></>;
      case 'resgate': {
        const n = Math.min(2, G.lixo.length);
        return escolher('Descarte: a 1ª escolhida é guardada, a 2ª vai para a mesa de graça', G.lixo, n, () => moves.resolver({ guardar: sel[0], jogar: sel[1] }));
      }
      default: return null;
    }
  }

  const resumo = (p: string, q: Jogador) => {
    return <div className="wv-resumo"><span>{q.moedas} moedas</span><span>{q.mao.length} na mão</span><span>{q.nGuardadas} guardadas</span><span>Encantos: {q.fichas.map((f) => SIMBOLO[f]).join(' ') || 'nenhum'}</span></div>;
  };

  const mesaDe = (p: string, meu: boolean) => {
    const q = G.jog[p];
    return <section className="wv-papel" data-assento={p} data-vez={p === vez || undefined}>
      <strong className="wv-nome">{nome(p)}</strong>
      {resumo(p, q)}
      {q.equips.length > 0 && <div className="wv-fileira" aria-label="Equipamentos">{q.equips.map((c) => <Carta key={c.uid} uid={c.uid} jogo={c} />)}</div>}
      {q.habitantes.length > 0 && <div className="wv-fileira" aria-label="Habitantes">{q.habitantes.map((c) => {
        const d = cartaDe(c.uid);
        const livreC = d.tipo === 'habitante' && d.livre;
        const pode = meu && c.sup > 0 && (livreC ? livre && !c.usadaLivre : principal && !c.usada);
        return <Carta key={c.uid} uid={c.uid} jogo={c}>{meu && <button type="button" className="wv-btn" disabled={!pode} onClick={() => (livreC ? moves.ativarLivre(c.uid) : moves.ativarCarta(c.uid))}>{livreC ? 'Ação livre' : 'Ativar (1 ●)'}</button>}</Carta>;
      })}</div>}
      <div className="wv-fileira" aria-label="Iniciais e prédios">
        {ESPECIES.map((e) => <article key={e} className="wv-carta" data-especie={e}>
          <header><strong>{INICIAIS[e].nome}</strong></header>
          {arte(ARTE_INICIAL[e]) && <img src={arte(ARTE_INICIAL[e])} alt="" loading="lazy" />}
          <small className="wv-tipo">Inicial{q.iniciais[e].melhorada ? ' melhorada' : ''}</small>
          <p>{textoEfs(q.iniciais[e].melhorada ? INICIAIS[e].melhorado : INICIAIS[e].basico)}</p>
          {meu && <button type="button" className="wv-btn" disabled={!principal || q.iniciais[e].usada} onClick={() => moves.ativarCarta(e)}>Ativar</button>}
        </article>)}
        {q.predios.map((c) => <Carta key={c.uid} uid={c.uid} jogo={c}>{meu && !c.encanto && q.fichas.map((f) => <button type="button" key={f} className="wv-btn" disabled={!livre} onClick={() => moves.encantar(c.uid, f)}>Encantar {SIMBOLO[f]} {NOME_ENCANTO[f]}</button>)}</Carta>)}
      </div>
    </section>;
  };

  const extra = G.restam !== null && G.fase !== 'fim' ? `Turnos finais: ${G.restam}` : `Baralho ${G.baralho.length} · Descarte ${G.lixo.length}`;
  return <Mesa titulo="A Wild Venture" status={status} extra={extra}>
    <div className="wv-mesa">
      {mesaDe(outro, false)}
      <div className="wv-centro">
        <Mapa fichas={G.fichas} alvos={alvos} onIr={(destino) => moves.resolver({ destino })} pecas={ctx.playOrder.map((p) => ({ id: p, pos: G.jog[p].pos, especie: G.jog[p].aventureiro, nome: nome(p) }))} />
        <div className="wv-lado">
          <ol className="wv-papel wv-log" aria-live="polite">{G.log.map((t, i) => <li key={`${i}-${t}`}>{ler(t)}</li>)}</ol>
          <details className="wv-papel"><summary>Descarte ({G.lixo.length})</summary><div className="wv-fileira">{G.lixo.map((u) => <Carta key={u} uid={u} />)}</div></details>
        </div>
      </div>
      {G.placar && <section className="wv-papel wv-placar"><h3>Pontuação</h3>{Object.entries(G.placar).map(([p, v]) => <p key={p}><strong>{nome(p)}: {v.total}</strong> · habitantes {v.habitantes} · prédios {v.predios} · equipamentos {v.equips}</p>)}</section>}
      {G.fase !== 'fim' && <section className="wv-papel wv-painel">{painel()}
        {livre && G.acoes === 0 && <button type="button" className="wv-btn wv-btn--forte" onClick={() => moves.encerrar()}>Encerrar turno</button>}
      </section>}
      {mesaDe(baixo, euSou != null)}
      {euSou && <section className="wv-papel" aria-label="Sua mão">
        <h3>Sua mão</h3>
        <div className="wv-fileira">{j.mao.map((u) => <Carta key={u} uid={u}><button type="button" className="wv-btn" disabled={!principal || !(cartaDe(u)?.custo <= j.moedas)} onClick={() => moves.jogar(u)}>Jogar ({cartaDe(u)?.custo})</button></Carta>)}</div>
        {G.fase === 'fim' && <p>Você fez {pontuar(j).total} pontos.</p>}
      </section>}
    </div>
  </Mesa>;
}
