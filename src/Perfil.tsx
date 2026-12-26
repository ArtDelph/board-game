import { useEffect, useState } from 'react';
import { Avatar, publicarEu, tokenConta, type Eu } from './Conta';
import { navegar, substituirUrl } from './nav';
import { Ajustes } from './perfil/Ajustes';
import { Amigos } from './perfil/Amigos';
import { Conquistas, type Conquista } from './perfil/Conquistas';
import { conta, mensagensNovas, nomeJogo, usePresenca } from './presenca';
import './perfil/perfil.css';

type Resultado = 'vitoria' | 'derrota' | 'empate';
type Historico = { partidas: { jogo: string; matchID: string; fim: number; resultado: Resultado }[]; stats: { jogo: string; resultado: Resultado; n: number }[] };
type Linha = { nome: string; v: number; n: number };
type Ranking = {
  conquistas: Conquista[]; vitima: { nome: string; n: number } | null;
  geral: (Linha & { id: number; avatar: string | null })[]; placar: { jogo: string; linhas: Linha[] }[];
};
const ROTULO = { vitoria: 'Vitória', derrota: 'Derrota', empate: 'Empate' } as const;
const ABAS = [['resumo', 'Resumo'], ['amigos', 'Amigos'], ['conquistas', 'Conquistas'], ['ajustes', 'Ajustes']] as const;
type Aba = (typeof ABAS)[number][0];
const vitorias = (l: Linha) => `${l.v} ${l.v === 1 ? 'vitória' : 'vitórias'} em ${l.n}`;

function Resumo({ h, r, eu }: { h: Historico; r: Ranking | null; eu: Eu }) {
  const jogos = new Map<string, Record<Resultado, number>>();
  for (const s of h.stats) jogos.set(s.jogo, { ...(jogos.get(s.jogo) ?? { vitoria: 0, derrota: 0, empate: 0 }), [s.resultado]: s.n });
  const total = (x: Record<Resultado, number>) => x.vitoria + x.derrota + x.empate;
  const lista = [...jogos].sort((a, b) => total(b[1]) - total(a[1]));
  if (!h.partidas.length) return <section className="pf-bloco"><h2>Nenhuma partida ainda</h2><p className="ui-mudo">Jogue com a conta aberta e o resultado aparece aqui.</p><button type="button" className="ui-btn ui-btn--primario" onClick={() => navegar('')}>Escolher um jogo</button></section>;
  return (
    <>
      <section className="pf-bloco" aria-labelledby="rk-tit">
        <h2 id="rk-tit">Ranking do mês</h2>
        {!r ? <p className="ui-mudo" role="status">Carregando…</p> : r.geral.length === 0 ? <p className="ui-mudo">Ninguém jogou neste mês ainda.</p> : (
          <>
            <ol className="pf-ranking">{r.geral.map((l) => <li key={l.id} data-eu={l.id === eu.id || undefined}><Avatar eu={l} size={36} /><strong>{l.nome}</strong><span>{vitorias(l)}</span></li>)}</ol>
            {r.vitima && <p>Quem mais perde para você: <strong>{r.vitima.nome}</strong>, {r.vitima.n === 1 ? '1 vez' : `${r.vitima.n} vezes`}.</p>}
            <details><summary>Ver por jogo</summary>
              <div className="pf-porjogo">{r.placar.map((p) => <div key={p.jogo}><h3>{nomeJogo(p.jogo)}</h3><ol>{p.linhas.map((l, i) => <li key={i}>{l.nome}: {vitorias(l)}</li>)}</ol></div>)}</div>
            </details>
          </>
        )}
      </section>
      <section className="pf-bloco" aria-labelledby="jg-tit">
        <h2 id="jg-tit">Seus jogos</h2>
        <ul className="pf-jogos">{lista.map(([jogo, x]) => (
          <li key={jogo}><strong>{nomeJogo(jogo)}</strong><progress max={total(x)} value={x.vitoria} aria-label={`${x.vitoria} vitórias em ${total(x)}`} />
            <span>{x.vitoria} de {total(x)}{x.empate > 0 && `, ${x.empate} ${x.empate === 1 ? 'empate' : 'empates'}`}</span></li>
        ))}</ul>
      </section>
      <section className="pf-bloco" aria-labelledby="ul-tit">
        <h2 id="ul-tit">Últimas partidas</h2>
        <ul className="pf-ultimas">{h.partidas.map((p) => (
          <li key={p.matchID}><strong>{nomeJogo(p.jogo)}</strong><time dateTime={new Date(p.fim).toISOString()}>{new Date(p.fim).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })}</time><span data-r={p.resultado}>{ROTULO[p.resultado]}</span></li>
        ))}</ul>
      </section>
    </>
  );
}

