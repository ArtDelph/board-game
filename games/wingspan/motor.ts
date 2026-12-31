// Turno, ações, fim de rodada e de jogo. O estado avança por uma fila de tarefas; quando uma precisa
// de escolha, fica em G.pergunta até o jogador responder com um dos ids oferecidos.
import {
  CUSTO_OVOS, aPartirDe, anota, antes, comNinho, comprar, comidasDaFace, aoPagar, custoEmCartas, encherBandeja, espaco, habitatsPossiveis, jog, ocupadas, semFichas, nomeDe, pagamentos,
  rolar, tirar, tirarDado, todasIguais, DUPLAS, doEstoque, gastar, todasVagas, totalComida, totalOvos, vagaDe,
} from './apoio';
import type { Ctx } from './apoio';
import './europa';
import './oceania';
import './asia';
import { encherJardim, passoBeija, passoSubir, passoTrilha, pontosTrilha, renovarJardim, totalBeijas, beijaEm } from './americas';
import { METAS_DUET, PREMIO_DUET, aposPor, maiorBloco, passoDuet, temFicha } from './duet';
import { fimRodadaAutoma, placarAutoma, quantidadeAutoma, turnoAutoma } from './automa';
import { ave, baralhoDe, partesPoder } from './cartas';
import { PREMIOS, meta, pontosBonus, vagas } from './objetivos';
import type { Meta } from './objetivos';
import { PULAR, executarPoder, gatilho, opAve, opComida, pergunta, rosa } from './poderes';
import type { Passo } from './poderes';
import { AUTOMA, HABS, NOME_COMIDA, NOME_HAB } from './tipos';
import type { Comida, Estado, Hab, Jogador, Opcao, Placar, Tarefa } from './tipos';

export const TURNOS = [8, 7, 6, 5];
export interface Coluna { n: number; trocas: number; reinicia?: boolean }
const col = (n: number, trocas = 0, reinicia = false): Coluna => ({ n, trocas, reinicia });
const BASE_FILEIRA = (n: number[]) => n.map((x, i) => col(x, i % 2));
/** Benefício por coluna (0 a 5 aves na fileira). */
export const FILEIRA: Record<Hab, Coluna[]> = { f: BASE_FILEIRA([1, 1, 2, 2, 3, 3]), c: BASE_FILEIRA([2, 2, 3, 3, 4, 4]), a: BASE_FILEIRA([1, 1, 2, 2, 3, 3]) };
/** Tabuleiro do pacote Oceania. */
export const FILEIRA_OC: Record<Hab, Coluna[]> = {
  f: [col(1, 1), col(2, 0, true), col(2, 1), col(2, 1, true), col(3, 1), col(4)],
  c: [col(1, 1), col(2), col(2, 1), col(2, 2), col(3, 1), col(4)],
  a: [col(1, 1), col(2, 0, true), col(2, 1), col(2, 1, true), col(3, 1), col(4)],
};
export const fileira = (oceania: boolean, hab: Hab, aves: number) => (oceania ? FILEIRA_OC : FILEIRA)[hab][aves];
export const ACOES: { id: 'comida' | 'ovos' | 'cartas'; hab: Hab; txt: string }[] = [
  { id: 'comida', hab: 'f', txt: 'Buscar alimento' },
  { id: 'ovos', hab: 'c', txt: 'Botar ovos' },
  { id: 'cartas', hab: 'a', txt: 'Comprar cartas' },
];

const marrons = (G: Estado, p: string, hab: Hab): Tarefa[] =>
  jog(G, p).mapa[hab].filter((v) => ave(v.ave).poder.startsWith('m:')).map((v) => ({ t: 'marrom', p, ave: v.ave })).reverse();

const opcoesOvo = (G: Estado, p: string, t: Tarefa): Opcao[] =>
  todasVagas(jog(G, p))
    .filter((v) => espaco(v) > 0 && comNinho(v.ave, t.ninho ?? '') && v.ave !== t.excluir)
    .map((v) => opAve(v.ave, ` (${v.ovos}/${ave(v.ave).ovos})`));

