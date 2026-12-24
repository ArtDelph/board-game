import { describe, it, expect } from 'vitest';
import { ItoGame, type ItoState } from './game';
import { jogar, malformados, mesa, type Cand, type Partida } from '../_teste/util';

// `certo`: poe a carta na posicao correta (para a sequencia crescer e chegar ao modo Extremo).
const cands = (certo: boolean): Partida['candidatos'] => (G: ItoState, _ctx, p, r) => {
  const minhas = G.cartas.filter((c) => c.dono === p);
  const pos = (n: number) => (certo ? G.linha.filter((id) => G.cartas.find((c) => c.id === id)!.n! < n).length : r.int(G.linha.length + 1));
  const poe: Cand[] = minhas.filter((c) => !G.linha.includes(c.id)).map((c) => ['colocar', c.id, pos(c.n!)]);
  return [
    G.tema === null ? [['escolherTema', r.int(5)]] : poe,
    minhas.length && !G.pronto[p] ? [['pronto']] : [],
    [['revelar'], ['novaRodada']],
  ];
};
const base = (n: number, seed: string, certo: boolean, rodadas: number, setup?: unknown): Partida => ({
  game: ItoGame, n, seed, setup, candidatos: cands(certo), limite: 20000,
  parar: (G) => G.fase === 'fim' && (certo ? G.sequencia >= rodadas : G.recorde >= 0 && G.rodada >= 1 && G.sequencia === 0),
  checar: (G: ItoState) => {
    const ns = G.cartas.map((c) => c.n);
    expect(new Set(ns).size).toBe(ns.length);
    expect(ns).not.toContain(G.topo);
    expect(G.linha.length).toBeLessThanOrEqual(G.cartas.length);
  },
  visao: (v: ItoState, G: ItoState, p) => {
    v.cartas.forEach((c, i) => {
      const real = G.cartas[i];
      if (!real.rev && real.dono !== p) {
        expect(c.n).toBeNull();
        if (G.extremo) { expect(c.dono).toBe(''); expect(c.dica).toBe(''); }
      }
    });
  },
  ilegais: (G: ItoState, ctx) => (G.cartas.length ? [[ctx.playOrder.find((q: string) => q !== G.cartas[0].dono)!, 'colocar', G.cartas[0].id, 0], [ctx.playOrder[0], 'escolherTema', 9]] : []),
});

describe('ito: rodadas inteiras', () => {
  for (const n of [2, 3, 6, 10]) it(`${n} jogadores: vence em sequencia ate o Extremo`, () => {
    const { G } = jogar(base(n, 'ito', true, n * 2 + 1));
    expect(G.sequencia).toBeGreaterThan(n);
    expect(G.extremo).toBe(true);
  });
  it('ordem aleatoria chega ao fim da rodada', () => {
    for (let k = 0; k < 20; k++) expect(jogar(base(5, `ito-${k}`, false, 0)).G.fase).toBe('fim');
  });
  it('temas da turma', () => {
    const { G } = jogar(base(3, 'turma', true, 2, { temas: [['Bichos', 'pequeno', 'grande']] }));
    expect(G.areaTurma).toHaveLength(5);
  });
  it('sequencia enorme nao estoura o baralho', () => {
    const m = mesa(ItoGame, 10, 'x');
    let s = { ...m.inicial, G: { ...m.inicial.G, fase: 'fim', resultado: 'vitoria', sequencia: 500 } };
    const res = m.mover(s, '0', ['novaRodada']);
    expect(res.s.G.cartas).toHaveLength(99);
    expect(res.s.G.cartas.every((c: any) => c.n !== undefined)).toBe(true);
  });
  it('argumentos malformados nao lancam excecao', () => expect(malformados(ItoGame, 4, 's')).toEqual([]));
});
