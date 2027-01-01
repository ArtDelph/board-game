import type { Game } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { meta } from './meta';

/** Cores dos ladrilhos: 0 a 4. */
export const CORES = ['Estrela', 'Sol', 'Flor', 'Folha', 'Onda'];
export const ESPECIAL = 5;
/** Casas de uma placa: 0 a 4 é cor fixa. */
export const CORINGA = 5;
export const VAGA_ESPECIAL = 6;
export const VAZIA = -1;
export const LADO = 6;
export const RODADAS = 5;
/** Total perdido com 0 a 4 ladrilhos quebrados. */
export const QUEBRA = [0, 1, 3, 6, 10];
export const PERDA_MARCA = 2;
/** Pontos do ladrilho especial, por fileira do domo (suposto, ver docs/azulduelo.md). */
export const VALOR_FILEIRA = [1, 2, 3, 4, 5, 6];

const TRIOS = [[0, 1, 2], [0, 1, 3], [0, 1, 4], [0, 2, 3], [0, 2, 4], [0, 3, 4], [1, 2, 3], [1, 2, 4], [1, 3, 4], [2, 3, 4]];
/** 18 placas 2x2 (ordem: cima-esq, cima-dir, baixo-esq, baixo-dir): 0-8 têm vaga especial, 9-17 coringa. */
export const PLACAS: number[][] = [
  ...TRIOS.slice(0, 9).map((t) => [...t, VAGA_ESPECIAL]),
  ...TRIOS.slice(1).map((t) => [t[2], t[0], t[1], CORINGA]),
];
/** 20 fichas de duas cores: cada par duas vezes. */
export const FICHAS: number[][] = [0, 1].flatMap(() => [0, 1, 2, 3, 4].flatMap((a) => [0, 1, 2, 3, 4].filter((b) => b > a).map((b) => [a, b])));

/** Gira a placa 90° no sentido horário, `n` vezes. */
export function girar(casas: number[], n: number): number[] {
  let c = casas;
  for (let i = 0; i < n; i++) c = [c[2], c[0], c[3], c[1]];
  return c;
}
/** Índice (0 a 35) da casa `k` da placa na posição `s` (0 a 8). */
export const casaDaPlaca = (s: number, k: number) => (Math.floor(s / 3) * 2 + (k >> 1)) * LADO + (s % 3) * 2 + (k & 1);
export const placaDaCasa = (i: number) => Math.floor(Math.floor(i / LADO) / 2) * 3 + Math.floor((i % LADO) / 2);
const casaNaPlaca = (i: number) => (Math.floor(i / LADO) % 2) * 2 + (i % 2);

export interface Fileira { cor: number | null; n: number }
export interface Jogador {
  linhas: Fileira[];
  /** 9 posições; cada uma guarda as 4 casas já giradas. */
  domo: (number[] | null)[];
  /** 36 casas: VAZIA, cor ou ESPECIAL. */
  postos: number[];
  quebrados: number[];
  pontos: number;
  /** Índices em FICHAS ainda não usadas. */
  fichas: number[];
  pegasNaRodada: number;
  marcadores: number;
}
export interface Fabrica {
  sol: number[];
  /** Pilhas do lado da lua; o topo é o último item. Fábricas pequenas têm uma pilha. */
  lua: number[][];
  ficha: number | null;
  aberta: boolean;
}
export interface AzulDueloState {
  saco: number[];
  torre: number[];
  pilha: number[];
  vitrine: number[];
  /** 4 pequenas (0-3) e a grande (4). */
  fabricas: Fabrica[];
  fichas: number[];
  /** Quem está com o ladrilho de 1º jogador; null = na fábrica grande. */
  marca: string | null;
  jog: Record<string, Jogador>;
  fase: 'inicio' | 'compra' | 'domo';
  /** Placas compradas às cegas, antes de escolher. */
  compradas: { p: string; ids: number[]; olhando: boolean } | null;
  /** Fileira que o jogador da vez está resolvendo no domo. */
  linha: number;
  /** Quantos já resolveram o domo nesta rodada. */
  resolvidos: number;
  rodada: number;
  turnos: number;
  aviso: string;
  fim: { vencedores: string[]; bonus: Record<string, number> } | null;
}

export const GRANDE = 4;

