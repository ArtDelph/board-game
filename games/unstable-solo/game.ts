import type { Ctx, Game } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { meta } from './meta';
import { CARTA, CARTAS, type Passo, type TipoCampo } from './cartas';

// Caça ao Unicórnio (Unicorn Hunt, modo solo). Fonte: docs/manuais/unstable-solo.md (§ = seção do doc).
export const LINHAS = 5;
export const COLUNAS = 6;

export interface CartaCampo { id: string; tipo: TipoCampo | 'x' }
export type Fase = 'inicio' | 'acao' | 'compra' | 'resolvendo' | 'fimDeJogo';

export interface SoloState {
  /** Campo de Caça: 30 posições (linha*6+coluna); null = espaço vazio. */
  campo: (CartaCampo | null)[];
  cemiterio: CartaCampo[];
  /** Baralho de Mágicos; topo = índice 0. 'x' no playerView. */
  baralho: string[];
  descarte: string[];
  camara: string | null;
  /** Instantânea em resolução (vai ao Descarte ao terminar). */
  resolvendo: string | null;
  fila: Passo[];
  fase: Fase;
  turno: number;
  /** Fileira virada para cima pelo Grande Narval. */
  fileiraNarval: number | null;
  /** O que o jogador já viu (REVEAL/RETURN) e ainda vale (limpo ao embaralhar). */
  conhecidas: Record<number, TipoCampo>;
  /** Cartas do topo à vista (Cavaleiro Negro / Voador Mágico); só no playerView. */
  espiar?: string[];
  moeda: 'cara' | 'coroa' | null;
  log: string[];
}

type Random = { Shuffle: <T>(a: T[]) => T[]; Die: (n: number) => number };
type Ctxt = { G: SoloState; ctx: Ctx; random: Random };

// ---------- auxiliares ----------
const log = (G: SoloState, m: string) => { G.log.push(m); if (G.log.length > 40) G.log.shift(); };
const ocupadas = (G: SoloState) => G.campo.flatMap((c, i) => (c ? [i] : []));
const vazias = (G: SoloState) => G.campo.flatMap((c, i) => (c ? [] : [i]));
const linha = (i: number) => Math.floor(i / COLUNAS);
/** ADJACENT: esquerda, direita, acima, abaixo; diagonal não conta (§Palavras-chave). */
export function adjacentes(i: number): number[] {
  const r = linha(i), c = i % COLUNAS, out: number[] = [];
  if (c > 0) out.push(i - 1);
  if (c < COLUNAS - 1) out.push(i + 1);
  if (r > 0) out.push(i - COLUNAS);
  if (r < LINHAS - 1) out.push(i + COLUNAS);
  return out;
}
/** Moeda (§Dicas: sem moeda, dado par/ímpar): Die(2) 1 = cara. */
function moeda(G: SoloState, random: Random) {
  G.moeda = random.Die(2) === 1 ? 'cara' : 'coroa';
  return G.moeda === 'cara';
}

function tirarCamara(G: SoloState): string | null {
  const c = G.camara;
  if (c === 'the-great-narwhal') G.fileiraNarval = null;
  G.camara = null;
  return c;
}
/** Chamber: só uma ativa; a anterior vai ao Descarte (§Baralho). */
function porNaCamara(G: SoloState, id: string) {
  const velha = tirarCamara(G);
  if (velha) G.descarte.push(velha);
  G.camara = id;
  log(G, `Câmara: ${CARTA[id].nome}.`);
  if (id === 'the-great-narwhal') G.fila.unshift({ t: 'fileira' });
}

