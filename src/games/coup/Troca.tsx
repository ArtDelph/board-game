import { useState } from 'react';
import type { CartaId } from '../../../games/coup/content/cartas';
import { arte, tema } from './util';

interface Props {
  maos: (CartaId | null)[];
  compradas: (CartaId | null)[];
  onConcluir: (manter: number[]) => void;
}

/** Indices em [maos..., compradas...]; mantem tantas quantas ha na mao. */
export function Troca({ maos, compradas, onConcluir }: Props) {
  const { CartaFrente, Icone } = arte;
  const pool = [...maos, ...compradas];
  const [sel, setSel] = useState<number[]>([]);
  const alternar = (i: number) => setSel((s) => (s.includes(i) ? s.filter((x) => x !== i) : s.length < maos.length ? [...s, i] : s));
  return (
    <section className="coup-troca" aria-label="Troca">
      <h3 className="coup-titulo">
        Troca
        <span className="coup-titulo__aviso">
          Escolha {maos.length} para manter ({sel.length}/{maos.length})
        </span>
      </h3>
      <div className="coup-cartas">
        {pool.map((id, i) =>
          id ? (
            <button key={i} type="button" className="coup-carta__btn" data-estado={sel.includes(i) ? 'escolhida' : 'livre'} aria-pressed={sel.includes(i)} aria-label={tema.cartas[id].nome} onClick={() => alternar(i)}>
              <CartaFrente id={id} tamanho={84} tema={tema} />
            </button>
          ) : null,
        )}
      </div>
      <button type="button" className="coup-resp coup-resp--confirmar" disabled={sel.length !== maos.length} onClick={() => onConcluir(sel)}>
        <Icone id="confirmar" />
        <span>Confirmar</span>
      </button>
    </section>
  );
}
