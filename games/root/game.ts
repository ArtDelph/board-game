// Motor do Root (jogo base). Todos os jogadores ficam ativos; cada jogada confere de quem é a vez
// ou de quem é a decisão pendente (G.pendente[0]).
import type { Ctx, Game } from 'boardgame.io';
import { INVALID_MOVE, Stage } from 'boardgame.io/core';
import { meta } from './meta';
import { ALCANCE, ALCANCE_MINIMO, CLAREIRAS, IDS, ITENS_RUINA, SUPRIMENTO, type Faccao, type NaipeClareira, MAPAS, type MapaId } from './tabuleiro';
import { CARTA, colocarGuerreiros, comprar, conferirIndignacao, construcoesETokens, contar, descartar, ganharApoiador, moverGuerreiros, naipeDe, pidDe, podeColocar, pontuar, registrar, removerGuerreiros, reserva, serve, tirarDaMao, turnoNovo, type Coluna, type Decisao, type Estado, type J, type Lider, type Local, type Peca, type Rnd, type TipoTrama, mapaDe, fechados, vizinhas, temPecas, governa } from './estado';
import { continuarBatalha, efeitosDe, espadas, iniciarBatalha, removerEmBatalha, resolverEmboscada, usarEmboscada } from './combate';
import { ativarDominio, fabricar, pegarDominio, usarMelhoria, venceuPorDominio } from './cartasFx';
import * as marquesa from './marquesa';
import * as aguias from './aguias';
import * as alianca from './alianca';
import * as malandro from './malandro';
import * as corvos from './corvos';
import type { Item } from './cartas';
import { MARCOS, porMarco, trocarNoMercado, type Marco } from './marcos';

const ORDEM_DE_PREPARO: Faccao[] = ['marquesa', 'aguias', 'alianca', 'malandro', 'corvos'];

/** `mesa`: facções separadas por vírgula, vinda da opção de sala ('padrao' = as primeiras da lista). */
export interface Opcoes { faccoes?: Faccao[]; mesa?: string; mapa?: MapaId; marcos?: 'nenhum' | 'um' | 'dois' }
const daMesa = (mesa: string | undefined, n: number) =>
  (!mesa || mesa === 'padrao' ? ORDEM_DE_PREPARO.slice(0, n) : (mesa.split(',') as Faccao[]));

export function conferirFaccoes(faccoes: Faccao[], n: number): string | undefined {
  if (faccoes.length !== n || new Set(faccoes).size !== n || faccoes.some((f) => !(f in ALCANCE))) {
    return 'Escolha uma facção diferente para cada jogador.';
  }
  const soma = faccoes.reduce((s, f) => s + ALCANCE[f], 0);
  if (soma < ALCANCE_MINIMO[n]) return `Essas facções somam alcance ${soma}; o mínimo para ${n} é ${ALCANCE_MINIMO[n]}.`;
}

