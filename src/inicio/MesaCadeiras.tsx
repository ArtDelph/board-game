import type { CSSProperties } from 'react';

const MAX = 12;
/** Mesa vista de cima: tocar numa cadeira diz quantas pessoas vão jogar. */
export function MesaCadeiras({ n, setN, centro, detalhe, sorteando }: { n: number; setN: (n: number) => void; centro: string; detalhe: string; sorteando: boolean }) {
  return (
    <div className="mc" role="group" aria-label="Quantas pessoas vão jogar">
      <div className="mc-tampo" data-sorteio={sorteando || undefined}>
        <output className="mc-n" aria-live="polite">{centro}</output>
        <span>{detalhe}</span>
      </div>
      {Array.from({ length: MAX }, (_, i) => {
        // Começa embaixo (quem está olhando) e segue no sentido horário.
        const a = Math.PI / 2 + (i / MAX) * Math.PI * 2;
        return (
          <button key={i} type="button" className="mc-cadeira" data-cor={i % 4} data-ocupada={i < n || undefined} aria-pressed={i + 1 === n}
            aria-label={i === 0 ? '1 pessoa' : `${i + 1} pessoas`} onClick={() => setN(i + 1)}
            style={{ '--x': Math.cos(a).toFixed(4), '--y': Math.sin(a).toFixed(4), '--i': i } as CSSProperties}>{i + 1}</button>
        );
      })}
    </div>
  );
}
