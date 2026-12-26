import { describe, expect, it } from 'vitest';
import { DetetiveGame, destinos, respostas, type DetetiveState } from './game';
import { INICIO, PASSAGEM, LADO, PORTAS, SALA, VAOS, alcance, casa, ehCorredor, salaEm } from './regras';
import { cena, jogar, malformados, type Cand } from '../_teste/util';

const cands = (G: DetetiveState, ctx: any, p: string, r: any): Cand[][] => {
  if (G.etapa === 'responder') return [respostas(G.mao[p], G.palpites[G.palpites.length - 1].trio).map((c) => ['mostrar', c])];
  const sabe = new Set([...G.mao[p], ...G.visto[p].map((v) => v.carta)]);
  const livre = (ini: number, n: number) => Array.from({ length: n }, (_, i) => ini + i).filter((c) => !sabe.has(c));
  const s = livre(0, 6), a = livre(6, 6), c = livre(12, 9);
  if (s.length * a.length * c.length === 1 || r.r() < 0.003) return [[['acusar', s[0], a[0], c[0]]]];
  const palpites: Cand[] = s.flatMap((x) => a.map((y) => ['sugerir', x, y]));
  if (G.etapa === 'mover') return [palpites, [['rolar'], ['passagem']]];
  if (G.etapa === 'andar') {
    const d = destinos(G);
    // Sem cômodo ao alcance, vai à casa mais perto de um que ainda interessa (a lista do alcance sai em ordem de distância).
    const rotas = c.map((x) => alcance(SALA + x - 12, 999, G.lugar.filter((l) => l !== G.lugar[G.peao[p]])));
    const longe = (x: number) => Math.min(...rotas.map((rota) => { const i = rota.indexOf(x); return i < 0 ? 1e9 : i; }));
    const perto = [...d].filter((x) => x < SALA).sort((x, y) => longe(x) - longe(y)).slice(0, 1);
    return [d.filter((x) => c.includes(x - SALA + 12)).map((x) => ['andar', x]), perto.map((x) => ['andar', x]), [...d.map((x) => ['andar', x]), ['encerrar']]];
  }
  return [G.etapa === 'sugerir' ? palpites : [], [['encerrar']]];
};

describe('detetive', () => {
  for (const n of [3, 4, 5, 6]) it(`partidas inteiras com ${n}`, () => {
    for (let k = 0; k < 6; k++) {
      const { ctx } = jogar({
        game: DetetiveGame, n, seed: `det-${k}`, candidatos: cands as any,
        checar: (G: DetetiveState) => {
          expect([...Object.values(G.mao).flat(), ...G.caso!].sort((x, y) => x - y)).toEqual(Array.from({ length: 21 }, (_, i) => i));
          const corredor = G.lugar.filter((l) => l < SALA);
          expect(new Set(corredor).size).toBe(corredor.length);
        },
        visao: (v: DetetiveState, G, p, ctx) => {
          if (ctx.gameover) return;
          if (p === null || !G.fora[p]) expect(v.caso).toBeNull();
          for (const q of ctx.playOrder) if (q !== p) { expect(v.mao[q].every((x) => x === -1)).toBe(true); expect(v.visto[q]).toEqual([]); }
        },
      });
      expect(ctx.gameover.vencedores).toHaveLength(1);
    }
  });
  it('mapa: portas coerentes, corredor único e todo cômodo alcançável', () => {
    for (const v of VAOS) {
      expect(salaEm(...v.dentro)).toBe(v.sala);
      expect(ehCorredor(casa(...v.fora))).toBe(true);
      expect(Math.abs(v.fora[0] - v.dentro[0]) + Math.abs(v.fora[1] - v.dentro[1])).toBe(1);
    }
    expect(new Set(PORTAS.flat()).size).toBe(VAOS.length); // uma casa não serve duas portas
    expect(PORTAS.every((p) => p.length > 0)).toBe(true);
    for (const c of INICIO) {
      expect(ehCorredor(c)).toBe(true);
      expect([c % LADO, Math.floor(c / LADO)].some((v) => v === 0 || v === LADO - 1)).toBe(true);
      // Com os outros peões parados no início, ainda dá para ir a todos os cômodos.
      expect(alcance(c, 999, INICIO).filter((l) => l >= SALA)).toHaveLength(9);
    }
    const corredor = Array.from({ length: LADO * LADO }, (_, i) => i).filter(ehCorredor);
    const achadas = new Set([INICIO[0], ...alcance(INICIO[0], 999, []).filter((l) => l < SALA)]);
    expect(achadas.size).toBe(corredor.length);
    for (let s = 0; s < 9; s++) expect(alcance(SALA + s, 999, []).filter((l) => l >= SALA)).toHaveLength(8);
    for (const [a, b] of Object.entries(PASSAGEM)) expect(PASSAGEM[b]).toBe(Number(a));
    // Porta ocupada tranca o cômodo de uma porta só.
    expect(alcance(SALA, 12, [PORTAS[0][0]])).toEqual([]);
  });
  it('acusação errada elimina, mas a pessoa segue respondendo; certa vence', () => {
    const c = cena(DetetiveGame, 3, (G) => {
      G.caso = [0, 6, 12]; G.mao = { 0: [1, 2, 3, 4, 5, 7], 1: [8, 9, 10, 11, 13, 14], 2: [15, 16, 17, 18, 19, 20] };
      G.peao = { 0: 0, 1: 1, 2: 2 }; G.lugar[1] = SALA; G.trazido[1] = true;
    });
    expect(c.j('0', 'acusar', 1, 6, 12)).toBe(true);
    expect(c.G.fora['0']).toBe(true);
    expect(c.j('1', 'sugerir', 1, 7)).toBe(true); // cartas do eliminado
    expect(c.G.palpites[0].semCarta).toEqual(['2']);
    expect(c.j('0', 'mostrar', 2)).toBe(false);
    expect(c.j('0', 'mostrar', 7)).toBe(true);
    expect(c.G.visto['1']).toEqual([{ carta: 7, de: '0', n: 1 }]);
    expect(c.j('1', 'sugerir', 0, 6)).toBe(false);
    expect(c.j('1', 'acusar', 0, 6, 12)).toBe(true);
    expect(c.ctx.gameover.winner).toBe('1');
  });
  it('argumentos malformados não lançam exceção', () => expect(malformados(DetetiveGame, 4, 's')).toEqual([]));
});
