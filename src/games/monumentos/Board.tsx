import { useEffect, useState } from 'react';
import { MotionConfig, motion } from 'motion/react';
import { Ampliar } from '../../Ampliar';
import type { BoardProps } from 'boardgame.io/react';
import { NOME_RAMO, NOME_TIPO, RAMOS, carta, cidadeDe, descrever, type Tipo } from '../../../games/monumentos/cartas';
import {
  VENDA, VITORIA, contar, direita, efeitosDe, encadeada, escudos, esquerda, opcoes, producao, repetida, temGraca, vizinhos,
  type Escolha, type Modo, type MonState, type Pago, type Placar,
} from '../../../games/monumentos/game';
import { COR_TIPO, CartaMaravilha, Icone, Monumento, Recursos, Rosto, Simbolos } from './Desenhos';
import { useMonSom } from './useMonSom';
import './monumentos.css';

const TIPOS: Tipo[] = ['materia', 'cultura', 'comercio', 'guarda', 'saber', 'festa'];
const LINHAS: [keyof Placar, string][] = [['guerra', 'Confrontos'], ['tesouro', 'Moedas'], ['monumento', 'Monumento'], ['cultura', 'Cultura'], ['comercio', 'Comércio'], ['saber', 'Saber'], ['festa', 'Festas'], ['total', 'Total']];
const mola = { type: 'spring', stiffness: 420, damping: 32 } as const;

