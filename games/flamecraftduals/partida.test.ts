import { describe, expect, it } from 'vitest';
import { cena, jogar, malformados, mesa, type Cand } from '../_teste/util';
import { FcGame, MAX_PILHA, type FcState } from './game';
import { CARTAS, CASAS, CORES, DUPLAS, ENCAIXES, FONTES, LISTA_MIMOS, VIZINHAS, casaEm, cartaDe, encaixe } from './dados';

const C = casaEm(0, 0), L = casaEm(1, 0), LL = casaEm(2, 0), N = casaEm(0, 1), O = casaEm(-1, 0);
const limpo = (G: FcState) => {
  G.tab = CASAS.map(() => []);
  for (const j of Object.values(G.jog)) j.mao = [];
  G.etapa = 'pontuar'; G.saco = ['pao', 'pao', 'pao', 'pao']; G.baralho = CARTAS.map((c) => c.id);
};
const poder = (G: FcState, opcoes: FcState['ativo'] extends infer A ? (A extends { opcoes: infer O } ? O : never) : never, casa = C) => { G.etapa = 'ativar'; G.ativo = { casa, opcoes, ferro: null, plantas: [] }; };
const vez = (m: { ctx: { currentPlayer: string } }) => m.ctx.currentPlayer;

describe('vila fornalha: dados', () => {
  it('19 casas, 42 cartas, 6 duplas e 6 chafarizes', () => {
    expect(CASAS).toHaveLength(19);
    expect(VIZINHAS[C]).toHaveLength(6);
    expect(CARTAS).toHaveLength(42);
    expect(new Set(CARTAS.map((c) => c.nome)).size).toBe(42);
    expect(DUPLAS).toHaveLength(6);
    expect(FONTES).toHaveLength(6);
    for (const forma of Object.values(ENCAIXES)) expect(forma.length).toBeGreaterThan(0);
  });
  it('encaixe gira mas não espelha, e usa só o topo', () => {
    const tab = CASAS.map(() => [] as string[]);
    tab[C] = ['pao']; tab[L] = ['cristal']; tab[N] = ['carne'];
    expect(encaixe(tab, { forma: 'triangulo', icones: ['pao', 'cristal', 'carne'] })).toEqual([C, L, N]);
    expect(encaixe(tab, { forma: 'triangulo', icones: ['pao', 'carne', 'cristal'] })).toBeNull();
    tab[L] = ['cristal', 'ferro'];
    expect(encaixe(tab, { forma: 'triangulo', icones: ['pao', 'cristal', 'carne'] })).toBeNull();
    tab[L] = ['cristal.ferro'];
    expect(encaixe(tab, { forma: 'triangulo', icones: ['pao', 'ferro', 'carne'] })).not.toBeNull();
  });
});

