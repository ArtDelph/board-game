import type { Game } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { meta } from './meta';
import { CORREDORES, porId, type PistaId } from './dados';
import { executar, novaCorrida, novaVaga, type Acao, type Corrida, type Dado, type Mesa, type Pergunta, type Vaga } from './motor';

export type Caixa = '1' | '2' | 'ambas';
export type Fase = 'draft' | 'escolha' | 'corrida' | 'fim';
export const CORRIDAS = 4;

export interface OlimpiadaState {
  caixa: Caixa;
  fase: Fase;
  ordem: string[];
  /** Cartas abertas do draft e quem escolhe cada uma, em ordem. */
  oferta: string[];
  fila: string[];
  leva: number;
  mao: Record<string, string[]>;
  /** Escolha secreta para a próxima corrida; null = ainda não escolheu. */
  escolhas: Record<string, string[] | null>;
  primeiro: string;
  n: number;
  /** Pontos no começo da corrida (para saber quanto cada um fez nela). */
  antes: Record<string, number>;
  R: Corrida | null;
  pontos: Record<string, number>;
  baralho: string[];
  baralhoR: string[];
  vencedores: string[];
  extras: Record<string, string[]>;
  /** Quem tem o Repetente: corre com ele como extra até o fim. */
  fixos: Record<string, string[]>;
  log: string[];
  dado: Dado | null;
  pergunta: Pergunta | null;
  replay: { foto: string; acao: Acao; respostas: string[]; semente: number } | null;
}

type Rnd = { Shuffle: <T>(a: T[]) => T[]; Number: () => number };

const porJogador = (n: number) => (n === 2 ? 2 : 1);
const cartasDa = (caixa: Caixa) => CORREDORES.filter((c) => caixa === 'ambas' || String(c.caixa) === caixa).map((c) => c.id);

export function pistaDe(caixa: Caixa, n: number): PistaId {
  const voltas: Record<Caixa, PistaId[]> = { '1': ['reta', 'selvagem', 'reta', 'selvagem'], '2': ['giro', 'redemoinho', 'giro', 'redemoinho'], ambas: ['reta', 'selvagem', 'giro', 'redemoinho'] };
  return voltas[caixa][n];
}

const girar = (ordem: string[], primeiro: string) => { const i = ordem.indexOf(primeiro); return [...ordem.slice(i), ...ordem.slice(0, i)]; };

/** Ordem de escolha de uma leva do draft. */
export function filaDoDraft(ordem: string[], primeiro: string, leva: number): string[] {
  if (ordem.length === 2) {
    const [a, b] = girar(ordem, primeiro);
    const x = leva === 0 ? [a, b] : [b, a];
    return [0, 1, 1, 0, 0, 1, 1, 0].map((i) => x[i]);
  }
  const s = girar(ordem, ordem[(ordem.indexOf(primeiro) + leva) % ordem.length]);
  return [...s, ...[...s].reverse()];
}

function abrirLeva(G: OlimpiadaState) {
  G.fila = filaDoDraft(G.ordem, G.primeiro, G.leva);
  G.oferta = G.baralho.splice(0, G.fila.length);
}

function abrirEscolha(G: OlimpiadaState) {
  G.fase = 'escolha';
  G.escolhas = Object.fromEntries(G.ordem.map((p) => [p, null]));
}

function prontoDraft(G: OlimpiadaState, random: Rnd) {
  // Primeira corrida: novo sorteio de quem começa.
  G.primeiro = random.Shuffle([...G.ordem])[0];
  abrirEscolha(G);
}

const mesaDe = (G: OlimpiadaState): Mesa => ({ R: G.R!, ordem: G.ordem, pontos: G.pontos, baralho: [], baralhoR: G.baralhoR, vencedores: G.vencedores, extras: G.extras, log: G.log, dado: G.dado });

function rodar(G: OlimpiadaState, acao: Acao, random: Rnd) {
  const replay = G.replay;
  const semente = replay?.semente ?? Math.floor(random.Number() * 2 ** 31);
  const foto = replay?.foto ?? JSON.stringify(mesaDe(G));
  const respostas = replay ? [...replay.respostas] : [];
  const m = JSON.parse(foto) as Mesa;
  const pergunta = executar(m, acao, respostas, semente);
  G.R = m.R;
  G.pontos = m.pontos;
  G.baralhoR = m.baralhoR;
  G.vencedores = m.vencedores;
  G.extras = m.extras;
  G.log = m.log;
  G.dado = m.dado;
  G.pergunta = pergunta;
  G.replay = pergunta ? { foto, acao, respostas, semente } : null;
  if (!pergunta && G.R.fim) fimDaCorrida(G, random);
}

function comecarCorrida(G: OlimpiadaState, random: Rnd) {
  const vagas: Vaga[] = [];
  for (const p of girar(G.ordem, G.primeiro)) {
    for (const c of G.escolhas[p]!) {
      vagas.push(novaVaga(p, c));
      G.mao[p].splice(G.mao[p].indexOf(c), 1);
    }
    const extras = [...new Set([...(G.fixos[p] ?? []), ...(G.extras[p] ?? [])])];
    for (const c of extras) if (!vagas.some((v) => v.carta === c)) vagas.push(novaVaga(p, c, true));
    G.extras[p] = [];
  }
  const emUso = new Set([...Object.values(G.mao).flat(), ...vagas.map((v) => v.carta)]);
  G.baralhoR = random.Shuffle(cartasDa(G.caixa).filter((c) => !emUso.has(c)));
  G.R = novaCorrida(G.n, pistaDe(G.caixa, G.n), vagas, 0);
  G.fase = 'corrida';
  G.antes = { ...G.pontos };
  G.dado = null;
  G.log.push(`— Corrida ${G.n + 1} de ${CORRIDAS} —`);
  rodar(G, 'largada', random);
}