const PASSOS: Record<string, Passo> = {
  acao: (ctx, t, resp) => {
    const { G } = ctx;
    const p = t.p;
    const j = jog(G, p);
    if (!resp) {
      const jogaveis = j.mao.flatMap((c) => habitatsPossiveis(j, c).map((h) => ({ id: `jogar:${c}:${h}`, txt: `${ave(c).nome} → ${NOME_HAB[h]}` })));
      // aves que podem ser postas por cima de outra (sem custo)
      const sobre = j.mao.filter((c) => aoPagar(c)?.tipo === 'sobre').flatMap((c) =>
        ave(c).habitats.flatMap((h) => j.mapa[h].map((v) => ({ id: `jogar:${c}:${h}:${v.ave}`, txt: `${ave(c).nome} por cima de ${ave(v.ave).nome}` }))));
      const renovar = temFicha(G, p) ? [{ id: 'renovar:bandeja', txt: 'Gastar ficha: renovar a bandeja' }, { id: 'renovar:comedouro', txt: 'Gastar ficha: rolar o comedouro' }] : [];
      return pergunta(p, 'acao', 'Sua vez: escolha uma ação', [...ACOES.map((a) => ({ id: a.id, txt: a.txt })), ...renovar, ...jogaveis, ...sobre]);
    }
    const [acao, carta, hab, alvo] = resp.split(':');
    if (acao === 'renovar') {
      G.duet!.reserva[p]--;
      if (carta === 'comedouro') rolar(ctx);
      else { G.descarte.push(...G.bandeja.splice(0)); encherBandeja(ctx); }
      antes(G, { t: 'acao', p });
      return;
    }
    if (acao === 'jogar') {
      j.acoes.j++;
      antes(G, alvo ? { t: 'sobrepor', p, ave: carta, hab, alvo } : { t: 'jogar', p, ave: carta, hab });
      return;
    }
    const a = ACOES.find((x) => x.id === acao)!;
    const { n, trocas, reinicia } = fileira(G.cfg.oceania, a.hab, ocupadas(j.mapa[a.hab]));
    j.acoes[a.hab]++;
    anota(G, `${nomeDe(p)}: ${a.txt.toLowerCase()}.`);
    const base: Tarefa[] = Array.from({ length: n }, () => ({ t: acao === 'comida' ? 'dado' : acao === 'ovos' ? 'ovo' : 'carta', p, acao: true }));
    for (let k = 0; k < trocas; k++) base.push({ t: `mais-${acao}`, p });
    if (reinicia) base.unshift({ t: 'reiniciar', p, onde: acao });
    antes(G, ...base, ...marrons(G, p, a.hab), ...(G.jardim ? [{ t: 'beija', p, hab: a.hab }] : []));
    if (acao === 'ovos') gatilho(G, p, 'ovos');
  },

  jogar: (ctx, t) => {
    const { G } = ctx;
    const coluna = ocupadas(jog(G, t.p).mapa[t.hab as Hab]);
    antes(G,
      ...Array.from({ length: CUSTO_OVOS[coluna] }, () => ({ t: 'pagaOvo', p: t.p })),
      { t: aoPagar(t.ave)?.tipo === 'cartas' ? 'pagaCartas' : 'pagaComida', p: t.p, ave: t.ave },
      { t: 'coloca', p: t.p, ave: t.ave, hab: t.hab });
  },
  pagaOvo: ({ G }, t, resp) => {
    const com = todasVagas(jog(G, t.p)).filter((v) => v.ovos > 0);
    if (!com.length) return;
    if (!resp) return pergunta(t.p, 'ave', 'Pagar 1 ovo de qual ave?', com.map((v) => opAve(v.ave, ` (${v.ovos})`)));
    vagaDe(jog(G, t.p), resp)!.v.ovos--;
  },
  pagaCartas: ({ G }, t, resp) => {
    const j = jog(G, t.p);
    const comida = aoPagar(t.ave)!.arg;
    t.cartas = t.cartas ?? [];
    if (resp && resp !== 'pular') { tirar(j.mao, resp); t.cartas.push(resp); }
    const resto = semFichas(ave(t.ave).custo, comida, t.cartas.length);
    const pode = custoEmCartas(j, t.ave) > 0 && resto.includes(comida);
    if (resp !== 'pular' && pode) {
      const outras = j.mao.filter((c) => c !== t.ave);
      // só deixa parar quando o resto já dá para pagar em comida
      const ops = [...outras.map((c) => opAve(c)), ...(pagamentos(j.comida, resto).length ? [PULAR] : [])];
      return pergunta(t.p, 'mao', `Pagar 1 ${NOME_COMIDA[comida as Comida]} com uma carta?`, ops, outras);
    }
    antes(G, { t: 'pagaComida', p: t.p, ave: t.ave, custo: resto, comCartas: t.cartas.length });
  },
  sobrepor: ({ G }, t) => {
    const j = jog(G, t.p);
    const linha = j.mapa[t.hab as Hab];
    const i = linha.findIndex((v) => v.ave === t.alvo);
    if (i < 0 || !tirar(j.mao, t.ave)) return;
    const velha = linha[i];
    // a ave coberta vira carta sob a nova; os ovos somem, o resto fica
    linha[i] = { ave: t.ave, ovos: 0, guardada: velha.guardada, sob: velha.sob + 1, ...(velha.dupla ? { dupla: true } : {}) };
    anota(G, `${nomeDe(t.p)} pôs ${ave(t.ave).nome} por cima de ${ave(velha.ave).nome}.`);
    gatilho(G, t.p, 'joga', [t.hab]);
    gatilho(G, t.p, 'tuck');
    gatilho(G, t.p, 'predador');
    aposPor(G, t.p, t.ave, t.hab, []);
  },
  pagaComida: ({ G }, t, resp) => {
    const j = jog(G, t.p);
    const formas = pagamentos(j.comida, t.custo ?? ave(t.ave).custo);
    if (t.comCartas && !G.fila.some((x) => x.t === 'coloca' && x.sob)) {
      const c = G.fila.find((x) => x.t === 'coloca' && x.ave === t.ave);
      if (c) c.sob = t.comCartas;
    }
    if (formas.length > 1 && !resp) {
      return pergunta(t.p, 'pagamento', `Pagar ${ave(t.ave).nome} com o quê?`,
        formas.map((f) => ({ id: f, txt: f.split('').map((c) => NOME_COMIDA[c as Comida]).join(' + ') })));
    }
    const pagas = (resp ?? formas[0] ?? '').split('') as Comida[];
    const coloca = G.fila.find((x) => x.t === 'coloca' && x.ave === t.ave);
    for (const c of pagas) { j.comida[c]--; gastar(G, t.p, c, coloca?.hab as Hab); }
    if (coloca) {
      // 2 por 1 e "a/b" valem como o alimento que a ave pedia
      coloca.comidas = ave(t.ave).custo.flatMap((c) => {
        const opcoes = c === '*' ? pagas : c.split('/');
        const usadas = opcoes.filter((o) => pagas.includes(o as Comida));
        return usadas.length ? usadas : opcoes;
      });
    }
  },
  coloca: ({ G }, t) => {
    const j = jog(G, t.p);
    if (!tirar(j.mao, t.ave)) return;
    j.mapa[t.hab as Hab].push({ ave: t.ave, ovos: 0, guardada: 0, sob: t.sob ?? 0, ...(aoPagar(t.ave)?.tipo === 'dupla' ? { dupla: true } : {}) });
    anota(G, `${nomeDe(t.p)} pôs ${ave(t.ave).nome} no(a) ${NOME_HAB[t.hab as Hab]}.`);
    if (ave(t.ave).poder.startsWith('b:')) antes(G, { t: 'marrom', p: t.p, ave: t.ave });
    aposPor(G, t.p, t.ave, t.hab, t.comidas ?? []);
    gatilho(G, t.p, 'joga', [t.hab]);
    if (t.sob) { gatilho(G, t.p, 'tuck'); gatilho(G, t.p, 'predador'); }
  },

  marrom: ({ G }, t, resp) => {
    if (!vagaDe(jog(G, t.p), t.ave)) return;
    if (!resp) return pergunta(t.p, 'poder', `Ativar ${ave(t.ave).nome}?`, [{ id: 'sim', txt: 'Ativar' }, PULAR], [t.ave]);
    if (resp === 'sim') antes(G, { t: 'poder', p: t.p, ave: t.ave });
  },
  poder: (ctx, t, resp) => executarPoder(ctx, t, resp),
  rosa,
  duet: passoDuet,
  beija: passoBeija,
  trilha: passoTrilha,
  subir: passoSubir,

  rolar: (ctx) => rolar(ctx),
  dado: (ctx, t, resp) => {
    const { G } = ctx;
    if (!G.comedouro.length) rolar(ctx);
    if (resp === 'rolar') { rolar(ctx); resp = undefined; }
    if (!resp) {
      const ops = [...new Set(G.comedouro)].flatMap((f) => comidasDaFace(f).map((c) => ({ id: `${f}:${c}`, txt: DUPLAS[f] ? `${NOME_COMIDA[c]} (dado duplo)` : NOME_COMIDA[c] })));
      if (todasIguais(G)) ops.push({ id: 'rolar', txt: 'Rolar os 5 dados de novo' });
      return pergunta(t.p, 'dado', 'Escolha um dado do comedouro', ops);
    }
    const [face, c] = resp.split(':');
    tirarDado(ctx, face);
    jog(G, t.p).comida[c as Comida]++;
    if (t.acao) {
      const fim = G.fila.find((x) => x.t === 'fimTurno');
      if (fim && !fim.ganhou?.includes(c)) {
        fim.ganhou = [...(fim.ganhou ?? []), c];
        gatilho(G, t.p, 'comida', [c]);
      }
    }
  },
  reiniciar: (ctx, t, resp) => {
    const { G } = ctx;
    const j = jog(G, t.p);
    const tem = (Object.keys(j.comida) as Comida[]).filter((c) => j.comida[c] > 0);
    if (!tem.length) return;
    const oque = t.onde === 'comida' ? 'o comedouro' : 'a bandeja';
    if (!resp) return pergunta(t.p, 'comida', `Pagar 1 alimento para renovar ${oque}?`, [...tem.map(opComida), PULAR]);
    if (resp === 'pular') return;
    j.comida[resp as Comida]--;
    gastar(G, t.p, resp, t.onde === 'comida' ? 'f' : 'a');
    if (t.onde === 'comida') rolar(ctx);
    else { G.descarte.push(...G.bandeja.splice(0)); encherBandeja(ctx); }
  },
  'mais-comida': ({ G }, t, resp) => {
    const j = jog(G, t.p);
    if (!j.mao.length) return;
    if (!resp) return pergunta(t.p, 'mao', 'Descartar 1 carta para pegar mais 1 dado?', [...j.mao.map((c) => opAve(c)), PULAR], [...j.mao]);
    if (resp === 'pular') return;
    tirar(j.mao, resp);
    G.descarte.push(resp);
    antes(G, { t: 'dado', p: t.p, acao: true });
  },

  ovo: ({ G }, t, resp) => {
    const ops = opcoesOvo(G, t.p, t);
    if (!ops.length) return;
    if (!resp) return pergunta(t.p, 'ovo', t.extra ? 'Pôr o ovo extra em qual ave?' : 'Pôr 1 ovo em qual ave?', [...ops, PULAR]);
    if (resp === 'pular') return;
    vagaDe(jog(G, t.p), resp)!.v.ovos++;
    // o ovo extra precisa ir para uma ave diferente da primeira
    const extra = G.fila.find((x) => x.t === 'ovo' && x.extra && x.p === t.p);
    if (t.ninho && !t.extra && extra) extra.excluir = resp;
  },
  'mais-ovos': ({ G }, t, resp) => {
    const j = jog(G, t.p);
    const tem = (Object.keys(j.comida) as Comida[]).filter((c) => j.comida[c] > 0);
    // no tabuleiro do Oceania a troca aceita carta ou alimento
    const cartas = G.cfg.oceania ? j.mao : [];
    if ((!totalComida(j) && !cartas.length) || !opcoesOvo(G, t.p, t).length) return;
    const titulo = G.cfg.oceania ? 'Pagar 1 carta ou alimento para pôr mais 1 ovo?' : 'Pagar 1 alimento para pôr mais 1 ovo?';
    if (!resp) return pergunta(t.p, 'comida', titulo, [...tem.map(opComida), ...cartas.map((c) => opAve(c, ' (carta)')), PULAR]);
    if (resp === 'pular') return;
    if (tirar(j.mao, resp)) G.descarte.push(resp);
    else { j.comida[resp as Comida]--; gastar(G, t.p, resp, 'c'); }
    antes(G, { t: 'ovo', p: t.p });
  },

  carta: (ctx, t, resp) => {
    const { G } = ctx;
    if (!resp) {
      const ops = [...G.bandeja.map((c) => opAve(c)), { id: 'baralho', txt: 'Do baralho (fechada)' }];
      return pergunta(t.p, 'carta', 'Comprar qual carta?', ops, [...G.bandeja]);
    }
    if (resp === 'baralho') comprar(ctx, t.p);
    else if (tirar(G.bandeja, resp)) jog(G, t.p).mao.push(resp);
  },
  'mais-cartas': ({ G }, t, resp) => {
    const com = todasVagas(jog(G, t.p)).filter((v) => v.ovos > 0);
    if (!com.length) return;
    if (!resp) return pergunta(t.p, 'ave', 'Descartar 1 ovo para comprar mais 1 carta?', [...com.map((v) => opAve(v.ave, ` (${v.ovos})`)), PULAR]);
    if (resp === 'pular') return;
    vagaDe(jog(G, t.p), resp)!.v.ovos--;
    antes(G, { t: 'carta', p: t.p });
  },
  qualquer: ({ G }, t, resp) => {
    if (!resp) return pergunta(t.p, 'comida', 'Pegar qual alimento?', doEstoque(G).map(opComida));
    jog(G, t.p).comida[resp as Comida]++;
  },
  distribui: ({ G }, t, resp) => {
    if (resp) {
      jog(G, t.ordem[t.i]).mao.push(resp);
      tirar(t.cartas, resp);
      t.i++;
    }
    if (t.i < t.ordem.length && t.cartas.length) {
      const q = pergunta(t.ordem[t.i], 'carta', 'Escolha uma das cartas abertas', t.cartas.map((c: string) => opAve(c)), [...t.cartas]);
      return q;
    }
    jog(G, t.p).mao.push(...t.cartas.splice(0));
  },

  descartar: ({ G }, t, resp) => {
    const j = jog(G, t.p);
    if (!j.mao.length || !j.descartar) { j.descartar = 0; return; }
    if (!resp) return pergunta(t.p, 'mao', 'Fim do turno: descarte 1 carta', j.mao.map((c) => opAve(c)), [...j.mao]);
    tirar(j.mao, resp);
    G.descarte.push(resp);
    j.descartar--;
    if (j.descartar) antes(G, { ...t });
  },

  fimTurno: (ctx, t) => {
    const { G } = ctx;
    const pendente = G.ordem.filter((p) => jog(G, p).descartar > 0);
    if (pendente.length) { antes(G, ...pendente.map((p) => ({ t: 'descartar', p })), { t: 'fimTurno', p: t.p }); return; }
    encherBandeja(ctx);
    encherJardim(ctx);
    if (G.jardim) G.jardim.devolvidos = [];
    jog(G, t.p).cubos--;
    if (G.automa) antes(G, { t: 'automa', p: t.p });
    else antes(G, { t: 'proximo', p: t.p });
  },
  automa: (ctx, t) => {
    ctx.G.fila.unshift({ t: 'proximo', p: t.p });
    turnoAutoma(ctx);
  },
  proximo: ({ G }, t) => {
    const n = G.ordem.length;
    const i = G.ordem.indexOf(t.p);
    for (let k = 1; k <= n; k++) {
      const q = G.ordem[(i + k) % n];
      if (jog(G, q).cubos > 0) { antes(G, { t: 'turno', p: q }); return; }
    }
    antes(G, { t: 'fimRodada', p: t.p });
  },
  turno: ({ G }, t) => {
    G.vez = t.p;
    jog(G, t.p).rosaUsada = [];
    antes(G, { t: 'acao', p: t.p }, { t: 'fimTurno', p: t.p });
  },
  fimRodada: ({ G }, t) => {
    // poderes de fim de rodada, na ordem de quem começou, antes de pontuar a meta
    antes(G, ...aPartirDe(G, G.ordem[G.primeiro]).map((p) => ({ t: 'fins', p, quando: 'f', usadas: [] as string[] })), { t: 'fecharRodada', p: t.p });
  },
  fins: ({ G }, t, resp) => {
    const faltam = todasVagas(jog(G, t.p)).filter((v) => ave(v.ave).poder.startsWith(`${t.quando}:`) && !t.usadas.includes(v.ave));
    if (!faltam.length || resp === 'pular') return;
    if (!resp) return pergunta(t.p, 'ave', t.quando === 'j' ? 'Fim de jogo: ativar qual ave?' : 'Fim de rodada: ativar qual ave?', [...faltam.map((v) => opAve(v.ave)), PULAR], faltam.map((v) => v.ave));
    antes(G, { t: 'poder', p: t.p, ave: resp }, { ...t, usadas: [...t.usadas, resp] });
  },
  encerrar: ({ G }) => { G.fila = []; encerrar(G); },
  fecharRodada: (ctx) => {
    const { G } = ctx;
    // Oceania: o néctar que sobrou na reserva se perde antes de pontuar a meta (só Americas: fica)
    if (G.cfg.oceania) for (const p of G.ordem) jog(G, p).comida.n = 0;
    pontuarMeta(G);
    G.descarte.push(...G.bandeja.splice(0));
    encherBandeja(ctx);
    renovarJardim(ctx);
    if (G.automa) fimRodadaAutoma(ctx);
    if (G.rodada === 3) {
      G.fila = [...aPartirDe(G, G.ordem[G.primeiro]).map((p) => ({ t: 'fins', p, quando: 'j', usadas: [] as string[] })), { t: 'encerrar', p: G.ordem[0] }];
      return;
    }
    if (!G.duet) G.primeiro = (G.primeiro + 1) % G.ordem.length;
    G.rodada++;
    iniciarRodada(G);
  },
};

