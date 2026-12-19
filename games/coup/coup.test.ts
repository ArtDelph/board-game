import { describe, it, expect } from 'vitest';
import { Client } from 'boardgame.io/client';
import { Server } from 'boardgame.io/server';
import { CoupGame, type CoupState } from './game';
import { ACOES, CARTAS, COPIAS_POR_CARTA, cartasDoJogo,  type CartaId } from './content/cartas';
const BASE = cartasDoJogo(false);

// Fonte das regras: docs/manuais/coup.md (secoes citadas) e docs/duvidas.md (decisoes pendentes).
// Os testes usam o Client local do boardgame.io (sem rede). Moves sao despachados
// direto no store com o playerID desejado; estado nao aceito nao muda (_stateID).

type Ajuste = (G: CoupState, ctx: any) => void;

/** Jogo com setup ajustavel (mao/moedas/revelacoes) mantendo moves e endIf originais. */
function jogoCom(ajuste?: Ajuste, seed?: string): any {
  return {
    ...CoupGame,
    // A semente do boardgame.io vem de game.seed (nao do Client): torna o baralho reproduzivel.
    ...(seed ? { seed } : {}),
    setup: (setupCtx: any) => {
      const G = (CoupGame.setup as any)(setupCtx) as CoupState;
      ajuste?.(G, setupCtx.ctx);
      return G;
    },
  };
}

/** Distribui maos conhecidas; o resto do baralho (multiconjunto de 15) vira a Corte. */
function maos(G: CoupState, ordem: CartaId[][]) {
  const usadas: CartaId[] = [];
  ordem.forEach((mao, i) => {
    const key = String(i);
    G.jogadores[key].cartas = mao.map((id) => ({ id, revelada: false }));
    usadas.push(...mao);
  });
  const restantes: CartaId[] = [];
  for (const id of BASE) for (let k = 0; k < COPIAS_POR_CARTA; k++) restantes.push(id);
  for (const id of usadas) restantes.splice(restantes.indexOf(id), 1);
  G.corte = restantes;
}

function partida(n: number, ajuste?: Ajuste, seed?: string) {
  return Client({ game: jogoCom(ajuste, seed), numPlayers: n, playerID: '0' }) as any;
}

const st = (c: any) => c.store.getState();

/** Envia um move como o jogador `pid`. Retorna true se foi aceito. */
function jogar(c: any, pid: string, tipo: string, ...args: any[]): boolean {
  const antes = st(c)._stateID;
  c.store.dispatch({ type: 'MAKE_MOVE', payload: { type: tipo, args, playerID: pid, credentials: undefined } });
  return st(c)._stateID !== antes;
}

const ativos = (c: any): Record<string, string> => st(c).ctx.activePlayers ?? {};
const moedas = (c: any, p: string) => st(c).G.jogadores[p].moedas as number;
const ocultas = (c: any, p: string) => (st(c).G.jogadores[p].cartas as any[]).filter((x) => !x.revelada).length;
const corte = (c: any) => st(c).G.corte.length as number;

