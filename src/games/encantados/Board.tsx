import type { BoardProps } from 'boardgame.io/react';
import { motion } from 'motion/react';
import { useState } from 'react';
import { CARTAS, CRIATURAS, DADOS, META_FAMA, rolagensDe, TROCA, vidaMax, type EncantadosState } from '../../../games/encantados/game';
import { Mesa, nomeDe, useSomAoMudar } from '../festa/Mesa';
import { Criatura, Dado, NOMES_FACE } from './Arte';
import '../festa/novos.css';
import './encantados.css';

export function EncantadosBoard({ G, ctx, moves, playerID: eu, matchData }: BoardProps<EncantadosState>) {
  const nome = nomeDe(matchData);
  const vez = ctx.currentPlayer;
  const fim = !!ctx.gameover;
  const minha = !fim && eu === vez;
  const faltam = matchData?.some((m) => !m.name);
  const b = G.bichos[vez];
  // Dados seguros valem só para a vez em que foram marcados.
  const [seg, setSeg] = useState<{ turno: number; i: number[] }>({ turno: 0, i: [] });
  const presos = seg.turno === ctx.turn ? seg.i : [];
  const podeRolar = minha && G.fase === 'rolar' && G.rolagens < rolagensDe(b);
  const podeSegurar = podeRolar && G.rolagens > 0;
  useSomAoMudar(`${G.lance}-${vez}-${G.fase}-${fim}`, fim ? 'skVitoria' : G.fase === 'recuo' ? 'contestar' : 'virar');

  const status = fim
    ? `Venceu: ${(ctx.gameover.vencedores as string[]).map(nome).join(' e ')}`
    : G.fase === 'recuo' ? (eu === G.clareira ? 'Ficar ou recuar?' : `${nome(G.clareira!)} decide se recua`)
    : minha ? (G.fase === 'comprar' ? 'Compre ou passe a vez' : G.rolagens ? 'Segure dados, role ou resolva' : 'Sua vez: role os dados')
    : `Vez de ${nome(vez)}`;

  return (
    <Mesa titulo="King of Tokyo" status={status} extra={`${META_FAMA} de fama vence`}>
      <ul className="en-bichos" aria-label="Jogadores">
        {Object.entries(G.bichos).map(([p, x]) => (
          <li key={p} data-assento={p} data-eu={p === eu || undefined} data-vez={(!fim && p === vez) || undefined} data-fora={!x.vida || undefined}>
            <Criatura p={Number(p)} />
            <div>
              <strong>{nome(p)}</strong>
              <small>{CRIATURAS[Number(p)]}{G.clareira === p ? ' · na Clareira' : ''}</small>
              <span>{x.vida ? `Vida ${x.vida}/${vidaMax(x)}` : 'Fora'} · Fama {x.fama} · Axé {x.axe}</span>
              {x.poderes.length > 0 && (
                <details><summary>Poderes ({x.poderes.length})</summary>{x.poderes.map((c) => <p key={c}><b>{CARTAS[c].nome}:</b> {CARTAS[c].texto}</p>)}</details>
              )}
            </div>
          </li>
        ))}
      </ul>

      <section className="fs-cartao en-centro">
        <p className="en-clareira">{G.clareira ? <><Criatura p={Number(G.clareira)} /><span>{nome(G.clareira)} domina a Clareira</span></> : <span>A Clareira está vazia</span>}</p>
        {G.aviso && <p className="en-aviso" role="status">{G.aviso}</p>}
        <div className="en-dados" role="group" aria-label="Dados">
          {Array.from({ length: DADOS }, (_, i) => {
            const f = G.dados[i];
            const preso = presos.includes(i);
            return (
              <motion.button key={preso ? `p${i}` : `${G.lance}-${i}`} type="button" initial={{ rotate: -90, scale: 0.6 }} animate={{ rotate: 0, scale: 1 }} disabled={!podeSegurar} aria-pressed={preso} aria-label={f ? `${NOMES_FACE[f]}${preso ? ', seguro' : ''}` : 'dado'}
                onClick={() => setSeg({ turno: ctx.turn, i: preso ? presos.filter((x) => x !== i) : [...presos, i] })}>
                <Dado f={f} />
                <small>{f ? NOMES_FACE[f] : '-'}</small>
              </motion.button>
            );
          })}
        </div>
        {minha && G.fase === 'rolar' && (
          <div className="en-acoes">
            <button type="button" className="ft-btn ft-btn--verm" disabled={!!faltam || !podeRolar || presos.length >= DADOS} onClick={() => moves.rolar(presos)}>Rolar ({rolagensDe(b) - G.rolagens})</button>
            <button type="button" className="ft-btn" disabled={!G.rolagens} onClick={() => moves.resolver()}>Resolver</button>
          </div>
        )}
        {G.fase === 'recuo' && eu === G.clareira && !fim && (
          <div className="en-acoes">
            <button type="button" className="ft-btn" onClick={() => moves.recuar(false)}>Ficar</button>
            <button type="button" className="ft-btn ft-btn--verm" onClick={() => moves.recuar(true)}>Recuar</button>
          </div>
        )}
        {faltam && <p className="fs-mudo">Esperando todos entrarem.</p>}
      </section>

      {!fim && (
        <section className="fs-cartao en-centro" aria-label="Mercado">
          <ul className="en-mercado">
            {G.mercado.map((id, i) => (
              <li key={`${id}-${i}`}>
                <button type="button" disabled={!minha || G.fase !== 'comprar' || b.axe < CARTAS[id].custo} onClick={() => moves.comprar(i)}>
                  <strong>{CARTAS[id].nome}</strong>
                  <span>{CARTAS[id].texto}</span>
                  <em>{CARTAS[id].custo} axé · {CARTAS[id].fica ? 'poder' : 'na hora'}</em>
                </button>
              </li>
            ))}
          </ul>
          {minha && G.fase === 'comprar' && (
            <div className="en-acoes">
              <button type="button" className="ft-btn" disabled={b.axe < TROCA} onClick={() => moves.renovar()}>Trocar cartas ({TROCA} axé)</button>
              <button type="button" className="ft-btn ft-btn--verm" onClick={() => moves.passar()}>Passar a vez</button>
            </div>
          )}
        </section>
      )}
    </Mesa>
  );
}
