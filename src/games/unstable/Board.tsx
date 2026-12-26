import { useState, type CSSProperties } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { contaCriaturas, eventoBloqueia, type UnstableState } from '../../../games/unstable/game';
import { MODOS, evento } from '../../../games/unstable/modos';
import { def } from '../../../games/unstable/cartas';
import { varsCss } from '../../../assets/unstable';
import { Carta, Verso } from './Carta';
import { Estabulo } from './Estabulo';
import { Escolha, Resposta } from './Painel';
import { meta } from '../../../games/unstable/meta';
import './unstable.css';

const estiloTokens = varsCss() as CSSProperties;
const FASE = { preparo: 'Preparo', inicio: 'Início do turno', acao: 'Ação', fim: 'Fim do turno' } as const;

export function UnstableBoard({ G, ctx, moves, playerID, matchData }: BoardProps<UnstableState>) {
  const nome = (id: string) => matchData?.find((m) => String(m.id) === id)?.name ?? `Jogador ${Number(id) + 1}`;
  const eu = playerID ?? undefined;
  const vez = ctx.currentPlayer;
  const minhaVez = !!eu && vez === eu;
  const livre = !G.pendente && !G.resposta;
  const [sel, setSel] = useState<string | null>(null);
  const [arrastando, setArrastando] = useState<string | null>(null);
  const fim = ctx.gameover as { vencedores?: string[]; draw?: boolean } | undefined;

  const podeAcao = minhaVez && livre && G.fase === 'acao' && G.acoes > 0 && !fim;
  const jogavel = (id: string) => podeAcao && id !== '?' && !['instant', 'bebe'].includes(def(id)?.tipo) && !eventoBloqueia(G, id);
  const precisaDestino = (id: string | null) => !!id && ['upgrade', 'downgrade'].includes(def(id)?.tipo);
  const selAtual = sel && eu && G.maos[eu].includes(sel) && jogavel(sel) ? sel : null;
  const cartaAtiva = arrastando ?? selAtual;
  const jogar = (id: string, destino?: string) => {
    setSel(null); setArrastando(null);
    if (precisaDestino(id)) moves.jogar(id, destino ?? eu);
    else if (!destino || destino === eu) moves.jogar(id);
  };
  // estabulo pode receber a carta ativa? Upgrade/Downgrade: qualquer um; demais: so o meu.
  const aceita = (p: string) => !!cartaAtiva && (precisaDestino(cartaAtiva) || p === eu);

  const nomeLog = (s: string) => s.replace(/\b(\d+)\b/g, (m) => (ctx.playOrder.includes(m) ? nome(m) : m));

  const status = fim ? 'Fim de jogo'
    : G.fase === 'preparo' ? (eu && !G.estabulos[eu].length ? 'Escolha seu Filhote no Berçário' : 'Aguardando os outros escolherem o Filhote…')
    : G.resposta ? (eu && G.resposta.aguardando.includes(eu) ? 'Responder com uma Instantânea ou passar?' : 'Janela de resposta aberta…')
    : G.pendente ? (G.pendente.jogador === eu ? G.pendente.texto : `${nome(G.pendente.jogador)} está escolhendo…`)
    : minhaVez ? (G.fase === 'inicio' ? 'Sua vez: use efeitos de início ou compre uma carta' : G.fase === 'acao' ? `Sua vez: jogue uma carta ou compre (${G.acoes} ${G.acoes === 1 ? 'ação' : 'ações'})` : 'Fim do seu turno…')
    : `Vez de ${nome(vez)} · ${FASE[G.fase]}`;

  const opcoesCarta = G.pendente && G.pendente.jogador === eu && G.pendente.tipo === 'carta' ? G.pendente.opcoes : [];
  const inicio = minhaVez && livre && G.fase === 'inicio' ? G.inicioDisponiveis : [];
  const selos = (p: string) => {
    const s: string[] = [];
    if (G.resposta?.aguardando.includes(p)) s.push('Pode responder');
    if (G.pendente?.jogador === p) s.push('Escolhendo');
    if (G.fase === 'preparo' && !G.estabulos[p].length) s.push('Escolhendo filhote');
    return s;
  };
  const estabulo = (p: string) => (
    <Estabulo key={p} p={p} nome={nome(p)} G={G} eu={p === eu} vez={p === vez && G.fase !== 'preparo' && !fim}
      opcoes={opcoesCarta} onOpcao={(id) => moves.escolher(id)}
      inicio={p === eu ? inicio : []} onInicio={(id) => moves.usarInicio(id)}
      destino={aceita(p)} onDestino={selAtual ? () => jogar(selAtual, p) : undefined} onSoltar={(id) => jogar(id, p)}
      selos={selos(p)} />
  );
  const outros = ctx.playOrder.filter((p) => p !== eu);
  const topoDescarte = G.descarte[G.descarte.length - 1];
  const mao = eu ? G.maos[eu] : [];
  const instantResposta = (id: string) => !!eu && !!G.resposta?.aguardando.includes(eu) && id !== '?' && def(id)?.tipo === 'instant';

  return (
    <div className="un-mesa" style={estiloTokens} data-fase={G.fase} data-jogadores={ctx.playOrder.length} data-arrastando={arrastando ? '' : undefined}>
      <header className="un-topo">
        <div className="un-topo__meio">
          <h2>{meta.nome}</h2>
          <p className="un-status" role="status" aria-live="polite" data-minha={minhaVez || undefined}>{status}</p>
          {G.modo && G.modo !== 'classico' && (
            <p className="un-modo">Modo {MODOS.find((m) => m.id === G.modo)?.nome}{G.evento ? <> · Evento: <strong>{evento(G.evento).nome}</strong> ({evento(G.evento).texto})</> : ''}</p>
          )}
        </div>
      </header>

      <section className="un-adv" aria-label="Adversários">{outros.map(estabulo)}</section>

      <section className="un-centro" aria-label="Centro da mesa">
        <div className="un-pilha" data-pilha="baralho" data-n={G.baralho.length}>
          <Verso />
          <small>Baralho · {G.baralho.length}</small>
        </div>
        <div className="un-pilha" data-pilha="descarte" data-n={G.descarte.length}>
          {topoDescarte ? <Carta key={`${topoDescarte}-${G.descarte.length}`} id={topoDescarte} zona="descarte" /> : <div className="un-bloco un-bloco--vazio">vazio</div>}
          <small>Descarte · {G.descarte.length}</small>
        </div>
        <div className="un-pilha" data-pilha="bercario" data-n={G.bercario.length}>
          <Verso bercario />
          <small>Berçário · {G.bercario.length}</small>
        </div>
        <div className="un-cartao" data-fase={G.fase}>
          <span className="un-cartao__fase">{FASE[G.fase]}</span>
          <strong>{G.fase === 'preparo' ? 'Escolha dos filhotes' : vez === eu ? 'Sua vez' : `Vez de ${nome(vez)}`}</strong>
          {G.fase === 'acao' && <small>{G.acoes} {G.acoes === 1 ? 'ação' : 'ações'} restante{G.acoes === 1 ? '' : 's'}</small>}
          <small>Meta: {G.meta} criaturas</small>
        </div>
      </section>

      <div className="un-dir">
      {eu && (
        <section className="un-eu" aria-label="Você">
          {estabulo(eu)}
          <div className="un-mao-box">
            <span className="un-mao__rot">
              {selAtual && precisaDestino(selAtual) ? 'Escolha o estábulo de destino (ou arraste a carta)'
                : podeAcao ? 'Toque ou arraste uma carta para jogar' : G.resposta && eu && G.resposta.aguardando.includes(eu) ? 'Toque numa Instantânea para responder' : 'Sua mão'}
            </span>
            <div className="un-mao" aria-label="Sua mão">
              {mao.length ? mao.map((id, i) => {
                const j = jogavel(id);
                const nit = instantResposta(id);
                return (
                  <Carta key={`${id}-${i}`} id={id} zona="mao" sel={selAtual === id} opcao={j || nit}
                    draggable={j} onDragStart={() => setArrastando(id)} onDragEnd={() => setArrastando(null)}
                    onClick={nit ? () => moves.responder(id) : j ? () => (precisaDestino(id) ? setSel(selAtual === id ? null : id) : jogar(id)) : undefined}
                    dica={nit ? 'Responder à carta jogada (cancela)' : j ? (precisaDestino(id) ? 'Selecionar e escolher o estábulo' : 'Jogar esta carta') : undefined} />
                );
              }) : <span className="un-vazio">mão vazia</span>}
            </div>
          </div>
        </section>
      )}

      <section className="un-base" aria-label="Ações e histórico">
        <div className="un-logbox">
          <h3 className="un-painel__tit">Histórico</h3>
          <ol className="un-log" data-n={G.log.length}>
            {G.log.slice(-30).reverse().map((l, i) => <li key={G.log.length - i} data-novo={i === 0 || undefined}>{nomeLog(l)}</li>)}
          </ol>
        </div>
        <div className="un-acoes">
          {G.fase === 'preparo' && eu && !G.estabulos[eu].length ? (
            <section className="un-painel" aria-label="Berçário">
              <h3 className="un-painel__tit">Escolha seu Filhote</h3>
              <div className="un-lista">
                {G.bercario.map((id) => <Carta key={id} id={id} zona="bercario" opcao onClick={() => moves.escolherBebe(id)} dica="Começar com este filhote" />)}
              </div>
            </section>
          ) : G.resposta ? <Resposta G={G} eu={eu} nome={nome} moves={moves} />
            : G.pendente ? <Escolha G={G} eu={eu} nome={nome} moves={moves} />
            : minhaVez && G.fase === 'inicio' && !fim ? (
              <section className="un-painel">
                <h3 className="un-painel__tit">Início do turno</h3>
                {inicio.length > 0 && <p className="un-painel__txt">Efeitos opcionais destacados no seu estábulo: {inicio.map((id) => def(id).nome).join(', ')}.</p>}
                <div className="un-btns">
                  <button type="button" className="un-btn" onClick={() => moves.comprar()} data-dica="Fase de compra: comprar 1 carta e ir para a ação">Comprar carta</button>
                </div>
              </section>
            ) : podeAcao ? (
              <section className="un-painel">
                <h3 className="un-painel__tit">Ação · {G.acoes} restante{G.acoes === 1 ? '' : 's'}</h3>
                {selAtual && precisaDestino(selAtual) && (
                  <div className="un-btns">
                    {ctx.playOrder.map((p) => <button key={p} type="button" className="un-btn" onClick={() => jogar(selAtual, p)} data-dica={`Colocar ${def(selAtual).nome} aqui`}>{p === eu ? 'Meu estábulo' : nome(p)}</button>)}
                    <button type="button" className="un-btn un-btn--sec" onClick={() => setSel(null)} data-dica="Cancelar a seleção">Cancelar</button>
                  </div>
                )}
                <div className="un-btns">
                  <button type="button" className="un-btn un-btn--sec" onClick={() => moves.comprarAcao()} data-dica="Usar a ação para comprar 1 carta">Comprar (ação)</button>
                  {G.acoesFeitas > 0 && <button type="button" className="un-btn un-btn--sec" onClick={() => moves.terminarAcao()} data-dica="Encerrar a fase de ação sem usar a ação extra">Terminar ação</button>}
                </div>
              </section>
            ) : (
              <p className="un-espera">{fim ? '' : G.fase === 'preparo' ? 'Aguardando os outros jogadores…' : `${nome(vez)} está jogando…`}</p>
            )}
        </div>
      </section>
      </div>

      {fim && (
        <div className="un-fim" role="alertdialog" aria-modal="true" aria-labelledby="un-fim-t">
          <div className="un-fim__cartao">
            <h2 id="un-fim-t">
              {fim.vencedores?.length ? (fim.vencedores[0] === eu ? 'Você venceu!' : `${nome(fim.vencedores[0])} venceu!`) : 'Empate: ninguém venceu'}
            </h2>
            <ul>
              {ctx.playOrder.map((p) => (
                <li key={p} data-vencedor={fim.vencedores?.includes(p) || undefined}>
                  <span>{nome(p)}</span><span>{contaCriaturas(G, p)}/{G.meta} criaturas</span>
                </li>
              ))}
            </ul>
            <a className="un-btn" href={location.pathname}>Voltar ao início</a>
          </div>
        </div>
      )}
    </div>
  );
}
