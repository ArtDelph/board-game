import type { Game } from 'boardgame.io';
import { ActivePlayers, INVALID_MOVE } from 'boardgame.io/core';
import { acabou, em, hora, livre, opcao, type ComRelogio } from '../festa';
import { meta } from './meta';
import { completar, DO_ATOR, EVENTOS, LOBOS, PAPEL, PERGUNTAS, sugestao, validar, type Composicao, type Id } from './papeis';

// Narrador automático. Tudo que é secreto fica em G.s, que o playerView apaga; cada um recebe só `mim`.
// Todas as ações secretas usam a mesma jogada (`agir`, sempre redigida) e todos os vivos confirmam
// todas as etapas da noite, que dependem só das cartas da sala (nunca de quem está vivo).
export type Fase = 'espera' | 'noite' | 'eleicao' | 'debate' | 'voto' | 'serva' | 'pendente' | 'fim';
export type Etapa = 'escolha' | 'preparo' | 'poderes' | 'lobos' | 'feroz' | 'bruxa';
export type Vencedor = 'vila' | 'lobos' | 'apaixonados' | 'loboBranco' | 'flautista' | 'anjo' | 'sectario' | 'ninguem' | 'empate';
type Causa = 'lobos' | 'veneno' | 'voto' | 'cacador' | 'amor' | 'doenca' | 'fogo' | 'branco';
export interface Pendente { tipo: 'cacador' | 'sucessor' | 'bode'; p: string }
export interface Ev { k: string; p?: string; ps?: string[]; papel?: Id; n?: number; t?: string; v?: boolean; votos?: Record<string, string> }
export interface Acao {
  tipo: string;
  /** Jogadores que podem ser escolhidos. */
  alvos?: string[];
  /** Quantos escolher em `alvos`. */
  n?: number;
  cartas?: Id[];
  obrigatorio?: boolean;
  vitima?: string | null;
  podeCurar?: boolean;
  podeMatar?: boolean;
  perguntas?: string[];
}
export interface Mim {
  papel: Id | null;
  lobo: boolean;
  alcateia: string[];
  /** Escolhas dos outros lobos na etapa atual. */
  escolhas: Record<string, string>;
  amante: string | null;
  /** Irmãs ou irmãos. */
  familia: string[];
  encantados: string[];
  modelo: string | null;
  visoes: { noite: number; k: 'vidente' | 'raposa' | 'menina'; ps: string[]; papel?: Id; v?: boolean }[];
  acao: Acao | null;
  pronto: boolean;
  podeVotar: boolean;
  /** Voto secreto do Juiz Gago disponível. */
  sinal: boolean;
  /** A mesa espera por mim. */
  vez: boolean;
}
interface Segredo {
  papel: Record<string, Id>;
  virou: Record<string, boolean>;
  centro: Id[];
  cartasAtor: Id[];
  emprestado: Id | null;
  amantes: string[];
  modelo: string | null;
  encantados: string[];
  visoes: Record<string, Mim['visoes']>;
  usado: Record<string, boolean>;
  ciganaUsos: number;
  anciaoFerido: boolean;
  semPoder: boolean;
  ultimoProtegido: string | null;
  doente: { p: string; noite: number } | null;
  /** Escolhas da etapa atual. */
  esc: Record<string, Escolha>;
  prontos: string[]; agem: string[];
  noite: { protegido?: string; corvo?: string; fogo?: string; cigana?: { p: string; i: number }; vitima?: string; pega?: string; infecta?: boolean; extra?: string; branco?: string; curou?: boolean; veneno?: string; sonhos?: Id[] };
  pend: Pendente[];
  depois: 'dia' | 'voto';
  segundo: boolean;
  bodeLista: string[] | null;
  condenado: string | null;
}
export interface Cfg { papeis: Composicao; xerife: boolean; eventos: boolean; revelar: boolean; tNoite: number; tDebate: number; tVoto: number }
export interface LobisomemState extends ComRelogio {
  fase: Fase;
  etapa: Etapa | null;
  cfg: Cfg;
  noite: number;
  dia: number;
  ordem: string[];
  mortos: string[];
  revelados: Record<string, Id>;
  /** Grupos do Sectário (só quando ele está na sala). */
  grupos: string[][] | null;
  xerife: string | null;
  xerifeEleito: boolean;
  semVoto: string[];
  eleitores: string[] | null;
  /** Voto dos outros é escondido até a apuração. */
  votos: Record<string, string>;
  acusadoPorCorvo: string | null;
  pergunta: { medium: string; i: number; morto: string } | null;
  eventos: string[];
  eventoHoje: string | null;
  prontosDebate: string[];
  pendente: Pendente | null;
  log: Ev[];
  vencedor: Vencedor | null;
  vencedores: string[];
  /** Cartas de todos, só no fim. */
  papeis?: Record<string, Id>;
  mim?: Mim;
  s?: Segredo;
}
export interface Escolha { alvo?: string; alvos?: string[]; carta?: number; lobo?: boolean; espiar?: boolean; infectar?: boolean; curar?: boolean; matar?: string; assumir?: boolean; pergunta?: number }
type Random = { Shuffle: <T>(a: T[]) => T[]; Die: (n: number) => number };
type C = { G: LobisomemState; playerID: string; random: Random };
export const T_PENDENTE = 30, T_SERVA = 15, T_VAZIA = 6;

/** Identifica o momento da jogada: `agir` atrasado não vale na etapa seguinte. */
export const marca = (G: LobisomemState) => `${G.noite}/${G.fase}/${G.etapa ?? ''}/${G.pendente ? `${G.pendente.tipo}${G.pendente.p}` : ''}`;

