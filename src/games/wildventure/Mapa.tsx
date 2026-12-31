import { MAPA, VILA, SIMBOLO, type Ficha, type Premio } from '../../../games/wildventure/mapa';
import { INICIAIS, type Especie } from '../../../games/wildventure/cartas';
import { arte } from '../../../assets/wildventure';

const BAU = { ferro: 'Baú de ferro', ouro: 'Baú de ouro', rubi: 'Baú de rubi' };
function rotulo(premio: Premio | null, ficha?: Ficha): [string, string] {
  if (ficha?.t === 'ouro') return ['B★', 'Baú de ouro (só uma vez)'];
  if (ficha?.t === 'cinco') return ['+5', 'Ganhe 5 (só uma vez)'];
  if (ficha?.t === 'ninho') return ['Ni', 'Ative ou melhore o Ninho (só uma vez)'];
  if (ficha?.t === 'encanto') return [SIMBOLO[ficha.encanto], `Encanto (${ficha.n} no local)`];
  if (!premio) return ['⌂', 'Vila'];
  if (premio.t === 'moedas') return [`+${premio.n}`, `Ganhe ${premio.n}`];
  if (premio.t === 'compra') return [`▯${premio.n}`, `Compre ${premio.n}`];
  if (premio.t === 'inicial') return [INICIAIS[premio.especie].nome.slice(0, 2), `Ative ou melhore: ${INICIAIS[premio.especie].nome}`];
  return [{ ferro: 'B', ouro: 'B★', rubi: 'B♦' }[premio.bau], BAU[premio.bau]];
}

export interface Peca { id: string; especie: Especie | null; nome: string }

export function Mapa({ fichas, pecas, alvos, onIr }: { fichas: Record<string, Ficha>; pecas: (Peca & { pos: string })[]; alvos: string[]; onIr: (casa: string) => void }) {
  const fundo = arte('mapa');
  return (
    <svg className="wv-mapa" viewBox="0 0 100 100" role="group" aria-label="Mapa de aventuras">
      {fundo && <image href={fundo} width="100" height="100" preserveAspectRatio="xMidYMid slice" opacity=".45" />}
      {Object.entries(MAPA).flatMap(([id, c]) => c.prox.map((p) => <line key={`${id}-${p}`} x1={c.x} y1={c.y} x2={MAPA[p].x} y2={MAPA[p].y} />))}
      {Object.entries(MAPA).map(([id, c]) => {
        const [curto, longo] = rotulo(id === VILA ? null : c.premio, fichas[id]);
        const alvo = alvos.includes(id);
        return (
          <g key={id} className="wv-casa" data-alvo={alvo || undefined} data-ficha={!!fichas[id] || undefined} role={alvo ? 'button' : undefined} tabIndex={alvo ? 0 : undefined} aria-label={longo}
            onClick={alvo ? () => onIr(id) : undefined} onKeyDown={alvo ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onIr(id); } } : undefined}>
            <title>{longo}</title>
            <circle cx={c.x} cy={c.y} r="5" />
            <text x={c.x} y={c.y} dy=".35em">{curto}</text>
          </g>
        );
      })}
      {pecas.map((p, i) => <g key={p.id} className="wv-peca" data-jog={i}><title>{p.nome}</title><circle cx={MAPA[p.pos].x + (i ? 4 : -4)} cy={MAPA[p.pos].y - 4} r="2.8" /><text x={MAPA[p.pos].x + (i ? 4 : -4)} y={MAPA[p.pos].y - 4} dy=".35em">{p.nome.slice(0, 1).toUpperCase()}</text></g>)}
    </svg>
  );
}
