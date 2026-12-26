import { describe, expect, it } from 'vitest';
import { cena, jogar, malformados, type Cand } from '../_teste/util';
import { baralho, FASES, naipe } from './cartas';
import { IgarapeGame, rodadas, sortearMissoes, status, validas, vencedor, type IgarapeState } from './game';

const candidatos = (G: IgarapeState, _: unknown, p: string): Cand[][] =>
  (G.etapa === 'resultado' ? [[['continuar']]] : [p === G.vez ? validas(G, p).map((c) => ['jogar', c]) : [], [['sinal', 0, 'quantas']]]);

describe('igarape', () => {
  it('o baralho se divide por igual', () => {
    for (const n of [3, 4, 5]) expect(baralho(n).length % n).toBe(0);
  });

  it('argumentos malformados não lançam exceção', () => {
    expect(malformados(IgarapeGame, 3, 's', { fase: 'x' })).toEqual([]);
  });

  it('partidas em todas as fases não travam, não perdem cartas e escondem mãos', () => {
    for (const n of [3, 4, 5]) for (let fase = 1; fase <= FASES.length; fase++) {
      jogar({
        game: IgarapeGame, n, seed: `s${fase}`, setup: { fase }, candidatos,
        parar: (G: IgarapeState) => G.tentativa > 3 || G.fase > fase,
        checar: (G: IgarapeState) => {
          const todas = [...Object.values(G.maos).flat(), ...G.mesa.map((j) => j.c), ...G.vazas.flatMap((v) => v.cartas.map((j) => j.c))];
          expect(new Set(todas).size).toBe(baralho(n).length);
          expect(todas).toHaveLength(baralho(n).length);
        },
        visao: (v: IgarapeState, _, p) => {
          for (const [q, m] of Object.entries(v.maos)) if (q !== p) expect(m.every((c) => c === -1)).toBe(true);
        },
      });
    }
  });

  it('missões sorteadas não se contradizem', () => {
    let h = 1;
    const random = { Shuffle: <T>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { h = (h * 48271) % 2147483647; const j = h % (i + 1); [b[i], b[j]] = [b[j], b[i]]; } return b; } };
    for (const n of [3, 4, 5]) for (let fase = 1; fase <= FASES.length; fase++) for (let k = 0; k < 100; k++) {
      const ms = sortearMissoes(fase, Array.from({ length: n }, (_, i) => String(i)), random);
      expect(ms).toHaveLength(FASES[fase - 1].missoes.length);
      for (const m of ms) {
        const outras = ms.filter((x) => x !== m && x.p === m.p);
        expect(m.p).toBeDefined();
        if (m.tipo === 'nenhuma' || m.tipo === 'vazas') expect(outras).toEqual([]);
        if (m.tipo === 'capturar') expect(outras.some((x) => x.tipo === 'seco' && x.naipe === naipe(m.carta!))).toBe(false);
      }
    }
  });

  it('lume vence e naipe precisa ser seguido', () => {
    expect(vencedor([{ p: '0', c: 9 }, { p: '1', c: 301 }, { p: '2', c: 109 }])).toBe('1');
    expect(vencedor([{ p: '0', c: 2 }, { p: '1', c: 109 }, { p: '2', c: 5 }])).toBe('2');
    const G = { mesa: [{ p: '0', c: 3 }], maos: { '1': [4, 105] } } as unknown as IgarapeState;
    expect(validas(G, '1')).toEqual([4]);
  });

  const armar = (fase: number) => cena(IgarapeGame, 3, (G: IgarapeState) => {
    G.fase = fase; G.vez = '0'; G.maos = { '0': [9, 1], '1': [2, 3], '2': [4, 5] };
    G.missoes = [{ p: '0', tipo: 'capturar', carta: 2 }];
  }, { fase });

  it('cumpriu: avança; na última fase, todos vencem', () => {
    for (const fase of [1, FASES.length]) {
      const c = armar(fase);
      expect(c.j('1', 'jogar', 2)).toBe(false);
      c.j('0', 'jogar', 9); c.j('1', 'jogar', 2); c.j('2', 'jogar', 4);
      expect(c.G.venceu).toBe(true);
      if (fase === 1) { expect(c.j('2', 'continuar')).toBe(true); expect(c.G.fase).toBe(2); }
      else expect(c.ctx.gameover.vencedores).toHaveLength(3);
    }
  });

  it('falhou: repete a fase', () => {
    const c = armar(1);
    c.j('0', 'jogar', 1); c.j('1', 'jogar', 2); c.j('2', 'jogar', 4);
    expect(c.G.venceu).toBe(false);
    c.j('0', 'continuar');
    expect([c.G.fase, c.G.tentativa]).toEqual([1, 2]);
  });

  it('rádio: uma vez por pessoa, contado pelo servidor, só entre vazas', () => {
    const c = armar(1);
    expect(c.j('2', 'sinal', 0, 'quantas')).toBe(true);
    expect(c.G.sinais[0].n).toBe(2);
    expect(c.j('2', 'sinal', 0, 'altas')).toBe(false);
    c.j('0', 'jogar', 9);
    expect(c.j('1', 'sinal', 0, 'quantas')).toBe(false);
  });

  it('rádio conta Lumes altos também com 3', () => {
    const c = cena(IgarapeGame, 3, (G: IgarapeState) => { G.maos['1'] = [301, 302, 303]; });
    expect(c.j('1', 'sinal', 3, 'altas')).toBe(true);
    expect(c.G.sinais[0].n).toBe(2);
  });

  it('ordem errada falha', () => {
    const ids = ['0', '1', '2'];
    const G = { vazas: [{ p: '0', cartas: [{ p: '0', c: 2 }] }], missoes: [{ p: '1', tipo: 'capturar', carta: 1, ordem: 1 }, { p: '0', tipo: 'capturar', carta: 2, ordem: 2 }] } as unknown as IgarapeState;
    expect(rodadas(ids)).toBe(10);
    expect(status(G, ids, G.missoes[1])).toBe('falha');
  });
});
