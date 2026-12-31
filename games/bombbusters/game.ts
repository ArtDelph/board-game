import type { Ctx, Game } from 'boardgame.io';
import { INVALID_MOVE, Stage } from 'boardgame.io/core';
import { EQUIPAMENTOS, TURMA, type EquipId } from './equipamentos';
import { missao, type Missao } from './missoes';
import { OFICIAIS, PRIMEIRO_ID } from './oficial/dados';
import { jogada, montar, vista, type Of } from './oficial/motor';

/** n = comum, e = enrolado, d = desencapado, ? = escondido de quem olha. */
export type Tipo = 'n' | 'e' | 'd' | '?';
export interface Fio {
  t: Tipo; v: number; s: number; c: boolean; solto?: boolean;
  /** Campanha oficial: marcado com X; virado para os colegas. */
  x?: boolean; vir?: boolean;
}
export interface Regua { dono: string; fios: Fio[] }
/** Recado público preso a um fio. */
export interface Dica { r: number; i: number; txt: string }
export interface Equip { id: EquipId; num: number; usado: boolean }
export interface Ponto { r: number; i: number }

export interface FioState {
  missao: number;
  fase: 'dica' | 'jogo';
  capitao: string;
  reguas: Regua[];
  dicas: Dica[];
  /** Dicas iniciais que cada um ainda deve. */
  devem: Record<string, number>;
  /** Fios espiados pela lanterna, por jogador. */
  segredos: Record<string, Ponto[]>;
  /** Posições marcadas: k = entre o k e o k+1. */
  marcas: { d: number[]; e: number[] };
  equipamentos: Equip[];
  poderUsado: Record<string, boolean>;
  curto: number;
  limite: number;
  turnos: number | null;
  mestre: number | null;
  /** Número da jogada anterior (0 = enrolado). */
  ultimo: number | null;
  duplo: boolean;
  luva: boolean;
  log: { p: string; txt: string }[];
  fim: { venceu: boolean; motivo: string } | null;
  /** Só nas missões da campanha oficial (motor em ./oficial). */
  of?: Of;
}

const chave = (f: Fio) => (f.t === 'e' ? 0 : f.v);
export const rotuloNum = (k: number) => (k === 0 ? 'enrolado' : String(k));
const inteiros = (G: FioState) => G.reguas.flatMap((g, r) => g.fios.flatMap((f, i) => (f.c ? [] : [{ r, i, f, dono: g.dono }])));
export const meus = (G: FioState, p: string) => inteiros(G).filter((x) => x.dono === p);
export const cortadosDe = (G: FioState, v: number) => G.reguas.reduce((s, g) => s + g.fios.filter((f) => f.c && f.t === 'n' && f.v === v).length, 0);
export const liberado = (G: FioState, e: Equip) => cortadosDe(G, e.num) >= 2;

/** Este número pode ser cortado agora por `p`? (disjuntor-mestre e sem repetir) */
export function podeNumero(G: FioState, p: string, k: number): boolean {
  const m = missao(G.missao);
  if (G.mestre !== null && cortadosDe(G, G.mestre) < 4 && k !== G.mestre) return false;
  if (m.alterna && k === G.ultimo && meus(G, p).some((x) => x.f.t !== 'd' && chave(x.f) !== k)) return false;
  return true;
}

/** Fio do colega que pode ser apontado. */
export function alcancavel(G: FioState, r: number, i: number): boolean {
  const g = G.reguas[r];
  if (!g?.fios[i] || g.fios[i].c) return false;
  if (!missao(G.missao).pontas) return true;
  const vivos = g.fios.flatMap((f, j) => (f.c ? [] : [j]));
  return [...vivos.slice(0, 2), ...vivos.slice(-2)].includes(i);
}

/** Números que `p` pode cortar sozinho. Usa só o que é público, para a tela calcular igual ao servidor. */
export function solos(G: FioState, p: string): number[] {
  const enrolados = missao(G.missao).enrolados[0] - G.reguas.reduce((s, g) => s + g.fios.filter((f) => f.c && f.t === 'e').length, 0);
  const minhas = meus(G, p).filter((x) => x.f.t !== 'd').map((x) => chave(x.f));
  return [...new Set(minhas)].filter((k) => podeNumero(G, p, k) && minhas.filter((x) => x === k).length === (k === 0 ? enrolados : 4 - cortadosDe(G, k)));
}
export const podeIsolar = (G: FioState, p: string) => { const m = meus(G, p); return m.length > 0 && m.every((x) => x.f.t === 'd'); };

