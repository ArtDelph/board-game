import { useState } from 'react';
import { completa, type Acao, type Valores } from '../../../games/bang/acoes';
import { tipoDe } from '../../../games/bang/cartas';
import { arteCarta } from './arte';

/** Desenha os campos de uma acao; o botao so libera quando todos estao preenchidos. */
export function Formulario({ acao, enviar }: { acao: Acao; enviar: (move: [string, ...unknown[]]) => void }) {
  const [v, setV] = useState<Valores>({});
  const campos = acao.campos(v);
  // escolhas que deixaram de existir (mudou o alvo) somem sozinhas
  const limpo: Valores = Object.fromEntries(campos.map((c) => [c.id, (v[c.id] ?? []).filter((x) => c.opcoes.some((o) => o.v === x))]));
  const tocar = (id: string, x: string, max: number, vezes: number) => {
    const atual = limpo[id] ?? [];
    const n = atual.filter((y) => y === x).length;
    let novo: string[];
    if (max === 1) novo = n ? [] : [x];
    else if (n < vezes && atual.length < max) novo = [...atual, x];
    else novo = atual.filter((y) => y !== x);
    setV({ ...limpo, [id]: novo });
  };
  return (
    <div className="bg-form">
      {campos.map((c) => (
        <div key={c.id} role="group" aria-label={c.rotulo} className="bg-campo">
          <small>{c.rotulo}</small>
          {c.opcoes.map((o) => {
            const n = (limpo[c.id] ?? []).filter((y) => y === o.v).length;
            const fig = o.carta ? arteCarta(tipoDe(o.carta)) : undefined;
            // no descarte do eliminado a ordem do toque importa: mostra a posicao
            const pos = acao.id === 'espolio' && n ? limpo[c.id].indexOf(o.v) + 1 : 0;
            return (
              <button key={o.v} type="button" className="bg-chip" aria-pressed={n > 0} onClick={() => tocar(c.id, o.v, c.max, o.vezes ?? 1)}>
                {fig && <img src={fig} alt="" />}
                {pos > 0 && <b>{pos}º </b>}
                {o.rotulo}{(o.vezes ?? 1) > 1 && <b> {n}/{o.vezes}</b>}
              </button>
            );
          })}
          {!c.opcoes.length && <em>Nada para escolher</em>}
        </div>
      ))}
      <button type="button" className="bg-btn" disabled={!completa(acao, limpo)} onClick={() => { enviar(acao.enviar(limpo)); setV({}); }}>{acao.rotulo}</button>
    </div>
  );
}
