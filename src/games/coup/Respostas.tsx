import type { CSSProperties } from 'react';
import { ACOES, bloqueadoresDe, personagemDaAcao, type CartaId, type OpcoesCoup, CARTA_CORRUPCAO } from '../../../games/coup/content/cartas';
import type { Pendente } from '../../../games/coup/game';
import { arte, nomeDe, tema, type Props } from './util';

interface R {
  pend: Pendente;
  etapa: 'responderAcao' | 'responderBloqueio' | 'dividendosContestar';
  eu: string;
  opts: OpcoesCoup;
  matchData: Props['matchData'];
  moves: Props['moves'];
}

export function Respostas({ pend, etapa, eu, opts, matchData, moves }: R) {
  const { CartaFrente, Icone } = arte;
  const nome = (id: string) => nomeDe(matchData, id);
  const emBloqueio = etapa === 'responderBloqueio';
  const emDiv = etapa === 'dividendosContestar';
  const usada: CartaId | null = emBloqueio ? (pend.cartaBloqueio ?? null) : personagemDaAcao(pend.acao);
  const corrup = !emBloqueio && !emDiv && pend.acao === 'corrupcao';
  const podeContestar = emBloqueio || emDiv || (corrup && !pend.contestada) || (!!usada && !pend.contestada);
  const bloqueios: CartaId[] =
    emBloqueio || emDiv
      ? []
      : bloqueadoresDe(pend.acao, opts).filter(() => !ACOES[pend.acao].temAlvo || pend.alvo === eu);

  const titulo = corrup
    ? `${nome(pend.ator)} alega não ter o ${tema.cartas[CARTA_CORRUPCAO(opts)].nome} e pega o Asilo`
    : emDiv
    ? `${nome(pend.dividendos!.fila[0])} reivindica ${usada ? tema.cartas[usada].nome : 'o personagem'} (Dividendos)`
    : emBloqueio
    ? `${nome(pend.bloqueador!)} bloqueia ${tema.acoes[pend.acao]} com ${usada ? tema.cartas[usada].nome : ''}`
    : `${nome(pend.ator)} declara ${tema.acoes[pend.acao]}${pend.alvo ? ` em ${nome(pend.alvo)}` : ''}`;

  const corDe = (c: CartaId) => ({ '--c': arte.tokens.cartas[c].botao }) as CSSProperties;

  return (
    <section className="coup-resposta" aria-label="Sua resposta">
      <div className="coup-resposta__cab">
        {usada && <CartaFrente id={usada} tamanho={72} tema={tema} />}
        <div>
          <p className="coup-resposta__pre">{emBloqueio ? 'Bloqueio declarado' : 'Ação declarada'}</p>
          <h3 className="coup-titulo coup-titulo--resp">{titulo}</h3>
        </div>
      </div>
      <div className="coup-resposta__btns" role="group">
        {podeContestar && (
          <button type="button" className="coup-resp coup-resp--contestar" onClick={() => moves.contestar()}>
            <Icone id="contestar" />
            <span>
              Contestar
              <small>{corrup ? `Acusar de ter o ${tema.cartas[CARTA_CORRUPCAO(opts)].nome}` : usada ? `Acusar de blefe: ${tema.cartas[usada].nome}` : 'Acusar de blefe'}</small>
            </span>
          </button>
        )}
        {bloqueios.map((c) => (
          <button key={c} type="button" className="coup-resp coup-resp--bloquear" style={corDe(c)} onClick={() => moves.bloquear(c)}>
            <Icone id="bloquear" />
            <span>
              {pend.acao === 'taxar' ? 'Alegar' : 'Bloquear'}
              <small>{pend.acao === 'taxar' ? `${tema.cartas[c].nome}: você recebe 1 moeda, Taxar paga só 2` : `como ${tema.cartas[c].nome}`}</small>
            </span>
          </button>
        ))}
        <button type="button" className="coup-resp coup-resp--passar" onClick={() => moves.passar()}>
          <Icone id="passar" />
          <span>
            Passar
            <small>Deixar acontecer</small>
          </span>
        </button>
      </div>
    </section>
  );
}
