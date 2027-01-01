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
  const cartoes = (h: string) => h.match(/class="hp-jogo"/g)!.length;
  localStorage.setItem('bg:todos', '1');
  const tudo = renderToString(<Lobby />);
  localStorage.removeItem('bg:todos');
  expect(tudo).toContain('Todos os jogos');
  expect(cartoes(tudo)).toBe(games.length);
  expect(cartoes(tudo)).toBeGreaterThan(cartoes(html));
  expect(tudo).not.toContain('data-fora');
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

it('primeira vez no jogo: as regras abrem antes da espera, e só uma vez por aparelho', async () => {
  const { comChat } = await import('./games/chat');
  const { regrasNovas } = await import('./ComoJogar');
  const Mesa = comChat(() => <p>mesa</p>);
  const abrir = (gameName: string, extra = {}) => renderToString(<Mesa gameName={gameName} matchID="m" playerID="0" ctx={{}} G={{ n: 2, etapa: "jogo", vez: "0", pedido: null }} isConnected matchData={[{ id: 0, name: 'Ana' }, { id: 1 }]} chatMessages={[]} {...extra} />);
  expect(regrasNovas('truco')).toBe(true);
  expect(abrir('truco')).toContain('Como jogar Truco');
  expect(abrir('truco')).not.toContain('Falta 1 pessoa');
  expect(abrir('truco', { playerID: null })).not.toContain('Como jogar'); // quem assiste nao recebe
  localStorage.setItem('bg:regras', '["truco"]');
  // A espera tem o botão "Como jogar"; o que não pode abrir sozinha é a janela de regras.
  expect(abrir('truco')).not.toContain('Como jogar Truco');
  expect(abrir('truco')).toContain('Falta 1 pessoa');
  localStorage.setItem('bg:regras', 'lixo');
  expect(regrasNovas('truco')).toBe(true);
});

it('todo assento das mesas tem onde mostrar "Caiu"', async () => {
  const { cssCaiu } = await import('./games/mesa');
  expect(cssCaiu(['1'])).toContain('[data-assento="1"]');
  const fontes = Object.entries(import.meta.glob<string>('./games/*/*.tsx', { eager: true, query: '?raw', import: 'default' }));
  const nomes = /<strong|<h3|dx-placar|ito-jogadores/;
  // Pista da Olimpíada: são fichas no tabuleiro (data-assento só para a cor); o "Caiu" aparece na lista do Board.
  for (const [arq, txt] of fontes) if (!arq.endsWith('olimpiada/Pista.tsx') && /<\w+[^>]*data-(assento|jogador|estabulo)=\{/.test(txt)) expect(nomes.test(txt), arq).toBe(true);
});

it('truco: o parceiro vê o sinal no assento; o adversário não', async () => {
  const { TrucoBoard } = await import('./games/truco/Board');
  const Board = TrucoBoard as unknown as ComponentType<Record<string, unknown>>;
  const { TrucoGame } = await import('../games/truco/game');
  const inicial = Client({ game: TrucoGame, numPlayers: 4, debug: false }).getState()!;
  const ver = (playerID: string) => renderToString(<Board G={TrucoGame.playerView!({ G: { ...inicial.G, sinais: { 2: { s: 'zap', n: 1 } } }, ctx: inicial.ctx, playerID })} ctx={inicial.ctx} moves={{}} playerID={playerID} matchData={[]} />);
  expect(ver('0')).toContain('Sinal da sua dupla');
  expect(ver('2')).toContain('Seu sinal');
  expect(ver('1')).not.toContain('Sinal da sua dupla');
});

it('perfil: conquistas, amigos e ajustes abrem, e toda família de conquista tem desenho', async () => {
  const { conquistasDe } = await import('../server/conquistas');
  const { Conquistas } = await import('./perfil/Conquistas');
  const feitos = Array.from({ length: 30 }, (_, i) => ({ partida: i, jogo: 'truco', fim: i * 1000, resultado: 'vitoria' }));
  const lista = conquistasDe(feitos, { blefes: 12, amigos: 2, rival: 0 });
  localStorage.setItem('bg:conquistas', JSON.stringify(['partidas-1']));
  const html = renderToString(<Conquistas lista={lista} />);
  for (const c of lista) expect(html).toContain(c.titulo);
  expect(html.match(/<em>Nova<\/em>/g)).toHaveLength(lista.filter((c) => c.tem >= c.meta).length - 1);
  expect(html).not.toMatch(/pf-medalha__f"(><\/circle>|\/>)<\/svg>/); // medalha sem desenho
  localStorage.removeItem('bg:conquistas');
  expect(renderToString(<Conquistas lista={lista} />)).not.toContain('<em>Nova</em>');

  const eu = { id: 1, nome: 'Ana', email: null, avatar: null } as never;
  const { Ajustes } = await import('./perfil/Ajustes');
  expect(renderToString(<Ajustes eu={eu} mudou={() => {}} />)).toContain('Mostrar aos amigos quando estou online');
  const { Amigos } = await import('./perfil/Amigos');
  expect(renderToString(<Amigos eu={eu} com={null} abrir={() => {}} />)).toContain('Carregando amigos');
  const { Conversa } = await import('./perfil/Conversa');
  expect(renderToString(<Conversa amigo={{ id: 2, nome: 'Bia' }} />)).toContain('Mensagem para Bia');
  const { Perfil } = await import('./Perfil');
  expect(renderToString(<Perfil />)).toContain('Carregando o perfil');
});

it('presença: texto de cada situação e soma das mensagens novas', async () => {
  const { mensagensNovas, situacao } = await import('./presenca');
  const p = { online: { 2: 'truco', 3: '' }, novas: { 2: 3, 3: 1 }, pedidos: 0, convites: [] };
  expect([3, 4].map((id) => situacao(p, id))).toEqual(['Online', 'Offline']);
  expect(situacao(p, 2)).toMatch(/^Jogando Truco/);
  expect(mensagensNovas(p)).toBe(4);
});
