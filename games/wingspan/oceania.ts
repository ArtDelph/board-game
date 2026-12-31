// Poderes de fim de jogo (pacote Oceania).
import { espaco, jog, puxar, vagaDe } from './apoio';
import type { Ctx } from './apoio';
import { bonus } from './objetivos';
import { PODERES, PULAR, gatilho, pergunta } from './poderes';
import type { Comida, Estado, Hab } from './tipos';

const vivo = (G: Estado, p: string, id: string) => vagaDe(jog(G, p), id)?.v;

Object.assign(PODERES, {
  ovoFileira: ({ G }: Ctx, p: string, id: string) => {
    const hab = vagaDe(jog(G, p), id)?.hab;
    if (hab) for (const v of jog(G, p).mapa[hab]) if (espaco(v) > 0) v.ovos++;
  },
  ovoPorPar: ({ G }: Ctx, p: string, id: string, [hab]: string[]) => {
    const v = vivo(G, p, id);
    if (v) v.ovos += Math.min(espaco(v), Math.floor(jog(G, p).mapa[hab as Hab].reduce((s, x) => s + x.ovos, 0) / 2));
  },
  tuckFileira: (ctx: Ctx, p: string, id: string) => {
    const onde = vagaDe(jog(ctx.G, p), id);
    if (onde) for (const _ of jog(ctx.G, p).mapa[onde.hab]) if (puxar(ctx)) onde.v.sob++;
    gatilho(ctx.G, p, 'tuck');
  },
  guardaAte: ({ G }: Ctx, p: string, id: string, [c, max]: string[]) => {
    const j = jog(G, p);
    const v = vivo(G, p, id);
    const n = Math.min(+max, j.comida[c as Comida]);
    if (!v || !n) return;
    j.comida[c as Comida] -= n;
    v.guardada += n;
  },
  bonus4: ({ G }: Ctx, p: string, _id: string, _a: string[], t: any, resp?: string) => {
    if (!t.opcoes) {
      t.opcoes = G.baralhoBonus.splice(0, 4);
      if (!t.opcoes.length) return;
    }
    if (!resp) return pergunta(p, 'bonus', 'Ficar com qual bônus?', [...t.opcoes.map((b: string) => ({ id: b, txt: `${bonus(b).nome}: ${bonus(b).desc}` })), PULAR]);
    if (resp !== 'pular') jog(G, p).bonus.push(resp);
    G.baralhoBonus.push(...t.opcoes.filter((b: string) => b !== resp));
  },
});
