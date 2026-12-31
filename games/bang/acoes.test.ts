// A tela desenha o que `acoes` devolve: quem esta sendo esperado sempre tem o que fazer,
// e um formulario preenchido ao acaso faz a partida andar ate o fim.
import { describe, expect, it } from 'vitest';
import { jogar, type Cand, type Rng } from '../_teste/util';
import { acoes, type Acao } from './acoes';
import { preencher } from './apoio-teste';
import { BangGame, type BangState } from './game';

let vazios: string[] = [];
function candidatos(G: BangState, _ctx: unknown, p: string, r: Rng): Cand[][] {
  const t = G.pilha[G.pilha.length - 1];
  const lista = acoes(G, p, (q) => `J${q}`);
  if (t?.espera === p && !lista.length) vazios.push(`${t.k}/${t.modo ?? ''}`);
  const prontas = (as: Acao[]) => r.mistura(as).flatMap((a): Cand[] => { const v = preencher(a, r); return v ? [a.enviar(v) as Cand] : []; });
  const fim = lista.filter((a) => a.id === 'encerrar');
  return [prontas(lista.filter((a) => a.id !== 'encerrar' && (t?.k !== 'jogar' || r.r() < 0.8))), prontas(fim)];
}

describe('bang: formularios da tela', () => {
  for (const exp of ['', 'dodge ouro', 'vale perigo', 'trem', 'hn promo', 'dodge hn fof wws vale perigo trem promo ouro sombra']) {
    it(`partidas so pelos formularios [${exp || 'base'}]`, () => {
      vazios = [];
      for (const n of [3, 5, 8]) for (let s = 0; s < 3; s++) {
        jogar({ game: BangGame, n, seed: `form ${exp}-${n}-${s}`, setup: { expansoes: exp.split(' ').filter(Boolean) }, candidatos });
      }
      expect(vazios).toEqual([]);
    }, 120000);
  }
});