// ---------------------------------------------------------------------------
describe('Setup (manual §Preparacao, §Componentes)', () => {
  it.each([2, 3, 4, 5, 6])('%i jogadores: 2 cartas ocultas cada, resto na Corte, 15 cartas no total', (n) => {
    const c = partida(n, undefined, `setup-${n}`);
    const G = st(c).G as CoupState;
    expect(st(c).ctx.playOrder).toHaveLength(n);
    for (const p of st(c).ctx.playOrder) {
      expect(G.jogadores[p].cartas).toHaveLength(2); // §Preparacao 1
      expect(G.jogadores[p].cartas.every((x: any) => !x.revelada)).toBe(true);
    }
    expect(G.corte).toHaveLength(15 - 2 * n); // §Preparacao 1
    const todas = [...G.corte, ...Object.values(G.jogadores).flatMap((j) => j.cartas.map((x: any) => x.id))];
    expect(todas).toHaveLength(15); // §Componentes: 15 cartas
    for (const id of BASE) expect(todas.filter((x) => x === id)).toHaveLength(3); // 3 de cada
  });

  it.each([2, 3, 4, 5, 6])('%i jogadores: moedas iniciais', (n) => {
    const c = partida(n, undefined, `moedas-${n}`);
    const G = st(c).G as CoupState;
    for (const p of st(c).ctx.playOrder) {
      const esperado = n === 2 && p === '0' ? 1 : 2; // §Preparacao 2 e 4
      expect(G.jogadores[p].moedas, `jogador ${p}`).toBe(esperado);
    }
  });

  it('2 jogadores: primeiro jogador comeca com 1 moeda e o turno e do assento 0 (§Preparacao 4)', () => {
    const c = partida(2, undefined, 'dois');
    expect(st(c).ctx.currentPlayer).toBe('0');
    expect(moedas(c, '0')).toBe(1);
  });

  it('numero de jogadores: meta/Game aceitam apenas 2 a 6 (§Componentes)', () => {
    expect(CoupGame.minPlayers).toBe(2);
    expect(CoupGame.maxPlayers).toBe(6);
  });

  it.each([1, 7])('servidor rejeita %i jogadores na criacao da partida (§Componentes)', async (n) => {
    // Rotas do lobby so sao montadas em run(); o servidor valida min/maxPlayers do Game.
    const srv: any = (await Server({ games: [CoupGame as any] }).run(0)).appServer;
    try {
      const port = (srv.address() as any).port;
      const r = await fetch(`http://127.0.0.1:${port}/games/coup/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ numPlayers: n }),
      });
      expect(r.status, await r.text()).toBe(400);
    } finally {
      srv.close();
    }
  });
});

// ---------------------------------------------------------------------------
describe('Acoes gerais (manual §Acoes gerais)', () => {
  it('Renda: +1 moeda, sem janela de resposta, passa o turno', () => {
    const c = partida(3, undefined, 'renda');
    expect(jogar(c, '0', 'renda')).toBe(true);
    expect(moedas(c, '0')).toBe(3);
    expect(st(c).ctx.currentPlayer).toBe('1');
  });

  it('Ajuda Externa: +2 se ninguem bloqueia (§Acoes gerais, §Bloqueios)', () => {
    const c = partida(3, undefined, 'ae');
    jogar(c, '0', 'ajudaExterna');
    expect(Object.keys(ativos(c)).sort()).toEqual(['1', '2']); // qualquer um pode bloquear
    jogar(c, '1', 'passar');
    jogar(c, '2', 'passar');
    expect(moedas(c, '0')).toBe(4);
  });

  it('Golpe: paga 7 e o alvo perde 1 influencia; nao e bloqueavel nem contestavel (§Acoes gerais)', () => {
    const c = partida(3, (G) => (G.jogadores['0'].moedas = 7), 'golpe');
    expect(jogar(c, '0', 'golpe', '1')).toBe(true);
    expect(moedas(c, '0')).toBe(0);
    expect(ativos(c)).toEqual({ '1': 'perderInfluencia' });
    expect(jogar(c, '1', 'revelar', 0)).toBe(true);
    expect(ocultas(c, '1')).toBe(1);
    expect(st(c).ctx.currentPlayer).toBe('1');
  });

  it('Golpe com menos de 7 moedas e rejeitado (§Acoes gerais)', () => {
    const c = partida(3, (G) => (G.jogadores['0'].moedas = 6), 'golpe6');
    expect(jogar(c, '0', 'golpe', '1')).toBe(false);
    expect(moedas(c, '0')).toBe(6);
  });

  it('Golpe e obrigatorio com 10+ moedas no inicio do turno (§Turno)', () => {
    const c = partida(3, (G) => (G.jogadores['0'].moedas = 10), 'obrig');
    expect(jogar(c, '0', 'renda')).toBe(false);
    expect(jogar(c, '0', 'taxar')).toBe(false);
    expect(jogar(c, '0', 'assassinar', '1')).toBe(false);
    expect(jogar(c, '0', 'golpe', '1')).toBe(true);
    expect(moedas(c, '0')).toBe(3);
  });

  it('nao e possivel jogar fora da vez (§Turno)', () => {
    const c = partida(3, undefined, 'vez');
    expect(jogar(c, '1', 'renda')).toBe(false);
    expect(moedas(c, '1')).toBe(2);
  });
});

// ---------------------------------------------------------------------------
describe('Acoes de personagem (manual §Acoes de personagem)', () => {
  it('Duque/Taxar: +3 moedas se ninguem contesta ou bloqueia', () => {
    const c = partida(3, (G) => maos(G, [['duque', 'capitao'], ['assassino', 'condessa'], ['embaixador', 'duque']]), 'tax');
    expect(jogar(c, '0', 'taxar')).toBe(true);
    jogar(c, '1', 'passar');
    jogar(c, '2', 'passar');
    expect(moedas(c, '0')).toBe(5);
  });

  it('Assassino/Assassinar: paga 3 e alvo perde 1 influencia (§Acoes de personagem)', () => {
    const c = partida(3, (G) => {
      maos(G, [['assassino', 'duque'], ['capitao', 'condessa'], ['embaixador', 'duque']]);
      G.jogadores['0'].moedas = 3;
    }, 'assas');
    expect(jogar(c, '0', 'assassinar', '1')).toBe(true);
    expect(moedas(c, '0')).toBe(0);
    jogar(c, '1', 'passar'); // alvo pode bloquear com Condessa
    jogar(c, '2', 'passar');
    expect(ativos(c)).toEqual({ '1': 'perderInfluencia' });
    jogar(c, '1', 'revelar', 0);
    expect(ocultas(c, '1')).toBe(1);
  });

  it('Assassinar com menos de 3 moedas e rejeitado (§Acoes de personagem)', () => {
    const c = partida(3, (G) => (G.jogadores['0'].moedas = 2), 'assas2');
    expect(jogar(c, '0', 'assassinar', '1')).toBe(false);
  });

  it('Capitao/Extorquir: rouba 2 moedas do alvo (§Acoes de personagem)', () => {
    const c = partida(3, (G) => maos(G, [['capitao', 'duque'], ['assassino', 'condessa'], ['embaixador', 'duque']]), 'ext');
    expect(jogar(c, '0', 'extorquir', '1')).toBe(true);
    jogar(c, '1', 'passar');
    jogar(c, '2', 'passar');
    expect(moedas(c, '0')).toBe(4);
    expect(moedas(c, '1')).toBe(0);
  });

  it('Extorquir: alvo com 1 moeda perde so 1 (§Acoes de personagem)', () => {
    const c = partida(3, (G) => {
      maos(G, [['capitao', 'duque'], ['assassino', 'condessa'], ['embaixador', 'duque']]);
      G.jogadores['1'].moedas = 1;
    }, 'ext1');
    jogar(c, '0', 'extorquir', '1');
    jogar(c, '1', 'passar');
    jogar(c, '2', 'passar');
    expect(moedas(c, '0')).toBe(3);
    expect(moedas(c, '1')).toBe(0);
  });

  it('Extorquir so pode ser declarado contra jogador vivo e diferente de si (§Acoes de personagem)', () => {
    const c = partida(3, undefined, 'ext-alvo');
    expect(jogar(c, '0', 'extorquir', '0')).toBe(false);
    expect(jogar(c, '0', 'extorquir')).toBe(false);
  });

  it('Embaixador/Trocar: compra 2, escolhe quais manter e devolve 2 a Corte (§Acoes de personagem)', () => {
    const c = partida(3, (G) => maos(G, [['embaixador', 'duque'], ['assassino', 'condessa'], ['capitao', 'duque']]), 'troca');
    const corteAntes = corte(c);
    expect(jogar(c, '0', 'trocar')).toBe(true);
    jogar(c, '1', 'passar'); // Trocar e contestavel: janela antes da troca
    jogar(c, '2', 'passar');
    expect(ativos(c)).toEqual({ '0': 'trocar' });
    expect(corte(c)).toBe(corteAntes - 2);
    expect(jogar(c, '0', 'concluirTroca', [0, 0])).toBe(false); // indices repetidos
    expect(jogar(c, '0', 'concluirTroca', [0])).toBe(false); // quantidade errada
    expect(jogar(c, '0', 'concluirTroca', [0, 1])).toBe(true);
    expect(ocultas(c, '0')).toBe(2);
    expect(corte(c)).toBe(corteAntes); // devolveu 2 a Corte
    expect(st(c).ctx.currentPlayer).toBe('1');
  });

  it('Condessa nao tem acao propria: declarar Condessa como acao e rejeitado (§Acoes de personagem)', () => {
    const c = partida(3, undefined, 'cond');
    expect(ACOES).not.toHaveProperty('condessa');
    expect(jogar(c, '0', 'condessa')).toBe(false);
  });
});

// ---------------------------------------------------------------------------
describe('Bloqueios (manual §Bloqueios)', () => {
  it('Duque bloqueia Ajuda Externa: nao ganha moedas', () => {
    const c = partida(3, (G) => maos(G, [['capitao', 'assassino'], ['duque', 'condessa'], ['embaixador', 'capitao']]), 'bloq-duque');
    jogar(c, '0', 'ajudaExterna');
    expect(jogar(c, '1', 'bloquear', 'duque')).toBe(true);
    jogar(c, '0', 'passar');
    jogar(c, '2', 'passar');
    expect(moedas(c, '0')).toBe(2);
    expect(st(c).ctx.currentPlayer).toBe('1');
  });

  it('Carta errada nao bloqueia: Condessa nao bloqueia Ajuda Externa (§Bloqueios)', () => {
    const c = partida(3, undefined, 'bloq-err');
    jogar(c, '0', 'ajudaExterna');
    expect(jogar(c, '1', 'bloquear', 'condessa')).toBe(false);
  });

  it('Condessa bloqueia Assassinar: alvo ativo; custo de 3 nao volta (§Bloqueios)', () => {
    const c = partida(3, (G) => {
      maos(G, [['assassino', 'duque'], ['condessa', 'capitao'], ['embaixador', 'duque']]);
      G.jogadores['0'].moedas = 3;
    }, 'bloq-cond');
    jogar(c, '0', 'assassinar', '1');
    expect(jogar(c, '1', 'bloquear', 'condessa')).toBe(true);
    jogar(c, '0', 'passar');
    jogar(c, '2', 'passar');
    expect(moedas(c, '0')).toBe(0); // pago e nao devolvido
    expect(ocultas(c, '1')).toBe(2); // alvo nao perdeu carta
    expect(st(c).ctx.currentPlayer).toBe('1');
  });

  it('Somente o alvo pode bloquear Assassinar/Extorquir (§Bloqueios)', () => {
    const c = partida(3, (G) => {
      maos(G, [['assassino', 'duque'], ['condessa', 'capitao'], ['capitao', 'duque']]);
      G.jogadores['0'].moedas = 3;
    }, 'bloq-alvo');
    jogar(c, '0', 'assassinar', '1');
    expect(jogar(c, '2', 'bloquear', 'condessa')).toBe(false);
  });

  it('Capitao e Embaixador bloqueiam Extorquir: nada e roubado (§Bloqueios)', () => {
    const c = partida(3, (G) => {
      maos(G, [['capitao', 'duque'], ['embaixador', 'condessa'], ['assassino', 'duque']]);
    }, 'bloq-ext');
    jogar(c, '0', 'extorquir', '1');
    expect(jogar(c, '1', 'bloquear', 'embaixador')).toBe(true);
    jogar(c, '0', 'passar');
    jogar(c, '2', 'passar');
    expect(moedas(c, '0')).toBe(2);
    expect(moedas(c, '1')).toBe(2);
  });

  it('bloqueio contestado com sucesso (carta correta): contestador perde, bloqueio vale (§Bloqueios)', () => {
    const c = partida(3, (G) => maos(G, [['capitao', 'duque'], ['duque', 'condessa'], ['assassino', 'embaixador']]), 'bloq-ok');
    jogar(c, '0', 'ajudaExterna');
    jogar(c, '1', 'bloquear', 'duque');
    jogar(c, '0', 'contestar');
    expect(ativos(c)).toEqual({ '0': 'perderInfluencia' }); // quem contestou perde
    jogar(c, '0', 'revelar', 0);
    expect(moedas(c, '0')).toBe(2);
    expect(ocultas(c, '1')).toBe(2);
  });

  it('bloqueio blefado e contestado: bloqueador perde e a acao acontece (§Contestacao)', () => {
    const c = partida(3, (G) => maos(G, [['capitao', 'duque'], ['assassino', 'condessa'], ['embaixador', 'capitao']]), 'bloq-blefe');
    jogar(c, '0', 'ajudaExterna');
    jogar(c, '1', 'bloquear', 'duque');
    jogar(c, '2', 'contestar');
    expect(ativos(c)).toEqual({ '1': 'perderInfluencia' });
    jogar(c, '1', 'revelar', 0);
    expect(st(c).G.jogadores['1'].cartas[0].revelada).toBe(true);
    expect(ocultas(c, '1')).toBe(1);
    expect(moedas(c, '0')).toBe(4); // acao segue
    expect(st(c).ctx.currentPlayer).toBe('1');
  });
});

// ---------------------------------------------------------------------------
describe('Contestacao (manual §Contestacao)', () => {
  it('contestacao certa: contestador perde 1; acao segue (§Contestacao)', () => {
    const c = partida(3, (G) => maos(G, [['duque', 'capitao'], ['assassino', 'condessa'], ['embaixador', 'capitao']]), 'cert');
    jogar(c, '0', 'taxar');
    expect(jogar(c, '1', 'contestar')).toBe(true);
    expect(ativos(c)).toEqual({ '1': 'perderInfluencia' });
    jogar(c, '1', 'revelar', 0);
    expect(ocultas(c, '0')).toBe(2);
    jogar(c, '2', 'passar');
    jogar(c, '1', 'passar');
    expect(moedas(c, '0')).toBe(5); // Taxar segue
  });

  it('contestacao certa: a carta volta ao baralho e o ator compra outra (§Contestacao)', () => {
    // Corte SEM duque: so pode haver duque nela se a carta devolvida realmente voltar ao baralho.
    let voltouParaCorte = 0;
    for (let k = 0; k < 20; k++) {
      const c = partida(3, (G) => maos(G, [['duque', 'capitao'], ['duque', 'condessa'], ['duque', 'assassino']]), `volta-${k}`);
      const corteAntes = corte(c);
      jogar(c, '0', 'taxar');
      jogar(c, '1', 'contestar'); // p1 perde (blefe do contestador)
      jogar(c, '1', 'revelar', 1); // revela o Condessa
      expect(corte(c)).toBe(corteAntes); // Corte mantem tamanho: 1 devolvida, 1 comprada
      const naCorte = st(c).G.corte.filter((x: string) => x === 'duque').length;
      const duquesTotais = [...st(c).G.corte, ...Object.values(st(c).G.jogadores).flatMap((j: any) => j.cartas.map((x: any) => x.id))].filter((x) => x === 'duque');
      expect(duquesTotais).toHaveLength(3);
      if (naCorte > 0) voltouParaCorte++;
    }
    expect(voltouParaCorte).toBeGreaterThan(0); // se nunca voltasse, o duque nunca apareceria na Corte
  });

  it('contestacao errada (blefe): ator perde 1, custo devolvido, acao falha (§Contestacao)', () => {
    const c = partida(3, (G) => {
      maos(G, [['capitao', 'duque'], ['assassino', 'condessa'], ['embaixador', 'capitao']]);
      G.jogadores['0'].moedas = 3;
    }, 'blefe');
    jogar(c, '0', 'assassinar', '1');
    expect(jogar(c, '2', 'contestar')).toBe(true);
    expect(ativos(c)).toEqual({ '0': 'perderInfluencia' });
    jogar(c, '0', 'revelar', 0);
    expect(moedas(c, '0')).toBe(3); // custo devolvido
    expect(ocultas(c, '1')).toBe(2); // alvo nao perde: acao falhou
    expect(st(c).ctx.currentPlayer).toBe('1');
  });

  it('nao se pode contestar acao geral (Renda/Ajuda Externa/Golpe) (§Acoes gerais)', () => {
    const c = partida(3, undefined, 'nao-cont');
    jogar(c, '0', 'ajudaExterna');
    jogar(c, '1', 'passar');
    jogar(c, '2', 'passar');
    expect(moedas(c, '0')).toBe(4);
    const c2 = partida(3, undefined, 'nao-cont2');
    jogar(c2, '0', 'ajudaExterna');
    expect(jogar(c2, '1', 'contestar')).toBe(false);
  });

  it('contestacao de um bloqueio que falha nao faz o contestador perder a mais', () => {
    // (indireto) contestador perde exatamente 1 carta em cada desafio.
    const c = partida(3, (G) => maos(G, [['capitao', 'duque'], ['duque', 'condessa'], ['assassino', 'capitao']]), 'um-so');
    jogar(c, '0', 'taxar');
    jogar(c, '1', 'contestar');
    jogar(c, '1', 'revelar', 0);
    expect(ocultas(c, '1')).toBe(1);
  });
});

// ---------------------------------------------------------------------------
describe('Eliminacao e fim de jogo (manual §Perda de influencia, §Fim)', () => {
  it('ultima carta revelada automaticamente: eliminado com moedas zeradas', () => {
    const c = partida(3, (G) => {
      maos(G, [['duque', 'capitao'], ['assassino', 'condessa'], ['embaixador', 'capitao']]);
      G.jogadores['0'].moedas = 7;
      G.jogadores['1'].cartas[0].revelada = true;
      G.jogadores['1'].moedas = 4;
    }, 'elim');
    jogar(c, '0', 'golpe', '1');
    expect(ocultas(c, '1')).toBe(0);
    expect(moedas(c, '1')).toBe(0);
  });

  it('eliminado e pulado na ordem de turnos (§Turno)', () => {
    const c = partida(3, (G) => {
      maos(G, [['duque', 'capitao'], ['assassino', 'condessa'], ['embaixador', 'capitao']]);
      G.jogadores['1'].cartas[0].revelada = true;
      G.jogadores['1'].cartas[1].revelada = true;
      G.jogadores['1'].moedas = 0;
    }, 'pula');
    jogar(c, '0', 'renda');
    expect(st(c).ctx.currentPlayer).toBe('2');
    jogar(c, '2', 'renda');
    expect(st(c).ctx.currentPlayer).toBe('0');
  });

  it('vence o ultimo com influencia (§Fim)', () => {
    const c = partida(2, (G) => {
      maos(G, [['duque', 'capitao'], ['assassino', 'condessa']]);
      G.jogadores['0'].moedas = 7;
      G.jogadores['1'].cartas[0].revelada = true;
    }, 'fim');
    jogar(c, '0', 'golpe', '1');
    expect(st(c).ctx.gameover).toEqual({ winner: '0' });
  });

  it('perder a ultima carta por contestacao encerra o jogo (§Fim)', () => {
    const c = partida(2, (G) => {
      maos(G, [['duque', 'capitao'], ['assassino', 'condessa']]);
      G.jogadores['1'].cartas[0].revelada = true;
    }, 'fim2');
    jogar(c, '0', 'taxar');
    jogar(c, '1', 'contestar');
    expect(st(c).ctx.gameover).toEqual({ winner: '0' });
  });
});

// ---------------------------------------------------------------------------
describe('Ocultacao de informacao (playerView)', () => {
  it('jogador ve so as proprias cartas ocultas; cartas alheias e Corte aparecem vazias', () => {
    const c = Client({ game: jogoCom((G) => maos(G, [['duque', 'capitao'], ['assassino', 'condessa'], ['embaixador', 'capitao']]), 'view'), numPlayers: 3, playerID: '1' }) as any;
    const v = c.getState().G;
    expect(v.jogadores['1'].cartas.map((x: any) => x.id)).toEqual(['assassino', 'condessa']);
    expect(v.jogadores['0'].cartas.every((x: any) => x.id === null)).toBe(true);
    expect(v.jogadores['2'].cartas.every((x: any) => x.id === null)).toBe(true);
    expect(v.corte.every((x: any) => x === null)).toBe(true);
  });

  it('carta revelada de outro jogador fica visivel', () => {
    const c = Client({ game: jogoCom((G) => {
      maos(G, [['duque', 'capitao'], ['assassino', 'condessa'], ['embaixador', 'capitao']]);
      G.jogadores['0'].cartas[0].revelada = true;
    }, 'view2'), numPlayers: 3, playerID: '1' }) as any;
    expect(c.getState().G.jogadores['0'].cartas[0].id).toBe('duque');
    expect(c.getState().G.jogadores['0'].cartas[1].id).toBeNull();
  });

  it('compras do Trocar ficam ocultas para os outros jogadores', () => {
    const ajuste = (G: CoupState) => maos(G, [['embaixador', 'duque'], ['assassino', 'condessa'], ['capitao', 'duque']]);
    const c = Client({ game: jogoCom(ajuste, 'troca-v'), numPlayers: 3, playerID: '1' }) as any;
    expect(jogar(c, '0', 'trocar')).toBe(true);
    jogar(c, '1', 'passar');
    jogar(c, '2', 'passar');
    const pend = c.getState().G.pendente;
    expect(pend.compradas).toHaveLength(2);
    expect(pend.compradas.every((x: any) => x === null)).toBe(true);
  });
});

// ---------------------------------------------------------------------------
describe('Casos de borda das regras (manual §Contestacao, §Bloqueios; duvidas.md)', () => {
  it('perda dupla: blefe de Condessa contra Assassinar custa 2 influencias no mesmo turno (§Contestacao)', () => {
    const c = partida(3, (G) => {
      maos(G, [['assassino', 'duque'], ['duque', 'capitao'], ['embaixador', 'capitao']]);
      G.jogadores['0'].moedas = 3;
    }, 'dupla');
    jogar(c, '0', 'assassinar', '1');
    expect(jogar(c, '1', 'bloquear', 'condessa')).toBe(true); // blefe
    expect(jogar(c, '2', 'contestar')).toBe(true); // contesta o bloqueio
    expect(ativos(c)).toEqual({ '1': 'perderInfluencia' }); // 1a perda: bloqueio falhou
    jogar(c, '1', 'revelar', 0);
    // 2a perda: Assassinar executa sobre a ultima carta oculta (sem escolha, revelada sozinha)
    expect(ocultas(c, '1')).toBe(0);
    expect(moedas(c, '1')).toBe(0);
  });

  it('duvidas #1: contestacao falha da acao abre janela so para o alvo bloquear (§Bloqueios)', () => {
    const c = partida(3, (G) => {
      maos(G, [['assassino', 'duque'], ['condessa', 'capitao'], ['embaixador', 'capitao']]);
      G.jogadores['0'].moedas = 3;
    }, 'duv1');
    jogar(c, '0', 'assassinar', '1');
    expect(jogar(c, '2', 'contestar')).toBe(true); // contestacao errada: contestador perde
    jogar(c, '2', 'revelar', 0);
    expect(ativos(c)).toEqual({ '1': 'responderAcao' }); // so o alvo pode bloquear agora
    expect(jogar(c, '2', 'bloquear', 'condessa')).toBe(false);
    expect(jogar(c, '1', 'bloquear', 'condessa')).toBe(true);
  });

  it('Capitao bloqueia Extorquir (§Bloqueios)', () => {
    const c = partida(3, (G) => maos(G, [['capitao', 'duque'], ['capitao', 'condessa'], ['assassino', 'duque']]), 'cap-bloq');
    jogar(c, '0', 'extorquir', '1');
    expect(jogar(c, '1', 'bloquear', 'capitao')).toBe(true);
    jogar(c, '0', 'passar');
    jogar(c, '2', 'passar');
    expect(moedas(c, '0')).toBe(2);
    expect(moedas(c, '1')).toBe(2);
  });

  it('duvidas #6: extorquir contra alvo com 0 moedas e aceito e rouba 0', () => {
    const c = partida(3, (G) => {
      maos(G, [['capitao', 'duque'], ['assassino', 'condessa'], ['embaixador', 'capitao']]);
      G.jogadores['1'].moedas = 0;
    }, 'ext0');
    expect(jogar(c, '0', 'extorquir', '1')).toBe(true);
    jogar(c, '1', 'passar');
    jogar(c, '2', 'passar');
    expect(moedas(c, '0')).toBe(2);
    expect(moedas(c, '1')).toBe(0);
  });
});

// ---------------------------------------------------------------------------
describe('Partidas aleatorias (robustez)', () => {
  const LIMITE_TURNOS = 1000;
  const MAX_JOGADAS = 20000;
  const PARTIDAS = 500;

  /** PRNG deterministico (mulberry32) para reproduzir falhas. */
  function prng(seed: number) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /** Lista de jogadas validas segundo o manual, para o estado atual. */
  function candidatas(s: any, rnd: () => number): { pid: string; tipo: string; args: any[] }[] {
    const G = s.G as CoupState;
    const ctx = s.ctx;
    const vivo = (p: string) => G.jogadores[p].cartas.some((x: any) => !x.revelada);
    const alvos = (p: string) => ctx.playOrder.filter((q: string) => q !== p && vivo(q));
    const out: { pid: string; tipo: string; args: any[] }[] = [];
    const ativosLista = Object.entries(ctx.activePlayers ?? {}) as [string, string][];

    if (ativosLista.length === 0) {
      const p = ctx.currentPlayer;
      const moedasP = G.jogadores[p].moedas;
      if (moedasP >= 10) {
        for (const a of alvos(p)) out.push({ pid: p, tipo: 'golpe', args: [a] });
        return out;
      }
      if (moedasP >= ACOES.renda.custo) out.push({ pid: p, tipo: 'renda', args: [] });
      out.push({ pid: p, tipo: 'ajudaExterna', args: [] });
      out.push({ pid: p, tipo: 'taxar', args: [] });
      out.push({ pid: p, tipo: 'trocar', args: [] });
      for (const a of alvos(p)) {
        if (moedasP >= ACOES.extorquir.custo) out.push({ pid: p, tipo: 'extorquir', args: [a] });
        if (moedasP >= ACOES.assassinar.custo) out.push({ pid: p, tipo: 'assassinar', args: [a] });
        if (moedasP >= ACOES.golpe.custo) out.push({ pid: p, tipo: 'golpe', args: [a] });
      }
      return out;
    }

    const [pid, etapa] = ativosLista[Math.floor(rnd() * ativosLista.length)];
    if (etapa === 'perderInfluencia') {
      const idx = G.jogadores[pid].cartas.map((x: any, i: number) => (x.revelada ? -1 : i)).filter((i) => i >= 0);
      for (const i of idx) out.push({ pid, tipo: 'revelar', args: [i] });
    } else if (etapa === 'trocar') {
      const p = pid;
      const n = G.jogadores[p].cartas.filter((x: any) => !x.revelada).length;
      const pool = n + (G.pendente as any).compradas.length;
      const todos = Array.from({ length: pool }, (_, i) => i);
      for (let k = todos.length - 1; k > 0; k--) {
        const j = Math.floor(rnd() * (k + 1));
        [todos[k], todos[j]] = [todos[j], todos[k]];
      }
      out.push({ pid, tipo: 'concluirTroca', args: [todos.slice(0, n)] });
    } else {
      const pend = G.pendente as any;
      out.push({ pid, tipo: 'passar', args: [] });
      if (etapa === 'responderAcao') {
        const carta = BASE.find((c) => CARTAS[c].acao === pend.acao);
        if (carta && !pend.contestada) out.push({ pid, tipo: 'contestar', args: [] });
        for (const c of BASE) {
          if (!CARTAS[c].bloqueia.includes(pend.acao)) continue;
          if (ACOES[pend.acao as keyof typeof ACOES].temAlvo && pend.alvo !== pid) continue;
          out.push({ pid, tipo: 'bloquear', args: [c] });
        }
      } else if (etapa === 'responderBloqueio') {
        out.push({ pid, tipo: 'contestar', args: [] });
      }
    }
    return out;
  }

  /** Invariantes do §Componentes/§Preparacao: 15 cartas, 3 por tipo, moedas >= 0. */
  function invariantes(s: any): string | null {
    const G = s.G as CoupState;
    // Cartas compradas no Trocar (pendente) ainda estao em transito: contam para o total.
    const todas: string[] = [...G.corte.map((x) => x as string)];
    for (const x of (G.pendente as any)?.compradas ?? []) todas.push(x as string);
    for (const j of Object.values(G.jogadores)) {
      if (j.moedas < 0) return `moedas negativas (${j.moedas})`;
      for (const x of j.cartas) todas.push(x.id as string);
    }
    if (todas.length !== 15) return `total de cartas = ${todas.length}`;
    for (const id of BASE) {
      const k = todas.filter((x) => x === id).length;
      if (k !== COPIAS_POR_CARTA) return `${id} aparece ${k} vezes`;
    }
    return null;
  }

  it.each([2, 3, 4, 5, 6])(
    '%i jogadores: 500 partidas aleatorias validas terminam com 1 vencedor sem travar nem violar invariantes',
    (n) => {
      const problemas: string[] = [];
      let totalJogadas = 0;
      for (let i = 0; i < PARTIDAS; i++) {
        const rnd = prng(n * 100000 + i);
        const c = Client({ game: jogoCom(undefined, `r-${n}-${i}`), numPlayers: n, playerID: '0' }) as any;
        let turnos = 0;
        let jogadasPartida = 0;
        let erro: string | null = null;
        try {
          while (!st(c).ctx.gameover) {
            if (st(c).ctx.turn > LIMITE_TURNOS) {
              erro = `limite de ${LIMITE_TURNOS} turnos excedido`;
              break;
            }
            if (jogadasPartida++ > MAX_JOGADAS) {
              erro = `travou: mais de ${MAX_JOGADAS} jogadas sem terminar`;
              break;
            }
            const inv = invariantes(st(c));
            if (inv) {
              erro = inv;
              break;
            }
            const lista = candidatas(st(c), rnd);
            if (lista.length === 0) {
              erro = 'partida travada: nenhuma jogada valida';
              break;
            }
            const escolha = lista[Math.floor(rnd() * lista.length)];
            if (!jogar(c, escolha.pid, escolha.tipo, ...escolha.args)) {
              erro = `jogada valida rejeitada: ${escolha.tipo}(${JSON.stringify(escolha.args)}) por ${escolha.pid}`;
              break;
            }
            totalJogadas++;
            turnos = st(c).ctx.turn;
          }
          if (!erro) {
            const inv = invariantes(st(c));
            if (inv) erro = inv;
            else {
              const w = st(c).ctx.gameover?.winner;
              const vivos = Object.values(st(c).G.jogadores).filter((j: any) => j.cartas.some((x: any) => !x.revelada));
              if (w === undefined) erro = 'terminou sem vencedor';
              else if (vivos.length !== 1) erro = `terminou com ${vivos.length} jogadores vivos`;
              else if (!st(c).G.jogadores[w].cartas.some((x: any) => !x.revelada)) erro = `vencedor ${w} eliminado`;
            }
          }
        } catch (e: any) {
          erro = `lancou erro: ${e?.message ?? e}`;
        }
        if (erro) problemas.push(`seed r-${n}-${i} (turno ${turnos}): ${erro}`);
        if (problemas.length >= 10) break;
      }
      expect(problemas, problemas.join('\n')).toEqual([]);
      expect(totalJogadas).toBeGreaterThan(PARTIDAS);
    },
    900_000,
  );
});
