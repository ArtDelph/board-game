import type { Game } from 'boardgame.io';
import { INVALID_MOVE, Stage } from 'boardgame.io/core';
import { meta } from './meta';
import { cenario, type Modulo } from './cenarios';

/** Assentos: '0' piloto, '1' copiloto. */
export const PILOTO = '0', COPILOTO = '1';
export const RODADAS_COM_ROLAGEM = [1, 5];
export const LIMITE_EIXO = 3;
export const RODADAS = 7;
export const MAX_CAFE = 3;
export const QUEROSENE = 20;
/** Anel de vento no sentido horário, a partir do +3 (vento de cauda). Vento de frente começa no -3. */
export const ANEL = [3, 3, 2, 2, 1, 0, -1, -2, -2, -3, -3, -3, -2, -2, -1, 0, 1, 2, 2, 3];
export const SEGUNDOS = 60;

export type Grupo = 'eixo' | 'motor' | 'radio' | 'trem' | 'flape' | 'freio' | 'conc' | 'kero' | 'est';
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

export interface Dado { v: number; usado: boolean; ficha?: boolean }
export interface Fim { venceu: boolean; motivo: string }
export interface SkyState {
  cenario: string;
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
  /** Posição no anel de vento. */
  vento: number;
  querosene: number;
  /** Fichas do estagiário, na ordem do tabuleiro (piloto pega da esquerda, copiloto da direita). */
  estagio: number[];
  /** Quem tirou uma ficha e ainda precisa colocá-la. */
  ficha: string | null;
  /** Fim da rodada em tempo real (ms); 0 = sem relógio. */
  prazo: number;
  /** Velocidade dos motores nesta rodada, já com o vento. */
  velocidade: number | null;
  log: string[];
  fim: Fim | null;
}

export const tem = (G: SkyState, m: Modulo) => cenario(G.cenario).modulos.includes(m);
export const aeroporto = (G: SkyState) => cenario(G.cenario).casas.length - 1;
export const temVento = (G: SkyState) => tem(G, 'vento') || tem(G, 'ventoContra');
export const temQuerosene = (G: SkyState) => tem(G, 'querosene') || tem(G, 'vazamento');
export const modVento = (G: SkyState) => (temVento(G) ? ANEL[G.vento] : 0);
/** Espaços que existem no painel deste cenário. */
export function espacos(G: SkyState): Espaco[] {
  const gelo = tem(G, 'gelo');
  return [
    ...ESPACOS.filter((x) => !(gelo && x.grupo === 'freio') && !(tem(G, 'semMotor') && x.grupo === 'motor')),
    ...(gelo ? [0, 1, 2, 3].flatMap((i) => [e(`geloA${i}`, 'freio', '0', i, [i + 2]), e(`geloB${i}`, 'freio', null, i, [i + 2])]) : []),
    ...(tem(G, 'querosene') ? [e('kero', 'kero', null)] : []),
    ...(tem(G, 'estagiario') ? [e('estP', 'est', '0'), e('estC', 'est', '1')] : []),
  ];
}

export const marcaAzul = (G: SkyState) => 4 + G.trem.filter(Boolean).length;
export const marcaLaranja = (G: SkyState) => 8 + G.flapes;
/** Maior velocidade que os freios ligados seguram no pouso. */
export const freioMax = (G: SkyState) => (tem(G, 'gelo') ? (G.freios ? G.freios + 1 : 0) : G.freios * 2);
export const altitude = (rodada: number) => (RODADAS - rodada) * 1000;
/** A ficha que o estagiário entrega a `p`. */
export const proximaFicha = (G: SkyState, p: string) => G.estagio[p === PILOTO ? 0 : G.estagio.length - 1];

/** O dado de valor `v` do jogador `p` pode ir nesse espaço? (sem café) */
export function cabeNo(G: SkyState, p: string, esp: Espaco, v: number): boolean {
  if (G.postos[esp.id] || (esp.dono && esp.dono !== p)) return false;
  if (esp.valores && !esp.valores.includes(v)) return false;
  if (G.ficha === p && (esp.grupo === 'conc' || esp.grupo === 'est')) return false;
  if (esp.grupo === 'flape' && esp.indice > G.flapes) return false;
  if (esp.grupo === 'freio' && (tem(G, 'gelo') ? esp.indice !== G.freios : esp.indice > G.freios)) return false;
  if (esp.grupo === 'est') {
    const f = proximaFicha(G, p);
    return f !== undefined && f !== v && espacos(G).some((x) => x.grupo !== 'est' && x.grupo !== 'conc' && cabeNo(G, p, x, f));
  }
  return true;
}
export const semJogada = (G: SkyState, p: string) => G.dados[p].every((d) => d.usado || !espacos(G).some((x) => cabeNo(G, p, x, d.v)));

const outro = (p: string) => (p === PILOTO ? COPILOTO : PILOTO);
const restam = (G: SkyState, p: string) => G.dados[p].some((d) => !d.usado);
const d6 = (random: { D6: () => number }): Dado => ({ v: random.D6(), usado: false });
const perder = (G: SkyState, motivo: string) => { G.fim = { venceu: false, motivo }; };
const anotar = (G: SkyState, texto: string) => { G.log.push(texto); if (G.log.length > 30) G.log.shift(); };

