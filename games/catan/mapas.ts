import { geo, linhas, type Coord } from './geo';
import { RECURSOS, type Porto, type Terreno, type Tile } from './estado';

export type Misturar = <T>(a: T[]) => T[];

const rep = <T,>(x: T, n: number): T[] => Array(n).fill(x);

export const TERRENOS_BASE: Terreno[] = [
  ...rep<Terreno>('mata', 4), ...rep<Terreno>('pasto', 4), ...rep<Terreno>('roca', 4),
  ...rep<Terreno>('barreiro', 3), ...rep<Terreno>('serra', 3), 'sertao',
];
export const FICHAS_BASE = [2, 3, 3, 4, 4, 5, 5, 6, 6, 8, 8, 9, 9, 10, 10, 11, 11, 12];
export const PORTOS_BASE: Porto['t'][] = [...rep<Porto['t']>('3', 4), ...RECURSOS];

// Extensao 5-6: +2 mata, pasto, roca, barreiro, serra e +1 sertao; 28 fichas; 11 portos.
export const TERRENOS_56: Terreno[] = [...TERRENOS_BASE, 'mata', 'mata', 'pasto', 'pasto', 'roca', 'roca', 'barreiro', 'barreiro', 'serra', 'serra', 'sertao'];
export const FICHAS_56 = [2, 2, 12, 12, ...[3, 4, 5, 6, 8, 9, 10, 11].flatMap((n) => [n, n, n])];
export const PORTOS_56: Porto['t'][] = [...PORTOS_BASE, '3', 'la'];

/** Embaralhador com semente fixa (mapas "de estreia"). */
export function fixo(semente: number): Misturar {
  let s = semente;
  return <T,>(a: T[]) => {
    const b = [...a];
    for (let i = b.length - 1; i > 0; i--) {
      s = (s * 48271) % 2147483647;
      const j = s % (i + 1);
      [b[i], b[j]] = [b[j], b[i]];
    }
    return b;
  };
}

export const vermelho = (n: number) => n === 6 || n === 8;

/** Fichas em ordem aleatoria sem 6/8 vizinhos (almanaque). `fixos` = hexes sem ficha. */
export function distribuirFichas(coords: Coord[], terrenos: Terreno[], fichas: number[], misturar: Misturar): Tile[] {
  const g = geo(coords);
  const semFicha = (t: Terreno) => t === 'sertao' || t === 'mar' || t === 'nevoa';
  for (let tentativa = 0; ; tentativa++) {
    const fila = misturar(fichas);
    let i = 0;
    const n = terrenos.map((t) => (semFicha(t) ? 0 : fila[i++] ?? 0));
    const ruim = g.hexes.some((h, a) => vermelho(n[a]) && h.viz.some((b) => vermelho(n[b])));
    if (!ruim || tentativa > 500) return coords.map((c, a) => ({ q: c.q, r: c.r, t: terrenos[a], n: n[a] }));
  }
}

/** Portos espacados pela costa (arestas com um so hex de terra), sem dividir intersecao. */
export function distribuirPortos(tiles: Tile[], tipos: Porto['t'][]): Porto[] {
  const g = geo(tiles);
  const terra = (h: number) => tiles[h].t !== 'mar' && tiles[h].t !== 'nevoa';
  const costa = g.arestas
    .map((a, e) => ({ a, e }))
    .filter(({ a }) => a.hexes.filter(terra).length === 1)
    .map(({ a, e }) => ({ e, ang: Math.atan2((g.verts[a.a].y + g.verts[a.b].y) / 2, (g.verts[a.a].x + g.verts[a.b].x) / 2) }))
    .sort((x, y) => x.ang - y.ang);
  const usados = new Set<number>();
  const out: Porto[] = [];
  const passo = costa.length / tipos.length;
  tipos.forEach((t, i) => {
    for (let d = 0; d < costa.length; d++) {
      const { e } = costa[(Math.floor(i * passo) + d) % costa.length];
      const { a, b } = g.arestas[e];
      if (usados.has(a) || usados.has(b)) continue;
      usados.add(a).add(b);
      out.push({ e, t });
      return;
    }
  });
  return out;
}

export interface Mapa { tiles: Tile[]; portos: Porto[] }

/** Tabuleiro proprio e fixo para a primeira partida. */
function primeira(): Mapa {
  const c = linhas([3, 4, 5, 4, 3]);
  const lista: [Terreno, number][] = [
    ['serra', 10], ['pasto', 2], ['mata', 9],
    ['roca', 12], ['barreiro', 6], ['pasto', 4], ['barreiro', 10],
    ['roca', 9], ['mata', 11], ['sertao', 0], ['mata', 3], ['serra', 8],
    ['mata', 8], ['serra', 3], ['roca', 4], ['pasto', 5],
    ['barreiro', 5], ['roca', 6], ['pasto', 11],
  ];
  const tiles = c.map((x, i) => ({ q: x.q, r: x.r, t: lista[i][0], n: lista[i][1] }));
  return { tiles, portos: distribuirPortos(tiles, ['3', 'trigo', 'ferro', '3', 'la', '3', 'barro', 'madeira', '3']) };
}

export function mapaBase(tipo: 'sorteado' | 'primeira', misturar: Misturar, grande = false): Mapa {
  if (tipo === 'primeira' && !grande) return primeira();
  const m = tipo === 'primeira' ? fixo(1234) : misturar;
  const c = linhas(grande ? [3, 4, 5, 6, 5, 4, 3] : [3, 4, 5, 4, 3]);
  const tiles = distribuirFichas(c, m(grande ? TERRENOS_56 : TERRENOS_BASE), grande ? FICHAS_56 : FICHAS_BASE, m);
  return { tiles, portos: distribuirPortos(tiles, m(grande ? PORTOS_56 : PORTOS_BASE)) };
}
