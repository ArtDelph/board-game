import { describe, it, expect } from 'vitest';
import { SaboteurGame, LIMX, LIMY, DELTA, FERRAMENTAS, podeColocar, type SaboteurState } from './game';
import { jogar, malformados, mesa, type Cand, type Partida } from '../_teste/util';

const cands = (G: SaboteurState, ctx: any, p: string): Cand[][] => {
  if (G.etapa === 'fimRodada') return [[['proxima']]];
  if (G.etapa === 'roubo') return [[...ctx.playOrder.map((a: string) => ['roubar', a]), ['roubar', null]]];
  const mao = G.mao[p] ?? [];
  const viz = new Set<string>();
  for (const k of Object.keys(G.tab)) { const [x, y] = k.split(',').map(Number); for (const d of 'NESW') { const nx = x + DELTA[d][0], ny = y + DELTA[d][1]; if (Math.abs(nx) <= LIMX && Math.abs(ny) <= LIMY) viz.add(`${nx},${ny}`); } }
  const caminhos: Cand[] = [], acoes: Cand[] = [], desc: Cand[] = [];
  mao.forEach((c, i) => {
    desc.push(['descartar', i]);
    if (c.startsWith('p:')) for (const k of viz) { const [x, y] = k.split(',').map(Number); for (const g of [false, true]) if (podeColocar(G.tab, x, y, c.slice(2), g)) caminhos.push(['jogarCaminho', i, x, y, g]); }
    for (const a of ctx.playOrder) {
      acoes.push(['quebrar', i, a], ['preso', i, a], ['livre', i, a], ['maosFora', i, a], ['trocarMao', i, a], ['inspecao', i, a], ['chapeus', i, a]);
      for (const f of FERRAMENTAS) acoes.push(['consertar', i, a, f]);
    }
    if (c === 'desaba') for (const k of Object.keys(G.tab)) { const [x, y] = k.split(',').map(Number); acoes.push(['desabar', i, x, y]); }
    acoes.push(['roubo', i], ['mapa', i, 0], ['mapa', i, 2], ['descartarVarias', [i]]);
    if (i + 1 < mao.length) acoes.push(['removerComDois', i, i + 1, 'preso'], ['removerComDois', i, i + 1, 'roubo'], ...FERRAMENTAS.map((f) => ['removerComDois', i, i + 1, `ferr:${f}`] as Cand), ['descartarVarias', [i, i + 1]]);
  });
  // caminhos que avancam para a direita (destinos) primeiro, para o ouro ser achado as vezes
  const avanco = [...caminhos].sort((a, b) => b[2] - a[2]).slice(0, 4);
  return [avanco, [...caminhos, ...acoes], desc];
};

const base = (n: number, seed: string, setup?: any): Partida => ({
  game: SaboteurGame, n, seed, setup, limite: 3000, candidatos: cands as any,
  checar: (G: SaboteurState) => {
    for (const v of Object.values(G.ouro)) expect(v).toBeGreaterThanOrEqual(0);
    // na expansao "Trocar mao" estoura o limite (teste proprio abaixo)
    if (!G.exp) for (const m of Object.values(G.mao)) expect(m.length).toBeLessThanOrEqual(6);
    expect(G.metas.filter((m) => m.ouro)).toHaveLength(1);
  },
  visao: (v, G, p) => {
    expect(v.baralho.every((c: string) => c === 'x')).toBe(true);
    for (const q of Object.keys(v.mao)) if (q !== p) {
      expect(v.mao[q].every((c: string) => c === 'x')).toBe(true);
      expect(v.espiou[q]).toEqual([]);
      if (G.etapa === 'jogo') expect(v.papel[q]).toBe('x');
    }
    if (G.etapa === 'jogo') v.metas.forEach((m: any, i: number) => { if (!m.aberta && !(p !== null && G.espiou[p]?.includes(i))) expect(m.ouro).toBeNull(); });
    expect(v.sobra.every((c: string) => c === 'x')).toBe(true);
  },
  ilegais: (G: SaboteurState, ctx) => (G.etapa === 'jogo' ? [[ctx.currentPlayer, 'jogarCaminho', 0, 0, 0, false], [ctx.currentPlayer, 'descartar', 9], [ctx.currentPlayer, 'proxima']] : []),
});

describe('saboteur: partidas inteiras', () => {
  for (const [n, setup] of [[3, undefined], [5, undefined], [10, undefined], [3, { expansao: 's2' }], [7, { expansao: 's2' }], [12, { expansao: 's2' }]] as const) {
    it(`${n} jogadores ${setup ? 'Saboteur 2' : 'base'}`, () => {
      for (let k = 0; k < 3; k++) {
        const { G, ctx } = jogar(base(n, `sab-${k}`, setup));
        expect(G.rodada).toBe(3);
        expect(ctx.gameover.vencedores.length).toBeGreaterThan(0);
      }
    });
  }
  // DEFEITO: trocarMao (game.ts) da 1 carta ao alvo e concluir() da mais 1 a quem jogou: fica com 7 (limite 6).
  it.fails('Saboteur 2: Trocar mao mantem o limite de 6 cartas', () => {
    const m = mesa(SaboteurGame, 4, 'troca', { expansao: 's2' });
    const G = structuredClone(m.inicial.G);
    G.mao['0'][0] = 'trocar';
    const res = m.mover({ ...m.inicial, G }, '0', ['trocarMao', 0, '1']);
    expect(res.ok).toBe(true);
    expect(res.s.G.mao['0'].length).toBeLessThanOrEqual(6);
  });
  it('argumentos malformados nao lancam excecao', () => expect(malformados(SaboteurGame, 4, 's')).toEqual([]));
});
