import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { ALFABETO, vivos, type PavioState } from '../../../games/pavio/game';
import { useSom } from '../coup/som';
import { Assentos, Mesa, nomeDe } from '../festa/Mesa';
import { Rojao } from './Rojao';
import { tocar } from './sons';
import './pavio.css';

/** Área realmente visível: com o teclado do celular aberto, 100dvh não encolhe. */
function useTeclado() {
  const [estilo, setEstilo] = useState<CSSProperties | null>(null);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const f = () => setEstilo(vv.scale < 1.05 && window.innerHeight - vv.height > 150 ? { position: 'fixed', left: 0, right: 0, top: vv.offsetTop, ['--pv-alt' as string]: `${vv.height}px` } : null);
    vv.addEventListener('resize', f);
    vv.addEventListener('scroll', f);
    return () => { vv.removeEventListener('resize', f); vv.removeEventListener('scroll', f); };
  }, []);
  return estilo;
}

export function PavioBoard({ G, ctx, moves, playerID: eu, matchData, chatMessages = [], sendChatMessage }: BoardProps<PavioState>) {
  const nome = nomeDe(matchData);
  const fim = !!ctx.gameover;
  const jogando = G.fase === 'jogo' && !fim;
  const minha = jogando && eu === G.vez;
  const sentado = eu != null && G.vidas[eu] > 0;
  const faltam = matchData?.filter((m) => !m.name).length ?? 0;
  const teclado = useTeclado();
  const { mudo, volume } = useSom();
  const vol = mudo ? 0 : volume;
  const [texto, setTexto] = useState('');

  // O prazo é secreto: depois da hora em que pode estourar, pergunta ao servidor. O da vez pergunta mais; os outros são reserva.
  const dif = useRef(0);
  useEffect(() => { if (G.agora) dif.current = G.agora - Date.now(); }, [G.agora]);
  const tique = useRef(moves.tique);
  tique.current = moves.tique;
  useEffect(() => {
    if (!jogando || eu == null) return;
    let ultimo = 0;
    const intervalo = minha ? 800 : 2500 + Number(eu) * 300;
    const id = setInterval(() => {
      if (Date.now() + dif.current < G.apos || Date.now() - ultimo < intervalo) return;
      ultimo = Date.now();
      tique.current();
    }, 200);
    return () => clearInterval(id);
  }, [jogando, minha, eu, G.apos]);

  // Chiado do pavio: ritmo fixo, para não entregar o tempo.
  useEffect(() => {
    if (!jogando) return;
    const id = setInterval(() => tocar('chiado', vol), 500);
    return () => clearInterval(id);
  }, [jogando, vol]);

  const ant = useRef({ passo: G.passo, recusa: G.recusa?.n, vez: G.vez });
  useEffect(() => {
    const a = ant.current;
    if (a.passo !== G.passo) {
      tocar(G.estouro ? 'estouro' : G.ultima?.vida ? 'vida' : 'passa', vol);
      if (a.vez === eu) setTexto('');
    } else if (G.recusa && a.recusa !== G.recusa.n) {
      tocar('nao', vol);
      if (G.recusa.p === eu) setTexto('');
    }
    ant.current = { passo: G.passo, recusa: G.recusa?.n, vez: G.vez };
  }, [G.passo, G.recusa?.n]); // eslint-disable-line react-hooks/exhaustive-deps

  // O que o da vez digita vai pelo chat como objeto: não aparece na conversa nem é gravado.
  const envio = useRef<number | undefined>(undefined);
  const atual = useRef({ texto, passo: G.passo });
  atual.current = { texto, passo: G.passo };
  useEffect(() => {
    if (!minha || envio.current !== undefined) return;
    envio.current = window.setTimeout(() => {
      envio.current = undefined;
      sendChatMessage?.({ pv: atual.current.texto.slice(0, 40), n: atual.current.passo } as never);
    }, 200);
  }, [texto, minha]); // eslint-disable-line react-hooks/exhaustive-deps
  let digitado = '';
  for (const m of chatMessages) {
    const p = m.payload as { pv?: unknown; n?: unknown } | null;
    if (m.sender === G.vez && p?.n === G.passo && typeof p.pv === 'string') digitado = p.pv.slice(0, 40);
  }
  if (minha) digitado = texto;

  const status = fim ? `Venceu: ${(ctx.gameover.vencedores as string[]).map(nome).join(' e ')}` : G.fase === 'espera' ? 'Pavio apagado' : minha ? 'O rojão está com você!' : `Rojão com ${nome(G.vez)}`;

  return (
    <div className="pv-raiz" data-teclado={teclado ? '' : undefined} style={teclado ?? undefined}>
      <Mesa titulo="Pavio Curto" status={status} extra={jogando ? `${vivos(G, ctx).length} na roda` : undefined}>
        {G.fase === 'espera' && (
          <section className="fs-cartao pv-centro">
            <Rojao />
            <p>Escreva uma palavra com o trecho antes que o rojão estoure.</p>
            {eu != null && <button type="button" className="ft-btn" disabled={!!faltam} onClick={() => moves.comecar()}>Acender o pavio</button>}
            {!!faltam && <p className="fs-mudo">{faltam === 1 ? 'Falta 1 pessoa entrar' : `Faltam ${faltam} pessoas entrarem`}</p>}
          </section>
        )}
        {jogando && (
          <section className="fs-cartao pv-centro">
            {G.estouro && <p key={G.estouro.n} className="pv-boom" role="alert">BUM! {G.estouro.p === eu ? 'Você perdeu' : `${nome(G.estouro.p)} perdeu`} 1 vida.</p>}
            {G.ultima && <p className="pv-ultima">{nome(G.ultima.p)}: <b>{G.ultima.palavra}</b>{G.ultima.vida && ' (+1 vida)'}</p>}
            <Rojao aceso />
            <p className="pv-trecho" aria-label={`Trecho: ${G.trecho}`}>{G.trecho}</p>
            <p className="pv-digitado" aria-live="off">{digitado || '\u00a0'}</p>
            {sentado && (
              <form className="fs-form" onSubmit={(e) => { e.preventDefault(); if (minha && texto.trim()) moves.palavra(texto.trim()); }}>
                <input value={texto} maxLength={40} aria-label="Sua palavra" placeholder={minha ? `Palavra com ${G.trecho.toUpperCase()}` : 'Aguarde sua vez'} autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} enterKeyHint="send" onChange={(e) => setTexto(e.target.value)} />
                <button type="submit" className="ft-btn" disabled={!minha || !texto.trim()} onPointerDown={(e) => e.preventDefault()}>Passar</button>
              </form>
            )}
            <p className="fs-erro" role="alert">{G.recusa && G.recusa.p === G.vez ? G.recusa.motivo : '\u00a0'}</p>
          </section>
        )}
        <Assentos ids={Object.keys(G.vidas)} nome={nome} eu={eu} vez={jogando ? G.vez : null} marca={(p) => (G.vidas[p] ? `${G.vidas[p]} ${G.vidas[p] === 1 ? 'vida' : 'vidas'}` : 'fora')} />
        {jogando && sentado && (
          <ul className="pv-letras" aria-label="Letras que você já usou">
            {[...ALFABETO].map((l) => <li key={l} data-usada={G.letras[eu!].includes(l) || undefined}>{l}</li>)}
          </ul>
        )}
      </Mesa>
    </div>
  );
}