describe('vila fornalha: regras', () => {
  it('preparação: anel com 6 cores, 30 no saco, 2 cartas e 3 moedas', () => {
    const m = cena(FcGame, 2);
    expect(m.G.tab.flat().sort()).toEqual([...CORES].sort());
    expect(m.G.tab[C]).toEqual([]);
    expect(m.G.saco).toHaveLength(30);
    expect(m.G.reserva).toHaveLength(6);
    expect(Object.values(m.G.jog as FcState['jog']).map((j) => [j.mao.length, j.moedas])).toEqual([[2, 3], [2, 3]]);
    expect(vez(m)).toBe(m.G.primeiro);
    expect(cena(FcGame, 2, () => {}, { chafariz: true }).G.saco).toHaveLength(24);
  });
  it('puxa, coloca (pilha até 3) e ativa ou não', () => {
    const m = cena(FcGame, 2, (G: FcState) => { limpo(G); G.etapa = 'colocar'; G.mao = ['pao']; G.tab[C] = ['ferro', 'ferro', 'ferro']; G.tab[L] = ['ferro']; });
    const p = vez(m);
    expect(m.j(p, 'colocar', 0, C)).toBe(false);
    expect(m.j(p, 'colocar', 0, L)).toBe(true);
    expect(m.G.etapa).toBe('ativar');
    expect(m.j(p, 'cristal')).toBe(false);
    expect(m.j(p, 'pao')).toBe(true);
    expect(m.G.etapa).toBe('colocar');
  });
  it('cristal: 3 na mão, coloca 1 sem ativar e devolve 2', () => {
    const m = cena(FcGame, 2, (G: FcState) => { limpo(G); poder(G, ['cristal']); });
    const p = vez(m);
    m.j(p, 'cristal');
    expect(m.G.mao).toHaveLength(3);
    m.j(p, 'colocar', 1, C);
    expect(m.G.etapa).toBe('pontuar');
    expect(m.G.saco).toHaveLength(3);
  });
  it('churrasco, ferro e poção', () => {
    const c = cena(FcGame, 2, (G: FcState) => { limpo(G); G.tab[L] = ['pao']; poder(G, ['carne']); });
    expect(c.j(vez(c), 'carne', LL, N)).toBe(false);
    expect(c.j(vez(c), 'carne', L, casaEm(-2, 2))).toBe(true);
    const f = cena(FcGame, 2, (G: FcState) => { limpo(G); G.tab[C] = ['ferro']; G.tab[L] = ['pao', 'planta']; poder(G, ['ferro']); });
    const p = vez(f);
    expect(f.j(p, 'ferro', L, casaEm(-1, 0))).toBe(false);
    expect(f.j(p, 'ferro', L, LL)).toBe(true);
    expect(f.j(p, 'ferro', LL, L)).toBe(false);
    expect(f.j(p, 'ferro', L, C)).toBe(true);
    expect(f.G.tab[C]).toEqual(['ferro', 'pao']);
    expect(f.G.etapa).toBe('pontuar');
    const t = cena(FcGame, 2, (G: FcState) => { limpo(G); G.tab[C] = ['pocao']; G.tab[LL] = ['pao', 'ferro']; poder(G, ['pocao']); });
    expect(t.j(vez(t), 'pocao', C, LL)).toBe(true);
    expect([t.G.tab[C], t.G.tab[LL]]).toEqual([['ferro'], ['pao', 'pocao']]);
  });
  it('planta encadeia sem voltar para quem já ativou', () => {
    const m = cena(FcGame, 2, (G: FcState) => { limpo(G); G.tab[C] = ['planta']; G.tab[L] = ['planta']; G.tab[LL] = ['carne']; poder(G, ['planta']); G.ativo!.plantas = [C]; });
    const p = vez(m);
    expect(m.j(p, 'planta', L)).toBe(true);
    expect(m.j(p, 'planta', C)).toBe(false);
    expect(m.j(p, 'planta', LL)).toBe(true);
    expect(m.G.ativo.opcoes).toEqual(['carne']);
    expect(m.j(p, 'carne', L, N)).toBe(true);
  });
  it('pontua, moeda devolve 2 ao fundo e completa a mão', () => {
    const m = cena(FcGame, 2, (G: FcState) => {
      limpo(G); G.tab[C] = ['pao']; G.tab[L] = ['pao']; G.tab[LL] = ['cristal'];
      G.jog['0'].mao = ['pao0', 'ferro6']; G.jog['1'].mao = ['pao0', 'ferro6'];
    });
    const p = vez(m);
    expect(m.j(p, 'pontuar', 'ferro6')).toBe(false);
    expect(m.j(p, 'pontuar', 'pao0')).toBe(true);
    expect(m.j(p, 'gastar')).toBe(true);
    expect(m.j(p, 'encerrar')).toBe(false);
    expect(m.j(p, 'devolver', ['ferro6'])).toBe(false);
    const mao = m.G.jog[p].mao.slice(0, 2);
    expect(m.j(p, 'devolver', mao)).toBe(true);
    expect(m.G.baralho.slice(-2)).toEqual(mao);
    expect(m.j(p, 'gastar')).toBe(false);
    expect(m.j(p, 'encerrar')).toBe(true);
    expect(m.G.jog[p].mao).toHaveLength(2);
    expect(m.G.jog[p].moedas).toBe(2);
    expect(vez(m)).not.toBe(p);
  });
  it('última ficha do saco: termina o turno, o outro tem a última chance e vence quem tem mais', () => {
    const m = cena(FcGame, 2, (G: FcState) => { limpo(G); G.etapa = 'puxar'; G.saco = ['pao']; G.jog['0'].moedas = 3; G.jog['1'].moedas = 3; });
    const p = vez(m);
    m.j(p, 'puxar');
    m.j(p, 'colocar', 0, C);
    m.j(p, 'pular');
    m.j(p, 'encerrar');
    expect(m.G.final).toBe(true);
    const q = vez(m);
    expect(q).not.toBe(p);
    expect(m.j(q, 'puxar')).toBe(false);
    expect(m.j(q, 'encerrar')).toBe(true);
    expect(m.ctx.gameover.vencedores).toHaveLength(2);
  });
  it('a reserva entra quando o saco não basta', () => {
    const m = cena(FcGame, 2, (G: FcState) => { limpo(G); G.saco = ['ferro']; poder(G, ['cristal']); });
    m.j(vez(m), 'cristal');
    expect(m.G.mao).toHaveLength(3);
    expect(m.G.reserva).toEqual([]);
    expect(m.G.gatilho).toBe(vez(m));
  });
  it('chafariz: 4 em linha, um por turno, bloqueia a casa e guarda uma ficha', () => {
    const m = cena(FcGame, 2, (G: FcState) => {
      limpo(G); for (const i of [casaEm(-2, 0), O, C, L]) G.tab[i] = ['pao']; G.tab[N] = ['ferro', 'cristal']; G.fontes = FONTES.map((f) => f.id);
    }, { chafariz: true });
    const p = vez(m);
    expect(m.j(p, 'reivindicar', 'fonte-ferro')).toBe(false);
    expect(m.j(p, 'reivindicar', 'fonte-pao')).toBe(true);
    expect(m.j(p, 'encerrar')).toBe(false);
    expect(m.j(p, 'moverChafariz', N, 0)).toBe(true);
    expect([m.G.chafariz, m.G.tab[N], m.G.jog[p].guardado]).toEqual([N, [], 'ferro']);
    m.j(p, 'encerrar');
    const q = vez(m);
    m.j(q, 'puxar'); 
    expect(m.j(q, 'colocar', 0, N)).toBe(false);
    m.j(q, 'colocar', 0, LL); m.j(q, 'pular'); m.j(q, 'encerrar');
    expect(m.G.etapa).toBe('colocar');
    expect(m.G.mao).toEqual(['ferro']);
  });
  it('solo: paga moeda quando não faz carta, perde sem moedas e vence com os 6 chafarizes', () => {
    const m = cena(FcGame, 1, limpo);
    expect(m.j('0', 'encerrar')).toBe(true);
    expect(m.G.jog['0'].moedas).toBe(2);
    const d = cena(FcGame, 1, (G: FcState) => { limpo(G); G.jog['0'].moedas = 0; });
    d.j('0', 'encerrar');
    expect(d.ctx.gameover.solo.venceu).toBe(false);
    const v = cena(FcGame, 1, (G: FcState) => { limpo(G); for (const i of [casaEm(-2, 0), O, C, L]) G.tab[i] = ['pao']; G.chafariz = N; G.fontes = ['fonte-pao']; G.fila = []; });
    v.j('0', 'reivindicar', 'fonte-pao'); v.j('0', 'moverChafariz', LL, 0); v.j('0', 'encerrar');
    expect(v.ctx.gameover.solo.venceu).toBe(true);
  });
  it('solo: o navegador não revela a próxima carta de chafariz', () => {
    const m = mesa(FcGame, 1, 'fonte');
    const s = structuredClone(m.inicial);
    s.G.pend = { tipo: 'chafariz' };
    s.G.fontes = [];
    const casa = casaEm(2, 0);
    expect((m.prever(s, '0', ['moverChafariz', casa, 0]) as { G: FcState }).G.fontes).not.toContain('');
    const res = m.mover(s, '0', ['moverChafariz', casa, 0]);
    expect((res.s as { G: FcState }).G.fontes).toHaveLength(1);
  });
  it('mimos: cada um escolhe um diferente e os efeitos valem', () => {
    const m = cena(FcGame, 2, () => {}, { mimos: true });
    const p = vez(m);
    expect(m.j(p, 'escolherMimo', 'trindade')).toBe(true);
    expect(m.j(vez(m), 'escolherMimo', 'trindade')).toBe(false);
    expect(m.j(vez(m), 'escolherMimo', 'vidente')).toBe(true);
    expect(vez(m)).toBe(p);
    expect(m.G.jog[p].mao).toHaveLength(3);
    expect(m.G.abertas).toHaveLength(2);
    m.j(p, 'gastar');
    expect(m.j(p, 'comprar', 0)).toBe(true);
    expect(m.j(p, 'comprar', -1)).toBe(true);
    expect(m.G.pend).toEqual({ tipo: 'devolver', n: 2 });
  });
  it('fagulha pontua na hora e compra outra; joia, floreio e alfaiate', () => {
    const base = (G: FcState) => { limpo(G); G.mimos = ['fagulha', 'floreio']; G.tab[C] = ['pao']; G.tab[L] = ['pao']; G.tab[LL] = ['cristal']; G.baralho = ['pao0', 'ferro6', 'ferro5']; };
    const m = cena(FcGame, 2, base);
    const p = vez(m);
    m.j(p, 'fagulha');
    expect(m.G.jog[p].feitas).toEqual(['pao0']);
    expect(m.G.jog[p].mao).toEqual(['ferro6']);
    const f = cena(FcGame, 2, base);
    expect(f.j(vez(f), 'floreio', C, N)).toBe(true);
    const j = cena(FcGame, 2, (G: FcState) => { limpo(G); G.mimos = ['joia', 'alfaiate']; G.etapa = 'colocar'; G.mao = ['pao']; G.saco = ['ferro', 'cristal']; });
    expect(j.j(vez(j), 'joia', 0, 'carne')).toBe(false);
    expect(j.j(vez(j), 'joia', 0, 'ferro')).toBe(true);
    expect([j.G.mao, [...j.G.saco].sort()]).toEqual([['ferro'], ['cristal', 'pao']]);
    const a = cena(FcGame, 2, (G: FcState) => { limpo(G); G.mimos = ['alfaiate']; G.etapa = 'colocar'; G.mao = ['pao']; });
    expect(a.j(vez(a), 'alfaiate')).toBe(true);
    expect(a.G.mao).toHaveLength(2);
  });
  it('argumentos malformados não lançam exceção', () => {
    for (const n of [1, 2]) expect(malformados(FcGame, n, 's')).toEqual([]);
  });
});

