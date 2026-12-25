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

export function Mesa({ titulo, status, seg, extra, children }: { titulo: string; status: string; seg?: number | null; extra?: ReactNode; children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <div className="fs-mesa">
        <header className="fs-topo">
          <h2>{titulo}</h2>
          <div className="fs-linha">
            <p className="fs-status" role="status" aria-live="polite">{status}</p>
            {seg != null && <span className="fs-seg" data-fim={seg <= 10 || undefined} role="timer" aria-label={`${seg} segundos`}>{seg}s</span>}
          </div>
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
            <strong>{nome(p)}</strong>
            {pontos && <span>{pontos[p]}{ganho?.[p] ? <b> +{ganho[p]}</b> : null}</span>}
            {m && <em>{m}</em>}
          </li>
        );
      })}
    </ul>
  );
}

/** Antes de começar: o tempo só corre depois que alguém aperta, com a mesa completa. */
export function Comecar({ matchData, eu, onClick, texto, impede }: { matchData: MatchData; eu?: string | null; onClick: () => void; texto: string; impede?: string | null }) {
  const faltam = matchData?.filter((m) => !m.name).length ?? 0;
  const aviso = faltam ? (faltam === 1 ? 'Falta 1 pessoa entrar' : `Faltam ${faltam} pessoas entrarem`) : impede;
  return (
    <section className="fs-cartao fs-comecar">
      <p>{texto}</p>
      {eu != null && <button type="button" className="fs-btn" disabled={!!aviso} onClick={onClick}>Começar</button>}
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
            <strong>{nome(p)}</strong><span>{v} {v === 1 ? 'ponto' : 'pontos'}</span>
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
      <button type="submit" className="fs-btn" disabled={!t.trim() || !!erro}>{botao}</button>
      {erro && <p className="fs-erro" role="alert">{erro}</p>}
    </form>
  );
}
