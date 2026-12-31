// Poderes do pacote Asia. Vizinhas = acima, abaixo e ao lado no mapa.
import { comNinho, espaco, jog, vagaDe } from './apoio';
import type { Ctx } from './apoio';
import { PODERES } from './poderes';
import { HABS } from './tipos';
import type { Jogador } from './tipos';

/** Maior conjunto de aves ligadas (lado ou cima/baixo) com o ninho pedido. */
export function maiorGrupo(j: Jogador, ninho: string): string[] {
  const vistas = new Set<string>();
  let melhor: string[] = [];
  const visita = (h: number, i: number, grupo: string[]) => {
    const v = j.mapa[HABS[h]]?.[i];
    if (!v || vistas.has(v.ave) || !comNinho(v.ave, ninho)) return;
    vistas.add(v.ave);
    grupo.push(v.ave);
    for (const [dh, di] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) visita(h + dh, i + di, grupo);
  };
  HABS.forEach((_, h) => {
    for (let i = 0; i < 5; i++) {
      const grupo: string[] = [];
      visita(h, i, grupo);
      if (grupo.length > melhor.length) melhor = grupo;
    }
  });
  return melhor;
}

const poeOvo = (j: Jogador, id: string) => {
  const v = vagaDe(j, id)?.v;
  if (v && espaco(v) > 0) v.ovos++;
};

Object.assign(PODERES, {
  ovoColuna: ({ G }: Ctx, p: string, id: string) => {
    const j = jog(G, p);
    const onde = vagaDe(j, id);
    if (!onde) return;
    for (const h of HABS) if (h !== onde.hab && j.mapa[h][onde.i]) poeOvo(j, j.mapa[h][onde.i].ave);
  },
  grupoNinho: ({ G }: Ctx, p: string, _id: string, [ninho]: string[]) => {
    for (const a of maiorGrupo(jog(G, p), ninho)) poeOvo(jog(G, p), a);
  },
});
