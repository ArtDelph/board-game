import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { Client } from 'boardgame.io/client';
import { CatanGame } from '../../../games/catan/game';
import { CatanBoard } from './Board';

describe('sesmaria: a mesa abre', () => {
  it('cidades e cavaleiros', () => {
    const game = { ...CatanGame, seed: 'tela', setup: (c: any) => { const G = CatanGame.setup!(c, { expansao: 'cidades' }); G.jog['0'].prog = ['alquimia', 'frota', 'guilda', 'ferraria', 'guindaste']; G.inicio = null; G.fase = 'acao'; G.cav[0] = { p: '0', n: 2, ativo: true, desde: 0, subiu: 0 }; G.pv[5] = { p: '0', k: 'cidade', muralha: true }; return G; } };
    const c = Client({ game, numPlayers: 4, playerID: '0', debug: false });
    const props: any = { ...c.getState()!, moves: c.moves, playerID: '0', matchID: 'm', matchData: [], chatMessages: [] };
    expect(renderToString(<CatanBoard {...props} />)).toContain('Bárbaros');
  });
  for (const cenario of ['ilhas', 'arquipelago', 'neblina']) {
    it(`navegadores: ${cenario}`, () => {
      const game = { ...CatanGame, seed: 'tela', setup: (c: any) => CatanGame.setup!(c, { expansao: 'mar', cenario }) };
      const c = Client({ game, numPlayers: 4, playerID: '0', debug: false });
      const props: any = { ...c.getState()!, moves: c.moves, playerID: '0', matchID: 'm', matchData: [], chatMessages: [] };
      expect(renderToString(<CatanBoard {...props} />)).toContain('navio pirata');
    });
  }
  for (const [cenario, marca] of [['pesca', 'Seus peixes'], ['rios', 'Local de ponte'], ['caravanas', 'Saída de caravana']] as const) {
    it(`mercadores: ${cenario}`, () => {
      const game = { ...CatanGame, seed: 'tela', setup: (c: any) => { const G = CatanGame.setup!(c, { expansao: 'mercadores', cenario, portosFortes: true }); G.inicio = null; G.fase = 'acao'; return G; } };
      const c = Client({ game, numPlayers: 4, playerID: '0', debug: false });
      const props: any = { ...c.getState()!, moves: c.moves, playerID: '0', matchID: 'm', matchData: [], chatMessages: [] };
      expect(renderToString(<CatanBoard {...props} />)).toContain(marca);
    });
  }
  it('exploradores: preparacao e movimento', () => {
    for (const fase of ['inicio', 'movimento']) {
      const game = { ...CatanGame, seed: 'tela', setup: (c: any) => { const G = CatanGame.setup!(c, { expansao: 'exploradores', cenario: 'completo' }); if (fase === 'movimento') { G.inicio = null; G.fase = 'movimento'; G.ex!.navios.push({ id: 1, p: c.ctx.currentPlayer, e: 3, carga: ['colono'], mov: 4, moveu: false, veloz: false, tentou: false, pagou: false }); } return G; } };
      const eu = Client({ game, numPlayers: 4, debug: false }).getState()!.ctx.currentPlayer;
      const c = Client({ game, numPlayers: 4, playerID: eu, debug: false });
      const props: any = { ...c.getState()!, moves: c.moves, playerID: eu, matchID: 'm', matchData: [], chatMessages: [] };
      expect(renderToString(<CatanBoard {...props} />)).toContain(fase === 'movimento' ? 'Encerrar a vez' : 'Tabuleiro');
    }
  });
  for (const numPlayers of [3, 4, 6]) {
    it(`${numPlayers} jogadores, assentos e espectador`, () => {
      for (const playerID of ['0', String(numPlayers - 1), null]) {
        const c = Client({ game: { ...CatanGame, seed: 'tela' }, numPlayers, playerID: playerID ?? undefined, debug: false });
        const s = c.getState()!;
        const matchData = Array.from({ length: numPlayers }, (_, i) => ({ id: i, name: `J${i + 1}`, isConnected: true }));
        const props: any = { ...s, moves: c.moves, playerID, matchID: 'm', matchData, chatMessages: [] };
        expect(renderToString(<CatanBoard {...props} />)).toContain('Tabuleiro');
      }
    });
  }
});
