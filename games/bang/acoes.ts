// Tudo que um jogador pode escolher vira um "formulario": a tela desenha e os testes preenchem.
// Nao decide regra nenhuma: quem valida e o motor.
import { CARTAS, defDe, ehAzul, rotulo, tipoDe, type Carta } from './cartas';
import {
  alcance, alvosDe, distancia, efeitoDe, ehTiro, errouDe, limiteMao, naipe, podeJogar, quantasCompra, raizPode,
  algemado, barris, imune, leitoServe, mesaVale, respondeTiro, SORTES, temCarta, valeTiro, valorCerveja, vivos, tem, type BangState, type Tarefa,
} from './motor';
import { alvosEq, EQUIPS, OPCOES_EQ, preco, temEq, tipoEq, type Como } from './ouro';
import { escapes } from './vale';
import { armaPerigo, cargasEm, comVaga, fontes, totalCargas } from './perigo';
import { alvosVagao, ATIVOS, aVenda, ESTACOES, podeComprarVagao, podeDesviar, reservado, temVagao } from './trem';
import { PESSOAS } from './pessoas';

export interface Opcao { v: string; rotulo: string; carta?: Carta; /** Quantas vezes pode repetir (cargas). */ vezes?: number }
export interface Campo { id: string; rotulo: string; opcoes: Opcao[]; min: number; max: number }
export type Valores = Record<string, string[]>;
export interface Acao {
  id: string;
  rotulo: string;
  /** Aparece quando esta carta e tocada. */
  carta?: Carta;
  campos: (v: Valores) => Campo[];
  enviar: (v: Valores) => [string, ...unknown[]];
}
export type Nome = (p: string) => string;

export const nomeDe = (c: Carta) => `${defDe(c).nome} ${rotulo(c)}`;
const cartas = (cs: Carta[]): Opcao[] => cs.map((c) => ({ v: c, rotulo: nomeDe(c), carta: c }));
const um = (id: string, rotulo: string, opcoes: Opcao[]): Campo => ({ id, rotulo, opcoes, min: 1, max: 1 });
const talvez = (id: string, rotulo: string, opcoes: Opcao[]): Campo => ({ id, rotulo, opcoes, min: 0, max: 1 });
const varios = (id: string, rotulo: string, opcoes: Opcao[], min: number, max: number): Campo => ({ id, rotulo, opcoes, min, max });

export const completa = (a: Acao, v: Valores) => a.campos(v).every((c) => {
  const n = v[c.id]?.length ?? 0;
  return n >= c.min && n <= c.max && (v[c.id] ?? []).every((x) => c.opcoes.some((o) => o.v === x));
});

const fixo = (id: string, rotulo: string, ...move: [string, ...unknown[]]): Acao => ({ id, rotulo, campos: () => [], enviar: () => move });
const resp = (id: string, rotulo: string, r: object) => fixo(id, rotulo, 'responder', r);

/** Cargas como opcoes repetiveis: 'eu' e cada carta laranja. */
function cargas(G: BangState, p: string, id: string, rot: string, min: number, max: number): Campo {
  const opcoes = fontes(G, p).filter((f) => cargasEm(G, p, f) > 0)
    .map((f): Opcao => ({ v: f, rotulo: f === 'eu' ? 'do personagem' : nomeDe(f), vezes: cargasEm(G, p, f) }));
  return varios(id, rot, opcoes, min, max);
}

/** Alguma acao de `p` agora? */
export function acoes(G: BangState, p: string, nome: Nome): Acao[] {
  const j = G.jog[p];
  if (!j || G.vencedor) return [];
  const t = G.pilha[G.pilha.length - 1];
  const extra: Acao[] = [];
  if (raizPode(G, p) && t?.espera !== p) extra.push(raizAcao(G, p, 'poder'));
  if (!t || t.espera !== p) return extra;
  if (t.k === 'jogar') return [...jogadas(G, p, nome), ...poderes(G, p, nome), fixo('encerrar', 'Encerrar o turno', 'encerrar')];
  return respostas(G, p, t, nome);
}

function raizAcao(G: BangState, p: string, como: 'poder' | 'responder'): Acao {
  return {
    id: 'raiz', rotulo: 'Descartar 2 e recuperar 1 vida',
    campos: () => [varios('cartas', 'Duas cartas', cartas(G.jog[p].mao), 2, 2)],
    enviar: (v) => (como === 'poder' ? ['poder', { nome: 'raiz', cartas: v.cartas }] : ['responder', { op: 'raiz', cartas: v.cartas }]),
  };
}

const jogadores = (ids: string[], nome: Nome): Opcao[] => ids.map((q) => ({ v: q, rotulo: nome(q) }));
/** Cartas na mesa de `q` e, se `mao`, uma carta ao acaso da mao. */
const itens = (G: BangState, q: string | undefined, mao: boolean): Opcao[] => (q === undefined ? [] : [
  ...(mao && G.jog[q].mao.length ? [{ v: 'mao', rotulo: 'Uma carta da mão (sorteada)' }] : []),
  ...cartas(G.jog[q].mesa),
]);

/** Pancadaria jogada por `p`: um campo por pessoa que tem mais de uma opcao. */
function camposPancada(G: BangState, p: string, c: Carta, nome: Nome, poupa?: string): Campo[] {
  return vivos(G).filter((q) => q !== p && q !== poupa && temCarta(G, q) && !imune(G, q, c))
    .map((q) => um(`item:${q}`, `O que sai de ${nome(q)}`, itens(G, q, true).filter((o) => o.v !== c)))
    .filter((campo) => campo.opcoes.length > 1);
}
const itensDe = (v: Valores) => Object.fromEntries(Object.keys(v).filter((k) => k.startsWith('item:') && v[k][0]).map((k) => [k.slice(5), v[k][0]]));

