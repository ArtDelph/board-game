import { useEffect, useRef, useState, type ReactNode } from 'react';
import { MotionConfig, motion } from 'motion/react';
import type { ComRelogio } from '../../../games/festa';
import { playSom, precarregarSons, type NomeSom } from '../coup/som';
import './festa.css';

export type MatchData = { id: number | string; name?: string }[] | undefined;
export const nomeDe = (md: MatchData) => (id: string) => md?.find((m) => String(m.id) === id)?.name ?? `Jogador ${Number(id) + 1}`;

// Diferença entre o relógio do servidor e o deste aparelho, refeita quando chega uma hora nova.
let ref = { agora: 0, dif: 0 };
const horaServidor = (agora?: number) => {
  if (agora && agora !== ref.agora) ref = { agora, dif: agora - Date.now() };
  return Date.now() + ref.dif;
};

/** Segundos que faltam (null = sem limite). Quando acaba, avisa o servidor por `aoAcabar`, com insistência até a etapa mudar. */
export function useRelogio(G: ComRelogio, eu: string | null | undefined, aoAcabar: () => void, antes?: number | null): number | null {
  const calc = () => (G.fim === null ? null : Math.max(0, Math.ceil((G.fim - horaServidor(G.agora)) / 1000)));
  const [seg, setSeg] = useState(calc);
  const f = useRef(aoAcabar);
  f.current = aoAcabar;
  useEffect(() => {
    setSeg(calc());
    if (G.fim === null) return;
    // Cada assento avisa num instante diferente, para não chegarem todos juntos.
    let proximo = 0;
    const espera = 150 + Number(eu ?? 0) * 120;
    const id = setInterval(() => {
      setSeg(calc());
      const h = horaServidor(G.agora);
      const passou = h >= G.fim! + espera || (antes != null && h >= antes + espera);
      if (eu != null && passou && Date.now() >= proximo) { proximo = Date.now() + 1500; f.current(); }
    }, 250);
    return () => clearInterval(id);
  }, [G.fim, G.agora, eu, antes]); // eslint-disable-line react-hooks/exhaustive-deps
  return seg;
}

/** Toca um som quando `chave` muda (nunca ao abrir a tela). */
export function useSomAoMudar(chave: string | number, som: NomeSom | null) {
  const ant = useRef(chave);
  useEffect(() => { precarregarSons(); }, []);
  useEffect(() => {
    if (ant.current === chave) return;
    ant.current = chave;
    if (som) playSom(som);
  }, [chave]); // eslint-disable-line react-hooks/exhaustive-deps
}

/** Cor de papel de cada assento (sempre com texto azul por cima). */
const PAPEIS = ['#f4b8a8', '#bfd6f2', '#c9e2c0', '#ffe08a', '#e0cbea', '#f6d0a0', '#b9e3dd', '#f7c6d9', '#d9dfa6', '#cfc8f0', '#e8cdb4', '#d5d9e6'];
export const Avatar = ({ p, nome }: { p: string; nome: string }) => <i className="fs-avatar" style={{ background: PAPEIS[Number(p) % PAPEIS.length] }} aria-hidden="true">{[...nome.trim()][0]?.toUpperCase() ?? '?'}</i>;

const ARTES: Record<string, ReactNode> = {
  resistance: <><path d="M48 6l30 11v24c0 20-13 33-30 40-17-7-30-20-30-40V17z" fill="#f2b632" /><path d="M28 40q20-17 40 0-20 17-40 0z" fill="#fffdf7" /><circle cx="48" cy="40" r="6" fill="#1b2250" /></>,
  masmorra: <><path d="M18 76V34Q18 10 48 10t30 24v42z" fill="#d8432a" /><path d="M32 76V40q0-14 16-14t16 14v36z" fill="#1b2250" /><circle cx="57" cy="52" r="3" fill="#f2b632" /></>,
  impostor: <><path d="M14 34q34-14 68 0-1 34-22 34-8 0-12-10-4 10-12 10-21 0-22-34z" fill="#d8432a" /><path d="M25 44q9-7 17 2-9 7-17-2zM54 46q8-9 17-2-8 9-17 2z" fill="#fffdf7" /><path d="M48 20v-9M32 22l-5-8M64 22l5-8" /></>,
  stop: <><path d="M34 8h28l20 20v28L62 76H34L14 56V28z" fill="#d8432a" /><path d="M38 58V36M45 56V26M52 56V26M59 58V32M38 52q-6-8-10-5 3 14 12 20h12q8-3 7-15" stroke="#fffdf7" strokeWidth="5" /></>,
  elo: <><circle cx="34" cy="42" r="21" fill="#f2b632" /><circle cx="62" cy="42" r="21" fill="#bfd6f2" /><path d="M48 27a21 21 0 0 1 0 30 21 21 0 0 1 0-30z" fill="#1b2250" /></>,
  tierup: <><rect x="10" y="10" width="60" height="18" rx="5" fill="#f4b8a8" /><rect x="10" y="33" width="60" height="18" rx="5" fill="#ffe08a" /><rect x="10" y="56" width="60" height="18" rx="5" fill="#bfd6f2" /><path d="M82 16l12 18h-7v32H77V34h-7z" fill="#d8432a" /></>,
  dizai: <><path d="M10 14h52v32H34L20 58l2-12H10z" fill="#d8432a" /><path d="M42 38h44v28h-9l3 12-15-12H42z" fill="#f2b632" /></>,
  rabisco: <><path d="M12 62q12-22 22-8t18-6 14 8" stroke="#d8432a" strokeWidth="5" /><path d="M46 46l28-34 11 9-28 34-14 5z" fill="#f2b632" /><path d="M46 46l11 9M68 19l11 9" /></>,
};
const Arte = ({ jogo }: { jogo: string }) => <svg className="fs-arte" viewBox="0 0 96 84" fill="none" stroke="#1b2250" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ARTES[jogo]}</svg>;

