import type { Ctx, Game } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { meta } from './meta';
import { INICIO, PASSAGEM, SALA, alcance, frase, salaDe, trioValido, type Trio } from './regras';

/** mover: rolar, passagem ou palpite se foi trazido | andar: escolher destino | sugerir: entrou num cômodo | responder: alguém mostra carta | final: acusar ou encerrar. */
export type Etapa = 'mover' | 'andar' | 'sugerir' | 'responder' | 'final';
export interface Palpite {
  n: number;
  quem: string;
  trio: Trio;
  /** Quem mostrou uma carta (null = ninguém tinha; undefined = ainda respondendo). */
  mostrou?: string | null;
  /** Quem foi consultado e não tinha nenhuma das três. */
  semCarta: string[];
}
export interface DetetiveState {
  mao: Record<string, number[]>;
  /** Envelope; null para quem não pode ver. */
  caso: Trio | null;
  /** Suspeito (0-5) de cada jogador. */
  peao: Record<string, number>;
  /** Lugar de cada um dos 6 suspeitos. */
  lugar: number[];
  /** Peão levado a um cômodo por palpite alheio: pode palpitar ali sem se mover. */
  trazido: Record<string, boolean>;
  fora: Record<string, boolean>;
  /** Dono da vez (ctx.currentPlayer muda enquanto alguém responde). */
  vez: string;
  etapa: Etapa;
  /** Soma dos dois dados. */
  dado: number;
  dados: number[];
  rolagens: number;
  palpites: Palpite[];
  /** Cartas que cada um viu; o playerView entrega só as próprias. */
  visto: Record<string, { carta: number; de: string; n: number }[]>;
  acusacoes: { quem: string; trio: Trio; certa: boolean }[];
  vencedor: string | null;
  log: { n: number; t: string }[];
  seq: number;
}

type Random = { D6: () => number; Shuffle: <T>(a: T[]) => T[] };
type Ctxt = { G: DetetiveState; ctx: Ctx; playerID: string; random: Random; events: { endTurn: (a?: { next: string }) => void } };

const anotar = (G: DetetiveState, t: string) => { G.seq += 1; G.log.push({ n: G.seq, t }); if (G.log.length > 40) G.log.shift(); };
export const lugarDe = (G: DetetiveState, p: string) => G.lugar[G.peao[p]];
export const destinos = (G: DetetiveState) => (G.etapa === 'andar' ? alcance(lugarDe(G, G.vez), G.dado, G.lugar) : []);
/** Cartas da mão que respondem ao palpite. */
export const respostas = (mao: number[], trio: Trio) => mao.filter((c) => trio.includes(c));

function passarVez(G: DetetiveState, ctx: Ctx, events: Ctxt['events']) {
  const o = ctx.playOrder, i = o.indexOf(G.vez);
  G.trazido[G.vez] = false;
  for (let k = 1; k <= o.length; k++) {
    const p = o[(i + k) % o.length];
    if (!G.fora[p]) { G.vez = p; break; }
  }
  G.etapa = 'mover';
  G.dado = 0;
  G.dados = [];
  events.endTurn({ next: G.vez });
}

const rolar = ({ G, playerID, random }: Ctxt) => {
  if (G.etapa !== 'mover' || playerID !== G.vez) return INVALID_MOVE;
  G.dados = [random.D6(), random.D6()];
  G.dado = G.dados[0] + G.dados[1];
  G.rolagens += 1;
  G.etapa = 'andar';
  anotar(G, `{${playerID}} tirou ${G.dado} nos dados.`);
};

function entrar(G: DetetiveState, p: string, sala: number, como: string) {
  G.lugar[G.peao[p]] = SALA + sala;
  G.trazido[p] = false;
  G.etapa = 'sugerir';
  anotar(G, `{${p}} ${como} [${12 + sala}].`);
}

const andar = ({ G, playerID }: Ctxt, destino: number) => {
  if (G.etapa !== 'andar' || playerID !== G.vez || !destinos(G).includes(destino)) return INVALID_MOVE;
  const sala = salaDe(destino);
  if (sala !== null) { entrar(G, playerID, sala, 'entrou:'); return; }
  G.lugar[G.peao[playerID]] = destino;
  G.trazido[playerID] = false;
  G.etapa = 'final';
};

const passagem = ({ G, playerID }: Ctxt) => {
  if (G.etapa !== 'mover' || playerID !== G.vez) return INVALID_MOVE;
  const sala = salaDe(lugarDe(G, playerID));
  if (sala === null || PASSAGEM[sala] === undefined) return INVALID_MOVE;
  entrar(G, playerID, PASSAGEM[sala], 'usou a passagem secreta:');
};

export const podeSugerir = (G: DetetiveState) =>
  salaDe(lugarDe(G, G.vez)) !== null && (G.etapa === 'sugerir' || (G.etapa === 'mover' && G.trazido[G.vez]));