export const turnosDaRodada = (G: Estado) => TURNOS[G.rodada] + G.metasRodada.slice(0, G.rodada).filter((m) => m === 'semmeta').length;

export function iniciarRodada(G: Estado) {
  for (const p of G.ordem) { jog(G, p).cubos = turnosDaRodada(G); jog(G, p).acoes = { f: 0, c: 0, a: 0, j: 0 }; }
  if (G.automa) G.automa.cubos = turnosDaRodada(G);
  anota(G, `Rodada ${G.rodada + 1}.`);
  antes(G, { t: 'turno', p: G.ordem[G.primeiro] });
}

/** Pontos de cada um numa meta, na ordem de `qtd`. */
export function premiar(qtd: number[], rodada: number, azul: boolean): number[] {
  if (azul) return qtd.map((q) => Math.min(5, q));
  return qtd.map((q) => {
    if (q <= 0) return 0;
    const acima = qtd.filter((x) => x > q).length;
    const iguais = qtd.filter((x) => x === q).length;
    let soma = 0;
    for (let i = acima; i < acima + iguais; i++) soma += PREMIOS[rodada][i] ?? 0;
    return Math.floor(soma / iguais);
  });
}

/** Metas que contam aves uma a uma (só nelas a ave "em dobro" vale por duas; ovos não dobram). */
const POR_AVE = /^(aves-|ninho-|aves$|valiosas|semovo|marrons|brancas|sob$)/;
export function contarMeta(m: Meta, j: Jogador): number {
  let q = m.conta(j);
  // beija-flor conta como ave no mapa e na fileira dele
  if (m.id === 'aves') q += totalBeijas(j);
  if (m.id.startsWith('aves-')) q += beijaEm(j, m.id.slice(5) as Hab);
  // eles não têm ovo nem poder
  if (m.id === 'semovo' || m.id === 'brancas') q += totalBeijas(j);
  if (m.id === 'fileira') q = Math.max(...HABS.map((h) => j.mapa[h].length + beijaEm(j, h)));
  if (m.id.startsWith('trilha-')) q = j.trilha?.[+m.id.slice(7)] ?? 0;
  if (POR_AVE.test(m.id)) {
    for (const hab of HABS) {
      for (const v of j.mapa[hab]) {
        if (aoPagar(v.ave)?.tipo === 'dobro') q += m.conta({ ...j, mapa: { f: [], c: [], a: [], [hab]: [v] } });
      }
    }
  }
  return q;
}

