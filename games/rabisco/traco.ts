// Cada ação de desenho vai ao servidor em um texto curto: [tipo][cor][espessura] + pontos de 4 letras (x e y em base 36).
// n = começa um traço; c = continua o anterior; l = linha; r/R = retângulo (contorno/cheio); e/E = elipse; b = balde.
// O desenho é montado ponto a ponto numa folha interna de 1000x750 (sem o antialias do canvas),
// para o balde dar o mesmo resultado em todos os aparelhos.
export const LARG = 1000, ALT = 750;
export const CORES = ['#1b2250', '#ffffff', '#d8432a', '#f2b632', '#2f8f5b', '#2f74c0', '#7d4fa8', '#8a5a33', '#f29bb0', '#8b93c4'];
export const NOMES_CORES = ['azul-escuro', 'branco', 'vermelho', 'amarelo', 'verde', 'azul', 'roxo', 'marrom', 'rosa', 'cinza'];
export const ESPESSURAS = [6, 14, 34];
export const MAX_PEDACOS = 1500;
/** Cada balde custa uma varredura da folha ao redesenhar. */
export const MAX_BALDES = 60;
export const BRANCO = 1;
const PEDACO = /^(?:[nc]\d[0-2](?:[0-9a-z]{4}){1,120}|[lrReE]\d[0-2](?:[0-9a-z]{4}){2}|b\d0[0-9a-z]{4})$/;

export type Ponto = [number, number];
export type Tipo = 'n' | 'c' | 'l' | 'r' | 'R' | 'e' | 'E' | 'b';
const lim = (v: number, m: number) => Math.min(m, Math.max(0, Math.round(v)));
const b36 = (v: number) => v.toString(36).padStart(2, '0');
const montar = (tipo: Tipo, cor: number, esp: number, pts: Ponto[]) => `${tipo}${cor}${esp}${pts.map(([x, y]) => b36(lim(x, LARG)) + b36(lim(y, ALT))).join('')}`;
export const codificar = (novo: boolean, cor: number, esp: number, pts: Ponto[]) => montar(novo ? 'n' : 'c', cor, esp, pts);
export const figura = (tipo: 'l' | 'r' | 'R' | 'e' | 'E', cor: number, esp: number, a: Ponto, b: Ponto) => montar(tipo, cor, esp, [a, b]);
export const balde = (cor: number, p: Ponto) => montar('b', cor, 0, [p]);
export const pedacoOk = (s: unknown): s is string => typeof s === 'string' && s.length <= 483 && PEDACO.test(s);
export function decodificar(s: string) {
  const pts: Ponto[] = [];
  for (let i = 3; i < s.length; i += 4) pts.push([lim(parseInt(s.slice(i, i + 2), 36), LARG), lim(parseInt(s.slice(i + 2, i + 4), 36), ALT)]);
  return { tipo: s[0] as Tipo, cor: Number(s[1]), esp: ESPESSURAS[Number(s[2])], pts };
}

