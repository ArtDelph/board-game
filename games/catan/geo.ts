// Grafo do tabuleiro (hexagonos de ponta para cima, coordenadas axiais q,r).
export interface Coord { q: number; r: number }
export interface GHex { x: number; y: number; v: number[]; e: number[]; viz: number[] }
export interface GVert { x: number; y: number; hexes: number[]; arestas: number[]; adj: number[] }
export interface GAresta { a: number; b: number; hexes: number[] }
export interface Geo { hexes: GHex[]; verts: GVert[]; arestas: GAresta[] }

const R3 = Math.sqrt(3);
const cache = new Map<string, Geo>();

const porArray = new WeakMap<Coord[], Geo>();

/** As coordenadas de um tabuleiro nunca mudam, entao o mesmo array da sempre o mesmo grafo. */
export function geo(tiles: Coord[]): Geo {
  const ja = porArray.get(tiles);
  if (ja) return ja;
  const chave = tiles.map((t) => `${t.q},${t.r}`).join(';');
  const pronto = cache.get(chave);
  if (pronto) {
    porArray.set(tiles, pronto);
    return pronto;
  }

  const verts: GVert[] = [];
  const arestas: GAresta[] = [];
  const vIds = new Map<string, number>();
  const eIds = new Map<string, number>();
  const hexes: GHex[] = tiles.map((t, h) => {
    const x = R3 * (t.q + t.r / 2);
    const y = 1.5 * t.r;
    const v = [0, 1, 2, 3, 4, 5].map((i) => {
      const ang = (Math.PI / 180) * (60 * i - 90);
      const vx = x + Math.cos(ang);
      const vy = y + Math.sin(ang);
      const k = `${Math.round(vx * 100)},${Math.round(vy * 100)}`;
      let id = vIds.get(k);
      if (id === undefined) {
        id = verts.push({ x: vx, y: vy, hexes: [], arestas: [], adj: [] }) - 1;
        vIds.set(k, id);
      }
      verts[id].hexes.push(h);
      return id;
    });
    const e = v.map((a, i) => {
      const b = v[(i + 1) % 6];
      const k = a < b ? `${a}-${b}` : `${b}-${a}`;
      let id = eIds.get(k);
      if (id === undefined) {
        id = arestas.push({ a, b, hexes: [] }) - 1;
        eIds.set(k, id);
        verts[a].arestas.push(id);
        verts[b].arestas.push(id);
        verts[a].adj.push(b);
        verts[b].adj.push(a);
      }
      arestas[id].hexes.push(h);
      return id;
    });
    return { x, y, v, e, viz: [] };
  });
  for (const a of arestas) {
    if (a.hexes.length === 2) {
      const [i, j] = a.hexes;
      hexes[i].viz.push(j);
      hexes[j].viz.push(i);
    }
  }
  const g = { hexes, verts, arestas };
  cache.set(chave, g);
  porArray.set(tiles, g);
  return g;
}

/** Linhas centradas, ex.: [3,4,5,4,3]. */
export function linhas(tamanhos: number[]): Coord[] {
  const meio = (tamanhos.length - 1) / 2;
  const out: Coord[] = [];
  tamanhos.forEach((n, i) => {
    const r = i - Math.floor(meio);
    // x = R3*(q + r/2): centraliza a linha em x = 0 (ou meio passo).
    const q0 = Math.ceil(-(n - 1) / 2 - r / 2);
    for (let k = 0; k < n; k++) out.push({ q: q0 + k, r });
  });
  return out;
}