export function pontuarMeta(G: Estado) {
  if (G.duet) return pontuarDupla(G);
  const m = meta(G.metasRodada[G.rodada]);
  const qtd = G.ordem.map((p) => contarMeta(m, jog(G, p)));
  if (G.automa) qtd.push(quantidadeAutoma(G.automa, m.id, G.rodada));
  const pts = premiar(qtd, G.rodada, G.cfg.metaAzul);
  G.ordem.forEach((p, i) => { jog(G, p).metas[G.rodada] = pts[i]; });
  if (G.automa) G.automa.metas[G.rodada] = pts[pts.length - 1];
  anota(G, `Meta "${m.nome}": ${[...G.ordem, ...(G.automa ? [AUTOMA] : [])].map((p, i) => `${nomeDe(p)} ${qtd[i]}→${pts[i]}`).join(', ')}.`);
}

/** Meta da dupla: só quem tem mais pontua (empate: os dois) e quem perde começa a próxima. */
function pontuarDupla(G: Estado) {
  const m = METAS_DUET.find((x) => x.id === G.metasRodada[G.rodada])!;
  const [a, b] = G.ordem.map((p) => m.conta(G, p));
  // na meta de "menos", ganha quem tem menos (zero vale); nas outras é preciso ter pelo menos 1
  const ganha = (q: number) => (m.menos ? q === Math.min(a, b) : q > 0 && q === Math.max(a, b));
  [a, b].forEach((q, i) => { jog(G, G.ordem[i]).metas[G.rodada] = ganha(q) ? PREMIO_DUET[G.rodada] : 0; });
  // quem ficou em segundo começa a próxima; no empate, troca
  G.primeiro = a === b ? 1 - G.primeiro : (m.menos ? a > b : a < b) ? 0 : 1;
  anota(G, `Meta "${m.nome}": ${nomeDe(G.ordem[0])} ${a}, ${nomeDe(G.ordem[1])} ${b}.`);
}

