import type { ReactNode } from 'react';
import { geoDe, type Estado } from '../../../games/catan/estado';
import { COR_TERRENO, NOME_TERRENO, arte, corDe, RECURSO_INFO } from './arte';

const E = 60;

export interface Alvos { v?: number[]; e?: number[]; h?: number[] }

const ativar = (f: () => void) => ({
  role: 'button', tabIndex: 0, onClick: f,
  onKeyDown: (ev: React.KeyboardEvent) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); f(); } },
});

export function Mapa({ G, alvos, aoTocar, nome }: { G: Estado; alvos: Alvos; aoTocar: (tipo: 'v' | 'e' | 'h', id: number) => void; nome: (p: string) => string }) {
  const g = geoDe(G);
  const xs = g.verts.map((v) => v.x * E);
  const ys = g.verts.map((v) => v.y * E);
  const m = 46;
  const x0 = Math.min(...xs) - m;
  const y0 = Math.min(...ys) - m;
  const vb = `${x0} ${y0} ${Math.max(...xs) - x0 + m} ${Math.max(...ys) - y0 + m}`;
  const P = (v: number) => [g.verts[v].x * E, g.verts[v].y * E] as const;
  const meio = (e: number) => {
    const [ax, ay] = P(g.arestas[e].a);
    const [bx, by] = P(g.arestas[e].b);
    return { ax, ay, bx, by, x: (ax + bx) / 2, y: (ay + by) / 2 };
  };

  return (
    <svg className="ct-mapa" viewBox={vb} role="group" aria-label="Tabuleiro">
      {G.tiles.map((t, h) => {
        const hx = g.hexes[h];
        const pts = hx.v.map((v) => P(v).join(',')).join(' ');
        const cx = hx.x * E;
        const cy = hx.y * E;
        const url = arte(t.t);
        return (
          <g key={h}>
            <polygon points={pts} fill={COR_TERRENO[t.t]} />
            {url && <><clipPath id={`ct-h${h}`}><polygon points={pts} /></clipPath><image href={url} x={cx - E} y={cy - E} width={2 * E} height={2 * E} preserveAspectRatio="xMidYMid slice" clipPath={`url(#ct-h${h})`} /></>}
            <polygon points={pts} fill="none" stroke="#f7f0df" strokeWidth="4" />
            <title>{NOME_TERRENO[t.t]}{t.n ? ` ${t.n}` : ''}</title>
            {t.n > 0 && (
              <g transform={`translate(${cx} ${cy})`}>
                <circle r="17" fill="#fffdf7" stroke="#1b2250" strokeWidth="2" />
                <text textAnchor="middle" y="5" className="ct-ficha" fill={t.n === 6 || t.n === 8 ? '#b93420' : '#1b2250'}>{t.n}</text>
                <text textAnchor="middle" y="13" fontSize="8" fill={t.n === 6 || t.n === 8 ? '#b93420' : '#1b2250'}>{'•'.repeat(6 - Math.abs(7 - t.n))}</text>
              </g>
            )}
            {G.onca === h && (
              <g transform={`translate(${cx + 24} ${cy - 6})`} aria-label="onça">
                {arte('onca') ? <image href={arte('onca')} x="-18" y="-22" width="36" height="44" /> : <><ellipse rx="11" ry="15" fill="#f2b632" stroke="#1b2250" strokeWidth="2.5" /><circle cx="-4" cy="-4" r="2.5" fill="#1b2250" /><circle cx="4" cy="3" r="2.5" fill="#1b2250" /></>}
              </g>
            )}
          </g>
        );
      })}

      {G.pontes?.filter((e) => !G.pa[e]).map((e) => { const c = meio(e); return <line key={e} x1={c.ax} y1={c.ay} x2={c.bx} y2={c.by} stroke="#1d6fb8" strokeWidth="8" strokeDasharray="6 5"><title>Local de ponte</title></line>; })}

      {G.pesqueiros?.map((q) => {
        const [x, y] = P(q.v[1]);
        const d = Math.hypot(x, y) || 1;
        return (
          <g key={q.n}>
            {q.v.map((v) => { const [vx, vy] = P(v); return <line key={v} x1={vx} y1={vy} x2={x + (x / d) * 28} y2={y + (y / d) * 28} stroke="#1d6fb8" strokeWidth="1.5" strokeDasharray="3 3" />; })}
            <ellipse cx={x + (x / d) * 28} cy={y + (y / d) * 28} rx="17" ry="12" fill="#7fb4d6" stroke="#1b2250" strokeWidth="2" />
            <text x={x + (x / d) * 28} y={y + (y / d) * 28 + 4} textAnchor="middle" fontSize="11" fontWeight="800" fill="#1b2250">{q.n}</text>
            <title>Pesqueiro {q.n}</title>
          </g>
        );
      })}

      {G.lago !== undefined && <text x={g.hexes[G.lago].x * E} y={g.hexes[G.lago].y * E + 5} textAnchor="middle" fontSize="13" fontWeight="800" fill="#1b2250">2·3·11·12</text>}
      {G.duplo !== undefined && <text x={g.hexes[G.duplo].x * E} y={g.hexes[G.duplo].y * E + 34} textAnchor="middle" fontSize="11" fontWeight="800" fill="#1b2250">e 2</text>}
      {G.partidas?.map((v) => { const [x, y] = P(v); return <circle key={v} cx={x} cy={y} r="7" fill="#f7f0df" stroke="#8a5a2b" strokeWidth="3"><title>Saída de caravana</title></circle>; })}

      {G.ex && Object.entries(G.ex.cardumes).map(([h, d]) => {
        const c = g.hexes[Number(h)];
        if (G.tiles[Number(h)].t !== 'cardume') return null;
        return <g key={h} transform={`translate(${c.x * E} ${c.y * E})`}><rect x="-12" y="-12" width="24" height="24" rx="5" fill="#f2b632" stroke="#1b2250" strokeWidth="2" /><text textAnchor="middle" y="5" className="ct-ficha" fill="#1b2250">{d}</text>{G.ex!.fardos.includes(Number(h)) && <text textAnchor="middle" y="34" fontSize="18">🐟</text>}<title>Cardume {d}</title></g>;
      })}
      {G.ex && Object.entries(G.ex.fazendas).map(([h, f]) => {
        const c = g.hexes[Number(h)];
        if (G.tiles[Number(h)].t !== 'fazenda') return null;
        const rotulo = f.bonus === 'vento' ? '+1 passo' : f.bonus === 'ouro' ? 'troca ouro' : `pirata ${f.dado}`;
        return <g key={h} transform={`translate(${c.x * E} ${c.y * E})`} fontWeight="800" textAnchor="middle"><text y="-6" fontSize="11" fill="#fffdf7">{rotulo}</text><text y="14" fontSize="13" fill="#fffdf7">{'●'.repeat(f.sacos)}</text><title>Especiarias: {rotulo}</title></g>;
      })}
      {G.ex && Object.entries(G.ex.covis).map(([h, k]) => {
        const c = g.hexes[Number(h)];
        const n = Object.values(k.trip).reduce((a, b) => a + b, 0);
        return <g key={h} transform={`translate(${c.x * E} ${c.y * E})`}><circle r="17" fill={k.tomado ? '#fffdf7' : '#1b2250'} stroke="#f2b632" strokeWidth="3" /><text textAnchor="middle" y="5" className="ct-ficha" fill={k.tomado ? '#1b2250' : '#fffdf7'}>{k.tomado ? k.n : `${n}/3`}</text><title>{k.tomado ? `Garimpo ${k.n}` : `Covil pirata com ${n} de 3 tripulantes`}</title></g>;
      })}
      {G.ex && G.tiles[G.ex.conselho].t === 'conselho' && <text x={g.hexes[G.ex.conselho].x * E} y={g.hexes[G.ex.conselho].y * E + 8} textAnchor="middle" fontSize="28">⚓<title>Conselho</title></text>}
      {G.ex?.navios.map((nv) => {
        const c = meio(nv.e);
        const outro = G.ex!.navios.some((o) => o.e === nv.e && o.id < nv.id);
        return (
          <g key={nv.id} transform={`translate(${c.x + (outro ? 9 : 0)} ${c.y + (outro ? 9 : 0)})`}>
            <path d="M-15 0H15L9 10H-9Z" fill={corDe(nv.p)} stroke="#1b2250" strokeWidth="2.5" strokeLinejoin="round" />
            <text y="-3" textAnchor="middle" fontSize="10" fontWeight="800" fill="#1b2250" stroke="#fffdf7" strokeWidth="3" paintOrder="stroke">{nv.id} {nv.carga.map((x) => ({ colono: 'C', tripulante: 't', peixe: 'P', especiaria: 'e' })[x]).join('')}</text>
            <title>Navio {nv.id} de {nome(nv.p)}: {nv.carga.join(', ') || 'vazio'}</title>
          </g>
        );
      })}

      {G.portos.map((p) => {
        const c = meio(p.e);
        const len = Math.hypot(c.x, c.y) || 1;
        // Marcador para fora da ilha, a partir do hex de terra da aresta.
        const terra = g.arestas[p.e].hexes.find((h) => G.tiles[h].t !== 'mar')!;
        let dx = c.x - g.hexes[terra].x * E;
        let dy = c.y - g.hexes[terra].y * E;
        const d = Math.hypot(dx, dy) || len;
        dx /= d;
        dy /= d;
        const px = c.x + dx * 24;
        const py = c.y + dy * 24;
        return (
          <g key={p.e} className="ct-porto">
            <path d={`M${c.ax} ${c.ay}L${px} ${py}L${c.bx} ${c.by}`} fill="none" stroke="#1b2250" strokeWidth="1.5" strokeDasharray="3 3" />
            <circle cx={px} cy={py} r="13" fill={p.t === '3' ? '#fffdf7' : RECURSO_INFO[p.t].cor} stroke="#1b2250" strokeWidth="2" />
            <text x={px} y={py + 4} textAnchor="middle" fontSize="10" fontWeight="800" fill="#1b2250">{p.t === '3' ? '3:1' : '2:1'}</text>
            <title>{p.t === '3' ? 'Porto 3:1' : `Porto 2:1 de ${RECURSO_INFO[p.t].nome}`}</title>
          </g>
        );
      })}

      {G.camelos && Object.keys(G.camelos).map((e) => {
        const c = meio(Number(e));
        return (
          <g key={e} transform={`translate(${c.x} ${c.y})`}>
            <path d="M-9 8V1C-9-4-5-4-4-1-3-9 3-9 4-1L7-7 11-7V-4L8-3 6 3V8H3V4H-5V8Z" transform="translate(0 -9)" fill="#c89054" stroke="#1b2250" strokeWidth="1.8" strokeLinejoin="round" />
            <title>Camelo</title>
          </g>
        );
      })}

      {G.pirata !== null && (
        <g transform={`translate(${g.hexes[G.pirata].x * E} ${g.hexes[G.pirata].y * E})`} aria-label="navio pirata">
          <path d="M-20 6H20L12 18H-12Z" fill="#1b2250" /><path d="M-1 6V-20L-16 2Z" fill="#1b2250" /><path d="M2 2V-16L14 2Z" fill="#4a5076" />
        </g>
      )}

      {Object.entries(G.pa).map(([e, a]) => {
        const c = meio(Number(e));
        const f = 0.16;
        const l = { x1: c.ax + (c.bx - c.ax) * f, y1: c.ay + (c.by - c.ay) * f, x2: c.bx - (c.bx - c.ax) * f, y2: c.by - (c.by - c.ay) * f };
        return (
          <g key={e}>
            <line {...l} stroke="#1b2250" strokeWidth="11" strokeLinecap="round" />
            <line {...l} stroke={corDe(a.p)} strokeWidth="7" strokeLinecap="round" />
            {a.k === 'navio' && <path transform={`translate(${c.x} ${c.y})`} d="M-11 0H11L6 8H-6ZM0 -1V-17L-10 -3Z" fill={corDe(a.p)} stroke="#1b2250" strokeWidth="2" strokeLinejoin="round" />}
            {a.k === 'ponte' && <line {...l} stroke="#f7f0df" strokeWidth="2" strokeDasharray="4 4" />}
            <title>{{ navio: 'Navio', ponte: 'Ponte', estrada: 'Estrada' }[a.k]} de {nome(a.p)}</title>
          </g>
        );
      })}

      {G.mascate && (
        <g transform={`translate(${g.hexes[G.mascate.h].x * E - 26} ${g.hexes[G.mascate.h].y * E - 4})`} aria-label={`mascate de ${nome(G.mascate.p)}`}>
          <path d="M-9 14V-2L0-14 9-2V14Z" fill={corDe(G.mascate.p)} stroke="#1b2250" strokeWidth="2.5" />
          <text y="10" textAnchor="middle" fontSize="11" fontWeight="800" fill="#1b2250">$</text>
        </g>
      )}

      {Object.entries(G.cav).map(([v, k]) => {
        const [x, y] = P(Number(v));
        return (
          <g key={v} transform={`translate(${x} ${y})`}>
            <circle r="12" fill={k.ativo ? corDe(k.p) : '#fffdf7'} stroke={k.ativo ? '#1b2250' : corDe(k.p)} strokeWidth="4" />
            <text y="4" textAnchor="middle" fontSize="12" fontWeight="800" fill="#1b2250" stroke="#fffdf7" strokeWidth="3" paintOrder="stroke">{'I'.repeat(k.n)}</text>
            <title>Cavaleiro de força {k.n} de {nome(k.p)}, {k.ativo ? 'ativo' : 'parado'}</title>
          </g>
        );
      })}

      {Object.entries(G.pv).map(([v, c]) => {
        const [x, y] = P(Number(v));
        const metro = Object.values(G.metro).some((m) => m?.v === Number(v));
        return (
          <g key={v} transform={`translate(${x} ${y})`}>
            {c.muralha && <circle r="19" fill="none" stroke="#1b2250" strokeWidth="4" strokeDasharray="7 4" />}
            {metro && <path d="M-9-13L-9-23 -4-18 0-26 4-18 9-23 9-13Z" fill="#f2b632" stroke="#1b2250" strokeWidth="2" />}
            <path d={c.k === 'vila' ? 'M-10 9V-3L0-12 10-3V9Z' : 'M-15 11V-3L-7-11 1-3H15V11Z'} fill={corDe(c.p)} stroke="#1b2250" strokeWidth="2.5" strokeLinejoin="round" />
            <text y="7" textAnchor="middle" fontSize="9" fontWeight="800" fill={corDe(c.p) === '#fffdf7' || corDe(c.p) === '#f28c28' ? '#1b2250' : '#fff'}>{[...nome(c.p)][0]?.toUpperCase()}</text>
            <title>{c.k === 'vila' ? 'Vila' : G.ex ? 'Porto' : 'Cidade'} de {nome(c.p)}{G.ex?.carga[Number(v)]?.length ? `: ${G.ex.carga[Number(v)].join(', ')}` : ''}</title>
          </g>
        );
      })}

      {alvos.h?.map((h) => <circle key={h} className="ct-alvo" cx={g.hexes[h].x * E} cy={g.hexes[h].y * E} r="24" aria-label={`Escolher ${NOME_TERRENO[G.tiles[h].t]} ${G.tiles[h].n || ''}`} {...ativar(() => aoTocar('h', h))} />)}
      {alvos.e?.map((e) => { const c = meio(e); return <circle key={e} className="ct-alvo" cx={c.x} cy={c.y} r="10" aria-label={`Escolher caminho ${e}`} {...ativar(() => aoTocar('e', e))} />; })}
      {alvos.v?.map((v) => { const [x, y] = P(v); return <circle key={v} className="ct-alvo" cx={x} cy={y} r="13" aria-label={`Escolher ponto ${g.verts[v].hexes.map((h) => `${NOME_TERRENO[G.tiles[h].t]} ${G.tiles[h].n || ''}`).join(', ')}`} {...ativar(() => aoTocar('v', v))} />; })}
    </svg>
  );
}

export type Extra = ReactNode;