function jogadas(G: BangState, p: string, nome: Nome): Acao[] {
  const j = G.jog[p];
  const lista: Acao[] = [];
  for (const c of [...j.mao, ...j.mesa]) {
    if (podeJogarCom(G, p, c, false)) lista.push(acaoCarta(G, p, c, false, nome));
    if (j.mao.includes(c) && !ehTiro(G, p, c) && podeJogarCom(G, p, c, true)) lista.push(acaoCarta(G, p, c, true, nome));
  }
  return lista;
}

/** Com o Calibre Cinquenta carregado, um alvo so alcancavel por ele tambem conta. */
function podeJogarCom(G: BangState, p: string, c: Carta, comoTiro: boolean) {
  if (podeJogar(G, p, c, comoTiro)) return true;
  const arma = armaPerigo(G, p);
  if (!arma || tipoDe(arma) !== 'cinquenta' || (!comoTiro && !ehTiro(G, p, c))) return false;
  return vivos(G).some((q) => q !== p && podeJogar({ ...G, anulando: q }, p, c, comoTiro));
}

/** Cartas e efeitos que pegam varias pessoas (Sargento Brasa pode poupar uma). */
const VARIOS_ALVOS = ['rajada', 'emboscada', 'armazem', 'rodada', 'bandoleiros', 'ventania', 'poquer', 'pancadaria', 'procurados', 'ferrugem'];

function acaoCarta(G: BangState, p: string, c: Carta, comoTiro: boolean, nome: Nome): Acao {
  const j = G.jog[p];
  const def = defDe(c);
  if (!comoTiro && tipoDe(c) === 'saco') {
    // o saco vira a carta copiada: o formulario e o dela
    const topo = G.descarte[G.descarte.length - 1];
    const G2 = { ...G, descarte: G.descarte.slice(0, -1), jog: { ...G.jog, [p]: { ...j, mao: [...j.mao.filter((x) => x !== c), topo] } } };
    const a = acaoCarta(G2, p, topo, false, nome);
    return { ...a, id: `carta:${c}`, rotulo: `${def.nome}: ${defDe(topo).nome}`, carta: c, enviar: (v) => { const [m, , uso] = a.enviar(v); return [m, c, uso]; } };
  }
  const praMesa = !comoTiro && def.moldura === 'verde' && j.mao.includes(c);
  const ef = praMesa ? undefined : comoTiro ? CARTAS.tiro.ef : efeitoDe(G, p, c);
  const tiro = ef?.faz === 'tiro' && (comoTiro || ehTiro(G, p, c));
  const arma = tiro ? armaPerigo(G, p) : null;
  const armaVale = arma && (tipoDe(arma) !== 'cano2' || naipe(G, c) === 'D') ? arma : null;
  const usaArma = (v: Valores) => v.arma?.[0] === 'sim';
  const alvosCom = (v: Valores) => {
    if (armaVale && usaArma(v) && tipoDe(armaVale) === 'cinquenta') {
      return vivos(G).filter((q) => alvosDe({ ...G, anulando: q }, p, c, comoTiro)?.includes(q));
    }
    return alvosDe(G, p, c, comoTiro);
  };
  const vezes = (v: Valores) => (ef?.cubos ? Math.floor((v.pagar?.length ?? 0) / ef.cubos) : 0);
  const multi = ef?.qual === 'flecha' || ef?.qual === 'rapido';
  const verbo = praMesa ? 'Pôr na mesa' : comoTiro ? 'Usar como Tiro' : def.moldura === 'verde' ? 'Usar' : 'Jogar';
  return {
    id: `${comoTiro ? 'tiro' : 'carta'}:${c}`,
    rotulo: `${verbo}: ${def.nome}`,
    carta: c,
    campos: (v) => {
      const campos: Campo[] = [];
      const alvo = v.alvo?.[0];
      if (armaVale) campos.push(talvez('arma', `Usar ${defDe(armaVale).nome}?`, [{ v: 'sim', rotulo: 'Sim, pagando a carga' }]));
      const alvos = alvosCom(v);
      if (alvos) campos.push(um('alvo', 'Alvo', jogadores(alvos, nome)));
      if (ef?.faz === 'pegar' || ef?.faz === 'largar') campos.push(um('item', 'O quê', itens(G, alvo, true)));
      if (ef?.faz === 'pancadaria') campos.push(...camposPancada(G, p, c, nome, v.poupa?.[0]));
      if (ef?.qual === 'india') campos.push(um('item', 'Qual carta', itens(G, alvo, false).filter((o) => o.v !== c)));
      if (ef && tem(G, p, 'sargento') && VARIOS_ALVOS.includes(ef.qual ?? ef.faz)) {
        campos.push(talvez('poupa', 'Poupar alguém?', jogadores(vivos(G).filter((q) => q !== p), nome)));
      }
      if (ef?.qual === 'vapor') campos.push(um('item', 'Efeito da locomotiva', [{ v: 'dobro', rotulo: 'Em dobro' }, { v: 'nada', rotulo: 'Anular' }]));
      if (ef?.qual === 'desvio') {
        const meus = j.mesa.filter((meu) => alvo === undefined || G.jog[alvo].mesa.some((dele) => podeDesviar(G, p, alvo, meu, dele)));
        const meu = v.custo?.[0];
        campos.push(um('custo', 'Sua carta', cartas(meus)));
        campos.push(um('item', 'Pela carta', alvo === undefined || meu === undefined ? [] : cartas(G.jog[alvo].mesa.filter((dele) => podeDesviar(G, p, alvo, meu, dele)))));
      }
      if (ef?.qual === 'caixadagua') {
        campos.push(um('item', 'Qual vagão', cartas(G.trem!.vagoes)));
        const quem = v.item?.[0] ? alvosVagao(G, v.item[0]) : null;
        if (quem) campos.push(um('alvo', 'Em quem', jogadores(quem, nome)));
      }
      if (ef?.custo) campos.push(um('custo', 'Descartar junto', cartas(j.mao.filter((x) => x !== c))));
      if (tiro) {
        const miras = j.mao.filter((x) => x !== c && tipoDe(x) === 'mira');
        if (miras.length) campos.push(talvez('mira', 'Juntar uma Mira?', cartas(miras)));
      }
      if (ef?.faz === 'leque' && alvo !== undefined) {
        const vizinhos = vivos(G).filter((q) => q !== p && q !== alvo && distancia(G, alvo, q) <= 1);
        if (vizinhos.length) campos.push(um('alvo2', 'Segundo alvo', jogadores(vizinhos, nome)));
      }
      if (ef?.cubos && totalCargas(G, p) >= ef.cubos) {
        const unica = ef.qual === 'india';
        campos.push(cargas(G, p, 'pagar', `Melhorar (${ef.cubos} carga${ef.cubos > 1 ? 's' : ''} cada vez)`, 0, unica ? ef.cubos : totalCargas(G, p)));
      }
      if (multi && vezes(v) > 0) {
        const outros = vivos(G).filter((q) => q !== p && q !== alvo && (ef!.qual === 'flecha' || distancia(G, p, q) <= alcance(G, p)));
        campos.push(varios('alvos', 'Outros alvos', jogadores(outros, nome), vezes(v), vezes(v)));
      }
      return campos;
    },
    enviar: (v) => {
      const uso: Record<string, unknown> = {};
      for (const k of ['alvo', 'item', 'custo', 'mira', 'alvo2', 'poupa'] as const) if (v[k]?.[0] !== undefined) uso[k] = v[k][0];
      if (v.pagar?.length) uso.pagar = v.pagar;
      if (v.alvos?.length) uso.alvos = v.alvos;
      if (usaArma(v)) uso.arma = true;
      if (comoTiro) uso.comoTiro = true;
      if (ef?.faz === 'pancadaria') uso.itens = itensDe(v);
      return ['jogar', c, uso];
    },
  };
}

