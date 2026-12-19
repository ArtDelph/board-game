// Motor de xadrez puro. Casas: indice r*8+c, r=0 e a 8a fileira (topo, lado das pretas).
export type Cor = 'w' | 'b';
export type Peca = string; // 'wP', 'bK', ...
export interface Estado {
  tab: (Peca | null)[];
  vez: Cor;
  roque: { wK: boolean; wQ: boolean; bK: boolean; bQ: boolean };
  ep: number | null;
  meio: number;
  ultimo: [number, number] | null;
}
export interface Lance { de: number; para: number; promo?: 'Q' | 'R' | 'B' | 'N'; roque?: boolean; ep?: boolean }

export const inicial = (): Estado => {
  const tab: (Peca | null)[] = Array(64).fill(null);
  const fundo = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];
  for (let c = 0; c < 8; c++) {
    tab[c] = 'b' + fundo[c]; tab[8 + c] = 'bP';
    tab[48 + c] = 'wP'; tab[56 + c] = 'w' + fundo[c];
  }
  return { tab, vez: 'w', roque: { wK: true, wQ: true, bK: true, bQ: true }, ep: null, meio: 0, ultimo: null };
};

const cor = (p: Peca) => p[0] as Cor;
const tipo = (p: Peca) => p[1];
const dentro = (r: number, c: number) => r >= 0 && r < 8 && c >= 0 && c < 8;
const CAV = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
const REI = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
const DIAG = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const RETA = [[-1, 0], [1, 0], [0, -1], [0, 1]];

export function atacada(tab: (Peca | null)[], sq: number, por: Cor): boolean {
  const r = sq >> 3, c = sq & 7;
  const dp = por === 'w' ? 1 : -1; // peao atacante fica uma fileira "atras" do alvo
  for (const dc of [-1, 1]) if (dentro(r + dp, c + dc) && tab[(r + dp) * 8 + c + dc] === por + 'P') return true;
  for (const [dr, dc] of CAV) if (dentro(r + dr, c + dc) && tab[(r + dr) * 8 + c + dc] === por + 'N') return true;
  for (const [dr, dc] of REI) if (dentro(r + dr, c + dc) && tab[(r + dr) * 8 + c + dc] === por + 'K') return true;
  for (const [dirs, tipos] of [[DIAG, 'BQ'], [RETA, 'RQ']] as const) {
    for (const [dr, dc] of dirs) {
      for (let rr = r + dr, cc = c + dc; dentro(rr, cc); rr += dr, cc += dc) {
        const p = tab[rr * 8 + cc];
        if (p) { if (cor(p) === por && tipos.includes(tipo(p))) return true; break; }
      }
    }
  }
  return false;
}

const reiDe = (tab: (Peca | null)[], v: Cor) => tab.indexOf(v + 'K');

