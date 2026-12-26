import type { Ctx, Game } from 'boardgame.io';
import { INVALID_MOVE, ActivePlayers } from 'boardgame.io/core';
import { meta } from './meta';
import { CARTAS, INSTANT_2J, REMOVIDAS_2J, REMOVIDAS_2J_1A, def, ehCriatura, validarPacotes, validarEdicao, naEdicao, type Acao, type Filtro, type Gatilho, type Passivo } from './cartas';

// Unstable Unicorns OFICIAL (copia adaptada de games/unstable). Regras: docs/manuais/estabulo-selvagem.md (§n), que espelha
// o oficial; textos das cartas: catalogo/catalogo.json; efeitos: cartas.ts (EFEITOS). Duvidas: docs/duvidas.md.
// Todos os jogadores ficam ativos (respostas com Instantaneas e escolhas fora da vez); quem pode agir e validado pelo G.

export type Fase = 'preparo' | 'inicio' | 'acao' | 'fim';

/** Passo de efeito na fila. */
export interface Tarefa {
  dono: string; // quem executa/escolhe
  origem: string; // instancia da carta que gerou ('' = regra, ex.: limite de mao)
  acao: Acao;
  grupo: number; // um efeito; "then" cancela o resto do grupo (§6.7)
  entao: boolean;
  magia: boolean; // origem e Magia (passivo antiMagia)
  autor?: string; // dono do estabulo da carta de origem quando o efeito disparou (Dragon Protection)
  alvo?: string; // jogador escolhido antes no mesmo efeito
  etapa?: number;
  sel?: string;
  resta?: number;
}

/** Escolha pendente: a UI mostra `opcoes` para `jogador` e chama escolher(v) ou pular(). */
export interface Escolha {
  tipo: 'confirmar' | 'carta' | 'jogador' | 'mao' | 'lista';
  jogador: string;
  origem: string;
  texto: string;
  /** carta: instancias nos estabulos; jogador: ids; mao/lista: instancias (ocultas para os outros); confirmar: ['sim'] ou ['sim','nao'] */
  opcoes: string[];
  podePular: boolean;
  tarefa: Tarefa;
}

/** Janela de resposta (§7): carta jogada da mao aguardando respostas. */
export interface JanelaResposta {
  jogador: string;
  carta: string;
  destino: string;
  cadeia: { jogador: string; carta: string }[];
  passaram: string[];
  /** quem ainda pode responder (recalculado a cada mudanca) */
  aguardando: string[];
  /** Janela de EVENTO (Fishing Rod/Unicorn Net/Flare Gun): nao ha carta jogada; `carta` = carta-alvo ('' no inicio de turno).
   *  cadeia[0] = Instant de interrupcao; as seguintes sao Neighs sobre ela. */
  evento?: Evento;
}

/** Evento interrompivel (Adventures). tipo roubar: `de` -> `destino` (ladrao); morte: sacrificar/destruir; inicio: turno de `jogador`. */
export interface Evento {
  tipo: 'roubar' | 'morte' | 'inicio';
  jogador: string; // ladrao (roubar), dono da carta (morte), jogador da vez (inicio)
  carta: string;
  de: string;
  motivo?: 'roubar' | 'sacrificar' | 'destruir';
  destino?: string;
  por?: string; // quem destroi (Wall of Horns)
  excluido?: string; // quem nao pode responder ("another player")
}

export interface Vinculo { carta: string; roubada: string; de: string; ate: 'sair' | 'fim' }

export interface UnstableOficialState {
  maos: Record<string, string[]>;
  estabulos: Record<string, string[]>;
  baralho: string[]; // topo = fim do array
  descarte: string[];
  bercario: string[];
  fase: Fase;
  acoes: number;
  acoesFeitas: number;
  inicioDisponiveis: string[]; // efeitos opcionais de inicio de turno ainda usaveis (§4)
  fila: Tarefa[];
  pendente: Escolha | null;
  resposta: JanelaResposta | null;
  vinculos: Vinculo[];
  meta: number;
  limiteMao: number;
  turnoExtra: boolean;
  encerrar: boolean;
  baralhoAcabou: boolean;
  grupo: number;
  log: string[];
  pacotes: string[]; // pacotes da partida (base sempre)
  edicao: '1' | '2'; // edicao do Base (setupData.edicao; padrao 2)
  alvoAntes: boolean; // Opcao 1 do livreto (alvo declarado antes da janela de Neigh); false = Opcao 2 (padrao)
  alvoDecl: { carta: string; jogador: string } | null; // jogador declarado para a Magic em andamento
  pularTurno: string[]; // Unicorn Nap (Rainbow): jogadores que pulam o proximo turno (um por entrada)
  nomeados: Record<string, Filtro>; // Nightmare Pact (Chaos): tipo nomeado por carta (instancia)
}

type Random = { Shuffle: <T>(a: T[]) => T[] };
type Events = { endTurn: (a?: { next: string }) => void };
type Env = { ctx: Ctx; random: Random; events?: Events };
type Ctxt = { G: UnstableOficialState; ctx: Ctx; playerID: string; random: Random; events: Events };
type R = 'ok' | 'falhou' | 'espera' | 'invalido';

const D = def;
const nome = (id: string) => (id ? D(id).nome : 'Regra');
/** Unicorn pelo tipo (mao/descarte/baralho). */
const uni = (id: string) => ehCriatura(D(id).tipo);
const log = (G: UnstableOficialState, s: string) => { G.log.push(s); if (G.log.length > 80) G.log.shift(); };

export function donoDe(G: UnstableOficialState, id: string): string | undefined {
  return Object.keys(G.estabulos).find((p) => G.estabulos[p].includes(id));
}
/** Pandamonium: no estabulo com 'panda', os Unicorns sao Pandas e NAO Unicorns (cartas de Unicorn nao os afetam). */
/** Dragon's Blessing: Downgrades no estabulo de p nao tem efeito. */
const bencao = (G: UnstableOficialState, p: string) => G.estabulos[p].some((id) => D(id).passivos?.includes('bencao'));
const desligada = (G: UnstableOficialState, p: string, id: string) => D(id).tipo === 'downgrade' && bencao(G, p);
/** Cupcakes for Everyone (Rainbow): "All of your Upgrade cards affect each player's Stable." Upgrades dos estabulos (de outros)
 *  com Cupcakes ativa valem tambem para p (passivos e efeitos de inicio; docs/duvidas.md 45). */
function upgradesDeFora(G: UnstableOficialState, p: string): string[] {
  return Object.keys(G.estabulos).filter((q) => q !== p && G.estabulos[q].some((c) => D(c).passivos?.includes('cupcakes') && !desligada(G, q, c)))
    .flatMap((q) => G.estabulos[q].filter((id) => D(id).tipo === 'upgrade'));
}
/** Cartas do estabulo de p mais os Upgrades compartilhados por Cupcakes for Everyone. */
const vigentes = (G: UnstableOficialState, p: string) => [...G.estabulos[p], ...upgradesDeFora(G, p)];
/** Primeira carta vigente para p com o passivo (Survival Kit, Critical Hit, Wall of Horns, Overboard). */
/** 2a ed. Blinding Light ('cegoTotal'): Unicorns do dono viram Basics sem efeitos (nem passivos). */
const cegoT = (G: UnstableOficialState, p: string) => G.estabulos[p].some((id) => D(id).passivos?.includes('cegoTotal') && !desligada(G, p, id));
const semPas = (G: UnstableOficialState, p: string, id: string) => uni(id) && cegoT(G, p);
const acharPas = (G: UnstableOficialState, p: string, pas: Passivo) => vigentes(G, p).find((x) => D(x).passivos?.includes(pas) && !desligada(G, p, x) && !semPas(G, p, x));
const tem = (G: UnstableOficialState, p: string, pas: Passivo) => vigentes(G, p).some((id) => D(id).passivos?.includes(pas) && !desligada(G, p, id) && !semPas(G, p, id));
const panda = (G: UnstableOficialState, p: string) => tem(G, p, 'panda');
/** Unicorn considerando Pandamonium (cartas em estabulo). */
const uniG = (G: UnstableOficialState, id: string) => { const p = donoDe(G, id); return uni(id) && !(p !== undefined && panda(G, p)); };
const cego = (G: UnstableOficialState, p: string) => tem(G, p, 'cego') || cegoT(G, p);
/** §6.1: passivo 'cego' bloqueia efeitos disparados das Criaturas do dono. */
const ativa = (G: UnstableOficialState, p: string, id: string) => !desligada(G, p, id) && !(uni(id) && cego(G, p));
/** Medieval Sanitation (Legends): "Triggered effects of your Unicorn cards do not activate." */
const sujo = (G: UnstableOficialState, p: string, id: string) => uni(id) && tem(G, p, 'sanidade');
/** Efeito disparado (gatilhos e substituicoes) pode ativar: nem cego (§6.1) nem Medieval Sanitation. */
const dispara = (G: UnstableOficialState, p: string, id: string) => ativa(G, p, id) && !sujo(G, p, id);
/** Passivos de Unicorn desligados por Blinding Light (§6.1); os disparados tambem por Medieval Sanitation. */
const UNI_GATILHO: Passivo[] = ['voltaMao', 'fenix', 'cavaleiro', 'boneco', 'carolero', 'inverno',
  'anjo', 'cientista', 'artista', 'suborno', 'traicao', 'epico', 'profecia', 'gloria', 'sombra', 'hipno', 'marionete']; // Chaos & Control
const UNI_ATIVA: Passivo[] = [...UNI_GATILHO, 'antiDragao', 'quebraNozes'];
export const temPassivo = (G: UnstableOficialState, p: string, pas: Passivo) =>
  vigentes(G, p).some((id) => D(id).passivos?.includes(pas) && !desligada(G, p, id) && !semPas(G, p, id) && (!UNI_ATIVA.includes(pas) || ativa(G, p, id))
    && (!UNI_GATILHO.includes(pas) || !sujo(G, p, id)));
/** Divine Peace (Legends): "Your card effects cannot DESTROY cards." Dono do efeito = autor (dono da carta de origem). */
const paz = (G: UnstableOficialState, t: Tarefa) => { const a = t.autor ?? t.dono; return !!G.estabulos[a] && temPassivo(G, a, 'paz'); };

/** Primeira carta vigente de p com o passivo e efeito disparado ativo (Chaos & Control: substituicoes e gatilhos). */
const acharU = (G: UnstableOficialState, p: string, pas: Passivo) => vigentes(G, p).find((x) => D(x).passivos?.includes(pas) && dispara(G, p, x));
/** p nao pode jogar Neigh: Ginormous/Slowdown (2a ed.) ou Elusive Oceloticorn de outro jogador. */
const naoNeigh = (G: UnstableOficialState, p: string) => temPassivo(G, p, 'semNeigh') || Object.keys(G.estabulos).some((q) => q !== p && temPassivo(G, q, 'semNeighOutros'));
/** Tipos nomeaveis por Nightmare Pact (so tipos que entram no estabulo). */
const NOMES: Record<string, Filtro> = { 'Basic Unicorn': 'basico', 'Magical Unicorn': 'magico', 'Ultimate Unicorn': 'ultimate', 'Upgrade': 'upgrade', 'Downgrade': 'downgrade' };

/** Limite de mao (§4.4) com os passivos limite2/limite3/limiteMais2/limiteMais3. */
export function limiteDe(G: UnstableOficialState, p: string): number {
  if (Object.keys(G.estabulos).some((q) => temPassivo(G, q, 'limite2'))) return 2;
  if (temPassivo(G, p, 'limite3')) return 3;
  return G.limiteMao + (temPassivo(G, p, 'limiteMais3') ? 3 : 0) + (temPassivo(G, p, 'limiteMais2') ? 2 : 0);
}

/** §3: cada Unicorn conta 1 (Ginormous conta 2). Pandamonium: Pandas nao contam. */
export const contaCriaturas = (G: UnstableOficialState, p: string) =>
  panda(G, p) ? 0 : G.estabulos[p].reduce((s, id) => s + (uni(id) ? (D(id).passivos?.includes('valeDois') && !cegoT(G, p) ? 2 : 1) : 0), 0);

/** Filtro de carta. Com G, cartas em estabulo com Pandamonium nao casam com filtros de Unicorn. */
function casa(id: string, f: Filtro, G?: UnstableOficialState): boolean {
  const t = D(id).tipo;
  if (G && ehCriatura(t) && (f === 'criatura' || f === 'basico' || f === 'bebe') && !uniG(G, id)) return false;
  switch (f) {
    case 'carta': return true;
    case 'criatura': return ehCriatura(t);
    case 'upgdown': return t === 'upgrade' || t === 'downgrade';
    case 'basico': return t === 'basico';
    case 'bebe': return t === 'bebe';
    case 'neigh': return t === 'instant' && D(id).nome.includes('Neigh'); // 2a ed.: "a NEIGH card"
    case 'permanente': return t !== 'magia' && t !== 'instant'; // Glowing Horn (docs/duvidas.md 19)
    case 'ultimate': return !!D(id).ultimate; // Chaos & Control
    default: return t === f;
  }
}
const intocavel = (id: string) => !!D(id).passivos?.includes('intocavel');
const afetavel = (id: string, magia: boolean) => !(magia && D(id).passivos?.includes('antiMagia'));
/** afetavel + protecoes do Dragons para a carta `id` diante da tarefa `t`. */
function af(G: UnstableOficialState, t: Tarefa, id: string): boolean {
  if (!afetavel(id, t.magia)) return false;
  const p = donoDe(G, id);
  if (p === undefined || !t.origem || !uniG(G, id)) return true;
  if (D(t.origem).nome.includes('Dragon') && temPassivo(G, p, 'antiDragao')) return false; // Dragon Slayer Unicorn
  // Dragon Protection: "triggered effects" = efeitos de cartas em estabulo (nao Magic) de outro jogador.
  return !(temPassivo(G, p, 'protecaoDragao') && !t.magia && (t.autor ?? t.dono) !== p);
}
/** Nutcrackercorn: "Baby Unicorn cards in your Stable cannot be sacrificed, destroyed, or stolen." */
function nozes(G: UnstableOficialState, id: string) {
  const p = donoDe(G, id);
  return p !== undefined && casa(id, 'bebe', G) && temPassivo(G, p, 'quebraNozes');
}
/** Pode ser SACRIFICADA pelo dono (Puppicorn, Nutcrackercorn). */
const sacrificavel = (G: UnstableOficialState, id: string) => !intocavel(id) && !nozes(G, id);
/** Pode ser ROUBADA: Nutcrackercorn e Ugly Holiday Sweater ("Your Unicorn cards cannot be stolen."). */
function roubavel(G: UnstableOficialState, id: string) {
  const p = donoDe(G, id);
  return !nozes(G, id) && !(p !== undefined && uniG(G, id) && temPassivo(G, p, 'sueter'));
}
function podeDestruir(G: UnstableOficialState, id: string, magia = false) {
  const p = donoDe(G, id)!;
  const cg = semPas(G, p, id); // Blinding Light 2a ed.: Unicorn sem efeitos
  if (intocavel(id) || (!cg && D(id).passivos?.includes('indestrutivel')) || nozes(G, id)) return false;
  if (!cg && magia && D(id).passivos?.includes('semDestruirMagia')) return false; // Magical Kittencorn
  if (!cg && !magia && D(id).passivos?.includes('semDestruirGatilho')) return false; // The Tiniest Unicorn: "triggered" = nao-Magic (docs/duvidas.md 44)
  return !(uniG(G, id) && temPassivo(G, p, 'aura')); // Rainbow Aura
}
/** Restricoes de entrada: passivos semBasico, rainha, precisaBasico. */
function podeEntrar(G: UnstableOficialState, p: string, id: string): boolean {
  if (D(id).tipo === 'basico' && temPassivo(G, p, 'semBasico')) return false;
  if (D(id).tipo === 'basico' && Object.keys(G.estabulos).some((q) => q !== p && temPassivo(G, q, 'rainha'))) return false;
  if (D(id).passivos?.includes('precisaBasico') && !G.estabulos[p].some((x) => D(x).tipo === 'basico')) return false;
  if (D(id).tipo === 'magico' && temPassivo(G, p, 'humbug')) return false; // Humbug: Magical Unicorns cannot enter your Stable
  return true;
}
const ordemDe = (ctx: Ctx, de: string) => {
  const o = ctx.playOrder;
  const i = o.indexOf(de);
  return [...o.slice(i), ...o.slice(0, i)];
};
const todasEstabulo = (G: UnstableOficialState) => Object.values(G.estabulos).flat();

