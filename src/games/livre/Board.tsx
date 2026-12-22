import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { CORES_FICHA, type LivreState, type Peca } from '../../../games/livre/game';
import { Carta, NAIPES, VALORES, type Naipe, type Valor } from '../baralho/Carta';
import './livre.css';

const cartaDe = (c: string) => (c.startsWith('joker') ? { valor: c as 'joker_red' } : { naipe: c.split('_')[0] as Naipe, valor: c.split('_')[1] as Valor });
const ordem = (c: string) => NAIPES.indexOf(c.split('_')[0] as Naipe) * 20 + VALORES.indexOf(c.split('_')[1] as Valor);
const PONTOS_DADO = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];

type Arraste = { id: number; x: number; y: number; dx: number; dy: number; ix: number; iy: number; andou: boolean };

export function LivreBoard({ G, ctx, moves, playerID, matchData }: BoardProps<LivreState>) {
  const [naMao, setNaMao] = useState<string | null>(null);
  const [sel, setSel] = useState<number | null>(null);
  const [qtd, setQtd] = useState(5);
  const [arraste, setArraste] = useState<Arraste | null>(null);
  // Segura a peça onde foi solta até o servidor confirmar.
  const [solta, setSolta] = useState<{ id: number; x: number; y: number } | null>(null);
  const mesa = useRef<HTMLDivElement>(null);
  useEffect(() => { setSolta(null); }, [G]);

  const nome = (id: string) => matchData?.find((m) => String(m.id) === id)?.name ?? `Jogador ${Number(id) + 1}`;
  const assistindo = !playerID;
  const mao = [...((playerID && G.maos[playerID]) || [])].sort((a, b) => ordem(a) - ordem(b));
  const escolhida = naMao && mao.includes(naMao) ? naMao : null;
  const peca = G.pecas.find((p) => p.id === sel);

  const pegarPeca = (e: PointerEvent<HTMLButtonElement>, p: Peca) => {
    if (assistindo) return;
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.setPointerCapture(e.pointerId);
    setArraste({ id: p.id, x: p.x, y: p.y, dx: e.clientX - r.left, dy: e.clientY - r.top, ix: e.clientX, iy: e.clientY, andou: false });
  };
  const arrastar = (e: PointerEvent<HTMLButtonElement>) => {
    if (!arraste || !mesa.current) return;
    if (!arraste.andou && Math.hypot(e.clientX - arraste.ix, e.clientY - arraste.iy) < 6) return;
    const m = mesa.current.getBoundingClientRect();
    const el = e.currentTarget.getBoundingClientRect();
    const pct = (v: number, livre: number) => Math.round(Math.min(1000, Math.max(0, (v / Math.max(1, livre)) * 1000)));
    setArraste({ ...arraste, andou: true, x: pct(e.clientX - arraste.dx - m.left, m.width - el.width), y: pct(e.clientY - arraste.dy - m.top, m.height - el.height) });
  };
  const soltar = () => {
    if (!arraste) return;
    if (arraste.andou) {
      moves.mover(arraste.id, arraste.x, arraste.y);
      setSolta({ id: arraste.id, x: arraste.x, y: arraste.y });
      setSel(null);
    } else setSel(sel === arraste.id ? null : arraste.id);
    setNaMao(null);
    setArraste(null);
  };

  /** A peça fica sempre inteira dentro da mesa: desloca por % e compensa a própria largura. */
  const onde = (p: Peca): CSSProperties => {
    const pos = arraste?.andou && arraste.id === p.id ? arraste : solta?.id === p.id ? solta : p;
    return { left: `${pos.x / 10}%`, top: `${pos.y / 10}%`, transform: `translate(${-pos.x / 10}%, ${-pos.y / 10}%)`, zIndex: arraste?.id === p.id ? G.seq + 1 : p.z };
  };

  const agir = (fn: () => void) => { fn(); setSel(null); setNaMao(null); };

  return (
    <div className="livre">
      <div className="livre-topo"><b>Modo livre</b><span>Sem vez e sem regras: combinem entre vocês.</span></div>

      <div className="livre-jogadores">
        {ctx.playOrder.map((p) => (
          <div key={p} data-assento={p} className="livre-jog">
            <span className="livre-nome">{nome(p)}{p === playerID ? ' (você)' : ''}</span>
            <span>{G.maos[p]?.length ?? 0} cartas</span>
            <span className="livre-pontos">
              <button type="button" disabled={assistindo} aria-label={`Tirar ponto de ${nome(p)}`} onClick={() => moves.pontuar(p, -1)}>−</button>
              <b>{G.pontos[p] ?? 0}</b>
              <button type="button" disabled={assistindo} aria-label={`Dar ponto a ${nome(p)}`} onClick={() => moves.pontuar(p, 1)}>+</button>
            </span>
          </div>
        ))}
      </div>

      <div className="livre-barra">
        <div className="livre-monte">
          <Carta verso titulo="Comprar do monte" onClick={!assistindo && G.monte.length ? () => moves.comprar() : undefined} />
          <span>Monte ({G.monte.length})</span>
        </div>
        {!assistindo && (
          <div className="livre-grupo">
            <button type="button" className="livre-btn" disabled={!G.monte.length} onClick={() => moves.virarMonte(false)}>Abrir na mesa</button>
            <button type="button" className="livre-btn" disabled={!G.monte.length} onClick={() => moves.virarMonte(true)}>Pôr fechada</button>
            <button type="button" className="livre-btn" disabled={!G.monte.length} onClick={() => moves.embaralhar()}>🔀 Embaralhar</button>
            <span className="livre-dist">
              <button type="button" className="livre-btn" disabled={!G.monte.length} onClick={() => moves.distribuir(qtd)}>Distribuir</button>
              <select aria-label="Cartas por jogador" value={qtd} onChange={(e) => setQtd(Number(e.target.value))}>
                {[1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 13].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </span>
            <button type="button" className="livre-btn" onClick={() => { if (confirm('Recolher todas as cartas da mesa e das mãos?')) agir(() => moves.recolher()); }}>↩ Recolher</button>
            <button type="button" className="livre-btn" onClick={() => moves.dado()}>🎲 Dado</button>
            {CORES_FICHA.map((c) => <button key={c} type="button" className={`livre-nova ${c}`} title={`Nova ficha ${c}`} aria-label={`Nova ficha ${c}`} onClick={() => moves.ficha(c)} />)}
          </div>
        )}
      </div>

      <div className="livre-mesa" ref={mesa} onPointerDown={(e) => { if (e.target === e.currentTarget) setSel(null); }}>
        {G.pecas.map((p) => (
          <button
            key={p.id} type="button" className={`livre-peca ${p.tipo} ${p.cor ?? ''} ${sel === p.id ? 'sel' : ''}`} style={onde(p)}
            aria-label={p.tipo === 'dado' ? `Dado: ${p.valor}` : p.tipo === 'ficha' ? `Ficha ${p.cor}` : p.virada ? 'Carta fechada' : `Carta ${p.carta}`}
            onPointerDown={(e) => pegarPeca(e, p)} onPointerMove={arrastar} onPointerUp={soltar} onPointerCancel={() => setArraste(null)}
            onKeyDown={(e) => { if (!assistindo && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); setSel(sel === p.id ? null : p.id); } }}
          >
            {p.tipo === 'carta' && (p.virada ? <Carta verso /> : <Carta {...cartaDe(p.carta!)} />)}
            {p.tipo === 'dado' && PONTOS_DADO[(p.valor ?? 1) - 1]}
          </button>
        ))}
      </div>

      <div className="livre-acoes">
        {peca ? (<>
          <span>{peca.tipo === 'carta' ? 'Carta' : peca.tipo === 'dado' ? 'Dado' : 'Ficha'} selecionada:</span>
          {peca.tipo === 'carta' && <>
            <button type="button" className="livre-btn" onClick={() => moves.virar(peca.id)}>Virar</button>
            <button type="button" className="livre-btn" onClick={() => agir(() => moves.pegar(peca.id))}>Pegar</button>
            <button type="button" className="livre-btn" onClick={() => agir(() => moves.aoMonte(peca.id))}>Ao monte</button>
          </>}
          {peca.tipo === 'dado' && <button type="button" className="livre-btn" onClick={() => moves.rolar(peca.id)}>Rolar</button>}
          {peca.tipo !== 'carta' && <button type="button" className="livre-btn" onClick={() => agir(() => moves.remover(peca.id))}>Remover</button>}
        </>) : escolhida ? (<>
          <span>Carta da mão:</span>
          <button type="button" className="livre-btn" onClick={() => agir(() => moves.baixar(escolhida, false))}>Baixar aberta</button>
          <button type="button" className="livre-btn" onClick={() => agir(() => moves.baixar(escolhida, true))}>Baixar fechada</button>
          <button type="button" className="livre-btn" onClick={() => agir(() => moves.devolver(escolhida))}>Ao monte</button>
        </>) : <span>Toque numa peça ou numa carta da mão para ver as ações.</span>}
      </div>

      <div className="livre-mao">
        {mao.map((c) => <Carta key={c} {...cartaDe(c)} selecionada={escolhida === c} onClick={() => { setNaMao(escolhida === c ? null : c); setSel(null); }} />)}
        {!mao.length && <span>{assistindo ? 'Você está assistindo.' : 'Sua mão está vazia.'}</span>}
      </div>

      <ul className="livre-log" aria-live="polite">
        {G.log.map((l, i) => { const [p, texto] = l.split('|'); return <li key={i}>{nome(p)} {texto}</li>; })}
      </ul>
    </div>
  );
}
