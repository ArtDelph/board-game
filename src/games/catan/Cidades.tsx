// Tela de Cidades e Cavaleiros: escolhas no mapa (mira) e paineis.
import { useEffect, useState } from 'react';
import { RECURSOS, qtd, type Estado, type Mao } from '../../../games/catan/estado';
import * as CK from '../../../games/catan/cidades';
import * as R from '../../../games/catan/regras';
import { Custo, Icone, RECURSO_INFO } from './arte';
import { Seletor, limpar } from './Seletor';
import type { Alvos } from './Mapa';

type Moves = Record<string, (...a: unknown[]) => void>;
/** Pedido de escolha no tabuleiro. */
export interface Mira { titulo: string; alvos: Alvos; escolher: (id: number) => void; pronto?: () => void; fixa?: boolean }

const ACOES = { muralha: 'Muralha', recrutar: 'Recrutar cavaleiro', ativar: 'Ativar', promover: 'Promover', mover: 'Mover cavaleiro', afugentar: 'Espantar a onça' } as const;
type Acao = keyof typeof ACOES;
const CUSTO_ACAO: Partial<Record<Acao, Mao>> = { muralha: CK.CUSTO_CK.muralha, recrutar: CK.CUSTO_CK.recrutar, ativar: CK.CUSTO_CK.ativar, promover: CK.CUSTO_CK.promover };

