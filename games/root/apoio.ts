// Apoio dos testes: mesa já preparada e cartas/itens sob medida.
import { expect } from 'vitest';
import { jogada, montar, type Acao, type Args, type Resposta } from './game';
import { CARTA, type ItemMochila, type J, type Rnd } from './estado';
import type { Faccao } from './tabuleiro';
import type { Item } from './cartas';

export const semente = (s: number) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const rndDe = (r: () => number): Rnd => ({
  Die: (n) => 1 + Math.floor(r() * n),
  Shuffle: (a) => {
    const b = [...a];
    for (let i = b.length - 1; i > 0; i--) {
      const k = Math.floor(r() * (i + 1));
      [b[i], b[k]] = [b[k], b[i]];
    }
    return b;
  },
});

export function mesa(faccoes: Faccao[], vez: Faccao = faccoes[0], personagem = 'ladrao') {
  const ordem = faccoes.map((_, i) => String(i));
  const G = montar(ordem, rndDe(semente(1)), { faccoes });
  const j: J = { G, rnd: rndDe(semente(2)) };
  const pid = (f: Faccao) => String(faccoes.indexOf(f));
  G.primeiro = pid(vez);
  const preparo: Record<string, Resposta> = {
    prepMarquesa: { canto: 1, serraria: 1, oficina: 5, recrutador: 2 },
    prepAguias: { lider: 'despota', canto: 12 },
    prepMalandro: { personagem, floresta: 0 },
    prepCorvos: { clareiras: [2, 6, 11] },
  };
  while (G.pendente.length) expect(jogada(j, G.pendente[0].quem, { responder: preparo[G.pendente[0].tipo] })).toBe(true);
  const faz = (f: Faccao, acao: Acao, args?: Args) => jogada(j, pid(f), { acao, args });
  const resp = (f: Faccao, r: Resposta = {}) => jogada(j, pid(f), { responder: r });
  return { G, j, pid, faz, resp, de: (f: Faccao) => G.jogadores[pid(f)] };
}

export const num = (id: string, copia = 0) => CARTA.map((c, n) => (c?.id === id ? n : -1)).filter((n) => n >= 0)[copia];

type M = ReturnType<typeof mesa>;
function tirar({ G }: M, n: number) {
  for (const lista of [G.baralho, G.descarte, G.disponiveis, G.apoiadores,
    ...G.ordem.map((p) => G.jogadores[p].mao), ...G.ordem.map((p) => G.jogadores[p].area)]) {
    const k = lista.indexOf(n);
    if (k >= 0) lista.splice(k, 1);
  }
  return n;
}
export const dar = (m: M, f: Faccao, id: string, copia = 0) => {
  const n = tirar(m, num(id, copia));
  m.de(f).mao.push(n);
  return n;
};
export const emJogo = (m: M, f: Faccao, id: string, copia = 0) => {
  const n = tirar(m, num(id, copia));
  m.de(f).area.push(n);
  return n;
};
export const itens = (...t: Item[]): ItemMochila[] => t.map((tipo) => ({ tipo, virado: false, danificado: false }));
