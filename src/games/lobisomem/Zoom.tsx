import { useEffect, useRef } from 'react';
import { Carta, dados, type IdCarta } from '../../../assets/lobisomem';

export type Galeria = { cartas: IdCarta[]; i: number } | null;

export function Zoom({ galeria, mudar }: { galeria: Galeria; mudar: (g: Galeria) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const fechar = useRef<HTMLButtonElement>(null);
  const x0 = useRef<number | null>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (galeria && !d.open) { d.showModal(); fechar.current?.focus(); }
    if (!galeria && d.open) d.close();
  }, [galeria]);
  const id = galeria ? galeria.cartas[galeria.i] : null;
  const varias = !!galeria && galeria.cartas.length > 1;
  const passar = (n: number) => { if (galeria && varias) mudar({ ...galeria, i: (galeria.i + n + galeria.cartas.length) % galeria.cartas.length }); };
  return (
    <dialog ref={ref} className="ampliar-dlg lob-zoom" aria-label="Carta ampliada" onClose={(e) => { e.stopPropagation(); mudar(null); }}
      onClick={(e) => { e.stopPropagation(); if (e.target === ref.current) mudar(null); }}
      onKeyDown={(e) => { if (e.key === 'ArrowLeft') passar(-1); if (e.key === 'ArrowRight') passar(1); }}>
      {id && (
        <div className="lob-zoom__corpo"
          onPointerDown={(e) => { x0.current = e.clientX; }}
          onPointerUp={(e) => { const d = x0.current === null ? 0 : e.clientX - x0.current; x0.current = null; if (Math.abs(d) > 40) passar(d < 0 ? 1 : -1); }}>
          <Carta id={id} />
          <p aria-live="polite">{dados(id).descricao}{varias && <><br /><small>{galeria!.i + 1} de {galeria!.cartas.length}</small></>}</p>
          <div className="lob-zoom__botoes">
            {varias && <button type="button" aria-label="Carta anterior" onClick={() => passar(-1)}>‹</button>}
            <button type="button" ref={fechar} onClick={() => mudar(null)}>Fechar</button>
            {varias && <button type="button" aria-label="Próxima carta" onClick={() => passar(1)}>›</button>}
          </div>
        </div>
      )}
    </dialog>
  );
}