// ---------- consultas ----------
export const vivos = (G: LobisomemState) => G.ordem.filter((p) => !G.mortos.includes(p));
const vivo = (G: LobisomemState, p: string) => G.ordem.includes(p) && !G.mortos.includes(p);
const ehLobo = (s: Segredo, p: string) => LOBOS.includes(s.papel[p]) || !!s.virou[p];
/** Poder que o jogador tem agora. */
function poder(s: Segredo, p: string): Id {
  const carta = s.papel[p];
  const id = carta === 'ator' ? s.emprestado ?? 'ator' : carta;
  if (s.semPoder && PAPEL[id].time === 'vila') return 'aldeao';
  // Infectado, o solitário vira um lobo comum.
  if (s.virou[p] && PAPEL[id].time === 'solitario') return 'lobisomem';
  return id;
}
const quem = (G: LobisomemState, id: Id) => vivos(G).find((p) => poder(G.s!, p) === id);
/** Primeiro lobo vivo andando pela roda (dir 1 = esquerda, -1 = direita). */
function loboAoLado(G: LobisomemState, p: string, dir: 1 | -1) {
  const n = G.ordem.length, i = G.ordem.indexOf(p);
  for (let k = 1; k < n; k++) {
    const q = G.ordem[(i + dir * k + n * k) % n];
    if (vivo(G, q) && ehLobo(G.s!, q)) return q;
  }
}
function vizinhos(G: LobisomemState, p: string) {
  const v = G.ordem.filter((q) => q === p || vivo(G, q));
  const i = v.indexOf(p);
  return [...new Set([v[(i + v.length - 1) % v.length], p, v[(i + 1) % v.length]])];
}
const eleitores = (G: LobisomemState) => vivos(G).filter((p) => !G.semVoto.includes(p) && (!G.eleitores || G.eleitores.includes(p)));

// ---------- o que cada um pode fazer ----------
/** Ação de `p` agora. null = só a confirmação de fachada (ou nada). */
function acaoDe(G: LobisomemState, p: string): Acao | null {
  const s = G.s!;
  if (G.fase === 'pendente') {
    const q = G.pendente!;
    if (q.p !== p) return null;
    return { tipo: q.tipo, alvos: vivos(G), n: q.tipo === 'bode' ? vivos(G).length : 1 };
  }
  if (!vivo(G, p)) return null;
  if (G.fase === 'serva') return poder(s, p) === 'serva' && s.condenado !== p && !s.amantes.includes(p) ? { tipo: 'serva' } : null;
  if (G.fase !== 'noite') return null;
  const eu = poder(s, p), outros = vivos(G).filter((q) => q !== p);
  if (G.etapa === 'escolha') {
    if (s.papel[p] === 'ladrao' && G.noite === 1) return { tipo: 'ladrao', cartas: s.centro, obrigatorio: s.centro.every((c) => LOBOS.includes(c)) };
    if (s.papel[p] === 'ator' && !s.semPoder && s.cartasAtor.length) return { tipo: 'ator', cartas: s.cartasAtor };
  } else if (G.etapa === 'preparo') {
    if (eu === 'cupido' && !s.usado.cupido) return { tipo: 'cupido', alvos: vivos(G), n: 2 };
    if (eu === 'crianca' && !s.modelo) return { tipo: 'crianca', alvos: outros, n: 1 };
    if (eu === 'caoLobo' && !s.usado.caoLobo) return { tipo: 'caoLobo' };
  } else if (G.etapa === 'poderes') {
    if (eu === 'vidente') return { tipo: eu, alvos: outros, n: 1 };
    if (eu === 'protetor') return { tipo: eu, alvos: vivos(G).filter((q) => q !== s.ultimoProtegido), n: 1 };
    if (eu === 'raposa' && !s.usado.raposa) return { tipo: eu, alvos: vivos(G), n: 1 };
    if (eu === 'corvo') return { tipo: eu, alvos: vivos(G), n: 1 };
    if (eu === 'incendiario' && !s.usado.fogo) return { tipo: eu, alvos: vivos(G), n: 1 };
    const livres = outros.filter((q) => !s.encantados.includes(q));
    if (eu === 'flautista' && livres.length) return { tipo: eu, alvos: livres, n: Math.min(2, livres.length) };
    if (eu === 'cigana' && s.ciganaUsos < 5 && G.mortos.length) return { tipo: eu, alvos: outros, n: 1, perguntas: PERGUNTAS };
  } else if (G.etapa === 'lobos') {
    if (ehLobo(s, p)) return { tipo: 'lobos', alvos: vivos(G).filter((q) => !ehLobo(s, q)), n: 1 };
    if (eu === 'menina') return { tipo: 'menina' };
  } else if (G.etapa === 'feroz') {
    const presas = vivos(G).filter((q) => !ehLobo(s, q) && q !== s.noite.vitima);
    if (eu === 'paiInfecto' && !s.usado.infectar && s.noite.vitima && !s.noite.pega) return { tipo: 'paiInfecto', vitima: s.noite.vitima };
    const perdeu = G.mortos.some((q) => ehLobo(s, q) || s.papel[q] === 'crianca' || s.papel[q] === 'caoLobo');
    if (eu === 'loboMau' && !perdeu) return { tipo: 'loboMau', alvos: presas, n: 1 };
    const alcateia = outros.filter((q) => ehLobo(s, q));
    if (eu === 'loboBranco' && G.noite % 2 === 0 && alcateia.length) return { tipo: 'loboBranco', alvos: alcateia, n: 1 };
  } else if (G.etapa === 'bruxa' && eu === 'bruxa') {
    const vitima = s.noite.infecta ? null : s.noite.vitima ?? null;
    return { tipo: 'bruxa', vitima, podeCurar: !s.usado.curar && !!vitima, podeMatar: !s.usado.matar, alvos: outros, n: 1 };
  }
  return null;
}

