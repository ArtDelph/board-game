import type { Game } from 'boardgame.io';
import { INVALID_MOVE, Stage } from 'boardgame.io/core';
import { meta } from './meta';

/** Assentos: '0' piloto, '1' copiloto. */
export const PILOTO = '0', COPILOTO = '1';
/** A conferir na caixa (ver docs/skyteam.md). */
export const TRAFEGO = [0, 0, 1, 2, 1, 3, 2];
export const RODADAS_COM_ROLAGEM = [1, 5];
export const LIMITE_EIXO = 3;
export const RODADAS = 7;
export const AEROPORTO = TRAFEGO.length - 1;
export const MAX_CAFE = 3;

export type Grupo = 'eixo' | 'motor' | 'radio' | 'trem' | 'flape' | 'freio' | 'conc';
export interface Espaco { id: string; grupo: Grupo; dono: '0' | '1' | null; valores?: number[]; indice: number }

const e = (id: string, grupo: Grupo, dono: '0' | '1' | null, indice = 0, valores?: number[]): Espaco => ({ id, grupo, dono, indice, valores });
export const ESPACOS: Espaco[] = [
  e('eixoP', 'eixo', '0'), e('eixoC', 'eixo', '1'),
  e('motorP', 'motor', '0'), e('motorC', 'motor', '1'),
  e('radioP', 'radio', '0'), e('radioC1', 'radio', '1'), e('radioC2', 'radio', '1', 1),
  ...[[1, 2], [3, 4], [5, 6]].map((v, i) => e(`trem${i}`, 'trem', '0', i, v)),
  ...[[1, 2], [2, 3], [4, 5], [5, 6]].map((v, i) => e(`flape${i}`, 'flape', '1', i, v)),
  ...[[2], [4], [6]].map((v, i) => e(`freio${i}`, 'freio', '0', i, v)),
  ...[0, 1, 2].map((i) => e(`conc${i}`, 'conc', null, i)),
];
const espaco = (id: unknown) => ESPACOS.find((x) => x.id === id);

export interface Dado { v: number; usado: boolean }
export interface Fim { venceu: boolean; motivo: string }
export interface SkyState {
  fase: 'conversa' | 'dados';
  rodada: number;
  vez: string;
  prontos: string[];
  /** v = 0 na visão filtrada (dado do parceiro ainda atrás do biombo). */
  dados: Record<string, Dado[]>;
  postos: Record<string, { p: string; v: number }>;
  eixo: number;
  pos: number;
  trafego: number[];
  trem: boolean[];
  flapes: number;
  freios: number;
  cafe: number;
  rolagens: number;
  /** Quem ainda precisa escolher o que rerolar. */
  rolando: string[];
  log: string[];
  fim: Fim | null;
}

export const marcaAzul = (G: SkyState) => 4 + G.trem.filter(Boolean).length;
export const marcaLaranja = (G: SkyState) => 8 + G.flapes;
/** Maior velocidade que os freios ligados seguram no pouso. */
export const freioMax = (G: SkyState) => G.freios * 2;
export const altitude = (rodada: number) => (RODADAS - rodada) * 1000;

/** O dado de valor `v` do jogador `p` pode ir nesse espaço? (sem café) */
export function cabeNo(G: SkyState, p: string, esp: Espaco, v: number): boolean {
  if (G.postos[esp.id] || (esp.dono && esp.dono !== p)) return false;
  if (esp.valores && !esp.valores.includes(v)) return false;
  if (esp.grupo === 'flape' && esp.indice > G.flapes) return false;
  if (esp.grupo === 'freio' && esp.indice > G.freios) return false;
  return true;
}
export const semJogada = (G: SkyState, p: string) => G.dados[p].every((d) => d.usado || !ESPACOS.some((x) => cabeNo(G, p, x, d.v)));

