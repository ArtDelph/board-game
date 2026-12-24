// Monta telas e mesas em HTML, sem navegador: pega tela que quebra ao abrir (não confere aparência).
import { beforeAll, expect, it, vi } from 'vitest';
import type { ComponentType } from 'react';
import { renderToString } from 'react-dom/server';
import { Client } from 'boardgame.io/client';
import type { Game } from 'boardgame.io';
import { games } from '../games';



const guarda = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, String(v)), removeItem: (k: string) => void m.delete(k), key: (i: number) => [...m.keys()][i] ?? null, get length() { return m.size; }, clear: () => m.clear() }; };
vi.hoisted(() => {
  // prefs.ts e som.ts leem o navegador ao serem importados.
  const el = () => ({ dataset: {}, style: { setProperty() {} }, toggleAttribute() {}, setAttribute() {}, appendChild() {}, classList: { add() {}, remove() {}, toggle() {} } });
  const doc = { documentElement: el(), head: el(), body: el(), title: '', visibilityState: 'visible', createElement: el, addEventListener() {}, removeEventListener() {}, querySelector: () => null, querySelectorAll: () => [], getElementById: () => null };
  const armazem = { getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0 };
  const loc = { hostname: 'localhost', origin: 'http://localhost', pathname: '/', search: '', href: 'http://localhost/' };
  for (const [k, v] of Object.entries({ document: doc, localStorage: armazem, sessionStorage: armazem, location: loc, window: globalThis, innerWidth: 390, innerHeight: 844, matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }), addEventListener() {}, removeEventListener() {} })) Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
});
beforeAll(() => { vi.stubGlobal('localStorage', guarda()); vi.spyOn(console, 'error').mockImplementation(() => {}); });

const boards = import.meta.glob<Record<string, unknown>>('./games/*/Board.tsx');
const clientes = import.meta.glob<string>('./games/*/Cliente.tsx', { eager: true, query: '?raw', import: 'default' });

it('tela inicial abre com o catálogo', async () => {
  const { Lobby } = await import('./Lobby');
  const html = renderToString(<Lobby />);
  expect(html).toContain('Quantos vão');
  expect(html).toContain('4 pessoas');
});

it.each(games.map((g) => [g.meta.id, g] as const))('%s: a ficha e a mesa abrem para cada jogador e para quem assiste', async (id, { game, meta }) => {
  const { Ficha } = await import('./inicio/Ficha');
  expect(renderToString(<Ficha meta={meta} pessoas={4} aoFechar={() => {}} />)).toContain('Criar sala');

  const fonte = clientes[`./games/${id}/Cliente.tsx`];
  const [, nome, arq] = /import \{ (\w+Board) \} from '([^']+)'/.exec(fonte) ?? [];
  const caminho = `./games/${arq.startsWith('./') ? `${id}/${arq.slice(2)}` : arq.slice(3)}.tsx`;
  const Board = (await boards[caminho]())[nome] as ComponentType<Record<string, unknown>>;
  for (const numPlayers of new Set([meta.minPlayers, meta.recommended[1], meta.maxPlayers])) {
    const setupData = id === 'saboteur' && numPlayers > 10 ? { expansao: 's2' } : id === 'exploding-kittens' && numPlayers > 5 ? { baralho: 'party', expansoes: [] } : undefined;
    for (const playerID of ['0', String(numPlayers - 1), null]) {
      const jogo: Game = { ...game, seed: 'telas', ...(setupData ? { setup: (c, d) => game.setup!(c, d ?? setupData) } : {}) };
      const c = Client({ game: jogo, numPlayers, playerID: playerID ?? undefined, debug: false });
      const s = c.getState()!;
      const matchData = Array.from({ length: numPlayers }, (_, i) => ({ id: i, name: `J${i + 1}`, isConnected: true }));
      const props = { ...s, moves: c.moves, events: c.events, playerID, matchID: 'm', matchData, isConnected: true, isMultiplayer: true, chatMessages: [], sendChatMessage() {}, undo() {}, redo() {}, reset() {}, log: s.log ?? [] };
      expect(renderToString(<Board {...props} />).length, `${numPlayers} jogadores, assento ${playerID}`).toBeGreaterThan(200);
    }
  }
});