/** Valida a escolha vinda do navegador; null = recusada. */
function conferir(a: Acao, x: unknown): Escolha | null {
  const d = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>;
  const alvo = (v: unknown): v is string => typeof v === 'string' && !!a.alvos?.includes(v);
  const lista = (min: number, max: number) => {
    const l = d.alvos;
    if (!Array.isArray(l) || l.length < min || l.length > max || new Set(l).size !== l.length || !l.every(alvo)) return null;
    return { alvos: [...l] as string[] };
  };
  const carta = () => (Number.isInteger(d.carta) && (d.carta as number) >= 0 && (d.carta as number) < (a.cartas?.length ?? 0) ? { carta: d.carta as number } : null);
  switch (a.tipo) {
    case 'ladrao': case 'ator': return carta();
    case 'cupido': return lista(2, 2);
    case 'flautista': return lista(1, a.n!);
    case 'bode': return lista(1, a.n!);
    case 'caoLobo': return typeof d.lobo === 'boolean' ? { lobo: d.lobo } : null;
    case 'menina': return d.espiar === true ? { espiar: true } : null;
    case 'paiInfecto': return d.infectar === true ? { infectar: true } : null;
    case 'serva': return d.assumir === true ? { assumir: true } : null;
    case 'bruxa': {
      const curar = d.curar === true && !!a.podeCurar;
      const matar = a.podeMatar && alvo(d.matar) ? d.matar : undefined;
      if ((d.curar && !curar) || (d.matar !== undefined && !matar)) return null;
      return curar || matar ? { curar, matar } : null;
    }
    case 'cigana':
      return alvo(d.alvo) && Number.isInteger(d.pergunta) && (d.pergunta as number) >= 0 && (d.pergunta as number) < PERGUNTAS.length ? { alvo: d.alvo, pergunta: d.pergunta as number } : null;
    default: return alvo(d.alvo) ? { alvo: d.alvo } : null;
  }
}

// ---------- mortes e vitória ----------
function acabar(G: LobisomemState, v: Vencedor, vencedores: string[]) {
  G.vencedor = v;
  G.vencedores = vencedores;
  G.fase = 'fim';
  G.etapa = null;
  G.pendente = null;
  G.fim = null;
}
function morrer(G: LobisomemState, p: string, causa: Causa) {
  const s = G.s!;
  if (G.fase === 'fim' || !vivo(G, p)) return;
  const eu = poder(s, p);
  G.mortos.push(p);
  if (G.cfg.revelar) G.revelados[p] = s.papel[p];
  G.log.push({ k: causa === 'doenca' ? 'doenca' : 'morte', p, papel: G.revelados[p] });
  // O Anjo vence se cair na primeira votação ou na primeira noite.
  if (s.papel[p] === 'anjo' && !s.virou[p] && G.noite <= 1 && G.dia <= 1 && !s.amantes.includes(p)) return acabar(G, 'anjo', [p]);
  if (s.papel[p] === 'anciao' && (causa === 'voto' || causa === 'veneno' || causa === 'cacador') && !s.semPoder) {
    s.semPoder = true;
    G.log.push({ k: 'semPoder' });
  }
  if (eu === 'cavaleiro' && causa === 'lobos') {
    const q = loboAoLado(G, p, 1);
    if (q) s.doente = { p: q, noite: G.noite + 1 };
  }
  if (eu === 'cacador' && causa !== 'veneno' && causa !== 'doenca') s.pend.push({ tipo: 'cacador', p });
  if (G.xerife === p) {
    G.xerife = null;
    // O Bobo perdoado não passa o cargo adiante.
    if (!G.semVoto.includes(p)) s.pend.push({ tipo: 'sucessor', p });
  }
  if (s.modelo === p) for (const q of vivos(G)) if (s.papel[q] === 'crianca') s.virou[q] = true;
  if (s.amantes.includes(p)) morrer(G, s.amantes.find((q) => q !== p)!, 'amor');
}

function vitoria(G: LobisomemState): [Vencedor, string[]] | null {
  const s = G.s!, v = vivos(G);
  if (!v.length) return ['ninguem', []];
  const casal = s.amantes;
  const solto = (p: string) => (s.papel[p] === 'flautista' || s.papel[p] === 'loboBranco') && !s.virou[p];
  const misto = casal.length === 2 && (ehLobo(s, casal[0]) !== ehLobo(s, casal[1]) || casal.some(solto));
  if (misto && v.length === 2 && casal.every((p) => v.includes(p))) return ['apaixonados', [...casal]];
  const sec = v.find((p) => s.papel[p] === 'sectario' && !s.virou[p]);
  if (sec && G.grupos) {
    const outro = G.grupos.find((g) => !g.includes(sec))!;
    if (outro.every((p) => !v.includes(p))) return ['sectario', [sec]];
  }
  const flauta = v.find((p) => s.papel[p] === 'flautista' && !s.virou[p]);
  if (flauta && v.every((p) => p === flauta || s.encantados.includes(p))) return ['flautista', [flauta]];
  if (v.length === 1 && s.papel[v[0]] === 'loboBranco') return ['loboBranco', [v[0]]];
  const doCasal = (p: string) => misto && casal.includes(p);
  if (!v.some((p) => ehLobo(s, p))) return ['vila', G.ordem.filter((p) => !ehLobo(s, p) && !doCasal(p) && !(['flautista', 'sectario'].includes(s.papel[p])))];
  if (v.every((p) => ehLobo(s, p))) return ['lobos', G.ordem.filter((p) => ehLobo(s, p) && s.papel[p] !== 'loboBranco' && !doCasal(p))];
  return null;
}

