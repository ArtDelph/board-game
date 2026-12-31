// Robo de teste: candidatos e invariantes usados pelas partidas inteiras.
import { expect, it } from 'vitest';
import { jogar } from '../_teste/util';
import { CatanGame } from './game';
import type { Cand, Rng } from '../_teste/util';
import { RECURSOS, geoDe, qtd, type Estado, type Mao } from './estado';
import * as R from './regras';
import * as CK from './cidades';
import * as MB from './mercadores';
import * as EX from './exploradores';

const sortearCartas = (mao: Mao, n: number, r: Rng) => {
  const cartas = r.mistura(Object.entries(mao).flatMap(([k, q]) => Array<string>(q ?? 0).fill(k))).slice(0, n);
  return cartas.reduce<Record<string, number>>((m, k) => ({ ...m, [k]: (m[k] ?? 0) + 1 }), {});
};

export function candidatos(G: Estado, ctx: any, p: string, r: Rng): Cand[][] {
  const vez = ctx.currentPlayer === p;
  const g = geoDe(G);
  if (G.fase === 'ouro') return G.ouro[p] ? [[['escolherOuro', sortearCartas(Object.fromEntries(RECURSOS.map((x) => [x, G.banco[x]])), G.ouro[p], r)]]] : [];
  if (G.ex) return candidatosEP(G, ctx, p, r);
  if (G.fase === 'voto') {
    if (G.voto!.ordem[G.voto!.i] !== p) return [];
    const vagas = [...MB.vagasCamelo(G).keys()];
    const cartas = Object.fromEntries(['la', 'trigo'].map((x) => [x, r.int(Math.min(2, ((G.jog[p].res as Record<string, number>)[x] ?? 0) + 1))]));
    return [[['votar', cartas, vagas[r.int(vagas.length)]]]];
  }
  if (G.fase === 'escolha') return pendentes(G, p, r);
  if (G.fase === 'descarte') return G.descartar[p] ? [[['descartar', sortearCartas(G.jog[p].res, G.descartar[p], r)]]] : [];
  if (!vez) {
    if (G.oferta && !G.oferta.resp[p]) return [[['responder', 'sim'], ['responder', 'nao']]];
    return [];
  }
  if (G.fase === 'inicio') {
    if (G.inicio!.vila === null) return [R.vilasPossiveis(G, p, true).map((v) => ['porVila', v] as Cand)];
    return [g.verts[G.inicio!.vila].arestas.flatMap((e) => [['porEstrada', e], ['porEstrada', e, 'navio']] as Cand[])];
  }
  const cartas: Cand[] = [
    ['jogarCarta', 'vaqueiro'], ['jogarCarta', 'estradas'],
    ['jogarCarta', 'fartura', { rs: sortearCartas(G.banco, 2, r) }],
    ['jogarCarta', 'atravessador', { r: RECURSOS[r.int(5)] }],
  ];
  const ck = CK.ehCK(G) ? cavalaria(G, p, r) : [];
  if (CK.ehCK(G) && G.fase === 'rolar') {
    const d = [1 + r.int(6), 1 + r.int(6)];
    return [G.jog[p].prog.includes('alquimia') && r.r() < 0.5 ? [['jogarProgresso', 'alquimia', { d }]] : [], [['rolar']]];
  }
  const estradas = R.arestasLivres(G, p).map((e) => ['construir', 'estrada', e] as Cand);
  const navios = R.naviosLivres(G, p).map((e) => ['construir', 'navio', e] as Cand);
  if (G.gratis) return [[...estradas, ...navios]];
  const mover: Cand[] = G.fase === 'acao' && r.r() < 0.15 ? R.naviosMoveis(G, p).flatMap((de) => R.destinosDoNavio(G, p, de).slice(0, 4).map((para) => ['moverNavio', de, para] as Cand)) : [];
  if (G.fase === 'onca') {
    const moves: Cand[] = [];
    G.tiles.forEach((t, h) => {
      if (t.t === 'nevoa' || h === (t.t === 'mar' ? G.pirata : G.onca) || (t.t === 'mar' && G.cfg.expansao !== 'mar')) return;
      const v = R.vitimas(G, h, p);
      if (v.length) v.forEach((a) => moves.push(['moverOnca', h, a]));
      else moves.push(['moverOnca', h]);
    });
    return [moves];
  }
  if (G.fase === 'rolar') return [r.r() < 0.3 ? cartas : [], [['rolar']]];
  const vilas = R.vilasPossiveis(G, p).map((v) => ['construir', 'vila', v] as Cand);
  const cidades = Object.keys(G.pv).map((v) => ['construir', 'cidade', Number(v)] as Cand);
  const trocas: Cand[] = RECURSOS.flatMap((a) => RECURSOS.map((b) => ['trocarBanco', a, b] as Cand));
  const ofertas: Cand[] = r.r() < 0.1 && !G.oferta ? [['ofertar', { [RECURSOS[r.int(5)]]: 1 }, { [RECURSOS[r.int(5)]]: 1 }]] : [];
  const fechar: Cand[] = G.oferta ? Object.keys(G.oferta.resp).map((q) => ['fecharTroca', q]) : [];
  if (G.fase === 'encerrar') return [[['passar']]];
  const fichas = G.peixes?.maos[p] ?? [];
  const extras: Cand[] = [
    ...(G.peixes && fichas.length ? (Object.keys(MB.CUSTO_PEIXE) as (keyof typeof MB.CUSTO_PEIXE)[]).map((a) => ['usarPeixe', a, r.mistura(fichas.map((_, i) => i)).slice(0, 1 + r.int(4)), a === 'roubar' ? Object.keys(G.jog)[r.int(G.n)] : RECURSOS[r.int(5)]] as Cand) : []),
    ...(G.pontes ? [...G.pontes.map((e) => ['ponte', e] as Cand), ['gastarMoedas', RECURSOS[r.int(5)]] as Cand, ['comprarMoeda', RECURSOS[r.int(5)]] as Cand] : []),
    ...(G.bota === p ? Object.keys(G.jog).map((q) => ['passarBota', q] as Cand) : []),
  ];
  return [
    r.r() < 0.4 ? extras : [],
    ...ck,
    cidades,
    vilas,
    [...fechar, ...ofertas],
    r.r() < 0.5 ? cartas : [],
    vilas.length ? [] : estradas.length && r.r() < 0.6 ? estradas : [],
    r.r() < 0.6 ? navios : [],
    mover,
    r.r() < 0.6 ? [['comprarCarta']] : [],
    r.r() < 0.7 ? trocas : [],
    [['passar']],
    G.gratis ? [...estradas, ...navios] : [],
  ];
}