type Sorte = { D6: () => number };

function avancar(G: SkyState, casas: number) {
  for (let i = 0; i < casas; i++) {
    if (G.trafego[G.pos] > 0) return perder(G, 'Colisão com o tráfego.');
    if (G.pos === aeroporto(G)) return perder(G, 'O avião passou do aeroporto.');
    const curva = cenario(G.cenario).casas[G.pos].eixo;
    if (curva && (G.eixo < curva[0] || G.eixo > curva[1])) return perder(G, 'Curva errada: o eixo estava fora do permitido.');
    G.pos++;
  }
}

/** Os dois motores estão postos: avança a trilha ou, no pouso, confere os freios. */
function motores(G: SkyState) {
  const v = G.postos.motorP.v + G.postos.motorC.v + modVento(G);
  G.velocidade = v;
  if (G.rodada === RODADAS) {
    anotar(G, `Pouso: velocidade ${v}, freios seguram ${freioMax(G)}.`);
    return;
  }
  const casas = v <= marcaAzul(G) ? 0 : v <= marcaLaranja(G) ? 1 : 2;
  anotar(G, `Motores ${v}: avança ${casas}.`);
  avancar(G, casas);
}

/** O X fica depois do zero: chegar a 0 ainda vale, passar dele derrota. */
function gastar(G: SkyState, quanto: number) {
  const resto = G.querosene - quanto;
  G.querosene = Math.max(0, resto);
  anotar(G, `Querosene: -${quanto}, restam ${G.querosene}.`);
  if (resto < 0) perder(G, 'Acabou o querosene.');
}

