// Apoio dos testes: cena montada a mao e um robo que joga partidas inteiras.
import { cena, type Cand, type Rng } from '../_teste/util';
import { BangGame, type BangState } from './game';
import { acoes, completa, type Acao, type Valores } from './acoes';
import { CARTAS, tipoDe, type Carta } from './cartas';
import { alvosEq, OPCOES_EQ, tipoEq } from './ouro';
import { escapes } from './vale';
import { ARMAS, cargasEm, comVaga, fontes, totalCargas } from './perigo';
import { alvosDe, barris, efeitoDe, leitoServe, errouDe, limiteMao, podeJogar, raizPode, respondeTiro, valeTiro, vivos } from './motor';

/** Preenche os campos; como um campo pode depender de outro, repete ate estabilizar. */
export function preencher(a: Acao, r: Rng): Valores | null {
  const v: Valores = {};
  for (let volta = 0; volta < 6; volta++) {
    for (const c of a.campos(v)) {
      if (v[c.id] && v[c.id].every((x) => c.opcoes.some((o) => o.v === x)) && v[c.id].length >= c.min) continue;
      const todas = c.opcoes.flatMap((o) => Array.from({ length: o.vezes ?? 1 }, () => o.v));
      const max = Math.min(c.max, todas.length);
      if (max < c.min) return null;
      v[c.id] = r.mistura(todas).slice(0, c.min + r.int(max - c.min + 1));
    }
    if (completa(a, v)) return v;
  }
  return null;
}

/** Jogadas do trem, tiradas dos mesmos formularios da tela. */
function doTrem(G: BangState, p: string, r: Rng): Cand[] {
  return r.mistura(acoes(G, p, String)).flatMap((a): Cand[] => {
    if (a.id === 'encerrar') return [];
    const v = preencher(a, r);
    return v ? [a.enviar(v) as Cand] : [];
  });
}
const TAREFAS_TREM = ['identidade', 'algemas', 'claus', 'capolinea', 'sombrio', 'mapa', 'assalto', 'circo', 'salao', 'correio'];

let seq = 0;
/** Carta avulsa para montar cenas: k('tiro'), k('tiro', '5H'). */
export const k = (tipo: string, vn = '5D'): Carta => `${tipo}.${vn}.t${seq++}`;

export interface Cena {
  n?: number;
  maos?: Carta[][];
  mesas?: Carta[][];
  pessoas?: string[];
  papeis?: BangState['jog'][string]['papel'][];
  vidas?: number[];
  /** Topo do monte = fim do array. */
  baralho?: Carta[];
  descarte?: Carta[];
  setup?: unknown;
  extra?: (G: BangState) => void;
}
/** Vez do jogador 0 (Xerife), sem poderes a menos que pedidos. */
export function mesa({ n = 4, maos = [], mesas = [], pessoas = [], papeis, vidas = [], baralho, descarte = [], setup, extra }: Cena) {
  const padrao = ['xerife', 'renegado', 'foradalei', 'foradalei', 'ajudante', 'foradalei', 'ajudante', 'renegado'] as const;
  return cena(BangGame, n, (G: BangState) => {
    for (let i = 0; i < n; i++) {
      const j = G.jog[String(i)];
      j.pessoa = pessoas[i] ?? 'ninguem';
      j.papel = papeis?.[i] ?? padrao[i];
      j.mao = [...(maos[i] ?? [])];
      j.mesa = [...(mesas[i] ?? [])];
      j.max = 4;
      j.vida = vidas[i] ?? 4;
      j.vivo = j.vida > 0;
    }
    G.trio = null;
    G.baralho = baralho ? [...baralho] : Array.from({ length: 20 }, () => k('errou', '2C'));
    G.descarte = [...descarte];
    G.vez = '0';
    G.tiros = 0;
    G.vencedor = null;
    G.pilha = [{ k: 'jogar', p: '0', espera: '0' }];
    extra?.(G);
  }, setup);
}

