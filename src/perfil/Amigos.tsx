import { useCallback, useEffect, useState } from 'react';
import { Avatar, type Eu } from '../Conta';
import { chamar, salvarId, type Identidade } from '../grupoApi';
import { navegar } from '../nav';
import { conta, nomeJogo, sinalizar, situacao, usePresenca, type Presenca } from '../presenca';
import { Conversa } from './Conversa';

type Pessoa = Pick<Eu, 'id' | 'nome' | 'avatar'>;
type Lista = Record<'amigos' | 'recebidos' | 'enviados', Pessoa[]>;
type PerfilAmigo = {
  partidas: number; vitorias: number; favorito: string | null; conquistas: { tem: number; total: number };
  confronto: { juntas: number; eu: number; ele: number; dupla: number };
};

/** Foto com o ponto de quem esta online. O texto ao lado diz o mesmo, sem depender da cor. */
export const FotoOnline = ({ p, presenca, size = 44 }: { p: Pessoa; presenca: Presenca; size?: number }) => (
  <span className="pf-foto" data-online={p.id in presenca.online || undefined}><Avatar eu={p} size={size} /></span>
);

function Ficha({ amigo, eu, presenca, voltar, removido }: { amigo: Pessoa; eu: Eu; presenca: Presenca; voltar: () => void; removido: () => void }) {
  const [d, setD] = useState<PerfilAmigo | null>(null);
  const [erro, setErro] = useState('');
  const [busy, setBusy] = useState(false);
  const [certeza, setCerteza] = useState(false);
  useEffect(() => { let vivo = true; conta<PerfilAmigo>(`/amigos/${amigo.id}/perfil`).then((x) => vivo && setD(x)).catch(() => {}); return () => { vivo = false; }; }, [amigo.id]);

  async function chamarParaJogar() {
    setBusy(true); setErro('');
    try {
      const g = await chamar<Identidade & { id: string }>('/grupo/criar', { nome: eu.nome });
      salvarId(g.id, { pid: g.pid, token: g.token });
      await conta(`/amigos/convidar?${new URLSearchParams({ id: String(amigo.id), grupo: g.id })}`, { post: true });
      navegar(`?grupo=${g.id}`);
    } catch (e) { setErro((e as Error).message); setBusy(false); }
  }
  async function remover() {
    setBusy(true); setErro('');
    try { await conta(`/amigos/remover?id=${amigo.id}`, { post: true }); removido(); } catch (e) { setErro((e as Error).message); setBusy(false); }
  }
  const c = d?.confronto;
  return (
    <section className="pf-ficha" aria-label={amigo.nome}>
      <header>
        <button type="button" className="ui-btn pf-voltar" onClick={voltar}>Voltar</button>
        <FotoOnline p={amigo} presenca={presenca} size={52} />
        <div className="pf-quem"><h2>{amigo.nome}</h2><span>{situacao(presenca, amigo.id)}</span></div>
        <button type="button" className="ui-btn ui-btn--primario" disabled={busy} onClick={chamarParaJogar}>Chamar para jogar</button>
      </header>
      {erro && <p className="ui-msg ui-msg--erro" role="alert">{erro}</p>}
      {d && (
        <dl className="pf-numeros">
          <div><dt>Entre vocês</dt><dd>{c!.juntas ? <><b>{c!.eu}</b> a <b>{c!.ele}</b></> : 'Nenhuma partida'}</dd>{c!.juntas > 0 && <dd>{c!.juntas === 1 ? '1 partida' : `${c!.juntas} partidas`}{c!.dupla > 0 && `, ${c!.dupla} em dupla`}</dd>}</div>
          <div><dt>Vitórias</dt><dd><b>{d.vitorias}</b> em {d.partidas}</dd></div>
          <div><dt>Mais jogado</dt><dd>{d.favorito ? nomeJogo(d.favorito) : 'Ainda nada'}</dd></div>
          <div><dt>Conquistas</dt><dd><b>{d.conquistas.tem}</b> de {d.conquistas.total}</dd></div>
        </dl>
      )}
      <Conversa key={amigo.id} amigo={amigo} />
      <p className="pf-remover">
        {certeza ? <>Remover {amigo.nome}? Vocês perdem o acesso à conversa. <button type="button" disabled={busy} onClick={remover}>Remover</button> <button type="button" onClick={() => setCerteza(false)}>Manter</button></>
          : <button type="button" onClick={() => setCerteza(true)}>Remover amigo</button>}
      </p>
    </section>
  );
}

