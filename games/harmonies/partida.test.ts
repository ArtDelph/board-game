import { describe, expect, it } from 'vitest';
import { cena, jogar, malformados, type Cand } from '../_teste/util';
import { ANIMAIS, ESPIRITOS } from './cartas';
import { CASAS, HarmoniesGame, MAX_CARTAS, PECAS, alvos, cabe, cartaDe, emUso, pontosRio, pontuar, vizinhos, type Celula, type Cor, type HarmoniesState, type Jogador, type Lado } from './game';

const cel = (...pilha: Cor[]): Celula => ({ pilha, cubo: null });
const casa = (lado: Lado, col: number, lin: number) => CASAS[lado].findIndex((c) => c.col === col && c.lin === lin);
const jogador = (lado: Lado, pecas: [number, number, ...Cor[]][]): Jogador => {
  const tab = CASAS[lado].map(() => cel());
  for (const [col, lin, ...pilha] of pecas) tab[casa(lado, col, lin)].pilha = pilha;
  return { tab, cartas: [], feitas: [], opcoes: [], espirito: null, espiritoPosto: false };
};

describe('harmonies: regras', () => {
  it('tabuleiros têm 23 e 25 casas', () => {
    expect([CASAS.A.length, CASAS.B.length]).toEqual([23, 25]);
  });
  it('empilhamento', () => {
    expect(cabe(cel('cinza', 'cinza'), 'cinza')).toBe(true);
    expect(cabe(cel('cinza', 'cinza', 'cinza'), 'cinza')).toBe(false);
    expect(cabe(cel('marrom'), 'marrom')).toBe(true);
    expect(cabe(cel('marrom', 'marrom'), 'marrom')).toBe(false);
    expect(cabe(cel('marrom', 'marrom'), 'verde')).toBe(true);
    expect(cabe(cel('cinza'), 'vermelho')).toBe(true);
    expect(cabe(cel('marrom', 'marrom'), 'vermelho')).toBe(false);
    expect(cabe(cel('azul'), 'vermelho')).toBe(false);
    expect(cabe(cel('amarelo'), 'amarelo')).toBe(false);
    expect(cabe({ pilha: [], cubo: 'sapo' }, 'azul')).toBe(false);
  });
  it('árvores, montanhas, campos e prédio', () => {
    const sozinha = pontuar('A', jogador('A', [[0, 0, 'cinza', 'cinza']]));
    expect(sozinha.montanhas).toBe(0);
    const p = pontuar('A', jogador('A', [
      [0, 0, 'cinza', 'cinza'], [0, 1, 'cinza'], // 3 + 1
      [4, 4, 'marrom', 'marrom', 'verde'], // 7
      [2, 0, 'amarelo'], [2, 1, 'amarelo'], [4, 0, 'amarelo'], // um campo de 2
    ]));
    expect([p.montanhas, p.arvores, p.campos]).toEqual([4, 7, 5]);
  });
  it('prédio pede 3 cores diferentes em volta', () => {
    const i = casa('A', 2, 2), [a, b, c] = vizinhos('A', i);
    const j = jogador('A', []);
    j.tab[i] = cel('cinza', 'vermelho');
    j.tab[a] = cel('azul'); j.tab[b] = cel('amarelo'); j.tab[c] = cel('azul');
    expect(pontuar('A', j).predios).toBe(0);
    j.tab[c] = cel('cinza');
    expect(pontuar('A', j).predios).toBe(5);
  });
  it('rio no lado A, ilhas no lado B', () => {
    expect([1, 2, 3, 4, 5, 6, 7].map(pontosRio)).toEqual([0, 2, 5, 8, 11, 15, 19]);
    expect(pontuar('A', jogador('A', [[0, 0, 'azul'], [0, 1, 'azul'], [0, 2, 'azul']])).agua).toBe(5);
    expect(pontuar('B', jogador('B', [])).agua).toBe(5);
    // A terceira coluna inteira de água divide o terreno em duas ilhas.
    expect(pontuar('B', jogador('B', [[2, 0, 'azul'], [2, 1, 'azul'], [2, 2, 'azul'], [2, 3, 'azul']])).agua).toBe(10);
  });
  it('habitat vale em qualquer giro, sem cubo na casa do animal', () => {
    const centro = casa('A', 2, 2), sapo = cartaDe('sapo'); // água junto de prédio
    for (const v of vizinhos('A', centro)) {
      const tab = jogador('A', []).tab;
      tab[centro] = cel('azul'); tab[v] = cel('cinza', 'vermelho');
      expect(alvos('A', tab, sapo)).toContain(centro);
      tab[centro].cubo = 'x';
      expect(alvos('A', tab, sapo)).toEqual([]);
    }
  });
  it('toda carta tem um habitat que cabe nos dois terrenos', () => {
    const pilha: Record<string, Cor[]> = { a: ['azul'], c: ['amarelo'], p: ['cinza', 'vermelho'], t1: ['verde'], t2: ['marrom', 'verde'], t3: ['marrom', 'marrom', 'verde'], m1: ['cinza'], m2: ['cinza', 'cinza'], m3: ['cinza', 'cinza', 'cinza'] };
    for (const lado of ['A', 'B'] as const) for (const carta of [...ANIMAIS, ...ESPIRITOS]) {
      const achou = CASAS[lado].some((base) => {
        const tab = CASAS[lado].map(() => cel());
        for (const { h: [q, r], req } of carta.padrao) {
          const i = CASAS[lado].findIndex((c) => c.q === base.q + q && c.r === base.r + r);
          if (i < 0) return false;
          tab[i] = cel(...pilha[req]);
        }
        return alvos(lado, tab, carta).length > 0;
      });
      expect(achou, `${carta.id} no lado ${lado}`).toBe(true);
    }
  });
  it('turno: pega uma vez, coloca, desfaz e só encerra com a mão vazia', () => {
    const m = cena(HarmoniesGame, 2);
    expect(m.j('1', 'pegarPecas', 0)).toBe(false);
    expect(m.j('0', 'encerrar')).toBe(false);
    expect(m.j('0', 'pegarPecas', 0)).toBe(true);
    expect(m.j('0', 'pegarPecas', 1)).toBe(false);
    expect(m.j('0', 'colocar', 0, 0)).toBe(true);
    expect(m.j('0', 'encerrar')).toBe(false);
    expect(m.j('0', 'desfazer')).toBe(true);
    expect([m.G.mao.length, m.G.jogadores['0'].tab[0].pilha.length]).toEqual([3, 0]);
    for (const i of [0, 1, 2]) expect(m.j('0', 'colocar', 0, i)).toBe(true);
    expect(m.j('0', 'encerrar')).toBe(true);
    expect(m.ctx.currentPlayer).toBe('1');
    expect(m.G.central.every((g: Cor[]) => g.length === 3)).toBe(true);
  });
  it('argumentos estranhos não derrubam o servidor', () => {
    expect(malformados(HarmoniesGame, 2, 'lixo', { espiritos: true })).toEqual([]);
  });
});