function temAcao(G: FioState, p: string) {
  if (podeIsolar(G, p) || solos(G, p).length) return true;
  return inteiros(G).some((x) => x.dono !== p) && meus(G, p).some((x) => x.f.t !== 'd' && podeNumero(G, p, chave(x.f)));
}

const anotar = (G: FioState, p: string, txt: string) => { G.log.push({ p, txt }); if (G.log.length > 40) G.log.shift(); };
const perder = (G: FioState, motivo: string) => { G.fim = { venceu: false, motivo }; };

type Ev = { endTurn: (a?: { next: string }) => void };

/** Fecha a ação: vitória, amanhecer e próximo com jogada possível. */
function passar(G: FioState, ctx: Ctx, events: Ev, conta = true) {
  G.duplo = false;
  G.luva = false;
  if (!inteiros(G).length) { G.fim = { venceu: true, motivo: 'Painel consertado! A turma venceu.' }; return; }
  if (conta && G.turnos !== null && --G.turnos <= 0) return perder(G, 'Amanheceu antes de terminar.');
  const ini = ctx.playOrder.indexOf(ctx.currentPlayer);
  for (let n = 1; n <= ctx.numPlayers; n++) {
    const q = ctx.playOrder[(ini + n) % ctx.numPlayers];
    if (temAcao(G, q)) return events.endTurn({ next: q });
  }
  perder(G, 'O painel travou: ninguém tem jogada possível.');
}

/** Próximo a dar dica; sem ninguém, começa o conserto pelo capitão. */
function passarDica(G: FioState, ctx: Ctx, events: Ev) {
  const ini = ctx.playOrder.indexOf(ctx.currentPlayer);
  for (let n = 0; n < ctx.numPlayers; n++) {
    const q = ctx.playOrder[(ini + n) % ctx.numPlayers];
    if (G.devem[q] > 0 && meus(G, q).some((x) => podeDica(G, x.r, x.i))) {
      if (q !== ctx.currentPlayer) events.endTurn({ next: q });
      return;
    }
  }
  G.fase = 'jogo';
  const q = quemComeca(G, ctx);
  if (q !== ctx.currentPlayer) events.endTurn({ next: q });
}
/** O capitão começa; se não tiver jogada (disjuntor-mestre), o próximo que tiver. */
function quemComeca(G: FioState, ctx: Ctx) {
  const cap = ctx.playOrder.indexOf(G.capitao);
  return ctx.playOrder.map((_, k) => ctx.playOrder[(cap + k) % ctx.numPlayers]).find((q) => temAcao(G, q)) ?? G.capitao;
}
export const podeDica = (G: FioState, r: number, i: number) => {
  const f = G.reguas[r]?.fios[i];
  return !!f && !f.c && f.t === 'n' && !G.dicas.some((d) => d.r === r && d.i === i);
};

type Sorte = { Die: (n: number) => number; Shuffle: <T>(a: T[]) => T[] };

/** Texto da dica de um fio, conforme o medidor da missão. */
function textoDica(G: FioState, m: Missao, r: number, i: number, random: Sorte): string {
  const f = G.reguas[r].fios[i];
  if (f.t === 'e') return 'enrolado';
  if (m.dica === 'paridade') return f.v % 2 ? 'ímpar' : 'par';
  if (m.dica === 'contagem') return `×${G.reguas[r].fios.filter((x) => x.t === 'n' && x.v === f.v).length}`;
  if (m.dica === 'nao') return `≠${random.Shuffle(Array.from({ length: m.max }, (_, k) => k + 1).filter((v) => v !== f.v))[0]}`;
  return String(f.v);
}
const dar = (G: FioState, r: number, i: number, txt: string) => { if (!G.dicas.some((d) => d.r === r && d.i === i && d.txt === txt)) G.dicas.push({ r, i, txt }); };