// ---------- movimento de cartas ----------

function comprar1(G: UnstableOficialState, p: string): boolean {
  const c = G.baralho.pop();
  if (!c) { G.baralhoAcabou = true; return false; } // §3: baralho acabou
  G.maos[p].push(c);
  return true;
}

function novoGrupo(G: UnstableOficialState) { return ++G.grupo; }

/** Mochilas ativas (Extremely Small Backpack) no estabulo de p. */
const mochilas = (G: UnstableOficialState, p: string) => G.estabulos[p].filter((id) => D(id).passivos?.includes('mochila') && !desligada(G, p, id));
/** DRAW n (qualquer origem). Extremely Small Backpack: "Each time you DRAW any number of cards, DISCARD a card." */
function comprarN(G: UnstableOficialState, p: string, n: number): number {
  let k = 0;
  for (; k < n; k++) if (!comprar1(G, p)) break;
  if (k > 0) for (const m of mochilas(G, p)) G.fila.unshift({ dono: p, origem: m, acao: { f: 'descartar', n: 1 }, grupo: novoGrupo(G), entao: false, magia: false });
  // Unicorn Tax (Control): "Each time you DRAW at least 1 card, DISCARD a card."
  if (k > 0) for (const m of G.estabulos[p].filter((id) => D(id).passivos?.includes('imposto') && !desligada(G, p, id))) G.fila.unshift({ dono: p, origem: m, acao: { f: 'descartar', n: 1 }, grupo: novoGrupo(G), entao: false, magia: false });
  return k;
}

function enfileirar(G: UnstableOficialState, dono: string, origem: string, acoes: Acao[], o: { entao?: boolean; opcional?: boolean; magia?: boolean } = {}) {
  const grupo = novoGrupo(G);
  const lista: Acao[] = o.opcional ? [{ f: 'confirmar' }, ...acoes] : acoes;
  for (const acao of lista) G.fila.push({ dono, origem, acao, grupo, entao: !!o.entao, magia: !!o.magia, autor: dono });
}

function dispararEfeitos(G: UnstableOficialState, id: string, p: string, quando: Gatilho) {
  if (!dispara(G, p, id)) return;
  for (const e of D(id).efeitos ?? []) {
    if (e.quando === quando) enfileirarComGate(G, p, id, e.acoes, { entao: e.entao, opcional: e.opcional, magia: D(id).tipo === 'magia' });
  }
}

/** Hypnocorn (Control): "When any other player tries to trigger a Unicorn card effect, you may DISCARD a card. If you do, stop that
 *  effect from triggering." Antes do efeito entra um grupo [confirmar, descartar 1, anular] de cada Hypnocorn de outro jogador. */
function enfileirarComGate(G: UnstableOficialState, p: string, id: string, acoes: Acao[], o: { entao?: boolean; opcional?: boolean; magia?: boolean } = {}) {
  const i0 = G.fila.length;
  enfileirar(G, p, id, acoes, o);
  const g = G.grupo;
  if (!uniG(G, id)) return;
  const gates: Tarefa[] = [];
  for (const q of Object.keys(G.estabulos)) {
    const h = q !== p && G.maos[q].length > 0 ? acharU(G, q, 'hipno') : undefined;
    if (!h) continue;
    const base = { dono: q, origem: h, grupo: novoGrupo(G), entao: true, magia: false };
    gates.push({ ...base, acao: { f: 'confirmar' } }, { ...base, acao: { f: 'descartar', n: 1 } }, { ...base, acao: { f: 'anular', grupo: g } });
  }
  G.fila.splice(i0, 0, ...gates);
}

/** Puppetmaster Unicorn: "Each time you DISCARD a card, you may choose up to 2 other players. Each must also DISCARD a card." */
function marionete(G: UnstableOficialState, p: string) {
  const w = G.estabulos[p] ? acharU(G, p, 'marionete') : undefined;
  if (w) enfileirar(G, p, w, [{ f: 'jogadores', outro: true, efeito: 'marionete', max: 2 }]);
}

/** Ganchos de "plays": Toll Booth (Unicorn jogado da mao), Foreboding Doom (Upgrade no proprio estabulo), Unicorn of Glory (Downgrade
 *  jogado por outro no seu estabulo). So na jogada (nao em "bring directly"). */
function aoJogar(G: UnstableOficialState, jogador: string, destino: string, carta: string) {
  const t = D(carta).tipo;
  if (ehCriatura(t)) for (const w of G.estabulos[jogador].filter((x) => D(x).passivos?.includes('pedagio') && !desligada(G, jogador, x))) enfileirar(G, jogador, w, [{ f: 'descartar', n: 1 }]);
  if (t === 'upgrade' && destino === jogador) {
    for (const q of Object.keys(G.estabulos)) {
      const d = acharU(G, q, 'profecia');
      if (!d) continue;
      enfileirar(G, q, d, [{ f: 'descartar', n: 1 }, { f: 'buscar', de: 'baralho', filtro: 'downgrade', para: 'estabulo', noAlvo: true }], { opcional: true, entao: true });
      for (const x of G.fila) if (x.grupo === G.grupo) x.alvo = jogador;
    }
  }
  if (t === 'downgrade' && destino !== jogador) {
    const g = acharU(G, destino, 'gloria');
    if (g) enfileirar(G, destino, g, [{ f: 'buscar', de: 'baralho', filtro: 'upgrade', para: 'estabulo' }], { opcional: true });
  }
}

/** §6.2: entrar no estabulo dispara "When this card enters". */
function entrar(G: UnstableOficialState, p: string, id: string, gatilhos = true) {
  G.estabulos[p].push(id);
  if (uniG(G, id) && temPassivo(G, p, 'arame')) enfileirar(G, p, '', [{ f: 'descartar', n: 1 }]); // Barbed Wire
  if (gatilhos) dispararEfeitos(G, id, p, 'entrar');
  // Winter Wondercorn: "Each time an Upgrade card enters your Stable, DRAW a card."
  if (D(id).tipo === 'upgrade') for (const w of G.estabulos[p].filter((x) => D(x).passivos?.includes('inverno') && dispara(G, p, x))) enfileirar(G, p, w, [{ f: 'comprar', n: 1 }]);
  // Gingerbread Stable: "Each time a Unicorn card enters your Stable, you may DRAW a card." (inclusive Babies sem gatilho, docs/duvidas.md 53)
  if (uniG(G, id)) for (const g of vigentes(G, p).filter((x) => D(x).passivos?.includes('gengibre') && !desligada(G, p, x))) enfileirar(G, p, g, [{ f: 'comprar', n: 1 }], { opcional: true });
  // Tiny Stable: com mais de 5 Unicorns, o dono sacrifica ate ficar com 5.
  if ((uniG(G, id) || D(id).passivos?.includes('estabuloPequeno')) && temPassivo(G, p, 'estabuloPequeno') && contaCriaturas(G, p) > 5)
    G.fila.unshift({ dono: p, origem: '', acao: { f: 'pequeno' }, grupo: novoGrupo(G), entao: false, magia: false });
}

type Motivo = 'sacrificar' | 'destruir' | 'devolver' | 'roubar' | 'mover' | 'baralho';
type TipoEvento = Evento['tipo'];
const PAS_EVENTO: Partial<Record<Passivo, TipoEvento>> = { interRoubo: 'roubar', interMorte: 'morte', interInicio: 'inicio',
  interDestruir: 'morte', interSacrificio: 'morte', interColete: 'morte' }; // os 3 ultimos: Chaos & Control (condicao em interAplica)
export const interrupcao = (id: string): TipoEvento | undefined => (D(id).passivos ?? []).map((p) => PAS_EVENTO[p]).find(Boolean);
/** Abre janela de evento so com Adventures/Chaos/Control e se alguma copia da Instant ainda pode estar numa mao (baralho+maos = tudo que
 *  nao esta em zona publica; nao revela quem a tem). Sem Adventures nada muda (docs/duvidas.md 20). */
function haJanela(G: UnstableOficialState, tipo: TipoEvento) {
  if (!G.pacotes.some((p) => ['adventures', 'chaos', 'control', 'chaos-control'].includes(p))) return false;
  return [...G.baralho, ...Object.values(G.maos).flat()].some((id) => interrupcao(id) === tipo);
}

/** Substituicoes de Chaos & Control para a carta `id` do estabulo de p que seria sacrificada/destruida (a primeira que valer). */
function substituicao(G: UnstableOficialState, p: string, id: string, motivo: Motivo): { fonte: string; n?: number; troca?: 'upgdown' } | undefined {
  const mao = G.maos[p].length;
  const anjo = acharU(G, p, 'anjo');
  if (anjo && mao >= 1) return { fonte: anjo, n: 1 }; // Archangel Unicorn
  const cient = motivo === 'destruir' ? acharU(G, p, 'cientista') : undefined;
  if (cient && mao >= 2) return { fonte: cient, n: 2 }; // The Rad Scientist Unicorn
  if (uniG(G, id) && G.estabulos[p].some((x) => x !== id && casa(x, 'upgdown', G) && sacrificavel(G, x))) {
    const f = motivo === 'destruir' ? acharU(G, p, 'artista') : motivo === 'sacrificar' ? acharU(G, p, 'suborno') : undefined; // Conniving Artistry / Unicorn Bribe
    if (f) return { fonte: f, troca: 'upgdown' };
  }
  return undefined;
}

/** §6.2-§6.5: carta sai de um estabulo. Retorna true se a saida foi adiada para a janela de evento (Unicorn Net/Fishing Rod).
 *  liberado = a janela ja passou; por = quem destroi (Wall of Horns depois da janela). */
function sair(G: UnstableOficialState, id: string, motivo: Motivo, destino?: string, semFenix = false, o: { liberado?: boolean; por?: string; semSombra?: boolean } = {}): boolean {
  const p = donoDe(G, id);
  if (p === undefined) return false;
  const d = D(id);
  const morte = motivo === 'sacrificar' || motivo === 'destruir';
  // Unicorn Net ("tries to SACRIFICE or DESTROY") / Fishing Rod ("another player tries to STEAL"): janela antes de tudo,
  // inclusive das substituicoes (Phoenix, Survival Kit). Ver docs/duvidas.md 37.
  if (!o.liberado && !semFenix && (morte || motivo === 'roubar') && haJanela(G, morte ? 'morte' : 'roubar')) {
    G.fila.unshift({ dono: p, origem: '', grupo: novoGrupo(G), entao: false, magia: false,
      acao: { f: 'interromper', tipo: morte ? 'morte' : 'roubar', vitima: id, de: p, motivo, destino, por: o.por } });
    return true;
  }
  // Shadow Unicorn (Chaos): Unicorn de OUTRO jogador sacrificado/devolvido -> dono da Shadow pode DESCARTAR ate 2 no lugar.
  if ((motivo === 'sacrificar' || motivo === 'devolver') && !semFenix && !o.semSombra && uniG(G, id)) {
    const q = Object.keys(G.estabulos).find((x) => x !== p && G.maos[x].length > 0 && acharU(G, x, 'sombra'));
    if (q) {
      G.fila.unshift({ dono: q, origem: acharU(G, q, 'sombra')!, acao: { f: 'sombra', vitima: id, motivo, quem: q, destino, por: o.por }, grupo: novoGrupo(G), entao: false, magia: false });
      return true;
    }
  }
  // Unicorn Phoenix: "If this card would be sacrificed or destroyed, you may DISCARD a card instead."
  if (morte && !semFenix && d.passivos?.includes('fenixDescarta') && dispara(G, p, id) && G.maos[p].length > 0) {
    G.fila.unshift({ dono: p, origem: id, acao: { f: 'fenix', vitima: id, motivo }, grupo: novoGrupo(G), entao: false, magia: false });
    return false;
  }
  // Unicorn Survival Kit: "Each time one of your Unicorn cards would be sacrificed or destroyed, you may DISCARD 2 cards instead."
  const kit = acharPas(G, p, 'kit');
  if (morte && !semFenix && kit && uniG(G, id) && G.maos[p].length >= 2) {
    G.fila.unshift({ dono: p, origem: kit, acao: { f: 'fenix', vitima: id, motivo, n: 2 }, grupo: novoGrupo(G), entao: false, magia: false });
    return false;
  }
  // Chaos & Control: Archangel Unicorn / Rad Scientist / Conniving Artistry / Unicorn Bribe (substituicoes de sacrificio/destruicao)
  const sub = morte && !semFenix ? substituicao(G, p, id, motivo) : undefined;
  if (sub) {
    G.fila.unshift({ dono: p, origem: sub.fonte, acao: { f: 'fenix', vitima: id, motivo: motivo as 'sacrificar' | 'destruir', n: sub.n, troca: sub.troca }, grupo: novoGrupo(G), entao: false, magia: false });
    return true;
  }
  // passivo fenix: fica ao estabulo se o dono tiver carta na mao (dispara a entrada de novo).
  if (morte && d.passivos?.includes('fenix') && dispara(G, p, id) && G.maos[p].length > 0) {
    log(G, `${d.nome} renasce no estábulo.`);
    dispararEfeitos(G, id, p, 'entrar');
    return false;
  }
  const eraUni = uniG(G, id);
  G.estabulos[p].splice(G.estabulos[p].indexOf(id), 1);
  if (eraUni && temPassivo(G, p, 'arame')) enfileirar(G, p, '', [{ f: 'descartar', n: 1 }]);
  // Unicorn Overboard: "Each time one of your Unicorn cards is sacrificed or destroyed, DISCARD a card."
  const mar = acharPas(G, p, 'aoMar');
  if (morte && eraUni && mar) enfileirar(G, p, mar, [{ f: 'descartar', n: 1 }]);
  if (d.tipo === 'bebe' && motivo !== 'roubar' && motivo !== 'mover') G.bercario.push(id); // §5.1
  else if (morte) {
    if (d.passivos?.includes('voltaMao') && dispara(G, p, id)) G.maos[p].push(id);
    else G.descarte.push(id);
    dispararEfeitos(G, id, p, 'sair');
    if (motivo === 'destruir') dispararEfeitos(G, id, p, 'destruida'); // "If this card is destroyed" (Berserkercorn)
  } else if (motivo === 'devolver') G.maos[p].push(id);
  else if (motivo === 'baralho') G.baralho.push(id); // quem chamou embaralha
  else entrar(G, destino!, id);
  dispararEfeitos(G, id, p, 'deixar'); // "If this card leaves your Stable" (Dragon Unicorn)
  // vinculo 'sair': se esta carta sair, devolve a Criatura roubada.
  for (const v of G.vinculos.filter((x) => x.carta === id && x.ate === 'sair')) {
    const atual = donoDe(G, v.roubada);
    if (atual !== undefined && atual !== v.de) sair(G, v.roubada, 'mover', v.de);
  }
  G.vinculos = G.vinculos.filter((v) => v.carta !== id && v.roubada !== id);
  return false;
}

