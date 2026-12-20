import { useMemo, useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { motion, MotionConfig } from 'motion/react';
import { FERRAMENTAS, LIMX, LIMY, RODADAS, bordas, chave, podeColocar, type Ferramenta, type SaboteurState } from '../../../games/saboteur/game';
import { camImg, imgAcao, imgInicio, imgMeta, imgOuro, IconeFerr, papelMinerador, papelSaboteiro, versoCaminho, versoPapel } from '../../../assets/saboteur';
import './saboteur.css';

const FERR: Record<Ferramenta, { ico: string; nome: string }> = {
  pica: { ico: '⛏', nome: 'Picareta' },
  lanterna: { ico: '🔦', nome: 'Lanterna' },
  carrinho: { ico: '🛒', nome: 'Carrinho' },
};

/** Carta de caminho (scan); girada = 180 graus. */
function Caminho({ tipo, girada }: { tipo: string; girada: boolean }) {
  return <img src={camImg[tipo]} alt="" draggable={false} className="sb-caminho" data-girada={girada || undefined} />;
}

function rotuloCarta(k: string): { ico: string; t: string; dica: string } {
  if (k.startsWith('q:')) { const f = FERR[k.slice(2) as Ferramenta]; return { ico: f.ico, t: 'Quebrar', dica: `Quebra a ${f.nome.toLowerCase()} de um jogador` }; }
  if (k.startsWith('c2:')) { const [a, b] = k.slice(3).split('+') as Ferramenta[]; return { ico: FERR[a].ico + FERR[b].ico, t: 'Consertar', dica: `Conserta ${FERR[a].nome.toLowerCase()} ou ${FERR[b].nome.toLowerCase()}` }; }
  if (k.startsWith('c:')) { const f = FERR[k.slice(2) as Ferramenta]; return { ico: f.ico, t: 'Consertar', dica: `Conserta a ${f.nome.toLowerCase()} de um jogador` }; }
  if (k === 'desaba') return { ico: '🪨', t: 'Desabamento', dica: 'Remove uma carta de caminho do mapa' };
  return { ico: '🗺', t: 'Mapa', dica: 'Espie uma carta de destino' };
}

export function SaboteurBoard({ G, ctx, moves, playerID, matchData }: BoardProps<SaboteurState>) {
  const nome = (id: string) => matchData?.find((m) => String(m.id) === id)?.name ?? `Jogador ${Number(id) + 1}`;
  const eu = playerID ?? undefined;
  const minhaVez = !!eu && ctx.currentPlayer === eu && G.etapa === 'jogo';
  const [sel, setSel] = useState<number | null>(null);
  const [girada, setGirada] = useState(false);
  const mao = eu ? G.mao[eu] : [];
  const k = minhaVez && sel !== null ? mao[sel] ?? null : null;
  const quebrado = !!eu && FERRAMENTAS.some((f) => G.quebradas[eu][f]);
  const fim = ctx.gameover as { vencedores?: string[] } | undefined;

  const limpar = () => setSel(null);
  const agir = (fn: () => void) => { fn(); limpar(); };

  const caminho = k?.startsWith('p:') ? k.slice(2) : null;
  const caixa = useMemo(() => {
    const xs = [...Object.keys(G.tab).map((c) => +c.split(',')[0]), ...G.metas.map((m) => m.x)];
    const ys = [...Object.keys(G.tab).map((c) => +c.split(',')[1]), ...G.metas.map((m) => m.y)];
    return { x0: Math.max(Math.min(...xs) - 1, -LIMX), x1: Math.min(Math.max(...xs) + 1, LIMX), y0: Math.max(Math.min(...ys) - 1, -LIMY), y1: Math.min(Math.max(...ys) + 1, LIMY) };
  }, [G.tab, G.metas]);
  const validas = useMemo(() => {
    const s = new Set<string>();
    if (!caminho || quebrado) return s;
    for (let y = caixa.y0; y <= caixa.y1; y++) for (let x = caixa.x0; x <= caixa.x1; x++) if (podeColocar(G.tab, x, y, caminho, girada)) s.add(chave(x, y));
    return s;
  }, [caminho, girada, G.tab, caixa, quebrado]);

  const celulas = [];
  for (let y = caixa.y0; y <= caixa.y1; y++) {
    for (let x = caixa.x0; x <= caixa.x1; x++) {
      const c = G.tab[chave(x, y)];
      const mi = G.metas.findIndex((m) => m.x === x && m.y === y);
      const ok = validas.has(chave(x, y));
      const gridPos = { gridColumn: x - caixa.x0 + 1, gridRow: y - caixa.y0 + 1 };
      if (mi >= 0) {
        const m = G.metas[mi];
        const alvoMapa = k === 'mapa' && m.ouro === null;
        celulas.push(
          <button key={`${x},${y}`} type="button" className="sb-cel sb-meta" style={gridPos} data-ouro={m.ouro === true || undefined} data-alvo={alvoMapa || undefined}
            disabled={!alvoMapa} onClick={() => agir(() => moves.mapa(sel, mi))} aria-label={m.ouro === null ? 'Carta de destino oculta' : m.ouro ? 'Ouro' : 'Carvão'}>
            <img src={m.ouro === null ? versoCaminho : m.ouro ? imgMeta.ouro : imgMeta.carvao} alt="" draggable={false} className="sb-caminho" />
          </button>,
        );
      } else if (c) {
        const alvoDesaba = k === 'desaba' && !(x === 0 && y === 0);
        celulas.push(
          <button key={`${x},${y}`} type="button" className="sb-cel" style={gridPos} data-inicio={(x === 0 && y === 0) || undefined} data-alvo={alvoDesaba || undefined}
            disabled={!alvoDesaba} onClick={() => agir(() => moves.desabar(sel, x, y))} aria-label={alvoDesaba ? 'Remover este caminho' : 'Caminho'}>
            (x === 0 && y === 0) ? <img src={imgInicio} alt="" draggable={false} className="sb-caminho" /> : <Caminho tipo={c.tipo} girada={c.girada} />
          </button>,
        );
      } else if (ok) {
        celulas.push(
          <button key={`${x},${y}`} type="button" className="sb-cel sb-cel--livre" style={gridPos} data-alvo onClick={() => agir(() => moves.jogarCaminho(sel, x, y, girada))} aria-label="Colocar aqui">
            <Caminho tipo={caminho!} girada={girada} />
          </button>,
        );
      } else celulas.push(<span key={`${x},${y}`} className="sb-cel sb-cel--vazia" style={gridPos} />);
    }
  }

  const ferrQuebradas = (p: string) => FERRAMENTAS.map((f) => {
    const q = G.quebradas[p][f];
    const quebra = !!k && k === `q:${f}` && p !== eu && !q;
    const conserta = !!k && q && (k === `c:${f}` || (k.startsWith('c2:') && k.slice(3).split('+').includes(f)));
    return (
      <button key={f} type="button" className="sb-ferr" data-quebrada={q || undefined} data-alvo={quebra || conserta || undefined} disabled={!(quebra || conserta)}
        data-dica={`${FERR[f].nome}${q ? ' quebrada' : ''}`} aria-label={`${FERR[f].nome}${q ? ' quebrada' : ''}`}
        onClick={() => agir(() => (quebra ? moves.quebrar(sel, p) : moves.consertar(sel, p, f)))}>
        <IconeFerr f={f} className="sb-ferr__ico" />{q && <i aria-hidden="true">✕</i>}
      </button>
    );
  });
  const seat = (p: string, ehEu = false) => (
    <div key={p} className="sb-assento" data-vez={(ctx.currentPlayer === p && G.etapa === 'jogo') || undefined} data-eu={ehEu || undefined}>
      <div className="sb-assento__cab"><strong>{nome(p)}</strong><em>{G.ouro[p]} pepitas</em></div>
      <div className="sb-ferrs">{ferrQuebradas(p)}</div>
      {ehEu ? <small>você</small> : <div className="sb-pilhinha" aria-label={`${G.mao[p].length} cartas`}>{G.mao[p].map((_, i) => <img key={i} src={versoCaminho} alt="" />)}</div>}
    </div>
  );

  const papelTxt = eu ? (G.papel[eu] === 's' ? 'Saboteiro' : G.papel[eu] === 'o' ? 'Minerador' : '') : '';
  const status = G.etapa === 'fimRodada' ? 'Fim da rodada'
    : minhaVez ? (quebrado ? 'Sua vez: conserte suas ferramentas ou use outra carta' : k ? 'Escolha o destino da carta' : 'Sua vez: jogue ou descarte uma carta')
    : `${nome(ctx.currentPlayer)} está jogando…`;
  const rot = (l: { p: string; t: string; alvo?: string; ferr?: string }) => {
    const a = nome(l.p);
    switch (l.t) {
      case 'caminho': return `${a} colocou um caminho`;
      case 'quebra': return `${a} quebrou ${FERR[l.ferr as Ferramenta].nome.toLowerCase()} de ${nome(l.alvo!)}`;
      case 'conserta': return `${a} consertou ${FERR[l.ferr as Ferramenta].nome.toLowerCase()} de ${nome(l.alvo!)}`;
      case 'desaba': return `${a} provocou um desabamento`;
      case 'mapa': return `${a} espiou um destino`;
      case 'ouro': return `${a} chegou ao ouro!`;
      case 'carvao': return `${a} abriu uma carta de carvão`;
      default: return `${a} descartou uma carta`;
    }
  };
  const r = G.resultado;

  return (
    <MotionConfig reducedMotion="user">
      <div className="sb-mesa" data-jogadores={ctx.playOrder.length}>
        <header className="sb-topo">
          <h2>Saboteur</h2>
          <p className="sb-status" role="status" aria-live="polite" data-minha={minhaVez || undefined}>{status}</p>
          <small className="sb-info">Rodada {G.rodada}/{RODADAS} · <img src={versoCaminho} alt="" className="sb-baralho" /> {G.baralho.length}</small>
        </header>

        <section className="sb-adv" aria-label="Jogadores">{ctx.playOrder.filter((p) => p !== eu).map((p) => seat(p))}</section>

        <section className="sb-centro" aria-label="Mapa da mina">
          <div className="sb-grade" style={{ gridTemplateColumns: `repeat(${caixa.x1 - caixa.x0 + 1}, var(--cel))`, gridTemplateRows: `repeat(${caixa.y1 - caixa.y0 + 1}, var(--celh))` }}>{celulas}</div>
        </section>

        {eu && (
          <section className="sb-eu" aria-label="Você">
            {seat(eu, true)}
            <div className="sb-mao-box">
              <span className="sb-papel" data-papel={G.papel[eu]}>{G.papel[eu] === 'x' ? <img src={versoPapel} alt="" /> : <img src={G.papel[eu] === 's' ? papelSaboteiro : papelMinerador} alt="" />}{papelTxt}</span>
              <div className="sb-mao" aria-label="Sua mão">
                {mao.map((c, i) => {
                  const ehCam = c.startsWith('p:');
                  const info = ehCam ? null : rotuloCarta(c);
                  return (
                    <motion.button key={`${c}-${i}`} layout type="button" className="sb-carta" data-sel={sel === i || undefined} disabled={!minhaVez}
                      data-dica={info?.dica ?? 'Caminho: escolha onde colocar'} onClick={() => setSel(sel === i ? null : i)} whileHover={minhaVez ? { y: -6 } : undefined}>
                      {ehCam ? <Caminho tipo={c.slice(2)} girada={sel === i && girada} /> : <img src={imgAcao[c]} alt={info!.t} draggable={false} />}
                    </motion.button>
                  );
                })}
              </div>
              {minhaVez && (
                <div className="sb-acoes">
                  {caminho && <button type="button" className="sb-btn sb-btn--sec" onClick={() => setGirada(!girada)}>↻ Girar</button>}
                  {sel !== null && <button type="button" className="sb-btn sb-btn--sec" onClick={() => agir(() => moves.descartar(sel))}>🗑 Descartar</button>}
                  {sel !== null && <button type="button" className="sb-btn sb-btn--sec" onClick={limpar}>Cancelar</button>}
                </div>
              )}
            </div>
          </section>
        )}

        <section className="sb-hist" aria-label="Histórico">{G.log.slice(-4).map((l) => <span key={l.n}>{rot(l)}</span>)}</section>

        {r && (
          <div className="sb-fim" role="alertdialog" aria-modal="true">
            <div className="sb-fim__cartao">
              <h2>{fim ? `${nome(fim.vencedores![0])} venceu!` : r.venceu === 'o' ? 'Os mineradores acharam o ouro!' : 'Os saboteiros venceram a rodada!'}</h2>
              {r.venceu === 'o' && <div className="sb-ouros">{r.cartas.map((n, i) => <img key={i} src={imgOuro[n]} alt={`${n} pepita${n > 1 ? 's' : ''}`} className="sb-ouro-img" />)}</div>}
              <ul>
                {ctx.playOrder.map((p) => (
                  <li key={p} data-papel={G.papel[p]}><span className="sb-fim__nome"><img src={G.papel[p] === 's' ? papelSaboteiro : papelMinerador} alt="" />{nome(p)} — {G.papel[p] === 's' ? 'saboteiro' : 'minerador'}</span><strong>{r.ganhos[p] ? `+${r.ganhos[p]} ` : ''}({G.ouro[p]} pepitas)</strong></li>
                ))}
              </ul>
              {fim ? <a className="sb-btn" href={location.pathname}>Voltar ao lobby</a>
                : eu === ctx.currentPlayer ? <button type="button" className="sb-btn" onClick={() => moves.proxima()}>Próxima rodada</button>
                : <p>Aguardando {nome(ctx.currentPlayer)}…</p>}
            </div>
          </div>
        )}
      </div>
    </MotionConfig>
  );
}
