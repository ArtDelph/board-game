// Mapa da Viação: cidades, linhas (rotas), bilhetes e a posição dos nomes. Coordenadas no viewBox L x A.
export const L = 1040, A = 980;
export const CORES = ['vermelho', 'azul', 'verde', 'amarelo', 'rosa', 'grafite'] as const;
/** Carta curinga (passe livre). */
export const LIVRE = 6;
export const NOME_COR = [...CORES, 'passe livre'];
export const SIMBOLO = ['▲', '●', '■', '◆', '♥', '✚', '★'];
export const PAPEL_COR = ['#e4735f', '#6fa3d8', '#8fbe6a', '#f2c24b', '#ec9fc0', '#9aa0b4', '#fffdf7'];

export const CIDADES: [string, number, number][] = [
  ['Boa Vista', 300, 70], ['Macapá', 580, 90], ['Manaus', 260, 220], ['Belém', 640, 190], ['São Luís', 760, 230],
  ['Fortaleza', 900, 250], ['Natal', 960, 345], ['Recife', 950, 465], ['Salvador', 845, 580], ['Teresina', 770, 335],
  ['Palmas', 610, 400], ['Santarém', 450, 210], ['Porto Velho', 220, 385], ['Rio Branco', 80, 350], ['Cuiabá', 390, 500],
  ['Brasília', 620, 530], ['Campo Grande', 410, 660], ['BH', 715, 660], ['Vitória', 865, 700], ['Rio de Janeiro', 765, 790],
  ['São Paulo', 610, 755], ['Curitiba', 525, 835], ['Florianópolis', 590, 915], ['Porto Alegre', 440, 930], ['Foz do Iguaçu', 355, 805],
  ['Goiânia', 525, 580], ['Petrolina', 790, 450],
];

// [cidade, cidade, cor] (cor -1 = qualquer cor, desde que todas iguais)
const LINHAS: [number, number, number][] = [
  [0, 2, 0], [0, 1, 1], [1, 3, 2], [1, 11, -1], [2, 11, 3], [2, 12, 4], [2, 13, 5], [11, 3, 0], [11, 14, 1], [11, 10, 2],
  [13, 12, -1], [12, 14, 3], [3, 4, 4], [3, 10, 5], [4, 5, 0], [4, 9, -1], [9, 5, 1], [9, 10, 3], [9, 26, -1], [5, 6, 2],
  [6, 7, 5], [5, 26, 4], [7, 26, 0], [7, 8, 1], [26, 8, -1], [26, 10, 2], [10, 15, -1], [8, 15, 3], [14, 25, 4], [14, 16, 5],
  [14, 10, 0], [25, 15, -1], [25, 16, 1], [25, 17, 5], [25, 20, 2], [15, 17, 4], [8, 17, 0], [8, 18, 5], [17, 18, -1], [17, 19, 3],
  [17, 20, 1], [18, 19, 4], [19, 20, -1], [20, 16, 3], [20, 21, 0], [16, 24, 2], [24, 21, -1], [24, 23, 4], [21, 22, 5], [22, 23, -1],
];
const dist = (a: number, b: number) => Math.hypot(CIDADES[a][1] - CIDADES[b][1], CIDADES[a][2] - CIDADES[b][2]);
export interface Rota { a: number; b: number; cor: number; n: number }
export const ROTAS: Rota[] = LINHAS.map(([a, b, cor]) => ({ a, b, cor, n: Math.min(5, Math.max(1, Math.round(dist(a, b) / 72))) }));
export const VALOR = [0, 2, 3, 5, 8, 12];

function menorCaminho(de: number, ate: number) {
  const d = CIDADES.map(() => Infinity);
  d[de] = 0;
  for (let i = 0; i < CIDADES.length; i++) for (const r of ROTAS) {
    d[r.b] = Math.min(d[r.b], d[r.a] + r.n);
    d[r.a] = Math.min(d[r.a], d[r.b] + r.n);
  }
  return d[ate];
}
const PARES: [number, number][] = [
  [0, 3], [0, 14], [2, 5], [2, 15], [13, 10], [13, 20], [12, 9], [1, 15], [1, 7], [11, 17],
  [3, 8], [3, 20], [4, 7], [5, 8], [5, 17], [6, 9], [6, 15], [7, 19], [8, 16], [10, 18],
  [14, 19], [14, 23], [16, 8], [24, 19], [24, 15], [23, 20], [22, 17], [21, 26], [18, 25], [12, 21],
];
export const BILHETES = PARES.map(([a, b]) => ({ a, b, v: menorCaminho(a, b) }));
export const nomeBilhete = (i: number) => `${CIDADES[BILHETES[i].a][0]} – ${CIDADES[BILHETES[i].b][0]}`;

