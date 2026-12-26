import type { Game } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { meta } from './meta';

export const NAIPES = ['Sangue', 'Caixão', 'Cruz', 'Vela'];
export const DISTRITOS = 5;
export const HABITANTES = 4;
export const VIDA = 12;
export const RODADAS = 5;
export const MIN_DESCARTE = 6;

/** Poder de cada valor (vale para quem descarta a carta). */
export const PODERES: Record<number, string> = {
  1: 'Mostre uma carta sua ao adversário.',
  2: 'Revele a carta do topo do monte.',
  3: 'Revele uma carta do adversário.',
  4: 'Troque duas cartas suas de distrito.',
  5: 'Jogue mais um turno.',
  6: 'Troque sua carta com a do adversário no mesmo distrito.',
  7: 'Troque dois naipes de lugar no quadro.',
  8: 'Encerra a rodada na hora (com 6 cartas no descarte).',
};

export interface Carta { v: number; n: number }
/** `c` é null só na visão filtrada (carta escondida). `aberta`: os dois jogadores conhecem. */
export interface Slot { c: Carta | null; aberta: boolean }
export interface Duelo { drac: Carta; helsing: Carta; venceu: 'dracula' | 'helsing' }

export interface DraculaState {
  /** Assento que joga de Drácula; o outro é Van Helsing. */
  drac: string;
  monte: (Carta | null)[];
  /** O topo do monte (último item) está à mostra. */
  topo: boolean;
  descarte: Carta[];
  maos: Record<string, Slot[]>;
  /** Carta comprada, esperando decidir onde vai. */
  compra: Carta | null;
  comprou: boolean;
  /** Poder esperando a escolha do alvo. */
  poder: number | null;
  /** Quem pediu o fim da rodada (o outro tem um último turno). */
  chamou: string | null;
  /** Quadro de naipes: [0] é o trunfo; os outros desempatam nesta ordem. */
  quadro: number[];
  vampiros: number[];
  vida: number;
  rodada: number;
  turnos: number;
  ultima: { quem: string; valor: number } | null;
  relatorio: { rodada: number; duelos: Duelo[] } | null;
  fim: { vencedor: string; motivo: 'distrito' | 'vida' | 'rodadas' } | null;
}

export function vencedorDoDuelo(drac: Carta, helsing: Carta, quadro: number[]): 'dracula' | 'helsing' {
  const trunfoD = drac.n === quadro[0], trunfoH = helsing.n === quadro[0];
  if (trunfoD !== trunfoH) return trunfoD ? 'dracula' : 'helsing';
  if (drac.v !== helsing.v) return drac.v > helsing.v ? 'dracula' : 'helsing';
  return quadro.indexOf(drac.n) < quadro.indexOf(helsing.n) ? 'dracula' : 'helsing';
}

export const podeDescartar = (G: DraculaState, c: Carta) => c.v !== 8 || G.descarte.length >= MIN_DESCARTE;

const BARALHO: Carta[] = [0, 1, 2, 3].flatMap((n) => [1, 2, 3, 4, 5, 6, 7, 8].map((v) => ({ v, n })));
type Embaralhar = <T>(a: T[]) => T[];

function distribuir(G: DraculaState, ordem: string[], embaralhar: Embaralhar) {
  const monte = embaralhar(BARALHO);
  for (const p of ordem) G.maos[p] = monte.splice(0, DISTRITOS).map((c) => ({ c, aberta: false }));
  G.monte = monte;
  G.topo = false;
  G.descarte = [];
  G.compra = null;
  G.comprou = false;
  G.poder = null;
  G.chamou = null;
}

/** Resolve os distritos em ordem; para no instante em que alguém vence. */
function resolver(G: DraculaState, ordem: string[], embaralhar: Embaralhar) {
  const helsing = ordem.find((p) => p !== G.drac)!;
  const duelos: Duelo[] = [];
  G.relatorio = { rodada: G.rodada, duelos };
  G.poder = null;
  G.compra = null;
  G.comprou = false;
  for (let d = 0; d < DISTRITOS; d++) {
    const a = G.maos[G.drac][d].c!, b = G.maos[helsing][d].c!;
    const venceu = vencedorDoDuelo(a, b, G.quadro);
    duelos.push({ drac: a, helsing: b, venceu });
    if (venceu === 'dracula') {
      // Distrito já cheio de vampiros encerra o jogo, então nunca passa do limite.
      if (++G.vampiros[d] >= HABITANTES) { G.fim = { vencedor: G.drac, motivo: 'distrito' }; return; }
    } else if (--G.vida <= 0) { G.fim = { vencedor: helsing, motivo: 'vida' }; return; }
  }
  if (G.rodada >= RODADAS) { G.fim = { vencedor: G.drac, motivo: 'rodadas' }; return; }
  G.rodada++;
  distribuir(G, ordem, embaralhar);
}

interface Turno { G: DraculaState; ordem: string[]; quem: string; embaralhar: Embaralhar; passar: (next: string) => void }

/** Depois do poder resolvido: encerra a rodada se for o caso, senão passa a vez. */
function fimDoTurno({ G, ordem, quem, embaralhar, passar }: Turno, denovo = false) {
  G.poder = null;
  G.turnos++;
  const outro = ordem.find((p) => p !== quem)!;
  const ultimoTurno = G.chamou !== null && G.chamou !== quem && !denovo;
  if (!G.monte.length || ultimoTurno) {
    resolver(G, ordem, embaralhar);
    if (!G.fim && quem !== G.drac) passar(G.drac);
    return;
  }
  if (!denovo) passar(outro);
}

const indice = (x: unknown, max: number): x is number => Number.isInteger(x) && (x as number) >= 0 && (x as number) < max;

