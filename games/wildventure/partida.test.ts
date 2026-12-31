import { expect, it } from 'vitest';
import { Client } from 'boardgame.io/client';
import { WildVentureGame, cartaDe, vazias, type WildState } from './game';
import { BARALHO, ESPECIES } from './cartas';
import { MAPA, destinos } from './mapa';

it('o mapa não tem casa solta e o baralho tem 75 cartas', () => {
  expect(BARALHO.length).toBe(75);
  for (const c of Object.values(MAPA)) for (const p of c.prox) expect(MAPA[p]).toBeTruthy();
  expect(destinos('vila', 9).length).toBe(Object.keys(MAPA).length - 1);
});

const total = (G: WildState) => G.baralho.length + G.lixo.length + G.aprendizes.length + G.fila.reduce((t, i) => t + (i.visto?.length ?? 0), 0)
  + Object.values(G.jog).reduce((t, j) => t + j.mao.length + j.habitantes.length + j.equips.length + j.predios.length + j.guardadas.length, 0);

it('partidas aleatórias terminam sem perder carta', () => {
  for (let k = 0; k < 60; k++) {
    let s = k + 1;
    const rnd = (n: number) => { s = (s * 48271) % 2147483647; return s % n; };
    const um = <T,>(l: T[]) => l[rnd(l.length)];
    const alguns = <T,>(l: T[], n: number) => [...l].sort(() => rnd(3) - 1).slice(0, n);
    const c = Client({ game: { ...WildVentureGame, playerView: undefined, seed: `w${k}` }, numPlayers: 2 });
    c.start();
    let passos = 0;
    for (; passos < 3000 && !c.getState()!.ctx.gameover; passos++) {
      const { G, ctx } = c.getState()!;
      const j = G.jog[ctx.currentPlayer];
      const antes = JSON.stringify(G);
      c.updatePlayerID(ctx.currentPlayer);
      const item = G.fila[0];
      if (G.fase === 'escolha') c.moves.escolherAprendiz(um(G.aprendizes));
      else if (item) {
        const e = item.ef;
        if (e.t === 'guarda' || e.t === 'descarta' || e.t === 'troca') c.moves.resolver({ cartas: alguns(j.mao, e.n) });
        else if (e.t === 'aventura') c.moves.resolver({ destino: um(destinos(j.pos, e.n)) });
        else if (e.t === 'investe') c.moves.resolver({ n: Math.min(e.n, j.moedas) });
        else if (e.t === 'considera') c.moves.resolver({ cartas: alguns(item.visto!, item.etapa === 'ordem' ? item.visto!.length : Math.min(e[item.etapa!] ?? 0, item.visto!.length)) });
        else if (e.t === 'suprimento' || e.t === 'ativa') c.moves.resolver({ alvo: um(j.habitantes).uid });
        else if (e.t === 'inicial') c.moves.resolver({ acao: rnd(2) ? 'ativar' : 'melhorar' });
        else if (e.t === 'escolha') c.moves.resolver({ opcao: rnd(e.opcoes.length) });
        else { const [a, b] = alguns(G.lixo, 2); c.moves.resolver({ guardar: a, jogar: b }); }
      } else if (G.fase === 'arrumar') c.moves.recolherCarta(um(vazias(j)).uid);
      else if (G.acoes === 0) c.moves.encerrar();
      else {
        const jogaveis = j.mao.filter((u) => cartaDe(u).custo <= j.moedas);
        const habs = j.habitantes.filter((h) => { const x = cartaDe(h.uid); return x.tipo === 'habitante' && !x.livre && !h.usada && h.sup > 0; });
        const enc = j.predios.find((b) => !b.encanto);
        if (enc && j.fichas.length) c.moves.encantar(enc.uid, j.fichas[0]);
        else if (jogaveis.length && rnd(2)) c.moves.jogar(um(jogaveis));
        else c.moves.ativarCarta(um([...habs.map((h) => h.uid), ...ESPECIES.filter((e) => !j.iniciais[e].usada)]));
      }
      const depois = c.getState()!.G;
      expect(JSON.stringify(depois), `travou na partida ${k}: ${item?.ef.t ?? G.fase}`).not.toBe(antes);
      expect(total(depois), `partida ${k}`).toBe(75 + 3);
    }
    expect(c.getState()!.ctx.gameover, `partida ${k} após ${passos} jogadas`).toBeTruthy();
  }
});
