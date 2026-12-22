import type { BoardProps } from 'boardgame.io/react';
import { jogaveis, forca, naipeDe, dupla, type SuecaState } from '../../../games/sueca/game';
import { Carta, NOME_NAIPE, SIMBOLO, type Naipe, type Valor } from '../baralho/Carta';
import './sueca.css';

const cartaDe = (c: string) => { const [n, v] = c.split('_'); return { naipe: n as Naipe, valor: v as Valor }; };
const ordNaipe = ['club', 'heart', 'spade', 'diamond'];

export function SuecaBoard({ G, ctx, moves, playerID, matchData }: BoardProps<SuecaState>) {
  const nome = (id: string) => matchData?.find((m) => String(m.id) === id)?.name ?? `Jogador ${Number(id) + 1}`;
  const eu = playerID ?? '0';
  const rel = (p: string) => (Number(p) - Number(eu) + 4) % 4;
  const porRel = (r: number) => String((Number(eu) + r) % 4);
  const minha = ctx.currentPlayer === playerID;
  const mao = [...(G.maos[eu] ?? [])].sort((a, b) => ordNaipe.indexOf(naipeDe(a)) - ordNaipe.indexOf(naipeDe(b)) || forca(b) - forca(a));
  const ok = minha && G.etapa === 'jogando' ? jogaveis(G, eu) : [];
  const meuTime = dupla(eu);
  const Lado = ({ r, cls }: { r: number; cls?: string }) => {
    const p = porRel(r);
    return (
      <div data-assento={p} className={`sueca-lado ${cls ?? ''}`}>
        <span className={`sueca-nome ${ctx.currentPlayer === p ? 'vez' : ''}`}>{nome(p)}{dupla(p) === meuTime ? ' (dupla)' : ''}</span>
        <div className="sueca-leque">{(G.maos[p] ?? []).map((_, i) => <Carta key={i} verso />)}</div>
      </div>
    );
  };
  const status = G.etapa === 'fim'
    ? `Fim da mão: ${G.pontos[0]} x ${G.pontos[1]} pontos`
    : minha ? 'Sua vez' : `Vez de ${nome(ctx.currentPlayer)}`;
  const t = cartaDe(G.trunfoCarta);
  const ganhou = G.etapa === 'fim' ? (G.ganho[0] === G.ganho[1] ? 'Empate: ninguém pontua.' : `Dupla ${nome(G.ganho[0] > G.ganho[1] ? '0' : '1')} e ${nome(G.ganho[0] > G.ganho[1] ? '2' : '3')} ganha ${Math.max(...G.ganho)} vitória(s).`) : '';
  return (
    <div className="sueca">
      <div className="sueca-topo">
        <b>{status}</b>
        <span className="sueca-trunfo">Trunfo: {SIMBOLO[t.naipe]} {NOME_NAIPE[t.naipe]} <Carta {...t} style={{ width: 32 }} /></span>
      </div>
      <div className="sueca-area">
        <div className="sueca-parceiro"><Lado r={2} /></div>
        <Lado r={1} cls="v" />
        <div className="sueca-centro">
          {G.vaza.map((j) => (
            <div key={j.p} className={`c-${rel(j.p)} ${G.fechada && G.vencedorVaza === j.p ? 'win' : ''}`}><Carta {...cartaDe(j.c)} titulo={nome(j.p)} /></div>
          ))}
        </div>
        <Lado r={3} cls="v" />
      </div>
      <div className="sueca-mao">
        {mao.map((c) => (
          <Carta key={c} {...cartaDe(c)} className={ok.includes(c) ? 'jog' : ''} desabilitada={!!playerID && minha && !ok.includes(c)} onClick={minha && ok.includes(c) ? () => moves.jogar(c) : undefined} />
        ))}
      </div>
      <div className="sueca-base">
        <div className="sueca-placar">
          <span>Vitórias (até {G.alvo}): {nome('0')}/{nome('2')} <b>{G.placar[0]}</b> x <b>{G.placar[1]}</b> {nome('1')}/{nome('3')}</span>
          <span>Mão: {G.pontos[0]} x {G.pontos[1]} · Vaza {Math.min(G.vazas + (G.fechada ? 0 : 1), 10)}/10</span>
        </div>
        {G.etapa === 'fim' && <span>{ganhou}</span>}
        {G.etapa === 'fim' && minha && <button className="sueca-btn" onClick={() => moves.continuar()}>Próxima mão</button>}
      </div>
    </div>
  );
}
