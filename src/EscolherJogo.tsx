import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { catalogo as games } from '../games/metas';
import { cabe, faixa } from '../games/types';
import { msgErro } from './conexao';
import { atualizarGrupo, chamar, quemJoga, type GrupoEstado, type Identidade } from './grupoApi';
import { CAPAS, SOBRE, TIPOS, type Tipo } from './inicio/dados';
import { Ficha } from './inicio/Ficha';
import { casaBusca, semAcento } from './inicio/busca';
import { FiltroRitmo, noRitmo, selo, SEM_FILTRO } from './inicio/ritmo';
import { ehNovo, lerRecentes } from './inicio/recentes';
import { ComoJogar } from './ComoJogar';
import { ajuda } from '../games/ajuda';

const MAX_VOTOS = 3;

/** Próximo jogo do grupo, numa lista só: o líder toca para jogar, os outros tocam para pedir (até 3). Os mais pedidos vêm primeiro. */
export function EscolherJogo({ g, eu }: { g: GrupoEstado; eu: Identidade }) {
  const lider = g.lider === eu.pid;
  const n = quemJoga(g).length;
  const [tipo, setTipo] = useState<Tipo | ''>('');
  const [busca, setBusca] = useState('');
  const [ritmo, setRitmo] = useState(SEM_FILTRO);
  const [recentes] = useState(lerRecentes);
  const [aberto, setAberto] = useState('');
  const [regras, setRegras] = useState('');
  // Mostra o meu pedido na hora, sem esperar a próxima consulta ao servidor.
  const [local, setLocal] = useState<string[] | null>(null);
  const [msg, setMsg] = useState('');
  const doServidor = (g.membros.find((m) => m.pid === eu.pid)?.votos ?? []).join();
  useEffect(() => { setLocal(null); }, [doServidor]);
  const meus = local ?? doServidor.split(',').filter(Boolean);
  const quemPediu = (jogo: string) => g.membros.filter((m) => (m.pid === eu.pid ? meus : m.votos ?? []).includes(jogo)).map((m) => m.nome);

  const cabem = games.filter((x) => cabe(x.meta, n));
  const termo = semAcento(busca);
  const lista = cabem
    .filter(({ meta }) => (termo ? casaBusca(meta, termo) : (!tipo || SOBRE[meta.id]?.[0] === tipo) && noRitmo(meta.id, ritmo)))
    .map(({ meta }) => ({ meta, quem: quemPediu(meta.id) }))
    .sort((a, b) => b.quem.length - a.quem.length || a.meta.nome.localeCompare(b.meta.nome, 'pt-BR'));
  // O Modo livre não entra no sorteio, nem conta para "o mais pedido".
  const sorteaveis = cabem.filter((x) => x.meta.id !== 'livre' && noRitmo(x.meta.id, ritmo));
  const maisPedidos = Math.max(0, ...sorteaveis.map((x) => quemPediu(x.meta.id).length));

  async function pedir(jogo: string) {
    const novos = meus.includes(jogo) ? meus.filter((x) => x !== jogo) : [...meus, jogo];
    if (novos.length > MAX_VOTOS) { setMsg(`Você já pediu ${MAX_VOTOS}. Toque em um deles para tirar.`); return; }
    setLocal(novos); setMsg('');
    try { await chamar(`/grupo/${g.id}/votar`, { token: eu.token, jogos: novos.join() }); void atualizarGrupo(g.id); }
    catch (e) { setLocal(null); setMsg(msgErro(e)); }
  }
  /** Entre os mais pedidos; sem pedidos, entre todos os que cabem. */
  function sortear() {
    const op = sorteaveis.filter((x) => quemPediu(x.meta.id).length === maisPedidos);
    if (op.length) setAberto(op[Math.floor(Math.random() * op.length)].meta.id);
  }
  const ficha = games.find((x) => x.meta.id === aberto)?.meta;

  return (
    <div className="ej">
      <p className="ui-mudo">{lider
        ? `Toque num jogo para levar o grupo. ${cabem.length === 1 ? '1 jogo serve' : `${cabem.length} jogos servem`} para ${n === 1 ? '1 pessoa' : `${n} pessoas`}.`
        : `Peça até ${MAX_VOTOS} jogos. ${g.membros.find((m) => m.pid === g.lider)?.nome ?? 'O líder'} vê os pedidos e começa.`}</p>
      <div className="ej-filtros">
        <input type="search" value={busca} aria-label="Buscar jogo" placeholder="Nome, apelido ou tipo" onChange={(e) => setBusca(e.target.value)} />
        {lider && <button type="button" className="ui-btn" disabled={!sorteaveis.length} onClick={sortear}>{maisPedidos ? 'Sortear dos pedidos' : 'Sortear'}</button>}
      </div>
      <div className="hp-chips ej-tipos" role="group" aria-label="Tipo de jogo">
        <button type="button" aria-pressed={!tipo} onClick={() => setTipo('')}>Tudo</button>
        {TIPOS.map((t) => <button key={t.id} type="button" data-tipo={t.id} aria-pressed={tipo === t.id} onClick={() => setTipo(tipo === t.id ? '' : t.id)}>{t.nome}</button>)}
      </div>
      <FiltroRitmo f={ritmo} mudar={setRitmo} className="ej-tipos" />
      {msg && <p className="ui-msg" role="status">{msg}</p>}
      {!lista.length && <p className="ui-mudo" role="status">Nenhum jogo assim para {n === 1 ? '1 pessoa' : `${n} pessoas`}.</p>}
      <div className="gr-jogos" role="group" aria-label={lider ? 'Escolher o jogo' : 'Pedir jogos'}>
        {lista.map(({ meta: m, quem }) => (
          <div key={m.id} className="gr-item">
            <button type="button" className="gr-cartao" aria-pressed={lider ? undefined : meus.includes(m.id)} data-pedido={quem.length > 0 || undefined} onClick={() => (lider ? setAberto(m.id) : pedir(m.id))}>
              {CAPAS[m.id] && <img src={CAPAS[m.id]} alt="" loading="lazy" decoding="async" />}<strong>{m.nome}</strong>
              {g.jogados?.includes(m.id) ? <em className="gr-selo">Jogado hoje</em> : ehNovo(m.id, recentes) && <em className="gr-selo" data-novo>Novo</em>}
              {SOBRE[m.id] && <span>{SOBRE[m.id][1]}</span>}
              <span>{quem.length ? `Pedido por ${quem.join(', ')}` : faixa(m)}</span>
              {selo(m.id) && <span>{selo(m.id)}</span>}
            </button>
            {ajuda[m.id] && <button type="button" className="gr-regras" aria-label={`Como jogar ${m.nome}`} onClick={() => setRegras(m.id)}>? Regras</button>}
          </div>
        ))}
      </div>
      {regras && <ComoJogar key={regras} jogo={regras} nome={games.find((x) => x.meta.id === regras)!.meta.nome} aoFechar={() => setRegras('')} />}
      {ficha && <Ficha key={ficha.id} meta={ficha} pessoas={n} grupo={{ id: g.id, token: eu.token, pids: quemJoga(g).map((m) => m.pid) }} aoFechar={() => setAberto('')} />}
    </div>
  );
}

