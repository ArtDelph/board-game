import { useState } from 'react';
import { PAPEIS, PRONTAS, type Id } from '../../../games/lobisomem/papeis';
import { Carta, arte, TIME } from '../../../assets/lobisomem';
import { composicao, erroLob, PERSONALIZADA, semZeros, TEMPOS, type LobOpc } from './composicao';
import { Zoom, type Galeria } from './Zoom';
import './opcoes.css';

const LIGA = [['xerife', 'Xerife (voto vale 2)'], ['eventos', 'Eventos surpresa de manhã'], ['revelar', 'Mostrar a carta de quem morre']] as const;
const PASSO: Partial<Record<Id, number>> = { irmas: 2, irmaos: 3 };

/** Papéis e regras na ficha da sala. */
export function OpcoesLobisomem({ n, valor, mudar }: { n: number; valor: LobOpc; mudar: (v: LobOpc) => void }) {
  const [galeria, setGaleria] = useState<Galeria>(null);
  const c = composicao(valor, n);
  const erro = erroLob(valor, n);
  const total = (Object.values(c) as number[]).reduce((s, q) => s + q, 0);
  const ids = PAPEIS.map((p) => p.id);
  const trocar = (id: Id, d: 1 | -1) => {
    const q = Math.max(0, (c[id] ?? 0) + d * (PASSO[id] ?? 1));
    mudar({ ...valor, preset: PERSONALIZADA, cartas: semZeros({ ...c, [id]: q }) });
  };
  return (
    <>
      <fieldset>
        <legend>Combinação</legend>
        <div className="lobop-prontas">
          {PRONTAS.filter((p) => n >= p.min && n <= p.max).map((p) => (
            <button key={p.nome} type="button" aria-pressed={valor.preset === p.nome} onClick={() => mudar({ ...valor, preset: p.nome })}>{p.nome}</button>
          ))}
          {valor.preset === PERSONALIZADA && <button type="button" aria-pressed="true">{PERSONALIZADA}</button>}
        </div>
      </fieldset>
      <fieldset>
        <legend>Papéis ({total} cartas para {n} jogadores)</legend>
        <p className="lobop-nota">{total > n ? `O jogo sorteia ${n} delas a cada partida, sem contar quais ficaram de fora.` : 'As que faltam viram aldeões. Pode escolher mais cartas que jogadores: o jogo sorteia.'}</p>
        <ul className="lobop-papeis">
          {PAPEIS.map((p, i) => {
            const q = c[p.id] ?? 0;
            const max = p.id === 'lobisomem' ? 8 : p.id === 'irmas' ? 2 : p.id === 'irmaos' ? 3 : 1;
            return (
              <li key={p.id} data-tem={q > 0 || undefined}>
                <button type="button" className="lobop-ver" aria-label={`Ver a carta ${p.nome}`} onClick={() => setGaleria({ cartas: ids, i })}>
                  {arte(p.id) ? <img src={arte(p.id)} alt="" loading="lazy" /> : <Carta id={null} />}
                </button>
                <span><strong>{p.nome}</strong><small>{TIME[p.time]}</small></span>
                {p.id === 'aldeao' ? <output>{q}</output> : (
                  <div className="lobop-passo" role="group" aria-label={p.nome}>
                    <button type="button" aria-label={`Menos ${p.nome}`} disabled={q <= 0} onClick={() => trocar(p.id, -1)}>−</button>
                    <output>{q}</output>
                    <button type="button" aria-label={`Mais ${p.nome}`} disabled={q >= max} onClick={() => trocar(p.id, 1)}>+</button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        {erro && <p className="hp-msg is-erro" role="alert">{erro}</p>}
      </fieldset>
      <fieldset>
        <legend>Regras e tempos</legend>
        <div className="hp-campos">
          {LIGA.map(([k, nome]) => <label key={k} className="hp-liga"><input type="checkbox" checked={valor[k]} onChange={(e) => mudar({ ...valor, [k]: e.target.checked })} /><span>{nome}</span></label>)}
          {TEMPOS.map((t) => (
            <label key={t.k} className="hp-campo"><span>{t.nome}</span>
              <input type="number" inputMode="numeric" min={t.min} max={t.max} step={5} value={valor[t.k] || ''} onChange={(e) => mudar({ ...valor, [t.k]: Number(e.target.value) })}
                onBlur={() => mudar({ ...valor, [t.k]: Math.min(t.max, Math.max(t.min, Math.round(valor[t.k]) || t.padrao)) })} />
            </label>
          ))}
        </div>
      </fieldset>
      <Zoom galeria={galeria} mudar={setGaleria} />
    </>
  );
}
