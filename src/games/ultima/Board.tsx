import { useEffect, useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { motion } from 'motion/react';
import { CORES, LIMITE, corDe, podeJogar, temJogada, valorDe, type UltimaState } from '../../../games/ultima/game';
import { Assentos, Mesa, nomeDe, Placar, useSomAoMudar } from '../festa/Mesa';
import { Carta, Forma, NOMES_COR, nomeCarta, TINTAS } from './Carta';
import '../festa/novos.css';
import './ultima.css';

const ordemMao = (a: string, b: string) => `${corDe(a)} ${valorDe(a)}`.localeCompare(`${corDe(b)} ${valorDe(b)}`);

export function UltimaBoard({ G, ctx, moves, playerID: eu, matchData }: BoardProps<UltimaState>) {
  const nome = nomeDe(matchData);
  const fim = !!ctx.gameover;
  const faltam = !!matchData?.some((m) => !m.name);
  const mao = (eu != null && G.maos[eu]) || [];
  const minha = !fim && !faltam && eu === G.vez;
  const fora = eu != null && G.fora.includes(eu);
  const topo = G.descarte[G.descarte.length - 1];
  /** Carta esperando escolher cor (curinga) ou parceiro de troca (7). */
  const [escolha, setEscolha] = useState<string | null>(null);
  useEffect(() => setEscolha(null), [G.vez, topo, mao.length]);
  useSomAoMudar(`${topo}-${G.vez}-${G.aviso?.t}-${fim}`, fim ? 'skVitoria' : G.aviso?.t === 'cobrado' || G.aviso?.t === 'fora' ? 'contestar' : 'virar');

  const quem = (p: string) => (p === eu ? 'Você' : nome(p));
  const AVISOS: Record<string, (p: string, alvo: string) => string> = {
    venceu: (p) => `${quem(p)} venceu a mão anterior.`,
    fora: (p) => `${quem(p)} chegou a ${LIMITE} cartas e saiu.`,
    troca: (p, a) => `${quem(p)} trocou de mão com ${quem(a)}.`,
    roda: () => 'Todas as mãos passaram adiante.',
    caca: (p) => `${quem(p)} comprou até sair a cor.`,
    comprou: (p) => `${quem(p)} comprou e perdeu a vez.`,
    grito: (p) => `${quem(p)}: "Última!"`,
    cobrado: (p) => `${quem(p)} esqueceu o "Última!" e comprou 2.`,
  };
  const podeComprar = minha && !G.comprou && (!!G.pend || !temJogada(G, eu!));
  const status = fim ? `Venceu: ${(ctx.gameover.vencedores as string[]).map(nome).join(' e ')}`
    : faltam ? 'Esperando todos entrarem'
    : minha ? (G.pend ? `Cubra ou compre ${G.pend}` : G.comprou ? 'Jogue a carta comprada' : podeComprar ? 'Sem jogada: compre' : 'Sua vez: jogue uma carta')
    : `Vez de ${nome(G.vez)}`;

  const tocar = (c: string) => {
    const troca = G.semdo && valorDe(c) === '7' && mao.length > 1;
    if (corDe(c) === 'x' || troca) setEscolha(escolha === c ? null : c);
    else moves.jogar(c);
  };
  const podeGritar = !fim && !faltam && eu != null && (G.devendo.includes(eu) || (minha && mao.length === 2 && G.gritou !== eu));
  const cobraveis = fim || eu == null || fora ? [] : G.devendo.filter((p) => p !== eu);
  const ids = Object.keys(G.maos);

  return (
    <Mesa titulo="Última!" status={status} extra={[G.semdo && `Sem dó: com ${LIMITE} cartas, sai`, G.rodadas > 1 && `Mão ${G.rodada} de ${G.rodadas}`].filter(Boolean).join(' · ') || undefined}>
      <Assentos ids={ids} nome={nome} eu={eu} vez={fim ? null : G.vez} pontos={Object.fromEntries(ids.map((p) => [p, G.maos[p].length]))}
        marca={(p) => (G.fora.includes(p) ? 'fora' : G.devendo.includes(p) ? 'calado' : G.pontos[p] ? `${G.pontos[p]} pts` : null)} />
      {G.aviso && !fim && <p className="ul-aviso" role="status">{AVISOS[G.aviso.t](G.aviso.p, G.aviso.alvo ?? '')}</p>}
      {fim ? (
        <Placar pontos={G.pontos} nome={nome} />
      ) : (
        <>
          <section className="ul-centro ic-carta" aria-label="Mesa">
            <button type="button" className="ul-pilha" disabled={!podeComprar} onClick={() => moves.comprar()}>
              <Carta c="?" />
              <span>{G.pend && minha ? `Comprar ${G.pend}` : 'Comprar'} ({G.monte.length})</span>
            </button>
            <div className="ul-pilha">
              <motion.div key={topo} initial={{ scale: 1.25, rotate: 8, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }}><Carta c={topo} /></motion.div>
              <span className="ul-cor" style={{ borderColor: TINTAS[G.cor] }}>
                <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><Forma cor={G.cor} x={8} y={8} /></svg>{NOMES_COR[G.cor]}
              </span>
            </div>
            <p className="ul-sentido"><motion.span key={G.dir} initial={{ rotate: G.dir * -180 }} animate={{ rotate: 0 }} aria-hidden="true">{G.dir === 1 ? '↻' : '↺'}</motion.span>{G.dir === 1 ? 'horário' : 'anti-horário'}{G.pend ? <b>acumulou +{G.pend}</b> : null}</p>
          </section>

          {escolha && minha && (
            <section className="ul-escolha" role="group" aria-label="Escolha">
              <strong>{corDe(escolha) === 'x' ? 'Qual cor?' : 'Trocar de mão com quem?'}</strong>
              {corDe(escolha) === 'x'
                ? CORES.map((cor) => <button key={cor} type="button" className="ft-btn ul-corbtn" style={{ background: TINTAS[cor] }} onClick={() => moves.jogar(escolha, { cor })}>{NOMES_COR[cor]}</button>)
                : ids.filter((p) => p !== eu && !G.fora.includes(p)).map((p) => <button key={p} type="button" className="ft-btn ft-btn--sec" onClick={() => moves.jogar(escolha, { alvo: p })}>{nome(p)} ({G.maos[p].length})</button>)}
              <button type="button" className="ft-btn ft-btn--sec" onClick={() => setEscolha(null)}>Cancelar</button>
            </section>
          )}

          <div className="ul-acoes">
            {podeGritar && <button type="button" className="ft-btn ft-btn--verm" onClick={() => moves.gritar()}>Última!</button>}
            {cobraveis.map((p) => <button key={p} type="button" className="ft-btn" onClick={() => moves.cobrar(p)}>Cobrar {nome(p)}</button>)}
            {minha && G.comprou && !G.semdo && <button type="button" className="ft-btn ft-btn--sec" onClick={() => moves.passar()}>Passar</button>}
          </div>

          {fora ? <p className="fs-mudo">Você saiu desta mão.</p> : (
            <ul className="ul-mao" aria-label="Sua mão" data-minha={minha || undefined}>
              {[...mao].sort(ordemMao).map((c) => {
                const vale = minha && podeJogar(G, eu!, c);
                return (
                  <li key={c}>
                    <button type="button" disabled={!vale} data-vale={vale || undefined} aria-pressed={escolha === c} aria-label={nomeCarta(c)} title={nomeCarta(c)} onClick={() => tocar(c)}><Carta c={c} /></button>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </Mesa>
  );
}