export function Amigos({ eu, com, abrir }: { eu: Eu; com: number | null; abrir: (id: number | null) => void }) {
  const [l, setL] = useState<Lista | null>(null);
  const [nome, setNome] = useState('');
  const [msg, setMsg] = useState('');
  const [erro, setErro] = useState('');
  const presenca = usePresenca();
  const carregar = useCallback(() => conta<Lista>('/amigos').then(setL).catch((e) => setErro((e as Error).message)), []);
  // Pedido novo ou aceito muda a presenca: a lista acompanha.
  useEffect(() => { void carregar(); }, [carregar, presenca.pedidos]);

  async function acao(rota: string, q: Record<string, string>, ok: string) {
    setMsg(''); setErro('');
    try { await conta(`/amigos/${rota}?${new URLSearchParams(q)}`, { post: true }); setMsg(ok); await carregar(); void sinalizar(); return true; } catch (e) { setErro((e as Error).message); return false; }
  }
  if (!l) return erro ? <p className="ui-msg ui-msg--erro" role="alert">{erro}</p> : <p className="ui-mudo" role="status">Carregando amigos…</p>;

  const peso = (p: Pessoa) => (presenca.novas[p.id] ? 2 : 0) + (p.id in presenca.online ? 1 : 0);
  const amigos = [...l.amigos].sort((a, b) => peso(b) - peso(a) || a.nome.localeCompare(b.nome, 'pt-BR'));
  const aberto = amigos.find((a) => a.id === com);
  const nOnline = amigos.filter((a) => a.id in presenca.online).length;
  return (
    <div className="pf-amigos" data-aberto={!!aberto || undefined}>
      <section className="pf-lista" aria-labelledby="am-tit">
        <h2 id="am-tit">Amigos {amigos.length > 0 && <small>{nOnline} online de {amigos.length}</small>}</h2>
        <form className="pf-escrever" onSubmit={async (e) => { e.preventDefault(); if (nome.trim() && await acao('pedir', { nome: nome.trim() }, 'Pedido enviado.')) setNome(''); }}>
          <input aria-label="Nome do jogador" placeholder="Nome do jogador" value={nome} maxLength={20} autoComplete="off" onChange={(e) => setNome(e.target.value)} />
          <button type="submit" className="ui-btn" disabled={!nome.trim()}>Adicionar</button>
        </form>
        <p className="ui-msg" role="status" aria-live="polite">{msg}</p>
        {erro && <p className="ui-msg ui-msg--erro" role="alert">{erro}</p>}
        {([['recebidos', 'Querem ser seus amigos'], ['enviados', 'Esperando resposta']] as const).map(([k, t]) => l[k].length > 0 && (
          <div key={k} className="pf-pedidos">
            <h3>{t}</h3>
            <ul>{l[k].map((p) => (
              <li key={p.id}><Avatar eu={p} size={36} /><strong>{p.nome}</strong>
                {k === 'recebidos' && <button type="button" className="ui-btn ui-btn--primario" onClick={() => acao('aceitar', { id: String(p.id) }, `${p.nome} agora é seu amigo.`)}>Aceitar</button>}
                <button type="button" className="ui-btn" onClick={() => acao('remover', { id: String(p.id) }, '')}>{k === 'recebidos' ? 'Recusar' : 'Cancelar'}</button>
              </li>
            ))}</ul>
          </div>
        ))}
        {amigos.length === 0 ? <p className="ui-mudo">Adicione amigos pelo nome de jogador para conversar e chamar para jogar.</p> : (
          <ul className="pf-gente">{amigos.map((a) => {
            const n = presenca.novas[a.id] ?? 0;
            return (
              <li key={a.id}><button type="button" aria-current={a.id === com || undefined} onClick={() => abrir(a.id)}>
                <FotoOnline p={a} presenca={presenca} />
                <span className="pf-quem"><strong>{a.nome}</strong><span>{situacao(presenca, a.id)}</span></span>
                {n > 0 && <b className="pf-novas" aria-label={n === 1 ? '1 mensagem nova' : `${n} mensagens novas`}>{n > 99 ? '99+' : n}</b>}
              </button></li>
            );
          })}</ul>
        )}
      </section>
      {aberto ? <Ficha key={aberto.id} amigo={aberto} eu={eu} presenca={presenca} voltar={() => abrir(null)} removido={() => { abrir(null); void carregar(); }} />
        : amigos.length > 0 && <p className="pf-vazio ui-mudo">Escolha um amigo para ver o placar de vocês e conversar.</p>}
    </div>
  );
}
