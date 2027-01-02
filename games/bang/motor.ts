// Motor de Poeira e Chumbo: os efeitos sao empilhados em G.pilha (topo = fim) e a pilha anda sozinha
// ate alguem precisar escolher (tarefa com "espera"). Regras: manual e FAQ da dV Giochi (docs/bang.md).
import { CARTAS, defDe, ehAzul, ehVagao, naipeDe, numeroDe, rotulo, tipoDe, type Carta, type Efeito, type Naipe } from './cartas';
import { PESSOAS } from './pessoas';
import { amordacado } from './gag';
import { EVENTOS } from './eventos';
import {
  aoEquipar, anulado, armaPerigo, cancelado, comAbigail, conferirPerigo, EXEC_PERIGO, gastar, naReserva, pagar, podePagar, poderPerigo, RESP_PERIGO, resolverPerigo, varrer,
} from './perigo';
import { andar, comprarVagao, reservado, desviar, EXEC_TREM, podeDesviar, poderTrem, reembolsar, RESP_TREM, temVagao, varrerVagoes, alvosVagao, type Trem } from './trem';
import { atingir, conferirAssombros, EXEC_VALE, limonada, RESP_VALE, revide, salvadores } from './vale';
import { cervejaJogada, ganhar, ouroAoFerir, poderOuro, recompensaProcurado, resolverJosias, temEq } from './ouro';

export type Papel = 'xerife' | 'ajudante' | 'foradalei' | 'renegado';
export interface Jogador {
  /** Nova Cara: segundo personagem, ainda guardado. */
  reserva?: string;
  papel: Papel;
  vivo: boolean;
  vida: number;
  max: number;
  pessoa: string;
  mao: Carta[];
  mesa: Carta[];
  /** Vera: poder copiado. */
  copia?: string;
  /** Cidade Fantasma: de volta so durante o proprio turno. */
  fantasma?: boolean;
  /** Maximo Baralho: poderes sorteados. */
  extras?: string[];
  /** Gold Rush: equipamentos na frente. */
  equip?: string[];
  /** Variante sombra: eliminado, de volta so no proprio turno. */
  sombra?: boolean;
  /** Carta Assombracao: de volta enquanto ela ficar na mesa. */
  assombrado?: boolean;
  /** Cargas no personagem (Armed & Dangerous). */
  cargas?: number;
  /** Renegado sombra: time em que esta. */
  lado?: 'lei' | 'foradalei';
}
/** Passo pendente. Com "espera", quem esta nele precisa responder. */
export interface Tarefa { k: string; espera?: string; [x: string]: any }
export interface Vencedor { lado: Papel | 'lei'; ids: string[]; texto: string }
export interface BangState {
  ordem: string[];
  jog: Record<string, Jogador>;
  baralho: Carta[];
  descarte: Carta[];
  pilha: Tarefa[];
  /** Dono do turno. */
  vez: string;
  turno: number;
  /** Tiros ja usados no turno. */
  tiros: number;
  /** Cartas verdes baixadas neste turno (ainda nao valem). */
  verdes: Carta[];
  /** Poderes com limite por turno ja usados. */
  usos: Record<string, number>;
  /** Expansoes ligadas. */
  exp: string[];
  /** Evento em vigor e a pilha (o proximo e o ultimo, visivel). */
  evento: string | null;
  eventos: string[];
  turnosXerife: number;
  primeiroMorto: string | null;
  finadoVoltou: boolean;
  /** Lei do Oeste: carta que precisa ser jogada. */
  obrigado: Carta | null;
  /** Wild West Show: carta em vigor e a pilha (proxima = ultima, escondida). */
  wws: string | null;
  show: string[];
  /** Quem perde o proximo turno (Dama da Rosa). */
  pula: Record<string, boolean>;
  /** Cartas jogadas no turno (Dona Exigente). */
  jogadas: number;
  /** Ultima carta marrom (Lino Repique). */
  marrom: Carta | null;
  /** Cartas da sorte que Tenorio so recebe depois do efeito. */
  retidas: Record<string, Carta[]>;
  /** Gold Rush (null = desligado). */
  ouro: Record<string, number> | null;
  mercado: string[];
  equipMonte: string[];
  equipDescarte: string[];
  /** The Great Train Robbery (null = desligado). */
  trem: Trem | null;
  /** Quem ja ganhou turno extra pelo Vagao Expresso. */
  semExpresso?: string | null;
  /** Dama da Rosa: trocas de lugar em turnos seguidos (FAQ: no maximo o numero de vivos). */
  trocas?: number;
  /** Mordaca: quem falou e ainda vai pagar a vida. */
  devendo?: string[];
  /** Algemas: unico naipe que a pessoa da vez pode usar. */
  algemas?: Naipe | null;
  /** Sargento Brasa: quem ficou de fora da carta que esta sendo resolvida. */
  poupado?: string | null;
  /** Armed & Dangerous: cargas nas cartas laranja em jogo. */
  cubos: Record<Carta, number>;
  /** Torre do Sino: a proxima carta enxerga todos a distancia 1. */
  sino?: boolean;
  /** Calibre Cinquenta: quem esta sem mesa nem poder agora. */
  anulando?: string | null;
  /** Corrida do Ouro: mais um turno. */
  outroTurno?: boolean;
  log: { n: number; t: string }[];
  /** So para a tela animar (carta jogada, tiro, desvio, dano): nunca muda regra. So cartas ja publicas. */
  lances?: Lance[];
  seq: number;
  vencedor: Vencedor | null;
  /** Regras de 3 jogadores: papeis abertos e cada um cacando um alvo. */
  trio: { alvo: Record<string, string>; sobrevivencia: boolean } | null;
}
export interface Lance { n: number; t: 'carta' | 'tiro' | 'desvio' | 'dano'; de?: string; alvo?: string; carta?: Carta; v?: number }
export interface Sorte { Shuffle<T>(a: T[]): T[]; Die(n: number): number }
export interface C { G: BangState; random: Sorte }

// ---------- consultas ----------

export const nomeCarta = (c: Carta) => `${defDe(c).nome} ${rotulo(c)}`;
export const vivos = (G: BangState) => G.ordem.filter((p) => G.jog[p].vivo);
/** Vivos em ordem horaria, comecando por `p` (incluido, se vivo). */
export function aPartirDe(G: BangState, p: string): string[] {
  const i = G.ordem.indexOf(p);
  return [...G.ordem.slice(i), ...G.ordem.slice(0, i)].filter((q) => G.jog[q].vivo);
}
export const proximoVivo = (G: BangState, p: string) => aPartirDe(G, p).filter((q) => q !== p)[0] ?? p;
/** Volta a jogar mesmo eliminado? (Cidade Fantasma / Volta do Finado) */
const podeVoltar = (G: BangState, q: string) => !G.jog[q].vivo && (G.exp.includes('sombra') && !G.trio || ev(G, 'camposanto') || ev(G, 'fantasma') || (ev(G, 'morto') && G.primeiroMorto === q && !G.finadoVoltou));
/** Quem joga depois de `p` (Febre do Garimpo: anti-horario). */
export function proximo(G: BangState, p: string) {
  const o = G.ordem, n = o.length, d = ev(G, 'garimpo') ? n - 1 : 1;
  for (let i = 1; i <= n; i++) {
    const q = o[(o.indexOf(p) + d * i) % n];
    if (q !== p && (G.jog[q].vivo || podeVoltar(G, q))) return q;
  }
  return p;
}

export const ev = (G: BangState, id: string) => G.evento === id || G.wws === id;
/** Naipe que vale agora (Bencao e Praga). */
export const naipe = (G: BangState, c: Carta): Naipe => (ev(G, 'bencao') ? 'H' : ev(G, 'praga') ? 'S' : naipeDe(c));

/** O jogador tem este poder? (Vera usa o copiado.) */
export const tem = (G: BangState, p: string, pessoa: string) => {
  if (ev(G, 'ressaca') || anulado(G, p)) return false;
  const j = G.jog[p];
  return (j.pessoa === pessoa && pessoa !== 'vera') || j.copia === pessoa || !!j.extras?.includes(pessoa);
};
/** As cartas na mesa de `p` valem agora? (Estela: no turno dela, as dos outros nao.) */
export const mesaVale = (G: BangState, p: string) => !ev(G, 'laco') && !anulado(G, p) && (p === G.vez || !tem(G, G.vez, 'estela'));

export const naMesa = (G: BangState, p: string, tipo: string) => G.jog[p].mesa.filter((c) => tipoDe(c) === tipo);
const conta = (G: BangState, p: string, tipos: string[]) => (mesaVale(G, p) ? G.jog[p].mesa.filter((c) => tipos.includes(tipoDe(c))).length : 0);

export function distancia(G: BangState, de: string, para: string): number {
  if (de === para) return 0;
  if (G.sino && de === G.vez) return 1;
  const v = G.ordem.filter((p) => G.jog[p].vivo || p === de || p === para);
  const d = Math.abs(v.indexOf(de) - v.indexOf(para));
  // Tocaia: tudo a 1, mudado so por cartas na mesa (poderes nao contam).
  const toc = ev(G, 'tocaia');
  let n = toc ? 1 : Math.min(d, v.length - d);
  n += conta(G, de, ['prancha']) + conta(G, para, ['alazao', 'toca', 'mirante']) + (!toc && tem(G, para, 'paulina') ? 1 : 0);
  n -= conta(G, de, ['luneta', 'binoculo', 'mirante']) + (!toc && tem(G, de, 'rosa') ? 1 : 0);
  return Math.max(1, n);
}

export const alcance = (G: BangState, p: string) => Math.max(1, ...G.jog[p].mesa.map((c) => (mesaVale(G, p) ? defDe(c).arma ?? 0 : 0)));

/** De onde `p` pode tentar um Barril agora (cada fonte vale uma vez por tiro). */
export const barris = (G: BangState, p: string) => [...(conta(G, p, ['barril']) ? ['barril'] : []), ...(tem(G, p, 'barnabe') ? ['barnabe'] : [])];

/** A carta conta como Tiro nas maos de `p`? */
export const ehTiro = (G: BangState, p: string, c: Carta) => tipoDe(c) === 'tiro' || (tem(G, p, 'joana') && tipoDe(c) === 'errou');
/** Pode usar como Tiro agora? (Sermao: nao no proprio turno.) */
/** Descarte exigido (Indios, Duelo): o Revolver Duplo tambem faz qualquer carta valer no seu turno. */
/** Algemas: carta de outro naipe nao sai no turno de quem as usa. */
export const algemado = (G: BangState, p: string, c: Carta) => !!G.algemas && p === G.vez && naipe(G, c) !== G.algemas;
export const respondeTiro = (G: BangState, p: string, c: Carta) => !algemado(G, p, c) && (
  valeTiro(G, p, c) || (tem(G, p, 'aniversaria') && G.jog[p].mao.includes(c) && !(ev(G, 'sermao') && p === G.vez)) || (p === G.vez && G.jog[p].mao.includes(c) && conta(G, p, ['duplo']) > 0 && !ev(G, 'sermao')));
export const valeTiro = (G: BangState, p: string, c: Carta) => !algemado(G, p, c) && (ev(G, 'acerto') ? G.jog[p].mao.includes(c) : ehTiro(G, p, c)) && !(ev(G, 'sermao') && p === G.vez);
/** Serve de Errou! agora (da mao ou verde na mesa)? */
export function valeErrou(G: BangState, p: string, c: Carta) {
  const j = G.jog[p];
  if (algemado(G, p, c)) return false;
  if (j.mesa.includes(c)) {
    // Vagao dos Freios: outra azul em jogo vale Errou!; o de Bagagem tambem
    if (tipoDe(c) !== 'freios' && ehAzul(c) && temVagao(G, p, 'freios')) return true;
    if (tipoDe(c) === 'bagagem') return mesaVale(G, p);
    if (tipoDe(c) === 'caixa') return (G.cubos[c] ?? 0) >= 2 && mesaVale(G, p);
    return defDe(c).moldura === 'verde' && defDe(c).ef?.faz === 'errou' && mesaVale(G, p) && !G.verdes.includes(c);
  }
  if (!j.mao.includes(c)) return false;
  if (ev(G, 'acerto') && tipoDe(c) === 'tiro') return true;
  if (tem(G, p, 'grandao') && tipoDe(c) === 'errou') return false;
  if (tem(G, p, 'lena')) return true;
  // verde na mao nao esta em jogo: nao desvia
  if (defDe(c).moldura === 'verde') return false;
  return defDe(c).ef?.faz === 'errou' || (tem(G, p, 'joana') && tipoDe(c) === 'tiro');
}
export const errouDe = (G: BangState, p: string) => [...G.jog[p].mao, ...G.jog[p].mesa].filter((c) => valeErrou(G, p, c));

export const podeAtirarDeNovo = (G: BangState, p: string) => G.tiros < (ev(G, 'tiroteio') ? 2 : 1) + conta(G, p, ['dragao']) || tem(G, p, 'juca') || conta(G, p, ['repetidor']) > 0;

/** Efeito da carta nas maos de `p` (Joana: Errou! vira Tiro). */
export const efeitoDe = (G: BangState, p: string, c: Carta): Efeito | undefined => (ehTiro(G, p, c) ? CARTAS.tiro.ef : defDe(c).ef);

/** Ouros de outro nao afetam o Diamante. */
export const imune = (G: BangState, q: string, c: Carta) => G.poupado === q || (!!c && naipe(G, c) === 'D' && (tem(G, q, 'diamante') || temEq(G, q, 'cachimbo')));

/** Carta verde ainda na mao: so vai para a mesa. */
const vaiPraMesa = (G: BangState, p: string, c: Carta) => defDe(c).moldura === 'verde' && G.jog[p].mao.includes(c);

