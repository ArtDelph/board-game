// Argumentos inválidos jogados no meio da partida (o `malformados` do util só vê o estado inicial).
import type { Rng } from './util';

const LIXO = [[null], [{}], [1.5], [999], ['__proto__'], [[]]];
/** `jogadas`: só as que exigem argumento. `semTexto`: onde qualquer string é texto válido. */
export const lixo = (jogadas: string[], semTexto: string[] = [], proibido: Record<string, string> = {}) =>
  (_G: any, ctx: any, r: Rng): [string, ...any[]][] => {
    const nome = jogadas[r.int(jogadas.length)];
    const ok = LIXO.filter((a) => !(semTexto.includes(nome) && typeof a[0] === 'string') && proibido[nome] !== JSON.stringify(a));
    return [[ctx.playOrder[r.int(ctx.numPlayers)], nome, ...ok[r.int(ok.length)]]];
  };
export const SEMENTES = ['a', 'b', 'c', 'd', 'e', 'f'];