/** Perfil, amigos, conquistas e ajustes. Rota: ?perfil=1&aba=amigos&com=<id do amigo> */
export function Perfil() {
  const q = new URLSearchParams(location.search);
  const [aba, setAba] = useState<Aba>(() => ABAS.find(([id]) => id === q.get('aba'))?.[0] ?? 'resumo');
  const [com, setCom] = useState<number | null>(() => Number(q.get('com')) || null);
  const [eu, setEu] = useState<Eu | null>(null);
  const [h, setH] = useState<Historico | null>(null);
  const [r, setR] = useState<Ranking | null>(null);
  const [erro, setErro] = useState('');
  const presenca = usePresenca();
  useEffect(() => {
    if (!tokenConta()) return setErro('Entre na sua conta, na tela inicial, para ver o perfil.');
    conta<Eu>('/conta/eu').then((u) => { setEu(u); publicarEu(u); }).catch((e) => setErro((e as Error).message === 'Nao logado' ? 'Sua sessão terminou. Entre de novo na tela inicial.' : (e as Error).message));
    conta<Historico>('/historico').then(setH).catch(() => setH({ partidas: [], stats: [] }));
    conta<Ranking>('/ranking').then(setR).catch(() => {});
  }, []);
  const ir = (a: Aba, c: number | null = null) => {
    setAba(a); setCom(c);
    substituirUrl(`?${new URLSearchParams({ perfil: '1', aba: a, ...(c ? { com: String(c) } : {}) })}`);
  };
  const tot = h?.stats.reduce((a, s) => a + s.n, 0) ?? 0;
  const vit = h?.stats.filter((s) => s.resultado === 'vitoria').reduce((a, s) => a + s.n, 0) ?? 0;
  const feitas = r?.conquistas.filter((c) => c.tem >= c.meta).length;
  const avisos = mensagensNovas(presenca) + presenca.pedidos;

  return (
    <main className="ui-pagina pf-pagina">
      <div className="pf">
        <p className="ui-sub"><button type="button" className="ui-btn" onClick={() => navegar('')}>Voltar ao início</button></p>
        {erro && <p className="ui-msg ui-msg--erro" role="alert">{erro}</p>}
        {!eu && !erro && <p className="ui-mudo" role="status">Carregando o perfil…</p>}
        {eu && (
          <>
            <header className="pf-topo">
              <Avatar eu={eu} size={84} />
              <div>
                <h1>{eu.nome}</h1>
                {h && <p>{tot ? <><b>{tot}</b> {tot === 1 ? 'partida' : 'partidas'}, <b>{Math.round((vit / tot) * 100)}%</b> de vitórias{feitas !== undefined && <>, <b>{feitas}</b> {feitas === 1 ? 'conquista' : 'conquistas'}</>}</> : 'Pronto para a primeira partida.'}</p>}
              </div>
            </header>
            <nav className="pf-abas" aria-label="Partes do perfil">
              {ABAS.map(([id, t]) => <button key={id} type="button" aria-current={aba === id ? 'page' : undefined} onClick={() => ir(id)}>{t}{id === 'amigos' && avisos > 0 && <b className="pf-novas" aria-label={avisos === 1 ? '1 aviso' : `${avisos} avisos`}>{avisos > 99 ? '99+' : avisos}</b>}</button>)}
            </nav>
            {aba === 'resumo' && (h ? <Resumo h={h} r={r} eu={eu} /> : <p className="ui-mudo" role="status">Carregando partidas…</p>)}
            {aba === 'amigos' && <Amigos eu={eu} com={com} abrir={(c) => ir('amigos', c)} />}
            {aba === 'conquistas' && (r ? <Conquistas lista={r.conquistas} /> : <p className="ui-mudo" role="status">Carregando conquistas…</p>)}
            {aba === 'ajustes' && <Ajustes eu={eu} mudou={(u) => { setEu(u); publicarEu(u); }} />}
          </>
        )}
      </div>
    </main>
  );
}
