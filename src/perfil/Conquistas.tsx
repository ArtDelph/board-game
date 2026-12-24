import { useEffect, useState, type ReactNode } from 'react';

export type Conquista = { id: string; familia: string; nivel: 1 | 2 | 3; titulo: string; desc: string; tem: number; meta: number };
const NIVEL = { 1: 'Bronze', 2: 'Prata', 3: 'Ouro' } as const;
const DESENHO: Record<string, ReactNode> = {
  partidas: <><rect x="9" y="8" width="9" height="13" rx="1.5" /><path d="M20 10l4 1.2-3 11-3-.8" /></>,
  vitorias: <path d="M11 8h10v5a5 5 0 0 1-10 0zM11 10H8c0 3 1.5 4.5 3.5 4.5M21 10h3c0 3-1.5 4.5-3.5 4.5M16 18v3M12 23h8" />,
  sequencia: <path d="M17 7l-6 10h5l-1 8 6-11h-5z" />,
  jogos: <><rect x="8" y="8" width="7" height="7" rx="1.5" /><rect x="17" y="8" width="7" height="7" rx="1.5" /><rect x="8" y="17" width="7" height="7" rx="1.5" /><rect x="17" y="17" width="7" height="7" rx="1.5" /></>,
  versatil: <><path d="M16 7l2.5 6 6.5.5-5 4 1.6 6.5L16 20.5 10.4 24l1.6-6.5-5-4 6.5-.5z" /></>,
  mestre: <path d="M8 21l-1-10 5 4 4-7 4 7 5-4-1 10zM8 24h16" />,
  noitada: <><path d="M10 9h9v13a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2zM19 12h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-3M10 14h9" /></>,
  coruja: <path d="M22 19.5A8.5 8.5 0 0 1 12.5 9a8.5 8.5 0 1 0 9.5 10.5z" />,
  truco: <><path d="M16 8c4 4 7 6 7 9a3.5 3.5 0 0 1-6 2.5c0 2 .5 3 2 4.5h-6c1.5-1.5 2-2.5 2-4.5A3.5 3.5 0 0 1 9 17c0-3 3-5 7-9z" /></>,
  blefe: <><path d="M7 12c6-2 12-2 18 0 0 7-3 10-6 10-1.5 0-2-2-3-2s-1.5 2-3 2c-3 0-6-3-6-10z" /><path d="M11 15h3M18 15h3" /></>,
  turma: <><circle cx="12" cy="12" r="3.5" /><circle cx="21" cy="13" r="2.8" /><path d="M6 23c0-4 2.5-6 6-6s6 2 6 6M20 18c3 0 5 1.5 5 5" /></>,
  rival: <path d="M9 9l13 13M23 9L10 22M8 19l5 5M24 19l-5 5" />,
};
const Medalha = ({ c }: { c: Conquista }) => (
  <svg className="pf-medalha" viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="16" cy="16" r="14.5" className="pf-medalha__f" />{DESENHO[c.familia]}</svg>
);

const VISTAS = 'bg:conquistas';
/** Ids ja vistos neste aparelho; null = primeira visita (nada e novidade). */
const vistas = (): string[] | null => { try { const v: unknown = JSON.parse(localStorage.getItem(VISTAS) ?? 'null'); return Array.isArray(v) ? v : null; } catch { return null; } };

export function Conquistas({ lista }: { lista: Conquista[] }) {
  const [antes] = useState(vistas);
  const feitas = lista.filter((c) => c.tem >= c.meta).sort((a, b) => b.nivel - a.nivel);
  const faltam = lista.filter((c) => c.tem < c.meta).sort((a, b) => b.tem / b.meta - a.tem / a.meta);
  // "Quase la" pede algum avanco; o resto fica por ordem de avanco.
  const perto = faltam.filter((c) => c.tem / c.meta >= 0.4).slice(0, 3);
  useEffect(() => { localStorage.setItem(VISTAS, JSON.stringify(feitas.map((c) => c.id))); }, [lista]); // eslint-disable-line react-hooks/exhaustive-deps
  const nova = (c: Conquista) => !!antes && !antes.includes(c.id);
  const cartao = (c: Conquista) => {
    const ok = c.tem >= c.meta;
    return (
      <li key={c.id} className="pf-conq" data-nivel={ok ? c.nivel : undefined}>
        <Medalha c={c} />
        <div>
          <strong>{c.titulo}{ok && nova(c) && <em>Nova</em>}</strong><p>{c.desc}</p>
          {ok ? <span>{NIVEL[c.nivel]}</span> : <span className="pf-barra"><progress max={c.meta} value={c.tem} aria-label={`${c.titulo}: ${c.tem} de ${c.meta}`} />{c.tem} de {c.meta}</span>}
        </div>
      </li>
    );
  };
  return (
    <section className="pf-bloco" aria-labelledby="cq-tit">
      <h2 id="cq-tit">Conquistas <small>{feitas.length} de {lista.length}</small></h2>
      {perto.length > 0 && <><h3>Quase lá</h3><ul className="pf-conqs">{perto.map(cartao)}</ul></>}
      {feitas.length > 0 && <><h3>Conquistadas</h3><ul className="pf-conqs">{feitas.map(cartao)}</ul></>}
      <h3>Por conquistar</h3>
      <ul className="pf-conqs">{faltam.filter((c) => !perto.includes(c)).map(cartao)}</ul>
    </section>
  );
}
