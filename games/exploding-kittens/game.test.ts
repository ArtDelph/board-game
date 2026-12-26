import { describe, it, expect } from 'vitest';
import { Client } from 'boardgame.io/client';
import { ExplodingKittensGame, type EkState } from './game';
import { CARTAS, BARALHOS, EXPANSOES, FORA, qtdTotal, validarSetup, limiteJog, comboValido } from './cartas';
import { mesa } from '../_teste/util';

function novo(n: number, ajuste?: (G: EkState) => void, setupData?: any): any {
  const game = { ...ExplodingKittensGame, setup: (a: any) => { const G = (ExplodingKittensGame.setup as any)(a, setupData); ajuste?.(G); return G; } };
  return Client({ game: game as any, numPlayers: n, playerID: '0' });
}
const st = (c: any) => c.store.getState();
const G = (c: any): EkState => st(c).G;
function mv(c: any, pid: string, tipo: string, ...args: any[]): boolean {
  const antes = st(c)._stateID;
  c.store.dispatch({ type: 'MAKE_MOVE', payload: { type: tipo, args, playerID: pid, credentials: undefined } });
  return st(c)._stateID !== antes;
}
const totalDeck = (id: string) => CARTAS.filter((d) => d.qtd[id as 'original']).reduce((s, d) => s + (d.qtd[id as 'original'] ?? 0), 0);

describe('Exploding Kittens: catalogo', () => {
  it('totais por baralho e expansao batem com o manual', () => {
    const esp: Record<string, number> = { original: 56, nsfw: 56, 'cat-burglar': 56, party: 120, recipes: 121, 'good-vs-evil': 55, zombie: 61, '2-player': 32, imploding: 20, streaking: 15, barking: 20 };
    for (const [k, v] of Object.entries(esp)) expect(totalDeck(k), k).toBe(v);
    expect(FORA.sort()).toEqual(['devilcat', 'godcat']);
    expect(new Set(CARTAS.map((d) => d.id)).size).toBe(CARTAS.length);
  });
  it('validarSetup', () => {
    expect(validarSetup(undefined).baralho).toBe('original');
    expect(() => validarSetup({ baralho: 'x' })).toThrow();
    expect(() => validarSetup({ expansoes: ['x'] })).toThrow();
    expect(() => validarSetup({ baralho: '2-player' }, 3)).toThrow();
    expect(validarSetup({ expansoes: ['barking', 'imploding'] }).expansoes).toEqual(['imploding', 'barking']);
  });
});

describe('Exploding Kittens: setup', () => {
  it('todos os baralhos montam com maos de 8 (1 Defuse) e n-1 kittens', () => {
    for (const b of BARALHOS) {
      const n = b.jog[0] === b.jog[1] ? 2 : Math.max(3, b.jog[0]);
      const c = novo(n, undefined, { baralho: b.id, expansoes: EXPANSOES.map((e) => e.id) });
      const g = G(c);
      for (const p of Object.keys(g.maos)) { expect(g.maos[p].length, b.id).toBe(8); expect(g.maos[p].filter((x) => x.startsWith(b.id === 'zombie' ? 'zombie-kitten#' : 'defuse#')).length).toBe(1); expect(g.maos[p].some((x) => /^(exploding|imploding)/.test(x))).toBe(false); }
      expect(c.getState().G.baralho.length).toBeGreaterThan(0);
    }
    const g = G(novo(4, undefined, { baralho: 'party' }));
    expect(g.baralho.filter((x) => x.startsWith('exploding-kitten#')).length).toBe(3);
    expect(qtdTotal(CARTAS.find((d) => d.id === 'tower-of-power')!, 'original', ['barking'])).toBe(1); // entra no baralho
  });
  it('playerView esconde maos alheias e baralho', () => {
    const c = novo(2);
    const s = c.getState().G;
    expect(s.maos['1'].every((x: string) => x === '?')).toBe(true);
    expect(s.maos['0'].every((x: string) => x !== '?')).toBe(true);
    expect(s.baralho.every((x: string) => x === '?')).toBe(true);
  });
});

const so = (G: EkState, p: string, cartas: string[]) => { G.maos[p] = cartas.map((x, i) => `${x}#${i}`); };