/** Escolhas pendentes de Cidades e Cavaleiros. */
function pendentes(G: Estado, p: string, r: Rng): Cand[][] {
  const j = G.jog[p];
  const out: Cand[] = [];
  for (const x of G.pend.filter((i) => i.p === p)) {
    if (x.tipo === 'excesso') out.push(...j.prog.map((c) => ['descartarProgresso', c] as Cand));
    else if (x.tipo === 'saque') out.push(...CK.cidadesSaqueaveis(G, p).map((v) => ['escolher', { v }] as Cand));
    else if (x.tipo === 'sorteado') out.push(...CK.TRILHAS.map((t) => ['escolher', { t }] as Cand));
    else if (x.tipo === 'alfandega') out.push(...CK.MERCADORIAS.map((m) => ['escolher', { m }] as Cand));
    else if (x.tipo === 'dar') out.push(['escolher', { cartas: sortearCartas(j.res, x.n, r) }]);
    else if (x.tipo === 'guilda') out.push(['escolher', { cartas: sortearCartas(G.jog[x.alvo].res, Math.min(2, qtd(G.jog[x.alvo].res)), r) }]);
    else if (x.tipo === 'espiar') out.push(...G.jog[x.alvo].prog.map((carta) => ['escolher', { carta }] as Cand));
    else out.push(...geoDe(G).verts.map((_, v) => ['escolher', { v }] as Cand));
  }
  return out.length ? [r.mistura(out)] : [];
}

