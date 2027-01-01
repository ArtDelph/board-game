import { useEffect, useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { motion } from 'motion/react';
import { MERCADORIAS, RARAS, LIMITE_MAO, type JaipurState, type Mercadoria, type Jogador } from '../../../games/jaipur/game';
import { Carta, Icone, NOMES } from '../../../assets/jaipur';
import { Mesa, nomeDe, useSomAoMudar } from '../festa/Mesa';
import './jaipur.css';

function Fichas({ j, oculto }: { j: Jogador; oculto?: boolean }) {
  const total = j.fichas.reduce((s, f) => s + f.v, 0);
  return <span>Fichas: {j.fichas.length} ({total} rupias) · Bônus: {j.bonus.length}{!oculto && j.bonus.length > 0 && ` (${j.bonus.reduce((s, b) => s + b.v, 0)} rupias)`} · Selos: {j.selos}/2</span>;
}
export function JaipurBoard({ G, ctx, moves, playerID: eu, matchData }: BoardProps<JaipurState>) {
  const nome = nomeDe(matchData);
  const [mercado, setMercado] = useState<number[]>([]);
  const [mao, setMao] = useState<number[]>([]);
  const [camelos, setCamelos] = useState(0);
  const [modo, setModo] = useState<'pegar' | 'trocar' | 'vender'>('pegar');
  const [tipo, setTipo] = useState<Mercadoria>('diamante');
  const [quantidade, setQuantidade] = useState(1);
  const [relatorio, setRelatorio] = useState(true);
  useEffect(() => { setMercado([]); setMao([]); setCamelos(0); }, [G.turnos]);
  useEffect(() => { if (G.relatorio) setRelatorio(true); }, [G.relatorio?.rodada]);
  useSomAoMudar(G.turnos, G.fim ? 'skVitoria' : 'virar');
  const outro = ctx.playOrder.find(p => p !== eu) ?? ctx.playOrder[1];
  const adversario = G.jog[outro];
  const meu = eu == null ? undefined : G.jog[eu];
  const minha = !!meu && eu === ctx.currentPlayer && !G.fim && !matchData?.some(m => !m.name);
  const toggle = (xs: number[], i: number) => xs.includes(i) ? xs.filter(x => x !== i) : [...xs, i];
  const motivo = !minha ? 'Aguarde sua vez.' : mercado.length < 2 ? 'Escolha ao menos 2 mercadorias do mercado.' : mao.length + camelos !== mercado.length ? 'Entregue a mesma quantidade de cartas que vai receber.' : mao.some(i => mercado.some(k => G.mercado[k] === meu?.mao[i])) ? 'Não é possível trocar mercadorias do mesmo tipo.' : (meu?.mao.length ?? 0) - mao.length + mercado.length > LIMITE_MAO ? 'A mão pode ter no máximo 7 cartas.' : null;
  const disponiveis = meu?.mao.filter(c => c === tipo).length ?? 0;
  const minimo = RARAS.includes(tipo) ? 2 : 1;
  const vendaValida = minha && quantidade >= minimo && quantidade <= disponiveis;
  const rendimento = G.pilhas[tipo].slice(0, quantidade).reduce((a, b) => a + b, 0);
  const bonus = Math.min(quantidade, 5) as 3 | 4 | 5;
  const status = G.fim ? `${nome(G.fim.vencedor)} venceu a partida!` : minha ? 'Sua vez de negociar' : `Vez de ${nome(ctx.currentPlayer)}`;
  return <Mesa titulo="Jaipur" status={status} extra={`Rodada ${G.rodada} · 2 selos para vencer`}>
    <div className="jp-mesa">
      {adversario && <section className="jp-assento" data-assento={outro}><div className="jp-assento-info"><strong>{nome(outro)}</strong><span>{adversario.camelos ? 'Tem camelos' : 'Sem camelos'}</span><Fichas j={adversario} oculto/></div><div className="jp-versos" aria-label={`${adversario.mao.length} cartas na mão`}>{adversario.mao.map((_, i) => <span key={i}><Carta carta={null}/></span>)}</div></section>}
      <section className="jp-banca" aria-label="Fichas disponíveis"><div className="jp-pilhas">{MERCADORIAS.map(m => <div className="jp-pilha" key={m} data-tipo={m}><span className="jp-moeda"><Icone tipo={m}/><b>{G.pilhas[m][0] ?? '—'}</b></span><span>{NOMES[m]}<small>{G.pilhas[m].length} restantes</small>{G.pilhas[m].length > 1 && <small className="jp-resto" aria-label={`Depois: ${G.pilhas[m].slice(1).join(', ')}`}>{G.pilhas[m].slice(1).map((v, i) => <i key={i}>{v}</i>)}</small>}</span></div>)}</div><div className="jp-extras">{([3,4,5] as const).map(n => <span key={n}>Bônus {n}{n===5 ? '+' : ''}: <b>{G.bonus[n].length}</b></span>)}<span>Maior rebanho: <b>5 rupias</b></span></div></section>
      <section className="jp-mercado"><div className="jp-titulo"><h3>Mercado</h3><span>Escolha uma ação abaixo</span></div><div className="jp-cartas-mercado">{G.mercado.map((c, i) => <motion.button type="button" key={i} initial={{opacity:0,y:5}} animate={{opacity:1,y:0}} className="jp-carta-botao" data-selecionada={mercado.includes(i) || undefined} disabled={!minha || c === 'camelo' || modo === 'vender' || (modo === 'pegar' && (meu?.mao.length ?? 0) >= LIMITE_MAO)} onClick={() => modo === 'pegar' ? moves.pegar(i) : setMercado(toggle(mercado,i))} aria-label={`${modo === 'pegar' ? 'Pegar' : 'Selecionar'} ${NOMES[c]}`}><Carta carta={c}/></motion.button>)}<div className="jp-monte"><Carta carta={null}/><small>Monte {G.monte.length}</small></div></div></section>
      {meu && <section className="jp-assento jp-meu" data-assento={eu ?? undefined}><div className="jp-assento-info"><strong>{nome(eu!)}</strong><span>Rebanho: {meu.camelos} camelos</span><Fichas j={meu}/></div><div className="jp-mao" aria-label="Sua mão">{meu.mao.map((c,i) => <button type="button" key={i} className="jp-carta-botao" data-selecionada={mao.includes(i) || undefined} disabled={!minha || modo !== 'trocar'} onClick={() => setMao(toggle(mao,i))} aria-label={`Entregar ${c ? NOMES[c] : 'carta'}`}><Carta carta={c}/></button>)}</div></section>}
      <section className="jp-acoes"><div className="jp-abas" aria-label="Ações"><button type="button" data-ativa={modo==='pegar'} onClick={() => setModo('pegar')}>Pegar</button><button type="button" data-ativa={modo==='trocar'} onClick={() => setModo('trocar')}>Trocar</button><button type="button" data-ativa={modo==='vender'} onClick={() => setModo('vender')}>Vender</button><button type="button" disabled={!minha || !G.mercado.includes('camelo')} onClick={() => moves.camelos()}>Levar camelos ({G.mercado.filter(c => c==='camelo').length})</button></div>
        {modo === 'pegar' && <p>{minha && (meu?.mao.length ?? 0) >= LIMITE_MAO ? 'Sua mão está cheia: troque ou venda.' : 'Escolha uma mercadoria no mercado para pegá-la.'}</p>}
        {modo === 'trocar' && <div className="jp-controles"><span>Selecione mercadorias no mercado e cartas na mão.</span><label>Camelos a entregar <select value={camelos} onChange={e => setCamelos(Number(e.target.value))}>{Array.from({length: (meu?.camelos ?? 0)+1},(_,i) => <option key={i} value={i}>{i}</option>)}</select></label><button type="button" disabled={!!motivo} onClick={() => moves.trocar(mercado, mao, camelos)}>Confirmar troca</button><span role="status">{motivo ?? `Trocar ${mercado.length} por ${mao.length} + ${camelos} camelos.`}</span></div>}
        {modo === 'vender' && <div className="jp-controles"><label>Mercadoria <select value={tipo} onChange={e => { setTipo(e.target.value as Mercadoria); setQuantidade(1); }}>{MERCADORIAS.map(m => <option key={m} value={m}>{NOMES[m]}</option>)}</select></label><label>Quantidade <input type="number" min={1} max={Math.max(1, disponiveis)} value={quantidade} onChange={e => setQuantidade(Number(e.target.value))}/></label><span>Recebe {rendimento} rupias em fichas{quantidade >= 3 && G.bonus[bonus]?.length ? ` + 1 bônus ${bonus}${bonus === 5 ? '+' : ''} de valor secreto` : ''}. {disponiveis} na mão{minimo === 2 ? ' · mínimo 2' : ''}.</span><button type="button" disabled={!vendaValida} onClick={() => moves.vender(tipo, quantidade)}>Confirmar venda</button></div>}
      </section>
      {G.ultima && <p className="jp-nota">Última jogada: {nome(G.ultima.quem)} {G.ultima.texto}.</p>}
      {G.relatorio && <section className="jp-resultado"><button type="button" onClick={() => setRelatorio(!relatorio)}>{relatorio ? 'Fechar resultado' : 'Ver resultado da rodada'}</button>{relatorio && <div><h3>Rodada {G.relatorio.rodada} · {G.relatorio.vencedor ? `${nome(G.relatorio.vencedor)} ganhou o selo` : 'Empate'}</h3>{Object.entries(G.relatorio.placar).map(([p,v]) => <p key={p}><strong>{nome(p)}: {v.pontos} rupias</strong> · mercadorias {v.rupias} · bônus {v.bonus} · camelos {v.camelos}</p>)}</div>}</section>}
      {G.fim && <section className="jp-resultado"><h3>Fim de jogo · {nome(G.fim.vencedor)} venceu!</h3></section>}
    </div>
  </Mesa>;
}