export function montar(ordem: string[], rnd: Rnd, opcoes: Opcoes = {}): Estado {
  // Pela sala, os assentos são sorteados.
  const pedida = opcoes.mesa !== undefined ? rnd.Shuffle(daMesa(opcoes.mesa, ordem.length)) : opcoes.faccoes;
  const faccoes = pedida && !conferirFaccoes(pedida, ordem.length) ? pedida : ORDEM_DE_PREPARO.slice(0, ordem.length);
  const mapa: MapaId = opcoes.mapa && opcoes.mapa in MAPAS ? opcoes.mapa : 'outono';
  const G: Estado = {
    mapa, abertos: [], mercado: [], forja: [],
    // Padrão dos mapas: a balsa do lago no canto costeiro e a torre da montanha.
    marcos: mapa === 'lago' ? { balsa: 12 } : mapa === 'montanha' ? { torre: MAPAS.montanha.passagem } : {},
    ordem, jogadores: {}, clareiras: {}, baralho: [], nBaralho: 0, descarte: [], disponiveis: [],
    suprimento: { ...SUPRIMENTO }, vez: ordem[0], primeiro: ordem[0], fase: 'preparo', turno: turnoNovo(), pendente: [],
    batalha: null, lider: null, lideresUsados: [], decreto: { recrutar: [], mover: [], batalhar: [], construir: [] },
    apoiadores: [], nApoiadores: 0, oficiais: 0, personagem: null, mochila: [], local: null, relacoes: {}, missoes: [],
    baralhoMissoes: [], missoesFeitas: [], ruinas: {}, queimada: null, vencedor: null, log: [],
  };
  ordem.forEach((p, k) => {
    G.jogadores[p] = { faccao: faccoes[k], mao: [], area: [], dominio: null, coalizao: null, pontos: 0, itens: [], espiada: null };
  });
  const info = MAPAS[mapa];
  // Fora do outono os naipes são marcadores embaralhados, 4 de cada.
  const naipes = mapa === 'outono' ? IDS.map((i) => CLAREIRAS[i].naipe)
    : rnd.Shuffle(IDS.map((i) => (['raposa', 'coelho', 'rato'] as const)[i % 3]));
  for (const i of IDS) {
    G.clareiras[i] = { guerreiros: {}, predios: [], fortaleza: false, madeira: 0, simpatia: false, ruina: info.ruinas.includes(i), naipe: naipes[i - 1], vagas: info.vagas[i - 1] };
  }
  const todas = CARTA.map((_, n) => n).filter((n) => CARTA[n]);
  // Com 2 jogadores os Domínios saem do baralho.
  G.baralho = rnd.Shuffle(todas.filter((n) => ordem.length > 2 || CARTA[n].tipo !== 'dominio'));
  const j = { G, rnd };
  for (const p of ordem) comprar(j, p, 3);
  if (faccoes.includes('malandro')) {
    const itens = rnd.Shuffle([...ITENS_RUINA]);
    info.ruinas.forEach((i, k) => (G.ruinas[i] = [itens[k]]));
  }
  G.primeiro = G.vez = ordem[rnd.Die(ordem.length) - 1];
  for (const f of ORDEM_DE_PREPARO) {
    const p = pidDe(G, f);
    if (!p) continue;
    if (f === 'marquesa') G.pendente.push({ tipo: 'prepMarquesa', quem: p });
    if (f === 'aguias') G.pendente.push({ tipo: 'prepAguias', quem: p });
    if (f === 'alianca') G.apoiadores = comprar(j, null, 3);
    if (f === 'malandro') G.pendente.push({ tipo: 'prepMalandro', quem: p });
    if (f === 'corvos') G.pendente.push({ tipo: 'prepCorvos', quem: p });
  }
  // Marcos sorteados, postos antes do preparo das facções: o último da ordem e depois o penúltimo (Lei A.5).
  const quantos = opcoes.marcos === 'dois' ? 2 : opcoes.marcos === 'um' ? 1 : 0;
  if (quantos) {
    const baralho = (Object.keys(MARCOS) as Marco[]).filter((m) => G.marcos[m] === undefined && (m !== 'copa' || ordem.length > 2));
    const sorteados = rnd.Shuffle(baralho).slice(0, quantos);
    const k = ordem.indexOf(G.primeiro);
    G.pendente.unshift(...sorteados.map((marco, n): Decisao => ({ tipo: 'prepMarco', marco, quem: ordem[(k - 1 - n + 2 * ordem.length) % ordem.length] })));
  }
  if (!G.pendente.length) iniciarTurno(j, G.vez);
  return G;
}

const faccaoDaVez = (G: Estado) => G.jogadores[G.vez].faccao;

function iniciarTurno(j: J, pid: string) {
  const { G } = j;
  G.vez = pid;
  G.turno = turnoNovo();
  G.fase = 'alvorada';
  G.jogadores[pid].espiada = null;
  if (venceuPorDominio(G, pid)) { G.vencedor = pid; return; }
  // Ordens de emergência.
  if (faccaoDaVez(G) === 'aguias' && !G.jogadores[pid].mao.length) comprar(j, pid, 1);
  registrar(G, `Vez de ${faccaoDaVez(G)}`);
}

const passarVez = (j: J) => iniciarTurno(j, j.G.ordem[(j.G.ordem.indexOf(j.G.vez) + 1) % j.G.ordem.length]);

