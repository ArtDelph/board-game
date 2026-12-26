import { A, CIDADES, L, PAPEL_COR, MEIA, RAIO, ROTAS, ROTULOS, TRACOS, SIMBOLO, NOME_COR } from '../../../games/viacao/mapa';

/** Cor de cada jogador no mapa (sempre com o número dele por cima). */
export const DONO = ['#b93420', '#1b5fa8', '#2a6b3d', '#7a3d94', '#8a5a00'];
export const descricao = (i: number) => {
  const r = ROTAS[i];
  return `${CIDADES[r.a][0]} – ${CIDADES[r.b][0]}: ${r.n} trecho${r.n > 1 ? 's' : ''}, ${r.cor < 0 ? 'qualquer cor' : NOME_COR[r.cor]}`;
};

export function Mapa({ donos, sel, onSel, alvos }: { donos: (string | null)[]; sel: number | null; onSel: (i: number) => void; alvos: number[] }) {
  return (
    <div className="vi-mapa" tabIndex={0} role="region" aria-label="Mapa (arraste para ver tudo)">
      <svg viewBox={`0 0 ${L} ${A}`}>
        {ROTAS.map((r, i) => {
          const [, x1, y1] = CIDADES[r.a], [, x2, y2] = CIDADES[r.b];
          const d = Math.hypot(x2 - x1, y2 - y1), ang = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
          const { ini, fim } = TRACOS[i], passo = (fim - ini) / r.n, dono = donos[i];
          return (
            <g key={i} className="vi-rota" data-sel={sel === i || undefined} data-dono={dono ?? undefined} role="button" tabIndex={0} aria-pressed={sel === i}
              aria-label={`${descricao(i)}${dono === null ? '' : `, do jogador ${Number(dono) + 1}`}`}
              onClick={() => onSel(i)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSel(i); } }}
              transform={`translate(${x1} ${y1}) rotate(${ang})`}>
              {Array.from({ length: r.n }, (_, k) => {
                const x = ini + k * passo, meio = x + passo / 2;
                return (
                  <g key={k}>
                    <rect x={x + 2} y={-MEIA} width={passo - 4} height={2 * MEIA} rx={4} fill={dono !== null ? DONO[Number(dono)] : r.cor < 0 ? '#e6dcc3' : PAPEL_COR[r.cor]} />
                    <text x={meio} y={0} transform={ang > 90 || ang < -90 ? `rotate(180 ${meio} 0)` : undefined} data-num={dono !== null || undefined}>{dono !== null ? Number(dono) + 1 : r.cor < 0 ? '' : SIMBOLO[r.cor]}</text>
                  </g>
                );
              })}
              <rect className="vi-toque" x={ini} y={-13} width={fim - ini} height={26} />
            </g>
          );
        })}
        {CIDADES.map(([nome, x, y], i) => (
          <g key={nome} className="vi-cidade" data-alvo={alvos.includes(i) || undefined}>
            <circle cx={x} cy={y} r={RAIO - 2} />
            <text x={ROTULOS[i].x + ROTULOS[i].w / 2} y={ROTULOS[i].y + ROTULOS[i].h / 2} textLength={ROTULOS[i].w - 4} lengthAdjust="spacingAndGlyphs">{nome}</text>
          </g>
        ))}
      </svg>
    </div>
  );
}
