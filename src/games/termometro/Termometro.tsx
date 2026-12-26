import { motion } from 'motion/react';
import { FAIXAS } from '../../../games/termometro/game';
import './termometro.css';

/** O termômetro deitado: os extremos, o tubo com o mercúrio no ponteiro e, quando dá para ver, a faixa do alvo. */
export function Termometro({ escala, valor, alvo, onMudar, onSoltar }: { escala: [string, string]; valor: number | null; alvo?: number | null; onMudar?: (v: number) => void; onSoltar?: (v: number) => void }) {
  return (
    <div className="tm">
      <div className="tm-extremos"><b>{escala[0]}</b><b>{escala[1]}</b></div>
      <div className="tm-corpo">
        <i className="tm-bulbo" data-cheio={valor != null || undefined} aria-hidden="true" />
        <div className="tm-tubo">
          {alvo != null && [...FAIXAS].reverse().map(([d, p]) => <span key={p} className="tm-faixa" data-p={p} style={{ left: `${Math.max(0, alvo - d)}%`, width: `${Math.min(100, alvo + d) - Math.max(0, alvo - d)}%` }} />)}
          {valor != null && <motion.span className="tm-mercurio" initial={false} animate={{ width: `${valor}%` }} transition={{ type: 'spring', stiffness: 220, damping: 30 }} />}
          {alvo != null && <span className="tm-alvo" style={{ left: `${alvo}%` }} />}
          {onMudar && valor != null && (
            <input type="range" min={0} max={100} value={valor} aria-label={`Ponteiro, de ${escala[0]} a ${escala[1]}`}
              onChange={(e) => onMudar(Number(e.target.value))}
              onPointerUp={(e) => onSoltar?.(Number(e.currentTarget.value))} onKeyUp={(e) => onSoltar?.(Number(e.currentTarget.value))} />
          )}
        </div>
      </div>
    </div>
  );
}