/** Palpite no cômodo onde está. O suspeito citado é levado para lá e os demais respondem em ordem. */
const sugerir = ({ G, ctx, playerID, events }: Ctxt, suspeito: number, arma: number) => {
  if (playerID !== G.vez || !podeSugerir(G)) return INVALID_MOVE;
  const lugar = lugarDe(G, playerID);
  const trio: unknown = [suspeito, arma, 12 + salaDe(lugar)!];
  if (!trioValido(trio)) return INVALID_MOVE;
  if (G.lugar[suspeito] !== lugar) {
    G.lugar[suspeito] = lugar;
    const dono = ctx.playOrder.find((p) => G.peao[p] === suspeito);
    if (dono) G.trazido[dono] = true;
  }
  G.trazido[playerID] = false;
  anotar(G, `{${playerID}} palpitou: ${frase(trio)}.`);
  const palpite: Palpite = { n: G.palpites.length + 1, quem: playerID, trio, semCarta: [] };
  G.palpites.push(palpite);
  const o = ctx.playOrder, i = o.indexOf(playerID);
  for (let k = 1; k < o.length; k++) {
    const p = o[(i + k) % o.length];
    if (respostas(G.mao[p], trio).length) {
      G.etapa = 'responder';
      events.endTurn({ next: p });
      return;
    }
    palpite.semCarta.push(p);
  }
  palpite.mostrou = null;
  G.etapa = 'final';
  anotar(G, 'Ninguém tinha nenhuma das três cartas.');
};

const mostrar = ({ G, ctx, playerID, events }: Ctxt, carta: number) => {
  if (G.etapa !== 'responder' || playerID !== ctx.currentPlayer || playerID === G.vez) return INVALID_MOVE;
  const palpite = G.palpites[G.palpites.length - 1];
  if (!respostas(G.mao[playerID], palpite.trio).includes(carta)) return INVALID_MOVE;
  palpite.mostrou = playerID;
  G.visto[G.vez].push({ carta, de: playerID, n: palpite.n });
  anotar(G, `{${playerID}} mostrou uma carta para {${G.vez}}.`);
  G.etapa = 'final';
  events.endTurn({ next: G.vez });
};

const acusar = ({ G, ctx, playerID, events }: Ctxt, suspeito: number, arma: number, comodo: number) => {
  if (playerID !== G.vez || G.etapa === 'responder') return INVALID_MOVE;
  const trio: unknown = [suspeito, arma, comodo];
  if (!trioValido(trio)) return INVALID_MOVE;
  const certa = trio.every((c, i) => c === G.caso![i]);
  G.acusacoes.push({ quem: playerID, trio, certa });
  anotar(G, `{${playerID}} acusou: ${frase(trio)}. ${certa ? 'Caso resolvido!' : 'Errou e saiu da investigação.'}`);
  if (certa) { G.vencedor = playerID; return; }
  G.fora[playerID] = true;
  // Peão eliminado não pode trancar corredor nem porta.
  if (salaDe(lugarDe(G, playerID)) === null) G.lugar[G.peao[playerID]] = SALA + 7;
  const vivos = ctx.playOrder.filter((p) => !G.fora[p]);
  if (vivos.length === 1) { G.vencedor = vivos[0]; anotar(G, `{${vivos[0]}} é o último detetive no caso.`); return; }
  passarVez(G, ctx, events);
};

/** Sem se mover, sem palpitar ou depois do palpite: termina a vez. */
const encerrar = ({ G, ctx, playerID, events }: Ctxt) => {
  if (playerID !== G.vez || G.etapa === 'responder') return INVALID_MOVE;
  passarVez(G, ctx, events);
};

export const DetetiveGame: Game<DetetiveState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  setup: ({ ctx, random }) => {
    const r = random as unknown as Random;
    const sorteio = (ini: number, n: number) => r.Shuffle(Array.from({ length: n }, (_, i) => ini + i));
    const s = sorteio(0, 6), a = sorteio(6, 6), c = sorteio(12, 9);
    const caso: Trio = [s.pop()!, a.pop()!, c.pop()!];
    const monte = r.Shuffle([...s, ...a, ...c]);
    const peoes = sorteio(0, 6);
    const G: DetetiveState = {
      mao: {}, caso, peao: {}, lugar: [...INICIO], trazido: {}, fora: {}, vez: ctx.playOrder[0], etapa: 'mover', dado: 0, dados: [], rolagens: 0,
      palpites: [], visto: {}, acusacoes: [], vencedor: null, log: [], seq: 0,
    };
    ctx.playOrder.forEach((p, i) => { G.mao[p] = []; G.visto[p] = []; G.trazido[p] = false; G.fora[p] = false; G.peao[p] = peoes[i]; });
    monte.forEach((carta, i) => G.mao[ctx.playOrder[i % ctx.numPlayers]].push(carta));
    for (const p of ctx.playOrder) G.mao[p].sort((x, y) => x - y);
    return G;
  },
  // client: false — dado, mãos alheias e envelope só existem no servidor.
  moves: {
    rolar: { move: rolar as any, client: false },
    andar: andar as any,
    passagem: passagem as any,
    sugerir: { move: sugerir as any, client: false },
    mostrar: { move: mostrar as any, client: false, redact: true },
    acusar: { move: acusar as any, client: false },
    encerrar: { move: encerrar as any, client: false },
  },
  endIf: ({ G }) => (G.vencedor === null ? undefined : { winner: G.vencedor, vencedores: [G.vencedor] }),
  playerView: ({ G, ctx, playerID }) => {
    const abrir = ctx.gameover !== undefined || G.vencedor !== null;
    const mao: DetetiveState['mao'] = {}, visto: DetetiveState['visto'] = {};
    for (const p of Object.keys(G.mao)) {
      const meu = p === playerID;
      mao[p] = meu || abrir ? G.mao[p] : G.mao[p].map(() => -1);
      visto[p] = meu ? G.visto[p] : [];
    }
    // Quem errou a acusação olhou o envelope.
    return { ...G, mao, visto, caso: abrir || (playerID != null && G.fora[playerID]) ? G.caso : null };
  },
};
