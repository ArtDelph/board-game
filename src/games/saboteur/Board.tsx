import { useMemo, useState, type CSSProperties } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { FERRAMENTAS, TIPOS, LIMX, LIMY, RODADAS, bordas, chave, podeColocar, type Ferramenta, type SaboteurState } from '../../../games/saboteur/game';
import { camImg, imgAcao, imgInicio, imgMeta, imgOuro, IconeFerr, papelS2, papelMinerador, papelSaboteiro, versoCaminho, versoPapel } from '../../../assets/saboteur';
import { ACAO_TXT, CAMINHO_TXT, CRISTAL_TXT, PAPEL_TXT, type Texto } from './textos';
import './saboteur.css';

const FERR: Record<Ferramenta, { nome: string }> = {
  pica: { nome: 'Picareta' },
  lanterna: { nome: 'Lanterna' },
  carrinho: { nome: 'Carrinho' },
};
const ARTIGO: Record<Ferramenta, string> = { pica: 'a', lanterna: 'a', carrinho: 'o' };
const mola = { type: 'spring', bounce: 0, duration: 0.4 } as const;

/** Carta de caminho (scan); girada = 180 graus. */
function Caminho({ tipo, girada }: { tipo: string; girada: boolean }) {
  return <img src={camImg[tipo]} alt="" draggable={false} className="sb-caminho" data-girada={girada || undefined} />;
}

/** Carta de destino: vira quando o conteudo aparece para mim (tunel chegou ou li o Mapa). */
function Destino({ ouro }: { ouro: boolean | null }) {
  return (
    <motion.span className="sb-destino" initial={false} animate={{ rotateY: ouro === null ? 0 : 180 }} transition={{ type: 'spring', bounce: 0, duration: 0.6, delay: ouro === null ? 0 : 0.2 }}>
      <img src={versoCaminho} alt="" draggable={false} className="sb-caminho" />
      <span className="sb-destino__frente">{ouro !== null && <img src={ouro ? imgMeta.ouro : imgMeta.carvao} alt="" draggable={false} className="sb-caminho" />}</span>
    </motion.span>
  );
}

const PAPEIS: Record<string, { nome: string; img: string }> = {
  o: { nome: 'Minerador', img: papelMinerador },
  s: { nome: 'Saboteiro', img: papelSaboteiro },
  az: { nome: 'Minerador azul', img: papelS2.az },
  vd: { nome: 'Minerador verde', img: papelS2.vd },
  chefe: { nome: 'Chefe', img: papelS2.chefe },
  aprov: { nome: 'Especulador', img: papelS2.aprov },
  geo: { nome: 'Geólogo', img: papelS2.geo },
  x: { nome: '', img: versoPapel },
};
/** Cartas jogadas sobre um jogador: quem pode ser alvo. */
const ALVO: Record<string, (p: string, eu: string, G: SaboteurState) => boolean> = {
  preso: (p, eu, G) => p !== eu && !G.preso[p],
  livre: (p, _e, G) => !!G.preso[p],
  maosfora: (p, _e, G) => !!G.roubo[p],
  trocar: (p, eu) => p !== eu,
  inspecao: (p, eu) => p !== eu,
  chapeus: (_p, _e, G) => G.sobra.length > 0,
};

function rotuloCarta(k: string): Texto {
  if (k.startsWith('p:')) {
    const c = TIPOS[k.slice(2)];
    const base = CAMINHO_TXT[c.esc ? 'escada' : c.porta ?? (c.g.length === 1 && c.g[0].length > 1 ? 'aberto' : c.g.every((g) => g.length === 1) ? 'beco' : 'separado')];
    return c.cr ? { t: `${base.t} com cristal`, dica: `${base.dica} ${CRISTAL_TXT.dica}` } : base;
  }
  if (k.startsWith('q:')) { const f = FERR[k.slice(2) as Ferramenta].nome.toLowerCase(); return { t: `Quebrar ${f}`, dica: `Quebra ${ARTIGO[k.slice(2) as Ferramenta]} ${f} de outro jogador. Até consertar, ele não coloca caminhos.` }; }
  if (k.startsWith('c:') || k.startsWith('c2:')) {
    const fs = k.slice(k.indexOf(':') + 1).split('+') as Ferramenta[];
    const nomes = fs.map((f) => FERR[f].nome.toLowerCase()).join(' ou ');
    return { t: `Consertar ${nomes}`, dica: `Conserta ${fs.map((f) => `${ARTIGO[f]} ${FERR[f].nome.toLowerCase()}`).join(' ou ')}, sua ou de outro jogador.${fs.length > 1 ? ' Só uma das duas.' : ''}` };
  }
  return ACAO_TXT[k];
}