/** Alvorada > Dia > Noite > próximo jogador. */
function avancar(j: J, pid: string, args: { clareiras?: number[]; clareira?: number } = {}) {
  const { G } = j;
  const t = G.turno;
  const f = faccaoDaVez(G);
  if (G.fase === 'alvorada') {
    if (f === 'marquesa' && !marquesa.produzirMadeira(G, args.clareiras)) return false;
    if (f === 'aguias') {
      if (!t.decretadas && G.jogadores[pid].mao.length) return false;
      if (!aguias.novoPoleiro(G, args.clareira)) return false;
    }
    if (f === 'malandro' && !t.renovou && malandro.quantosRenova(G)) return false;
    G.fase = 'dia';
  } else if (G.fase === 'dia') {
    if (f === 'aguias' && t.coluna < 4) {
      // Primeiro toque: começa a cumprir o Decreto (obrigatório).
      if (t.coluna >= 0) return false;
      t.coluna = 0;
      t.pendentes = [...G.decreto.recrutar];
      t.agiu = t.lutou = true;
      aguias.conferirDecreto(j);
      return true;
    }
    G.fase = 'noite';
  } else if (G.fase === 'noite') {
    fimDoTurno(j, pid);
    return true;
  } else return false;
  t.agiu = false;
  return true;
}

function fimDoTurno(j: J, pid: string) {
  const { G } = j;
  const f = faccaoDaVez(G);
  let extra = 0;
  if (f === 'marquesa') extra = marquesa.comprasExtras(G);
  if (f === 'aguias') {
    pontuar(G, pid, aguias.pontosDoAnoitecer(G));
    extra = aguias.comprasExtras(G);
  }
  if (f === 'alianca') extra = contar(G, 'base');
  if (f === 'malandro') {
    G.mochila = G.mochila.filter((i) => !i.coagido); // coação não usada se perde
    malandro.descansar(G);
    extra = malandro.naTrilha(G, 'moedas');
  }
  if (f === 'corvos') extra = corvos.comprasExtras(G);
  // Torre: quem governa a clareira dela ao fim do seu Anoitecer marca 1 ponto.
  const passagem = G.marcos.torre;
  if (passagem !== undefined && governa(G, passagem) === f) pontuar(G, pid, 1);
  comprar(j, pid, f === 'corvos' && G.turno.exerceu ? 0 : 1 + extra);
  G.turno.encerrando = true;
  const sobra = G.jogadores[pid].mao.length - 5;
  if (sobra > 0) G.pendente.push({ tipo: 'descartar', quem: pid, n: sobra });
  if (f === 'malandro') {
    const demais = malandro.carregados(G) - malandro.limiteDeItens(G);
    if (demais > 0) G.pendente.push({ tipo: 'itensDemais', quem: pid, n: demais });
  }
}

export interface Resposta {
  clareira?: number; // marco
  clareiras?: number[];
  carta?: number;
  cartas?: number[];
  pecas?: Peca[];
  itens?: number[];
  aliados?: number;
  usar?: string[];
  canto?: number;
  serraria?: number;
  oficina?: number;
  recrutador?: number;
  lider?: Lider;
  aceitar?: boolean;
  personagem?: string;
  floresta?: number;
}

const distintos = (a: unknown, n: number): a is number[] => Array.isArray(a) && a.length === n && new Set(a).size === n;