// ---------- execucao de efeitos ----------

function pedir(G: UnstableOficialState, t: Tarefa, tipo: Escolha['tipo'], opcoes: string[], texto: string, podePular = false, jogador = t.dono): R {
  G.pendente = { tipo, jogador, origem: t.origem, texto: `${nome(t.origem)}: ${texto}`, opcoes, podePular, tarefa: t };
  return 'espera';
}
const setAlvo = (G: UnstableOficialState, t: Tarefa, alvo: string) => { for (const x of G.fila) if (x.grupo === t.grupo) x.alvo = alvo; };
function expandir(G: UnstableOficialState, E: Env, t: Tarefa, acao: Acao) {
  const lista = ordemDe(E.ctx, t.dono).map((p) => ({ ...t, dono: p, acao, entao: false }));
  G.fila.unshift(...lista);
}

/** Opcoes da primeira escolha de uma tarefa (null = automatica). Vazio = impossivel (§6.8). */
function opcoes(G: UnstableOficialState, E: Env, t: Tarefa): string[] | null {
  const a = t.acao; const eu = t.dono; const mg = t.magia;
  const outros = Object.keys(G.estabulos).filter((p) => p !== eu);
  switch (a.f) {
    case 'ou': // "A. OR B.": so os ramos cujo primeiro passo e possivel (§6.8)
      return a.ramos.filter((r) => {
        const x = r.acoes[0];
        const po = opcoes(G, E, { ...t, acao: x, etapa: 0, resta: undefined });
        if (po && po.length === 0) return false;
        return !(r.entao && x.f === 'descartar' && po && po.length < x.n); // "DISCARD n, then" exige n cartas (§6.7)
      }).map((r) => r.rotulo);
    case 'recuperarEsta': return G.descarte.includes(t.origem) ? null : [];
    case 'clandestino': return G.baralho.length ? null : [];
    case 'verMaos': return outros.flatMap((p) => G.maos[p]);
    case 'descartar': {
      if (a.quem === 'cada' || a.quem === 'outros') return null;
      const p = a.quem === 'alvo' ? t.alvo : eu;
      return p === undefined ? [] : G.maos[p].filter((id) => casa(id, a.filtro ?? 'carta'));
    }
    case 'escolherJogador': case 'declararAlvo': return E.ctx.playOrder.filter((p) => !a.outro || p !== eu);
    case 'destruir':
      if (a.cada) return null;
      if (paz(G, t)) return []; // Divine Peace
      return (a.de === 'alvo' ? G.estabulos[t.alvo!] ?? [] : outros.flatMap((p) => G.estabulos[p])).filter((id) => casa(id, a.filtro, G) && af(G, t, id) && podeDestruir(G, id, mg));
    case 'sacrificar':
      if (a.quem === 'cada' || a.todos) return null;
      return G.estabulos[eu].filter((id) => (!a.outra || id !== t.origem) && casa(id, a.filtro, G) && af(G, t, id) && sacrificavel(G, id));
    case 'sacrificarOuDestruir':
      return (a.de === 'alvo' ? G.estabulos[t.alvo!] ?? [] : todasEstabulo(G)).filter((id) => casa(id, a.filtro, G) && af(G, t, id)
        && (donoDe(G, id) === eu ? (!a.estrito || D(id).tipo === 'downgrade') && sacrificavel(G, id) : (!a.estrito || D(id).tipo === 'upgrade') && !paz(G, t) && podeDestruir(G, id, mg)));
    case 'roubar':
      if (temPassivo(G, eu, 'semRoubo')) return []; // Paladin Unicorn
      return (a.de === 'alvo' ? G.estabulos[t.alvo!] ?? [] : outros.flatMap((p) => G.estabulos[p])).filter((id) => casa(id, a.filtro, G) && af(G, t, id) && roubavel(G, id) && podeEntrar(G, eu, id));
    case 'devolver':
      if (a.de === 'cada') return null;
      return (a.de === 'alvo' ? G.estabulos[t.alvo!] : todasEstabulo(G)).filter((id) => casa(id, a.filtro, G) && af(G, t, id) && (!a.outros || donoDe(G, id) !== eu));
    case 'buscar': {
      const fonte = a.de === 'baralho' ? (a.topo ? G.baralho.slice(-a.topo) : G.baralho) : G.descarte;
      const filtro = a.nomeado ? G.nomeados?.[t.origem] : a.filtro; // Nightmare Pact: tipo nomeado
      const dest = a.noAlvo ? t.alvo ?? eu : eu; // Foreboding Doom: estabulo do jogador alvo
      if (!filtro) return [];
      return fonte.filter((id) => id !== t.origem && casa(id, filtro) && (!a.nome || (a.exato ? D(id).nome === a.nome : D(id).nome.includes(a.nome)))
        && (a.para !== 'estabulo' || podeEntrar(G, dest, id)));
    }
    case 'nomear': return Object.keys(NOMES);
    case 'redirecionar': return todasEstabulo(G).filter((id) => uniG(G, id) && af(G, { ...t, origem: '' }, id) && podeDestruir(G, id));
    case 'destinar': { const l = E.ctx.playOrder.filter((q) => podeEntrar(G, q, a.carta)); return l.length ? l : null; }
    case 'jogarCarta': {
      if (!G.maos[eu].includes(a.carta) || !custoOk(G, eu, a.carta)) return [];
      const tp = D(a.carta).tipo;
      if (tp === 'upgrade' || tp === 'downgrade') return E.ctx.playOrder.filter((q) => podeEntrar(G, q, a.carta));
      return tp === 'magia' || podeEntrar(G, eu, a.carta) ? null : [];
    }
    case 'exigir': // Unicorns of the Apocalypse: "SACRIFICE 4 Unicorn cards, then ..." so com 4 sacrificaveis (§6.7)
      return G.estabulos[eu].filter((id) => casa(id, a.filtro, G) && af(G, t, id) && sacrificavel(G, id)).length >= a.n ? null : [];
    case 'noMaximo': return G.estabulos[eu].filter((id) => uniG(G, id)).length <= a.n ? null : []; // Helper Elficorn (docs/duvidas.md 51)
    case 'embaralhar':
      return a.de === 'mao' ? G.maos[eu].filter((id) => casa(id, a.filtro))
        : G.estabulos[eu].filter((id) => casa(id, a.filtro, G) && af(G, t, id) && !intocavel(id));
    case 'baixarDaMao': return G.maos[eu].filter((id) => casa(id, a.filtro) && podeEntrar(G, eu, id));
    case 'puxar': return t.alvo === undefined ? [] : G.maos[t.alvo];
    case 'trocarMaos': return t.alvo === undefined ? [] : null;
    case 'bebe': return G.bercario.filter((id) => podeEntrar(G, eu, id));
    case 'mover': return (a.meu ? G.estabulos[eu] : todasEstabulo(G)).filter((id) => casa(id, a.filtro, G) && af(G, t, id));
    case 'trocarCriatura': return G.estabulos[eu].filter((id) => uniG(G, id) && af(G, t, id));
    case 'sacrificarEsta': return donoDe(G, t.origem) === eu && !intocavel(t.origem) ? null : [];
    case 'encolher': return t.alvo === undefined ? [] : null;
    case 'moverEsta': return donoDe(G, t.origem) === eu ? outros.filter((p) => podeEntrar(G, p, t.origem)) : [];
    case 'olharTopo': return t.sel === undefined && !G.baralho.length ? [] : null;
    case 'feitico': return G.estabulos[eu].some((id) => af(G, t, id) && sacrificavel(G, id)) ? null : [];
    default: return null;
  }
}

/** Destruir com a substituicao do guardiao (passivo cavaleiro, §6.10). */
function destruir(G: UnstableOficialState, t: Tarefa, id: string, semTrav = false, semTraicao = false) {
  const p = donoDe(G, id)!;
  if (!semTrav) { travessura(G, t.dono, id); epico(G, t); }
  // Unicorn of Betrayal: "If this card would be destroyed by any other player's card, that player may STEAL it instead."
  if (!semTraicao && t.dono !== p && G.estabulos[t.dono] && uniG(G, id) && D(id).passivos?.includes('traicao') && dispara(G, p, id)
    && roubavel(G, id) && podeEntrar(G, t.dono, id) && !temPassivo(G, t.dono, 'semRoubo')) {
    G.fila.unshift({ ...limpa(t), origem: id, acao: { f: 'traicao', vitima: id, de: t.origem }, grupo: novoGrupo(G), entao: false });
    return;
  }
  const bk = G.estabulos[p].find((x) => x !== id && D(x).passivos?.includes('cavaleiro') && dispara(G, p, x));
  if (uniG(G, id) && bk) {
    G.fila.unshift({ ...t, dono: p, origem: bk, acao: { f: 'cavaleiro', vitima: id, bk, por: t.dono }, grupo: novoGrupo(G), entao: false });
    return;
  }
  const era = uniG(G, id);
  if (sair(G, id, 'destruir', undefined, false, { por: t.dono })) return; // janela de Unicorn Net (Wall of Horns depois)
  log(G, `${nome(t.origem)}: ${nome(id)} destruída.`);
  if (era && donoDe(G, id) !== p) muralha(G, p, t.dono);
}

/** Epic Level Unicorn: "Each time you DESTROY a card, you may DESTROY a second card." (a 2a destruicao nao dispara de novo) */
function epico(G: UnstableOficialState, t: Tarefa) {
  if ((t.acao.f === 'destruir' && t.acao.extra) || !G.estabulos[t.dono]) return;
  const e = acharU(G, t.dono, 'epico');
  if (!e) return;
  const grupo = novoGrupo(G);
  G.fila.unshift({ dono: t.dono, origem: e, acao: { f: 'confirmar' }, grupo, entao: false, magia: false },
    { dono: t.dono, origem: e, acao: { f: 'destruir', filtro: 'carta', extra: true }, grupo, entao: false, magia: false });
}

/** Friendly Snowmancorn ("If you STEAL or DESTROY another card, SACRIFICE Friendly Snowmancorn.") e Naughty List ("Each time
 *  you STEAL or DESTROY a card, DISCARD a card."): disparam na tentativa, depois do efeito atual (docs/duvidas.md 52). */
function travessura(G: UnstableOficialState, p: string, alvo: string) {
  if (!G.estabulos[p]) return;
  for (const s of G.estabulos[p].filter((x) => x !== alvo && D(x).passivos?.includes('boneco') && dispara(G, p, x)))
    if (!G.fila.some((f) => f.acao.f === 'sacrificarEsta' && f.origem === s)) enfileirar(G, p, s, [{ f: 'sacrificarEsta' }]);
  for (const n of vigentes(G, p).filter((x) => D(x).passivos?.includes('travessa') && !desligada(G, p, x))) enfileirar(G, p, n, [{ f: 'descartar', n: 1 }]);
}

/** Wall of Horns: "If any player destroys a Unicorn card in your Stable, you may pull a card from that player's hand." */
function muralha(G: UnstableOficialState, p: string, por: string | undefined) {
  const w = acharPas(G, p, 'muralha');
  if (!w || por === undefined || por === p) return;
  const g = novoGrupo(G);
  G.fila.unshift(...(['confirmar', 'puxar'] as const).map((f) => ({ dono: p, origem: w, acao: { f } as Acao, grupo: g, entao: false, magia: false, alvo: por })));
}

