import { motion } from 'motion/react';
import type { DetetiveState } from '../../../games/detetive/game';
import { COMODOS, LADO, PASSAGEM, PORTAS, SALA, SUSPEITOS, canto, ehCorredor } from '../../../games/detetive/regras';
import { Desenho, PISOS, Peao } from '../../../assets/detetive';

const mola = { type: 'spring', stiffness: 260, damping: 28 } as const;
/** Para que lado abre a porta vista da casa do corredor. */
const setas = new Map<number, string>();
PORTAS.forEach((casas, sala) => {
  const o = canto(sala);
  for (const c of casas) {
    const x = c % LADO, y = Math.floor(c / LADO);
    setas.set(c, x < o.x ? '▶' : x > o.x + 3 ? '◀' : y < o.y ? '▼' : '▲');
  }
});
const CORREDOR = Array.from({ length: LADO * LADO }, (_, i) => i).filter(ehCorredor);
const area = (x: number, y: number, n = 1) => ({ gridColumn: `${x + 1} / span ${n}`, gridRow: `${y + 1} / span ${n}` });

export function Tabuleiro({ G, destinos, eu, onIr, nomeDoPeao }: { G: DetetiveState; destinos: number[]; eu?: string; onIr: (lugar: number) => void; nomeDoPeao: (s: number) => string | null }) {
  const pode = new Set(destinos);
  const peao = (s: number) => {
    const dono = nomeDoPeao(s), txt = dono ? `${SUSPEITOS[s]} (${dono})` : SUSPEITOS[s];
    return (
      <motion.span key={s} layoutId={`det-peao-${s}`} transition={mola} className="det-peao" title={txt} role="img" aria-label={txt}
        data-eu={(eu !== undefined && G.peao[eu] === s) || undefined} data-vez={G.peao[G.vez] === s || undefined}>
        <Peao suspeito={s} />
      </motion.span>
    );
  };
  const em = (lugar: number) => G.lugar.flatMap((l, s) => (l === lugar ? [peao(s)] : []));
  return (
    <motion.div className="det-tab" layoutRoot role="group" aria-label="Mansão">
      {COMODOS.map((n, i) => {
        const o = canto(i), vai = pode.has(SALA + i);
        return (
          <button key={n} type="button" className="det-sala" data-vai={vai || undefined} disabled={!vai} onClick={() => onIr(SALA + i)}
            style={{ ...area(o.x, o.y, 4), background: PISOS[i] }} aria-label={vai ? `Entrar: ${n}` : n}>
            <b>{n}</b>
            <span className="det-sala__meio">
              <Desenho carta={12 + i} className="det-sala__arte" />
              <span className="det-sala__peoes">{em(SALA + i)}</span>
            </span>
            {PASSAGEM[i] !== undefined && <small>Passagem: {COMODOS[PASSAGEM[i]]}</small>}
          </button>
        );
      })}
      {CORREDOR.map((c) => {
        const x = c % LADO, y = Math.floor(c / LADO), seta = setas.get(c), dentro = em(c);
        const conteudo = dentro.length ? dentro : seta ? <span className="det-seta" aria-hidden="true">{seta}</span> : null;
        const xadrez = (x + y) % 2 ? '' : undefined;
        return pode.has(c)
          ? <button key={c} type="button" className="det-casa" data-escura={xadrez} data-porta={!!seta || undefined} data-vai style={area(x, y)} onClick={() => onIr(c)} aria-label={`Andar até a coluna ${x + 1}, linha ${y + 1}${seta ? ', em frente a uma porta' : ''}`}>{conteudo}</button>
          : <span key={c} className="det-casa" data-escura={xadrez} data-porta={!!seta || undefined} style={area(x, y)}>{conteudo}</span>;
      })}
    </motion.div>
  );
}