/** Resolve a decisão do topo da fila. Devolve false se a resposta não vale. */
function responder(j: J, r: Resposta = {}): boolean {
  const { G } = j;
  const d: Decisao = G.pendente[0];
  const pid = d.quem;
  const p = G.jogadores[pid];
  // Sai da fila antes, para o que a resposta provocar entrar atrás das outras.
  const sair = () => G.pendente.shift();
  switch (d.tipo) {
    case 'prepMarco':
      if (!porMarco(j, d.marco, r.clareira!)) return false;
      sair();
      return true;
    case 'prepMarquesa':
      if (!marquesa.preparar(G, r.canto!, r.serraria!, r.oficina!, r.recrutador!)) return false;
      sair();
      return true;
    case 'prepAguias':
      if (!aguias.preparar(G, r.lider!, r.canto)) return false;
      sair();
      return true;
    case 'prepCorvos':
      if (!corvos.preparar(G, r.clareiras!)) return false;
      sair();
      return true;
    case 'prepMalandro':
      if (!malandro.preparar(j, r.personagem!, r.floresta!)) return false;
      sair();
      return true;
    case 'novoLider':
      if (!aguias.escolherLider(G, r.lider!)) return false;
      sair();
      G.fase = 'noite';
      G.turno.agiu = false;
      return true;
    case 'emboscada': {
      const b = G.batalha!;
      if (r.carta === undefined) { sair(); return true; }
      if (!p.mao.includes(r.carta) || CARTA[r.carta].tipo !== 'emboscada' || !serve(r.carta, naipeDe(G, b.clareira))) return false;
      sair();
      usarEmboscada(j, pid, r.carta);
      const atk = pidDe(G, b.atacante)!;
      if (G.jogadores[atk].mao.length) G.pendente.push({ tipo: 'contraEmboscada', quem: atk, carta: r.carta });
      else resolverEmboscada(j);
      return true;
    }
    case 'arbitro': {
      sair();
      if (!r.aceitar) return true;
      G.batalha!.arbitro = espadas(G);
      pontuar(G, pidDe(G, 'malandro')!, 1);
      registrar(G, `${p.faccao} chamou o Árbitro`);
      return true;
    }
    case 'contraEmboscada': {
      const b = G.batalha!;
      if (r.carta === undefined) { sair(); resolverEmboscada(j); return true; }
      if (!p.mao.includes(r.carta) || CARTA[r.carta].tipo !== 'emboscada' || !serve(r.carta, naipeDe(G, b.clareira))) return false;
      sair();
      usarEmboscada(j, pid, r.carta);
      b.passo = 'rolar';
      return true;
    }
    case 'efeitoBatalha': {
      const b = G.batalha!;
      const usar = r.usar ?? [];
      const validos = efeitosDe(G, b, d.lado);
      if (new Set(usar).size !== usar.length || !usar.every((id) => validos.includes(id))) return false;
      sair();
      for (const id of usar) {
        if (id === 'golpe-rapido') {
          malandro.pagarBatalha(G);
          if (d.lado === 'ataque') b.extraAtaque++;
          else b.extraDefesa++;
          continue;
        }
        const carta = p.area.find((c) => CARTA[c].id === id)!;
        if (id === 'taticas-brutais') {
          b.extraAtaque++;
          pontuar(G, pidDe(G, b.defensor)!, 1);
          continue;
        }
        if (id === 'armadilheiros') b.extraDefesa++;
        else if (d.lado === 'ataque') b.ignoraAtaque = true;
        else b.ignoraDefesa = true;
        p.area.splice(p.area.indexOf(carta), 1);
        descartar(G, carta);
      }
      return true;
    }
    case 'baixas': {
      const tem: Peca[] = construcoesETokens(G, G.batalha!.clareira, p.faccao);
      const n = Math.min(d.n, tem.length);
      if (!Array.isArray(r.pecas) || r.pecas.length !== n) return false;
      for (const peca of r.pecas) {
        const k = tem.indexOf(peca);
        if (k < 0) return false;
        tem.splice(k, 1);
      }
      sair();
      removerEmBatalha(j, r.pecas, d.por);
      return true;
    }
    case 'danos': {
      const inteiros = G.mochila.filter((i) => !i.danificado && !i.coagido).length;
      const aliados = r.aliados ?? 0;
      const itens = r.itens ?? [];
      const n = Math.min(d.n, inteiros + d.comAliados);
      if (!Number.isInteger(aliados) || aliados < 0 || aliados > d.comAliados || aliados + itens.length !== n) return false;
      if (!distintos(itens, itens.length) || !itens.every((i) => G.mochila[i] && !G.mochila[i].danificado && !G.mochila[i].coagido)) return false;
      sair();
      itens.forEach((i) => (G.mochila[i].danificado = true));
      const b = G.batalha;
      if (aliados && b?.aliado) {
        // Passa pela remoção comum para valer o Hospital de Campanha.
        removerGuerreiros(j, b.clareira, b.aliado, aliados, { por: b.defensor });
        if (aliados > itens.length) G.relacoes[b.aliado] = 'hostil';
      }
      return true;
    }
    case 'hospital': {
      if (r.carta === undefined) { sair(); return true; }
      const keep = IDS.find((i) => G.clareiras[i].fortaleza && podeColocar(G, i, 'marquesa'));
      if (!keep || !p.mao.includes(r.carta) || !serve(r.carta, naipeDe(G, d.clareira))) return false;
      sair();
      tirarDaMao(G, pid, r.carta);
      descartar(G, r.carta);
      G.clareiras[keep].guerreiros.marquesa = (G.clareiras[keep].guerreiros.marquesa ?? 0) + d.n;
      return true;
    }
    case 'incursao': {
      // Reserva curta: o jogador da vez escolhe onde (Lei 1.1.3 e 1.5.4).
      const onde = destinosDaIncursao(G, d.clareira);
      const n = reserva(G, 'corvos');
      if (!distintos(r.clareiras, n) || !r.clareiras.every((i) => onde.includes(i))) return false;
      sair();
      for (const i of r.clareiras) colocarGuerreiros(G, i, 'corvos', 1);
      return true;
    }
    case 'indignacao':
      if (!p.mao.includes(r.carta!) || !serve(r.carta!, naipeDe(G, d.clareira))) return false;
      sair();
      tirarDaMao(G, pid, r.carta!);
      ganharApoiador(G, r.carta!);
      return true;
    case 'apoiadores':
      if (!distintos(r.cartas, d.n) || !r.cartas.every((c) => G.apoiadores.includes(c))) return false;
      sair();
      for (const c of r.cartas) {
        G.apoiadores.splice(G.apoiadores.indexOf(c), 1);
        descartar(G, c);
      }
      return true;
    case 'descartar':
      if (!distintos(r.cartas, d.n) || !r.cartas.every((c) => p.mao.includes(c))) return false;
      sair();
      for (const c of r.cartas) {
        tirarDaMao(G, pid, c);
        descartar(G, c);
      }
      return true;
    case 'itensDemais': {
      const itens = r.itens;
      if (!distintos(itens, d.n) || !itens.every((i) => G.mochila[i])) return false;
      const antes = G.mochila;
      G.mochila = antes.filter((_, i) => !itens.includes(i));
      // Tirar itens das trilhas não reduz a carga.
      if (malandro.carregados(G) > malandro.limiteDeItens(G)) { G.mochila = antes; return false; }
      sair();
      return true;
    }
  }
}