function poderes(G: BangState, p: string, nome: Nome): Acao[] {
  const j = G.jog[p];
  const L: Acao[] = [];
  const outros = vivos(G).filter((q) => q !== p);
  const perto = outros.filter((q) => distancia(G, p, q) <= alcance(G, p));
  const tiros = j.mao.filter((c) => valeTiro(G, p, c));
  const poder = (id: string, rotulo: string, campos: (v: Valores) => Campo[], dados: (v: Valores) => object = () => ({}), carta?: Carta) =>
    L.push({ id, rotulo, carta, campos, enviar: (v) => ['poder', { nome: id.split(':')[0], ...dados(v) }] });
  const uma = (q: string) => tem(G, p, q) && !G.usos[q];
  const alvoE = (v: Valores) => ({ alvo: v.alvo?.[0], cartas: v.cartas });

  if (raizPode(G, p)) L.push(raizAcao(G, p, 'poder'));
  if (uma('flora')) {
    const paus = j.mao.filter((c) => naipe(G, c) === 'C');
    if (paus.length && perto.length) poder('flora', 'Flora: paus como Tiro', () => [um('cartas', 'Carta de paus', cartas(paus)), um('alvo', 'Alvo', jogadores(perto.filter((q) => !reservado(G, q)), nome))], alvoE);
  }
  if (uma('tio') && j.mao.some((c) => !algemado(G, p, c))) {
    poder('tio', 'Tio Valdo: carta como Armazém', () => [um('cartas', 'Carta', cartas(j.mao.filter((c) => !algemado(G, p, c))))], (v) => ({ cartas: v.cartas }));
  }
  if (uma('rajada') && tiros.length) poder('rajada', 'Rajada: um Tiro em todos', () => [um('cartas', 'Carta Tiro', cartas(tiros))], (v) => ({ cartas: v.cartas }));
  if (tem(G, p, 'repique') && G.marrom && tiros.length) {
    const c = G.marrom;
    const ef = efeitoDe(G, p, c);
    if (ef && ef.faz !== 'errou') {
      const alvos = alvosDe({ ...G, jog: { ...G.jog, [p]: { ...j, mao: [...j.mao, c] } } }, p, c);
      poder('repique', `Repetir ${defDe(c).nome}`, (v) => [
        um('cartas', 'Gastando um Tiro', cartas(tiros)),
        ...(alvos ? [um('alvo', 'Alvo', jogadores(alvos, nome))] : []),
        ...(ef.faz === 'pegar' || ef.faz === 'largar' ? [um('item', 'O quê', itens(G, v.alvo?.[0], true))] : []),
        ...(ef.faz === 'pancadaria' ? camposPancada(G, p, c, nome) : []),
      ], (v) => ({ ...alvoE(v), item: v.item?.[0], itens: itensDe(v) }));
    }
  }
  if (uma('flint') && j.mao.length) {
    const com = outros.filter((q) => G.jog[q].mao.length);
    poder('flint', 'Trocar 1 carta por 2 de alguém', () => [um('cartas', 'Sua carta', cartas(j.mao)), um('alvo', 'De quem', jogadores(com, nome))], alvoE);
  }
  if (G.wws === 'damarosa' && !G.usos.troca && (G.trocas ?? 0) < vivos(G).length) poder('troca', 'Trocar de lugar com quem está à sua direita', () => []);
  if (G.wws === 'furia' && !G.usos.furia) {
    const tipos = Object.entries(CARTAS).filter(([, d]) => d.ef && d.ef.faz !== 'errou' && d.ef.faz !== 'reacao').map(([v, d]) => ({ v, rotulo: d.nome }));
    poder('furia', 'Obrigar alguém a jogar uma carta', (v) => [
      um('alvo', 'Quem', jogadores(outros, nome)), um('tipo', 'Que carta', tipos),
      talvez('alvo2', 'Contra quem', jogadores(vivos(G).filter((q) => q !== v.alvo?.[0]), nome)),
      talvez('item', 'Qual carta da mesa', itens(G, v.alvo2?.[0], true)),
      ...(v.alvo?.[0] && CARTAS[v.tipo?.[0] ?? '']?.ef?.faz === 'pancadaria' ? camposPancada(G, v.alvo[0], '', nome) : []),
    ], (v) => ({ alvo: v.alvo?.[0], tipo: v.tipo?.[0], alvo2: v.alvo2?.[0], item: v.item?.[0], itens: itensDe(v) }));
  }
  if (G.evento === 'ricochete' && tiros.length) {
    const comMesa = outros.filter((q) => G.jog[q].mesa.length);
    if (comMesa.length) poder('ricochete', 'Atirar numa carta da mesa', (v) => [
      um('cartas', 'Gastando um Tiro', cartas(tiros)), um('alvo', 'De quem', jogadores(comMesa, nome)), um('item', 'Qual carta', itens(G, v.alvo?.[0], false)),
    ], (v) => ({ ...alvoE(v), item: v.item?.[0] }));
  }
  if (G.evento === 'franco' && tiros.length >= 2 && perto.length) {
    poder('franco', 'Tiro certeiro (2 Tiros juntos)', () => [varios('cartas', 'Dois Tiros', cartas(tiros), 2, 2), um('alvo', 'Alvo', jogadores(perto, nome))], alvoE);
  }
  if (tem(G, p, 'sangue') && j.vida > 1) poder('sangue', 'Perder 1 vida e comprar 2', () => []);
  if (tem(G, p, 'ferreiro') && (G.usos.ferreiro ?? 0) < 2) {
    const azuis = j.mao.filter(ehAzul);
    if (azuis.length) poder('ferreiro', 'Trocar carta azul por 2', () => [um('cartas', 'Carta', cartas(azuis))], (v) => ({ cartas: v.cartas }));
  }
  if (uma('gatilho') && j.mao.length >= 2 && perto.length) {
    poder('gatilho', 'Descartar 2 para atirar', () => [varios('cartas', 'Duas cartas', cartas(j.mao), 2, 2), um('alvo', 'Alvo', jogadores(perto, nome))], alvoE);
  }

  // Armed & Dangerous
  const CUSTO: Record<string, number> = { manga: 2, barrilete: 3, torre: 1, bandoleira: 1, gazua: 3, chicote: 3 };
  for (const c of j.mesa) {
    const tipo = tipoDe(c);
    const custo = CUSTO[tipo];
    if (!custo || (G.cubos[c] ?? 0) < custo || (tipo === 'barrilete' && j.vida >= j.max) || (tipo === 'torre' && G.sino) || (tipo === 'bandoleira' && G.usos.bandoleira)) continue;
    const comMao = outros.filter((q) => G.jog[q].mao.length);
    const comMesa = vivos(G).filter((q) => G.jog[q].mesa.some((x) => x !== c));
    poder(`laranja:${c}`, `${defDe(c).nome} (${custo})`, (v) => (
      tipo === 'gazua' ? [um('alvo', 'De quem', jogadores(comMao, nome))]
        : tipo === 'chicote' ? [um('alvo', 'De quem', jogadores(comMesa, nome)), um('item', 'Qual carta', itens(G, v.alvo?.[0], false).filter((o) => o.v !== c))]
          : []
    ), (v) => ({ cartas: [c], alvo: v.alvo?.[0], item: v.item?.[0] }), c);
  }
  const destino = (f: string) => ({ v: f, rotulo: f === 'eu' ? 'o personagem' : nomeDe(f) });
  if (uma('tonho') && j.mao.length && comVaga(G, p).length) {
    poder('tonho', 'Trocar 1 carta por 2 cargas', () => [um('cartas', 'Carta', cartas(j.mao)), um('item', 'Cargas em', comVaga(G, p).map(destino))], (v) => ({ cartas: v.cartas, item: v.item?.[0] }));
  }
  if (uma('chico') && (j.cargas ?? 0) < 4) {
    const de = vivos(G).filter((q) => fontes(G, q).some((f) => cargasEm(G, q, f) > 0 && !(q === p && f === 'eu')));
    if (de.length) poder('chico', 'Puxar 1 carga', (v) => [
      um('alvo', 'De quem', jogadores(de, nome)),
      um('item', 'De onde', v.alvo?.[0] === undefined ? [] : fontes(G, v.alvo[0]).filter((f) => cargasEm(G, v.alvo[0], f) > 0 && !(v.alvo[0] === p && f === 'eu')).map(destino)),
    ], (v) => ({ alvo: v.alvo?.[0], item: v.item?.[0] }));
  }
  if (uma('mexica') && totalCargas(G, p) >= 2 && perto.length) {
    poder('mexica', 'Tiro extra (2 cargas)', () => [cargas(G, p, 'cartas', 'Pagar 2', 2, 2), um('alvo', 'Alvo', jogadores(perto, nome))], alvoE);
  }
  if (uma('ringo') && (j.cargas ?? 0) > 0) {
    const onde = fontes(G, p).slice(1).filter((f) => cargasEm(G, p, f) < 4).map((f): Opcao => ({ v: f, rotulo: nomeDe(f), vezes: Math.min(2, 4 - cargasEm(G, p, f)) }));
    if (onde.length) poder('ringo', 'Passar cargas para as cartas', () => [varios('cartas', 'Até 2 cargas', onde, 1, Math.min(2, j.cargas!))], (v) => ({ cartas: v.cartas }));
  }

  // The Great Train Robbery
  if (G.trem) {
    const trem = G.trem;
    const quemVagao = (v: Valores): Campo[] => {
      const quem = v.item?.[0] ? alvosVagao(G, v.item[0]) : null;
      return quem ? [um('alvo', 'Em quem', jogadores(quem, nome))] : [];
    };
    const podeAndar = !G.usos.andou && trem.pos < trem.estacoes.length;
    if (podeComprarVagao(G, p) && (aVenda(G, p).length || (podeAndar && aVenda(G, p, 1).length))) {
      poder('vagao', 'Comprar um vagão', (v) => {
        const andou = v.avancar?.[0] === 'sim';
        return [
          ...(podeAndar ? [talvez('avancar', 'Avançar o trem antes?', [{ v: 'sim', rotulo: 'Sim, 1 estação' }])] : []),
          ...camposCompra(G, p, v, andou ? 1 : 0), ...quemVagao(v),
        ];
      }, (v) => ({ item: v.item?.[0], cartas: v.pagar ?? [], alvo: v.alvo?.[0], avancar: v.avancar?.[0] === 'sim' }));
    }
    if (uma('condutor') && podeComprarVagao(G, p) && trem.vagoes.length) {
      poder('condutor', 'Condutor: um vagão de graça', (v) => [um('item', 'Vagão', cartas(trem.vagoes)), ...quemVagao(v)], (v) => ({ item: v.item?.[0], alvo: v.alvo?.[0] }));
    }
    if (uma('foguista') && trem.pos < trem.estacoes.length) poder('foguista', 'Foguista: avançar o trem', () => []);
    const azuis = j.mesa.filter((c) => ehAzul(c) && tipoDe(c) !== 'leito');
    if (temVagao(G, p, 'leito') && !G.usos[`leito:${p}`] && azuis.length && perto.length) {
      poder('leito', 'Vagão-Leito: Tiro extra', () => [um('cartas', 'Carta azul', cartas(azuis)), um('alvo', 'Alvo', jogadores(perto.filter((q) => !reservado(G, q)), nome))], alvoE);
    }
    if (mesaVale(G, p)) for (const c of j.mesa) {
      const tipo = tipoDe(c);
      if (!ATIVOS.includes(tipo) || (tipo === 'expresso' && G.semExpresso === p) || (tipo === 'salao' && !trem.monte.length)) continue;
      const usar = (campos: (v: Valores) => Campo[]) => poder(`usarVagao:${c}`, defDe(c).nome, campos,
        (v) => ({ cartas: [c], alvo: v.alvo?.[0], item: v.item?.[0], tipo: v.tipo?.[0] }), c);
      if (tipo === 'bagagem') {
        usar((v) => {
          const como = v.tipo?.[0];
          const quem = como === 'tiro' ? perto.filter((q) => !reservado(G, q)) : como === 'surrupio' ? outros.filter((q) => distancia(G, p, q) <= 1) : como === 'despejo' ? outros : [];
          return [
            um('tipo', 'Usar como', [{ v: 'tiro', rotulo: 'Tiro' }, { v: 'surrupio', rotulo: 'Surrupio' }, { v: 'despejo', rotulo: 'Despejo' }]),
            um('alvo', 'Alvo', jogadores(quem, nome)),
            ...(como && como !== 'tiro' ? [um('item', 'O quê', itens(G, v.alvo?.[0], true))] : []),
          ];
        });
      } else if (tipo === 'boiadeiro') {
        if (G.descarte.length) usar(() => [um('item', 'Pegar do descarte', cartas(G.descarte.slice(-3)))]);
      } else if (tipo === 'carvao') {
        usar((v) => {
          const com = vivos(G).filter((q) => G.jog[q].mesa.some((x) => x !== c && defDe(x).moldura === 'vagao'));
          const q = v.alvo?.[0];
          return [
            talvez('alvo', 'Descartar vagão de quem?', jogadores(com, nome)),
            ...(q === undefined ? [] : [um('item', 'Qual vagão', cartas(G.jog[q].mesa.filter((x) => x !== c && defDe(x).moldura === 'vagao')))]),
          ];
        });
      } else if (tipo === 'passageiros') {
        usar((v) => [um('alvo', 'De quem', jogadores(outros, nome)), um('item', 'O quê', itens(G, v.alvo?.[0], true))]);
      } else usar(() => []);
    }
  }

  // Gold Rush
  if (G.ouro) {
    const ouro = G.ouro[p];
    for (const e of G.mercado) {
      const tipo = tipoEq(e);
      const def = EQUIPS[tipo];
      if (ouro < preco(G, p, e) || (def.cor === 'preto' && tipo !== 'procurado' && temEq(G, p, tipo))) continue;
      L.push({
        id: `comprarEq:${e}`, rotulo: `Comprar ${def.nome} (${preco(G, p, e)})`,
        campos: (v) => camposEq(G, p, tipo, v, nome),
        enviar: (v) => ['poder', { nome: 'comprarEq', equip: e, tipo: v.como?.[0], alvo: v.alvo?.[0], item: v.item?.[0] }],
      });
    }
    for (const q of outros) for (const e of G.jog[q].equip ?? []) {
      const custo = EQUIPS[tipoEq(e)].preco + 1;
      if (ouro >= custo) poder(`tirarEq:${q}:${e}`, `Tirar ${EQUIPS[tipoEq(e)].nome} de ${nome(q)} (${custo})`, () => [], () => ({ alvo: q, equip: e }));
    }
    const chopes = j.mao.filter((c) => tipoDe(c) === 'cerveja');
    if (chopes.length && G.evento !== 'pastor') poder('cervejaOuro', 'Trocar Cerveja por 1 pepita', () => [um('cartas', 'Cerveja', cartas(chopes))], (v) => ({ cartas: v.cartas }));
    if (tem(G, p, 'josias') && ouro >= 2) poder('josias', 'Puxar um equipamento (2)', () => []);
    if (tem(G, p, 'pepita') && ouro >= 2 && perto.length) poder('pepita', 'Tiro por 2 pepitas', () => [um('alvo', 'Alvo', jogadores(perto, nome))], alvoE);
    if (tem(G, p, 'cascavel') && ouro >= 1 && (G.usos.cascavel ?? 0) < 2) poder('cascavel', 'Comprar 1 carta (1 pepita)', () => []);
    if (temEq(G, p, 'bateia') && ouro >= 1 && (G.usos.bateia ?? 0) < 2) poder('bateia', 'Bateia: comprar 1 (1 pepita)', () => []);
    if (temEq(G, p, 'alforje') && ouro >= 2 && j.vida < j.max && !j.sombra) poder('alforje', 'Alforje: 2 pepitas por 1 vida', () => []);
  }
  return L;
}