/** Construcoes, cavaleiros e cartas de progresso (camadas de prioridade). */
function cavalaria(G: Estado, p: string, r: Rng): Cand[][] {
  if (G.fase !== 'acao') return [];
  const j = G.jog[p];
  const meus = Object.keys(G.cav).map(Number).filter((v) => G.cav[v].p === p);
  const um = <T,>(a: T[]) => a[r.int(a.length || 1)];
  const cidades = CK.cidadesLivres(G, p);
  const melhorias: Cand[] = CK.TRILHAS.flatMap((t) => [['melhorar', t], ['melhorar', t, um(cidades)], ['melhorar', t, um(cidades), true]] as Cand[]);
  const carta = um(j.prog);
  const arg = carta && {
    r: um([...CK.chavesDe(G)]), h: carta === 'mascate' ? um(CK.hexesDoMascate(G, p)) : um(CK.trocaveis(G)), h2: um(CK.trocaveis(G)),
    v: carta === 'ferraria' ? um(meus) : carta === 'intriga' ? um(CK.intrigaveis(G, p)) : um(Object.keys(G.pv).map(Number)),
    e: um(CK.estradasAbertas(G)), alvo: um(Object.keys(G.jog).filter((q) => q !== p)),
  };
  const agir: Cand[] = meus.flatMap((v) => [
    ...(CK.podeAfugentar(G, p, v) ? [['afugentar', v] as Cand] : []),
    ...(CK.podeAgir(G, p, v) && r.r() < 0.2 ? CK.destinos(G, p, v).slice(0, 3).map((w) => ['moverCavaleiro', v, w] as Cand) : []),
  ]);
  if (G.gratis) return [];
  return [
    j.prog.length > 4 ? j.prog.map((c) => ['descartarProgresso', c] as Cand) : [],
    r.r() < 0.6 && carta ? [['jogarProgresso', carta, arg]] : [],
    r.r() < 0.8 ? melhorias : [],
    r.r() < 0.5 ? meus.map((v) => ['ativar', v] as Cand) : [],
    r.r() < 0.3 ? CK.vagasCavaleiro(G, p).map((v) => ['recrutar', v] as Cand) : [],
    r.r() < 0.3 ? meus.map((v) => ['promover', v] as Cand) : [],
    r.r() < 0.2 ? Object.keys(G.pv).map((v) => ['muralha', Number(v)] as Cand) : [],
    agir,
  ];
}

