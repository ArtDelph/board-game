import { useEffect, useState } from 'react';
import { RECURSOS, geoDe, qtd, tem, type Estado, type Mao, type Recurso } from '../../../games/catan/estado';
import * as MB from '../../../games/catan/mercadores';
import * as R from '../../../games/catan/regras';
import { Custo, Icone, RECURSO_INFO } from './arte';
import { Seletor, limpar } from './Seletor';
import type { Alvos } from './Mapa';

/** Peixes, pontes, moedas e votacao de camelos. */
export function useMercadores(G: Estado, eu: string | null, vez: string, moves: Record<string, (...a: any[]) => void>, nome: (p: string) => string) {
  const [ponte, setPonte] = useState(false);
  const [usar, setUsar] = useState<number[]>([]);
  const [local, setLocal] = useState<number | null>(null);
  const [votos, setVotos] = useState<Mao>({});
  useEffect(() => { setPonte(false); setUsar([]); setLocal(null); setVotos({}); }, [G.turno, G.fase, vez]);

  const meu = eu != null ? G.jog[eu] : undefined;
  const minha = eu === vez && !G.vencedor;
  const acao = minha && G.fase === 'acao';
  const votando = G.fase === 'voto' && !!G.voto && G.voto.ordem[G.voto.i] === eu;

  const mira: { titulo: string; alvos: Alvos; escolher: (id: number) => void; fixa: boolean; pronto?: () => void } | null =
    votando ? { titulo: 'Caravana: toque onde o camelo deve entrar e dê seus votos', alvos: { e: [...MB.vagasCamelo(G).keys()].filter((e) => e !== local) }, escolher: setLocal, fixa: true }
      : ponte && acao ? { titulo: 'Escolha o local da ponte', alvos: { e: G.pontes!.filter((e) => MB.podePonte(G, eu!, e)) }, escolher: (e) => { moves.ponte(e); setPonte(false); }, fixa: false }
        : null;

  const espera = G.fase === 'voto' && G.voto && !votando ? `Votação da caravana: vez de ${nome(G.voto.ordem[G.voto.i])}` : G.fase === 'encerrar' ? (minha ? 'Camelo posto: passe a vez' : `Vez de ${nome(vez)}`) : null;

  const painel = !meu || eu == null || G.vencedor ? null : (
    <>
      {G.voto && (
        <section className="ct-caixa" aria-label="Votação da caravana">
          <ul className="ct-respostas">
            {Object.entries(G.voto.lances).map(([p, l]) => <li key={p}>{nome(p)}: {l.n} voto(s)</li>)}
          </ul>
          {votando && <>
            <Seletor rotulo="Meus votos" chaves={['la', 'trigo']} valor={votos} mudar={setVotos} max={meu.res} />
            <button type="button" className="ft-btn" disabled={local === null} onClick={() => moves.votar(limpar(votos), local)}>{local === null ? 'Toque um local no mapa' : `Votar (${qtd(votos)})`}</button>
          </>}
        </section>
      )}

      {G.peixes && (
        <section className="ct-caixa" aria-label="Seus peixes">
          <strong>Peixes {G.bota && `· botina velha com ${nome(G.bota)}`}</strong>
          <div className="ct-botoes">
            {(G.peixes.maos[eu] ?? []).map((n, i) => <button key={i} type="button" className="ct-mini" aria-pressed={usar.includes(i)} aria-label={`Ficha de ${n} peixe(s)`} onClick={() => setUsar(usar.includes(i) ? usar.filter((x) => x !== i) : [...usar, i])}>{'🐟'.repeat(n)}</button>)}
            {!G.peixes.maos[eu]?.length && <span className="ct-mudo">Nenhum peixe ainda.</span>}
          </div>
          {acao && usar.length > 0 && (() => {
            const total = MB.somaPeixes(usar.map((i) => G.peixes!.maos[eu][i] ?? 0));
            const usarEm = (a: string, arg?: string) => { moves.usarPeixe(a, usar, arg); setUsar([]); };
            return (
              <div className="ct-botoes">
                <span>{total} escolhido(s):</span>
                {total >= 2 && G.onca >= 0 && <button type="button" className="ft-btn" onClick={() => usarEm('onca')}>Tirar a onça (2)</button>}
                {total >= 3 && Object.keys(G.jog).filter((p) => p !== eu && (G.jog[p].nRes ?? qtd(G.jog[p].res)) > 0).map((p) => <button key={p} type="button" className="ft-btn" onClick={() => usarEm('roubar', p)}>Roubar {nome(p)} (3)</button>)}
                {total >= 4 && RECURSOS.map((r) => <button key={r} type="button" className="ct-mini" aria-label={`Pegar ${RECURSO_INFO[r].nome} (4 peixes)`} onClick={() => usarEm('recurso', r)}><Icone r={r} /></button>)}
                {total >= 5 && <button type="button" className="ft-btn" disabled={G.gratis > 0 || !meu.estoque.estrada} onClick={() => usarEm('estrada')}>Estrada (5)</button>}
                {total >= 7 && <button type="button" className="ft-btn" disabled={!G.baralho.length} onClick={() => usarEm('carta')}>Carta (7)</button>}
              </div>
            );
          })()}
          {acao && G.bota === eu && (
            <div className="ct-botoes">
              {Object.keys(G.jog).filter((p) => p !== eu && R.pontos(G, p, false) >= R.pontos(G, eu, false)).map((p) => <button key={p} type="button" className="ft-btn ft-btn--sec" onClick={() => moves.passarBota(p)}>Botina para {nome(p)}</button>)}
            </div>
          )}
        </section>
      )}

      {G.pontes && (
        <section className="ct-caixa" aria-label="Rios">
          <strong>Suas moedas: {MB.moedasDe(G, eu)}</strong>
          <div className="ct-botoes">
            <button type="button" className="ft-btn ft-btn--sec" aria-pressed={ponte} disabled={!acao || G.gratis > 0 || !tem(meu.res, MB.CUSTO_PONTE) || !G.pontes.some((e) => MB.podePonte(G, eu, e)) || geoDe(G).arestas.filter((_, e) => G.pa[e]?.p === eu && G.pa[e].k === 'ponte').length >= 3} onClick={() => setPonte(!ponte)}>Ponte <Custo c={MB.CUSTO_PONTE} /></button>
          </div>
          <div className="ct-botoes" aria-label="Comprar recurso por 2 moedas">
            <span>2 moedas →</span>
            {RECURSOS.map((r: Recurso) => <button key={r} type="button" className="ct-mini" aria-label={`Comprar ${RECURSO_INFO[r].nome}`} disabled={!acao || MB.moedasDe(G, eu) < 2 || (G.compras ?? 0) >= 2} onClick={() => moves.gastarMoedas(r)}><Icone r={r} /></button>)}
          </div>
          <div className="ct-botoes" aria-label="Vender recursos por 1 moeda">
            <span>1 moeda ←</span>
            {RECURSOS.map((r: Recurso) => <button key={r} type="button" className="ct-mini" aria-label={`Trocar ${R.taxa(G, eu, r)} ${RECURSO_INFO[r].nome} por moeda`} disabled={!acao || (meu.res[r] ?? 0) < R.taxa(G, eu, r)} onClick={() => moves.comprarMoeda(r)}>{R.taxa(G, eu, r)}<Icone r={r} s={16} /></button>)}
          </div>
        </section>
      )}
    </>
  );

  return { mira, painel, espera, cancelar: () => setPonte(false) };
}