// ---------- fluxo ----------
function etapas(G: LobisomemState): Etapa[] {
  const tem = (...l: Id[]) => l.some((id) => G.cfg.papeis[id]);
  const l: Etapa[] = [];
  if (tem('ator') || (G.noite === 1 && tem('ladrao'))) l.push('escolha');
  // Com a Serva, alguém pode herdar uma carta da primeira noite mais tarde.
  if (tem('cupido', 'crianca', 'caoLobo') && (G.noite === 1 || tem('serva'))) l.push('preparo');
  if (tem('vidente', 'protetor', 'raposa', 'corvo', 'incendiario', 'flautista', 'cigana', 'ator')) l.push('poderes');
  l.push('lobos');
  if (tem('paiInfecto', 'loboMau', 'loboBranco')) l.push('feroz');
  if (tem('bruxa', 'ator')) l.push('bruxa');
  return l;
}
function abrir(G: LobisomemState, etapa: Etapa) {
  const s = G.s!;
  G.fase = 'noite';
  G.etapa = etapa;
  s.esc = {};
  s.prontos = [];
  esperar(G, G.cfg.tNoite);
}
/** Quem precisa confirmar para a etapa fechar. Se ninguém age, ela passa sozinha em instantes (sem entregar o motivo na hora). */
function esperar(G: LobisomemState, segundos: number) {
  G.s!.agem = vivos(G).filter((p) => acaoDe(G, p));
  G.fim = em(G.s!.agem.length ? segundos : T_VAZIA);
}
function anoitecer(G: LobisomemState) {
  const s = G.s!;
  G.noite += 1;
  // Regra da casa: partida que não anda termina empatada.
  if (G.noite > G.ordem.length * 2 + 10) return acabar(G, 'empate', []);
  s.noite = {};
  s.emprestado = null;
  G.pergunta = null;
  G.acusadoPorCorvo = null;
  G.eventoHoje = null;
  G.eleitores = null;
  G.log.push({ k: 'noite', n: G.noite });
  abrir(G, etapas(G)[0]);
}

function fecharEtapa(G: LobisomemState, random: Random) {
  const s = G.s!, e = G.etapa!;
  const dos = (id: Id) => { const p = quem(G, id); return p ? s.esc[p] : undefined; };
  if (e === 'escolha') {
    const l = G.noite === 1 ? vivos(G).find((p) => s.papel[p] === 'ladrao') : undefined;
    const ator = vivos(G).find((p) => s.papel[p] === 'ator');
    const a = ator ? s.esc[ator] : undefined;
    if (a?.carta !== undefined) s.emprestado = s.cartasAtor.splice(a.carta, 1)[0];
    if (l) {
      let i = s.esc[l]?.carta;
      if (i === undefined && s.centro.every((c) => LOBOS.includes(c))) i = random.Die(2) - 1;
      if (i !== undefined) [s.papel[l], s.centro[i]] = [s.centro[i], s.papel[l]];
    }
  } else if (e === 'preparo') {
    const cup = quem(G, 'cupido');
    if (cup && !s.usado.cupido && s.esc[cup]?.alvos) {
      s.usado.cupido = true;
      s.amantes = s.esc[cup].alvos!;
    }
    const cri = quem(G, 'crianca');
    if (cri && !s.modelo) s.modelo = s.esc[cri]?.alvo ?? random.Shuffle(vivos(G).filter((p) => p !== cri))[0];
    const cao = quem(G, 'caoLobo');
    if (cao && !s.usado.caoLobo) {
      s.usado.caoLobo = true;
      if (s.esc[cao]?.lobo) s.virou[cao] = true;
    }
  } else if (e === 'poderes') {
    const prot = dos('protetor')?.alvo;
    s.noite.protegido = prot;
    s.ultimoProtegido = prot ?? null;
    s.noite.corvo = dos('corvo')?.alvo;
    const fogo = dos('incendiario')?.alvo;
    if (fogo) { s.noite.fogo = fogo; s.usado.fogo = true; }
    for (const p of dos('flautista')?.alvos ?? []) s.encantados.push(p);
    const cig = dos('cigana');
    if (cig) { s.noite.cigana = { p: cig.alvo!, i: cig.pergunta! }; s.ciganaUsos += 1; }
  } else if (e === 'lobos') {
    const n: Record<string, number> = {};
    for (const [p, x] of Object.entries(s.esc)) if (ehLobo(s, p) && x.alvo) n[x.alvo] = (n[x.alvo] ?? 0) + 1;
    const max = Math.max(0, ...Object.values(n));
    const topo = Object.keys(n).filter((p) => n[p] === max);
    // Sem acordo, ninguém é devorado. A Menina apanhada vira a vítima.
    s.noite.vitima = s.noite.pega ?? (topo.length === 1 ? topo[0] : undefined);
  } else if (e === 'feroz') {
    if (dos('paiInfecto')?.infectar) { s.noite.infecta = true; s.usado.infectar = true; }
    s.noite.extra = dos('loboMau')?.alvo;
    s.noite.branco = dos('loboBranco')?.alvo;
  } else if (e === 'bruxa') {
    const b = dos('bruxa');
    if (b?.curar) { s.noite.curou = true; s.usado.curar = true; }
    if (b?.matar) { s.noite.veneno = b.matar; s.usado.matar = true; }
  }
  const l = etapas(G);
  // `etapas` não muda no meio da noite: só depende da sala e do número da noite.
  const prox = l[l.indexOf(e) + 1];
  if (prox) abrir(G, prox); else amanhecer(G, random);
}

