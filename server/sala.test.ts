import type { AddressInfo } from 'node:net';
import { createRequire } from 'node:module';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { LobbyClient } from 'boardgame.io/client';
import { jogosServidor } from './jogos';

const { Server, Origins } = createRequire(import.meta.url)('boardgame.io/server') as typeof import('boardgame.io/server');
let lobby: LobbyClient, fim = () => {};
beforeAll(async () => {
  const s = Server({ games: jogosServidor, origins: [Origins.LOCALHOST] });
  const r = await s.run(0);
  lobby = new LobbyClient({ server: `http://127.0.0.1:${(r.appServer.address() as AddressInfo).port}` });
  fim = () => s.kill(r);
});
afterAll(() => fim());

it('servidor recusa quantidade de pessoas que o jogo não aceita', async () => {
  for (const [jogo, n] of [['truco', 5], ['buraco', 3], ['escopa', 3], ['sueca', 3]] as const) await expect(lobby.createMatch(jogo, { numPlayers: n })).rejects.toThrow('400');
  await expect(lobby.createMatch('buraco', { numPlayers: 4 })).resolves.toHaveProperty('matchID');
});
it('revanche: todos caem na mesma sala nova, com as mesmas opções e no mesmo lugar', async () => {
  const setupData = { alvo: 5 };
  const { matchID } = await lobby.createMatch('escopa', { numPlayers: 2, setupData, unlisted: true });
  const cred = await Promise.all(['0', '1'].map(async (playerID) => (await lobby.joinMatch('escopa', matchID, { playerID, playerName: `J${playerID}` })).playerCredentials));
  await expect(lobby.playAgain('escopa', matchID, { playerID: '0', credentials: 'errada' })).rejects.toThrow('403');
  const a = await lobby.playAgain('escopa', matchID, { playerID: '0', credentials: cred[0], unlisted: true });
  const b = await lobby.playAgain('escopa', matchID, { playerID: '1', credentials: cred[1], unlisted: true });
  expect(b.nextMatchID).toBe(a.nextMatchID);
  expect(((await lobby.getMatch('escopa', matchID)) as { nextMatchID?: string }).nextMatchID).toBe(a.nextMatchID);
  await lobby.joinMatch('escopa', a.nextMatchID, { playerID: '1', playerName: 'J1' });
  const nova = await lobby.getMatch('escopa', a.nextMatchID);
  expect(nova.setupData).toEqual(setupData);
  expect(nova.players.map((p) => p.name)).toEqual([undefined, 'J1']);
});
