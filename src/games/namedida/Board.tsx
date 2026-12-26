import { useEffect, useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { erro, meio, nota, objetivo, type NaMedidaState } from '../../../games/namedida/game';
import { ITENS } from '../../../games/namedida/itens';
import { lideres } from '../../../games/festa';
import { Assentos, Avatar, Mesa, nomeDe, Placar, useRelogio, useSomAoMudar } from '../festa/Mesa';
import { formatar, Palco } from './Figura';
import capa from '../../../assets/capas/namedida.svg';
import '../festa/novos.css';
import './namedida.css';

const distancia = (v: number, real: number) => {
  const p = Math.round((erro(v, real) - 1) * 100);
  return p === 0 ? 'na medida exata' : `${p}% ${v > real ? 'a mais' : 'a menos'}`;
};

export function NaMedidaBoard({ G, ctx, moves, playerID: eu, matchData }: BoardProps<NaMedidaState>) {
  const nome = nomeDe(matchData);
  const seg = useRelogio(G, eu, () => moves.tempo());
  useSomAoMudar(`${G.fase}-${G.rodada}`, G.fase === 'fim' ? 'skVitoria' : G.fase === 'palpite' ? 'distribuir' : 'virar');

  const alvo = ITENS[G.alvo];
  const base = ITENS[G.ref];
  const meu = eu != null ? G.palpites[eu] : undefined;
  // A régua é logarítmica: cada passo aumenta a mesma porcentagem.
  const passoDe = (cm: number) => Math.round((Math.log(cm / G.min) / Math.log(G.max / G.min)) * 1000);
  const cmDe = (passo: number) => G.min * (G.max / G.min) ** (passo / 1000);
  const [passo, setPasso] = useState(500);
  useEffect(() => setPasso(meu === undefined ? 500 : passoDe(meu)), [G.rodada]); // eslint-disable-line react-hooks/exhaustive-deps
  const valor = cmDe(passo);

  const espera = G.fase === 'espera';
  const fim = G.fase === 'fim';
  const juntos = G.modo === 'juntos';
  const pronto = eu != null && G.prontos.includes(eu);
  const faltam = matchData?.filter((m) => !m.name).length ?? 0;
  const dados = Object.entries(G.palpites);
  const venceu = G.total >= objetivo(G.rodadas);

  const status =
    espera ? (juntos ? 'Jogo em equipe' : 'Duelo de palpites')
    : fim ? (juntos ? (venceu ? 'Vocês venceram!' : 'Não foi desta vez') : `Venceu: ${lideres(G.pontos).map(nome).join(' e ')}`)
    : G.fase === 'resultado' ? 'Medida revelada'
    : pronto ? 'Esperando os outros' : `Estique: ${alvo.nome}`;

  const enviar = () => { if (eu != null) moves.opinar(cmDe(passo)); };

  const melhor = juntos ? G.resposta : dados.length ? [...dados].sort((a, b) => erro(a[1], alvo.cm) - erro(b[1], alvo.cm))[0][1] : null;

  return (
    <Mesa titulo="Na Medida" status={status} seg={seg} extra={espera || fim ? undefined : `Rodada ${G.rodada} de ${G.rodadas}${juntos ? ` · ${G.total} de ${objetivo(G.rodadas)} pontos` : ''}`}>
      <Assentos ids={ctx.playOrder} nome={nome} eu={eu} pontos={juntos || espera ? undefined : G.pontos} ganho={G.fase === 'resultado' ? G.ganho : undefined}
        marca={(p) => (G.fase === 'palpite' && G.prontos.includes(p) ? 'pronto' : null)} />

      {espera && (
        <section className="fs-cartao fs-comecar">
          <img src={capa} alt="" width={260} style={{ maxWidth: '100%', height: 'auto' }} />
          <p>{juntos ? 'Aparece um tamanho conhecido. Conversem e estiquem o outro item até a medida certa.' : 'Aparece um tamanho conhecido. Cada um estica o outro item em segredo: quem chegar mais perto pontua.'}</p>
          {eu != null && <button type="button" className="ft-btn" disabled={faltam > 0} onClick={() => moves.comecar()}>Começar</button>}
          {faltam > 0 && <p className="fs-mudo">Falta entrar: {faltam}</p>}
        </section>
      )}

      {G.fase === 'palpite' && (
        <section className="fs-cartao nm-cartao">
          <Palco figuras={[
            { item: base, cm: base.cm, tipo: 'ref', legenda: 'Referência' },
            { item: alvo, cm: valor, tipo: 'palpite', legenda: eu != null ? 'Seu palpite' : 'Palpite' },
          ]} />
          {eu != null && (
            <>
              <input className="nm-regua" type="range" min={0} max={1000} value={passo} aria-label={`Tamanho de ${alvo.nome}`} aria-valuetext={formatar(valor)}
                onChange={(e) => setPasso(Number(e.target.value))} onPointerUp={enviar} onKeyUp={enviar} />
              <div className="fs-btns">
                <button type="button" className="ft-btn ft-btn--sec" aria-label="Um pouco menor" onClick={() => { const n = Math.max(0, passo - 5); setPasso(n); moves.opinar(cmDe(n)); }}>−</button>
                <button type="button" className="ft-btn" disabled={pronto && meu !== undefined && passoDe(meu) === passo} onClick={() => moves.fechar(valor)}>{pronto ? 'Pronto ✓' : 'Está na medida'}</button>
                <button type="button" className="ft-btn ft-btn--sec" aria-label="Um pouco maior" onClick={() => { const n = Math.min(1000, passo + 5); setPasso(n); moves.opinar(cmDe(n)); }}>+</button>
              </div>
            </>
          )}
          {juntos && dados.length > 0 && (
            <div className="nm-opinioes">
              <h3>Opiniões (toque para ver)</h3>
              <ul>
                {dados.sort((a, b) => a[1] - b[1]).map(([p, v]) => (
                  <li key={p}><button type="button" onClick={() => setPasso(passoDe(v))}><Avatar p={p} nome={nome(p)} />{nome(p)}<b>{formatar(v)}</b></button></li>
                ))}
              </ul>
              <p className="fs-mudo">A mesa responde com o meio das opiniões: <b>{formatar(meio(dados.map(([, v]) => v)))}</b></p>
            </div>
          )}
        </section>
      )}

      {(G.fase === 'resultado' || fim) && (
        <section key={G.rodada} className="fs-cartao nm-cartao">
          <Palco figuras={[
            { item: base, cm: base.cm, tipo: 'ref', legenda: 'Referência' },
            { item: alvo, cm: alvo.cm, tipo: 'real', legenda: 'Tamanho real' },
            ...(melhor != null ? [{ item: alvo, cm: melhor, tipo: 'palpite' as const, legenda: juntos ? 'Resposta da mesa' : 'Mais perto' }] : []),
          ]} />
          {juntos && <h3>{G.resposta === null ? 'Ninguém palpitou' : `${distancia(G.resposta, alvo.cm)}: ${nota(G.resposta, alvo.cm)} de 3 pontos`}</h3>}
          <ul className="nm-lista">
            {dados.sort((a, b) => erro(a[1], alvo.cm) - erro(b[1], alvo.cm)).map(([p, v]) => (
              <li key={p}><Avatar p={p} nome={nome(p)} /><strong>{nome(p)}</strong><span>{formatar(v)} · {distancia(v, alvo.cm)}</span></li>
            ))}
          </ul>
          {G.fase === 'resultado' && eu != null && <button type="button" className="ft-btn" onClick={() => moves.proxima()}>{G.rodada >= G.rodadas ? 'Ver o final' : 'Próxima'}</button>}
        </section>
      )}

      {fim && (juntos
        ? <section className="fs-cartao"><h3>{G.total} de {objetivo(G.rodadas)} pontos</h3></section>
        : <Placar pontos={G.pontos} nome={nome} />)}
    </Mesa>
  );
}
