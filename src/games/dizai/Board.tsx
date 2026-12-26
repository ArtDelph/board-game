import { useEffect, useRef, useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { AnimatePresence, motion } from 'motion/react';
import { daVez, jaDita, MAX_TURMA, serve, topo, type DizAiState, type Pilha } from '../../../games/dizai/game';
import { Assentos, Comecar, Enviar, Mesa, nomeDe, useRelogio, useSomAoMudar } from '../festa/Mesa';
import '../festa/novos.css';
import './dizai.css';

const mola = { type: 'spring', bounce: 0.15, duration: 0.45 } as const;

export function DizAiBoard({ G, moves, playerID: eu, matchData }: BoardProps<DizAiState>) {
  const nome = nomeDe(matchData);
  const seg = useRelogio(G, eu, () => moves.tempo());
  const [texto, setTexto] = useState<Record<number, string>>({});
  const [ambas, setAmbas] = useState('');
  const [par, setPar] = useState<number[]>([]);
  const minha = G.fase === 'vez' && G.vez === eu;
  useSomAoMudar(`${G.fase}-${G.vez}`, G.fase === 'fim' ? 'skVitoria' : minha ? 'distribuir' : 'virar');

  const ids = Object.keys(G.penas);
  const mao = eu ? G.maos[eu] ?? [] : [];
  const vez = daVez(G);
  const pendentes = vez.map((s, i) => [s, i] as const).filter(([s]) => !s.feita);
  const outros = ids.filter((p) => p !== G.vez && G.pessoais[p]);
  const [tipo, alvo] = G.recado.split(':');
  const recado =
    tipo === 'aviso' ? `Juiz: olha lá, ${nome(alvo)}! Na próxima, leva a pilha.`
    : tipo === 'fora' ? `Juiz: passou da conta! ${nome(alvo)} levou a pilha.`
    : tipo === 'tempo' ? `O tempo de ${nome(alvo)} acabou.`
    : G.recado;
  const status =
    G.fase === 'espera' ? 'Esperando começar'
    : G.fase === 'fim' ? (G.casual ? 'Partida encerrada' : G.vencedores.includes(eu ?? '') ? 'Você venceu!' : `Venceu: ${G.vencedores.map(nome).join(' e ')}`)
    : minha ? 'Sua vez: uma de cada categoria' : `Vez de ${nome(G.vez)}`;

  // Falou para uma: o cursor vai para a categoria que falta.
  const lista = useRef<HTMLUListElement>(null);
  const falou = useRef(false);
  useEffect(() => { if (falou.current && minha) lista.current?.querySelector('input')?.focus(); falou.current = false; }, [pendentes.length, minha]);

  // Com mais de duas pendentes, dá para escolher o par.
  const escolhido = pendentes.filter(([s]) => par.includes(s.id));
  const dois = escolhido.length === 2 ? escolhido : pendentes.slice(0, 2);
  const dupla = (premio: 'descartar' | 'terceira') => {
    if (dois.length < 2) return;
    moves.dupla(dois[0][1], dois[1][1], ambas.trim(), premio);
    setAmbas('');
  };
  const ambasOk = !!ambas.trim() && dois.length === 2 && dois.every(([s]) => !jaDita(s, ambas) && serve(s, ambas));
  const deQuem = (s: Pilha) => ids.find((p) => G.pessoais[p]?.id === s.id);
  const letra = (s: Pilha) => s.letra && <small className="dz-letra">Começa com <b>{s.letra}</b></small>;
  const ditas = (s: Pilha) => (
    <ul className="dz-ditas">
      {s.ditas.map((d, k) => (
        <li key={k} data-julgada={d.julgada || undefined}>
          <span><b>{d.t}</b> <small>{nome(d.p)}</small></span>
          {!G.casual && G.fase === 'vez' && eu != null && d.p !== eu && !d.julgada && (
            <button type="button" className="dz-juiz" onClick={() => moves.juiz(s.id, k)} aria-label={`Juiz: contestar ${d.t}`} title="Carta de juiz: forçou a barra">⚖</button>
          )}
        </li>
      )).reverse()}
    </ul>
  );

  return (
    <Mesa titulo="Cada Coisa Que Existe" status={status} seg={G.fase === 'vez' ? seg : null} extra={G.fase === 'vez' ? `${G.restam} ${G.restam === 1 ? 'carta' : 'cartas'} no monte` : undefined}>
      <Assentos ids={ids} nome={nome} eu={eu} vez={G.fase === 'vez' ? G.vez : null} pontos={G.fase === 'espera' || G.casual ? undefined : G.penas}
        marca={(p) => (G.fase === 'espera' ? null : `${G.cartasNaMao[p]}${G.avisados.includes(p) ? ' ⚖' : ''}`)} />

      {G.fase === 'espera' && (
        <>
          <Comecar arte="dizai" matchData={matchData} eu={eu} onClick={() => moves.comecar()} texto={[
            G.tres ? `Na sua vez, responda ${G.centro === 1 ? 'à categoria do centro' : `às ${G.centro} do centro`} e à sua categoria.` : 'Na sua vez, diga uma coisa para cada categoria da mesa.',
            G.letra ? 'A resposta começa com a letra sorteada.' : '',
            G.casual ? 'Travou? Troque a categoria ou passe. Sem pontos: é só pela conversa.' : 'Travou? Troque a categoria ou leve a pilha. Menos cartas vence.',
          ].filter(Boolean).join(' ')} />
          {eu != null && (
            <section className="fs-cartao dz-turma">
              <h3>Categorias da turma ({G.turma.length}/{MAX_TURMA})</h3>
              {G.turma.length < MAX_TURMA && <Enviar rotulo="Invente uma categoria" botao="Incluir" max={60} onEnviar={(t) => moves.sugerir(t)} />}
              <ul>{G.turma.map((c) => <li key={c}>{c}</li>)}</ul>
            </section>
          )}
        </>
      )}

      {G.fase !== 'espera' && (
        <>
          {recado && <p className="dz-recado" role="status">{recado}</p>}
          <ul className="dz-mesa ic-pena ic-mao" aria-label="Categorias" ref={lista}>
            <AnimatePresence initial={false} mode="popLayout">
              {vez.map((s, i) => {
                const t = texto[s.id] ?? '';
                const repetida = !!t.trim() && jaDita(s, t);
                const fora = !!t.trim() && !serve(s, t);
                const dono = deQuem(s);
                return (
                  <motion.li key={s.id} layout className="dz-pilha" data-funda={s.cartas.length > 1 || undefined} data-feita={(minha && s.feita) || undefined} data-responder={(minha && !s.feita) || undefined}
                    initial={{ opacity: 0, y: -24, rotate: -4 }} animate={{ opacity: 1, y: 0, rotate: 0 }} exit={{ opacity: 0, scale: 0.8 }} transition={mola}>
                    {dono !== undefined && <small className="dz-dono">{dono === eu ? 'Sua categoria' : `Categoria de ${nome(dono)}`}</small>}
                    <p className="dz-carta">{topo(s)}</p>
                    {letra(s)}
                    {s.cartas.length > 1 && <small className="dz-vale">vale {s.cartas.length} cartas</small>}
                    {minha && !s.feita && (
                      <>
                        <form className="fs-form" onSubmit={(e) => { e.preventDefault(); if (!t.trim() || repetida || fora) return; falou.current = true; moves.falar(i, t.trim()); setTexto({ ...texto, [s.id]: '' }); }}>
                          <input value={t} maxLength={60} aria-label={`Resposta para ${topo(s)}`} placeholder={s.letra ? `Com ${s.letra}…` : 'Diz aí…'} autoComplete="off" enterKeyHint="send" onChange={(e) => setTexto({ ...texto, [s.id]: e.target.value })} />
                          <button type="submit" className="ft-btn" disabled={!t.trim() || repetida || fora}>Falar</button>
                          {(repetida || fora) && <p className="fs-erro" role="alert">{repetida ? 'Já disseram essa.' : `Precisa começar com ${s.letra}.`}</p>}
                        </form>
                        <button type="button" className="dz-pagar" onClick={() => moves.pagar(s.id)}>{G.casual ? 'Não sei: trocar a categoria e passar' : `Não sei: levar ${s.cartas.length === 1 ? 'a carta' : `as ${s.cartas.length} cartas`}`}</button>
                      </>
                    )}
                    {ditas(s)}
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
          {outros.length > 0 && (
            <ul className="dz-mesa dz-outros" aria-label="Categorias de cada um">
              {outros.map((p) => {
                const s = G.pessoais[p];
                return (
                  <li key={p} className="dz-pilha" data-funda={s.cartas.length > 1 || undefined}>
                    <small className="dz-dono">{p === eu ? 'Sua categoria' : `Categoria de ${nome(p)}`}</small>
                    <p className="dz-carta">{topo(s)}</p>
                    {letra(s)}
                    {s.cartas.length > 1 && <small className="dz-vale">vale {s.cartas.length} cartas</small>}
                    {ditas(s)}
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}

      {minha && G.centro > 1 && pendentes.length >= 2 && (
        <details className="fs-cartao dz-dupla">
          <summary>Uma resposta serve para duas?</summary>
          <p>Vale para “{topo(dois[0][0])}” e “{topo(dois[1][0])}”.</p>
          {dois[0][0].letra !== dois[1][0].letra && <p className="dz-vale">Letras diferentes ({dois[0][0].letra} e {dois[1][0].letra}): uma resposta só não serve para essas duas.</p>}
          {(G.tres || G.letra || G.centro > 2) && pendentes.length > 2 && (
            <div>
              {pendentes.map(([s]) => (
                <label key={s.id}><input type="checkbox" checked={dois.some(([x]) => x === s)} onChange={() => setPar([...dois.map(([x]) => x.id).filter((x) => x !== s.id), ...(dois.some(([x]) => x === s) ? [] : [s.id])].slice(-2))} /> {topo(s)}</label>
              ))}
            </div>
          )}
          <input value={ambas} maxLength={60} aria-label="Resposta que serve para as duas" placeholder="Resposta para as duas" onChange={(e) => setAmbas(e.target.value)} />
          <div>
            {!G.casual && <button type="button" className="ft-btn" disabled={!ambasOk || !G.penas[eu!]} onClick={() => dupla('descartar')}>Descartar 1 penalidade</button>}
            <button type="button" className="ft-btn" disabled={!ambasOk || G.mesa.length > G.centro || G.restam < 2} onClick={() => dupla('terceira')}>Comprar e abrir {G.centro + 1}ª categoria</button>
          </div>
        </details>
      )}

      {G.fase === 'vez' && eu != null && mao.length > 0 && (
        <section className="dz-mao" aria-label="Minha mão">
          <h3>{minha && pendentes.length ? 'Toque para trocar uma categoria' : 'Suas cartas'}</h3>
          <ul>
            {mao.map((c, k) => (
              <li key={c}>
                <span>{c}</span>
                {minha && pendentes.map(([s, i]) => (
                  <button key={s.id} type="button" onClick={() => moves.trocar(i, k)}>No lugar de “{topo(s)}”</button>
                ))}
                {minha && outros.length > 0 && (
                  <select value="" aria-label={`Cobrir a categoria de outra pessoa com ${c}`} onChange={(e) => moves.trocar(null, k, e.target.value)}>
                    <option value="" disabled>Cobrir a de alguém…</option>
                    {outros.map((p) => <option key={p} value={p}>{nome(p)}: {topo(G.pessoais[p])}</option>)}
                  </select>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {G.casual && G.fase === 'vez' && eu != null && (
        <button type="button" className="dz-pagar dz-encerrar" onClick={() => { if (window.confirm('Encerrar a partida para todo mundo?')) moves.encerrar(); }}>Encerrar partida</button>
      )}
    </Mesa>
  );
}
