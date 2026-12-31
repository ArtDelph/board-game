import { useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { jogavel, naipeDe, valorDe, type MauMauState } from '../../../games/maumau/game';
import { NOME_NAIPE, SIMBOLO, NAIPES, VALORES, curta, faceDe, letra, type Naipe, type Valor } from '../baralho/Carta';
import { Mao } from '../baralho/Mao';
import { Assento, Eu, Mesa, Pilha, nomeDe } from '../baralho/Mesa';
import { assento, useLance } from '../baralho/voo';
import './maumau.css';

const ordV = (c: string) => VALORES.indexOf(valorDe(c) as Valor);
const EFEITO: Record<string, string> = { '7': 'próximo compra 2', '1': 'pula o próximo', queen: 'inverte o sentido', jack: 'escolhe o naipe' };

export function MauMauBoard({ G, ctx, moves, playerID, matchData }: BoardProps<MauMauState>) {
  const [mm, setMm] = useState(false);
  const [sel, setSel] = useState<string | null>(null);
  const [pedindoNaipe, setPedindoNaipe] = useState(false);
  const nome = nomeDe(matchData);
  const eu = playerID ?? '0';
  const minha = !!playerID && ctx.currentPlayer === playerID && !ctx.gameover;
  const mao = [...(G.maos[eu] ?? [])].filter((c) => c !== 'x').sort((a, b) => NAIPES.indexOf(naipeDe(a) as Naipe) - NAIPES.indexOf(naipeDe(b) as Naipe) || ordV(a) - ordV(b));
  const topo = G.descarte[G.descarte.length - 1];
  const i = ctx.playOrder.indexOf(eu);
  const outros = [...ctx.playOrder.slice(i + 1), ...ctx.playOrder.slice(0, i)];
  const naipe = G.naipe as Naipe;
  const escolhida = minha && sel && mao.includes(sel) && jogavel(G, sel) ? sel : null;
  const escolhendo = !!escolhida && pedindoNaipe;
  const algumaServe = minha && mao.some((c) => jogavel(G, c));

  const lance = useLance(G, (a, b) => {
    for (const p of ctx.playOrder) {
      const d = (b.maos[p]?.length ?? 0) - (a.maos[p]?.length ?? 0);
      const quem = p === playerID ? 'Você' : nome(p);
      const t = b.descarte[b.descarte.length - 1];
      if (d !== 0 && t !== a.descarte[a.descarte.length - 1]) {
        const v = valorDe(t);
        return `${quem} jogou ${curta(faceDe(t))}${v === 'jack' ? ` e pediu ${NOME_NAIPE[b.naipe as Naipe]}` : EFEITO[v] ? ` (${EFEITO[v]})` : ''}`;
      }
      if (d > 0) return `${quem} comprou ${d}`;
    }
    return null;
  });
  const ultimoAJogar = useQuemJogou(G, ctx.playOrder);

  const limpar = () => { setSel(null); setPedindoNaipe(false); };
  const jogar = (c: string, n?: string) => { moves.jogar(c, n, mm); setMm(false); limpar(); };
  const usar = (c: string) => { if (valorDe(c) === 'jack') { setSel(c); setPedindoNaipe(true); } else jogar(c); };
  const precisaGritar = minha && G.maumau && mao.length === 2;

  const status = ctx.gameover ? `${nome(ctx.gameover.winner)} venceu!` : minha ? (escolhendo ? 'Escolha o novo naipe' : G.comprou ? 'Jogue a carta comprada ou passe' : G.pend > 0 ? `Responda com um 7 ou compre ${G.pend}` : algumaServe ? 'Sua vez: jogue uma carta destacada' : 'Sua vez: nada serve, compre do monte') : `Vez de ${nome(ctx.currentPlayer)}`;
  const motivo = G.pend > 0 ? 'Agora só vale outro 7.' : `Precisa ser de ${NOME_NAIPE[naipe]}, um ${letra(valorDe(topo))} ou um Valete.`;
  const dica = !minha ? '' : escolhida ? (escolhendo ? '' : 'Toque de novo para jogar.') : algumaServe ? `Vale ${NOME_NAIPE[naipe]}, ${letra(valorDe(topo))} ou Valete.` : G.comprou ? '' : 'Nenhuma carta serve: compre do monte.';

  return (
    <Mesa classe="maumau" titulo="Mau-Mau" status={status} minha={minha}
      info={(
        <>
          <span className="maumau-naipe" data-verm={naipe === 'heart' || naipe === 'diamond' || undefined}>Naipe <b key={naipe}>{SIMBOLO[naipe]} {NOME_NAIPE[naipe]}</b></span>
          <span className="maumau-sentido">Sentido
            <svg viewBox="0 0 24 24" width="18" height="18" role="img" aria-label={G.dir === 1 ? 'horário' : 'anti-horário'} data-dir={G.dir}><path d="M4 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </span>
        </>
      )}
      nAdv={outros.length}
      adv={outros.map((p) => <Assento key={p} p={p} nome={nome(p)} n={G.maos[p]?.length ?? 0} vez={!ctx.gameover && ctx.currentPlayer === p} sub={G.maos[p]?.length === 1 ? <b className="maumau-uma">última!</b> : undefined} />)}
      centro={(
        <div className="mb-papel mb-pilhas">
          <Pilha tipo="monte" n={G.monte.length + (G.descarte.length > 1 ? 1 : 0)} rotulo={minha && !G.comprou ? `Comprar ${G.pend || 1}` : `Monte: ${G.monte.length}`} pode={minha && !G.comprou} acao={`Comprar ${G.pend || 1}`} onClick={() => { limpar(); moves.comprar(); }} />
          <Pilha tipo="descarte" topo={{ id: topo, face: faceDe(topo) }} n={G.descarte.length} de={ultimoAJogar ? assento(ultimoAJogar) : undefined} rotulo={G.pend > 0 ? <span className="maumau-pend">Compra +{G.pend}</span> : 'Descarte'} />
        </div>
      )}
      mao={(
        <Mao de='[data-pilha="monte"]' sel={escolhida ? [escolhida] : []} dica={dica} eu={<Eu p={eu} nome={nome(eu)} vez={minha}>{playerID ? null : `${G.maos[eu]?.length ?? 0} cartas`}</Eu>}
          itens={mao.map((c) => ({ id: c, face: faceDe(c), ok: minha ? jogavel(G, c) : undefined, motivo }))}
          extra={precisaGritar && <button type="button" className="mb-ordenar maumau-grito" aria-pressed={mm} onClick={() => setMm(!mm)} title="Ao ficar com 1 carta, avise. Quem esquece compra 2.">{mm ? 'Vai gritar Mau-Mau!' : 'Gritar Mau-Mau!'}</button>}
          onToque={minha ? (c, direto) => { setPedindoNaipe(false); if (direto || escolhida === c) usar(c); else setSel(c); } : undefined} />
      )}
      base={escolhendo ? (
        <>
          {NAIPES.map((n) => <button key={n} type="button" className="mb-btn mb-btn--papel maumau-escolha" data-verm={n === 'heart' || n === 'diamond' || undefined} aria-label={NOME_NAIPE[n]} title={NOME_NAIPE[n]} onClick={() => jogar(escolhida, n)}>{SIMBOLO[n]}</button>)}
          <button type="button" className="mb-btn mb-btn--papel" onClick={limpar}>Cancelar</button>
        </>
      ) : (
        <>
          {escolhida && <button type="button" className="mb-btn mb-btn--jogar" onClick={() => usar(escolhida)}>Jogar {curta(faceDe(escolhida))}</button>}
          {minha && G.comprou && <button type="button" className="mb-btn mb-btn--papel" onClick={() => { limpar(); moves.passar(); }}>Passar</button>}
          {!escolhida && !(minha && G.comprou) && (G.aviso
            ? <span className="mb-lance maumau-aviso">{nome(G.aviso.split('|')[0])} {G.aviso.split('|')[1]}</span>
            : <span className="mb-lance" aria-live="polite">{lance}</span>)}
        </>
      )} />
  );
}

/** De qual assento saiu a carta do topo (o descarte pode pular ou inverter a ordem). */
function useQuemJogou(G: MauMauState, ordem: string[]) {
  const [ant, setAnt] = useState({ G, quem: undefined as string | undefined });
  const topo = (g: MauMauState) => g.descarte[g.descarte.length - 1];
  if (topo(ant.G) !== topo(G)) {
    const quem = ordem.find((p) => (G.maos[p]?.length ?? 0) !== (ant.G.maos[p]?.length ?? 0));
    setAnt({ G, quem });
    return quem;
  }
  if (ordem.some((p) => G.maos[p]?.length !== ant.G.maos[p]?.length)) setAnt({ G, quem: ant.quem });
  return ant.quem;
}
