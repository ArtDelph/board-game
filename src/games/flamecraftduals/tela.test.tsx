// Renderização sem navegador: a tela precisa montar em todas as etapas de partidas simuladas.
import { renderToString } from 'react-dom/server';
import { createElement } from 'react';
import { describe, expect, it } from 'vitest';
import { mesa, rng } from '../../../games/_teste/util';
import { FcGame } from '../../../games/flamecraftduals/game';
import { CASAS, LISTA_MIMOS, VIZINHAS } from '../../../games/flamecraftduals/dados';
import { FcBoard } from './Board';
import { FlamecraftdualsAnimado } from './Explica';

describe('vila fornalha: tela', () => {
  it('monta em qualquer etapa, para quem joga, adversário e espectador', () => {
    const vistas = new Set<string>();
    for (const [n, setup] of [[1, {}], [2, {}], [2, { mimos: true, chafariz: true }]] as const) {
      for (let k = 0; k < 6; k++) {
        const m = mesa(FcGame, n, `t${k}`, setup), r = rng(`t${k}`);
        let s = m.inicial;
        for (let passo = 0; passo < 250; passo++) {
          // Renderiza cada etapa nova e, de resto, por amostragem.
          const chave = `${s.G.etapa}:${s.G.pend?.tipo ?? ''}`;
          if (!vistas.has(chave) || passo % 6 === 0) for (const eu of [...s.ctx.playOrder, null]) {
            const html = renderToString(createElement(FcBoard, { G: m.vista(s, eu), ctx: s.ctx, playerID: eu, moves: {}, matchData: s.ctx.playOrder.map((id: string) => ({ id: Number(id), name: `J${id}` })) } as any));
            expect(html).toContain('Flamecraft Duals');
          }
          vistas.add(chave);
          if (s.ctx.gameover) break;
          const G = s.G, p = s.ctx.currentPlayer, j = G.jog[p];
          const casas = r.mistura(CASAS.map((_, i) => i));
          const v: number[] = G.ativo ? VIZINHAS[G.ativo.casa] : [];
          const opcoes: any[][] = [
            ...LISTA_MIMOS.map((x) => ['escolherMimo', x]), ['comprar', -1], ['comprar', 0], ['devolver', j.mao.slice(0, G.pend?.n ?? 0)], ...casas.map((c) => ['moverChafariz', c, 0]),
            ['puxar'], ...casas.map((c) => ['colocar', 0, c]), ['pao'], ['cristal'], ...v.map((c) => ['planta', c]), ['pular'],
            ...j.mao.map((id: string) => ['pontuar', id]), ...G.fontes.map((id: string) => ['reivindicar', id]), ...(passo % 7 ? [] : [['gastar']]), ['encerrar'],
          ];
          const achou = opcoes.map((c) => m.mover(s, p, c)).find((x) => x.ok);
          expect(achou).toBeTruthy();
          s = achou!.s;
        }
      }
    }
    for (const e of ['mimo:', 'puxar:', 'colocar:', 'ativar:', 'pontuar:', 'pontuar:devolver']) expect(vistas).toContain(e);
  });
  it('a demonstração do Como jogar monta', () => {
    expect(renderToString(createElement(FlamecraftdualsAnimado))).toContain('xr-demo');
  });
});
