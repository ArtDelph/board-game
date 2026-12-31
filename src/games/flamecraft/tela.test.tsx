// Renderização sem navegador: a tela precisa montar em todas as etapas de partidas simuladas.
import { renderToString } from 'react-dom/server';
import { createElement } from 'react';
import { describe, expect, it } from 'vitest';
import { mesa, rng } from '../../../games/_teste/util';
import { FcGame, type Opcoes } from '../../../games/flamecraft/game';
import { candidatos } from '../../../games/flamecraft/candidatos';
import { FlamecraftBoard } from './Board';
import { FlamecraftAnimado } from './Explica';

const TUDO: Opcoes = { companheiros: 'dd', parques: true, duplas: true, ancioes: true, hidras: true };

describe('brasa e ofício: tela', () => {
  it('monta em qualquer etapa, para quem joga, adversário e espectador', () => {
    const vistas = new Set<string>();
    for (const [n, setup] of [[1, TUDO], [2, {}], [4, TUDO]] as [number, Opcoes][]) {
      for (let k = 0; k < 4; k++) {
        const m = mesa(FcGame, n, `t${k}`, setup), r = rng(`t${k}`);
        let s = m.inicial;
        for (let passo = 0; passo < 600 && !s.ctx.gameover; passo++) {
          const G = s.G, p = s.ctx.currentPlayer;
          const chave = `${G.turno.passo}:${G.pend[G.pend.length - 1]?.t ?? ''}`;
          if (!vistas.has(chave) || passo % 40 === 0) for (const eu of [...s.ctx.playOrder, null]) {
            const html = renderToString(createElement(FlamecraftBoard, { G: m.vista(s, eu), ctx: s.ctx, playerID: eu, moves: {}, matchData: s.ctx.playOrder.map((id: string) => ({ id: Number(id), name: `J${id}` })) } as any));
            expect(html).toContain('Brasa');
          }
          vistas.add(chave);
          let achou: any;
          for (const camada of candidatos(G, p, r)) {
            for (const c of r.mistura(camada)) { const x = m.mover(s, p, c); if (x.ok) { achou = x; break; } }
            if (achou) break;
          }
          expect(achou).toBeTruthy();
          s = achou.s;
        }
      }
    }
    expect(vistas.size).toBeGreaterThan(8);
    expect(renderToString(createElement(FlamecraftAnimado))).toContain('Turno');
  });
});
