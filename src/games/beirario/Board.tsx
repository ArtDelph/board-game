import { useEffect, useRef, useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { chave, encaixa, fronteira, ocupada, regiao, xy, type BeiraRioState } from '../../../games/beirario/game';
import { girados } from '../../../games/beirario/pecas';
import { Assentos, Mesa, Placar, nomeDe, useSomAoMudar } from '../festa/Mesa';
import { Peca, rotulo } from './Peca';
import './beirario.css';

const ZOOM = [44, 64, 88, 120];
const TIPO = { r: 'rio', e: 'estrada', v: 'vila' };

export function BeiraRioBoard({ G, ctx, moves, playerID: eu, matchData }: BoardProps<BeiraRioState>) {
  const nome = nomeDe(matchData);
  const [casa, setCasa] = useState<string | null>(null);
  const [giro, setGiro] = useState(0);
  const [seg, setSeg] = useState<number | null>(null);
  const [zoom, setZoom] = useState(1);
  const rolagem = useRef<HTMLDivElement>(null);
  const fim = !!ctx.gameover;
  const faltam = !!matchData?.some((m) => !m.name);
  const minha = !fim && !faltam && eu === ctx.currentPlayer;
  const t = G.atual;
  useSomAoMudar(G.ultima, 'virar');

  const giros = (k: string) => (t === null ? [] : [0, 1, 2, 3].filter((r) => encaixa(G.tab, k, t, r)));
  const vagas = minha ? fronteira(G.tab).filter((k) => giros(k).length) : [];
  const escolhida = casa && vagas.includes(casa) ? casa : null;
  const r = escolhida && !giros(escolhida).includes(giro) ? giros(escolhida)[0] : giro;
  const previa = escolhida && t !== null ? { ...G.tab, [escolhida]: { t, r } } : null;
  const livres = previa && eu != null && G.reserva[eu] > 0
    ? girados(t!, r).map((s, i) => ({ s, i })).filter(({ i }) => !ocupada(G.marcas, regiao(previa, escolhida!, i)))
    : [];
  const marca = livres.some(({ i }) => i === seg) ? seg : null;

  // Girar troca os lados de cada trecho, mas o índice (e o chapéu escolhido) continua o mesmo.
  const girar = () => {
    if (!escolhida) return setGiro((giro + 1) % 4);
    const g = giros(escolhida);
    setGiro(g[(g.indexOf(r) + 1) % g.length]);
  };
  const tocar = (k: string) => {
    if (k === escolhida) return girar();
    setCasa(k);
    setSeg(null);
  };
  const confirmar = () => {
    moves.jogar(...xy(escolhida!), r, marca);
    setCasa(null);
    setSeg(null);
  };

  const coords = [...Object.keys(G.tab), ...fronteira(G.tab)].map(xy);
  const xs = coords.map((c) => c[0]), ys = coords.map((c) => c[1]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys);
  const colunas = Math.max(...xs) - x0 + 1, linhas = Math.max(...ys) - y0 + 1;

  // Traz a última peça para dentro da caixa, sem rolar a página.
  useEffect(() => {
    const el = rolagem.current;
    if (!el) return;
    const [x, y] = xy(G.ultima);
    el.scrollTo({ left: (x - x0 + 0.5) * ZOOM[zoom] - el.clientWidth / 2, top: (y - y0 + 0.5) * ZOOM[zoom] - el.clientHeight / 2 });
  }, [G.ultima, zoom]); // eslint-disable-line react-hooks/exhaustive-deps

  const status = fim
    ? ctx.gameover.draw ? 'Empate!' : `Vitória de ${(ctx.gameover.vencedores as string[]).map(nome).join(' e ')}`
    : faltam ? 'Esperando os outros jogadores' : minha ? (escolhida ? 'Gire, escolha o chapéu e confirme' : 'Sua vez: toque numa casa tracejada') : `Vez de ${nome(ctx.currentPlayer)}`;
  const aviso = G.ganhos.map((g) => `${g.quem.map(nome).join(' e ')}: +${g.pts} (${TIPO[g.t]})`).join(' · ');

  return (
    <Mesa titulo="Carcassonne" status={status} extra={`Peças no monte: ${G.monte.length}`}>
      <Assentos ids={ctx.playOrder} nome={nome} eu={eu} vez={fim ? null : ctx.currentPlayer} pontos={G.pontos} marca={(p) => `${Number(p) + 1} · ${G.reserva[p]} chapéus`} />
      {aviso && <p role="status">{aviso}</p>}
      {fim && <Placar pontos={G.pontos} nome={nome} />}
      <div className="br-zoom" role="group" aria-label="Zoom do mapa">
        <button type="button" className="ft-btn ft-btn--sec" aria-label="Diminuir" disabled={zoom === 0} onClick={() => setZoom(zoom - 1)}>−</button>
        <button type="button" className="ft-btn ft-btn--sec" aria-label="Ampliar" disabled={zoom === ZOOM.length - 1} onClick={() => setZoom(zoom + 1)}>+</button>
      </div>
      <div className="br-rolagem" ref={rolagem}>
        <div className="br-mapa" style={{ gridTemplateColumns: `repeat(${colunas}, ${ZOOM[zoom]}px)`, gridAutoRows: ZOOM[zoom] }}>
          {Array.from({ length: colunas * linhas }, (_, i) => {
            const x = x0 + (i % colunas), y = y0 + Math.floor(i / colunas), k = chave(x, y);
            const posta = G.tab[k];
            if (posta) return <div key={k} className="br-casa" data-ultima={G.ultima === k || undefined} role="img" aria-label={`Peça em ${x}, ${y}: ${girados(posta.t, posta.r).map(rotulo).join('; ')}`}><Peca t={posta.t} r={posta.r} chapeus={G.marcas.filter((m) => m.casa === k)} /></div>;
            if (!vagas.includes(k)) return <div key={k} />;
            return (
              <button key={k} type="button" className="br-casa br-vaga" aria-pressed={escolhida === k} aria-label={`Colocar em ${x}, ${y}`} onClick={() => tocar(k)}>
                {escolhida === k && <Peca t={t!} r={r} chapeus={marca === null ? [] : [{ seg: marca, p: eu! }]} />}
              </button>
            );
          })}
        </div>
      </div>
      {!fim && t !== null && (
        <section className="br-barra" aria-label="Peça da vez">
          <div className="br-previa"><Peca t={t} r={r} numeros={!!escolhida} /></div>
          {minha && (
            <div className="br-acoes">
              <button type="button" className="ft-btn ft-btn--sec" onClick={girar}>Girar ↻</button>
              {escolhida && (
                <>
                  <button type="button" className="ft-btn ft-btn--sec" aria-pressed={marca === null} onClick={() => setSeg(null)}>Sem chapéu</button>
                  {livres.map(({ s, i }) => <button key={i} type="button" className="ft-btn ft-btn--sec" aria-pressed={marca === i} onClick={() => setSeg(i)}>{i + 1}. Chapéu: {rotulo(s)}</button>)}
                  <button type="button" className="ft-btn" onClick={confirmar}>Confirmar</button>
                </>
              )}
            </div>
          )}
        </section>
      )}
    </Mesa>
  );
}
