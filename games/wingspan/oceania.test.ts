import { describe, expect, it } from 'vitest';
import { baralhoDe } from './cartas';
import { comidasDaFace, faces, pagamentos, rende } from './apoio';
import { ajustarNectar, CARTAS_AUTOMA } from './automa';
import { avancar, FILEIRA_OC, pontosNectar, TURNOS, turnosDaRodada } from './motor';
import { bonus } from './objetivos';
import { prepararMesa } from './game';
import { partidaAleatoria } from './simular';
import { sorte } from './teste-apoio';

describe('pacote Oceania', () => {
  it('aves só entram quando ligado; quem não voa conta como grande e como miúda', () => {
    expect(baralhoDe({}).some((id) => id.startsWith('o'))).toBe(false);
    expect(baralhoDe({ oceania: true }).some((id) => id === 'o1')).toBe(true);
    expect(bonus('asas').serve!({ env: 0 } as never)).toBe(true);
    expect(bonus('miudos').serve!({ env: 0 } as never)).toBe(true);
  });
  it('tabuleiro novo e meta vazia', () => {
    expect(FILEIRA_OC.f.map((c) => c.n)).toEqual([1, 2, 2, 2, 3, 4]);
    expect(FILEIRA_OC.c.map((c) => c.n)).toEqual([1, 2, 2, 2, 3, 4]);
    const G = prepararMesa(['0', '1'], sorte(2), { oceania: true });
    G.metasRodada = ['semmeta', 'aves', 'trios', 'postas'];
    G.rodada = 1;
    expect(turnosDaRodada(G)).toBe(TURNOS[1] + 1);
  });
  it('dados: as 6 faces, com néctar junto de semente e de fruta', () => {
    const G = prepararMesa(['0', '1'], sorte(3), { oceania: true });
    expect(faces(G).map((f) => comidasDaFace(f).join('')).sort()).toEqual(['fn', 'i', 'is', 'p', 'r', 'sn']);
    expect(rende('x', 's') && rende('y', 'f')).toBe(true);
    expect(rende('x', 'f')).toBe(false);
    expect(G.jogadores['0'].comida.n).toBe(1);
    expect(prepararMesa(['0', '1'], sorte(3)).jogadores['0'].comida.n).toBe(0);
  });
  it('néctar pago ao jogar fica na fileira; o que sobra se perde só no Oceania', () => {
    for (const [oceania, sobra] of [[true, 0], [false, 2]] as const) {
      const r = sorte(4);
      const G = prepararMesa(['0', '1'], r, { oceania, americas: !oceania });
      const ave = G.jogadores['0'].mao[0];
      Object.assign(G.jogadores['0'].comida, { i: 0, s: 0, p: 0, f: 0, r: 0, n: 1 });
      G.fila = [{ t: 'pagaComida', p: '0', ave, custo: ['r'] }, { t: 'coloca', p: '0', ave, hab: 'c' }];
      avancar({ G, r });
      expect(G.jogadores['0'].gasto?.c ?? 0).toBe(oceania ? 1 : 0);
      G.jogadores['1'].comida.n = 2;
      G.fila = [{ t: 'fecharRodada', p: '0' }];
      G.pergunta = null;
      avancar({ G, r });
      expect(G.jogadores['1'].comida.n).toBe(sobra);
    }
  });
  it('pontos do néctar gasto: 5 e 2, empates dividem, Rival começa com 3 a 5', () => {
    const G = prepararMesa(['0', '1', '2'], sorte(5), { oceania: true });
    G.jogadores['0'].gasto = { f: 2, c: 1, a: 0 };
    G.jogadores['1'].gasto = { f: 2, c: 3, a: 0 };
    G.jogadores['2'].gasto = { f: 1, c: 0, a: 0 };
    expect(pontosNectar(G)).toEqual({ '0': 3 + 2, '1': 3 + 5, '2': 0 });
    expect(prepararMesa(['0'], sorte(5), { oceania: true, dificuldade: 2 }).automa!.gasto).toEqual({ f: 5, c: 5, a: 5 });
  });
  it('néctar é curinga, mas não entra na troca 2 por 1', () => {
    const com = (x: object) => ({ i: 0, s: 0, p: 0, f: 0, r: 0, n: 0, ...x });
    expect(pagamentos(com({ n: 1 }), ['r'])).toEqual(['n']);
    expect(pagamentos(com({ n: 1, s: 1 }), ['r'])).toEqual(['n']);
    expect(pagamentos(com({ f: 1, s: 1 }), ['n'])).toEqual(['fs']);
  });
  it('Rival ajusta o néctar gasto com 2 cartas no fim da rodada', () => {
    const r = sorte(6);
    const G = prepararMesa(['0'], r, { oceania: true });
    // carta 1: cubo só na seção 3 (alagado); carta 5: nas seções 1 (floresta) e 3
    expect(CARTAS_AUTOMA[1].rodadas.map((x) => x.includes('+'))).toEqual([false, false, true, false]);
    G.automa!.baralho = [5, 1];
    ajustarNectar(G, r);
    expect(G.automa!.gasto).toEqual({ f: 5, c: 4, a: 6 });
  });
  for (const n of [1, 2, 5]) {
    it(`partidas completas com ${n}`, () => {
      for (let s = 1; s <= 40; s++) expect(partidaAleatoria(n, s * 1299709 + n, { oceania: true, europa: s % 2 === 0 }).fim).toBeTruthy();
    }, 120000);
  }
});