export interface Args {
  carta?: number;
  cartas?: number[];
  clareira?: number;
  clareiras?: number[];
  de?: number;
  para?: number;
  n?: number;
  alvo?: string;
  coluna?: Coluna;
  tipo?: marquesa.Edificio;
  aliado?: Faccao;
  local?: Local;
  item?: number;
  tomar?: Item;
  itens?: number[];
  premio?: 'pontos' | 'cartas';
  peca?: string;
  missao?: number;
  dominio?: number;
  atacante?: string; // Vagante: quem é obrigado a atacar
  trama?: TipoTrama;
  naipe?: NaipeClareira; // Corvos: naipe do recrutamento com pássaro
  coringa?: number; // Aventureiro: item que substitui outro na missão
}

export type Acao =
  | 'avancar' | 'fabricar' | 'ativarDominio' | 'pegarDominio' | 'melhoria' | 'comando' | 'sapateiro'
  | 'desobstruir' | 'mercado' | 'mover' | 'batalhar' | 'marchar' | 'recrutar' | 'construir' | 'sobretrabalho' | 'acaoExtra'
  | 'decretar' | 'cumprir' | 'revoltar' | 'espalhar' | 'mobilizar' | 'treinar' | 'organizar'
  | 'virar' | 'tramar' | 'trapacear' | 'expor' | 'renovar' | 'deslizar' | 'explorar' | 'ajudar' | 'missao' | 'golpe' | 'consertar' | 'especial';

const melhoriaEmJogo = (G: Estado, pid: string, id: string) =>
  G.jogadores[pid].area.some((c) => CARTA[c].id === id) && !G.turno.efeitos.includes(id);