function executar(G: UnstableOficialState, E: Env, t: Tarefa, v?: string): R {
  const a = t.acao; const eu = t.dono;
  const ops = opcoes(G, E, t);
  const escolher = (tipo: Escolha['tipo'], texto: string, lista = ops!, quem = eu): R | null => {
    if (v === undefined) return pedir(G, t, tipo, lista, texto, false, quem);
    return lista.includes(v) ? null : 'invalido';
  };
  if (ops && ops.length === 0 && (t.etapa ?? 0) === 0 && t.resta === undefined) return 'falhou'; // §6.8
  switch (a.f) {
    case 'confirmar': {
      const prox = G.fila.find((x) => x.grupo === t.grupo);
      if (prox) { const po = opcoes(G, E, prox); if (po && po.length === 0) return 'falhou'; }
      if (v === undefined) return pedir(G, t, 'confirmar', ['sim'], 'usar o efeito?', true);
      return v === 'sim' ? 'ok' : 'invalido';
    }
    case 'comprar':
      if (a.cada) { // Friendly Dragoncorn: cada jogador, na ordem, decide se compra ("may", §6.6)
        G.fila.unshift(...ordemDe(E.ctx, eu).filter((p) => !a.outros || p !== eu).flatMap((p) => {
          const g = novoGrupo(G);
          return [{ ...t, dono: p, grupo: g, entao: false, acao: { f: 'confirmar' as const } }, { ...t, dono: p, grupo: g, entao: false, acao: { f: 'comprar' as const, n: a.n } }];
        }));
        return 'ok';
      }
      comprarN(G, eu, a.n);
      return 'ok';
    case 'ou': { // Adventures "A. OR B."
      if (v === undefined) return pedir(G, t, 'confirmar', ops!, 'escolha uma opção', !!a.pode);
      const ramo = a.ramos.find((r) => r.rotulo === v);
      if (!ramo || !ops!.includes(v)) return 'invalido';
      const g = novoGrupo(G);
      G.fila.unshift(...ramo.acoes.map((acao) => ({ ...t, acao, grupo: g, entao: !!ramo.entao, alvo: undefined })));
      return 'ok';
    }
    case 'recuperarEsta': // Bungee Jumping: volta do descarte para a mao do dono
      G.descarte.splice(G.descarte.indexOf(t.origem), 1);
      G.maos[eu].push(t.origem);
      log(G, `${nome(t.origem)} voltou para a mão de ${eu}.`);
      return 'ok';
    case 'descartarMao':
      G.descarte.push(...G.maos[eu]);
      log(G, `${eu} descartou a mão (${G.maos[eu].length}).`);
      G.maos[eu] = [];
      return 'ok';
    case 'clandestino': { // Stowaway: DRAW, revela; Unicorn/Upgrade/Downgrade entra no estabulo
      if (!comprarN(G, eu, 1)) return 'falhou';
      const c = G.maos[eu][G.maos[eu].length - 1];
      log(G, `${eu} revelou ${nome(c)}.`);
      if (casa(c, 'permanente') && podeEntrar(G, eu, c)) { G.maos[eu].pop(); entrar(G, eu, c); if (a.depois) comprarN(G, eu, 1); } // Rainbow Bridge: entrou -> DRAW outra
      return 'ok';
    }
    case 'verMaos': // Silver Tongue: so quem jogou ve as opcoes (playerView); fechar = escolher qualquer uma ou Pular
      if (v === undefined) return pedir(G, t, 'lista', ops!, 'mãos dos outros jogadores (clique numa carta ou Pular para fechar)', true);
      if (!ops!.includes(v)) return 'invalido';
      log(G, `${eu} viu as mãos dos outros jogadores.`);
      return 'ok';
    case 'darCarta': { // Silver Tongue: cada outro jogador escolhe 1 carta da propria mao e te da
      if (!t.etapa) {
        G.fila.unshift(...ordemDe(E.ctx, eu).filter((p) => p !== eu && G.maos[p].length)
          .map((p) => ({ ...t, dono: p, alvo: eu, etapa: 1, entao: false })));
        return 'ok';
      }
      if (!G.maos[eu].length) return 'ok';
      if (v === undefined) return pedir(G, t, 'mao', [...G.maos[eu]], `dê 1 carta para ${t.alvo}`);
      if (!G.maos[eu].includes(v)) return 'invalido';
      G.maos[eu].splice(G.maos[eu].indexOf(v), 1);
      G.maos[t.alvo!].push(v);
      log(G, `${eu} deu uma carta para ${t.alvo}.`);
      return 'ok';
    }
    case 'semCompra': G.inicioDisponiveis = []; G.fase = 'acao'; return 'ok'; // Royal Hooves: no lugar da fase de compra
    case 'mochila': { // Extremely Small Backpack: mao vazia -> o dono move para outro estabulo
      if (donoDe(G, t.origem) !== eu || G.maos[eu].length || semCartas(G)) return 'ok';
      const lista = Object.keys(G.estabulos).filter((p) => p !== eu);
      const r = escolher('jogador', `mão vazia: para qual estábulo mover ${nome(t.origem)}?`, lista); if (r) return r;
      sair(G, t.origem, 'mover', v!);
      return 'ok';
    }
    case 'embaralhar': { // Dragon Skies / Dragon's Misfortune
      const r = escolher(a.de === 'mao' ? 'mao' : 'carta', 'escolha uma carta para embaralhar no baralho'); if (r) return r;
      if (a.de === 'mao') { G.maos[eu].splice(G.maos[eu].indexOf(v!), 1); G.baralho.push(v!); } else sair(G, v!, 'baralho');
      G.baralho = E.random.Shuffle(G.baralho);
      log(G, `${eu} embaralhou uma carta no baralho.`);
      return 'ok';
    }
    case 'descartar': {
      if (a.quem === 'cada') { expandir(G, E, t, { ...a, quem: 'eu' }); return 'ok'; }
      if (a.quem === 'outros') { // Salty Seadogicorn: "each other player"
        G.fila.unshift(...ordemDe(E.ctx, eu).filter((p) => p !== eu).map((p) => ({ ...t, dono: p, acao: { ...a, quem: 'eu' as const }, entao: false })));
        return 'ok';
      }
      const p = a.quem === 'alvo' ? t.alvo! : eu;
      const resta = t.resta ?? a.n;
      if (t.resta === undefined && t.entao && ops!.length < a.n) return 'falhou'; // "If you do" exige cumprir (§6.7)
      if (ops!.length === 0 || resta <= 0) return 'ok';
      const tt = { ...t, resta };
      if (v === undefined) return pedir(G, tt, 'mao', ops!, `descarte ${resta} carta(s)`, false, p);
      if (!ops!.includes(v)) return 'invalido';
      G.maos[p].splice(G.maos[p].indexOf(v), 1);
      G.descarte.push(v);
      log(G, `${p} descartou ${nome(v)}.`);
      marionete(G, p);
      return resta > 1 ? executar(G, E, { ...t, resta: resta - 1 }) : 'ok';
    }
    case 'declararAlvo': { // Opcao 1: declara o jogador alvo, so entao abre a janela de Neigh
      const r = escolher('jogador', 'declare o jogador alvo (antes do Neigh)'); if (r) return r;
      G.alvoDecl = { carta: t.origem, jogador: v! };
      log(G, `${eu} declarou ${v} como alvo de ${nome(t.origem)}.`);
      abrirJanela(G, E, eu, t.origem, a.destino, true);
      return 'ok';
    }
    case 'escolherJogador': {
      if (G.alvoDecl && G.alvoDecl.carta === t.origem && ops!.includes(G.alvoDecl.jogador)) { setAlvo(G, t, G.alvoDecl.jogador); G.alvoDecl = null; return 'ok'; }
      const r = escolher('jogador', 'escolha um jogador'); if (r) return r;
      setAlvo(G, t, v!); return 'ok';
    }
    case 'destruir': {
      if (a.cada) {
        G.fila.unshift(...ordemDe(E.ctx, eu).filter((p) => p !== eu).map((p) => ({ ...t, alvo: p, acao: { f: 'destruir' as const, filtro: a.filtro, de: 'alvo' as const }, entao: false })));
        return 'ok';
      }
      const r = escolher('carta', 'escolha uma carta para DESTRUIR'); if (r) return r;
      destruir(G, t, v!); return 'ok';
    }
    case 'cavaleiro': {
      if (v === undefined) return pedir(G, t, 'confirmar', ['sim', 'nao'], `sacrificar no lugar de ${nome(a.vitima)}?`);
      if (v === 'sim' && donoDe(G, a.bk) === eu) { log(G, `${nome(a.bk)} se sacrifica.`); sair(G, a.bk, 'sacrificar'); }
      else if (v === 'nao' || v === 'sim') {
        const q = donoDe(G, a.vitima);
        if (q !== undefined) { const era = uniG(G, a.vitima); if (!sair(G, a.vitima, 'destruir', undefined, false, { por: a.por }) && era && donoDe(G, a.vitima) !== q) muralha(G, q, a.por); }
      }
      else return 'invalido';
      return 'ok';
    }
    case 'sacrificar': {
      if (a.quem === 'cada') { expandir(G, E, t, { ...a, quem: 'eu' }); return 'ok'; }
      if (a.todos) {
        const lista = G.estabulos[eu].filter((id) => casa(id, a.filtro, G) && af(G, t, id) && sacrificavel(G, id));
        for (const id of lista) sair(G, id, 'sacrificar');
        return lista.length ? 'ok' : 'falhou';
      }
      const r = escolher('carta', 'escolha uma carta para SACRIFICAR'); if (r) return r;
      log(G, `${eu} sacrificou ${nome(v!)}.`); sair(G, v!, 'sacrificar'); return 'ok';
    }
    case 'sacrificarOuDestruir': {
      const r = escolher('carta', 'escolha uma carta para sacrificar/destruir'); if (r) return r;
      if (donoDe(G, v!) === eu) sair(G, v!, 'sacrificar'); else destruir(G, t, v!);
      return 'ok';
    }
    case 'sacrificarEsta': log(G, `${nome(t.origem)} foi sacrificada.`); sair(G, t.origem, 'sacrificar'); return 'ok';
    case 'roubar': {
      const r = escolher('carta', 'escolha uma carta para ROUBAR'); if (r) return r;
      const de = donoDe(G, v!)!;
      log(G, `${eu} roubou ${nome(v!)} de ${de}.`);
      travessura(G, eu, v!);
      sair(G, v!, 'roubar', eu);
      if (a.vinculo) G.vinculos.push({ carta: t.origem, roubada: v!, de, ate: a.vinculo });
      return 'ok';
    }
    case 'devolver': {
      if (a.de === 'cada') {
        const lista = ordemDe(E.ctx, eu).filter((p) => G.estabulos[p].some((id) => af(G, t, id)))
          .map((p) => ({ ...t, alvo: p, acao: { ...a, de: 'alvo' as const }, entao: false }));
        G.fila.unshift(...lista);
        return 'ok';
      }
      const r = escolher('carta', 'escolha uma carta para devolver à mão'); if (r) return r;
      const p = donoDe(G, v!)!;
      log(G, `${nome(v!)} voltou para a mão de ${p}.`);
      sair(G, v!, 'devolver');
      setAlvo(G, t, p);
      return 'ok';
    }
    case 'buscar': {
      const r = escolher('lista', `escolha uma carta (${a.de})`); if (r) return r;
      const fonte = a.de === 'baralho' ? G.baralho : G.descarte;
      fonte.splice(fonte.indexOf(v!), 1);
      log(G, `${eu} pegou ${nome(v!)} do ${a.de}.`); // §6.11 revela
      if (a.de === 'baralho' && !a.topo) G.baralho = E.random.Shuffle(G.baralho); // §6.12
      if (a.para === 'mao') G.maos[eu].push(v!); else if (a.para === 'jogar') jogarDireto(G, eu, v!); else entrar(G, a.noAlvo ? t.alvo ?? eu : eu, v!);
      return 'ok';
    }
    case 'baixarDaMao': {
      const r = escolher('mao', 'escolha uma carta da mão'); if (r) return r;
      G.maos[eu].splice(G.maos[eu].indexOf(v!), 1);
      entrar(G, eu, v!);
      return 'ok';
    }
    case 'trocarMaos': {
      const o = t.alvo!;
      [G.maos[eu], G.maos[o]] = [G.maos[o], G.maos[eu]];
      log(G, `${eu} trocou de mão com ${o}.`);
      return 'ok';
    }
    case 'puxar': {
      let c = v;
      if (a.ver) { const r = escolher('lista', `escolha uma carta da mão de ${t.alvo}`); if (r) return r; }
      else c = E.random.Shuffle([...ops!])[0];
      G.maos[t.alvo!].splice(G.maos[t.alvo!].indexOf(c!), 1);
      G.maos[eu].push(c!);
      log(G, `${eu} pegou uma carta da mão de ${t.alvo}.`);
      return 'ok';
    }
    case 'bebe': {
      const r = escolher('lista', 'escolha um Filhote do Berçário'); if (r) return r;
      G.bercario.splice(G.bercario.indexOf(v!), 1);
      entrar(G, eu, v!);
      return 'ok';
    }
    case 'embaralharDescarte': G.baralho = E.random.Shuffle([...G.baralho, ...G.descarte]); G.descarte = []; return 'ok';
    case 'sacudir':
      G.baralho = E.random.Shuffle([...G.baralho, ...G.maos[eu], ...G.descarte]);
      G.maos[eu] = []; G.descarte = [];
      comprarN(G, eu, 5);
      return 'ok';
    case 'turnoExtra': G.turnoExtra = true; return 'ok';
    case 'irParaFim': G.inicioDisponiveis = []; G.fase = 'acao'; G.acoes = 0; return 'ok'; // Zombie: pula compra e acao
    case 'passarEsquerda': { // Puppicorn: estabulo do jogador a esquerda (proximo na ordem)
      const o = E.ctx.playOrder;
      const de = donoDe(G, t.origem);
      if (de === undefined) return 'ok';
      const prox = o[(o.indexOf(de) + 1) % o.length];
      if (prox !== de) { log(G, `${nome(t.origem)} foi para o estábulo de ${prox}.`); sair(G, t.origem, 'mover', prox); }
      return 'ok';
    }
    case 'compartilhar': return compartilhar(G, E, t, v);
    case 'fenix': {
      if (donoDe(G, a.vitima) !== eu) return 'ok';
      const n = a.n ?? 1; // Phoenix 1, Survival Kit 2
      const pode = a.troca ? G.estabulos[eu].some((x) => x !== a.vitima && casa(x, 'upgdown', G) && af(G, t, x) && sacrificavel(G, x)) : G.maos[eu].length >= n;
      if (v === undefined) return pedir(G, t, 'confirmar', ['sim', 'nao'], a.troca ? `SACRIFICAR um Upgrade/Downgrade para salvar ${nome(a.vitima)}?` : `DESCARTAR ${n} carta(s) para salvar ${nome(a.vitima)}?`);
      if (v === 'sim' && pode) {
        G.fila.unshift({ ...t, acao: a.troca ? { f: 'sacrificar', filtro: 'upgdown' } : { f: 'descartar', n }, grupo: novoGrupo(G), entao: false });
        log(G, `${nome(a.vitima)} foi salva com um descarte.`);
      } else if (v === 'sim' || v === 'nao') {
        if (a.motivo === 'destruir') log(G, `${nome(a.vitima)} destruída.`);
        sair(G, a.vitima, a.motivo, undefined, true);
      } else return 'invalido';
      return 'ok';
    }
    case 'pequeno': { // Tiny Stable
      if (!temPassivo(G, eu, 'estabuloPequeno') || contaCriaturas(G, eu) <= 5) return 'ok';
      const lista = G.estabulos[eu].filter((id) => uniG(G, id) && sacrificavel(G, id));
      if (!lista.length) return 'ok';
      if (v === undefined) return pedir(G, t, 'carta', lista, 'mais de 5 Unicorns: SACRIFIQUE um Unicorn');
      if (!lista.includes(v)) return 'invalido';
      log(G, `${eu} sacrificou ${nome(v)}.`);
      const adiada = sair(G, v, 'sacrificar');
      G.fila.splice(adiada ? 1 : 0, 0, { ...t, grupo: novoGrupo(G) }); // reconta depois da janela de Unicorn Net
      return 'ok';
    }
    case 'interromper': { // Fishing Rod / Unicorn Net: janela de evento para TODOS (docs/duvidas.md 20, 37)
      if (donoDe(G, a.vitima) !== a.de) return 'ok'; // a carta ja saiu por outro caminho
      const ev: Evento = { tipo: a.tipo, jogador: a.tipo === 'roubar' ? a.destino! : a.de, carta: a.vitima, de: a.de, motivo: a.motivo,
        destino: a.destino, por: a.por, excluido: a.tipo === 'roubar' ? a.destino : undefined }; // Net: "any player"
      abrirEvento(G, E, ev);
      return 'ok';
    }
    // ---------- Chaos & Control ----------
    case 'nomear': { // Nightmare Pact: "name a type of card"
      const r = escolher('confirmar', 'nomeie um tipo de carta'); if (r) return r;
      G.nomeados = { ...(G.nomeados ?? {}), [t.origem]: NOMES[v!] };
      log(G, `${eu} nomeou "${v}" em ${nome(t.origem)}.`);
      return 'ok';
    }
    case 'anular': // Hypnocorn: o efeito do Unicorn nao dispara
      G.fila = G.fila.filter((x) => x.grupo !== a.grupo);
      log(G, `${nome(t.origem)}: o efeito foi impedido.`);
      return 'ok';
    case 'traicao': { // Unicorn of Betrayal: quem destruiria pode ROUBAR no lugar
      const dono = donoDe(G, a.vitima);
      if (dono === undefined || dono === eu) return 'ok';
      if (v === undefined) return pedir(G, t, 'confirmar', ['sim', 'nao'], `ROUBAR ${nome(a.vitima)} no lugar de destruí-la?`);
      if (v === 'sim') { log(G, `${eu} roubou ${nome(a.vitima)} de ${dono} (em vez de destruí-la).`); sair(G, a.vitima, 'roubar', eu); }
      else if (v === 'nao') destruir(G, { ...t, origem: a.de, acao: { f: 'destruir', filtro: 'criatura' } }, a.vitima, true, true);
      else return 'invalido';
      return 'ok';
    }
    case 'redirecionar': { // Redirect: quem jogou escolhe o novo alvo da DESTRUICAO
      const r = escolher('carta', 'escolha o novo alvo da DESTRUIÇÃO'); if (r) return r;
      log(G, `${nome(t.origem)}: o novo alvo é ${nome(v!)}.`);
      destruir(G, { ...t, dono: a.por, origem: '', acao: { f: 'destruir', filtro: 'criatura' }, magia: false }, v!, true);
      return 'ok';
    }
    case 'destinar': { // Destabilize: "Choose the Stable that card enters."
      if (!ops) { G.descarte.push(a.carta); return 'ok'; }
      const r = escolher('jogador', `em qual estábulo entra ${nome(a.carta)}?`); if (r) return r;
      log(G, `${eu} escolheu o estábulo de ${v} para ${nome(a.carta)}.`);
      entrar(G, v!, a.carta);
      aoJogar(G, a.jogador, v!, a.carta);
      return 'ok';
    }
    case 'sombra': { // Shadow Unicorn: DESCARTAR 0-2 no lugar do sacrificio/retorno
      const dono = donoDe(G, a.vitima);
      if (dono === undefined) return 'ok';
      const lista = ['0', '1', '2'].filter((x) => Number(x) <= G.maos[eu].length && (x !== '2' || podeEntrar(G, eu, a.vitima)));
      if (v === undefined) return pedir(G, t, 'confirmar', lista, `DESCARTAR quantas cartas no lugar de ${a.motivo === 'devolver' ? 'devolver' : 'sacrificar'} ${nome(a.vitima)}? (1 = vai para sua mão; 2 = entra no seu estábulo; 0 = deixar)`);
      if (!lista.includes(v)) return 'invalido';
      const k = Number(v);
      if (!k) { sair(G, a.vitima, a.motivo, a.destino, false, { liberado: true, semSombra: true, por: a.por }); return 'ok'; }
      const g = novoGrupo(G);
      G.fila.unshift({ ...limpa(t), acao: { f: 'descartar', n: k }, grupo: g, entao: true }, { ...limpa(t), acao: { f: 'sombraFim', vitima: a.vitima, n: k }, grupo: g, entao: true });
      return 'ok';
    }
    case 'sombraFim': {
      const dono = donoDe(G, a.vitima);
      if (dono === undefined || dono === eu) return 'ok';
      if (a.n === 2) { log(G, `${nome(t.origem)}: ${nome(a.vitima)} entrou no estábulo de ${eu}.`); sair(G, a.vitima, 'mover', eu); return 'ok'; }
      log(G, `${nome(t.origem)}: ${nome(a.vitima)} foi para a mão de ${eu}.`);
      sair(G, a.vitima, 'devolver', undefined, true);
      const k = G.maos[dono].lastIndexOf(a.vitima); // Baby volta ao Bercario (§5.1): nao vai para a mao
      if (k >= 0) { G.maos[dono].splice(k, 1); G.maos[eu].push(a.vitima); }
      return 'ok';
    }
    case 'jogarCarta': { // Absorb and Reflect / Frankencorn: a carta capturada e jogada na hora (pode levar Neigh)
      const c = a.carta;
      let dest = eu;
      if (casa(c, 'upgdown')) { const r = escolher('jogador', `escolha o estábulo onde jogar ${nome(c)}`); if (r) return r; dest = v!; }
      G.maos[eu].splice(G.maos[eu].indexOf(c), 1);
      G.alvoDecl = null;
      log(G, `${eu} joga ${nome(c)} imediatamente.`);
      abrirJanela(G, E, eu, c, dest, true);
      return 'ok';
    }
    case 'acaoExtra': G.acoes += 1; return 'ok';
    case 'encerrarTurno': G.encerrar = true; return 'ok';
    case 'mover': {
      if (!t.etapa) {
        const r = escolher('carta', a.filtro === 'carta' ? 'escolha uma carta para mover' : 'escolha uma Melhoria/Maldição para mover'); if (r) return r;
        return executar(G, E, { ...t, etapa: 1, sel: v });
      }
      const de = donoDe(G, t.sel!);
      const lista = Object.keys(G.estabulos).filter((p) => p !== de && podeEntrar(G, p, t.sel!));
      if (!lista.length) return 'falhou';
      const r = escolher('jogador', `para qual estábulo mover ${nome(t.sel!)}?`, lista); if (r) return r;
      sair(G, t.sel!, 'mover', v!);
      setAlvo(G, t, v!); // Orcicorn Raider: "STEAL ... from that player's Stable"
      return 'ok';
    }
    case 'trocarCriatura': {
      if (!t.etapa) {
        const r = escolher('carta', 'escolha uma Criatura sua para dar'); if (r) return r;
        return executar(G, E, { ...t, etapa: 1, sel: v });
      }
      if (t.etapa === 1) {
        const lista = E.ctx.playOrder.filter((p) => p !== eu && podeEntrar(G, p, t.sel!));
        if (!lista.length) return 'falhou';
        const r = escolher('jogador', 'para quem?', lista); if (r) return r;
        sair(G, t.sel!, 'mover', v!);
        return executar(G, E, { ...t, etapa: 2, alvo: v });
      }
      const lista = temPassivo(G, eu, 'semRoubo') ? [] // Paladin Unicorn
        : G.estabulos[t.alvo!].filter((id) => uniG(G, id) && af(G, t, id) && roubavel(G, id) && podeEntrar(G, eu, id));
      if (!lista.length) return 'ok';
      const r = escolher('carta', 'escolha uma Criatura para ROUBAR', lista); if (r) return r;
      travessura(G, eu, v!);
      sair(G, v!, 'roubar', eu);
      return 'ok';
    }
    case 'encolher': {
      const o = t.alvo!;
      const us = G.estabulos[o].filter((id) => uniG(G, id) && af(G, t, id) && !intocavel(id));
      G.estabulos[o] = G.estabulos[o].filter((id) => !us.includes(id)); // sem disparar efeitos
      for (const id of us) (D(id).tipo === 'bebe' ? G.bercario : G.descarte).push(id);
      for (let i = 0; i < us.length && G.bercario.length; i++) entrar(G, o, G.bercario.shift()!, false);
      return 'ok';
    }
    // ---------- Legends ----------
    case 'moverEsta': { // Charming Bardicorn: "move this card to any other player's Stable" (alvo do STEAL seguinte)
      const r = escolher('jogador', `para qual estábulo mover ${nome(t.origem)}?`); if (r) return r;
      log(G, `${nome(t.origem)} foi para o estábulo de ${v}.`);
      sair(G, t.origem, 'mover', v!);
      setAlvo(G, t, v!);
      return 'ok';
    }
    case 'olharTopo': { // Divine Unicorn (pega `mao`, DISCARD o resto) / Elficorn Scout (devolve em qualquer ordem)
      if (t.sel === undefined) {
        const k = Math.min(a.n, G.baralho.length);
        const vis = G.baralho.splice(G.baralho.length - k, k);
        log(G, `${eu} olhou as ${k} cartas do topo do baralho.`);
        return executar(G, E, { ...t, sel: vis.join(','), resta: a.mao ?? 0 });
      }
      const vis = t.sel ? t.sel.split(',') : [];
      const falta = t.resta ?? 0;
      if (a.volta && a.mao !== undefined && falta <= 0 && vis.length) { // Unicorn Oracle: o resto volta ao topo na ordem escolhida
        if (vis.length === 1) { G.baralho.push(...vis); return 'ok'; }
        if (v === undefined) return pedir(G, t, 'lista', vis, 'devolva ao baralho: escolha a próxima carta (a última escolhida fica no topo)');
        if (!vis.includes(v)) return 'invalido';
        vis.splice(vis.indexOf(v), 1); G.baralho.push(v);
        return executar(G, E, { ...t, sel: vis.join(','), resta: 0 });
      }
      if (a.mao !== undefined && (falta <= 0 || !vis.length)) {
        const outros = Object.keys(G.estabulos).filter((p) => p !== eu);
        if (a.dar && vis.length && outros.length) { // Not-So-Secret Santacorn: "give the other card to another player"
          if (v === undefined) return pedir(G, t, 'jogador', outros, `para quem dar ${vis.map(nome).join(', ')}?`);
          if (!outros.includes(v)) return 'invalido';
          G.maos[v].push(...vis);
          log(G, `${eu} deu uma carta para ${v}.`);
          return 'ok';
        }
        G.descarte.push(...vis);
        if (vis.length) log(G, `${eu} descartou ${vis.map(nome).join(', ')}.`);
        return 'ok';
      }
      if (a.mao === undefined && vis.length <= 1) { G.baralho.push(...vis); return 'ok'; }
      const texto = a.mao !== undefined ? `escolha uma carta para a mão (faltam ${falta})` : 'devolva ao baralho: escolha a próxima carta (a última escolhida fica no topo)';
      if (v === undefined) return pedir(G, t, 'lista', vis, texto);
      if (!vis.includes(v)) return 'invalido';
      vis.splice(vis.indexOf(v), 1);
      if (a.mao !== undefined) G.maos[eu].push(v); else G.baralho.push(v);
      return executar(G, E, { ...t, sel: vis.join(','), resta: falta - 1 });
    }
    case 'feitico': { // Warlock Unicorn: "SACRIFICE any number of cards, then DESTROY the same number of cards"
      const max = G.estabulos[eu].filter((id) => af(G, t, id) && sacrificavel(G, id)).length;
      const lista = Array.from({ length: max + 1 }, (_, i) => String(i));
      if (v === undefined) return pedir(G, t, 'confirmar', lista, 'quantas cartas SACRIFICAR (depois DESTRUIR o mesmo número)?', true);
      if (!lista.includes(v)) return 'invalido';
      const k = Number(v);
      const passos: Acao[] = [...Array(k).fill({ f: 'sacrificar', filtro: 'carta' }), ...Array(k).fill({ f: 'destruir', filtro: 'carta' })];
      G.fila.unshift(...passos.map((acao) => ({ ...t, acao, entao: false })));
      return 'ok';
    }
    case 'bray': { // Prismatic Bray: "DISCARD up to 2 cards, then choose a number of players equal to that number"
      if (!t.etapa) {
        const lista = ['0', '1', '2'].filter((x) => Number(x) <= G.maos[eu].length);
        if (v === undefined) return pedir(G, t, 'confirmar', lista, 'DESCARTAR quantas cartas (0 a 2)?');
        if (!lista.includes(v)) return 'invalido';
        const k = Number(v);
        if (k) G.fila.unshift({ ...t, acao: { f: 'descartar', n: k }, entao: false }, { ...t, etapa: 1, resta: k, sel: '' });
        return 'ok';
      }
      const ja = t.sel ? t.sel.split(',') : [];
      const lista = E.ctx.playOrder.filter((p) => !ja.includes(p));
      if ((t.resta ?? 0) <= 0 || !lista.length) { // "Those players must SACRIFICE a Unicorn card."
        G.fila.unshift(...ja.map((p) => ({ ...t, dono: p, acao: { f: 'sacrificar' as const, filtro: 'criatura' as const }, entao: false, etapa: undefined, resta: undefined, sel: undefined })));
        return 'ok';
      }
      const r = escolher('jogador', `escolha um jogador que vai SACRIFICAR (faltam ${t.resta})`, lista); if (r) return r;
      return executar(G, E, { ...t, resta: t.resta! - 1, sel: [...ja, v!].join(',') });
    }
    case 'raio': { // Chain Lightning: "That player may choose any other player and DESTROY a Unicorn card in that player's Stable."
      const o = t.alvo;
      if (o === undefined) return 'ok';
      const g = novoGrupo(G);
      const passos: Acao[] = [{ f: 'confirmar' }, { f: 'escolherJogador', outro: true }, { f: 'destruir', filtro: 'criatura', de: 'alvo' }];
      G.fila.unshift(...passos.map((acao) => ({ ...t, dono: o, acao, grupo: g, entao: false, alvo: undefined })));
      return 'ok';
    }
    case 'critico': { // Critical Hit: "return the Magic card to your hand, then immediately play it again"
      if (!G.descarte.includes(a.carta)) return 'falhou';
      G.descarte.splice(G.descarte.indexOf(a.carta), 1);
      log(G, `${nome(a.carta)} voltou para a mão de ${eu} e foi jogada de novo.`);
      jogarDireto(G, eu, a.carta);
      return 'ok';
    }
    // ---------- Rainbow Apocalypse ----------
    case 'exigir': case 'noMaximo': return 'ok'; // so checa (opcoes)
    case 'renovar': { // Nog Wild: "DISCARD any number of cards from your hand, then DRAW the same number of cards."
      const lista = Array.from({ length: G.maos[eu].length + 1 }, (_, i) => String(i));
      if (v === undefined) return pedir(G, t, 'confirmar', lista, 'DESCARTAR quantas cartas (depois COMPRAR o mesmo número)?');
      if (!lista.includes(v)) return 'invalido';
      const k = Number(v);
      if (k) G.fila.unshift({ ...t, acao: { f: 'descartar', n: k }, entao: false }, { ...t, acao: { f: 'comprar', n: k }, entao: false });
      return 'ok';
    }
    case 'semAcao': G.acoes = 0; return 'ok'; // Special Delivery: "skip your Action phase"
    case 'cadaJogador': { // "each player must ..." (Pestilence, Cotton Candy Llamacorn): um grupo por jogador, a partir do dono
      const lista = ordemDe(E.ctx, eu).flatMap((p) => {
        const g = novoGrupo(G);
        return a.acoes.map((acao) => ({ ...limpa(t), dono: p, acao, grupo: g, entao: !!a.entao }));
      });
      G.fila.unshift(...lista);
      return 'ok';
    }
    case 'passarCarta': return passarCarta(G, E, t, v);
    case 'jogadores': return jogadores(G, E, t, v);
    case 'fofo': return fofo(G, E, t, v);
    case 'soneca': // Unicorn Nap: "That player must skip their next turn."
      G.pularTurno.push(t.alvo!);
      log(G, `${t.alvo} vai pular o próximo turno.`);
      return 'ok';
  }
  return 'ok';
}

