import type { Game } from 'boardgame.io';
import { ActivePlayers, INVALID_MOVE } from 'boardgame.io/core';
import { encherBandeja, jog, rolar } from './apoio';
import type { Ctx } from './apoio';
import { criarAutoma } from './automa';
import { baralhoDe } from './cartas';
import { criarJardim } from './americas';
import { LADO, METAS_DUET } from './duet';
import { avancar, iniciarRodada, responder } from './motor';
import { BONUS, METAS, ligado } from './objetivos';
import { COMIDAS } from './tipos';
import type { Comida, Estado, Jogador, Opcoes, Sorte } from './tipos';

export function prepararMesa(ordem: string[], r: Sorte, opcoes: Opcoes = {}): Estado {
  const cfg = {
    dificuldade: opcoes.dificuldade != null && [0, 1, 2].includes(Number(opcoes.dificuldade)) ? Number(opcoes.dificuldade) : 1,
    metaAzul: !!opcoes.metaAzul, europa: !!opcoes.europa, oceania: !!opcoes.oceania, asia: !!opcoes.asia,
    // beija-flores e dupla não têm solo aqui; a dupla é só para 2
    americas: !!opcoes.americas && ordem.length > 1, duet: !!opcoes.duet && ordem.length === 2,
  };
  const G: Estado = {
    cfg, ordem, jogadores: {}, automa: null, rodada: 0, primeiro: 0, vez: ordem[0], montando: true,
    baralho: r.Shuffle(baralhoDe(cfg)), descarte: [], bandeja: [], comedouro: [], fora: [],
    baralhoBonus: r.Shuffle(BONUS.filter((b) => ligado(b, cfg)).map((b) => b.id)), metasRodada: r.Shuffle(METAS.filter((m) => ligado(m, cfg)).map((m) => m.id)).slice(0, 4),
    jardim: null, duet: null, fila: [], pergunta: null, log: [], fim: null,
  };
  const ctx: Ctx = { G, r };
  for (const p of ordem) {
    G.jogadores[p] = {
      mao: G.baralho.splice(-5), comida: { i: 1, s: 1, p: 1, f: 1, r: 1, n: cfg.oceania ? 1 : 0 }, mapa: { f: [], c: [], a: [] },
      bonus: [], cubos: 0, metas: [], rosaUsada: [], acoes: { f: 0, c: 0, a: 0, j: 0 }, descartar: 0, inicial: { bonus: G.baralhoBonus.splice(0, 2) }, pronto: false,
    };
  }
  encherBandeja(ctx);
  rolar(ctx);
  if (cfg.americas) criarJardim(ctx);
  if (cfg.duet) {
    G.duet = { mapa: Array(LADO * LADO).fill(null), reserva: Object.fromEntries(ordem.map((p) => [p, 0])) };
    G.metasRodada = r.Shuffle(METAS_DUET.map((m) => m.id)).slice(0, 4);
  }
  if (ordem.length === 1) G.automa = criarAutoma(ctx, cfg.dificuldade as 0 | 1 | 2);
  else G.primeiro = r.Shuffle(ordem.map((_, i) => i))[0];
  return G;
}

/** Escolha inicial: cartas que ficam, 1 alimento descartado por carta e 1 bônus. */
export function montar(ctx: Ctx, p: string, ficam: string[], comidas: Comida[], bonus: string): boolean {
  const { G } = ctx;
  const j: Jogador | undefined = G.jogadores[p];
  if (!G.montando || !j || j.pronto || !Array.isArray(ficam) || !Array.isArray(comidas)) return false;
  if (new Set(ficam).size !== ficam.length || ficam.some((c) => !j.mao.includes(c))) return false;
  if (comidas.length !== ficam.length || new Set(comidas).size !== comidas.length || comidas.some((c) => !COMIDAS.includes(c))) return false;
  if (!j.inicial?.bonus.includes(bonus)) return false;
  G.descarte.push(...j.mao.filter((c) => !ficam.includes(c)));
  j.mao = [...ficam];
  for (const c of comidas) j.comida[c]--;
  j.bonus = [bonus];
  const outro = j.inicial.bonus.filter((b) => b !== bonus);
  G.baralhoBonus.push(...outro);
  delete j.inicial;
  j.pronto = true;
  if (G.ordem.every((q) => jog(G, q).pronto)) {
    G.montando = false;
    iniciarRodada(G);
    avancar(ctx);
  }
  return true;
}


export function visao(G: Estado, playerID: string | null | undefined): Estado {
  const jogadores = Object.fromEntries(Object.entries(G.jogadores).map(([p, j]) => {
    if (p === playerID || G.fim) return [p, { ...j, nMao: j.mao.length, nBonus: j.bonus.length }];
    const { inicial: _i, ...resto } = j;
    return [p, { ...resto, mao: [], nMao: j.mao.length, bonus: [], nBonus: j.bonus.length }];
  }));
  const q = G.pergunta;
  return {
    ...G,
    jogadores,
    baralho: [], nBaralho: G.baralho.length, descarte: [], baralhoBonus: [], fila: [],
    jardim: G.jardim && { ...G.jardim, baralho: [], descarte: [] },
    automa: G.automa && { ...G.automa, baralho: [], descarte: G.automa.descarte.slice(-1) },
    pergunta: q && q.p !== playerID ? { p: q.p, tipo: q.tipo, titulo: '', opcoes: [] } : q,
  };
}

export const WingspanGame: Game<Estado> = {
  name: 'wingspan',
  minPlayers: 1,
  maxPlayers: 5,
  disableUndo: true,
  setup: ({ ctx, random }, setupData?: Opcoes) => prepararMesa(ctx.playOrder, random as unknown as Sorte, setupData),
  turn: {
    activePlayers: ActivePlayers.ALL,
    order: { first: ({ G }) => G.primeiro, next: ({ G, ctx }) => ctx.playOrder.indexOf(G.vez) },
  },
  moves: {
    montar: {
      client: false,
      move: ({ G, playerID, random, events, ctx }, ficam: string[], comidas: Comida[], bonus: string) => {
        if (!montar({ G, r: random as unknown as Sorte }, playerID, ficam, comidas, bonus)) return INVALID_MOVE;
        if (!G.montando && G.vez !== ctx.currentPlayer) events.endTurn({ next: G.vez });
      },
    },
    escolher: {
      client: false,
      move: ({ G, playerID, random, events, ctx }, id: string) => {
        if (G.montando || G.fim || !responder({ G, r: random as unknown as Sorte }, playerID, id)) return INVALID_MOVE;
        if (!G.fim && G.vez !== ctx.currentPlayer) events.endTurn({ next: G.vez });
      },
    },
  },
  endIf: ({ G }) => (G.fim ? (G.fim.vencedores.length === 1 ? { winner: G.fim.vencedores[0] } : { draw: true, vencedores: G.fim.vencedores }) : undefined),
  playerView: ({ G, playerID }) => visao(G, playerID),
};
