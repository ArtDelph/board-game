// O que o servidor manda ao navegador não pode entregar cartas nem escolhas dos outros.
import { expect, it, vi } from 'vitest';
import { createRequire } from 'node:module';
import { InitializeGame, ProcessGameConfig, getFilterPlayerView } from 'boardgame.io/internal';
import { catalogo } from '../games/metas';
import { mesa } from '../games/_teste/util';
import { jogosServidor } from './jogos';

vi.mock('./db', () => {
  const sb: any = new Proxy({}, { get: () => () => sb });
  return { sb, ok: async () => {}, lista: async () => [] };
});
vi.mock('./historico', () => ({ registrarFim: async () => {} }));
const { Master } = createRequire(import.meta.url)('boardgame.io/master') as { Master: any };

it.each(jogosServidor.map((g) => [g.name!, g] as const))('%s: quem entra na sala não recebe o estado inicial nem jogada alheia', async (id, jogo) => {
  const { PgStorage } = await import('./storage');
  const st = new PgStorage();
  const n = catalogo.find((c) => c.meta.id === id)!.meta.recommended[1];
  const game = ProcessGameConfig(jogo);
  const calado = vi.spyOn(console, 'error').mockImplementation(() => {});
  const inicial = InitializeGame({ game: { ...jogo, seed: 'sigilo' }, numPlayers: n });
  st.createMatch('m', { initialState: inicial, metadata: { gameName: id, players: {}, createdAt: 0, updatedAt: 0 } as any });
  const autor = inicial.ctx.currentPlayer, outro = inicial.ctx.playOrder.find((p) => p !== autor) ?? 'fora';
  // Registro como os das salas criadas antes desta correção: sem `redact`.
  st.setState('m', inicial, [{ action: { type: 'MAKE_MOVE', payload: { type: 'x', args: ['zq9-oculto'], playerID: autor } }, _stateID: 0, turn: 1, phase: null } as any]);
  const enviados: any[] = [];
  const master = new Master(jogo, st, { send: (d: any) => enviados.push(d), sendAll: () => {} });
  await master.onSync('m', outro === 'fora' ? null : outro, undefined, n);
  calado.mockRestore();
  expect(enviados).toHaveLength(1);
  const { playerID, ...dados } = enviados[0];
  const [, info] = (getFilterPlayerView(game) as any)(playerID, dados).args;
  expect(info.state.G).toBeTruthy();
  expect(info.initialState).toBeUndefined();
  expect(info.log).toHaveLength(1);
  expect(JSON.stringify(info)).not.toContain('zq9-oculto');
  expect(JSON.stringify(info.state.plugins)).not.toContain('sigilo');
});

it('toda jogada de todo jogo é marcada como discreta, e as regras continuam as mesmas', () => {
  for (const g of jogosServidor) {
    const grupos = [g.moves, ...Object.values(g.turn?.stages ?? {}).map((s) => s.moves), ...Object.values(g.phases ?? {}).flatMap((f) => [f.moves, ...Object.values(f.turn?.stages ?? {}).map((s) => s.moves)])];
    const js = grupos.flatMap((m) => Object.entries(m ?? {}));
    expect(js.length, g.name).toBeGreaterThan(0);
    for (const [k, m] of js) expect(m, `${g.name}.${k}`).toMatchObject({ redact: true, move: expect.any(Function) });
  }
});

it('Dixit: a carta e a pista do narrador não vão no histórico dos outros antes da hora', () => {
  const jogo = jogosServidor.find((g) => g.name === 'dixit')!;
  const m = mesa(jogo, 4, 'dixit');
  const narrador = m.inicial.G.narrador as string;
  const r = m.mover(m.inicial, narrador, ['dizerPista', m.inicial.G.maos[narrador][0], 'pista']);
  expect(r.ok).toBe(true);
  const args = (p: string) => (getFilterPlayerView(ProcessGameConfig(jogo)) as any)(p, { type: 'update', args: ['m', r.s] }).args[2][0].action.payload.args;
  expect(args(m.inicial.ctx.playOrder.find((p: string) => p !== narrador))).toBeNull();
  expect(args(narrador)).not.toBeNull();
});
