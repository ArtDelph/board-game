import { expect, it } from 'vitest';
import { Client } from 'boardgame.io/client';
import { CoroaSalGame, bloqueio } from './game';
import { SECOES, type Secao } from './historia';

const destinos = (s: Secao) => [
  ...(s.opcoes?.map((o) => o.para) ?? []),
  ...(s.teste ? [s.teste.ok, s.teste.falha] : []),
  ...(s.combate ? [s.combate.vence, ...(s.combate.foge ? [s.combate.foge] : [])] : []),
];

it('todo destino existe, toda seção é alcançável e só os finais não têm saída', () => {
  const vistas = new Set<number>();
  const andar = (n: number, caminho: number[]) => {
    expect(SECOES[n], `seção ${n}`).toBeTruthy();
    expect(caminho, `volta em ${n}`).not.toContain(n);
    if (vistas.has(n)) return;
    for (const d of destinos(SECOES[n])) andar(d, [...caminho, n]);
    vistas.add(n);
  };
  andar(1, []);
  expect(vistas.size).toBe(Object.keys(SECOES).length);
  for (const [n, s] of Object.entries(SECOES)) expect(destinos(s).length === 0, `seção ${n}`).toBe(!!s.fim);
});

it('sempre há uma opção sem item nem custo', () => {
  for (const [n, s] of Object.entries(SECOES)) if (s.opcoes) expect(s.opcoes.some((o) => !o.precisa && !o.ouro && !o.prov), `seção ${n}`).toBe(true);
});

it('partidas automáticas sempre terminam', () => {
  for (let k = 0; k < 40; k++) {
    const c = Client({ game: { ...CoroaSalGame, seed: `s${k}` }, numPlayers: 1, playerID: '0' });
    c.start();
    c.moves.criar('ene');
    for (let i = 0; i < 300 && !c.getState()!.ctx.gameover; i++) {
      const { G } = c.getState()!;
      const s = SECOES[G.secao];
      if (G.combate) { if (G.heroi!.ene <= 0) c.moves.render(); else c.moves.atacar(); }
      else if (s.teste) c.moves.testar();
      else {
        const livres = s.opcoes!.map((o, j) => [o, j] as const).filter(([o]) => !bloqueio(G.heroi!, o));
        c.moves.escolher(livres[(k + i) % livres.length][1]);
      }
    }
    expect(c.getState()!.ctx.gameover).toBeTruthy();
  }
});
