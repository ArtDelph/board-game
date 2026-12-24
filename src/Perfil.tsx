import { useEffect, useRef, useState } from 'react';
import { API } from './grupoApi';
import { tokenConta, Avatar, type Eu } from './Conta';
import { Social } from './Social';
import { Aparencia } from './Aparencia';
import { catalogo as games } from '../games/metas';

type Partida = { jogo: string; matchID: string; fim: number; resultado: 'vitoria' | 'derrota' | 'empate' };
type Stat = { jogo: string; resultado: Partida['resultado']; n: number };

const nomeJogo = (id: string) => games.find((g) => g.meta.id === id)?.meta.nome ?? id;
const rotulo = { vitoria: 'Vitória', derrota: 'Derrota', empate: 'Empate' } as const;
const auth = () => ({ authorization: `Bearer ${tokenConta()}` });

/** Reduz a foto para um quadrado 128px JPEG (data URL ~10KB). */
function reduzir(f: File): Promise<string> {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = c.height = 128;
      const l = Math.min(img.width, img.height);
      c.getContext('2d')!.drawImage(img, (img.width - l) / 2, (img.height - l) / 2, l, l, 0, 0, 128, 128);
      URL.revokeObjectURL(url);
      res(c.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => rej(new Error('Imagem inválida'));
    img.src = url;
  });
}

