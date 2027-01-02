import type { Ctx, Game } from 'boardgame.io';
import { ActivePlayers, INVALID_MOVE } from 'boardgame.io/core';
import { acabou, chave, em, hora, lideres, limpo, livre, opcao, quase, type ComRelogio } from '../festa';
import { meta } from './meta';
import { CATEGORIAS_DESENHO, DESENHOS, FAZ, QUEM } from './desenhos';
import { MAX_BALDES, MAX_PEDACOS, pedacoOk } from '../rabisco/traco';
import { perguntasDe } from './perguntas';
import { categoriasDe, ehAssunto, paresDe, type Assunto } from './temas';

// Todos recebem a mesma palavra, menos o impostor. Modo 'dica': ele sabe que é o impostor e vê a categoria.
// Modo 'palavra': ele recebe uma palavra parecida, e ninguém (nem ele) sabe quem é o impostor.
// Modo 'pergunta': todos respondem a mesma pergunta, menos o impostor, que responde uma parecida sem saber.
// Modo 'desenho': todos desenham a palavra ao mesmo tempo; o impostor só vê as primeiras letras,
// mas acompanha ao vivo os desenhos dos outros. Com `extremo`, a palavra é uma cena (personagem + ação)
// e o impostor recebe só metade dela.
// Modo 'traco': uma folha só, um traço por vez, cada um com sua cor; o impostor só vê a categoria.
export type Modo = 'dica' | 'palavra' | 'pergunta' | 'desenho' | 'traco';
export type Fase = 'espera' | 'dicas' | 'respostas' | 'desenho' | 'traco' | 'voto' | 'chute' | 'resultado' | 'fim';
export type Desfecho = 'pego' | 'escapou' | 'adivinhou';
export interface ImpostorState extends ComRelogio {
  fase: Fase;
  modo: Modo;
  assunto: Assunto;
  /** Modo 'pergunta': a pergunta de cada um (até o resultado, só a própria). */
  perguntas: Record<string, string>;
  /** Modo 'pergunta': a pergunta da mesa, aberta a todos na hora do voto. */
  perguntaMesa: string | null;
  /** Modo 'desenho': traços de cada um (até a votação, só os próprios; o impostor vê todos ao vivo). */
  desenhos: Record<string, Record<string, string>>;
  seq: number;
  prontos: string[];
  extremo: boolean;
  /** Modo extremo: a metade da cena que o impostor não recebe (até o resultado, só no servidor). */
  oculta: string | null;
  /** Modo 'traco': quantos pedaços tem o traço da vez (0 = ainda não riscou). */
  pecas: number;
  /** Modo 'desenho': primeiras letras da palavra (ou a metade da cena, no extremo), só para o impostor. */
  inicio: string | null;
  rodada: number;
  rodadas: number;
  voltas: number;
  /** Quantos impostores há por rodada. */
  qtd: number;
  categoria: string;
  /** Até o resultado, a palavra de quem olha: null para quem assiste e para o impostor do modo 'dica'; no modo 'palavra' ele vê a parecida. */
  palavra: string | null;
  /** Palavra do impostor no modo 'palavra' (null até o resultado). */
  parecida: string | null;
  /** Até o resultado, cada um só vê a si mesmo aqui; no modo 'palavra', nem isso. */
  impostores: string[];
  ordem: string[];
  pos: number;
  dicas: { p: string; t: string }[];
  /** Voto dos outros aparece como '' até o resultado. */
  votos: Record<string, string>;
  acusado: string | null;
  chute: string | null;
  desfecho: Desfecho | null;
  pontos: Record<string, number>;
  ganho: Record<string, number>;
  usadas: string[];
}
type Random = { Shuffle: <T>(a: T[]) => T[] };
type C = { G: ImpostorState; ctx: Ctx; playerID: string; random: Random };
export const T_DICA = 45, T_VOTO = 60, T_CHUTE = 40, T_RESULTADO = 30, T_RESPOSTA = 60, T_DEBATE = 150, T_DESENHO = 90, T_TRACO = 30, MAX_PECAS = 120;

