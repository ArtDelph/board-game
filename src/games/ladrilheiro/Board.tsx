import { useEffect, useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { motion } from 'motion/react';
import { CHAO, CORES, MARCA, cabe, corDaCasa, type Jogador, type LadrilheiroState } from '../../../games/ladrilheiro/game';
import { Mesa, Placar, nomeDe, useSomAoMudar } from '../festa/Mesa';
import { Ladrilho, Marca } from './Pecas';
import './ladrilheiro.css';

interface Alvos { linhas: number[]; aoEscolher: (linha: number) => void }

/** Linhas de preparo, mosaico e chão de um jogador. Com `alvos`, as linhas válidas viram botões. */
function Quadro({ j, alvos, mini }: { j: Jogador; alvos?: Alvos; mini?: boolean }) {
  const Linha = mini ? 'div' : 'button';
  const botao = (l: number, rotulo: string) => (mini ? {} : { type: 'button' as const, disabled: !alvos?.linhas.includes(l), onClick: () => alvos?.aoEscolher(l), 'aria-label': rotulo, 'data-alvo': alvos?.linhas.includes(l) || undefined });
  const linhaDe = (l: number) => {
    const f = j.linhas[l];
    return f.cor === null ? `Linha ${l + 1}, vazia` : `Linha ${l + 1}, ${f.n} de ${l + 1} ${CORES[f.cor]}`;
  };
  return (
    <div className="lq-quadro" data-mini={mini || undefined}>
      {[0, 1, 2, 3, 4].map((l) => (
        <div key={l} className="lq-fileira">
          <Linha className="lq-linha" {...botao(l, linhaDe(l))}>
            {Array.from({ length: l + 1 }, (_, i) => {
              const cheia = i >= l + 1 - j.linhas[l].n;
              return <span key={i} className="lq-casa">{cheia && <motion.span key={j.linhas[l].cor} initial={{ scale: 0.4 }} animate={{ scale: 1 }}><Ladrilho cor={j.linhas[l].cor!} /></motion.span>}</span>;
            })}
          </Linha>
          <span className="lq-seta" aria-hidden="true">›</span>
          <div className="lq-mosaico">
            {[0, 1, 2, 3, 4].map((c) => {
              const posto = j.mosaico[l * 5 + c], cor = corDaCasa(l, c);
              return (
                <span key={c} className="lq-casa" data-fantasma={!posto || undefined} role="img" aria-label={`${CORES[cor]}${posto ? ', assentado' : ''}`}>
                  {posto ? <motion.span initial={{ scale: 1.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}><Ladrilho cor={cor} /></motion.span> : <Ladrilho cor={cor} />}
                </span>
              );
            })}
          </div>
        </div>
      ))}
      <Linha className="lq-chao" {...botao(-1, `Chão, ${j.chao.length} ocupadas`)}>
        {CHAO.map((v, i) => (
          <span key={i} className="lq-casa">
            {j.chao[i] === undefined ? <small>-{v}</small> : j.chao[i] === MARCA ? <Marca /> : <Ladrilho cor={j.chao[i]} />}
          </span>
        ))}
      </Linha>
    </div>
  );
}

export function LadrilheiroBoard({ G, ctx, moves, playerID: eu, matchData }: BoardProps<LadrilheiroState>) {
  const nome = nomeDe(matchData);
  const [sel, setSel] = useState<{ fonte: number; cor: number } | null>(null);
  useEffect(() => setSel(null), [G.turnos]);
  const fim = ctx.gameover as { vencedores?: string[] } | undefined;
  const faltam = !!matchData?.some((m) => !m.name);
  const minha = !fim && !faltam && eu === ctx.currentPlayer;
  const eueu = eu != null ? G.jog[eu] : undefined;
  useSomAoMudar(G.turnos, fim ? 'skVitoria' : 'virar');

  const status = fim
    ? eu != null && fim.vencedores?.includes(eu) ? (fim.vencedores.length > 1 ? 'Vitória dividida!' : 'Você venceu!') : `Venceu ${fim.vencedores?.map(nome).join(' e ')}`
    : faltam ? 'Esperando os outros jogadores'
    : minha ? (sel ? 'Escolha a linha (ou o chão)' : 'Sua vez: pegue uma cor') : `Vez de ${nome(ctx.currentPlayer)}`;

  const alvos: Alvos | undefined = minha && sel && eueu
    ? { linhas: [-1, 0, 1, 2, 3, 4].filter((l) => cabe(eueu, l, sel.cor)), aoEscolher: (l) => { moves.pegar(sel.fonte, sel.cor, l); setSel(null); } }
    : undefined;

  const pecas = (fonte: number, lista: number[]) => lista.map((cor, i) => (
    <motion.button key={`${G.rodada}-${i}-${cor}`} type="button" className="lq-pega" disabled={!minha} initial={{ scale: 0 }} animate={{ scale: 1 }}
      data-sel={(sel?.fonte === fonte && sel.cor === cor) || undefined} aria-pressed={sel?.fonte === fonte && sel.cor === cor}
      aria-label={`${CORES[cor]} ${fonte < 0 ? 'no centro' : `na fábrica ${fonte + 1}`}`}
      onClick={() => setSel(sel?.fonte === fonte && sel.cor === cor ? null : { fonte, cor })}>
      <Ladrilho cor={cor} />
    </motion.button>
  ));

  const outros = ctx.playOrder.filter((p) => p !== eu);
  const u = G.ultima;
  const r = G.relatorio;

  return (
    <Mesa titulo="Ladrilheiro" status={status} extra={`Rodada ${G.rodada}`}>
      <ul className="lq-outros" aria-label="Adversários">
        {outros.map((p) => (
          <li key={p} data-assento={p} data-vez={(!fim && p === ctx.currentPlayer) || undefined}>
            <p><strong>{nome(p)}</strong> <b>{G.jog[p].pontos}</b></p>
            <Quadro j={G.jog[p]} mini />
          </li>
        ))}
      </ul>
      {fim ? <Placar pontos={Object.fromEntries(ctx.playOrder.map((p) => [p, G.jog[p].pontos]))} nome={nome} /> : (
        <section className="lq-mercado" aria-label="Fábricas e centro">
          <div className="lq-fabricas">
            {G.fabricas.map((f, i) => <div key={i} className="lq-fabrica" data-vazia={!f.length || undefined}>{pecas(i, f)}</div>)}
          </div>
          <div className="lq-centro">
            <span className="lq-rotulo">Centro</span>
            {G.marcaNoCentro && <span className="lq-marca" role="img" aria-label="Marcador de 1º jogador"><Marca /></span>}
            {pecas(-1, G.centro)}
          </div>
        </section>
      )}
      {eu != null && eueu && (
        <section className="lq-eu" data-assento={eu} data-vez={minha || undefined} aria-label="Seu mosaico">
          <p><strong>{nome(eu)}</strong> <b>{eueu.pontos} {eueu.pontos === 1 ? 'ponto' : 'pontos'}</b></p>
          <Quadro j={eueu} alvos={alvos} />
        </section>
      )}
      <div className="lq-rodape">
        {u && <p>{nome(u.p)} pegou {u.qtd} {u.qtd === 1 ? 'ladrilho' : 'ladrilhos'} ({CORES[u.cor]}) {u.linha < 0 ? 'para o chão' : `para a linha ${u.linha + 1}`}.</p>}
        {r && <p>Última rodada: {ctx.playOrder.map((p) => `${nome(p)} +${r[p].ganho}${r[p].perda ? ` −${r[p].perda}` : ''}`).join(' · ')}</p>}
        {G.fim && <p>Bônus do mosaico: {ctx.playOrder.map((p) => `${nome(p)} +${G.fim!.bonus[p]}`).join(' · ')}</p>}
      </div>
    </Mesa>
  );
}
