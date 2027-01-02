import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import './efeitos.css';

const MS = 1400;

/** Faixa "Sua vez!" a cada aumento de `toque`; some sozinha e nunca recebe cliques. */
export function AvisoVez({ toque, ativo, texto }: { toque: number; ativo: boolean; texto: string }) {
  const visto = useRef(toque);
  const [mostra, setMostra] = useState(0);
  const calmo = useReducedMotion();
  useEffect(() => {
    if (toque <= visto.current) return;
    visto.current = toque;
    setMostra(toque);
  }, [toque]);
  useEffect(() => {
    if (!mostra) return;
    const t = setTimeout(() => setMostra(0), MS);
    return () => clearTimeout(t);
  }, [mostra]);
  // a vez passou: nao deixa o aviso para tras
  const visivel = ativo ? mostra : 0;
  const longe = calmo ? { opacity: 0 } : { opacity: 0, y: -18, scale: 0.94 };

  if (typeof document === 'undefined' || document.body?.nodeType !== 1) return null; // render sem tela (testes)
  return createPortal(
    <div className="av-camada">
      <i className="av-moldura" data-ativo={ativo || undefined} />
      {visivel > 0 && <i key={visivel} className="av-brilho" />}
      <div className="av-lugar" role="status">
        <AnimatePresence>
          {visivel > 0 && (
            <motion.strong key={visivel} className="av-faixa" initial={longe} animate={calmo ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
              exit={{ ...longe, transition: { duration: 0.18 } }} transition={calmo ? { duration: 0.2 } : { type: 'spring', bounce: 0, duration: 0.35 }}>
              {texto}
            </motion.strong>
          )}
        </AnimatePresence>
      </div>
    </div>,
    document.body,
  );
}