export function cabe(j: Jogador, linha: number, cor: number): boolean {
  if (linha === -1) return true;
  const f = j.linhas[linha];
  return !!f && f.n < linha + 1 && (f.cor === null || f.cor === cor);
}

/** Colunas livres da fileira `l` do domo que aceitam a cor. */
export function vagas(j: Jogador, l: number, cor: number): number[] {
  return [0, 1, 2, 3, 4, 5].filter((c) => {
    const i = l * LADO + c, placa = j.domo[placaDaCasa(i)];
    if (!placa || j.postos[i] !== VAZIA) return false;
    const t = placa[casaNaPlaca(i)];
    return t === cor || t === CORINGA;
  });
}

const placasNaFileira = (j: Jogador, l: number) => [0, 1, 2].filter((c) => j.domo[Math.floor(l / 2) * 3 + c]).length;

/** As fichas escolhidas cobrem exatamente `falta` ladrilhos? Cada um: 2 da cor ou 3 quaisquer. */
export function fichasCobrem(ids: number[], cor: number, falta: number): boolean {
  const daCor = ids.filter((i) => FICHAS[i].includes(cor)).length;
  for (let duplas = 0; duplas <= falta; duplas++)
    if (ids.length === duplas * 2 + (falta - duplas) * 3 && daCor >= duplas * 2) return true;
  return false;
}
export function fichasBastam(ids: number[], cor: number, falta: number): boolean {
  const daCor = ids.filter((i) => FICHAS[i].includes(cor)).length;
  const duplas = Math.min(Math.floor(daCor / 2), falta);
  return duplas + Math.floor((ids.length - duplas * 2) / 3) >= falta;
}

export function pontosDaPeca(postos: number[], i: number): number {
  const l = Math.floor(i / LADO), c = i % LADO;
  const seguidas = (dl: number, dc: number) => {
    let n = 0;
    for (let a = l + dl, b = c + dc; a >= 0 && a < LADO && b >= 0 && b < LADO && postos[a * LADO + b] !== VAZIA; a += dl, b += dc) n++;
    return n;
  };
  const h = 1 + seguidas(0, -1) + seguidas(0, 1), v = 1 + seguidas(-1, 0) + seguidas(1, 0);
  return h === 1 && v === 1 ? 1 : (h > 1 ? h : 0) + (v > 1 ? v : 0);
}

const SEIS = [0, 1, 2, 3, 4, 5];
/** Objetivos finais do 1º jogo: +3 por fileira, +7 por coluna, +10 por diagonal completa. */
export function bonusFinal(postos: number[]): number {
  const cheia = (casas: number[]) => casas.every((i) => postos[i] !== VAZIA);
  return SEIS.filter((l) => cheia(SEIS.map((c) => l * LADO + c))).length * 3
    + SEIS.filter((c) => cheia(SEIS.map((l) => l * LADO + c))).length * 7
    + [SEIS.map((i) => i * LADO + i), SEIS.map((i) => i * LADO + 5 - i)].filter(cheia).length * 10;
}

const temEspaco = (j: Jogador) => j.domo.some((p) => !p);

export function podePlaca(G: AzulDueloState, p: string): boolean {
  const j = G.jog[p];
  return G.rodada < RODADAS && j.marcadores > 0 && temEspaco(j) && (G.vitrine.length > 0 || (G.pilha.length > 0 && j.pontos > 0));
}

export function podeAgir(G: AzulDueloState, p: string): boolean {
  return podePlaca(G, p)
    || G.fabricas.some((f) => f.sol.length > 0 || f.lua.some((s) => s.length > 0))
    || (G.jog[p].pegasNaRodada < 2 && G.fabricas.some((f) => f.ficha !== null && f.aberta));
}

type Embaralhar = <T>(a: T[]) => T[];

function revelarFichas(G: AzulDueloState) {
  for (const f of G.fabricas) if (f.ficha !== null && !f.sol.length && !f.lua.some((s) => s.length)) f.aberta = true;
}

function puxar(G: AzulDueloState, n: number, embaralhar: Embaralhar): number[] {
  const out: number[] = [];
  while (out.length < n) {
    if (!G.saco.length) {
      if (!G.torre.length) break;
      G.saco = embaralhar(G.torre);
      G.torre = [];
    }
    out.push(G.saco.pop()!);
  }
  return out;
}