export const temCarta = (G: BangState, q: string) => G.jog[q].mao.length + G.jog[q].mesa.length > 0;

/** Alvos validos de uma carta jogada no turno; null = carta sem alvo; [] = sem alvo possivel. */
export function alvosDe(G: BangState, p: string, c: Carta, comoTiro = false): string[] | null {
  if (!comoTiro && vaiPraMesa(G, p, c)) return null;
  const outros = vivos(G).filter((q) => q !== p);
  if (!comoTiro && tipoDe(c) === 'cadeia') return outros.filter((q) => (G.trio || G.jog[q].papel !== 'xerife') && (tem(G, p, 'exclusivo') || !naMesa(G, q, 'cadeia').length));
  if (!comoTiro && ['taglia', 'serpente', 'bomba'].includes(tipoDe(c))) return vivos(G).filter((q) => tem(G, p, 'exclusivo') || !naMesa(G, q, tipoDe(c)).length);
  const ef = comoTiro ? CARTAS.tiro.ef : efeitoDe(G, p, c);
  if (!ef) return null;
  if (ef.faz === 'assombro') return G.ordem.filter((q) => !G.jog[q].vivo);
  if (ef.faz === 'machado') return outros.filter((q) => !imune(G, q, c) && distancia(G, p, q) <= 2);
  if (ef.faz === 'curarAlvo') return vivos(G).filter((q) => G.jog[q].vida < G.jog[q].max);
  if (ef.faz === 'duelo') return outros.filter((q) => !temVagao(G, q, 'cela'));
  if (ef.qual === 'assalto' || ef.qual === 'desvio') return outros.filter((q) => !imune(G, q, c) && G.jog[q].mesa.length);
  if (ef.qual === 'india') return vivos(G).filter((q) => !imune(G, q, c) && G.jog[q].mesa.some((x) => x !== c));
  if (!ef.alvo) return null;
  const cartaTiro = ef.faz === 'tiro' && (comoTiro || ehTiro(G, p, c));
  return outros.filter((q) => {
    if (imune(G, q, c)) return false;
    if (cartaTiro && reservado(G, q)) return false;
    if ((ef.faz === 'pegar' || ef.faz === 'largar') && !temCarta(G, q)) return false;
    if (ef.alvo === 'um') return true;
    return distancia(G, p, q) <= (ef.alvo === 'dist1' ? 1 : alcance(G, p));
  });
}

/** A carta (da mao, ou verde na mesa) pode ser usada agora, na fase de jogar? */
export function podeJogar(G: BangState, p: string, c: Carta, comoTiro = false): boolean {
  const j = G.jog[p];
  if (algemado(G, p, c)) return false;
  // Acerto de Contas: qualquer carta da mao vale como Tiro.
  if (comoTiro) {
    const pode = (ev(G, 'acerto') || tem(G, p, 'aniversaria') || (conta(G, p, ['duplo']) > 0 && p === G.vez)) && j.mao.includes(c) && !(ev(G, 'sermao') && p === G.vez);
    return pode && podeAtirarDeNovo(G, p) && alvosDe(G, p, c, true)!.length > 0;
  }
  const def = defDe(c);
  const fica = def.moldura === 'azul' || def.moldura === 'laranja';
  if (ev(G, 'juiz') && (fica || vaiPraMesa(G, p, c))) return false;
  if (def.moldura === 'laranja' && naReserva(G) < 3) return false;
  if (vaiPraMesa(G, p, c)) return tem(G, p, 'exclusivo') || !naMesa(G, p, tipoDe(c)).length;
  const verde = def.moldura === 'verde' && j.mesa.includes(c);
  if (verde && ev(G, 'laco')) return false;
  if (!verde && !j.mao.includes(c)) return false;
  if (verde && G.verdes.includes(c)) return false;
  const ef = efeitoDe(G, p, c);
  if (ef?.faz === 'errou' || ef?.faz === 'reacao') return false;
  if (ef?.faz === 'leque' && (!podeAtirarDeNovo(G, p) || ev(G, 'sermao'))) return false;
  if ((tipoDe(c) === 'navalha' || ef?.qual === 'assalto') && (!podeAtirarDeNovo(G, p) || ev(G, 'sermao'))) return false;
  if (ef?.faz === 'trem') {
    if (ef.qual === 'vapor' && !(G.trem && G.trem.pos < G.trem.estacoes.length)) return false;
    if (ef.qual === 'parada' && !G.trem) return false;
    if (ef.qual === 'caixadagua' && !G.trem?.vagoes.length) return false;
    if (ef.qual === 'desvio' && !j.mesa.some((meu) => vivos(G).some((q) => q !== p && G.jog[q].mesa.some((dele) => podeDesviar(G, p, q, meu, dele))))) return false;
    if (ef.qual === 'saco') {
      const topo = G.descarte[G.descarte.length - 1];
      if (!topo || p !== G.vez || defDe(topo).moldura !== 'marrom' || tipoDe(topo) === 'saco') return false;
      const G2 = { ...G, descarte: G.descarte.slice(0, -1), jog: { ...G.jog, [p]: { ...j, mao: [...j.mao.filter((x) => x !== c), topo] } } };
      return podeJogar(G2, p, topo);
    }
  }
  if (ehTiro(G, p, c) && (!valeTiro(G, p, c) || !podeAtirarDeNovo(G, p))) return false;
  if (ev(G, 'pastor') && tipoDe(c) === 'cerveja') return false;
  if (fica && !def.arma && !tem(G, p, 'exclusivo') && !['cadeia', 'taglia', 'serpente', 'assombro', 'bomba'].includes(tipoDe(c)) && naMesa(G, p, tipoDe(c)).length) return false;
  if (ef?.custo && j.mao.length < 2) return false;
  if (ef?.faz === 'pancadaria' && !vivos(G).some((q) => q !== p && temCarta(G, q) && !imune(G, q, c))) return false;
  const a = alvosDe(G, p, c);
  return a === null || a.length > 0;
}

/** Vidas que cada cerveja devolve. */
export const valorCerveja = (G: BangState, p: string) => (tem(G, p, 'caneco') ? 2 : 1);
const cervejaSalva = (G: BangState, p: string) => vivos(G).length > 2 && !ev(G, 'pastor') && G.jog[p].mao.some((c) => tipoDe(c) === 'cerveja');
export const raizPode = (G: BangState, p: string) => G.jog[p].vivo && tem(G, p, 'raiz') && G.jog[p].mao.length >= 2 && G.jog[p].vida < G.jog[p].max;

export const limiteMao = (G: BangState, p: string) => G.jog[p].assombrado ? 0 : Math.max(0, G.jog[p].vida, tem(G, p, 'bolsao') ? 10 : 0, temEq(G, p, 'cartucheira') ? 8 : 0);

/** Cartas compradas na fase 1. */
export function quantasCompra(G: BangState, p: string) {
  const j = G.jog[p];
  let n = tem(G, p, 'pingo') ? 3 : tem(G, p, 'bento') ? 1 + j.max - j.vida : 2;
  if (j.fantasma) n = Math.max(3, n);
  if (temEq(G, p, 'picareta')) n++;
  if (tem(G, p, 'nestor') && !j.mesa.some((c) => ehAzul(c))) n += 2;
  return n + (ev(G, 'estacao') ? 1 : ev(G, 'sede') ? -1 : 0);
}

/** Fantasmas e sombras nao ganham nem perdem vida. */
export const curar = (G: BangState, p: string, n: number) => { const j = G.jog[p]; if (!j.sombra && !j.assombrado) j.vida = Math.min(j.max, j.vida + n); };
/** Quantas cartas `p` vira na sorte. */
export const viradasNaSorte = (G: BangState, p: string) => 1 + (tem(G, p, 'trevo') ? 1 : 0) + (temEq(G, p, 'ferradura') ? 1 : 0);

// ---------- cartas andando ----------

export function log(C: C, t: string) {
  C.G.log.push({ n: ++C.G.seq, t });
  if (C.G.log.length > 60) C.G.log.shift();
}

export function lance(G: BangState, l: Omit<Lance, 'n'>) {
  const ls = (G.lances ??= []);
  ls.push({ n: (ls[ls.length - 1]?.n ?? 0) + 1, ...l });
  if (ls.length > 20) ls.shift();
}

export const descartar = (G: BangState, c: Carta) => { G.descarte.push(c); };

function repor(C: C) {
  const { G } = C;
  if (G.baralho.length || G.descarte.length === 0) return;
  G.baralho = C.random.Shuffle([...G.descarte]);
  G.descarte = [];
}
/** Tira `n` cartas do topo do monte (fim do array). */
export function doMonte(C: C, n: number): Carta[] {
  const out: Carta[] = [];
  for (let i = 0; i < n; i++) {
    repor(C);
    const c = C.G.baralho.pop();
    if (c) out.push(c);
  }
  return out;
}
export function comprar(C: C, p: string, n: number) {
  C.G.jog[p].mao.push(...doMonte(C, n));
}
/** Compra da fase 1: a Mina Abandonada troca o monte pelo descarte. */
function daFonte(C: C, n: number): Carta[] {
  if (!ev(C.G, 'mina')) return doMonte(C, n);
  const out: Carta[] = [];
  for (let i = 0; i < n; i++) out.push(...(C.G.descarte.length ? [C.G.descarte.pop()!] : doMonte(C, 1)));
  return out;
}
const compraFase = (C: C, p: string, n: number) => { C.G.jog[p].mao.push(...daFonte(C, n)); };

export function tirarDaMao(G: BangState, p: string, c: Carta) {
  const m = G.jog[p].mao;
  const i = m.indexOf(c);
  if (i >= 0) m.splice(i, 1);
  return i >= 0;
}
export function tirarDaMesa(G: BangState, p: string, c: Carta) {
  const m = G.jog[p].mesa;
  const i = m.indexOf(c);
  if (i >= 0) m.splice(i, 1);
  return i >= 0;
}
/** Carta ao acaso da mao de `q` (ou null). */
export function sortearDaMao(C: C, q: string): Carta | null {
  const m = C.G.jog[q].mao;
  if (!m.length) return null;
  return m.splice(C.random.Die(m.length) - 1, 1)[0];
}

/** Cada "Sorte!" do jogo: nome no historico e o que conta como certo. */
export const SORTES: Record<string, { motivo: string; bom: (naipe: Naipe, n: number) => boolean }> = {
  barril: { motivo: 'Barril', bom: (s) => s === 'H' },
  julia: { motivo: 'Júlia Talho', bom: (s) => s === 'H' || s === 'D' },
  terencio: { motivo: 'Terêncio', bom: (s) => s !== 'S' },
  helena: { motivo: 'Helena', bom: (s) => s === 'H' || s === 'D' },
  navalha: { motivo: 'Revólver-Faca', bom: (_s, n) => n >= 11 },
  certeiro: { motivo: 'Cido Certeiro', bom: (s) => s === 'S' },
  dinamite: { motivo: 'Dinamite', bom: (s, n) => !(s === 'S' && n >= 2 && n <= 9) },
  cadeia: { motivo: 'Cadeia', bom: (s) => s === 'H' },
  serpente: { motivo: 'Cascavel', bom: (s) => s !== 'S' },
  dom: { motivo: 'Dom Relógio', bom: (s) => s === 'H' || s === 'D' },
  vinganca: { motivo: 'Vingança', bom: (s) => s === 'H' },
  procurados: { motivo: 'Mais Procurados', bom: (s) => s !== 'S' },
  refeitorio: { motivo: 'Vagão-Restaurante', bom: (s) => s === 'H' },
  bomba: { motivo: 'Bomba', bom: (s) => s === 'H' || s === 'D' },
  rum: { motivo: 'Rum', bom: () => true },
};
export const resultadoDe = (G: BangState, regra: string, c: Carta) => SORTES[regra].bom(naipe(G, c), numeroDe(c));
/** Bola de Feno carregada de `p`, se valer agora. */
export const fenoDe = (G: BangState, p: string) => (mesaVale(G, p) ? G.jog[p].mesa.find((c) => tipoDe(c) === 'feno' && (G.cubos[c] ?? 0) > 0) : undefined);

/** Empilha um "Sorte!" por cima da tarefa atual; o resultado vai para o `campo` dela. */
export const sortear = (G: BangState, p: string, regra: string, campo = 'r') => empilhar(G, { k: 'sorte', p, regra, campo });

/** Vira as cartas da sorte (Tenorio fica com elas, uma a uma, ate ter 6). */
function virar(C: C, t: Tarefa) {
  const { G } = C;
  // Helena vira sozinha, nao e um jogador que "compra" (FAQ do Wild West Show)
  const sozinha = t.regra === 'helena';
  const n = sozinha ? 1 : (t.regra === 'rum' ? 3 : 0) + viradasNaSorte(G, t.p);
  t.viradas = doMonte(C, n);
  const na = (q: string) => G.jog[q].mao.length + (G.retidas[q]?.length ?? 0);
  const tenorio = sozinha ? undefined : vivos(G).find((q) => tem(G, q, 'tenorio') && na(q) < 6);
  for (const c of t.viradas as Carta[]) if (tenorio && na(tenorio) < 6) (G.retidas[tenorio] ??= []).push(c); else descartar(G, c);
}

// ---------- fim de jogo ----------