/** Executa uma ação de quem está na vez. Devolve false (sem mudar nada) se não vale. */
function agir(j: J, pid: string, acao: Acao, a: Args): boolean {
  const { G } = j;
  const t = G.turno;
  const f = faccaoDaVez(G);
  const fase = G.fase;
  const alvo = a.alvo ? G.jogadores[a.alvo]?.faccao : undefined;
  const fez = () => ((t.agiu = true), true);
  /** Ação principal: trava a fabricação (Marquesa e Águias fabricam antes). */
  const principal = () => ((t.lutou = true), (t.marcha = 0), fez());

  if (acao === 'avancar') return avancar(j, pid, a);
  if (acao === 'mercado') return trocarNoMercado(G, pid, a.carta!, a.n!) && fez();
  if (acao === 'desobstruir') {
    // Lei M.4.3: uma vez no Dia, gasta uma carta, libera um caminho com peça sua numa ponta e marca 1.
    const par = fechados(G).find(([x, y]) => (x === a.de && y === a.para) || (x === a.para && y === a.de));
    if (fase !== 'dia' || t.desobstruiu || !par || !par.some((i) => temPecas(G, i, f)) || !G.jogadores[pid].mao.includes(a.carta!)) return false;
    tirarDaMao(G, pid, a.carta!);
    descartar(G, a.carta!);
    G.abertos.push(par);
    t.desobstruiu = true;
    pontuar(G, pid, 1);
    registrar(G, `${f} liberou o caminho ${par[0]}-${par[1]}`);
    return fez();
  }
  if (acao === 'melhoria') return usarMelhoria(j, pid, a.carta!, a.alvo ?? a.clareira);
  if (acao === 'comando') {
    if (fase !== 'dia' || t.agiu || !alvo || !melhoriaEmJogo(G, pid, 'comando')) return false;
    if (!iniciarBatalha(j, f, alvo, a.clareira!)) return false;
    t.efeitos.push('comando');
    return true;
  }
  if (acao === 'sapateiro') {
    if (fase !== 'noite' || t.agiu || !melhoriaEmJogo(G, pid, 'sapateiro')) return false;
    const ok = f === 'malandro' ? malandro.mover(j, a.para!, undefined, true) : moverGuerreiros(j, f, a.de!, a.para!, a.n!);
    if (ok) t.efeitos.push('sapateiro');
    return ok;
  }

  if (acao === 'expor') return corvos.expor(j, pid, a.clareira!, a.carta!, a.trama!) && fez();

  if (f === 'corvos') {
    if (fase === 'alvorada') {
      if (acao === 'fabricar') return !t.lutou && fabricar(j, pid, a.carta!) && fez();
      if (acao === 'virar') return corvos.virar(j, pid, a.clareira!) && fez();
      if (acao === 'recrutar') return corvos.recrutar(j, pid, a.carta!, a.naipe, a.clareiras) && fez();
    }
    // Dia: 3 ações. Anoitecer: uma ação no lugar da compra.
    const podeAgir = fase === 'dia' ? t.acoes > 0 : fase === 'noite' && !t.exerceu;
    if (podeAgir) {
      let ok = false;
      if (acao === 'mover') ok = moverGuerreiros(j, f, a.de!, a.para!, a.n!);
      else if (acao === 'batalhar') ok = !!alvo && iniciarBatalha(j, f, alvo, a.clareira!);
      else if (acao === 'tramar') ok = corvos.tramar(j, a.clareira!, a.trama!);
      else if (acao === 'trapacear') ok = corvos.trapacear(j, a.de!, a.para!);
      if (ok) {
        if (fase === 'dia') t.acoes--;
        else t.exerceu = true;
        return fez();
      }
    }
  }

  if (fase === 'dia') {
    if (acao === 'ativarDominio') return ativarDominio(G, pid, a.carta!, a.alvo) && fez();
    if (acao === 'pegarDominio') return pegarDominio(G, pid, a.dominio!, a.carta!) && fez();
    if (acao === 'fabricar') {
      if ((f === 'marquesa' || f === 'aguias') && t.lutou) return false;
      return fabricar(j, pid, a.carta!) && fez();
    }
  }

  if (f === 'marquesa' && fase === 'dia') {
    if (acao === 'acaoExtra') return marquesa.acaoExtra(j, pid, a.carta!) && fez();
    // Segundo movimento da Marcha não gasta outra ação.
    if (acao === 'mover') {
      if (!t.marcha || !moverGuerreiros(j, f, a.de!, a.para!, a.n!)) return false;
      t.marcha = 0;
      return true;
    }
    if (t.acoes < 1) return false;
    let ok = false;
    let marcha = 0;
    if (acao === 'marchar') { ok = moverGuerreiros(j, f, a.de!, a.para!, a.n!); marcha = 1; }
    else if (acao === 'batalhar') ok = !!alvo && iniciarBatalha(j, f, alvo, a.clareira!);
    else if (acao === 'recrutar') ok = marquesa.recrutar(G, a.clareiras);
    else if (acao === 'construir') ok = marquesa.construir(j, pid, a.clareira!, a.tipo!, a.clareiras);
    else if (acao === 'sobretrabalho') ok = marquesa.sobretrabalho(j, pid, a.carta!, a.clareira!);
    if (!ok) return false;
    t.acoes--;
    principal();
    t.marcha = marcha;
    return true;
  }

  if (f === 'aguias') {
    if (acao === 'decretar') return fase === 'alvorada' && aguias.decretar(j, pid, a.carta!, a.coluna!) && fez();
    if (acao === 'cumprir') {
      return fase === 'dia' && aguias.cumprir(j, a.carta!, { clareira: a.clareira!, para: a.para, n: a.n, alvo: a.alvo });
    }
    return false;
  }

  if (f === 'alianca') {
    if (fase === 'alvorada') {
      if (acao === 'revoltar') return alianca.revoltar(j, a.clareira!, a.cartas!) && fez();
      if (acao === 'espalhar') return alianca.espalhar(j, pid, a.clareira!, a.cartas!) && fez();
    }
    if (fase === 'dia') {
      if (acao === 'mobilizar') return alianca.mobilizar(j, pid, a.carta!) && fez();
      if (acao === 'treinar') return alianca.treinar(j, pid, a.carta!, a.clareira!) && fez();
    }
    if (fase === 'noite' && t.operacoes < G.oficiais) {
      let ok = false;
      if (acao === 'mover') ok = moverGuerreiros(j, f, a.de!, a.para!, a.n!);
      else if (acao === 'batalhar') ok = !!alvo && iniciarBatalha(j, f, alvo, a.clareira!);
      else if (acao === 'recrutar') ok = alianca.recrutar(G, a.clareira!);
      else if (acao === 'organizar') ok = alianca.organizar(j, pid, a.clareira!);
      if (ok) t.operacoes++;
      return ok && fez();
    }
    return false;
  }

  if (f === 'malandro') {
    if (fase === 'alvorada') {
      if (acao === 'renovar') return malandro.renovar(G, a.itens!) && fez();
      if (acao === 'deslizar') {
        if (!t.renovou && malandro.quantosRenova(G)) return false;
        return malandro.deslizar(G, a.local!) && fez();
      }
      return false;
    }
    if (fase !== 'dia') return false;
    if (acao === 'mover') {
      return malandro.mover(j, a.para!, a.aliado ? { faccao: a.aliado, n: a.n! } : undefined) && fez();
    }
    if (acao === 'batalhar') {
      const i = malandro.clareiraDoMalandro(G);
      const espada = G.mochila.find((x) => x.tipo === 'espada' && !x.virado && !x.danificado);
      if (i === null || !alvo || !espada || !iniciarBatalha(j, f, alvo, i, a.aliado ?? null)) return false;
      malandro.pagarBatalha(G);
      return fez();
    }
    if (acao === 'explorar') return malandro.explorar(j, pid) && fez();
    if (acao === 'ajudar') return malandro.ajudar(j, pid, a.alvo!, a.item!, a.carta!, a.tomar) && fez();
    if (acao === 'missao') return malandro.cumprirMissao(j, pid, a.missao!, a.premio!, a.coringa, a.itens) && fez();
    if (acao === 'golpe') return malandro.golpe(j, a.alvo!, a.peca) && fez();
    if (acao === 'consertar') return malandro.consertar(G, a.item!) && fez();
    if (acao === 'especial') {
      if (G.personagem === 'vagante') return malandro.instigar(j, a.atacante!, a.alvo!) && fez();
      return malandro.especial(j, pid, a) && (G.fase === 'noite' || fez());
    }
  }
  return false;
}

