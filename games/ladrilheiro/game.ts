import type { Game } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { meta } from './meta';

export const CORES = ['Estrela', 'Sol', 'Flor', 'Folha', 'Onda'];
export const FABRICAS: Record<number, number> = { 2: 5, 3: 7, 4: 9 };
/** Pontos perdidos em cada uma das 7 casas do chão. */
export const CHAO = [1, 1, 2, 2, 2, 3, 3];
/** Ladrilho do 1º jogador, quando está no chão. */
export const MARCA = -1;
export const TETO_RODADAS = 60;

export interface Fileira { cor: number | null; n: number }
export interface Jogador {
  /** Linhas de preparo: a linha i cabe i + 1 ladrilhos de uma só cor. */
  linhas: Fileira[];
  /** Mosaico 5x5, por fileira. */
  mosaico: boolean[];
  chao: number[];
  pontos: number;
}
export interface LadrilheiroState {
  saco: number[];
  descarte: number[];
  fabricas: number[][];
  centro: number[];
  marcaNoCentro: boolean;
  jog: Record<string, Jogador>;
  /** Quem começa a próxima rodada. */
  proximo: string;
  rodada: number;
  turnos: number;
  ultima: { p: string; fonte: number; cor: number; qtd: number; linha: number } | null;
  /** Saldo de cada um na última rodada encerrada. */
  relatorio: Record<string, { ganho: number; perda: number }> | null;
  fim: { vencedores: string[]; bonus: Record<string, number> } | null;
}

/** Cor que a casa (l, c) do mosaico aceita. */
export const corDaCasa = (l: number, c: number) => (c - l + 5) % 5;
export const colunaDa = (l: number, cor: number) => (cor + l) % 5;

export function cabe(j: Jogador, linha: number, cor: number): boolean {
  if (linha === -1) return true;
  const f = j.linhas[linha];
  return !!f && f.n < linha + 1 && (f.cor === null || f.cor === cor) && !j.mosaico[linha * 5 + colunaDa(linha, cor)];
}

/** Pontos do ladrilho recém-posto em (l, c). */
export function pontosDaPeca(mosaico: boolean[], l: number, c: number): number {
  const seguidas = (dl: number, dc: number) => {
    let n = 0;
    for (let a = l + dl, b = c + dc; a >= 0 && a < 5 && b >= 0 && b < 5 && mosaico[a * 5 + b]; a += dl, b += dc) n++;
    return n;
  };
  const h = 1 + seguidas(0, -1) + seguidas(0, 1), v = 1 + seguidas(-1, 0) + seguidas(1, 0);
  return h === 1 && v === 1 ? 1 : (h > 1 ? h : 0) + (v > 1 ? v : 0);
}

const CINCO = [0, 1, 2, 3, 4];
export const fileirasCheias = (m: boolean[]) => CINCO.filter((l) => CINCO.every((c) => m[l * 5 + c])).length;
export function bonusFinal(m: boolean[]): number {
  const colunas = CINCO.filter((c) => CINCO.every((l) => m[l * 5 + c])).length;
  const cores = CINCO.filter((cor) => CINCO.every((l) => m[l * 5 + colunaDa(l, cor)])).length;
  return fileirasCheias(m) * 2 + colunas * 7 + cores * 10;
}

type Embaralhar = <T>(a: T[]) => T[];

function abastecer(G: LadrilheiroState, embaralhar: Embaralhar) {
  G.fabricas = G.fabricas.map(() => {
    const f: number[] = [];
    while (f.length < 4) {
      if (!G.saco.length) {
        if (!G.descarte.length) break;
        G.saco = embaralhar(G.descarte);
        G.descarte = [];
      }
      f.push(G.saco.pop()!);
    }
    return f.sort();
  });
  G.marcaNoCentro = true;
}