export function checarFim(C: C, morto: string, por: string | null) {
  const { G } = C;
  if (G.vencedor) return;
  const v = vivos(G).filter((p) => !G.jog[p].fantasma && !G.jog[p].sombra);
  const fim = (lado: Vencedor['lado'], ids: string[], texto: string) => {
    // o Renegado sombra ganha com o time em que esta
    const time = lado === 'foradalei' ? 'foradalei' : lado === 'lei' ? 'lei' : null;
    for (const q of G.ordem) if (time && G.jog[q].lado === time && !ids.includes(q)) ids.push(q);
    G.vencedor = { lado, ids, texto };
    G.pilha = [];
    log(C, texto);
  };
  if (ev(G, 'espetaculo')) {
    if (v.length === 1) fim(G.jog[v[0]].papel, v, `{${v[0]}} é o último de pé e venceu o espetáculo!`);
    return;
  }
  if (G.trio) {
    if (v.length === 1) return fim(G.jog[v[0]].papel, v, `{${v[0]}} foi o último de pé e venceu!`);
    if (G.trio.sobrevivencia) return;
    if (por && G.trio.alvo[por] === morto && G.jog[por].vivo) return fim(G.jog[por].papel, [por], `{${por}} cumpriu o objetivo e venceu!`);
    G.trio.sobrevivencia = true;
    return;
  }
  const papel = (r: Papel) => G.ordem.filter((p) => G.jog[p].papel === r);
  const xerife = papel('xerife')[0];
  if (!v.includes(xerife)) {
    if (v.length === 1 && G.jog[v[0]].papel === 'renegado') return fim('renegado', v, `O Xerife caiu: {${v[0]}}, o Renegado, venceu sozinho!`);
    return fim('foradalei', papel('foradalei'), 'O Xerife caiu: os Fora da Lei venceram!');
  }
  if (!v.some((p) => G.jog[p].papel === 'foradalei' || G.jog[p].papel === 'renegado')) {
    return fim('lei', [xerife, ...papel('ajudante')], 'A lei venceu: Xerife e Ajudantes limparam a cidade!');
  }
}

// ---------- tarefas ----------

export const empilhar = (G: BangState, ...emOrdem: Tarefa[]) => { G.pilha.push(...emOrdem.reverse()); };
const pop = (G: BangState) => G.pilha.pop()!;

const DO_TURNO = ['jogar', 'identidade', 'algemas', 'claus', 'refeitorio', 'mapa', 'vera', 'gregorio', 'youl', 'compra', 'fimCompra', 'serpente', 'prisao', 'dinamite', 'inicio', 'evento', 'fimTurno', 'descartar', 'posTurno'];

function morrer(C: C, p: string, por: string | null) {
  const { G } = C;
  const j = G.jog[p];
  // Vagao Assombrado: nao sai do jogo, so fica sem vida
  if (j.mesa.some((c) => tipoDe(c) === 'assombrado') && !j.assombrado) {
    j.assombrado = true;
    j.vida = 0;
    log(C, `{${p}} continua no jogo como assombração.`);
    return;
  }
  const procurado = !j.fantasma && temEq(G, p, 'procurado');
  for (const e of j.equip ?? []) G.equipDescarte.push(e);
  j.equip = [];
  if (!j.fantasma) {
    G.primeiroMorto ??= p;
    log(C, `{${p}} foi eliminado. Era ${NOME_PAPEL[j.papel]}.`);
  } else log(C, `O fantasma de {${p}} vai embora.`);
  delete j.fantasma;
  delete j.assombrado;
  delete j.cargas;
  j.vivo = false;
  j.vida = 0;
  const cartas = [...j.mao, ...j.mesa, ...(G.retidas[p] ?? [])];
  const emJogo = [...j.mesa];
  j.mao = [];
  j.mesa = [];
  delete G.retidas[p];

  // Some da pilha o que era do morto; se era o turno dele, o proximo entra no lugar.
  const primeira = G.pilha.findIndex((t) => DO_TURNO.includes(t.k) && t.p === p);
  G.pilha = G.pilha.filter((t) => !((DO_TURNO.includes(t.k) && t.p === p) || ((t.k === 'tiro' || t.k === 'exige') && t.alvo === p)));
  if (primeira >= 0) G.pilha.splice(primeira, 0, { k: 'proximo', de: p });
  for (const t of G.pilha) if (t.k === 'loja') {
    t.ordem = t.ordem.filter((q: string) => q !== p);
    if (t.espera === p) t.espera = undefined;
  }

  checarFim(C, p, por);
  if (G.vencedor) { for (const c of cartas) descartar(G, c); return; }

  // Abutre (e Vera copiando): as cartas se dividem, comecando por quem vem primeiro depois do morto.
  const herdeiros = aPartirDe(G, p).filter((q) => tem(G, q, 'abutre'));
  const resto: Tarefa = { k: 'espolio', p, por, procurado };
  if (herdeiros.length && cartas.length) {
    log(C, `${herdeiros.map((q) => `{${q}}`).join(' e ')} ${herdeiros.length > 1 ? 'dividem' : 'fica com'} as cartas de {${p}}.`);
    empilhar(G, { ...resto, k: 'partilha', cartas, emJogo, fila: herdeiros });
    return;
  }
  // o eliminado escolhe a ordem do descarte (vagoes voltam direto para a pilha deles)
  for (const c of cartas.filter(ehVagao)) descartar(G, c);
  const soltas = cartas.filter((c) => !ehVagao(c));
  if (soltas.length > 1) { empilhar(G, { ...resto, cartas: soltas }); return; }
  for (const c of soltas) descartar(G, c);
  posMorte(C, resto);
}

/** O que vem depois de as cartas do morto terem um destino: coveiros e recompensas. */
function posMorte(C: C, t: Tarefa) {
  const { G } = C;
  const p = t.p as string;
  const k = t.por && t.por !== p && G.jog[t.por].vivo ? (t.por as string) : null;
  for (const q of vivos(G)) {
    if (tem(G, q, 'coveiro')) curar(G, q, 2);
    if (tem(G, q, 'achador')) comprar(C, q, 2);
  }
  if (!k) return;
  if (t.procurado) recompensaProcurado(C, k);
  if (G.trio) { comprar(C, k, 3); log(C, `{${k}} compra 3 de recompensa.`); return; }
  const j = G.jog[p];
  if (j.papel === 'foradalei') { comprar(C, k, 3); log(C, `{${k}} compra 3 de recompensa.`); }
  if (j.papel === 'ajudante' && G.jog[k].papel === 'xerife') {
    for (const c of [...G.jog[k].mao, ...G.jog[k].mesa]) descartar(G, c);
    G.jog[k].mao = [];
    G.jog[k].mesa = [];
    log(C, `O Xerife {${k}} eliminou um Ajudante e perde todas as cartas.`);
  }
}

export const NOME_PAPEL: Record<Papel, string> = { xerife: 'Xerife', ajudante: 'Ajudante', foradalei: 'Fora da Lei', renegado: 'Renegado' };

/** Poderes que disparam quando alguem perde vida e sobrevive. */
function aoFerir(C: C, p: string, n: number, de: string | null, ultima = false) {
  const { G } = C;
  ouroAoFerir(C, p, n, ultima);
  if (tem(G, p, 'julia') && de && de !== p && G.jog[de].vivo) empilhar(G, { k: 'julia', p, de });
  if (tem(G, p, 'tiao')) { comprar(C, p, n); log(C, `{${p}} compra ${n} por ter se ferido.`); }
  if (tem(G, p, 'cobrador') && de && de !== p && G.jog[de].vivo) {
    let levou = 0;
    for (let i = 0; i < n; i++) {
      const c = sortearDaMao(C, de);
      if (c) { G.jog[p].mao.push(c); levou++; reembolsar(C, de, p); }
    }
    if (levou) log(C, `{${p}} pega ${levou} da mão de {${de}}.`);
  }
}

/** Um Tiro contra `alvo`. `de` e o responsavel. */
export const tiroEm = (de: string | null, alvo: string, faltam = 1, motivo = 'Tiro'): Tarefa => ({ k: 'tiro', de, alvo, faltam, motivo });

/** Moira: usou Errou!/Cerveja/Tiro fora do seu turno, compra 1. */
const troco = (C: C, p: string, c: Carta) => {
  if (p !== C.G.vez && tem(C.G, p, 'moira') && ['errou', 'cerveja', 'tiro'].includes(tipoDe(c))) comprar(C, p, 1);
};

/** O tiro pegou: vida, Escopeta e Cabeca a Premio. */
function acertou(C: C, t: Tarefa) {
  const { G } = C;
  const de = t.de as string | null;
  const depois: Tarefa[] = [{ k: 'dano', p: t.alvo, n: t.dano ?? 1, de, ...(t.anula ? { anula: true, alvo: t.alvo } : {}) }];
  if (de && de !== t.alvo && G.jog[de].vivo && conta(G, de, ['escopeta'])) depois.push({ k: 'escopeta', alvo: t.alvo, de });
  if (de && de !== t.alvo && t.carta && naMesa(G, t.alvo, 'taglia').length && G.jog[de].vivo) comprar(C, de, 1);
  empilhar(G, ...depois);
}

/** Ultimo instante de quem esta no topo (tarefa "morrendo"): Terencio ainda tenta a sorte. */
function sucumbir(C: C, t: Tarefa) {
  const { G } = C;
  pop(G);
  if (tem(G, t.p, 'terencio')) { empilhar(G, { k: 'terencio', p: t.p, n: t.n, de: t.de }); return; }
  morrer(C, t.p, t.de);
}

