import { useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { forca, type FodinhaState } from '../../../games/fodinha/game';
import { SIMBOLO, curta, faceDe, nomeCarta } from '../baralho/Carta';
import { CartaMesa, Mini } from '../baralho/CartaMesa';
import { Mao } from '../baralho/Mao';
import { Assento, Eu, Mesa, nomeDe } from '../baralho/Mesa';
import { assento, useRecolheVaza } from '../baralho/voo';
import './fodinha.css';

const NOME_VALOR: Record<string, string> = { '1': 'Ás', jack: 'Valete', queen: 'Dama', king: 'Rei' };
const nomeValor = (v: string) => NOME_VALOR[v] ?? v;

const Vidas = ({ n }: { n: number }) => (
  <span className="fod-vidas" aria-label={`${n} vida${n === 1 ? '' : 's'}`} title="Vidas">
    <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><path fill="currentColor" d="M12 21C5 15.5 2 12 2 8a5 5 0 0 1 10-1 5 5 0 0 1 10 1c0 4-3 7.5-10 13z" /></svg>{n}
  </span>
);

export function FodinhaBoard({ G, ctx, moves, playerID, matchData }: BoardProps<FodinhaState>) {
  const [sel, setSel] = useState<string | null>(null);
  const nome = nomeDe(matchData);
  const eu = playerID ?? ctx.playOrder[0];
  const k = ctx.playOrder.indexOf(eu);
  const outros = [...ctx.playOrder.slice(k + 1), ...ctx.playOrder.slice(0, k)];
  const minha = !!playerID && ctx.currentPlayer === playerID && !ctx.gameover;
  const vivo = (p: string) => G.vidas[p] > 0;
  const entrou = (p: string) => G.jogam.includes(p);
  const fim = G.etapa === 'fimRodada';
  const vira = faceDe(G.vira);
  const mao = [...(G.maos[eu] ?? [])];
  if (G.n !== 1) mao.sort((a, b) => forca(b, G.manilha) - forca(a, G.manilha));
  const soma = Object.values(G.apostas).reduce((s, a) => s + a, 0);
  const ultimo = G.jogam[G.jogam.length - 1] === eu;
  const minhaAposta = minha && G.etapa === 'apostando' && !(eu in G.apostas);
  const minhaJogada = minha && G.etapa === 'jogando';
  const escolhida = minhaJogada && sel && mao.includes(sel) ? sel : null;
  const levou = G.fechada ? G.vencedorVaza : null;
  const anulada = G.fechada && !G.vencedorVaza;
  useRecolheVaza(G.vaza.map((j) => j.c), levou);
  const jogar = (c: string) => { moves.jogar(c); setSel(null); };

  const status = ctx.gameover ? (ctx.gameover.winner !== undefined ? `Fim de jogo: ${nome(ctx.gameover.winner)} venceu!` : 'Fim de jogo: empate')
    : fim ? 'Fim da rodada'
    : G.etapa === 'apostando' ? (minha ? 'Sua vez: aposte quantas vazas vai fazer' : `${nome(ctx.currentPlayer)} aposta`)
    : minha ? (levou === eu ? 'Você levou a vaza. Comece outra' : 'Sua vez: jogue qualquer carta')
    : levou ? `${nome(levou)} levou a vaza e joga` : `Vez de ${nome(ctx.currentPlayer)}`;
  const meta = (p: string) => (!entrou(p) ? null : p in G.apostas ? <span title="Vazas feitas / apostadas">fez <b>{G.feitas[p]}/{G.apostas[p]}</b></span> : G.etapa === 'apostando' ? 'sem aposta' : null);
  const dica = G.n === 1 && !fim && mao.length ? 'Rodada de 1 carta: você não vê a sua.' : minhaJogada ? (escolhida ? 'Toque de novo para jogar.' : 'Pode jogar qualquer carta.') : '';

  return (
    <Mesa classe="fod" titulo="Fodinha" status={status} minha={minha}
      info={<><span>Rodada {G.rodada}</span><span className="fod-largo">{G.n} carta{G.n > 1 ? 's' : ''}</span><span>Vaza {Math.min(G.vazaNum + (G.fechada || G.etapa === 'apostando' ? 0 : 1), G.n)}/{G.n}</span><span className="fod-estreito">Vira <Mini face={vira} /> Manilha: <b>{nomeValor(G.manilha)}</b></span></>}
      nAdv={outros.length}
      adv={outros.map((p) => {
        const abertas = (G.maos[p] ?? []).filter((c) => c !== 'x');
        return (
          <Assento key={p} p={p} nome={nome(p) + (p === G.dealer && entrou(p) ? ' (D)' : '')} fora={!vivo(p)} vez={!fim && ctx.currentPlayer === p}
            sub={vivo(p) ? <Vidas n={G.vidas[p]} /> : 'eliminado'}>
            {abertas.length > 0 && <Mini face={faceDe(abertas[0])} />}
            {entrou(p) && <span>{meta(p)}{fim && G.perdas[p] ? <b className="fod-perda"> −{G.perdas[p]}</b> : null}</span>}
          </Assento>
        );
      })}
      centro={(
        <div className="mb-papel fod-centro">
          <div className="fod-vira fod-largo">
            <CartaMesa key={`${G.rodada}-${G.vira}`} face={vira} vira titulo={`Vira: ${nomeCarta(vira)}`} />
            <span>Manilha:<br /><b>{nomeValor(G.manilha)}</b></span>
            <span className="fod-naipes" title="Naipe da manilha, do mais fraco ao mais forte" aria-label="Força da manilha: ouros, espadas, copas, paus">{SIMBOLO.diamond}{SIMBOLO.spade}{SIMBOLO.heart}{SIMBOLO.club}</span>
          </div>
          <div className="fod-vaza">
            {(G.fechada || G.etapa === 'jogando' ? G.jogam : []).map((p) => {
              const j = G.vaza.find((x) => x.p === p);
              return (
                <div key={p}>
                  {j ? <CartaMesa key={j.c} id={j.c} face={faceDe(j.c)} de={assento(p)} marca={levou === p ? 'venceu' : undefined} apagada={(!!levou && levou !== p) || anulada} />
                    : <span className="mb-vaga" data-vez={(!G.fechada && ctx.currentPlayer === p) || undefined} />}
                  <small>{p === eu ? 'Você' : nome(p)}</small>
                </div>
              );
            })}
            {G.etapa === 'apostando' && <p className="fod-soma"><b>{soma}</b> de {G.n} vaza{G.n > 1 ? 's' : ''} apostada{soma === 1 ? '' : 's'}</p>}
          </div>
          {anulada && <p className="fod-nota">Vaza anulada: cartas iguais se anularam.</p>}
        </div>
      )}
      mao={(
        <Mao grande de={assento(G.dealer)} sel={escolhida ? [escolhida] : []} dica={dica} vazia={vivo(eu) ? 'Sem cartas nesta rodada.' : 'Você foi eliminado e está assistindo.'}
          eu={<Eu p={eu} nome={nome(eu)} vez={minha && !fim}>{vivo(eu) && <Vidas n={G.vidas[eu]} />} {meta(eu)}{fim && G.perdas[eu] ? <b className="fod-perda"> −{G.perdas[eu]}</b> : null}</Eu>}
          itens={mao.map((c) => ({ id: c, face: faceDe(c), titulo: c === 'x' ? 'Sua carta (oculta)' : undefined, marca: c !== 'x' && forca(c, G.manilha) >= 100 ? 'ouro' : undefined }))}
          onToque={minhaJogada ? (c, direto) => (direto || sel === c ? jogar(c) : setSel(c)) : undefined} />
      )}
      base={(
        <>
          {minhaAposta && (
            <div className="fod-apostas">
              <span>Quantas vazas você fará?{ultimo && G.n >= soma ? ` Não pode ser ${G.n - soma} (a soma não pode fechar).` : ''}</span>
              {Array.from({ length: G.n + 1 }, (_, v) => (
                <button key={v} type="button" className="mb-btn mb-btn--papel" disabled={ultimo && soma + v === G.n} title={ultimo && soma + v === G.n ? 'A soma não pode fechar' : undefined} onClick={() => moves.apostar(v)}>{v}</button>
              ))}
            </div>
          )}
          {minhaJogada && <button type="button" className="mb-btn mb-btn--jogar" disabled={!escolhida} onClick={() => escolhida && jogar(escolhida)}>{escolhida ? `Jogar ${curta(faceDe(escolhida))}` : 'Jogar carta'}</button>}
          {fim && minha && <button type="button" className="mb-btn mb-btn--jogar" onClick={() => moves.continuar()}>Próxima rodada</button>}
          {fim && !minha && !ctx.gameover && <span className="mb-lance">Aguardando {nome(ctx.currentPlayer)} começar a próxima rodada.</span>}
        </>
      )} />
  );
}
