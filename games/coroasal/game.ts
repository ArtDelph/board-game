import type { Game } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { meta } from './meta';
import { SECOES, ITENS, type Item, type Opcao } from './historia';

export type Atributo = 'hab' | 'ene' | 'sorte';
export interface Heroi { hab: number; habMax: number; ene: number; eneMax: number; sorte: number; sorteMax: number; ouro: number; prov: number; pocao: Atributo | null; doses: number; itens: Item[] }
export interface Combate { indice: number; ene: number; rodada: number; /** Último golpe ainda pode ser ajustado pela sorte. */ golpe: 'deu' | 'levou' | null }
export interface CoroaSalState {
  heroi: Heroi | null;
  secao: number;
  combate: Combate | null;
  /** Últimos acontecimentos (dados, ferimentos, achados). */
  log: string[];
  resultado: 'vitoria' | 'derrota' | null;
}

const PROVISAO = 4;
const anotar = (G: CoroaSalState, t: string) => { G.log = [...G.log, t].slice(-6); };
const limitar = (v: number, max: number) => Math.max(0, Math.min(max, v));

/** Motivo de a opção estar bloqueada, ou null se pode escolher. */
export function bloqueio(h: Heroi, o: Opcao): string | null {
  if (o.precisa && !h.itens.includes(o.precisa)) return `precisa de ${ITENS[o.precisa]}`;
  if (o.ouro && h.ouro < o.ouro) return 'faltam moedas';
  if (o.prov && h.prov < o.prov) return 'sem provisões';
  return null;
}

function morrer(G: CoroaSalState) {
  if (G.heroi!.ene > 0) return false;
  G.resultado = 'derrota';
  G.combate = null;
  anotar(G, 'Sua energia acabou.');
  return true;
}

function entrar(G: CoroaSalState, n: number) {
  const s = SECOES[n];
  const h = G.heroi!;
  G.secao = n;
  G.combate = null;
  const g = s.ganha;
  if (g) {
    if (g.item && !h.itens.includes(g.item)) {
      h.itens.push(g.item);
      if (g.item === 'arpao') { h.hab += 1; h.habMax += 1; }
      anotar(G, `Você ganhou: ${ITENS[g.item]}.`);
    }
    if (g.ouro) { h.ouro += g.ouro; anotar(G, `+${g.ouro} moedas.`); }
    if (g.prov) { h.prov = Math.max(0, h.prov + g.prov); anotar(G, `${g.prov > 0 ? '+' : ''}${g.prov} provisão.`); }
    if (g.sorte) h.sorte = limitar(h.sorte + g.sorte, h.sorteMax);
    if (g.ene) { h.ene = limitar(h.ene + g.ene, h.eneMax); anotar(G, `${g.ene > 0 ? '+' : ''}${g.ene} de energia.`); }
    if (morrer(G)) return;
  }
  if (s.combate) G.combate = { indice: 0, ene: s.combate.inimigos[0].ene, rodada: 0, golpe: null };
  if (s.fim) G.resultado = s.fim;
}

