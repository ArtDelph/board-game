import type { BoardProps } from 'boardgame.io/react';
import { AnimatePresence, motion } from 'motion/react';
import { chave } from '../../../games/festa';
import { canetaDe, MAX_PECAS, type ImpostorState } from '../../../games/impostor/game';
import { Assentos, Avatar, Comecar, Enviar, Mesa, nomeDe, Placar, useRelogio, useSomAoMudar } from '../festa/Mesa';
import { CORES } from '../../../games/rabisco/traco';
import { Prancheta, Tela } from '../rabisco/Tela';
import '../rabisco/rabisco.css';
import './impostor.css';

const TITULO = { pego: 'Pegaram o impostor!', escapou: 'O impostor escapou!', adivinhou: 'Pegaram, mas ele adivinhou a palavra!' } as const;

export function ImpostorBoard({ G, moves, playerID: eu, matchData }: BoardProps<ImpostorState>) {
  const nome = nomeDe(matchData);
  const seg = useRelogio(G, eu, () => moves.tempo());
  useSomAoMudar(`${G.fase}-${G.dicas.length}-${G.rodada}`, G.fase === 'respostas' ? (G.dicas.length ? 'ekJogar' : 'distribuir') : G.fase === 'dicas' ? (G.dicas.length ? 'ekJogar' : 'distribuir') : G.fase === 'voto' ? 'tensao' : G.fase === 'resultado' ? (G.desfecho === 'pego' ? 'verdade' : 'mentira') : G.fase === 'fim' ? 'skVitoria' : 'virar');

  const vez = G.fase === 'dicas' || G.fase === 'traco' ? G.ordem[G.pos % G.ordem.length] : null;
  const minhaVez = !!eu && vez === eu;
  const perguntas = G.modo === 'pergunta';
  const respondi = !!eu && G.dicas.some((d) => d.p === eu);
  const jogando = G.fase === 'respostas' || G.fase === 'dicas' || G.fase === 'voto' || G.fase === 'chute';
  const desenho = G.modo === 'desenho';
  const traco = G.modo === 'traco';
  // Na folha única, os pedaços de todos se juntam pela ordem de chegada.
  const folha: Record<string, string> = traco ? Object.assign({}, ...Object.values(G.desenhos)) : {};
  const legenda = (
    <ul className="im-cores" aria-label="Cor de cada um">
      {G.ordem.map((p) => <li key={p} data-vez={p === vez || undefined}><i style={{ background: CORES[canetaDe(p).cor], height: canetaDe(p).esp === 2 ? 14 : 8 }} />{nome(p)}{p === eu ? ' (você)' : ''}</li>)}
    </ul>
  );
  const pronto = !!eu && G.prontos.includes(eu);
  const souImp = !!eu && G.impostores.includes(eu);
  const parecida = G.modo === 'palavra';
  const lista = (l: string[]) => l.map(nome).join(' e ');
  const status =
    G.fase === 'espera' ? 'Esperando começar'
    : G.fase === 'desenho' ? (!eu ? 'Todos estão desenhando' : pronto ? 'Desenho entregue. Esperando os outros' : souImp ? (G.extremo ? `Finja! A cena é ${G.inicio}` : `Finja! Começa com ${G.inicio}`) : `Desenhe: ${G.palavra}`)
    : G.fase === 'traco' ? (minhaVez ? 'Sua vez: faça um traço' : `${nome(vez!)} está desenhando`)
    : G.fase === 'respostas' ? (!eu ? 'Todos estão respondendo' : respondi ? 'Resposta enviada. Esperando os outros' : 'Responda à pergunta')
    : G.fase === 'dicas' ? (minhaVez ? 'Sua vez: dê uma dica' : `${nome(vez!)} está pensando na dica`)
    : G.fase === 'voto' ? (eu && G.votos[eu] ? 'Voto dado. Esperando os outros' : 'Quem é o impostor? Vote')
    : G.fase === 'chute' ? (G.acusado === eu ? (parecida ? 'O impostor era você! Adivinhe a palavra da mesa' : 'Pegaram você! Adivinhe a palavra') : `${nome(G.acusado!)} tenta adivinhar a palavra`)
    : G.fase === 'resultado' ? TITULO[G.desfecho!] : 'Fim de jogo';

  const valida = (t: string) =>
    G.dicas.some((d) => chave(d.t) === chave(t)) ? 'Essa dica já foi dada'
    // Só avisa quem sabe a palavra; o impostor não recebe pista nenhuma.
    : G.palavra && chave(G.palavra).length > 2 && chave(t).includes(chave(G.palavra)) ? 'A dica não pode ter a sua palavra' : null;

  return (
    <Mesa titulo="Impostor" status={status} seg={seg} extra={G.rodada ? `Rodada ${G.rodada} de ${G.rodadas} · ${G.qtd === 1 ? '1 impostor' : `${G.qtd} impostores`}` : undefined}>
      <Assentos ids={Object.keys(G.pontos)} nome={nome} eu={eu} pontos={G.pontos} ganho={G.fase === 'resultado' ? G.ganho : undefined} vez={vez}
        marca={(p) => (G.fase === 'desenho' && G.prontos.includes(p) ? 'pronto' : G.fase === 'respostas' && G.dicas.some((d) => d.p === p) ? 'respondeu' : G.fase === 'voto' && p in G.votos ? 'votou' : G.fase === 'resultado' && G.impostores.includes(p) ? 'impostor' : null)} />

      {G.fase === 'espera' && <Comecar arte="impostor" matchData={matchData} eu={eu} onClick={() => moves.comecar()} texto={traco ? 'Uma folha só: cada um, na sua vez e com a sua cor, faz um traço do desenho. O impostor só sabe a categoria. Depois a mesa vota em quem estava fingindo.' : G.extremo ? 'Todos desenham a mesma cena (como um ninja comendo pizza). O impostor recebe só metade dela, mas espia os desenhos dos outros ao vivo. Depois a mesa compara os desenhos e vota.' : desenho ? 'Todos desenham a mesma palavra, menos o impostor, que só vê as primeiras letras, mas espia os desenhos dos outros ao vivo para fingir. Depois a mesa compara os desenhos e vota.' : perguntas ? 'Todos respondem a mesma pergunta, menos o impostor, que recebe uma parecida sem saber. Depois as respostas aparecem e a mesa vota.' : parecida ? 'Todos recebem a mesma palavra, menos o impostor, que recebe uma parecida. Ninguém sabe quem é, nem ele.' : 'Todos recebem a mesma palavra, menos o impostor, que só recebe a categoria como dica.'} />}

      {perguntas && (G.fase === 'respostas' || G.fase === 'voto') && (
        <section key={`p${G.rodada}`} className="im-segredo im-pergunta">
          <small>{G.fase === 'voto' ? 'A pergunta da mesa era' : eu ? 'Sua pergunta' : 'Você está assistindo'}</small>
          <b>{G.fase === 'voto' ? G.perguntaMesa : (eu && G.perguntas[eu]) || 'Pergunta secreta'}</b>
          {eu && G.fase === 'voto' && G.perguntas[eu] !== G.perguntaMesa && <small>A sua era outra: "{G.perguntas[eu]}". Disfarce!</small>}
        </section>
      )}

      {G.fase === 'desenho' && eu && (
        <div className="rb-area">
          <div className="rb-quadro" data-minha={!pronto || undefined}>
            {pronto ? <Tela tracos={G.desenhos[eu] ?? {}} />
              : <Prancheta key={G.rodada} inicial={G.desenhos[eu] ?? {}} enviar={(s) => moves.traco(s)} desfazer={() => moves.desfazer()} limpar={() => moves.limpar()} />}
          </div>
          <div className="rb-lado">
            {souImp && (
              <ul className="im-espiar" aria-label="Desenhos dos outros, ao vivo">
                {G.ordem.filter((p) => p !== eu).map((p) => <li key={p}><Tela tracos={G.desenhos[p] ?? {}} /><span>{nome(p)}</span></li>)}
              </ul>
            )}
            <section className="im-segredo im-mini" data-imp={souImp || undefined}>
              <small>{souImp ? (G.extremo ? 'Você é o impostor. Metade da cena:' : 'Você é o impostor. A palavra começa com') : G.categoria ? `Categoria: ${G.categoria}` : 'Sua palavra'}</small>
              <b>{souImp ? (G.extremo ? G.inicio : `${G.inicio}…`) : G.palavra}</b>
            </section>
            {!pronto && <button type="button" className="ft-btn" onClick={() => moves.pronto()}>Pronto</button>}
          </div>
        </div>
      )}

      {G.fase === 'traco' && (
        <div className="rb-area">
          <div className="rb-quadro" data-minha={minhaVez || undefined}>
            {minhaVez ? <Prancheta key={`${G.rodada}-${G.pos}`} inicial={folha} enviar={(s) => moves.traco(s)} desfazer={() => moves.desfazer()} limpar={() => {}}
              unico={{ ...canetaDe(eu!), pecas: G.pecas, max: MAX_PECAS, passar: () => moves.passar() }} />
              : <Tela tracos={folha} />}
          </div>
          <div className="rb-lado">
            <section className="im-segredo im-mini" data-imp={souImp || undefined}>
              <small>{souImp ? `Você é o impostor. Categoria: ${G.categoria}` : `Categoria: ${G.categoria}`}</small>
              <b>{souImp ? 'Finja!' : G.palavra ?? 'Palavra secreta'}</b>
              <small>Volta {Math.floor(G.pos / G.ordem.length) + 1} de {G.voltas}</small>
            </section>
            {legenda}
          </div>
        </div>
      )}

      {jogando && !perguntas && !desenho && !traco && (
        <motion.section key={G.rodada} className="im-segredo" data-fase={G.fase} data-imp={souImp || undefined} initial={{ rotateY: 90, opacity: 0 }} animate={{ rotateY: 0, opacity: 1 }} transition={{ type: 'spring', bounce: 0.15, duration: 0.6 }}>
          <small>{parecida ? 'Sua palavra' : `Categoria: ${G.categoria}`}</small>
          <b>{G.palavra ?? (souImp ? 'Você é o impostor' : 'Palavra secreta')}</b>
          <small>{G.palavra ? (parecida ? 'Pode ser que a dos outros seja diferente' : 'O impostor não sabe esta palavra') : souImp ? 'Disfarce e descubra a palavra pelas dicas' : 'Você está assistindo'}</small>
        </motion.section>
      )}

      {G.fase === 'resultado' && (
        <section className="fs-cartao im-fim">
          <p>{perguntas ? 'A pergunta era' : 'A palavra era'} <b>{G.palavra}</b>{G.parecida && <>, e a do impostor, <b>{G.parecida}</b></>}</p>
          {perguntas && <ul className="im-votos">{G.dicas.map((d) => <li key={d.p}>{nome(d.p)}: {d.t || '(sem resposta)'}</li>)}</ul>}
          <p>{G.impostores.length === 1 ? 'Impostor' : 'Impostores'}: <b>{lista(G.impostores)}</b></p>
          {G.acusado ? <p>A mesa acusou {nome(G.acusado)}{G.chute ? `, que chutou "${G.chute}"` : ''}.</p> : <p>A votação empatou, ninguém foi acusado.</p>}
          <ul className="im-votos">{Object.entries(G.votos).map(([p, v]) => <li key={p}>{nome(p)} → {nome(v)}</li>)}</ul>
          {eu && <button type="button" className="ft-btn" onClick={() => moves.proxima()}>{G.rodada >= G.rodadas ? 'Ver placar final' : 'Próxima rodada'}</button>}
        </section>
      )}

      {minhaVez && <section className="fs-cartao"><Enviar key={G.pos} rotulo="Uma palavra ou expressão curta" botao="Dar dica" max={30} valida={valida} onEnviar={(t) => moves.dica(t)} foco /></section>}
      {G.fase === 'respostas' && eu && !respondi && <section className="fs-cartao"><Enviar key={G.rodada} rotulo="Sua resposta" botao="Responder" max={60} onEnviar={(t) => moves.responder(t)} foco /></section>}
      {G.fase === 'chute' && G.acusado === eu && <section className="fs-cartao"><Enviar rotulo={G.extremo ? 'Qual é a parte que faltava?' : 'Qual é a palavra?'} botao="Chutar" max={40} onEnviar={(t) => moves.chutar(t)} foco /></section>}
      {desenho && (G.fase === 'voto' || G.fase === 'chute' || G.fase === 'resultado') && (
        <section className="fs-cartao im-galeria">
          <h3>{G.fase === 'voto' && eu ? 'Quem fingiu o desenho? Vote' : 'Os desenhos'}</h3>
          {(G.fase === 'voto' || G.fase === 'chute') && <p className="im-minha">{souImp ? <>Você é o impostor. {G.extremo ? 'A cena é' : 'Começa com'} <b>{G.inicio}</b></> : G.palavra ? <>A palavra é <b>{G.palavra}</b></> : null}</p>}
          <div className="im-urna im-quadros">
            {G.ordem.map((p) => <button key={p} type="button" className="im-voto" disabled={G.fase !== 'voto' || !eu || p === eu} aria-pressed={!!eu && G.votos[eu] === p} onClick={() => moves.votar(p)}><Tela tracos={G.desenhos[p] ?? {}} /><span>{nome(p)}{p === eu ? ' (você)' : ''}</span></button>)}
          </div>
        </section>
      )}
      {traco && (G.fase === 'voto' || G.fase === 'chute' || G.fase === 'resultado') && (
        <section className="fs-cartao im-folhao">
          <h3>O desenho da mesa</h3>
          <Tela tracos={folha} />
          {legenda}
          {G.fase !== 'resultado' && <p className="im-minha">{souImp ? <>Você é o impostor. Categoria: <b>{G.categoria}</b></> : G.palavra ? <>A palavra é <b>{G.palavra}</b></> : null}</p>}
        </section>
      )}
      {G.fase === 'voto' && eu && !desenho && (
        <section className="fs-cartao">
          <h3>Em quem você vota?</h3>
          <div className="im-urna">
            {G.ordem.filter((p) => p !== eu).map((p) => <button key={p} type="button" className="im-voto" aria-pressed={G.votos[eu] === p} onClick={() => moves.votar(p)}><Avatar p={p} nome={nome(p)} /><span>{nome(p)}</span>{traco && <i className="im-tinta" style={{ background: CORES[canetaDe(p).cor] }} />}{G.dicas.filter((d) => d.p === p).map((d, i) => <b key={i}>{d.t || '(sem dica)'}</b>)}</button>)}
          </div>
          {!traco && <p className="im-minha">{perguntas ? 'Você respondeu:' : 'Você disse:'} <b>{G.dicas.filter((d) => d.p === eu).map((d) => d.t || '(sem dica)').join(', ') || '(sem dica)'}</b></p>}
        </section>
      )}

      {/* Na votação as dicas já aparecem dentro dos botões de voto. */}
      {G.fase !== 'espera' && G.fase !== 'fim' && !desenho && !(perguntas && G.fase !== 'voto') && !(G.fase === 'voto' && eu) && G.dicas.length > 0 && (
        <section className="im-dicas" aria-label={perguntas ? 'Respostas' : 'Dicas'}>
          {G.ordem.map((p) => (
            <div key={p} className="im-dica" data-vez={p === vez || undefined}>
              <small><Avatar p={p} nome={nome(p)} /><span>{nome(p)}</span></small>
              <AnimatePresence initial={false}>
                {G.dicas.filter((d) => d.p === p).map((d, i) => <motion.b key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>{d.t || '(sem dica)'}</motion.b>)}
              </AnimatePresence>
            </div>
          ))}
        </section>
      )}
      {G.fase === 'fim' && <Placar pontos={G.pontos} nome={nome} />}
    </Mesa>
  );
}
