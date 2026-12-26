import type { Ctx, Game } from 'boardgame.io';
import { ActivePlayers, INVALID_MOVE } from 'boardgame.io/core';
import { chave, hora, livre, opcao } from '../festa';
import { meta } from './meta';

/** Alfabeto que vale a vida extra (sem k, w, y). */
export const ALFABETO = 'abcdefghijlmnopqrstuvxz';
/** Segundos garantidos a quem recebe o rojão, e quanto o sorteio pode passar do mínimo. */
export const MINIMO_AO_RECEBER = 5, FOLGA = 20;

/** Só o servidor tem: ele injeta ao iniciar (games/pavio/dicionario.ts). Nunca importar a lista aqui. */
export interface Dicionario {
  existe: (palavraSemAcento: string) => boolean;
  trechos: string[];
}
let dic: Dicionario | null = null;
export const definirDicionario = (d: Dicionario | null) => { dic = d; };

export interface PavioState {
  fase: 'espera' | 'jogo' | 'fim';
  /** Mínimo do pavio, em segundos. */
  pavio: number;
  vida0: number;
  vidas: Record<string, number>;
  letras: Record<string, string>;
  vez: string;
  trecho: string;
  /** Conta as passagens do rojão (palavras aceitas e estouros). */
  passo: number;
  /** Hora do estouro. SEGREDO: nunca vai ao navegador. */
  estoura: number;
  /** Antes desta hora é certo que não estoura (público). */
  apos: number;
  agora?: number;
  usadas: string[];
  ultima: { p: string; palavra: string; vida: boolean } | null;
  estouro: { p: string; n: number } | null;
  recusa: { p: string; motivo: string; n: number } | null;
}
type Random = { Die: (faces: number) => number };
type C = { G: PavioState; ctx: Ctx; playerID: string; random: Random };

export const vivos = (G: Pick<PavioState, 'vidas'>, ctx: Pick<Ctx, 'playOrder'>) => ctx.playOrder.filter((p) => G.vidas[p] > 0);
function proximo(G: PavioState, ctx: Ctx) {
  const i = ctx.playOrder.indexOf(G.vez), n = ctx.playOrder.length;
  for (let k = 1; k <= n; k++) { const p = ctx.playOrder[(i + k) % n]; if (G.vidas[p] > 0) return p; }
  return G.vez;
}
function sortear(G: PavioState, random: Random) {
  const l = dic!.trechos;
  let i = random.Die(l.length) - 1;
  if (l[i] === G.trecho) i = (i + 1) % l.length;
  G.trecho = l[i];
}
function acender(G: PavioState, random: Random) {
  const agora = Date.now();
  G.apos = agora + G.pavio * 1000;
  G.estoura = G.apos + (random.Die(FOLGA * 10 + 1) - 1) * 100;
}
function estourar(G: PavioState, ctx: Ctx, random: Random) {
  G.vidas[G.vez] -= 1;
  G.passo += 1;
  G.estouro = { p: G.vez, n: G.passo };
  G.ultima = null;
  G.recusa = null;
  G.vez = proximo(G, ctx);
  if (vivos(G, ctx).length < 2) { G.fase = 'fim'; return; }
  sortear(G, random);
  acender(G, random);
}

export const PavioGame: Game<PavioState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  disableUndo: true,
  setup: ({ ctx }, d?: unknown) => {
    const vida0 = opcao(d, 'vidas', 3, 1, 5);
    return {
      fase: 'espera', pavio: opcao(d, 'pavio', 8, 5, 30), vida0,
      vidas: Object.fromEntries(ctx.playOrder.map((p) => [p, vida0])), letras: Object.fromEntries(ctx.playOrder.map((p) => [p, ''])),
      vez: ctx.playOrder[0], trecho: '', passo: 0, estoura: 0, apos: 0, usadas: [], ultima: null, estouro: null, recusa: null,
    };
  },
  turn: { activePlayers: ActivePlayers.ALL },
  playerView: ({ G }) => ({ ...G, estoura: 0, usadas: [], agora: hora({ agora: G.agora, fim: null }) }),
  moves: {
    comecar: livre(({ G, random }: C) => {
      if (G.fase !== 'espera' || !dic?.trechos.length) return INVALID_MOVE;
      G.fase = 'jogo';
      sortear(G, random);
      acender(G, random);
    }),
    palavra: livre(({ G, ctx, playerID, random }: C, texto: unknown) => {
      if (G.fase !== 'jogo' || playerID !== G.vez || !dic || typeof texto !== 'string' || texto.length > 60) return INVALID_MOVE;
      if (Date.now() >= G.estoura) { estourar(G, ctx, random); return; }
      const cru = texto.trim(), p = chave(cru);
      if (!p) return INVALID_MOVE;
      const motivo = /\s/.test(cru) || !/^[a-z]+$/.test(p) ? 'Escreva uma palavra só, com letras.'
        : p.length < 3 ? 'Precisa ter 3 letras ou mais.'
        : !p.includes(G.trecho) ? `Falta o trecho ${G.trecho.toUpperCase()}.`
        : G.usadas.includes(p) ? 'Essa palavra já foi usada.'
        : !dic.existe(p) ? 'Essa palavra não está no dicionário.'
        : null;
      if (motivo) { G.recusa = { p: playerID, motivo, n: (G.recusa?.n ?? 0) + 1 }; return; }
      G.usadas.push(p);
      const juntas = [...ALFABETO].filter((l) => G.letras[playerID].includes(l) || p.includes(l)).join('');
      const vida = juntas === ALFABETO;
      G.letras[playerID] = vida ? '' : juntas;
      if (vida) G.vidas[playerID] += 1;
      G.ultima = { p: playerID, palavra: cru.toLowerCase(), vida };
      G.estouro = null;
      G.recusa = null;
      G.passo += 1;
      G.vez = proximo(G, ctx);
      sortear(G, random);
      const piso = Date.now() + MINIMO_AO_RECEBER * 1000;
      G.apos = Math.max(G.apos, piso);
      G.estoura = Math.max(G.estoura, piso);
    }),
    /** Qualquer um avisa que o tempo pode ter acabado; só o servidor sabe se acabou. */
    tique: livre(({ G, ctx, random }: C) => {
      if (G.fase !== 'jogo' || !dic || Date.now() < G.estoura) return INVALID_MOVE;
      estourar(G, ctx, random);
    }),
  },
  endIf: ({ G, ctx }) => (G.fase === 'fim' ? { vencedores: vivos(G, ctx) } : undefined),
};