export const CoroaSalGame: Game<CoroaSalState> = {
  name: meta.id,
  minPlayers: 1,
  maxPlayers: 1,
  setup: () => ({ heroi: null, secao: 1, combate: null, log: [], resultado: null }),

  moves: {
    /** Rola a ficha e escolhe a poção. */
    criar: ({ G, random }, pocao: Atributo) => {
      if (G.heroi || !['hab', 'ene', 'sorte'].includes(pocao)) return INVALID_MOVE;
      const hab = random.D6() + 6, ene = random.D6() + random.D6() + 12, sorte = random.D6() + 6;
      G.heroi = { hab, habMax: hab, ene, eneMax: ene, sorte, sorteMax: sorte, ouro: 8, prov: 10, pocao, doses: 2, itens: [] };
      anotar(G, `Ficha: Habilidade ${hab}, Energia ${ene}, Sorte ${sorte}.`);
      entrar(G, 1);
    },

    escolher: ({ G }, i: number) => {
      const h = G.heroi;
      const o = SECOES[G.secao].opcoes?.[i];
      if (!h || G.resultado || !o || bloqueio(h, o)) return INVALID_MOVE;
      h.ouro -= o.ouro ?? 0;
      h.prov -= o.prov ?? 0;
      entrar(G, o.para);
    },

    /** Teste de Sorte ou Habilidade da seção: 2 dados menores ou iguais ao atributo. */
    testar: ({ G, random }) => {
      const t = SECOES[G.secao].teste;
      const h = G.heroi;
      if (!h || G.resultado || !t) return INVALID_MOVE;
      const d = random.D6() + random.D6();
      const passou = d <= h[t.tipo];
      anotar(G, `Teste de ${t.tipo === 'sorte' ? 'Sorte' : 'Habilidade'}: ${d} contra ${h[t.tipo]}, ${passou ? 'passou' : 'falhou'}.`);
      if (t.tipo === 'sorte') h.sorte = Math.max(0, h.sorte - 1);
      entrar(G, passou ? t.ok : t.falha);
    },

    atacar: ({ G, random }) => {
      const c = G.combate;
      const h = G.heroi;
      const s = SECOES[G.secao].combate;
      if (!h || G.resultado || !c || !s) return INVALID_MOVE;
      if (h.ene <= 0) return INVALID_MOVE;
      const inimigo = s.inimigos[c.indice];
      const meu = random.D6() + random.D6() + h.hab;
      const dele = random.D6() + random.D6() + inimigo.hab;
      c.rodada += 1;
      if (meu === dele) { c.golpe = null; anotar(G, `Rodada ${c.rodada}: ${meu} a ${dele}, ninguém acerta.`); return; }
      if (meu > dele) {
        c.golpe = 'deu';
        c.ene = Math.max(0, c.ene - 2);
        anotar(G, `Rodada ${c.rodada}: ${meu} a ${dele}, você acerta (-2).`);
        if (c.ene === 0) proximo(G);
        return;
      }
      c.golpe = 'levou';
      h.ene -= 2;
      anotar(G, `Rodada ${c.rodada}: ${meu} a ${dele}, você é ferido (-2).`);
      // Como nos livros: com a Energia em 0, ainda dá para tentar a sorte antes de cair.
      if (h.ene < 0 || h.sorte <= 0) morrer(G);
    },

    /** Sorte no golpe: ao acertar, +2 de dano (azar: -1); ao ser ferido, recupera 1 (azar: perde mais 1). */
    sorteCombate: ({ G, random }) => {
      const c = G.combate;
      const h = G.heroi;
      if (!h || G.resultado || !c?.golpe || h.sorte <= 0) return INVALID_MOVE;
      const d = random.D6() + random.D6();
      const passou = d <= h.sorte;
      h.sorte -= 1;
      const golpe = c.golpe;
      c.golpe = null;
      anotar(G, `Sorte no golpe: ${d}, ${passou ? 'a favor' : 'contra'}.`);
      if (golpe === 'deu') {
        const max = SECOES[G.secao].combate!.inimigos[c.indice].ene;
        c.ene = Math.max(0, Math.min(max, c.ene + (passou ? -2 : 1)));
        if (c.ene === 0) proximo(G);
      } else {
        h.ene = limitar(h.ene + (passou ? 1 : -1), h.eneMax);
        morrer(G);
      }
    },

    /** Desistir do último teste de sorte depois de um golpe fatal. */
    render: ({ G }) => {
      if (!G.heroi || G.resultado || G.heroi.ene > 0) return INVALID_MOVE;
      morrer(G);
    },

    fugir: ({ G }) => {
      const s = SECOES[G.secao].combate;
      const h = G.heroi;
      if (!h || G.resultado || !G.combate || s?.foge == null || h.ene <= 0) return INVALID_MOVE;
      h.ene = Math.max(0, h.ene - 2);
      anotar(G, 'Você foge e leva um golpe nas costas (-2).');
      if (!morrer(G)) entrar(G, s.foge);
    },

    comer: ({ G }) => {
      const h = G.heroi;
      if (!h || G.resultado || G.combate || h.prov <= 0 || h.ene >= h.eneMax) return INVALID_MOVE;
      h.prov -= 1;
      h.ene = limitar(h.ene + PROVISAO, h.eneMax);
      anotar(G, 'Você come uma provisão.');
    },

    beber: ({ G }) => {
      const h = G.heroi;
      if (!h || G.resultado || !h.pocao || h.doses <= 0 || h.ene <= 0) return INVALID_MOVE;
      // A poção de Sorte também aumenta a Sorte inicial em 1.
      if (h.pocao === 'sorte') h.sorteMax += 1;
      h[h.pocao] = h[`${h.pocao}Max`];
      h.doses -= 1;
      if (!h.doses) h.pocao = null;
      anotar(G, 'Você bebe a poção.');
    },
  },

  endIf: ({ G }) => (G.resultado ? { vencedores: G.resultado === 'vitoria' ? ['0'] : [] } : undefined),
};

/** Inimigo caiu: o próximo entra, ou o combate acaba. */
function proximo(G: CoroaSalState) {
  const s = SECOES[G.secao].combate!;
  const c = G.combate!;
  anotar(G, `${s.inimigos[c.indice].nome} cai.`);
  const i = c.indice + 1;
  if (i < s.inimigos.length) G.combate = { indice: i, ene: s.inimigos[i].ene, rodada: 0, golpe: null };
  else entrar(G, s.vence);
}
