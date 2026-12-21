import { respostaOk, type Evento, type UnstableOficialState } from '../../../games/unstable-oficial/game';
import { def } from '../../../games/unstable-oficial/cartas';
import { Carta, Face } from './Carta';

type Moves = Record<string, (...a: any[]) => void>;

/** Carta que vale como resposta agora (mesmo predicado do motor, respostaOk). Frankencorn (no estabulo) responde a carta jogada por outro. */
export function respostaValida(G: UnstableOficialState, id: string, eu?: string) {
  const j = G.resposta;
  if (!j || !eu || id === '?' || !def(id)) return false;
  if (def(id).passivos?.includes('respFrank')) return G.estabulos[eu]?.includes(id) && !j.evento && !j.cadeia.length && j.jogador !== eu;
  return respostaOk(G, eu, id);
}

const MOTIVO = { roubar: 'ROUBAR', sacrificar: 'SACRIFICAR', destruir: 'DESTRUIR' } as const;
function textoEvento(e: Evento, nome: (p: string) => string) {
  const c = def(e.carta)?.nome ?? e.carta;
  if (e.tipo === 'roubar') return `${nome(e.destino ?? e.jogador)} tenta ROUBAR ${c} de ${nome(e.de)}`;
  if (e.tipo === 'morte') return `${MOTIVO[e.motivo ?? 'destruir']} ${c} (estábulo de ${nome(e.de)})`;
  return `Início do turno de ${nome(e.jogador)}`;
}

/** Escolha pendente (G.pendente): quem escolhe ve as opcoes; os outros veem o aviso. */
export function Escolha({ G, eu, nome, moves }: { G: UnstableOficialState; eu?: string; nome: (p: string) => string; moves: Moves }) {
  const pe = G.pendente!;
  const minha = pe.jogador === eu;
  const rotulo = (v: string) => (v === 'sim' ? 'Sim' : v === 'nao' ? 'Não' : v);
  return (
    <section className="uo-painel uo-escolha" data-tipo={pe.tipo} data-minha={minha || undefined} aria-label="Escolha pendente">
      <h3 className="uo-painel__tit">{minha ? 'Sua escolha' : `${nome(pe.jogador)} está escolhendo`}</h3>
      <p className="uo-painel__txt">{pe.texto}</p>
      {minha && (
        <>
          {pe.tipo === 'confirmar' && (
            <div className="uo-btns">
              {pe.opcoes.map((v) => <button key={v} type="button" className="uo-btn" onClick={() => moves.escolher(v)} data-dica={v === 'nao' ? 'Recusar' : /^\d+$/.test(v) ? `Escolher ${v}` : 'Confirmar o efeito'}>{rotulo(v)}</button>)}
            </div>
          )}
          {pe.tipo === 'jogador' && (
            <div className="uo-btns">
              {pe.opcoes.map((p) => <button key={p} type="button" className="uo-btn" onClick={() => moves.escolher(p)} data-dica={`Escolher ${nome(p)}`}>{p === eu ? 'Você' : nome(p)}</button>)}
            </div>
          )}
          {pe.tipo === 'carta' && <p className="uo-dica">Clique numa carta destacada nos estábulos.</p>}
          {(pe.tipo === 'mao' || pe.tipo === 'lista' || pe.tipo === 'carta') && (
            <div className="uo-lista">
              {pe.opcoes.map((id, i) => (
                <Carta key={`${id}-${i}`} id={id} zona="lista" opcao onClick={id === '?' ? undefined : () => moves.escolher(id)} dica={`Escolher ${id === '?' ? 'carta' : def(id)?.nome}`} />
              ))}
            </div>
          )}
          {pe.podePular && (
            <div className="uo-btns">
              <button type="button" className="uo-btn uo-btn--sec" onClick={() => moves.pular()} data-dica="Não usar este efeito opcional">Pular</button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

/** Janela de resposta (G.resposta): carta jogada, cadeia de respostas e botoes para quem pode responder. */
export function Resposta({ G, eu, nome, moves }: { G: UnstableOficialState; eu?: string; nome: (p: string) => string; moves: Moves }) {
  const j = G.resposta!;
  const posso = !!eu && j.aguardando.includes(eu);
  const instants = eu ? [...new Set([...G.maos[eu], ...G.estabulos[eu]].filter((id) => respostaValida(G, id, eu)))] : [];
  const t = def(j.carta)?.tipo;
  const ev = j.evento;
  const cancelada = j.cadeia.length % 2 === 1;
  const situacao = ev
    ? (cancelada ? 'Situação: a interrupção vai valer.' : j.cadeia.length ? 'Situação: a interrupção foi anulada.' : 'Situação: o evento acontece.')
    : (cancelada ? 'Situação: a carta será cancelada.' : 'Situação: a carta vai resolver.');
  const dicaResp = ev && !j.cadeia.length ? 'Interromper o evento' : cancelada ? 'Responder: anula a Instantânea anterior' : 'Impedir a carta jogada';
  return (
    <section className="uo-painel uo-resposta" data-cadeia={j.cadeia.length} data-cancelada={cancelada || undefined} data-minha={posso || undefined} data-evento={ev?.tipo} aria-label="Janela de resposta">
      <h3 className="uo-painel__tit">
        {ev ? textoEvento(ev, nome) : <>{nome(j.jogador)} jogou {def(j.carta)?.nome}{(t === 'upgrade' || t === 'downgrade') && j.destino !== j.jogador ? ` no estábulo de ${nome(j.destino)}` : ''}</>}
      </h3>
      <div className="uo-resposta__cadeia">
        {j.carta && <Carta id={j.carta} zona="resposta" />}
        {j.cadeia.map((c, i) => (
          <div key={c.carta} className="uo-resposta__elo" data-elo={i}>
            <Carta id={c.carta} zona="resposta" />
            <small>{nome(c.jogador)}</small>
          </div>
        ))}
      </div>
      <p className="uo-painel__txt">
        {situacao}{' '}
        {j.aguardando.length ? `Aguardando: ${j.aguardando.map((p) => (p === eu ? 'você' : nome(p))).join(', ')}.` : ''}
      </p>
      {posso && (
        <div className="uo-btns">
          {instants.length ? instants.map((id) => (
            <button key={id} type="button" className="uo-btn uo-btn--resposta" onClick={() => moves.responder(id)} data-dica={dicaResp}>
              <span className="uo-btn__mini"><Face id={id} /></span>Responder: {def(id)?.nome}!
            </button>
          )) : (
            <button type="button" className="uo-btn uo-btn--resposta" disabled data-dica="Nenhuma carta da sua mão responde agora">Responder</button>
          )}
          <button type="button" className="uo-btn uo-btn--sec" onClick={() => moves.passarResposta()} data-dica="Deixar como está">Passar</button>
        </div>
      )}
    </section>
  );
}
