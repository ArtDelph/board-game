import { useEffect, useRef, useState, type ReactNode } from 'react';
import './games/festa/novos.css';

const IR = 'xr-passo';
const parado = () => document.documentElement.hasAttribute('data-calma') || matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Avança de 0 a n - 1, em volta. Com "reduzir movimento", só troca pelas bolinhas (`Passos`). */
export function usePasso(n: number, ms = 3000) {
  const [k, setK] = useState(0);
  // `toques` reinicia o relógio para a cena escolhida durar o tempo inteiro.
  const [toques, setToques] = useState(0);
  useEffect(() => {
    const ir = (e: Event) => { setK((e as CustomEvent<number>).detail % n); setToques((t) => t + 1); };
    window.addEventListener(IR, ir);
    return () => window.removeEventListener(IR, ir);
  }, [n]);
  useEffect(() => {
    if (parado()) return;
    const id = setInterval(() => setK((x) => (x + 1) % n), ms);
    return () => clearInterval(id);
  }, [n, ms, toques]);
  return k % n;
}

/** Bolinhas de passo; tocar troca a cena. Só há uma demonstração aberta por vez. */
export function Passos({ k, total }: { k: number; total: number }) {
  return (
    <div className="xr-passos" role="group" aria-label="Cenas da demonstração">
      {Array.from({ length: total }, (_, i) => <button key={i} type="button" aria-label={`Cena ${i + 1} de ${total}`} aria-current={i === k || undefined} onClick={() => window.dispatchEvent(new CustomEvent(IR, { detail: i }))}><i data-on={i === k || undefined} /></button>)}
    </div>
  );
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
        <Passos k={k} total={total} />
      </div>
    </>
  );
}