/** Um ataque de lobo em `p` mata? Consome a vida extra do Ancião. */
function mordida(G: LobisomemState, p: string) {
  const s = G.s!;
  if (s.noite.protegido === p && poder(s, p) !== 'menina') return false;
  if (poder(s, p) === 'anciao' && !s.anciaoFerido) { s.anciaoFerido = true; return false; }
  return true;
}

function amanhecer(G: LobisomemState, random: Random) {
  const s = G.s!, x = s.noite;
  G.etapa = null;
  G.log.push({ k: 'amanhecer', n: G.noite });
  if (G.cfg.eventos && G.noite > 1 && G.eventos.length < Object.keys(EVENTOS).length) {
    const ev = random.Shuffle(Object.keys(EVENTOS).filter((k) => !G.eventos.includes(k)))[0];
    G.eventos.push(ev);
    G.eventoHoje = ev;
    G.log.push({ k: 'evento', t: ev });
  }
  for (const papel of x.sonhos ?? []) G.log.push({ k: 'sonambulo', papel });
  const mortes = new Map<string, Causa>();
  let vitima = x.vitima;
  if (vitima && x.fogo === vitima) {
    const q = loboAoLado(G, vitima, -1);
    if (q) mortes.set(q, 'fogo');
    vitima = undefined;
  }
  if (x.fogo) G.log.push({ k: 'incendio', p: x.fogo });
  if (G.eventoHoje !== 'milagre') {
    if (vitima) {
      if (x.infecta) {
        // O Ancião inteiro resiste à infecção (perde só a vida extra).
        if (poder(s, vitima) === 'anciao' && !s.anciaoFerido) s.anciaoFerido = true;
        else s.virou[vitima] = true;
      } else if (!x.curou && mordida(G, vitima)) mortes.set(vitima, 'lobos');
    }
    if (x.extra && mordida(G, x.extra)) mortes.set(x.extra, 'lobos');
    if (x.branco) mortes.set(x.branco, 'branco');
    if (x.veneno) mortes.set(x.veneno, 'veneno');
    if (s.doente && s.doente.noite <= G.noite) mortes.set(s.doente.p, 'doenca');
  }
  if (s.doente && s.doente.noite <= G.noite) s.doente = null;
  // Anuncia na ordem da mesa, para a ordem não denunciar a causa.
  for (const p of G.ordem) if (mortes.has(p)) morrer(G, p, mortes.get(p)!);
  if (G.fase === 'fim') return;
  if (!mortes.size) G.log.push({ k: 'ninguemMorreu' });
  const urso = quem(G, 'urso');
  if (urso && (s.virou[urso] || vizinhos(G, urso).some((q) => q !== urso && ehLobo(s, q)))) G.log.push({ k: 'urso' });
  if (x.corvo && vivo(G, x.corvo)) {
    G.acusadoPorCorvo = x.corvo;
    G.log.push({ k: 'corvo', p: x.corvo });
  }
  if (x.cigana && vivo(G, x.cigana.p) && G.mortos.length) {
    G.pergunta = { medium: x.cigana.p, i: x.cigana.i, morto: G.mortos[0] };
    G.log.push({ k: 'pergunta', p: x.cigana.p, t: PERGUNTAS[x.cigana.i] });
  }
  s.depois = 'dia';
  continuar(G);
}