/** Conta: foto, nome, senha e historico. Rota: ?perfil=1 */
export function Perfil() {
  const [eu, setEu] = useState<Eu | null>(null);
  const [d, setD] = useState<{ partidas: Partida[]; stats: Stat[] } | null>(null);
  const [erro, setErro] = useState('');
  const [msg, setMsg] = useState('');
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [atual, setAtual] = useState('');
  const [nova, setNova] = useState('');
  const [am, setAm] = useState<Record<'amigos' | 'recebidos' | 'enviados', Pick<Eu, 'id' | 'nome' | 'avatar'>[]> & { convites: { grupo: string; de: string }[] } | null>(null);
  const [busca, setBusca] = useState('');
  const arq = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!tokenConta()) return setErro('Entre na sua conta para ver o perfil.');
    const h = { headers: auth() };
    fetch(`${API}/conta/eu`, h).then((r) => (r.ok ? r.json() : Promise.reject())).then((u) => { setEu(u); setNome(u.nome); setEmail(u.email ?? ''); }).catch(() => setErro('Sessão expirada. Entre novamente.'));
    fetch(`${API}/historico`, h).then((r) => (r.ok ? r.json() : Promise.reject())).then(setD).catch(() => setErro('Não foi possível carregar o histórico.'));
  }, []);

  async function salvar(corpo: object, ok = 'Salvo!') {
    setMsg(''); setErro('');
    const r = await fetch(`${API}/conta/perfil`, { method: 'POST', headers: auth(), body: JSON.stringify(corpo) });
    if (!r.ok) return setErro(await r.text());
    const u = await r.json();
    setEu(u); setNome(u.nome); setEmail(u.email ?? ''); setAtual(''); setNova(''); setMsg(ok);
  }
  const carregarAmigos = () => fetch(`${API}/amigos`, { headers: auth() }).then((r) => (r.ok ? r.json() : Promise.reject())).then(setAm).catch(() => {});
  useEffect(() => { if (tokenConta()) carregarAmigos(); }, []);
  async function acaoAmigo(rota: string, q: Record<string, string | number>, ok: string) {
    setMsg(''); setErro('');
    const r = await fetch(`${API}/amigos/${rota}?${new URLSearchParams(Object.entries(q).map(([k, v]) => [k, String(v)]))}`, { method: 'POST', headers: auth() });
    if (!r.ok) return setErro(await r.text());
    setMsg(ok); carregarAmigos();
  }
  async function foto(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (f) salvar({ avatar: await reduzir(f).catch(() => '') }, 'Foto atualizada!');
  }

  const porJogo = new Map<string, Record<string, number>>();
  d?.stats.forEach((s) => porJogo.set(s.jogo, { ...porJogo.get(s.jogo), [s.resultado]: s.n }));
  const tot = d?.stats.reduce((a, s) => a + s.n, 0) ?? 0;
  const vit = d?.stats.filter((s) => s.resultado === 'vitoria').reduce((a, s) => a + s.n, 0) ?? 0;

  return (
    <main className="ui-pagina">
      <header className="ui-cab">
        <p className="ui-sub"><a href="/">Voltar ao início</a></p>
        <h1>Sua <em>conta</em></h1>
        <div><Aparencia className="ui-btn" /></div>
      </header>
      {erro && <p className="ui-msg ui-msg--erro" role="alert">{erro}</p>}
      {msg && <p className="ui-mudo" role="status">{msg}</p>}
      {eu && (
        <section className="ui-card">
          <Avatar eu={eu} size={96} />
          <input ref={arq} type="file" accept="image/*" hidden onChange={foto} />
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
            <button type="button" className="ui-btn" onClick={() => arq.current?.click()}>Trocar foto</button>
            {eu.avatar && <button type="button" className="ui-btn" onClick={() => salvar({ avatar: '' }, 'Foto removida.')}>Remover</button>}
          </div>
          <form style={{ display: 'contents' }} onSubmit={(e) => { e.preventDefault(); salvar({ nome }); }}>
            <label className="ui-campo">Nickname<input value={nome} maxLength={20} onChange={(e) => setNome(e.target.value)} /></label>
            <button type="submit" className="ui-btn ui-btn--primario" disabled={nome.trim() === eu.nome}>Trocar nickname</button>
          </form>
          <form style={{ display: 'contents' }} onSubmit={(e) => { e.preventDefault(); salvar({ email }, 'E-mail salvo!'); }}>
            <label className="ui-campo">E-mail (para recuperar a senha)<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></label>
            <button type="submit" className="ui-btn" disabled={email.trim() === (eu.email ?? '')}>Salvar e-mail</button>
          </form>
          <form style={{ display: 'contents' }} onSubmit={(e) => { e.preventDefault(); salvar({ senhaAtual: atual, senhaNova: nova }, 'Senha alterada!'); }}>
            <label className="ui-campo">Senha atual<input type="password" autoComplete="current-password" value={atual} onChange={(e) => setAtual(e.target.value)} /></label>
            <label className="ui-campo">Nova senha<input type="password" autoComplete="new-password" value={nova} onChange={(e) => setNova(e.target.value)} /></label>
            <button type="submit" className="ui-btn" disabled={!atual || nova.length < 4}>Trocar senha</button>
          </form>
        </section>
      )}
      {eu && am && (
        <section className="ui-card">
          <h2>Amigos</h2>
          <form style={{ display: 'flex', gap: 8 }} onSubmit={(e) => { e.preventDefault(); if (busca.trim()) acaoAmigo('pedir', { nome: busca.trim() }, 'Pedido enviado!').then(() => setBusca('')); }}>
            <input aria-label="Nome do jogador" placeholder="Nome do jogador" value={busca} maxLength={20} onChange={(e) => setBusca(e.target.value)} />
            <button type="submit" className="ui-btn ui-btn--primario" disabled={!busca.trim()}>Adicionar</button>
          </form>
          {am.convites.map((c) => (
            <div key={c.grupo} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <strong style={{ flex: 1 }}>{c.de} convidou você para um grupo</strong>
              <a className="ui-btn ui-btn--primario" href={`/?grupo=${c.grupo}`}>Entrar</a>
              <button type="button" className="ui-btn" onClick={() => acaoAmigo('dispensar', { grupo: c.grupo }, '')}>Dispensar</button>
            </div>
          ))}
          {([['recebidos', 'Pedidos recebidos'], ['enviados', 'Pedidos enviados'], ['amigos', 'Seus amigos']] as const).map(([k, t]) => (
            am[k].length > 0 && (
              <div key={k}>
                <p className="ui-mudo">{t}</p>
                <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 6 }}>
                  {am[k].map((a) => (
                    <li key={a.id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Avatar eu={a} size={28} /><strong style={{ flex: 1 }}>{a.nome}</strong>
                      {k === 'recebidos' && <button type="button" className="ui-btn ui-btn--primario" onClick={() => acaoAmigo('aceitar', { id: a.id }, 'Amigo adicionado!')}>Aceitar</button>}
                      <button type="button" className="ui-btn" onClick={() => acaoAmigo('remover', { id: a.id }, '')}>{k === 'amigos' ? 'Remover' : k === 'recebidos' ? 'Recusar' : 'Cancelar'}</button>
                    </li>
                  ))}
                </ul>
              </div>
            )
          ))}
          {!am.amigos.length && !am.recebidos.length && !am.enviados.length && <p className="ui-mudo">Adicione amigos pelo nome de jogador.</p>}
        </section>
      )}
      {eu && <Social nomeJogo={nomeJogo} />}
      {!erro && !d && <p className="ui-mudo" role="status">Carregando…</p>}
      {d && (
        <>
          <section className="ui-card">
            <h2>Histórico</h2>
            <p className="ui-mudo">{tot ? `${tot} partidas · ${Math.round((vit / tot) * 100)}% de vitórias` : 'Nenhuma partida registrada ainda.'}</p>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 4 }}>
              {[...porJogo].map(([jogo, r]) => (
                <li key={jogo}><strong>{nomeJogo(jogo)}</strong>: {r.vitoria ?? 0}V · {r.derrota ?? 0}D · {r.empate ?? 0}E</li>
              ))}
            </ul>
          </section>
          <section className="ui-card">
            <h2>Últimas partidas</h2>
            {d.partidas.length === 0 && <p className="ui-mudo">Sem partidas.</p>}
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 4 }}>
              {d.partidas.map((p) => (
                <li key={p.matchID}>{new Date(p.fim).toLocaleDateString('pt-BR')} · {nomeJogo(p.jogo)} · {rotulo[p.resultado]}</li>
              ))}
            </ul>
          </section>
        </>
      )}
    </main>
  );
}