export function Mesa({ titulo, status, seg, extra, children }: { titulo: string; status: string; seg?: number | null; extra?: ReactNode; children: ReactNode }) {
  // A barra enche quando o relógio salta para cima (etapa nova).
  const relogio = useRef({ total: 1, ant: -1 });
  if (seg != null && seg > relogio.current.ant) relogio.current.total = Math.max(1, seg);
  relogio.current.ant = seg ?? -1;
  return (
    <MotionConfig reducedMotion="user">
      <div className="fs-mesa">
        <header className="fs-topo">
          <h2>{titulo}</h2>
          <div className="fs-linha">
            <p className="fs-status" role="status" aria-live="polite">{status}</p>
            {seg != null && <span className="fs-seg" data-fim={seg <= 10 || undefined} role="timer" aria-label={`${seg} segundos`}>{seg}s</span>}
          </div>
          {seg != null && <span className="fs-barra" data-fim={seg <= 10 || undefined} aria-hidden="true"><i style={{ transform: `scaleX(${Math.min(1, seg / relogio.current.total)})` }} /></span>}
          {extra && <p className="fs-extra">{extra}</p>}
        </header>
        {children}
      </div>
    </MotionConfig>
  );
}

/** Quem está na mesa, com pontos e uma marca curta (vez, pronto, acertou). */
export function Assentos({ ids, nome, eu, pontos, ganho, marca, vez }: { ids: string[]; nome: (id: string) => string; eu?: string | null; pontos?: Record<string, number>; ganho?: Record<string, number>; marca?: (id: string) => string | null; vez?: string | null }) {
  return (
    <ul className="fs-assentos" aria-label="Jogadores">
      {ids.map((p) => {
        const m = marca?.(p);
        return (
          <li key={p} data-assento={p} data-eu={p === eu || undefined} data-vez={p === vez || undefined}>
            <Avatar p={p} nome={nome(p)} /><strong>{nome(p)}</strong>
            {pontos && <span>{pontos[p]}{ganho?.[p] ? <b> +{ganho[p]}</b> : null}</span>}
            {m && <em>{m}</em>}
          </li>
        );
      })}
    </ul>
  );
}

/** Antes de começar: o tempo só corre depois que alguém aperta, com a mesa completa. */
export function Comecar({ matchData, eu, onClick, texto, impede, arte }: { arte: string; matchData: MatchData; eu?: string | null; onClick: () => void; texto: string; impede?: string | null }) {
  const faltam = matchData?.filter((m) => !m.name).length ?? 0;
  const aviso = faltam ? (faltam === 1 ? 'Falta 1 pessoa entrar' : `Faltam ${faltam} pessoas entrarem`) : impede;
  return (
    <section className="fs-cartao fs-comecar">
      <Arte jogo={arte} />
      <p>{texto}</p>
      {eu != null && <button type="button" className="ft-btn" disabled={!!aviso} onClick={onClick}>Começar</button>}
      {aviso && <p className="fs-mudo">{aviso}</p>}
    </section>
  );
}

export function Placar({ pontos, nome }: { pontos: Record<string, number>; nome: (id: string) => string }) {
  const l = Object.entries(pontos).sort((a, b) => b[1] - a[1]);
  return (
    <section className="fs-cartao" aria-label="Placar final">
      <h3>Placar final</h3>
      <ol className="fs-placar">
        {l.map(([p, v], i) => (
          <motion.li key={p} data-lider={v === l[0][1] || undefined} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
            <em>{l.findIndex((x) => x[1] === v) + 1}º</em><Avatar p={p} nome={nome(p)} /><strong>{nome(p)}</strong><span>{v} {v === 1 ? 'ponto' : 'pontos'}</span>
          </motion.li>
        ))}
      </ol>
    </section>
  );
}

/** Campo de uma linha com botão. `valida` devolve o motivo de não poder enviar. */
export function Enviar({ rotulo, botao, max, valida, onEnviar, foco }: { rotulo: string; botao: string; max: number; valida?: (t: string) => string | null; onEnviar: (t: string) => void; foco?: boolean }) {
  const [t, setT] = useState('');
  const erro = t.trim() ? valida?.(t) ?? null : null;
  return (
    <form className="fs-form" onSubmit={(e) => { e.preventDefault(); if (!t.trim() || erro) return; onEnviar(t.trim()); setT(''); }}>
      <input value={t} maxLength={max} aria-label={rotulo} placeholder={rotulo} autoComplete="off" autoCapitalize="off" enterKeyHint="send" autoFocus={foco} onChange={(e) => setT(e.target.value)} />
      <button type="submit" className="ft-btn" disabled={!t.trim() || !!erro}>{botao}</button>
      {erro && <p className="fs-erro" role="alert">{erro}</p>}
    </form>
  );
}