const EXEC: Record<string, (C: C, t: Tarefa) => void> = {
  sorte(C, t) {
    const { G } = C;
    if (!t.viradas) virar(C, t);
    const viradas = t.viradas as Carta[];
    if (t.res === undefined) {
      if (t.regra === 'rum') t.res = Math.min(4, new Set(viradas.map((c) => naipe(G, c))).size);
      else {
        const saidas = viradas.map((c) => resultadoDe(G, t.regra, c));
        // Nico Trevo e Ferradura: quem tira a sorte escolhe a carta, quando isso muda algo
        if (saidas.includes(true) && saidas.includes(false)) { t.modo = 'escolher'; t.espera = t.p; return; }
        t.res = saidas[0] ?? false;
      }
    }
    // Bola de Feno: qualquer um pode mandar repetir, tenha dado certo ou nao
    t.fila = ((t.fila ?? aPartirDe(G, t.p)) as string[]).filter((q) => G.jog[q].vivo && fenoDe(G, q));
    if (t.fila.length) { t.modo = 'feno'; t.espera = t.fila[0]; return; }
    pop(G);
    log(C, `{${t.p}} tentou a sorte (${SORTES[t.regra].motivo}): ${viradas.map(rotulo).join(' e ')} — ${t.regra === 'rum' ? `${t.res} naipe(s)` : t.res ? 'deu certo' : 'não deu'}.`);
    G.pilha[G.pilha.length - 1][t.campo] = t.res;
  },
  julia(C, t) {
    const { G } = C;
    if (t.r === undefined) return sortear(G, t.p, 'julia');
    pop(G);
    if (t.r && G.jog[t.de].vivo) empilhar(G, tiroEm(t.p, t.de, 1, 'Júlia Talho'));
  },
  terencio(C, t) {
    const { G } = C;
    if (t.r === undefined) return sortear(G, t.p, 'terencio');
    pop(G);
    if (!t.r) return morrer(C, t.p, t.de);
    G.jog[t.p].vida = 1;
    comprar(C, t.p, 1);
    aoFerir(C, t.p, t.n, t.de);
  },
  rum(C, t) {
    pop(C.G);
    curar(C.G, t.p, t.r);
    log(C, `{${t.p}} recupera ${t.r} com o Rum.`);
  },
  /** Revolver-Faca e Cido Certeiro tiram a sorte antes de o tiro sair. */
  disparo(C, t) {
    const { G } = C;
    if (t.navalha) {
      if (t.volta === undefined) return sortear(G, t.p, 'navalha', 'volta');
      t.navalha = false;
      if (t.volta && G.descarte.includes(t.c)) { G.descarte.splice(G.descarte.lastIndexOf(t.c), 1); G.jog[t.p].mao.push(t.c); }
    }
    if (t.certeiro) {
      if (t.certo === undefined) return sortear(G, t.p, 'certeiro', 'certo');
      if (t.certo) t.tiro.inevitavel = true;
    }
    pop(G);
    lancar(G, t.alvo, t.c, t.p, t.tiro, t.comum);
  },
  abigail(C, t) { t.espera = t.alvo; },
  espolio(_C, t) { t.espera = t.p; },
  partilha(C, t) {
    const { G } = C;
    const cartas = t.cartas as Carta[];
    // sem escolha a fazer (um herdeiro so, ou so cartas da mao): divide de uma vez
    if (t.fila.length > 1 && cartas.some((c) => t.emJogo.includes(c))) { t.espera = t.fila[0]; return; }
    pop(G);
    C.random.Shuffle(cartas).forEach((c, i) => G.jog[t.fila[i % t.fila.length]].mao.push(c));
    posMorte(C, t);
  },
  turno(C, t) {
    const { G } = C;
    pop(G);
    if (G.pula[t.p] && G.jog[t.p].vivo) {
      delete G.pula[t.p];
      log(C, `{${t.p}} perde o turno.`);
      empilhar(G, { k: 'proximo', de: t.p });
      return;
    }
    G.vez = t.p;
    G.jogadas = 0;
    G.marrom = null;
    G.tiros = 0;
    G.sino = false;
    G.verdes = [];
    if (!G.usos.troca) G.trocas = 0;
    G.usos = {};
    G.obrigado = null;
    G.outroTurno = false;
    G.turno++;
    const j = G.jog[t.p];
    delete j.copia;
    const passos: Tarefa[] = [];
    if (j.papel === 'xerife' && !t.extra && ++G.turnosXerife >= 2 && G.eventos.length) passos.push({ k: 'evento', p: t.p });
    G.algemas = null;
    passos.push(...(ev(G, 'identidade') && G.jog[t.p].reserva ? [{ k: 'identidade', p: t.p }] : []), { k: 'inicio', p: t.p }, { k: 'dinamite', p: t.p }, { k: 'prisao', p: t.p }, { k: 'serpente', p: t.p }, { k: 'bomba', p: t.p }, { k: 'refeitorio', p: t.p }, { k: 'mapa', p: t.p }, { k: 'vera', p: t.p }, { k: 'gregorio', p: t.p }, { k: 'youl', p: t.p }, { k: 'compra', p: t.p }, { k: 'fimCompra', p: t.p, antes: null }, { k: 'algemas', p: t.p }, { k: 'jogar', p: t.p, extra: !!t.extra });
    empilhar(G, ...passos);
    if (!t.extra) G.semExpresso = null;
    // cada turno do Xerife (do Ajudante, com 3) puxa o trem
    if (G.trem && G.jog[t.p].papel === (G.trio ? 'ajudante' : 'xerife')) andar(C);
  },
  gregorio(C, t) {
    if (C.G.jog[t.p].pessoa !== 'baralho' || ev(C.G, 'ressaca')) pop(C.G);
    else t.espera = t.p;
  },
  youl(C, t) {
    const { G } = C;
    if (!t.fila) t.fila = tem(G, t.p, 'iolanda') ? aPartirDe(G, t.p).filter((q) => q !== t.p && G.jog[q].mao.length > G.jog[t.p].mao.length) : [];
    t.fila = t.fila.filter((q: string) => G.jog[q].vivo && G.jog[q].mao.length);
    if (!t.fila.length) { pop(G); return; }
    t.espera = t.fila[0];
  },
  helena(C, t) {
    const { G } = C;
    if (t.r === undefined) return sortear(G, t.p, 'helena');
    pop(G);
    if (!t.r) return;
    const quem = vivos(G).filter((q) => G.jog[q].papel !== 'xerife');
    const papeis = C.random.Shuffle(quem.map((q) => G.jog[q].papel));
    quem.forEach((q, i) => { G.jog[q].papel = papeis[i]; });
    log(C, 'Os papéis foram redistribuídos!');
  },
  /** Vira a proxima carta do espetaculo. */
  espetaculo(C, t) {
    const { G } = C;
    pop(G);
    if (!G.show.length) return;
    G.wws = G.show.pop()!;
    log(C, `O espetáculo mudou: ${EVENTOS[G.wws].nome}.`);
    if (ev(G, 'helena')) empilhar(G, { k: 'helena', p: t.p });
    if (ev(G, 'espetaculo')) checarFim(C, '', null);
  },
  evento(C, t) {
    const { G } = C;
    pop(G);
    G.evento = G.eventos.pop()!;
    log(C, `Novo evento: ${EVENTOS[G.evento].nome}.`);
    const todos = aPartirDe(G, t.p);
    if (ev(G, 'medico')) {
      const menor = Math.min(...todos.map((q) => G.jog[q].vida));
      for (const q of todos) if (G.jog[q].vida === menor) curar(G, q, 1);
    }
    if (ev(G, 'ferraz')) empilhar(G, ...todos.filter((q) => G.jog[q].mesa.some((c) => ehAzul(c))).map((q): Tarefa => ({ k: 'ferraz', alvo: q })));
    if (ev(G, 'roleta')) empilhar(G, { k: 'roleta', alvo: todos[0] });
  },
  /** Efeitos de comeco de turno (antes de tudo); tambem traz de volta quem pode. */
  josias(_C, t) { t.espera = t.p; },
  inicio(C, t) {
    const { G } = C;
    const j = G.jog[t.p];
    if (!t.voltou) {
      t.voltou = true;
      if (!j.vivo) {
        if (G.exp.includes('sombra') && !G.trio && !ev(G, 'camposanto') && !ev(G, 'fantasma')) {
          j.vivo = true; j.sombra = true; j.vida = 0;
          if (j.papel === 'renegado') {
            // conta os papeis abertos (menos o proprio): empate vai para os fora da lei
            const abertos = G.ordem.filter((q) => q !== t.p && (!G.jog[q].vivo || G.jog[q].papel === 'xerife'));
            const lei = abertos.filter((q) => ['xerife', 'ajudante'].includes(G.jog[q].papel) || G.jog[q].lado === 'lei').length;
            const fora = abertos.filter((q) => G.jog[q].papel === 'foradalei' || G.jog[q].lado === 'foradalei').length;
            j.lado = lei > fora ? 'lei' : 'foradalei';
          }
          log(C, `{${t.p}} volta como sombra.`);
        } else if (ev(G, 'camposanto')) {
          // papel sorteado entre os dos eliminados (inclusive o proprio)
          const mortos = G.ordem.filter((q) => !G.jog[q].vivo);
          const q = mortos[C.random.Die(mortos.length) - 1];
          [j.papel, G.jog[q].papel] = [G.jog[q].papel, j.papel];
          j.vivo = true; j.vida = 1;
          log(C, `{${t.p}} sai do campo-santo.`);
        } else if (ev(G, 'fantasma')) {
          j.vivo = true; j.fantasma = true; j.vida = 0;
          log(C, `{${t.p}} volta como fantasma.`);
        } else if (ev(G, 'morto') && G.primeiroMorto === t.p && !G.finadoVoltou) {
          j.vivo = true; j.vida = 2; G.finadoVoltou = true;
          comprar(C, t.p, 2);
          log(C, `{${t.p}} volta do mundo dos mortos.`);
        } else { G.pilha = G.pilha.filter((x) => !(DO_TURNO.includes(x.k) && x.p === t.p)); empilhar(G, { k: 'proximo', de: t.p }); return; }
      }
    }
    if (ev(G, 'valentim') && !t.trocou) {
      t.trocou = true;
      const n = j.mao.length;
      for (const c of j.mao) descartar(G, c);
      j.mao = [];
      comprar(C, t.p, n);
    }
    if (ev(G, 'pacto') && j.vida > 1 && vivos(G).some((q) => q !== t.p && G.jog[q].vida < G.jog[q].max)) { t.espera = t.p; return; }
    pop(G);
    if (ev(G, 'solpino')) empilhar(G, { k: 'dano', p: t.p, n: 1, de: null });
    if (ev(G, 'chumbo')) empilhar(G, ...j.mao.map(() => tiroEm(null, t.p, 1, 'Chuva de Chumbo')));
  },
  fimCompra(C, t) {
    const { G } = C;
    const mao = G.jog[t.p].mao;
    if (ev(G, 'leioeste') && !t.visto) {
      t.visto = true;
      const c = mao[t.antes + 1];
      if (c) { G.obrigado = c; log(C, `{${t.p}} mostra ${nomeCarta(c)}: tem que jogar, se puder.`); }
    }
    if (tem(G, t.p, 'poupanca') && !t.poupou && mao.length > (t.antes ?? 0)) { t.espera = t.p; t.modo = 'poupanca'; return; }
    delete t.modo;
    if (ev(G, 'rancho') && mao.length) { t.espera = t.p; return; }
    pop(G);
  },
  ferraz(C, t) {
    if (!C.G.jog[t.alvo].vivo || !C.G.jog[t.alvo].mesa.some((c) => ehAzul(c))) pop(C.G);
    else t.espera = t.alvo;
  },
  roleta(C, t) {
    if (!C.G.jog[t.alvo].vivo) t.alvo = aPartirDe(C.G, t.alvo)[0];
    t.espera = t.alvo;
  },
  ricochete(C, t) {
    if (!C.G.jog[t.alvo].vivo || !C.G.jog[t.alvo].mesa.includes(t.item)) pop(C.G);
    else t.espera = t.alvo;
  },
  posTurno(C, t) {
    const { G } = C;
    const j = G.jog[t.p];
    if (!t.pago) {
      t.pago = true;
      const extra = j.vivo ? (temVagao(G, t.p, 'cofre') ? 1 : 0) + (tem(G, t.p, 'texano') ? 1 : 0) : 0;
      if (extra) comprar(C, t.p, extra);
    }
    if (j.vivo && !j.fantasma && !j.sombra && !G.outroTurno && !t.extra) {
      if (tem(G, t.p, 'dom') && !t.preso) {
        if (t.dom === undefined) return sortear(G, t.p, 'dom', 'dom');
      }
      if (!t.dom && ev(G, 'vinganca')) {
        if (t.vinganca === undefined) return sortear(G, t.p, 'vinganca', 'vinganca');
      }
    }
    pop(G);
    if (j.fantasma) { empilhar(G, { k: 'proximo', de: t.p }); morrer(C, t.p, null); return; }
    if (j.sombra) {
      // sombra sai de novo: nao conta como eliminacao
      for (const c of [...j.mao, ...j.mesa]) descartar(G, c);
      for (const e of j.equip ?? []) G.equipDescarte.push(e);
      j.mao = []; j.mesa = []; j.equip = [];
      j.vivo = false;
      delete j.sombra;
      empilhar(G, { k: 'proximo', de: t.p });
      return;
    }
    if (G.outroTurno && j.vivo) { empilhar(G, { k: 'turno', p: t.p, extra: true }); return; }
    if (j.vivo && (t.dom || t.vinganca)) { empilhar(G, { k: 'turno', p: t.p, extra: true }); return; }
    empilhar(G, { k: 'proximo', de: t.p });
  },
  proximo(C, t) {
    pop(C.G);
    empilhar(C.G, { k: 'turno', p: proximo(C.G, t.de) });
  },
  dinamite(C, t) {
    const { G } = C;
    const d = naMesa(G, t.p, 'dinamite')[0];
    if (!d || ev(G, 'laco')) { pop(G); return; }
    if (t.r === undefined) return sortear(G, t.p, 'dinamite');
    pop(G);
    tirarDaMesa(G, t.p, d);
    if (!t.r) {
      descartar(G, d);
      log(C, `A Dinamite explodiu em {${t.p}}!`);
      empilhar(G, { k: 'dano', p: t.p, n: 3, de: null });
    } else {
      const prox = aPartirDe(G, t.p).filter((q) => q !== t.p && !naMesa(G, q, 'dinamite').length)[0] ?? t.p;
      G.jog[prox].mesa.push(d);
      log(C, `A Dinamite passa para {${prox}}.`);
    }
  },
  prisao(C, t) {
    const { G } = C;
    const c = naMesa(G, t.p, 'cadeia')[0];
    if (!c || ev(G, 'laco')) { pop(G); return; }
    if (t.r === undefined) return sortear(G, t.p, 'cadeia');
    pop(G);
    tirarDaMesa(G, t.p, c);
    descartar(G, c);
    if (t.r) { log(C, `{${t.p}} escapou da cadeia.`); return; }
    log(C, `{${t.p}} fica preso e perde o turno.`);
    const extra = G.pilha.some((x) => x.k === 'jogar' && x.p === t.p && x.extra);
    // a Bomba ainda e conferida (por ultimo) mesmo com o turno perdido
    const bomba = G.pilha.find((x) => x.k === 'bomba' && x.p === t.p);
    G.pilha = G.pilha.filter((x) => x !== bomba && !(DO_TURNO.includes(x.k) && x.p === t.p));
    empilhar(G, { k: 'posTurno', p: t.p, extra, preso: true });
    if (bomba) G.pilha.push(bomba);
  },
  vera(C, t) {
    if (C.G.jog[t.p].pessoa !== 'vera' || vivos(C.G).length < 2) pop(C.G);
    else t.espera = t.p;
  },
  serpente(C, t) {
    const { G } = C;
    if (ev(G, 'laco') || !naMesa(G, t.p, 'serpente').length) { pop(G); return; }
    if (t.r === undefined) return sortear(G, t.p, 'serpente');
    pop(G);
    if (!t.r) empilhar(G, { k: 'dano', p: t.p, n: 1, de: null });
  },
  compra(C, t) {
    const { G } = C;
    const p = t.p;
    const marca = G.pilha.find((x) => x.k === 'fimCompra' && x.p === p);
    if (marca && marca.antes === null) marca.antes = G.jog[p].mao.length;
    if (ev(G, 'aguardente') && !t.decidido && G.jog[p].vida < G.jog[p].max) { t.espera = p; t.modo = 'aguardente'; return; }
    if (ev(G, 'cacto')) { t.espera = p; t.modo = 'cacto'; return; }
    const total = quantasCompra(G, p);
    const outros = vivos(G).filter((q) => q !== p && G.jog[q].mao.length);
    if (total > 0) {
      if (tem(G, p, 'claus')) {
        pop(G);
        const cartas = daFonte(C, vivos(G).length + total - 1);
        empilhar(G, { k: 'claus', p, cartas, fila: aPartirDe(G, p).filter((q) => q !== p) });
        return;
      }
      if (tem(G, p, 'evelina')) { t.espera = p; t.modo = 'evelina'; return; }
      if (tem(G, p, 'maoleve') && outros.length) { t.espera = p; t.modo = 'maoleve'; return; }
      if (tem(G, p, 'sucata') && G.descarte.length) { t.espera = p; t.modo = 'sucata'; return; }
      if (tem(G, p, 'rapa') && vivos(G).some((q) => G.jog[q].mesa.length)) { t.espera = p; t.modo = 'rapa'; return; }
      if (tem(G, p, 'dita')) { t.espera = p; t.modo = 'dita'; t.cartas = daFonte(C, 3); return; }
    }
    pop(G);
    if (tem(G, p, 'rubi') && total > 1) {
      compraFase(C, p, 1);
      const [c] = daFonte(C, 1);
      if (!c) return;
      G.jog[p].mao.push(c);
      const extra = naipe(G, c) === 'H' || naipe(G, c) === 'D';
      log(C, `{${p}} mostra ${nomeCarta(c)}${extra ? ' e compra mais uma' : ''}.`);
      compraFase(C, p, total - 2 + (extra ? 1 : 0));
      return;
    }
    compraFase(C, p, total);
  },
  jogar(_C, t) { t.espera = t.p; },
  identidade(C, t) { if (C.G.jog[t.p].vivo && C.G.jog[t.p].reserva) t.espera = t.p; else pop(C.G); },
  algemas(C, t) { if (ev(C.G, 'algemas') && C.G.jog[t.p].vivo) t.espera = t.p; else pop(C.G); },
  /** Klaus: fica com o que sobrar depois de dar 1 a cada um. */
  claus(C, t) {
    const { G } = C;
    t.fila = (t.fila as string[]).filter((q) => G.jog[q].vivo);
    if (t.fila.length && t.cartas.length && G.jog[t.p].vivo) { t.espera = t.p; return; }
    pop(G);
    G.jog[t.p].mao.push(...t.cartas);
  },
  fimTurno(C, t) {
    const { G } = C;
    if (ev(G, 'exigente') && !t.cobrado && G.jogadas < 3) {
      t.cobrado = true;
      log(C, `{${t.p}} jogou menos de 3 cartas.`);
      empilhar(G, { k: 'dano', p: t.p, n: 1, de: null });
      return;
    }
    pop(G);
    const fim: Tarefa = { k: 'posTurno', p: t.p, extra: t.extra };
    if (!G.jog[t.p].fantasma && !G.jog[t.p].sombra && G.jog[t.p].mao.length > limiteMao(G, t.p)) { empilhar(G, { k: 'descartar', p: t.p }, fim); return; }
    empilhar(G, fim);
  },
  descartar(C, t) {
    if (C.G.jog[t.p].mao.length <= limiteMao(C.G, t.p)) pop(C.G);
    else t.espera = t.p;
  },
  tiro(C, t) {
    const { G } = C;
    if (!G.jog[t.alvo].vivo) { pop(G); return; }
    if (!t.visto) { t.visto = true; lance(G, { t: 'tiro', de: t.de ?? undefined, alvo: t.alvo }); }
    if (t.inevitavel) { pop(G); acertou(C, t); return; }
    if (t.barrilOk !== undefined) {
      if (t.barrilOk) t.faltam--;
      delete t.barrilOk;
    }
    if (t.faltam <= 0) {
      pop(G);
      log(C, `{${t.alvo}} desviou.`);
      lance(G, { t: 'desvio', de: t.de ?? undefined, alvo: t.alvo });
      if (t.cacto) curarCacto(G, t.fonte, t.alvo);
      // Por um Triz! / Volta-Volta: a carta que atiraram vai para quem desviou
      if (t.evitou) devolver(G, t.fonte, t.alvo);
      cancelado(C, t);
      return;
    }
    t.espera = t.alvo;
  },
  dano(C, t) {
    const { G } = C;
    const j = G.jog[t.p];
    if (!j.vivo || j.fantasma || j.sombra || j.assombrado) { pop(G); return; }
    if (!t.oferecido) {
      t.oferecido = true;
      const quem = salvadores(G, t.p);
      if (quem.length) { empilhar(G, ...quem.map((q): Tarefa => ({ k: 'salvo', alvo: t.p, p2: q }))); return; }
    }
    pop(G);
    if (t.anula) G.anulando = t.p;
    // quem salvou compra 2 (do monte ou da mao de quem sobreviveu)
    const muralhas: string[] = [];
    if (j.vida - Math.max(0, t.n) > 0) for (const s of t.salvos ?? []) {
      if (s.de === 'mao') for (let i = 0; i < 2; i++) { const c = sortearDaMao(C, t.p); if (c) { G.jog[s.quem].mao.push(c); muralhas.push(s.quem); } }
      else comprar(C, s.quem, 2);
    }
    for (const quem of muralhas) revide(C, t.p, quem);
    if (t.n <= 0) return;
    j.vida -= t.n;
    lance(G, { t: 'dano', alvo: t.p, v: t.n });
    log(C, `{${t.p}} perde ${t.n} ${t.n > 1 ? 'vidas' : 'vida'}.`);
    if (t.de && t.de !== t.p) ganhar(G, t.de, t.n);
    if (j.vida <= 0) empilhar(G, { k: 'morrendo', p: t.p, n: t.n, de: t.de });
    else aoFerir(C, t.p, t.n, t.de);
  },
  morrendo(C, t) {
    const { G } = C;
    const j = G.jog[t.p];
    if (j.vida > 0) { pop(G); aoFerir(C, t.p, t.n, t.de, true); return; }
    // Quantas vidas ainda da para recuperar agora.
    const cervejas = cervejaSalva(G, t.p) ? j.mao.filter((c) => tipoDe(c) === 'cerveja').length : 0;
    const alforje = temEq(G, t.p, 'alforje') ? Math.floor(G.ouro![t.p] / 2) : 0;
    const possivel = cervejas * valorCerveja(G, t.p) + alforje + (tem(G, t.p, 'raiz') ? Math.floor(j.mao.length / 2) : 0);
    if (j.vida + possivel <= 0) { sucumbir(C, t); return; }
    t.espera = t.p;
  },
  /** Duelo e Emboscada: o alvo descarta um Tiro ou perde 1 vida. */
  exige(C, t) {
    if (!C.G.jog[t.alvo].vivo) pop(C.G);
    else t.espera = t.alvo;
  },
  loja(C, t) {
    const { G } = C;
    if (!t.ordem.length || !t.cartas.length) { for (const c of t.cartas) descartar(G, c); pop(G); return; }
    if (t.cartas.length === 1) {
      G.jog[t.ordem[0]].mao.push(t.cartas[0]);
      log(C, `{${t.ordem[0]}} fica com ${nomeCarta(t.cartas[0])}.`);
      pop(G);
      return;
    }
    t.espera = t.ordem[0];
  },
};