/** DESTROY: carta do Campo vai ao Cemitério (§Palavras-chave). Zumbi: Básico + cara = RETURN imediato. */
function destruirSlot(G: SoloState, i: number, random: Random) {
  const c = G.campo[i]!;
  G.campo[i] = null;
  delete G.conhecidas[i];
  G.cemiterio.push(c);
  log(G, `Destruiu ${c.tipo === 'basico' ? 'um Básico' : 'um NITRIDO'}.`);
  if (c.tipo === 'basico' && G.camara === 'zombie-unicorn' && moeda(G, random)) {
    log(G, 'Zumbi: cara, a carta volta.');
    G.fila.unshift({ t: 'devolver', alvo: 'basico', n: 1, cartaId: c.id });
  }
}

function revelarSlot(G: SoloState, i: number) {
  G.conhecidas[i] = G.campo[i]!.tipo as TipoCampo;
}

/** Embaralha o Campo nas posições ocupadas, fora a fileira do Narval (§Efeito-Chave). */
function embaralharCampo(G: SoloState, random: Random) {
  const pos = ocupadas(G).filter((i) => linha(i) !== G.fileiraNarval);
  const cartas = random.Shuffle(pos.map((i) => G.campo[i]!));
  pos.forEach((i, k) => { G.campo[i] = cartas[k]; delete G.conhecidas[i]; });
  log(G, 'Campo de Caça embaralhado.');
}

function candidatosDestruir(G: SoloState, p: Extract<Passo, { t: 'destruir' }>): number[] {
  let c = ocupadas(G);
  if (p.entre) c = c.filter((i) => p.entre!.includes(i));
  // ADJACENT: cada nova carta adjacente a uma já destruída neste efeito (ver docs/duvidas.md).
  if (p.adj && p.sel?.length) c = c.filter((i) => p.sel!.some((s) => adjacentes(s).includes(i)));
  return c;
}

const AUTO = new Set(['descartarTopo', 'descartarCamara', 'camaraAoBaralho', 'embaralharCampo', 'lhamacornio']);

/** Ainda há algo a fazer? Senão o passo é ignorado ("perform any portion you can", §Palavras-chave). */
function possivel(G: SoloState, p: Passo): boolean {
  switch (p.t) {
    case 'revelar': return p.n > 0 && ocupadas(G).some((i) => !p.sel?.includes(i));
    case 'destruir': return p.n > 0 && candidatosDestruir(G, p).length > 0;
    case 'devolver': return p.n > 0 && vazias(G).length > 0 && G.cemiterio.some((c) => (p.cartaId ? c.id === p.cartaId : c.tipo === p.alvo));
    case 'descarteFundo': return G.descarte.length > 0;
    case 'ordenarTopo': case 'cavaleiro': return G.baralho.length > 0;
    default: return true;
  }
}

function executarAuto(G: SoloState, p: Passo, random: Random) {
  switch (p.t) {
    case 'descartarTopo': { // DISCARD do baralho
      const fora = G.baralho.splice(0, p.n);
      G.descarte.push(...fora);
      if (fora.length) log(G, `Descartou ${fora.length} do topo do baralho.`);
      break;
    }
    case 'descartarCamara': { const c = tirarCamara(G); if (c) { G.descarte.push(c); log(G, `Descartou ${CARTA[c].nome} da Câmara.`); } break; }
    case 'camaraAoBaralho': { // Sereia
      const c = tirarCamara(G);
      if (c) G.baralho.push(c);
      G.baralho = random.Shuffle(G.baralho);
      break;
    }
    case 'embaralharCampo': embaralharCampo(G, random); break;
    case 'lhamacornio': {
      const c = tirarCamara(G);
      if (c) G.descarte.push(c);
      const k = G.baralho.findIndex((id) => CARTA[id].tipo === 'camara');
      const nova = k >= 0 ? G.baralho.splice(k, 1)[0] : null;
      G.baralho = random.Shuffle(G.baralho);
      if (nova) porNaCamara(G, nova);
      break;
    }
  }
}

