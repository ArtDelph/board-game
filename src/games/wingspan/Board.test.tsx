import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { prepararMesa, montar, visao } from '../../../games/wingspan/game';
import { sorte } from '../../../games/wingspan/teste-apoio';
import { WingspanBoard } from './Board';

const tela = (G: any, eu: string) => renderToStaticMarkup(<WingspanBoard {...({ G, ctx: { numMoves: 0, turn: 1 }, moves: {}, playerID: eu, matchData: [] } as any)} />);

describe('tela do Wingspan', () => {
  it('mostra o mapa da dupla, o jardim e a trilha', () => {
    const r = sorte(9);
    const G = prepararMesa(['0', '1'], r, { duet: true, americas: true });
    for (const p of G.ordem) montar({ G, r }, p, [], [], G.jogadores[p].inicial!.bonus[0]);
    const html = tela(visao(G, G.pergunta!.p), G.pergunta!.p);
    for (const t of ['Mapa da dupla', 'Jardim dos beija-flores', 'Trilha:']) expect(html).toContain(t);
  });
  for (const n of [1, 3]) {
    it(`desenha a montagem e a mesa com ${n} jogador(es)`, () => {
      const r = sorte(5);
      const ordem = Array.from({ length: n }, (_, i) => String(i));
      const G = prepararMesa(ordem, r);
      expect(tela(visao(G, '0'), '0')).toContain('Monte o começo');
      for (const p of ordem) montar({ G, r }, p, G.jogadores[p].mao.slice(0, 2), ['i', 's'], G.jogadores[p].inicial!.bonus[0]);
      const html = tela(visao(G, G.pergunta!.p), G.pergunta!.p);
      expect(html).toContain('Seu mapa');
      expect(html).toContain('Sua vez');
    });
  }
});
