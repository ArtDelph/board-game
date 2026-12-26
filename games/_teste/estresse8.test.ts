// Partidas inteiras de dizai, balaio, quatro, duvido, quintal, ultima, grampo e quemsera:
// todos os números de jogadores e opções, segredo no playerView e argumentos malformados no meio da partida.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { jogar, type Cand, type Rng } from './util';
import { BalaioGame, LIMITE_PODRES } from '../balaio/game';
import { DizAiGame } from '../dizai/game';
import { DuvidoGame, MAXIMO } from '../duvido/game';
import { PERGUNTAS as FATOS } from '../duvido/perguntas';
import { GrampoGame, TIMES, membros } from '../grampo/game';
import { QuatroGame } from '../quatro/game';
import { QuemSeraGame } from '../quemsera/game';
import { PERGUNTAS } from '../quemsera/personagens';
import { BARALHO, DUPLAS } from '../quintal/cartas';
import { QuintalGame } from '../quintal/game';
import { CORES, LIMITE, UltimaGame, baralho, podeJogar } from '../ultima/game';

beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'], now: 1_000_000 }); });
afterEach(() => { vi.useRealTimers(); });

const faixa = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const LIXO: unknown[] = [undefined, null, -1, 999, 1.5, '', 'x', '__proto__', 'toString', 'length', 'constructor', [], {}];
const lixo = (r: Rng) => LIXO[r.int(LIXO.length)] as any;
const avancar = (r: Rng) => { if (r.r() < 0.05) vi.setSystemTime(Date.now() + 200_000); };

describe('balaio', () => {
  it.each(faixa(2, 8))('%i jogadores', (n) => {
    for (const meta of [20, 40, 100]) jogar({
      game: BalaioGame, n, seed: `b${meta}`, setup: { meta },
      candidatos: (G, _c, _p, r) => (G.balaio && r.r() < 0.3 ? [[['guardar']], [['colher']]] : [[['colher']]]),
      checar: (G, ctx) => { if (!ctx.gameover) expect(G.podres).toBeLessThan(LIMITE_PODRES); },
    });
  });
});

describe('quatro', () => {
  it('muitas partidas, com vitórias e empate', () => {
    const fins = new Set<string>();
    for (let s = 0; s < 150; s++) {
      const r = jogar({
        game: QuatroGame, n: 2, seed: `q${s}`,
        candidatos: (_G, _c, _p, r) => [r.mistura(faixa(0, 6)).map((c) => ['soltar', c])],
        ilegais: (_G, ctx, r) => [[ctx.currentPlayer, 'soltar', lixo(r)]],
      });
      fins.add(r.ctx.gameover.draw ? 'empate' : r.ctx.gameover.winner);
    }
    expect([...fins]).toEqual(expect.arrayContaining(['0', '1', 'empate']));
  });
});

describe('quem será', () => {
  it('muitas partidas sem vazar o segredo', () => {
    for (let s = 0; s < 30; s++) jogar({
      game: QuemSeraGame, n: 2, seed: `p${s}`,
      candidatos: (_G, _c, _p, r) => [[['comecar']], r.mistura(PERGUNTAS).map((q) => ['perguntar', q.id]), [['palpitar', r.int(24)]]],
      ilegais: (_G, ctx, r) => [[ctx.currentPlayer, 'perguntar', lixo(r)], [ctx.currentPlayer, 'palpitar', lixo(r)]],
      visao: (v, G, p, ctx) => {
        if (ctx.gameover) return;
        for (const q of Object.keys(G.segredos)) expect(v.segredos[q]).toBe(q === p ? G.segredos[q] : -1);
      },
    });
  });
});

describe('duvido', () => {
  it.each(faixa(2, 10))('%i jogadores', (n) => {
    for (const [patos, segundos] of [[2, 0], [3, 30], [10, 300]]) jogar({
      game: DuvidoGame, n, seed: `d${patos}`, setup: { patos, segundos }, limite: 20000,
      candidatos: (G, _c, p, r) => {
        avancar(r);
        if (G.fase === 'espera') return [[['comecar']]];
        if (G.fase === 'revelado') return [[['continuar']]];
        const base = (G.lance?.n ?? 0) + 1 + r.int(5000);
        const out: Cand[] = p === G.vez ? [['palpitar', Math.min(base, MAXIMO)], ...(G.lance && r.r() < 0.4 ? [['duvidar'], ['duvidar']] : [])] : [];
        return [[...out, ['tempo']], [['duvidar']]];
      },
      ilegais: (G, _c, r) => (G.fase === 'palpite' ? [[G.vez, 'palpitar', (([x]) => (x === 999 ? 0 : x))([lixo(r)])]] : []),
      visao: (v, G, _p) => {
        expect(v).not.toHaveProperty('baralho');
        expect(v).not.toHaveProperty('carta');
        if (G.fase === 'palpite') expect(v.resultado).toBeNull();
        if (G.resultado) expect(G.resultado.resposta).toBe(FATOS[G.carta!][1]);
      },
    });
  });
});

