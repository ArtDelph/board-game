import { useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { erroPista, escritores, objetivo, porPessoa, type PistaUnicaState, type Registro } from '../../../games/pistaunica/game';
import { Assentos, Enviar, Mesa, nomeDe, useRelogio, useSomAoMudar } from '../festa/Mesa';
import capa from '../../../assets/capas/pistaunica.svg';
import '../festa/novos.css';
import './pistaunica.css';

const SAIU: Record<Registro['resultado'], string> = { acerto: 'Acertou', passou: 'Passou', erro: 'Errou' };

function Pistas({ n, palavra, onEnviar }: { n: number; palavra: string; onEnviar: (l: string[]) => void }) {
  const [l, setL] = useState<string[]>(Array(n).fill(''));
  const erros = l.map((t) => (t.trim() ? erroPista(palavra, t.trim()) : null));
  const pode = l.every((t) => t.trim()) && !erros.some(Boolean);
  const erro = erros.find(Boolean);
  return (
    <form className="fs-form" onSubmit={(e) => { e.preventDefault(); if (pode) onEnviar(l.map((t) => t.trim())); }}>
      {l.map((t, i) => <input key={i} value={t} maxLength={24} autoFocus={!i} autoComplete="off" autoCapitalize="off" aria-label={`Pista ${i + 1}`} placeholder={n > 1 ? `Pista ${i + 1}` : 'Sua pista'} onChange={(e) => setL(l.map((x, j) => (j === i ? e.target.value : x)))} />)}
      <button type="submit" className="ft-btn" disabled={!pode}>Enviar</button>
      {erro && <p className="fs-erro" role="alert">{erro}</p>}
    </form>
  );
}

export function PistaUnicaBoard({ G, ctx, moves, playerID: eu, matchData }: BoardProps<PistaUnicaState>) {
  const nome = nomeDe(matchData);
  const seg = useRelogio(G, eu, () => moves.tempo());
  useSomAoMudar(`${G.fase}-${G.rodada}`, G.fase === 'fim' ? 'skVitoria' : G.fase === 'dica' ? 'distribuir' : 'virar');

  const espera = G.fase === 'espera';
  const fim = G.fase === 'fim';
  const souAdv = eu === G.adivinhador;
  const escrevo = eu != null && !souAdv;
  const faltam = matchData?.filter((m) => !m.name).length ?? 0;
  const quem = nome(G.adivinhador || '0');

  const status =
    espera ? 'Jogo cooperativo'
    : fim ? (G.venceu ? 'Vocês venceram!' : 'Não foi desta vez')
    : G.fase === 'dica' ? (souAdv ? 'Feche os ouvidos: estão escrevendo as pistas' : G.prontos.includes(eu ?? '') ? 'Esperando as outras pistas' : `Escreva uma pista para ${quem}`)
    : G.fase === 'conferir' ? (escrevo ? 'Risquem as pistas que não valem' : 'As pistas estão sendo conferidas')
    : G.fase === 'palpite' ? (souAdv ? 'Qual é a palavra?' : `${quem} está pensando`)
    : escrevo ? 'O palpite vale?' : 'A mesa decide se vale';

  const pistas = Object.entries(G.pistas).flatMap(([p, l]) => l.map((x, i) => ({ ...x, p, i })));
  const ultimo = G.historico[G.historico.length - 1];

  return (
    <Mesa titulo="Pista Única" status={status} seg={seg} extra={espera ? undefined : `${G.acertos} de ${objetivo(G.cartas)} acertos · ${G.restantes} ${G.restantes === 1 ? 'carta' : 'cartas'}`}>
      <Assentos ids={ctx.playOrder} nome={nome} eu={eu} vez={espera || fim ? null : G.adivinhador}
        marca={(p) => (espera || fim ? null : p === G.adivinhador ? 'adivinha' : G.fase === 'dica' && G.prontos.includes(p) ? 'pronto' : null)} />

      {espera && (
        <section className="fs-cartao fs-comecar">
          <img src={capa} alt="" width={260} style={{ maxWidth: '100%', height: 'auto' }} />
          <p>Uma pessoa adivinha a palavra. As outras escrevem pistas em segredo, e as repetidas somem.</p>
          {eu != null && <button type="button" className="ft-btn" disabled={!!faltam} onClick={() => moves.comecar()}>Começar</button>}
          {!!faltam && <p className="fs-mudo">Falta entrar: {faltam}</p>}
        </section>
      )}

      {!espera && !fim && (
        <section className="fs-cartao pu-cartao">
          {escrevo && G.palavra && <p className="pu-palavra"><small>Palavra secreta</small>{G.palavra}</p>}
          {G.fase === 'dica' && escrevo && !G.prontos.includes(eu) && (
            <>
              <Pistas key={G.palavra} n={porPessoa(ctx.numPlayers)} palavra={G.palavra!} onEnviar={(l) => moves.pistas(l)} />
              {!G.trocou && !G.prontos.length && <button type="button" className="ft-btn ft-btn--sec" onClick={() => moves.trocarPalavra()}>Trocar de palavra</button>}
            </>
          )}
          {G.fase === 'dica' && (!escrevo || G.prontos.includes(eu)) && <p>{G.prontos.length} de {escritores(G, ctx).length} já enviaram.</p>}

          {pistas.length > 0 && (
            <ul className="pu-pistas">
              {pistas.map((x) => (
                <li key={`${x.p}-${x.i}`} data-fora={x.fora || undefined}>
                  <b>{x.t}</b><small>{nome(x.p)}{x.fora ? (x.rep ? ' · repetida' : ' · riscada') : ''}</small>
                  {G.fase === 'conferir' && escrevo && !x.rep && <button type="button" className="ft-btn ft-btn--sec" onClick={() => moves.riscar(x.p, x.i)}>{x.fora ? 'Voltar' : 'Riscar'}</button>}
                </li>
              ))}
            </ul>
          )}

          {G.fase === 'conferir' && escrevo && <button type="button" className="ft-btn" onClick={() => moves.liberar()}>Mostrar para {quem}</button>}
          {(G.fase === 'palpite' || G.fase === 'julgar') && souAdv && !pistas.length && <p>Nenhuma pista sobrou.</p>}
          {G.fase === 'palpite' && souAdv && (
            <>
              <Enviar key={G.rodada} rotulo="Seu palpite" botao="Arriscar" max={40} foco onEnviar={(t) => moves.palpitar(t)} />
              <button type="button" className="ft-btn ft-btn--sec" onClick={() => moves.passar()}>Passar</button>
            </>
          )}
          {G.fase === 'julgar' && <p className="pu-dito">{quem} disse <b>“{G.palpite}”</b></p>}
          {G.fase === 'julgar' && escrevo && (
            <div className="fs-btns">
              <button type="button" className="ft-btn" onClick={() => moves.julgar(true)}>Vale</button>
              <button type="button" className="ft-btn ft-btn--verm" onClick={() => moves.julgar(false)}>Não vale</button>
            </div>
          )}
        </section>
      )}

      {ultimo && (
        <section key={ultimo.rodada} className="fs-cartao pu-cartao" aria-label="Resultado da última rodada">
          <h3>{SAIU[ultimo.resultado]}: {ultimo.palavra}</h3>
          {ultimo.palpite && <p>{nome(ultimo.adivinhador)} disse <b>“{ultimo.palpite}”</b></p>}
          <ul className="pu-pistas">
            {ultimo.pistas.map((x, i) => <li key={i} data-fora={x.fora || undefined}><b>{x.t}</b><small>{nome(x.p)}</small></li>)}
          </ul>
        </section>
      )}
    </Mesa>
  );
}