function candidatosEP(G: Estado, ctx: any, p: string, r: Rng): Cand[][] {
  const x = G.ex!;
  const vez = p === ctx.currentPlayer;
  const rec = () => RECURSOS[r.int(5)];
  if (G.fase === 'descarte') {
    if (!G.descartar[p]) return [];
    const cartas = r.mistura(RECURSOS.flatMap((k) => Array(G.jog[p].res[k] ?? 0).fill(k))).slice(0, G.descartar[p]);
    const mao: Record<string, number> = {};
    for (const k of cartas) mao[k] = (mao[k] ?? 0) + 1;
    return [[['exDescartar', mao]]];
  }
  if (!vez) return x.oferta ? [[['exAceitar']]] : [];
  if (G.fase === 'inicio') {
    const l = EX.locaisIniciais(G, p);
    return [(l.v ?? l.e)!.map((i) => ['exInicial', i])];
  }
  if (G.fase === 'rolar') return [[['exRolar']]];
  if (G.fase === 'onca') return [EX.locaisPirata(G).flatMap((h) => { const v = EX.vitimasPirata(G, h, p); return v.length ? v.map((a) => ['exPirata', h, a] as Cand) : [['exPirata', h] as Cand]; })];
  const meus = EX.meusNavios(G, p);
  const portos = EX.portosDe(G, p);
  if (G.fase === 'acao') {
    const vilas = Object.entries(G.pv).filter(([, c]) => c.p === p && c.k === 'vila').map(([v]) => Number(v));
    const obras: Cand[] = [
      ...EX.vilasLivresEP(G, p).map((v) => ['exConstruir', 'vila', v] as Cand),
      ...vilas.map((v) => ['exConstruir', 'porto', v] as Cand),
      ...EX.locaisNavio(G, p).map((e) => ['exNavio', e, meus[0]?.id] as Cand),
      ...portos.flatMap((v) => [['exPeca', 'colono', { v }], ['exPeca', 'tripulante', { v }], ['exPeca', 'tripulante', { v }, 0]] as Cand[]),
      ...meus.flatMap((n) => [['exPeca', 'colono', { navio: n.id }], ['exPeca', 'tripulante', { navio: n.id }]] as Cand[]),
    ];
    const estradas = EX.estradasLivresEP(G, p).map((e) => ['exConstruir', 'estrada', e] as Cand);
    return [
      r.r() < 0.6 ? obras : [],
      r.r() < 0.3 ? estradas : [],
      r.r() < 0.3 ? [['exReserva', rec(), r.r() < 0.3 ? 'ouro' : rec()], ['exComprar', rec()], ['exOuroRapido', rec()], ['exPropor', { [rec()]: 1 }, { ouro: 1 }], ...Object.keys(G.jog).map((q) => ['exFechar', q] as Cand)] : [],
      [['exMovimento']],
    ];
  }
  // Movimento.
  const feitos: Cand[] = [];
  const andar: Cand[] = [];
  for (const n of meus) {
    feitos.push(
      ['exEntregar', n.id], ['exPescar', n.id],
      ...EX.locaisDesembarque(G, n).map((v) => ['exDesembarcar', n.id, v] as Cand),
      ...EX.covisAoAlcance(G, n).map((h) => ['exAtacar', n.id, h] as Cand),
      ...EX.tripulantesParaRecolher(G, n).map((h) => ['exRecolher', n.id, h] as Cand),
      ...EX.fazendasAoAlcance(G, n).map((h) => ['exEspeciaria', n.id, h] as Cand),
      ...EX.portosDoNavio(G, n).flatMap((v) => (x.carga[v]?.length ? [['exCarregar', n.id, v, [0], []] as Cand] : [])),
    );
    if (EX.prontoParaExpulsar(G, n)) feitos.push(['exExpulsar', n.id]);
    // O robo ruma para nevoa, covil, aldeia ou Conselho quando pode.
    const g = geoDe(G);
    const interesse = (e: number) => EX.vertsDaAresta(G, e).some((v) => g.verts[v].hexes.some((h) => G.tiles[h].t === 'nevoa' || (x.covis[h] && !x.covis[h].tomado) || x.fardos.includes(h) || h === x.conselho));
    const ds = [...EX.destinos(G, n).keys()];
    const bons = ds.filter(interesse);
    for (const e of bons.length && r.r() < 0.8 ? bons : ds) andar.push(['exNavegar', n.id, e]);
    if (r.r() < 0.05) andar.push(['exAcelerar', n.id]);
  }
  return [r.r() < 0.8 ? feitos.filter((c) => c[0] !== 'exCarregar' || r.r() < 0.2) : [], r.r() < 0.3 ? [['exRolarPeixe']] : [], r.r() < 0.85 ? andar : [], [['exPassar']]];
}

