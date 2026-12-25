import { useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { jogaveis, forca, naipeDe, valorCarta, DIRECOES, direcao, type CopasState } from '../../../games/copas/game';
import { NOME_NAIPE, curta, faceDe, type Naipe } from '../baralho/Carta';
import { Mao } from '../baralho/Mao';
import { Assento, Eu, Mesa, VazaCruz, nomeDe } from '../baralho/Mesa';
import { assento, useRecolheVaza } from '../baralho/voo';
import './copas.css';

const ordNaipe = ['club', 'heart', 'spade', 'diamond'];
/** De qual lado chegam as cartas do passe (contrário da direção). */
const VEM_DE = [3, 1, 2, 2];

export function CopasBoard({ G, ctx, moves, playerID, matchData }: BoardProps<CopasState>) {
  const [sel, setSel] = useState<string[]>([]);
  const nome = nomeDe(matchData);
  const eu = playerID ?? '0';
  const porRel = (r: number) => String((Number(eu) + r) % 4);
  const minha = !!playerID && ctx.currentPlayer === playerID && !ctx.gameover;
  const minhaJogada = minha && G.etapa === 'jogando';
  const passando = minha && G.etapa === 'passe';
  const fim = G.etapa === 'fim';
  const mao = [...(G.maos[eu] ?? [])].filter((c) => c !== 'x').sort((a, b) => ordNaipe.indexOf(naipeDe(a)) - ordNaipe.indexOf(naipeDe(b)) || forca(b) - forca(a));
  const ok = minhaJogada ? jogaveis(G, eu) : [];
  const dir = DIRECOES[direcao(G.rodada)];
  const escolhidas = sel.filter((c) => mao.includes(c));
  const escolhida = minhaJogada && ok.includes(escolhidas[0]) ? escolhidas[0] : null;
  const levou = G.fechada ? G.vencedorVaza : null;
  useRecolheVaza(G.vaza.map((j) => j.c), levou);
  const jogar = (c: string) => { moves.jogar(c); setSel([]); };
  const tocar = (c: string, direto: boolean) => {
    if (passando) setSel(escolhidas.includes(c) ? escolhidas.filter((x) => x !== c) : [...escolhidas, c]);
    else if (direto || escolhida === c) jogar(c);
    else setSel([c]);
  };

  const abre = G.fechada || G.vaza.length === 0;
  const saida = !abre ? (naipeDe(G.vaza[0].c) as Naipe) : null;
  const status = ctx.gameover ? `Fim de jogo: ${(ctx.gameover.vencedores as string[]).map(nome).join(' e ')} venceu!`
    : fim ? (G.lua ? `${nome(G.lua)} atirou na lua! Os outros somam 26.` : 'Fim da mão')
    : G.etapa === 'passe' ? (minha ? `Escolha 3 cartas para passar (${dir})` : `${nome(ctx.currentPlayer)} escolhe as cartas (${dir})`)
    : minha ? (levou === eu ? 'Você levou a vaza. Comece outra' : !saida ? 'Sua vez: abra a vaza' : ok.some((c) => naipeDe(c) === saida) ? `Sua vez: siga ${NOME_NAIPE[saida]}` : `Sua vez: sem ${NOME_NAIPE[saida]}, descarte outra`)
    : levou ? `${nome(levou)} levou a vaza e joga` : `Vez de ${nome(ctx.currentPlayer)}`;
  const novas = G.etapa === 'jogando' && G.vazas === 0 ? (G.recebidas[eu] ?? []) : [];
  const motivo = (c: string) => {
    if (abre) return G.vazas === 0 ? 'A mão começa com o 2 de Paus.' : 'Copas ainda não foram quebradas: abra com outro naipe.';
    if (mao.some((x) => naipeDe(x) === saida)) return `Você tem ${NOME_NAIPE[saida!]}: precisa seguir o naipe.`;
    return valorCarta(c) > 0 ? 'Na primeira vaza não pode descartar pontos.' : undefined;
  };
  const dica = passando ? (escolhidas.length === 3 ? 'Pronto: confirme o passe.' : `Faltam ${3 - escolhidas.length}.`)
    : minhaJogada ? (escolhida ? 'Toque de novo para jogar.' : saida ? (ok.some((c) => naipeDe(c) === saida) ? `Siga o naipe: ${NOME_NAIPE[saida]}.` : 'Você não tem o naipe: descarte outra carta.') : 'Você abre a vaza.')
    : novas.length ? 'As cartas com contorno vieram no passe.' : '';
  const pts = (p: string) => (fim ? G.ganho[p] : G.mao[p]);

  return (
    <Mesa classe="copas" titulo="Copas" status={status} minha={minha}
      info={<><span>Copas {G.quebrada ? 'quebradas' : 'ainda não quebradas'}</span><span>Vaza {Math.min(G.vazas + (G.fechada ? 0 : 1), 13)}/13</span></>}
      nAdv={3}
      adv={[1, 2, 3].map(porRel).map((p) => (
        <Assento key={p} p={p} nome={nome(p)} n={G.maos[p]?.length ?? 0} vez={!fim && ctx.currentPlayer === p} sub={`${pts(p)} pts`} />
      ))}
      centro={(
        <>
          {!fim && <div className="mb-papel"><VazaCruz jogadas={G.vaza} eu={eu} ordem={ctx.playOrder} vez={G.etapa === 'jogando' ? ctx.currentPlayer : undefined} vencedor={levou} nome={nome} /></div>}
          <table className="mb-papel mb-tabela copas-placar" title={`A partida acaba quando alguém chega a ${G.alvo}. Vence quem tiver menos.`}>
            <thead><tr><th>Até {G.alvo}</th>{fim && <th>Mão</th>}<th>Total</th></tr></thead>
            <tbody>{ctx.playOrder.map((p) => <tr key={p}><td>{nome(p)}</td>{fim && <td>+{G.ganho[p]}</td>}<td>{G.total[p]}</td></tr>)}</tbody>
          </table>
        </>
      )}
      mao={(
        <Mao de={assento(porRel(VEM_DE[direcao(G.rodada)]))} sel={passando ? escolhidas : escolhida ? [escolhida] : []} dica={dica} vazia={playerID ? 'Mão encerrada.' : 'Você está assistindo.'}
          eu={<Eu p={eu} nome={nome(eu)} vez={minha && !fim}>{pts(eu)} pts</Eu>}
          itens={mao.map((c) => ({
            id: c, face: faceDe(c), marca: novas.includes(c) && !minhaJogada ? 'ouro' : undefined,
            ok: minhaJogada ? ok.includes(c) : passando && escolhidas.length === 3 ? escolhidas.includes(c) : undefined,
            motivo: passando ? 'Já escolheu 3. Toque numa escolhida para trocar.' : minhaJogada ? motivo(c) : undefined,
          }))}
          onToque={minhaJogada || passando ? tocar : undefined} />
      )}
      base={(
        <>
          {passando && <button type="button" className="mb-btn mb-btn--jogar" disabled={escolhidas.length !== 3} onClick={() => { moves.passar(escolhidas); setSel([]); }}>Passar 3 cartas ({escolhidas.length}/3)</button>}
          {minhaJogada && <button type="button" className="mb-btn mb-btn--jogar" disabled={!escolhida} onClick={() => escolhida && jogar(escolhida)}>{escolhida ? `Jogar ${curta(faceDe(escolhida))}` : 'Jogar carta'}</button>}
          {fim && minha && <button type="button" className="mb-btn mb-btn--jogar" onClick={() => moves.continuar()}>Próxima mão</button>}
          {fim && !minha && !ctx.gameover && <span className="mb-lance">Aguardando {nome(ctx.currentPlayer)} começar a próxima mão.</span>}
        </>
      )} />
  );
}
