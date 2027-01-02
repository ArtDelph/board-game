import { useCallback, useEffect, useRef, useState } from 'react';
import { API } from './grupoApi';
import { Convite } from './salaUi';
import type { Cred } from './assento';

type Caido = { id: string; nome: string; aceitei: boolean; faltam: number; token?: string };
const ESPERA = 3 * 60_000;
const CADA = 15_000;

/** Quem está na mesa: pergunta se passa a cadeira de quem caiu e, com o "sim" de todos, mostra o link.
 *  Também avisa se a minha credencial vale (`onValida`) ou deixou de valer (`onInvalida`). */
export function CadeiraCaida({ game, matchID, cred, onInvalida, onValida }: { game: string; matchID: string; cred: Cred; onInvalida: () => void; onValida: () => void }) {
  const [caidos, setCaidos] = useState<Caido[]>([]);
  const [adiados, setAdiados] = useState<Record<string, number>>({});
  const avisos = useRef({ onInvalida, onValida });
  avisos.current = { onInvalida, onValida };

  const ler = useCallback(async (alvo?: string) => {
    try {
      const r = await fetch(`${API}/partida/${matchID}/cadeira`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ playerID: cred.playerID, credentials: cred.credentials, alvo }) });
      if (!r.ok) return; // servidor antigo ou sala apagada: nada a fazer aqui
      const x = await r.json();
      if (x.ok === false) avisos.current.onInvalida();
      else { avisos.current.onValida(); setCaidos(x.caidos ?? []); }
    } catch { /* sem conexão: tenta na próxima */ }
  }, [matchID, cred.playerID, cred.credentials]);

  useEffect(() => {
    const olhar = () => { if (document.visibilityState !== 'hidden') void ler(); };
    olhar();
    const t = setInterval(olhar, CADA);
    document.addEventListener('visibilitychange', olhar);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', olhar); };
  }, [ler]);

  // O link tem chave própria: quem fechou a pergunta ainda vê o link quando o último "sim" chegar.
  const chave = (c: Caido) => `${c.id}:${c.token ? 'link' : 'pergunta'}`;
  const atual = caidos.find((c) => (adiados[chave(c)] ?? 0) < Date.now());
  if (!atual) return null;
  const adiar = () => setAdiados((a) => ({ ...a, [chave(atual)]: atual.token ? Infinity : Date.now() + ESPERA }));
  const tema = new URLSearchParams(location.search).get('tema');
  const link = atual.token ? `${location.origin}${location.pathname}?${new URLSearchParams({ game, match: matchID, ...(tema ? { tema } : {}), cadeira: atual.token })}` : '';

  return (
    <dialog key={atual.id} ref={(d) => { if (d && !d.open) d.showModal?.(); }} className="espera" aria-labelledby="caida-tit" onClose={(e) => { if (e.target === e.currentTarget) adiar(); }}>
      <h2 id="caida-tit">{atual.nome} caiu</h2>
      {atual.token ? (
        <>
          <p>Mande este link só para quem vai assumir: ele mostra a mão de {atual.nome} e vale uma vez.</p>
          <Convite link={link} titulo="Link da cadeira" />
        </>
      ) : atual.aceitei ? (
        <p role="status">{atual.faltam === 1 ? 'Falta 1 pessoa concordar.' : `Faltam ${atual.faltam} pessoas concordarem.`}</p>
      ) : (
        <p>Passar a cadeira para outra pessoa? Todos na mesa precisam concordar, e {atual.nome} perde o lugar.</p>
      )}
      <div className="espera-acoes">
        {!atual.token && !atual.aceitei && <button type="button" className="ui-btn ui-btn--primario" onClick={() => void ler(atual.id)}>Sim, passar</button>}
        <button type="button" className="ui-btn" onClick={adiar}>{atual.token ? 'Fechar' : atual.aceitei ? 'Voltar à mesa' : 'Esperar'}</button>
      </div>
    </dialog>
  );
}