const outro = (p: string) => (p === PILOTO ? COPILOTO : PILOTO);
const restam = (G: SkyState, p: string) => G.dados[p].some((d) => !d.usado);
const d6 = (random: { D6: () => number }): Dado => ({ v: random.D6(), usado: false });
const perder = (G: SkyState, motivo: string) => { G.fim = { venceu: false, motivo }; };
const anotar = (G: SkyState, texto: string) => { G.log.push(texto); if (G.log.length > 30) G.log.shift(); };

/** Os dois motores estão postos: avança a trilha ou, no pouso, confere os freios. */
function motores(G: SkyState) {
  const v = G.postos.motorP.v + G.postos.motorC.v;
  if (G.rodada === RODADAS) {
    anotar(G, `Pouso: velocidade ${v}, freios seguram ${freioMax(G)}.`);
    return;
  }
  const casas = v <= marcaAzul(G) ? 0 : v <= marcaLaranja(G) ? 1 : 2;
  anotar(G, `Motores ${v}: avança ${casas}.`);
  for (let i = 0; i < casas; i++) {
    if (G.trafego[G.pos] > 0) return perder(G, 'Colisão com o tráfego.');
    if (G.pos === AEROPORTO) return perder(G, 'O avião passou do aeroporto.');
    G.pos++;
  }
}

function efeito(G: SkyState, esp: Espaco, v: number) {
  switch (esp.grupo) {
    case 'eixo': {
      if (!G.postos.eixoP || !G.postos.eixoC) return;
      G.eixo += G.postos.eixoC.v - G.postos.eixoP.v;
      if (Math.abs(G.eixo) >= LIMITE_EIXO) perder(G, 'O avião entrou em parafuso.');
      return;
    }
    case 'motor': if (G.postos.motorP && G.postos.motorC) motores(G); return;
    case 'radio': {
      const alvo = G.pos + v - 1;
      if (G.trafego[alvo] > 0) { G.trafego[alvo]--; anotar(G, `Rádio: um avião saiu da casa ${v}.`); }
      return;
    }
    case 'trem': if (!G.trem[esp.indice]) { G.trem[esp.indice] = true; anotar(G, 'Trem de pouso baixado.'); } return;
    case 'flape': if (esp.indice === G.flapes) { G.flapes++; anotar(G, 'Flape estendido.'); } return;
    case 'freio': if (esp.indice === G.freios) { G.freios++; anotar(G, 'Freio armado.'); } return;
    case 'conc': if (G.cafe < MAX_CAFE) { G.cafe++; anotar(G, 'Mais um café.'); } return;
  }
}

function fimDaRodada(G: SkyState) {
  if (!['eixoP', 'eixoC', 'motorP', 'motorC'].every((id) => G.postos[id])) return perder(G, 'Faltou um dado no eixo ou nos motores.');
  if (G.rodada === RODADAS) {
    const velocidade = G.postos.motorP.v + G.postos.motorC.v;
    const falhas = [
      G.trafego.some((n) => n > 0) && 'ainda havia tráfego',
      !G.trem.every(Boolean) && 'o trem de pouso não baixou',
      G.flapes < 4 && 'faltaram flapes',
      G.eixo !== 0 && 'o avião tocou a pista inclinado',
      velocidade > freioMax(G) && 'a velocidade passou dos freios',
    ].filter(Boolean);
    G.fim = falhas.length ? { venceu: false, motivo: `Pouso falhou: ${falhas.join(', ')}.` } : { venceu: true, motivo: 'Pouso perfeito!' };
    return;
  }
  G.rodada++;
  if (G.rodada === RODADAS && G.pos < AEROPORTO) return perder(G, 'A altitude acabou antes do aeroporto.');
  if (RODADAS_COM_ROLAGEM.includes(G.rodada)) G.rolagens++;
  G.fase = 'conversa';
  G.prontos = [];
}

function passar(G: SkyState, quem: string) {
  if (G.fim) return;
  if (!restam(G, PILOTO) && !restam(G, COPILOTO)) return fimDaRodada(G);
  G.vez = restam(G, outro(quem)) ? outro(quem) : quem;
}

const podePor = (G: SkyState, p: string) => !G.fim && G.fase === 'dados' && !G.rolando.length && G.vez === p;

