// Poderes do pacote Europa.
import { anota, antes, espaco, habitatsPossiveis, jog, nomeDe, ocupadas, puxar, rende, rolar, tirar, vagaDe, faces, gastar } from './apoio';
import type { Ctx } from './apoio';
import { ave } from './cartas';
import { PODERES, PULAR, gatilho, opAve, pergunta } from './poderes';
import { AUTOMA, NOME_COMIDA, NOME_HAB } from './tipos';
import type { Comida, Estado, Hab } from './tipos';

const vivo = (G: Estado, p: string, id: string) => vagaDe(jog(G, p), id)?.v;
/** Itens do Rival = cubos dele sobre a meta da rodada. */
const doRival = (G: Estado) => G.automa?.cubosMeta ?? 0;

/** Juntar carta sob uma ave dispara os poderes "entre turnos" de quem espera por isso. */
export const juntou = (G: Estado, p: string) => gatilho(G, p, 'tuck', []);

const poe = (ctx: Ctx, p: string, id: string, carta: string | undefined) => {
  const v = vivo(ctx.G, p, id);
  if (!v || !carta) return false;
  v.sob++;
  return true;
};

Object.assign(PODERES, {
  descTuck: (ctx: Ctx, p: string, id: string, [max]: string[], t: any, resp?: string) => {
    const j = jog(ctx.G, p);
    t.feitas = t.feitas ?? 0;
    if (resp === 'pular') return;
    if (resp) {
      j.comida[resp as Comida]--;
      gastar(ctx.G, p, resp, vagaDe(j, id)?.hab);
      if (poe(ctx, p, id, puxar(ctx))) { t.feitas++; juntou(ctx.G, p); }
    }
    const tem = (Object.keys(j.comida) as Comida[]).filter((c) => j.comida[c] > 0);
    if (t.feitas >= +max || !tem.length) return;
    return pergunta(p, 'comida', `Descartar alimento para juntar 1 carta (${t.feitas}/${max})`, [...tem.map((c) => ({ id: c, txt: NOME_COMIDA[c] })), PULAR]);
  },
  tuckVarios: (ctx: Ctx, p: string, id: string, [max]: string[], t: any, resp?: string) => {
    const j = jog(ctx.G, p);
    const hab = vagaDe(j, id)?.hab;
    if (!hab) return;
    t.feitas = t.feitas ?? [];
    if (resp && resp !== 'pular') {
      const [alvo, carta] = resp.split('|');
      if (tirar(j.mao, carta)) { vivo(ctx.G, p, alvo)!.sob++; t.feitas.push(alvo); juntou(ctx.G, p); }
    }
    const alvos = j.mapa[hab].filter((v) => !t.feitas.includes(v.ave));
    if (resp !== 'pular' && t.feitas.length < +max && alvos.length && j.mao.length) {
      const ops = alvos.flatMap((v) => j.mao.map((c) => ({ id: `${v.ave}|${c}`, txt: `${ave(c).nome} sob ${ave(v.ave).nome}` })));
      return pergunta(p, 'juntar', `Juntar 1 carta sob até ${max} aves desta fileira`, [...ops, PULAR]);
    }
    if (t.feitas.length) antes(ctx.G, { t: 'carta', p });
  },
  tuckAte: (ctx: Ctx, p: string, id: string, [max]: string[], t: any, resp?: string) => {
    const j = jog(ctx.G, p);
    t.feitas = t.feitas ?? 0;
    if (resp && resp !== 'pular' && tirar(j.mao, resp)) { vivo(ctx.G, p, id)!.sob++; t.feitas++; juntou(ctx.G, p); }
    if (resp !== 'pular' && t.feitas < +max && j.mao.length) {
      return pergunta(p, 'mao', `Juntar até ${max} cartas (e comprar a mesma quantidade)`, [...j.mao.map((c) => opAve(c)), PULAR], [...j.mao]);
    }
    antes(ctx.G, ...Array.from({ length: t.feitas }, () => ({ t: 'carta', p })));
  },
  acoes: (ctx: Ctx, p: string, id: string, [hab]: string[], _t: any, resp?: string) => {
    const { G } = ctx;
    const quem = G.automa ? [p, AUTOMA] : G.ordem;
    if (!resp) return pergunta(p, 'jogador', `Contar as ações de ${NOME_HAB[hab as Hab]} de quem?`, quem.map((q) => ({ id: q, txt: `${nomeDe(q)} (${q === AUTOMA ? doRival(G) : jog(G, q).acoes[hab as Hab]})` })));
    const n = resp === AUTOMA ? doRival(G) : jog(G, resp).acoes[hab as Hab];
    const v = vivo(G, p, id);
    if (!v) return;
    if (hab === 'c') v.ovos += Math.min(n, espaco(v));
    else for (let i = 0; i < n; i++) if (puxar(ctx)) v.sob++;
    if (hab !== 'c' && n) juntou(G, p);
  },
  roubar: ({ G }: Ctx, p: string, id: string, [c]: string[], _t: any, resp?: string) => {
    const vitimas = G.ordem.filter((q) => q !== p && jog(G, q).comida[c as Comida] > 0);
    if (G.automa && doRival(G) > 0) vitimas.push(AUTOMA);
    if (!vitimas.length) return;
    if (!resp) return pergunta(p, 'jogador', `Tirar 1 ${NOME_COMIDA[c as Comida]} de quem? Essa pessoa pega 1 dado.`, [...vitimas.map((q) => ({ id: q, txt: nomeDe(q) })), PULAR]);
    if (resp === 'pular') return;
    if (resp !== AUTOMA) { jog(G, resp).comida[c as Comida]--; antes(G, { t: 'dado', p: resp }); }
    jog(G, p).comida[c as Comida]++;
    anota(G, `${nomeDe(p)} tirou 1 ${NOME_COMIDA[c as Comida]} de ${nomeDe(resp)} com ${ave(id).nome}.`);
  },
  reiniciaCom: (ctx: Ctx, p: string, _id: string, [c]: string[]) => {
    rolar(ctx);
    const d = ctx.G.comedouro.find((x) => rende(x, c));
    if (!d) return;
    ctx.G.comedouro.splice(ctx.G.comedouro.indexOf(d), 1);
    ctx.G.fora.push(d);
    jog(ctx.G, p).comida[c as Comida]++;
  },
  reiniciaTudo: (ctx: Ctx, p: string, id: string, args: string[], t: any) => { rolar(ctx); return PODERES.tudo(ctx, p, id, args, t); },
  cacaTodos: ({ G, r }: Ctx, p: string, id: string, [c]: string[]) => {
    if (!G.fora.length) return;
    const f = faces(G);
    G.fora = G.fora.map(() => f[r.D6() - 1]);
    const n = G.fora.filter((d) => rende(d, c)).length;
    const v = vivo(G, p, id);
    if (v && n) { v.guardada += n; gatilho(G, p, 'predador'); }
  },
  compraVazias: (ctx: Ctx, p: string, id: string, _a: string[], t: any, resp?: string) => {
    if (!t.cartas) {
      const hab = vagaDe(jog(ctx.G, p), id)?.hab;
      if (!hab) return;
      t.cartas = Array.from({ length: 5 - ocupadas(jog(ctx.G, p).mapa[hab]) }, () => puxar(ctx)).filter(Boolean);
      if (!t.cartas.length) return;
    }
    if (!resp) return pergunta(p, 'carta', 'Ficar com qual carta?', t.cartas.map((c: string) => opAve(c)), t.cartas);
    jog(ctx.G, p).mao.push(resp);
    ctx.G.descarte.push(...t.cartas.filter((c: string) => c !== resp));
  },
  compraJunta: (ctx: Ctx, p: string, id: string, _a: string[], t: any, resp?: string) => {
    if (!t.cartas) {
      t.cartas = [puxar(ctx), puxar(ctx)].filter(Boolean);
      if (!t.cartas.length) return;
    }
    if (!resp) return pergunta(p, 'carta', 'Qual carta vai sob a ave? A outra fica na mão.', t.cartas.map((c: string) => opAve(c)), t.cartas);
    if (poe(ctx, p, id, resp)) juntou(ctx.G, p);
    jog(ctx.G, p).mao.push(...t.cartas.filter((c: string) => c !== resp));
  },
  bonusDado: (ctx: Ctx, p: string, id: string, _a: string[], t: any, resp?: string) => {
    const q = PODERES.bonus(ctx, p, id, [], t, resp);
    if (q) return q;
    antes(ctx.G, { t: 'dado', p });
  },
  bonusOvo: (ctx: Ctx, p: string, id: string, _a: string[], t: any, resp?: string) => {
    const q = PODERES.bonus(ctx, p, id, [], t, resp);
    if (q) return q;
    antes(ctx.G, { t: 'ovo', p });
  },
  maisAve: ({ G }: Ctx, p: string, _id: string, _a: string[], _t: any, resp?: string) => {
    const j = jog(G, p);
    if (!j.acoes.f || !j.acoes.c || !j.acoes.a || !j.acoes.j) return;
    const ops = j.mao.flatMap((c) => habitatsPossiveis(j, c).map((h) => ({ id: `${c}:${h}`, txt: `${ave(c).nome} → ${NOME_HAB[h]}` })));
    if (!ops.length) return;
    if (!resp) return pergunta(p, 'jogarOutra', 'Você fez as 4 ações: jogar mais uma ave?', [...ops, PULAR]);
    if (resp === 'pular') return;
    const [carta, hab] = resp.split(':');
    antes(G, { t: 'jogar', p, ave: carta, hab });
  },
});
