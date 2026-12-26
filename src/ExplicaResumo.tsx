import { useEffect, useRef, useState, type ReactNode } from 'react';
import './games/festa/novos.css';

/** Avança de 0 a n - 1, em volta. */
export function usePasso(n: number, ms = 3000) {
  const [k, setK] = useState(0);
  useEffect(() => { const id = setInterval(() => setK((x) => (x + 1) % n), ms); return () => clearInterval(id); }, [n, ms]);
  return k;
}

/** Três cartões de resumo + demonstração animada com legenda. */
export function Resumo({ cartoes, k, total, legenda, altura, children }: { cartoes: [ReactNode, string, string][]; k: number; total: number; legenda: string; altura?: number; children: ReactNode }) {
  const ref = useRef<HTMLUListElement>(null);
  // O foco inicial no "Entendi" rola a janela até o fim: volta para o começo.
  useEffect(() => { const d = ref.current?.closest('dialog'); if (d) d.scrollTop = 0; }, []);
  return (
    <>
      <ul className="xr-resumo" ref={ref}>
        {cartoes.map(([icone, t, d]) => <li key={t}><span className="xr-icone" aria-hidden="true">{icone}</span><span><strong>{t}</strong><small>{d}</small></span></li>)}
      </ul>
      <div className="xr-demo">
        <div className="xr-palco" style={{ minHeight: altura }} aria-hidden="true">{children}</div>
        <p className="xr-legenda">{legenda}</p>
        <div className="xr-passos" aria-hidden="true">{Array.from({ length: total }, (_, i) => <i key={i} data-on={i === k || undefined} />)}</div>
      </div>
    </>
  );
}