/** Depois de mortes: resolve quem ainda tem algo a fazer, confere a vitória e segue. */
function continuar(G: LobisomemState) {
  const s = G.s!;
  if (G.fase === 'fim') return;
  if (s.pend.length && vivos(G).length) {
    G.fase = 'pendente';
    G.etapa = null;
    G.pendente = s.pend[0];
    G.fim = em(T_PENDENTE);
    return;
  }
  s.pend = [];
  G.pendente = null;
  const v = vitoria(G);
  if (v) return acabar(G, ...v);
  if (s.depois === 'dia') amanheceuDia(G);
  else if (s.segundo) { s.segundo = false; G.log.push({ k: 'segundoVoto' }); abrirVoto(G); }
  else anoitecer(G);
}
function amanheceuDia(G: LobisomemState) {
  const s = G.s!;
  G.dia += 1;
  G.eleitores = s.bodeLista;
  s.bodeLista = null;
  s.segundo = false;
  s.usado.segundoHoje = false;
  if (G.cfg.xerife && !G.xerifeEleito) {
    G.fase = 'eleicao';
    G.votos = {};
    G.fim = em(G.cfg.tVoto);
  } else debater(G);
}
function debater(G: LobisomemState) {
  G.fase = 'debate';
  G.prontosDebate = [];
  G.fim = em(G.cfg.tDebate);
}
function abrirVoto(G: LobisomemState) {
  G.votos = {};
  if (!eleitores(G).length) return anoitecer(G);
  G.fase = 'voto';
  G.fim = em(G.cfg.tVoto);
}
const maisVotados = (n: Record<string, number>) => {
  const max = Math.max(0, ...Object.values(n));
  return Object.keys(n).filter((p) => n[p] === max);
};
function eleger(G: LobisomemState, random: Random) {
  const n: Record<string, number> = {};
  for (const v of Object.values(G.votos)) n[v] = (n[v] ?? 0) + 1;
  const topo = maisVotados(n);
  G.xerife = random.Shuffle(topo.length ? topo : vivos(G))[0];
  G.xerifeEleito = true;
  G.log.push({ k: 'xerife', p: G.xerife, votos: { ...G.votos } });
  G.votos = {};
  debater(G);
}
function apurar(G: LobisomemState, random: Random) {
  const s = G.s!;
  const n: Record<string, number> = {};
  for (const [p, v] of Object.entries(G.votos)) n[v] = (n[v] ?? 0) + (p === G.xerife ? 2 : 1);
  const corvo = G.acusadoPorCorvo;
  if (corvo && vivo(G, corvo)) n[corvo] = (n[corvo] ?? 0) + 2;
  G.acusadoPorCorvo = null;
  G.log.push({ k: 'votos', votos: { ...G.votos } });
  const topo = maisVotados(n);
  let alvo: string | undefined = topo.length === 1 ? topo[0] : undefined;
  if (topo.length > 1) {
    const bode = quem(G, 'bode');
    if (bode) {
      G.log.push({ k: 'bode', p: bode });
      s.depois = 'voto';
      s.pend.push({ tipo: 'bode', p: bode });
      morrer(G, bode, 'voto');
      return continuar(G);
    }
    const x = G.xerife ? G.votos[G.xerife] : undefined;
    if (x && topo.includes(x)) alvo = x;
  }
  s.depois = 'voto';
  if (!alvo) { G.log.push({ k: 'empate' }); return continuar(G); }
  if (G.eventoHoje === 'caraCoroa' && random.Die(2) === 1) { G.log.push({ k: 'moeda', p: alvo }); return continuar(G); }
  s.condenado = alvo;
  G.log.push({ k: 'condenado', p: alvo });
  if (G.cfg.papeis.serva) {
    // A janela abre sempre que a Serva está na sala, viva ou não.
    G.fase = 'serva';
    s.esc = {};
    s.prontos = [];
    esperar(G, T_SERVA);
  } else executar(G);
}
function executar(G: LobisomemState) {
  const s = G.s!, p = s.condenado!;
  s.condenado = null;
  const serva = vivos(G).find((q) => s.esc[q]?.assumir && poder(s, q) === 'serva');
  s.esc = {};
  if (G.eventoHoje === 'entusiasmo' && ehLobo(s, p) && !s.usado.segundoHoje) { s.segundo = true; s.usado.segundoHoje = true; }
  if (serva && s.papel[p] !== 'anjo') {
    // A carta vai para a Serva sem ser mostrada, com os poderes renovados.
    const carta = s.papel[p];
    s.papel[serva] = carta;
    s.encantados = s.encantados.filter((q) => q !== serva);
    if (G.xerife === serva) G.xerife = null;
    for (const k of ({ bruxa: ['curar', 'matar'], raposa: ['raposa'], paiInfecto: ['infectar'], incendiario: ['fogo'], juiz: ['juiz'], caoLobo: ['caoLobo'] } as Record<string, string[]>)[carta] ?? []) s.usado[k] = false;
    if (carta === 'crianca') s.modelo = null;
    G.revelados[serva] = 'serva';
    G.log.push({ k: 'serva', p: serva, ps: [p] });
    s.papel[p] = 'aldeao';
    const revelar = G.cfg.revelar;
    G.cfg.revelar = false;
    morrer(G, p, 'voto');
    G.cfg.revelar = revelar;
    // A carta antiga volta só para o placar do fim.
    s.papel[p] = carta;
    delete G.revelados[serva];
  } else if (poder(s, p) === 'bobo' && !G.semVoto.includes(p)) {
    G.semVoto.push(p);
    G.revelados[p] = 'bobo';
    G.log.push({ k: 'bobo', p });
  } else morrer(G, p, 'voto');
  continuar(G);
}

/** Resolve o pedido em aberto (x = null: o tempo acabou). */
function resolverPendente(G: LobisomemState, x: Escolha | null, random: Random) {
  const s = G.s!, q = s.pend.shift()!;
  G.pendente = null;
  if (q.tipo === 'cacador' && x?.alvo) {
    G.log.push({ k: 'tiro', p: q.p, ps: [x.alvo] });
    morrer(G, x.alvo, 'cacador');
  } else if (q.tipo === 'sucessor') {
    G.xerife = x?.alvo ?? random.Shuffle(vivos(G))[0] ?? null;
    if (G.xerife) G.log.push({ k: 'xerife', p: G.xerife });
  } else if (q.tipo === 'bode' && x?.alvos) {
    s.bodeLista = x.alvos;
    G.log.push({ k: 'eleitores', ps: x.alvos });
  }
  continuar(G);
}