/** Resposta do jogador ao topo da pilha. Devolve false (sem mexer em nada) se for invalida. */
export interface Resposta { cartas?: Carta[]; op?: string; alvo?: string; alvo2?: string; avancar?: boolean; /** Cargas gastas, uma entrada por carga. */ pagar?: string[] }
/** Cacto: desviou um tiro de copas ou ouros, recupera 1 vida. */
function curarCacto(G: BangState, fonte: Carta | null | undefined, p: string) {
  if (fonte && vermelha(G, fonte)) curar(G, p, 1);
}

/** Tira a carta do descarte e poe na mao de `q` (vagoes nunca vao para a mao). */
function devolver(G: BangState, c: Carta | null | undefined, q: string) {
  if (!c || !G.descarte.includes(c) || ehVagao(c)) return;
  G.descarte.splice(G.descarte.lastIndexOf(c), 1);
  G.jog[q].mao.push(c);
}

/** Descarta um Errou! (da mao ou verde da mesa) em resposta. */
export function usarErrou(C: C, p: string, r: Resposta): boolean {
  const { G } = C;
  const c = r.cartas?.[0];
  if (!c || r.cartas!.length !== 1 || !valeErrou(G, p, c)) return false;
  if (r.pagar !== undefined && (tipoDe(c) !== 'agacha' || !podePagar(G, p, r.pagar) || r.pagar.length !== 2)) return false;
  if (tipoDe(c) === 'caixa' && G.jog[p].mesa.includes(c)) {
    log(C, `{${p}} usou ${nomeCarta(c)}.`);
    lance(G, { t: 'carta', de: p, carta: c });
    gastar(C, p, c, 2);
    return true;
  }
  if (!tirarDaMao(G, p, c)) tirarDaMesa(G, p, c);
  descartar(G, c);
  log(C, `{${p}} usou ${nomeCarta(c)}.`);
  lance(G, { t: 'carta', de: p, carta: c });
  if (r.pagar) {
    pagar(C, p, r.pagar);
    G.descarte.splice(G.descarte.indexOf(c), 1);
    G.jog[p].mao.push(c);
  }
  if (defDe(c).ef?.compra) comprar(C, p, 1);
  troco(C, p, c);
  return true;
}

const vermelha = (G: BangState, c: Carta) => ['H', 'D'].includes(naipe(G, c));

