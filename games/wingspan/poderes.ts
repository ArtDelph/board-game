// Tarefas dos poderes de ave.
import {
  aPartirDe, anota, antes, comNinho, comprar, espaco, habitatsPossiveis, jog, nomeDe, ocupadas, puxar, rende, tirar, tirarDado, todasVagas, vagaDe, faces,
} from './apoio';
import type { Ctx } from './apoio';
import { beijaEm } from './americas';
import { ave, partesPoder } from './cartas';
import { bonus } from './objetivos';
import { COMIDAS, NOME_COMIDA, NOME_HAB } from './tipos';
import type { Comida, Estado, Hab, Opcao, Pergunta, Tarefa } from './tipos';

export type Passo = (ctx: Ctx, t: Tarefa, resp?: string) => Pergunta | void;

export const PULAR: Opcao = { id: 'pular', txt: 'Não usar' };
export const pergunta = (p: string, tipo: string, titulo: string, opcoes: Opcao[], aves?: string[]): Pergunta => ({ p, tipo, titulo, opcoes, ...(aves ? { aves } : {}) });
export const opAve = (id: string, extra = ''): Opcao => ({ id, txt: ave(id).nome + extra });
export const opComida = (c: Comida): Opcao => ({ id: c, txt: NOME_COMIDA[c] });
export const automaGanha = (G: Estado, n: number) => { if (G.automa) G.automa.reserva += n; };

/** Insere antes do fim do turno (gatilhos de "entre turnos"). */
export function antesDoFim(G: Estado, t: Tarefa) {
  const i = G.fila.findIndex((x) => x.t === 'fimTurno');
  G.fila.splice(i < 0 ? G.fila.length : i, 0, t);
}

/** Dispara os poderes "entre turnos" dos outros jogadores. */
export function gatilho(G: Estado, autor: string, evento: 'joga' | 'ovos' | 'predador' | 'comida' | 'tuck', info: string[] = []) {
  // fim de rodada e fim de jogo não disparam poderes entre turnos
  if (G.fila.some((x) => x.t === 'fecharRodada' || x.t === 'encerrar')) return;
  for (const p of aPartirDe(G, autor).slice(1)) {
    const j = jog(G, p);
    for (const v of todasVagas(j)) {
      const { quando, tipo, args } = partesPoder(ave(v.ave).poder);
      if (quando !== 'r' || tipo !== evento || j.rosaUsada.includes(v.ave)) continue;
      if (evento === 'joga' && !info.includes(args[0])) continue;
      if (evento === 'comida' && !info.includes(args[0])) continue;
      antesDoFim(G, { t: 'rosa', p, ave: v.ave });
    }
  }
}

const sucessoCacador = (G: Estado, p: string) => gatilho(G, p, 'predador');
const vivo = (G: Estado, p: string, id: string) => vagaDe(jog(G, p), id)?.v;

type Poder = (ctx: Ctx, p: string, id: string, args: string[], t: Tarefa, resp?: string) => Pergunta | void;

const ganha: Poder = ({ G }, p, _id, [c, n]) => {
  jog(G, p).comida[c as Comida] += +n;
  anota(G, `${nomeDe(p)} pegou ${n} ${NOME_COMIDA[c as Comida]}.`);
};

const comDoComedouro = (G: Estado, c: string) => (G.comedouro.includes(c) ? c : G.comedouro.find((d) => rende(d, c)));

const juntarDaMao = (ctx: Ctx, p: string, id: string, carta: string) => {
  const j = jog(ctx.G, p);
  const v = vivo(ctx.G, p, id);
  if (v && tirar(j.mao, carta)) { v.sob++; gatilho(ctx.G, p, 'tuck'); }
};

