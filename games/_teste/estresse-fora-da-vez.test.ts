// Jogada boa feita por quem não pode, nos jogos em que todos ficam ativos.
import { expect, it } from 'vitest';
import { cena } from './util';
it('fora da vez', async () => {
  const load = async (id: string) => Object.values(await import(`../${id}/game`) as any).find((v: any) => v?.moves && v?.setup) as any;
  const out: string[] = [];
  const nao = (nome: string, ok: boolean) => { if (ok) out.push(nome); };
  { const c = cena(await load('arraial'), 3, (g) => { g.fase = 'rolar'; }); nao('arraial rolar', c.j('1','rolar'));
    const d = cena(await load('arraial'), 3, (g) => { g.fase = 'agir'; g.oferta = { da:[1,0,0,0,0], quer:[0,1,0,0,0], n:1, resp:{'2':true} }; g.maos={'0':[0],'1':[],'2':[1]}; });
    for (const m of [['passar'],['cancelar'],['fechar','2']]) nao('arraial '+m[0], d.j('1', ...m)); }
  { const c = cena(await load('igarape'), 3); const p = c.ctx.playOrder.find((q: string) => q !== c.G.vez); nao('igarape jogar', c.j(p,'jogar',c.G.maos[p][0])); }
  { const c = cena(await load('pistaunica'), 4); c.j('0','comecar'); const a = c.G.adivinhador; nao('pu pistas', c.j(a,'pistas',['zzqx']));
    for (const p of c.ctx.playOrder) if (p!==a) c.j(p,'pistas',['uniq'+p]); nao('pu liberar', c.j(a,'liberar')); c.j('1','liberar'); nao('pu palpitar', c.j('1','palpitar','x')); nao('pu passar', c.j('1','passar')); c.j(a,'palpitar','zzzz'); nao('pu julgar', c.j(a,'julgar',true)); }
  { const c = cena(await load('termometro'), 4); c.j('0','comecar'); const g = c.G.guia; nao('t dica', c.j('1','dica','pastel')); c.j(g,'dica','pastel'); nao('t travar', c.j(g,'travar',10)); nao('t travar rival', c.j('1','travar',10)); c.j('2','travar',10); nao('t apostar', c.j('2','apostar','mais')); }
  { const c = cena(await load('quitutes'), 3); nao('quitutes', c.j('0','escolher',c.G.maos['1'][0])); }
  expect(out).toEqual([]);
});
