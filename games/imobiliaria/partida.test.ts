import { describe, expect, it } from 'vitest';
import { CARTAS, CASAS, conjunto } from './casas';
import { ImobiliariaGame, aluguelDe, type ImobState } from './game';
import { cena, jogar, malformados, type Cand } from '../_teste/util';

const cands = (G: ImobState, ctx: any, p: string, r: any): Cand[][] => {
  const meus = Object.keys(G.posse).map(Number).filter((i) => G.posse[i].p === p);
  const cada = (m: string): Cand[] => meus.map((i) => [m, i]);
  const alvo = ctx.playOrder.find((q: string) => q !== p && !G.jog[q].falido);
  const deles = Object.keys(G.posse).map(Number).filter((i) => G.posse[i].p === alvo);
  switch (G.etapa) {
    case 'rolar': return [cada('construir'), r.r() < 0.2 ? cada('resgatar') : [], [['rolar'], ['sairPreso', 'pagar'], ['sairPreso', 'carta']]];
    case 'comprar': return [[['comprar'], ...(r.r() < 0.3 ? [['recusar']] : [])], [['recusar']]];
    case 'leilao': return [[['lance', G.leilao!.lance + 10 + r.int(40)], ['sairLeilao']], [['sairLeilao']]];
    case 'troca': return [[['responder', true], ['responder', false]]];
    case 'divida': return [[['pagar']], [...cada('vender'), ...cada('hipotecar')], [['falir']]];
    default: return [cada('construir'), r.r() < 0.4 ? [['propor', { para: alvo, dou: meus.slice(0, 1), quero: deles.slice(0, 1), pago: 0, peco: 0 }]] : [], [['passar']]];
  }
};

describe('imobiliaria brasil', () => {
  it('tabuleiro tem 40 casas e conjuntos certos', () => {
    expect(CASAS).toHaveLength(40);
    expect(conjunto(5)).toEqual([5, 15, 25, 35]);
    expect(conjunto(39)).toEqual([37, 39]);
  });
  for (const n of [2, 3, 4, 6]) it(`${n} jogadores: partida inteira`, () => {
    for (let k = 0; k < 6; k++) {
      const { G, ctx } = jogar({
        game: ImobiliariaGame, n, seed: `im-${k}`, setup: { rodadas: 40, leilao: k % 2 === 0 }, candidatos: cands as any, limite: 30000,
        checar: (g: ImobState) => {
          for (const j of Object.values(g.jog)) { expect(j.din).toBeGreaterThanOrEqual(0); expect(Number.isInteger(j.din)).toBe(true); }
          for (const o of Object.values(g.posse)) expect(g.jog[o.p].falido).toBe(false);
          expect(g.monte.length + Object.values(g.jog).flatMap((j) => j.livres).length).toBe(CARTAS.length);
        },
        visao: (v: ImobState) => expect(v.monte).toEqual([]),
      });
      expect(ctx.gameover.vencedores).toEqual(G.vencedores);
    }
  });
  it('fechar a cor dobra o aluguel e libera obra por igual', () => {
    const c = cena(ImobiliariaGame, 2, (G: ImobState) => { G.posse = { 1: { p: '0', obras: 0, hip: false }, 3: { p: '0', obras: 0, hip: false } }; });
    expect(aluguelDe(c.G, 1)).toBe(10);
    expect(c.j('0', 'construir', 1)).toBe(true);
    expect(c.j('0', 'construir', 1)).toBe(false);
    expect(c.j('0', 'construir', 3)).toBe(true);
    expect(c.j('0', 'hipotecar', 1)).toBe(false);
    expect(aluguelDe(c.G, 1)).toBe(15);
  });
  it('falencia entrega os bens ao credor e encerra com 2', () => {
    const c = cena(ImobiliariaGame, 2, (G: ImobState) => { G.posse = { 1: { p: '0', obras: 0, hip: true } }; G.jog['0'].din = 10; G.etapa = 'divida'; G.divida = { valor: 500, credor: '1' }; });
    expect(c.j('0', 'pagar')).toBe(false);
    expect(c.j('0', 'falir')).toBe(true);
    expect(c.G.posse[1].p).toBe('1');
    expect(c.G.jog['1'].din).toBe(1510);
    expect(c.ctx.gameover.winner).toBe('1');
  });
  it('argumentos malformados nao lancam excecao', () => expect(malformados(ImobiliariaGame, 4, 's')).toEqual([]));
});