export function useCidades(G: Estado, eu: string | null, vez: string, moves: Moves, nome: (p: string) => string) {
  const [mira, setMira] = useState<Mira | null>(null);
  useEffect(() => setMira(null), [G.turno, G.fase, G.pend.length]);
  if (!CK.ehCK(G) || eu == null || G.vencedor) return { mira: null, painel: null, cancelar: () => setMira(null) };

  const j = G.jog[eu];
  const acao = eu === vez && G.fase === 'acao' && !G.gratis;
  const rivais = Object.keys(G.jog).filter((p) => p !== eu);
  const meus = Object.keys(G.cav).map(Number).filter((v) => G.cav[v].p === eu);
  const minhasCidades = Object.entries(G.pv).filter(([, c]) => c.p === eu && c.k === 'cidade').map(([v]) => Number(v));

  const alvosDe: Record<Acao, number[]> = acao
    ? {
      muralha: j.estoque.muralha ? minhasCidades.filter((v) => !G.pv[v].muralha) : [],
      recrutar: CK.temPeca(G, eu, 1) ? CK.vagasCavaleiro(G, eu) : [],
      ativar: meus.filter((v) => !G.cav[v].ativo),
      promover: meus.filter((v) => CK.podePromover(G, eu, v)),
      mover: meus.filter((v) => CK.podeAgir(G, eu, v) && CK.destinos(G, eu, v).length),
      afugentar: meus.filter((v) => CK.podeAfugentar(G, eu, v)),
    }
    : { muralha: [], recrutar: [], ativar: [], promover: [], mover: [], afugentar: [] };

  const fazer = (a: Acao) => setMira({
    titulo: ACOES[a],
    alvos: { v: alvosDe[a] },
    escolher: (v) => {
      if (a === 'mover') return setMira({ titulo: 'Para onde vai o cavaleiro?', alvos: { v: CK.destinos(G, eu, v) }, escolher: (w) => { moves.moverCavaleiro(v, w); setMira(null); } });
      moves[a](v);
      setMira(null);
    },
  });

  const melhorar = (t: CK.Trilha, guindaste: boolean) => {
    if (!CK.ganhaMetropole(G, eu, t, j.nivel[t] + 1)) return moves.melhorar(t, undefined, guindaste);
    setMira({ titulo: 'Em qual cidade fica a metrópole?', alvos: { v: CK.cidadesLivres(G, eu) }, escolher: (v) => { moves.melhorar(t, v, guindaste); setMira(null); } });
  };

  const jogar = (carta: string, arg?: CK.ArgProg) => { moves.jogarProgresso(carta, arg ?? {}); setMira(null); };
  const noMapa = (titulo: string, alvos: Alvos, escolher: (id: number) => void, pronto?: () => void) => setMira({ titulo, alvos, escolher, pronto });
  const usarNoMapa = (carta: string) => {
    if (carta === 'engenharia') noMapa('Qual cidade ganha muralha?', { v: minhasCidades.filter((v) => !G.pv[v].muralha) }, (v) => jogar(carta, { v }));
    if (carta === 'medicina') noMapa('Qual vila vira cidade?', { v: Object.entries(G.pv).filter(([, c]) => c.p === eu && c.k === 'vila').map(([v]) => Number(v)) }, (v) => jogar(carta, { v }));
    if (carta === 'mascate') noMapa('Onde fica o mascate?', { h: CK.hexesDoMascate(G, eu) }, (h) => jogar(carta, { h }));
    if (carta === 'diplomacia') noMapa('Qual estrada sai?', { e: CK.estradasAbertas(G) }, (e) => jogar(carta, { e }));
    if (carta === 'intriga') noMapa('Qual cavaleiro sai?', { v: CK.intrigaveis(G, eu) }, (v) => jogar(carta, { v }));
    if (carta === 'tributo') noMapa('Para onde vai a onça?', { h: G.atacou ? G.tiles.map((_, h) => h).filter((h) => h !== G.onca) : [] }, (h) => jogar(carta, { h }));
    if (carta === 'invencao') noMapa('1ª ficha', { h: CK.trocaveis(G) }, (h) => noMapa('2ª ficha', { h: CK.trocaveis(G).filter((x) => x !== h) }, (h2) => jogar(carta, { h, h2 })));
    if (carta === 'ferraria') {
      const ok = meus.filter((v) => CK.podePromover(G, eu, v));
      noMapa('1º cavaleiro a promover', { v: ok }, (v) => noMapa('2º cavaleiro (ou só um)', { v: ok.filter((x) => x !== v) }, (v2) => jogar(carta, { v, v2 }), () => jogar(carta, { v })));
    }
  };

  // Escolhas obrigatorias que sao no mapa.
  const item = G.pend.find((x) => x.p === eu && x.tipo !== 'excesso');
  let obrigatoria: Mira | null = null;
  const no = (titulo: string, v: number[]): Mira => ({ titulo, fixa: true, alvos: { v }, escolher: (x) => moves.escolher({ v: x }) });
  if (item?.tipo === 'saque') obrigatoria = no('Qual cidade os bárbaros saqueiam?', CK.cidadesSaqueaveis(G, eu));
  if (item?.tipo === 'desalojado') obrigatoria = no('Leve seu cavaleiro desalojado', CK.alcance(G, eu, item.de).filter((w) => !G.pv[w] && !G.cav[w]));
  if (item?.tipo === 'traido') obrigatoria = no('Qual cavaleiro seu vai embora?', meus);
  if (item?.tipo === 'refugo') obrigatoria = no('Coloque seu novo cavaleiro', CK.vagasCavaleiro(G, eu));

  const painel = (
    <>
      {item && !obrigatoria && <Pendencia key={G.pend.length} G={G} eu={eu} item={item} moves={moves} nome={nome} />}
      <section className="ct-caixa" aria-label="Cidades e Cavaleiros">
        <p className="ct-barbaros">
          <span>Bárbaros {Array.from({ length: CK.TRILHA_BARBAROS }, (_, i) => <i key={i} data-ja={i < G.barbaro || undefined} />)} ⚔</span>
          <span>força {Object.values(G.pv).filter((c) => c.k === 'cidade').length} · defesa {Object.keys(G.jog).reduce((s, p) => s + CK.forca(G, p), 0)}</span>
          {G.evento && <span>evento: {G.evento === 'navio' ? 'navio' : CK.NOME_TRILHA[G.evento]}</span>}
        </p>
        <div className="ct-botoes">
          {(Object.keys(ACOES) as Acao[]).map((a) => (
            <button key={a} type="button" className="ft-btn ft-btn--sec" disabled={!alvosDe[a].length || !Object.entries(CUSTO_ACAO[a] ?? {}).every(([r, n]) => (j.res[r] ?? 0) >= n!)} onClick={() => fazer(a)}>
              {ACOES[a]} {CUSTO_ACAO[a] && <Custo c={CUSTO_ACAO[a]!} />}
            </button>
          ))}
        </div>
        <ul className="ct-trilhas">
          {CK.TRILHAS.map((t) => {
            const m = CK.MOEDA_DA_TRILHA[t];
            const custo = CK.custoMelhoria(G, eu, t);
            const pode = (c: number, gui: boolean) => acao && minhasCidades.length > 0 && j.nivel[t] < 5 && (j.res[m] ?? 0) >= c && (!CK.ganhaMetropole(G, eu, t, j.nivel[t] + 1) || CK.cidadesLivres(G, eu).length > 0) && (!gui || j.prog.includes('guindaste'));
            return (
              <li key={t}>
                <strong>{CK.NOME_TRILHA[t]} {j.nivel[t]}/5</strong>
                <small>{{ ciencia: '3: aqueduto (sem produção, leve 1 recurso)', comercio: '3: mercadorias a 2:1', politica: '3: cavaleiros de força 3' }[t]}{G.metro[t] ? ` · metrópole: ${nome(G.metro[t]!.p)}` : ''}</small>
                <div className="ct-botoes">
                  <button type="button" className="ft-btn" disabled={!pode(custo, false)} onClick={() => melhorar(t, false)}>Melhorar {custo}<Icone r={m} s={16} /></button>
                  {j.prog.includes('guindaste') && <button type="button" className="ft-btn ft-btn--sec" disabled={!pode(CK.custoMelhoria(G, eu, t, true), true)} onClick={() => melhorar(t, true)}>Com Guindaste</button>}
                </div>
              </li>
            );
          })}
        </ul>
        {j.prog.length > 0 && (
          <ul className="ct-cartas" aria-label="Cartas de progresso">
            {j.prog.map((c, i) => {
              const info = CK.PROGRESSO[c];
              const usavel = eu === vez && !G.gratis && G.fase === (c === 'alquimia' ? 'rolar' : 'acao');
              return (
                <li key={i} data-trilha={info.t}>
                  <strong>{info.nome}</strong><small>{info.texto}</small>
                  {usavel && ['irrigacao', 'mineracao', 'estradas', 'incentivo', 'sabotagem', 'casamento'].includes(c) && <button type="button" className="ft-btn" onClick={() => jogar(c)}>Jogar</button>}
                  {usavel && ['engenharia', 'medicina', 'mascate', 'diplomacia', 'intriga', 'tributo', 'invencao', 'ferraria'].includes(c) && <button type="button" className="ft-btn" onClick={() => usarNoMapa(c)}>Jogar</button>}
                  {usavel && c === 'alquimia' && <Alquimia jogar={(d) => jogar(c, { d })} />}
                  {usavel && ['atravessador', 'cartel', 'frota', 'alfandega'].includes(c) && (
                    <div className="ct-botoes">
                      {(c === 'cartel' ? CK.MERCADORIAS : c === 'frota' ? CK.chavesDe(G) : RECURSOS).map((r) => <button key={r} type="button" className="ct-mini" disabled={c === 'alfandega' && !j.res[r]} aria-label={`${info.nome}: ${RECURSO_INFO[r].nome}`} onClick={() => jogar(c, { r })}><Icone r={r} /></button>)}
                    </div>
                  )}
                  {usavel && ['guilda', 'espionagem', 'traicao'].includes(c) && (
                    <div className="ct-botoes">
                      {rivais
                        .filter((p) => (c === 'guilda' ? R.pontos(G, p, false) > R.pontos(G, eu, false) : c === 'espionagem' ? (G.jog[p].nProg ?? G.jog[p].prog.length) > 0 : Object.values(G.cav).some((k) => k.p === p)))
                        .map((p) => <button key={p} type="button" className="ft-btn ft-btn--sec" onClick={() => jogar(c, { alvo: p })}>{nome(p)}</button>)}
                    </div>
                  )}
                  {j.prog.length > 4 && (eu === vez || G.pend.some((x) => x.p === eu && x.tipo === 'excesso')) && <button type="button" className="ft-btn ft-btn--verm" onClick={() => moves.descartarProgresso(c)}>Descartar</button>}
                </li>
              );
            })}
          </ul>
        )}
        {j.prog.length > 4 && <p className="ct-mudo">Máximo de 4 cartas: jogue ou descarte antes de passar.</p>}
      </section>
    </>
  );
  return { mira: obrigatoria ?? mira, painel, cancelar: () => setMira(null) };
}