function abastecer(G: AzulDueloState, embaralhar: Embaralhar) {
  // A grande não pode sair toda de uma cor, se houver outra cor disponível.
  let grande = puxar(G, 5, embaralhar);
  while (grande.length === 5 && new Set(grande).size === 1 && [...G.saco, ...G.torre].some((c) => c !== grande[0])) {
    // Saco só com essa cor: traz a torre, senão o sorteio repete para sempre.
    if (!G.saco.some((c) => c !== grande[0])) G.saco.push(...G.torre.splice(0));
    G.saco = embaralhar([...G.saco, ...grande]);
    grande = puxar(G, 5, embaralhar);
  }
  G.fabricas = [0, 1, 2, 3].map(() => {
    const ficha = G.fichas.length ? G.fichas.pop()! : null;
    return { sol: puxar(G, 4, embaralhar).sort(), lua: [[]], ficha, aberta: false };
  });
  G.fabricas.push({ sol: grande.sort(), lua: [], ficha: null, aberta: false });
  revelarFichas(G);
}

const quebrar = (G: AzulDueloState, j: Jogador, cor: number, n: number) => {
  for (; n > 0; n--) (j.quebrados.length < 4 ? j.quebrados : G.torre).push(cor);
};

/** Põe um ladrilho da linha `l` na coluna `c`, pontua e completa a placa especial. */
function assentarPeca(G: AzulDueloState, j: Jogador, l: number, c: number) {
  const f = j.linhas[l], cor = f.cor!, i = l * LADO + c;
  j.postos[i] = cor;
  j.pontos += pontosDaPeca(j.postos, i);
  for (let n = f.n - 1; n > 0; n--) G.torre.push(cor);
  j.linhas[l] = { cor: null, n: 0 };
  const s = placaDaCasa(i), placa = j.domo[s]!;
  const k = placa.indexOf(VAGA_ESPECIAL);
  if (k < 0) return;
  const alvo = casaDaPlaca(s, k);
  if (j.postos[alvo] !== VAZIA || ![0, 1, 2, 3].every((x) => x === k || j.postos[casaDaPlaca(s, x)] !== VAZIA)) return;
  j.postos[alvo] = ESPECIAL;
  j.pontos += VALOR_FILEIRA[Math.floor(alvo / LADO)];
}

/**
 * Resolve as fileiras de `p` a partir de G.linha. Para (true) quando há escolha a fazer:
 * mais de uma vaga, ou a chance de completar a linha com fichas.
 */
function avancar(G: AzulDueloState, p: string): boolean {
  const j = G.jog[p];
  for (; G.linha < LADO; G.linha++) {
    const l = G.linha, f = j.linhas[l];
    if (f.cor === null) continue;
    const livres = vagas(j, l, f.cor);
    if (!livres.length) {
      if (placasNaFileira(j, l) === 3) {
        quebrar(G, j, f.cor, f.n);
        j.linhas[l] = { cor: null, n: 0 };
      }
      continue;
    }
    if (f.n === l + 1) {
      if (livres.length > 1) return true;
      assentarPeca(G, j, l, livres[0]);
    } else if (fichasBastam(j.fichas, f.cor, l + 1 - f.n)) return true;
  }
  return false;
}

const outro = (ordem: string[], p: string) => ordem.find((x) => x !== p)!;

interface Eventos { endTurn: (o?: { next: string }) => void }

function cobrar(G: AzulDueloState, p: string) {
  const j = G.jog[p];
  const perda = QUEBRA[j.quebrados.length] + (G.marca === p ? PERDA_MARCA : 0);
  j.pontos = Math.max(0, j.pontos - perda);
  G.torre.push(...j.quebrados);
  j.quebrados = [];
}