// ---------- sala ----------
function configurar(n: number, d: unknown): Cfg {
  const o = (d && typeof d === 'object' ? d : {}) as Record<string, unknown>;
  const c = (o.papeis && typeof o.papeis === 'object' && !Array.isArray(o.papeis) ? o.papeis : null) as Composicao | null;
  // Sala com composição inválida cai na sugerida.
  const papeis = c && !validar(n, c) ? completar(n, c) : sugestao(n);
  return {
    papeis,
    xerife: o.xerife !== false && o.xerife !== 'nao',
    eventos: o.eventos === true || o.eventos === 'sim',
    revelar: o.revelar !== false && o.revelar !== 'nao',
    tNoite: opcao(o, 'tNoite', 35, 10, 120), tDebate: opcao(o, 'tDebate', 180, 30, 600), tVoto: opcao(o, 'tVoto', 60, 15, 180),
  };
}
function distribuir(G: LobisomemState, random: Random) {
  const cartas = Object.entries(G.cfg.papeis).flatMap(([id, q]) => Array<Id>(q!).fill(id as Id));
  if (G.cfg.papeis.ladrao) cartas.push('aldeao', 'aldeao');
  const m = random.Shuffle(cartas);
  const n = G.ordem.length;
  // Nunca deixa todos os lobos na sobra do Ladrão.
  if (!m.slice(0, n).some((c) => LOBOS.includes(c))) {
    const i = m.findIndex((c) => LOBOS.includes(c));
    [m[0], m[i]] = [m[i], m[0]];
  }
  const cartasAtor = G.cfg.papeis.ator ? random.Shuffle(DO_ATOR.filter((id) => !G.cfg.papeis[id])).slice(0, 3) : [];
  G.s = {
    papel: Object.fromEntries(G.ordem.map((p, i) => [p, m[i]])), virou: {}, centro: m.slice(n), cartasAtor, emprestado: null,
    amantes: [], modelo: null, encantados: [], visoes: {}, usado: {}, ciganaUsos: 0, anciaoFerido: false, semPoder: false,
    ultimoProtegido: null, doente: null, esc: {}, prontos: [], agem: [], noite: {}, pend: [], depois: 'dia', segundo: false, bodeLista: null, condenado: null,
  };
  for (const p of G.ordem) if (G.s.papel[p] === 'aldeaoHonesto') G.revelados[p] = 'aldeaoHonesto';
  if (G.cfg.papeis.sectario) {
    const r = random.Shuffle([...G.ordem]);
    const meio = Math.ceil(r.length / 2);
    G.grupos = [r.slice(0, meio), r.slice(meio)];
  }
}

function visao(G: LobisomemState, playerID: string | null): LobisomemState {
  // Roda de novo no navegador sobre o estado já filtrado.
  if (!G.s && G.fase !== 'espera') return G;
  const { s, ...pub } = G;
  const v: LobisomemState = { ...pub, agora: hora(G) };
  if (G.fase !== 'voto' && G.fase !== 'eleicao') v.votos = {};
  else v.votos = Object.fromEntries(Object.entries(G.votos).map(([p, a]) => [p, p === playerID ? a : '']));
  if (!s) return v;
  if (G.fase === 'fim') v.papeis = { ...s.papel };
  if (playerID == null || !G.ordem.includes(playerID)) return v;
  const p = playerID, lobo = ehLobo(s, p);
  const acao = acaoDe(G, p);
  const pronto = s.prontos.includes(p);
  const jaUsou = pronto && ['vidente', 'raposa', 'menina'].includes(acao?.tipo ?? '');
  const podeVotar = G.fase === 'eleicao' ? vivo(G, p) : G.fase === 'voto' && eleitores(G).includes(p);
  const alcateia = lobo ? G.ordem.filter((q) => q !== p && ehLobo(s, q)) : [];
  v.mim = {
    papel: s.papel[p], lobo, alcateia,
    escolhas: lobo && G.etapa === 'lobos' ? Object.fromEntries(alcateia.filter((q) => s.esc[q]?.alvo).map((q) => [q, s.esc[q].alvo!])) : {},
    amante: s.amantes.includes(p) ? s.amantes.find((q) => q !== p)! : null,
    familia: s.papel[p] === 'irmas' || s.papel[p] === 'irmaos' ? G.ordem.filter((q) => q !== p && s.papel[q] === s.papel[p]) : [],
    encantados: s.papel[p] === 'flautista' || s.encantados.includes(p) ? s.encantados.filter((q) => q !== p) : [],
    modelo: s.papel[p] === 'crianca' ? s.modelo : null,
    visoes: s.visoes[p] ?? [],
    acao: jaUsou ? null : acao,
    pronto: G.fase === 'debate' ? G.prontosDebate.includes(p) : pronto,
    podeVotar,
    sinal: G.fase === 'voto' && podeVotar && poder(s, p) === 'juiz' && !s.usado.juiz,
    vez: G.fase === 'pendente' ? G.pendente!.p === p
      : G.fase === 'noite' || G.fase === 'serva' ? vivo(G, p) && !pronto
      : podeVotar && !(p in G.votos),
  };
  return v;
}