export function MonumentosBoard({ G, ctx, moves, playerID, matchData }: BoardProps<MonState>) {
  const eu = playerID ?? undefined;
  const nome = (id: string) => matchData?.find((m) => String(m.id) === id)?.name ?? `Jogador ${Number(id) + 1}`;
  const frase = (t: string) => t.replace(/\{(\d+)\}/g, (_, id) => nome(id));
  const acabou = !!G.vencedores;
  useMonSom(G, eu);

  const [sel, setSel] = useState<number | null>(null);
  const [aberto, setAberto] = useState<string | null>(null);
  useEffect(() => { setSel(null); }, [G.era, G.rodada]);

  const j = eu ? G.jog[eu] : undefined;
  const mao = eu ? G.maos[eu] : [];
  const minhaEscolha = eu ? (G.escolhas[eu] as Escolha | undefined) : undefined;
  const podeAgir = !!j && !minhaEscolha && !acabou;
  const faltam = ctx.playOrder.filter((p) => !G.escolhas[p]);
  const escolhida = podeAgir && sel !== null ? mao[sel] : undefined;

  const status = acabou ? `${G.vencedores!.map(nome).join(' e ')} ${G.vencedores!.length > 1 ? 'venceram' : 'venceu'}!`
    : !j ? `Faltam escolher: ${faltam.map(nome).join(', ')}`
    : minhaEscolha ? `Esperando ${faltam.length > 2 ? `${faltam.length} jogadores` : faltam.map(nome).join(' e ')}…`
    : escolhida ? 'O que fazer com esta carta?'
    : 'Escolha uma carta da mão (as douradas você pode construir)';

  const base = eu ? ctx.playOrder.indexOf(eu) : 0;
  const outros = [...ctx.playOrder.slice(base), ...ctx.playOrder.slice(0, base)].filter((p) => p !== eu);
  const lado = (p: string) => (!eu || !vizinhos(ctx, eu).includes(p) ? '' : ctx.playOrder.length === 2 ? 'vizinho' : p === esquerda(ctx, eu) ? '◀ vizinho da esquerda' : 'vizinho da direita ▶');

  const fez = (p: string) => {
    const u = G.ultima[p];
    if (!u) return null;
    return u.id ? carta(u.id).nome : u.modo === 'etapa' ? 'Ergueu uma etapa' : 'Vendeu uma carta';
  };

  const construidas = (p: string) => (
    <div className="mnt-feitas">
      {TIPOS.filter((t) => contar(G.jog[p], t)).map((t) => (
        <div key={t} className="mnt-pilha"><small>{NOME_TIPO[t]}</small>
          {G.jog[p].feitas.filter((id) => carta(id).tipo === t).map((id) => (
            <Ampliar key={id} titulo={carta(id).nome} descricao={<p>{NOME_TIPO[carta(id).tipo]}. {descrever(carta(id).ef)}.</p>}
              miniatura={<motion.span className="mnt-feita" style={{ background: COR_TIPO[t] }} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={mola}>{carta(id).nome}<Simbolos e={carta(id).ef} /></motion.span>} />
          ))}
        </div>
      ))}
      {!G.jog[p].feitas.length && <small>Nada construído ainda.</small>}
    </div>
  );

  const numeros = (p: string) => {
    const x = G.jog[p], efs = efeitosDe(x);
    return (
      <span className="mnt-nums">
        <span title="Moedas"><Icone n="moeda" rotulo="moedas" /><motion.b key={x.moedas} initial={{ scale: 1.4 }} animate={{ scale: 1 }}>{x.moedas}</motion.b></span>
        <span title="Escudos"><Icone n="escudo" rotulo="escudos" /><b>{escudos(x)}</b></span>
        {[...RAMOS, '*' as const].map((r) => { const n = efs.filter((e) => e.saber === r).length; return n > 0 && <span key={r} title={`Saber: ${NOME_RAMO[r]}`}><Icone n={r} rotulo={NOME_RAMO[r]} /><b>{n}</b></span>; })}
      </span>
    );
  };
  /** Carta da maravilha: toque para ampliar. */
  const minha = (x: MonState['jog'][string]) => {
    const desenho = <Monumento cidade={x.cidade} etapas={x.etapas} arte={x.arte} />;
    return x.arte === undefined ? desenho : <Ampliar titulo={cidadeDe(x).nome} descricao={<p>{cidadeDe(x).monumento}.</p>} miniatura={desenho}><CartaMaravilha arte={x.arte} /></Ampliar>;
  };
  const produz = (p: string, venda: boolean) => <span className="mnt-prod" title={venda ? 'O que os vizinhos podem comprar' : 'O que você produz por rodada'}>{producao(G.jog[p], venda).map((u, i) => <span key={i} className="mnt-un" data-dupla={u.length > 1 || undefined}><Recursos u={u} /></span>)}</span>;

  const textoPago = (x: Pago, moedas: number) => {
    const partes = [moedas > 0 && `${moedas} de custo`, x.esq > 0 && `${x.esq} a ${nome(esquerda(ctx, eu!))}`, x.dir > 0 && `${x.dir} a ${nome(direita(ctx, eu!))}`].filter(Boolean);
    return partes.length ? `${partes.join(', ')}` : 'sem gastar moedas';
  };
  const botoes = (id: string, modo: Modo, titulo: string, moedas: number, motivo: string, icone: string) => {
    const ops = opcoes(G, ctx, eu!, id, modo);
    return ops.length
      ? ops.map((x, k) => <button key={`${modo}${k}`} type="button" className="mnt-btn" data-sec={modo === 'vender' || undefined} onClick={() => moves.escolher(id, modo, k)}><Icone n={icone} /><span>{titulo}<small>{modo === 'vender' ? `recebe ${VENDA} moedas` : modo === 'graca' ? 'uma vez por era' : textoPago(x, moedas)}</small></span></button>)
      : [<button key={modo} type="button" className="mnt-btn" disabled><Icone n={icone} /><span>{titulo}<small>{motivo}</small></span></button>];
  };

  const acoes = (id: string) => {
    const c = carta(id), prox = cidadeDe(j!).etapas[j!.etapas], livre = encadeada(j!, id);
    return (
      <div className="mnt-acao">
        <p><b>{c.nome}</b> · {NOME_TIPO[c.tipo]}. {descrever(c.ef)}.{c.gratis && ` De graça para quem tem ${carta(c.gratis).nome}.`}</p>
        <div className="mnt-botoes">
          {botoes(id, 'construir', livre ? 'Construir de graça' : 'Construir', livre ? 0 : c.moedas, repetida(j!, id) ? 'você já tem esta' : 'faltam recursos ou moedas', c.tipo)}
          {temGraca(G, eu!) && !repetida(j!, id) && !livre && botoes(id, 'graca', 'Usar a construção grátis', 0, '', 'graca')}
          {prox && botoes(id, 'etapa', `Erguer a etapa ${j!.etapas + 1}`, 0, 'faltam recursos ou moedas', 'etapa')}
          {botoes(id, 'vender', 'Vender', 0, '', 'moeda')}
        </div>
      </div>
    );
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="mnt-mesa">
        <header className="mnt-topo"><p className="mnt-marca">{G.jog[ctx.playOrder[0]].arte === undefined ? 'MONUMENTOS' : '7 WONDERS'} <span>✦</span> CRÔNICA DAS CIDADES</p><p className="mnt-status" role="status" aria-live="polite" data-minha={podeAgir || undefined}>{status}</p>
          <motion.small key={`${G.era}-${G.rodada}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>Era {G.era} de 3 · carta {G.rodada} de 6 · mãos passam para a {G.era === 2 ? 'direita ▶' : 'esquerda ◀'} · confronto vale {VITORIA[G.era]}</motion.small></header>

        <section className="mnt-outros" aria-label="Outras cidades">
          {outros.map((p) => (
            <article key={p} data-assento={p} className="mnt-assento" data-viz={!!lado(p) || undefined} style={{ '--cid': cidadeDe(G.jog[p]).cor } as React.CSSProperties}>
              <button type="button" aria-expanded={aberto === p} onClick={() => setAberto(aberto === p ? null : p)}>
                <Monumento cidade={G.jog[p].cidade} etapas={G.jog[p].etapas} arte={G.jog[p].arte} />
                <span className="mnt-quem"><strong>{nome(p)}</strong><small>{lado(p) ? `${G.jog[p].arte === undefined ? '' : `${cidadeDe(G.jog[p]).nome} · `}${lado(p)}` : cidadeDe(G.jog[p]).nome}</small></span>
                <span className="mnt-pronto" data-ok={!!G.escolhas[p] || undefined}>{acabou ? '' : G.escolhas[p] ? 'pronto' : 'pensando'}</span>
                {numeros(p)}{produz(p, true)}
                <span className="mnt-tipos">{TIPOS.filter((t) => contar(G.jog[p], t)).map((t) => <i key={t} style={{ background: COR_TIPO[t] }} title={NOME_TIPO[t]}>{contar(G.jog[p], t)}</i>)}</span>
                {fez(p) && <motion.small key={`${G.era}-${G.rodada}`} className="mnt-fez" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>{fez(p)}</motion.small>}
              </button>
            </article>
          ))}
        </section>
        {aberto && G.jog[aberto] && aberto !== eu && <section className="mnt-cartao" aria-label={`Construções de ${nome(aberto)}`}><strong>{nome(aberto)} · {cidadeDe(G.jog[aberto]).nome}</strong>{construidas(aberto)}</section>}

        {j && eu && (
          <>
            {!acabou && (
              <section className="mnt-mao" aria-label="Sua mão">
                {mao.map((id, i) => {
                  const c = carta(id), pode = podeAgir && opcoes(G, ctx, eu, id, 'construir').length > 0;
                  return (
                    <motion.button key={`${G.era}-${G.rodada}-${i}`} type="button" className="mnt-carta" data-pode={pode || undefined} aria-pressed={sel === i || minhaEscolha?.id === id} disabled={!podeAgir}
                      aria-label={`${c.nome}, ${NOME_TIPO[c.tipo]}. ${descrever(c.ef)}. ${pode ? 'Dá para construir' : 'Não dá para construir agora'}`}
                      initial={{ opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ ...mola, delay: i * 0.04 }}
                      onClick={() => setSel(sel === i ? null : i)}><Rosto c={c} /></motion.button>
                  );
                })}
              </section>
            )}
            {escolhida && acoes(escolhida)}
            {minhaEscolha && !acabou && <p className="mnt-acao">Você escolheu <b>{carta(minhaEscolha.id).nome}</b>: {minhaEscolha.modo === 'vender' ? 'vender' : minhaEscolha.modo === 'etapa' ? 'erguer o monumento' : 'construir'}.</p>}

            <section className="mnt-cartao mnt-minha" data-assento={eu} aria-label="Sua cidade" style={{ '--cid': cidadeDe(j).cor } as React.CSSProperties}>
              {minha(j)}
              <div className="mnt-cid"><strong>{cidadeDe(j).nome}</strong><small>{cidadeDe(j).monumento}</small>{numeros(eu)}{produz(eu, false)}
                {j.guerra.length > 0 && <small>Confrontos: {j.guerra.map((x) => (x > 0 ? `+${x}` : x)).join(' · ')}</small>}</div>
              <ol className="mnt-etapas">{cidadeDe(j).etapas.map((e, i) => <li key={i} data-feita={i < j.etapas || undefined} data-prox={i === j.etapas || undefined}><Ampliar titulo={`${cidadeDe(j).monumento}: etapa ${i + 1}`} descricao={<p>{descrever(e.ef)}.</p>} miniatura={<><b>{i < j.etapas ? '✓' : i + 1}</b><span><Recursos u={e.custo} /></span><Simbolos e={e.ef} /></>} /></li>)}</ol>
              {construidas(eu)}
            </section>
          </>
        )}

        {acabou && G.placar && (
          <section className="mnt-cartao mnt-placar" aria-label="Placar final">
            <table><thead><tr><th />{ctx.playOrder.map((p) => <th key={p} scope="col" data-venceu={G.vencedores!.includes(p) || undefined}>{nome(p)}</th>)}</tr></thead>
              <tbody>{LINHAS.map(([k, t]) => <tr key={k} data-total={k === 'total' || undefined}><th scope="row">{t}</th>{ctx.playOrder.map((p) => <td key={p}>{G.placar![p][k]}</td>)}</tr>)}</tbody></table>
            <a className="mnt-btn" href={location.pathname}>Voltar ao início</a>
          </section>
        )}
        <ul className="mnt-log" aria-label="Histórico">{G.log.slice(-Math.max(6, ctx.numPlayers)).map((l) => <li key={l.n}>{frase(l.t)}</li>)}</ul>
      </div>
    </MotionConfig>
  );
}