/** Pinta os pixels da linha `y` com centro entre `x0` e `x1`. */
function faixa(px: Uint8Array, y: number, x0: number, x1: number, cor: number) {
  const a = Math.max(0, Math.ceil(x0 - 0.5)), b = Math.min(LARG - 1, Math.floor(x1 - 0.5));
  if (a <= b) px.fill(cor, y * LARG + a, y * LARG + b + 1);
}
const linhas = (y0: number, y1: number, f: (y: number, cy: number) => void) => {
  for (let y = Math.max(0, Math.floor(y0)); y < Math.min(ALT, Math.ceil(y1)); y++) f(y, y + 0.5);
};
/** Segmento grosso de pontas redondas. */
function segmento(px: Uint8Array, [ax, ay]: Ponto, [bx, by]: Ponto, r: number, cor: number) {
  const dx = bx - ax, dy = by - ay, n = dx * dx + dy * dy;
  const x0 = Math.max(0, Math.floor(Math.min(ax, bx) - r)), x1 = Math.min(LARG - 1, Math.ceil(Math.max(ax, bx) + r));
  linhas(Math.min(ay, by) - r, Math.max(ay, by) + r, (y, cy) => {
    for (let x = x0; x <= x1; x++) {
      const qx = x + 0.5 - ax, qy = cy - ay;
      const t = n ? Math.min(1, Math.max(0, (qx * dx + qy * dy) / n)) : 0;
      const ex = qx - t * dx, ey = qy - t * dy;
      if (ex * ex + ey * ey <= r * r) px[y * LARG + x] = cor;
    }
  });
}
function elipse(px: Uint8Array, [ax, ay]: Ponto, [bx, by]: Ponto, r: number, cor: number, cheia: boolean) {
  const cx = (ax + bx) / 2, cy = (ay + by) / 2, rx = Math.abs(bx - ax) / 2, ry = Math.abs(by - ay) / 2;
  const meia = (dy: number, a: number, b: number) => (a > 0 && b > 0 && Math.abs(dy) < b ? a * Math.sqrt(1 - (dy * dy) / (b * b)) : -1);
  linhas(cy - ry - r, cy + ry + r, (y, meio) => {
    const fora = meia(meio - cy, rx + r, ry + r);
    if (fora < 0) return;
    const dentro = cheia ? -1 : meia(meio - cy, rx - r, ry - r);
    if (dentro < 0) faixa(px, y, cx - fora, cx + fora, cor);
    else { faixa(px, y, cx - fora, cx - dentro, cor); faixa(px, y, cx + dentro, cx + fora, cor); }
  });
}
/** Preenche a área de mesma cor ligada ao ponto (por linhas). */
function encher(px: Uint8Array, [sx, sy]: Ponto, cor: number) {
  const inicio = Math.min(ALT - 1, sy) * LARG + Math.min(LARG - 1, sx);
  const alvo = px[inicio];
  if (alvo === cor) return;
  const fila = [inicio];
  while (fila.length) {
    let i = fila.pop()!;
    if (px[i] !== alvo) continue;
    const base = i - (i % LARG), fim = base + LARG;
    while (i > base && px[i - 1] === alvo) i--;
    let cima = false, baixo = false;
    for (; i < fim && px[i] === alvo; i++) {
      px[i] = cor;
      const c = i >= LARG && px[i - LARG] === alvo, b = i + LARG < px.length && px[i + LARG] === alvo;
      if (c && !cima) fila.push(i - LARG);
      if (b && !baixo) fila.push(i + LARG);
      cima = c; baixo = b;
    }
  }
}

/** A folha: um índice de cor por pixel. */
export class Folha {
  px = new Uint8Array(LARG * ALT).fill(BRANCO);
  /** Fim do último traço à mão, de onde um pedaço "c" continua. */
  ult: Ponto | null = null;
  limpar() { this.px.fill(BRANCO); this.ult = null; }
  copiar(de: Folha) { this.px.set(de.px); this.ult = de.ult; }
  aplicar(s: string) {
    const { tipo, cor, esp, pts } = decodificar(s);
    const r = esp / 2, [a, b] = pts;
    if (tipo === 'n' || tipo === 'c') {
      let ant = tipo === 'c' && this.ult ? this.ult : a;
      for (const p of pts) { segmento(this.px, ant, p, r, cor); ant = p; }
      this.ult = ant;
      return;
    }
    this.ult = null;
    if (tipo === 'b') encher(this.px, a, cor);
    else if (tipo === 'l') segmento(this.px, a, b, r, cor);
    else if (tipo === 'e' || tipo === 'E') elipse(this.px, a, b, r, cor, tipo === 'E');
    else {
      const q: Ponto[] = [a, [b[0], a[1]], b, [a[0], b[1]]];
      q.forEach((p, i) => segmento(this.px, p, q[(i + 1) % 4], r, cor));
      if (tipo === 'R') linhas(Math.min(a[1], b[1]), Math.max(a[1], b[1]), (y) => faixa(this.px, y, Math.min(a[0], b[0]), Math.max(a[0], b[0]), cor));
    }
  }
}