/** Tarefa derivada sem o progresso da atual (etapa/sel/resta/alvo). */
const limpa = (t: Tarefa): Tarefa => ({ ...t, etapa: undefined, sel: undefined, resta: undefined, alvo: undefined });

/** The Magical Pugicorn: "each player must choose a card from their hand if they have at least 1 card in their hand and pass it
 *  to the player on their left." Todos escolhem antes; as cartas passam juntas (docs/duvidas.md 42). etapa 1 = escolha de um
 *  jogador; etapa 2 = passagem (sel = "jogador:carta" separados por ','). Esquerda = proximo na ordem (como Puppicorn). */
function passarCarta(G: UnstableOficialState, E: Env, t: Tarefa, v?: string): R {
  const eu = t.dono;
  if (!t.etapa) {
    const g = novoGrupo(G);
    const quem = ordemDe(E.ctx, eu).filter((p) => G.maos[p].length);
    G.fila.unshift(...quem.map((p) => ({ ...limpa(t), dono: p, grupo: g, entao: false, etapa: 1 })), { ...limpa(t), grupo: g, entao: false, etapa: 2, sel: '' });
    return 'ok';
  }
  if (t.etapa === 1) {
    if (!G.maos[eu].length) return 'ok';
    if (v === undefined) return pedir(G, t, 'mao', [...G.maos[eu]], 'escolha 1 carta para passar ao jogador da esquerda');
    if (!G.maos[eu].includes(v)) return 'invalido';
    const fim = G.fila.find((x) => x.grupo === t.grupo && x.acao.f === 'passarCarta' && x.etapa === 2);
    if (fim) fim.sel = fim.sel ? `${fim.sel},${eu}:${v}` : `${eu}:${v}`;
    return 'ok';
  }
  const o = E.ctx.playOrder;
  const pares = (t.sel ? t.sel.split(',') : []).map((x) => x.split(':')).filter(([p, c]) => G.maos[p].includes(c));
  for (const [p, c] of pares) G.maos[p].splice(G.maos[p].indexOf(c), 1);
  for (const [p, c] of pares) G.maos[o[(o.indexOf(p) + 1) % o.length]].push(c);
  if (pares.length) log(G, `${nome(t.origem)}: cada jogador passou 1 carta para a esquerda.`);
  return 'ok';
}

