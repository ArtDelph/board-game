// Apoio dos testes de partida: joga pelo reducer do boardgame.io, com semente fixa.
import { CreateGameReducer, InitializeGame, ProcessGameConfig, getFilterPlayerView } from 'boardgame.io/internal';
import { vi } from 'vitest';

// Partidas inteiras passam dos 5 s padrao.
vi.setConfig({ testTimeout: 180000 });

/** [nomeDaJogada, ...argumentos] */
export type Cand = any[];

export function rng(semente: string) {
  let h = 2166136261;
  for (const c of semente) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const r = () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    r,
    int: (n: number) => Math.floor(r() * n),
    mistura<T>(a: T[]): T[] {
      const b = [...a];
      for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
      return b;
    },
  };
}
export type Rng = ReturnType<typeof rng>;

/** O boardgame.io escreve no console a cada jogada recusada. */
function calado<T>(f: () => T): T {
  // Troca direta: vi.spyOn a cada jogada acumula e deixa a suite minutos mais lenta.
  const { log, error } = console;
  console.log = console.error = () => {};
  try { return f(); } finally { console.log = log; console.error = error; }
}

export function mesa(game: any, numPlayers: number, seed: string, setupData?: unknown) {
  const g = { ...game, seed };
  const reducer = CreateGameReducer({ game: g });
  const cliente = CreateGameReducer({ game: g, isClient: true });
  const inicial: any = calado(() => InitializeGame({ game: g, numPlayers, setupData }));
  const acao = (p: string, c: Cand): any => ({ type: 'MAKE_MOVE', payload: { type: c[0], args: c.slice(1), playerID: p } });
  const vista = (s: any, p: string | null) => (game.playerView ? game.playerView({ G: s.G, ctx: s.ctx, playerID: p }) : s.G);
  return {
    game,
    inicial,
    vista,
    /** ok = jogada aceita pelo motor. Jogada recusada devolve o estado anterior. */
    mover(s: any, p: string, c: Cand): { ok: boolean; s: any } {
      const novo: any = calado(() => reducer(s, acao(p, c)));
      if (novo.transients?.error) return { ok: false, s };
      const { transients, ...limpo } = novo;
      return { ok: true, s: limpo };
    },
    /** Previsao otimista do navegador: a jogada roda sobre o estado filtrado. */
    prever(s: any, p: string, c: Cand): any {
      const estado = { ...s, G: vista(s, p), plugins: { ...s.plugins, random: { data: undefined } }, deltalog: undefined };
      return calado(() => cliente(estado, acao(p, c)));
    },
  };
}
export type Mesa = ReturnType<typeof mesa>;

export const ativos = (ctx: any): string[] => (ctx.activePlayers ? Object.keys(ctx.activePlayers) : [ctx.currentPlayer]);

export interface Partida {
  game: any;
  n: number;
  seed: string;
  setup?: unknown;
  /** Camadas de prioridade; dentro da camada a escolha e sorteada. */
  candidatos: (G: any, ctx: any, p: string, r: Rng) => Cand[][];
  /** Invariantes do estado real. */
  checar?: (G: any, ctx: any) => void;
  /** Invariantes do playerView de `p` (null = espectador). */
  visao?: (v: any, G: any, p: string | null, ctx: any) => void;
  /** Jogadas que precisam ser recusadas. */
  ilegais?: (G: any, ctx: any, r: Rng) => [string, ...any[]][];
  /** Para jogos sem fim. */
  parar?: (G: any, ctx: any) => boolean;
  limite?: number;
}

export function jogar(cfg: Partida) {
  const m = mesa(cfg.game, cfg.n, cfg.seed, cfg.setup);
  const r = rng(cfg.seed + ':' + cfg.n);
  const limite = cfg.limite ?? 5000;
  let s = m.inicial;
  const hist: string[] = [];
  const onde = () => `n=${cfg.n} seed=${cfg.seed} setup=${JSON.stringify(cfg.setup)} passo=${hist.length} ultimas=${hist.slice(-6).join(' ')}`;
  const conferir = () => {
    cfg.checar?.(s.G, s.ctx);
    if (cfg.visao) for (const p of [...s.ctx.playOrder, null]) cfg.visao(m.vista(s, p), s.G, p, s.ctx);
  };
  try {
    conferir();
    while (!s.ctx.gameover && !cfg.parar?.(s.G, s.ctx)) {
      if (hist.length >= limite) throw new Error(`nao terminou em ${limite} jogadas`);
      if (cfg.ilegais) for (const [p, ...c] of cfg.ilegais(s.G, s.ctx, r)) {
        const res = m.mover(s, p as string, c);
        if (res.ok) throw new Error(`jogada ilegal aceita: ${p} ${JSON.stringify(c)}`);
      }
      const porJog = ativos(s.ctx).map((p) => [p, cfg.candidatos(s.G, s.ctx, p, r)] as const);
      const camadas = Math.max(0, ...porJog.map(([, c]) => c.length));
      let feito = false;
      for (let i = 0; i < camadas && !feito; i++) {
        const opcoes = r.mistura(porJog.flatMap(([p, cs]) => (cs[i] ?? []).map((c) => [p, c] as const)));
        for (const [p, c] of opcoes) {
          const res = m.mover(s, p, c);
          if (!res.ok) continue;
          // fora da vez: sem "activePlayers", so o jogador atual pode agir
          if (!s.ctx.activePlayers) for (const q of s.ctx.playOrder) {
            if (q !== p && m.mover(s, q, c).ok) throw new Error(`jogada fora da vez aceita: ${q} ${JSON.stringify(c)}`);
          }
          m.prever(s, p, c);
          s = res.s;
          hist.push(`${p}:${JSON.stringify(c)}`);
          feito = true;
          break;
        }
      }
      if (!feito) throw new Error(`travou: nenhum jogador tem jogada legal. G=${JSON.stringify(s.G).slice(0, 1500)}`);
      conferir();
    }
  } catch (e) {
    (e as Error).message = `${(e as Error).message}\n  [${onde()}]`;
    throw e;
  }
  return { G: s.G, ctx: s.ctx, passos: hist.length, hist };
}

