import type { UnstableState } from '../../../games/unstable/game';
import { def } from '../../../games/unstable/cartas';
import { Carta, Face } from './Carta';

type Moves = Record<string, (...a: any[]) => void>;

/** Escolha pendente (G.pendente): quem escolhe ve as opcoes; os outros veem o aviso. */
export function Escolha({ G, eu, nome, moves }: { G: UnstableState; eu?: string; nome: (p: string) => string; moves: Moves }) {
  const pe = G.pendente!;
  const minha = pe.jogador === eu;
  const rotulo = (v: string) => (v === 'sim' ? 'Sim' : v === 'nao' ? 'Não' : v);
  return (
    <section className="un-painel un-escolha" data-tipo={pe.tipo} data-minha={minha || undefined} aria-label="Escolha pendente">
      <h3 className="un-painel__tit">{minha ? 'Sua escolha' : `${nome(pe.jogador)} está escolhendo`}</h3>
      <p className="un-painel__txt">{pe.texto}</p>
      {minha && (
        <>
          {pe.tipo === 'confirmar' && (
            <div className="un-btns">
              {pe.opcoes.map((v) => <button key={v} type="button" className="un-btn" onClick={() => moves.escolher(v)} data-dica={v === 'nao' ? 'Recusar' : 'Confirmar o efeito'}>{rotulo(v)}</button>)}
            </div>
          )}
          {pe.tipo === 'jogador' && (
            <div className="un-btns">
              {pe.opcoes.map((p) => <button key={p} type="button" className="un-btn" onClick={() => moves.escolher(p)} data-dica={`Escolher ${nome(p)}`}>{p === eu ? 'Você' : nome(p)}</button>)}
            </div>
          )}
          {pe.tipo === 'carta' && <p className="un-dica">Clique numa carta destacada nos estábulos.</p>}
          {(pe.tipo === 'mao' || pe.tipo === 'lista' || pe.tipo === 'carta') && (
            <div className="un-lista">
              {pe.opcoes.map((id, i) => (
                <Carta key={`${id}-${i}`} id={id} zona="lista" opcao onClick={id === '?' ? undefined : () => moves.escolher(id)} dica={`Escolher ${id === '?' ? 'carta' : def(id)?.nome}`} />
              ))}
            </div>
          )}
          {pe.podePular && (
            <div className="un-btns">
              <button type="button" className="un-btn un-btn--sec" onClick={() => moves.pular()} data-dica="Não usar este efeito opcional">Pular</button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

/** Janela de resposta (G.resposta): carta jogada, cadeia de respostas e botoes para quem pode responder. */
export function Resposta({ G, eu, nome, moves }: { G: UnstableState; eu?: string; nome: (p: string) => string; moves: Moves }) {
  const j = G.resposta!;
  const posso = !!eu && j.aguardando.includes(eu);
  const instants = eu ? G.maos[eu].filter((id) => id !== '?' && def(id)?.tipo === 'instant') : [];
  const t = def(j.carta)?.tipo;
  const cancelada = j.cadeia.length % 2 === 1;
  return (
    <section className="un-painel un-resposta" data-cadeia={j.cadeia.length} data-cancelada={cancelada || undefined} data-minha={posso || undefined} aria-label="Janela de resposta">
      <h3 className="un-painel__tit">{nome(j.jogador)} jogou {def(j.carta)?.nome}{(t === 'upgrade' || t === 'downgrade') && j.destino !== j.jogador ? ` no estábulo de ${nome(j.destino)}` : ''}</h3>
      <div className="un-resposta__cadeia">
        <Carta id={j.carta} zona="resposta" />
        {j.cadeia.map((c, i) => (
          <div key={c.carta} className="un-resposta__elo" data-elo={i}>
            <Carta id={c.carta} zona="resposta" />
            <small>{nome(c.jogador)}</small>
          </div>
        ))}
      </div>
      <p className="un-painel__txt">
        {cancelada ? 'Situação: a carta será cancelada.' : 'Situação: a carta vai resolver.'}{' '}
        {j.aguardando.length ? `Aguardando: ${j.aguardando.map((p) => (p === eu ? 'você' : nome(p))).join(', ')}.` : ''}
      </p>
      {posso && (
        <div className="un-btns">
          {instants.map((id) => (
            <button key={id} type="button" className="un-btn un-btn--resposta" onClick={() => moves.responder(id)} data-dica={cancelada ? 'Responder: anula a Instantânea anterior' : 'Impedir a carta jogada'}>
              <span className="un-btn__mini"><Face id={id} /></span>{def(id)?.nome}!
            </button>
          ))}
          <button type="button" className="un-btn un-btn--sec" onClick={() => moves.passarResposta()} data-dica="Deixar como está">Passar</button>
        </div>
      )}
    </section>
  );
}