export const destinosDaIncursao = (G: Estado, i: number) => vizinhas(G, i).filter((v) => podeColocar(G, v, 'corvos'));

/** Incursões que não pedem escolha (há corvos para todas as vizinhas, ou nenhum). */
function resolverIncursoes(G: Estado) {
  while (G.pendente[0]?.tipo === 'incursao') {
    const onde = destinosDaIncursao(G, G.pendente[0].clareira);
    const n = reserva(G, 'corvos');
    if (n && onde.length > n) return;
    G.pendente.shift();
    for (const i of onde) colocarGuerreiros(G, i, 'corvos', 1);
  }
}

/** Depois de cada jogada: continua a batalha, o decreto e o fim do turno. */
function resolver(j: J) {
  const { G } = j;
  resolverIncursoes(G);
  // Fortaleza removida no mesmo efeito: não há Hospital de Campanha (Lei 1.5.4).
  if (!IDS.some((i) => G.clareiras[i].fortaleza)) G.pendente = G.pendente.filter((d) => d.tipo !== 'hospital');
  conferirIndignacao(j);
  continuarBatalha(j);
  resolverIncursoes(G);
  conferirIndignacao(j);
  continuarBatalha(j);
  resolverIncursoes(G);
  if (G.pendente.length || G.batalha || G.vencedor) return;
  if (G.fase === 'preparo') iniciarTurno(j, G.primeiro);
  else if (G.turno.encerrando) passarVez(j);
  else if (G.fase === 'dia' && faccaoDaVez(G) === 'aguias') aguias.conferirDecreto(j);
}

