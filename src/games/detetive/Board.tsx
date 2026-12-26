import { useEffect, useRef, useState } from 'react';
import { MotionConfig, motion } from 'motion/react';
import type { BoardProps } from 'boardgame.io/react';
import { destinos as calcular, lugarDe, podeSugerir, respostas, type DetetiveState } from '../../../games/detetive/game';
import { CARTAS, COMODOS, PASSAGEM, SUSPEITOS, frase, noComodo, salaDe } from '../../../games/detetive/regras';
import { Carta, Dado, Desenho, Peao } from '../../../assets/detetive';
import { Bloco } from './Bloco';
import { Tabuleiro } from './Tabuleiro';
import { ComLupa, Ver, Zoom, type Galeria } from './Zoom';
import { useSomDetetive } from './useSomDetetive';
import './detetive.css';

const serie = (ini: number, n: number) => Array.from({ length: n }, (_, i) => ini + i);

/** Escolha de uma carta entre as do mesmo tipo. */
function Escolha({ titulo, cartas, valor, onEscolher, onVer }: { titulo: string; cartas: number[]; valor: number | null; onEscolher: (c: number) => void; onVer: (c: number) => void }) {
  return (
    <fieldset className="det-escolha">
      <legend>{titulo}</legend>
      {cartas.map((c) => (
        <ComLupa key={c} carta={c} onVer={() => onVer(c)}><button type="button" aria-pressed={valor === c} onClick={() => onEscolher(c)}><Desenho carta={c} /><span>{CARTAS[c]}</span></button></ComLupa>
      ))}
    </fieldset>
  );
}

