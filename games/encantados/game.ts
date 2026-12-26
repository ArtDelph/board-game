import type { Ctx, Game } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { meta } from './meta';

// Criaturas do folclore disputam a Clareira: role, ataque, sare, junte axé e compre mandingas.
export const DADOS = 5, ROLAGENS = 3, VIDA = 12, META_FAMA = 18, TROCA = 2;
export type Face = 'garra' | 'erva' | 'axe' | 'tambor';
export const FACES: Face[] = ['garra', 'garra', 'erva', 'axe', 'tambor', 'tambor'];
export const CRIATURAS = ['Saci', 'Curupira', 'Iara', 'Boitatá', 'Boto', 'Mula sem Cabeça'];

/** `fica` = poder permanente; os outros agem na compra e vão para o descarte. */
export const CARTAS = {
  redemoinho: { nome: 'Redemoinho', custo: 4, fica: true, texto: 'Uma rolagem a mais por vez.' },
  pegadas: { nome: 'Pegadas Viradas', custo: 4, fica: true, texto: 'Ataques de dados tiram 1 a menos de você.' },
  canto: { nome: 'Canto do Rio', custo: 3, fica: true, texto: '+1 axé no começo da sua vez.' },
  brasa: { nome: 'Olhos de Brasa', custo: 6, fica: true, texto: 'Seus ataques com garra tiram 1 a mais.' },
  muiraquita: { nome: 'Muiraquitã', custo: 5, fica: true, texto: 'Vida máxima +3 e sara 3 na hora.' },
  guarana: { nome: 'Guaraná', custo: 3, fica: true, texto: 'Sua erva sara mesmo na Clareira.' },
  bumba: { nome: 'Bumbá', custo: 5, fica: true, texto: '+1 fama quando seus tambores pontuam.' },
  garrafada: { nome: 'Garrafada', custo: 3, fica: false, texto: 'Sare 4 de vida.' },
  cordel: { nome: 'Cordel', custo: 5, fica: false, texto: 'Ganhe 3 de fama.' },
  pororoca: { nome: 'Pororoca', custo: 6, fica: false, texto: 'Cada rival perde 2 de vida.' },
  assobio: { nome: 'Assobio da Matinta', custo: 4, fica: false, texto: 'Cada rival perde 2 de fama.' },
  mandinga: { nome: 'Mandinga', custo: 4, fica: false, texto: 'Ganhe 1 de fama e sare 2.' },
} as const;
export type Carta = keyof typeof CARTAS;

export interface Bicho { vida: number; fama: number; axe: number; poderes: Carta[] }
export interface EncantadosState {
  bichos: Record<string, Bicho>;
  clareira: string | null;
  fase: 'rolar' | 'recuo' | 'comprar';
  dados: Face[];
  rolagens: number;
  lance: number;
  mercado: Carta[];
  baralho: Carta[];
  descarte: Carta[];
  aviso: string;
}
type G = EncantadosState;
type Random = { D6: (n: number) => number[]; Shuffle: <T>(a: T[]) => T[] };
type C = { G: G; ctx: Ctx; playerID: string; random: Random; events: { endTurn: () => void; endStage: () => void; setActivePlayers: (a: { value: Record<string, string> }) => void } };

const tem = (b: Bicho, c: Carta) => b.poderes.includes(c);
export const vidaMax = (b: Bicho) => VIDA + (tem(b, 'muiraquita') ? 3 : 0);
export const rolagensDe = (b: Bicho) => ROLAGENS + (tem(b, 'redemoinho') ? 1 : 0);
export const vivos = (G: G) => Object.keys(G.bichos).filter((p) => G.bichos[p].vida > 0);
const sarar = (b: Bicho, n: number) => { b.vida = Math.min(vidaMax(b), b.vida + n); };

function ferir(G: G, p: string, n: number) {
  const b = G.bichos[p];
  b.vida = Math.max(0, b.vida - n);
  if (b.vida) return;
  G.descarte.push(...b.poderes);
  b.poderes = [];
  if (G.clareira === p) G.clareira = null;
}

function entrar(G: G, p: string) {
  G.clareira = p;
  G.bichos[p].fama += 1;
}

function repor(G: G, random: Random) {
  if (!G.baralho.length) { G.baralho = random.Shuffle(G.descarte); G.descarte = []; }
  return G.baralho.pop();
}

