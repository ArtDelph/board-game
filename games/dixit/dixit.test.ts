import { describe, it, expect } from 'vitest';
import { Client } from 'boardgame.io/client';
import { DixitGame, TOTAL_CARTAS, type DixitState } from './game';

// Fonte: dixit_pnp_rules_en.pdf. Client local do boardgame.io; moves despachados direto no store.
const novo = (n = 4): any => Client({ game: DixitGame as any, numPlayers: n, playerID: '0' });
const st = (c: any) => c.store.getState();
const G = (c: any): DixitState => st(c).G;

function jogar(c: any, pid: string, tipo: string, ...args: any[]): boolean {
  const antes = st(c)._stateID;
  c.store.dispatch({ type: 'MAKE_MOVE', payload: { type: tipo, args, playerID: pid, credentials: undefined } });
  return st(c)._stateID !== antes;
}

const ids = (n: number) => Array.from({ length: n }, (_, i) => String(i));
const idxDe = (c: any, dono: string) => G(c).mesa.findIndex((m) => m.dono === dono);

/** Narrador diz pista e todos os outros jogam a 1a carta da mao -> etapa 'votar'. */
function ateVotar(c: any, n: number) {
  const narr = G(c).narrador;
  expect(jogar(c, narr, 'dizerPista', G(c).maos[narr][0], 'mar')).toBe(true);
  for (const p of ids(n).filter((p) => p !== narr)) expect(jogar(c, p, 'escolherCarta', G(c).maos[p][0], n === 3 ? G(c).maos[p][1] : undefined)).toBe(true);
  expect(G(c).etapa).toBe('votar');
}

describe('Dixit: setup', () => {
  it('distribui 6 cartas unicas por jogador e comeca na etapa pista', () => {
    const c = novo(4);
    const g = G(c);
    const todas = [...Object.values(g.maos).flat(), ...g.baralho];
    expect(Object.values(g.maos).every((m) => m.length === 6)).toBe(true);
    expect(new Set(todas).size).toBe(TOTAL_CARTAS);
    expect(g.etapa).toBe('pista');
    expect(g.narrador).toBe('0');
  });
});

describe('Dixit: fases e validacao', () => {
  it('so o narrador diz a pista, com carta da propria mao e texto nao vazio', () => {
    const c = novo(4);
    expect(jogar(c, '1', 'dizerPista', G(c).maos['1'][0], 'x')).toBe(false);
    expect(jogar(c, '0', 'dizerPista', G(c).maos['1'][0], 'x')).toBe(false);
    expect(jogar(c, '0', 'dizerPista', G(c).maos['0'][0], '   ')).toBe(false);
    expect(jogar(c, '0', 'dizerPista', G(c).maos['0'][0], 'sol')).toBe(true);
    expect(G(c).etapa).toBe('escolher');
    expect(G(c).maos['0']).toHaveLength(5);
  });

  it('narrador nao joga carta extra; ninguem joga duas vezes; fase muda quando todos jogaram', () => {
    const c = novo(4);
    jogar(c, '0', 'dizerPista', G(c).maos['0'][0], 'sol');
    expect(jogar(c, '0', 'escolherCarta', G(c).maos['0'][0])).toBe(false);
    expect(jogar(c, '1', 'escolherCarta', G(c).maos['1'][0])).toBe(true);
    expect(jogar(c, '1', 'escolherCarta', G(c).maos['1'][0])).toBe(false);
    expect(G(c).etapa).toBe('escolher');
    jogar(c, '2', 'escolherCarta', G(c).maos['2'][0]);
    jogar(c, '3', 'escolherCarta', G(c).maos['3'][0]);
    expect(G(c).etapa).toBe('votar');
    expect(G(c).mesa).toHaveLength(4);
  });

  it('3 jogadores (oficial): 7 cartas, nao narradores jogam 2 cartas distintas, mesa com 5', () => {
    const c = novo(3);
    expect(Object.values(G(c).maos).every((m) => m.length === 7)).toBe(true);
    jogar(c, '0', 'dizerPista', G(c).maos['0'][0], 'sol');
    const m1 = G(c).maos['1'];
    expect(jogar(c, '1', 'escolherCarta', m1[0])).toBe(false);
    expect(jogar(c, '1', 'escolherCarta', m1[0], m1[0])).toBe(false);
    expect(jogar(c, '1', 'escolherCarta', m1[0], m1[1])).toBe(true);
    const m2 = G(c).maos['2'];
    jogar(c, '2', 'escolherCarta', m2[0], m2[1]);
    expect(G(c).etapa).toBe('votar');
    expect(G(c).mesa).toHaveLength(5);
    expect(jogar(c, '1', 'votar', G(c).mesa.findIndex((m) => m.dono === '1'))).toBe(false);
    expect(jogar(c, '1', 'votar', idxDe(c, '0'))).toBe(true);
  });

  it('votacao: narrador e dono da carta nao votam, voto unico, indice valido', () => {
    const c = novo(3);
    ateVotar(c, 3);
    expect(jogar(c, '0', 'votar', idxDe(c, '1'))).toBe(false);
    expect(jogar(c, '1', 'votar', idxDe(c, '1'))).toBe(false);
    expect(jogar(c, '1', 'votar', 99)).toBe(false);
    expect(jogar(c, '1', 'votar', idxDe(c, '0'))).toBe(true);
    expect(jogar(c, '1', 'votar', idxDe(c, '2'))).toBe(false);
  });
});

