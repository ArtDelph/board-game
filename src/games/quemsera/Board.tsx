import { useEffect, useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import type { QuemSeraState } from '../../../games/quemsera/game';
import { PERGUNTAS, PERSONAGENS, pergunta } from '../../../games/quemsera/personagens';
import { Assentos, Mesa, nomeDe, useSomAoMudar } from '../festa/Mesa';
import { Rosto } from './Rosto';
import '../festa/novos.css';
import './quemsera.css';

const GRUPOS = [...new Set(PERGUNTAS.map((q) => q.grupo))];

export function QuemSeraBoard({ G, ctx, moves, playerID: eu, matchData }: BoardProps<QuemSeraState>) {
  const nome = nomeDe(matchData);
  const fim = ctx.gameover as { winner: string } | undefined;
  const faltam = !!matchData?.some((m) => !m.name);
  const comecou = Object.keys(G.segredos).length > 0;
  const minha = comecou && !fim && !faltam && eu === ctx.currentPlayer;
  const [baixos, setBaixos] = useState<number[]>([]);
  const [palpitando, setPalpitando] = useState(false);
  const [alvo, setAlvo] = useState<number | null>(null);
  useEffect(() => { if (!comecou) setBaixos([]); }, [comecou]);
  useEffect(() => { if (!minha) { setPalpitando(false); setAlvo(null); } }, [minha]);
  useSomAoMudar(G.historico.length, fim ? 'skVitoria' : 'virar');

  const meus = G.historico.filter((l) => l.p === eu);
  const segredo = eu != null ? G.segredos[eu] : undefined;
  const rival = G.segredos[eu === '1' ? '0' : '1'];
  const abaixar = () => setBaixos(PERSONAGENS.map((x, i) => i).filter((i) => baixos.includes(i) || meus.some((l) => l.q && pergunta(l.q)!.teste(PERSONAGENS[i]) !== l.sim)));
  const tocar = (i: number) => {
    if (palpitando) setAlvo(i);
    else setBaixos((b) => (b.includes(i) ? b.filter((v) => v !== i) : [...b, i]));
  };

  const status = fim ? (fim.winner === eu ? 'Você venceu!' : `${nome(fim.winner)} venceu`)
    : faltam ? 'Esperando o outro jogador'
    : !comecou ? 'Tudo pronto para o sorteio'
    : !minha ? `Vez de ${nome(ctx.currentPlayer)}`
    : palpitando ? 'Toque no seu palpite' : 'Sua vez: pergunte ou dê um palpite';

  const ultima = G.historico[G.historico.length - 1];

  return (
    <Mesa titulo="Cara a Cara" status={status}>
      <Assentos ids={['0', '1']} nome={nome} eu={eu} vez={fim || !comecou ? null : ctx.currentPlayer} />

      {!comecou ? (
        <section className="fs-cartao fs-comecar">
          <p>Cada um recebe um personagem secreto. Descubra o do outro com perguntas de sim ou não.</p>
          {eu === ctx.currentPlayer ? <button type="button" className="ft-btn" disabled={faltam} onClick={() => moves.comecar()}>Começar</button> : <p className="fs-mudo">{nome(ctx.currentPlayer)} começa o jogo.</p>}
        </section>
      ) : (
        <div className="qs-mesa" data-eu={(eu != null && !fim) || undefined}>
          {ultima?.q && (
            <p className="qs-ultima" key={G.historico.length} role="status">
              <span>{ultima.p === eu ? 'Você perguntou' : `${nome(ultima.p)} perguntou`}: {pergunta(ultima.q)!.texto}</span> <b data-sim={String(ultima.sim)}>{ultima.sim ? 'Sim' : 'Não'}</b>
            </p>
          )}
          <div className="qs-segredos">
            {segredo != null && segredo >= 0 && <figure><Rosto x={PERSONAGENS[segredo]} i={segredo} /><figcaption>Seu personagem<strong>{PERSONAGENS[segredo].nome}</strong></figcaption></figure>}
            {fim && rival >= 0 && <figure><Rosto x={PERSONAGENS[rival]} i={rival} /><figcaption>{eu != null ? 'O do outro' : 'O segundo'}<strong>{PERSONAGENS[rival].nome}</strong></figcaption></figure>}
          </div>

          <ul className="qs-grade" aria-label="Personagens">
            {PERSONAGENS.map((x, i) => (
              <li key={x.nome}>
                <button type="button" className="qs-carta" data-baixo={baixos.includes(i) || undefined} data-alvo={alvo === i || undefined} aria-pressed={baixos.includes(i)} onClick={() => tocar(i)}>
                  <Rosto x={x} i={i} /><span>{x.nome}</span>
                </button>
              </li>
            ))}
          </ul>

          {eu != null && !fim && (
            <div className="fs-btns qs-botoes">
              <button type="button" className="ft-btn ft-btn--sec" disabled={!meus.length} onClick={abaixar}>Abaixar pelas respostas</button>
              <button type="button" className="ft-btn ft-btn--sec" disabled={!baixos.length} onClick={() => setBaixos([])}>Levantar todos</button>
              <button type="button" className="ft-btn" disabled={!minha} aria-pressed={palpitando} onClick={() => { setPalpitando(!palpitando); setAlvo(null); }}>{palpitando ? 'Cancelar palpite' : 'Dar palpite'}</button>
              {alvo != null && <button type="button" className="ft-btn ft-btn--verm" onClick={() => moves.palpitar(alvo)}>É {PERSONAGENS[alvo].nome}! (errar perde)</button>}
              <span className="fs-mudo">{PERSONAGENS.length - baixos.length} de pé</span>
            </div>
          )}

          {eu != null && !fim && !palpitando && (
            <section className="fs-cartao qs-perguntas" aria-label="Perguntas">
              {GRUPOS.map((g) => (
                <fieldset key={g}>
                  <legend>{g}</legend>
                  {PERGUNTAS.filter((q) => q.grupo === g).map((q) => {
                    const feita = meus.find((l) => l.q === q.id);
                    return (
                      <button key={q.id} type="button" title={q.texto} aria-label={q.texto} data-sim={feita ? String(feita.sim) : undefined} disabled={!minha || !!feita} onClick={() => moves.perguntar(q.id)}>
                        {q.rotulo}{feita && <b>{feita.sim ? ' sim' : ' não'}</b>}
                      </button>
                    );
                  })}
                </fieldset>
              ))}
            </section>
          )}

          {G.historico.length > 0 && (
            <ol className="fs-cartao qs-historico" aria-label="Histórico" reversed>
              {[...G.historico].reverse().map((l, k) => (
                <li key={G.historico.length - k} data-assento={l.p}>
                  <strong>{nome(l.p)}:</strong> {l.q ? `${pergunta(l.q)!.texto} ${l.sim ? 'Sim' : 'Não'}` : `É ${PERSONAGENS[l.palpite!].nome}? ${l.certo ? 'Acertou' : 'Errou'}`}
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </Mesa>
  );
}