const inteiro = (x: unknown): x is number => Number.isInteger(x) && (x as number) >= 0;
const fioDe = (G: FioState, r: unknown, i: unknown): Fio | null => (inteiro(r) && inteiro(i) ? G.reguas[r]?.fios[i] ?? null : null);

function aplicar(G: FioState, ctx: Ctx, random: Sorte, id: EquipId, a: unknown, b: unknown): boolean {
  const eu = ctx.currentPlayer;
  if (id === 'fita') { if (!G.curto) return false; G.curto--; return true; }
  if (id === 'testador') { if (G.duplo) return false; G.duplo = true; return true; }
  if (id === 'luva') { if (G.luva) return false; G.luva = true; return true; }
  if (id === 'pilha') {
    if (typeof a !== 'string' || !ctx.playOrder.includes(a) || !G.poderUsado[a]) return false;
    G.poderUsado[a] = false;
    return true;
  }
  if (id === 'contador') {
    if (typeof a !== 'string' || a === eu || !ctx.playOrder.includes(a) || !inteiro(b) || b < 1 || b > missao(G.missao).max) return false;
    anotar(G, a, `{p} tem ${meus(G, a).filter((x) => x.f.t === 'n' && x.f.v === b).length} fio(s) ${b}`);
    return true;
  }
  const f = fioDe(G, a, b);
  if (!f || f.c) return false;
  const r = a as number, i = b as number;
  if (id === 'esquadro') {
    const viz = G.reguas[r].fios[i + 1];
    if (!viz || viz.c) return false;
    dar(G, r, i, f.t === viz.t && (f.t !== 'n' || f.v === viz.v) ? '=→' : '≠→');
    return true;
  }
  if (G.reguas[r].dono === eu) return false;
  if (id === 'lanterna') { G.segredos[eu].push({ r, i }); return true; }
  // Recusar aqui entregaria de graça que o fio é especial: gasta e avisa.
  if (f.t !== 'n') { dar(G, r, i, 'não é comum'); return true; }
  dar(G, r, i, textoDica(G, { ...missao(G.missao), dica: 'valor' }, r, i, random));
  return true;
}

type M = { G: FioState; ctx: Ctx; events: Ev; random: Sorte; playerID: string };