export function checar(G: Estado) {
  if (G.ex) {
    const x = G.ex;
    for (const [p, j] of Object.entries(G.jog)) {
      expect(x.ouro[p]).toBeGreaterThanOrEqual(0);
      const meus = x.navios.filter((n) => n.p === p);
      expect(j.estoque.navio + meus.length).toBe(3);
      const vs = Object.values(G.pv).filter((c) => c.p === p);
      expect(j.estoque.cidade + vs.filter((c) => c.k === 'cidade').length).toBe(4);
      expect(j.estoque.vila + vs.filter((c) => c.k === 'vila').length).toBe(5);
      const cargas = [...meus.map((n) => n.carga), ...Object.entries(x.carga).filter(([v]) => G.pv[Number(v)]?.p === p).map(([, c]) => c)];
      for (const c of cargas) expect(EX.cabe(c)).toBe(true);
      const conta = (k: string) => cargas.flat().filter((y) => y === k).length;
      expect(x.estoque[p].colono + conta('colono')).toBe(2);
      expect(x.estoque[p].tripulante + conta('tripulante') + Object.values(x.covis).reduce((s, c) => s + (c.trip[p] ?? 0), 0) + Object.values(x.fazendas).filter((f) => f.quem.includes(p)).length).toBe(9);
    }
    for (const k of RECURSOS) expect((G.banco[k] ?? 0) + Object.values(G.jog).reduce((s, j) => s + (j.res[k] ?? 0), 0)).toBe(19);
    return;
  }
  for (const r of CK.chavesDe(G)) {
    const nasMaos = Object.values(G.jog).reduce((s, j) => s + (j.res[r] ?? 0), 0);
    const total = (CK.MERCADORIAS as readonly string[]).includes(r) ? (G.n > 4 ? 18 : 12) : G.n > 4 ? 24 : 19;
    expect(nasMaos + (G.banco[r] ?? 0)).toBe(total);
    for (const j of Object.values(G.jog)) expect(j.res[r] ?? 0).toBeGreaterThanOrEqual(0);
  }
  if (G.peixes) {
    const nas = [...G.peixes.saco, ...G.peixes.descarte, ...Object.values(G.peixes.maos).flat()];
    expect(nas.length + (G.bota ? 1 : 0)).toBe(30);
  }
  for (const [p, j] of Object.entries(G.jog)) {
    const nas = (k: string) => Object.values(G.pv).filter((c) => c.p === p && c.k === k).length;
    const tombadas = Object.values(G.pv).filter((c) => c.p === p && c.tombada).length;
    expect(j.estoque.vila + nas('vila') - tombadas).toBe(5);
    expect(j.estoque.cidade + nas('cidade') + tombadas).toBe(4);
    for (const n of [1, 2, 3]) expect(Object.values(G.cav).filter((k) => k.p === p && k.n === n).length).toBeLessThanOrEqual(2);
    expect(j.estoque.estrada + Object.values(G.pa).filter((a) => a.p === p && a.k === 'estrada').length).toBe(15);
    expect(j.estoque.navio + Object.values(G.pa).filter((a) => a.p === p && a.k === 'navio').length).toBe(G.cfg.expansao === 'mar' ? 15 : 0);
  }
}

export function visao(v: Estado, G: Estado, p: string | null) {
  if (G.vencedor) return;
  for (const [q, j] of Object.entries(v.jog)) {
    if (q === p) continue;
    const vendo = (tipo: string) => G.pend.some((x) => x.p === p && x.tipo === tipo && 'alvo' in x && x.alvo === q);
    if (!vendo('guilda')) expect(qtd(j.res)).toBe(0);
    if (!vendo('espiar')) expect(j.prog.length).toBe(0);
    expect(j.dev.length).toBe(0);
    expect(j.nRes).toBe(qtd(G.jog[q].res));
  }
}

/** Partidas inteiras de um cenario (um arquivo por cenario, para rodarem em paralelo). */
export function partidasDe(setup: Record<string, unknown>, semente: string, mesas: number[]) {
  for (const n of mesas) {
    it.concurrent(`${semente}, ${n} jogadores`, () => {
      const r = jogar({ game: CatanGame, n, seed: semente, setup, candidatos, checar, visao, limite: 20000 });
      expect(r.ctx.gameover?.winner).toBeDefined();
    }, 420_000);
  }
}