const um_de = <T>(r: Rng, a: T[]): T => a[r.int(a.length)];
const pares = <T>(a: T[]): T[][] => a.flatMap((x, i) => a.slice(i + 1).map((y) => [x, y]));

export function candidatos(G: BangState, _ctx: unknown, p: string, r: Rng): Cand[][] {
  const t = G.pilha[G.pilha.length - 1];
  const j = G.jog[p];
  const dois = () => r.mistura(j.mao).slice(0, 2);
  const extras: Cand[] = raizPode(G, p) && r.r() < 0.1 ? [['poder', { nome: 'raiz', cartas: dois() }]] : [];
  if (G.wws === 'gag' && r.r() < 0.05) extras.push(['falar']);
  if (!t || t.espera !== p) return extras.length ? [extras] : [];
  const resp = (x: object): Cand => ['responder', x];
  const errou = errouDe(G, p).map((c) => resp({ cartas: [c] }));
  const um = j.mao.map((c) => resp({ cartas: [c] }));
  /** Ate `n` cargas, sorteadas entre as que ele tem. */
  const cargas = (n: number) => r.mistura(fontes(G, p).flatMap((f) => Array.from({ length: cargasEm(G, p, f) }, () => f))).slice(0, n);
  const agacha = errouDe(G, p).filter((c) => tipoDe(c) === 'agacha' && totalCargas(G, p) >= 2).map((c) => resp({ cartas: [c], pagar: cargas(2) }));
  if (['tiro', 'roleta', 'ricochete'].includes(t.k) && agacha.length && r.r() < 0.5) return [agacha];
  if (TAREFAS_TREM.includes(t.k)) return [doTrem(G, p, r)];
  // poderes e cartas do trem (e o desvio do Ivo) saem dos formularios
  const trem = (G.trem || G.exp.includes('promo')) && (t.k === 'jogar' || t.k === 'tiro' || t.k === 'exige') && r.r() < 0.4 ? doTrem(G, p, r) : [];
  if (trem.length) return [trem, ...candidatos({ ...G, trem: null, exp: G.exp.filter((e) => e !== 'promo') }, _ctx, p, r)];
  switch (t.k) {
    case 'sorte':
      if (t.modo === 'escolher') return [(t.viradas as Carta[]).map((c) => resp({ cartas: [c] }))];
      return [[resp({ op: 'repetir' }), resp({ op: 'nao' })]];
    case 'abigail':
      return [[resp({ op: 'ignorar' }), resp({ op: 'nao' })]];
    case 'espolio':
      return [[resp({ cartas: r.mistura(t.cartas as Carta[]).slice(0, r.int(t.cartas.length + 1)) })]];
    case 'partilha':
      return [[resp({ op: 'mao' }), ...(t.cartas as Carta[]).map((c) => resp({ cartas: [c] }))]];
    case 'carregar':
      return [[resp({ cartas: r.mistura(comVaga(G, p)).slice(0, t.n) }), resp({ cartas: [] })]];
    case 'pregador':
    case 'pederneira':
      return [[resp({ cartas: cargas(2) }), resp({ op: 'nao' })]];
    case 'bomba':
      return [vivos(G).map((alvo) => resp({ alvo }))];
    case 'escapar':
      return [[...escapes(G, p).map((c) => resp({ cartas: [c] })), resp({ op: 'levar' })]];
    case 'salvo':
      return [[...um.map((x: any) => ['responder', { ...x[1], op: 'monte' }]), ...um.map((x: any) => ['responder', { ...x[1], op: 'mao' }]), resp({ op: 'nao' })]];
    case 'limonada':
      return [[...um, resp({ op: 'nao' })]];
    case 'escopeta':
    case 'ventania':
    case 'poquer':
      return [um];
    case 'bandoleiros':
      return [[resp({ cartas: dois() }), resp({ op: 'levar' })]];
    case 'poquerLevar':
      return [[resp({ cartas: (t.cartas as Carta[]).slice(0, 2) }), resp({ cartas: [] })]];
    case 'josias': {
      const tipo = tipoEq(t.equip);
      const comos = OPCOES_EQ[tipo] ?? [undefined];
      return [comos.flatMap((op) => [resp({ op }), ...vivos(G).flatMap((alvo) => [resp({ op, alvo }), resp({ op, alvo, item: 'mao' }), ...G.jog[alvo].mesa.map((item) => resp({ op, alvo, item }))])]), [resp({ op: 'nao' })]];
    }
    case 'gregorio':
      return [[resp({ op: 'manter' }), resp({ op: 'trocar' })]];
    case 'youl':
      return [j.mao.map((c) => resp({ cartas: [c] }))];
    case 'inicio':
      return [[...G.ordem.map((alvo) => resp({ alvo })), resp({ op: 'nao' })]];
    case 'fimCompra':
      if (t.modo === 'poupanca') return [j.mao.map((c) => resp({ cartas: [c] }))];
      return [[resp({ cartas: r.mistura(j.mao).slice(0, r.int(j.mao.length + 1)) }), resp({ cartas: [] })]];
    case 'ferraz':
      return [j.mesa.map((c) => resp({ cartas: [c] }))];
    case 'roleta':
    case 'ricochete':
      return [errou, [resp({ op: 'levar' })]];
    case 'compra':
      if (t.modo === 'evelina') return [[resp({ cartas: [] }), ...vivos(G).map((q) => resp({ cartas: [q] }))]];
      if (t.modo === 'dita') return [pares(t.cartas as Carta[]).map((cs) => resp({ cartas: cs })), (t.cartas as Carta[]).map((c) => resp({ cartas: [c] })), [resp({ cartas: t.cartas })]];
      return [[
        ...G.ordem.map((alvo) => resp({ alvo })),
        ...G.ordem.flatMap((alvo) => G.jog[alvo].mesa.map((c) => resp({ alvo, cartas: [c] }))),
        ...['monte', 'descarte', 'pular', 'comprar', 'vermelho', 'preto', 'parar'].map((op) => resp({ op })),
      ]];
    case 'vera':
      return [G.ordem.map((alvo) => resp({ alvo }))];
    case 'jogar': {
      /** Pancadaria: o que sai de cada um, sorteado. */
      const qualquer = () => Object.fromEntries(vivos(G).map((q) => [q, r.mistura([...(G.jog[q].mao.length ? ['mao'] : []), ...G.jog[q].mesa])[0]]));
      const jogadas: Cand[] = [...j.mao, ...j.mesa].filter((c) => podeJogar(G, p, c)).flatMap((c): Cand[] => {
        const custo = efeitoDe(G, p, c)?.custo ? r.mistura(j.mao.filter((x) => x !== c))[0] : undefined;
        const alvos = alvosDe(G, p, c);
        if (!alvos) return [['jogar', c, { custo, itens: qualquer() }]];
        const faz = efeitoDe(G, p, c)?.faz;
        if (faz !== 'pegar' && faz !== 'largar') return alvos.map((alvo) => ['jogar', c, { alvo, custo }]);
        return alvos.flatMap((alvo) => [
          ...(G.jog[alvo].mao.length ? [['jogar', c, { alvo, custo, item: 'mao' }] as Cand] : []),
          ...G.jog[alvo].mesa.map((item): Cand => ['jogar', c, { alvo, custo, item }]),
        ]);
      });
      const poderes: Cand[] = r.r() < 0.3 ? [
        ['poder', { nome: 'sangue' }],
        ...j.mao.map((c): Cand => ['poder', { nome: 'ferreiro', cartas: [c] }]),
        ...vivos(G).map((alvo): Cand => ['poder', { nome: 'gatilho', alvo, cartas: dois() }]),
      ] : [];
      if (r.r() < 0.3) {
        const tiros = j.mao.filter((c) => valeTiro(G, p, c));
        for (const alvo of vivos(G)) {
          if (tiros.length > 1) poderes.push(['poder', { nome: 'franco', alvo, cartas: tiros.slice(0, 2) }]);
          if (tiros.length) for (const item of G.jog[alvo].mesa) poderes.push(['poder', { nome: 'ricochete', alvo, item, cartas: [tiros[0]] }]);
        }
      }
      for (const c of [...jogadas]) {
        const [, carta, uso] = c as [string, Carta, any];
        const mira = j.mao.find((x) => tipoDe(x) === 'mira' && x !== carta);
        if (mira && uso?.alvo) jogadas.push(['jogar', carta, { ...uso, mira }]);
        if (tipoDe(carta) === 'leque') for (const alvo2 of vivos(G)) jogadas.push(['jogar', carta, { ...uso, alvo2 }]);
      }
      if (G.exp.includes('perigo')) {
        for (const c of [...jogadas]) {
          const [, carta, uso] = c as [string, Carta, any];
          const ef = CARTAS[tipoDe(carta)].ef;
          if (j.mesa.some((x) => tipoDe(x) in ARMAS)) jogadas.push(['jogar', carta, { ...uso, arma: true }]);
          if (ef?.faz !== 'perigo') continue;
          const vez = ef.cubos && totalCargas(G, p) >= ef.cubos ? 1 : 0;
          const pagar = vez ? cargas(ef.cubos!) : undefined;
          const extra = vez && (ef.qual === 'flecha' || ef.qual === 'rapido') ? [um_de(r, vivos(G).filter((q) => q !== p && q !== uso?.alvo))].filter(Boolean) : undefined;
          jogadas.push(['jogar', carta, { ...uso, pagar, alvos: extra }]);
          if (ef.qual === 'india') for (const alvo of vivos(G)) for (const item of G.jog[alvo].mesa) jogadas.push(['jogar', carta, { alvo, item, pagar }]);
        }
        for (const c of j.mao) if (CARTAS[tipoDe(c)].ef?.faz === 'perigo') jogadas.push(['jogar', c, {}]);
        for (const c of j.mesa) for (const alvo of vivos(G)) {
          const item = G.jog[alvo].mesa.length ? um_de(r, G.jog[alvo].mesa) : undefined;
          poderes.push(['poder', { nome: 'laranja', cartas: [c], alvo, item }]);
        }
        for (const c of j.mao) poderes.push(['poder', { nome: 'tonho', cartas: [c], item: um_de(r, fontes(G, p)) }]);
        for (const alvo of vivos(G)) {
          poderes.push(['poder', { nome: 'chico', alvo, item: um_de(r, fontes(G, alvo)) }]);
          poderes.push(['poder', { nome: 'mexica', alvo, cartas: cargas(2) }]);
        }
        if (j.mesa.length) poderes.push(['poder', { nome: 'ringo', cartas: [um_de(r, j.mesa)] }]);
      }
      if (j.mesa.some((c) => tipoDe(c) === 'duplo')) for (const c of j.mao) for (const alvo of vivos(G)) jogadas.push(['jogar', c, { alvo, comoTiro: true }]);
      if (r.r() < 0.3) for (const c of j.mao) {
        poderes.push(['poder', { nome: 'rajada', cartas: [c] }]);
        for (const alvo of vivos(G)) poderes.push(['poder', { nome: 'flora', alvo, cartas: [c] }]);
      }
      // Lei do Oeste: a carta obrigada pode pedir escolhas que so o formulario monta
      if (G.obrigado) jogadas.push(...doTrem(G, p, r));
      if (G.wws === 'acerto') for (const c of j.mao) for (const alvo of vivos(G)) jogadas.push(['jogar', c, { alvo, comoTiro: true }]);
      if (r.r() < 0.3) {
        const tipos = Object.keys(CARTAS);
        for (const alvo of vivos(G)) {
          for (const c of j.mao) poderes.push(['poder', { nome: 'flint', alvo, cartas: [c] }]);
          const tipo = tipos[r.int(tipos.length)];
          for (const alvo2 of vivos(G)) poderes.push(['poder', { nome: 'furia', alvo, tipo, alvo2, item: 'mao', itens: qualquer() }]);
        }
        const tiro = j.mao.find((c) => valeTiro(G, p, c));
        if (tiro && G.marrom) for (const alvo of [undefined, ...vivos(G)]) poderes.push(['poder', { nome: 'repique', alvo, cartas: [tiro], item: 'mao', itens: qualquer() }]);
        poderes.push(['poder', { nome: 'troca' }]);
      }
      if (G.ouro && r.r() < 0.5) {
        for (const equip of G.mercado) {
          const tipo = tipoEq(equip);
          for (const como of OPCOES_EQ[tipo] ?? [undefined]) for (const alvo of alvosEq(G, p, tipo, como) ?? [undefined]) {
            poderes.push(['poder', { nome: 'comprarEq', equip, tipo: como, alvo, item: alvo && G.jog[alvo].mao.length ? 'mao' : alvo ? G.jog[alvo].mesa[0] : undefined }]);
          }
        }
        for (const alvo of vivos(G)) {
          for (const equip of G.jog[alvo].equip ?? []) poderes.push(['poder', { nome: 'tirarEq', alvo, equip }]);
          poderes.push(['poder', { nome: 'pepita', alvo }]);
        }
        for (const c of j.mao) poderes.push(['poder', { nome: 'cervejaOuro', cartas: [c] }]);
        for (const nome of ['josias', 'cascavel', 'bateia', 'alforje']) poderes.push(['poder', { nome }]);
      }
      return [[...jogadas, ...poderes, ...extras, ...(r.r() < 0.3 ? [['encerrar'] as Cand] : [])], [['encerrar']]];
    }
    case 'tiro':
    case 'exige': {
      const servem = t.k === 'tiro' ? errouDe(G, p) : j.mao.filter((c) => respondeTiro(G, p, c));
      const barril = t.k === 'tiro' ? barris(G, p).filter((f) => !t.usados?.includes(f)).map((f) => resp({ op: f })) : [];
      const leito = t.k === 'exige' ? leitoServe(G, p).map((c) => resp({ op: 'leito', cartas: [c] })) : [];
      return [[...servem.map((c) => resp({ cartas: [c] })), ...barril, ...leito, ...extras], [resp({ op: 'levar' })]];
    }
    case 'morrendo':
      return [[['poder', { nome: 'alforje' }], ...j.mao.map((c) => resp({ cartas: [c] })), ...(raizPode(G, p) ? [resp({ op: 'raiz', cartas: r.mistura(j.mao).slice(0, 2) })] : [])], [resp({ op: 'levar' })]];
    case 'descartar':
      return [[resp({ cartas: r.mistura(j.mao).slice(0, j.mao.length - limiteMao(G, p)) })]];
    case 'loja':
      return [(t.cartas as Carta[]).map((c) => resp({ cartas: [c] }))];
    default:
      return [];
  }
}

export const todosEquipsEm = (G: BangState): string[] => [
  ...G.mercado, ...G.equipMonte, ...G.equipDescarte,
  ...G.ordem.flatMap((p) => G.jog[p].equip ?? []),
  ...G.pilha.flatMap((t) => (t.k === 'josias' ? [t.equip as string] : [])),
];

export const todasCartas = (G: BangState): Carta[] => [
  ...G.baralho, ...G.descarte,
  ...G.ordem.flatMap((p) => [...G.jog[p].mao, ...G.jog[p].mesa]),
  ...G.pilha.flatMap((t) => (t.k !== 'compra' || t.modo === 'dita' ? (t.cartas as Carta[] | undefined) ?? [] : [])),
  ...Object.values(G.retidas).flat(),
];
