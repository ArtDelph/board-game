import type { BoardProps } from 'boardgame.io/react';
import { forca, type FodinhaState } from '../../../games/fodinha/game';
import { Carta, NOME_NAIPE, SIMBOLO, type Naipe, type Valor } from '../baralho/Carta';
import './fodinha.css';

const cartaDe = (c: string) => { const [n, v] = c.split('_'); return { naipe: n as Naipe, valor: v as Valor }; };
const NOME_VALOR: Record<string, string> = { '1': 'Ás', jack: 'Valete', queen: 'Dama', king: 'Rei' };
const nomeValor = (v: string) => NOME_VALOR[v] ?? v;

export function FodinhaBoard({ G, ctx, moves, playerID, matchData }: BoardProps<FodinhaState>) {
  const nome = (id: string) => matchData?.find((m) => String(m.id) === id)?.name ?? `Jogador ${Number(id) + 1}`;
  const eu = playerID ?? ctx.playOrder[0];
  const ordem = ctx.playOrder;
  const k = ordem.indexOf(eu);
  const outros = [...ordem.slice(k + 1), ...ordem.slice(0, k)];
  const minha = !!playerID && ctx.currentPlayer === playerID;
  const vivo = (p: string) => G.vidas[p] > 0;
  const entrou = (p: string) => G.jogam.includes(p);
  const vira = cartaDe(G.vira);
  const mao = [...(G.maos[eu] ?? [])];
  if (G.n !== 1) mao.sort((a, b) => forca(b, G.manilha) - forca(a, G.manilha));
  const soma = Object.values(G.apostas).reduce((s, a) => s + a, 0);
  const ultimo = G.jogam[G.jogam.length - 1] === eu;
  const minhaAposta = minha && G.etapa === 'apostando' && !(eu in G.apostas);

  const status = G.etapa === 'fimRodada' ? 'Fim da rodada'
    : G.etapa === 'apostando' ? (minha ? 'Sua vez de apostar' : `${nome(ctx.currentPlayer)} aposta`)
      : minha ? 'Sua vez de jogar' : `Vez de ${nome(ctx.currentPlayer)}`;

  const Info = ({ p }: { p: string }) => (
    <>
      <span className={`fod-nome ${ctx.currentPlayer === p && G.etapa !== 'fimRodada' ? 'vez' : ''}`}>{nome(p)}{p === G.dealer && entrou(p) ? ' (D)' : ''}</span>
      <span className="fod-vidas" title="vidas">{vivo(p) ? `♥ ${G.vidas[p]}` : 'eliminado'}</span>
      {entrou(p) && (
        <span className="fod-aposta">
          {p in G.apostas ? `aposta ${G.apostas[p]} · fez ${G.feitas[p]}` : G.etapa === 'apostando' ? 'sem aposta' : ''}
          {G.etapa === 'fimRodada' && G.perdas[p] ? <b> −{G.perdas[p]}</b> : null}
        </span>
      )}
    </>
  );

  return (
    <div className="fod">
      <div className="fod-topo">
        <b>{status}</b>
        <span>Rodada {G.rodada} · {G.n} carta{G.n > 1 ? 's' : ''} · Vaza {Math.min(G.vazaNum + (G.fechada || G.etapa === 'apostando' ? 0 : 1), G.n)}/{G.n}</span>
      </div>
      <div className="fod-outros">
        {outros.map((p) => (
          <div key={p} data-assento={p} className={`fod-jog ${vivo(p) ? '' : 'fora'}`}>
            <Info p={p} />
            <div className="fod-leque">
              {(G.maos[p] ?? []).map((c, i) => (c === 'x' ? <Carta key={i} verso /> : <Carta key={i} {...cartaDe(c)} />))}
            </div>
          </div>
        ))}
      </div>
      <div className="fod-centro">
        <div className="fod-vira">
          <Carta {...vira} />
          <span>Vira: {nomeValor(vira.valor)} de {NOME_NAIPE[vira.naipe]}<br /><b>Manilha: {nomeValor(G.manilha)}</b> (ouros &lt; espadas &lt; copas &lt; paus)</span>
        </div>
        <div className="fod-vaza">
          {G.vaza.map((j) => (
            <div key={j.p} className={G.fechada && G.vencedorVaza === j.p ? 'win' : ''}>
              <Carta {...cartaDe(j.c)} />
              <small>{nome(j.p)}</small>
            </div>
          ))}
          {G.fechada && !G.vencedorVaza && <small>Vaza anulada: cartas iguais se anularam.</small>}
        </div>
      </div>
      <div className={`fod-eu ${vivo(eu) ? '' : 'fora'}`}>
        <div className="fod-eu-info"><Info p={eu} /></div>
        <div className="fod-mao">
          {mao.map((c, i) => (
            c === 'x'
              ? <Carta key={i} verso className={minha && G.etapa === 'jogando' ? 'jog' : ''} titulo="Sua carta (oculta)" onClick={minha && G.etapa === 'jogando' ? () => moves.jogar('x') : undefined} />
              : <Carta key={c} {...cartaDe(c)} className={minha && G.etapa === 'jogando' ? 'jog' : ''} onClick={minha && G.etapa === 'jogando' ? () => moves.jogar(c) : undefined} />
          ))}
        </div>
        {G.n === 1 && G.etapa !== 'fimRodada' && mao.length > 0 && <small>Rodada de 1 carta: você não vê a sua.</small>}
      </div>
      <div className="fod-base">
        {minhaAposta && (
          <div className="fod-apostas">
            <span>Quantas vazas você fará?</span>
            {Array.from({ length: G.n + 1 }, (_, v) => (
              <button key={v} className="fod-btn" disabled={ultimo && soma + v === G.n} title={ultimo && soma + v === G.n ? 'A soma não pode fechar' : ''} onClick={() => moves.apostar(v)}>{v}</button>
            ))}
          </div>
        )}
        {G.etapa === 'apostando' && <span>Apostas até agora: {soma} de {G.n} vaza{G.n > 1 ? 's' : ''}.</span>}
        {G.etapa === 'fimRodada' && (
          <span>Resultado: {G.jogam.map((p) => `${nome(p)} ${G.apostas[p]}/${G.feitas[p]}${G.perdas[p] ? ` (−${G.perdas[p]})` : ''}`).join(' · ')}</span>
        )}
        {G.etapa === 'fimRodada' && minha && <button className="fod-btn" onClick={() => moves.continuar()}>Próxima rodada</button>}
        <small>{SIMBOLO.club} paus é a manilha mais forte · aposta/feitas</small>
      </div>
    </div>
  );
}