const RESP: Record<string, (C: C, t: Tarefa, r: Resposta) => boolean> = {
  sorte(C, t, r) {
    const { G } = C;
    if (t.modo === 'escolher') {
      const c = r.cartas?.[0];
      if (!c || r.cartas!.length !== 1 || !t.viradas.includes(c)) return false;
      t.res = resultadoDe(G, t.regra, c);
      t.espera = undefined;
      return true;
    }
    if (r.op === 'nao') { t.fila.shift(); t.espera = undefined; return true; }
    const q = t.fila[0] as string;
    const feno = fenoDe(G, q);
    if (r.op !== 'repetir' || !feno) return false;
    log(C, `{${q}} usa a Bola de Feno: {${t.p}} repete a sorte.`);
    gastar(C, q, feno, 1);
    delete t.viradas;
    delete t.res;
    delete t.fila;
    t.espera = undefined;
    return true;
  },
  abigail(C, t, r) {
    const { G } = C;
    if (r.op !== 'ignorar' && r.op !== 'nao') return false;
    pop(G);
    if (r.op === 'nao') empilhar(G, t.seguir);
    else log(C, `{${t.alvo}} ignora ${nomeCarta(t.c)}.`);
    return true;
  },
  /** As cartas escolhidas vao por cima, na ordem dada (a ultima fica no topo). */
  espolio(C, t, r) {
    const { G } = C;
    const cartas = t.cartas as Carta[];
    const ordem = r.cartas ?? [];
    if (new Set(ordem).size !== ordem.length || !ordem.every((c) => cartas.includes(c))) return false;
    pop(G);
    for (const c of [...cartas.filter((x) => !ordem.includes(x)), ...ordem]) descartar(G, c);
    posMorte(C, t);
    return true;
  },
  /** Abutre + Vera (FAQ): um de cada vez, uma carta da mao ao acaso ou uma que estava na mesa. */
  partilha(C, t, r) {
    const { G } = C;
    const cartas = t.cartas as Carta[];
    let c: Carta;
    if (r.op === 'mao') {
      const mao = cartas.filter((x) => !t.emJogo.includes(x));
      if (!mao.length) return false;
      c = mao[C.random.Die(mao.length) - 1];
    } else {
      c = r.cartas?.[0] as Carta;
      if (r.cartas?.length !== 1 || !cartas.includes(c) || !t.emJogo.includes(c)) return false;
    }
    cartas.splice(cartas.indexOf(c), 1);
    const q = t.fila.shift() as string;
    t.fila.push(q);
    G.jog[q].mao.push(c);
    t.espera = undefined;
    return true;
  },
  gregorio(C, t, r) {
    if (r.op !== 'manter' && r.op !== 'trocar') return false;
    pop(C.G);
    if (r.op === 'trocar') sortearPoderes(C, t.p);
    return true;
  },
  youl(C, t, r) {
    const { G } = C;
    const q = t.fila[0] as string;
    const c = r.cartas?.[0];
    if (!c || r.cartas!.length !== 1 || !G.jog[q].mao.includes(c)) return false;
    tirarDaMao(G, q, c);
    G.jog[t.p].mao.push(c);
    log(C, `{${q}} entrega uma carta a {${t.p}}.`);
    reembolsar(C, q, t.p);
    t.fila.shift();
    t.espera = undefined;
    return true;
  },
  inicio(C, t, r) {
    const { G } = C;
    const p = t.p as string;
    if (r.op !== 'nao') {
      const q = r.alvo!;
      if (q === p || !G.jog[q]?.vivo || G.jog[q].vida >= G.jog[q].max) return false;
      G.jog[p].vida--;
      curar(G, q, 1);
      log(C, `{${p}} dá 1 vida para {${q}}.`);
    }
    t.espera = undefined;
    // nao pergunta de novo
    pop(G);
    if (ev(G, 'solpino')) empilhar(G, { k: 'dano', p, n: 1, de: null });
    return true;
  },
  josias(C, t, r) {
    return resolverJosias(C, t.p, t.equip, r);
  },
  fimCompra(C, t, r) {
    const { G } = C;
    const p = t.p as string;
    const cs = r.cartas ?? [];
    if (t.modo === 'poupanca') {
      if (cs.length !== 1 || !G.jog[p].mao.slice(t.antes).includes(cs[0])) return false;
      tirarDaMao(G, p, cs[0]);
      descartar(G, cs[0]);
      ganhar(G, p, 1);
      t.poupou = true;
      t.espera = undefined;
      return true;
    }
    if (new Set(cs).size !== cs.length || !cs.every((c) => G.jog[p].mao.includes(c))) return false;
    for (const c of cs) { tirarDaMao(G, p, c); descartar(G, c); }
    comprar(C, p, cs.length);
    if (cs.length) log(C, `{${p}} troca ${cs.length} no rancho.`);
    pop(G);
    return true;
  },
  ferraz(C, t, r) {
    const { G } = C;
    const c = r.cartas?.[0];
    if (!c || !G.jog[t.alvo].mesa.includes(c) || !ehAzul(c)) return false;
    tirarDaMesa(G, t.alvo, c);
    descartar(G, c);
    log(C, `{${t.alvo}} descarta ${nomeCarta(c)}.`);
    pop(G);
    return true;
  },
  roleta(C, t, r) {
    const { G } = C;
    const p = t.alvo as string;
    if (r.op === 'levar') { pop(G); empilhar(G, { k: 'dano', p, n: 2, de: null }); return true; }
    if (!usarErrou(C, p, r)) return false;
    t.alvo = proximoVivo(G, p);
    t.espera = undefined;
    return true;
  },
  ricochete(C, t, r) {
    const { G } = C;
    const p = t.alvo as string;
    if (r.op === 'levar') {
      pop(G);
      tirarDaMesa(G, p, t.item);
      descartar(G, t.item);
      log(C, `{${p}} perde ${nomeCarta(t.item)} no ricochete.`);
      reembolsar(C, p, t.de, t.item);
      return true;
    }
    const triz = tipoDe(r.cartas?.[0] ?? '') === 'triz';
    const cacto = tipoDe(r.cartas?.[0] ?? '') === 'cactus';
    if (!usarErrou(C, p, r)) return false;
    pop(G);
    if (triz) devolver(G, t.fonte, p);
    if (cacto) curarCacto(G, t.fonte, p);
    return true;
  },
  vera(C, t, r) {
    const { G } = C;
    const q = r.alvo!;
    if (q === t.p || !G.jog[q]?.vivo) return false;
    pop(G);
    G.jog[t.p].copia = G.jog[q].pessoa;
    log(C, `{${t.p}} copia o poder de {${q}}.`);
    return true;
  },
  identidade(C, t, r) {
    const { G } = C;
    if (r.op !== 'trocar' && r.op !== 'manter') return false;
    pop(G);
    if (r.op === 'manter') return true;
    const j = G.jog[t.p];
    j.pessoa = j.reserva!;
    delete j.reserva;
    delete j.copia;
    delete j.extras;
    j.max = PESSOAS[j.pessoa].vida + (j.papel === 'xerife' ? 1 : 0);
    j.vida = 2;
    if (j.pessoa === 'ringo') j.cargas = 4;
    log(C, `{${t.p}} agora é ${PESSOAS[j.pessoa].nome}.`);
    if (j.pessoa === 'baralho') sortearPoderes(C, t.p);
    return true;
  },
  algemas(C, t, r) {
    const { G } = C;
    if (!['S', 'H', 'D', 'C'].includes(r.op!)) return false;
    pop(G);
    G.algemas = r.op as Naipe;
    log(C, `{${t.p}} só usa cartas de ${{ S: 'espadas', H: 'copas', D: 'ouros', C: 'paus' }[G.algemas]} neste turno.`);
    return true;
  },
  claus(C, t, r) {
    const { G } = C;
    const c = r.cartas?.[0];
    if (!c || r.cartas!.length !== 1 || !t.cartas.includes(c)) return false;
    t.cartas.splice(t.cartas.indexOf(c), 1);
    G.jog[(t.fila as string[]).shift()!].mao.push(c);
    t.espera = undefined;
    return true;
  },
  compra(C, t, r) {
    const { G } = C;
    const p = t.p as string;
    const total = quantasCompra(G, p);
    if (t.modo === 'aguardente') {
      if (r.op === 'pular') { pop(G); curar(G, p, 1); log(C, `{${p}} pula a compra e recupera 1 vida.`); return true; }
      if (r.op !== 'comprar') return false;
      t.decidido = true;
      delete t.modo;
      t.espera = undefined;
      return true;
    }
    if (t.modo === 'evelina') {
      const alvos = (r.cartas ?? []) as string[];
      if (alvos.length > total || new Set(alvos).size !== alvos.length) return false;
      if (!alvos.every((q) => q !== p && G.jog[q]?.vivo && distancia(G, p, q) <= alcance(G, p))) return false;
      pop(G);
      compraFase(C, p, total - alvos.length);
      empilhar(G, ...alvos.map((q) => tiroEm(p, q, 1, 'Evelina')));
      return true;
    }
    if (t.modo === 'cacto') {
      if (r.op === 'parar' && t.acertos) { pop(G); return true; }
      if (r.op !== 'vermelho' && r.op !== 'preto') return false;
      const [c] = doMonte(C, 1);
      if (!c) { pop(G); return true; }
      const certo = vermelha(G, c) === (r.op === 'vermelho');
      log(C, `{${p}} chutou ${r.op} e saiu ${nomeCarta(c)}.`);
      if (certo) { G.jog[p].mao.push(c); t.acertos = (t.acertos ?? 0) + 1; } else { descartar(G, c); pop(G); }
      return true;
    }
    if (t.modo === 'maoleve') {
      if (r.op !== 'monte' && !(r.alvo && r.alvo !== p && G.jog[r.alvo]?.vivo && G.jog[r.alvo].mao.length)) return false;
      pop(G);
      if (r.op === 'monte') compraFase(C, p, total);
      else {
        compraFase(C, p, total - 1);
        empilhar(G, { k: 'tomar', de: p, alvo: r.alvo, item: 'mao', pegar: true });
      }
      return true;
    }
    if (t.modo === 'rapa') {
      const c = r.cartas?.[0];
      if (r.op === 'monte') { pop(G); compraFase(C, p, total); return true; }
      if (!c || !G.jog[r.alvo!]?.vivo || !G.jog[r.alvo!].mesa.includes(c)) return false;
      pop(G);
      empilhar(G, { k: 'tomar', de: p, alvo: r.alvo, item: c, pegar: true });
      return true;
    }
    if (t.modo === 'sucata') {
      if (r.op !== 'monte' && r.op !== 'descarte') return false;
      pop(G);
      if (r.op === 'descarte') {
        const c = G.descarte.pop()!;
        G.jog[p].mao.push(c);
        log(C, `{${p}} pega ${nomeCarta(c)} do descarte.`);
        compraFase(C, p, total - 1);
      } else compraFase(C, p, total);
      return true;
    }
    const [a, b] = r.cartas ?? [];
    const cartas = t.cartas as Carta[];
    const quantas = Math.min(2, cartas.length, total);
    if (r.cartas?.length !== quantas || (quantas === 2 && a === b) || !r.cartas.every((c) => cartas.includes(c))) return false;
    pop(G);
    G.jog[p].mao.push(...r.cartas);
    // a sobra volta para onde veio
    const sobra = cartas.filter((c) => !r.cartas!.includes(c));
    if (ev(G, 'mina')) G.descarte.push(...sobra); else G.baralho.push(...sobra);
    compraFase(C, p, total - quantas);
    return true;
  },
  tiro(C, t, r) {
    const { G } = C;
    const p = t.alvo as string;
    if (r.op === 'levar') {
      pop(G);
      acertou(C, t);
      return true;
    }
    if (r.op === 'desviar') {
      // Ivo: carta do mesmo naipe passa o Tiro adiante (nao para quem atirou)
      const c = r.cartas?.[0];
      const q = r.alvo!;
      if (!tem(G, p, 'desviador') || !t.carta || !t.fonte || vivos(G).length < 3 || !c || r.cartas!.length !== 1 || !G.jog[p].mao.includes(c)) return false;
      if (naipe(G, c) !== naipe(G, t.fonte) || q === p || q === t.de || !G.jog[q]?.vivo || distancia(G, p, q) > 1) return false;
      tirarDaMao(G, p, c);
      descartar(G, c);
      log(C, `{${p}} desvia o tiro para {${q}}.`);
      lance(G, { t: 'carta', de: p, alvo: q, carta: c });
      lance(G, { t: 'tiro', de: p, alvo: q });
      delete t.cacto;
      t.alvo = q;
      delete t.usados;
      delete t.evitou;
      t.espera = undefined;
      return true;
    }
    if (r.op === 'barril' || r.op === 'barnabe') {
      if (!barris(G, p).includes(r.op) || t.usados?.includes(r.op)) return false;
      (t.usados ??= []).push(r.op);
      t.espera = undefined;
      sortear(G, p, 'barril', 'barrilOk');
      return true;
    }
    const coice = defDe(r.cartas?.[0] ?? 'tiro.AS.0')?.ef?.coice;
    if (!usarErrou(C, p, r)) return false;
    if (t.fonte && t.carta && t.de && tem(G, t.de, 'bumerangue')) devolver(G, r.cartas![0], t.de);
    // so vale quando o tiro inteiro for desviado (Caveira pede 2)
    if (t.fonte && (tipoDe(r.cartas![0]) === 'triz' || (t.carta && tem(G, p, 'bumerangue')))) t.evitou = true;
    if (tipoDe(r.cartas![0]) === 'cactus') t.cacto = true;
    t.faltam--;
    if (coice && t.de && t.de !== p && G.jog[t.de].vivo) {
      // entra por baixo deste tiro: resolve depois dele
      G.pilha.splice(G.pilha.indexOf(t), 0, tiroEm(p, t.de, 1, 'Coice'));
    }
    t.espera = undefined;
    return true;
  },
  morrendo(C, t, r) {
    const { G } = C;
    const p = t.p as string;
    const j = G.jog[p];
    if (r.op === 'levar') { sucumbir(C, t); return true; }
    if (r.op === 'raiz') return raiz(C, p, r.cartas ?? []);
    const c = r.cartas?.[0];
    if (!c || r.cartas!.length !== 1 || !j.mao.includes(c) || tipoDe(c) !== 'cerveja' || !cervejaSalva(G, p) || algemado(G, p, c)) return false;
    tirarDaMao(G, p, c);
    descartar(G, c);
    j.vida += valorCerveja(G, p);
    log(C, `{${p}} bebe uma cerveja no sufoco.`);
    lance(G, { t: 'carta', de: p, carta: c });
    troco(C, p, c);
    cervejaJogada(C);
    limonada(C, p);
    t.espera = undefined;
    return true;
  },
  exige(C, t, r) {
    const { G } = C;
    const p = t.alvo as string;
    if (r.op === 'levar') {
      pop(G);
      empilhar(G, { k: 'dano', p, n: 1, de: t.de });
      // Moira: os Tiros do duelo pagam ao fim dele
      for (const [q, n] of Object.entries(t.troco ?? {})) if (G.jog[q].vivo) comprar(C, q, n as number);
      return true;
    }
    const c = r.cartas?.[0];
    if (!c || r.cartas!.length !== 1) return false;
    const leito = r.op === 'leito';
    if (leito) {
      if (!leitoServe(G, p).includes(c)) return false;
      G.usos[`leito:${p}`] = 1;
      tirarDaMesa(G, p, c);
    } else {
      if (!G.jog[p].mao.includes(c) || !respondeTiro(G, p, c)) return false;
      tirarDaMao(G, p, c);
    }
    descartar(G, c);
    log(C, `{${p}} descarta ${nomeCarta(c)}.`);
    lance(G, { t: 'carta', de: p, carta: c });
    pop(G);
    // no duelo, a vez de descartar passa ao outro
    if (t.duelo) {
      const soma = { ...t.troco };
      if (!leito && p !== G.vez && tem(G, p, 'moira') && tipoDe(c) === 'tiro') soma[p] = (soma[p] ?? 0) + 1;
      empilhar(G, { k: 'exige', duelo: true, alvo: t.outro, outro: p, de: t.de, troco: soma });
    } else if (!leito) troco(C, p, c);
    return true;
  },
  descartar(C, t, r) {
    const { G } = C;
    const p = t.p as string;
    const sobra = G.jog[p].mao.length - limiteMao(G, p);
    const cs = r.cartas ?? [];
    if (cs.length !== sobra || new Set(cs).size !== cs.length || !cs.every((c) => G.jog[p].mao.includes(c))) return false;
    // Mina Abandonada: o excesso vai virado para cima do monte
    const gil = vivos(G).find((q) => q !== p && tem(G, q, 'recolhe'));
    for (const c of cs) {
      tirarDaMao(G, p, c);
      if (gil) G.jog[gil].mao.push(c); else if (ev(G, 'mina')) G.baralho.push(c); else descartar(G, c);
    }
    log(C, `{${p}} descarta ${cs.length}.`);
    pop(G);
    if (G.exp.includes('perigo')) empilhar(G, { k: 'carregar', alvo: p, n: cs.length });
    return true;
  },
  loja(C, t, r) {
    const { G } = C;
    const c = r.cartas?.[0];
    const p = t.ordem[0] as string;
    if (!c || !t.cartas.includes(c)) return false;
    t.cartas.splice(t.cartas.indexOf(c), 1);
    t.ordem.shift();
    t.espera = undefined;
    G.jog[p].mao.push(c);
    log(C, `{${p}} fica com ${nomeCarta(c)}.`);
    return true;
  },
};

/** Doutor Raiz: 2 cartas por 1 vida, a qualquer momento. */
export function raiz(C: C, p: string, cartas: Carta[]): boolean {
  const { G } = C;
  const j = G.jog[p];
  if (!j?.vivo || !tem(G, p, 'raiz') || j.vida >= j.max) return false;
  if (cartas.length !== 2 || cartas[0] === cartas[1] || !cartas.every((c) => j.mao.includes(c))) return false;
  for (const c of cartas) { tirarDaMao(G, p, c); descartar(G, c); }
  j.vida += 1;
  log(C, `{${p}} descarta 2 e recupera 1 vida.`);
  const t = G.pilha[G.pilha.length - 1];
  if (t?.k === 'morrendo' && t.p === p) t.espera = undefined;
  return true;
}

/** Maximo Baralho: 2 personagens do jogo base que ninguem esta usando. */
export function sortearPoderes(C: C, p: string) {
  const { G } = C;
  const emUso = new Set(G.ordem.map((q) => G.jog[q].pessoa));
  const livres = Object.keys(PESSOAS).filter((id) => PESSOAS[id].de === 'base' && !emUso.has(id));
  G.jog[p].extras = C.random.Shuffle(livres).slice(0, 2);
  log(C, `{${p}} sorteia: ${G.jog[p].extras!.map((id) => PESSOAS[id].nome).join(' e ')}.`);
}

export interface Uso {
  /** Acerto de Contas / Revolver Duplo: jogar a carta como se fosse Tiro. */
  comoTiro?: boolean;
  /** Mira jogada junto com o Tiro. */
  mira?: Carta;
  /** Rajada de Leque: o segundo alvo. */
  alvo2?: string;
  alvo?: string;
  /** Armed & Dangerous: cargas gastas na melhoria, alvos extras e efeito da arma laranja. */
  pagar?: string[];
  alvos?: string[];
  arma?: boolean;
  /** Sargento Brasa: quem fica de fora. */
  poupa?: string;
  /** Carta da mesa do alvo, ou 'mao' para uma ao acaso. */
  item?: Carta | 'mao';
  /** Outra carta descartada como custo. */
  custo?: Carta;
  /** Pancadaria: o que sai de cada um. */
  itens?: Record<string, Carta | 'mao'>;
}

