// Um traço vai ao servidor em pedaços curtos de texto: [n|c][cor][espessura] + pontos de 4 letras (x e y em base 36).
// n = começa um traço novo; c = continua o anterior.
export const LARG = 1000, ALT = 750;
export const CORES = ['#1b2250', '#ffffff', '#d8432a', '#f2b632', '#2f8f5b', '#2f74c0', '#7d4fa8', '#8a5a33', '#f29bb0', '#8b93c4'];
export const NOMES_CORES = ['azul-escuro', 'branco', 'vermelho', 'amarelo', 'verde', 'azul', 'roxo', 'marrom', 'rosa', 'cinza'];
export const ESPESSURAS = [6, 14, 34];
export const MAX_PEDACOS = 1500;
const PEDACO = /^[nc]\d[0-2](?:[0-9a-z]{4}){1,120}$/;

export type Ponto = [number, number];
const lim = (v: number, m: number) => Math.min(m, Math.max(0, Math.round(v)));
const b36 = (v: number) => v.toString(36).padStart(2, '0');
export const codificar = (novo: boolean, cor: number, esp: number, pts: Ponto[]) => `${novo ? 'n' : 'c'}${cor}${esp}${pts.map(([x, y]) => b36(lim(x, LARG)) + b36(lim(y, ALT))).join('')}`;
export const pedacoOk = (s: unknown): s is string => typeof s === 'string' && s.length <= 483 && PEDACO.test(s);
export function decodificar(s: string) {
  const pts: Ponto[] = [];
  for (let i = 3; i < s.length; i += 4) pts.push([parseInt(s.slice(i, i + 2), 36), parseInt(s.slice(i + 2, i + 4), 36)]);
  return { cor: CORES[Number(s[1])], esp: ESPESSURAS[Number(s[2])], pts };
}
