import { useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { jogaveis, forca, naipeDe, dupla, type SuecaState } from '../../../games/sueca/game';
import { NOME_NAIPE, curta, faceDe, type Naipe } from '../baralho/Carta';
import { Mini } from '../baralho/CartaMesa';
import { Mao } from '../baralho/Mao';
import { Assento, Eu, Mesa, VazaCruz, nomeDe } from '../baralho/Mesa';
import { assento, useRecolheVaza } from '../baralho/voo';
import './sueca.css';

const ordNaipe = ['club', 'heart', 'spade', 'diamond'];

export function SuecaBoard({ G, ctx, moves, playerID, matchData }: BoardProps<SuecaState>) {
  const [sel, setSel] = useState<string | null>(null);
  const nome = nomeDe(matchData);
  const eu = playerID ?? '0';
  const porRel = (r: number) => String((Number(eu) + r) % 4);
  const jogando = G.etapa === 'jogando';
  const minha = !!playerID && ctx.currentPlayer === playerID && !ctx.gameover;
  const minhaJogada = minha && jogando;
  const mao = [...(G.maos[eu] ?? [])].filter((c) => c !== 'x').sort((a, b) => ordNaipe.indexOf(naipeDe(a)) - ordNaipe.indexOf(naipeDe(b)) || forca(b) - forca(a));
  const ok = minhaJogada ? jogaveis(G, eu) : [];
  const escolhida = minhaJogada && sel && ok.includes(sel) ? sel : null;
  const levou = G.fechada ? G.vencedorVaza : null;
  useRecolheVaza(G.vaza.map((j) => j.c), levou);
  const jogar = (c: string) => { moves.jogar(c); setSel(null); };

  const saida = !G.fechada && G.vaza[0] ? (naipeDe(G.vaza[0].c) as Naipe) : null;
  const status = ctx.gameover ? `Fim de jogo: ${nome(ctx.gameover.winner)} e ${nome(String(Number(ctx.gameover.winner) + 2))} venceram!`
    : !jogando ? `Fim da mão: ${G.pontos[0]} x ${G.pontos[1]} pontos`
    : minha ? (levou === eu ? 'Você levou a vaza. Comece outra' : !saida ? 'Sua vez: abra a vaza' : ok.some((c) => naipeDe(c) === saida) ? `Sua vez: siga ${NOME_NAIPE[saida]}` : `Sua vez: sem ${NOME_NAIPE[saida]}, jogue qualquer uma`)
    : levou ? `${nome(levou)} levou a vaza e joga` : `Vez de ${nome(ctx.currentPlayer)}`;
  const trunfo = faceDe(G.trunfoCarta);
  const meu = dupla(eu), deles = 1 - meu;
  const times = playerID ? (['Nós', 'Eles'] as const) : ([0, 1].map((d) => `${nome(String(d))} e ${nome(String(d + 2))}`));
  const dica = !minhaJogada ? '' : escolhida ? 'Toque de novo para jogar.' : saida ? (ok.some((c) => naipeDe(c) === saida) ? `Siga o naipe: ${NOME_NAIPE[saida]}.` : 'Você não tem o naipe: jogue qualquer carta.') : 'Você abre a vaza: jogue qualquer carta.';

  return (
    <Mesa classe="sueca" titulo="Sueca" status={status} minha={minha}
      info={(
        <>
          <span className="sueca-trunfo">Trunfo: <b>{NOME_NAIPE[trunfo.naipe!]}</b> <Mini face={trunfo} marca="ouro" /></span>
          <span>Vaza {Math.min(G.vazas + (G.fechada ? 0 : 1), 10)}/10</span>
        </>
      )}
      nAdv={3}
      adv={[1, 2, 3].map(porRel).map((p) => (
        <Assento key={p} p={p} nome={nome(p)} n={G.maos[p]?.length ?? 0} vez={jogando && ctx.currentPlayer === p} parceiro={dupla(p) === meu} />
      ))}
      centro={(
        <>
          {jogando
            ? <div className="mb-papel"><VazaCruz jogadas={G.vaza} eu={eu} ordem={ctx.playOrder} vez={ctx.currentPlayer} vencedor={levou} nome={nome} /></div>
            : (
              <div className="mb-papel mb-fim">
                <h2>{G.ganho[0] === G.ganho[1] ? 'Empate: ninguém pontua.' : `Dupla ${nome(G.ganho[0] > G.ganho[1] ? '0' : '1')} e ${nome(G.ganho[0] > G.ganho[1] ? '2' : '3')} ganha ${Math.max(...G.ganho)} vitória(s).`}</h2>
              </div>
            )}
          <table className="mb-papel mb-tabela sueca-placar">
            <thead><tr><th /><th>Mão</th><th title={`Vitórias (até ${G.alvo})`}>Jogo</th></tr></thead>
            <tbody>
              {[meu, deles].map((d, i) => <tr key={d}><td title={`${nome(String(d))} e ${nome(String(d + 2))}`}>{times[playerID ? i : d]}</td><td>{G.pontos[d]}</td><td><b>{G.placar[d]}</b>/{G.alvo}</td></tr>)}
            </tbody>
          </table>
        </>
      )}
      mao={(
        <Mao de={assento(G.dealer)} sel={escolhida ? [escolhida] : []} eu={<Eu p={eu} nome={nome(eu)} vez={minhaJogada} />} dica={dica}
          itens={mao.map((c) => ({ id: c, face: faceDe(c), ok: minhaJogada ? ok.includes(c) : undefined, motivo: saida ? `Você tem ${NOME_NAIPE[saida]}: precisa seguir o naipe.` : undefined }))}
          onToque={minhaJogada ? (c, direto) => (direto || sel === c ? jogar(c) : setSel(c)) : undefined} vazia={playerID ? 'Mão encerrada.' : 'Você está assistindo.'} />
      )}
      base={(
        <>
          {minhaJogada && <button type="button" className="mb-btn mb-btn--jogar" disabled={!escolhida} onClick={() => escolhida && jogar(escolhida)}>{escolhida ? `Jogar ${curta(faceDe(escolhida))}` : 'Jogar carta'}</button>}
          {!jogando && minha && <button type="button" className="mb-btn mb-btn--jogar" onClick={() => moves.continuar()}>Próxima mão</button>}
          {!jogando && !minha && !ctx.gameover && <span className="mb-lance">Aguardando {nome(ctx.currentPlayer)} começar a próxima mão.</span>}
        </>
      )} />
  );
}