/** Argumentos da jogada de `autor` como chegam, pelo historico (deltalog), ao navegador de `outro`. */
export function argsNoLog(game: any, estado: any, autor: string, c: Cand, outro: string): unknown {
  const res = mesa(game, estado.ctx.numPlayers, 'log').mover(estado, autor, c);
  if (!res.ok) throw new Error(`jogada recusada: ${JSON.stringify(c)}`);
  const envio: any = getFilterPlayerView(ProcessGameConfig(game))(outro, { type: 'update', args: ['m', res.s] } as any);
  return envio.args[2][0].action.payload.args;
}

/** Argumentos que a tela nunca manda (cliente adulterado). Devolve as jogadas que lancaram excecao. */
export function malformados(game: any, n: number, seed: string, setup?: unknown): string[] {
  const m = mesa(game, n, seed, setup);
  const lixo: any[][] = [[], [null], [-1], [999], [1.5], ['x'], ['__proto__'], ['toString'], ['length'], [[]], [[-1, -1]], [{}], [0, 'toString'], [0, null], ['toString', 'toString']];
  const quebraram = new Set<string>();
  for (const nome of Object.keys(game.moves)) for (const p of m.inicial.ctx.playOrder) for (const args of lixo) {
    try { m.mover(m.inicial, p, [nome, ...args]); } catch { quebraram.add(`${nome}(${JSON.stringify(args)})`); }
  }
  return [...quebraram];
}

export const todos = <T>(a: T[]): T[][] => a.reduce<T[][]>((acc, x) => [...acc, ...acc.map((s) => [...s, x])], [[]]);
export const semRepetir = (a: unknown[]) => new Set(a).size === a.length;

/** Mesa montada a mao: ajusta o G inicial e aplica jogadas em sequencia. */
export function cena(game: any, n: number, ajuste?: (G: any) => void, setup?: unknown, seed = 'cena') {
  const m = mesa(game, n, seed, setup);
  const G = structuredClone(m.inicial.G);
  ajuste?.(G);
  let s: any = { ...m.inicial, G };
  return {
    get G(): any { return s.G; },
    get ctx(): any { return s.ctx; },
    /** true = aceita. */
    j(p: string, ...c: Cand): boolean { const res = m.mover(s, p, c); s = res.s; return res.ok; },
  };
}

// --- Cacheta e pife: escolha de compra/descarte: guarda cartas que combinam, senao a partida nao acaba.

const num = (c: string) => ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'jack', 'queen', 'king'].indexOf(c.split('_')[1]) + 1;
const nota = (c: string, resto: string[]) => {
  if (c.startsWith('joker')) return 99;
  return resto.reduce((s, o) => {
    if (o.startsWith('joker')) return s;
    const [n1, v1] = c.split('_'), [n2, v2] = o.split('_');
    if (v1 === v2) return s + (n1 === n2 ? -1 : 2);
    if (n1 !== n2) return s;
    const d = Math.abs(num(c) - num(o));
    return s + (d === 1 ? 2 : d === 2 ? 1 : d === 0 ? -1 : 0);
  }, 0);
};

export function candidatosRummy(G: any, p: string, r: Rng): Cand[][] {
  const mao = G.maos[p] as string[];
  if (G.fase === 'comprar') {
    const topo = G.descarte[G.descarte.length - 1];
    const vale = topo && nota(topo, mao) >= 3;
    return [vale ? [['comprarDescarte']] : [['comprarMonte']], [['comprarMonte'], ['comprarDescarte']], [['continuar']]];
  }
  if (G.fase === 'descartar') {
    const ord = r.mistura(mao).sort((a, b) => nota(a, mao) - nota(b, mao));
    // de vez em quando descarta qualquer uma, para nao ficar preso em ciclo
    const escolha = r.r() < 0.15 ? r.mistura(mao) : ord;
    return [mao.map((c) => ['bater', c]), escolha.slice(0, 1).map((c) => ['descartar', c]), mao.map((c) => ['descartar', c])];
  }
  return [[['continuar']]];
}
