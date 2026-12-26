import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cena, malformados } from '../_teste/util';
import { chave } from '../festa';
import { CATEGORIAS } from './categorias';
import { daVez, DizAiGame, LETRAS, topo } from './game';
import { lixo, SEMENTES } from '../_teste/lixo';

beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'], now: 1_000_000 }); });
afterEach(() => { vi.useRealTimers(); });

const iniciar = (n: number, d?: unknown) => {
  const c = cena(DizAiGame, n, undefined, d);
  c.j('0', 'comecar');
  return c;
};
/** A vez responde tudo com textos novos. */
const responder = (c: ReturnType<typeof iniciar>, tag: string) => {
  const p = c.G.vez;
  for (let i = 0; i < c.G.mesa.length; i++) if (c.G.vez === p && !c.G.mesa[i].feita) c.j(p, 'falar', i, `${tag} ${i}`);
};

describe('diz aí', () => {
  it('categorias sem repetição e suficientes para 10 jogadores com 5 cartas', () => {
    expect(CATEGORIAS.filter((w, i) => CATEGORIAS.findIndex((x) => chave(x) === chave(w)) !== i)).toEqual([]);
    expect(CATEGORIAS.length).toBeGreaterThanOrEqual(80);
  });

  it('argumentos malformados não lançam exceção', () => {
    expect(malformados(DizAiGame, 3, 's', { segundos: 'x', mao: -4 })).toEqual([]);
  });

  it('monta a mesa e esconde a mão alheia', () => {
    const c = iniciar(3);
    expect(c.G.mesa).toHaveLength(2);
    expect(c.G.monte).toHaveLength(7);
    const v = DizAiGame.playerView!({ G: c.G, ctx: c.ctx, playerID: '1' });
    expect(v.maos['1']).toHaveLength(3);
    expect(v.maos['0']).toEqual([]);
    expect(v.monte).toEqual([]);
  });

  it('responder as duas passa a vez e não aceita repetido', () => {
    const c = iniciar(2);
    const a = c.G.vez;
    c.j(a, 'falar', 0, 'Banana');
    c.j(a, 'falar', 1, 'Outra');
    expect(c.G.vez).not.toBe(a);
    c.j(c.G.vez, 'falar', 0, 'BANANA');
    expect(c.G.mesa[0].ditas).toHaveLength(1);
  });

  it('trocar empilha a carta e pagar leva a pilha inteira', () => {
    const c = iniciar(2);
    const a = c.G.vez;
    const carta = c.G.maos[a][0];
    c.j(a, 'trocar', 0, 0);
    expect(topo(c.G.mesa[0])).toBe(carta);
    expect(c.G.maos[a]).toHaveLength(2);
    c.j(a, 'pagar', c.G.mesa[0].id);
    expect(c.G.penas[a]).toBe(2);
  });

  it('juiz: primeiro avisa, depois penaliza', () => {
    const c = iniciar(2);
    const a = c.G.vez, b = a === '0' ? '1' : '0';
    c.j(a, 'falar', 0, 'um');
    c.j(a, 'falar', 1, 'dois');
    c.j(b, 'juiz', c.G.mesa[0].id, 0);
    expect(c.G.penas[a]).toBe(0);
    c.j(b, 'juiz', c.G.mesa[1].id, 0);
    expect(c.G.penas[a]).toBe(1);
    expect(c.G.vez).toBe(b);
  });

  it('acaba quando alguém paga sem monte; vence quem tem menos', () => {
    const c = iniciar(2);
    for (let k = 0; k < 20 && c.G.fase === 'vez'; k++) c.j(c.G.vez, 'pagar', c.G.mesa.find((s: any) => !s.feita)!.id);
    expect(c.G.fase).toBe('fim');
    expect(c.G.vencedores.length).toBeGreaterThan(0);
  });

  it('partida só respondendo continua sem travar', () => {
    const c = iniciar(4);
    for (let k = 0; k < 12; k++) responder(c, `r${k}`);
    expect(c.G.fase).toBe('vez');
  });
});

