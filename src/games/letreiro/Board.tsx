import { useEffect, useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import type { Colocada, LetreiroState } from '../../../games/letreiro/game';
import { analisar, BONUS, CENTRO, CORINGA, LADO, NA_MAO, VALOR, type Nova } from '../../../games/letreiro/regras';
import { Assentos, Mesa, nomeDe, Placar, useSomAoMudar } from '../festa/Mesa';
import './letreiro.css';

const ROTULO = { P3: '3P', P2: '2P', L3: '3L', L2: '2L' };
const LETRAS = [...'abcdefghijlmnopqrstuvxz'];

export function Peca({ l, coringa }: { l: string; coringa?: boolean }) {
  const star = l === CORINGA;
  return <span className="lt-peca" data-coringa={coringa || star || undefined}>{star ? '★' : l.toUpperCase()}<small>{coringa || star ? 0 : VALOR[l]}</small></span>;
}

export function LetreiroBoard({ G, ctx, moves, playerID: eu, matchData }: BoardProps<LetreiroState>) {
  const nome = nomeDe(matchData);
  const fim = !!ctx.gameover;
  const minha = !fim && eu === ctx.currentPlayer;
  const mao = eu != null ? G.maos[eu] ?? [] : [];
  const [postas, setPostas] = useState<Colocada[]>([]);
  const [sel, setSel] = useState<number | null>(null);
  const [troca, setTroca] = useState<number[] | null>(null);
  const [ordem, setOrdem] = useState<number[]>([]);
  const [passando, setPassando] = useState(false);
  /** Peças da última tentativa: o motivo da recusa só vale para elas. */
  const [enviada, setEnviada] = useState('');
  // Mão nova ou vez nova: nada fica pendurado.
  const chave = `${G.n}:${mao.join('')}`;
  useEffect(() => { setPostas([]); setSel(null); setTroca(null); setPassando(false); setEnviada(''); }, [chave]); // eslint-disable-line react-hooks/exhaustive-deps
  // A ordem escolhida só se perde quando a mão muda.
  useEffect(() => { setOrdem(mao.map((_, i) => i)); }, [mao.join('')]); // eslint-disable-line react-hooks/exhaustive-deps
  useSomAoMudar(G.n, G.ultima?.tipo === 'jogou' ? 'distribuir' : null);

  const indices = ordem.length === mao.length ? ordem : mao.map((_, i) => i);
  const posta = new Map(postas.map((c) => [c.casa, c]));
  const usada = new Set(postas.map((c) => c.i));
  const escolhendo = postas.find((c) => mao[c.i] === CORINGA && !c.letra);
  const novas: Nova[] = postas.map((c) => ({ casa: c.casa, l: mao[c.i] === CORINGA ? c.letra ?? CORINGA : mao[c.i], coringa: mao[c.i] === CORINGA }));
  const previa = postas.length && !escolhendo ? analisar(G.tab, novas) : null;
  const recentes = new Set(G.ultima?.casas ?? []);

  function tocarCasa(casa: number) {
    if (!minha || troca) return;
    if (posta.has(casa)) { setPostas(postas.filter((c) => c.casa !== casa)); return; }
    if (G.tab[casa] || sel === null || escolhendo) return;
    setPostas([...postas, { i: sel, casa }]);
    setSel(null);
  }
  const tocarPeca = (i: number) => {
    if (troca) setTroca(troca.includes(i) ? troca.filter((x) => x !== i) : [...troca, i]);
    else setSel(sel === i ? null : i);
  };
  const embaralhar = () => setOrdem([...indices].map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map((x) => x[1]));

  const status = fim
    ? `Venceu: ${(ctx.gameover.vencedores as string[]).map(nome).join(' e ')}`
    : minha ? 'Sua vez!' : `Vez de ${nome(ctx.currentPlayer)}`;
  const u = G.ultima;

  return (
    <Mesa titulo="Scrabble" status={status} extra={`${G.restam} ${G.restam === 1 ? 'peça' : 'peças'} no saco`}>
      <Assentos ids={ctx.playOrder} nome={nome} eu={eu} pontos={G.pontos} vez={fim ? null : ctx.currentPlayer} marca={(p) => (G.naMao[p] < NA_MAO ? `${G.naMao[p]} na mão` : null)} />
      {fim && <Placar pontos={G.pontos} nome={nome} />}
      <p className="lt-ultima" role="status">
        {!u ? 'A primeira palavra passa pelo centro.' : u.tipo === 'jogou' ? <>{nome(u.p)}: <b>{u.palavras.map((p) => p.w.toUpperCase()).join(', ')}</b> +{u.total}</> : `${nome(u.p)} ${u.tipo === 'trocou' ? 'trocou peças' : 'passou'}.`}
      </p>
      <div className="lt-quadro">
        <div className="lt-tab" role="group" aria-label="Tabuleiro">
          {G.tab.map((p, casa) => {
            const c = posta.get(casa);
            const b = BONUS[casa];
            const letra = c ? (mao[c.i] === CORINGA ? c.letra ?? CORINGA : mao[c.i]) : p?.l;
            return (
              <button key={casa} type="button" className="lt-casa" data-b={b} data-posta={c ? '' : undefined} data-recente={recentes.has(casa) || undefined}
                disabled={!minha || (!c && (!!p || sel === null))} onClick={() => tocarCasa(casa)}
                aria-label={`Linha ${Math.floor(casa / LADO) + 1}, coluna ${(casa % LADO) + 1}: ${letra ? letra.toUpperCase() : b ? ROTULO[b] : 'vazia'}`}>
                {letra ? <Peca l={letra} coringa={c ? mao[c.i] === CORINGA : p!.coringa} /> : casa === CENTRO ? '★' : b && ROTULO[b]}
              </button>
            );
          })}
        </div>
      </div>
      {!fim && eu != null && (
        <section className="lt-base" aria-label="Sua mão">
          {escolhendo ? (
            <div className="lt-letras" role="group" aria-label="Letra do coringa">
              <p>O coringa vira qual letra?</p>
              {LETRAS.map((l) => <button key={l} type="button" onClick={() => setPostas(postas.map((c) => (c === escolhendo ? { ...c, letra: l } : c)))}>{l.toUpperCase()}</button>)}
            </div>
          ) : (
            <div className="lt-mao">
              {indices.map((i) => (
                <button key={i} type="button" className="lt-slot" disabled={usada.has(i)} aria-pressed={troca ? troca.includes(i) : sel === i} aria-label={mao[i] === CORINGA ? 'Coringa' : mao[i]?.toUpperCase()} onClick={() => tocarPeca(i)}>
                  {!usada.has(i) && mao[i] && <Peca l={mao[i]} />}
                </button>
              ))}
            </div>
          )}
          <p className="lt-previa" role="alert">
            {G.recusa && enviada === JSON.stringify(postas) ? G.recusa.motivo : previa ? ('erro' in previa ? previa.erro : `${previa.palavras.map((p) => p.w.toUpperCase()).join(', ')}: ${previa.total} pontos`) : '\u00a0'}
          </p>
          <div className="fs-btns">
            {troca ? (
              <>
                <button type="button" className="ft-btn" disabled={!troca.length} onClick={() => moves.trocar(troca)}>Trocar {troca.length}</button>
                <button type="button" className="ft-btn ft-btn--sec" onClick={() => setTroca(null)}>Cancelar</button>
              </>
            ) : (
              <>
                <button type="button" className="ft-btn" disabled={!minha || !previa || 'erro' in previa} onClick={() => { setEnviada(JSON.stringify(postas)); moves.jogar(postas); }}>Jogar</button>
                <button type="button" className="ft-btn ft-btn--sec" disabled={!postas.length} onClick={() => setPostas([])}>Recolher</button>
                <button type="button" className="ft-btn ft-btn--sec" onClick={embaralhar}>Embaralhar</button>
                <button type="button" className="ft-btn ft-btn--sec" disabled={!minha || G.restam < NA_MAO} onClick={() => { setPostas([]); setSel(null); setTroca([]); }}>Trocar</button>
                <button type="button" className="ft-btn ft-btn--sec" disabled={!minha} onClick={() => (passando ? moves.passar() : setPassando(true))}>{passando ? 'Confirmar: passar' : 'Passar'}</button>
              </>
            )}
          </div>
        </section>
      )}
    </Mesa>
  );
}
