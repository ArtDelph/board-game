import type { Ctx, Game } from 'boardgame.io';
import { INVALID_MOVE, ActivePlayers } from 'boardgame.io/core';
import { meta } from './meta';
import { CONTRAVENTOS_EXTRA, EVENTOS, evento, validarModo, type EventoId, type Modo } from './modos';
import { CARTAS, INSTANT_2J, REMOVIDAS_2J, def, ehCriatura, ehDragao, validarPacotes, type Acao, type Filtro, type Gatilho, type Passivo } from './cartas';

// Unstable Unicorns (jogo original). Regras: docs/manuais/estabulo-selvagem.md (§n citado nos comentarios); cartas: cartas.ts.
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
}

export interface Vinculo { carta: string; roubada: string; de: string; ate: 'sair' | 'fim' }

export interface UnstableState {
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
  modo: Modo; // §10
  evento: EventoId | null; // §10.3 Evento do Bosque da rodada (so no Caos)
  eventos: string[]; // §10.3 pilha de Eventos (topo = fim)
  eventosUsados: string[];
  ultimoTurno: string | null; // quem jogou o turno anterior (detecta inicio de rodada / turno extra)
}

type Random = { Shuffle: <T>(a: T[]) => T[] };
type Events = { endTurn: (a?: { next: string }) => void };
type Env = { ctx: Ctx; random: Random; events?: Events };
type Ctxt = { G: UnstableState; ctx: Ctx; playerID: string; random: Random; events: Events };
type R = 'ok' | 'falhou' | 'espera' | 'invalido';

const D = def;
const nome = (id: string) => (id ? D(id).nome : 'Regra');
const uni = (id: string) => ehCriatura(D(id).tipo);
const log = (G: UnstableState, s: string) => { G.log.push(s); if (G.log.length > 80) G.log.shift(); };

export function donoDe(G: UnstableState, id: string): string | undefined {
  return Object.keys(G.estabulos).find((p) => G.estabulos[p].includes(id));
}
const cego = (G: UnstableState, p: string) => G.estabulos[p].some((id) => D(id).passivos?.includes('cego'));
/** §6.1: passivo 'cego' bloqueia efeitos disparados das Criaturas do dono. */
const ativa = (G: UnstableState, p: string, id: string) => !(uni(id) && cego(G, p));
export const temPassivo = (G: UnstableState, p: string, pas: Passivo) =>
  G.estabulos[p].some((id) => D(id).passivos?.includes(pas) && (!['voltaMao', 'fenix', 'cavaleiro'].includes(pas) || ativa(G, p, id)));

/** Limite de mao (§4.4) com os passivos limite2/limite3/limiteMais2/limiteMais3. */
export function limiteDe(G: UnstableState, p: string): number {
  if (Object.keys(G.estabulos).some((q) => temPassivo(G, q, 'limite2'))) return 2;
  if (temPassivo(G, p, 'limite3')) return 3;
  const l = G.limiteMao + (temPassivo(G, p, 'limiteMais3') ? 3 : 0) + (temPassivo(G, p, 'limiteMais2') ? 2 : 0);
  return G.evento === 'geada' ? Math.min(l, 4) : l; // §10.3 Geada
}

/** §10.3 Folhas Secas: Magias nao podem ser jogadas. */
export function eventoBloqueia(G: UnstableState, id: string): boolean {
  return G.evento === 'folhas-secas' && D(id).tipo === 'magia';
}

/** §3: cada Criatura conta 1 (passivo valeDois conta 2). */
export const contaCriaturas = (G: UnstableState, p: string) =>
  G.estabulos[p].reduce((s, id) => s + (uni(id) ? (D(id).passivos?.includes('valeDois') ? 2 : 1) : 0), 0);

