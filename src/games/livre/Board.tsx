import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { CORES_FICHA, type LivreState, type Peca } from '../../../games/livre/game';
import { Carta, NAIPES, VALORES, ehJoker, faceDe, nomeCarta, type Naipe, type Valor } from '../baralho/Carta';
import { CartaMesa } from '../baralho/CartaMesa';
import { Mao, itensDe } from '../baralho/Mao';
import { nomeDe } from '../baralho/Mesa';
import { MONTE, useCompraAlheia, useMesaPronta } from '../baralho/voo';
import './livre.css';

const ordem = (c: string) => (ehJoker(c) ? 99 : NAIPES.indexOf(c.split('_')[0] as Naipe) * 20 + VALORES.indexOf(c.split('_')[1] as Valor));
const NOME_FICHA: Record<string, string> = { vermelha: 'vermelha', azul: 'azul', ouro: 'dourada', verde: 'verde' };
const PINOS: Record<number, number[][]> = {
  1: [[12, 12]], 2: [[7, 7], [17, 17]], 3: [[6.5, 6.5], [12, 12], [17.5, 17.5]], 4: [[7, 7], [17, 7], [7, 17], [17, 17]],
  5: [[7, 7], [17, 7], [12, 12], [7, 17], [17, 17]], 6: [[7, 6.5], [17, 6.5], [7, 12], [17, 12], [7, 17.5], [17, 17.5]],
};
const calma = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

type Arraste = { id: number; x: number; y: number; dx: number; dy: number; ix: number; iy: number; andou: boolean };

const Dado = ({ valor }: { valor: number }) => (
  <svg className="livre-dado" viewBox="0 0 24 24" aria-hidden="true"><rect x="1" y="1" width="22" height="22" rx="5" fill="#fff" stroke="#1b2250" strokeWidth="1.6" />{PINOS[valor].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="2.1" fill="#1b2250" />)}</svg>
);

type PecaProps = {
  p: Peca; sel: boolean; minha: boolean; estilo: CSSProperties;
  onPointerDown: (e: PointerEvent<HTMLButtonElement>) => void; onPointerMove: (e: PointerEvent<HTMLButtonElement>) => void;
  onPointerUp: () => void; onPointerCancel: () => void; onKeyDown: (e: KeyboardEvent) => void;
};
/** Peça solta na mesa. Quando outra pessoa a move, desliza até o lugar novo; o dado gira ao rolar. */
function PecaNaMesa({ p, sel, minha, estilo, ...eventos }: PecaProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const ant = useRef({ x: p.x, y: p.y, valor: p.valor });
  useLayoutEffect(() => {
    const a = ant.current, el = ref.current, m = el?.parentElement;
    ant.current = { x: p.x, y: p.y, valor: p.valor };
    if (!el || !m || calma()) return;
    if (!minha && (a.x !== p.x || a.y !== p.y)) {
      const dx = ((a.x - p.x) / 1000) * (m.clientWidth - el.offsetWidth), dy = ((a.y - p.y) / 1000) * (m.clientHeight - el.offsetHeight);
      el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }], { duration: 320, easing: 'cubic-bezier(.2,.9,.25,1)', composite: 'add' });
    }
    if (a.valor !== p.valor) el.firstElementChild?.animate([{ transform: 'rotate(-200deg) scale(.7)' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.9,.25,1)' });
  }, [p.x, p.y, p.valor, minha]);
  const rotulo = p.tipo === 'dado' ? `Dado: ${p.valor}` : p.tipo === 'ficha' ? `Ficha ${NOME_FICHA[p.cor ?? '']}` : p.virada ? 'Carta fechada' : nomeCarta(faceDe(p.carta!));
  return (
    <button ref={ref} type="button" className={`livre-peca ${p.tipo} ${p.cor ?? ''} ${sel ? 'sel' : ''}`} style={estilo} aria-label={rotulo} aria-pressed={sel} {...eventos}>
      {p.tipo === 'carta' && <CartaMesa face={p.virada ? { verso: true } : faceDe(p.carta!)} id={p.virada ? undefined : p.carta} de={MONTE} />}
      {p.tipo === 'dado' && <Dado valor={p.valor ?? 1} />}
    </button>
  );
}