/** Fim de um passo interativo (completo ou impossível): dispara o "depois". */
function concluir(G: SoloState, p: Passo, random: Random) {
  if (p.t !== 'revelar' || !p.sel?.length) return;
  if (p.depois === 'destruir1') G.fila.unshift({ t: 'destruir', n: 1, entre: [...p.sel] }); // Enormíssimo
  if (p.depois === 'motosserra') for (const i of p.sel) if (G.campo[i]?.tipo === 'nitrido') destruirSlot(G, i, random);
}

/** Início do turno (§Turno fase 1): efeitos da Câmara. */
function inicioTurno(G: SoloState, random: Random) {
  if (G.camara === 'extremely-fertile-unicorn') {
    const cara = moeda(G, random);
    log(G, `Fértil: ${cara ? 'cara, DEVOLVA 1 Básico' : 'coroa'}.`);
    if (cara) G.fila.push({ t: 'devolver', alvo: 'basico', n: 1 });
  }
  if (G.camara === 'black-knight-unicorn') G.fila.push({ t: 'cavaleiro' });
}

/** Resolve passos automáticos e avança fases até precisar de uma escolha. */
function avancar(G: SoloState, random: Random) {
  for (;;) {
    const p = G.fila[0];
    if (p) {
      if (AUTO.has(p.t)) { G.fila.shift(); executarAuto(G, p, random); continue; }
      if (!possivel(G, p)) { G.fila.shift(); concluir(G, p, random); continue; }
      return;
    }
    // Campo vazio: nao ha o que revelar/destruir, segue direto para a compra.
    if (G.fase === 'inicio') { G.fase = G.campo.some(Boolean) ? 'acao' : 'compra'; return; }
    if (G.fase === 'resolvendo') {
      // Instant: depois de valer, vai à Pilha de Descarte (§Baralho).
      if (G.resolvendo) { G.descarte.push(G.resolvendo); G.resolvendo = null; }
      // Fim: quando o baralho acaba (§Fim do jogo).
      if (G.baralho.length === 0) { G.fase = 'fimDeJogo'; log(G, `Fim! ${pontuar(G)} pontos.`); return; }
      // Fase Fim: o Efeito-Chave não tem efeitos de fim de turno. Novo turno começa no Início.
      G.turno += 1;
      G.fase = 'inicio';
      inicioTurno(G, random);
      continue;
    }
    return;
  }
}

/** Pega o passo da frente se for do tipo pedido. */
function frente<T extends Passo['t']>(G: SoloState, t: T): Extract<Passo, { t: T }> | null {
  const p = G.fila[0];
  return p && p.t === t && G.fase !== 'fimDeJogo' ? (p as Extract<Passo, { t: T }>) : null;
}
/** Consome 1 do passo; se zerou, conclui. */
function gastar(G: SoloState, p: Passo & { n: number }, random: Random) {
  p.n -= 1;
  if (p.n <= 0) { G.fila.shift(); concluir(G, p, random); }
}
const livre = (G: SoloState) => G.fila.length === 0;

// ---------- pontuação (§Pontuação) ----------
export function pontuar(G: Pick<SoloState, 'campo' | 'cemiterio'>): number {
  let p = 0;
  for (const c of G.cemiterio) p += c.tipo === 'basico' ? 1 : -2;
  for (const c of G.campo) if (c) p += c.tipo === 'nitrido' ? 2 : -1;
  return p;
}
/** Níveis: Potro 16 · Fácil 20 · Normal 24 · Difícil 28 · Especialista 32 · Perfeito 38. Vitória: 24+. */
export const NIVEIS: [number, string][] = [[38, 'Perfeito'], [32, 'Especialista'], [28, 'Difícil'], [24, 'Normal'], [20, 'Fácil'], [16, 'Potro']];
export const nivel = (pontos: number) => NIVEIS.find(([m]) => pontos >= m)?.[1] ?? null;