/** Néctar gasto: em cada fileira, 5 para quem tem mais e 2 para o segundo (mínimo 1; empate soma e divide). */
export function pontosNectar(G: Estado): Record<string, number> {
  const quem = [...G.ordem, ...(G.automa ? [AUTOMA] : [])];
  const pts = Object.fromEntries(quem.map((p) => [p, 0]));
  for (const h of HABS) {
    const qtd = quem.map((p) => (p === AUTOMA ? G.automa!.gasto?.[h] : jog(G, p).gasto?.[h]) ?? 0);
    quem.forEach((p, i) => {
      if (!qtd[i]) return;
      const acima = qtd.filter((x) => x > qtd[i]).length;
      const iguais = qtd.filter((x) => x === qtd[i]).length;
      let soma = 0;
      for (let k = acima; k < acima + iguais; k++) soma += [5, 2][k] ?? 0;
      pts[p] += Math.floor(soma / iguais);
    });
  }
  return pts;
}

export function placarDe(G: Estado, p: string): Placar {
  const j = jog(G, p);
  const vs = vagas(j);
  const x = {
    p,
    aves: vs.reduce((s, { a }) => s + a.pontos, 0),
    bonus: j.bonus.reduce((s, b) => s + pontosBonus(b, j), 0),
    metas: j.metas.reduce((s, n) => s + n, 0),
    ovos: totalOvos(j),
    guardada: vs.reduce((s, { v }) => s + v.guardada, 0),
    sob: vs.reduce((s, { v }) => s + v.sob, 0),
    sobra: totalComida(j),
    ...(G.jardim ? { beija: pontosTrilha(j) } : {}),
    ...(G.duet ? { mapa: maiorBloco(G, p) } : {}),
    ...(G.cfg.oceania ? { nectar: pontosNectar(G)[p] } : {}),
  };
  return { ...x, total: x.aves + x.bonus + x.metas + x.ovos + x.guardada + x.sob + (x.beija ?? 0) + (x.mapa ?? 0) + (x.nectar ?? 0) };
}