export const FioGame: Game<FioState> = {
  name: 'bombbusters',

  setup: ({ ctx, random }, setupData?: { missao?: unknown }) => {
    const n = ctx.numPlayers;
    const oficial = OFICIAIS.find((x) => PRIMEIRO_ID + x.n === Number(setupData?.missao));
    if (oficial) return montar(ctx, random!, oficial.n);
    const m = missao(setupData?.missao);
    const capitao = ctx.playOrder[random!.Die(n) - 1];
    const fios: Fio[] = [];
    for (let v = 1; v <= m.max; v++) for (let c = 0; c < 4; c++) fios.push({ t: 'n', v, s: v, c: false });
    const marcar = (t: 'd' | 'e', [reais, marcadas]: [number, number], desvio: number) => {
      const pos = random!.Shuffle(Array.from({ length: m.max - 1 }, (_, k) => k + 1)).slice(0, marcadas);
      for (const k of random!.Shuffle(pos).slice(0, reais)) fios.push({ t, v: 0, s: k + desvio, c: false });
      return pos.sort((a, b) => a - b);
    };
    const marcas = { d: marcar('d', m.desencapados, 0.6), e: marcar('e', m.enrolados, 0.3) };

    // Dois jogadores ficam com dois suportes cada.
    const cap = ctx.playOrder.indexOf(capitao);
    const ordem = ctx.playOrder.map((_, k) => ctx.playOrder[(cap + k) % n]);
    const reguas: Regua[] = (n === 2 ? [...ordem, ...ordem] : ordem).map((dono) => ({ dono, fios: [] }));
    random!.Shuffle(fios).forEach((f, k) => reguas[k % reguas.length].fios.push(f));
    for (const g of reguas) {
      const solto = m.solto ? g.fios.pop()! : null;
      g.fios.sort((a, b) => a.s - b.s);
      if (solto) g.fios.push({ ...solto, solto: true });
    }

    const nums = random!.Shuffle(Array.from({ length: m.max }, (_, k) => k + 1));
    const ids = random!.Shuffle(Object.keys(EQUIPAMENTOS) as EquipId[]).filter((id) => !(m.semPoder && id === 'pilha'));
    const equipamentos = m.semEquip ? [] : ids.slice(0, n).map((id, k) => ({ id, num: nums[k], usado: false })).sort((a, b) => a.num - b.num);
    const porJogador = m.dicas ?? 1;
    return {
      missao: m.id,
      fase: 'dica',
      capitao,
      reguas,
      dicas: [],
      devem: Object.fromEntries(ctx.playOrder.map((p) => [p, m.capitaoMudo && p === capitao ? 0 : porJogador])),
      segredos: Object.fromEntries(ctx.playOrder.map((p) => [p, []])),
      marcas,
      equipamentos,
      poderUsado: Object.fromEntries(ctx.playOrder.map((p) => [p, !!m.semPoder])),
      curto: 0,
      limite: Math.max(3, n) + (m.folga ?? 0),
      turnos: m.amanhecer === undefined ? null : Math.ceil(fios.length / 2) + m.amanhecer,
      mestre: m.mestre ? random!.Die(m.max) : null,
      ultimo: null,
      duplo: false,
      luva: false,
      log: [],
      fim: null,
    };
  },

  turn: {
    order: {
      first: ({ G, ctx }) => {
        // A campanha oficial controla a vez em G.of.
        if (G.of) return 0;
        const cap = ctx.playOrder.indexOf(G.capitao);
        for (let k = 0; k < ctx.numPlayers; k++) {
          const pos = (cap + k) % ctx.numPlayers;
          if (G.devem[ctx.playOrder[pos]] > 0) return pos;
        }
        return ctx.playOrder.indexOf(quemComeca(G, ctx));
      },
      next: ({ ctx }) => (ctx.playOrderPos + 1) % ctx.numPlayers,
    },
    onBegin: ({ G, events }) => {
      // Todos ativos: há equipamento usado fora da vez e escolhas do colega.
      if (G.of) events.setActivePlayers({ all: Stage.NULL });
      else if (G.fase === 'dica' && !Object.values(G.devem).some((x) => x > 0)) G.fase = 'jogo';
    },
  },

  moves: {
    dica: {
      client: false,
      move: ({ G, ctx, events, random }: M, r: number, i: number) => {
        if (G.of || G.fim || G.fase !== 'dica' || !fioDe(G, r, i) || G.reguas[r].dono !== ctx.currentPlayer || !podeDica(G, r, i)) return INVALID_MOVE;
        dar(G, r, i, textoDica(G, missao(G.missao), r, i, random));
        G.devem[ctx.currentPlayer]--;
        anotar(G, ctx.currentPlayer, '{p} deu uma dica');
        passarDica(G, ctx, events);
      },
    },
    /** Corte em dupla: fio do colega (e um segundo, com a ponta dupla) + fio meu. */
    cortar: {
      client: false,
      move: ({ G, ctx, events, random }: M, r: number, i: number, mr: number, mi: number, i2?: number) => {
        const eu = ctx.currentPlayer;
        const meu = fioDe(G, mr, mi), alvo = fioDe(G, r, i);
        if (G.of || G.fim || G.fase !== 'jogo' || !meu || !alvo || meu.c || meu.t === 'd') return INVALID_MOVE;
        if (G.reguas[mr].dono !== eu || G.reguas[r].dono === eu || !alcancavel(G, r, i)) return INVALID_MOVE;
        if (i2 !== undefined && i2 !== null && (!G.duplo || !inteiro(i2) || i2 === i || !alcancavel(G, r, i2))) return INVALID_MOVE;
        const k = chave(meu);
        if (!podeNumero(G, eu, k)) return INVALID_MOVE;
        const apontados = [i, ...(typeof i2 === 'number' ? [i2] : [])];
        const fios = apontados.map((j) => G.reguas[r].fios[j]);
        const certo = fios.findIndex((f) => f.t === meu.t && chave(f) === k);
        const dono = G.reguas[r].dono;
        G.ultimo = k;
        if (certo >= 0) {
          fios[certo].c = true;
          meu.c = true;
          anotar(G, eu, `{p} cortou ${rotuloNum(k)} com {${dono}}`);
        } else if (fios.every((f) => f.t === 'd') && !G.luva) {
          fios[0].c = true;
          anotar(G, eu, `{p} cortou um fio desencapado de {${dono}}!`);
          return perder(G, 'Curto geral: um fio desencapado foi cortado.');
        } else {
          G.curto++;
          const j = fios.findIndex((f) => f.t !== 'd');
          if (j >= 0) dar(G, r, apontados[j], textoDica(G, missao(G.missao), r, apontados[j], random));
          else dar(G, r, i, 'desencapado');
          anotar(G, eu, `{p} errou: não era ${rotuloNum(k)} em {${dono}}`);
          if (G.curto >= G.limite) return perder(G, 'O medidor estourou: curtos demais.');
        }
        passar(G, ctx, events);
      },
    },
    sozinho: {
      client: false,
      move: ({ G, ctx, events }: M, k: number) => {
        const eu = ctx.currentPlayer;
        if (G.of || G.fim || G.fase !== 'jogo' || !solos(G, eu).includes(k)) return INVALID_MOVE;
        for (const x of meus(G, eu)) if (x.f.t !== 'd' && chave(x.f) === k) x.f.c = true;
        G.ultimo = k;
        anotar(G, eu, `{p} cortou sozinho: ${rotuloNum(k)}`);
        passar(G, ctx, events);
      },
    },
    isolar: {
      client: false,
      move: ({ G, ctx, events }: M) => {
        const eu = ctx.currentPlayer;
        if (G.of || G.fim || G.fase !== 'jogo' || !podeIsolar(G, eu)) return INVALID_MOVE;
        for (const x of meus(G, eu)) x.f.c = true;
        anotar(G, eu, '{p} isolou os fios desencapados');
        passar(G, ctx, events);
      },
    },
    /** Equipamento da bancada ou habilidade pessoal (`fonte` = id ou 'poder'). Não gasta o turno. */
    usar: {
      client: false,
      move: ({ G, ctx, random }: M, fonte: string, a?: unknown, b?: unknown) => {
        const eu = ctx.currentPlayer;
        if (G.of || G.fim || G.fase !== 'jogo') return INVALID_MOVE;
        const poder = fonte === 'poder';
        const eq = G.equipamentos.find((e) => e.id === fonte);
        if (poder ? G.poderUsado[eu] : !eq || eq.usado || !liberado(G, eq)) return INVALID_MOVE;
        const id = poder ? TURMA[Number(eu)].poder : eq!.id;
        if (!aplicar(G, ctx, random, id, a, b)) return INVALID_MOVE;
        if (poder) G.poderUsado[eu] = true; else eq!.usado = true;
        anotar(G, eu, `{p} usou: ${EQUIPAMENTOS[id].nome}`);
      },
    },
    /** Campanha oficial: uma jogada só, com o nome da ação (ver ./oficial/motor). */
    of: {
      client: false,
      // Os argumentos podem ser secretos (carta do palpite).
      redact: true,
      move: ({ G, ctx, random, playerID }: M, acao: string, a?: unknown, b?: unknown, c?: unknown) =>
        (G.of && jogada(G, ctx, random, playerID, acao, a, b, c) ? undefined : INVALID_MOVE),
    },
  },

  playerView: ({ G, playerID }) => {
    if (G.of) return vista(G, playerID);
    if (G.fim) return G;
    const vistos = (playerID != null && G.segredos[playerID]) || [];
    return {
      ...G,
      segredos: playerID != null ? { [playerID]: vistos } : {},
      reguas: G.reguas.map((g, r) => ({
        dono: g.dono,
        fios: g.fios.map((f, i) => (f.c || g.dono === playerID || vistos.some((p) => p.r === r && p.i === i) ? f : { t: '?' as Tipo, v: 0, s: 0, c: false, ...(f.solto && { solto: true }) })),
      })),
    };
  },

  endIf: ({ G }) => G.fim ?? undefined,
};