describe('Dixit: pontuacao', () => {
  it('todos acertam: narrador 0, os outros 2', () => {
    const c = novo(4);
    ateVotar(c, 4);
    for (const p of ['1', '2', '3']) jogar(c, p, 'votar', idxDe(c, '0'));
    expect(G(c).etapa).toBe('resultado');
    expect(G(c).ganhos).toEqual({ '0': 0, '1': 2, '2': 2, '3': 2 });
  });

  it('ninguem acerta: narrador 0, outros 2 + 1 por voto recebido', () => {
    const c = novo(4);
    ateVotar(c, 4);
    jogar(c, '1', 'votar', idxDe(c, '2'));
    jogar(c, '2', 'votar', idxDe(c, '3'));
    jogar(c, '3', 'votar', idxDe(c, '2'));
    expect(G(c).ganhos).toEqual({ '0': 0, '1': 2, '2': 4, '3': 3 });
  });

  it('acerto parcial: narrador e acertadores 3; bonus por votos nas proprias cartas', () => {
    const c = novo(4);
    ateVotar(c, 4);
    jogar(c, '1', 'votar', idxDe(c, '0'));
    jogar(c, '2', 'votar', idxDe(c, '3'));
    jogar(c, '3', 'votar', idxDe(c, '1'));
    expect(G(c).ganhos).toEqual({ '0': 3, '1': 4, '2': 0, '3': 1 });
    expect(G(c).pontos).toEqual(G(c).ganhos);
  });
});

describe('Dixit: informacao oculta', () => {
  it('playerView esconde maos alheias, baralho, donos e votos ate o resultado', () => {
    const c = novo(3);
    ateVotar(c, 3);
    jogar(c, '1', 'votar', idxDe(c, '0'));
    const v: DixitState = (DixitGame.playerView as any)({ G: G(c), ctx: st(c).ctx, playerID: '1' });
    expect(v.maos['1']).toEqual(G(c).maos['1']);
    expect(v.maos['2'].every((x) => x === 0)).toBe(true);
    expect(v.baralho.every((x) => x === 0)).toBe(true);
    expect(v.mesa.filter((m) => m.dono !== null).map((m) => m.dono)).toEqual(['1', '1']);
    expect(v.votos).toEqual({ '1': G(c).votos['1'] });
    expect(v.jogadas['2']).toBeNull();
  });

  it('no resultado tudo e revelado', () => {
    const c = novo(3);
    ateVotar(c, 3);
    for (const p of ['1', '2']) jogar(c, p, 'votar', idxDe(c, '0'));
    const v: DixitState = (DixitGame.playerView as any)({ G: G(c), ctx: st(c).ctx, playerID: '2' });
    expect(v.mesa.every((m) => m.dono !== null)).toBe(true);
    expect(v.votos).toEqual(G(c).votos);
  });
});

describe('Dixit: rodadas e fim de jogo', () => {
  it('proxima passa o narrador, repoe a mao a 6 e so vale no resultado', () => {
    const c = novo(3);
    expect(jogar(c, '0', 'proxima')).toBe(false);
    ateVotar(c, 3);
    for (const p of ['1', '2']) jogar(c, p, 'votar', idxDe(c, '0'));
    expect(jogar(c, '1', 'proxima')).toBe(false);
    expect(jogar(c, '0', 'proxima')).toBe(true);
    expect(G(c).narrador).toBe('1');
    expect(G(c).etapa).toBe('pista');
    expect(G(c).rodada).toBe(1);
    expect(Object.values(G(c).maos).every((m) => m.length === 7)).toBe(true);
  });

  it('termina ao chegar em 30 pontos; vencedor = maior pontuacao', () => {
    const n = 3;
    const c = novo(n);
    for (let r = 0; r < n * 6; r++) {
      ateVotar(c, n);
      for (const p of ids(n).filter((p) => p !== G(c).narrador)) jogar(c, p, 'votar', idxDe(c, G(c).narrador));
      jogar(c, G(c).narrador, 'proxima');
      if (st(c).ctx.gameover) break;
    }
    const fim = st(c).ctx.gameover;
    expect(fim).toBeDefined();
    const max = Math.max(...Object.values(G(c).pontos));
    expect(fim.vencedores.every((p: string) => G(c).pontos[p] === max)).toBe(true);
  });

  it('baralho de 36 cartas e reciclado do descarte com 6 jogadores', () => {
    const n = 6;
    const c = novo(n);
    for (let r = 0; r < 3; r++) {
      ateVotar(c, n);
      for (const p of ids(n).filter((p) => p !== G(c).narrador)) jogar(c, p, 'votar', idxDe(c, G(c).narrador));
      jogar(c, G(c).narrador, 'proxima');
      expect(Object.values(G(c).maos).every((m) => m.length === 6)).toBe(true);
    }
    const todas = [...Object.values(G(c).maos).flat(), ...G(c).baralho, ...G(c).descarte];
    expect(new Set(todas).size).toBe(TOTAL_CARTAS);
  });
});