describe('diz aí: opções de sala', () => {
  const tudo = { tres: true, casual: true, letra: true };
  const resto = (c: ReturnType<typeof iniciar>) => c.G.vez === '0' ? '1' : '0';

  it('desligadas por padrão e com lixo', () => {
    const c = iniciar(2, { tres: 'sim', casual: 1, letra: {} });
    expect([c.G.tres, c.G.casual, c.G.letra]).toEqual([false, false, false]);
    expect(c.G.pessoais).toEqual({});
    expect(c.G.mesa[0].letra).toBeUndefined();
  });

  it('três categorias: responde 3, cobre a de outro e paga a própria', () => {
    const c = iniciar(3, { tres: true });
    const a = c.G.vez, b = c.ctx.playOrder.find((p: string) => p !== a)!;
    expect(Object.keys(c.G.pessoais)).toHaveLength(3);
    const carta = c.G.maos[a][0];
    c.j(a, 'trocar', null, 0, '__proto__');
    c.j(a, 'trocar', null, 0, b);
    expect(topo(c.G.pessoais[b])).toBe(carta);
    c.j(a, 'falar', 0, 'um');
    c.j(a, 'falar', 1, 'dois');
    expect(c.G.vez).toBe(a);
    c.j(a, 'pagar', c.G.pessoais[a].id);
    expect(c.G.penas[a]).toBe(1);
    expect(c.G.vez).not.toBe(a);
  });

  it('casual: sem pena nem juiz; encerra sem vencedor', () => {
    const c = iniciar(2, { casual: true });
    const a = c.G.vez, b = resto(c);
    c.j(a, 'falar', 0, 'um');
    c.j(b, 'juiz', c.G.mesa[0].id, 0);
    expect(c.G.avisados).toEqual([]);
    c.j(a, 'pagar', c.G.mesa[1].id);
    expect(c.G.penas[a]).toBe(0);
    expect(c.G.vez).toBe(b);
    c.j(a, 'encerrar');
    expect(c.G.fase).toBe('fim');
    expect(c.G.vencedores).toEqual([]);
  });

  it('letra: só vale resposta que começa com ela, sem acento', () => {
    const c = iniciar(2, { letra: true });
    const a = c.G.vez, l = c.G.mesa[0].letra!;
    expect(LETRAS).toContain(l);
    c.j(a, 'falar', 0, 'Xis');
    expect(c.G.mesa[0].ditas).toHaveLength(0);
    c.j(a, 'falar', 0, `${l === 'A' ? 'Á' : l === 'E' ? 'É' : l.toLowerCase()}bc`);
    expect(c.G.mesa[0].ditas).toHaveLength(1);
  });

  it.each([2, 10])('as três juntas com %i jogadores vão até o fim', (n) => {
    const c = iniciar(n, { ...tudo, mao: 5 });
    for (let k = 0; k < 200 && c.G.fase === 'vez'; k++) {
      const s = daVez(c.G).find((x: any) => !x.feita)!;
      c.j(c.G.vez, 'pagar', s.id);
    }
    expect(c.G.fase).toBe('fim');
  });

  it('argumentos malformados com tudo ligado', () => {
    expect(malformados(DizAiGame, 3, 's', tudo)).toEqual([]);
    const gerar = lixo(['falar', 'dupla', 'trocar', 'pagar', 'juiz'], ['falar']);
    for (const seed of SEMENTES) {
      const c = cena(DizAiGame, 3, undefined, { tres: true, letra: true }, seed);
      c.j('0', 'comecar');
      let n = seed.charCodeAt(0);
      const r = { int: (m: number) => (n = (n * 31 + 7) % 1009) % m, r: () => 0 };
      for (let k = 0; k < 80; k++) {
        const [p, nome, ...args] = gerar(c.G, c.ctx, r as any) as unknown as [string, string, ...any[]];
        expect(() => c.j(p, nome, ...args)).not.toThrow();
      }
    }
  });
});

describe('diz aí: categorias no centro', () => {
  it.each([1, 2, 3, 4])('%i no centro', (centro) => {
    const c = iniciar(2, { centro });
    expect(c.G.mesa).toHaveLength(centro);
    expect(c.G.monte).toHaveLength(4);
    const a = c.G.vez;
    c.G.mesa.forEach((_: unknown, i: number) => c.j(a, 'falar', i, `r${i}`));
    expect(c.G.vez).not.toBe(a);
  });

  it('dupla abre uma extra, que não é reposta; com 1 no centro não há dupla', () => {
    const c = iniciar(3, { centro: 3 });
    const a = c.G.vez;
    c.j(a, 'dupla', 0, 1, 'x', 'terceira');
    expect(c.G.mesa).toHaveLength(4);
    c.j(a, 'pagar', c.G.mesa[2].id);
    expect(c.G.mesa).toHaveLength(3);

    const um = iniciar(2, { centro: 1, tres: true });
    um.j(um.G.vez, 'dupla', 0, 1, 'x', 'terceira');
    expect(daVez(um.G).every((s: any) => !s.ditas.length)).toBe(true);
  });

  it('fora do limite vale a borda; tudo junto vai até o fim', () => {
    expect(iniciar(2, { centro: 9 }).G.mesa).toHaveLength(4);
    const c = iniciar(10, { centro: 4, tres: true, casual: true, letra: true, mao: 5 });
    for (let k = 0; k < 200 && c.G.fase === 'vez'; k++) c.j(c.G.vez, 'pagar', daVez(c.G).find((x: any) => !x.feita)!.id);
    expect(c.G.fase).toBe('fim');
  });
});