function casa(id: string, f: Filtro): boolean {
  const t = D(id).tipo;
  switch (f) {
    case 'carta': return true;
    case 'criatura': return ehCriatura(t);
    case 'dragao': return ehDragao(D(id)); // §9.2 palavra-chave
    case 'upgdown': return t === 'upgrade' || t === 'downgrade';
    case 'basico': return t === 'basico';
    case 'bebe': return t === 'bebe';
    default: return t === f;
  }
}
const intocavel = (id: string) => !!D(id).passivos?.includes('intocavel');
const afetavel = (id: string, magia: boolean) => !(magia && D(id).passivos?.includes('antiMagia'));
function podeDestruir(G: UnstableState, id: string) {
  const p = donoDe(G, id)!;
  if (intocavel(id) || D(id).passivos?.includes('indestrutivel')) return false;
  if (G.evento === 'espinheiro') return false; // §10.3 Espinheiro
  return !(uni(id) && temPassivo(G, p, 'aura'));
}
/** Restricoes de entrada: passivos semBasico, rainha, precisaBasico. */
function podeEntrar(G: UnstableState, p: string, id: string) {
  if (D(id).tipo === 'basico' && temPassivo(G, p, 'semBasico')) return false;
  if (D(id).tipo === 'basico' && Object.keys(G.estabulos).some((q) => q !== p && temPassivo(G, q, 'rainha'))) return false;
  if (D(id).passivos?.includes('precisaBasico') && !G.estabulos[p].some((x) => D(x).tipo === 'basico')) return false;
  return true;
}
const ordemDe = (ctx: Ctx, de: string) => {
  const o = ctx.playOrder;
  const i = o.indexOf(de);
  return [...o.slice(i), ...o.slice(0, i)];
};
const todasEstabulo = (G: UnstableState) => Object.values(G.estabulos).flat();

// ---------- movimento de cartas ----------

function comprar1(G: UnstableState, p: string): boolean {
  const c = G.baralho.pop();
  if (!c) { G.baralhoAcabou = true; return false; } // §3: baralho acabou
  G.maos[p].push(c);
  return true;
}

function novoGrupo(G: UnstableState) { return ++G.grupo; }

function enfileirar(G: UnstableState, dono: string, origem: string, acoes: Acao[], o: { entao?: boolean; opcional?: boolean; magia?: boolean } = {}) {
  const grupo = novoGrupo(G);
  const lista: Acao[] = o.opcional ? [{ f: 'confirmar' }, ...acoes] : acoes;
  for (const acao of lista) G.fila.push({ dono, origem, acao, grupo, entao: !!o.entao, magia: !!o.magia });
}

function dispararEfeitos(G: UnstableState, id: string, p: string, quando: Gatilho) {
  if (!ativa(G, p, id)) return;
  for (const e of D(id).efeitos ?? []) {
    if (e.quando === quando) enfileirar(G, p, id, e.acoes, { entao: e.entao, opcional: e.opcional, magia: D(id).tipo === 'magia' });
  }
}

/** §6.2: entrar no estabulo dispara "When this card enters". */
function entrar(G: UnstableState, p: string, id: string, gatilhos = true) {
  G.estabulos[p].push(id);
  if (uni(id) && G.evento === 'estacao-farta') comprar1(G, p); // §10.3 Estacao Farta
  if (uni(id) && temPassivo(G, p, 'arame')) enfileirar(G, p, '', [{ f: 'descartar', n: 1 }]);
  if (gatilhos) dispararEfeitos(G, id, p, 'entrar');
}

type Motivo = 'sacrificar' | 'destruir' | 'devolver' | 'roubar' | 'mover';
/** §6.2-§6.5: carta sai de um estabulo. */
function sair(G: UnstableState, id: string, motivo: Motivo, destino?: string) {
  const p = donoDe(G, id);
  if (p === undefined) return;
  const d = D(id);
  const morte = motivo === 'sacrificar' || motivo === 'destruir';
  // passivo fenix: fica ao estabulo se o dono tiver carta na mao (dispara a entrada de novo).
  if (morte && d.passivos?.includes('fenix') && ativa(G, p, id) && G.maos[p].length > 0) {
    log(G, `${d.nome} renasce no estábulo.`);
    dispararEfeitos(G, id, p, 'entrar');
    return;
  }
  G.estabulos[p].splice(G.estabulos[p].indexOf(id), 1);
  if (uni(id) && temPassivo(G, p, 'arame')) enfileirar(G, p, '', [{ f: 'descartar', n: 1 }]);
  if (d.tipo === 'bebe' && motivo !== 'roubar' && motivo !== 'mover') G.bercario.push(id); // §5.1
  else if (morte) {
    if (d.passivos?.includes('voltaMao') && ativa(G, p, id)) G.maos[p].push(id);
    else G.descarte.push(id);
    dispararEfeitos(G, id, p, 'sair');
  } else if (motivo === 'devolver') G.maos[p].push(id);
  else entrar(G, destino!, id);
  // vinculo 'sair': se esta carta sair, devolve a Criatura roubada.
  for (const v of G.vinculos.filter((x) => x.carta === id && x.ate === 'sair')) {
    const atual = donoDe(G, v.roubada);
    if (atual !== undefined && atual !== v.de) sair(G, v.roubada, 'mover', v.de);
  }
  G.vinculos = G.vinculos.filter((v) => v.carta !== id && v.roubada !== id);
}

