import { useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { opcoes, naipeDe, valorDe, time, type EscopaState } from '../../../games/escopa/game';
import { Carta, type Naipe, type Valor } from '../baralho/Carta';
import './escopa.css';

const cartaDe = (c: string) => { const [n, v] = c.split('_'); return { naipe: n as Naipe, valor: v as Valor }; };
const ordNaipe = ['diamond', 'club', 'heart', 'spade'];

export function EscopaBoard({ G, ctx, moves, playerID, matchData }: BoardProps<EscopaState>) {
  const [sel, setSel] = useState<string | null>(null);
  const [esc, setEsc] = useState<string[]>([]);
  const nome = (id: string) => matchData?.find((m) => String(m.id) === id)?.name ?? `Jogador ${Number(id) + 1}`;
  const eu = playerID ?? ctx.playOrder[0];
  const n = ctx.numPlayers;
  const rivais = Array.from({ length: n - 1 }, (_, i) => String((Number(eu) + i + 1) % n));
  const minha = ctx.currentPlayer === playerID && G.etapa === 'jogando';
  const mao = [...(G.maos[eu] ?? [])].sort((a, b) => ordNaipe.indexOf(naipeDe(a)) - ordNaipe.indexOf(naipeDe(b)) || valorDe(a) - valorDe(b));
  const meuTime = time(eu);
  const ops = sel ? opcoes(G.mesa, sel) : [];
  const alvos = new Set(ops.flat());
  const limpar = () => { setSel(null); setEsc([]); };
  const jogar = (c: string, cap: string[]) => { limpar(); moves.jogar(c, cap); };
  const clicaMao = (c: string) => {
    if (!minha) return;
    if (sel === c) return limpar();
    const o = opcoes(G.mesa, c);
    if (o.length <= 1) return jogar(c, o[0] ?? []);
    setSel(c); setEsc([]);
  };
  const clicaMesa = (m: string) => {
    if (!sel || !alvos.has(m)) return;
    const nova = esc.includes(m) ? esc.filter((x) => x !== m) : [...esc, m];
    const ok = ops.some((o) => o.length === nova.length && o.every((x) => nova.includes(x)));
    if (ok) return jogar(sel, nova);
    setEsc(nova);
  };
  const rotulo = (t: number) => (n === 2 ? nome(String(t)) : `${nome(String(t))} e ${nome(String(t + 2))}`);
  const status = G.etapa === 'fim' ? 'Fim da mão' : minha ? (sel ? 'Escolha as cartas da mesa a capturar' : 'Sua vez') : `Vez de ${nome(ctx.currentPlayer)}`;
  const u = G.ultima;
  const r = G.resumo;
  const quem = (w: number) => (w < 0 ? 'ninguém' : rotulo(w));
  return (
    <div className="escopa">
      <div className="escopa-topo"><b>{status}</b><small>Baralho: {G.monte.length} cartas</small></div>
      <div className="escopa-rivais">
        {rivais.map((p) => (
          <div key={p} data-assento={p} className="escopa-lado">
            <span className={`escopa-nome ${ctx.currentPlayer === p ? 'vez' : ''}`}>{nome(p)}{n === 4 && time(p) === meuTime ? ' (dupla)' : ''}</span>
            <div className="escopa-leque">{(G.maos[p] ?? []).map((_, i) => <Carta key={i} verso />)}</div>
          </div>
        ))}
      </div>
      <div className="escopa-mesa">
        {G.mesa.length === 0 && <span className="escopa-vazia">Mesa vazia</span>}
        {G.mesa.map((m) => (
          <Carta key={m} {...cartaDe(m)} className={`${esc.includes(m) ? 'esc' : alvos.has(m) ? 'alvo' : ''} ${u && u.c === m ? 'ult' : ''}`}
            onClick={sel && alvos.has(m) ? () => clicaMesa(m) : undefined} />
        ))}
      </div>
      <div className="escopa-mao">
        {mao.map((c) => (
          <Carta key={c} {...cartaDe(c)} selecionada={sel === c} className={minha ? 'jog' : ''} onClick={minha ? () => clicaMao(c) : undefined} />
        ))}
      </div>
      <div className="escopa-base">
        <div className="escopa-placar">
          <span>Pontos (até {G.alvo}): {rotulo(0)} <b>{G.placar[0]}</b> x <b>{G.placar[1]}</b> {rotulo(1)}</span>
          <span>Mão: escopas {G.escopas[0]} x {G.escopas[1]} · cartas {G.capt[0].length} x {G.capt[1].length}</span>
        </div>
        {u && G.etapa === 'jogando' && <span>{nome(u.p)} {u.captura.length ? `capturou ${u.captura.length} carta(s)${u.escopa ? ' — ESCOPA!' : ''}` : 'deixou a carta na mesa'}</span>}
        {sel && <button className="escopa-btn sec" onClick={limpar}>Cancelar</button>}
        {G.etapa === 'fim' && r && (
          <div className="escopa-resumo">
            <span>Escopas: {r.escopas[0]} x {r.escopas[1]}</span>
            <span>Mais cartas ({r.cartas[0]} x {r.cartas[1]}): {quem(r.vencCartas)}</span>
            <span>Mais ouros ({r.ouros[0]} x {r.ouros[1]}): {quem(r.vencOuros)}</span>
            <span>7 de ouros: {quem(r.setebello)}</span>
            <span>Primiera ({r.primiera[0]} x {r.primiera[1]}): {quem(r.vencPrim)}</span>
            <b>Mão: {G.ganho[0]} x {G.ganho[1]}</b>
          </div>
        )}
        {G.etapa === 'fim' && ctx.currentPlayer === playerID && <button className="escopa-btn" onClick={() => moves.continuar()}>Próxima mão</button>}
      </div>
    </div>
  );
}
