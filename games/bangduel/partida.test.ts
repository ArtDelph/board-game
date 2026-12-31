import { describe, expect, it } from 'vitest';
import { agir, avancar, jogadas, ORDEM, preparar, quemAge, visao, type State } from './game';
import { baralho, PERSONAGENS } from './cartas';

const sorte = (seed: number) => {
  let s = seed;
  const r = () => (s = (s * 48271) % 2147483647) / 2147483647;
  return { Die: (n: number) => 1 + Math.floor(r() * n), Shuffle: <T,>(a: T[]) => a.map((x) => [r(), x] as const).sort((x, y) => x[0] - y[0]).map((x) => x[1]) };
};
/** Todas as cartas, onde quer que estejam. */
const cartas = (G: State) => [
  ...G.descarte, ...(G.comum ?? []),
  ...ORDEM.flatMap((p) => [...G.jog[p].mao, ...G.jog[p].deck, ...G.jog[p].pers.flatMap((x) => x?.equip ?? [])]),
  ...G.pilha.flatMap((t) => ('cartas' in t ? t.cartas : 'equips' in t ? t.equips : [])),
];

describe('Bang! The Duel', () => {
  it('baralhos de 40 com os símbolos do manual', () => {
    const todas = [...baralho('l'), ...baralho('o')];
    expect(baralho('l')).toHaveLength(40);
    expect(baralho('o')).toHaveLength(40);
    expect(['b', 's', 'd', 'h'].map((s) => todas.filter((c) => c.s === s).length)).toEqual([20, 20, 10, 30]);
    expect(Object.values(PERSONAGENS).filter((p) => p.lado === 'l')).toHaveLength(12);
  });

  it('partidas aleatórias terminam sem perder carta', () => {
    let terminadas = 0;
    const todas = cartas(preparar(sorte(1))).map((x) => x.id).sort().join();
    for (let seed = 1; seed <= 100; seed++) {
      const random = sorte(seed);
      const c = { G: preparar(random), random };
      avancar(c);
      for (let passo = 0; passo < 4000 && !c.G.vencedor; passo++) {
        const [p] = quemAge(c.G);
        const l = jogadas(c.G, p);
        expect(l.length, `seed ${seed}: parado em ${JSON.stringify(c.G.pilha.at(-1))}`).toBeGreaterThan(0);
        // Encerrar o turno só de vez em quando, para as cartas serem usadas.
        const sem = l.filter((a) => a.k !== 'fim');
        const a = sem.length && random.Die(5) > 1 ? sem[random.Die(sem.length) - 1] : l[random.Die(l.length) - 1];
        expect(agir(c, p, a.k)).toBe(true);
        expect(cartas(c.G).map((x) => x.id).sort().join(), `seed ${seed}: ${a.k}`).toBe(todas);
      }
      if (c.G.vencedor) terminadas++;
    }
    expect(terminadas).toBeGreaterThan(95);
  }, 60_000);

  it('os dois caem juntos com um só na reserva', () => {
    const random = sorte(3);
    const G = preparar(random);
    const c = { G, random };
    for (const p of ORDEM) expect(agir(c, p, 'ac:0')).toBe(true);
    const j = G.jog['1'];
    j.ac = 1;
    j.reserva = j.reserva.slice(0, 1);
    for (const x of j.pers) x!.vida = 0;
    G.pilha.push({ k: 'elim' });
    avancar(c);
    expect(j.pers[j.ac]).toBeTruthy();
    expect(jogadas(G, G.vez).length).toBeGreaterThan(0);
  });

  it('a visão esconde mãos, baralhos e reservas', () => {
    const G = preparar(sorte(7));
    for (const eu of ['0', '1', null]) {
      const v = visao(G, eu);
      for (const p of ORDEM) {
        expect(v.jog[p].deck.every((c) => c.t === '?')).toBe(true);
        if (p !== eu) expect(v.jog[p].mao.every((c) => c.t === '?') && v.jog[p].reserva.every((r) => r === '?')).toBe(true);
      }
    }
  });
});