/** Assenta as linhas completas, cobra o chão e, se alguém fechou uma fileira, encerra. */
function fecharRodada(G: LadrilheiroState, ordem: string[], embaralhar: Embaralhar) {
  G.relatorio = {};
  for (const p of ordem) {
    const j = G.jog[p];
    let ganho = 0;
    for (const l of CINCO) {
      const f = j.linhas[l];
      if (f.cor === null || f.n < l + 1) continue;
      const c = colunaDa(l, f.cor);
      j.mosaico[l * 5 + c] = true;
      ganho += pontosDaPeca(j.mosaico, l, c);
      for (let i = 0; i < l; i++) G.descarte.push(f.cor);
      j.linhas[l] = { cor: null, n: 0 };
    }
    const perda = CHAO.slice(0, j.chao.length).reduce((a, b) => a + b, 0);
    G.descarte.push(...j.chao.filter((x) => x !== MARCA));
    j.chao = [];
    j.pontos = Math.max(0, j.pontos + ganho - perda);
    G.relatorio[p] = { ganho, perda };
  }
  const acabou = ordem.some((p) => fileirasCheias(G.jog[p].mosaico) > 0) || G.rodada >= TETO_RODADAS;
  if (!acabou) {
    G.rodada++;
    abastecer(G, embaralhar);
    if (G.fabricas.some((f) => f.length)) return;
  }
  const bonus: Record<string, number> = {};
  for (const p of ordem) {
    bonus[p] = bonusFinal(G.jog[p].mosaico);
    G.jog[p].pontos += bonus[p];
  }
  // Empate nos pontos: vence quem fechou mais fileiras; se persistir, dividem.
  const nota = (p: string) => G.jog[p].pontos * 10 + fileirasCheias(G.jog[p].mosaico);
  const max = Math.max(...ordem.map(nota));
  G.fim = { vencedores: ordem.filter((p) => nota(p) === max), bonus };
}

export const LadrilheiroGame: Game<LadrilheiroState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  disableUndo: true,
  setup: ({ ctx, random }) => {
    const G: LadrilheiroState = {
      saco: random.Shuffle(Array.from({ length: 100 }, (_, i) => i % 5)),
      descarte: [],
      fabricas: Array.from({ length: FABRICAS[ctx.numPlayers] ?? 5 }, () => []),
      centro: [],
      marcaNoCentro: true,
      jog: Object.fromEntries(ctx.playOrder.map((p) => [p, { linhas: CINCO.map(() => ({ cor: null, n: 0 })), mosaico: Array(25).fill(false), chao: [], pontos: 0 }])),
      proximo: ctx.playOrder[0],
      rodada: 1,
      turnos: 0,
      ultima: null,
      relatorio: null,
      fim: null,
    };
    abastecer(G, (a) => random.Shuffle(a));
    return G;
  },
  moves: {
    // client: false porque o fim da rodada sorteia do saco, que o navegador não vê.
    pegar: {
      client: false,
      /** fonte: índice da fábrica ou -1 (centro); linha: 0 a 4 ou -1 (chão). */
      move: ({ G, ctx, random, events }, fonte: unknown, cor: unknown, linha: unknown) => {
        if (G.fim || !Number.isInteger(fonte) || !Number.isInteger(cor) || !Number.isInteger(linha)) return INVALID_MOVE;
        const f = fonte as number, k = cor as number, l = linha as number;
        const origem = f === -1 ? G.centro : G.fabricas[f];
        const p = ctx.currentPlayer, j = G.jog[p];
        if (!origem || !origem.includes(k) || l < -1 || l > 4 || !cabe(j, l, k)) return INVALID_MOVE;
        const qtd = origem.filter((x) => x === k).length;
        const resto = origem.filter((x) => x !== k);
        if (f === -1) {
          G.centro = resto;
          if (G.marcaNoCentro) {
            G.marcaNoCentro = false;
            G.proximo = p;
            if (j.chao.length < CHAO.length) j.chao.push(MARCA);
          }
        } else {
          G.fabricas[f] = [];
          G.centro = [...G.centro, ...resto].sort();
        }
        let sobra = qtd;
        if (l >= 0) {
          const entra = Math.min(qtd, l + 1 - j.linhas[l].n);
          j.linhas[l] = { cor: k, n: j.linhas[l].n + entra };
          sobra -= entra;
        }
        for (; sobra > 0; sobra--) (j.chao.length < CHAO.length ? j.chao : G.descarte).push(k);
        G.ultima = { p, fonte: f, cor: k, qtd, linha: l };
        G.turnos++;
        if (G.centro.length || G.fabricas.some((x) => x.length)) return void events.endTurn();
        fecharRodada(G, ctx.playOrder, (a) => random.Shuffle(a));
        if (!G.fim) events.endTurn({ next: G.proximo });
      },
    },
  },
  endIf: ({ G }) => (G.fim ? { winner: G.fim.vencedores[0], vencedores: G.fim.vencedores } : undefined),
  playerView: ({ G }) => ({ ...G, saco: G.saco.map(() => -1) }),
};
