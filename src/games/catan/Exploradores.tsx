// Mesa de Exploradores e Piratas: turno em tres fases (producao, acao, movimento).
import { useEffect, useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import * as EX from '../../../games/catan/exploradores';
import * as R from '../../../games/catan/regras';
import { RECURSOS, qtd, tem, type Estado, type Mao } from '../../../games/catan/estado';
import { Mesa, nomeDe, useSomAoMudar } from '../festa/Mesa';
import { Custo, Icone, RECURSO_INFO, corDe } from './arte';
import { Mapa, type Alvos } from './Mapa';
import { Seletor, limpar } from './Seletor';
import './catan.css';

export const PECA: Record<EX.Peca, string> = { colono: 'colono', tripulante: 'tripulante', peixe: 'peixe', especiaria: 'especiaria' };
const MISSAO: Record<EX.Missao, string> = { covis: 'Covis', peixe: 'Peixe', especiaria: 'Especiaria' };
const CHAVES = [...RECURSOS, 'ouro'];
type Modo = 'estrada' | 'vila' | 'porto' | 'navio' | 'desembarcar' | null;

export function ExploradoresBoard({ G, ctx, moves, playerID, matchData }: BoardProps<Estado>) {
  const nome = nomeDe(matchData);
  const eu = playerID ?? null;
  const x = G.ex!;
  const cen = EX.CENARIOS_EP[G.cfg.cenario as EX.CenarioEP];
  const vez = ctx.currentPlayer;
  const minha = eu === vez && !G.vencedor;
  const meu = eu != null ? G.jog[eu] : undefined;
  const acao = minha && G.fase === 'acao';
  const mov = minha && G.fase === 'movimento';
  const [modo, setModo] = useState<Modo>(null);
  const [sel, setSel] = useState<number | null>(null);
  const [peca, setPeca] = useState<'colono' | 'tripulante' | null>(null);
  const [alvoPirata, setAlvoPirata] = useState<number | null>(null);
  const [desc, setDesc] = useState<Mao>({});
  const [dar, setDar] = useState<Mao>({});
  const [pede, setPede] = useState<Mao>({});
  useEffect(() => { setModo(null); setPeca(null); setAlvoPirata(null); setDesc({}); setDar({}); setPede({}); }, [G.turno, G.fase]);
  useSomAoMudar(G.dados ? `${G.turno}-${G.dados.join('')}` : 0, 'virar');
  useSomAoMudar(G.vencedor ?? '', 'skVitoria');

  const meus = eu != null ? EX.meusNavios(G, eu) : [];
  const navio = meus.find((n) => n.id === sel) ?? null;
  const etapa = G.fase === 'inicio' && G.inicio ? EX.etapaInicial(G) : null;

  let alvos: Alvos = {};
  if (minha && eu != null) {
    if (etapa) alvos = EX.locaisIniciais(G, eu);
    else if (G.fase === 'onca') alvos = { h: EX.locaisPirata(G) };
    else if (acao && modo === 'estrada') alvos = { e: EX.estradasLivresEP(G, eu) };
    else if (acao && modo === 'vila') alvos = { v: EX.vilasLivresEP(G, eu) };
    else if (acao && modo === 'porto') alvos = { v: Object.entries(G.pv).filter(([v, c]) => c.p === eu && c.k === 'vila' && EX.costeiro(G, Number(v))).map(([v]) => Number(v)) };
    else if (acao && modo === 'navio') alvos = { e: EX.locaisNavio(G, eu) };
    else if (mov && navio) alvos = modo === 'desembarcar' ? { v: EX.locaisDesembarque(G, navio) } : { e: [...EX.destinos(G, navio).keys()] };
  }
  const tocar = (tipo: 'v' | 'e' | 'h', id: number) => {
    if (etapa) return moves.exInicial(id);
    if (tipo === 'h') {
      const v = EX.vitimasPirata(G, id, eu!);
      if (v.length > 1) return setAlvoPirata(id);
      return moves.exPirata(id, v[0]);
    }
    if (mov && navio) {
      if (modo === 'desembarcar') moves.exDesembarcar(navio.id, id);
      else moves.exNavegar(navio.id, id);
    } else if (modo === 'navio') moves.exNavio(id, navio?.id);
    else moves.exConstruir(modo, id);
    setModo(null);
  };

  const status = G.vencedor ? `${nome(G.vencedor)} venceu!`
    : G.fase === 'descarte' ? (eu != null && G.descartar[eu] ? `Descarte ${G.descartar[eu]} cartas` : 'Aguardando os descartes…')
      : !minha ? `Vez de ${nome(vez)}${G.fase === 'movimento' ? ' (navegando)' : ''}`
        : etapa ? { porto: 'Escolha onde fundar seu porto', vila: 'Agora a sua vila', estrada: 'Uma estrada junto à vila', navio: 'Um navio com colono junto ao porto' }[etapa]
          : { rolar: 'Sua vez: role os dados', onca: 'Posicione o navio pirata', acao: 'Fase de ação', movimento: navio ? 'Toque o destino do navio' : 'Fase de movimento: escolha um navio' }[G.fase as 'rolar'] ?? 'Sua vez';

  const pago = (k: keyof typeof EX.CUSTO_EP) => !!meu && tem(meu.res, EX.CUSTO_EP[k]);
  const lista = (c: EX.Peca[]) => c.map((p) => PECA[p]).join(' + ') || 'vazio';
  const destinosPeca = eu == null ? [] : [
    ...EX.portosDe(G, eu).map((v, i) => ({ rotulo: `Porto ${i + 1}`, onde: { v }, carga: x.carga[v] ?? [] })),
    ...meus.filter((n) => EX.portosDoNavio(G, n).length).map((n) => ({ rotulo: `Navio ${n.id}`, onde: { navio: n.id }, carga: n.carga })),
  ];

  return (
    <Mesa titulo="Sesmaria" status={status} extra={`${cen.nome} · ${G.cfg.meta} pontos${G.dados ? ` · dados ${G.dados[0]} + ${G.dados[1]} = ${G.dados[0] + G.dados[1]}` : ''}`}>
      <ul className="ct-assentos">
        {ctx.playOrder.map((p) => (
          <li key={p} data-assento={p} data-vez={p === vez || undefined}>
            <i style={{ background: corDe(p) }} aria-hidden="true" />
            <strong>{nome(p)}{p === eu ? ' (você)' : ''}</strong>
            <b title="Pontos">{R.pontos(G, p)} PV</b>
            <span title="Recursos na mão">🂠 {G.jog[p].nRes ?? qtd(G.jog[p].res)}</span>
            <span title="Ouro">🪙 {x.ouro[p]}</span>
            {cen.missoes.map((m) => <span key={m} title={`Trilha: ${MISSAO[m]}`}>{MISSAO[m]} {x.trilhas[m][p]?.casa ?? 0}{EX.bonusDe(G, m) === p ? ' ★' : ''}</span>)}
          </li>
        ))}
      </ul>

      <div className="ct-centro">
        <Mapa G={G} alvos={alvos} aoTocar={tocar} nome={nome} />
      </div>

      {alvoPirata !== null && (
        <section className="ct-caixa"><p>De quem tomar?</p><div className="ct-botoes">
          {EX.vitimasPirata(G, alvoPirata, eu!).map((p) => <button key={p} type="button" className="ft-btn" onClick={() => { moves.exPirata(alvoPirata, p); setAlvoPirata(null); }}>{nome(p)}</button>)}
        </div></section>
      )}

      {eu != null && meu && G.fase === 'descarte' && !!G.descartar[eu] && (
        <section className="ct-caixa">
          <Seletor rotulo={`Escolha ${G.descartar[eu]} cartas`} chaves={RECURSOS} valor={desc} mudar={setDesc} max={meu.res} total={G.descartar[eu]} />
          <button type="button" className="ft-btn" disabled={qtd(desc) !== G.descartar[eu]} onClick={() => moves.exDescartar(limpar(desc))}>Descartar</button>
        </section>
      )}

      {eu != null && !minha && x.oferta && G.fase === 'acao' && (
        <section className="ct-caixa">
          <p>{nome(vez)} oferece <Custo c={x.oferta.dar as Record<string, number>} /> por <Custo c={x.oferta.pede as Record<string, number>} /></p>
          <button type="button" className="ft-btn" disabled={x.oferta.aceitos.includes(eu)} onClick={() => moves.exAceitar()}>{x.oferta.aceitos.includes(eu) ? 'Aceito' : 'Aceitar'}</button>
        </section>
      )}

      {meu && eu != null && (
        <section className="ct-eu" data-assento={eu}>
          <div className="ct-mao" aria-label="Seus recursos">
            {CHAVES.map((r) => { const n = r === 'ouro' ? x.ouro[eu] : (meu.res as Record<string, number>)[r] ?? 0; return <span key={r} className="ct-recurso" style={{ borderColor: RECURSO_INFO[r].cor }} data-zero={!n || undefined}><Icone r={r} s={28} /><b>{n}</b><small>{RECURSO_INFO[r].nome}</small></span>; })}
          </div>
          {minha && G.fase === 'rolar' && <button type="button" className="ft-btn" onClick={() => moves.exRolar()}>🎲 Rolar dados</button>}

          {acao && (
            <>
              <div className="ct-botoes">
                {(['estrada', 'vila', 'porto', 'navio'] as const).map((t) => (
                  <button key={t} type="button" className="ft-btn ft-btn--sec" aria-pressed={modo === t} disabled={!pago(t)} onClick={() => { setModo(modo === t ? null : t); setPeca(null); }}>
                    {{ estrada: 'Estrada', vila: 'Vila', porto: 'Porto', navio: 'Navio' }[t]} <Custo c={EX.CUSTO_EP[t]} />
                  </button>
                ))}
                {(cen.missoes.length ? ['colono', 'tripulante'] as const : ['colono'] as const).map((t) => (
                  <button key={t} type="button" className="ft-btn ft-btn--sec" aria-pressed={peca === t} disabled={!pago(t) || !x.estoque[eu][t]} title={`Restam ${x.estoque[eu][t]}`} onClick={() => { setPeca(peca === t ? null : t); setModo(null); }}>
                    {t === 'colono' ? 'Colono' : 'Tripulante'} <Custo c={EX.CUSTO_EP[t]} />
                  </button>
                ))}
              </div>
              {modo === 'navio' && !meu.estoque.navio && (
                <div className="ct-botoes"><span>Sem navio na reserva. Desmontar:</span>{meus.map((n) => <button key={n.id} type="button" className="ft-btn ft-btn--sec" aria-pressed={sel === n.id} onClick={() => setSel(n.id)}>Navio {n.id} ({lista(n.carga)})</button>)}</div>
              )}
              {peca && (
                <div className="ct-botoes" aria-label="Onde embarcar">
                  {!destinosPeca.length && <span className="ct-mudo">Sem porto para receber.</span>}
                  {destinosPeca.map((d) => EX.cabe([...d.carga, peca])
                    ? <button key={d.rotulo} type="button" className="ft-btn" onClick={() => { moves.exPeca(peca, d.onde); setPeca(null); }}>{d.rotulo} ({lista(d.carga)})</button>
                    : destinosPeca.some((o) => EX.cabe([...o.carga, peca])) ? null
                    : d.carga.map((c, i) => <button key={d.rotulo + i} type="button" className="ft-btn ft-btn--sec" onClick={() => { moves.exPeca(peca, d.onde, i); setPeca(null); }}>{d.rotulo}: no lugar de {PECA[c]}</button>))}
                </div>
              )}
              <div className="ct-botoes">
                <Seletor rotulo="Dou" chaves={CHAVES} valor={dar} mudar={setDar} max={{ ...meu.res, ouro: x.ouro[eu] } as Mao} />
                <Seletor rotulo="Quero" chaves={CHAVES} valor={pede} mudar={setPede} />
                <button type="button" className="ft-btn ft-btn--sec" disabled={!qtd(dar) || !qtd(pede)} onClick={() => { moves.exPropor(limpar(dar), limpar(pede)); setDar({}); setPede({}); }}>Propor</button>
                {x.oferta?.aceitos.map((p) => <button key={p} type="button" className="ft-btn" onClick={() => moves.exFechar(p)}>Trocar com {nome(p)}</button>)}
              </div>
              <div className="ct-botoes">
                <span>3 iguais →</span>
                {RECURSOS.filter((r) => (meu.res[r] ?? 0) >= 3).map((r) => (
                  <span key={r} className="ct-par"><Icone r={r} />
                    {CHAVES.filter((o) => o !== r).map((o) => <button key={o} type="button" className="ct-mini" aria-label={`Trocar 3 ${RECURSO_INFO[r].nome} por ${RECURSO_INFO[o].nome}`} onClick={() => moves.exReserva(r, o)}><Icone r={o} s={16} /></button>)}
                  </span>
                ))}
              </div>
              <div className="ct-botoes">
                <span>2 ouro →</span>
                {RECURSOS.map((r) => <button key={r} type="button" className="ct-mini" aria-label={`Comprar ${RECURSO_INFO[r].nome}`} disabled={x.ouro[eu] < 2 || x.compras >= 2} onClick={() => moves.exComprar(r)}><Icone r={r} /></button>)}
                {x.ligeiro < EX.vezesOuroRapido(G, eu) && RECURSOS.filter((r) => meu.res[r]).map((r) => <button key={`o${r}`} type="button" className="ft-btn ft-btn--sec" onClick={() => moves.exOuroRapido(r)}>1 {RECURSO_INFO[r].nome} → ouro</button>)}
              </div>
              <div className="ct-botoes">
                <button type="button" className="ft-btn" onClick={() => moves.exMovimento()}>⛵ Ir navegar</button>
                <button type="button" className="ft-btn ft-btn--verm" onClick={() => moves.exPassar()}>Passar a vez</button>
              </div>
            </>
          )}

          {mov && (
            <>
              <div className="ct-botoes">
                {meus.map((n) => <button key={n.id} type="button" className="ft-btn ft-btn--sec" aria-pressed={sel === n.id} onClick={() => { setSel(sel === n.id ? null : n.id); setModo(null); }}>Navio {n.id}: {lista(n.carga)} · {n.mov} passos</button>)}
              </div>
              {navio && (
                <div className="ct-botoes">
                  <button type="button" className="ft-btn ft-btn--sec" disabled={navio.veloz || !meu.res.la} onClick={() => moves.exAcelerar(navio.id)}>+2 passos <Custo c={{ la: 1 }} /></button>
                  {EX.prontoParaExpulsar(G, navio) && <button type="button" className="ft-btn" onClick={() => moves.exExpulsar(navio.id)}>Atacar o pirata</button>}
                  {EX.locaisDesembarque(G, navio).length > 0 && <button type="button" className="ft-btn" aria-pressed={modo === 'desembarcar'} onClick={() => setModo(modo === 'desembarcar' ? null : 'desembarcar')}>Fundar vila</button>}
                  {EX.covisAoAlcance(G, navio).map((h) => navio.carga.includes('tripulante') && <button key={h} type="button" className="ft-btn" onClick={() => moves.exAtacar(navio.id, h)}>Desembarcar no covil ({qtd(x.covis[h].trip)}/3)</button>)}
                  {EX.tripulantesParaRecolher(G, navio).map((h) => <button key={`r${h}`} type="button" className="ft-btn ft-btn--sec" onClick={() => moves.exRecolher(navio.id, h)}>Recolher tripulante</button>)}
                  {EX.fazendasAoAlcance(G, navio).map((h) => <button key={h} type="button" className="ft-btn" onClick={() => moves.exEspeciaria(navio.id, h)}>Carregar especiaria</button>)}
                  {EX.podePescar(G, navio) !== undefined && <button type="button" className="ft-btn" onClick={() => moves.exPescar(navio.id)}>Pescar</button>}
                  {EX.noConselho(G, navio) && navio.carga.some((c) => c === 'peixe' || c === 'especiaria') && <button type="button" className="ft-btn" onClick={() => moves.exEntregar(navio.id)}>Entregar ao Conselho</button>}
                  {EX.portosDoNavio(G, navio).map((v) => {
                    const porto = x.carga[v] ?? [];
                    return [
                      ...porto.map((c, i) => <button key={`s${v}-${i}`} type="button" className="ft-btn ft-btn--sec" disabled={!EX.cabe([...navio.carga, c])} onClick={() => moves.exCarregar(navio.id, v, [i], [])}>Embarcar {PECA[c]}</button>),
                      ...navio.carga.map((c, i) => <button key={`d${v}-${i}`} type="button" className="ft-btn ft-btn--sec" disabled={!EX.cabe([...porto, c])} onClick={() => moves.exCarregar(navio.id, v, [], [i])}>Deixar {PECA[c]} no porto</button>),
                      porto.length > 0 && navio.carga.length > 0 && <button key={`t${v}`} type="button" className="ft-btn ft-btn--sec" onClick={() => moves.exCarregar(navio.id, v, porto.map((_, i) => i), navio.carga.map((_, i) => i))}>Trocar as cargas</button>,
                    ];
                  })}
                </div>
              )}
              <div className="ct-botoes">
                {cen.missoes.includes('peixe') && <button type="button" className="ft-btn ft-btn--sec" disabled={x.pescou} onClick={() => moves.exRolarPeixe()}>🎲 Dado dos cardumes</button>}
                <button type="button" className="ft-btn ft-btn--verm" onClick={() => moves.exPassar()}>Encerrar a vez</button>
              </div>
            </>
          )}
        </section>
      )}

      <details className="ct-log">
        <summary>Histórico</summary>
        <ol>{[...G.log].reverse().map((l, i) => <li key={i}>{l.replace(/\{(\d+)\}/g, (_, p: string) => nome(p))}</li>)}</ol>
      </details>
    </Mesa>
  );
}