// ---------- jogo ----------
export const UnstableSoloGame: Game<SoloState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,

  // §Preparação: 22 Básicos + 8 Nitridos em 5x6 virados; 30 Mágicos embaralhados. Ids neutros por posição.
  setup: ({ random }) => {
    const tipos = random.Shuffle([...Array(22).fill('basico'), ...Array(8).fill('nitrido')] as TipoCampo[]);
    return {
      campo: tipos.map((tipo, i) => ({ id: `c${i}`, tipo })),
      cemiterio: [],
      baralho: random.Shuffle(CARTAS.map((c) => c.id)),
      descarte: [],
      camara: null,
      resolvendo: null,
      fila: [],
      fase: 'acao', // primeiro turno começa na Ação (§Turno)
      turno: 1,
      fileiraNarval: null,
      conhecidas: {},
      moeda: null,
      log: ['Caça aberta: REVELE ou DESTRUA uma carta.'],
    };
  },

  turn: { minMoves: 0 },

  moves: {
    // §Turno fase 2: REVEAL ou DESTROY uma carta.
    acaoRevelar: ({ G, random }: Ctxt, i: number) => {
      if (G.fase !== 'acao' || !livre(G) || !G.campo[i]) return INVALID_MOVE;
      revelarSlot(G, i);
      G.fase = 'compra';
      if (G.camara === 'greedy-flying-unicorn') G.fila.push({ t: 'revelar', n: 1, opcional: true, sel: [i] }); // Ganancioso
      avancar(G, random);
    },
    acaoDestruir: ({ G, random }: Ctxt, i: number) => {
      if (G.fase !== 'acao' || !livre(G) || !G.campo[i]) return INVALID_MOVE;
      G.fase = 'compra';
      destruirSlot(G, i, random);
      avancar(G, random);
    },
    // §Turno fase 3: compre 1 e resolva.
    comprar: ({ G, random }: Ctxt) => {
      if (G.fase !== 'compra' || !livre(G) || !G.baralho.length) return INVALID_MOVE;
      const id = G.baralho.shift()!;
      G.fase = 'resolvendo';
      const carta = CARTA[id];
      if (carta.tipo === 'camara') porNaCamara(G, id);
      else { G.resolvendo = id; log(G, `${carta.nome}: ${carta.efeito}`); G.fila.push(...structuredClone(carta.passos!)); }
      avancar(G, random);
    },
    // Escolhas de alvo dos efeitos:
    revelar: ({ G, random }: Ctxt, i: number) => {
      const p = frente(G, 'revelar');
      if (!p || !G.campo[i] || p.sel?.includes(i)) return INVALID_MOVE;
      revelarSlot(G, i);
      (p.sel ??= []).push(i);
      gastar(G, p, random);
      avancar(G, random);
    },
    destruir: ({ G, random }: Ctxt, i: number) => {
      const p = frente(G, 'destruir');
      if (!p || !candidatosDestruir(G, p).includes(i)) return INVALID_MOVE;
      (p.sel ??= []).push(i);
      p.n -= 1;
      if (p.n <= 0) G.fila.shift();
      destruirSlot(G, i, random); // RETURN do Zumbi entra na frente do restante
      avancar(G, random);
    },
    // RETURN: carta do Cemitério para um espaço vazio à escolha, virada para baixo.
    devolver: ({ G, random }: Ctxt, i: number) => {
      const p = frente(G, 'devolver');
      if (!p || G.campo[i]) return INVALID_MOVE;
      const k = G.cemiterio.findIndex((c) => (p.cartaId ? c.id === p.cartaId : c.tipo === p.alvo));
      if (k < 0) return INVALID_MOVE;
      G.campo[i] = G.cemiterio.splice(k, 1)[0];
      revelarSlot(G, i); // o jogador sabe o que devolveu
      log(G, `Devolveu ${p.alvo === 'basico' ? 'um Básico' : 'um Nitrido'} ao Campo.`);
      gastar(G, p, random);
      avancar(G, random);
    },
    // Fênix/Sedutor: carta da Pilha de Descarte para o fundo do baralho.
    escolherDescarte: ({ G, random }: Ctxt, k: number) => {
      if (!frente(G, 'descarteFundo') || !G.descarte[k]) return INVALID_MOVE;
      G.baralho.push(G.descarte.splice(k, 1)[0]);
      G.fila.shift();
      avancar(G, random);
    },
    // Voador Mágico/Majestoso: nova ordem do topo (índices da vista atual).
    ordenarTopo: ({ G, random }: Ctxt, ordem: number[]) => {
      const p = frente(G, 'ordenarTopo');
      if (!p) return INVALID_MOVE;
      const n = Math.min(p.n, G.baralho.length);
      if (!Array.isArray(ordem) || ordem.length !== n || [...ordem].sort((a, b) => a - b).some((v, j) => v !== j)) return INVALID_MOVE;
      const topo = G.baralho.slice(0, n);
      G.baralho.splice(0, n, ...ordem.map((j) => topo[j]));
      G.fila.shift();
      avancar(G, random);
    },
    // Cavaleiro Negro: topo fica no topo ou vai ao fundo.
    cavaleiro: ({ G, random }: Ctxt, destino: 'topo' | 'fundo') => {
      if (!frente(G, 'cavaleiro') || (destino !== 'topo' && destino !== 'fundo')) return INVALID_MOVE;
      if (destino === 'fundo') G.baralho.push(G.baralho.shift()!);
      G.fila.shift();
      avancar(G, random);
    },
    // Grande Narval: fileira virada para cima.
    escolherFileira: ({ G, random }: Ctxt, r: number) => {
      if (!frente(G, 'fileira') || !Number.isInteger(r) || r < 0 || r >= LINHAS || G.camara !== 'the-great-narwhal') return INVALID_MOVE;
      G.fileiraNarval = r;
      for (let c = 0; c < COLUNAS; c++) if (G.campo[r * COLUNAS + c]) revelarSlot(G, r * COLUNAS + c);
      G.fila.shift();
      avancar(G, random);
    },
    // Passos opcionais: 2ª revelação do Ganancioso, olhar do Cavaleiro.
    pular: ({ G, random }: Ctxt) => {
      const p = G.fila[0];
      if (!p || !((p.t === 'revelar' && p.opcional) || p.t === 'cavaleiro')) return INVALID_MOVE;
      G.fila.shift();
      avancar(G, random);
    },
    // §Regra opcional: RETURN 4 Básicos e DISCARD a Câmara.
    regraOpcional: ({ G, random }: Ctxt) => {
      if (!livre(G) || (G.fase !== 'acao' && G.fase !== 'compra') || !G.camara) return INVALID_MOVE;
      if (G.cemiterio.filter((c) => c.tipo === 'basico').length < 4) return INVALID_MOVE;
      G.fila.push({ t: 'devolver', alvo: 'basico', n: 4 }, { t: 'descartarCamara' });
      log(G, 'Regra opcional: DEVOLVA 4 Básicos para descartar a Câmara.');
      avancar(G, random);
    },
  },

  // Esconde o Campo virado para baixo e o baralho; mostra a fileira do Narval e o topo espiado.
  playerView: ({ G }) => {
    const p = G.fila[0];
    const ver = p?.t === 'cavaleiro' ? 1 : p?.t === 'ordenarTopo' ? p.n : 0;
    return {
      ...G,
      campo: G.campo.map((c, i) => (c && linha(i) !== G.fileiraNarval ? { id: c.id, tipo: 'x' as const } : c)),
      baralho: G.baralho.map(() => 'x'),
      espiar: ver ? G.baralho.slice(0, ver) : undefined,
    };
  },

  endIf: ({ G }) => {
    if (G.fase !== 'fimDeJogo') return;
    const pontos = pontuar(G);
    return { pontos, nivel: nivel(pontos), venceu: pontos >= 24 };
  },
};
