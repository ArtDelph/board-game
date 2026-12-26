import type { ArraialState } from '../../../games/arraial/game';
import { ALTURA, ARESTAS, CANTOS, FEIRAS, HEXES, LAGOA, LARGURA, meio, NOME_TERRENO, PAPEL, seloFeira, SIMBOLO, VERTICES } from '../../../games/arraial/mapa';

/** Cor de cada jogador (sempre com o número dele por cima). */
export const DONO = ['#b93420', '#1b5fa8', '#2a6b3d', '#7a3d94'];
export type Alvo = 'vertice' | 'aresta' | 'hex';

export function Mapa({ G, tipo, alvos, onAlvo }: { G: ArraialState; tipo: Alvo | null; alvos: number[]; onAlvo: (i: number) => void }) {
  const alvo = (i: number, x: number, y: number, r: number, nome: string) => (
    <circle key={i} className="ar-alvo" cx={x} cy={y} r={r} role="button" tabIndex={0} aria-label={nome}
      onClick={() => onAlvo(i)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onAlvo(i); } }} />
  );
  const rotulo = (h: number) => `${NOME_TERRENO[G.terrenos[h]]}${G.numeros[h] ? ` ${G.numeros[h]}` : ''}`;
  const soma = G.dados ? G.dados[0] + G.dados[1] : null;
  return (
    <div className="ar-mapa" tabIndex={0} role="region" aria-label="Mapa">
      <svg viewBox={`0 0 ${LARGURA} ${ALTURA}`} style={{ minWidth: LARGURA }}>
        {HEXES.map((h, i) => {
          const t = G.terrenos[i];
          return (
            <g key={i} aria-label={`${rotulo(i)}${G.saci === i ? ', com o Saci' : ''}`}>
              <polygon className="ar-hex" points={CANTOS[i].map((v) => `${VERTICES[v].x},${VERTICES[v].y}`).join(' ')} fill={t === LAGOA ? '#bfd6f2' : PAPEL[t]} />
              {t === LAGOA ? <text x={h.x} y={h.y + 22}>Lagoa</text> : (
                <>
                  <circle className="ar-ficha" cx={h.x} cy={h.y} r={15} data-saiu={soma === G.numeros[i] || undefined} />
                  <text x={h.x} y={h.y} data-quente={G.numeros[i] === 6 || G.numeros[i] === 8 || undefined}>{G.numeros[i]}</text>
                  <text x={h.x} y={h.y + 27}>{SIMBOLO[t]}</text>
                </>
              )}
              {G.saci === i && <g className="ar-saci" transform={`translate(${h.x} ${h.y - 26})`} aria-hidden="true"><circle r={8} cy={3} fill="#3a241a" /><path d="M-9 1Q-6-13 11-8L5 0z" fill="#d8432a" /></g>}
            </g>
          );
        })}
        {FEIRAS.map((v) => {
          const { x, y } = seloFeira(v);
          return <g key={v} aria-label="Feira: troca 3 por 1"><circle className="ar-feira" cx={x} cy={y} r={6} /><text className="ar-dono ar-tres" x={x} y={y}>3</text></g>;
        })}
        {G.trilhas.map((d, e) => {
          if (d === null) return null;
          const a = VERTICES[ARESTAS[e].a], b = VERTICES[ARESTAS[e].b], m = meio(e);
          return (
            <g key={e}>
              <line x1={a.x + (m.x - a.x) * 0.55} y1={a.y + (m.y - a.y) * 0.55} x2={b.x + (m.x - b.x) * 0.55} y2={b.y + (m.y - b.y) * 0.55} stroke={DONO[Number(d)]} strokeWidth={9} strokeLinecap="butt" />
              <text className="ar-dono" x={m.x} y={m.y}>{Number(d) + 1}</text>
            </g>
          );
        })}
        {G.predios.map((x, v) => x && (
          <g key={v} transform={`translate(${VERTICES[v].x} ${VERTICES[v].y})`} aria-label={`${x.vila ? 'Vila' : 'Povoado'} do jogador ${Number(x.p) + 1}`}>
            <path d={x.vila ? 'M-12 11V-6L-6-13 0-6H12V11z' : 'M-9 9V-2L0-11 9-2V9z'} fill={DONO[Number(x.p)]} stroke="#1b2250" strokeWidth={2} />
            <text className="ar-dono" y={3}>{Number(x.p) + 1}</text>
          </g>
        ))}
        {tipo === 'vertice' && alvos.map((v) => alvo(v, VERTICES[v].x, VERTICES[v].y, 20, `Ponta junto de ${VERTICES[v].hexes.map(rotulo).join(', ')}`))}
        {tipo === 'aresta' && alvos.map((e) => alvo(e, meio(e).x, meio(e).y, 20, `Caminho ${e + 1}, junto de ${VERTICES[ARESTAS[e].a].hexes.map(rotulo).join(', ')}`))}
        {tipo === 'hex' && alvos.map((h) => alvo(h, HEXES[h].x, HEXES[h].y, 30, `Levar o Saci para ${rotulo(h)}`))}
      </svg>
    </div>
  );
}