describe('harmonies: partidas aleatórias', () => {
  it('terminam, com as peças e cartas conservadas', () => {
    const total = Object.values(PECAS).reduce((a, b) => a + b, 0);
    let animais = 0;
    for (let n = 1; n <= 4; n++) for (let k = 0; k < 10; k++) {
      const setup = { lado: k % 2 ? 'B' : 'A', espiritos: k % 3 === 0 };
      const { G, ctx } = jogar({
        game: HarmoniesGame, n, seed: `h${k}`, setup,
        candidatos: (G: HarmoniesState, ctx, p) => {
          if (p !== ctx.currentPlayer) return [[]];
          const j = G.jogadores[p];
          if (j.opcoes.length) return [j.opcoes.map((id): Cand => ['escolherEspirito', id])];
          const por: Cand[] = [...j.cartas.map((a) => a.id), ...(j.espirito && !j.espiritoPosto ? [j.espirito] : [])]
            .flatMap((id) => alvos(G.lado, j.tab, cartaDe(id)).map((i): Cand => ['porAnimal', id, i]));
          const carta: Cand[] = G.fileira.map((id) => ['pegarCarta', id]);
          const pecas: Cand[] = G.central.map((_, i) => ['pegarPecas', i]);
          const colocar: Cand[] = G.mao.flatMap((cor, h) => j.tab.flatMap((c, i): Cand[] => (cabe(c, cor) ? [['colocar', h, i]] : [])));
          return [por, carta, pecas, colocar, [['encerrar']]];
        },
        checar: (G: HarmoniesState) => {
          const usadas = Object.values(G.jogadores).flatMap((j) => j.tab).reduce((s, c) => s + c.pilha.length, 0);
          const soltas = G.saco.length + G.central.flat().length + G.mao.length + usadas;
          if (n > 1) expect(soltas).toBe(total);
          else expect(soltas).toBeLessThanOrEqual(total);
          for (const j of Object.values(G.jogadores)) expect(emUso(j)).toBeLessThanOrEqual(MAX_CARTAS);
        },
        visao: (v: HarmoniesState, _G, p) => {
          expect(v.baralho.join('')).toBe('');
          for (const [q, j] of Object.entries(v.jogadores)) if (q !== p) expect(j.opcoes.join('')).toBe('');
        },
      });
      expect(G.fim).not.toBeNull();
      expect(ctx.gameover.vencedores.length > 0).toBe(n > 1);
      animais += Object.values(G.fim!.pontos as Record<string, { cubos: number }>).reduce((s, x) => s + x.cubos, 0);
    }
    expect(animais).toBeGreaterThan(0);
  });
});
