import { useEffect, useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { AnimatePresence, motion } from 'motion/react';
import { falta, podeJogar, simbolosDe, type Carta, type MasmorraState } from '../../../games/masmorra/game';
import { ACOES, CHEFES, CORES, EVENTOS, HABILIDADES, HEROIS, MINIS, PORTAS, ehRecurso, heroi } from '../../../games/masmorra/dados';
import { Comecar, Mesa, nomeDe, useRelogio, useSomAoMudar } from '../festa/Mesa';
import { Icone, Imagem } from './arte';
import './masmorra.css';

type Moves = BoardProps<MasmorraState>['moves'];
const TIPO = { monstro: 'Monstro', obstaculo: 'Obstáculo', pessoa: 'Pessoa' };
const relogio = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

function Face({ c }: { c: Carta }) {
  if (ehRecurso(c.k)) return <span className="mm-simbolos">{[...c.k].map((s, i) => <Icone key={i} s={s} />)}</span>;
  return (
    <>
      <Imagem nome={`acao-${c.k}`} />
      <strong>{ACOES[c.k].nome}</strong>
      <small>{ACOES[c.k].texto}</small>
    </>
  );
}

/** Carta virada da masmorra (ou o chefe) e o que falta para derrubá-la. */
function Centro({ G, nome }: { G: MasmorraState; nome: (p: string) => string }) {
  const a = G.atual!;
  const info =
    a.tipo === 'porta' ? { titulo: PORTAS[a.id].nome, sub: TIPO[PORTAS[a.id].tipo], img: `porta-${a.id}` }
    : a.tipo === 'mini' ? { titulo: MINIS[a.id].nome, sub: 'Mini-chefe', img: `mini-${a.id}` }
    : a.tipo === 'evento' ? { titulo: EVENTOS[a.id].nome, sub: 'Evento', img: `evento-${a.id}` }
    : { titulo: CHEFES[G.chefe].nome, sub: `Chefe ${G.chefe + 1} de ${CHEFES.length}`, img: `chefe-${G.chefe + 1}` };
  const todos = simbolosDe(a, G.chefe).split('');
  const resta = falta(todos.join(''), G.mesa);
  // Marca quais já foram cobertos, para o olho achar o que falta.
  const sobra = [...resta];
  const marcados = todos.map((s) => { const i = sobra.indexOf(s); if (i < 0) return { s, ok: true }; sobra.splice(i, 1); return { s, ok: false }; });
  return (
    <div className="mm-centro">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div key={G.n} className={`mm-porta mm-porta--${a.tipo}`} initial={{ rotateY: 90, opacity: 0 }} animate={{ rotateY: 0, opacity: 1 }} exit={{ x: 80, opacity: 0, transition: { duration: 0.15 } }}>
          <small>{info.sub}</small>
          <Imagem nome={info.img} />
          <h3>{info.titulo}</h3>
          {a.tipo === 'evento'
            ? <><p>{EVENTOS[a.id].texto}</p><span key={G.n} className="mm-pavio" aria-label="Acontece em 5 segundos" /></>
            : <p className="mm-pede">{marcados.map((m, i) => <span key={i} data-ok={m.ok || undefined}><Icone s={m.s} /></span>)}</p>}
        </motion.div>
      </AnimatePresence>
      <ul className="mm-jogadas" aria-label="Cartas jogadas nesta carta">
        {G.mesa.map(({ p, c }) => (
          <motion.li key={c.id} initial={{ scale: 0.5, y: 30, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }}>
            <span className="mm-simbolos">{ehRecurso(c.k) ? [...c.k].map((s, i) => <Icone key={i} s={s} />) : <strong>{ACOES[c.k].nome}</strong>}</span>
            <small>{nome(p)}</small>
          </motion.li>
        ))}
      </ul>
    </div>
  );
}

function Eu({ G, eu, moves, nome, ids }: { G: MasmorraState; eu: string; moves: Moves; nome: (p: string) => string; ids: string[] }) {
  const j = G.jogadores[eu];
  const h = heroi(j.heroi)!;
  const [hab, setHab] = useState<number[] | null>(null);
  const [alvo, setAlvo] = useState<{ carta: number | null; quantos: number; outro: boolean; escolhidos: string[] } | null>(null);
  // Carta virou ou a mão mudou por baixo: desfaz a escolha.
  useEffect(() => { setHab(null); setAlvo(null); }, [G.n]);
  const tem = (id: number) => j.mao.some((c) => c.id === id);

  const derrota = h.hab === 'monstro' || h.hab === 'obstaculo' || h.hab === 'pessoa';
  const habVale = j.mao.length >= 3 && !(G.parado !== null && G.usou.includes(eu)) && (!derrota || (G.atual?.tipo === 'porta' && PORTAS[G.atual.id].tipo === h.hab));

  function tocar(c: Carta) {
    if (hab) { setHab(hab.includes(c.id) ? hab.filter((i) => i !== c.id) : [...hab.filter(tem), c.id].slice(-3)); return; }
    if (!podeJogar(G, c.k)) return;
    const a = ACOES[c.k]?.alvo;
    if (a) setAlvo({ carta: c.id, quantos: a === 'dois' ? 2 : 1, outro: a === 'outro', escolhidos: [] });
    else { setAlvo(null); moves.jogar(c.id, G.n); }
  }
  function apontar(p: string) {
    if (!alvo) return;
    const e = alvo.escolhidos.includes(p) ? alvo.escolhidos.filter((x) => x !== p) : [...alvo.escolhidos, p];
    if (e.length < alvo.quantos) return setAlvo({ ...alvo, escolhidos: e });
    if (alvo.carta === null) { moves.habilidade(hab!, G.n, e[0]); setHab(null); } else moves.jogar(alvo.carta, G.n, e);
    setAlvo(null);
  }
  function usar() {
    if (!hab || hab.filter(tem).length !== 3) return;
    if (h.hab === 'dar4' || h.hab === 'recuperar3') return setAlvo({ carta: null, quantos: 1, outro: h.hab === 'dar4', escolhidos: [] });
    moves.habilidade(hab, G.n);
    setHab(null);
  }

  return (
    <section className="mm-eu" data-assento={eu} aria-label="Sua mão">
      {alvo && (
        <div className="fs-btns" role="group" aria-label="Escolha o jogador">
          <b>{alvo.quantos === 2 ? 'Escolha 2:' : 'Para quem?'}</b>
          {ids.filter((p) => !alvo.outro || p !== eu).map((p) => <button key={p} type="button" className="ft-btn ft-btn--sec" aria-pressed={alvo.escolhidos.includes(p)} onClick={() => apontar(p)}>{p === eu ? 'Eu' : nome(p)}</button>)}
          <button type="button" className="ft-btn ft-btn--sec" onClick={() => setAlvo(null)}>Cancelar escolha</button>
        </div>
      )}
      <ul className="mm-mao">
        <AnimatePresence initial={false}>
          {j.mao.map((c) => (
            <motion.li key={c.id} layout initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -50, opacity: 0 }}>
              <button type="button" className={`mm-carta${ehRecurso(c.k) ? '' : ' mm-carta--acao'}`} data-marcada={hab?.includes(c.id) || alvo?.carta === c.id || undefined} disabled={!hab && !podeJogar(G, c.k)} onClick={() => tocar(c)}><Face c={c} /></button>
            </motion.li>
          ))}
        </AnimatePresence>
        {!j.mao.length && <li className="fs-mudo">Mão vazia. Peça ajuda!</li>}
      </ul>
      <div className="mm-heroi">
        <Imagem nome={`heroi-${h.id}`} />
        <p><strong>{h.nome}</strong> {HABILIDADES[h.hab]}<small>monte {j.nMonte} · descarte {j.nDescarte}</small></p>
        {hab
          ? <span className="fs-btns"><button type="button" className="ft-btn ft-btn--verm" disabled={hab.filter(tem).length !== 3} onClick={usar}>Descartar {hab.filter(tem).length}/3 e usar</button><button type="button" className="ft-btn ft-btn--sec" onClick={() => { setHab(null); setAlvo(null); }}>Voltar</button></span>
          : <button type="button" className="ft-btn" disabled={!habVale} title="Descarte 3 cartas" onClick={() => { setAlvo(null); setHab([]); }}>Habilidade</button>}
      </div>
    </section>
  );
}

