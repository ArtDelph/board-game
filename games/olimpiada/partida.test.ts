import { describe, expect, it } from 'vitest';
import { Client } from 'boardgame.io/client';
import { OlimpiadaGame, aguardando, quantosEscolher, type OlimpiadaState } from './game';
import { CORREDORES, REVIRAVOLTAS } from './dados';
import { executar, novaCorrida, novaVaga, passoDeTeste, type Mesa } from './motor';

function sorteio(semente: number) {
  let a = semente;
  return (n: number) => { a = (a * 1103515245 + 12345) % 2147483648; return Math.floor((a / 2147483648) * n); };
}

function jogarPartida(numPlayers: number, caixa: string, draft: string, semente: number) {
  const jogo = { ...OlimpiadaGame, seed: `s${semente}`, setup: (c: any) => OlimpiadaGame.setup!(c, { caixa, draft }) };
  const c = Client({ game: jogo, numPlayers, debug: false });
  const r = sorteio(semente);
  for (let i = 0; i < 4000; i++) {
    const s = c.getState()!;
    const G = s.G as OlimpiadaState;
    if (s.ctx.gameover) return G;
    const p = aguardando(G)[0];
    c.updatePlayerID(p);
    const v = c.getState()!;
    const vista = v.G as OlimpiadaState;
    if (G.fase === 'draft') c.moves.draftar(vista.oferta[r(vista.oferta.length)]);
    else if (G.fase === 'escolha') {
      const mao = [...vista.mao[p]];
      c.moves.escolher(Array.from({ length: quantosEscolher(numPlayers) }, () => mao.splice(r(mao.length), 1)[0]));
    } else if (vista.pergunta) c.moves.responder(vista.pergunta.opcoes[r(vista.pergunta.opcoes.length)].v);
    else c.moves.jogar();
    const depois = c.getState()!;
    if (depois._stateID === v._stateID) throw new Error(`travou: ${G.fase} ${JSON.stringify(G.pergunta)} ${G.log.slice(-6).join(' | ')}`);
    c.updatePlayerID(null);
  }
  const G = c.getState()!.G as OlimpiadaState;
  throw new Error(`não terminou: ${G.n} ${G.log.slice(-10).join(' | ')} ${JSON.stringify(G.R)}`);
}

describe('partidas completas', () => {
  for (const caixa of ['1', '2', 'ambas']) {
    for (const n of [2, 3, 4, 5, 6]) {
      it(`caixa ${caixa}, ${n} jogadores`, () => {
        for (let s = 1; s <= 12; s++) {
          const G = jogarPartida(n, caixa, s % 2 ? 'serpente' : 'sorteio', s * 97 + n);
          expect(G.fase).toBe('fim');
          expect(Object.values(G.pontos).every((x) => x >= 0)).toBe(true);
        }
      });
    }
  }
});

function mesa(cartas: string[], pista: 'reta' | 'giro' | 'selvagem' = 'reta'): Mesa {
  const ordem = cartas.map((_, i) => String(i));
  return {
    R: novaCorrida(0, pista, cartas.map((c, i) => novaVaga(String(i), c)), 0), ordem,
    pontos: Object.fromEntries(ordem.map((p) => [p, 0])), baralho: [], baralhoR: CORREDORES.map((c) => c.id).filter((c) => !cartas.includes(c)),
    vencedores: [], extras: {}, log: [], dado: null,
  };
}

