import type { Carta } from '../../../games/flip7/game';
import './carta.css';

const CORES = ['#fffdf7', '#d5d9e6', '#c9e2c0', '#f4b8a8', '#b9e3dd', '#bfd6f2', '#e0cbea', '#f6d0a0', '#d9dfa6', '#f7c6d9', '#cfc8f0', '#e8cdb4', '#ffe08a'];
export const ACOES = { freeze: ['❄', 'Congelar'], tres: ['⟳', 'Vire Três'], segunda: ['♥', '2ª Chance'] } as const;

export const rotulo = (c: Carta) => (typeof c === 'number' ? `${c}` : c in ACOES ? ACOES[c as keyof typeof ACOES][1] : c);

/** Carta desenhada em CSS. `queimada`: o número que estourou. */
export function CartaF7({ c, queimada }: { c: Carta; queimada?: boolean }) {
  const acao = typeof c === 'string' && c in ACOES ? ACOES[c as keyof typeof ACOES] : null;
  return (
    <span className="f7-carta" role="img" aria-label={queimada ? `${rotulo(c)} repetido` : rotulo(c)} data-tipo={typeof c === 'number' ? 'num' : acao ? c : 'mod'} data-queimada={queimada || undefined}
      style={typeof c === 'number' ? { background: CORES[c] } : undefined}>
      {acao ? <><b>{acao[0]}</b><small>{acao[1]}</small></> : <b>{c}</b>}
    </span>
  );
}