describe('vila fornalha: partidas simuladas', () => {
  const idx = CASAS.map((_, i) => i);
  const candidatos = (G: FcState, _ctx: unknown, p: string, r: { mistura<T>(a: T[]): T[] }): Cand[][] => {
    const j = G.jog[p];
    if (G.etapa === 'mimo') return [LISTA_MIMOS.map((x): Cand => ['escolherMimo', x])];
    if (G.pend?.tipo === 'comprar') return [[-1, 0, 1].map((x): Cand => ['comprar', x])];
    if (G.pend?.tipo === 'devolver') return [[['devolver', r.mistura(j.mao).slice(0, G.pend.n)]]];
    if (G.pend?.tipo === 'chafariz') return [r.mistura(idx).flatMap((c) => [0, 1, 2].map((k): Cand => ['moverChafariz', c, k]))];
    const moeda: Cand[] = [['gastar'], ['fagulha'], ['alfaiate'], ['joia', 0, G.saco[0]]];
    if (G.etapa === 'puxar') return [[['puxar'], ['gastar']]];
    if (G.etapa === 'colocar') return [[...idx.map((c): Cand => ['colocar', 0, c]), ...moeda.slice(2)]];
    if (G.etapa === 'ativar') {
      const v = VIZINHAS[G.ativo!.casa];
      return [[['pao'], ['cristal'], ...v.flatMap((a) => [['planta', a] as Cand, ...r.mistura(idx).slice(0, 2).map((b): Cand => ['carne', a, b]), ...VIZINHAS[a].slice(0, 2).map((b): Cand => ['ferro', a, b])]), ...r.mistura(idx).slice(0, 8).map((a): Cand => ['pocao', a, idx[(a + 5) % 19]]), ['pular']]];
    }
    const pontua: Cand[] = [...j.mao.map((id): Cand => ['pontuar', id]), ...G.fontes.map((id): Cand => ['reivindicar', id])];
    return [pontua, [['encerrar'], ...moeda.slice(0, 2), ['floreio', G.tab.findIndex((t) => t.length), r.mistura(idx)[0]]]];
  };
  const fichas = (G: FcState) => G.tab.flat().length + G.saco.length + G.reserva.length + G.mao.length + Object.values(G.jog).filter((j) => j.guardado).length;
  for (const [n, setup] of [[1, {}], [2, {}], [2, { chafariz: true }], [2, { mimos: true }], [2, { mimos: true, chafariz: true }]] as const) {
    it(`${n} jogador(es) ${JSON.stringify(setup)}: termina, conserva peças e não vaza`, () => {
      for (let i = 0; i < 40; i++) {
        const fim = jogar({
          game: FcGame, n, setup, seed: `v${i}`, candidatos,
          checar: (G: FcState) => {
            expect(G.tab.every((t) => t.length <= MAX_PILHA)).toBe(true);
            if (G.chafariz !== null) expect(G.tab[G.chafariz]).toEqual([]);
            // Fim de jogo ou última chance podem deixar a ficha guardada de fora.
            const total = 36 - (G.opc.chafariz ? 6 : 0) + 6 + (G.mimos.length === 2 && G.mimos.includes('chamego') ? 1 : 0);
            expect(fichas(G)).toBe(total);
            const cartas = [...G.baralho, ...G.abertas, ...Object.values(G.jog).flatMap((j) => [...j.mao, ...j.feitas])].filter((id) => cartaDe(id).forma !== 'fila');
            expect(new Set(cartas).size).toBe(42);
          },
          visao: (v: FcState, _G, p) => {
            expect(v.baralho.every((c) => c === '')).toBe(true);
            for (const q of Object.keys(v.jog)) if (q !== p) expect(v.jog[q].mao.every((c) => c === '')).toBe(true);
          },
        });
        expect(fim.ctx.gameover).toBeTruthy();
      }
    });
  }
});
