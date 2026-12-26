import { describe, expect, it } from 'vitest';
import { CARTAS, CIDADES } from './cartas';
import { MonumentosGame, opcoes, pagamentos, pontosSaber, type MonState } from './game';
import { argsNoLog, cena, jogar, malformados, mesa, type Cand } from '../_teste/util';

const cands = (G: MonState, ctx: any, p: string, r: any): Cand[][] => {
  const f = (m: any): Cand[] => G.maos[p].flatMap((id) => opcoes(G, ctx, p, id, m).map((_, k) => ['escolher', id, m, k]));
  return [r.r() < 0.3 ? f('etapa') : [], r.r() < 0.5 ? f('graca') : [], f('construir'), f('etapa'), f('vender')];
};
const zerar = (G: MonState, cidade = 0) => { for (const j of Object.values(G.jog)) j.cidade = cidade; };

describe('monumentos', () => {
  it('conteudo: 21 cartas por era, 7 cidades e encadeamentos validos', () => {
    for (const era of [1, 2, 3]) expect(CARTAS.filter((c) => c.era === era)).toHaveLength(21);
    expect(CIDADES).toHaveLength(7);
    expect(new Set(CARTAS.map((c) => c.id)).size).toBe(63);
    for (const c of CARTAS) if (c.gratis) expect(CARTAS.find((x) => x.id === c.gratis)!.era).toBeLessThan(c.era);
  });
  for (const n of [2, 3, 4, 5, 6, 7]) it(`${n} jogadores: partida inteira`, () => {
    for (let k = 0; k < 4; k++) {
      const { G, ctx, passos } = jogar({
        game: MonumentosGame, n, seed: `mo-${k}`, candidatos: cands as any,
        checar: (g: MonState) => { for (const j of Object.values(g.jog)) { expect(j.moedas).toBeGreaterThanOrEqual(0); expect(new Set(j.feitas).size).toBe(j.feitas.length); } },
        visao: (v: MonState, _g, p) => {
          for (const q of Object.keys(v.maos)) if (q !== p) { expect(v.maos[q].every((c) => c === '?')).toBe(true); expect([undefined, true]).toContain(v.escolhas[q]); }
        },
      });
      expect(passos).toBe(18 * n);
      expect(ctx.gameover.vencedores).toEqual(G.vencedores);
      for (const j of Object.values((G as MonState).jog)) expect(j.guerra).toHaveLength(3 * (n === 2 ? 1 : 2));
    }
  });
  it('compra do vizinho por 2, ou por 1 com o cais, e paga a quem vendeu', () => {
    const c = cena(MonumentosGame, 3, (G: MonState) => { zerar(G); G.jog['1'].feitas = ['lenha']; G.maos['0'][0] = 'coreto'; });
    expect(pagamentos(c.G, c.ctx, '0', 'M')).toEqual([{ esq: 2, dir: 0 }]);
    expect(pagamentos(c.G, c.ctx, '0', 'MM')).toEqual([]);
    c.G.jog['0'].feitas = ['caisesq'];
    expect(pagamentos(c.G, c.ctx, '0', 'M')).toEqual([{ esq: 1, dir: 0 }]);
    expect(c.j('0', 'escolher', 'coreto', 'construir', 0)).toBe(true);
    expect(c.j('0', 'escolher', c.G.maos['0'][1], 'vender', 0)).toBe(false);
    for (const p of ['1', '2']) expect(c.j(p, 'escolher', c.G.maos[p][0], 'vender', 0)).toBe(true);
    expect(c.G.jog['0'].moedas).toBe(3);
    expect(c.G.jog['1'].moedas).toBe(8);
    expect(c.G.rodada).toBe(2);
  });
  it('producao so para si nao e vendida; escolha dupla usa um por turno', () => {
    const c = cena(MonumentosGame, 3, (G: MonState) => { zerar(G); G.jog['1'].feitas = ['tropa']; G.jog['0'].feitas = ['brejo']; });
    expect(pagamentos(c.G, c.ctx, '0', 'F')).toEqual([]);
    expect(pagamentos(c.G, c.ctx, '0', 'M')).toEqual([{ esq: 0, dir: 0 }]);
    expect(pagamentos(c.G, c.ctx, '0', 'MB')).toEqual([]);
  });
  it('mostra os dois vizinhos quando ambos vendem', () => {
    const c = cena(MonumentosGame, 3, (G: MonState) => { zerar(G); G.jog['1'].feitas = ['lenha']; G.jog['2'].feitas = ['lenha']; });
    expect(pagamentos(c.G, c.ctx, '0', 'M')).toEqual([{ esq: 0, dir: 2 }, { esq: 2, dir: 0 }]);
  });
  it('encadeamento sai de graca e carta repetida e recusada', () => {
    const c = cena(MonumentosGame, 3, (G: MonState) => { zerar(G); G.jog['0'].feitas = ['fonte']; });
    expect(opcoes(c.G, c.ctx, '0', 'chafariz', 'construir')).toEqual([{ esq: 0, dir: 0 }]);
    expect(opcoes(c.G, c.ctx, '0', 'fonte', 'construir')).toEqual([]);
  });
  it('construcao gratis vale uma vez por era', () => {
    const c = cena(MonumentosGame, 2, (G: MonState) => { zerar(G, 3); G.jog['0'].etapas = 2; G.maos['0'] = ['praca', 'opera', 'aguas']; });
    expect(c.j('0', 'escolher', 'praca', 'graca')).toBe(true);
    expect(c.j('1', 'escolher', c.G.maos['1'][0], 'vender')).toBe(true);
    expect(c.G.jog['0'].feitas).toEqual(['praca']);
    expect(opcoes(c.G, c.ctx, '0', 'opera', 'graca')).toEqual([]);
  });
  it('saber: iguais, conjunto e ramo livre', () => {
    const j = { cidade: 0, moedas: 0, etapas: 0, guerra: [], graca: 0 };
    expect(pontosSaber({ ...j, feitas: ['canteiro', 'botica', 'curas'] })).toBe(6);
    expect(pontosSaber({ ...j, feitas: ['canteiro', 'gnomon', 'bancada'] })).toBe(11);
    expect(pontosSaber({ ...j, feitas: ['canteiro', 'gnomon', 'conselho'] })).toBe(11);
  });
  it('a escolha nao vaza no historico', () => {
    const s = mesa(MonumentosGame, 3, 'x').inicial;
    expect(argsNoLog(MonumentosGame, s, '0', ['escolher', s.G.maos['0'][0], 'vender', 0], '1')).toBeFalsy();
  });
  it('argumentos malformados nao lancam excecao', () => expect(malformados(MonumentosGame, 4, 's')).toEqual([]));
});
