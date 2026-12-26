import { useEffect, useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { motion } from 'motion/react';
import { MIN_DESCARTE, NAIPES, PODERES, podeDescartar, type Carta as CartaTipo, type DraculaState, type Slot } from '../../../games/dracula/game';
import { Carta, DetalheCarta, Naipe } from '../../../assets/dracula';
import { Mesa, nomeDe, useSomAoMudar } from '../festa/Mesa';
import './dracula.css';

function Habitante({ vampiro }: { vampiro: boolean }) {
  return <svg viewBox="0 0 40 40" role="img" aria-label={vampiro ? 'Vampiro' : 'Habitante'}><circle cx="20" cy="20" r="19" fill={vampiro ? '#54263e' : '#d5b07d'}/><path d="M6 37c1-9 6-13 14-13s13 4 14 13" fill={vampiro ? '#271c32' : '#725644'}/><circle cx="20" cy="16" r="9" fill={vampiro ? '#e1d1bd' : '#f4d2ab'}/><path d={vampiro ? 'M11 14Q11 3 20 7q9-4 9 7l-9-5z' : 'M11 14Q10 4 20 6q10 0 9 8l-4-4-8 2z'} fill="#302332"/><circle cx="17" cy="16" r="1"/><circle cx="23" cy="16" r="1"/>{vampiro && <path d="M17 21l2 3 1-3 1 3 2-3" fill="#a41e35"/>}</svg>;
}
export function DraculaBoard({ G, ctx, moves, playerID: eu, matchData }: BoardProps<DraculaState>) {
  const nome = nomeDe(matchData);
  const [detalhe, setDetalhe] = useState<CartaTipo | null>(null);
  const [primeiro, setPrimeiro] = useState<number | null>(null);
  const [relatorio, setRelatorio] = useState(true);
  useEffect(() => { setPrimeiro(null); }, [G.poder, G.turnos]);
  useEffect(() => { if (G.relatorio) setRelatorio(true); }, [G.relatorio?.rodada]);
  useSomAoMudar(G.turnos, G.fim ? 'skVitoria' : 'virar');
  const outro = ctx.playOrder.find(p => p !== eu) ?? ctx.playOrder[1];
  const minha = eu != null && eu === ctx.currentPlayer && !G.fim && !matchData?.some(m => !m.name);
  const meu = eu != null ? G.maos[eu] : undefined;
  const adversario = G.maos[outro];
  const poder = minha ? G.poder : null;
  const escolher = (i: number) => { if (poder === 4 || poder === 7) { if (primeiro === null) setPrimeiro(i); else if (primeiro === i) setPrimeiro(null); else { moves.usarPoder(primeiro, i); setPrimeiro(null); } } else moves.usarPoder(i); };
  const alvo = (lado: 'meu' | 'outro', s: Slot, i: number) => !!(minha && ((G.compra && lado === 'meu' && s.c && podeDescartar(G,s.c)) || (poder === 1 && lado === 'meu' && !s.aberta) || (poder === 3 && lado === 'outro' && !s.aberta) || (poder === 4 && lado === 'meu') || (poder === 6 && lado === 'meu')));
  const cartaSlot = (s: Slot | undefined, lado: 'meu' | 'outro', i: number) => {
    if (!s) return <span className="dv-vazio"/>;
    const disponivel = alvo(lado,s,i);
    return <div className="dv-slot"><button type="button" className="dv-carta-botao" data-alvo={disponivel || undefined} data-selecionado={poder === 4 && lado === 'meu' && primeiro === i || undefined} onClick={() => disponivel ? (G.compra ? moves.colocar(i) : escolher(i)) : s.c && setDetalhe(s.c)} aria-label={disponivel ? `Escolher distrito ${i+1}` : s.c ? `Ampliar carta do distrito ${i+1}` : `Carta escondida no distrito ${i+1}`}><Carta carta={s.c}/></button>{s.aberta && <span className="dv-revelada">revelada</span>}{disponivel && s.c && <button className="dv-ver" type="button" onClick={() => setDetalhe(s.c)}>Ver poder</button>}</div>;
  };
  const status = G.fim ? `${nome(G.fim.vencedor)} venceu!` : !minha ? `Vez de ${nome(ctx.currentPlayer)}` : poder ? `Poder ${poder}: ${PODERES[poder]}` : G.compra ? 'Escolha um distrito ou descarte a compra' : 'Sua vez: compre uma carta ou chame o fim';
  const topo = G.topo ? G.monte[G.monte.length-1] : null;
  const descarte = G.descarte[G.descarte.length-1];
  return <Mesa titulo="Drácula vs Van Helsing" status={status} extra={`Rodada ${G.rodada} de 5 · Vida de Drácula ${G.vida}/12`}>
    <div className="dv-painel"><span>Você é <strong>{eu == null ? 'espectador' : G.drac === eu ? 'Drácula' : 'Van Helsing'}</strong></span><span>Descarte <strong>{G.descarte.length}</strong> / 6 para chamar o fim ou descartar 8</span>{G.chamou && <span>{nome(G.chamou)} chamou o fim: último turno</span>}</div>
    <section className="dv-quadro" aria-label="Quadro de naipes"><strong>Naipes</strong>{G.quadro.map((n,i) => <button type="button" key={n} className="dv-naipe" data-naipe={n} data-trunfo={i===0 || undefined} data-selecionado={poder===7 && primeiro===i || undefined} disabled={poder!==7} onClick={() => escolher(i)}><Naipe n={n}/><span>{NAIPES[n]}<small>{i===0 ? 'Trunfo' : `${i+1}º desempate`}</small></span></button>)}</section>
    <div className="dv-assento" data-assento={outro}><strong>{nome(outro)}</strong> · {outro===G.drac ? 'Drácula' : 'Van Helsing'}</div>
    <section className="dv-vila" aria-label="Vila e distritos">{Array.from({length:5},(_,i) => <motion.div key={i} className="dv-distrito" initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} transition={{delay:i*.04}}><h3>{i+1}</h3>{cartaSlot(adversario?.[i],'outro',i)}<div className="dv-habitantes" aria-label={`Distrito ${i+1}: ${G.vampiros[i]} vampiros`}>{Array.from({length:4},(_,j) => <Habitante key={j} vampiro={j<G.vampiros[i]}/>)}</div>{cartaSlot(meu?.[i],'meu',i)}</motion.div>)}</section>
    {eu != null && <div className="dv-assento" data-assento={eu}><strong>{nome(eu)}</strong> · {eu===G.drac ? 'Drácula' : 'Van Helsing'}</div>}
    <section className="dv-acoes"><div className="dv-pilha"><button type="button" className="dv-carta-botao" disabled={!minha || G.comprou || poder!==null || !G.monte.length} onClick={() => moves.comprar()} aria-label="Comprar do monte"><Carta carta={topo ?? null}/></button><span>Monte · {G.monte.length}</span></div><div className="dv-pilha"><button type="button" className="dv-carta-botao" disabled={!descarte} onClick={() => descarte && setDetalhe(descarte)} aria-label="Ver último descarte">{descarte ? <Carta carta={descarte}/> : <span className="dv-vazio"/>}</button><span>Descarte · {G.descarte.length}</span></div>{G.compra && <div className="dv-pilha"><button type="button" className="dv-carta-botao" onClick={() => setDetalhe(G.compra!)}><Carta carta={G.compra}/></button><span>Sua compra</span></div>}<div className="dv-botoes">{minha && G.compra && <button type="button" disabled={!podeDescartar(G,G.compra)} onClick={() => moves.colocar(-1)}>Descartar compra</button>}{minha && !G.compra && poder===null && <button type="button" disabled={G.descarte.length<MIN_DESCARTE || G.chamou!==null} onClick={() => moves.chamarFim()}>Chamar fim da rodada</button>}{G.relatorio && <button type="button" onClick={() => setRelatorio(!relatorio)}>{relatorio ? 'Fechar resultado' : 'Ver resultado da rodada'}</button>}</div></section>
    {G.ultima && <p className="dv-nota">Último descarte: {nome(G.ultima.quem)} descartou uma carta de valor {G.ultima.valor}.</p>}
    {G.fim && <section className="dv-resultado"><h3>Fim de jogo · {nome(G.fim.vencedor)} venceu</h3><p>{G.fim.motivo === 'distrito' ? 'Um distrito foi tomado por vampiros.' : G.fim.motivo === 'vida' ? 'A vida de Drácula chegou a zero.' : 'Drácula resistiu às cinco rodadas.'}</p></section>}
    {G.relatorio && relatorio && <section className="dv-resultado"><h3>Resultado da rodada {G.relatorio.rodada}</h3><div className="dv-duelos">{G.relatorio.duelos.map((d,i) => <div key={i}><strong>Distrito {i+1}</strong><div><button type="button" onClick={() => setDetalhe(d.drac)}><Carta carta={d.drac}/></button><button type="button" onClick={() => setDetalhe(d.helsing)}><Carta carta={d.helsing}/></button></div><small>Venceu {d.venceu === 'dracula' ? 'Drácula' : 'Van Helsing'}</small></div>)}</div><button type="button" onClick={() => setRelatorio(false)}>Fechar</button></section>}
    {detalhe && <DetalheCarta carta={detalhe} fechar={() => setDetalhe(null)}/>}
  </Mesa>;
}