// ---------- execucao de efeitos ----------

function pedir(G: UnstableState, t: Tarefa, tipo: Escolha['tipo'], opcoes: string[], texto: string, podePular = false, jogador = t.dono): R {
  G.pendente = { tipo, jogador, origem: t.origem, texto: `${nome(t.origem)}: ${texto}`, opcoes, podePular, tarefa: t };
  return 'espera';
}
const setAlvo = (G: UnstableState, t: Tarefa, alvo: string) => { for (const x of G.fila) if (x.grupo === t.grupo) x.alvo = alvo; };
function expandir(G: UnstableState, E: Env, t: Tarefa, acao: Acao) {
  const lista = ordemDe(E.ctx, t.dono).map((p) => ({ ...t, dono: p, acao, entao: false }));
  G.fila.unshift(...lista);
}

/** Opcoes da primeira escolha de uma tarefa (null = automatica). Vazio = impossivel (§6.8). */
function opcoes(G: UnstableState, E: Env, t: Tarefa): string[] | null {
  const a = t.acao; const eu = t.dono; const mg = t.magia;
  const outros = Object.keys(G.estabulos).filter((p) => p !== eu);
  switch (a.f) {
    case 'descartar': {
      if (a.quem === 'cada') return null;
      const p = a.quem === 'alvo' ? t.alvo : eu;
      return p === undefined ? [] : G.maos[p].filter((id) => casa(id, a.filtro ?? 'carta'));
    }
    case 'escolherJogador': return E.ctx.playOrder.filter((p) => !a.outro || p !== eu);
    case 'destruir':
      if (a.cada) return null;
      return (a.de === 'alvo' ? G.estabulos[t.alvo!] ?? [] : outros.flatMap((p) => G.estabulos[p])).filter((id) => casa(id, a.filtro) && afetavel(id, mg) && podeDestruir(G, id));
    case 'sacrificar':
      if (a.quem === 'cada' || a.todos) return null;
      return G.estabulos[eu].filter((id) => casa(id, a.filtro) && afetavel(id, mg) && !intocavel(id));
    case 'sacrificarOuDestruir':
      return todasEstabulo(G).filter((id) => casa(id, a.filtro) && afetavel(id, mg) && (donoDe(G, id) === eu ? !intocavel(id) : podeDestruir(G, id)));
    case 'roubar': return outros.flatMap((p) => G.estabulos[p]).filter((id) => casa(id, a.filtro) && afetavel(id, mg) && podeEntrar(G, eu, id));
    case 'devolver':
      if (a.de === 'cada') return null;
      return (a.de === 'alvo' ? G.estabulos[t.alvo!] : todasEstabulo(G)).filter((id) => casa(id, a.filtro) && afetavel(id, mg));
    case 'buscar': {
      const fonte = a.de === 'baralho' ? (a.topo ? G.baralho.slice(-a.topo) : G.baralho) : G.descarte;
      return fonte.filter((id) => casa(id, a.filtro) && (!a.nome || D(id).nome.includes(a.nome)) && (a.para === 'mao' || podeEntrar(G, eu, id)));
    }
    case 'baixarDaMao': return G.maos[eu].filter((id) => casa(id, a.filtro) && podeEntrar(G, eu, id));
    case 'puxar': return t.alvo === undefined ? [] : G.maos[t.alvo];
    case 'trocarMaos': return t.alvo === undefined ? [] : null;
    case 'bebe': return G.bercario.filter((id) => podeEntrar(G, eu, id));
    case 'mover': return todasEstabulo(G).filter((id) => casa(id, a.filtro) && afetavel(id, mg));
    case 'trocarCriatura': return G.estabulos[eu].filter((id) => uni(id) && afetavel(id, mg));
    case 'sacrificarEsta': return donoDe(G, t.origem) === eu && !intocavel(t.origem) ? null : [];
    case 'encolher': return t.alvo === undefined ? [] : null;
    default: return null;
  }
}