describe('diz aí', () => {
  it.each(faixa(2, 10))('%i jogadores', (n) => {
    for (const [mao, segundos] of [[1, 0], [3, 30], [5, 120]]) {
      let t = 0;
      jogar({
        game: DizAiGame, n, seed: `z${mao}`, setup: { mao, segundos },
        candidatos: (G, ctx, p, r) => {
          avancar(r);
          if (G.fase === 'espera') return [r.r() < 0.6 ? [['sugerir', `turma ${t++}`]] : [['comecar']], [['comecar']]];
          const juiz: Cand[] = G.mesa.flatMap((s: any) => s.ditas.map((_d: any, k: number) => ['juiz', s.id, k]));
          const vez: Cand[] = G.vez !== p ? [] : G.mesa.flatMap((s: any, i: number) => [
            ['falar', i, `r${t++}`], ['falar', i, `s${t++}`], ['trocar', i, r.int(mao)], ...(r.r() < 0.15 ? [['pagar', s.id]] : []),
            ['dupla', i, (i + 1) % G.mesa.length, `u${t++}`, r.r() < 0.5 ? 'terceira' : 'descartar'],
          ]);
          return [[...vez, ...(ctx.playOrder.length && r.r() < 0.2 ? juiz : []), ['tempo']], vez, juiz];
        },
        ilegais: (G, _c, r) => (G.fase !== 'vez' ? [] : [
          [G.vez, 'falar', lixo(r), 'a'], [G.vez, 'trocar', 0, lixo(r)], [G.vez, 'trocar', lixo(r), 0], [G.vez, 'pagar', lixo(r)],
          [G.vez, 'dupla', 0, lixo(r), 'b', 'terceira'], [G.vez, 'dupla', 0, 1, 'novo', lixo(r)],
          [G.vez, 'juiz', lixo(r), 0], [G.vez, 'juiz', G.mesa[0].id, lixo(r)],
        ]),
        checar: (G) => {
          expect(G.mesa.length).toBeLessThanOrEqual(3);
          if (G.fase === 'vez') expect(G.mesa.some((s: any) => !s.feita)).toBe(true);
          if (G.fase !== 'espera') expect(G.restam).toBe(G.monte.length);
        },
        visao: (v, G, p) => {
          expect(v.monte).toEqual([]);
          for (const q of Object.keys(G.maos)) expect(v.maos[q]).toEqual(q === p ? G.maos[q] : []);
          if (G.fase !== 'espera') expect(v.turma).toEqual([]);
        },
      });
    }
  });
});

describe('quintal', () => {
  it.each(faixa(2, 4))('%i jogadores', (n) => {
    for (const meta of [0, 10, 80]) for (let s = 0; s < 3; s++) jogar({
      game: QuintalGame, n, seed: `k${meta}${s}`, setup: { meta },
      candidatos: (G, ctx, p, r) => {
        if (G.fase === 'comprar') return [[['comprarMonte'], ['pegarDescarte', 0], ['pegarDescarte', 1]], [['passar']]];
        if (G.fase === 'escolher') return [[0, 1].flatMap((i) => [['ficar', i, 0], ['ficar', i, 1]])];
        const mao: number[] = G.maos[p];
        const duplas = mao.flatMap((a, i) => mao.slice(i + 1).flatMap((b) => (BARALHO[a].tipo === BARALHO[b].tipo && (DUPLAS as readonly string[]).includes(BARALHO[a].tipo)
          ? [0, 1, ...ctx.playOrder].map((alvo) => ['baixar', a, b, alvo]) : [])));
        return [r.r() < 0.4 ? [['parar'], ['ultimaChance']] : duplas, duplas, [['passar']]];
      },
      ilegais: (G, ctx, r) => {
        const p = ctx.currentPlayer;
        if (G.fase === 'escolher') return [[p, 'ficar', lixo(r), 0], ...(G.compra.length > 1 ? [[p, 'ficar', 0, lixo(r)] as [string, ...any[]]] : [])];
        return [[p, 'pegarDescarte', lixo(r)], [p, 'baixar', lixo(r), lixo(r), lixo(r)]];
      },
      checar: (G, ctx) => {
        if (ctx.gameover) return;
        const todas = [...G.monte, ...G.compra, ...G.descartes.flat(), ...Object.values(G.maos).flat(), ...Object.values(G.mesas).flat()];
        expect(new Set(todas).size).toBe(56);
        expect(todas.length).toBe(56);
      },
      visao: (v, G, p, ctx) => {
        expect(v.monte.every((c: number) => c === -1)).toBe(true);
        if (p !== ctx.currentPlayer) expect(v.compra.every((c: number) => c === -1)).toBe(true);
        for (const q of Object.keys(G.maos)) if (q !== p) expect(v.maos[q].every((c: number) => c === -1)).toBe(true);
      },
    });
  });
});

