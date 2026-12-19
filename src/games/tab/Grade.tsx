import type { ReactNode } from 'react';
import './tab.css';

interface Props {
  tab: (string | null)[];
  virado: boolean;
  render: (p: string) => ReactNode;
  sel: number | null;
  destinos: Set<number>;
  ultimo: number[] | null;
  onClick: (sq: number) => void;
  rotulo: string;
}

/** Grade 8x8 compartilhada (xadrez/dama). `virado` gira para as pretas. */
export function Grade({ tab, virado, render, sel, destinos, ultimo, onClick, rotulo }: Props) {
  const idx = Array.from({ length: 64 }, (_, i) => (virado ? 63 - i : i));
  return (
    <div className="tab-grade" role="grid" aria-label={rotulo}>
      {idx.map((sq) => {
        const p = tab[sq];
        const col = sq & 7, lin = sq >> 3;
        const escura = ((sq >> 3) + (sq & 7)) % 2 === 1;
        return (
          <button
            key={sq}
            type="button"
            role="gridcell"
            className="tab-casa"
            data-escura={escura || undefined}
            data-sel={sq === sel || undefined}
            data-dest={destinos.has(sq) || undefined}
            data-cap={(destinos.has(sq) && !!p) || undefined}
            data-ult={ultimo?.includes(sq) || undefined}
            aria-label={`${'abcdefgh'[sq & 7]}${8 - (sq >> 3)}`}
            onClick={() => onClick(sq)}
          >
            {(virado ? col === 7 : col === 0) && <span className="tab-coord tab-coord--lin">{8 - lin}</span>}
            {(virado ? lin === 0 : lin === 7) && <span className="tab-coord tab-coord--col">{'abcdefgh'[col]}</span>}
            {p && render(p)}
          </button>
        );
      })}
    </div>
  );
}