/** Vagao a levar e as cartas que pagam a estacao dele. */
function camposCompra(G: BangState, p: string, v: Valores, avanco: number): Campo[] {
  const trem = G.trem!;
  const j = G.jog[p];
  const campos: Campo[] = [um('item', 'Vagão', cartas(aVenda(G, p, avanco).map((i) => trem.vagoes[i])))];
  const i = trem.vagoes.indexOf(v.item?.[0] ?? '');
  const est = i < 0 ? undefined : trem.estacoes[Math.min(trem.estacoes.length, trem.pos + avanco) - 1 - i];
  if (!est) return campos;
  const e = ESTACOES[est];
  // a ultima vida nao paga: campo impossivel de completar
  if (est === 'cova') return j.vida > 1 ? campos : [...campos, um('pagar', e.custo, [])];
  const servem = [...j.mao, ...j.mesa].filter((c) => c !== v.item![0] && e.serve(G, c));
  return [...campos, varios('pagar', `${e.nome}: ${e.custo}`, cartas(servem), e.n, e.n)];
}

const COMO: Record<Como, string> = { tiro: 'Tiro', cerveja: 'Cerveja', surrupio: 'Surrupio', armazem: 'Armazém', duelo: 'Duelo', despejo: 'Despejo' };
function camposEq(G: BangState, p: string, tipo: string, v: Valores, nome: Nome): Campo[] {
  const campos: Campo[] = [];
  const modos = OPCOES_EQ[tipo];
  if (modos) campos.push(um('como', 'Usar como', modos.map((m) => ({ v: m, rotulo: COMO[m] }))));
  const como = v.como?.[0] as Como | undefined;
  const alvos = modos && !como ? null : alvosEq(G, p, tipo, como);
  if (alvos) campos.push(um('alvo', 'Alvo', jogadores(alvos, nome)));
  if (como === 'surrupio' || como === 'despejo') campos.push(um('item', 'O quê', itens(G, v.alvo?.[0], true)));
  return campos;
}