export function DetetiveBoard({ G, ctx, moves, playerID, matchID, matchData }: BoardProps<DetetiveState>) {
  const eu = playerID ?? undefined;
  const nome = (id: string) => matchData?.find((m) => String(m.id) === id)?.name ?? `Jogador ${Number(id) + 1}`;
  const texto = (t: string) => t.replace(/\{(\d+)\}/g, (_, id) => (id === eu ? 'Você' : nome(id))).replace(/\[(\d+)\]/g, (_, c) => CARTAS[Number(c)]);
  useSomDetetive(G, eu);
  const [galeria, setGaleria] = useState<Galeria>(null);
  const ver = (cartas: number[], x: number) => setGaleria({ cartas, i: cartas.indexOf(x) });
  const verUma = (x: number) => ver([x], x);

  const [modo, setModo] = useState<'palpite' | 'acusar' | null>(null);
  const [s, setS] = useState<number | null>(null);
  const [a, setA] = useState<number | null>(null);
  const [c, setC] = useState<number | null>(null);
  const abrir = (m: typeof modo) => { setModo(m); setS(null); setA(null); setC(null); };
  useEffect(() => { abrir(null); }, [G.vez, G.etapa]);

  const fim = !!ctx.gameover;
  const minha = !!eu && G.vez === eu && G.etapa !== 'responder' && !fim;
  const respondo = !!eu && G.etapa === 'responder' && ctx.currentPlayer === eu && !fim;
  const palpite = G.palpites[G.palpites.length - 1];
  const sala = eu ? salaDe(lugarDe(G, eu)) : null;
  const passagem = sala === null ? undefined : PASSAGEM[sala];
  const pode = minha && podeSugerir(G);
  const formPalpite = pode && (modo === 'palpite' || (G.etapa === 'sugerir' && modo !== 'acusar'));
  const destinos = minha && G.etapa === 'andar' ? calcular(G) : [];
  // A carta que acabaram de mostrar a você fica à vista até a vez terminar.
  const vista = minha && G.etapa === 'final' && palpite?.quem === eu ? G.visto[eu!].find((v) => v.n === palpite.n) : undefined;

  // No celular o painel fica abaixo da dobra: leva a tela até onde a pessoa precisa agir.
  const painel = useRef<HTMLElement>(null);
  const centro = useRef<HTMLElement>(null);
  const foco = respondo || formPalpite || vista || (minha && modo) ? 'painel' : destinos.length ? 'centro' : null;
  useEffect(() => {
    if (foco) (foco === 'painel' ? painel : centro).current?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  }, [foco, modo, G.etapa]);

  const status = fim ? `${G.vencedor === eu ? 'Você venceu' : `${nome(G.vencedor!)} venceu`}!`
    : respondo ? `Mostre uma carta para ${nome(G.vez)}`
    : G.etapa === 'responder' ? `${nome(ctx.currentPlayer)} está escolhendo uma carta para mostrar…`
    : !minha ? `${nome(G.vez)} está investigando…`
    : modo === 'acusar' ? 'Acusação: se errar, você sai da investigação'
    : G.etapa === 'mover' ? (pode ? `Trouxeram você: palpite ${noComodo(sala!)} ou role os dados` : 'Sua vez: role os dados')
    : G.etapa === 'andar' ? (destinos.length ? `Tirou ${G.dado}: toque numa casa ou num cômodo` : `Tirou ${G.dado}, mas o caminho está bloqueado`)
    : G.etapa === 'sugerir' ? `Você está ${noComodo(sala!)}: dê um palpite`
    : 'Acuse alguém ou encerre a vez';

  const base = eu ? ctx.playOrder.indexOf(eu) : 0;
  const ordem = [...ctx.playOrder.slice(base), ...ctx.playOrder.slice(0, base)];
  const assento = (p: string) => (
    <article key={p} data-assento={p} className="det-assento" data-vez={(!fim && ctx.currentPlayer === p) || undefined} data-fora={G.fora[p] || undefined}>
      <span className="det-ava"><Peao suspeito={G.peao[p]} /></span>
      <strong>{p === eu ? 'Você' : nome(p)}</strong>
      <small className="det-quem">{SUSPEITOS[G.peao[p]]}</small>
      <small>{G.mao[p].length} cartas{G.fora[p] ? ' · fora do caso' : ''}</small>
    </article>
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className="det-mesa">
        <header className="det-topo">
          <h2>Detetive</h2>
          <p className="det-status" role="status" aria-live="polite" data-minha={minha || respondo || undefined}>{status}</p>
        </header>

        <section className="det-adv" data-n={ordem.length - (eu ? 1 : 0)} aria-label="Adversários">{ordem.filter((p) => p !== eu).map(assento)}</section>

        <section className="det-centro" ref={centro} aria-label="Tabuleiro">
          <Tabuleiro G={G} destinos={destinos} eu={eu} onIr={(l) => moves.andar(l)} nomeDoPeao={(x) => { const p = ctx.playOrder.find((q) => G.peao[q] === x); return p === undefined ? null : p === eu ? 'você' : nome(p); }} />
        </section>

        <section className="det-painel" ref={painel} aria-label="Investigação">
          {G.dado > 0 && G.etapa === 'andar' && <motion.div key={G.rolagens} className="det-rolagem" initial={{ rotate: -200, scale: 0.4 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 16 }}>{G.dados.map((n, i) => <Dado key={i} n={n} />)}</motion.div>}

          {palpite && !formPalpite && modo !== 'acusar' && (
            <div className="det-palpite">
              <small>Palpite {palpite.n}, de {palpite.quem === eu ? 'você' : nome(palpite.quem)}</small>
              <div className="det-fila">{palpite.trio.map((x) => <Ver key={x} carta={x} onVer={() => ver(palpite.trio, x)} />)}</div>
              <p>
                {palpite.semCarta.length > 0 && <>Sem nenhuma das três: {palpite.semCarta.map((p) => (p === eu ? 'você' : nome(p))).join(', ')}. </>}
                {palpite.mostrou && <>Mostrou uma carta: <b>{palpite.mostrou === eu ? 'você' : nome(palpite.mostrou)}</b>.</>}
                {palpite.mostrou === null && <b>Ninguém respondeu.</b>}
              </p>
            </div>
          )}

          {vista && (
            <motion.div className="det-vista" initial={{ rotateY: 90, opacity: 0 }} animate={{ rotateY: 0, opacity: 1 }} transition={{ duration: 0.35 }}>
              <Ver carta={vista.carta} onVer={() => verUma(vista.carta)} /><p><b>{nome(vista.de)}</b> mostrou esta carta só para você.</p>
            </motion.div>
          )}

          {respondo && (
            <div className="det-form">
              <p>Toque na carta que quer mostrar. Só {nome(G.vez)} vai ver.</p>
              <div className="det-fila">{respostas(G.mao[eu!], palpite.trio).map((x) => <ComLupa key={x} carta={x} onVer={() => verUma(x)}><button type="button" className="det-carta-btn" aria-label={`Mostrar ${CARTAS[x]}`} onClick={() => moves.mostrar(x)}><Carta carta={x} /></button></ComLupa>)}</div>
            </div>
          )}

          {formPalpite && (
            <div className="det-form">
              <Escolha titulo="Quem?" cartas={serie(0, 6)} valor={s} onEscolher={setS} onVer={verUma} />
              <Escolha titulo="Com qual objeto?" cartas={serie(6, 6)} valor={a} onEscolher={setA} onVer={verUma} />
              <button type="button" className="det-btn" disabled={s === null || a === null} onClick={() => moves.sugerir(s, a)}>Dar palpite {noComodo(sala!)}</button>
            </div>
          )}

          {minha && modo === 'acusar' && (
            <div className="det-form" data-acusar>
              <Escolha titulo="Quem?" cartas={serie(0, 6)} valor={s} onEscolher={setS} onVer={verUma} />
              <Escolha titulo="Com qual objeto?" cartas={serie(6, 6)} valor={a} onEscolher={setA} onVer={verUma} />
              <Escolha titulo="Onde?" cartas={serie(12, 9)} valor={c} onEscolher={setC} onVer={verUma} />
              {s !== null && a !== null && c !== null && <p><b>{frase([s, a, c])}.</b> Só há uma chance.</p>}
              <div className="det-acoes">
                <button type="button" className="det-btn det-btn--verm" disabled={s === null || a === null || c === null} onClick={() => moves.acusar(s, a, c)}>Confirmar acusação</button>
                <button type="button" className="det-btn det-btn--sec" onClick={() => abrir(null)}>Voltar</button>
              </div>
            </div>
          )}

          {minha && modo !== 'acusar' && (
            <div className="det-acoes">
              {G.etapa === 'mover' && <button type="button" className="det-btn" title="Role e ande até a soma dos dados" onClick={() => moves.rolar()}>Rolar os dados</button>}
              {G.etapa === 'mover' && passagem !== undefined && <button type="button" className="det-btn det-btn--sec" title="Vai direto, sem rolar" onClick={() => moves.passagem()}>Passagem para {COMODOS[passagem]}</button>}
              {G.etapa === 'mover' && pode && modo !== 'palpite' && <button type="button" className="det-btn det-btn--sec" title="Seu peão foi trazido: palpite sem andar" onClick={() => abrir('palpite')}>Palpitar aqui</button>}
              <button type="button" className="det-btn det-btn--sec" title="Diga quem foi, com o quê e onde. Se errar, você sai" onClick={() => abrir('acusar')}>Acusar</button>
              <button type="button" className={`det-btn${G.etapa === 'final' ? '' : ' det-btn--sec'}`} title="Passa a vez" onClick={() => moves.encerrar()}>Encerrar a vez</button>
            </div>
          )}

          {eu && G.fora[eu] && !fim && G.caso && <p className="det-dica">Você errou a acusação e viu o envelope: {frase(G.caso)}. Continue mostrando cartas quando pedirem.</p>}

          <ul className="det-log" aria-label="Histórico">{G.log.slice(-4).map((l) => <li key={l.n}>{texto(l.t)}</li>)}</ul>
        </section>

        {eu && (
          <section className="det-eu" aria-label="Você">
            {assento(eu)}
            <div className="det-fila det-mao" aria-label="Suas cartas">{G.mao[eu].map((x) => <Ver key={x} carta={x} onVer={() => ver(G.mao[eu], x)} />)}</div>
            <Bloco G={G} eu={eu} ordem={ordem} nome={nome} sala={matchID} />
          </section>
        )}

        {fim && G.caso && (
          <div className="det-final" role="alertdialog" aria-label="Fim de jogo">
            <div className="det-final__cartao">
              <h2>{status}</h2>
              <p>O envelope dizia: {frase(G.caso)}.</p>
              <div className="det-fila">{G.caso.map((x) => <Ver key={x} carta={x} onVer={() => ver(G.caso!, x)} />)}</div>
              <a className="det-btn" href={location.pathname}>Voltar ao início</a>
            </div>
          </div>
        )}
        <Zoom galeria={galeria} mudar={setGaleria} />
      </div>
    </MotionConfig>
  );
}
