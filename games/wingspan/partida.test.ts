import { describe, expect, it } from 'vitest';
import { Client } from 'boardgame.io/client';
import { pagamentos } from './apoio';
import { TODAS, partesPoder, textoPoder } from './cartas';
import { WingspanGame, montar, prepararMesa } from './game';
import { premiar, responder, TURNOS } from './motor';
import { sorte } from './teste-apoio';
import { partidaAleatoria } from './simular';
import { METAS } from './objetivos';
import { PODERES } from './poderes';

describe('catálogo', () => {
  it('todo poder existe e tem texto', () => {
    for (const a of TODAS) {
      expect(a.habitats.length, a.nome).toBeGreaterThan(0);
      if (!a.poder) continue;
      const { quando, tipo } = partesPoder(a.poder);
      if (quando === 'p') expect(['cartas', 'sobre', 'dupla', 'dobro']).toContain(tipo);
      else if (quando !== 'r') expect(PODERES[tipo], a.nome).toBeTruthy();
      else expect(['joga', 'ovos', 'predador', 'comida', 'tuck']).toContain(tipo);
      expect(textoPoder(a), a.nome).not.toContain('undefined');
    }
    expect(new Set(TODAS.map((a) => a.nome)).size).toBe(TODAS.length);
  });
  it('tem as 16 metas do base', () => expect(METAS.filter((m) => !m.pacote)).toHaveLength(16));
});

describe('regras', () => {
  it('2 alimentos valem 1 que falte', () => {
    const c = { i: 0, s: 2, p: 0, f: 0, r: 0, n: 0 };
    expect(pagamentos(c, ['p'])).toEqual(['ss']);
    expect(pagamentos(c, ['p', 's'])).toEqual([]);
  });
  it('empate divide os lugares, arredondando para baixo; zero não pontua', () => {
    expect(premiar([3, 3, 1], 1, false)).toEqual([3, 3, 1]);
    expect(premiar([0, 2], 0, false)).toEqual([0, 4]);
    expect(premiar([9, 0, 2], 0, true)).toEqual([5, 0, 2]);
  });
  it('8, 7, 6 e 5 turnos', () => expect(TURNOS).toEqual([8, 7, 6, 5]));
  it('montagem exige descartar 1 alimento por carta', () => {
    const r = sorte(3);
    const G = prepararMesa(['0', '1'], r);
    const j = G.jogadores['0'];
    expect(montar({ G, r }, '0', j.mao.slice(0, 2), ['i'], j.inicial!.bonus[0])).toBe(false);
    expect(montar({ G, r }, '0', j.mao.slice(0, 2), ['i', 's'], j.inicial!.bonus[0])).toBe(true);
  });
  it('a visão esconde mão, bônus e baralho dos outros', () => {
    const c = Client({ game: WingspanGame, numPlayers: 2, playerID: '0' });
    c.start();
    const G = c.getState()!.G;
    expect(G.jogadores['1'].mao).toEqual([]);
    expect(G.jogadores['1'].inicial).toBeUndefined();
    expect(G.baralho).toEqual([]);
    expect(G.jogadores['0'].mao).toHaveLength(5);
  });
});

describe('partidas completas', () => {
  for (const n of [1, 2, 3, 5]) {
    it(`${n} jogador(es), 40 partidas`, () => {
      for (let s = 1; s <= 40; s++) {
        const G = partidaAleatoria(n, s * 7919 + n, { dificuldade: s % 3, metaAzul: s % 5 === 0 });
        expect(G.fim!.vencedores.length).toBeGreaterThan(0);
        expect(G.rodada).toBe(3);
        for (const p of G.ordem) expect(G.jogadores[p].cubos).toBe(0);
      }
    }, 120000);
  }
});

describe('pelo boardgame.io', () => {
  for (const n of [1, 3]) {
    it(`partida inteira com ${n} jogador(es) via jogadas`, () => {
      const c = Client({ game: WingspanGame, numPlayers: n });
      c.start();
      for (let i = 0; i < n; i++) {
        c.updatePlayerID(String(i));
        const j = c.getState()!.G.jogadores[String(i)];
        c.moves.montar(j.mao.slice(0, 2), ['i', 's'], j.inicial!.bonus[0]);
      }
      const r = sorte(n * 31);
      for (let passo = 0; passo < 3000; passo++) {
        const s = c.getState()!;
        if (s.ctx.gameover) break;
        c.updatePlayerID(s.G.pergunta!.p);
        const ops = c.getState()!.G.pergunta!.opcoes;
        const antes = c.getState()!._stateID;
        c.moves.escolher(ops[r.D6() % ops.length].id);
        expect(c.getState()!._stateID).toBeGreaterThan(antes);
      }
      expect(c.getState()!.ctx.gameover).toBeTruthy();
    }, 60000);
  }
});
