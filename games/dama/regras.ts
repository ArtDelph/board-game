// Dama brasileira (8x8): captura obrigatoria, para tras tambem, dama voadora, lei da maioria.
// Casas r*8+c; so casas escuras ((r+c) impar). Brancas ('w') embaixo, sobem; pretas ('b') descem. Maiuscula = dama.
export type Cor = 'w' | 'b';
export interface Estado { tab: (string | null)[]; vez: Cor; semProgresso: number; ultimo: number[] | null }
export interface Lance { de: number; caminho: number[]; capt: number[] }

export const inicial = (): Estado => {
  const tab: (string | null)[] = Array(64).fill(null);
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    if ((r + c) % 2 === 0) continue;
    if (r < 3) tab[r * 8 + c] = 'b'; else if (r > 4) tab[r * 8 + c] = 'w';
  }
  return { tab, vez: 'w', semProgresso: 0, ultimo: null };
};

const DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const dentro = (r: number, c: number) => r >= 0 && r < 8 && c >= 0 && c < 8;
const cor = (p: string) => p.toLowerCase() as Cor;
const dama = (p: string) => p !== p.toLowerCase();

function capturas(tab: (string | null)[], de: number): Lance[] {
  const p = tab[de]!, v = cor(p), rei = dama(p), out: Lance[] = [];
  const b = tab.slice(); b[de] = null; // origem fica livre durante a sequencia
  const rec = (pos: number, caminho: number[], capt: number[]) => {
    let achou = false;
    for (const [dr, dc] of DIRS) {
      let r = (pos >> 3) + dr, c = (pos & 7) + dc;
      if (rei) while (dentro(r, c) && !b[r * 8 + c]) { r += dr; c += dc; }
      if (!dentro(r, c)) continue;
      const alvo = r * 8 + c, q = b[alvo];
      if (!q || cor(q) === v || capt.includes(alvo)) continue;
      for (let lr = r + dr, lc = c + dc; dentro(lr, lc) && !b[lr * 8 + lc]; lr += dr, lc += dc) {
        achou = true;
        rec(lr * 8 + lc, [...caminho, lr * 8 + lc], [...capt, alvo]);
        if (!rei) break;
      }
    }
    if (!achou && capt.length) out.push({ de, caminho, capt });
  };
  rec(de, [], []);
  return out;
}

function simples(tab: (string | null)[], de: number): Lance[] {
  const p = tab[de]!, v = cor(p), rei = dama(p), out: Lance[] = [];
  for (const [dr, dc] of DIRS) {
    if (!rei && dr !== (v === 'w' ? -1 : 1)) continue;
    for (let r = (de >> 3) + dr, c = (de & 7) + dc; dentro(r, c) && !tab[r * 8 + c]; r += dr, c += dc) {
      out.push({ de, caminho: [r * 8 + c], capt: [] });
      if (!rei) break;
    }
  }
  return out;
}

export function legais(e: Estado): Lance[] {
  const caps: Lance[] = [], movs: Lance[] = [];
  for (let i = 0; i < 64; i++) {
    const p = e.tab[i];
    if (!p || cor(p) !== e.vez) continue;
    caps.push(...capturas(e.tab, i));
    movs.push(...simples(e.tab, i));
  }
  if (!caps.length) return movs;
  const max = Math.max(...caps.map((l) => l.capt.length));
  return caps.filter((l) => l.capt.length === max);
}

export function aplicar(e: Estado, m: Lance): Estado {
  const tab = e.tab.slice(), p = tab[m.de]!, fimSq = m.caminho[m.caminho.length - 1];
  tab[m.de] = null;
  for (const q of m.capt) tab[q] = null;
  const promove = !dama(p) && (fimSq >> 3) === (cor(p) === 'w' ? 0 : 7);
  tab[fimSq] = promove ? p.toUpperCase() : p;
  const progresso = !dama(p) || m.capt.length > 0;
  return { tab, vez: e.vez === 'w' ? 'b' : 'w', semProgresso: progresso ? 0 : e.semProgresso + 1, ultimo: [m.de, ...m.caminho] };
}

export type Fim = { tipo: 'vitoria'; vencedor: Cor } | { tipo: 'empate' };
export function fim(e: Estado): Fim | null {
  if (legais(e).length === 0) return { tipo: 'vitoria', vencedor: e.vez === 'w' ? 'b' : 'w' };
  if (e.semProgresso >= 40) return { tipo: 'empate' }; // 20 lances de cada lado so com damas, sem captura
  return null;
}
