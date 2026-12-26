import { describe, expect, it } from 'vitest';
import { cena } from '../_teste/util';
import { AbissalGame, pontosDaRota, podeJogar, type AbissalState } from './game';

// ids: rota*11 + k; k 0 e 1 = patrocínio, k 2..10 = 1..9.
const c = (rota: number, v: number) => rota * 11 + v + 1;

describe('abissal', () => {
  it('pontuação: custo, patrocínio e bônus', () => {
    expect(pontosDaRota([])).toBe(0);
    expect(pontosDaRota([c(0, 9)])).toBe(-8);
    expect(pontosDaRota([0, 1, c(0, 9)])).toBe(-24);
    expect(pontosDaRota([0, ...[1, 2, 3, 4, 5, 6].map((v) => c(0, v))])).toBe((21 - 17) * 2 + 15);
  });
  it('só sobe; patrocínio só antes do primeiro número', () => {
    expect(podeJogar([0], 1)).toBe(true);
    expect(podeJogar([c(0, 4)], 1)).toBe(false);
    expect(podeJogar([c(0, 4)], c(0, 3))).toBe(false);
    expect(podeJogar([c(0, 4)], c(0, 8))).toBe(true);
  });
  it('não recompra o próprio descarte na mesma vez', () => {
    const m = cena(AbissalGame, 2, (G: AbissalState) => { G.maos['0'][0] = c(2, 5); });
    expect(m.j('0', 'comprar', -1)).toBe(false);
    expect(m.j('0', 'descartar', c(2, 5))).toBe(true);
    expect(m.j('0', 'comprar', 2)).toBe(false);
    expect(m.j('0', 'comprar', -1)).toBe(true);
    expect(m.ctx.currentPlayer).toBe('1');
  });
  it('última carta fecha a rodada, alterna quem começa e a 3ª encerra', () => {
    const m = cena(AbissalGame, 2, (G: AbissalState) => { G.monte = [G.monte[0]]; G.maos['0'][0] = c(0, 9); });
    m.j('0', 'jogar', c(0, 9));
    m.j('0', 'comprar', -1);
    expect(m.G.rodada).toBe(2);
    expect(m.G.total['0']).toBe(-8);
    expect(m.G.historico[0]['0'][0]).toBe(-8);
    expect(m.ctx.currentPlayer).toBe('1');
    const f = cena(AbissalGame, 2, (G: AbissalState) => { G.rodada = 3; G.monte = [G.monte[0]]; });
    f.j('0', 'descartar', f.G.maos['0'][0]);
    f.j('0', 'comprar', -1);
    expect(f.ctx.gameover.vencedores).toEqual(['0', '1']);
  });
});