/** Destruir com a substituicao do guardiao (passivo cavaleiro, §6.10). */
function destruir(G: UnstableState, t: Tarefa, id: string) {
  const p = donoDe(G, id)!;
  const bk = G.estabulos[p].find((x) => x !== id && D(x).passivos?.includes('cavaleiro') && ativa(G, p, x));
  if (uni(id) && bk) {
    G.fila.unshift({ ...t, dono: p, origem: bk, acao: { f: 'cavaleiro', vitima: id, bk }, grupo: novoGrupo(G), entao: false });
    return;
  }
  log(G, `${nome(t.origem)}: ${nome(id)} destruída.`);
  sair(G, id, 'destruir');
}

function executar(G: UnstableState, E: Env, t: Tarefa, v?: string): R {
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
    case 'comprar': for (let i = 0; i < a.n; i++) if (!comprar1(G, eu)) break; return 'ok';
    case 'descartar': {
      if (a.quem === 'cada') { expandir(G, E, t, { ...a, quem: 'eu' }); return 'ok'; }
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
      return resta > 1 ? executar(G, E, { ...t, resta: resta - 1 }) : 'ok';
    }
    case 'escolherJogador': {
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
      else if (v === 'nao' || v === 'sim') { if (donoDe(G, a.vitima)) sair(G, a.vitima, 'destruir'); }
      else return 'invalido';
      return 'ok';
    }
    case 'sacrificar': {
      if (a.quem === 'cada') { expandir(G, E, t, { ...a, quem: 'eu' }); return 'ok'; }
      if (a.todos) {
        const lista = G.estabulos[eu].filter((id) => casa(id, a.filtro) && !intocavel(id));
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
      sair(G, v!, 'roubar', eu);
      if (a.vinculo) G.vinculos.push({ carta: t.origem, roubada: v!, de, ate: a.vinculo });
      return 'ok';
    }
    case 'devolver': {
      if (a.de === 'cada') {
        const lista = ordemDe(E.ctx, eu).filter((p) => G.estabulos[p].some((id) => afetavel(id, t.magia)))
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
      if (a.para === 'mao') G.maos[eu].push(v!); else entrar(G, eu, v!);
      if (a.de === 'baralho' && !a.topo) G.baralho = E.random.Shuffle(G.baralho); // §6.12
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
      for (let i = 0; i < 5; i++) if (!comprar1(G, eu)) break;
      return 'ok';
    case 'turnoExtra': G.turnoExtra = true; return 'ok';
    case 'acaoExtra': G.acoes += 1; return 'ok';
    case 'encerrarTurno': G.encerrar = true; return 'ok';
    case 'mover': {
      if (!t.etapa) {
        const r = escolher('carta', 'escolha uma Melhoria/Maldição para mover'); if (r) return r;
        return executar(G, E, { ...t, etapa: 1, sel: v });
      }
      const de = donoDe(G, t.sel!);
      const lista = Object.keys(G.estabulos).filter((p) => p !== de && podeEntrar(G, p, t.sel!));
      if (!lista.length) return 'falhou';
      const r = escolher('jogador', `para qual estábulo mover ${nome(t.sel!)}?`, lista); if (r) return r;
      sair(G, t.sel!, 'mover', v!);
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
      const lista = G.estabulos[t.alvo!].filter((id) => uni(id) && afetavel(id, t.magia) && podeEntrar(G, eu, id));
      if (!lista.length) return 'ok';
      const r = escolher('carta', 'escolha uma Criatura para ROUBAR', lista); if (r) return r;
      sair(G, v!, 'roubar', eu);
      return 'ok';
    }
    case 'encolher': {
      const o = t.alvo!;
      const us = G.estabulos[o].filter((id) => uni(id) && afetavel(id, t.magia) && !intocavel(id));
      G.estabulos[o] = G.estabulos[o].filter((id) => !us.includes(id)); // sem disparar efeitos
      for (const id of us) (D(id).tipo === 'bebe' ? G.bercario : G.descarte).push(id);
      for (let i = 0; i < us.length && G.bercario.length; i++) entrar(G, o, G.bercario.shift()!, false);
      return 'ok';
    }
  }
  return 'ok';
}

function cancelarGrupo(G: UnstableState, t: Tarefa) {
  if (t.entao || t.acao.f === 'confirmar') G.fila = G.fila.filter((x) => x.grupo !== t.grupo);
}

// ---------- fluxo do turno (§4) ----------

/** §10.3: no inicio da rodada o Evento anterior expira e vira o proximo. */
function virarEvento(G: UnstableState, E: Env) {
  if (G.evento) { log(G, `Evento ${evento(G.evento).nome} terminou.`); G.eventosUsados.push(G.evento); G.evento = null; }
  if (!G.eventos.length) { G.eventos = E.random.Shuffle(G.eventosUsados); G.eventosUsados = []; }
  const id = G.eventos.pop() as EventoId | undefined;
  if (!id) return;
  G.evento = id;
  log(G, `Evento do Bosque: ${evento(id).nome}. ${evento(id).texto}`);
  const ps = E.ctx.playOrder;
  const regra = (dono: string, acao: Acao) => G.fila.push({ dono, origem: '', acao, grupo: novoGrupo(G), entao: false, magia: false });
  const qtd = ps.map((q) => contaCriaturas(G, q));
  switch (id) {
    case 'chuva-de-sementes': for (const q of ps) comprar1(G, q); break;
    case 'debandada': { const m = Math.max(...qtd); if (m > 0) ps.forEach((q, i) => { if (qtd[i] === m) regra(q, { f: 'sacrificar', filtro: 'criatura' }); }); break; }
    case 'ninho-aberto': { const m = Math.min(...qtd); ps.forEach((q, i) => { if (qtd[i] === m) regra(q, { f: 'bebe' }); }); break; }
    case 'redemoinho': { const antes = ps.map((q) => G.maos[q]); ps.forEach((_, i) => { G.maos[ps[(i + 1) % ps.length]] = antes[i]; }); break; }
    case 'ventania': regra(ps[0], { f: 'descartar', n: 1, quem: 'cada' }); break;
    default: break;
  }
}

function iniciarTurno(G: UnstableState, E: Env, p: string) {
  G.fase = 'inicio';
  // §10.3 Caos: inicio de rodada = turno do primeiro jogador (nao conta turno extra).
  if (G.modo === 'caos' && p === E.ctx.playOrder[0] && G.ultimoTurno !== p) virarEvento(G, E);
  // §4.3 1 acao; §10.2 Caos 2; passivo duasAcoes +1; §10.3 Lua Cheia +1 / Trilha Estreita = 1.
  G.acoes = G.evento === 'trilha-estreita' ? 1
    : (G.modo === 'caos' ? 2 : 1) + (temPassivo(G, p, 'duasAcoes') ? 1 : 0) + (G.evento === 'lua-cheia' ? 1 : 0);
  G.acoesFeitas = 0;
  G.turnoExtra = false;
  G.encerrar = false;
  G.inicioDisponiveis = [];
  // passivo errante: vai para o estabulo de quem comeca o turno.
  for (const q of Object.keys(G.estabulos)) {
    if (q === p) continue;
    for (const id of G.estabulos[q].filter((x) => D(x).passivos?.includes('errante'))) sair(G, id, 'mover', p);
  }
  // §4.1: efeitos de inicio; obrigatorios entram na fila, opcionais ficam disponiveis ate a compra.
  for (const id of G.estabulos[p]) {
    if (!ativa(G, p, id)) continue;
    for (const e of D(id).efeitos ?? []) {
      if (e.quando !== 'inicio') continue;
      if (e.opcional) { if (!G.inicioDisponiveis.includes(id)) G.inicioDisponiveis.push(id); }
      else enfileirar(G, p, id, e.acoes, { entao: e.entao });
    }
  }
  processar(G, E);
}

function passarVez(G: UnstableState, E: Env) {
  const cur = E.ctx.currentPlayer;
  // vinculo 'fim': no fim do turno devolve o roubado.
  for (const v of G.vinculos.filter((x) => x.ate === 'fim')) {
    const atual = donoDe(G, v.roubada);
    if (atual !== undefined && atual !== v.de) sair(G, v.roubada, 'mover', v.de);
  }
  G.vinculos = G.vinculos.filter((x) => x.ate !== 'fim');
  const o = E.ctx.playOrder;
  const next = G.turnoExtra ? cur : o[(o.indexOf(cur) + 1) % o.length];
  G.fase = 'fim';
  G.turnoExtra = false;
  G.encerrar = false;
  G.ultimoTurno = cur;
  E.events?.endTurn({ next });
}

/** Roda a fila ate precisar de escolha/janela; avanca acao -> fim -> proximo turno. */
function processar(G: UnstableState, E: Env) {
  for (let guarda = 0; guarda < 1000 && !G.pendente && !G.resposta; guarda++) {
    if (vencedores(G, E.ctx)) return;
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

function aguardando(G: UnstableState, j: JanelaResposta): string[] {
  const topo = j.cadeia[j.cadeia.length - 1];
  if (topo && D(topo.carta).passivos?.includes('irrevogavel')) return []; // §7.4
  if (G.evento === 'neblina') return []; // §10.3 Neblina
  const ultimo = topo ? topo.jogador : j.jogador; // §7.6 ninguem responde a propria carta
  return Object.keys(G.maos).filter((p) => p !== ultimo && !j.passaram.includes(p) && G.maos[p].length > 0 && !temPassivo(G, p, 'semInstant'));
}

function resolverJogada(G: UnstableState, E: Env) {
  const j = G.resposta!;
  G.resposta = null;
  for (const c of j.cadeia) G.descarte.push(c.carta);
  if (j.cadeia.length % 2 === 1) { // §7.3 impar = cancelada
    G.descarte.push(j.carta);
    log(G, `${nome(j.carta)} de ${j.jogador} foi cancelada.`);
    processar(G, E);
    return;
  }
  const t = D(j.carta).tipo;
  log(G, `${j.jogador} jogou ${nome(j.carta)}${t === 'upgrade' || t === 'downgrade' ? ` no estábulo de ${j.destino}` : ''}.`);
  if (t === 'magia') { G.descarte.push(j.carta); dispararEfeitos(G, j.carta, j.jogador, 'jogar'); } // §5.4
  else entrar(G, j.destino, j.carta);
  processar(G, E);
}

function abrirJanela(G: UnstableState, E: Env, jogador: string, carta: string, destino: string) {
  G.resposta = { jogador, carta, destino, cadeia: [], passaram: [], aguardando: [] };
  if (temPassivo(G, jogador, 'protegido')) { resolverJogada(G, E); return; } // §7.5 passivo protegido
  G.resposta.aguardando = aguardando(G, G.resposta);
  if (!G.resposta.aguardando.length) resolverJogada(G, E);
}

// ---------- moves ----------

const env = (c: Ctxt): Env => ({ ctx: c.ctx, random: c.random, events: c.events });
const livre = (G: UnstableState) => !G.pendente && !G.resposta && G.fila.length === 0;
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
  if (G.fase !== 'inicio' || !daVez(c) || !livre(G) || !G.inicioDisponiveis.includes(id) || donoDe(G, id) !== c.playerID) return INVALID_MOVE;
  G.inicioDisponiveis = G.inicioDisponiveis.filter((x) => x !== id);
  for (const e of D(id).efeitos ?? []) if (e.quando === 'inicio') enfileirar(G, c.playerID, id, e.acoes, { entao: e.entao });
  processar(G, env(c));
};

/** §4.2 fase de compra. */
const comprar = (c: Ctxt) => {
  const { G } = c;
  if (G.fase !== 'inicio' || !daVez(c) || !livre(G)) return INVALID_MOVE;
  G.inicioDisponiveis = [];
  for (let i = 0; i < (G.modo === 'caos' ? 2 : 1); i++) comprar1(G, c.playerID); // §4.2; §10.2 Caos compra 2
  G.fase = 'acao';
  processar(G, env(c));
};

/** §4.3 acao: comprar 1 carta. */
const comprarAcao = (c: Ctxt) => {
  const { G } = c;
  if (G.fase !== 'acao' || !daVez(c) || !livre(G) || G.acoes <= 0) return INVALID_MOVE;
  comprar1(G, c.playerID);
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
  if (eventoBloqueia(G, id)) return INVALID_MOVE; // §10.3 Folhas Secas
  if (t === 'upgrade' || t === 'downgrade') {
    dest = destino ?? playerID;
    if (!G.estabulos[dest]) return INVALID_MOVE;
    if (t === 'upgrade' && temPassivo(G, playerID, 'semUpgrade')) return INVALID_MOVE; // passivo semUpgrade
  }
  if (t !== 'magia' && !podeEntrar(G, dest, id)) return INVALID_MOVE;
  G.maos[playerID].splice(G.maos[playerID].indexOf(id), 1);
  G.acoes -= 1; G.acoesFeitas += 1;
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
  if (!j || !j.aguardando.includes(playerID) || !G.maos[playerID].includes(id) || D(id).tipo !== 'instant') return INVALID_MOVE;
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

/** §3 desempate: total de cartas no estabulo (Criaturas, Melhorias e Maldicoes). */
const totalEstabulo = (G: UnstableState, p: string) => G.estabulos[p].length;

/** Vencedores (lista vazia = empate total, todos perdem); undefined = jogo segue. */
export function vencedores(G: UnstableState, ctx: Ctx): string[] | undefined {
  if (G.fase === 'preparo') return;
  const ps = ctx.playOrder;
  const atingiram = ps.filter((p) => contaCriaturas(G, p) >= G.meta);
  if (!atingiram.length && !G.baralhoAcabou) return;
  let cand = atingiram.length ? atingiram : ps;
  const max = Math.max(...cand.map((p) => contaCriaturas(G, p)));
  cand = cand.filter((p) => contaCriaturas(G, p) === max);
  if (cand.length === 1) return cand;
  const mt = Math.max(...cand.map((p) => totalEstabulo(G, p))); // §3 desempate
  cand = cand.filter((p) => totalEstabulo(G, p) === mt);
  return cand.length === 1 ? cand : [];
}

export const UnstableGame: Game<UnstableState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,

  setup: ({ ctx, random }, setupData?: { pacotes?: string[]; modo?: string }) => {
    const n = ctx.numPlayers;
    const pacotes = validarPacotes(setupData?.pacotes); // §9: lanca erro se vier pacote desconhecido
    const modo = validarModo(setupData?.modo); // §10: lanca erro se vier modo desconhecido
    const meta = (n <= 5 ? 7 : 6) + (modo === 'controle' ? 1 : modo === 'caos' ? -1 : 0); // §3; §10.1 +1; §10.2 -1
    const G: UnstableState = {
      maos: {}, estabulos: {}, baralho: [], descarte: [], bercario: [], fase: 'preparo', acoes: 0, acoesFeitas: 0,
      inicioDisponiveis: [], fila: [], pendente: null, resposta: null, vinculos: [], meta, limiteMao: modo === 'controle' ? 6 : 7, // §4.4; §10.1
      turnoExtra: false, encerrar: false, baralhoAcabou: false, grupo: 0, log: [],
      modo, evento: null, eventos: modo === 'caos' ? random.Shuffle(EVENTOS.map((e) => e.id)) : [], eventosUsados: [], ultimoTurno: null, // §10.3
    };
    let baralho: string[] = [];
    for (const d of CARTAS) {
      if (d.pacote && !pacotes.includes(d.pacote)) continue; // §9: so pacotes escolhidos se misturam
      if (d.tipo === 'bebe') { G.bercario.push(`${d.id}#0`); continue; } // §2.1 (Filhotes dos pacotes tambem, §9.2)
      if (n === 2 && (d.tipo === 'basico' || REMOVIDAS_2J.includes(d.id))) continue; // §2.5
      for (let i = 0; i < d.qtd; i++) baralho.push(`${d.id}#${i}`);
      if (modo === 'controle' && d.id === INSTANT_2J) for (let i = 0; i < CONTRAVENTOS_EXTRA; i++) baralho.push(`${d.id}#${d.qtd + i}`); // §10.1
    }
    for (const p of ctx.playOrder) { G.maos[p] = []; G.estabulos[p] = []; }
    if (n === 2) for (const p of ctx.playOrder) { const i = baralho.findIndex((x) => x.startsWith(`${INSTANT_2J}#`)); G.maos[p].push(baralho.splice(i, 1)[0]); } // §2.5
    baralho = random.Shuffle(baralho);
    for (const p of ctx.playOrder) G.maos[p].push(...baralho.splice(modo === 'controle' ? -7 : -5)); // §2.2; §10.1 mao de 7
    G.baralho = baralho;
    return G;
  },

  turn: {
    activePlayers: ActivePlayers.ALL,
    onBegin: ({ G, ctx, random, events }) => { if (G.fase !== 'preparo') iniciarTurno(G, { ctx, random, events: events as unknown as Events }, ctx.currentPlayer); },
  },

  moves: {
    escolherBebe: escolherBebe as any, usarInicio: usarInicio as any, comprar: comprar as any, comprarAcao: comprarAcao as any,
    jogar: jogar as any, terminarAcao: terminarAcao as any, responder: responder as any, passarResposta: passarResposta as any,
    escolher: escolher as any, pular: pular as any,
  },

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
    return { ...G, maos, baralho: G.baralho.map(() => '?'), eventos: G.eventos.map(() => '?'), pendente };
  },
};
