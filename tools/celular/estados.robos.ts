// Robôs curtos dos jogos cujos testes não usam `jogar`.
import { it } from 'vitest';
import * as u from '../../games/_teste/util';
import { BangDuelGame } from '../../games/bangduel/game';
import * as BD from '../../games/bangduel/game';
import { HEROIS } from '../../games/masmorra/dados';
import { MasmorraGame } from '../../games/masmorra/game';
import { NimmtGame } from '../../games/nimmt/game';
import { WingspanGame } from '../../games/wingspan/game';
import { mesas, rodar } from './estados.setup';

const ROBOS: Record<string, any> = {
  bangduel: { game: BangDuelGame, candidatos: (G: any, _c: any, p: string) => {
    const l = BD.jogadas(G, p);
    return [l.filter((a: any) => a.k !== 'fim').map((a: any) => ['agir', a.k]), l.map((a: any) => ['agir', a.k])];
  } },
  nimmt: { game: NimmtGame, candidatos: (G: any, _c: any, p: string) => [G.escolhendo !== null ? [['pegar', 0]] : (G.maos[p] ?? []).map((c: number) => ['escolher', c])] },
  wingspan: { game: WingspanGame, candidatos: (G: any, _c: any, p: string) => {
    const j = G.jogadores[p];
    if (G.montando) return [j.inicial ? [['montar', j.mao.slice(0, 3), ['i', 's', 'p'], j.inicial.bonus[0]]] : []];
    const ops = G.pergunta?.p === p ? G.pergunta.opcoes : [];
    return [ops.filter((o: any) => o.id.startsWith('jogar:')).map((o: any) => ['escolher', o.id]), ops.map((o: any) => ['escolher', o.id])];
  } },
  masmorra: { game: MasmorraGame, limite: 400, parar: (G: any) => G.fase === 'vitoria' || G.fase === 'derrota' || G.fase === 'fim', candidatos: (G: any, ctx: any, p: string) => {
    const j = G.jogadores[p];
    if (G.fase === 'espera') return [j.heroi ? [] : HEROIS.map((h) => ['escolher', h.id]), [['comecar']]];
    const outros = ctx.playOrder.filter((q: string) => q !== p);
    return [j.mao.flatMap((c: any) => [['jogar', c.id, G.n], ['jogar', c.id, G.n, [outros[0]]], ['jogar', c.id, G.n, [p, outros[0]]]]), [['resolver', G.n]]];
  } },
};

it('estados dos robôs', () => {
  for (const [id, cfg] of Object.entries(ROBOS)) {
    if (process.env.JOGO && !process.env.JOGO.split(',').includes(id)) continue;
    for (const n of mesas(id)) {
      const e: any = rodar(u, cfg, n);
      // O relógio da masmorra não pode estourar enquanto a página é medida.
      if (id === 'masmorra') for (const s of [e.meio, e.fora]) if (s) s.G = { ...s.G, fim: Date.now() + 36e5, eventoAte: s.G.eventoAte && Date.now() + 36e5 };
      (globalThis as any).__estados.salvar(id, n, e);
    }
  }
});