describe('Exploding Kittens: turno', () => {
  it('comprar encerra o turno; so a vez compra', () => {
    const c = novo(3, (g) => { g.baralho = ['skip#9', ...g.baralho]; });
    expect(mv(c, '1', 'comprar')).toBe(false);
    expect(mv(c, '0', 'comprar')).toBe(true);
    expect(G(c).vez).toBe('1');
    expect(G(c).maos['0'].length).toBe(9);
  });
  it('Exploding com Defuse: recoloca; sem Defuse: elimina e fim de jogo', () => {
    const c = novo(2, (g) => { g.baralho = ['exploding-kitten#0', 'exploding-kitten#1', 'skip#9']; so(g, '0', ['defuse']); so(g, '1', ['skip']); });
    expect(mv(c, '0', 'comprar')).toBe(true);
    expect(G(c).fila[0].tipo).toBe('defuse');
    expect(mv(c, '0', 'escolher', 'defuse:1')).toBe(true);
    expect(G(c).baralho.indexOf('exploding-kitten#0')).toBe(1);
    expect(G(c).vez).toBe('1');
    expect(mv(c, '1', 'comprar')).toBe(true);
    expect(st(c).ctx.gameover).toEqual({ winner: '0' });
  });
  it('Attack acumula; Nope cancela e Nope no Nope restaura', () => {
    const c = novo(3, (g) => { so(g, '0', ['attack-2x']); so(g, '1', ['attack-2x', 'nope']); so(g, '2', ['nope']); });
    expect(mv(c, '0', 'jogar', 'attack-2x#0', {})).toBe(true);
    expect(G(c).janela?.aguardando.slice().sort()).toEqual(['1', '2']);
    expect(mv(c, '1', 'nope')).toBe(true);
    expect(G(c).janela?.aguardando).toEqual(['2']);
    expect(mv(c, '2', 'nope')).toBe(true); // anula o primeiro Nope
    expect(G(c).janela).toBeNull();
    expect(G(c).vez).toBe('1'); expect(G(c).pend).toBe(2);
    expect(mv(c, '1', 'jogar', 'attack-2x#0', {})).toBe(true);
    expect(G(c).vez).toBe('2'); expect(G(c).pend).toBe(4);
  });
  it('Nope unico cancela a carta', () => {
    const c = novo(2, (g) => { so(g, '0', ['skip']); so(g, '1', ['nope']); });
    mv(c, '0', 'jogar', 'skip#0');
    mv(c, '1', 'nope');
    expect(G(c).vez).toBe('0');
    expect(G(c).descarte.length).toBe(2);
  });
  it('Skip sem Nope resolve na hora; Reverse inverte', () => {
    const c = novo(3, (g) => { so(g, '0', ['reverse']); so(g, '1', ['skip']); so(g, '2', ['skip']); });
    mv(c, '0', 'jogar', 'reverse#0');
    expect(G(c).dir).toBe(-1); expect(G(c).vez).toBe('2');
  });
  it('par de gatos rouba; trinca nomeia', () => {
    const c = novo(2, (g) => { so(g, '0', ['tacocat', 'tacocat', 'feral-cat', 'beard-cat']); so(g, '1', ['skip', 'defuse']); });
    expect(mv(c, '0', 'jogarGatos', ['tacocat#0', 'beard-cat#3'], '1')).toBe(false);
    expect(mv(c, '0', 'jogarGatos', ['tacocat#0', 'feral-cat#2'], '1')).toBe(true);
    expect(G(c).maos['0'].length).toBe(3); expect(G(c).maos['1'].length).toBe(1);
    expect(mv(c, '0', 'jogarGatos', ['tacocat#1', 'beard-cat#3'], '1')).toBe(false);
  });
  it('See the Future e privado; Streaking segura um Kitten', () => {
    const c = novo(2, (g) => { so(g, '0', ['see-the-future-3x', 'streaking-kitten']); so(g, '1', ['skip']); g.baralho = ['exploding-kitten#0', 'skip#9', 'skip#8', 'skip#7']; });
    mv(c, '0', 'jogar', 'see-the-future-3x#0');
    expect(st(c).G.vistas['0'].length).toBe(3);
    expect(Object.keys(c.getState().G.vistas)).toEqual(['0']);
    mv(c, '0', 'comprar');
    expect(G(c).fila.length).toBe(0); expect(G(c).vivos['0']).toBe(true); expect(G(c).vez).toBe('1');
  });
});