function efeito(G: SkyState, p: string, esp: Espaco, v: number) {
  switch (esp.grupo) {
    case 'eixo': {
      if (!G.postos.eixoP || !G.postos.eixoC) return;
      G.eixo += G.postos.eixoC.v - G.postos.eixoP.v;
      if (Math.abs(G.eixo) >= LIMITE_EIXO) return perder(G, 'O avião entrou em parafuso.');
      if (temVento(G)) G.vento = (G.vento + G.eixo + ANEL.length) % ANEL.length;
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
    case 'freio': {
      // Freio de gelo só avança com o par (mesmo valor em cima e embaixo, na mesma rodada).
      if (tem(G, 'gelo') && !(G.postos[`geloA${esp.indice}`] && G.postos[`geloB${esp.indice}`])) return;
      if (esp.indice === G.freios) { G.freios++; anotar(G, 'Freio armado.'); }
      return;
    }
    case 'conc': if (G.cafe < MAX_CAFE) { G.cafe++; anotar(G, 'Mais um café.'); } return;
    case 'kero': return gastar(G, v);
    case 'est': {
      const f = p === PILOTO ? G.estagio.shift()! : G.estagio.pop()!;
      G.dados[p].push({ v: f, usado: false, ficha: true });
      G.ficha = p;
      anotar(G, `Estagiário entregou um ${f}.`);
      return;
    }
  }
}

/** Dados de tráfego da casa atual, no começo da rodada. */
function iniciarRodada(G: SkyState, random: Sorte) {
  const n = cenario(G.cenario).casas[G.pos].trafego;
  for (let i = 0; i < n; i++) {
    const v = random.D6(), alvo = Math.min(G.pos + v - 1, aeroporto(G));
    G.trafego[alvo]++;
    anotar(G, `Dado de tráfego ${v}: chegou um avião.`);
  }
}

function fimDaRodada(G: SkyState, random: Sorte) {
  const semMotor = tem(G, 'semMotor');
  const obrigatorios = semMotor ? ['eixoP', 'eixoC'] : ['eixoP', 'eixoC', 'motorP', 'motorC'];
  if (!obrigatorios.every((id) => G.postos[id])) return perder(G, 'Faltou um dado no eixo ou nos motores.');
  if (tem(G, 'vazamento')) gastar(G, semMotor ? 1 : Math.abs(G.postos.motorP.v - G.postos.motorC.v) + 1);
  else if (tem(G, 'querosene') && !G.postos.kero) gastar(G, 6);
  if (G.fim) return;
  if (G.rodada === RODADAS) {
    const falhas = [
      G.trafego.some((n) => n > 0) && 'ainda havia tráfego',
      !G.trem.every(Boolean) && 'o trem de pouso não baixou',
      G.flapes < 4 && 'faltaram flapes',
      G.eixo !== 0 && 'o avião tocou a pista inclinado',
      tem(G, 'gelo') && G.freios < 4 && 'faltaram freios de gelo',
      !semMotor && G.velocidade! > freioMax(G) && 'a velocidade passou dos freios',
      G.estagio.length > 0 && 'o estagiário não terminou o treino',
    ].filter(Boolean);
    G.fim = falhas.length ? { venceu: false, motivo: `Pouso falhou: ${falhas.join(', ')}.` } : { venceu: true, motivo: 'Pouso perfeito!' };
    return;
  }
  if (semMotor) avancar(G, 1);
  if (G.fim) return;
  G.rodada++;
  if (G.rodada === RODADAS && G.pos < aeroporto(G)) return perder(G, 'A altitude acabou antes do aeroporto.');
  if (RODADAS_COM_ROLAGEM.includes(G.rodada)) G.rolagens++;
  G.fase = 'conversa';
  G.prontos = [];
  G.prazo = 0;
  iniciarRodada(G, random);
}

function passar(G: SkyState, quem: string, random: Sorte) {
  if (G.fim) return;
  // Sem motores, cada um joga só 3 dos 4 dados.
  if (tem(G, 'semMotor') && G.dados[quem].filter((d) => d.usado).length >= 3) for (const d of G.dados[quem]) d.usado = true;
  if (!restam(G, PILOTO) && !restam(G, COPILOTO)) return fimDaRodada(G, random);
  G.vez = restam(G, outro(quem)) ? outro(quem) : quem;
}

const podePor = (G: SkyState, p: string) => !G.fim && G.fase === 'dados' && !G.rolando.length && G.vez === p;

export const SkyTeamGame: Game<SkyState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  disableUndo: true,
  setup: ({ random }, dadosDaSala?: { cenario?: string }) => {
    const c = cenario(dadosDaSala?.cenario);
    const G: SkyState = {
      cenario: c.id, fase: 'conversa', rodada: c.rodadaInicial, vez: PILOTO, prontos: [],
      dados: { '0': [], '1': [] }, postos: {},
      eixo: 0, pos: 0, trafego: c.casas.map((x) => x.avioes), trem: [false, false, false], flapes: 0, freios: 0,
      cafe: 0, rolagens: RODADAS_COM_ROLAGEM.includes(c.rodadaInicial) ? 1 : 0, rolando: [],
      vento: c.modulos.includes('ventoContra') ? ANEL.length / 2 : 0, querosene: QUEROSENE,
      estagio: c.modulos.includes('estagiario') ? random.Shuffle([1, 2, 3, 4, 5, 6]) : [],
      ficha: null, prazo: 0, velocidade: null, log: [], fim: null,
    };
    iniciarRodada(G, random);
    return G;
  },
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
        G.velocidade = null;
        G.prazo = tem(G, 'tempo') ? Date.now() + SEGUNDOS * 1000 : 0;
        G.vez = G.rodada % 2 ? PILOTO : COPILOTO;
        for (const p of [PILOTO, COPILOTO]) G.dados[p] = [0, 1, 2, 3].map(() => d6(random));
        anotar(G, `Rodada ${G.rodada}: dados na mesa.`);
      },
    },
    /** `cafe` = quanto somar (ou tirar) do dado, pagando 1 café por ponto. */
    colocar: {
      client: false,
      move: ({ G, playerID, random }, i: unknown, id: unknown, cafe: unknown = 0) => {
        const d = G.dados[playerID]?.[i as number], esp = espacos(G).find((x) => x.id === id);
        if (!podePor(G, playerID) || !esp || !d || d.usado || !Number.isInteger(cafe)) return INVALID_MOVE;
        if (G.prazo && Date.now() > G.prazo + 1000) return INVALID_MOVE;
        // Com a ficha do estagiário na mão, ela vem primeiro e não aceita café.
        if (G.ficha === playerID && (!d.ficha || cafe !== 0)) return INVALID_MOVE;
        const gasto = Math.abs(cafe as number), v = d.v + (cafe as number);
        if (gasto > G.cafe || v < 1 || v > 6 || !cabeNo(G, playerID, esp, v)) return INVALID_MOVE;
        G.cafe -= gasto;
        d.usado = true;
        G.postos[esp.id] = { p: playerID, v };
        if (d.ficha) G.ficha = null;
        efeito(G, playerID, esp, v);
        if (G.ficha !== playerID) passar(G, playerID, random);
      },
    },
    /** Relógio zerado: a rodada acaba com o que estiver na mesa. */
    tempo: {
      client: false,
      move: ({ G, random }) => {
        if (G.fim || G.fase !== 'dados' || !G.prazo || Date.now() < G.prazo) return INVALID_MOVE;
        G.ficha = null;
        G.rolando = [];
        for (const p of [PILOTO, COPILOTO]) for (const d of G.dados[p]) d.usado = true;
        fimDaRodada(G, random);
      },
    },
    /** Só quando nenhum dado cabe em lugar nenhum. */
    descartar: {
      client: false,
      move: ({ G, playerID, random }, i: unknown) => {
        const d = G.dados[playerID]?.[i as number];
        if (!podePor(G, playerID) || !d || d.usado || !semJogada(G, playerID)) return INVALID_MOVE;
        d.usado = true;
        passar(G, playerID, random);
      },
    },
    pedirRolagem: {
      client: false,
      move: ({ G, playerID }) => {
        if (G.fim || G.fase !== 'dados' || G.rolando.length || G.ficha || G.rolagens < 1) return INVALID_MOVE;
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
        if (new Set(indices).size !== indices.length || indices.some((i) => !meus[i] || meus[i].usado || meus[i].ficha)) return INVALID_MOVE;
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