export const PODERES: Record<string, Poder> = {
  sup: ganha,
  ganha,
  com: (ctx, p, _id, [c]) => {
    const d = comDoComedouro(ctx.G, c);
    if (!d) return anota(ctx.G, `Sem ${NOME_COMIDA[c as Comida]} no comedouro.`);
    tirarDado(ctx, d);
    jog(ctx.G, p).comida[c as Comida]++;
  },
  cacheSup: ({ G }, p, id) => { const v = vivo(G, p, id); if (v) v.guardada++; },
  cacheCom: (ctx, p, id, [c], _t, resp) => {
    const { G } = ctx;
    const d = comDoComedouro(G, c);
    if (!d) return anota(G, `Sem ${NOME_COMIDA[c as Comida]} no comedouro.`);
    if (!resp) return pergunta(p, 'guardar', `${NOME_COMIDA[c as Comida]}: guardar na ave ou ficar na reserva?`, [{ id: 'guardar', txt: 'Guardar (1 ponto)' }, { id: 'pegar', txt: 'Pegar para usar' }]);
    tirarDado(ctx, d);
    const v = vivo(G, p, id);
    if (resp === 'guardar' && v) v.guardada++;
    else jog(G, p).comida[c as Comida]++;
  },
  todosSup: ({ G }, p, _id, [c]) => {
    for (const q of aPartirDe(G, p)) jog(G, q).comida[c as Comida]++;
    automaGanha(G, 2);
    anota(G, `Todos pegaram 1 ${NOME_COMIDA[c as Comida]}.`);
  },
  todosCom: ({ G }, p, _id, _a, _t, resp) => {
    if (!resp && G.ordem.length > 1) return pergunta(p, 'jogador', 'Quem pega o primeiro dado?', G.ordem.map((q) => ({ id: q, txt: nomeDe(q) })));
    antes(G, ...aPartirDe(G, resp ?? p).map((q) => ({ t: 'dado', p: q })));
    automaGanha(G, 2);
  },
  menosFlor: ({ G }, p) => {
    const aves = (q: string) => jog(G, q).mapa.f.length + beijaEm(jog(G, q), 'f');
    const min = Math.min(...G.ordem.map(aves));
    antes(G, ...aPartirDe(G, p).filter((q) => aves(q) === min).map((q) => ({ t: 'dado', p: q })));
  },
  menosAgua: (ctx, p) => {
    const aves = (q: string) => jog(ctx.G, q).mapa.a.length + beijaEm(jog(ctx.G, q), 'a');
    const min = Math.min(...ctx.G.ordem.map(aves));
    for (const q of aPartirDe(ctx.G, p)) if (aves(q) === min) comprar(ctx, q);
  },
  ovoComida: ({ G }, p, id, [n], _t, resp) => {
    const doadoras = todasVagas(jog(G, p)).filter((v) => v.ave !== id && v.ovos > 0);
    if (!doadoras.length) return;
    if (!resp) return pergunta(p, 'ave', `Descartar 1 ovo para pegar ${n} alimentos?`, [...doadoras.map((v) => opAve(v.ave)), PULAR]);
    if (resp === 'pular') return;
    vivo(G, p, resp)!.ovos--;
    antes(G, ...Array.from({ length: +n }, () => ({ t: 'qualquer', p })));
  },
  ovoCartas: ({ G }, p, id, _a, _t, resp) => {
    const doadoras = todasVagas(jog(G, p)).filter((v) => v.ave !== id && v.ovos > 0);
    if (!doadoras.length) return;
    if (!resp) return pergunta(p, 'ave', 'Descartar 1 ovo para comprar 2 cartas?', [...doadoras.map((v) => opAve(v.ave)), PULAR]);
    if (resp === 'pular') return;
    vivo(G, p, resp)!.ovos--;
    antes(G, { t: 'carta', p }, { t: 'carta', p });
  },
  troca: ({ G }, p, _id, _a, t, resp) => {
    const j = jog(G, p);
    const tem = (Object.keys(j.comida) as Comida[]).filter((c) => j.comida[c] > 0);
    if (!tem.length) return;
    if (!t.deu) {
      if (!resp) return pergunta(p, 'comida', 'Trocar qual alimento?', [...tem.map(opComida), PULAR]);
      if (resp === 'pular') return;
      j.comida[resp as Comida]--;
      t.deu = resp;
      return pergunta(p, 'comida', 'Receber qual alimento?', COMIDAS.map(opComida));
    }
    j.comida[resp as Comida]++;
  },
  ovo: ({ G }, p) => antes(G, { t: 'ovo', p }),
  ovoAqui: ({ G }, p, id) => { const v = vivo(G, p, id); if (v && espaco(v) > 0) v.ovos++; },
  ovoNinho: ({ G }, p, _id, [ninho]) => {
    antes(G, ...aPartirDe(G, p).map((q) => ({ t: 'ovo', p: q, ninho })), { t: 'ovo', p, ninho, extra: true });
    automaGanha(G, 2);
  },
  compra: ({ G }, p) => antes(G, { t: 'carta', p }),
  compraDesc: ({ G }, p) => { jog(G, p).descartar++; antes(G, { t: 'carta', p }, { t: 'carta', p }); },
  todosCompram: (ctx, p) => {
    for (const q of aPartirDe(ctx.G, p)) comprar(ctx, q);
    automaGanha(ctx.G, 2);
  },
  distribui: (ctx, p) => {
    const cartas: string[] = [];
    for (let i = 0; i <= ctx.G.ordem.length; i++) { const c = puxar(ctx); if (c) cartas.push(c); }
    antes(ctx.G, { t: 'distribui', p, cartas, ordem: aPartirDe(ctx.G, p), i: 0 });
    automaGanha(ctx.G, 2);
  },
  tuckMao: (ctx, p, id, [depois, c], _t, resp) => {
    const { G } = ctx;
    const j = jog(G, p);
    if (!j.mao.length) return;
    if (!resp) return pergunta(p, 'mao', 'Juntar qual carta sob a ave?', [...j.mao.map((m) => opAve(m)), PULAR], [...j.mao]);
    if (resp === 'pular') return;
    juntarDaMao(ctx, p, id, resp);
    if (depois === 'compra') antes(G, { t: 'carta', p });
    else if (depois === 'ovo') { const v = vivo(G, p, id); if (v && espaco(v) > 0) v.ovos++; }
    else j.comida[c as Comida]++;
  },
  tuckPaga: (ctx, p, id, [c], _t, resp) => {
    const j = jog(ctx.G, p);
    if (!j.comida[c as Comida]) return;
    if (!resp) return pergunta(p, 'sim', `Pagar 1 ${NOME_COMIDA[c as Comida]} para juntar 2 cartas?`, [{ id: 'sim', txt: 'Pagar' }, PULAR]);
    if (resp === 'pular') return;
    j.comida[c as Comida]--;
    const v = vivo(ctx.G, p, id);
    for (let i = 0; i < 2; i++) if (puxar(ctx) && v) v.sob++;
    gatilho(ctx.G, p, 'tuck');
  },
  caca: (ctx, p, id, [lim]) => {
    const carta = puxar(ctx);
    const v = vivo(ctx.G, p, id);
    if (!carta || !v) return;
    if (ave(carta).env < +lim) { v.sob++; gatilho(ctx.G, p, 'tuck'); anota(ctx.G, `${ave(id).nome} caçou (${ave(carta).nome}, ${ave(carta).env} cm).`); sucessoCacador(ctx.G, p); }
    else { ctx.G.descarte.push(carta); anota(ctx.G, `${ave(id).nome} não caçou (${ave(carta).env} cm).`); }
  },
  cacaDado: ({ G, r }, p, id, [c]) => {
    if (!G.fora.length) return anota(G, 'Nenhum dado fora do comedouro para rolar.');
    const f = faces(G);
    G.fora = G.fora.map(() => f[r.D6() - 1]);
    const v = vivo(G, p, id);
    if (v && G.fora.some((d) => rende(d, c))) { v.guardada++; anota(G, `${ave(id).nome} caçou nos dados.`); sucessoCacador(G, p); }
    else anota(G, `${ave(id).nome} não caçou nos dados.`);
  },
  repete: ({ G }, p, id, _a, _t, resp) => {
    const onde = vagaDe(jog(G, p), id);
    if (!onde) return;
    const outras = jog(G, p).mapa[onde.hab].filter((v) => {
      const x = partesPoder(ave(v.ave).poder);
      return v.ave !== id && x.quando === 'm' && x.tipo !== 'repete';
    });
    if (!outras.length) return;
    if (!resp) return pergunta(p, 'ave', 'Repetir o poder de qual ave?', [...outras.map((v) => opAve(v.ave)), PULAR]);
    if (resp !== 'pular') antes(G, { t: 'poder', p, ave: resp });
  },
  muda: ({ G }, p, id, _a, _t, resp) => {
    const j = jog(G, p);
    const onde = vagaDe(j, id);
    if (!onde || onde.i !== j.mapa[onde.hab].length - 1) return;
    const destinos = (['f', 'c', 'a'] as Hab[]).filter((h) => h !== onde.hab && ocupadas(j.mapa[h]) + (onde.v.dupla ? 2 : 1) <= 5);
    if (!destinos.length) return;
    if (!resp) return pergunta(p, 'habitat', `Mover ${ave(id).nome}?`, [...destinos.map((h) => ({ id: h, txt: NOME_HAB[h] })), PULAR]);
    if (resp === 'pular') return;
    const [v] = j.mapa[onde.hab].splice(onde.i, 1);
    j.mapa[resp as Hab].push(v);
  },
  tudo: (ctx, p, _id, [c]) => {
    let n = 0;
    for (const d of ctx.G.comedouro.filter((x) => rende(x, c))) {
      const i = ctx.G.comedouro.indexOf(d);
      if (i < 0) continue;
      ctx.G.comedouro.splice(i, 1); ctx.G.fora.push(d); n++;
    }
    jog(ctx.G, p).comida[c as Comida] += n;
    if (!ctx.G.comedouro.length) antes(ctx.G, { t: 'rolar', p });
    anota(ctx.G, `${nomeDe(p)} pegou ${n} ${NOME_COMIDA[c as Comida]} do comedouro.`);
  },
  ovoCada: ({ G }, p, _id, [ninho]) => { for (const v of todasVagas(jog(G, p))) if (comNinho(v.ave, ninho) && espaco(v) > 0) v.ovos++; },
  bonus: (ctx, p, _id, _a, t, resp) => {
    const { G } = ctx;
    if (!t.opcoes) {
      t.opcoes = G.baralhoBonus.splice(0, 2);
      if (!t.opcoes.length) return;
    }
    if (!resp) return pergunta(p, 'bonus', 'Ficar com qual bônus?', t.opcoes.map((b: string) => ({ id: b, txt: `${bonus(b).nome}: ${bonus(b).desc}` })));
    jog(G, p).bonus.push(resp);
    G.baralhoBonus.push(...t.opcoes.filter((b: string) => b !== resp));
  },
  compra3: (ctx, p, _id, _a, t, resp) => {
    if (!t.cartas) {
      t.cartas = [puxar(ctx), puxar(ctx), puxar(ctx)].filter(Boolean);
      if (!t.cartas.length) return;
    }
    if (!resp) return pergunta(p, 'carta', 'Ficar com qual carta?', t.cartas.map((c: string) => opAve(c)), t.cartas);
    jog(ctx.G, p).mao.push(resp);
    ctx.G.descarte.push(...t.cartas.filter((c: string) => c !== resp));
  },
  outra: ({ G }, p, _id, [hab], _t, resp) => {
    const j = jog(G, p);
    const pode = j.mao.filter((c) => habitatsPossiveis(j, c).includes(hab as Hab));
    if (!pode.length) return;
    if (!resp) return pergunta(p, 'mao', `Jogar outra ave no(a) ${NOME_HAB[hab as Hab]}?`, [...pode.map((c) => opAve(c)), PULAR], pode);
    if (resp !== 'pular') antes(G, { t: 'jogar', p, ave: resp, hab });
  },
  bandeja: ({ G }, p) => { jog(G, p).mao.push(...G.bandeja.splice(0)); },
};