/** Entre masmorras: cada um escolhe o herói. */
function Escolha({ G, eu, moves, nome, matchData, ids }: { G: MasmorraState; eu: string | null; moves: Moves; nome: (p: string) => string; matchData: BoardProps['matchData']; ids: string[] }) {
  const c = CHEFES[G.chefe];
  const donoCor = (cor: string) => ids.find((p) => heroi(G.jogadores[p].heroi)?.cor === cor || G.jogadores[p].segundo === cor);
  const semHeroi = ids.filter((p) => !G.jogadores[p].heroi);
  return (
    <>
      <p className="mm-alvo"><strong>Masmorra {G.chefe + 1}: {c.nome}</strong><span className="mm-simbolos">{[...c.simbolos].map((s, i) => <Icone key={i} s={s} />)}</span><small>{c.portas} portas + {ids.length * 2} desafios</small></p>
      {eu && (
        <ul className="mm-herois">
          {HEROIS.map((h) => {
            const dono = donoCor(h.cor);
            const meu = G.jogadores[eu].heroi === h.id;
            return (
              <li key={h.id}>
                <button type="button" className={`mm-escolha mm-cor--${h.cor}`} aria-pressed={meu} disabled={!!dono && dono !== eu} onClick={() => moves.escolher(h.id)}>
                  <Imagem nome={`heroi-${h.id}`} />
                  <strong>{h.nome}</strong>
                  <small>{HABILIDADES[h.hab]}</small>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {eu && ids.length === 2 && G.jogadores[eu].heroi && (
        <div className="fs-btns" role="group" aria-label="Segundo baralho">
          <b>Segundo baralho:</b>
          {CORES.filter((cor) => !donoCor(cor) || G.jogadores[eu].segundo === cor).map((cor) => <button key={cor} type="button" className="ft-btn ft-btn--sec" aria-pressed={G.jogadores[eu].segundo === cor} onClick={() => moves.segundo(cor)}>{cor}</button>)}
          <small>(sem escolher, sai um ao acaso)</small>
        </div>
      )}
      <Comecar arte="masmorra" matchData={matchData} eu={eu} onClick={() => moves.comecar()} impede={semHeroi.length ? `Falta escolher herói: ${semHeroi.map(nome).join(', ')}` : null} texto="O relógio de 5 minutos dispara quando a primeira carta vira. Não há turnos!" />
    </>
  );
}

export function MasmorraBoard({ G, moves, playerID: eu, matchData }: BoardProps<MasmorraState>) {
  const nome = nomeDe(matchData);
  const seg = useRelogio(G, eu, () => moves.tempo());
  const ids = Object.keys(G.jogadores);
  // Cada assento avisa o fim do prazo do evento num instante diferente.
  useEffect(() => {
    if (!eu || G.fase !== 'jogo' || G.atual?.tipo !== 'evento') return;
    const prazo = Math.max(0, (G.eventoAte ?? 0) - (G.agora ?? Date.now())) + 150 + Number(eu) * 150;
    let repetir: ReturnType<typeof setInterval>;
    const id = setTimeout(() => { moves.resolver(G.n); repetir = setInterval(() => moves.resolver(G.n), 1500); }, prazo);
    return () => { clearTimeout(id); clearInterval(repetir); };
  }, [G.n, G.fase, eu]); // eslint-disable-line react-hooks/exhaustive-deps
  useSomAoMudar(G.n, 'virar');
  useSomAoMudar(G.fase, G.fase === 'vitoria' || G.fase === 'fim' ? 'skVitoria' : G.fase === 'derrota' ? 'contestar' : 'distribuir');
  const texto = (t: string) => t.replace(/\{(\d+)\}/g, (_, p) => nome(p));

  const status =
    G.fase === 'espera' ? 'Escolham os heróis'
    : G.fase === 'jogo' ? (G.parado !== null ? `Relógio parado em ${relogio(Math.ceil(G.parado / 1000))}. Joguem uma carta para voltar` : G.atual?.tipo === 'chefe' ? 'Chefe! Só o que falta' : 'Todos jogam ao mesmo tempo')
    : G.motivo;

  return (
    <Mesa titulo="5-Minute Dungeon" status={status} seg={G.fase === 'jogo' ? seg : null} extra={G.fase === 'jogo' ? `Masmorra ${G.chefe + 1} · restam ${G.restam + (G.atual?.tipo === 'chefe' ? 0 : 1)} de ${G.total} cartas e o chefe` : undefined}>
      <ul className="fs-assentos" aria-label="Jogadores">
        {ids.map((p) => (
          <li key={p} data-assento={p} data-eu={p === eu || undefined}>
            <Imagem nome={`heroi-${G.jogadores[p].heroi}`} className="mm-mini" /><strong>{nome(p)}</strong>
            {G.fase === 'espera' ? <em>{heroi(G.jogadores[p].heroi)?.nome ?? 'escolhendo'}</em> : <em>{G.jogadores[p].nMao} na mão · {G.jogadores[p].nMonte} no monte</em>}
          </li>
        ))}
      </ul>

      {G.fase === 'espera' && <Escolha G={G} eu={eu} moves={moves} nome={nome} matchData={matchData} ids={ids} />}
      {G.fase === 'jogo' && G.atual && <Centro G={G} nome={nome} />}
      {G.fase === 'jogo' && eu && <Eu G={G} eu={eu} moves={moves} nome={nome} ids={ids} />}
      {(G.fase === 'vitoria' || G.fase === 'derrota' || G.fase === 'fim') && (
        <div className="fs-cartao">
          <h3>{G.motivo}</h3>
          {G.fase !== 'fim' && eu && <button type="button" className="ft-btn" onClick={() => moves.seguir()}>{G.fase === 'vitoria' ? 'Próxima masmorra' : 'Tentar de novo'}</button>}
        </div>
      )}

      {G.log.length > 0 && <ul className="mm-log" aria-label="Histórico">{G.log.slice(-4).map((t, i) => <li key={`${G.log.length}-${i}`}>{texto(t)}</li>)}</ul>}
    </Mesa>
  );
}