/** As cidades `a` e `b` estão ligadas pelas rotas dadas? */
export function ligadas(a: number, b: number, rotas: number[]) {
  const visto = new Set([a]);
  for (let mudou = true; mudou;) {
    mudou = false;
    for (const i of rotas) {
      const r = ROTAS[i];
      if (visto.has(r.a) !== visto.has(r.b)) { visto.add(r.a).add(r.b); mudou = true; }
    }
  }
  return visto.has(b);
}

// Desenho: cada linha recua das cidades o bastante para não encostar na vizinha que sai da mesma cidade.
export const MEIA = 7;
const angulo = (de: number, para: number) => Math.atan2(CIDADES[para][2] - CIDADES[de][2], CIDADES[para][1] - CIDADES[de][1]);
function recuo(i: number, cidade: number, outra: number) {
  let r = 13;
  ROTAS.forEach((s, j) => {
    if (j === i || (s.a !== cidade && s.b !== cidade)) return;
    const d = Math.abs(angulo(cidade, outra) - angulo(cidade, s.a === cidade ? s.b : s.a));
    const t = Math.min(d, 2 * Math.PI - d);
    if (t < Math.PI) r = Math.max(r, MEIA / Math.tan(t / 2) + 2);
  });
  return r;
}
/** Onde começa e acaba o desenho de cada linha, medido a partir da cidade `a`. */
export const TRACOS = ROTAS.map((r, i) => ({ ini: recuo(i, r.a, r.b), fim: dist(r.a, r.b) - recuo(i, r.b, r.a) }));

// Nomes: cada um vai para a primeira posição em volta da cidade que não bate em nada.
export interface Caixa { x: number; y: number; w: number; h: number }
export const noSegmento = (c: Caixa, r: Rota, folga = 9) => {
  const [, x1, y1] = CIDADES[r.a], [, x2, y2] = CIDADES[r.b];
  for (let t = 0; t <= 1; t += 0.01) {
    const x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t;
    if (x > c.x - folga && x < c.x + c.w + folga && y > c.y - folga && y < c.y + c.h + folga) return true;
  }
  return false;
};
export const batem = (p: Caixa, q: Caixa) => p.x < q.x + q.w && q.x < p.x + p.w && p.y < q.y + q.h && q.y < p.y + p.h;
export const RAIO = 11;
export const caixaCidade = (i: number): Caixa => ({ x: CIDADES[i][1] - RAIO, y: CIDADES[i][2] - RAIO, w: RAIO * 2, h: RAIO * 2 });

export const ROTULOS: (Caixa & { livre: boolean })[] = [];
CIDADES.forEach(([nome, x, y]) => {
  const w = nome.length * 9 + 4, h = 19;
  const opcoes: [number, number][] = [];
  // Voltas cada vez maiores em torno da cidade.
  for (const d of [14, 18, 24, 30, 36, 44, 52]) for (let g = 0; g < 360; g += 15) {
    const c = Math.cos((g * Math.PI) / 180), s = Math.sin((g * Math.PI) / 180);
    opcoes.push([Math.round(c * (d + w / 2) - w / 2), Math.round(s * (d + h / 2) - h / 2)]);
  }
  const livre = ([dx, dy]: [number, number]) => {
    const c = { x: x + dx, y: y + dy, w, h };
    return c.x >= 0 && c.y >= 0 && c.x + w <= L && c.y + h <= A && !ROTAS.some((r) => noSegmento(c, r))
      && !CIDADES.some((_, j) => batem(c, caixaCidade(j))) && !ROTULOS.some((o) => batem(c, o));
  };
  const achou = opcoes.find(livre);
  const [dx, dy] = achou ?? opcoes[0];
  ROTULOS.push({ x: x + dx, y: y + dy, w, h, livre: !!achou });
});
