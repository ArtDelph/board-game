import { useState } from 'react';
import { Ampliar } from '../../Ampliar';
import type { BoardProps } from 'boardgame.io/react';
import { CARTA } from '../../../games/unstable-solo/cartas';
import { LINHAS, COLUNAS, pontuar, type SoloState } from '../../../games/unstable-solo/game';
import { SOLO_IMG } from '../../../assets/unstable/solo';
import './solo.css';

const FASE: Record<string, string> = { inicio: 'Início', acao: 'Ação', compra: 'Compra', resolvendo: 'Resolvendo', fimDeJogo: 'Fim' };

/** Carta mágica: imagem oficial; sem imagem, nome em bloco liso. */
function Carta({ id, pequena = false, onClick, marca }: { id: string; pequena?: boolean; onClick?: () => void; marca?: number }) {
  const d = CARTA[id];
  if (!d) return null;
  const img = SOLO_IMG[id];
  const corpo = img ? <img src={img} alt={d.nome} draggable={false} /> : <span className="sl-sem">{d.nome}</span>;
  const miolo = <>{corpo}{marca !== undefined && <b className="sl-marca">{marca}</b>}</>;
  const descricao = <p>{d.efeito}</p>;
  const grande = img ? <img src={img} alt="" /> : undefined;
  // Sem ação, tocar amplia; com ação, a lupa fica embaixo para ver sem escolher.
  if (!onClick) return <Ampliar titulo={d.nome} descricao={descricao} miniatura={<span className="sl-carta" data-p={pequena || undefined}>{miolo}</span>}>{grande}</Ampliar>;
  return (
    <span className="ver-abaixo">
      <button type="button" className="sl-carta" data-p={pequena || undefined} onClick={onClick} title={`${d.nome}: ${d.efeito}`} aria-label={d.nome}>{miolo}</button>
      <Ampliar titulo={d.nome} descricao={descricao}>{grande}</Ampliar>
    </span>
  );
}