function pseudo(e: Estado, de: number): Lance[] {
  const p = e.tab[de]!, v = cor(p), t = tipo(p), r = de >> 3, c = de & 7, out: Lance[] = [];
  const inimigo = (q: Peca | null) => !!q && cor(q) !== v;
  if (t === 'P') {
    const d = v === 'w' ? -1 : 1, ini = v === 'w' ? 6 : 1, fim = v === 'w' ? 0 : 7;
    const add = (para: number, extra?: Partial<Lance>) => {
      if (para >> 3 === fim) for (const promo of ['Q', 'R', 'B', 'N'] as const) out.push({ de, para, promo });
      else out.push({ de, para, ...extra });
    };
    if (dentro(r + d, c) && !e.tab[(r + d) * 8 + c]) {
      add((r + d) * 8 + c);
      if (r === ini && !e.tab[(r + 2 * d) * 8 + c]) out.push({ de, para: (r + 2 * d) * 8 + c });
    }
    for (const dc of [-1, 1]) {
      if (!dentro(r + d, c + dc)) continue;
      const para = (r + d) * 8 + c + dc;
      if (inimigo(e.tab[para])) add(para);
      else if (para === e.ep) out.push({ de, para, ep: true });
    }
  } else if (t === 'N' || t === 'K') {
    for (const [dr, dc] of t === 'N' ? CAV : REI) {
      if (!dentro(r + dr, c + dc)) continue;
      const q = e.tab[(r + dr) * 8 + c + dc];
      if (!q || inimigo(q)) out.push({ de, para: (r + dr) * 8 + c + dc });
    }
    if (t === 'K') {
      const base = v === 'w' ? 56 : 0, adv: Cor = v === 'w' ? 'b' : 'w';
      if (de === base + 4 && !atacada(e.tab, de, adv)) {
        const tb = e.tab;
        if (e.roque[(v + 'K') as 'wK'] && tb[base + 7] === v + 'R' && !tb[base + 5] && !tb[base + 6] &&
          !atacada(tb, base + 5, adv) && !atacada(tb, base + 6, adv)) out.push({ de, para: base + 6, roque: true });
        if (e.roque[(v + 'Q') as 'wQ'] && tb[base] === v + 'R' && !tb[base + 1] && !tb[base + 2] && !tb[base + 3] &&
          !atacada(tb, base + 3, adv) && !atacada(tb, base + 2, adv)) out.push({ de, para: base + 2, roque: true });
      }
    }
  } else {
    const dirs = t === 'B' ? DIAG : t === 'R' ? RETA : [...DIAG, ...RETA];
    for (const [dr, dc] of dirs) {
      for (let rr = r + dr, cc = c + dc; dentro(rr, cc); rr += dr, cc += dc) {
        const q = e.tab[rr * 8 + cc];
        if (!q) out.push({ de, para: rr * 8 + cc });
        else { if (inimigo(q)) out.push({ de, para: rr * 8 + cc }); break; }
      }
    }
  }
  return out;
}

export function aplicar(e: Estado, m: Lance): Estado {
  const tab = e.tab.slice(), p = tab[m.de]!, v = cor(p), alvo = tab[m.para];
  const roque = { ...e.roque };
  tab[m.para] = m.promo ? v + m.promo : p;
  tab[m.de] = null;
  if (m.ep) tab[(m.de >> 3) * 8 + (m.para & 7)] = null;
  if (m.roque) {
    const base = v === 'w' ? 56 : 0;
    if (m.para === base + 6) { tab[base + 5] = tab[base + 7]; tab[base + 7] = null; }
    else { tab[base + 3] = tab[base]; tab[base] = null; }
  }
  if (tipo(p) === 'K') { roque[(v + 'K') as 'wK'] = false; roque[(v + 'Q') as 'wQ'] = false; }
  for (const [sq, k] of [[56, 'wQ'], [63, 'wK'], [0, 'bQ'], [7, 'bK']] as const) if (m.de === sq || m.para === sq) roque[k] = false;
  const duplo = tipo(p) === 'P' && Math.abs((m.para >> 3) - (m.de >> 3)) === 2;
  return {
    tab, vez: v === 'w' ? 'b' : 'w', roque,
    ep: duplo ? (m.de + m.para) / 2 : null,
    meio: tipo(p) === 'P' || alvo || m.ep ? 0 : e.meio + 1,
    ultimo: [m.de, m.para],
  };
}

export const emXeque = (e: Estado) => atacada(e.tab, reiDe(e.tab, e.vez), e.vez === 'w' ? 'b' : 'w');

export function legais(e: Estado): Lance[] {
  const out: Lance[] = [], adv: Cor = e.vez === 'w' ? 'b' : 'w';
  for (let i = 0; i < 64; i++) {
    const p = e.tab[i];
    if (!p || cor(p) !== e.vez) continue;
    for (const m of pseudo(e, i)) {
      const n = aplicar(e, m);
      if (!atacada(n.tab, reiDe(n.tab, e.vez), adv)) out.push(m);
    }
  }
  return out;
}

export type Fim = { tipo: 'mate'; vencedor: Cor } | { tipo: 'afogamento' | 'cinquenta' | 'material' };
export function fim(e: Estado): Fim | null {
  if (legais(e).length === 0) return emXeque(e) ? { tipo: 'mate', vencedor: e.vez === 'w' ? 'b' : 'w' } : { tipo: 'afogamento' };
  if (e.meio >= 100) return { tipo: 'cinquenta' };
  const resto = e.tab.filter((p) => p && tipo(p) !== 'K') as Peca[];
  if (resto.length === 0 || (resto.length === 1 && 'BN'.includes(tipo(resto[0])))) return { tipo: 'material' };
  return null;
}
