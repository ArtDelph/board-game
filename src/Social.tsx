import { useEffect, useState } from 'react';
import { tokenConta } from './Conta';
import { API } from './grupoApi';

type Dados = {
  conquistas: { titulo: string; desc: string; tem: number; meta: number }[];
  vitima: { nome: string; n: number } | null;
  placar: { jogo: string; linhas: { nome: string; v: number; n: number }[] }[];
};
const lista = { listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 6, width: '100%' } as const;

/** Ranking do mes entre amigos e conquistas. */
export function Social({ nomeJogo }: { nomeJogo: (id: string) => string }) {
  const [d, setD] = useState<Dados | null>(null);
  useEffect(() => {
    fetch(`${API}/ranking`, { headers: { authorization: `Bearer ${tokenConta()}` } })
      .then((r) => (r.ok ? r.json() : Promise.reject())).then(setD).catch(() => {});
  }, []);
  if (!d) return null;
  return (
    <>
      <section className="ui-card">
        <h2>Ranking do mês</h2>
        {!d.placar.length && <p className="ui-mudo">Nenhuma partida entre amigos neste mês.</p>}
        {d.placar.map((p) => (
          <div key={p.jogo} style={{ width: '100%' }}>
            <p className="ui-sub">{nomeJogo(p.jogo)}</p>
            <ol style={{ margin: 0, textAlign: 'left' }}>
              {p.linhas.map((l, i) => <li key={i}>{l.nome}: {l.v} vitória{l.v === 1 ? '' : 's'} em {l.n}</li>)}
            </ol>
          </div>
        ))}
        {d.vitima && <p>Sua maior vítima: <strong>{d.vitima.nome}</strong> ({d.vitima.n} derrota{d.vitima.n === 1 ? '' : 's'} em partidas que você venceu)</p>}
      </section>
      <section className="ui-card">
        <h2>Conquistas</h2>
        <ul style={lista}>
          {d.conquistas.map((c) => {
            const ok = c.tem >= c.meta;
            return (
              <li key={c.titulo} style={{ opacity: ok ? 1 : 0.6, textAlign: 'left' }}>
                <strong>{ok ? '🏆' : '🔒'} {c.titulo}</strong> · {c.desc}{!ok && c.meta > 1 ? ` (${c.tem}/${c.meta})` : ''}
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