export function encerrar(G: Estado) {
  const placar = G.ordem.map((p) => placarDe(G, p));
  if (G.automa) {
    const a = placarAutoma(G.automa);
    const metas = G.automa.metas.reduce((s, n) => s + n, 0);
    const nectar = G.cfg.oceania ? pontosNectar(G)[AUTOMA] : undefined;
    placar.push({ p: AUTOMA, aves: a.aves, bonus: 0, metas, ovos: a.ovos, guardada: 0, sob: 0, sobra: a.sobra, ...(nectar === undefined ? {} : { nectar }), total: a.aves + metas + a.ovos + (nectar ?? 0) });
  }
  const max = Math.max(...placar.map((x) => x.total));
  const topo = placar.filter((x) => x.total === max);
  const sobra = Math.max(...topo.map((x) => x.sobra));
  G.fim = { placar, vencedores: topo.filter((x) => x.sobra === sobra).map((x) => x.p) };
  G.pergunta = null;
}

/** Roda a fila até alguém precisar escolher. */
export function avancar(ctx: Ctx, resp?: string) {
  const { G } = ctx;
  G.pergunta = null;
  for (let guarda = 0; guarda < 2000 && !G.fim; guarda++) {
    const t = G.fila.shift();
    if (!t) return;
    const copia = JSON.parse(JSON.stringify(t)) as Tarefa;
    const q = PASSOS[copia.t](ctx, copia, resp);
    resp = undefined;
    if (q) {
      G.fila.unshift(copia);
      G.pergunta = q;
      return;
    }
  }
}

export function responder(ctx: Ctx, p: string, id: string): boolean {
  const q = ctx.G.pergunta;
  if (!q || q.p !== p || !q.opcoes.some((o) => o.id === id)) return false;
  avancar(ctx, id);
  return true;
}

export { baralhoDe, partesPoder };
