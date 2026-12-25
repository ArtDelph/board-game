import { useState } from 'react';
import { catalogo as games } from '../games/metas';
import { cabe } from '../games/types';
import { msgErro } from './conexao';
import { chamar, type GrupoEstado, type Identidade } from './grupoApi';
import { CAPAS } from './inicio/dados';

const MAX_VOTOS = 3;
const nVotos = (n: number) => (n === 1 ? '1 voto' : `${n} votos`);

/** Votação do próximo jogo: cada pessoa marca até 3; o líder leva o mais votado (empate = sorteio) para a escolha. */
export function Votacao({ g, eu, lider, onEscolher }: { g: GrupoEstado; eu: Identidade; lider: boolean; onEscolher: (jogo: string) => void }) {
  // Mostra o meu voto na hora, sem esperar a próxima consulta ao servidor.
  const [local, setLocal] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const cabem = games.filter((x) => cabe(x.meta, g.membros.length));
  const meus = (local ?? g.membros.find((m) => m.pid === eu.pid)?.votos ?? []).filter((j) => cabem.some((x) => x.meta.id === j));
  const placar = cabem
    .map(({ meta }) => ({ meta, quem: g.membros.filter((m) => (m.pid === eu.pid ? meus : m.votos ?? []).includes(meta.id)).map((m) => m.nome) }))
    .filter((x) => x.quem.length)
    .sort((a, b) => b.quem.length - a.quem.length);
  const lideres = placar.filter((x) => x.quem.length === placar[0].quem.length);

  async function votar(jogo: string) {
    if (busy) return;
    const novos = meus.includes(jogo) ? meus.filter((x) => x !== jogo) : [...meus, jogo];
    if (novos.length > MAX_VOTOS) { setMsg(`Você já marcou ${MAX_VOTOS}. Toque em um deles para trocar.`); return; }
    const antes = local;
    setLocal(novos); setBusy(true); setMsg('');
    try { await chamar(`/grupo/${g.id}/votar`, { token: eu.token, jogos: novos.join() }); }
    catch (e) { setLocal(antes); setMsg(msgErro(e)); } finally { setBusy(false); }
  }
  function levar() {
    const { meta } = lideres[Math.floor(Math.random() * lideres.length)];
    onEscolher(meta.id);
    setMsg(`${meta.nome} foi para "Escolha o jogo". Confira e comece.`);
  }

  return (
    <section className="ui-card">
      <h2>Votação do próximo jogo</h2>
      <p className="ui-mudo">Marque até {MAX_VOTOS} jogos. Você marcou {meus.length}.</p>
      {placar.length > 0 && (
        <ol className="gr-votos" aria-label="Mais votados">
          {placar.map(({ meta, quem }) => (
            <li key={meta.id} data-frente={quem.length === placar[0].quem.length || undefined}>
              <strong>{meta.nome}</strong><b>{nVotos(quem.length)}</b><small>{quem.join(', ')}</small>
            </li>
          ))}
        </ol>
      )}
      {lider && placar.length > 0 && (
        <button type="button" className="ui-btn" onClick={levar}>{lideres.length > 1 ? `Sortear entre os ${lideres.length} empatados` : `Escolher ${lideres[0].meta.nome}`}</button>
      )}
      {msg && <p className="ui-msg" role="status">{msg}</p>}
      <details className="gr-votar" open={!lider || undefined}>
        <summary>Votar</summary>
        <div className="gr-jogos" role="group" aria-label="Votar nos jogos">
          {cabem.map(({ meta: m }) => (
            <button key={m.id} type="button" aria-pressed={meus.includes(m.id)} onClick={() => votar(m.id)}>
              {CAPAS[m.id] && <img src={CAPAS[m.id]} alt="" loading="lazy" />}<strong>{m.nome}</strong><span>{meus.includes(m.id) ? 'Seu voto' : 'Votar'}</span>
            </button>
          ))}
        </div>
      </details>
    </section>
  );
}