export const itemValido = (G: BangState, q: string, item?: Carta | 'mao') => (item === 'mao' ? G.jog[q].mao.length > 0 : !!item && G.jog[q].mesa.includes(item));

/** Joga uma carta da mao (ou usa uma verde da mesa) na fase de jogar. */
export function jogarCarta(C: C, p: string, c: Carta, u: Uso): boolean {
  const { G } = C;
  // antes de resolver, para a carta aparecer antes dos efeitos dela; jogada recusada desfaz
  const antes = G.lances?.slice();
  lance(G, { t: 'carta', de: p, alvo: u.alvo, carta: c });
  if (!jogarDaqui(C, p, c, u)) { G.lances = antes; return false; }
  // Joao Exclusivo: entrou em jogo, as outras de mesmo nome saem
  if (tem(G, p, 'exclusivo') && G.ordem.some((q) => G.jog[q].mesa.includes(c))) {
    for (const q of G.ordem) for (const x of G.jog[q].mesa.filter((y) => y !== c && tipoDe(y) === tipoDe(c))) {
      tirarDaMesa(G, q, x);
      descartar(G, x);
    }
  }
  return true;
}

function jogarDaqui(C: C, p: string, c: Carta, u: Uso): boolean {
  const { G } = C;
  const j = G.jog[p];
  const forcaTiro = !!u.comoTiro && !ehTiro(G, p, c);
  if (typeof c !== 'string' || (!j.mao.includes(c) && !j.mesa.includes(c))) return false;
  if (!forcaTiro && tipoDe(c) === 'saco') return usarSaco(C, p, c, u);
  if (u.poupa !== undefined && (!tem(G, p, 'sargento') || u.poupa === p || !G.jog[u.poupa]?.vivo)) return false;
  const arma = u.arma ? armaPerigo(G, p) : null;
  if (u.arma && (!arma || (!forcaTiro && !ehTiro(G, p, c)) || (tipoDe(arma) === 'cano2' && naipe(G, c) !== 'D'))) return false;
  // Calibre Cinquenta: o alcance ja ignora os cavalos e poderes do alvo
  if (arma && tipoDe(arma) === 'cinquenta') G.anulando = u.alvo;
  const def = defDe(c);
  const pode = podeJogar(G, p, c, forcaTiro);
  const alvos = pode ? alvosDe(G, p, c, forcaTiro) : null;
  G.anulando = null;
  if (!pode) return false;
  const alvo = u.alvo!;
  if (alvos && !alvos.includes(alvo)) return false;
  const praMesa = !forcaTiro && vaiPraMesa(G, p, c);
  const ef = praMesa ? undefined : forcaTiro ? CARTAS.tiro.ef : efeitoDe(G, p, c);
  if (!conferir(G, p, c, ef, u)) return false;
  if (u.mira && (ef?.faz !== 'tiro' || (!forcaTiro && !ehTiro(G, p, c)) || u.mira === c || !j.mao.includes(u.mira) || tipoDe(u.mira) !== 'mira')) return false;
  if (ef?.faz === 'leque') {
    // segundo alvo obrigatorio se houver alguem (que nao voce) a distancia 1 do primeiro
    const vizinhos = vivos(G).filter((q) => q !== p && q !== alvo && distancia(G, alvo, q) <= 1);
    if (vizinhos.length ? !vizinhos.includes(u.alvo2!) : u.alvo2 !== undefined) return false;
  }

  const verdeEmJogo = def.moldura === 'verde' && !praMesa && j.mesa.includes(c);
  if (verdeEmJogo) tirarDaMesa(G, p, c); else tirarDaMao(G, p, c);
  if (c === G.obrigado) G.obrigado = null;
  G.jogadas++;
  G.marrom = null;
  const em = alvos ? ` em {${alvo}}` : '';
  log(C, `{${p}} ${verdeEmJogo ? 'usa' : 'joga'} ${nomeCarta(c)}${forcaTiro ? ' como Tiro' : ''}${em}.`);

  if (praMesa) { j.mesa.push(c); G.verdes.push(c); return true; }
  G.sino = false;
  if ((def.moldura === 'azul' || def.moldura === 'laranja') && !forcaTiro) {
    aoEquipar(C, p, def.moldura === 'azul');
    if (def.moldura === 'laranja') G.cubos[c] = 3;
    if (tipoDe(c) === 'assombro') {
      const a = G.jog[alvo];
      a.vivo = true; a.assombrado = true; a.vida = 0; a.mesa.push(c);
      return true;
    }
    if (['cadeia', 'taglia', 'serpente', 'bomba'].includes(tipoDe(c))) { G.jog[alvo].mesa.push(c); return true; }
    if (def.arma) for (const velha of j.mesa.filter((x) => defDe(x).arma)) { tirarDaMesa(G, p, velha); descartar(G, velha); }
    j.mesa.push(c);
    return true;
  }
  descartar(G, c);
  if (ef!.custo) { tirarDaMao(G, p, u.custo!); descartar(G, u.custo!); }
  if (u.mira) { tirarDaMao(G, p, u.mira); descartar(G, u.mira); }
  if (def.moldura === 'marrom') G.marrom = c;
  G.poupado = u.poupa ?? null;
  resolver(C, p, c, ef!, u, forcaTiro || valeTiro(G, p, c) || (ehTiro(G, p, c) && !verdeEmJogo), false);
  G.poupado = null;
  return true;
}

/** Saco de Dinheiro: joga de novo a marrom do topo do descarte; o saco fica por baixo dela. */
function usarSaco(C: C, p: string, c: Carta, u: Uso): boolean {
  const { G } = C;
  if (!podeJogar(G, p, c)) return false;
  const topo = G.descarte.pop()!;
  const j = G.jog[p];
  const antes = [...j.mao];
  j.mao = [...j.mao.filter((x) => x !== c), topo];
  G.descarte.push(c);
  // Algemas: quem conta e o naipe do Saco (ja conferido), nao o da carta copiada
  const algemas = G.algemas;
  G.algemas = null;
  const jogou = jogarCarta(C, p, topo, u);
  G.algemas = algemas;
  if (jogou) return true;
  G.descarte.pop();
  G.descarte.push(topo);
  j.mao = antes;
  return false;
}

/** O que sai de cada um: quem joga escolhe; so ha padrao quando existe uma unica opcao. */
const pancadas = (G: BangState, p: string, c: Carta, u: Uso) => aPartirDe(G, p)
  .filter((q) => q !== p && q !== u.poupa && temCarta(G, q) && !imune(G, q, c))
  .map((q) => {
    const { mao, mesa } = G.jog[q];
    const unico = !mesa.length ? 'mao' : !mao.length && mesa.length === 1 ? mesa[0] : undefined;
    return [q, u.itens?.[q] ?? unico] as const;
  });

/** As escolhas que o efeito pede foram dadas? */
function conferir(G: BangState, p: string, c: Carta, ef: Efeito | undefined, u: Uso, repetindo = false): boolean {
  if (ef?.faz === 'trem') {
    if (ef.qual === 'vapor' && u.item !== 'dobro' && u.item !== 'nada') return false;
    if (ef.qual === 'desvio' && !podeDesviar(G, p, u.alvo!, u.custo!, u.item as Carta)) return false;
    if (ef.qual === 'caixadagua') {
      if (!G.trem?.vagoes.includes(u.item as Carta)) return false;
      const alvos = alvosVagao(G, u.item as Carta);
      if (alvos && !alvos.includes(u.alvo!)) return false;
    }
  }
  if (ef?.faz === 'perigo' && !conferirPerigo(G, p, c, ef, u)) return false;
  if ((ef?.faz === 'pegar' || ef?.faz === 'largar') && !itemValido(G, u.alvo!, u.item)) return false;
  if (!repetindo && ef?.custo && (!u.custo || u.custo === c || !G.jog[p].mao.includes(u.custo))) return false;
  return !(ef?.faz === 'pancadaria' && pancadas(G, p, c, u).some(([q, item]) => !itemValido(G, q, item)));
}

/** O efeito de uma carta (ja fora da mao). `comum` = conta como carta Tiro. */
export function resolver(C: C, p: string, c: Carta, ef: Efeito, u: Uso, comum: boolean, repetindo: boolean) {
  const { G } = C;
  const def = c ? defDe(c) : undefined;
  const alvo = u.alvo!;
  const outros = aPartirDe(G, p).filter((q) => q !== p);
  const expostos = outros.filter((q) => !imune(G, q, c));
  // carta de um alvo so: a Abigail pode ignorar
  const so = (t: Tarefa) => empilhar(G, comAbigail(G, alvo, c, p, t));
  /** Um tiro da carta em varias pessoas: Por um Triz! pode ficar com ela. */
  const daCarta = (q: string): Tarefa => ({ ...tiroEm(p, q, 1, def!.nome), fonte: c });
  switch (ef.faz) {
    case 'tiro': {
      if (comum && !repetindo) G.tiros++;
      if (ef.compra) comprar(C, p, 1);
      // Caveira: os 2 Errou! valem so para a carta Tiro.
      const tiro: Tarefa = { ...tiroEm(p, alvo, comum && tem(G, p, 'caveira') ? 2 : 1), carta: comum, fonte: c || null };
      const navalha = !!c && tipoDe(c) === 'navalha';
      if (navalha) G.tiros++;
      if (comum && u.mira) tiro.dano = 2;
      if (c && tipoDe(c) === 'pederneira') tiro.flint = c;
      const arma = comum && u.arma ? armaPerigo(G, p) : null;
      if (arma) {
        const qual = tipoDe(arma);
        gastar(C, p, arma, 1);
        if (qual === 'especial') tiro.buntline = true;
        if (qual === 'cano2') tiro.inevitavel = true;
        if (qual === 'cinquenta') tiro.anula = true;
        if (qual === 'trovao' && G.descarte.includes(c)) { G.descarte.splice(G.descarte.lastIndexOf(c), 1); G.jog[p].mao.push(c); }
      }
      const certeiro = comum && tem(G, p, 'certeiro');
      if (navalha || certeiro) empilhar(G, { k: 'disparo', p, alvo, c, tiro, comum, navalha, certeiro });
      else lancar(G, alvo, c, p, tiro, comum);
      break;
    }
    case 'trem': {
      switch (ef.qual) {
        case 'vapor': {
          const t = G.trem!;
          t.pos = t.estacoes.length - 1;
          andar(C, u.item === 'dobro' ? 2 : 0);
          break;
        }
        case 'parada': andar(C); comprar(C, p, 1); break;
        case 'procurados': empilhar(G, ...aPartirDe(G, p).filter((q) => q === p || !imune(G, q, c)).map((q) => atingir(G, q, c, { k: 'procurado', alvo: q, de: p }))); break;
        case 'desvio': if (u.custo) desviar(C, p, alvo, u.custo, u.item as Carta); break;
        case 'assalto': G.tiros++; so(atingir(G, alvo, c, { k: 'assalto', alvo, de: p, itens: [...G.jog[alvo].mesa] })); break;
        case 'caixadagua': comprarVagao(C, p, { item: u.item as Carta, alvo: u.alvo }, true); break;
      }
      break;
    }
    case 'perigo': resolverPerigo(C, p, c, ef, u); break;
    case 'machado': so(atingir(G, alvo, c, daCarta(alvo))); break;
    case 'leque': {
      G.tiros++;
      const lista = [alvo];
      const segundo = u.alvo2;
      if (segundo) lista.push(segundo);
      // nao e carta Tiro: Fuga e Miguel Defesa valem contra ela
      const tiros = lista.map((q) => atingir(G, q, c, daCarta(q)));
      empilhar(G, ...(lista.length > 1 ? tiros : [comAbigail(G, alvo, c, p, tiros[0])]));
      break;
    }
    case 'saideira': curar(G, p, 1); break;
    case 'assombro': break;
    case 'bandoleiros': empilhar(G, ...aPartirDe(G, p).filter((q) => q === p || !imune(G, q, c)).map((q) => atingir(G, q, c, { k: 'bandoleiros', alvo: q, de: p }))); break;
    case 'ventania': empilhar(G, ...aPartirDe(G, p).filter((q) => q === p || !imune(G, q, c)).map((q) => atingir(G, q, c, { k: 'ventania', alvo: q, de: p }))); break;
    case 'poquer':
      // cada um pode escapar antes; quem fica entra na fila da mesa de poquer
      empilhar(G, ...expostos.filter((q) => G.jog[q].mao.length).map((q) => atingir(G, q, c, { k: 'poquerEntra', alvo: q, de: p })), { k: 'poquer', de: p, fila: [], cartas: [], donos: [] });
      break;
    case 'cerveja':
      if (vivos(G).length > 2) curar(G, p, c ? valorCerveja(G, p) : 1);
      if (c) { cervejaJogada(C); limonada(C, p); }
      break;
    case 'curar': curar(G, p, ef.n!); break;
    case 'curarAlvo': curar(G, alvo, ef.n!); break;
    case 'rodada':
      for (const q of vivos(G)) if (q === p || !imune(G, q, c)) curar(G, q, 1);
      break;
    case 'comprar':
      // Diligencia e Carro-forte viram o espetaculo (a repeticao do Repique nao).
      if (!repetindo && def?.moldura === 'marrom' && G.show.length) empilhar(G, { k: 'espetaculo', p });
      comprar(C, p, ef.n!);
      break;
    case 'rajada': empilhar(G, ...expostos.map((q) => atingir(G, q, c, daCarta(q)))); break;
    case 'emboscada': empilhar(G, ...expostos.filter((q) => !temVagao(G, q, 'cela')).map((q) => atingir(G, q, c, { k: 'exige', alvo: q, de: p }))); break;
    case 'duelo': so(atingir(G, alvo, c, { k: 'exige', duelo: true, alvo, outro: p, de: p })); break;
    case 'armazem': {
      const ordem = aPartirDe(G, p).filter((q) => q !== G.poupado);
      empilhar(G, { k: 'loja', ordem, cartas: doMonte(C, ordem.length) });
      break;
    }
    case 'pegar': so(atingir(G, alvo, c, { k: 'tomar', de: p, alvo, item: u.item, pegar: true })); break;
    case 'largar': so(atingir(G, alvo, c, { k: 'tomar', de: p, alvo, item: u.item, pegar: false })); break;
    case 'pancadaria': empilhar(G, ...pancadas(G, p, c, u).map(([q, item]) => atingir(G, q, c, { k: 'tomar', de: p, alvo: q, item, pegar: false }))); break;
  }
}

