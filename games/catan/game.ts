import type { Game } from 'boardgame.io';
import { INVALID_MOVE, Stage } from 'boardgame.io/core';
import { RECURSOS, qtd, type Carta, type Config, type Estado, type Jogador, type Mao } from './estado';
import { mapaBase, type Misturar } from './mapas';
import { CENARIOS, ilhas, mapaMar, type Cenario } from './mar';
import * as R from './regras';
import * as CK from './cidades';
import * as MB from './mercadores';
import * as EX from './exploradores';

export type { Estado } from './estado';

const rep = (c: Carta, n: number) => Array<Carta>(n).fill(c);

export function lerConfig(data: unknown, n = 4): Config {
  const d = (data ?? {}) as Partial<Config>;
  // Exploradores (3-4): sem onca nem portos, entao as variantes nao se aplicam.
  if (d.expansao === 'exploradores' && n <= 4) {
    const cenario = (d.cenario && Object.hasOwn(EX.CENARIOS_EP, d.cenario) ? d.cenario : 'terra') as EX.CenarioEP;
    return { mapa: 'sorteado', expansao: 'exploradores', cenario, meta: EX.CENARIOS_EP[cenario].meta };
  }
  const cfg = lerExpansao(d, n);
  // Variantes de Mercadores e Barbaros combinam com qualquer expansao (Capitao: +1 na meta).
  if (d.amigavel === true) cfg.amigavel = true;
  if (d.portosFortes === true) {
    cfg.portosFortes = true;
    cfg.meta += 1;
  }
  return cfg;
}

function lerExpansao(d: Partial<Config>, n: number): Config {
  const mapa = d.mapa === 'primeira' ? 'primeira' : 'sorteado';
  if (d.expansao === 'mar') {
    const cenario = (d.cenario && Object.hasOwn(CENARIOS, d.cenario) ? d.cenario : 'ilhas') as Cenario;
    return { mapa, expansao: 'mar', cenario, meta: CENARIOS[cenario].meta };
  }
  // Cenarios de Mercadores e Barbaros: so 3-4 jogadores.
  if (d.expansao === 'mercadores' && n <= 4) {
    const cenario = (d.cenario && Object.hasOwn(MB.CENARIOS_TB, d.cenario) ? d.cenario : 'pesca') as MB.CenarioTB;
    return { mapa, expansao: 'mercadores', cenario, meta: MB.CENARIOS_TB[cenario].meta };
  }
  if (d.expansao === 'cidades') return { mapa, expansao: 'cidades', meta: 13 };
  return { mapa, expansao: 'base', meta: 10 };
}

export function criarEstado(ordem: string[], cfg: Config, misturar: Misturar, primeiro: number): Estado {
  const n = ordem.length;
  const grande = n > 4;
  const mar = cfg.expansao === 'mar' ? mapaMar(cfg.cenario as Cenario, misturar, grande) : null;
  const tb = cfg.expansao === 'mercadores' ? MB.mapaTB(cfg.cenario as MB.CenarioTB, misturar) : null;
  const ep = cfg.expansao === 'exploradores' ? EX.mapaEP(cfg.cenario as EX.CenarioEP, misturar) : null;
  const { tiles, portos } = ep ? { tiles: ep.tiles, portos: [] } : mar ?? tb ?? mapaBase(cfg.mapa, misturar, grande);
  const sertao = tb ? tb.onca : tiles.findIndex((t) => t.t === 'sertao');
  const banco: Mao = {};
  for (const r of RECURSOS) banco[r] = grande ? 24 : 19;
  const ck = cfg.expansao === 'cidades';
  if (ck) for (const m of CK.MERCADORIAS) banco[m] = grande ? 18 : 12;
  const jog: Record<string, Jogador> = {};
  for (const p of ordem) jog[p] = { res: {}, dev: [], vaq: 0, estoque: { estrada: 15, vila: 5, cidade: 4, navio: mar ? 15 : 0, muralha: ck ? 3 : 0 }, prog: [], vp: 0, nivel: { ciencia: 0, comercio: 0, politica: 0 } };
  const volta = ordem.map((_, i) => ordem[(primeiro + i) % n]);
  // Exploradores: 4 portos e 3 navios; a 1a volta poe portos, a 2a (inversa) vilas.
  if (ep) for (const p of ordem) Object.assign(jog[p].estoque, { navio: 3, cidade: 4 });
  return {
    cfg, n, tiles, portos,
    ...(ep ? { ex: EX.novoExplorar(ordem, ep) } : {}),
    // Em Cidades e Cavaleiros a onca so entra no primeiro ataque barbaro.
    onca: ck || ep ? -1 : tb ? tb.onca : sertao >= 0 ? sertao : tiles.findIndex((t) => t.n === 12),
    ...tb?.extra, mestre: null,
    cav: {}, metro: {}, mascate: null, frota: null, barbaro: 0, atacou: false, evento: null, depois: null, pend: [], aposEscolha: 'acao', aposDescarte: 'onca',
    decks: ck ? CK.baralhos(misturar) : { ciencia: [], comercio: [], politica: [] },
    pirata: mar?.pirata ?? null, areaInicial: mar?.inicio ?? [], nevoa: mar?.nevoa ?? [], ilha: mar ? ilhas(tiles) : [], casa: {}, premios: {}, novos: [], moveuNavio: false, ouro: {}, aposOuro: 'acao',
    pv: {}, pa: {}, jog, banco,
    baralho: ck || ep ? [] : misturar([...rep('vaqueiro', grande ? 20 : 14), ...rep('estradas', grande ? 3 : 2), ...rep('fartura', grande ? 3 : 2), ...rep('atravessador', grande ? 3 : 2), ...rep('marco', 5)]),
    fase: 'inicio', turno: 0, p1: volta[0], par: false,
    inicio: { ordem: [...volta, ...[...volta].reverse()], i: 0, vila: null },
    dados: null, jogouDev: false, descartar: {}, volta: 'acao', gratis: 0, oferta: null,
    caminho: null, comitiva: null, log: [], vencedor: null,
  };
}