/** A mesma lista por cima da mesa: dá para trocar de jogo sem sair da partida antes da hora. */
export function TrocarJogo({ g, eu, aoFechar }: { g: GrupoEstado; eu: Identidade; aoFechar: () => void }) {
  const dlg = useRef<HTMLDialogElement>(null);
  useEffect(() => { dlg.current?.showModal(); }, []);
  // Fora da barra e do aviso de fim que a abrem: o CSS deles (ex.: esconder <span> no celular) apagava as opções da ficha.
  return createPortal(
    <dialog ref={dlg} className="ej-janela" aria-labelledby="ej-tit" onClose={(e) => { if (e.target === dlg.current) aoFechar(); }} onClick={(e) => { if (e.target === dlg.current) dlg.current.close(); }}>
      <div className="ej-dentro">
        <header><h2 id="ej-tit">{g.lider === eu.pid ? 'Trocar de jogo' : 'Pedir outro jogo'}</h2>
          <button type="button" className="ui-btn" onClick={() => dlg.current?.close()}>Voltar à mesa</button></header>
        {g.lider === eu.pid && g.jogo && !g.jogo.acabou && <p className="ui-msg">Escolher um jogo encerra a partida atual para todos.</p>}
        <EscolherJogo g={g} eu={eu} />
      </div>
    </dialog>,
    document.body,
  );
}