/** Resolve o domo dos dois; para quando alguém precisa escolher. */
function seguirDomo(G: AzulDueloState, ordem: string[], p: string, atual: string, events: Eventos, embaralhar: Embaralhar) {
  while (true) {
    if (avancar(G, p)) {
      if (p !== atual) events.endTurn({ next: p });
      return;
    }
    cobrar(G, p);
    G.resolvidos++;
    if (G.resolvidos >= ordem.length) break;
    p = outro(ordem, p);
    G.linha = 0;
  }
  if (G.rodada >= RODADAS) {
    const bonus: Record<string, number> = {};
    for (const q of ordem) {
      bonus[q] = bonusFinal(G.jog[q].postos);
      G.jog[q].pontos += bonus[q];
    }
    const max = Math.max(...ordem.map((q) => G.jog[q].pontos));
    const lideres = ordem.filter((q) => G.jog[q].pontos === max);
    // Empate: vence quem está com o ladrilho de 1º jogador.
    G.fim = { vencedores: lideres.length > 1 && G.marca !== null ? [G.marca] : lideres, bonus };
    return;
  }
  G.rodada++;
  G.fase = 'compra';
  const comeca = G.marca ?? atual;
  G.marca = null;
  for (const q of ordem) Object.assign(G.jog[q], { marcadores: G.rodada < RODADAS ? 2 : 0, pegasNaRodada: 0 });
  // As placas que sobraram continuam; completa até 3.
  while (G.vitrine.length < 3 && G.pilha.length) G.vitrine.push(G.pilha.shift()!);
  abastecer(G, embaralhar);
  if (comeca !== atual) events.endTurn({ next: comeca });
}

/** Passa a vez na fase de compra, ou abre o domo quando ninguém mais pode agir. */
function depoisDaAcao(G: AzulDueloState, ordem: string[], atual: string, events: Eventos, embaralhar: Embaralhar) {
  G.turnos++;
  revelarFichas(G);
  const prox = outro(ordem, atual);
  if (podeAgir(G, prox)) return events.endTurn({ next: prox });
  if (podeAgir(G, atual)) return;
  G.fase = 'domo';
  G.linha = 0;
  G.resolvidos = 0;
  seguirDomo(G, ordem, G.marca ?? ordem[0], atual, events, embaralhar);
}

const int = (x: unknown, min: number, max: number): x is number => Number.isInteger(x) && (x as number) >= min && (x as number) <= max;

function colocarPlaca(j: Jogador, id: number, pos: number, giro: number) {
  j.domo[pos] = girar(PLACAS[id], giro);
}

/** Entrega os ladrilhos pegos à linha escolhida (o que sobra quebra). */
function guardar(G: AzulDueloState, j: Jogador, linha: number, cor: number, qtd: number) {
  let sobra = qtd;
  if (linha >= 0) {
    const entra = Math.min(qtd, linha + 1 - j.linhas[linha].n);
    j.linhas[linha] = { cor, n: j.linhas[linha].n + entra };
    sobra -= entra;
  }
  quebrar(G, j, cor, sobra);
}