export function executarPoder(ctx: Ctx, t: Tarefa, resp?: string) {
  const { tipo, args } = partesPoder(ave(t.ave).poder);
  return PODERES[tipo](ctx, t.p, t.ave, args, t, resp);
}

export const rosa: Passo = (ctx, t, resp) => {
  const { G } = ctx;
  const j = jog(G, t.p);
  const v = vivo(G, t.p, t.ave);
  const { tipo, args } = partesPoder(ave(t.ave).poder);
  if (!v || j.rosaUsada.includes(t.ave)) return;
  if (tipo === 'ovos' && !todasVagas(j).some((x) => x.ave !== t.ave && comNinho(x.ave, args[0]) && espaco(x) > 0)) return;
  if (tipo === 'tuck' && args[0] === 'mao' && !j.mao.length) return;
  if (tipo === 'tuck' && args[0] === 'mao' && (!resp || resp !== 'pular')) {
    if (!resp) return pergunta(t.p, 'mao', `Juntar qual carta sob ${ave(t.ave).nome}?`, [...j.mao.map((c) => opAve(c)), PULAR], [...j.mao]);
    if (tirar(j.mao, resp)) { v.sob++; j.rosaUsada.push(t.ave); gatilho(G, t.p, 'tuck'); }
    return;
  }
  if (!resp) return pergunta(t.p, 'sim', `Usar o poder de ${ave(t.ave).nome}?`, [{ id: 'sim', txt: 'Usar' }, PULAR]);
  if (resp === 'pular') return;
  j.rosaUsada.push(t.ave);
  anota(G, `${nomeDe(t.p)} usou ${ave(t.ave).nome}.`);
  if (tipo === 'joga') j.comida[args[1] as Comida]++;
  else if (tipo === 'ovos') antes(G, { t: 'ovo', p: t.p, ninho: args[0], excluir: t.ave });
  else if (tipo === 'predador') antes(G, { t: 'dado', p: t.p });
  else if (tipo === 'comida') v.guardada++;
  else if (tipo === 'tuck' && puxar(ctx)) { v.sob++; gatilho(G, t.p, 'tuck'); }
};