export function SaboteurBoard({ G, ctx, moves, playerID, matchData }: BoardProps<SaboteurState>) {
  const nome = (id: string) => matchData?.find((m) => String(m.id) === id)?.name ?? `Jogador ${Number(id) + 1}`;
  const eu = playerID ?? undefined;
  const minhaVez = !!eu && ctx.currentPlayer === eu && G.etapa === 'jogo';
  const [sel, setSel] = useState<number | null>(null);
  const [girada, setGirada] = useState(false);
  const [perto, setPerto] = useState(false);
  // Ultimo tunel colocado: so para marcar no mapa.
  const [marca, setMarca] = useState<{ tab: SaboteurState['tab']; nova: string | null }>({ tab: G.tab, nova: null });
  if (marca.tab !== G.tab) {
    const novas = Object.keys(G.tab).filter((c) => !marca.tab[c]);
    setMarca({ tab: G.tab, nova: novas.length === 1 ? novas[0] : marca.nova && G.tab[marca.nova] ? marca.nova : null });
  }
  const [multi, setMulti] = useState<number[] | null>(null);
  const mao = eu ? G.mao[eu] : [];
  const k = minhaVez && sel !== null ? mao[sel] ?? null : null;
  const quebrado = !!eu && FERRAMENTAS.some((f) => G.quebradas[eu][f]);
  const fim = ctx.gameover as { vencedores?: string[] } | undefined;

  const limpar = () => { setSel(null); setMulti(null); };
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
            <Destino ouro={m.ouro} />
          </button>,
        );
      } else if (c) {
        const alvoDesaba = k === 'desaba' && !(x === 0 && y === 0);
        celulas.push(
          <motion.button key={`c${x},${y}`} type="button" className="sb-cel" style={gridPos} data-nova={marca.nova === chave(x, y) || undefined}
            initial={{ opacity: 0, scale: 1.4, y: -16 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.7, y: 18, rotate: 14, transition: { duration: 0.35, ease: 'easeIn' } }} transition={mola} data-inicio={(x === 0 && y === 0) || undefined} data-alvo={alvoDesaba || undefined}
            disabled={!alvoDesaba} onClick={() => agir(() => moves.desabar(sel, x, y))} aria-label={alvoDesaba ? 'Remover este caminho' : 'Caminho'}>
            {x === 0 && y === 0 ? <img src={imgInicio} alt="" draggable={false} className="sb-caminho" /> : <Caminho tipo={c.tipo} girada={c.girada} />}
          </motion.button>,
        );
      } else if (ok) {
        celulas.push(
          <button key={`l${x},${y}`} type="button" className="sb-cel sb-cel--livre" style={gridPos} data-alvo="" onClick={() => agir(() => moves.jogarCaminho(sel, x, y, girada))} aria-label="Colocar aqui">
            <Caminho tipo={caminho!} girada={girada} />
          </button>,
        );
      } else celulas.push(<span key={`v${x},${y}`} className="sb-cel sb-cel--vazia" style={gridPos} />);
    }
  }

  const ferrQuebradas = (p: string) => FERRAMENTAS.map((f) => {
    const q = G.quebradas[p][f];
    const quebra = !!k && k === `q:${f}` && p !== eu && !q;
    const conserta = !!k && q && (k === `c:${f}` || (k.startsWith('c2:') && k.slice(3).split('+').includes(f)));
    return (
      <button key={f} type="button" className="sb-ferr" data-quebrada={q || undefined} data-alvo={quebra || conserta || undefined} disabled={!(quebra || conserta)}
        title={`${FERR[f].nome}${q ? ' quebrada' : ''}`} aria-label={`${FERR[f].nome}${q ? ' quebrada' : ''}`}
        onClick={() => agir(() => (quebra ? moves.quebrar(sel, p) : moves.consertar(sel, p, f)))}>
        <IconeFerr f={f} className="sb-ferr__ico" /><AnimatePresence initial={false}>{q && <motion.i aria-hidden="true" initial={{ opacity: 0, scale: 1.7 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.6 }} transition={mola}>✕</motion.i>}</AnimatePresence>
      </button>
    );
  });
  const alvoOk: ((p: string) => boolean) | null = eu && k && ALVO[k] ? (p: string) => ALVO[k](p, eu, G) : null;
  const seat = (p: string, ehEu = false) => (
    <div key={p} data-assento={p} className="sb-assento" data-vez={(ctx.currentPlayer === p && G.etapa === 'jogo') || undefined} data-eu={ehEu || undefined} data-preso={G.preso[p] || undefined}>
      <div className="sb-assento__cab"><strong>{nome(p)}</strong><em>{G.ouro[p]} pepitas</em></div>
      <div className="sb-ferrs">{ferrQuebradas(p)}</div>
      {(G.preso[p] || G.roubo[p] || (eu && G.visto[eu]?.[p])) && (
        <div className="sb-selos">
          {G.preso[p] && <span className="sb-selo sb-selo--preso">Preso</span>}
          {G.roubo[p] && <span className="sb-selo">Roubo</span>}
          {eu && G.visto[eu]?.[p] && <span className="sb-selo sb-selo--visto">{PAPEIS[G.visto[eu][p]].nome}</span>}
        </div>
      )}
      {alvoOk && alvoOk(p) && <button type="button" className="sb-btn sb-btn--alvo" onClick={() => agir(() => (moves as Record<string, (...a: unknown[]) => void>)[k === 'livre' ? 'livre' : k === 'maosfora' ? 'maosFora' : k === 'trocar' ? 'trocarMao' : k!](sel, p))}>Escolher</button>}
      {ehEu ? <small>você</small> : <div className="sb-pilhinha" aria-label={`${G.mao[p].length} cartas`}>{G.mao[p].map((_, i) => <img key={i} src={versoCaminho} alt="" />)}</div>}
    </div>
  );

  const explica = !multi && sel !== null && mao[sel] ? rotuloCarta(mao[sel]) : null;
  const papelTxt = eu ? PAPEIS[G.papel[eu]].nome : '';
  const status = G.etapa === 'fimRodada' ? 'Fim da rodada'
    : G.etapa === 'roubo' ? `${nome(G.fila[0])} vai roubar uma pepita…`
    : minhaVez && multi ? 'Escolha de 1 a 3 cartas para descartar'
    : minhaVez && caminho && !quebrado ? (validas.size ? 'Toque numa casa marcada do mapa, ou gire a carta' : 'Não encaixa assim: gire a carta, troque ou descarte')
    : minhaVez && k && !caminho ? `${rotuloCarta(k).t}: ${k === 'roubo' ? 'toque em Jogar Roubo' : k === 'desaba' ? 'escolha um caminho no mapa' : k === 'mapa' ? 'escolha um destino no mapa' : 'escolha o alvo'}`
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
      case 'preso': return `${a} prendeu ${nome(l.alvo!)}`;
      case 'livre': return `${a} soltou ${nome(l.alvo!)}`;
      case 'roubo': return `${a} jogou um Roubo`;
      case 'maosfora': return `${a} tirou o Roubo de ${nome(l.alvo!)}`;
      case 'trocar': return `${a} trocou de mão com ${nome(l.alvo!)}`;
      case 'inspecao': return `${a} inspecionou ${nome(l.alvo!)}`;
      case 'chapeus': return `${a} trocou o chapéu de ${nome(l.alvo!)}`;
      case 'remove2': return `${a} descartou 2 cartas para se livrar de um efeito`;
      case 'roubou': return `${a} roubou 1 pepita de ${nome(l.alvo!)}`;
      case 'carvao': return `${a} abriu uma carta de carvão`;
      default: return `${a} descartou uma carta`;
    }
  };
  const r = G.resultado;

  return (
    <MotionConfig reducedMotion="user">
      <div className="sb-mesa" data-jogadores={ctx.playOrder.length} data-perto={perto || undefined} style={{ '--cols': caixa.x1 - caixa.x0 + 1, '--lins': caixa.y1 - caixa.y0 + 1 } as CSSProperties}>
        <header className="sb-topo">
          <h2>Saboteur</h2>
          <p className="sb-status" role="status" aria-live="polite" data-minha={minhaVez || undefined}>{status}</p>
          <small className="sb-info">Rodada {G.rodada}/{RODADAS}{G.exp && ` · cristais: ${Object.values(G.tab).filter((c) => TIPOS[c.tipo].cr).length}`} · <img src={versoCaminho} alt="" className="sb-baralho" /> {G.baralho.length}</small>
        </header>

        <section className="sb-adv" aria-label="Jogadores">{ctx.playOrder.filter((p) => p !== eu).map((p) => seat(p))}</section>

        <section className="sb-centro" aria-label="Mapa da mina">
          <div className="sb-rolo"><div className="sb-grade"><AnimatePresence initial={false}>{celulas}</AnimatePresence></div></div>
          <button type="button" className="sb-btn sb-btn--sec sb-perto" aria-pressed={perto} onClick={() => setPerto(!perto)}>{perto ? 'Ver o mapa inteiro' : 'Aproximar o mapa'}</button>
        </section>

        {eu && (
          <section className="sb-eu" aria-label="Você">
            {seat(eu, true)}
            <div className="sb-mao-box">
              <span className="sb-papel" data-papel={G.papel[eu]} title={PAPEL_TXT[G.papel[eu]]?.dica}><img src={PAPEIS[G.papel[eu]].img} alt="" />{papelTxt}</span>
              <div className="sb-mao" aria-label="Sua mão">
                {mao.map((c, i) => {
                  const ehCam = c.startsWith('p:');
                  const info = rotuloCarta(c);
                  return (
                    <motion.button key={`${c}-${i}`} layout type="button" className="sb-carta" data-sel={sel === i || multi?.includes(i) || undefined}
                      aria-label={info.t} aria-pressed={sel === i || !!multi?.includes(i)} title={`${info.t}: ${info.dica}`} onClick={() => (multi ? setMulti(multi.includes(i) ? multi.filter((x) => x !== i) : multi.length < 3 ? [...multi, i] : multi) : setSel(sel === i ? null : i))} whileHover={minhaVez ? { y: -6 } : undefined}>
                      {ehCam ? <Caminho tipo={c.slice(2)} girada={sel === i && girada} /> : <img src={imgAcao[c]} alt="" draggable={false} />}
                    </motion.button>
                  );
                })}
              </div>
              <p className="sb-explica" aria-live="polite">{explica ? <><strong>{explica.t}.</strong> {explica.dica}</> : multi ? null : 'Toque numa carta para ver o que ela faz.'}</p>
              {minhaVez && (
                <div className="sb-acoes">
                  {caminho && <button type="button" className="sb-btn sb-btn--sec" onClick={() => setGirada(!girada)}>Girar</button>}
                  {k === 'roubo' && <button type="button" className="sb-btn" onClick={() => agir(() => moves.roubo(sel))}>Jogar Roubo</button>}
                  {sel !== null && !multi && <button type="button" className="sb-btn sb-btn--sec" onClick={() => agir(() => moves.descartar(sel))}>Descartar</button>}
                  {G.exp && !multi && sel === null && <button type="button" className="sb-btn sb-btn--sec" onClick={() => setMulti([])}>Descartar várias</button>}
                  {multi && multi.length > 0 && <button type="button" className="sb-btn" onClick={() => agir(() => moves.descartarVarias(multi))}>Descartar {multi.length}</button>}
                  {multi && multi.length === 2 && eu && G.preso[eu] && <button type="button" className="sb-btn sb-btn--sec" onClick={() => agir(() => moves.removerComDois(multi[0], multi[1], 'preso'))}>2 cartas: sair da prisão</button>}
                  {multi && multi.length === 2 && eu && G.roubo[eu] && <button type="button" className="sb-btn sb-btn--sec" onClick={() => agir(() => moves.removerComDois(multi[0], multi[1], 'roubo'))}>2 cartas: tirar meu Roubo</button>}
                  {multi && multi.length === 2 && eu && FERRAMENTAS.filter((f) => G.quebradas[eu][f]).map((f) => <button key={f} type="button" className="sb-btn sb-btn--sec" onClick={() => agir(() => moves.removerComDois(multi[0], multi[1], `ferr:${f}`))}>2 cartas: consertar {FERR[f].nome.toLowerCase()}</button>)}
                  {(sel !== null || multi) && <button type="button" className="sb-btn sb-btn--sec" onClick={limpar}>Cancelar</button>}
                </div>
              )}
            </div>
          </section>
        )}

        <section className="sb-hist" aria-label="Histórico">{G.log.slice(-4).map((l) => <span key={l.n}>{rot(l)}</span>)}</section>

        {r && G.etapa !== 'jogo' && (
          <div className="sb-fim" role="alertdialog" aria-modal="true">
            <div className="sb-fim__cartao">
              <h2>{fim ? `${nome(fim.vencedores![0])} venceu!` : { o: 'Os mineradores acharam o ouro!', s: 'Os saboteiros venceram a rodada!', az: 'A equipe azul chegou ao ouro!', vd: 'A equipe verde chegou ao ouro!', ambas: 'Ouro alcançado: as duas equipes vencem!', chefe: 'Caminho bloqueado por portas das duas cores: só o Chefe vence!' }[r.venceu]}</h2>
              {r.cartas.length > 0 && <div className="sb-ouros">{r.cartas.map((n, i) => <img key={i} src={imgOuro[n]} alt={`${n} pepita${n > 1 ? 's' : ''}`} className="sb-ouro-img" />)}</div>}
              <ul>
                {ctx.playOrder.map((p) => (
                  <li key={p} data-papel={G.papel[p]}><span className="sb-fim__nome"><img src={PAPEIS[G.papel[p]].img} alt="" />{nome(p)} — {PAPEIS[G.papel[p]].nome.toLowerCase()}{G.preso[p] ? ' (preso)' : ''}</span><strong>{r.ganhos[p] ? `+${r.ganhos[p]} ` : ''}({G.ouro[p]} pepitas)</strong></li>
                ))}
              </ul>
              {G.etapa === 'roubo' ? (G.fila[0] === eu ? (
                <div className="sb-acoes">
                  {ctx.playOrder.filter((p) => p !== eu && (G.ouro[p] ?? 0) > 0).map((p) => <button key={p} type="button" className="sb-btn" onClick={() => moves.roubar(p)}>Roubar de {nome(p)}</button>)}
                  <button type="button" className="sb-btn sb-btn--sec" onClick={() => moves.roubar(null)}>Desistir</button>
                </div>
              ) : <p>Aguardando {nome(G.fila[0])} roubar…</p>)
                : fim ? <a className="sb-btn" href={location.pathname}>Voltar ao início</a>
                : eu === ctx.currentPlayer ? <button type="button" className="sb-btn" onClick={() => moves.proxima()}>Próxima rodada</button>
                : <p>Aguardando {nome(ctx.currentPlayer)}…</p>}
            </div>
          </div>
        )}
      </div>
    </MotionConfig>
  );
}