function contadores(G: Estado) {
  G.nBaralho = G.baralho.length;
  G.nApoiadores = G.apoiadores.length;
}

/** Entrada única das jogadas, também usada nos testes. */
export function jogada(j: J, pid: string, mov: { acao: Acao; args?: Args } | { responder: Resposta }): boolean {
  const { G } = j;
  if (G.vencedor) return false;
  if ('responder' in mov) {
    if (G.pendente[0]?.quem !== pid || !responder(j, mov.responder)) return false;
  } else {
    if (G.pendente.length || G.batalha || pid !== G.vez || G.fase === 'preparo') return false;
    if (!agir(j, pid, mov.acao, mov.args ?? {})) return false;
  }
  if (G.jogadores[pid].faccao === 'malandro') malandro.cobrarCoacao(G, pid);
  resolver(j);
  contadores(G);
  return true;
}

/** Cada um vê só o que é seu: mãos, baralhos, apoiadores e ruínas ficam escondidos. */
export function visao(G: Estado, pid: string | null): Estado {
  const esconder = (a: number[]) => a.map(() => 0);
  const jogadores = Object.fromEntries(Object.entries(G.jogadores).map(([id, p]) =>
    [id, id === pid ? p : { ...p, mao: esconder(p.mao), espiada: null }]));
  const alianca = pid !== null && G.jogadores[pid]?.faccao === 'alianca';
  // Trama fechada: só os Corvos sabem o que é.
  const corvo = pid !== null && G.jogadores[pid]?.faccao === 'corvos';
  const clareiras = Object.fromEntries(Object.entries(G.clareiras).map(([i, c]) =>
    [i, c.trama && !c.trama.aberta && !corvo ? { ...c, trama: { tipo: '?' as const, aberta: false } } : c]));
  return {
    ...G,
    clareiras,
    jogadores,
    baralho: [],
    baralhoMissoes: [],
    mercado: G.mercado.map(() => 0),
    ruinas: Object.fromEntries(Object.entries(G.ruinas).map(([i, a]) => [i, a.map(() => '?' as Item)])),
    apoiadores: alianca ? G.apoiadores : [],
  };
}

type Contexto = { G: Estado; ctx: Ctx; random: Rnd; events: { endTurn: (o: { next: string }) => void }; playerID?: string | null };

function mover(c: Contexto, mov: Parameters<typeof jogada>[2]) {
  const { G, ctx, random, events, playerID } = c;
  if (!playerID || !jogada({ G, rnd: random }, playerID, mov)) return INVALID_MOVE;
  if (G.vez !== ctx.currentPlayer) events.endTurn({ next: G.vez });
}

export const RootGame: Game<Estado> = {
  name: meta.id,
  setup: ({ ctx, random }, opcoes?: Opcoes) => montar([...ctx.playOrder], random as Rnd, opcoes),
  validateSetupData: (opcoes: Opcoes | undefined, n: number) =>
    (opcoes?.mapa !== undefined && !(opcoes.mapa in MAPAS) ? 'Mapa desconhecido.' : opcoes?.faccoes ? conferirFaccoes(opcoes.faccoes, n) : opcoes?.mesa !== undefined ? conferirFaccoes(daMesa(opcoes.mesa, n), n) : undefined),
  turn: { activePlayers: { all: Stage.NULL } },
  moves: {
    // client: false: o navegador não conhece o baralho nem rola os dados.
    agir: { move: (c: unknown, acao: Acao, args?: Args) => mover(c as Contexto, { acao, args }), client: false },
    responder: { move: (c: unknown, r: Resposta) => mover(c as Contexto, { responder: r ?? {} }), client: false },
  },
  endIf: ({ G }) => {
    if (!G.vencedor) return;
    const aliados = G.ordem.filter((p) => G.jogadores[p].coalizao === G.vencedor);
    return { winner: G.vencedor, vencedores: [G.vencedor, ...aliados] };
  },
  playerView: ({ G, playerID }) => visao(G, playerID ?? null),
};