function Jogador({ p, nome, cartas, pontos, travado, pontuar }: { p: string; nome: string; cartas: number; pontos: number; travado: boolean; pontuar: (d: 1 | -1) => void }) {
  useCompraAlheia(p, cartas);
  return (
    <div data-assento={p} className="livre-jog">
      <span className="mb-cam" data-cam={p} />
      <span className="livre-quem"><strong title={nome}>{nome}</strong><small>{cartas} carta{cartas === 1 ? '' : 's'}</small></span>
      <button type="button" disabled={travado} aria-label={`Tirar ponto de ${nome}`} onClick={() => pontuar(-1)}>−</button>
      <b title="Pontos">{pontos}</b>
      <button type="button" disabled={travado} aria-label={`Dar ponto a ${nome}`} onClick={() => pontuar(1)}>+</button>
    </div>
  );
}

export function LivreBoard({ G, ctx, moves, playerID, matchData }: BoardProps<LivreState>) {
  const [naMao, setNaMao] = useState<string | null>(null);
  const [sel, setSel] = useState<number | null>(null);
  const [qtd, setQtd] = useState(5);
  const [arraste, setArraste] = useState<Arraste | null>(null);
  // Segura a peça onde foi solta até o servidor confirmar.
  const [solta, setSolta] = useState<{ id: number; x: number; y: number } | null>(null);
  const mesa = useRef<HTMLDivElement>(null);
  useMesaPronta();
  useEffect(() => { setSolta(null); }, [G]);

  const nome = nomeDe(matchData);
  const assistindo = !playerID;
  const mao = [...((playerID && G.maos[playerID]) || [])].filter((c) => c !== 'x').sort((a, b) => ordem(a) - ordem(b));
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

  const ultimo = G.log[G.log.length - 1]?.split('|');
  const semMonte = !G.monte.length;

  return (
    <div className="mb livre">
      <header className="mb-topo">
        <p className="mb-status">Modo livre</p>
        <p className="mb-info" aria-live="polite">{ultimo ? `${nome(ultimo[0])} ${ultimo[1]}` : 'Sem vez e sem regras: combinem entre vocês.'}</p>
      </header>

      <div className="livre-area">
        <section className="livre-jogadores" aria-label="Jogadores e pontos">
          {ctx.playOrder.map((p) => (
            <Jogador key={p} p={p} nome={nome(p) + (p === playerID ? ' (você)' : '')} cartas={G.maos[p]?.length ?? 0} pontos={G.pontos[p] ?? 0} travado={assistindo} pontuar={(d) => moves.pontuar(p, d)} />
          ))}
        </section>

        <div className="livre-mesa" ref={mesa} onPointerDown={(e) => { if (e.target === e.currentTarget) setSel(null); }}>
          {G.pecas.map((p) => (
            <PecaNaMesa key={p.id} p={p} sel={sel === p.id} minha={arraste?.id === p.id || solta?.id === p.id} estilo={onde(p)}
              onPointerDown={(e) => pegarPeca(e, p)} onPointerMove={arrastar} onPointerUp={soltar} onPointerCancel={() => setArraste(null)}
              onKeyDown={(e) => { if (!assistindo && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); setSel(sel === p.id ? null : p.id); } }} />
          ))}
        </div>

        <section className="livre-barra" aria-label="Monte e peças">
          <button type="button" className="livre-monte" data-pilha="monte" disabled={assistindo || semMonte} onClick={() => moves.comprar()} title="Comprar do monte"><Carta verso titulo="" /><span>Comprar<small>Monte: {G.monte.length}</small></span></button>
          {!assistindo && (<>
            <button type="button" className="mb-btn mb-btn--papel" disabled={semMonte} title="Abrir a carta de cima na mesa" onClick={() => moves.virarMonte(false)}>Abrir na mesa</button>
            <button type="button" className="mb-btn mb-btn--papel" disabled={semMonte} title="Pôr a carta de cima fechada na mesa" onClick={() => moves.virarMonte(true)}>Pôr fechada</button>
            <span className="livre-dist">
              <button type="button" className="mb-btn mb-btn--papel" disabled={semMonte} onClick={() => moves.distribuir(qtd)}>Distribuir</button>
              <select aria-label="Cartas por jogador" value={qtd} onChange={(e) => setQtd(Number(e.target.value))}>
                {[1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 13].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </span>
            <button type="button" className="mb-btn mb-btn--papel" disabled={semMonte} onClick={() => moves.embaralhar()}>Embaralhar</button>
            <button type="button" className="mb-btn mb-btn--papel livre-novodado" aria-label="Novo dado" title="Novo dado" onClick={() => moves.dado()}><Dado valor={5} /></button>
            {CORES_FICHA.map((c) => <button key={c} type="button" className={`livre-nova ${c}`} title={`Nova ficha ${NOME_FICHA[c]}`} aria-label={`Nova ficha ${NOME_FICHA[c]}`} onClick={() => moves.ficha(c)} />)}
            <button type="button" className="mb-btn mb-btn--sair" onClick={() => { if (confirm('Recolher todas as cartas da mesa e das mãos?')) agir(() => moves.recolher()); }}>Recolher tudo</button>
          </>)}
        </section>
      </div>

      <section className="mb-eu" aria-label="Você">
        <Mao de={MONTE} sel={escolhida ? [escolhida] : []} vazia={assistindo ? 'Você está assistindo.' : 'Sua mão está vazia.'}
          eu={playerID ? <span className="mb-euchip"><strong>Sua mão</strong><span>{mao.length}</span></span> : undefined}
          dica={peca ? `${peca.tipo === 'carta' ? 'Carta' : peca.tipo === 'dado' ? 'Dado' : 'Ficha'} da mesa selecionada.` : escolhida ? `${nomeCarta(faceDe(escolhida))}: baixar ou devolver.` : 'Arraste as peças. Toque numa para ver as ações.'}
          itens={itensDe(mao).map(({ id, c }) => ({ id, voo: c, face: faceDe(c) }))}
          onToque={(c) => { setNaMao(escolhida === c ? null : c); setSel(null); }} />
      </section>

      <footer className="mb-base">
        {peca ? (<>
          {peca.tipo === 'carta' && <>
            <button type="button" className="mb-btn" onClick={() => moves.virar(peca.id)}>Virar</button>
            <button type="button" className="mb-btn" onClick={() => agir(() => moves.pegar(peca.id))}>Pegar</button>
            <button type="button" className="mb-btn mb-btn--papel" onClick={() => agir(() => moves.aoMonte(peca.id))}>Ao monte</button>
          </>}
          {peca.tipo === 'dado' && <button type="button" className="mb-btn mb-btn--jogar" onClick={() => moves.rolar(peca.id)}>Rolar</button>}
          {peca.tipo !== 'carta' && <button type="button" className="mb-btn mb-btn--sair" onClick={() => agir(() => moves.remover(peca.id))}>Remover</button>}
        </>) : escolhida ? (<>
          <button type="button" className="mb-btn mb-btn--jogar" onClick={() => agir(() => moves.baixar(escolhida, false))}>Baixar aberta</button>
          <button type="button" className="mb-btn" onClick={() => agir(() => moves.baixar(escolhida, true))}>Fechada</button>
          <button type="button" className="mb-btn mb-btn--papel" onClick={() => agir(() => moves.devolver(escolhida))}>Ao monte</button>
        </>) : null}
      </footer>
    </div>
  );
}