/** "choose any number of players" (Unicorn Rainbow Princess / Unicorn of War). Como Prismatic Bray: escolhe quantos, depois
 *  quais (distintos). Princess: DRAW esse numero; cada escolhido pode DRAW 1. War: DESTROY 1 Unicorn em cada escolhido; cada
 *  escolhido pode DESTROY 1 Unicorn no seu estabulo (docs/duvidas.md 43). */
function jogadores(G: UnstableOficialState, E: Env, t: Tarefa, v?: string): R {
  const a = t.acao as Extract<Acao, { f: 'jogadores' }>;
  const eu = t.dono;
  const todos = E.ctx.playOrder.filter((p) => !a.outro || p !== eu);
  if (!t.etapa) {
    const lista = Array.from({ length: Math.min(todos.length, a.max ?? todos.length) + 1 }, (_, i) => String(i));
    if (v === undefined) return pedir(G, t, 'confirmar', lista, 'escolha quantos jogadores?');
    if (!lista.includes(v)) return 'invalido';
    return jogadores(G, E, { ...t, etapa: 1, resta: Number(v), sel: '' });
  }
  const ja = t.sel ? t.sel.split(',') : [];
  const lista = todos.filter((p) => !ja.includes(p));
  if ((t.resta ?? 0) > 0 && lista.length) {
    if (v === undefined) return pedir(G, t, 'jogador', lista, `escolha um jogador (faltam ${t.resta})`);
    if (!lista.includes(v)) return 'invalido';
    return jogadores(G, E, { ...t, resta: t.resta! - 1, sel: [...ja, v].join(',') });
  }
  const base = limpa(t);
  const grupo = (p: string, acoes: Acao[], alvo?: string) => { const g = novoGrupo(G); return acoes.map((acao) => ({ ...base, dono: p, acao, grupo: g, entao: false, alvo })); };
  if (a.efeito === 'marionete') { // Puppetmaster: cada jogador escolhido DESCARTA 1
    G.fila.unshift(...ja.flatMap((p) => grupo(p, [{ f: 'descartar', n: 1 }])));
    return 'ok';
  }
  if (a.efeito === 'princesa') {
    const k = comprarN(G, eu, ja.length);
    log(G, `${nome(t.origem)}: ${eu} comprou ${k} carta(s).`);
    G.fila.unshift(...ja.flatMap((p) => grupo(p, [{ f: 'confirmar' }, { f: 'comprar', n: 1 }])));
    return 'ok';
  }
  G.fila.unshift( // War: primeiro as destruicoes do dono, depois a resposta ("may then") de cada escolhido
    ...ja.flatMap((p) => grupo(eu, [{ f: 'destruir', filtro: 'criatura', de: 'alvo' }], p)),
    ...ja.flatMap((p) => grupo(p, [{ f: 'confirmar' }, { f: 'destruir', filtro: 'criatura', de: 'alvo' }], eu)));
  return 'ok';
}

/** A Cute Attack: "Move up to 3 Unicorn cards from that player's Stable to the discard pile without triggering any of their
 *  effects, then bring the same number of Baby Unicorn cards from the Nursery directly into that player's Stable." Como
 *  Unicorn Shrinkray: Baby movido vai ao Bercario (§5.1); Babies entram pela ordem do Bercario (docs/duvidas.md 42). */
function fofo(G: UnstableOficialState, E: Env, t: Tarefa, v?: string): R {
  const o = t.alvo;
  if (o === undefined) return 'falhou';
  const ja = t.sel ? t.sel.split(',') : [];
  const eleg = G.estabulos[o].filter((id) => uniG(G, id) && af(G, t, id) && !intocavel(id) && !ja.includes(id));
  if (!t.etapa) {
    const lista = Array.from({ length: Math.min(3, eleg.length) + 1 }, (_, i) => String(i));
    if (v === undefined) return pedir(G, t, 'confirmar', lista, 'quantos Unicorns mover para o descarte (até 3)?');
    if (!lista.includes(v)) return 'invalido';
    return fofo(G, E, { ...t, etapa: 1, resta: Number(v), sel: '' });
  }
  if ((t.resta ?? 0) > 0 && eleg.length) {
    if (v === undefined) return pedir(G, t, 'carta', eleg, `escolha um Unicorn para o descarte (faltam ${t.resta})`);
    if (!eleg.includes(v)) return 'invalido';
    return fofo(G, E, { ...t, resta: t.resta! - 1, sel: [...ja, v].join(',') });
  }
  G.estabulos[o] = G.estabulos[o].filter((id) => !ja.includes(id)); // sem disparar efeitos
  for (const id of ja) (D(id).tipo === 'bebe' ? G.bercario : G.descarte).push(id);
  G.vinculos = G.vinculos.filter((x) => !ja.includes(x.carta) && !ja.includes(x.roubada));
  let k = 0;
  for (; k < ja.length && G.bercario.length; k++) entrar(G, o, G.bercario.shift()!, false);
  if (ja.length) log(G, `${nome(t.origem)}: ${ja.length} Unicorn(s) de ${o} ao descarte; ${k} Baby(s) entraram.`);
  return 'ok';
}

/** Critical Hit: "When you play a Magic card, you may SACRIFICE this card. If you do, ..." (depois da Magic resolver). */
function aposMagia(G: UnstableOficialState, p: string, carta: string) {
  const ch = acharPas(G, p, 'critico');
  if (ch) enfileirar(G, p, ch, [{ f: 'sacrificarEsta' }, { f: 'critico', carta }], { opcional: true, entao: true });
}

/** Sharing is Caring: escolhe 1 Unicorn de cada estabulo (na ordem a partir de quem jogou), embaralha e distribui
 *  um para cada jogador que cedeu um (docs/duvidas.md). Etapa = indice na ordem; sel = escolhidos separados por ','. */
function compartilhar(G: UnstableOficialState, E: Env, t: Tarefa, v?: string): R {
  const ordem = ordemDe(E.ctx, t.dono);
  const elegiveis = (p: string) => G.estabulos[p].filter((id) => uniG(G, id) && af(G, t, id));
  let i = t.etapa ?? 0;
  while (i < ordem.length && !elegiveis(ordem[i]).length) i++;
  if (i < ordem.length) {
    const lista = elegiveis(ordem[i]);
    if (v === undefined) return pedir(G, { ...t, etapa: i }, 'carta', lista, `escolha um Unicorn do estábulo de ${ordem[i]}`);
    if (!lista.includes(v)) return 'invalido';
    return compartilhar(G, E, { ...t, etapa: i + 1, sel: t.sel ? `${t.sel},${v}` : v });
  }
  const escolhidos = t.sel ? t.sel.split(',') : [];
  const donos = escolhidos.map((id) => donoDe(G, id)!);
  const novos = E.random.Shuffle([...escolhidos]);
  log(G, `Sharing is Caring: ${escolhidos.length} Unicorns redistribuídos.`);
  novos.forEach((id, k) => { const atual = donoDe(G, id); if (atual !== undefined && atual !== donos[k]) sair(G, id, 'mover', donos[k]); });
  return 'ok';
}

function cancelarGrupo(G: UnstableOficialState, t: Tarefa) {
  if (t.entao || t.acao.f === 'confirmar') G.fila = G.fila.filter((x) => x.grupo !== t.grupo);
}

// ---------- fluxo do turno (§4) ----------

function iniciarTurno(G: UnstableOficialState, E: Env, p: string) {
  G.fase = 'inicio';
  G.acoes = 1 + (temPassivo(G, p, 'duasAcoes') ? 1 : 0); // §4.3 1 acao; Double Dutch +1
  G.acoesFeitas = 0;
  G.turnoExtra = false;
  G.encerrar = false;
  G.inicioDisponiveis = [];
  // passivo errante: vai para o estabulo de quem comeca o turno.
  for (const q of Object.keys(G.estabulos)) {
    if (q === p) continue;
    for (const id of G.estabulos[q].filter((x) => D(x).passivos?.includes('errante'))) sair(G, id, 'mover', p);
  }
  // Flare Gun: "Play this card at the beginning of another player's turn." Janela para todos antes do Inicio de Turno.
  if (haJanela(G, 'inicio')) { abrirEvento(G, E, { tipo: 'inicio', jogador: p, carta: '', de: p, excluido: p }); if (G.resposta) return; }
  else efeitosInicio(G, p);
  processar(G, E);
}

/** §4.1: efeitos de inicio; obrigatorios entram na fila, opcionais ficam disponiveis ate a compra. */
function efeitosInicio(G: UnstableOficialState, p: string) {
  // Broken Sundial: "Skip your Beginning of Turn phase."
  if (temPassivo(G, p, 'semInicio')) log(G, `${p} pula o Início de Turno.`);
  else for (const id of vigentes(G, p)) { // Cupcakes for Everyone: Upgrades compartilhados tambem (docs/duvidas.md 45)
    if (!dispara(G, p, id)) continue;
    for (const e of D(id).efeitos ?? []) {
      if (e.quando !== 'inicio') continue;
      if (e.opcional) { if (!G.inicioDisponiveis.includes(id)) G.inicioDisponiveis.push(id); }
      else enfileirarComGate(G, p, id, e.acoes, { entao: e.entao });
    }
  }
}

function passarVez(G: UnstableOficialState, E: Env) {
  const cur = E.ctx.currentPlayer;
  // vinculo 'fim': no fim do turno devolve o roubado.
  for (const v of G.vinculos.filter((x) => x.ate === 'fim')) {
    const atual = donoDe(G, v.roubada);
    if (atual !== undefined && atual !== v.de) sair(G, v.roubada, 'mover', v.de);
  }
  G.vinculos = G.vinculos.filter((x) => x.ate !== 'fim');
  const o = E.ctx.playOrder;
  let next = G.turnoExtra ? cur : o[(o.indexOf(cur) + 1) % o.length];
  // Unicorn Nap: "That player must skip their next turn."
  for (let i = 0; i < o.length && G.pularTurno.includes(next); i++) {
    G.pularTurno.splice(G.pularTurno.indexOf(next), 1);
    log(G, `${next} pulou o turno (Unicorn Nap).`);
    next = o[(o.indexOf(next) + 1) % o.length];
  }
  G.fase = 'fim';
  G.turnoExtra = false;
  G.encerrar = false;
  E.events?.endTurn({ next });
}

const semCartas = (G: UnstableOficialState) => Object.keys(G.estabulos).every((p) => !G.maos[p].length);

/** Extremely Small Backpack: "If at any time you have no cards in your hand, move this card to another player's Stable." */
function checarMochila(G: UnstableOficialState) {
  if (semCartas(G)) return; // ninguem tem cartas: fica onde esta (mover geraria um ciclo sem fim)
  for (const p of Object.keys(G.estabulos)) {
    if (G.maos[p].length) continue;
    // Hex tem o mesmo texto: "If at any time you have no cards in your hand, move this card to any other player's Stable."
    const hex = G.estabulos[p].filter((id) => D(id).passivos?.includes('hex') && !desligada(G, p, id));
    for (const m of [...mochilas(G, p), ...hex]) {
      if (!G.fila.some((x) => x.acao.f === 'mochila' && x.origem === m)) G.fila.unshift({ dono: p, origem: m, acao: { f: 'mochila' }, grupo: novoGrupo(G), entao: false, magia: false });
    }
  }
}

/** Roda a fila ate precisar de escolha/janela; avanca acao -> fim -> proximo turno. */
const processarFila = (G: UnstableOficialState, E: Env) => processar(G, E);
function processar(G: UnstableOficialState, E: Env) {
  for (let guarda = 0; guarda < 1000 && !G.pendente && !G.resposta; guarda++) {
    if (vencedores(G, E.ctx)) return;
    if (G.fase !== 'preparo') checarMochila(G);
    const t = G.fila.shift();
    if (t) {
      const r = executar(G, E, t);
      if (r === 'falhou') cancelarGrupo(G, t);
      continue;
    }
    if (G.fase === 'preparo') return;
    if (G.encerrar) { passarVez(G, E); return; } // acao encerrarTurno
    if (G.fase === 'inicio') return; // aguarda comprar()
    if (G.fase === 'acao') {
      if (G.acoes > 0) return;
      G.fase = 'fim'; // §4.4
      for (const id of G.estabulos[E.ctx.currentPlayer]) dispararEfeitos(G, id, E.ctx.currentPlayer, 'fim');
      continue;
    }
    const cur = E.ctx.currentPlayer;
    const exc = G.maos[cur].length - limiteDe(G, cur); // §4.4 limite de mao
    if (exc > 0) { G.fila.push({ dono: cur, origem: '', acao: { f: 'descartar', n: exc }, grupo: novoGrupo(G), entao: false, magia: false }); continue; }
    passarVez(G, E);
    return;
  }
}

// ---------- Resposta com Instantaneas (§7) ----------

function aguardando(G: UnstableOficialState, j: JanelaResposta): string[] {
  const topo = j.cadeia[j.cadeia.length - 1];
  if (topo && D(topo.carta).passivos?.includes('irrevogavel')) return []; // §7.4
  if (j.evento && j.cadeia.length === 1 && temPassivo(G, topo.jogador, 'protegido')) return []; // §7.5 Instant de quem tem Yay
  // §7.6 ninguem responde a propria carta; evento: "another player" exclui ladrao/jogador da vez (Net: ninguem excluido)
  const ultimo = topo ? topo.jogador : j.evento ? j.evento.excluido : j.jogador;
  // Frankencorn (no estabulo) responde a carta de outro jogador mesmo com a mao vazia.
  const frank = (p: string) => !j.evento && !j.cadeia.length && j.jogador !== p && G.estabulos[p].some((x) => D(x).passivos?.includes('respFrank') && dispara(G, p, x) && sacrificavel(G, x));
  return Object.keys(G.maos).filter((p) => p !== ultimo && !j.passaram.includes(p) && (G.maos[p].length > 0 || frank(p)) && !temPassivo(G, p, 'semInstant')
    && !(naoNeigh(G, p) && !frank(p) && G.maos[p].every((c) => (D(c).tipo !== 'instant' && !D(c).passivos?.includes('respCrono')) || D(c).nome.includes('Neigh'))));
}

/** Tipo de resposta de uma carta jogada na cadeia: neigh (para e vai ao descarte), topo (para e vai ao topo do baralho), absorver (para e
 *  o jogador joga a carta), destino/imitar (nao param a carta), crono (Chronocorn entra no estabulo), evento (Fishing Rod etc.). */
function tipoResp(id: string): 'neigh' | 'topo' | 'absorver' | 'destino' | 'imitar' | 'crono' | 'evento' {
  const pas = D(id).passivos ?? [];
  return pas.includes('respTopo') ? 'topo' : pas.includes('respAbsorver') ? 'absorver' : pas.includes('respDestino') ? 'destino'
    : pas.includes('respImitar') ? 'imitar' : pas.includes('respCrono') ? 'crono' : interrupcao(id) ? 'evento' : 'neigh';
}

