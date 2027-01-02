// Gera estados de meio e fim de partida para o conferir.mjs, com os robôs dos testes.
// Uso: SAIDA=<pasta> npx vitest run -c tools/celular/estados.config.ts <arquivo>
//   arquivos: games/<jogo>/partida.test.ts, games/bang/p-base.test.ts, tools/celular/estados.robos.ts (bangduel, nimmt, wingspan, masmorra).
//   Para o Root: ... games/root/partida.test.ts -t "marquesa.aguias.alianca.malandro: sem".
//   O teste "falha" com "estados prontos": é o esperado, ele para depois de gravar.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { vi } from 'vitest';

const FIM = 'estados prontos';

vi.mock('../../games/_teste/util', async (original) => {
  const u = await original<typeof import('../../games/_teste/util')>();
  return {
    ...u,
    jogar: (cfg: any) => {
      const { salvar } = (globalThis as any).__estados;
      const id = cfg.game.name;
      for (const n of mesas(id)) salvar(id, n, rodar(u, cfg, n));
      throw new Error(FIM);
    },
  };
});

// O Root não joga pelo `jogar`: guarda o G a cada jogada aceita da primeira partida aleatória.
vi.mock('../../games/root/game', async (original) => {
  const r = await original<typeof import('../../games/root/game')>();
  const u = await vi.importActual<typeof import('../../games/_teste/util')>('../../games/_teste/util');
  let J: unknown;
  const Gs: any[] = [];
  return {
    ...r,
    jogada: (j: any, p: string, m: any) => {
      // Partida que não acabou não serve de "fim": tenta a próxima semente.
      if (J && j !== J && !Gs[Gs.length - 1].vencedor) { J = undefined; Gs.length = 0; }
      if (J && j !== J) {
        const base = u.mesa(r.RootGame, j.G.ordem.length > 0 ? Gs[0].ordem.length : 4, 'x').inicial;
        const estados = Gs.map((g) => ({ ...base, G: g, ctx: { ...base.ctx, gameover: r.RootGame.endIf!({ G: g } as any) } }));
        (globalThis as any).__estados.salvar('root', Gs[0].ordem.length, escolher(u, estados));
        throw new Error(FIM);
      }
      const ok = (r.jogada as any)(j, p, m);
      if (ok) { J = j; Gs.push(structuredClone(j.G)); }
      return ok;
    },
  };
});

const MAX_PADRAO: Record<string, number> = { 'exploding-kittens': 5, saboteur: 10 };
export function mesas(id: string): number[] {
  const s = readFileSync(join(process.cwd(), 'games', id, 'meta.ts'), 'utf8');
  const min = Number(/minPlayers:\s*(\d+)/.exec(s)?.[1] ?? 2);
  const max = MAX_PADRAO[id] ?? Number(/maxPlayers:\s*(\d+)/.exec(s)?.[1] ?? min);
  return [...new Set([Math.min(max, Math.max(min, 4)), max])];
}

/** Do meio: o assento 0 age (`meio`) e o assento 0 espera (`fora`). */
function escolher(u: any, estados: any[]) {
  const meio = Math.floor(estados.length / 2);
  const perto = (f: (s: any) => boolean) => {
    for (let d = 0; d < estados.length; d++) for (const s of [estados[meio + d], estados[meio - d]]) if (s && !s.ctx.gameover && f(s)) return s;
  };
  const limpo = (s: any) => s && { ...s, deltalog: undefined, _undo: [], _redo: [] };
  return {
    meio: limpo(perto((s) => u.ativos(s.ctx).includes('0'))),
    fora: limpo(perto((s) => !u.ativos(s.ctx).includes('0'))),
    fim: limpo(estados[estados.length - 1]),
  };
}

export function rodar(u: any, cfg: any, n: number) {
  const m = u.mesa(cfg.game, n, `cel-${n}`, cfg.setup);
  const r = u.rng(`cel-${n}`);
  let s = m.inicial;
  const estados = [s];
  while (!s.ctx.gameover && !cfg.parar?.(s.G, s.ctx) && estados.length < (cfg.limite ?? 3000)) {
    const porJog = u.ativos(s.ctx).map((p: string) => [p, cfg.candidatos(s.G, s.ctx, p, r)] as const);
    const camadas = Math.max(0, ...porJog.map(([, c]: any) => c.length));
    let feito = false;
    for (let i = 0; i < camadas && !feito; i++) {
      for (const [p, c] of r.mistura(porJog.flatMap(([p, cs]: any) => (cs[i] ?? []).map((c: any) => [p, c])))) {
        const res = m.mover(s, p, c);
        if (!res.ok) continue;
        s = res.s;
        estados.push(s);
        feito = true;
        break;
      }
    }
    if (!feito) break;
  }
  return escolher(u, estados);
}

(globalThis as any).__estados = {
  salvar(id: string, n: number, e: unknown) {
    mkdirSync(process.env.SAIDA!, { recursive: true });
    writeFileSync(join(process.env.SAIDA!, `${id}-${n}.json`), JSON.stringify(e));
  },
};
