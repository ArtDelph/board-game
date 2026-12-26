import { A, CIDADES, COR, ESTRADAS, FRENTES, L, ponto, SIMBOLO } from '../../../games/aceiro/mapa';

export const resumoCidade = (i: number, focos: number[]) => {
  const f = focos.map((n, k) => (n ? `${n} de ${FRENTES[k]}` : '')).filter(Boolean).join(', ');
  return `${CIDADES[i][0]} (${FRENTES[CIDADES[i][1]]}): ${f || 'sem fogo'}`;
};

export function Mapa({ focos, bases, onde, sel, onSel }: { focos: number[][]; bases: number[]; onde: Record<string, number>; sel: number | null; onSel: (i: number) => void }) {
  return (
    <div className="ac-mapa">
      <svg viewBox={`0 0 ${L} ${A}`} role="group" aria-label="Mapa das cidades">
        {ESTRADAS.map(([a, b]) => <line key={`${a}-${b}`} x1={ponto(a).x} y1={ponto(a).y} x2={ponto(b).x} y2={ponto(b).y} />)}
        {CIDADES.map(([nome, frente], i) => {
          const { x, y } = ponto(i);
          const chamas = focos[i].flatMap((n, f) => Array(n).fill(f) as number[]);
          const gente = Object.keys(onde).filter((p) => onde[p] === i);
          return (
            <g key={nome} className="ac-cidade" data-sel={sel === i || undefined} role="button" tabIndex={0} aria-pressed={sel === i}
              aria-label={`${resumoCidade(i, focos[i])}${bases.includes(i) ? ', com base' : ''}${gente.length ? `, equipe: ${gente.map((p) => Number(p) + 1).join(', ')}` : ''}`}
              onClick={() => onSel(i)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSel(i); } }}>
              <rect className="ac-caixa" x={x - 40} y={y - 34} width={80} height={70} rx={12} fill={COR[frente]} />
              {bases.includes(i) && <path className="ac-base" d={`M${x - 36} ${y - 18}l7 -11l7 11z`} />}
              <text className="ac-gente" x={x + 8} y={y - 23}>{gente.map((p) => Number(p) + 1).join(' ')}</text>
              <text className="ac-nome" x={x} y={y - 3} textLength={nome.length > 8 ? 74 : undefined} lengthAdjust="spacingAndGlyphs">{nome}</text>
              {/* Até 4 marcas; acima disso, o total. */}
              <text className="ac-fogo" x={x} y={y + 21}>{chamas.length > 4 ? `🔥${chamas.length}` : chamas.map((f) => SIMBOLO[f]).join('')}</text>
              {!chamas.length && <text className="ac-nome" x={x} y={y + 21}>{SIMBOLO[frente]}</text>}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
