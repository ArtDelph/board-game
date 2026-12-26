import { useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import {
  contar, CUSTO, erguiveis, MAX_FESTAS, MAX_OFERTAS, META, placar, podeErguer, podePovoar, podeTrilhar, povoaveis, taxa, tem, trilhaveis, vitimas, type ArraialState,
} from '../../../games/arraial/game';
import { HEXES, PAPEL, RECURSOS, SIMBOLO } from '../../../games/arraial/mapa';
import { Assentos, Mesa, nomeDe, Placar, useSomAoMudar } from '../festa/Mesa';
import { DONO, Mapa, type Alvo } from './Mapa';
import '../festa/novos.css';
import './arraial.css';

export function Recurso({ r, n }: { r: number; n?: number }) {
  return <span className="ar-carta" style={{ background: PAPEL[r] }}><b aria-hidden="true">{SIMBOLO[r]}</b><span>{RECURSOS[r]}</span>{n != null && <em>×{n}</em>}</span>;
}
const lista = (q: number[]) => q.map((n, r) => (n ? `${n} ${RECURSOS[r]}` : '')).filter(Boolean).join(' + ');
const VAZIO = [0, 0, 0, 0, 0];

export function ArraialBoard({ G, ctx, moves, playerID: eu, matchData }: BoardProps<ArraialState>) {
  const nome = nomeDe(matchData);
  const fim = !!ctx.gameover;
  const vez = ctx.currentPlayer;
  const faltam = !!matchData?.some((m) => !m.name);
  const agir = !fim && eu === vez && !faltam;
  const [modo, setModo] = useState<'trilha' | 'povoado' | 'vila' | null>(null);
  const [hex, setHex] = useState<number | null>(null);
  const [da, setDa] = useState(VAZIO);
  const [quer, setQuer] = useState(VAZIO);
  const [banco, setBanco] = useState<[number, number]>([0, 1]);
  useSomAoMudar(`${G.aviso.n}-${fim}`, fim ? 'skVitoria' : 'virar');

  const mao = eu != null ? G.maos[eu] : [];
  const qtd = contar(mao);
  const agindo = agir && G.fase === 'agir' && !G.oferta;

  let tipo: Alvo | null = null, alvos: number[] = [];
  if (agir && G.fase === 'inicio') [tipo, alvos] = G.novo === null ? ['vertice', povoaveis(G, vez)] : ['aresta', trilhaveis(G, vez)];
  else if (agir && G.fase === 'saci') [tipo, alvos] = ['hex', HEXES.map((_, i) => i).filter((i) => i !== G.saci)];
  else if (agindo && modo === 'trilha' && podeTrilhar(G, vez)) [tipo, alvos] = ['aresta', trilhaveis(G, vez)];
  else if (agindo && modo === 'povoado' && podePovoar(G, vez)) [tipo, alvos] = ['vertice', povoaveis(G, vez)];
  else if (agindo && modo === 'vila' && podeErguer(G, vez)) [tipo, alvos] = ['vertice', erguiveis(G, vez)];

  const onAlvo = (i: number) => {
    setHex(null);
    if (tipo === 'hex') {
      const q = vitimas(G, i, vez);
      if (q.length > 1) return setHex(i);
      moves.saci(i, q[0] ?? null);
      return;
    }
    if (G.fase === 'inicio') moves[G.novo === null ? 'povoar' : 'trilhar'](i);
    else moves[modo === 'trilha' ? 'trilhar' : modo === 'povoado' ? 'povoar' : 'erguer'](i);
    setModo(null);
  };

  const status = fim ? `Venceu: ${(ctx.gameover.vencedores as string[]).map(nome).join(' e ')}`
    : faltam ? 'Esperando todos entrarem'
      : eu !== vez ? (G.oferta && eu != null && !(eu in G.oferta.resp) ? `${nome(vez)} quer trocar` : `Vez de ${nome(vez)}`)
        : G.fase === 'inicio' ? (G.novo === null ? 'Ponha um povoado' : 'Ponha uma trilha nele')
          : G.fase === 'rolar' ? 'Role os dados'
            : G.fase === 'saci' ? 'Leve o Saci a um terreno'
              : G.oferta ? 'Aguardando respostas' : 'Construa, troque ou passe';
  const extra = `${G.dados ? `Dados: ${G.dados[0]} + ${G.dados[1]} = ${G.dados[0] + G.dados[1]} · ` : ''}Meta: ${META} pontos`;

  const passos = (titulo: string, v: number[], set: (x: number[]) => void, max: (r: number) => number) => (
    <fieldset className="ar-conta">
      <legend>{titulo}</legend>
      {RECURSOS.map((n, r) => (
        <div key={n}>
          <button type="button" aria-label={`Menos ${n}`} disabled={!v[r]} onClick={() => set(v.map((x, i) => (i === r ? x - 1 : x)))}>−</button>
          <span>{SIMBOLO[r]} {n}: <b>{v[r]}</b></span>
          <button type="button" aria-label={`Mais ${n}`} disabled={v[r] >= max(r)} onClick={() => set(v.map((x, i) => (i === r ? x + 1 : x)))}>+</button>
        </div>
      ))}
    </fieldset>
  );
  const construir = ([['trilha', 'Trilha', CUSTO.trilha, eu != null && podeTrilhar(G, eu) && trilhaveis(G, eu).length > 0],
    ['povoado', 'Povoado', CUSTO.povoado, eu != null && podePovoar(G, eu) && povoaveis(G, eu).length > 0],
    ['vila', 'Vila', CUSTO.vila, eu != null && podeErguer(G, eu) && erguiveis(G, eu).length > 0]] as const);
  const propostaOk = da.some(Boolean) && quer.some(Boolean) && !da.some((n, r) => n && quer[r]) && tem(mao, da);

  return (
    <Mesa titulo="Arraial" status={status} extra={extra}>
      <Assentos ids={ctx.playOrder} nome={nome} eu={eu} vez={fim ? null : vez} pontos={placar(G)} marca={(p) => String(G.maos[p].length)} />
      <ul className="ar-legenda ic-mao" aria-label="Cor de cada pessoa no mapa">
        {ctx.playOrder.map((p) => <li key={p}><i style={{ background: DONO[Number(p)] }}>{Number(p) + 1}</i>{nome(p)}{G.sortido === p ? ' · sortido +2' : ''}{G.festas[p] ? ` · festas ${G.festas[p]}` : ''}</li>)}
      </ul>
      {fim && <Placar pontos={placar(G)} nome={nome} />}
      <Mapa G={G} tipo={tipo} alvos={alvos} onAlvo={onAlvo} />
      {!fim && (
        <p className="ar-aviso" role="status">{G.aviso.texto ? `${nome(G.aviso.p)} ${G.aviso.texto}.` : 'A aldeia vai começar.'}</p>
      )}
      {agir && G.fase === 'saci' && hex != null && (
        <div className="fs-btns">
          {vitimas(G, hex, vez).map((q) => <button key={q} type="button" className="ft-btn" onClick={() => { moves.saci(hex, q); setHex(null); }}>Pegar carta de {nome(q)}</button>)}
        </div>
      )}
      {agir && G.fase === 'rolar' && <button type="button" className="ft-btn" onClick={() => moves.rolar()}>Rolar os dados</button>}
      {!fim && G.oferta && (
        <section className="fs-cartao ar-oferta" aria-label="Proposta de troca">
          <p><strong>{nome(vez)}</strong> dá {lista(G.oferta.da)} e quer {lista(G.oferta.quer)}.</p>
          {eu != null && eu !== vez && !(eu in G.oferta.resp) && (
            <div className="fs-btns">
              <button type="button" className="ft-btn" disabled={!tem(mao, G.oferta.quer)} onClick={() => moves.responder(true, G.oferta!.n)}>Aceitar</button>
              <button type="button" className="ft-btn ft-btn--sec" onClick={() => moves.responder(false, G.oferta!.n)}>Recusar</button>
            </div>
          )}
          <ul>{Object.entries(G.oferta.resp).map(([p, ok]) => <li key={p}>{nome(p)}: {ok ? 'aceita' : 'recusa'}</li>)}</ul>
          {agir && (
            <div className="fs-btns">
              {Object.entries(G.oferta.resp).filter(([, ok]) => ok).map(([p]) => <button key={p} type="button" className="ft-btn" onClick={() => moves.fechar(p)}>Fechar com {nome(p)}</button>)}
              <button type="button" className="ft-btn ft-btn--sec" onClick={() => moves.cancelar()}>Cancelar</button>
            </div>
          )}
        </section>
      )}
      {eu != null && !fim && (
        <section className="ar-fila" aria-label="Minhas cartas">{RECURSOS.map((_, r) => <Recurso key={r} r={r} n={qtd[r]} />)}</section>
      )}
      {agindo && (
        <>
          <div className="ar-acoes">
            {construir.map(([m, t, custo, pode]) => (
              <button key={m} type="button" className="ft-btn" aria-pressed={modo === m && !!tipo} disabled={!pode} onClick={() => setModo(modo === m ? null : m)}>{t}<small>{lista([...custo])}</small></button>
            ))}
            <button type="button" className="ft-btn" disabled={G.festas[vez] >= MAX_FESTAS || !tem(mao, CUSTO.festa)} onClick={() => moves.festejar()}>Festa<small>1 de cada</small></button>
            <button type="button" className="ft-btn ft-btn--sec" onClick={() => { setModo(null); moves.passar(); }}>Passar a vez</button>
          </div>
          {modo && tipo && <p className="fs-mudo">Toque num círculo do mapa.</p>}
          <details className="fs-cartao ar-troca">
            <summary>Trocar com o banco ({taxa(G, vez)} por 1)</summary>
            <div className="ar-banco">
              {(['Dou', 'Recebo'] as const).map((t, i) => (
                <label key={t}>{t}
                  <select value={banco[i]} onChange={(e) => setBanco(i ? [banco[0], Number(e.target.value)] : [Number(e.target.value), banco[1]])}>
                    {RECURSOS.map((n, r) => <option key={n} value={r}>{n}</option>)}
                  </select>
                </label>
              ))}
              <button type="button" className="ft-btn" disabled={banco[0] === banco[1] || qtd[banco[0]] < taxa(G, vez)} onClick={() => moves.banco(...banco)}>Trocar</button>
            </div>
          </details>
          <details className="fs-cartao ar-troca">
            <summary>Propor troca ({MAX_OFERTAS - G.ofertas} restantes)</summary>
            <div className="ar-banco">
              {passos('Dou', da, setDa, (r) => qtd[r])}
              {passos('Quero', quer, setQuer, () => 9)}
              <button type="button" className="ft-btn" disabled={!propostaOk || G.ofertas >= MAX_OFERTAS} onClick={() => { moves.propor(da, quer); setDa(VAZIO); setQuer(VAZIO); }}>Propor</button>
            </div>
          </details>
        </>
      )}
    </Mesa>
  );
}