export const DraculaGame: Game<DraculaState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  disableUndo: true,
  setup: ({ ctx, random }) => {
    const G: DraculaState = {
      drac: ctx.playOrder[random.Die(2) - 1],
      monte: [], topo: false, descarte: [], maos: {}, compra: null, comprou: false, poder: null, chamou: null,
      quadro: random.Shuffle([0, 1, 2, 3]),
      vampiros: Array(DISTRITOS).fill(0),
      vida: VIDA,
      rodada: 1,
      turnos: 0,
      ultima: null,
      relatorio: null,
      fim: null,
    };
    distribuir(G, ctx.playOrder, (a) => random.Shuffle(a));
    return G;
  },
  turn: {
    // Drácula sempre começa a rodada.
    order: { first: ({ G, ctx }) => ctx.playOrder.indexOf(G.drac), next: ({ ctx }) => (ctx.playOrderPos + 1) % ctx.numPlayers },
  },
  moves: {
    // client: false em tudo: o navegador não conhece o monte nem as cartas do adversário.
    comprar: {
      client: false,
      move: ({ G }) => {
        if (G.fim || G.comprou || G.poder !== null || !G.monte.length) return INVALID_MOVE;
        G.compra = G.monte.pop()!;
        G.comprou = true;
        G.topo = false;
      },
    },
    chamarFim: {
      client: false,
      move: ({ G, ctx, events }) => {
        if (G.fim || G.comprou || G.poder !== null || G.chamou !== null || G.descarte.length < MIN_DESCARTE) return INVALID_MOVE;
        G.chamou = ctx.currentPlayer;
        G.turnos++;
        events.endTurn();
      },
    },
    /** slot 0 a 4 troca a carta comprada com a do distrito; -1 descarta a própria compra. */
    colocar: {
      client: false,
      move: ({ G, ctx, random, events }, slot: unknown) => {
        if (G.fim || !G.compra || (slot !== -1 && !indice(slot, DISTRITOS))) return INVALID_MOVE;
        const quem = ctx.currentPlayer, outro = ctx.playOrder.find((p) => p !== quem)!;
        const sai = slot === -1 ? G.compra : G.maos[quem][slot as number].c!;
        if (!podeDescartar(G, sai)) return INVALID_MOVE;
        if (slot !== -1) G.maos[quem][slot as number] = { c: G.compra, aberta: false };
        G.compra = null;
        G.comprou = false;
        G.descarte.push(sai);
        G.ultima = { quem, valor: sai.v };
        const turno: Turno = { G, ordem: ctx.playOrder, quem, embaralhar: (a) => random.Shuffle(a), passar: (next) => events.endTurn({ next }) };
        const v = sai.v;
        if (v === 8) { resolver(G, ctx.playOrder, turno.embaralhar); G.turnos++; if (!G.fim && quem !== G.drac) turno.passar(G.drac); return; }
        if (v === 5) return fimDoTurno(turno, true);
        if (v === 2) { G.topo = G.monte.length > 0; return fimDoTurno(turno); }
        // Poder só fica pendente se houver alvo.
        if (v === 1 && G.maos[quem].every((s) => s.aberta)) return fimDoTurno(turno);
        if (v === 3 && G.maos[outro].every((s) => s.aberta)) return fimDoTurno(turno);
        G.poder = v;
      },
    },
    /** Alvo do poder pendente. 1, 3, 6: um distrito. 4: dois distritos. 7: duas posições do quadro. */
    usarPoder: {
      client: false,
      move: ({ G, ctx, random, events }, a: unknown, b: unknown) => {
        if (G.fim || G.poder === null) return INVALID_MOVE;
        const quem = ctx.currentPlayer, outro = ctx.playOrder.find((p) => p !== quem)!;
        const meu = G.maos[quem], dele = G.maos[outro];
        if (G.poder === 1 || G.poder === 3) {
          const mao = G.poder === 1 ? meu : dele;
          if (!indice(a, DISTRITOS) || mao[a].aberta) return INVALID_MOVE;
          mao[a].aberta = true;
        } else if (G.poder === 4) {
          if (!indice(a, DISTRITOS) || !indice(b, DISTRITOS) || a === b) return INVALID_MOVE;
          [meu[a], meu[b]] = [{ ...meu[b] }, { ...meu[a] }];
        } else if (G.poder === 6) {
          if (!indice(a, DISTRITOS)) return INVALID_MOVE;
          // Cada um viu a carta que entregou: as duas passam a ser conhecidas.
          const x = meu[a].c, y = dele[a].c;
          meu[a] = { c: y, aberta: true };
          dele[a] = { c: x, aberta: true };
        } else if (G.poder === 7) {
          if (!indice(a, 4) || !indice(b, 4) || a === b) return INVALID_MOVE;
          [G.quadro[a], G.quadro[b]] = [G.quadro[b], G.quadro[a]];
        } else return INVALID_MOVE;
        fimDoTurno({ G, ordem: ctx.playOrder, quem, embaralhar: (l) => random.Shuffle(l), passar: (next) => events.endTurn({ next }) });
      },
    },
  },
  playerView: ({ G, ctx, playerID }) => ({
    ...G,
    monte: G.monte.map((c, i) => (G.topo && i === G.monte.length - 1 ? c : null)),
    compra: playerID === ctx.currentPlayer ? G.compra : null,
    maos: Object.fromEntries(Object.entries(G.maos).map(([p, mao]) => [p, mao.map((s) => (p === playerID || s.aberta ? s : { c: null, aberta: false }))])),
  }),
  endIf: ({ G }) => (G.fim ? { winner: G.fim.vencedor } : undefined),
};