/** O evento aceita esta Instant de interrupcao (Redirect/Intervention/Bulletproof Vest tem condicao propria). */
function interAplica(G: UnstableOficialState, p: string, id: string, ev: Evento): boolean {
  const pas = D(id).passivos ?? [];
  const ator = ev.por ?? ev.de; // quem tenta sacrificar (dono) ou destruir (por)
  if (pas.includes('interDestruir')) return ev.motivo === 'destruir' && uniG(G, ev.carta); // Redirect
  if (pas.includes('interSacrificio')) return ev.motivo === 'sacrificar' && ator !== p; // Intervention: "any other player tries to SACRIFICE"
  if (pas.includes('interColete')) return ev.motivo === 'destruir' && ev.de === p && ator !== p; // Bulletproof Vest: carta do SEU estabulo
  return true;
}

/** A carta `id` da mao de p vale como resposta agora (o motor e a UI usam esta funcao). Evento sem cadeia: so a Instant do tipo (e que
 *  se aplique); senao Neighs e as Instants de resposta de Chaos & Control (cada uma com a sua condicao). */
export function respostaOk(G: UnstableOficialState, p: string, id: string): boolean {
  const j = G.resposta;
  if (!j) return false;
  const d = D(id); const pas = d.passivos ?? [];
  const inter = interrupcao(id);
  if (j.evento && !j.cadeia.length) return inter === j.evento.tipo && interAplica(G, p, id, j.evento);
  if (inter) return false;
  const topo = j.cadeia[j.cadeia.length - 1];
  const primeira = !topo && !j.evento; // resposta direta a carta jogada (§7)
  const alvo = topo ? topo.carta : j.carta; const quem = topo ? topo.jogador : j.jogador;
  if (pas.includes('respCrono')) return custoOk(G, p, id) && podeEntrar(G, p, id); // Chronocorn: jogada como Instant
  if (d.tipo !== 'instant') return false;
  if (pas.includes('respAbsorver')) return primeira && D(alvo).tipo === 'magia' && quem !== p;
  if (pas.includes('respTopo')) return !!alvo && quem !== p;
  if (pas.includes('respDestino')) return primeira && (D(alvo).tipo === 'upgrade' || D(alvo).tipo === 'downgrade') && quem !== p;
  if (pas.includes('respImitar')) return primeira && ehCriatura(D(alvo).tipo) && quem !== p && G.maos[p].some((x) => D(x).tipo === 'basico' && podeEntrar(G, p, x));
  if (d.nome.includes('Neigh') && naoNeigh(G, p)) return false; // 2a ed. + Elusive Oceloticorn
  if (primeira && D(alvo).passivos?.includes('semNeighEsta')) return false; // Elusive Oceloticorn: esta carta nao leva Neigh
  return true;
}

/** Chaos & Control, "Impossible Actions": nao se joga da mao carta cujo custo (passos obrigatorios SACRIFICE/DISCARD do inicio do efeito de
 *  entrada do Ultimate, ou da Magic) e impossivel. Mesmo predicado de opcoes() (af/sacrificavel/casa). Outras cartas: sempre true. */
export function custoOk(G: UnstableOficialState, p: string, id: string): boolean {
  const d = D(id);
  if (d.tipo === 'magia' ? !['chaos', 'control', 'chaos-control'].includes(d.pacote) : !d.ultimate) return true;
  const ef = d.efeitos?.find((e) => e.quando === (d.tipo === 'magia' ? 'jogar' : 'entrar'));
  if (!ef || ef.opcional || (d.tipo !== 'magia' && !dispara(G, p, id))) return true;
  let mao = G.maos[p].filter((x) => x !== id).length;
  const passos: Extract<Acao, { f: 'sacrificar' }>[] = [];
  for (const a of ef.acoes) {
    if (a.f === 'sacrificar' && !a.todos && !a.quem) passos.push(a);
    else if (a.f === 'descartar' && (!a.quem || a.quem === 'eu')) mao -= a.n;
    else if (a.f !== 'descartarMao') break;
  }
  if (mao < 0) return false;
  const pool = G.estabulos[p].filter((x) => x !== id);
  const t: Tarefa = { dono: p, origem: id, acao: { f: 'confirmar' }, grupo: 0, entao: false, magia: d.tipo === 'magia', autor: p };
  for (const a of [...passos].sort((x, y) => Number(x.filtro === 'carta') - Number(y.filtro === 'carta'))) { // filtros especificos primeiro
    const k = pool.findIndex((x) => casa(x, a.filtro, G) && af(G, { ...t, acao: a }, x) && sacrificavel(G, x));
    if (k < 0) return false;
    pool.splice(k, 1);
  }
  return true;
}

function resolverJogada(G: UnstableOficialState, E: Env, semProcessar = false) {
  const processar = (g: UnstableOficialState, e: Env) => { if (!semProcessar) processarFila(g, e); };
  const j = G.resposta!;
  G.resposta = null;
  const n = j.cadeia.length;
  const vale = (i: number) => (n - 1 - i) % 2 === 0; // o elo i nao foi anulado (o ultimo vale; os pares abaixo dele tambem)
  const tipoElo = (i: number) => tipoResp(j.cadeia[i].carta);
  // Cartas da cadeia vao ao descarte; as paradas por Unwind and Rewind vao ao topo do baralho; Chronocorn que valeu entra no estabulo.
  const topoBaralho = new Set<string>();
  for (let i = 0; i < n; i++) if (vale(i) && tipoElo(i) === 'topo') { const alvo = i ? j.cadeia[i - 1].carta : j.evento ? '' : j.carta; if (alvo) topoBaralho.add(alvo); }
  for (let i = 0; i < n; i++) {
    const c = j.cadeia[i].carta;
    if (vale(i) && tipoElo(i) === 'crono') continue;
    if (topoBaralho.has(c)) G.baralho.push(c); else G.descarte.push(c);
  }
  // Unicorn Caroler: "Each time another player plays a Neigh card when you try to play a card, that player must give you a card
  // from their hand." Vale para cada Neigh jogado, resolva ou nao (docs/duvidas.md 54).
  for (let i = j.evento ? 1 : 0; i < n; i++) {
    const quem = j.cadeia[i].jogador; const vitima = i ? j.cadeia[i - 1].jogador : j.jogador;
    if (quem === vitima || interrupcao(j.cadeia[i].carta) || tipoElo(i) !== 'neigh') continue;
    for (const c of G.estabulos[vitima].filter((x) => D(x).passivos?.includes('carolero') && dispara(G, vitima, x)))
      G.fila.push({ dono: quem, origem: c, acao: { f: 'darCarta' }, grupo: novoGrupo(G), entao: false, magia: false, etapa: 1, alvo: vitima });
  }
  // Legends (Neigh, M'Lord / Neigh, Peasant): cada Neigh que resolve (topo, topo-2, ...) aplica o texto extra
  // ao jogador cuja carta ele parou.
  for (let i = n - 1; i >= 0; i -= 2) {
    const vitima = i ? j.cadeia[i - 1].jogador : j.jogador;
    const efs = D(j.cadeia[i].carta).efeitos ?? [];
    // Neigh, Thank You (Rainbow): "Both you and that player may draw a card." (primeiro quem jogou o Neigh)
    for (const e of efs) if (e.quando === 'neighEu') enfileirar(G, j.cadeia[i].jogador, j.cadeia[i].carta, e.acoes, { opcional: e.opcional });
    for (const e of efs) if (e.quando === 'neigh') enfileirar(G, vitima, j.cadeia[i].carta, e.acoes, { opcional: e.opcional });
  }
  for (let i = 0; i < n; i++) if (vale(i) && tipoElo(i) === 'crono') { // Chronocorn jogado como Instant: entra no estabulo de quem o jogou
    const { jogador, carta } = j.cadeia[i];
    log(G, `${jogador} jogou ${nome(carta)} como Instant.`);
    entrar(G, jogador, carta);
    aoJogar(G, jogador, jogador, carta);
  }
  if (j.evento) { // impar = a Instant de interrupcao vale (cadeia[0]); par = foi anulada por Neigh ou ninguem jogou
    aplicarEvento(G, E, j.evento, vale(0) && n ? j.cadeia[0].jogador : undefined, n ? j.cadeia[0].carta : undefined);
    processar(G, E);
    return;
  }
  const k0 = n && vale(0) ? tipoElo(0) : undefined; // resposta direta a carta jogada que valeu
  if (k0 === 'neigh' || k0 === 'topo' || k0 === 'absorver') { // §7.3 cancelada (Absorb and Reflect: capturada pelo jogador)
    G.alvoDecl = null;
    if (k0 === 'topo') { G.baralho.push(j.carta); log(G, `${nome(j.carta)} de ${j.jogador} voltou ao topo do baralho.`); }
    else if (k0 === 'absorver') {
      const q = j.cadeia[0].jogador;
      G.maos[q].push(j.carta);
      G.fila.push({ dono: q, origem: j.cadeia[0].carta, acao: { f: 'jogarCarta', carta: j.carta }, grupo: novoGrupo(G), entao: false, magia: false });
      log(G, `${nome(j.carta)} de ${j.jogador} foi capturada por ${q}.`);
    } else { G.descarte.push(j.carta); log(G, `${nome(j.carta)} de ${j.jogador} foi cancelada.`); }
    processar(G, E);
    return;
  }
  const t = D(j.carta).tipo;
  log(G, `${j.jogador} jogou ${nome(j.carta)}${t === 'upgrade' || t === 'downgrade' ? ` no estábulo de ${j.destino}` : ''}.`);
  if (t === 'magia') { G.descarte.push(j.carta); dispararEfeitos(G, j.carta, j.jogador, 'jogar'); aposMagia(G, j.jogador, j.carta); } // §5.4
  else if (k0 === 'destino') { // Destabilize: quem respondeu escolhe o estabulo
    G.fila.push({ dono: j.cadeia[0].jogador, origem: j.cadeia[0].carta, acao: { f: 'destinar', carta: j.carta, jogador: j.jogador }, grupo: novoGrupo(G), entao: false, magia: false });
  } else { entrar(G, j.destino, j.carta); aoJogar(G, j.jogador, j.destino, j.carta); }
  if (k0 === 'imitar') enfileirar(G, j.cadeia[0].jogador, j.cadeia[0].carta, [{ f: 'baixarDaMao', filtro: 'basico' }]); // Imitation
  processar(G, E);
}

/** Dragon Kiss: "immediately play it". A Magic e jogada (pode receber Neigh, §7) sem gastar acao. Nao chama
 *  processar aqui (estamos dentro da fila): se ninguem pode responder, resolve na hora. */
function jogarDireto(G: UnstableOficialState, p: string, carta: string) {
  const j: JanelaResposta = { jogador: p, carta, destino: p, cadeia: [], passaram: [], aguardando: [] };
  j.aguardando = temPassivo(G, p, 'protegido') ? [] : aguardando(G, j);
  if (j.aguardando.length) { G.resposta = j; return; }
  log(G, `${p} jogou ${nome(carta)}.`);
  G.descarte.push(carta);
  dispararEfeitos(G, carta, p, 'jogar');
  aposMagia(G, p, carta);
}

/** Janela de evento: TODOS com carta na mao sao consultados (passar/responder), como na de Neigh, para nao revelar quem tem
 *  a Instant. Ninguem pode responder -> aplica na hora (sem chamar processar: pode estar dentro da fila). */
function abrirEvento(G: UnstableOficialState, E: Env, ev: Evento) {
  const j: JanelaResposta = { jogador: ev.jogador, carta: ev.carta, destino: ev.destino ?? ev.de, cadeia: [], passaram: [], aguardando: [], evento: ev };
  j.aguardando = aguardando(G, j);
  if (j.aguardando.length) G.resposta = j;
  else aplicarEvento(G, E, ev, undefined);
}

/** Resultado do evento. quem = jogador cuja Instant de interrupcao valeu (undefined = o evento segue normal). */
function aplicarEvento(G: UnstableOficialState, E: Env, ev: Evento, quem: string | undefined, instant?: string) {
  const id = ev.carta;
  if (ev.tipo === 'inicio') {
    if (quem === undefined) { efeitosInicio(G, ev.jogador); return; }
    // Flare Gun: "That player must skip their Beginning of Turn phase and their Draw phase."
    log(G, `Flare Gun: ${ev.jogador} pula o Início de Turno e a compra.`);
    G.inicioDisponiveis = []; G.fase = 'acao';
    return;
  }
  if (donoDe(G, id) !== ev.de) return; // a carta ja nao esta no estabulo de origem
  if (ev.tipo === 'roubar') {
    if (quem === undefined) { // o roubo segue; mantem o vinculo (Lasso/Seductive) criado depois da tentativa
      const vs = G.vinculos.filter((v) => v.roubada === id);
      sair(G, id, 'roubar', ev.destino, false, { liberado: true });
      if (donoDe(G, id) === ev.destino) G.vinculos.push(...vs.filter((v) => !G.vinculos.includes(v)));
      return;
    }
    // Fishing Rod: "Move the card that would be stolen into your Stable instead."
    G.vinculos = G.vinculos.filter((v) => v.roubada !== id);
    if (quem === ev.de) { log(G, `Fishing Rod: ${nome(id)} fica com ${quem}.`); return; }
    if (!podeEntrar(G, quem, id)) { log(G, `Fishing Rod: ${nome(id)} não pode entrar no estábulo de ${quem}; o roubo foi impedido.`); return; }
    log(G, `Fishing Rod: ${nome(id)} foi para o estábulo de ${quem}.`);
    sair(G, id, 'mover', quem);
    return;
  }
  if (quem === undefined) { // morte segue (Phoenix/Survival Kit/voltaMao e Wall of Horns depois da janela)
    const era = uniG(G, id);
    if (ev.motivo === 'destruir') log(G, `${nome(id)} destruída.`);
    sair(G, id, ev.motivo!, undefined, false, { liberado: true });
    if (ev.motivo === 'destruir' && era && donoDe(G, id) !== ev.de) muralha(G, ev.de, ev.por);
    return;
  }
  const pas = instant ? D(instant).passivos ?? [] : [];
  if (pas.includes('interDestruir')) { // Redirect: "Choose the target of that destruction effect."
    log(G, `${nome(instant!)}: ${quem} escolhe o novo alvo da destruição de ${nome(id)}.`);
    G.fila.push({ dono: quem, origem: instant!, acao: { f: 'redirecionar', por: ev.por ?? ev.de }, grupo: novoGrupo(G), entao: false, magia: false });
    return;
  }
  if (pas.includes('interColete')) { // Bulletproof Vest: "Stop the destruction effect and DRAW a card instead."
    log(G, `${nome(instant!)}: a destruição de ${nome(id)} foi impedida; ${quem} compra uma carta.`);
    comprarN(G, quem, 1);
    return;
  }
  if (pas.includes('interSacrificio')) { // Intervention: para o sacrificio; escolhe um jogador e SACRIFICE/DESTROY uma carta do estabulo dele
    log(G, `${nome(instant!)}: o sacrifício de ${nome(id)} foi impedido.`);
    enfileirar(G, quem, instant!, [{ f: 'escolherJogador' }, { f: 'sacrificarOuDestruir', filtro: 'carta', de: 'alvo' }]);
    return;
  }
  // Unicorn Net: "Add that card to your hand instead." (sai sem ser sacrificada/destruida; Baby volta ao Bercario, §5.1)
  log(G, `Unicorn Net: ${nome(id)} foi para a mão de ${quem}.`);
  sair(G, id, 'devolver', undefined, true);
  const k = G.maos[ev.de].lastIndexOf(id);
  if (k >= 0) { G.maos[ev.de].splice(k, 1); G.maos[quem].push(id); }
}

