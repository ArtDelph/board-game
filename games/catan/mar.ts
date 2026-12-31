// Navegadores: mapas proprios (mecanica dos cenarios basicos do manual).
import { geo, type Coord } from './geo';
import type { Terreno, Tile } from './estado';
import { FICHAS_56, PORTOS_56, distribuirPortos, mapaBase, vermelho, type Misturar } from './mapas';

export type Cenario = 'ilhas' | 'arquipelago' | 'neblina';
export const CENARIOS: Record<Cenario, { nome: string; meta: number; bonus: number }> = {
  ilhas: { nome: 'Novas Margens', meta: 14, bonus: 2 },
  arquipelago: { nome: 'Quatro Ilhas', meta: 13, bonus: 2 },
  neblina: { nome: 'Serração', meta: 12, bonus: 0 },
};

const dist = (a: Coord, b: Coord) => (Math.abs(a.q - b.q) + Math.abs(a.r - b.r) + Math.abs(a.q + a.r - b.q - b.r)) / 2;
const disco = (raio: number) => {
  const out: Coord[] = [];
  for (let r = -raio; r <= raio; r++) for (let q = -raio; q <= raio; q++) if (dist({ q, r }, { q: 0, r: 0 }) <= raio) out.push({ q, r });
  return out;
};
const rep = <T,>(x: T, n: number): T[] => Array(n).fill(x);

export interface MapaMar {
  tiles: Tile[];
  portos: ReturnType<typeof distribuirPortos>;
  pirata: number;
  /** Hexes que permitem vila inicial. */
  inicio: number[];
  nevoa: { t: Terreno; n: number }[];
}

/** Poe fichas nos hexes `quem`, evitando 6/8 vizinhos e vermelho em garimpo. */
function numerar(tiles: Tile[], quem: number[], fichas: number[], misturar: Misturar, proibido: (t: Terreno, n: number) => boolean = () => false) {
  const g = geo(tiles);
  for (let k = 0; ; k++) {
    const fila = misturar(fichas);
    let i = 0;
    for (const h of quem) tiles[h].n = tiles[h].t === 'sertao' || tiles[h].t === 'mar' ? 0 : fila[i++ % fila.length];
    const ruim = quem.some((h) => {
      const n = tiles[h].n;
      return n && (proibido(tiles[h].t, n) || (vermelho(n) && (tiles[h].t === 'ouro' || g.hexes[h].viz.some((o) => vermelho(tiles[o].n)))));
    });
    if (!ruim || k > 2000) return;
  }
}

