import type { BoardProps } from 'boardgame.io/react';
import type { RabiscoState } from '../../../games/rabisco/game';
import { Assentos, Comecar, Enviar, Mesa, nomeDe, Placar, useRelogio, useSomAoMudar } from '../festa/Mesa';
import { Prancheta, Tela } from './Tela';
import './rabisco.css';

export function RabiscoBoard({ G, moves, playerID: eu, matchData }: BoardProps<RabiscoState>) {
  const nome = nomeDe(matchData);
  const seg = useRelogio(G, eu, () => moves.tempo(), G.proxDica);
  useSomAoMudar(`${G.fase}-${G.vez}-${G.acertos.length}`, G.fase === 'desenhar' ? (G.acertos.length ? 'moeda' : 'distribuir') : G.fase === 'revelar' ? (G.acertos.length ? 'verdade' : 'mentira') : G.fase === 'fim' ? 'skVitoria' : 'virar');

  const artista = !!eu && G.artista === eu;
  const acertei = !!eu && G.acertos.includes(eu);
  const status =
    G.fase === 'espera' ? 'Esperando começar'
    : G.fase === 'escolher' ? (artista ? 'Sua vez de desenhar: escolha a palavra' : `${nome(G.artista)} escolhe a palavra`)
    : G.fase === 'desenhar' ? (artista ? `Desenhe: ${G.palavra}` : acertei ? 'Você acertou! Esperando os outros' : `O que ${nome(G.artista)} está desenhando?`)
    : G.fase === 'revelar' ? `Era: ${G.palavra}` : 'Fim de jogo';
  const letras = (G.forma.match(/[^\s-]/g) ?? []).length;

  return (
    <Mesa titulo="Gartic" status={status} seg={seg} extra={G.vez ? `Desenho ${G.vez} de ${G.total}` : undefined}>
      <Assentos ids={Object.keys(G.pontos)} nome={nome} eu={eu} pontos={G.pontos} ganho={G.ganho} vez={G.fase === 'espera' || G.fase === 'fim' ? null : G.artista}
        marca={(p) => (G.fase === 'desenhar' || G.fase === 'revelar' ? (p === G.artista ? 'artista' : G.acertos.includes(p) ? 'acertou' : null) : null)} />

      {G.fase === 'espera' && <Comecar arte="rabisco" matchData={matchData} eu={eu} onClick={() => moves.comecar()} texto="Um desenha, os outros adivinham. Quem acerta antes ganha mais pontos. Vale desenhar, não vale escrever." />}

      {G.fase === 'escolher' && (
        <section className="fs-cartao">
          {artista ? <div className="fs-btns">{G.opcoes.map((o, i) => <button key={o} type="button" className="ft-btn" onClick={() => moves.escolher(i)}>{o}</button>)}</div> : <p>Já já começa o desenho…</p>}
        </section>
      )}

      {(G.fase === 'desenhar' || G.fase === 'revelar') && (
        <div className="rb-area">
          <div className="rb-quadro" data-minha={(artista && G.fase === 'desenhar') || undefined}>
            {artista && G.fase === 'desenhar'
              ? <Prancheta key={G.vez} inicial={G.tracos} enviar={(s) => moves.traco(s)} desfazer={() => moves.desfazer()} limpar={() => moves.limpar()} />
              : <Tela tracos={G.tracos} />}
          </div>
          <div className="rb-lado">
            <p className="rb-forma" aria-label={`Palavra com ${letras} letras`}>{[...(G.palavra ?? G.forma)].map((c, i) => <span key={i} data-vao={c === ' ' || undefined}>{c === '_' ? '' : c}</span>)}</p>
            {G.fase === 'desenhar' && eu && !artista && !acertei && <Enviar rotulo="Seu palpite" botao="Enviar" max={40} onEnviar={(t) => moves.palpitar(t)} />}
            {/* column-reverse no CSS: fica preso no último sem rolar à força (cada traço clona o estado). */}
            <ul className="rb-palpites" aria-label="Palpites" tabIndex={0}>
              {/* primeiro filho = pé da lista: o aviso não rouba altura */}
              {eu && G.quase[eu] && !acertei && G.fase === 'desenhar' && <li className="rb-quase" role="status">"{G.quase[eu]}" está quase!</li>}
              {G.palpites.map((x, i) => <li key={i}><b>{nome(x.p)}:</b> {x.t}</li>).reverse()}
              {!G.palpites.length && <li className="fs-mudo">Os palpites errados aparecem aqui.</li>}
            </ul>
            {G.fase === 'revelar' && eu && <button type="button" className="ft-btn" onClick={() => moves.proxima()}>{G.vez >= G.total ? 'Ver placar final' : 'Próximo desenho'}</button>}
          </div>
        </div>
      )}
      {G.fase === 'fim' && <Placar pontos={G.pontos} nome={nome} />}
    </Mesa>
  );
}
