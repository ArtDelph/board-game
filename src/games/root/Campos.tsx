import type { ReactNode } from 'react';

export type Opcao = [string | number, string];

export function Sel({ rotulo, valor, opcoes, onChange }: { rotulo: string; valor: string | number | undefined; opcoes: Opcao[]; onChange: (v: string | undefined) => void }) {
  return (
    <label>{rotulo}
      <select value={valor ?? ''} onChange={(e) => onChange(e.target.value || undefined)}>
        <option value="">—</option>
        {opcoes.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
      </select>
    </label>
  );
}

/** Marcar vários (no máximo `max`). */
export function Varios<T extends string | number>({ rotulo, opcoes, valor, max, onChange }: { rotulo: string; opcoes: [T, ReactNode][]; valor: T[]; max: number; onChange: (v: T[]) => void }) {
  return (
    <fieldset className="rt-varios">
      <legend>{rotulo} ({valor.length}/{max})</legend>
      {opcoes.map(([v, t], k) => {
        const on = valor.includes(v) && opcoes.findIndex((o) => o[0] === v) === k;
        return <button type="button" key={`${v}-${k}`} aria-pressed={on} disabled={!on && valor.length >= max} onClick={() => onChange(on ? valor.filter((x) => x !== v) : [...valor, v])}>{t}</button>;
      })}
    </fieldset>
  );
}

/** Marcar várias cópias: cada botão é uma posição da lista (há valores repetidos). */
export function Copias<T>({ rotulo, itens, max, valor, onChange, mostrar }: { rotulo: string; itens: T[]; max: number; valor: number[]; onChange: (v: number[]) => void; mostrar: (t: T) => ReactNode }) {
  return <Varios rotulo={rotulo} max={max} valor={valor} onChange={onChange} opcoes={itens.map((t, i) => [i, mostrar(t)])} />;
}
