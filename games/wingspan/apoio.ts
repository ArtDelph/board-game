// Operações básicas sobre o estado.
import { ave } from './cartas';
import { AUTOMA, HABS } from './tipos';
import type { Comida, Estado, Hab, Jogador, Ninho, Sorte, Tarefa, Vaga } from './tipos';

export interface Ctx { G: Estado; r: Sorte }

export const jog = (G: Estado, p: string): Jogador => G.jogadores[p];
export const nomeDe = (p: string) => (p === AUTOMA ? 'Rival' : `J${+p + 1}`);
export const anota = (G: Estado, texto: string) => { G.log.push(texto); if (G.log.length > 80) G.log.shift(); };
/** Põe tarefas na frente da fila, na ordem dada. */
export const antes = (G: Estado, ...t: Tarefa[]) => { G.fila.unshift(...t); };

/** Jogadores humanos em ordem a partir de `p`. */
export function aPartirDe(G: Estado, p: string): string[] {
  const i = G.ordem.indexOf(p);
  return [...G.ordem.slice(i), ...G.ordem.slice(0, i)];
}

// Cartas
export function puxar({ G, r }: Ctx): string | undefined {
  if (!G.baralho.length) { G.baralho = r.Shuffle(G.descarte); G.descarte = []; }
  return G.baralho.pop();
}
export const comprar = (ctx: Ctx, p: string, n = 1) => {
  for (let i = 0; i < n; i++) { const c = puxar(ctx); if (c) jog(ctx.G, p).mao.push(c); }
};
export const tirar = <T>(a: T[], x: T) => { const i = a.indexOf(x); if (i >= 0) a.splice(i, 1); return i >= 0; };
export function encherBandeja(ctx: Ctx) {
  while (ctx.G.bandeja.length < 3) { const c = puxar(ctx); if (!c) break; ctx.G.bandeja.push(c); }
}

// Comedouro. Faces duplas: m inseto/semente; no Oceania, x semente/néctar e y fruta/néctar (no lugar de s e f).
export const DUPLAS: Record<string, Comida[]> = { m: ['i', 's'], x: ['s', 'n'], y: ['f', 'n'] };
export const faces = (G: Estado): string[] => (G.cfg.oceania ? ['i', 'p', 'r', 'm', 'x', 'y'] : ['i', 's', 'p', 'f', 'r', 'm']);
/** Alimentos que "1 alimento qualquer da reserva geral" pode dar. */
export const doEstoque = (G: Estado): Comida[] => (G.cfg.oceania ? ['i', 's', 'p', 'f', 'r', 'n'] : ['i', 's', 'p', 'f', 'r']);
/** Néctar gasto fica na fileira onde foi usado (só com o Oceania). */
export function gastar(G: Estado, p: string, c: string, hab?: Hab) {
  const j = G.jogadores[p];
  if (c !== 'n' || !hab || !G.cfg.oceania) return;
  j.gasto ??= { f: 0, c: 0, a: 0 };
  j.gasto[hab]++;
}
export function rolar({ G, r }: Ctx) {
  const f = faces(G);
  G.comedouro = [0, 1, 2, 3, 4].map(() => f[r.D6() - 1]);
  G.fora = [];
}
export const todasIguais = (G: Estado) => G.comedouro.length > 0 && G.comedouro.every((d) => d === G.comedouro[0]);
/** A face rende o alimento pedido? */
export const rende = (face: string, c: string) => face === c || !!DUPLAS[face]?.includes(c as Comida);
export const comidasDaFace = (face: string): Comida[] => DUPLAS[face] ?? [face as Comida];
export function tirarDado(ctx: Ctx, face: string) {
  const { G } = ctx;
  if (!tirar(G.comedouro, face)) return false;
  G.fora.push(face);
  if (!G.comedouro.length) rolar(ctx);
  return true;
}
export const totalComida = (j: Jogador) => Object.values(j.comida).reduce((a, b) => a + b, 0);

// Mapa
export const vagaDe = (j: Jogador, id: string): { v: Vaga; hab: Hab; i: number } | undefined => {
  for (const hab of HABS) {
    const i = j.mapa[hab].findIndex((v) => v.ave === id);
    if (i >= 0) return { v: j.mapa[hab][i], hab, i };
  }
  return undefined;
};
export const todasVagas = (j: Jogador): Vaga[] => HABS.flatMap((h) => j.mapa[h]);
export const espaco = (v: Vaga) => ave(v.ave).ovos - v.ovos;
/** Colunas ocupadas numa fileira (ave dupla vale 2). */
export const ocupadas = (f: Vaga[]) => f.reduce((s, v) => s + (v.dupla ? 2 : 1), 0);
/** Poder que age no pagamento ("p:tipo:arg"). */
export const aoPagar = (id: string) => { const [q, tipo, arg] = ave(id).poder.split(':'); return q === 'p' ? { tipo, arg } : undefined; };
/** Quantas fichas do custo podem virar cartas da mão. */
export function custoEmCartas(j: Jogador, id: string): number {
  const x = aoPagar(id);
  return x?.tipo === 'cartas' ? Math.min(ave(id).custo.filter((c) => c === x.arg).length, j.mao.filter((c) => c !== id).length) : 0;
}
export const semFichas = (custo: string[], comida: string, n: number) => {
  const r = [...custo];
  for (let i = 0; i < n; i++) tirar(r, comida);
  return r;
};
export const comNinho = (id: string, n: Ninho | string) => !n || ave(id).ninho === n || ave(id).ninho === 'e';
export const totalOvos = (j: Jogador) => todasVagas(j).reduce((s, v) => s + v.ovos, 0);
export const CUSTO_OVOS = [0, 1, 1, 2, 2];

/** Todas as formas de pagar `custo` (2 fichas quaisquer valem 1 que falte). Cada forma é uma string ordenada. */
export function pagamentos(comida: Record<Comida, number>, custo: string[]): string[] {
  const res = new Set<string>();
  const resto = { ...comida };
  const usado: Comida[] = [];
  const tipos = (Object.keys(resto) as Comida[]);
  const usa = (c: Comida, f: () => void) => { if (resto[c] > 0) { resto[c]--; usado.push(c); f(); usado.pop(); resto[c]++; } };
  const passo = (i: number) => {
    if (i === custo.length) { res.add([...usado].sort().join('')); return; }
    const pede = custo[i];
    const aceita = pede === '*' ? tipos : (pede.split('/') as Comida[]);
    // néctar é curinga no pagamento de aves
    for (const c of tipos) if (aceita.includes(c) || c === 'n') usa(c, () => passo(i + 1));
    // 2 por 1: o néctar não entra na troca (manual do Oceania, p. 3)
    const trocaveis = tipos.filter((c) => c !== 'n');
    trocaveis.forEach((a, x) => usa(a, () => trocaveis.slice(x).forEach((b) => usa(b, () => passo(i + 1)))));
  };
  passo(0);
  return [...res];
}

export function podePagarOvos(j: Jogador, coluna: number) { return totalOvos(j) >= CUSTO_OVOS[coluna]; }

/** Habitats onde a ave pode ser jogada agora (vaga livre, ovos e comida). */
export function habitatsPossiveis(j: Jogador, id: string): Hab[] {
  const a = ave(id);
  const x = aoPagar(id);
  if (!pagamentos(j.comida, semFichas(a.custo, x?.arg ?? '', custoEmCartas(j, id))).length) return [];
  const largura = x?.tipo === 'dupla' ? 2 : 1;
  return a.habitats.filter((h) => ocupadas(j.mapa[h]) + largura <= 5 && podePagarOvos(j, ocupadas(j.mapa[h])));
}
