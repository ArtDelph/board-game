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

  it('a visão esconde o baralho e a coordenada de quem está na vez', () => {
    const m = mesa(CruzamentoGame, 3, 'v');
    const v = m.vista(m.inicial, '0');
    expect(v.baralho).toEqual([]);
    expect(v.restam).toBe(16 - 1);
    expect(v.carta).not.toBeNull();
    for (const p of ['1', '2', null]) expect(m.vista(m.inicial, p).carta).toBeNull();
  });

  it('só a vez dá dica; ela não confirma; clique de rodada velha não vale', () => {
    const c = comecada();
    expect(c.j('1', 'dica', 'xyz')).toBe(false);
    expect(c.j('0', 'dica', 'xyz')).toBe(true);
    expect(c.j('0', 'dica', 'outra')).toBe(false);
    expect(c.j('0', 'marcar', 1, 1)).toBe(false);
    expect(c.j('1', 'marcar', 1, 1)).toBe(true);
    expect(c.j('2', 'marcar', 1, 2)).toBe(true);
    expect(c.j('1', 'confirmar', 1, 1)).toBe(false);
    expect(c.j('1', 'confirmar', 2, 2)).toBe(false);
    expect(c.j('1', 'confirmar', 1, 2)).toBe(true);
    expect([c.G.vez, c.G.rodada, c.G.dica]).toEqual(['1', 2, null]);
  });

  it('passar a vez devolve a carta e não vale duas vezes', () => {
    const c = comecada();
    expect(c.j('0', 'pular', 1)).toBe(false);
    expect(c.j('1', 'pular', 1)).toBe(true);
    expect(c.j('2', 'pular', 1)).toBe(false);
    expect([c.G.vez, c.G.restam, c.G.erros]).toEqual(['1', 15, 0]);
    expect(c.j('1', 'dica', 'xyz')).toBe(true);
    expect(c.j('2', 'pular', 2)).toBe(false);
  });

  it('partida completa: acertos preenchem, erro descarta, fim sem cartas', () => {
    const c = comecada(3, { grade: 3 });
    for (let k = 0; k < 9; k++) {
      const p = c.G.vez, outro = p === '0' ? '1' : '0', certa = c.G.carta;
      expect(p).toBe(String(k % 3));
      expect(c.j(p, 'dica', 'xyz')).toBe(true);
      const casa = k === 0 ? [0, 1].find((x) => x !== certa)! : certa;
      expect(c.j(outro, 'marcar', c.G.rodada, casa)).toBe(true);
      expect(c.j(outro, 'confirmar', c.G.rodada, casa)).toBe(true);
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
