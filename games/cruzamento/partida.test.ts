import { describe, expect, it, vi } from 'vitest';
import { chave } from '../festa';
import { cena, malformados, mesa } from '../_teste/util';
import { CruzamentoGame, problema } from './game';
import { PALAVRAS } from './palavras';

const comecada = (n = 3, setup?: unknown) => { const c = cena(CruzamentoGame, n, undefined, setup); c.j('0', 'comecar'); return c; };

describe('cruzamento', () => {
  it('tem cerca de 300 palavras curtas e sem repetição', () => {
    expect(PALAVRAS.length).toBeGreaterThanOrEqual(300);
    expect(new Set(PALAVRAS.map(chave)).size).toBe(PALAVRAS.length);
  });

  it('argumentos malformados não lançam exceção', () => {
    expect(malformados(CruzamentoGame, 3, 's', { grade: 'x' })).toEqual([]);
  });

  it('valida a dica', () => {
    const g = ['mar', 'maçã'];
    for (const t of ['', '  ', 'duas palavras', 'abc1', '-', 'Mar', 'marinheiro', 'MACA']) expect(problema(t, g)).not.toBeNull();
    expect(problema('guarda-chuva', g)).toBeNull();
  });

  it('a visão esconde o baralho e a coordenada alheia', () => {
    const m = mesa(CruzamentoGame, 3, 'v');
    const v = m.vista(m.inicial, '1');
    expect(v.baralho).toEqual([]);
    expect(v.restam).toBe(16 - 3);
    expect([v.cartas['0'], v.cartas['2']]).toEqual([null, null]);
    expect(v.cartas['1']).not.toBeNull();
    expect(Object.values(m.vista(m.inicial, null).cartas)).toEqual([null, null, null]);
  });

  it('uma dica aberta por jogador; autor não confirma; clique velho não vale', () => {
    const c = comecada();
    expect(c.j('0', 'dica', 'xyz')).toBe(true);
    expect(c.j('0', 'dica', 'outra')).toBe(false);
    const { n } = c.G.dicas['0'];
    expect(c.j('0', 'marcar', '0', n, 1)).toBe(false);
    expect(c.j('1', 'marcar', '0', n, 1)).toBe(true);
    expect(c.j('2', 'marcar', '0', n, 2)).toBe(true);
    expect(c.j('1', 'confirmar', '0', n, 1)).toBe(false);
    expect(c.j('1', 'confirmar', '0', n + 1, 2)).toBe(false);
    expect(c.j('1', 'confirmar', '0', n, 2)).toBe(true);
  });

  it('partida completa: acertos preenchem, erro descarta, fim sem cartas', () => {
    const c = comecada(3, { grade: 3 });
    let erro = true;
    for (let k = 0; k < 20 && !c.ctx.gameover; k++) {
      const p = ['0', '1', '2'].find((q) => c.G.cartas[q] != null)!;
      const outro = p === '0' ? '1' : '0';
      expect(c.j(p, 'dica', 'xyz')).toBe(true);
      const { n } = c.G.dicas[p];
      const certa = c.G.cartas[p];
      const casa = erro ? [0, 1, 2, 3, 4, 5, 6, 7, 8].find((x) => x !== certa && c.G.casas[x] === undefined)! : certa;
      erro = false;
      expect(c.j(outro, 'marcar', p, n, casa)).toBe(true);
      expect(c.j(outro, 'confirmar', p, n, casa)).toBe(true);
    }
    expect(c.ctx.gameover).toMatchObject({ acertos: 8, total: 9, vencedores: [] });
  });

  it('o tempo encerra a partida', () => {
    vi.useFakeTimers();
    try {
      const c = comecada(2, { segundos: 60 });
      expect(c.j('0', 'tique')).toBe(false);
      vi.advanceTimersByTime(61000);
      expect(c.j('0', 'tique')).toBe(true);
      expect(c.ctx.gameover.acertos).toBe(0);
    } finally { vi.useRealTimers(); }
  });
});