export const AzulDueloGame: Game<AzulDueloState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  disableUndo: true,
  setup: ({ ctx, random }) => {
    const pilha = random.Shuffle(PLACAS.map((_, i) => i));
    const G: AzulDueloState = {
      saco: random.Shuffle(Array.from({ length: 65 }, (_, i) => i % 5)),
      torre: [],
      vitrine: pilha.splice(0, 3),
      pilha,
      fabricas: [],
      fichas: random.Shuffle(FICHAS.map((_, i) => i)),
      marca: null,
      jog: Object.fromEntries(ctx.playOrder.map((p) => [p, {
        linhas: SEIS.map(() => ({ cor: null, n: 0 })), domo: Array(9).fill(null), postos: Array(36).fill(VAZIA),
        quebrados: [], pontos: 5, fichas: [], pegasNaRodada: 0, marcadores: 2,
      }])),
      fase: 'inicio',
      compradas: null,
      linha: 0,
      resolvidos: 0,
      rodada: 1,
      turnos: 0,
      aviso: '',
      fim: null,
    };
    abastecer(G, (a) => random.Shuffle(a));
    return G;
  },
  // Quem não começa escolhe a primeira placa.
  turn: { order: { first: () => 1, next: ({ ctx }) => (ctx.playOrderPos + 1) % ctx.numPlayers } },
  // client: false em tudo: saco, pilha e fichas viradas não existem no navegador.
  moves: {
    /** Pega uma placa visível: no começo (de graça) ou gastando um marcador. */
    pegarPlaca: {
      client: false,
      move: ({ G, ctx, random, events }, i: unknown, pos: unknown, giro: unknown) => {
        const p = ctx.currentPlayer, j = G.jog[p];
        if (G.fim || G.compradas || G.fase === 'domo' || !int(i, 0, G.vitrine.length - 1) || !int(pos, 0, 8) || !int(giro, 0, 3) || j.domo[pos]) return INVALID_MOVE;
        if (G.fase === 'compra' && !podePlaca(G, p)) return INVALID_MOVE;
        const [id] = G.vitrine.splice(i, 1);
        colocarPlaca(j, id, pos, giro);
        G.aviso = 'pegou uma placa';
        if (G.fase === 'inicio') {
          G.vitrine.push(G.pilha.shift()!);
          G.turnos++;
          if (ctx.playOrder.every((q) => G.jog[q].domo.some(Boolean))) {
            G.fase = 'compra';
            // Volta para o 1º jogador (posição 0); se já for a vez dele, segue.
            if (p !== ctx.playOrder[0]) events.endTurn({ next: ctx.playOrder[0] });
            return;
          }
          return void events.endTurn({ next: outro(ctx.playOrder, p) });
        }
        j.marcadores--;
        depoisDaAcao(G, ctx.playOrder, p, events, (a) => random.Shuffle(a));
      },
    },
    /** Paga 1 ponto e separa mais uma placa virada. */
    comprar: {
      client: false,
      move: ({ G, ctx }) => {
        const p = ctx.currentPlayer, j = G.jog[p];
        if (G.fim || G.fase !== 'compra' || G.compradas?.olhando || j.marcadores < 1 || G.rodada >= RODADAS || !temEspaco(j) || j.pontos < 1 || !G.pilha.length) return INVALID_MOVE;
        j.pontos--;
        G.compradas = { p, ids: [...(G.compradas?.ids ?? []), G.pilha.shift()!], olhando: false };
      },
    },
    olhar: {
      client: false,
      move: ({ G }) => {
        if (G.fim || !G.compradas || G.compradas.olhando) return INVALID_MOVE;
        G.compradas.olhando = true;
      },
    },
    /** Fica com uma das compradas; as outras voltam para o fundo da pilha. */
    ficarCom: {
      client: false,
      move: ({ G, ctx, random, events }, i: unknown, pos: unknown, giro: unknown) => {
        const p = ctx.currentPlayer, j = G.jog[p], c = G.compradas;
        if (G.fim || !c?.olhando || !int(i, 0, c.ids.length - 1) || !int(pos, 0, 8) || !int(giro, 0, 3) || j.domo[pos]) return INVALID_MOVE;
        colocarPlaca(j, c.ids[i], pos, giro);
        G.pilha.push(...c.ids.filter((_, k) => k !== i));
        G.compradas = null;
        j.marcadores--;
        G.aviso = 'comprou uma placa';
        depoisDaAcao(G, ctx.playOrder, p, events, (a) => random.Shuffle(a));
      },
    },
    /** Lado do sol. `ordem` (de baixo para cima) empilha o resto nas fábricas pequenas. */
    sol: {
      client: false,
      move: ({ G, ctx, random, events }, fab: unknown, cor: unknown, linha: unknown, ordem?: unknown) => {
        const p = ctx.currentPlayer, j = G.jog[p];
        if (G.fim || G.fase !== 'compra' || G.compradas || !int(fab, 0, GRANDE) || !int(cor, 0, 4) || !int(linha, -1, 5) || !cabe(j, linha, cor)) return INVALID_MOVE;
        const f = G.fabricas[fab];
        if (!f.sol.includes(cor)) return INVALID_MOVE;
        const resto = f.sol.filter((x) => x !== cor);
        let pilha = resto;
        if (ordem !== undefined && ordem !== null) {
          if (!Array.isArray(ordem) || ordem.length !== resto.length || [...ordem].sort().join() !== [...resto].sort().join()) return INVALID_MOVE;
          pilha = ordem as number[];
        }
        const qtd = f.sol.length - resto.length;
        f.sol = [];
        f.lua = fab === GRANDE ? resto.map((x) => [x]) : [[...pilha]];
        guardar(G, j, linha, cor, qtd);
        G.aviso = `pegou ${qtd} ${CORES[cor]}`;
        depoisDaAcao(G, ctx.playOrder, p, events, (a) => random.Shuffle(a));
      },
    },
    /** Lado da lua: o topo de cada pilha que mostra a cor, em todas as fábricas. */
    lua: {
      client: false,
      move: ({ G, ctx, random, events }, cor: unknown, linha: unknown) => {
        const p = ctx.currentPlayer, j = G.jog[p];
        if (G.fim || G.fase !== 'compra' || G.compradas || !int(cor, 0, 4) || !int(linha, -1, 5) || !cabe(j, linha, cor)) return INVALID_MOVE;
        let qtd = 0, daGrande = false;
        G.fabricas.forEach((f, i) => f.lua.forEach((s) => {
          if (s[s.length - 1] !== cor) return;
          s.pop();
          qtd++;
          if (i === GRANDE) daGrande = true;
        }));
        if (!qtd) return INVALID_MOVE;
        G.fabricas[GRANDE].lua = G.fabricas[GRANDE].lua.filter((s) => s.length);
        if (daGrande && G.marca === null) G.marca = p;
        guardar(G, j, linha, cor, qtd);
        G.aviso = `pegou ${qtd} ${CORES[cor]} da lua`;
        depoisDaAcao(G, ctx.playOrder, p, events, (a) => random.Shuffle(a));
      },
    },
    ficha: {
      client: false,
      move: ({ G, ctx, random, events }, fab: unknown) => {
        const p = ctx.currentPlayer, j = G.jog[p];
        if (G.fim || G.fase !== 'compra' || G.compradas || !int(fab, 0, 3) || j.pegasNaRodada >= 2) return INVALID_MOVE;
        const f = G.fabricas[fab];
        if (f.ficha === null || !f.aberta) return INVALID_MOVE;
        j.fichas.push(f.ficha);
        j.pegasNaRodada++;
        f.ficha = null;
        G.aviso = 'pegou uma ficha';
        depoisDaAcao(G, ctx.playOrder, p, events, (a) => random.Shuffle(a));
      },
    },
    /** No domo: coluna escolhida (-1 deixa a linha incompleta) e fichas que completam a linha. */
    assentar: {
      client: false,
      move: ({ G, ctx, random, events }, col: unknown, usadas: unknown) => {
        const p = ctx.currentPlayer, j = G.jog[p];
        if (G.fim || G.fase !== 'domo' || !int(col, -1, 5) || !Array.isArray(usadas)) return INVALID_MOVE;
        const l = G.linha, f = j.linhas[l];
        if (!f || f.cor === null) return INVALID_MOVE;
        const falta = l + 1 - f.n;
        const ids = usadas as number[];
        if (new Set(ids).size !== ids.length || !ids.every((i) => j.fichas.includes(i))) return INVALID_MOVE;
        if (col === -1) {
          if (falta === 0 || ids.length) return INVALID_MOVE;
        } else {
          if (!vagas(j, l, f.cor).includes(col) || (falta === 0 ? ids.length > 0 : !fichasCobrem(ids, f.cor, falta))) return INVALID_MOVE;
          j.fichas = j.fichas.filter((i) => !ids.includes(i));
          assentarPeca(G, j, l, col);
        }
        G.linha++;
        G.turnos++;
        G.aviso = col === -1 ? 'guardou a linha' : 'assentou um ladrilho';
        seguirDomo(G, ctx.playOrder, p, p, events, (a) => random.Shuffle(a));
      },
    },
  },
  endIf: ({ G }) => (G.fim ? { winner: G.fim.vencedores[0], vencedores: G.fim.vencedores } : undefined),
  playerView: ({ G, playerID }) => {
    const c = G.compradas;
    return {
      ...G,
      saco: G.saco.map(() => -1),
      // O verso da placa mostra o tipo: -1 especial, -2 coringa.
      pilha: G.pilha.map((id) => (id < 9 ? -1 : -2)),
      fichas: G.fichas.map(() => -1),
      fabricas: G.fabricas.map((f) => ({ ...f, ficha: f.ficha !== null && !f.aberta ? -1 : f.ficha })),
      compradas: c && { ...c, ids: c.olhando && c.p === playerID ? c.ids : c.ids.map((id) => (id < 9 ? -1 : -2)) },
    };
  },
};
