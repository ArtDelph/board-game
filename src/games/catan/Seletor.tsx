import { qtd, type Mao } from '../../../games/catan/estado';
import { Icone, RECURSO_INFO } from './arte';

/** Escolhe quantidades de cada carta (descarte, oferta, fartura). */
export function Seletor({ chaves, valor, mudar, max, total, rotulo }: { chaves: readonly string[]; valor: Mao; mudar: (m: Mao) => void; max?: Mao; total?: number; rotulo: string }) {
  const cheio = total !== undefined && qtd(valor) >= total;
  return (
    <fieldset className="ct-seletor">
      <legend>{rotulo}</legend>
      {chaves.map((r) => {
        const n = valor[r] ?? 0;
        return (
          <div key={r}>
            <Icone r={r} />
            <button type="button" aria-label={`Menos ${RECURSO_INFO[r].nome}`} disabled={!n} onClick={() => mudar({ ...valor, [r]: n - 1 })}>−</button>
            <b>{n}</b>
            <button type="button" aria-label={`Mais ${RECURSO_INFO[r].nome}`} disabled={cheio || (max !== undefined && n >= (max[r] ?? 0))} onClick={() => mudar({ ...valor, [r]: n + 1 })}>+</button>
          </div>
        );
      })}
    </fieldset>
  );
}

export const limpar = (m: Mao): Mao => Object.fromEntries(Object.entries(m).filter(([, n]) => n));