/** Cor e espessura do traço de cada assento: 9 cores (sem o branco); do 10º em diante repete, mais grosso. */
const CORES_TRACO = [0, 2, 4, 5, 6, 3, 7, 8, 9];
export const canetaDe = (p: string) => ({ cor: CORES_TRACO[Number(p) % 9], esp: Number(p) < 9 ? 1 : 2 });

/** No extremo basta dizer a palavra principal da metade escondida (a última: "pizza", "ninja"). */
function acertou(G: ImpostorState, x: string) {
  if (chave(x) === chave(G.palavra!) || quase(x, G.palavra!)) return true;
  if (!G.oculta) return false;
  const alvo = G.oculta.split(' ').pop()!;
  // Só a última palavra do chute, para não valer uma lista de palpites.
  const w = x.split(' ').pop()!;
  return chave(w) === chave(alvo) || quase(w, alvo);
}

function sortearPalavra(G: ImpostorState, random: Random) {
  const todas = categoriasDe(G.assunto).flatMap(([c, l]) => l.map((w) => [c, w] as const));
  const novas = todas.filter(([, w]) => !G.usadas.includes(w));
  const livres = novas.length ? novas : todas;
  // Sorteia primeiro a categoria, para as maiores não saírem mais.
  G.categoria = random.Shuffle([...new Set(livres.map(([c]) => c))])[0];
  G.palavra = random.Shuffle(livres.filter(([c]) => c === G.categoria))[0][1];
}
function novaRodada(G: ImpostorState, ctx: Ctx, random: Random) {
  G.rodada += 1;
  G.parecida = null;
  if (G.modo === 'palavra' || G.modo === 'pergunta') {
    const todos = G.modo === 'palavra' ? paresDe(G.assunto) : perguntasDe(G.assunto);
    const novos = todos.filter((l) => !l.some((w) => G.usadas.includes(w)));
    const par = random.Shuffle(random.Shuffle(novos.length ? novos : todos)[0].slice());
    G.categoria = '';
    [G.palavra, G.parecida] = par;
  } else if (G.extremo) {
    G.categoria = '';
    const cenas = (quem: string) => FAZ.map((f) => `${quem} ${f}`).filter((w) => !G.usadas.includes(w));
    const quem = random.Shuffle(QUEM.slice())[0];
    G.palavra = random.Shuffle(cenas(quem).length ? cenas(quem) : [`${quem} ${FAZ[0]}`])[0];
  } else if (G.modo === 'desenho' && G.assunto === 'todos') {
    // Sem tema, usa a lista própria de coisas para desenhar.
    const livres = DESENHOS.filter((w) => !G.usadas.includes(w));
    G.categoria = '';
    G.palavra = random.Shuffle(livres.length ? livres : DESENHOS.slice())[0];
  } else if (G.modo === 'traco' && G.assunto === 'todos') {
    // A categoria é a dica do impostor.
    const todas = Object.entries(CATEGORIAS_DESENHO).flatMap(([c, l]) => l.map((w) => [c, w] as const));
    const livres = todas.filter(([, w]) => !G.usadas.includes(w));
    [G.categoria, G.palavra] = random.Shuffle(livres.length ? livres : todas)[0];
  } else sortearPalavra(G, random);
  G.desenhos = {};
  G.seq = 0;
  G.prontos = [];
  G.oculta = null;
  G.pecas = 0;
  G.inicio = null;
  if (G.extremo) {
    const faz = FAZ.find((f) => G.palavra!.endsWith(f))!;
    const quem = G.palavra!.slice(0, -faz.length - 1);
    const escondeQuem = random.Shuffle([true, false])[0];
    G.oculta = escondeQuem ? quem : faz;
    G.inicio = escondeQuem ? `??? ${faz}` : `${quem} ???`;
  } else if (G.modo === 'desenho') G.inicio = [...G.palavra!].slice(0, [...G.palavra!].length > 3 ? 2 : 1).join('').toUpperCase();
  G.usadas.push(G.palavra!);
  G.impostores = random.Shuffle([...ctx.playOrder]).slice(0, G.qtd);
  G.ordem = random.Shuffle([...ctx.playOrder]);
  G.pos = 0;
  G.dicas = [];
  G.votos = {};
  G.acusado = G.chute = G.desfecho = null;
  G.ganho = {};
  G.perguntaMesa = null;
  G.perguntas = G.modo === 'pergunta' ? Object.fromEntries(G.ordem.map((p) => [p, G.impostores.includes(p) ? G.parecida! : G.palavra!])) : {};
  G.fase = G.modo === 'pergunta' ? 'respostas' : G.modo === 'desenho' ? 'desenho' : G.modo === 'traco' ? 'traco' : 'dicas';
  G.fim = em(G.modo === 'pergunta' ? T_RESPOSTA : G.modo === 'desenho' ? T_DESENHO : G.modo === 'traco' ? T_TRACO : T_DICA);
}
function dar(G: ImpostorState, t: string) {
  G.dicas.push({ p: G.ordem[G.pos % G.ordem.length], t });
  G.pos += 1;
  if (G.pos >= G.ordem.length * G.voltas) { G.fase = 'voto'; G.fim = em(T_VOTO); } else G.fim = em(T_DICA);
}
/** Encerra o traço da vez; depois das voltas, abre o debate com o voto. */
function passarVez(G: ImpostorState) {
  G.pos += 1;
  G.pecas = 0;
  if (G.pos >= G.ordem.length * G.voltas) { G.fase = 'voto'; G.fim = em(T_DEBATE); } else G.fim = em(T_TRACO);
}
const minhaCaneta = (G: ImpostorState, p: string) => G.fase === 'traco' && G.ordem[G.pos % G.ordem.length] === p;
function mostrarDesenhos(G: ImpostorState) {
  G.fase = 'voto';
  G.fim = em(T_DEBATE);
}
/** Fecha as respostas (quem não respondeu fica em branco) e abre o debate com o voto. */
function debater(G: ImpostorState) {
  G.dicas = G.ordem.map((p) => G.dicas.find((d) => d.p === p) ?? { p, t: '' });
  G.perguntaMesa = G.palavra;
  G.fase = 'voto';
  G.fim = em(T_DEBATE);
}
function resolver(G: ImpostorState, d: Desfecho) {
  G.desfecho = d;
  G.fase = 'resultado';
  G.fim = em(T_RESULTADO);
  for (const p of G.ordem) {
    const imp = G.impostores.includes(p);
    const acertou = !imp && G.impostores.includes(G.votos[p]);
    // Pego: a mesa ganha 1 e quem votou certo ganha mais 1. Escapou: 3 para o impostor. Pego mas adivinhou: 2 para ele.
    const v = d === 'pego' ? (imp ? 0 : 1 + Number(acertou)) : imp ? (d === 'escapou' ? 3 : 2) : Number(acertou);
    G.ganho[p] = v;
    G.pontos[p] += v;
  }
}
function apurar(G: ImpostorState) {
  const n: Record<string, number> = {};
  for (const v of Object.values(G.votos)) n[v] = (n[v] ?? 0) + 1;
  const max = Math.max(0, ...Object.values(n));
  const topo = Object.keys(n).filter((p) => n[p] === max);
  G.acusado = topo.length === 1 ? topo[0] : null;
  if (G.acusado && G.impostores.includes(G.acusado)) { if (G.modo === 'pergunta') resolver(G, 'pego'); else { G.fase = 'chute'; G.fim = em(T_CHUTE); } } else resolver(G, 'escapou');
}
function seguir(G: ImpostorState, ctx: Ctx, random: Random) {
  if (G.rodada >= G.rodadas) { G.fase = 'fim'; G.fim = null; } else novaRodada(G, ctx, random);
}