/** Embrulha uma regra como jogada do boardgame.io. */
function jogada(regra: (c: R.Cx, ...args: any[]) => boolean, deEx = false) {
  return {
    client: false,
    move: ({ G, ctx, playerID, random, events }: any, ...args: any[]) => {
      if (G.vencedor || playerID == null || !!G.ex !== deEx) return INVALID_MOVE;
      let proximo: string | null = null;
      const c: R.Cx = {
        G, eu: playerID, atual: ctx.currentPlayer, ordem: ctx.playOrder,
        dado: () => random.D6(),
        sorteio: (n) => random.Die(n) - 1,
        passarPara: (p) => { proximo = p; },
      };
      if (!regra(c, ...args)) return INVALID_MOVE;
      R.conferirVitoria(G, proximo ?? ctx.currentPlayer);
      if (proximo != null) events.endTurn({ next: proximo });
      return undefined;
    },
  };
}

export const moves = {
  porVila: jogada(R.porVila),
  porEstrada: jogada(R.porEstrada),
  moverNavio: jogada(R.moverNavio),
  escolherOuro: jogada(R.escolherOuro),
  rolar: jogada(R.rolar),
  descartar: jogada(R.descartar),
  moverOnca: jogada(R.moverOnca),
  construir: jogada(R.construir),
  comprarCarta: jogada(R.comprarCarta),
  jogarCarta: jogada(R.jogarCarta),
  trocarBanco: jogada(R.trocarBanco),
  ofertar: jogada(R.ofertar),
  responder: jogada(R.responder),
  fecharTroca: jogada(R.fecharTroca),
  cancelarOferta: jogada(R.cancelarOferta),
  passar: jogada(R.passar),
  usarPeixe: jogada(MB.usarPeixe),
  passarBota: jogada(MB.passarBota),
  ponte: jogada(MB.ponte),
  gastarMoedas: jogada(MB.gastarMoedas),
  comprarMoeda: jogada(MB.comprarMoeda),
  votar: jogada(MB.votar),
  muralha: jogada(CK.muralha),
  melhorar: jogada(CK.melhorar),
  recrutar: jogada(CK.recrutar),
  ativar: jogada(CK.ativar),
  promover: jogada(CK.promover),
  moverCavaleiro: jogada(CK.mover),
  afugentar: jogada(CK.afugentar),
  jogarProgresso: jogada(CK.jogarProgresso),
  descartarProgresso: jogada(CK.descartarProgresso),
  escolher: jogada(CK.escolher),
  exInicial: jogada(EX.inicial, true),
  exRolar: jogada(EX.rolar, true),
  exDescartar: jogada(EX.descartar, true),
  exPirata: jogada(EX.moverPirata, true),
  exConstruir: jogada(EX.construir, true),
  exNavio: jogada(EX.construirNavio, true),
  exPeca: jogada(EX.recrutarPeca, true),
  exReserva: jogada(EX.trocarReserva, true),
  exComprar: jogada(EX.comprarComOuro, true),
  exOuroRapido: jogada(EX.ouroRapido, true),
  exPropor: jogada(EX.propor, true),
  exAceitar: jogada(EX.aceitar, true),
  exFechar: jogada(EX.fechar, true),
  exMovimento: jogada(EX.irMovimento, true),
  exNavegar: jogada(EX.navegar, true),
  exAcelerar: jogada(EX.acelerar, true),
  exExpulsar: jogada(EX.expulsar, true),
  exCarregar: jogada(EX.carregar, true),
  exDesembarcar: jogada(EX.desembarcar, true),
  exAtacar: jogada(EX.atacar, true),
  exRecolher: jogada(EX.recolher, true),
  exEspeciaria: jogada(EX.especiaria, true),
  exRolarPeixe: jogada(EX.rolarPeixe, true),
  exPescar: jogada(EX.pescar, true),
  exEntregar: jogada(EX.entregar, true),
  exPassar: jogada(EX.passar, true),
};