export const SkyTeamGame: Game<SkyState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  disableUndo: true,
  setup: () => ({
    fase: 'conversa', rodada: 1, vez: PILOTO, prontos: [],
    dados: { '0': [], '1': [] }, postos: {},
    eixo: 0, pos: 0, trafego: [...TRAFEGO], trem: [false, false, false], flapes: 0, freios: 0,
    cafe: 0, rolagens: RODADAS_COM_ROLAGEM.includes(1) ? 1 : 0, rolando: [], log: [], fim: null,
  }),
  // Os dois ficam ativos o tempo todo (rolagem é simultânea); a ordem é G.vez.
  turn: { activePlayers: { all: Stage.NULL } },
  moves: {
    // client: false em tudo: o navegador não conhece os dados do parceiro.
    pronto: {
      client: false,
      move: ({ G, playerID, random }) => {
        if (G.fim || G.fase !== 'conversa' || G.prontos.includes(playerID)) return INVALID_MOVE;
        G.prontos.push(playerID);
        if (G.prontos.length < 2) return;
        G.fase = 'dados';
        G.postos = {};
        G.vez = G.rodada % 2 ? PILOTO : COPILOTO;
        for (const p of [PILOTO, COPILOTO]) G.dados[p] = [0, 1, 2, 3].map(() => d6(random));
        anotar(G, `Rodada ${G.rodada}: dados na mesa.`);
      },
    },
    /** `cafe` = quanto somar (ou tirar) do dado, pagando 1 café por ponto. */
    colocar: {
      client: false,
      move: ({ G, playerID }, i: unknown, id: unknown, cafe: unknown = 0) => {
        const esp = espaco(id), d = G.dados[playerID]?.[i as number];
        if (!podePor(G, playerID) || !esp || !d || d.usado || !Number.isInteger(cafe)) return INVALID_MOVE;
        const gasto = Math.abs(cafe as number), v = d.v + (cafe as number);
        if (gasto > G.cafe || v < 1 || v > 6 || !cabeNo(G, playerID, esp, v)) return INVALID_MOVE;
        G.cafe -= gasto;
        d.usado = true;
        G.postos[esp.id] = { p: playerID, v };
        efeito(G, esp, v);
        passar(G, playerID);
      },
    },
    /** Só quando nenhum dado cabe em lugar nenhum. */
    descartar: {
      client: false,
      move: ({ G, playerID }, i: unknown) => {
        const d = G.dados[playerID]?.[i as number];
        if (!podePor(G, playerID) || !d || d.usado || !semJogada(G, playerID)) return INVALID_MOVE;
        d.usado = true;
        passar(G, playerID);
      },
    },
    pedirRolagem: {
      client: false,
      move: ({ G, playerID }) => {
        if (G.fim || G.fase !== 'dados' || G.rolando.length || G.rolagens < 1) return INVALID_MOVE;
        G.rolagens--;
        G.rolando = [PILOTO, COPILOTO].filter((p) => restam(G, p));
        anotar(G, `${playerID === PILOTO ? 'Piloto' : 'Copiloto'} pediu nova rolagem.`);
      },
    },
    rerolar: {
      client: false,
      move: ({ G, playerID, random }, indices: unknown) => {
        if (G.fim || !G.rolando.includes(playerID) || !Array.isArray(indices)) return INVALID_MOVE;
        const meus = G.dados[playerID];
        if (new Set(indices).size !== indices.length || indices.some((i) => !meus[i] || meus[i].usado)) return INVALID_MOVE;
        for (const i of indices as number[]) meus[i] = d6(random);
        G.rolando = G.rolando.filter((p) => p !== playerID);
      },
    },
  },
  playerView: ({ G, playerID }) => ({
    ...G,
    dados: Object.fromEntries(Object.entries(G.dados).map(([p, ds]) => [p, p === playerID ? ds : ds.map((d) => ({ ...d, v: 0 }))])),
  }),
  endIf: ({ G }) => (G.fim ? { vencedores: G.fim.venceu ? [PILOTO, COPILOTO] : [] } : undefined),
};