describe('ultima', () => {
  it.each(faixa(2, 10))('%i jogadores', (n) => {
    for (const modo of ['normal', 'semdo']) for (const acumular of ['nao', 'sim']) for (const maos of [1, 3]) jogar({
      game: UltimaGame, n, seed: `u${modo}${acumular}${maos}`, setup: { modo, acumular, maos }, limite: 20000,
      candidatos: (G, ctx, p, r) => {
        const outros = ctx.playOrder.filter((x: string) => x !== p && !G.fora.includes(x));
        const grito: Cand[] = r.r() < 0.5 ? [['gritar']] : ctx.playOrder.map((a: string) => ['cobrar', a]);
        if (p !== G.vez) return [[], [], grito];
        return [G.maos[p].filter((c: string) => podeJogar(G, p, c)).map((c: string) => ['jogar', c, { cor: CORES[r.int(4)], alvo: outros[r.int(outros.length)] }]), [['comprar'], ['passar']], grito];
      },
      ilegais: (G, _c, r) => {
        const x = G.maos[G.vez].find((c: string) => c.startsWith('x_'));
        return [[G.vez, 'jogar', lixo(r), lixo(r)], [G.vez, 'cobrar', lixo(r)], ...(x ? [[G.vez, 'jogar', x, { cor: lixo(r), alvo: lixo(r) }] as [string, ...any[]]] : [])];
      },
      checar: (G) => {
        const todas = [...G.monte, ...G.descarte, ...Object.values(G.maos as Record<string, string[]>).flat()];
        expect(new Set(todas).size).toBe(todas.length);
        expect(todas.length).toBe(baralho(G.semdo, n > 6 ? 2 : 1).length);
        if (G.semdo) for (const m of Object.values(G.maos as Record<string, string[]>)) expect(m.length).toBeLessThan(LIMITE);
        if (!G.fim) expect(G.fora).not.toContain(G.vez);
      },
      visao: (v, G, p) => {
        for (const q of Object.keys(G.maos)) if (q !== p) expect(v.maos[q].every((c: string) => c === '?')).toBe(true);
        expect(v.monte.every((c: string) => c === '?')).toBe(true);
      },
    });
  });
});

describe('grampo', () => {
  it.each(faixa(4, 8))('%i jogadores', (n) => {
    for (const segundos of [0, 30, 600]) for (let s = 0; s < 4; s++) {
      let k = 0;
      jogar({
        game: GrampoGame, n, seed: `g${segundos}${s}`, setup: { segundos },
        candidatos: (G, _c, p, r) => {
          avancar(r);
          if (G.fase === 'espera') return [r.r() < 0.6 ? [['trocarTime']] : [['comecar']], [['comecar']], [['trocarTime']]];
          const c = () => r.mistura([1, 2, 3, 4]).slice(0, 3);
          const t = G.times[p];
          return [[['dicas', [`a${k++}`, `b${k++}`, `c${k++}`]], ['decifrar', r.r() < 0.6 ? G.codigo[t] : c()], ['interceptar', r.r() < 0.3 ? G.codigo[t === 'azul' ? 'vermelha' : 'azul'] : c()], ['tempo']]];
        },
        ilegais: (G, ctx, r) => ctx.playOrder.flatMap((p: string) => [
          [p, 'dicas', lixo(r)], [p, 'dicas', [lixo(r), lixo(r), 1]], [p, 'decifrar', lixo(r)], [p, 'interceptar', [lixo(r), 1, 2]],
        ] as [string, ...any[]][]).filter(() => G.fase !== 'fim' && r.r() < 0.2),
        checar: (G) => { if (G.fase !== 'espera') for (const t of TIMES) expect(membros(G, t).length).toBeGreaterThanOrEqual(2); },
        visao: (v, G, p) => {
          if (G.fase === 'fim') return;
          const meu = p == null ? undefined : G.times[p];
          for (const t of TIMES) {
            if (t !== meu) {
              expect(v.palavras[t]).toEqual([]);
              for (const campo of ['proprio', 'intercepta'] as const) if (v[campo][t]) expect(v[campo][t]).toEqual([]);
              if (G.fase === 'dicas' && v.dicas[t]) expect(v.dicas[t]).toEqual([]);
            }
            if (G.codificador[t] !== p) expect(v.codigo[t]).toBeNull();
          }
        },
      });
    }
  });
});
