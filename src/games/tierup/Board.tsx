import type { BoardProps } from 'boardgame.io/react';
import { motion } from 'motion/react';
import { MAX_RESPOSTA, NIVEIS, paraColocar, type Nivel, type TierUpState } from '../../../games/tierup/game';
import { Assentos, Comecar, Enviar, Mesa, nomeDe, useSomAoMudar } from '../festa/Mesa';
import '../festa/novos.css';
import './tierup.css';

export function TierUpBoard({ G, ctx, moves, playerID: eu, matchData }: BoardProps<TierUpState>) {
  const nome = nomeDe(matchData);
  const fim = !!ctx.gameover;
  const { fase } = G;
  const aberto = fase === 'revelado' || fase === 'fim';
  useSomAoMudar(`${G.rodada}-${fase}`, fase === 'fim' ? 'skVitoria' : fase === 'revelado' ? 'virar' : 'distribuir');

  const respondeu = (p: string) => G.respostas[p] !== undefined;
  const meuNivel = eu != null ? G.niveis[eu] : undefined;
  const alvo = eu != null && fase === 'montar' ? paraColocar(G, ctx.playOrder, eu) : null;
  const posso = fase === 'ajustar' && eu != null;
  const euPronto = eu != null && !!G.pronto[eu];
  const naRodada = ctx.playOrder.filter(respondeu);
  const certos = naRodada.filter((p) => G.posicoes[p] === G.niveis[p]).length;

  // Quem ainda falta agir: se alguém daí caiu, a mesa pode seguir sem a pessoa.
  const pendentes = fase === 'escrever' ? ctx.playOrder.filter((p) => !respondeu(p))
    : fase === 'montar' ? ctx.playOrder.filter((p) => { const a = paraColocar(G, ctx.playOrder, p); return a && !G.posicoes[a]; })
    : fase === 'ajustar' ? ctx.playOrder.filter((p) => !G.pronto[p]) : [];
  const caiu = pendentes.some((p) => matchData?.find((m) => String(m.id) === p)?.isConnected === false);

  const status = fim ? `${G.acertos} de ${G.jogadas} no nível certo`
    : fase === 'espera' ? 'Aguardando o começo'
    : fase === 'escrever' ? (eu != null && !respondeu(eu) ? 'Escreva algo do tema que seja do seu nível' : 'Aguardando as respostas')
    : fase === 'montar' ? (alvo ? `Onde vai "${G.respostas[alvo]}", de ${nome(alvo)}?` : 'Montando a tier list')
    : fase === 'ajustar' ? (euPronto ? 'Aguardando os outros marcarem Pronto' : 'Debatam e mexam à vontade; depois marquem Pronto')
    : `${certos} de ${naRodada.length} no nível certo`;

  const ficha = (p: string, nivel: Nivel) => {
    const i = NIVEIS.indexOf(nivel);
    const mexe = posso && p !== eu;
    return (
      <motion.li layoutId={`tu-${p}`} key={p} data-ok={aberto ? G.niveis[p] === nivel : undefined}>
        <span><strong>{G.respostas[p]}</strong><small>{nome(p)}{p === eu ? ' (você)' : ''}{aberto ? ` · era ${G.niveis[p]}` : ''}</small></span>
        {mexe && (
          <span className="tu-setas">
            <button type="button" disabled={i === 0} aria-label={`Subir "${G.respostas[p]}"`} onClick={() => moves.ajustar(p, nivel, -1)}>▲</button>
            <button type="button" disabled={i === NIVEIS.length - 1} aria-label={`Descer "${G.respostas[p]}"`} onClick={() => moves.ajustar(p, nivel, 1)}>▼</button>
          </span>
        )}
      </motion.li>
    );
  };

  return (
    <Mesa titulo="Tier Up" status={status} extra={fase === 'espera' ? undefined : `Rodada ${G.rodada} de ${G.rodadas} · ${G.acertos} pontos do grupo`}>
      <Assentos ids={ctx.playOrder} nome={nome} eu={eu}
        marca={(p) => (fase === 'escrever' && respondeu(p) ? 'respondeu' : fase === 'ajustar' && G.pronto[p] ? 'pronto' : null)} />
      {fase === 'espera' ? (
        <Comecar arte="tierup" matchData={matchData} eu={eu} onClick={() => moves.comecar()} texto={`Cooperativo, ${G.rodadas} rodada(s): cada um escreve no seu nível secreto e a mesa monta a tier list.`} />
      ) : (
        <>
          <section className="fs-cartao tu-tema" aria-label="Tema da rodada">
            <p><small>Tema</small><strong>{G.tema}</strong></p>
            {meuNivel && !aberto && <p className="tu-meu" data-nivel={meuNivel}><small>Seu nível</small><strong>{meuNivel}</strong></p>}
          </section>

          {fase === 'escrever' ? (
            <>
              {eu != null && (respondeu(eu)
                ? <p className="fs-mudo">Sua resposta: <b>{G.respostas[eu]}</b></p>
                : <Enviar key={`${G.rodada}-${G.tema}`} rotulo="Sua resposta" botao="Enviar" max={MAX_RESPOSTA} onEnviar={(t) => moves.responder(t)} />)}
              {eu != null && !Object.keys(G.respostas).length && <button type="button" className="ft-btn ft-btn--sec" onClick={() => moves.trocarTema(G.rodada)}>Trocar tema</button>}
            </>
          ) : (
            <ol className="tu-lista" aria-label="Tier list">
              {NIVEIS.map((n) => (
                <li key={n} data-nivel={n}>
                  <b>{n}</b>
                  <ul>{ctx.playOrder.filter((p) => respondeu(p) && G.posicoes[p] === n).map((p) => ficha(p, n))}</ul>
                  {alvo && <button type="button" className="tu-aqui" aria-pressed={G.posicoes[alvo] === n} aria-label={`Pôr no nível ${n}`} onClick={() => moves.colocar(n)}>Aqui</button>}
                </li>
              ))}
            </ol>
          )}

          <div className="fs-btns">
            {posso && <button type="button" className="ft-btn" aria-pressed={euPronto} onClick={() => moves.pronto()}>{euPronto ? 'Cancelar pronto' : 'Pronto'}</button>}
            {fase === 'revelado' && eu != null && <button type="button" className="ft-btn" onClick={() => moves.proxima(G.rodada)}>{G.rodada >= G.rodadas ? 'Ver resultado' : 'Próxima rodada'}</button>}
            {caiu && eu != null && <button type="button" className="ft-btn ft-btn--sec" onClick={() => moves.seguir(fase, G.rodada)}>Alguém caiu: seguir</button>}
          </div>
          {fase === 'ajustar' && G.ultimo && <p className="fs-mudo" role="status">{nome(G.ultimo.p)} moveu "{G.respostas[G.ultimo.alvo]}" para {G.ultimo.para}.</p>}
        </>
      )}
    </Mesa>
  );
}
