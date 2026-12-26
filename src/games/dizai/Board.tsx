import { useEffect, useRef, useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { AnimatePresence, motion } from 'motion/react';
import { jaDita, MAX_TURMA, topo, type DizAiState } from '../../../games/dizai/game';
import { Assentos, Comecar, Enviar, Mesa, nomeDe, useRelogio, useSomAoMudar } from '../festa/Mesa';
import '../festa/novos.css';
import './dizai.css';

const mola = { type: 'spring', bounce: 0.15, duration: 0.45 } as const;

export function DizAiBoard({ G, moves, playerID: eu, matchData }: BoardProps<DizAiState>) {
  const nome = nomeDe(matchData);
  const seg = useRelogio(G, eu, () => moves.tempo());
  const [texto, setTexto] = useState<Record<number, string>>({});
  const [ambas, setAmbas] = useState('');
  const minha = G.fase === 'vez' && G.vez === eu;
  useSomAoMudar(`${G.fase}-${G.vez}`, G.fase === 'fim' ? 'skVitoria' : minha ? 'distribuir' : 'virar');

  const ids = Object.keys(G.penas);
  const mao = eu ? G.maos[eu] ?? [] : [];
  const pendentes = G.mesa.map((s, i) => [s, i] as const).filter(([s]) => !s.feita);
  const [tipo, alvo] = G.recado.split(':');
  const recado =
    tipo === 'aviso' ? `Juiz: olha lá, ${nome(alvo)}! Na próxima, leva a pilha.`
    : tipo === 'fora' ? `Juiz: passou da conta! ${nome(alvo)} levou a pilha.`
    : tipo === 'tempo' ? `O tempo de ${nome(alvo)} acabou.`
    : G.recado;
  const status =
    G.fase === 'espera' ? 'Esperando começar'
    : G.fase === 'fim' ? (G.vencedores.includes(eu ?? '') ? 'Você venceu!' : `Venceu: ${G.vencedores.map(nome).join(' e ')}`)
    : minha ? 'Sua vez: uma de cada categoria' : `Vez de ${nome(G.vez)}`;

  // Falou para uma: o cursor vai para a categoria que falta.
  const lista = useRef<HTMLUListElement>(null);
  const falou = useRef(false);
  useEffect(() => { if (falou.current && minha) lista.current?.querySelector('input')?.focus(); falou.current = false; }, [pendentes.length, minha]);

  const dupla = (premio: 'descartar' | 'terceira') => {
    if (pendentes.length < 2) return;
    moves.dupla(pendentes[0][1], pendentes[1][1], ambas.trim(), premio);
    setAmbas('');
  };
  const ambasOk = !!ambas.trim() && pendentes.length >= 2 && !jaDita(pendentes[0][0], ambas) && !jaDita(pendentes[1][0], ambas);

  return (
    <Mesa titulo="Cada Coisa Que Existe" status={status} seg={G.fase === 'vez' ? seg : null} extra={G.fase === 'vez' ? `${G.restam} ${G.restam === 1 ? 'carta' : 'cartas'} no monte` : undefined}>
      <Assentos ids={ids} nome={nome} eu={eu} vez={G.fase === 'vez' ? G.vez : null} pontos={G.fase === 'espera' ? undefined : G.penas}
        marca={(p) => (G.fase === 'espera' ? null : `${G.cartasNaMao[p]}${G.avisados.includes(p) ? ' ⚖' : ''}`)} />

      {G.fase === 'espera' && (
        <>
          <Comecar arte="dizai" matchData={matchData} eu={eu} onClick={() => moves.comecar()} texto="Na sua vez, diga uma coisa para cada categoria da mesa. Travou? Troque a categoria ou leve a pilha. Menos cartas vence." />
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
              {G.mesa.map((s, i) => {
                const t = texto[s.id] ?? '';
                const repetida = !!t.trim() && jaDita(s, t);
                return (
                  <motion.li key={s.id} layout className="dz-pilha" data-funda={s.cartas.length > 1 || undefined} data-feita={(minha && s.feita) || undefined} data-responder={(minha && !s.feita) || undefined}
                    initial={{ opacity: 0, y: -24, rotate: -4 }} animate={{ opacity: 1, y: 0, rotate: 0 }} exit={{ opacity: 0, scale: 0.8 }} transition={mola}>
                    <p className="dz-carta">{topo(s)}</p>
                    {s.cartas.length > 1 && <small className="dz-vale">vale {s.cartas.length} cartas</small>}
                    {minha && !s.feita && (
                      <>
                        <form className="fs-form" onSubmit={(e) => { e.preventDefault(); if (!t.trim() || repetida) return; falou.current = true; moves.falar(i, t.trim()); setTexto({ ...texto, [s.id]: '' }); }}>
                          <input value={t} maxLength={60} aria-label={`Resposta para ${topo(s)}`} placeholder="Diz aí…" autoComplete="off" enterKeyHint="send" onChange={(e) => setTexto({ ...texto, [s.id]: e.target.value })} />
                          <button type="submit" className="ft-btn" disabled={!t.trim() || repetida}>Falar</button>
                          {repetida && <p className="fs-erro" role="alert">Já disseram essa.</p>}
                        </form>
                        <button type="button" className="dz-pagar" onClick={() => moves.pagar(s.id)}>Não sei: levar {s.cartas.length === 1 ? 'a carta' : `as ${s.cartas.length} cartas`}</button>
                      </>
                    )}
                    <ul className="dz-ditas">
                      {s.ditas.map((d, k) => (
                        <li key={k} data-julgada={d.julgada || undefined}>
                          <span><b>{d.t}</b> <small>{nome(d.p)}</small></span>
                          {G.fase === 'vez' && eu != null && d.p !== eu && !d.julgada && (
                            <button type="button" className="dz-juiz" onClick={() => moves.juiz(s.id, k)} aria-label={`Juiz: contestar ${d.t}`} title="Carta de juiz: forçou a barra">⚖</button>
                          )}
                        </li>
                      )).reverse()}
                    </ul>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        </>
      )}

      {minha && pendentes.length >= 2 && (
        <details className="fs-cartao dz-dupla">
          <summary>Uma resposta serve para duas?</summary>
          <p>Vale para “{topo(pendentes[0][0])}” e “{topo(pendentes[1][0])}”.</p>
          <input value={ambas} maxLength={60} aria-label="Resposta que serve para as duas" placeholder="Resposta para as duas" onChange={(e) => setAmbas(e.target.value)} />
          <div>
            <button type="button" className="ft-btn" disabled={!ambasOk || !G.penas[eu!]} onClick={() => dupla('descartar')}>Descartar 1 penalidade</button>
            <button type="button" className="ft-btn" disabled={!ambasOk || G.mesa.length > 2 || G.restam < 2} onClick={() => dupla('terceira')}>Comprar e abrir 3ª categoria</button>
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
              </li>
            ))}
          </ul>
        </section>
      )}
    </Mesa>
  );
}