export function UnstableSoloBoard({ G, moves, ctx }: BoardProps<SoloState>) {
  const [modo, setModo] = useState<'revelar' | 'destruir'>('revelar');
  const [ordem, setOrdem] = useState<number[]>([]);
  const p = G.fila[0];
  const fim = G.fase === 'fimDeJogo';
  const pontos = pontuar(G);
  const over = ctx.gameover as { pontos: number; nivel: string | null; venceu: boolean } | undefined;

  const alvo = (i: number) => {
    const c = G.campo[i];
    if (fim) return;
    if (!c) { if (p?.t === 'devolver') moves.devolver(i); return; }
    if (p?.t === 'revelar') moves.revelar(i);
    else if (p?.t === 'destruir') moves.destruir(i);
    else if (!p && G.fase === 'acao') (modo === 'revelar' ? moves.acaoRevelar : moves.acaoDestruir)(i);
  };

  const n = p?.t === 'ordenarTopo' ? Math.min(p.n, G.espiar?.length ?? 0) : 0;
  const escolher = (j: number) => {
    const nova = [...ordem, j];
    if (nova.length === n) { setOrdem([]); moves.ordenarTopo(nova); } else setOrdem(nova);
  };

  let aviso = '';
  if (fim) aviso = 'Fim de jogo.';
  else if (p) {
    switch (p.t) {
      case 'revelar': aviso = `REVELE ${p.n} carta(s) do Campo.`; break;
      case 'destruir': aviso = `DESTRUA ${p.n} carta(s)${p.adj ? ' adjacentes' : ''}.`; break;
      case 'devolver': aviso = `DEVOLVA ${p.n} ${p.alvo === 'basico' ? 'Básico(s)' : 'Nitrido(s)'}: toque num espaço vazio.`; break;
      case 'descarteFundo': aviso = 'Escolha uma carta do Descarte para o fundo do baralho.'; break;
      case 'ordenarTopo': aviso = `Toque nas ${n} cartas na ordem em que devem ficar (1ª = topo).`; break;
      case 'cavaleiro': aviso = 'Cavaleiro Negro: a carta do topo fica no topo ou vai ao fundo?'; break;
      case 'fileira': aviso = 'Grande Narval: escolha uma fileira para ficar virada para cima.'; break;
      default: aviso = 'Resolvendo...';
    }
  } else if (G.fase === 'acao') aviso = modo === 'revelar' ? 'Revelar: toque numa carta do Campo.' : 'Destruir: toque numa carta do Campo.';
  else if (G.fase === 'compra') aviso = 'Compre uma carta mágica.';

  const podeOpc = !p && (G.fase === 'acao' || G.fase === 'compra') && !!G.camara && G.cemiterio.filter((c) => c.tipo === 'basico').length >= 4;

  return (
    <div className="sl-mesa">
      <header className="sl-topo">
        <h2>Caça ao Unicórnio</h2>
        <p>Turno {G.turno} · Fase: {FASE[G.fase]} · Pontos: {pontos}{G.moeda ? ` · Moeda: ${G.moeda}` : ''}</p>
      </header>

      <div className="sl-area">
        <section className="sl-campo" aria-label="Campo de Caça" style={{ gridTemplateColumns: `repeat(${COLUNAS}, 1fr)` }}>
          {Array.from({ length: LINHAS * COLUNAS }, (_, i) => {
            const c = G.campo[i];
            const t = c ? (c.tipo !== 'x' ? c.tipo : G.conhecidas[i]) : undefined;
            const alvoOk = !fim && (c ? p?.t === 'revelar' || p?.t === 'destruir' || (!p && G.fase === 'acao') : p?.t === 'devolver');
            const sel = p && 'sel' in p && p.sel?.includes(i);
            return (
              <button key={i} type="button" className="sl-tile" data-t={c ? (t ?? 'x') : 'vazio'} data-sel={sel || undefined} data-alvo={alvoOk || undefined} disabled={!alvoOk}
                onClick={() => alvo(i)} aria-label={`Fileira ${Math.floor(i / COLUNAS) + 1}, coluna ${(i % COLUNAS) + 1}: ${c ? (t === 'basico' ? 'Básico' : t === 'nitrido' ? 'Nitrido' : 'carta virada') : 'espaço vazio'}`}>
                {c ? (t === 'basico' ? 'B' : t === 'nitrido' ? 'N' : '?') : ''}
              </button>
            );
          })}
        </section>

        <aside className="sl-lado">
          <div className="sl-slot"><span>Câmara</span>{G.camara ? <Carta key={G.camara} id={G.camara} /> : <div className="sl-vazio" />}</div>
          <div className="sl-slot"><span>Em jogo</span>{G.resolvendo ? <Carta key={G.resolvendo} id={G.resolvendo} /> : <div className="sl-vazio" />}</div>
          <div className="sl-slot"><span>Baralho: {G.baralho.length}</span><div className="sl-verso" /></div>
          <p className="sl-cont">Descarte: {G.descarte.length}<br />Cemitério: {G.cemiterio.filter((c) => c.tipo === 'basico').length} B · {G.cemiterio.filter((c) => c.tipo === 'nitrido').length} N</p>
        </aside>
      </div>

      <section className="sl-acoes">
        <p className="sl-aviso" role="status">{aviso}</p>
        {!p && G.fase === 'acao' && !fim && (
          <div className="sl-btns">
            <button type="button" aria-pressed={modo === 'revelar'} onClick={() => setModo('revelar')}>Revelar</button>
            <button type="button" aria-pressed={modo === 'destruir'} onClick={() => setModo('destruir')}>Destruir</button>
          </div>
        )}
        {!p && G.fase === 'compra' && <div className="sl-btns"><button type="button" onClick={() => moves.comprar()}>Comprar</button></div>}
        {p?.t === 'cavaleiro' && (
          <div className="sl-btns">
            {G.espiar?.[0] && <Carta id={G.espiar[0]} pequena />}
            <button type="button" onClick={() => moves.cavaleiro('topo')}>Manter no topo</button>
            <button type="button" onClick={() => moves.cavaleiro('fundo')}>Ir ao fundo</button>
            <button type="button" onClick={() => moves.pular()}>Pular</button>
          </div>
        )}
        {p?.t === 'fileira' && (
          <div className="sl-btns">{Array.from({ length: LINHAS }, (_, r) => <button key={r} type="button" onClick={() => moves.escolherFileira(r)}>Fileira {r + 1}</button>)}</div>
        )}
        {p?.t === 'revelar' && p.opcional && <div className="sl-btns"><button type="button" onClick={() => moves.pular()}>Pular</button></div>}
        {p?.t === 'ordenarTopo' && (
          <div className="sl-btns">
            {(G.espiar ?? []).slice(0, n).map((id, j) => (
              <Carta key={j} id={id} pequena marca={ordem.includes(j) ? ordem.indexOf(j) + 1 : undefined} onClick={ordem.includes(j) ? undefined : () => escolher(j)} />
            ))}
            {ordem.length > 0 && <button type="button" onClick={() => setOrdem([])}>Refazer</button>}
          </div>
        )}
        {p?.t === 'descarteFundo' && (
          <div className="sl-btns sl-descarte">{G.descarte.map((id, k) => <Carta key={k} id={id} pequena onClick={() => moves.escolherDescarte(k)} />)}</div>
        )}
        {podeOpc && <div className="sl-btns"><button type="button" onClick={() => moves.regraOpcional()}>Regra opcional: devolver 4 Básicos e descartar a Câmara</button></div>}
        {fim && over && <p className="sl-fim">{over.pontos} pontos · {over.nivel ?? 'Abaixo de Potro'} · {over.venceu ? 'Vitória!' : 'Derrota'}</p>}
        {fim && over && <a className="sl-link" href={location.pathname}>Voltar ao início</a>}
        <ul className="sl-log">{G.log.slice(-4).map((l, i) => <li key={i}>{l}</li>)}</ul>
      </section>
    </div>
  );
}