export const EncantadosGame: Game<G> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  disableUndo: true,
  setup: ({ ctx, random }) => {
    const todas = (Object.keys(CARTAS) as Carta[]).flatMap((c) => (CARTAS[c].fica ? [c] : [c, c]));
    const baralho = random.Shuffle(todas);
    return {
      bichos: Object.fromEntries(ctx.playOrder.map((p) => [p, { vida: VIDA, fama: 0, axe: 0, poderes: [] }])),
      clareira: null, fase: 'rolar', dados: [], rolagens: 0, lance: 0, mercado: baralho.splice(-3), baralho, descarte: [], aviso: '',
    };
  },
  playerView: ({ G }) => ({ ...G, baralho: [], descarte: [] }),
  turn: {
    order: {
      first: () => 0,
      next: ({ G, ctx }) => {
        for (let i = 1; i <= ctx.numPlayers; i++) {
          const pos = (ctx.playOrderPos + i) % ctx.numPlayers;
          if (G.bichos[ctx.playOrder[pos]].vida > 0) return pos;
        }
        return ctx.playOrderPos;
      },
    },
    onBegin: ({ G, ctx }) => {
      const b = G.bichos[ctx.currentPlayer];
      G.fase = 'rolar';
      G.dados = [];
      G.rolagens = 0;
      if (G.clareira === ctx.currentPlayer) b.fama += 2;
      if (tem(b, 'canto')) b.axe += 1;
    },
    stages: {
      recuo: {
        moves: {
          recuar: {
            client: false,
            move: ({ G, ctx, playerID, events }: C, sai?: unknown) => {
              if (G.fase !== 'recuo' || playerID !== G.clareira || typeof sai !== 'boolean') return INVALID_MOVE;
              if (sai) entrar(G, ctx.currentPlayer);
              G.aviso = sai ? 'Recuou! A Clareira mudou de dono.' : 'Aguentou firme na Clareira.';
              G.fase = 'comprar';
              events.endStage();
            },
          },
        },
      },
    },
  },
  moves: {
    rolar: {
      client: false,
      move: ({ G, ctx, random }: C, guardar?: unknown) => {
        if (G.fase !== 'rolar' || G.rolagens >= rolagensDe(G.bichos[ctx.currentPlayer])) return INVALID_MOVE;
        const fica = guardar === undefined ? [] : guardar;
        if (!Array.isArray(fica) || !fica.every((i) => Number.isInteger(i) && i >= 0 && i < G.dados.length)) return INVALID_MOVE;
        if (G.rolagens && new Set(fica).size >= DADOS) return INVALID_MOVE;
        const novos = random.D6(DADOS);
        G.dados = novos.map((n, i) => (G.rolagens && fica.includes(i) ? G.dados[i] : FACES[n - 1]));
        G.rolagens += 1;
        G.lance += 1;
        G.aviso = '';
      },
    },
    resolver: {
      client: false,
      move: ({ G, ctx, events }: C) => {
        if (G.fase !== 'rolar' || !G.rolagens) return INVALID_MOVE;
        const eu = ctx.currentPlayer, b = G.bichos[eu];
        const n = (f: Face) => G.dados.filter((d) => d === f).length;
        const tambores = n('tambor');
        if (tambores >= 2) b.fama += tambores - 1 + (tem(b, 'bumba') ? 1 : 0);
        b.axe += n('axe');
        if (G.clareira !== eu || tem(b, 'guarana')) sarar(b, n('erva'));
        G.fase = 'comprar';
        const dono = G.clareira;
        const forca = n('garra') && n('garra') + (tem(b, 'brasa') ? 1 : 0);
        const vidaAntes = dono ? G.bichos[dono].vida : 0;
        if (forca) {
          const alvos = dono === eu ? vivos(G).filter((p) => p !== eu) : dono ? [dono] : [];
          for (const p of alvos) ferir(G, p, Math.max(0, forca - (tem(G.bichos[p], 'pegadas') ? 1 : 0)));
        }
        if (!G.clareira) entrar(G, eu);
        else if (dono && dono !== eu && G.clareira === dono && G.bichos[dono].vida < vidaAntes) {
          G.fase = 'recuo';
          events.setActivePlayers({ value: { [dono]: 'recuo' } });
        }
      },
    },
    comprar: {
      client: false,
      move: ({ G, ctx, random }: C, i?: unknown) => {
        if (G.fase !== 'comprar' || typeof i !== 'number' || !Number.isInteger(i) || i < 0 || i >= G.mercado.length) return INVALID_MOVE;
        const eu = ctx.currentPlayer, b = G.bichos[eu], id = G.mercado[i], c = CARTAS[id];
        if (b.axe < c.custo) return INVALID_MOVE;
        b.axe -= c.custo;
        G.aviso = `Comprou ${c.nome}.`;
        const nova = repor(G, random);
        if (nova) G.mercado[i] = nova; else G.mercado.splice(i, 1);
        if (c.fica) b.poderes.push(id); else G.descarte.push(id);
        const rivais = vivos(G).filter((p) => p !== eu);
        if (id === 'muiraquita') sarar(b, 3);
        if (id === 'garrafada') sarar(b, 4);
        if (id === 'cordel') b.fama += 3;
        if (id === 'mandinga') { b.fama += 1; sarar(b, 2); }
        if (id === 'pororoca') for (const p of rivais) ferir(G, p, 2);
        if (id === 'assobio') for (const p of rivais) G.bichos[p].fama = Math.max(0, G.bichos[p].fama - 2);
      },
    },
    renovar: {
      client: false,
      move: ({ G, ctx, random }: C) => {
        const b = G.bichos[ctx.currentPlayer];
        if (G.fase !== 'comprar' || b.axe < TROCA) return INVALID_MOVE;
        b.axe -= TROCA;
        G.descarte.push(...G.mercado);
        G.mercado = [];
        for (let i = 0; i < 3; i++) { const c = repor(G, random); if (c) G.mercado.push(c); }
        G.aviso = 'Mercado renovado.';
      },
    },
    passar: ({ G, events }: C) => {
      if (G.fase !== 'comprar') return INVALID_MOVE;
      events.endTurn();
    },
  },
  endIf: ({ G }) => {
    const v = vivos(G);
    const famosos = v.filter((p) => G.bichos[p].fama >= META_FAMA);
    if (famosos.length) return { vencedores: famosos };
    return v.length === 1 ? { vencedores: v } : undefined;
  },
};