function respostas(G: BangState, p: string, t: Tarefa, nome: Nome): Acao[] {
  const j = G.jog[p];
  const L: Acao[] = [];
  const escolher = (id: string, rotulo: string, campos: (v: Valores) => Campo[], r: (v: Valores) => object) =>
    L.push({ id, rotulo, campos, enviar: (v) => ['responder', r(v)] });
  const daMao = (id: string, rotulo: string, rot: string, cs: Carta[], r: (cartas: string[]) => object = (c) => ({ cartas: c })) => {
    if (cs.length) escolher(id, rotulo, () => [um('cartas', rot, cartas(cs))], (v) => r(v.cartas));
  };
  const nao = (rotulo = 'Não') => L.push(resp('nao', rotulo, { op: 'nao' }));
  const levar = (rotulo: string) => L.push(resp('levar', rotulo, { op: 'levar' }));
  const desviar = () => {
    const cs = errouDe(G, p);
    if (!cs.length) return;
    escolher('errou', 'Desviar', (v) => [
      um('cartas', 'Com', cartas(cs)),
      ...(v.cartas?.[0] && tipoDe(v.cartas[0]) === 'agacha' && totalCargas(G, p) >= 2 ? [cargas(G, p, 'pagar', 'Pagar 2 para ela voltar (opcional)', 0, 2)] : []),
    ], (v) => ({ cartas: v.cartas, ...(v.pagar?.length === 2 ? { pagar: v.pagar } : {}) }));
  };

  switch (t.k) {
    case 'sorte':
      if (t.modo === 'escolher') daMao('sorte', `Usar esta (${SORTES[t.regra].motivo})`, 'Carta virada', t.viradas);
      else {
        const saiu = (t.viradas as Carta[]).map(nomeDe).join(' e ');
        const deu = t.regra === 'rum' ? `${t.res} naipe(s)` : t.res ? 'deu certo' : 'não deu';
        L.push(resp('repetir', `Bola de Feno: repetir ${SORTES[t.regra].motivo} de ${nome(t.p)} (${saiu}, ${deu})`, { op: 'repetir' }));
        nao('Deixar assim');
      }
      break;
    case 'abigail':
      L.push(resp('ignorar', `Ignorar ${nomeDe(t.c)}`, { op: 'ignorar' }));
      nao('Deixar acontecer');
      break;
    case 'espolio':
      escolher('espolio', 'Descartar', () => [varios('cartas', 'Toque na ordem: a última fica no topo (as outras vão por baixo)', cartas(t.cartas), 0, t.cartas.length)], (v) => ({ cartas: v.cartas ?? [] }));
      break;
    case 'partilha': {
      const cs = t.cartas as Carta[];
      if (cs.some((c) => !t.emJogo.includes(c))) L.push(resp('mao', 'Pegar uma da mão (sorteada)', { op: 'mao' }));
      daMao('mesa', 'Pegar esta', 'Estava na mesa', cs.filter((c) => t.emJogo.includes(c)));
      break;
    }
    case 'identidade':
      L.push(resp('trocar', `Virar ${PESSOAS[j.reserva!]?.nome}, com 2 vidas`, { op: 'trocar' }), resp('manter', 'Continuar assim', { op: 'manter' }));
      break;
    case 'algemas':
      for (const [op, rot] of [['S', '♠ Espadas'], ['H', '♥ Copas'], ['D', '♦ Ouros'], ['C', '♣ Paus']]) L.push(resp(op, rot, { op }));
      break;
    case 'claus': daMao('claus', `Dar a ${nome(t.fila[0])}`, 'Carta', t.cartas); break;
    case 'capolinea':
      escolher('vagao', 'Levar um vagão', (v) => {
        const quem = v.item?.[0] ? alvosVagao(G, v.item[0]) : null;
        return [...camposCompra(G, p, v, 0), ...(quem ? [um('alvo', 'Em quem', jogadores(quem, nome))] : [])];
      }, (v) => ({ cartas: v.item, pagar: v.pagar ?? [], alvo: v.alvo?.[0] }));
      nao('Não levar');
      break;
    case 'sombrio': daMao('sombrio', 'Trocar por outra', 'Carta', j.mao); nao(); break;
    case 'mapa': daMao('mapa', 'Descartar uma', 'Do topo', t.cartas); nao('Manter as duas'); break;
    case 'assalto':
      L.push(resp('largar', `Descartar ${nomeDe(t.itens[0])}`, { op: 'largar' }), resp('tiro', 'Levar um Tiro', { op: 'tiro' }));
      break;
    case 'circo': daMao('circo', 'Descartar', 'Carta em jogo', j.mesa); break;
    case 'salao':
      escolher('salao', 'Repartir os vagões', (v) => {
        const meu = v.cartas?.[0];
        const campos: Campo[] = [um('cartas', 'Fico com', cartas(t.cartas))];
        if (!meu) return campos;
        const quem = alvosVagao(G, meu);
        if (quem) campos.push(um('alvo', 'Em quem vai o meu', jogadores(quem, nome)));
        const resto = (t.cartas as Carta[]).find((c) => c !== meu);
        if (resto) campos.push(um('alvo2', `${nomeDe(resto)} vai para`, jogadores((alvosVagao(G, resto) ?? vivos(G)).filter((q) => q !== p), nome)));
        return campos;
      }, (v) => ({ cartas: v.cartas, alvo: v.alvo?.[0], alvo2: v.alvo2?.[0] }));
      break;
    case 'correio':
      escolher('correio', 'Dar uma carta', () => [um('cartas', 'Carta', cartas(j.mao)), um('alvo', 'Para quem', jogadores(vivos(G).filter((q) => q !== p), nome))], (v) => ({ cartas: v.cartas, alvo: v.alvo[0] }));
      break;
    case 'tiro': case 'roleta': case 'ricochete':
      desviar();
      if (t.k === 'tiro' && tem(G, p, 'desviador') && t.carta && t.fonte && vivos(G).length >= 3) {
        const mesmas = j.mao.filter((c) => naipe(G, c) === naipe(G, t.fonte));
        const para = vivos(G).filter((q) => q !== p && q !== t.de && distancia(G, p, q) <= 1);
        if (mesmas.length && para.length) escolher('passar', 'Passar o tiro adiante', () => [um('cartas', 'Mesmo naipe', cartas(mesmas)), um('alvo', 'Para quem', jogadores(para, nome))], (v) => ({ op: 'desviar', cartas: v.cartas, alvo: v.alvo[0] }));
      }
      if (t.k === 'tiro') for (const f of barris(G, p)) if (!t.usados?.includes(f)) L.push(resp(f, f === 'barril' ? 'Tentar o Barril' : 'Tentar o Barril do Barnabé', { op: f }));
      levar(t.k === 'ricochete' ? 'Perder a carta' : 'Levar o tiro'); break;
    case 'exige':
      daMao('tiro', 'Descartar um Tiro', 'Carta', j.mao.filter((c) => respondeTiro(G, p, c)));
      daMao('leito', 'Vagão-Leito: descartar carta azul como Tiro', 'Carta azul', leitoServe(G, p), (c) => ({ cartas: c, op: 'leito' }));
      levar('Perder 1 vida');
      break;
    case 'morrendo':
      daMao('cerveja', `Beber (recupera ${valorCerveja(G, p)})`, 'Cerveja', j.mao.filter((c) => tipoDe(c) === 'cerveja'));
      if (raizPode(G, p)) L.push(raizAcao(G, p, 'responder'));
      if (temEq(G, p, 'alforje') && (G.ouro?.[p] ?? 0) >= 2) L.push(fixo('alforje', 'Alforje: 2 pepitas por 1 vida', 'poder', { nome: 'alforje' }));
      levar('Desistir');
      break;
    case 'descartar': {
      const n = j.mao.length - limiteMao(G, p);
      escolher('descartar', `Descartar ${n}`, () => [varios('cartas', `Escolha ${n}`, cartas(j.mao), n, n)], (v) => ({ cartas: v.cartas }));
      break;
    }
    case 'compra': {
      const total = quantasCompra(G, p);
      const monte = () => L.push(resp('monte', 'Comprar do monte', { op: 'monte' }));
      if (t.modo === 'aguardente') { L.push(resp('pular', 'Pular a compra e recuperar 1', { op: 'pular' }), resp('comprar', 'Comprar', { op: 'comprar' })); }
      else if (t.modo === 'cacto') {
        L.push(resp('vermelho', 'Chutar vermelho', { op: 'vermelho' }), resp('preto', 'Chutar preto', { op: 'preto' }));
        if (t.acertos) L.push(resp('parar', 'Parar', { op: 'parar' }));
      } else if (t.modo === 'evelina') {
        const alvos = vivos(G).filter((q) => q !== p && distancia(G, p, q) <= alcance(G, p));
        escolher('evelina', 'Confirmar (cada alvo troca 1 carta por 1 tiro)', () => [varios('alvos', 'Atirar em', jogadores(alvos, nome), 0, total)], (v) => ({ cartas: v.alvos ?? [] }));
      } else if (t.modo === 'maoleve') {
        monte();
        const de = vivos(G).filter((q) => q !== p && G.jog[q].mao.length);
        escolher('mao', 'Puxar da mão de alguém', () => [um('alvo', 'De quem', jogadores(de, nome))], (v) => ({ alvo: v.alvo[0] }));
      } else if (t.modo === 'sucata') {
        monte();
        L.push(resp('descarte', 'Pegar a do topo do descarte', { op: 'descarte' }));
      } else if (t.modo === 'rapa') {
        monte();
        const de = vivos(G).filter((q) => G.jog[q].mesa.length);
        escolher('rapa', 'Puxar da mesa', (v) => [um('alvo', 'De quem', jogadores(de, nome)), um('cartas', 'Carta', itens(G, v.alvo?.[0], false))], (v) => ({ alvo: v.alvo[0], cartas: v.cartas }));
      } else if (t.modo === 'dita') {
        const n = Math.min(2, t.cartas.length, total);
        escolher('dita', 'Ficar com estas', () => [varios('cartas', `Escolha ${n}`, cartas(t.cartas), n, n)], (v) => ({ cartas: v.cartas }));
      }
      break;
    }
    case 'fimCompra':
      if (t.modo === 'poupanca') daMao('poupanca', 'Guardar como pepita', 'Uma das compradas', j.mao.slice(t.antes));
      else escolher('rancho', 'Trocar', () => [varios('cartas', 'Descartar e comprar de novo (pode ser nenhuma)', cartas(j.mao), 0, j.mao.length)], (v) => ({ cartas: v.cartas ?? [] }));
      break;
    case 'loja': daMao('loja', 'Ficar com esta', 'Armazém', t.cartas); break;
    case 'gregorio': L.push(resp('manter', 'Manter os poderes', { op: 'manter' }), resp('trocar', 'Sortear outros', { op: 'trocar' })); break;
    case 'youl': daMao('youl', 'Entregar', 'Carta', j.mao); break;
    case 'inicio': {
      const feridos = vivos(G).filter((q) => q !== p && G.jog[q].vida < G.jog[q].max);
      if (feridos.length) escolher('doar', 'Dar 1 vida', () => [um('alvo', 'Para quem', jogadores(feridos, nome))], (v) => ({ alvo: v.alvo[0] }));
      nao();
      break;
    }
    case 'vera': escolher('vera', 'Copiar o poder', () => [um('alvo', 'De quem', vivos(G).filter((q) => q !== p).map((q) => ({ v: q, rotulo: `${nome(q)}: ${PESSOAS[G.jog[q].pessoa]?.nome ?? ''}` })))], (v) => ({ alvo: v.alvo[0] })); break;
    case 'josias': {
      const tipo = tipoEq(t.equip);
      escolher('josias', `Usar ${EQUIPS[tipo].nome}`, (v) => camposEq(G, p, tipo, v, nome), (v) => ({ op: v.como?.[0], alvo: v.alvo?.[0], item: v.item?.[0] }));
      nao('Descartar');
      break;
    }
    case 'ferraz': daMao('ferraz', 'Descartar', 'Carta azul', j.mesa.filter(ehAzul)); break;
    case 'escapar': daMao('escapar', 'Escapar', 'Com', escapes(G, p)); levar('Deixar acontecer'); break;
    case 'salvo': {
      const cs = j.mao.filter((c) => tipoDe(c) === 'salvo');
      daMao('salvoMonte', `Salvar ${nome(t.alvo)} e comprar 2 do monte`, 'Carta', cs, (c) => ({ cartas: c, op: 'monte' }));
      daMao('salvoMao', `Salvar ${nome(t.alvo)} e puxar 2 da mão`, 'Carta', cs, (c) => ({ cartas: c, op: 'mao' }));
      nao('Não salvar');
      break;
    }
    case 'limonada': daMao('limonada', 'Descartar e recuperar 1', 'Carta', j.mao); nao(); break;
    case 'escopeta': daMao('escopeta', 'Descartar', 'Carta da mão', j.mao); break;
    case 'ventania': daMao('ventania', 'Descartar e comprar 2', 'Carta', j.mao); break;
    case 'poquer': daMao('poquer', 'Apostar', 'Carta', j.mao); break;
    case 'bandoleiros': {
      const n = Math.min(2, j.mao.length);
      if (n) escolher('bandoleiros', `Entregar ${n}`, () => [varios('cartas', `Escolha ${n}`, cartas(j.mao), n, n)], (v) => ({ cartas: v.cartas }));
      levar('Perder 1 vida');
      break;
    }
    case 'poquerLevar': escolher('poquerLevar', 'Levar', () => [varios('cartas', 'Até 2', cartas(t.cartas), 0, 2)], (v) => ({ cartas: v.cartas ?? [] })); break;
    case 'carregar': {
      const onde = comVaga(G, p).map((f): Opcao => ({ v: f, rotulo: f === 'eu' ? 'No personagem' : nomeDe(f), vezes: 4 - cargasEm(G, p, f) }));
      escolher('carregar', 'Carregar', () => [varios('cartas', `Até ${t.n} carga${t.n > 1 ? 's' : ''}`, onde, 0, t.n)], (v) => ({ cartas: v.cartas ?? [] }));
      break;
    }
    case 'pregador': case 'pederneira':
      escolher(t.k, t.k === 'pregador' ? 'Pagar 2 e comprar 1' : 'Pagar 2 e pegar a Pederneira de volta', () => [cargas(G, p, 'cartas', '2 cargas', 2, 2)], (v) => ({ cartas: v.cartas }));
      nao();
      break;
    case 'bomba': {
      const para = vivos(G).filter((q) => q !== p && !G.jog[q].mesa.some((c) => tipoDe(c) === 'bomba'));
      escolher('bomba', 'Passar a Bomba', () => [um('alvo', 'Para quem', jogadores(para, nome))], (v) => ({ alvo: v.alvo[0] }));
      break;
    }
  }
  return L;
}