export const LobisomemGame: Game<LobisomemState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  disableUndo: true,
  setup: ({ ctx }, d?: unknown) => ({
    fase: 'espera', etapa: null, cfg: configurar(ctx.numPlayers, d), noite: 0, dia: 0, ordem: [...ctx.playOrder], mortos: [], revelados: {}, grupos: null,
    xerife: null, xerifeEleito: false, semVoto: [], eleitores: null, votos: {}, acusadoPorCorvo: null, pergunta: null, eventos: [], eventoHoje: null,
    prontosDebate: [], pendente: null, log: [], vencedor: null, vencedores: [], fim: null,
  }),
  turn: { activePlayers: ActivePlayers.ALL },
  playerView: ({ G, playerID }) => visao(G, playerID ?? null),
  moves: {
    comecar: livre(({ G, random }: C) => {
      if (G.fase !== 'espera') return INVALID_MOVE;
      distribuir(G, random);
      // Com o Anjo na sala, a partida abre com debate e voto.
      if (G.cfg.papeis.anjo) { G.s!.depois = 'dia'; continuar(G); } else anoitecer(G);
    }),
    /**
     * Toda ação secreta, inclusive a fachada (x = null). `m` = `marca(G)` da tela em que a pessoa tocou.
     * À noite a fachada pode repetir: assim quem troca de alvo não se distingue no histórico.
     */
    agir: livre(({ G, playerID, random }: C, x: unknown, m: unknown) => {
      const s = G.s;
      if (!s || !G.ordem.includes(playerID) || m !== marca(G)) return INVALID_MOVE;
      const vazio = x === undefined || x === null;
      if (G.fase === 'debate') {
        if (!vazio || !vivo(G, playerID) || G.prontosDebate.includes(playerID)) return INVALID_MOVE;
        G.prontosDebate.push(playerID);
        if (vivos(G).every((p) => G.prontosDebate.includes(p))) abrirVoto(G);
        return;
      }
      if (G.fase === 'pendente') {
        const a = acaoDe(G, playerID);
        const e = a && !vazio ? conferir(a, x) : null;
        if (!a || (!vazio && !e)) return INVALID_MOVE;
        return resolverPendente(G, e, random);
      }
      if ((G.fase !== 'noite' && G.fase !== 'serva') || !vivo(G, playerID)) return INVALID_MOVE;
      const a = acaoDe(G, playerID);
      const travado = s.prontos.includes(playerID) && ['vidente', 'raposa', 'menina'].includes(a?.tipo ?? '');
      if (!vazio) {
        const e = a && !travado ? conferir(a, x) : null;
        if (!e) return INVALID_MOVE;
        s.esc[playerID] = e;
        const visoes = (s.visoes[playerID] ??= []);
        if (a!.tipo === 'vidente') {
          const papel = s.papel[e.alvo!];
          visoes.push({ noite: G.noite, k: 'vidente', ps: [e.alvo!], papel });
          // Só sai de manhã: anunciar na hora mostraria quem é a Vidente.
          if (G.eventos.includes('sonambulismo')) (s.noite.sonhos ??= []).push(papel);
        } else if (a!.tipo === 'raposa') {
          const ps = vizinhos(G, e.alvo!);
          const v = ps.some((q) => ehLobo(s, q));
          if (!v) s.usado.raposa = true;
          visoes.push({ noite: G.noite, k: 'raposa', ps, v });
        } else if (a!.tipo === 'menina') {
          if (random.Die(5) === 1) s.noite.pega = playerID;
          else {
            // Vê um vulto: dois nomes, um deles de lobo.
            const lobo = random.Shuffle(vivos(G).filter((q) => ehLobo(s, q)))[0];
            const outro = random.Shuffle(vivos(G).filter((q) => q !== playerID && !ehLobo(s, q)))[0];
            visoes.push({ noite: G.noite, k: 'menina', ps: random.Shuffle([lobo, outro].filter(Boolean)) });
          }
        }
      }
      if (!s.prontos.includes(playerID)) s.prontos.push(playerID);
      // Lobos em desacordo ainda podem se acertar até o tempo acabar.
      const desacordo = G.etapa === 'lobos' && !s.noite.pega && new Set(Object.entries(s.esc).filter(([p, e]) => ehLobo(s, p) && e.alvo).map(([, e]) => e.alvo)).size > 1;
      const faltam = s.agem.length ? s.agem : vivos(G);
      if (!desacordo && faltam.every((p) => s.prontos.includes(p))) {
        if (G.fase === 'serva') executar(G); else fecharEtapa(G, random);
      }
    }, true),
    /** Eleição do xerife e voto da vila. `sinal`: Juiz Gago pede segunda votação. */
    votar: livre(({ G, playerID, random }: C, alvo: unknown, sinal?: unknown) => {
      const eleicao = G.fase === 'eleicao';
      if (!eleicao && G.fase !== 'voto') return INVALID_MOVE;
      const s = G.s!, quemVota = eleicao ? vivos(G) : eleitores(G);
      if (!quemVota.includes(playerID) || typeof alvo !== 'string' || !vivo(G, alvo)) return INVALID_MOVE;
      // Apaixonado não vota no par.
      if (!eleicao && (alvo === playerID || (s.amantes.includes(playerID) && s.amantes.includes(alvo)))) return INVALID_MOVE;
      G.votos[playerID] = alvo;
      if (!eleicao && sinal === true && !s.usado.juiz && !s.usado.segundoHoje && poder(s, playerID) === 'juiz') {
        s.usado.juiz = true;
        s.usado.segundoHoje = true;
        s.segundo = true;
      }
      if (quemVota.every((p) => G.votos[p])) { if (eleicao) eleger(G, random); else apurar(G, random); }
    }, true),
    /** O primeiro morto responde à pergunta da Cigana. */
    responder: livre(({ G, playerID }: C, v: unknown) => {
      if (!G.pergunta || G.pergunta.morto !== playerID || typeof v !== 'boolean') return INVALID_MOVE;
      G.log.push({ k: 'resposta', p: playerID, v });
      G.pergunta = null;
    }),
    /** Qualquer navegador avisa que o tempo acabou; quem confere é o relógio do servidor. */
    tempo: livre(({ G, random }: C) => {
      if (!acabou(G)) return INVALID_MOVE;
      if (G.fase === 'noite') fecharEtapa(G, random);
      else if (G.fase === 'eleicao') eleger(G, random);
      else if (G.fase === 'debate') abrirVoto(G);
      else if (G.fase === 'voto') apurar(G, random);
      else if (G.fase === 'serva') executar(G);
      else if (G.fase === 'pendente') resolverPendente(G, null, random);
      else return INVALID_MOVE;
    }),
  },
  endIf: ({ G }) => (G.fase === 'fim' ? { vencedor: G.vencedor, vencedores: G.vencedores } : undefined),
};