export const ImpostorGame: Game<ImpostorState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  disableUndo: true,
  // Modo 'desenho': manda só a diferença a cada traço.
  deltaState: true,
  setup: ({ ctx }, d?: unknown) => ({
    fase: 'espera', modo: (['palavra', 'pergunta', 'desenho', 'traco'] as const).find((m) => m === (d as { modo?: unknown } | null | undefined)?.modo) ?? ((d as { modo?: unknown } | null | undefined)?.modo === 'extremo' ? 'desenho' : 'dica'),
    extremo: (d as { modo?: unknown } | null | undefined)?.modo === 'extremo', oculta: null, pecas: 0,
    assunto: [(d as { assunto?: unknown } | null | undefined)?.assunto].find(ehAssunto) ?? 'todos', perguntas: {}, perguntaMesa: null, desenhos: {}, seq: 0, prontos: [], inicio: null, rodada: 0, rodadas: opcao(d, 'rodadas', 5, 1, 20), voltas: opcao(d, 'voltas', 2, 1, 3),
    // Os impostores são sempre minoria.
    qtd: Math.min(opcao(d, 'impostores', 1, 1, 3), Math.max(1, Math.floor((ctx.numPlayers - 1) / 2))),
    categoria: '', palavra: null, parecida: null, impostores: [], ordem: [...ctx.playOrder], pos: 0, dicas: [], votos: {}, acusado: null, chute: null, desfecho: null,
    pontos: Object.fromEntries(ctx.playOrder.map((p) => [p, 0])), ganho: {}, usadas: [], fim: null,
  }),
  turn: { activePlayers: ActivePlayers.ALL },
  playerView: ({ G, playerID }) => {
    const aberto = G.fase === 'resultado' || G.fase === 'fim';
    const eu = playerID ?? '';
    const imp = G.impostores.includes(eu);
    const pergunta = G.modo === 'pergunta';
    const minha = playerID == null || pergunta ? null : !imp ? G.palavra : G.modo === 'palavra' ? G.parecida : null;
    return {
      ...G,
      agora: hora(G),
      usadas: [],
      palavra: aberto ? G.palavra : minha,
      perguntas: aberto ? G.perguntas : eu in G.perguntas ? { [eu]: G.perguntas[eu] } : {},
      dicas: G.fase === 'respostas' ? G.dicas.map((d) => ({ p: d.p, t: d.p === eu ? d.t : '' })) : G.dicas,
      parecida: aberto ? G.parecida : null,
      impostores: aberto ? G.impostores : imp && (G.modo === 'dica' || G.modo === 'desenho' || G.modo === 'traco') ? [eu] : [],
      oculta: aberto ? G.oculta : null,
      inicio: aberto || imp ? G.inicio : null,
      desenhos: G.fase !== 'desenho' || (imp && G.modo === 'desenho') ? G.desenhos : eu in G.desenhos ? { [eu]: G.desenhos[eu] } : {},
      votos: aberto ? G.votos : Object.fromEntries(Object.entries(G.votos).map(([p, v]) => [p, p === eu ? v : ''])),
    };
  },
  moves: {
    comecar: livre(({ G, ctx, random }: C) => { if (G.fase !== 'espera') return INVALID_MOVE; novaRodada(G, ctx, random); }),
    dica: livre(({ G, playerID }: C, t: unknown) => {
      const x = limpo(t, 30);
      if (G.fase !== 'dicas' || G.ordem[G.pos % G.ordem.length] !== playerID || !chave(x)) return INVALID_MOVE;
      if (G.dicas.some((d) => chave(d.t) === chave(x))) return INVALID_MOVE;
      dar(G, x);
    }),
    responder: livre(({ G, playerID }: C, t: unknown) => {
      const x = limpo(t, 60);
      if (G.fase !== 'respostas' || !G.ordem.includes(playerID) || G.dicas.some((d) => d.p === playerID) || !x) return INVALID_MOVE;
      G.dicas.push({ p: playerID, t: x });
      if (G.dicas.length === G.ordem.length) debater(G);
    }, true),
    /** O nome 'traco' mantém os traços fora do histórico (server/storage.ts). */
    traco: livre(({ G, playerID }: C, s: unknown) => {
      if (G.fase === 'traco') {
        // Um traço à mão por vez, com a caneta do próprio assento.
        const { cor, esp } = canetaDe(playerID);
        if (!minhaCaneta(G, playerID) || !pedacoOk(s) || s[0] !== (G.pecas ? 'c' : 'n') || s[1] !== String(cor) || s[2] !== String(esp) || G.pecas >= MAX_PECAS) return INVALID_MOVE;
        G.pecas += 1;
        (G.desenhos[playerID] ??= {})[String(G.seq++)] = s;
        return;
      }
      if (G.fase !== 'desenho' || !G.ordem.includes(playerID) || G.prontos.includes(playerID) || !pedacoOk(s)) return INVALID_MOVE;
      const meus = Object.values(G.desenhos[playerID] ?? {});
      if (meus.length >= MAX_PEDACOS || (s[0] === 'b' && meus.filter((x) => x[0] === 'b').length >= MAX_BALDES)) return INVALID_MOVE;
      (G.desenhos[playerID] ??= {})[String(G.seq++)] = s;
    }),
    desfazer: livre(({ G, playerID }: C) => {
      const d = G.desenhos[playerID];
      // No traço por vez só dá para refazer o traço da vez.
      if (G.fase === 'traco') { if (!minhaCaneta(G, playerID) || !G.pecas) return INVALID_MOVE; }
      else if (G.fase !== 'desenho' || G.prontos.includes(playerID)) return INVALID_MOVE;
      if (!d || !Object.keys(d).length) return INVALID_MOVE;
      for (const k of Object.keys(d).sort((a, b) => Number(b) - Number(a))) { const novo = d[k][0] !== 'c'; delete d[k]; if (novo) break; }
      G.pecas = 0;
    }),
    passar: livre(({ G, playerID }: C) => { if (!minhaCaneta(G, playerID) || !G.pecas) return INVALID_MOVE; passarVez(G); }),
    limpar: livre(({ G, playerID }: C) => {
      if (G.fase !== 'desenho' || !G.ordem.includes(playerID) || G.prontos.includes(playerID)) return INVALID_MOVE;
      G.desenhos[playerID] = {};
    }),
    pronto: livre(({ G, playerID }: C) => {
      if (G.fase !== 'desenho' || !G.ordem.includes(playerID) || G.prontos.includes(playerID)) return INVALID_MOVE;
      G.prontos.push(playerID);
      if (G.prontos.length === G.ordem.length) mostrarDesenhos(G);
    }),
    /** Pode trocar enquanto faltar alguém; fecha quando todos votam. */
    votar: livre(({ G, playerID }: C, alvo: unknown) => {
      if (G.fase !== 'voto' || typeof alvo !== 'string' || !G.ordem.includes(alvo) || alvo === playerID) return INVALID_MOVE;
      G.votos[playerID] = alvo;
      if (G.ordem.every((p) => G.votos[p])) apurar(G);
    }, true),
    chutar: livre(({ G, playerID }: C, t: unknown) => {
      const x = limpo(t, 40);
      if (G.fase !== 'chute' || playerID !== G.acusado || !chave(x)) return INVALID_MOVE;
      G.chute = x;
      resolver(G, acertou(G, x) ? 'adivinhou' : 'pego');
    }),
    proxima: livre(({ G, ctx, random }: C) => { if (G.fase !== 'resultado') return INVALID_MOVE; seguir(G, ctx, random); }),
    /** Qualquer navegador avisa que o tempo acabou; quem confere é o relógio do servidor. */
    tempo: livre(({ G, ctx, random }: C) => {
      if (!acabou(G)) return INVALID_MOVE;
      if (G.fase === 'dicas') dar(G, '');
      else if (G.fase === 'respostas') debater(G);
      else if (G.fase === 'desenho') mostrarDesenhos(G);
      else if (G.fase === 'traco') passarVez(G);
      else if (G.fase === 'voto') apurar(G);
      else if (G.fase === 'chute') resolver(G, 'pego');
      else if (G.fase === 'resultado') seguir(G, ctx, random);
      else return INVALID_MOVE;
    }),
  },
  endIf: ({ G }) => (G.fase === 'fim' ? { vencedores: lideres(G.pontos) } : undefined),
};