/** O tiro sai (com direito a escapar ou a ignorar antes). */
function lancar(G: BangState, alvo: string, c: Carta, de: string, tiro: Tarefa, comum: boolean) {
  empilhar(G, comAbigail(G, alvo, c, de, comum ? tiro : atingir(G, alvo, c, tiro)));
}

/** Cartas azuis que o Vagao-Leito deixa `p` descartar como Tiro em Indios/Duelo (1x por turno). */
export const leitoServe = (G: BangState, p: string) => (temVagao(G, p, 'leito') && !G.usos[`leito:${p}`] && !(ev(G, 'sermao') && p === G.vez)
  ? G.jog[p].mesa.filter((c) => ehAzul(c) && tipoDe(c) !== 'leito') : []);

export interface Poder { avancar?: boolean; nome: string; cartas?: Carta[]; alvo?: string; item?: Carta; itens?: Record<string, Carta | 'mao'>; /** Dona Furia: carta nomeada e o alvo dela. */ tipo?: string; alvo2?: string; equip?: string }

/** Poderes acionados pelo jogador. */
export function usarPoder(C: C, p: string, x: Poder): boolean {
  const { G } = C;
  const j = G.jog[p];
  if (!j?.vivo) return false;
  if (x.nome === 'raiz') return raiz(C, p, x.cartas ?? []);
  const topoTarefa = G.pilha[G.pilha.length - 1];
  const naVez = topoTarefa?.k === 'jogar' && topoTarefa.espera === p;
  if (poderOuro(C, p, x, naVez)) return true;
  // os outros so valem no proprio turno, na fase de jogar
  const t = G.pilha[G.pilha.length - 1];
  if (t?.k !== 'jogar' || t.espera !== p) return false;
  const doTrem = poderTrem(C, p, x);
  if (doTrem !== null) return doTrem;
  const doPerigo = poderPerigo(C, p, x);
  if (doPerigo !== null) return doPerigo;
  const cs = x.cartas ?? [];
  const minhas = new Set(cs).size === cs.length && cs.every((c) => j.mao.includes(c));
  const gastar = () => { for (const c of cs) { tirarDaMao(G, p, c); descartar(G, c); } };
  if (x.nome === 'tio') {
    if (!tem(G, p, 'tio') || G.usos.tio || cs.length !== 1 || !j.mao.includes(cs[0]) || algemado(G, p, cs[0])) return false;
    G.usos.tio = 1;
    tirarDaMao(G, p, cs[0]);
    descartar(G, cs[0]);
    const ordem = aPartirDe(G, p);
    empilhar(G, { k: 'loja', ordem, cartas: doMonte(C, ordem.length) });
    return true;
  }
  if (x.nome === 'flora') {
    const q = x.alvo!;
    if (!tem(G, p, 'flora') || G.usos.flora || cs.length !== 1 || !minhas || naipe(G, cs[0]) !== 'C' || ev(G, 'sermao') || algemado(G, p, cs[0])) return false;
    if (q === p || !G.jog[q]?.vivo || distancia(G, p, q) > alcance(G, p) || imune(G, q, cs[0]) || reservado(G, q)) return false;
    G.usos.flora = 1;
    gastar();
    log(C, `{${p}} usa paus como Tiro em {${q}}.`);
    empilhar(G, { ...tiroEm(p, q, tem(G, p, 'caveira') ? 2 : 1), carta: true, fonte: cs[0] });
    return true;
  }
  if (x.nome === 'rajada') {
    if (!tem(G, p, 'rajada') || G.usos.rajada || cs.length !== 1 || !minhas || !valeTiro(G, p, cs[0])) return false;
    G.usos.rajada = 1;
    gastar();
    log(C, `{${p}} dispara uma rajada.`);
    empilhar(G, ...aPartirDe(G, p).filter((q) => q !== p && !imune(G, q, cs[0])).map((q) => ({ ...tiroEm(p, q, 1, 'Rajada'), fonte: cs[0] })));
    return true;
  }
  if (x.nome === 'repique') {
    const c = G.marrom;
    const ef = c ? efeitoDe(G, p, c) : undefined;
    if (!tem(G, p, 'repique') || !c || !ef || cs.length !== 1 || !minhas || !valeTiro(G, p, cs[0])) return false;
    const u: Uso = { alvo: x.alvo, item: x.item, itens: x.itens };
    const alvos = alvosDe({ ...G, jog: { ...G.jog, [p]: { ...j, mao: [...j.mao, c] } } }, p, c);
    if (ef.faz === 'errou' || (alvos && !alvos.includes(x.alvo!)) || !conferir(G, p, c, ef, u, true)) return false;
    gastar();
    G.marrom = null;
    G.jogadas++;
    log(C, `{${p}} repete ${nomeCarta(c)}.`);
    resolver(C, p, c, ef, u, false, true);
    return true;
  }
  if (x.nome === 'flint') {
    const q = x.alvo!;
    if (!tem(G, p, 'flint') || G.usos.flint || cs.length !== 1 || !minhas || q === p || !G.jog[q]?.vivo || !G.jog[q].mao.length) return false;
    G.usos.flint = 1;
    const pegas = [sortearDaMao(C, q), sortearDaMao(C, q)].filter(Boolean) as Carta[];
    tirarDaMao(G, p, cs[0]);
    G.jog[q].mao.push(cs[0]);
    j.mao.push(...pegas);
    log(C, `{${p}} troca 1 carta por ${pegas.length} de {${q}}.`);
    // Reembolso e Muralha reagem a cada carta puxada
    for (const _ of pegas) revide(C, q, p);
    return true;
  }
  if (x.nome === 'troca') {
    if (!ev(G, 'damarosa') || G.usos.troca || (G.trocas ?? 0) >= vivos(G).length) return false;
    const i = G.ordem.indexOf(p), n = G.ordem.length;
    let k = 1;
    while (!G.jog[G.ordem[(i - k + n) % n]].vivo) k++;
    const q = G.ordem[(i - k + n) % n];
    if (q === p) return false;
    G.usos.troca = 1;
    G.trocas = (G.trocas ?? 0) + 1;
    G.ordem[i] = q;
    G.ordem[(i - k + n) % n] = p;
    G.pula[q] = true;
    log(C, `{${p}} troca de lugar com {${q}}, que perde o próximo turno.`);
    return true;
  }
  if (x.nome === 'furia') {
    const q = x.alvo!;
    if (!ev(G, 'furia') || G.usos.furia || q === p || !G.jog[q]?.vivo || !CARTAS[x.tipo!]) return false;
    const c = G.jog[q].mao.find((y) => tipoDe(y) === x.tipo);
    if (!c) {
      G.usos.furia = 1;
      log(C, `{${q}} não tem ${CARTAS[x.tipo!].nome} e mostra a mão: ${G.jog[q].mao.map(nomeCarta).join(', ') || 'vazia'}.`);
      return true;
    }
    // joga como se fosse o turno dele; quem escolhe os alvos e voce
    const antes = { vez: G.vez, tiros: G.tiros, jogadas: G.jogadas, marrom: G.marrom };
    G.vez = q;
    G.tiros = 0;
    const custo = G.jog[q].mao.find((y) => y !== c);
    const deu = jogarCarta(C, q, c, { alvo: x.alvo2, item: x.item, itens: x.itens, custo });
    Object.assign(G, antes);
    if (!deu) return false;
    G.usos.furia = 1;
    return true;
  }
  if (x.nome === 'ricochete') {
    const q = x.alvo!;
    if (!ev(G, 'ricochete') || cs.length !== 1 || !minhas || !valeTiro(G, p, cs[0]) || q === p || !G.jog[q]?.vivo) return false;
    const item = x.item!;
    if (!G.jog[q].mesa.includes(item)) return false;
    gastar();
    log(C, `{${p}} mira ${nomeCarta(item)} de {${q}}.`);
    empilhar(G, { k: 'ricochete', alvo: q, item, de: p, fonte: cs[0] });
    return true;
  }
  if (x.nome === 'franco') {
    const q = x.alvo!;
    if (!ev(G, 'franco') || cs.length !== 2 || !minhas || !cs.every((c) => valeTiro(G, p, c)) || !podeAtirarDeNovo(G, p)) return false;
    if (q === p || !G.jog[q]?.vivo || distancia(G, p, q) > alcance(G, p) || reservado(G, q)) return false;
    G.tiros++;
    gastar();
    log(C, `{${p}} mira com calma em {${q}}.`);
    empilhar(G, tiroEm(p, q, 2, 'Franco-Atirador'));
    return true;
  }
  if (x.nome === 'sangue') {
    if (!tem(G, p, 'sangue') || j.vida <= 1) return false;
    j.vida--;
    comprar(C, p, 2);
    log(C, `{${p}} troca 1 vida por 2 cartas.`);
    return true;
  }
  if (x.nome === 'ferreiro') {
    if (!tem(G, p, 'ferreiro') || (G.usos.ferreiro ?? 0) >= 2 || cs.length !== 1 || !minhas || !ehAzul(cs[0])) return false;
    G.usos.ferreiro = (G.usos.ferreiro ?? 0) + 1;
    gastar();
    comprar(C, p, 2);
    log(C, `{${p}} troca uma carta azul por 2 cartas.`);
    return true;
  }
  if (x.nome === 'gatilho') {
    const alvo = x.alvo!;
    if (!tem(G, p, 'gatilho') || G.usos.gatilho || cs.length !== 2 || !minhas) return false;
    if (alvo === p || !G.jog[alvo]?.vivo || distancia(G, p, alvo) > alcance(G, p)) return false;
    if (cs.every((c) => imune(G, alvo, c))) return false;
    G.usos.gatilho = 1;
    gastar();
    log(C, `{${p}} atira em {${alvo}} descartando 2.`);
    empilhar(G, tiroEm(p, alvo, 1, 'Dr. Gatilho'));
    return true;
  }
  return false;
}

/** Encerra a fase de jogar. */
export function encerrar(C: C, p: string): boolean {
  const { G } = C;
  if (G.obrigado && G.jog[p].mao.includes(G.obrigado) && podeJogar(G, p, G.obrigado)) return false;
  const t = pop(G);
  empilhar(G, { k: 'fimTurno', p, extra: t.extra });
  return true;
}

export function responder(C: C, p: string, r: Resposta): boolean {
  const t = C.G.pilha[C.G.pilha.length - 1];
  if (!t || t.espera !== p) return false;
  return (RESP[t.k] ?? RESP_VALE[t.k] ?? RESP_PERIGO[t.k] ?? RESP_TREM[t.k])?.(C, t, r) ?? false;
}

/** Mordaca: o proprio jogador falou. A vida sai no proximo momento livre (entre um efeito e outro). */
export function falar(C: C, p: string): boolean {
  const { G } = C;
  if (!amordacado(G, p)) return false;
  (G.devendo ??= []).push(p);
  log(C, `{${p}} falou com a Mordaça em jogo.`);
  return true;
}

/** Anda a pilha ate alguem precisar escolher. */
export function avancar(C: C) {
  const { G } = C;
  for (let i = 0; i < 500; i++) {
    if (G.vencedor) return;
    const t = G.pilha[G.pilha.length - 1];
    if (!t) return;
    if (t.espera) {
      // so cobra a fala com nada pendente: ninguem morre no meio de um efeito
      if ((t.k === 'jogar' || t.k === 'descartar') && G.devendo?.length) {
        const p = G.devendo.shift()!;
        if (G.jog[p].vivo) { t.espera = undefined; empilhar(G, { k: 'dano', p, n: 1, de: null }); }
        continue;
      }
      varrer(G); // cartas tiradas direto na jogada devolvem as cargas
      varrerVagoes(G);
      if (['jogar', 'compra', 'descartar'].includes(t.k)) {
        for (const [p, cs] of Object.entries(G.retidas)) G.jog[p].mao.push(...cs);
        G.retidas = {};
      }
      // Suzana: mao vazia compra 1, mas so depois de duelo/armazem terminarem.
      if (!G.pilha.some((x) => x.duelo || x.k === 'loja')) {
        for (const p of vivos(G)) if (tem(G, p, 'suzana') && !G.jog[p].mao.length && G.jog[p].vida > 0) comprar(C, p, 1);
      }
      return;
    }
    (EXEC[t.k] ?? EXEC_VALE[t.k] ?? EXEC_PERIGO[t.k] ?? EXEC_TREM[t.k])(C, t);
    if (t.anula) G.anulando = null;
    conferirAssombros(C);
    varrer(G);
    varrerVagoes(G);
  }
  throw new Error('bang: pilha sem fim');
}

export { CARTAS, PESSOAS };