/** `grande` = mesa de 5-6: tabuleiro de raio 5. */
export function mapaMar(cenario: Cenario, misturar: Misturar, grande = false): MapaMar {
  const centro = { q: 0, r: 0 };
  const raio = grande ? 5 : 4;
  const coords = disco(raio);
  const tiles: Tile[] = coords.map((c) => ({ ...c, t: 'mar', n: 0 }));
  const por = (hs: number[], ts: Terreno[]) => hs.forEach((h, i) => (tiles[h].t = ts[i % ts.length]));
  const indices = (f: (c: Coord) => boolean) => coords.map((c, i) => (f(c) ? i : -1)).filter((i) => i >= 0);
  const longe = () => indices((c) => dist(c, centro) === raio).find((h) => tiles[h].t === 'mar')!;

  if (cenario === 'ilhas') {
    const base = mapaBase('sorteado', misturar, grande);
    const principal = base.tiles.map((t) => coords.findIndex((c) => c.q === t.q && c.r === t.r));
    principal.forEach((h, i) => Object.assign(tiles[h], { t: base.tiles[i].t, n: base.tiles[i].n }));
    const g = geo(tiles);
    const anel = indices((c) => dist(c, centro) === raio).sort((a, b) => Math.atan2(g.hexes[a].y, g.hexes[a].x) - Math.atan2(g.hexes[b].y, g.hexes[b].x));
    const ilhotas = [0, 1, 2].flatMap((k) => [0, 1, 2].map((d) => anel[(k * anel.length) / 3 + d]));
    por(ilhotas, misturar<Terreno>(['ouro', 'ouro', 'serra', 'serra', 'barreiro', 'pasto', 'roca', 'mata', 'sertao']));
    numerar(tiles, ilhotas, [2, 3, 4, 5, 9, 10, 11, 8], misturar);
    // Os portos ficam so na ilha principal.
    const portos = distribuirPortos(tiles.map((t, i) => (principal.includes(i) ? t : { ...t, t: 'mar' as Terreno })), base.portos.map((p) => p.t));
    return { tiles, portos, pirata: longe(), inicio: principal, nevoa: [] };
  }

  if (cenario === 'arquipelago') {
    const centros = grande
      ? [{ q: 4, r: 0 }, { q: 0, r: 4 }, { q: -4, r: 4 }, { q: -4, r: 0 }, { q: 0, r: -4 }, { q: 4, r: -4 }]
      : [{ q: -3, r: 1 }, { q: 1, r: -3 }, { q: 3, r: -1 }, { q: -1, r: 3 }];
    const terra = indices((c) => centros.some((o) => dist(c, o) <= 1));
    const k = grande ? 3 : 0;
    por(terra, misturar<Terreno>([...rep<Terreno>('mata', 6 + k), ...rep<Terreno>('pasto', 6 + k), ...rep<Terreno>('roca', 6 + k), ...rep<Terreno>('barreiro', 5 + (grande ? 1 : 0)), ...rep<Terreno>('serra', 5 + (grande ? 2 : 0))]));
    numerar(tiles, terra, FICHAS_56, misturar, (t, n) => (t === 'mata' || t === 'pasto') && [2, 3, 11, 12].includes(n));
    return { tiles, portos: distribuirPortos(tiles, misturar(PORTOS_56).slice(0, grande ? 11 : 9)), pirata: indices((c) => dist(c, centro) === 0)[0], inicio: terra, nevoa: [] };
  }

  // neblina: duas costas conhecidas, faixa de mar e terras escondidas no meio.
  const u = (c: Coord) => c.q + c.r / 2;
  const casa = indices((c) => Math.abs(u(c)) >= (grande ? 3 : 2.5));
  const veu = indices((c) => Math.abs(u(c)) <= (grande ? 1.5 : 1));
  const terras = misturar<Terreno>([...rep<Terreno>('mata', 5), ...rep<Terreno>('pasto', 5), ...rep<Terreno>('roca', 5), ...rep<Terreno>('barreiro', 4), ...rep<Terreno>('serra', 4), 'sertao', 'sertao']);
  por(casa, terras);
  numerar(tiles, casa, [2, 3, 4, 4, 5, 5, 6, 6, 8, 8, 9, 9, 10, 10, 11, 12, 3, 11], misturar);
  veu.forEach((h) => (tiles[h].t = 'nevoa'));
  const escondidos = misturar<Terreno>([...rep<Terreno>('mar', Math.ceil(veu.length * 0.35)), 'ouro', 'ouro', 'serra', 'barreiro', 'roca', 'mata', 'pasto', 'roca', 'mata', 'pasto', ...(grande ? (['serra', 'barreiro', 'roca', 'mata', 'pasto', 'mar', 'mar'] as Terreno[]) : [])]).slice(0, veu.length);
  while (escondidos.length < veu.length) escondidos.push('mar');
  const fichas = misturar([3, 4, 5, 6, 8, 9, 10, 11, 2, 12, 4, 10, 5, 9]);
  let i = 0;
  const nevoa = escondidos.map((t) => ({ t, n: t === 'mar' || t === 'sertao' ? 0 : fichas[i++ % fichas.length] }));
  // Ouro nao fica com 6/8.
  for (const x of nevoa) if (x.t === 'ouro' && vermelho(x.n)) x.n = x.n === 6 ? 5 : 9;
  const nasCasas = tiles.map((t) => (t.t === 'nevoa' ? { ...t, t: 'mar' as Terreno } : t));
  return { tiles, portos: distribuirPortos(nasCasas, misturar(PORTOS_56).slice(0, grande ? 11 : 9)), pirata: indices((c) => Math.abs(u(c)) === 2)[0], inicio: casa, nevoa };
}

/** Componentes de terra: id da ilha por hex (-1 = mar/neblina). */
export function ilhas(tiles: Tile[]): number[] {
  const g = geo(tiles);
  const id = tiles.map(() => -1);
  const terra = (h: number) => tiles[h].t !== 'mar' && tiles[h].t !== 'nevoa';
  let n = 0;
  tiles.forEach((_, h) => {
    if (id[h] >= 0 || !terra(h)) return;
    const fila = [h];
    id[h] = n;
    while (fila.length) for (const o of g.hexes[fila.pop()!].viz) if (id[o] < 0 && terra(o)) { id[o] = n; fila.push(o); }
    n++;
  });
  return id;
}