describe('poderes', () => {
  it('banana derruba quem ultrapassa', () => {
    const m = mesa(['pernas', 'banana']);
    m.R.vagas[1].pos = 3;
    passoDeTeste(m).mover(m.R.vagas[0], 5);
    expect(m.R.vagas[0].caido).toBe(true);
  });
  it('centauro empurra para trás, sem passar da largada', () => {
    const m = mesa(['centauro', 'gosma']);
    m.R.vagas[1].pos = 1;
    passoDeTeste(m).mover(m.R.vagas[0], 4);
    expect(m.R.vagas[1].pos).toBe(0);
  });
  it('bebezão deixa quem chega na casa de trás', () => {
    const m = mesa(['pernas', 'bebezao']);
    m.R.vagas[1].pos = 4;
    passoDeTeste(m).mover(m.R.vagas[0], 4);
    expect(m.R.vagas[0].pos).toBe(3);
  });
  it('fiscal exige o número exato', () => {
    const m = mesa(['pernas', 'fiscal', 'gosma']);
    m.R.vagas[0].pos = 28;
    passoDeTeste(m).mover(m.R.vagas[0], 5);
    expect(m.R.vagas[0].pos).toBe(28);
  });
  it('a corrida acaba no 2º a chegar e paga os troféus', () => {
    const m = mesa(['treinador', 'centauro', 'azarado']);
    m.R.vagas[0].pos = 29;
    m.R.vagas[1].pos = 29;
    m.R.vagas[1].caido = false;
    executar(m, 'vez', [], 5);
    m.R.vez = 1;
    executar(m, 'vez', [], 6);
    expect(m.R.fim).toBe(true);
    expect([m.pontos['0'], m.pontos['1']]).toEqual([3, 1]);
  });
  it('mentor que aposta em si leva 1º e 2º', () => {
    const m = mesa(['vidente', 'gosma', 'centauro']);
    m.R.vagas[0].aposta = 'vidente';
    m.R.vagas[0].pos = 28;
    try { passoDeTeste(m).mover(m.R.vagas[0], 4); } catch { /* fim de corrida */ }
    expect(m.R.fim).toBe(true);
    expect(m.pontos['0']).toBe(4);
  });
  it('estraga-festa rerrola 6 em qualquer dado', () => {
    for (let s = 1; s < 40; s++) {
      const m = mesa(['mangueira', 'estraga']);
      executar(m, 'vez', [], s);
      const tirados = m.log.filter((l) => l.includes('tirou'));
      if (tirados.some((l) => l.includes('tirou 6'))) expect(m.log.some((l) => l.includes('6 não vale'))).toBe(true);
    }
  });
  it('quem anda junto com a rêmora não ativa a romântica', () => {
    const m = mesa(['pernas', 'remora', 'romantica']);
    passoDeTeste(m, ['s']).mover(m.R.vagas[0], 4);
    expect([m.R.vagas[0].pos, m.R.vagas[1].pos, m.R.vagas[2].pos]).toEqual([4, 4, 0]);
  });
  it('todo poder larga e anda sem erro', () => {
    for (const c of CORREDORES) {
      for (const pista of ['reta', 'selvagem', 'giro'] as const) {
        const m = mesa([c.id, 'gosma', 'banana', 'romantica'], pista);
        m.R.vagas.forEach((v, i) => { v.pos = i * 3; });
        const responde = (acao: 'largada' | 'vez', semente: number) => {
          const respostas: string[] = [];
          for (let i = 0; i < 40; i++) {
            const copia = structuredClone(m);
            const p = executar(copia, acao, respostas, semente);
            if (!p) { Object.assign(m, copia); return; }
            respostas.push(p.opcoes[0].v);
          }
          throw new Error(`perguntas demais: ${c.id}`);
        };
        responde('largada', 1);
        for (let s = 2; s < 12 && !m.R.fim; s++) responde('vez', s);
      }
    }
  });
  it('cada reviravolta resolve', () => {
    for (const r of REVIRAVOLTAS) {
      const m = mesa(['pernas', 'gosma', 'banana'], 'giro');
      m.R.vagas.forEach((v, i) => { v.pos = 10 + i; });
      try { passoDeTeste(m, Array(10).fill('n'), 9).forcar(r.id); } catch (e) { expect((e as Error).message ?? '').toBe(''); }
      expect(m.R.reviravoltas).toContain(r.id);
    }
  });
});