describe('Exploding Kittens: Good vs Evil e Tower of Power', () => {
  const gve = { baralho: 'good-vs-evil' };
  it('Godcat e Devilcat comecam no playmat, nunca no baralho nem nas maos', () => {
    const g = G(novo(3, undefined, gve));
    expect(g.playmat.slice().sort()).toEqual(['devilcat#0', 'godcat#0']);
    const todas = [...g.baralho, ...Object.values(g.maos).flat()];
    expect(todas.some((c) => /^(godcat|devilcat)#/.test(c))).toBe(false);
    expect(todas.filter((c) => c.startsWith('armageddon#')).length).toBe(3);
  });
  it('Armageddon: trocar entrega Godcat a quem arma e Devilcat explode o alvo', () => {
    const c = novo(3, (g) => { so(g, '0', ['armageddon']); so(g, '1', ['skip']); so(g, '2', ['skip']); }, gve);
    expect(mv(c, '0', 'jogar', 'armageddon#0', {})).toBe(false); // sem alvo
    expect(mv(c, '0', 'jogar', 'armageddon#0', { alvo: '1' })).toBe(true);
    expect(G(c).playmat).toEqual([]);
    expect(mv(c, '1', 'escolher', 'godcat#0')).toBe(false); // so quem arma escolhe
    expect(mv(c, '0', 'escolher', 'devilcat#0')).toBe(true); // alvo recebe Devilcat
    expect(c.getState().G.fila[0].carta).toBeUndefined();
    expect(mv(c, '1', 'escolher', 'troca')).toBe(true); // troca: alvo fica com Godcat
    expect(G(c).maos['1']).toContain('godcat#0'); expect(G(c).vivos['0']).toBe(false);
    expect(G(c).playmat).toEqual(['devilcat#0']);
    expect(G(c).vez).toBe('1');
  });
  it('Devilcat com Defuse: gasta Defuse sem recolocar Kitten e volta ao playmat', () => {
    const c = novo(3, (g) => { so(g, '0', ['armageddon']); so(g, '1', ['defuse']); so(g, '2', ['skip']); }, gve);
    mv(c, '0', 'jogar', 'armageddon#0', { alvo: '1' });
    mv(c, '0', 'escolher', 'devilcat#0'); mv(c, '1', 'escolher', 'fica');
    expect(G(c).vivos['1']).toBe(true); expect(G(c).maos['1']).toEqual([]);
    expect(G(c).maos['0']).toContain('godcat#0');
    expect(G(c).playmat).toEqual(['devilcat#0']); expect(G(c).vez).toBe('1');
    expect(G(c).descarte.some((x) => x.startsWith('defuse#'))).toBe(true);
  });
  it('Armageddon so joga com ambos no playmat', () => {
    const c = novo(3, (g) => { so(g, '0', ['armageddon']); g.playmat = ['devilcat#0']; }, gve);
    expect(mv(c, '0', 'jogar', 'armageddon#0', { alvo: '1' })).toBe(false);
  });
  it('Godcat vale como qualquer carta menos Nope e volta ao playmat; serve de Defuse', () => {
    const c = novo(3, (g) => { so(g, '0', ['godcat']); g.playmat = ['devilcat#0']; so(g, '1', ['skip']); so(g, '2', ['skip']); }, gve);
    expect(mv(c, '0', 'jogar', 'godcat#0', { como: 'nope' })).toBe(false);
    expect(mv(c, '0', 'jogar', 'godcat#0', {})).toBe(false);
    expect(mv(c, '0', 'jogar', 'godcat#0', { como: 'skip' })).toBe(true);
    expect(G(c).vez).toBe('1'); expect(G(c).playmat).toContain('godcat#0'); expect(G(c).descarte).not.toContain('godcat#0');
    const d = novo(2, (g) => { so(g, '0', ['godcat']); g.playmat = ['devilcat#0']; g.baralho = ['exploding-kitten#0', 'skip#9']; }, gve);
    mv(d, '0', 'comprar');
    expect(G(d).fila[0].opcoes).toEqual(['godcat']);
    expect(mv(d, '0', 'escolher', 'godcat:1')).toBe(true);
    expect(G(d).playmat).toContain('godcat#0'); expect(G(d).baralho[1]).toBe('exploding-kitten#0');
  });
  it('Godcat nao vai ao baralho (Garbage/Potluck)', () => {
    const c = novo(2, (g) => { so(g, '0', ['godcat', 'skip']); g.fila = [{ tipo: 'lixo', jogador: '0' }]; g.playmat = ['devilcat#0']; }, gve);
    expect(mv(c, '0', 'escolher', 'godcat#0')).toBe(false);
    expect(mv(c, '0', 'escolher', '?')).toBe(true);
    expect(G(c).baralho.some((x) => x.startsWith('godcat'))).toBe(false);
  });
  it('Tower of Power: 6 cartas na mesa; carta no baralho; coroa so de quem a joga; roubo do dono tira da pilha', () => {
    const c = novo(2, undefined, { baralho: 'original', expansoes: ['barking'] });
    const g = G(c);
    expect(g.coroa).toBe(null); expect(g.torre.length).toBe(6);
    expect(c.getState().G.torre.every((x: string) => x === '?')).toBe(true);
    expect(g.baralho.some((x) => x.startsWith('tower-of-power'))).toBe(true);
    expect(Object.values(g.maos).flat().some((x) => x.startsWith('tower-of-power'))).toBe(false);
    const e = novo(2, (s) => { so(s, '0', ['tower-of-power']); }, { baralho: 'original', expansoes: ['barking'] });
    expect(mv(e, '0', 'jogar', 'tower-of-power#0')).toBe(true);
    const d = novo(2, (s) => { so(s, '1', ['tacocat', 'tacocat']); s.torre = ['skip#7']; s.coroa = '0'; so(s, '0', ['defuse']); s.baralho = ['skip#9', ...s.baralho]; }, { baralho: 'original', expansoes: ['barking'] });
    mv(d, '0', 'comprar'); // passa a vez ao jogador 1
    expect(mv(d, '1', 'jogarGatos', ['tacocat#0', 'tacocat#1'], '0')).toBe(true);
    expect(G(d).maos['1']).toContain('skip#7'); expect(G(d).torre).toEqual([]);
    expect(G(d).maos['0'].filter((x) => x.startsWith('defuse#')).length).toBe(1);
  });
});

describe('Exploding Kittens: auditoria PDFs', () => {
  const cont = (g: EkState, pre: string) => g.baralho.filter((i) => i.startsWith(pre)).length;
  it('Defuse no baralho: 2 com 2-4 jogadores, 1 com 5', () => {
    expect(cont(G(novo(2)), 'defuse')).toBe(2);
    expect(cont(G(novo(3)), 'defuse')).toBe(2);
    expect(cont(G(novo(4)), 'defuse')).toBe(2);
    expect(cont(G(novo(5)), 'defuse')).toBe(1);
    expect(cont(G(novo(2, undefined, { baralho: '2-player' })), 'defuse')).toBe(2);
  });
  it('Streaking: Kittens = jogadores; sem: n-1', () => {
    expect(cont(G(novo(3, undefined, { expansoes: ['streaking'] })), 'exploding')).toBe(3);
    expect(cont(G(novo(3)), 'exploding')).toBe(2);
  });
  it('Party Pack: so COM pata (2-3), so SEM (4-7), todas (8+)', () => {
    const d = (n: number) => qtdTotal(CARTAS.find((c) => c.id === 'skip')!, 'party', [], n);
    expect([d(3), d(4), d(7), d(8)]).toEqual([4, 6, 6, 10]);
    expect(qtdTotal(CARTAS.find((c) => c.id === 'tacocat')!, 'party', [], 2)).toBe(3);
    expect(qtdTotal(CARTAS.find((c) => c.id === 'tacocat')!, 'party', [], 5)).toBe(4);
    expect(qtdTotal(CARTAS.find((c) => c.id === 'feral-cat')!, 'party', [], 9)).toBe(6);
  });
  it('Zombie: 4-5 jog., sem Defuse, 1 Zombie Kitten + 7, Exploding n-1, todas as cartas', () => {
    expect(() => validarSetup({ baralho: 'zombie' }, 3)).toThrow();
    for (const n of [4, 5]) {
      const g = G(novo(n, undefined, { baralho: 'zombie' }));
      const todas = [...Object.values(g.maos).flat(), ...g.baralho];
      expect(todas.some((x) => x.startsWith('defuse#'))).toBe(false);
      expect(cont(g, 'exploding')).toBe(n - 1);
      for (const p of Object.keys(g.maos)) { expect(g.maos[p].length).toBe(8); expect(g.maos[p].filter((x) => x.startsWith('zombie-kitten#')).length).toBe(1); }
      const tot = CARTAS.reduce((s, c) => s + (c.id === 'exploding-kitten' ? 0 : qtdTotal(c, 'zombie', [], n)), 0);
      expect(tot).toBe(57);
    }
  });
  it('Party Pack 2-3: so cartas com pata, 3 Defuse, sem extras, Exploding n-1', () => {
    for (const n of [2, 3]) {
      const g = G(novo(n, undefined, { baralho: 'party' }));
      expect(cont(g, 'defuse') + Object.values(g.maos).flat().filter((x) => x.startsWith('defuse#')).length).toBe(3);
      expect(cont(g, 'exploding')).toBe(n - 1);
    }
  });
  it('Imploding: Exploding = n-2 (total n-1); com Streaking total n', () => {
    expect(cont(G(novo(4, undefined, { expansoes: ['imploding'] })), 'exploding')).toBe(2);
    expect(cont(G(novo(4, undefined, { expansoes: ['imploding'] })), 'imploding')).toBe(1);
    expect(cont(G(novo(4, undefined, { expansoes: ['imploding', 'streaking'] })), 'exploding')).toBe(3);
  });
  it('Personal Attack acumula com turnos pendentes', () => {
    const c = novo(3, (g) => { so(g, '0', ['personal-attack-3x']); });
    mv(c, '0', 'jogar', 'personal-attack-3x#0'); mv(c, '1', 'passar'); mv(c, '2', 'passar');
    expect(G(c).vez).toBe('0'); expect(G(c).pend).toBe(3);
    const d = novo(3, (g) => { g.pend = 2; so(g, '0', ['personal-attack-3x']); });
    mv(d, '0', 'jogar', 'personal-attack-3x#0'); mv(d, '1', 'passar'); mv(d, '2', 'passar');
    expect(G(d).pend).toBe(4);
  });
  it('limites: Recipes 2-5; Imploding sobe baralho 2-5 para 6', () => {
    expect(limiteJog('recipes', [])).toEqual([2, 5]);
    expect(limiteJog('original', ['imploding'])).toEqual([2, 6]);
    expect(limiteJog('original', ['streaking', 'barking'])).toEqual([2, 5]);
    expect(limiteJog('original', ['imploding', 'streaking'])).toEqual([2, 5]);
    expect(limiteJog('recipes', ['imploding'])).toEqual([2, 5]);
    expect(limiteJog('zombie', [])).toEqual([4, 5]);
    expect(limiteJog('2-player', ['imploding'])).toEqual([2, 2]);
    expect(() => validarSetup({ baralho: 'recipes' }, 6)).toThrow();
    expect(() => validarSetup({ expansoes: ['imploding'] }, 6)).not.toThrow();
    expect(() => validarSetup({}, 6)).toThrow();
  });
  it('pares de cartas com mesmo titulo; Feral nao substitui nao-gato', () => {
    expect(comboValido(['skip#0', 'skip#1'])).toBe(true);
    expect(comboValido(['skip#0', 'shuffle#1'])).toBe(false);
    expect(comboValido(['skip#0', 'feral-cat#0'])).toBe(false);
    expect(comboValido(['tacocat#0', 'feral-cat#0'])).toBe(true);
    expect(comboValido(['tacocat#0', 'beard-cat#0'])).toBe(false);
    const c = novo(3, (g) => { g.maos['0'] = ['skip#0', 'skip#1', 'shuffle#0']; });
    expect(mv(c, '0', 'jogarGatos', ['skip#0', 'shuffle#0'], '1')).toBe(false);
    expect(mv(c, '0', 'jogarGatos', ['skip#0', 'skip#1'], '1')).toBe(true);
  });
  it('jogarGatos rejeita Godcat que nao esta na mao', () => {
    const c = novo(3, (g) => { g.maos['0'] = ['tacocat#0', 'tacocat#1']; });
    expect(mv(c, '0', 'jogarGatos', ['tacocat#0', 'godcat#0'], '1')).toBe(false);
    expect(mv(c, '0', 'jogarGatos', ['tacocat#0', 5], '1')).toBe(false);
  });
});

it('no navegador, jogar e comprar não quebram com as cartas alheias escondidas', () => {
  const m = mesa(ExplodingKittensGame, 4, 'navegador');
  const eu = m.inicial.ctx.currentPlayer as string;
  for (const id of ['skip#9', 'attack-2x#9', 'shuffle#9']) {
    const s = structuredClone(m.inicial);
    s.G.maos[eu].push(id);
    expect(m.mover(s, eu, ['jogar', id]).ok).toBe(true);
    expect(() => m.prever(s, eu, ['jogar', id])).not.toThrow();
  }
  expect(() => m.prever(m.inicial, eu, ['comprar'])).not.toThrow();
});

describe('Exploding Kittens: posição do Kitten é secreta', () => {
  it('playerView só diz que Clairvoyance pode ser jogada; escolher é omitido do log alheio', () => {
    const g = { ...G(novo(3)), clarividencia: 7 };
    for (const playerID of ['0', '1', null]) expect((ExplodingKittensGame.playerView as any)({ G: g, playerID }).clarividencia).toBe(true);
    expect((ExplodingKittensGame.moves as any).escolher.redact).toBe(true);
  });
});