function Alquimia({ jogar }: { jogar: (d: [number, number]) => void }) {
  const [d, setD] = useState<[number, number]>([3, 4]);
  return (
    <div className="ct-botoes">
      {([0, 1] as const).map((i) => (
        <select key={i} aria-label={`${i + 1}º dado`} value={d[i]} onChange={(e) => setD(i ? [d[0], Number(e.target.value)] : [Number(e.target.value), d[1]])}>
          {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      ))}
      <button type="button" className="ft-btn" onClick={() => jogar(d)}>Jogar</button>
    </div>
  );
}

function Pendencia({ G, eu, item, moves, nome }: { G: Estado; eu: string; item: CK.Pendencia; moves: Moves; nome: (p: string) => string }) {
  const [cartas, setCartas] = useState<Mao>({});
  const j = G.jog[eu];
  let corpo = null;
  if (item.tipo === 'sorteado') corpo = <><p>Vocês empataram na defesa: escolha de que pilha comprar.</p><div className="ct-botoes">{CK.TRILHAS.map((t) => <button key={t} type="button" className="ft-btn" disabled={!G.decks[t].length} onClick={() => moves.escolher({ t })}>{CK.NOME_TRILHA[t]}</button>)}</div></>;
  if (item.tipo === 'alfandega') corpo = <><p>Porto Franco: {nome(item.para)} oferece {RECURSO_INFO[item.r].nome}. Qual mercadoria você dá?</p><div className="ct-botoes">{CK.MERCADORIAS.filter((m) => j.res[m]).map((m) => <button key={m} type="button" className="ct-mini" aria-label={RECURSO_INFO[m].nome} onClick={() => moves.escolher({ m })}><Icone r={m} /></button>)}</div></>;
  if (item.tipo === 'dar' || item.tipo === 'guilda') {
    const de = item.tipo === 'dar' ? j.res : G.jog[item.alvo].res;
    const total = item.tipo === 'dar' ? item.n : Math.min(2, qtd(de));
    corpo = <><Seletor rotulo={item.tipo === 'dar' ? `Entregue ${total} carta(s) a ${nome(item.para)}` : `Leve ${total} carta(s) de ${nome(item.alvo)}`} chaves={CK.chavesDe(G)} valor={cartas} mudar={setCartas} max={de} total={total} /><button type="button" className="ft-btn" disabled={qtd(cartas) !== total} onClick={() => { moves.escolher({ cartas: limpar(cartas) }); setCartas({}); }}>Confirmar</button></>;
  }
  if (item.tipo === 'espiar') corpo = <><p>Leve 1 carta de {nome(item.alvo)}:</p><div className="ct-botoes">{G.jog[item.alvo].prog.map((c, i) => <button key={i} type="button" className="ft-btn" onClick={() => moves.escolher({ carta: c })}>{CK.PROGRESSO[c].nome}</button>)}</div></>;
  return <section className="ct-caixa">{corpo}</section>;
}