function fimDaCorrida(G: OlimpiadaState, random: Rnd) {
  const R = G.R!;
  for (const v of R.vagas) if (v.poderes.includes('repetente') && !(G.fixos[v.dono] ??= []).includes('repetente')) G.fixos[v.dono].push('repetente');
  G.n += 1;
  if (G.n >= CORRIDAS) { G.fase = 'fim'; G.escolhas = {}; return; }
  if (G.ordem.length === 2) {
    // Com 2 jogadores começa quem fez menos pontos na corrida; empate é sorteado.
    const ganho = (p: string) => G.pontos[p] - (G.antes[p] ?? 0);
    const [a, b] = random.Shuffle([...G.ordem]);
    G.primeiro = ganho(a) <= ganho(b) ? a : b;
  } else {
    const fora = R.vagas.find((v) => v.carta === R.eliminados[0]);
    const atras = [...R.vagas].filter((v) => !v.lugar).sort((a, b) => a.pos - b.pos)[0];
    G.primeiro = (fora ?? atras ?? R.vagas[0]).dono;
  }
  abrirEscolha(G);
}

export function vencedoresDe(G: OlimpiadaState): string[] {
  const max = Math.max(...G.ordem.map((p) => G.pontos[p]));
  return G.ordem.filter((p) => G.pontos[p] === max);
}

/** Quem precisa agir agora. */
export function aguardando(G: OlimpiadaState): string[] {
  if (G.fase === 'draft') return [G.fila[0]];
  if (G.fase === 'escolha') return G.ordem.filter((p) => !G.escolhas[p]);
  if (G.fase !== 'corrida' || !G.R) return [];
  return [G.pergunta ? G.pergunta.de : G.R.vagas[G.R.vez].dono];
}

export const quantosEscolher = porJogador;

export const OlimpiadaGame: Game<OlimpiadaState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  disableUndo: true,
  turn: { activePlayers: { all: 'joga' }, stages: { joga: {} } },
  setup: ({ ctx, random }, opcoes?: { caixa?: unknown; draft?: unknown }) => {
    const caixa: Caixa = opcoes?.caixa === '2' || opcoes?.caixa === 'ambas' ? opcoes.caixa : '1';
    const ordem = [...ctx.playOrder];
    const G: OlimpiadaState = {
      caixa, fase: 'draft', ordem, oferta: [], fila: [], leva: 0,
      mao: Object.fromEntries(ordem.map((p) => [p, []])),
      escolhas: {}, antes: {}, primeiro: random.Shuffle([...ordem])[0], n: 0, R: null,
      pontos: Object.fromEntries(ordem.map((p) => [p, 0])),
      baralho: random.Shuffle(cartasDa(caixa)), baralhoR: [], vencedores: [], extras: {}, fixos: {},
      log: [], dado: null, pergunta: null, replay: null,
    };
    if (opcoes?.draft === 'sorteio') {
      for (const p of ordem) G.mao[p] = G.baralho.splice(0, ordem.length === 2 ? 8 : 4);
      prontoDraft(G, random);
    } else abrirLeva(G);
    return G;
  },
  moves: {
    draftar: {
      client: false,
      move: ({ G, playerID, random }, carta: string) => {
        if (G.fase !== 'draft' || playerID !== G.fila[0] || !G.oferta.includes(carta)) return INVALID_MOVE;
        G.oferta.splice(G.oferta.indexOf(carta), 1);
        G.mao[playerID].push(carta);
        G.fila.shift();
        if (G.fila.length) return;
        if (++G.leva < 2) abrirLeva(G);
        else prontoDraft(G, random);
      },
    },
    escolher: {
      client: false,
      move: ({ G, playerID, random }, cartas: unknown) => {
        if (G.fase !== 'escolha' || !playerID || G.escolhas[playerID] !== null) return INVALID_MOVE;
        const k = porJogador(G.ordem.length);
        if (!Array.isArray(cartas) || cartas.length !== k || new Set(cartas).size !== k || !cartas.every((c) => G.mao[playerID].includes(c))) return INVALID_MOVE;
        G.escolhas[playerID] = cartas as string[];
        if (G.ordem.every((p) => G.escolhas[p])) comecarCorrida(G, random);
      },
    },
    jogar: {
      client: false,
      move: ({ G, playerID, random }) => {
        if (G.fase !== 'corrida' || G.pergunta || !G.R || playerID !== G.R.vagas[G.R.vez].dono) return INVALID_MOVE;
        rodar(G, 'vez', random);
      },
    },
    responder: {
      client: false,
      move: ({ G, playerID, random }, v: string) => {
        if (G.fase !== 'corrida' || !G.pergunta || !G.replay || playerID !== G.pergunta.de || !G.pergunta.opcoes.some((o) => o.v === v)) return INVALID_MOVE;
        G.replay.respostas.push(v);
        rodar(G, G.replay.acao, random);
      },
    },
  },
  endIf: ({ G }) => {
    if (G.fase !== 'fim') return undefined;
    const v = vencedoresDe(G);
    return v.length === 1 ? { winner: v[0] } : { draw: true, vencedores: v };
  },
  playerView: ({ G, playerID }) => ({
    ...G,
    baralho: [],
    baralhoR: [],
    replay: null,
    escolhas: Object.fromEntries(Object.entries(G.escolhas).map(([p, c]) => [p, c && p !== playerID ? c.map(() => '') : c])),
    pergunta: G.pergunta && G.pergunta.de !== playerID ? { de: G.pergunta.de, texto: 'decidindo…', opcoes: [] } : G.pergunta,
  }),
};

export { porId };