export function visao(G: Estado, playerID: string | null): Estado {
  const fim = !!G.vencedor;
  const jog: Record<string, Jogador> = {};
  for (const [p, j] of Object.entries(G.jog)) {
    if (p === playerID || fim) {
      jog[p] = j;
      continue;
    }
    // Quem esta escolhendo (Dizimo da Guilda / Espionagem) ve a mao do alvo.
    const vendo = (tipo: string) => G.pend.some((x) => x.p === playerID && x.tipo === tipo && 'alvo' in x && x.alvo === p);
    jog[p] = { ...j, res: vendo('guilda') ? j.res : {}, dev: [], prog: vendo('espiar') ? j.prog : [], nRes: qtd(j.res), nDev: j.dev.length, nProg: j.prog.length };
  }
  const peixes = G.peixes && {
    saco: G.peixes.saco.map(() => -1),
    descarte: G.peixes.descarte,
    maos: Object.fromEntries(Object.entries(G.peixes.maos).map(([p, m]) => [p, p === playerID || fim ? m : []])),
    nMaos: Object.fromEntries(Object.entries(G.peixes.maos).map(([p, m]) => [p, m.length])),
  };
  // Lances do voto ficam abertos (cartas na mesa, como no manual).
  // Exploradores: terreno encoberto, pilhas de discos e numero do covil fechado nao saem do servidor.
  const ex = G.ex && {
    ...G.ex,
    oculto: {},
    cardumes: Object.fromEntries(Object.entries(G.ex.cardumes).filter(([h]) => G.tiles[Number(h)].t !== 'nevoa')),
    fazendas: Object.fromEntries(Object.entries(G.ex.fazendas).filter(([h]) => G.tiles[Number(h)].t !== 'nevoa')),
    discos: [G.ex.discos[0].map(() => 0), G.ex.discos[1].map(() => 0)] as [number[], number[]],
    fichasCovil: G.ex.fichasCovil.map(() => 0),
    covis: Object.fromEntries(Object.entries(G.ex.covis).map(([h, c]) => [h, c.tomado || fim ? c : { ...c, n: 0 }])),
  };
  return { ...G, ...(ex ? { ex } : {}), ...(peixes ? { peixes } : {}), nevoa: G.nevoa.map(() => ({ t: 'mar' as const, n: 0 })), jog, baralho: G.baralho.map(() => 'vaqueiro' as Carta), decks: { ciencia: G.decks.ciencia.map(() => '?'), comercio: G.decks.comercio.map(() => '?'), politica: G.decks.politica.map(() => '?') } };
}

export const CatanGame: Game<Estado> = {
  name: 'catan',
  setup: ({ ctx, random }, setupData) =>
    criarEstado(ctx.playOrder, lerConfig(setupData, ctx.numPlayers), (a) => random!.Shuffle(a), random!.Die(ctx.numPlayers) - 1),
  moves: moves as any,
  disableUndo: true,
  turn: {
    order: {
      first: ({ G, ctx }) => ctx.playOrder.indexOf(G.p1),
      next: ({ ctx }) => (ctx.playOrderPos + 1) % ctx.numPlayers,
    },
    // Descartes e respostas de troca vem de fora da vez: cada regra confere quem pode.
    activePlayers: { all: Stage.NULL },
  },
  playerView: ({ G, playerID }) => visao(G, playerID),
  endIf: ({ G }) => (G.vencedor ? { winner: G.vencedor } : undefined),
};
