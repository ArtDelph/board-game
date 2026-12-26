import { describe, expect, it } from 'vitest';
import { cena, jogar, malformados, semRepetir, type Cand } from '../_teste/util';
import { CriptaGame, RODADAS, cartasPorMao, type CriptaState } from './game';

/** Mão e baú montados; o líder é o jogador 0. */
const monta = (maos: string[][], mais?: (G: CriptaState) => void) => cena(CriptaGame, maos.length, (G: CriptaState) => {
  G.lider = '0';
  G.trunfo = 'tocha_2';
  maos.forEach((m, i) => { G.maos[String(i)] = m; });
  mais?.(G);
});

describe('cripta', () => {
  it('trunfo vence, gemas vão para o saco e o baú paga', () => {
    const m = monta([['osso_9', 'osso_1'], ['tocha_3', 'erva_1'], ['erva_4', 'erva_2']], (G) => { G.bau = ['g:5:2']; });
    expect(m.j('0', 'jogar', 'osso_9')).toBe(true);
    expect(m.j('1', 'jogar', 'tocha_3')).toBe(true);
    expect(m.j('2', 'jogar', 'erva_4')).toBe(true);
    expect(m.G.vencedorVaza).toBe('1');
    expect(m.G.solto['1']).toBe(2); // 9 e 4 têm gema
    expect(m.j('1', 'parar')).toBe(false); // abrir ao menos uma
    expect(m.j('1', 'abrir')).toBe(true);
    expect(m.j('1', 'parar')).toBe(true);
    expect(m.G.solto).toEqual({ '0': 2, '1': 7, '2': 2 });
  });

  it('antídoto cobre o 7; o mesmo veneno duas vezes é choque', () => {
    const m = monta([['osso_7', 'osso_1'], ['osso_11', 'erva_1'], ['erva_5', 'erva_2']], (G) => { G.solto['1'] = 10; G.bau = ['v:serpente']; });
    m.j('0', 'jogar', 'osso_7'); m.j('1', 'jogar', 'osso_11'); m.j('2', 'jogar', 'erva_5');
    expect(m.G.setes['1']).toEqual([]);
    expect(m.G.status['1']).toBe('dentro');
    const n = monta([['osso_7', 'osso_1'], ['osso_11', 'erva_1'], ['erva_4', 'erva_2']], (G) => { G.solto['1'] = 10; G.cofre['1'] = 3; G.doBau['1'] = ['serpente']; });
    n.j('0', 'jogar', 'osso_7'); n.j('1', 'jogar', 'osso_11'); n.j('2', 'jogar', 'erva_4');
    expect(n.G.status['1']).toBe('choque');
    expect(n.G.solto['1']).toBe(0);
    expect(n.G.cofre['1']).toBe(3);
    expect(n.ctx.currentPlayer).toBe('2');
  });

  it('quem sai guarda as gemas, joga virada e não vence a vaza', () => {
    const m = monta([['osso_1', 'osso_2'], ['osso_11', 'erva_1'], ['osso_3', 'erva_2']], (G) => { G.solto['0'] = 6; G.solto['1'] = 4; G.lider = '0'; });
    expect(m.j('0', 'sair')).toBe(true);
    expect(m.G.cofre['0']).toBe(6);
    expect(m.ctx.currentPlayer).toBe('1');
    m.j('1', 'jogar', 'erva_1'); m.j('2', 'jogar', 'erva_2');
    expect(m.j('0', 'jogar', 'osso_2')).toBe(true);
    expect(m.G.vaza[2]).toMatchObject({ oculta: true, gemas: 2 });
    expect(m.G.vencedorVaza).toBe('2');
  });

  it('todos saem: a rodada acaba e todos guardam', () => {
    const m = monta([['osso_1'], ['osso_2'], ['osso_3']], (G) => { G.solto = { '0': 1, '1': 2, '2': 3 }; });
    m.j('0', 'sair'); m.j('1', 'sair');
    expect(m.G.etapa).toBe('fimRodada');
    expect(m.G.cofre).toEqual({ '0': 1, '1': 2, '2': 3 });
    expect(m.j(m.ctx.currentPlayer, 'continuar')).toBe(true);
    expect(m.G.rodada).toBe(2);
    expect(m.G.maos[m.ctx.currentPlayer]).toHaveLength(9);
  });

  it('argumentos malformados não derrubam o motor', () => {
    expect(malformados(CriptaGame, 3, 's')).toEqual([]);
  });

  it.each([3, 4, 5])('partidas simuladas com %i jogadores terminam e não vazam', (n) => {
    const vistos = { choque: 0, saiu: 0, bau: 0 };
    for (let i = 0; i < 100; i++) {
      const fim = jogar({
        game: CriptaGame, n, seed: 's' + i,
        candidatos: (G: CriptaState, _ctx, p, r) => [[
          ...(r.r() < 0.05 ? [['sair'] as Cand] : []),
          ...(r.r() < 0.4 ? [['parar'] as Cand] : []),
          ...G.maos[p].map((c): Cand => ['jogar', c]), ['abrir'], ['continuar'],
        ]],
        checar: (G: CriptaState) => {
          const cartas = [...Object.values(G.maos).flat(), ...G.masmorra, G.trunfo];
          expect(semRepetir(cartas)).toBe(true);
          for (const m of Object.values(G.maos)) expect(m.length).toBeLessThanOrEqual(cartasPorMao(n));
          for (const s of Object.values(G.status)) { if (s === 'choque') vistos.choque++; if (s === 'saiu') vistos.saiu++; }
          if (G.abertas) vistos.bau++;
        },
        visao: (v: CriptaState, G: CriptaState, p, ctx) => {
          for (const [q, m] of Object.entries(v.maos)) if (q !== p) expect(m.every((c) => c === 'x')).toBe(true);
          expect([...v.masmorra, ...v.bau].every((c) => c === 'x')).toBe(true);
          for (const j of v.vaza) if (j.oculta && j.p !== p) expect(j.c).toBe('x');
          if (!ctx.gameover) for (const q of Object.keys(G.cofre)) if (q !== p) expect(v.cofre[q]).toBe(-1);
        },
      });
      expect(fim.ctx.gameover).toBeTruthy();
      expect(fim.G.rodada).toBe(RODADAS);
    }
    expect(vistos.choque).toBeGreaterThan(0);
    expect(vistos.saiu).toBeGreaterThan(0);
    expect(vistos.bau).toBeGreaterThan(0);
  });
});