function abrirJanela(G: UnstableOficialState, E: Env, jogador: string, carta: string, destino: string, semProcessar = false) {
  G.resposta = { jogador, carta, destino, cadeia: [], passaram: [], aguardando: [] };
  if (temPassivo(G, jogador, 'protegido')) { resolverJogada(G, E, semProcessar); return; } // §7.5 passivo protegido
  G.resposta.aguardando = aguardando(G, G.resposta);
  if (!G.resposta.aguardando.length) resolverJogada(G, E, semProcessar);
}

// ---------- moves ----------

const env = (c: Ctxt): Env => ({ ctx: c.ctx, random: c.random, events: c.events });
const livre = (G: UnstableOficialState) => !G.pendente && !G.resposta && G.fila.length === 0;
const daVez = (c: Ctxt) => c.playerID === c.ctx.currentPlayer;

/** §2.3: cada jogador escolhe 1 Bebe do Bercario. */
const escolherBebe = (c: Ctxt, id: string) => {
  const { G, playerID } = c;
  if (G.fase !== 'preparo' || G.estabulos[playerID].length > 0 || !G.bercario.includes(id)) return INVALID_MOVE;
  G.bercario.splice(G.bercario.indexOf(id), 1);
  G.estabulos[playerID].push(id);
  if (Object.values(G.estabulos).every((e) => e.length > 0)) iniciarTurno(G, env(c), c.ctx.currentPlayer);
};

/** §4.1 efeito opcional de inicio de turno (so antes da compra). */
const usarInicio = (c: Ctxt, id: string) => {
  const { G } = c;
  if (G.fase !== 'inicio' || !daVez(c) || !livre(G) || !G.inicioDisponiveis.includes(id) || !vigentes(G, c.playerID).includes(id)) return INVALID_MOVE;
  G.inicioDisponiveis = G.inicioDisponiveis.filter((x) => x !== id);
  for (const e of D(id).efeitos ?? []) if (e.quando === 'inicio') enfileirarComGate(G, c.playerID, id, e.acoes, { entao: e.entao });
  processar(G, env(c));
};

/** §4.2 fase de compra. */
const comprar = (c: Ctxt) => {
  const { G } = c;
  if (G.fase !== 'inicio' || !daVez(c) || !livre(G)) return INVALID_MOVE;
  G.inicioDisponiveis = [];
  // Hex: "If this card is in your Stable at the beginning of your turn, skip your Draw phase." (Broken Sundial pula o inicio)
  if (temPassivo(G, c.playerID, 'hex') && !temPassivo(G, c.playerID, 'semInicio')) log(G, `${c.playerID} pulou a compra (Hex).`);
  else comprarN(G, c.playerID, 1); // §4.2
  G.fase = 'acao';
  processar(G, env(c));
};

/** §4.3 acao: comprar 1 carta. */
const comprarAcao = (c: Ctxt) => {
  const { G } = c;
  if (G.fase !== 'acao' || !daVez(c) || !livre(G) || G.acoes <= 0) return INVALID_MOVE;
  comprarN(G, c.playerID, 1);
  G.acoes -= 1; G.acoesFeitas += 1;
  log(G, `${c.playerID} comprou uma carta.`);
  processar(G, env(c));
};

/** §4.3 acao: jogar carta da mao. destino = estabulo alvo (Upgrade/Downgrade, §5.5/§5.6). */
const jogar = (c: Ctxt, id: string, destino?: string) => {
  const { G, playerID } = c;
  if (G.fase !== 'acao' || !daVez(c) || !livre(G) || G.acoes <= 0 || !G.maos[playerID].includes(id)) return INVALID_MOVE;
  const t = D(id).tipo;
  let dest = playerID;
  if (t === 'instant' || t === 'bebe') return INVALID_MOVE; // §5.7: Instant so em resposta
  // Queen Bee: nenhum OUTRO jogador pode jogar Basic Unicorns.
  if (t === 'basico' && Object.keys(G.estabulos).some((q) => q !== playerID && temPassivo(G, q, 'rainhaJogar'))) return INVALID_MOVE;
  if (t === 'upgrade' || t === 'downgrade') {
    dest = destino ?? playerID;
    if (!G.estabulos[dest]) return INVALID_MOVE;
    if (t === 'upgrade' && temPassivo(G, playerID, 'semUpgrade')) return INVALID_MOVE; // passivo semUpgrade
  }
  if (t !== 'magia' && !podeEntrar(G, dest, id)) return INVALID_MOVE;
  if (!custoOk(G, playerID, id)) return INVALID_MOVE; // Chaos & Control: acao impossivel = nao pode jogar
  G.maos[playerID].splice(G.maos[playerID].indexOf(id), 1);
  G.acoes -= 1; G.acoesFeitas += 1;
  G.alvoDecl = null;
  // Opcao 1 do livreto: Magic que escolhe jogador declara o alvo antes de qualquer Neigh.
  const esc = t === 'magia' && G.alvoAntes ? D(id).efeitos?.find((e) => e.quando === 'jogar')?.acoes.find((x) => x.f === 'escolherJogador') : undefined;
  if (esc && esc.f === 'escolherJogador') {
    G.fila.push({ dono: playerID, origem: id, acao: { f: 'declararAlvo', outro: esc.outro, destino: dest }, grupo: novoGrupo(G), entao: false, magia: true });
    processar(G, env(c));
    return;
  }
  abrirJanela(G, env(c), playerID, id, dest);
};

/** duasAcoes: encerrar a fase de acao sem usar a 2a acao. */
const terminarAcao = (c: Ctxt) => {
  const { G } = c;
  if (G.fase !== 'acao' || !daVez(c) || !livre(G) || G.acoesFeitas === 0) return INVALID_MOVE;
  G.acoes = 0;
  processar(G, env(c));
};

/** §7: responder na janela com uma Instantanea. */
const responder = (c: Ctxt, id: string) => {
  const { G, playerID } = c;
  const j = G.resposta;
  if (!j || !j.aguardando.includes(playerID)) return INVALID_MOVE;
  if (D(id).passivos?.includes('respFrank') && G.estabulos[playerID].includes(id)) { // Frankencorn (Chaos): sacrifica e pega a carta de outro jogador
    if (j.evento || j.cadeia.length || j.jogador === playerID || !dispara(G, playerID, id) || !sacrificavel(G, id)) return INVALID_MOVE;
    G.resposta = null;
    log(G, `${playerID} sacrificou ${nome(id)} e pegou ${nome(j.carta)} de ${j.jogador}.`);
    sair(G, id, 'sacrificar', undefined, true);
    G.maos[playerID].push(j.carta);
    G.alvoDecl = null;
    G.fila.push({ dono: playerID, origem: id, acao: { f: 'jogarCarta', carta: j.carta }, grupo: novoGrupo(G), entao: false, magia: false });
    processar(G, env(c));
    return;
  }
  // Fishing Rod/Unicorn Net/Flare Gun (e Chaos & Control) abrem a cadeia da janela de evento do seu tipo; o resto da cadeia e as
  // janelas de carta jogada (§7) aceitam Neighs e as Instants de resposta (respostaOk).
  if (!G.maos[playerID].includes(id) || !respostaOk(G, playerID, id)) return INVALID_MOVE;
  G.maos[playerID].splice(G.maos[playerID].indexOf(id), 1);
  j.cadeia.push({ jogador: playerID, carta: id });
  j.passaram = [];
  log(G, `${playerID} jogou ${nome(id)}!`);
  j.aguardando = aguardando(G, j);
  if (!j.aguardando.length) resolverJogada(G, env(c));
};

const passarResposta = (c: Ctxt) => {
  const { G, playerID } = c;
  const j = G.resposta;
  if (!j || !j.aguardando.includes(playerID)) return INVALID_MOVE;
  j.passaram.push(playerID);
  j.aguardando = aguardando(G, j);
  if (!j.aguardando.length) resolverJogada(G, env(c));
};

/** Resolve a escolha pendente. */
const escolher = (c: Ctxt, v: string) => {
  const { G, playerID } = c;
  const p = G.pendente;
  if (!p || p.jogador !== playerID || typeof v !== 'string') return INVALID_MOVE;
  G.pendente = null;
  const r = executar(G, env(c), p.tarefa, v);
  if (r === 'invalido') return INVALID_MOVE;
  if (r === 'falhou') cancelarGrupo(G, p.tarefa);
  processar(G, env(c));
};

/** Recusa um efeito opcional ("may", §6.6). */
const pular = (c: Ctxt) => {
  const { G, playerID } = c;
  const p = G.pendente;
  if (!p || p.jogador !== playerID || !p.podePular) return INVALID_MOVE;
  G.pendente = null;
  cancelarGrupo(G, p.tarefa);
  processar(G, env(c));
};

// ---------- fim de jogo (§3) ----------

/** §3 desempate (livreto oficial): total de letras nos nomes dos Unicorns do estabulo. */
const totalEstabulo = (G: UnstableOficialState, p: string) => G.estabulos[p].filter((id) => ehCriatura(def(id).tipo)).reduce((s, id) => s + def(id).nome.replace(/[^\p{L}]/gu, "").length, 0);

/** Tiny Stable: so conta ate 5 (o excesso e sacrificado em seguida). */
const qtdVitoria = (G: UnstableOficialState, p: string) => temPassivo(G, p, 'estabuloPequeno') ? Math.min(5, contaCriaturas(G, p)) : contaCriaturas(G, p);

/** Vencedores (lista vazia = empate total, todos perdem); undefined = jogo segue. */
export function vencedores(G: UnstableOficialState, ctx: Ctx): string[] | undefined {
  if (G.fase === 'preparo') return;
  const ps = ctx.playOrder;
  // The Black Spot: "You cannot win the game if you have a Basic Unicorn card in your Stable."
  const pode = (p: string) => !(temPassivo(G, p, 'manchaNegra') && G.estabulos[p].some((id) => casa(id, 'basico', G)))
    && !temPassivo(G, p, 'bolo'); // Uneaten Fruitcake: you cannot win the game if it is in your Stable
  const atingiram = ps.filter((p) => qtdVitoria(G, p) >= G.meta && pode(p));
  if (!atingiram.length && !G.baralhoAcabou) return;
  let cand = atingiram.length ? atingiram : ps.filter(pode);
  if (!cand.length) return [];
  const max = Math.max(...cand.map((p) => qtdVitoria(G, p)));
  cand = cand.filter((p) => qtdVitoria(G, p) === max);
  if (cand.length === 1) return cand;
  const mt = Math.max(...cand.map((p) => totalEstabulo(G, p))); // §3 desempate
  cand = cand.filter((p) => totalEstabulo(G, p) === mt);
  return cand.length === 1 ? cand : [];
}

export const UnstableOficialGame: Game<UnstableOficialState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,

  setup: ({ ctx, random }, setupData?: { pacotes?: string[]; alvo?: string; edicao?: string }) => {
    const n = ctx.numPlayers;
    const pacotes: string[] = validarPacotes(setupData?.pacotes); // lanca erro se vier pacote desconhecido ou nao pronto
    if (setupData?.alvo !== undefined && setupData.alvo !== 'antes' && setupData.alvo !== 'depois') throw new Error('alvo deve ser antes ou depois');
    const edicao = validarEdicao(setupData?.edicao); // 1a/2a edicao do Base (so muda a composicao do baralho base)
    const meta = n <= 5 ? 7 : 6; // §3: 7 Unicorns (6 com 6 a 8 jogadores)
    const G: UnstableOficialState = {
      maos: {}, estabulos: {}, baralho: [], descarte: [], bercario: [], fase: 'preparo', acoes: 0, acoesFeitas: 0,
      inicioDisponiveis: [], fila: [], pendente: null, resposta: null, vinculos: [], meta, limiteMao: 7, alvoAntes: setupData?.alvo === 'antes', alvoDecl: null, // §4.4
      turnoExtra: false, encerrar: false, baralhoAcabou: false, grupo: 0, log: [], pacotes, edicao, pularTurno: [], nomeados: {},
    };
    let baralho: string[] = [];
    const fora: string[] = [];
    for (const d of CARTAS) {
      if (!pacotes.includes(d.pacote)) continue; // so pacotes escolhidos (base sempre)
      if (d.pacote === 'base' && !naEdicao(d, edicao)) continue; // carta da outra edicao do Base
      if (!d.implementada) { fora.push(d.nome); continue; } // sem efeito implementado: nao entra (nada de carta morta)
      if (n === 2 && (d.tipo === 'basico' || (edicao === '1' ? REMOVIDAS_2J_1A : REMOVIDAS_2J).includes(d.id.replace(/~2$/, '')))) continue; // §2.5 (livreto: 2-Player Rules)
      if (d.tipo === 'bebe') { G.bercario.push(`${d.id}#0`); continue; } // §2.1 Bercario
      for (let i = 0; i < d.qtd; i++) baralho.push(`${d.id}#${i}`);
    }
    if (fora.length) G.log.push(`Fora do baralho (efeito ainda não implementado): ${fora.join(', ')}.`);
    for (const p of ctx.playOrder) { G.maos[p] = []; G.estabulos[p] = []; }
    if (n === 2) { // livreto: tirar 2 Neighs e dar 1 a cada jogador antes de embaralhar (mao inicial 6)
      for (const p of ctx.playOrder) { const i = baralho.findIndex((x) => x.startsWith(`${INSTANT_2J}#`)); if (i >= 0) G.maos[p].push(baralho.splice(i, 1)[0]); }
    }
    baralho = random.Shuffle(baralho);
    for (const p of ctx.playOrder) G.maos[p].push(...baralho.splice(-5)); // §2.2
    G.baralho = baralho;
    return G;
  },

  turn: {
    activePlayers: ActivePlayers.ALL,
    onBegin: ({ G, ctx, random, events }) => { if (G.fase !== 'preparo') iniciarTurno(G, { ctx, random, events: events as unknown as Events }, ctx.currentPlayer); },
  },

  // client: false -> o navegador nao tem fila/tarefa (playerView) para prever a jogada; redact: a escolha pode ser secreta.
  moves: Object.fromEntries(Object.entries({
    escolherBebe, usarInicio, comprar, comprarAcao, jogar, terminarAcao, responder, passarResposta, escolher, pular,
  }).map(([k, f]) => [k, { move: f as any, client: false, redact: k === 'escolher' }])),

  endIf: ({ G, ctx }) => {
    const v = vencedores(G, ctx);
    if (!v) return;
    return v.length ? { winner: v[0], vencedores: v } : { draw: true, vencedores: [] };
  },

  // Oculto: maos alheias (salvo passivo maoAberta), baralho e opcoes de escolhas de mao/lista de outros.
  playerView: ({ G, playerID }) => {
    const maos: Record<string, string[]> = {};
    for (const p of Object.keys(G.maos)) {
      const ver = p === playerID || temPassivo(G, p, 'maoAberta');
      maos[p] = ver ? G.maos[p] : G.maos[p].map(() => '?');
    }
    let pendente = G.pendente;
    if (pendente && pendente.jogador !== playerID && (pendente.tipo === 'mao' || pendente.tipo === 'lista')) {
      pendente = { ...pendente, opcoes: pendente.opcoes.map(() => '?') };
    }
    // fila e pendente.tarefa guardam dados secretos (cartas vistas/escolhidas): ficam so no servidor.
    if (pendente) { const { tarefa: _t, ...publico } = pendente; pendente = publico as Escolha; }
    return { ...G, maos, baralho: G.baralho.map(() => '?'), fila: [], pendente };
  },
};
