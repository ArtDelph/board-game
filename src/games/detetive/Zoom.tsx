import { useEffect, useRef, type ReactNode } from 'react';
import { CARTAS, tipoDe } from '../../../games/detetive/regras';
import { Carta, ROTULO } from '../../../assets/detetive';

export type Galeria = { cartas: number[]; i: number } | null;

const Lente = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6" /><path d="M15 15l5 5" /></svg>
);

/** A própria carta vira o botão que amplia. */
export function Ver({ carta, onVer }: { carta: number; onVer: () => void }) {
  return <button type="button" className="det-carta-btn" aria-label={`Ver carta ${CARTAS[carta]}`} onClick={onVer}><Carta carta={carta} /></button>;
}

/** Opção clicável com uma lupa separada embaixo, para ver sem escolher. */
export function ComLupa({ carta, onVer, children }: { carta: number; onVer: () => void; children: ReactNode }) {
  return (
    <div className="det-op">
      {children}
      <button type="button" className="det-lupa" aria-label={`Ampliar ${CARTAS[carta]}`} title="Ampliar" onClick={onVer}><Lente /></button>
    </div>
  );
}

export function Zoom({ galeria, mudar }: { galeria: Galeria; mudar: (g: Galeria) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const x0 = useRef<number | null>(null);
  const fechar = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (galeria && !d.open) { d.showModal(); fechar.current?.focus(); }
    if (!galeria && d.open) d.close();
  }, [galeria]);
  const carta = galeria ? galeria.cartas[galeria.i] : null;
  const varias = !!galeria && galeria.cartas.length > 1;
  const passar = (n: number) => { if (galeria && varias) mudar({ ...galeria, i: (galeria.i + n + galeria.cartas.length) % galeria.cartas.length }); };
  return (
    <dialog ref={ref} className="ampliar-dlg det-zoom" aria-label="Carta ampliada" onClose={() => mudar(null)}
      onClick={(e) => e.target === ref.current && mudar(null)}
      onKeyDown={(e) => { if (e.key === 'ArrowLeft') passar(-1); if (e.key === 'ArrowRight') passar(1); }}>
      {carta !== null && (
        <div className="det-zoom__corpo"
          onPointerDown={(e) => { x0.current = e.clientX; }}
          onPointerUp={(e) => { const d = x0.current === null ? 0 : e.clientX - x0.current; x0.current = null; if (Math.abs(d) > 40) passar(d < 0 ? 1 : -1); }}>
          <Carta carta={carta} />
          <div aria-live="polite">
            <h2>{CARTAS[carta]}</h2>
            <p>{ROTULO[tipoDe(carta)]}{varias && ` · ${galeria!.i + 1} de ${galeria!.cartas.length}`}</p>
          </div>
          <div className="det-acoes">
            {varias && <button type="button" className="det-btn det-btn--sec" aria-label="Carta anterior" onClick={() => passar(-1)}>‹</button>}
            <button type="button" ref={fechar} className="det-btn" onClick={() => mudar(null)}>Fechar</button>
            {varias && <button type="button" className="det-btn det-btn--sec" aria-label="Próxima carta" onClick={() => passar(1)}>›</button>}
          </div>
        </div>
      )}
    </dialog>
  );
}
