import { describe, it, expect } from 'vitest';
import { Client } from 'boardgame.io/client';
import { UnstableOficialGame, contaCriaturas, type UnstableOficialState } from './game';
import { CARTAS, EFEITOS, PACOTES, def, pacotesPadrao, validarPacotes, naEdicao } from './cartas';

// Fonte: docs/manuais/estabulo-selvagem.md + textos oficiais (catalogo.json). Setup embrulhado para fixar maos/estabulos.
type S = UnstableOficialState;
function novo(n: number, ajuste?: (G: S) => void, setupData?: any): any {
  const game = { ...UnstableOficialGame, setup: (a: any) => { const G = (UnstableOficialGame.setup as any)(a, setupData); ajuste?.(G); return G; } };
  return Client({ game: game as any, numPlayers: n, playerID: '0' });
}
const st = (c: any) => c.store.getState();
const G = (c: any): S => st(c).G;
function cru(c: any, pid: string, tipo: string, ...args: any[]): boolean {
  const antes = st(c)._stateID;
  c.store.dispatch({ type: 'MAKE_MOVE', payload: { type: tipo, args, playerID: pid, credentials: undefined } });
  return st(c)._stateID !== antes;
}
/** Move + todos passam as janelas de EVENTO (Fishing Rod/Unicorn Net/Flare Gun, so com Adventures). */
function jogar(c: any, pid: string, tipo: string, ...args: any[]): boolean {
  const ok = cru(c, pid, tipo, ...args);
  while (G(c).resposta?.evento) cru(c, G(c).resposta!.aguardando[0], 'passarResposta');
  return ok;
}
/** Todos escolhem o primeiro Baby livre (quem ja tem estabulo e pulado). */
function preparar(c: any, n: number) {
  for (let p = 0; p < n; p++) if (G(c).fase === 'preparo' && !G(c).estabulos[String(p)].length) jogar(c, String(p), 'escolherBebe', G(c).bercario[0]);
}
/** Joga da mao e todos os outros passam a janela de Neigh. */
function lancar(c: any, id: string) {
  expect(jogar(c, '0', 'jogar', id)).toBe(true);
  while (G(c).resposta) jogar(c, G(c).resposta!.aguardando[0], 'passarResposta');
}
const base = CARTAS.filter((d) => d.pacote === 'base' && naEdicao(d));
const ctx3 = { ctx: { numPlayers: 3, playOrder: ['0', '1', '2'] }, random: { Shuffle: (a: any) => a } };
/** Mesa de 2 com '0' na fase de acao e maos vazias (salvo o ajuste). */
function mesa2(ajuste: (G: S) => void) {
  const c = novo(2, (g) => { g.maos['0'] = []; g.maos['1'] = []; ajuste(g); });
  preparar(c, 2);
  jogar(c, '0', 'comprar');
  return c;
}

describe('Unstable Oficial: catálogo e pacotes', () => {
  it('ids únicos do catálogo; base com 13 Babies e todas as cartas Base implementadas', () => {
    expect(new Set(CARTAS.map((d) => d.id)).size).toBe(CARTAS.length);
    expect(base.filter((d) => d.tipo === 'bebe')).toHaveLength(13);
    expect(base.filter((d) => !d.implementada)).toEqual([]);
    expect(def('neigh#3').tipo).toBe('instant');
    expect(def('backkick#0').nome).toBe('Back Kick');
    for (const id of Object.keys(EFEITOS)) expect(['base', 'dragons', 'adventures', 'legends', 'rainbow', 'apocalypse', 'xmas', 'chaos', 'control']).toContain(def(id)?.pacote);
  });

  it('validarPacotes: base sempre; desconhecido e não pronto recusados', () => {
    expect(validarPacotes(undefined)).toEqual(['base']);
    expect(validarPacotes([])).toEqual(['base']);
    expect(validarPacotes(['base'])).toEqual(['base']);
    expect(() => validarPacotes(['xyz'])).toThrow(/desconhecido/);
    expect(() => validarPacotes(['nsfw'])).toThrow(/não disponível/);
    expect(() => validarPacotes('base')).toThrow();
    expect(PACOTES.find((p) => p.id === 'nsfw')?.padrao).toBe(true);
    expect(pacotesPadrao()).toEqual(['base']);
    expect(() => (UnstableOficialGame.setup as any)(ctx3, { pacotes: ['nsfw'] })).toThrow();
  });
});

describe('Unstable Oficial: edição do Base', () => {
  const todas = (c: any) => [...G(c).baralho, ...Object.values(G(c).maos).flat()].map((x) => x.split('#')[0]);
  it('2a (padrão) tem as 9 novas + Super Neigh; 1a tem as 9 antigas; Sharing is Caring fora', () => {
    const e2 = todas(novo(3)); const e1 = todas(novo(3, undefined, { edicao: '1' }));
    expect(e2.filter((x) => ['unicorn_oracle', 'claw_machine', 'stable_artillery', 'rainbow_lasso', 'super_neigh'].includes(x))).toHaveLength(1 + 3 + 3 + 1 + 1);
    expect(e2.some((x) => ['extratail', 'puppicorn', 'unicornlasso'].includes(x))).toBe(false);
    expect(e1.filter((x) => x === 'extratail' || x === 'rainbowmane')).toHaveLength(6);
    expect(e1.includes('puppicorn') && e1.includes('super_neigh')).toBe(true);
    expect(e1.some((x) => ['claw_machine', 'unicorn_oracle', 'mother_goose_unicorn'].includes(x))).toBe(false);
    expect(e1.includes('sharingiscaring') || e2.includes('sharingiscaring')).toBe(false);
    expect(() => (UnstableOficialGame.setup as any)(ctx3, { edicao: '3' })).toThrow();
  });
});

describe('Unstable Oficial: setup e turno', () => {
  it('5 cartas, Berçário com 13, meta 7 (6 com 6+), baralho = qtd do Base', () => {
    const c = novo(3);
    const naoBebe = base.filter((d) => d.tipo !== 'bebe').reduce((s, d) => s + d.qtd, 0);
    expect(Object.values(G(c).maos).every((m) => m.length === 5)).toBe(true);
    expect(G(c).meta).toBe(7);
    expect(G(novo(6)).meta).toBe(6);
    expect(G(c).bercario).toHaveLength(13);
    expect(G(c).baralho.length + 15).toBe(naoBebe);
    preparar(c, 3);
    expect(G(c).fase).toBe('inicio');
    expect(jogar(c, '0', 'comprar')).toBe(true);
    expect(G(c).maos['0']).toHaveLength(6);
  });

  it('2 jogadores (livreto): 1 Neigh extra na mão, sem Basic Unicorns nem cartas removidas', () => {
    const c = novo(2);
    expect(G(c).maos['0']).toHaveLength(6);
    expect(G(c).maos['0'].some((x) => x.startsWith('neigh#'))).toBe(true);
    const todas = [...G(c).baralho, ...G(c).maos['0'], ...G(c).maos['1']];
    expect(todas.some((x) => def(x).tipo === 'basico' || x.startsWith('queenbee#'))).toBe(false);
  });
});

describe('Unstable Oficial: Neigh (§7)', () => {
  const fixo = (g: S) => { g.maos['0'] = ['basicblue#0', 'basicred#0']; g.maos['1'] = ['neigh#0']; g.maos['2'] = ['neigh#1']; };

  it('Neigh cancela; dois Neighs deixam a carta entrar', () => {
    const c = novo(3, fixo);
    preparar(c, 3);
    jogar(c, '0', 'comprar');
    jogar(c, '0', 'jogar', 'basicblue#0');
    expect(jogar(c, '0', 'responder', 'neigh#0')).toBe(false);
    expect(jogar(c, '1', 'responder', 'neigh#0')).toBe(true);
    jogar(c, '0', 'passarResposta');
    jogar(c, '2', 'passarResposta');
    expect(G(c).descarte).toContain('basicblue#0');

    const d = novo(3, fixo);
    preparar(d, 3);
    jogar(d, '0', 'comprar');
    jogar(d, '0', 'jogar', 'basicblue#0');
    jogar(d, '1', 'responder', 'neigh#0');
    jogar(d, '2', 'responder', 'neigh#1');
    jogar(d, '0', 'passarResposta');
    expect(G(d).estabulos['0']).toContain('basicblue#0');
  });

  it('Yay: ninguém pode dar Neigh', () => {
    const c = novo(3, (g) => { fixo(g); g.estabulos['0'] = ['yay#0']; });
    preparar(c, 3);
    jogar(c, '0', 'comprar');
    jogar(c, '0', 'jogar', 'basicblue#0');
    expect(G(c).resposta).toBeNull();
    expect(G(c).estabulos['0']).toContain('basicblue#0');
  });
});

describe('Unstable Oficial: efeitos do Base', () => {
  it('Unicorn Poison destrói; Baby volta ao Berçário', () => {
    const c = mesa2((g) => { g.maos['0'] = ['unicornpoison#0']; });
    lancar(c, 'unicornpoison#0');
    const bebe = G(c).estabulos['1'][0];
    expect(jogar(c, '0', 'escolher', bebe)).toBe(true);
    expect(G(c).bercario).toContain(bebe);
  });

  it('Magical Kittencorn não é destruída por Magic', () => {
    const c = mesa2((g) => { g.maos['0'] = ['unicornpoison#0']; g.estabulos['1'] = ['UU-Base-023-V#0', 'basicblue#0']; });
    lancar(c, 'unicornpoison#0');
    expect(G(c).pendente!.opcoes).toEqual(['basicblue#0']);
  });

  it('Pandamonium: Pandas não contam nem são alvo de cartas de Unicorn', () => {
    const c = mesa2((g) => { g.maos['0'] = ['unicornpoison#0']; g.estabulos['1'] = ['pandamonium#0', 'basicblue#0', 'basicred#0']; });
    expect(contaCriaturas(G(c), '1')).toBe(0);
    lancar(c, 'unicornpoison#0');
    expect(G(c).pendente).toBeNull(); // sem alvo: efeito não acontece (§6.8)
    expect(G(c).estabulos['1']).toContain('basicblue#0');
  });

  it('Back Kick devolve à mão e o dono descarta', () => {
    const c = mesa2((g) => { g.maos['0'] = ['backkick#0']; g.maos['1'] = ['gooddeal#0']; g.estabulos['1'] = ['rainbowaura#0']; });
    lancar(c, 'backkick#0');
    jogar(c, '0', 'escolher', 'rainbowaura#0');
    expect(G(c).pendente).toMatchObject({ jogador: '1', tipo: 'mao' });
    jogar(c, '1', 'escolher', 'gooddeal#0');
    expect(G(c).maos['1']).toEqual(['rainbowaura#0']);
  });

  it('Puppicorn vai para o jogador à esquerda no fim do turno', () => {
    const c = mesa2((g) => { g.estabulos['0'] = ['puppicorn#0']; });
    jogar(c, '0', 'comprarAcao');
    expect(G(c).estabulos['1']).toContain('puppicorn#0');
    expect(st(c).ctx.currentPlayer).toBe('1');
  });

  it('Unicorn Shrinkray troca os Unicorns do alvo por Babies', () => {
    const c = mesa2((g) => { g.maos['0'] = ['unicornshrinkray#0']; g.estabulos['1'] = ['basicblue#0', 'ginormous#0']; });
    jogar(c, '0', 'jogar', 'unicornshrinkray#0');
    jogar(c, '0', 'escolher', '1');
    expect(G(c).estabulos['1'].every((x) => def(x).tipo === 'bebe')).toBe(true);
    expect(G(c).estabulos['1']).toHaveLength(2);
    expect(G(c).descarte).toEqual(expect.arrayContaining(['basicblue#0', 'ginormous#0']));
  });

  it('Sharing is Caring: um Unicorn de cada estábulo é redistribuído', () => {
    const c = mesa2((g) => { g.maos['0'] = ['sharingiscaring#0']; g.estabulos['1'] = ['basicblue#0']; });
    const bebe = G(c).estabulos['0'][0];
    lancar(c, 'sharingiscaring#0');
    expect(G(c).pendente!.opcoes).toEqual([bebe]);
    jogar(c, '0', 'escolher', bebe);
    jogar(c, '0', 'escolher', 'basicblue#0');
    expect(G(c).pendente).toBeNull();
    expect([...G(c).estabulos['0'], ...G(c).estabulos['1']].sort()).toEqual([bebe, 'basicblue#0'].sort());
    expect(G(c).estabulos['0']).toHaveLength(1);
  });

  it('Unicorn Phoenix: pode descartar no lugar de ser destruída', () => {
    const c = mesa2((g) => { g.maos['0'] = ['unicornpoison#0']; g.maos['1'] = ['gooddeal#0']; g.estabulos['1'] = ['UU-Base-041-SE#0']; });
    lancar(c, 'unicornpoison#0');
    jogar(c, '0', 'escolher', 'UU-Base-041-SE#0');
    expect(G(c).pendente).toMatchObject({ jogador: '1', tipo: 'confirmar' });
    jogar(c, '1', 'escolher', 'sim');
    jogar(c, '1', 'escolher', 'gooddeal#0');
    expect(G(c).estabulos['1']).toContain('UU-Base-041-SE#0');
    expect(G(c).descarte).toContain('gooddeal#0');
  });

  it('Black Knight se sacrifica no lugar', () => {
    const c = mesa2((g) => { g.maos['0'] = ['unicornpoison#0']; g.estabulos['1'] = ['blackknight#0', 'basicblue#0']; });
    lancar(c, 'unicornpoison#0');
    jogar(c, '0', 'escolher', 'basicblue#0');
    jogar(c, '1', 'escolher', 'sim');
    expect(G(c).estabulos['1']).toContain('basicblue#0');
    expect(G(c).estabulos['1']).not.toContain('blackknight#0');
  });

  it('Queen Bee: outros não jogam Basic Unicorns', () => {
    const c = mesa2((g) => { g.maos['0'] = ['basicblue#0']; g.estabulos['1'] = ['queenbee#0']; });
    expect(jogar(c, '0', 'jogar', 'basicblue#0')).toBe(false);
  });

  it('Tiny Stable: 6º Unicorn obriga a sacrificar', () => {
    const cs = ['basicblue#0', 'basicred#0', 'basicgreen#0', 'basicorange#0', 'basicyellow#0'];
    const c = mesa2((g) => { g.maos['0'] = ['basicpurple#0']; g.estabulos['0'] = ['tinystable#0', ...cs]; });
    jogar(c, '0', 'jogar', 'basicpurple#0');
    expect(G(c).pendente).toMatchObject({ jogador: '0', tipo: 'carta' });
    jogar(c, '0', 'escolher', 'basicblue#0');
    expect(contaCriaturas(G(c), '0')).toBe(5);
  });

  it('Zombie Unicorn: descarta Unicorn, traz do descarte e pula para o Fim', () => {
    const z = 'UU-Base-027-02#0';
    const c = novo(2, (g) => { g.maos['0'] = ['basicblue#0']; g.maos['1'] = []; g.estabulos['0'] = [z]; g.descarte = ['ginormous#0']; });
    preparar(c, 2);
    expect(G(c).inicioDisponiveis).toContain(z);
    jogar(c, '0', 'usarInicio', z);
    jogar(c, '0', 'escolher', 'sim');
    jogar(c, '0', 'escolher', 'basicblue#0');
    jogar(c, '0', 'escolher', 'ginormous#0');
    expect(G(c).estabulos['0']).toContain('ginormous#0');
    expect(st(c).ctx.currentPlayer).toBe('1');
  });

  it('7 Unicorns vencem', () => {
    const cs = ['basicblue#0', 'basicred#0', 'basicgreen#0', 'basicorange#0', 'basicpurple#0', 'basicyellow#0'];
    const c = novo(3, (g) => { g.estabulos['0'] = cs; g.maos['0'] = ['basicindigo#0']; g.maos['1'] = []; g.maos['2'] = []; });
    preparar(c, 3);
    jogar(c, '0', 'comprar');
    jogar(c, '0', 'jogar', 'basicindigo#0');
    expect(st(c).ctx.gameover?.winner).toBe('0');
  });
});

describe('Unstable Oficial: pacote Dragons', () => {
  const drag = CARTAS.filter((d) => d.pacote === 'dragons');
  /** Mesa de 2 com dragons ligado; '0' na fase de acao e maos vazias (salvo o ajuste). */
  const mesaD = (ajuste: (G: S) => void) => {
    const c = novo(2, (g) => { g.maos['0'] = []; g.maos['1'] = []; ajuste(g); }, { pacotes: ['dragons'] });
    preparar(c, 2);
    jogar(c, '0', 'comprar');
    return c;
  };

  it('validarPacotes aceita dragons; 31 cartas, todas implementadas', () => {
    expect(validarPacotes(['dragons'])).toEqual(['base', 'dragons']);
    expect(drag).toHaveLength(31);
    expect(drag.filter((d) => !d.implementada)).toEqual([]);
  });

  it('setup com dragons: Berçário 13 + 6 Baby Dragoncorn, baralho com as cartas do pacote; base-only igual', () => {
    const c = novo(3, undefined, { pacotes: ['dragons'] });
    expect(G(c).pacotes).toEqual(['base', 'dragons']);
    expect(G(c).bercario).toHaveLength(19);
    expect(G(c).bercario.filter((x) => def(x).nome === 'Baby Dragoncorn')).toHaveLength(6);
    const naoBebe = CARTAS.filter((d) => (d.pacote === 'base' || d.pacote === 'dragons') && naEdicao(d) && d.tipo !== 'bebe').reduce((s, d) => s + d.qtd, 0);
    expect(G(c).baralho.length + 15).toBe(naoBebe);
    expect(G(c).log.some((l) => l.startsWith('Fora do baralho'))).toBe(false);
    const b = novo(3);
    expect(G(b).bercario).toHaveLength(13);
    expect([...G(b).baralho, ...Object.values(G(b).maos).flat()].some((x) => def(x).pacote === 'dragons')).toBe(false);
  });

  it("Dragon Slayer: Dragon's Breath não alcança seus Unicorns, Unicorn Poison sim", () => {
    const c = mesaD((g) => { g.maos['0'] = ['UU-Drag-007-02#0', 'unicornpoison#0']; g.estabulos['1'] = ['UU-Drag-003-03#0', 'basicblue#0']; });
    lancar(c, 'UU-Drag-007-02#0');
    expect(G(c).pendente).toBeNull(); // sem alvo (§6.8)
    expect(G(c).estabulos['1']).toContain('basicblue#0');
  });

  it("Dragon's Blessing: Downgrade no estábulo não tem efeito (Dragon's Curse não obriga a descartar)", () => {
    const c = novo(2, (g) => { g.maos['0'] = ['gooddeal#0']; g.maos['1'] = []; g.estabulos['0'] = ['UU-Drag-012-02#0', 'UU-Drag-011-03#0']; }, { pacotes: ['dragons'] });
    preparar(c, 2);
    expect(G(c).pendente).toBeNull();
    expect(G(c).maos['0']).toEqual(['gooddeal#0']);
    const d = novo(2, (g) => { g.maos['0'] = ['gooddeal#0']; g.maos['1'] = []; g.estabulos['0'] = ['UU-Drag-012-02#0']; }, { pacotes: ['dragons'] });
    preparar(d, 2);
    expect(G(d).pendente).toMatchObject({ jogador: '0', tipo: 'mao' });
  });

  it('Dragon Unicorn: ao sair do estábulo (devolvido à mão) pode DESTRUIR um Unicorn', () => {
    const c = mesaD((g) => { g.maos['0'] = ['backkick#0']; g.estabulos['1'] = ['UU-Drag-006-03#0']; });
    const bebe = G(c).estabulos['0'][0];
    lancar(c, 'backkick#0');
    jogar(c, '0', 'escolher', 'UU-Drag-006-03#0');
    expect(G(c).maos['1']).toContain('UU-Drag-006-03#0');
    jogar(c, '1', 'escolher', 'UU-Drag-006-03#0'); // Back Kick: o dono descarta primeiro
    expect(G(c).pendente).toMatchObject({ jogador: '1', tipo: 'confirmar' });
    jogar(c, '1', 'escolher', 'sim');
    jogar(c, '1', 'escolher', bebe);
    expect(G(c).bercario).toContain(bebe);
  });

  it('Dragon Kiss: busca uma Magic no baralho e a joga na hora', () => {
    const c = mesaD((g) => { g.maos['0'] = ['UU-Drag-010-03#0']; g.baralho = ['basicred#0', 'unicornpoison#0', 'basicgreen#0']; g.estabulos['1'] = ['basicblue#0']; });
    lancar(c, 'UU-Drag-010-03#0');
    expect(G(c).pendente!.opcoes).toEqual(['unicornpoison#0']);
    jogar(c, '0', 'escolher', 'unicornpoison#0');
    expect(G(c).pendente!.opcoes).toEqual(['basicblue#0']);
    jogar(c, '0', 'escolher', 'basicblue#0');
    expect(G(c).descarte).toEqual(expect.arrayContaining(['UU-Drag-010-03#0', 'unicornpoison#0', 'basicblue#0']));
  });

  it('Friendly Dragoncorn: cada jogador decide se compra', () => {
    const c = mesaD((g) => { g.maos['0'] = ['UU-Drag-022-03#0']; g.baralho = ['basicred#0', 'basicgreen#0', 'basicorange#0']; });
    lancar(c, 'UU-Drag-022-03#0');
    expect(G(c).pendente).toMatchObject({ jogador: '0', tipo: 'confirmar' });
    jogar(c, '0', 'escolher', 'sim');
    expect(G(c).pendente).toMatchObject({ jogador: '1', tipo: 'confirmar' });
    jogar(c, '1', 'pular');
    expect(G(c).maos['0']).toHaveLength(2); // 1 da fase de compra + 1 do efeito
    expect(G(c).maos['1']).toHaveLength(0);
  });
});

describe('Unstable Oficial: pacote Adventures', () => {
  const adv = CARTAS.filter((d) => d.pacote === 'adventures');
  const mesaA = (ajuste: (G: S) => void) => {
    const c = novo(2, (g) => { g.maos['0'] = []; g.maos['1'] = []; ajuste(g); }, { pacotes: ['adventures'] });
    preparar(c, 2);
    jogar(c, '0', 'comprar');
    return c;
  };

  it('validarPacotes aceita adventures; setup só e com dragons; 38 cartas, todas implementadas', () => {
    expect(validarPacotes(['adventures'])).toEqual(['base', 'adventures']);
    expect(validarPacotes(['dragons', 'adventures'])).toEqual(['base', 'dragons', 'adventures']);
    expect(adv).toHaveLength(38);
    expect(adv.filter((d) => !d.implementada)).toEqual([]);
    const c = novo(3, undefined, { pacotes: ['adventures'] });
    expect(G(c).bercario).toHaveLength(17);
    const naoBebe = CARTAS.filter((d) => (d.pacote === 'base' || d.pacote === 'adventures') && naEdicao(d) && d.tipo !== 'bebe' && d.implementada).reduce((s, d) => s + d.qtd, 0);
    expect(G(c).baralho.length + 15).toBe(naoBebe);
    expect(G(c).log.some((l) => l.startsWith('Fora do baralho'))).toBe(false);
    expect(['UU-Adv-035', 'UU-Adv-036', 'UU-Adv-038'].every((id) => [...G(c).baralho, ...Object.values(G(c).maos).flat()].includes(`${id}#0`))).toBe(true);
    const d = novo(4, undefined, { pacotes: ['dragons', 'adventures'] });
    expect(G(d).pacotes).toEqual(['base', 'dragons', 'adventures']);
    expect(G(d).bercario).toHaveLength(23);
  });

  it('Salty Seadogicorn: escolha "OU"; cada outro jogador descarta', () => {
    const c = mesaA((g) => { g.maos['0'] = ['UU-Adv-017#0']; g.maos['1'] = ['gooddeal#0']; });
    lancar(c, 'UU-Adv-017#0');
    expect(G(c).pendente).toMatchObject({ jogador: '0', tipo: 'confirmar', podePular: true });
    expect(G(c).pendente!.opcoes).toHaveLength(2);
    jogar(c, '0', 'escolher', 'Cada outro jogador DESCARTA 1');
    expect(G(c).pendente).toMatchObject({ jogador: '1', tipo: 'mao' });
    jogar(c, '1', 'escolher', 'gooddeal#0');
    expect(G(c).descarte).toContain('gooddeal#0');
  });

  it('Bungee Jumping: destruída, volta para a mão (ramo sem Downgrade some)', () => {
    const c = mesaA((g) => { g.maos['0'] = ['unicornpoison#0']; g.estabulos['1'] = ['UU-Adv-009#0']; });
    lancar(c, 'unicornpoison#0');
    jogar(c, '0', 'escolher', 'UU-Adv-009#0');
    expect(G(c).pendente).toMatchObject({ jogador: '1', opcoes: ['Voltar esta carta para a mão'] });
    jogar(c, '1', 'escolher', 'Voltar esta carta para a mão');
    expect(G(c).maos['1']).toContain('UU-Adv-009#0');
    expect(G(c).descarte).not.toContain('UU-Adv-009#0');
  });

  it('Unicorn Survival Kit: descarta 2 no lugar do Unicorn destruído', () => {
    const c = mesaA((g) => { g.maos['0'] = ['unicornpoison#0']; g.maos['1'] = ['gooddeal#0', 'backkick#0']; g.estabulos['1'] = ['UU-Adv-030#0', 'basicblue#0']; });
    lancar(c, 'unicornpoison#0');
    jogar(c, '0', 'escolher', 'basicblue#0');
    jogar(c, '1', 'escolher', 'sim');
    jogar(c, '1', 'escolher', 'gooddeal#0');
    jogar(c, '1', 'escolher', 'backkick#0');
    expect(G(c).estabulos['1']).toContain('basicblue#0');
    expect(G(c).maos['1']).toEqual([]);
  });

  it('Royal Hooves: puxa da mão de outro no lugar da compra', () => {
    const c = novo(2, (g) => { g.maos['0'] = []; g.maos['1'] = ['gooddeal#0']; g.estabulos['0'] = ['UU-Adv-029#0']; }, { pacotes: ['adventures'] });
    preparar(c, 2);
    jogar(c, '0', 'usarInicio', 'UU-Adv-029#0');
    jogar(c, '0', 'escolher', 'sim');
    jogar(c, '0', 'escolher', '1');
    expect(G(c).maos['0']).toEqual(['gooddeal#0']);
    expect(G(c).fase).toBe('acao');
  });

  it('Extremely Small Backpack: comprar obriga a descartar; mão vazia move a mochila', () => {
    const c = mesaA((g) => { g.maos['0'] = ['basicred#0']; g.maos['1'] = ['gooddeal#0']; g.estabulos['0'] = ['UU-Adv-032#0']; });
    expect(G(c).pendente).toMatchObject({ jogador: '0', tipo: 'mao' });
    const comprada = G(c).maos['0'].find((x) => x !== 'basicred#0')!;
    jogar(c, '0', 'escolher', comprada);
    lancar(c, 'basicred#0');
    expect(G(c).pendente).toMatchObject({ jogador: '0', tipo: 'jogador', opcoes: ['1'] });
    jogar(c, '0', 'escolher', '1');
    expect(G(c).estabulos['1']).toContain('UU-Adv-032#0');
  });

  it('The Black Spot: 7 Unicorns com um Basic não vencem', () => {
    const cs = ['basicblue#0', 'basicred#0', 'basicgreen#0', 'basicorange#0', 'basicpurple#0', 'basicyellow#0', 'UU-Adv-033#0'];
    const c = novo(3, (g) => { g.estabulos['0'] = cs; g.maos['0'] = ['basicindigo#0']; g.maos['1'] = []; g.maos['2'] = []; }, { pacotes: ['adventures'] });
    preparar(c, 3);
    jogar(c, '0', 'comprar');
    jogar(c, '0', 'jogar', 'basicindigo#0');
    expect(contaCriaturas(G(c), '0')).toBe(7);
    expect(st(c).ctx.gameover).toBeUndefined();
  });
});

describe('Unstable Oficial: Instants de evento (Fishing Rod, Flare Gun, Unicorn Net)', () => {
  const passa = (c: any) => { while (G(c).resposta) cru(c, G(c).resposta!.aguardando[0], 'passarResposta'); };
  const ROD = 'UU-Adv-035#0'; const FLARE = 'UU-Adv-036#0'; const NET = 'UU-Adv-038#0';
  /** 3 jogadores com Adventures; '0' na fase de acao (janela de Flare Gun do 1o turno passada por todos). */
  const mesa3 = (ajuste: (G: S) => void, pacotes = ['adventures']) => {
    const c = novo(3, (g) => { g.maos['0'] = []; g.maos['1'] = []; g.maos['2'] = []; ajuste(g); }, { pacotes });
    preparar(c, 3);
    jogar(c, '0', 'comprar');
    return c;
  };

  it('sem Adventures nada muda: nenhuma janela no início de turno nem em destruição', () => {
    const c = novo(3, (g) => { g.maos['0'] = ['unicornpoison#0']; g.maos['1'] = ['gooddeal#0']; g.maos['2'] = ['backkick#0']; g.estabulos['2'] = ['basicblue#0']; });
    for (let p = 0; p < 3; p++) if (!G(c).estabulos[String(p)].length) cru(c, String(p), 'escolherBebe', G(c).bercario[0]);
    expect(G(c).resposta).toBeNull();
    expect(G(c).fase).toBe('inicio');
    cru(c, '0', 'comprar');
    lancar(c, 'unicornpoison#0');
    cru(c, '0', 'escolher', 'basicblue#0');
    expect(G(c).resposta).toBeNull();
    expect(G(c).descarte).toContain('basicblue#0');
  });

  it('com Adventures, mas as 3 Instants em zona pública (descarte): sem janela', () => {
    const c = novo(3, (g) => { g.maos['0'] = []; g.maos['1'] = ['gooddeal#0']; g.maos['2'] = []; g.baralho = g.baralho.filter((x) => ![ROD, FLARE, NET].includes(x.split("#")[0] + "#0")); for (const p of ['0', '1', '2']) g.maos[p] = g.maos[p].filter((x) => ![ROD, FLARE, NET].includes(x.split("#")[0] + "#0")); g.descarte = [ROD, FLARE, NET]; }, { pacotes: ['adventures'] });
    for (let p = 0; p < 3; p++) if (!G(c).estabulos[String(p)].length) cru(c, String(p), 'escolherBebe', G(c).bercario[0]);
    expect(G(c).resposta).toBeNull();
  });

  it('Flare Gun: janela para todos (menos o jogador da vez) no início; quem joga faz pular Início e compra', () => {
    const c = novo(3, (g) => { g.maos['0'] = []; g.maos['1'] = [FLARE]; g.maos['2'] = ['gooddeal#0']; }, { pacotes: ['adventures'] });
    for (let p = 0; p < 3; p++) cru(c, String(p), 'escolherBebe', G(c).bercario[0]);
    expect(G(c).resposta?.evento).toMatchObject({ tipo: 'inicio', jogador: '0' });
    expect(G(c).resposta!.aguardando).toEqual(['1', '2']);
    expect(cru(c, '0', 'comprar')).toBe(false);
    expect(cru(c, '2', 'responder', 'gooddeal#0')).toBe(false);
    cru(c, '2', 'passarResposta');
    expect(cru(c, '1', 'responder', FLARE)).toBe(true);
    expect(G(c).resposta!.aguardando).toEqual(['2']); // Neigh sobre a Flare Gun
    cru(c, '2', 'passarResposta');
    expect(G(c).resposta).toBeNull();
    expect(G(c).fase).toBe('acao');
    expect(G(c).maos['0']).toEqual([]);
    expect(G(c).descarte).toContain(FLARE);
  });

  it('Flare Gun anulada por Neigh: o turno segue normal', () => {
    const c = novo(3, (g) => { g.maos['0'] = []; g.maos['1'] = [FLARE]; g.maos['2'] = ['neigh#0']; }, { pacotes: ['adventures'] });
    for (let p = 0; p < 3; p++) cru(c, String(p), 'escolherBebe', G(c).bercario[0]);
    cru(c, '1', 'responder', FLARE);
    cru(c, '2', 'responder', 'neigh#0');
    expect(G(c).resposta).toBeNull();
    expect(G(c).fase).toBe('inicio');
    expect(cru(c, '0', 'comprar')).toBe(true);
  });

  it('Fishing Rod: não serve como Neigh; no roubo, a carta vai para o estábulo de quem jogou', () => {
    const c = mesa3((g) => { g.maos['0'] = ['seductive#0']; g.maos['1'] = [ROD]; g.maos['2'] = ['gooddeal#0']; g.estabulos['2'] = ['basicblue#0']; });
    expect(jogar(c, '0', 'jogar', 'seductive#0')).toBe(true);
    expect(cru(c, '1', 'responder', ROD)).toBe(false); // janela de carta jogada (§7) so aceita Neigh
    while (G(c).resposta) cru(c, G(c).resposta!.aguardando[0], 'passarResposta');
    cru(c, '0', 'escolher', 'sim');
    cru(c, '0', 'escolher', 'basicblue#0');
    expect(G(c).resposta?.evento).toMatchObject({ tipo: 'roubar', carta: 'basicblue#0', jogador: '0' });
    expect(G(c).resposta!.aguardando).not.toContain('0'); // "another player"
    expect(cru(c, '1', 'responder', ROD)).toBe(true);
    passa(c);
    expect(G(c).estabulos['1']).toContain('basicblue#0');
    expect(G(c).estabulos['0']).not.toContain('basicblue#0');
    expect(G(c).vinculos).toEqual([]);
  });

  it('Fishing Rod: todos passam e o roubo segue (vínculo do Seductive mantido)', () => {
    const c = mesa3((g) => { g.maos['0'] = ['seductive#0']; g.maos['1'] = [ROD]; g.estabulos['2'] = ['basicblue#0']; });
    lancar(c, 'seductive#0');
    cru(c, '0', 'escolher', 'sim');
    cru(c, '0', 'escolher', 'basicblue#0');
    expect(G(c).resposta?.evento?.tipo).toBe('roubar');
    passa(c);
    expect(G(c).estabulos['0']).toContain('basicblue#0');
    expect(G(c).vinculos).toHaveLength(1);
  });

  it('Unicorn Net: na destruição, a carta vai para a mão de quem jogou; anulada por Neigh, a destruição segue', () => {
    const fixo = (n2: string) => (g: S) => { g.maos['0'] = ['unicornpoison#0']; g.maos['1'] = [NET]; g.maos['2'] = [n2]; g.estabulos['2'] = ['basicblue#0']; };
    const c = mesa3(fixo('gooddeal#0'));
    lancar(c, 'unicornpoison#0');
    cru(c, '0', 'escolher', 'basicblue#0');
    expect(G(c).resposta?.evento).toMatchObject({ tipo: 'morte', carta: 'basicblue#0', motivo: 'destruir' });
    expect(G(c).estabulos['2']).toContain('basicblue#0'); // ainda nao saiu
    cru(c, '1', 'responder', NET);
    passa(c);
    expect(G(c).maos['1']).toEqual(['basicblue#0']);
    expect(G(c).descarte).not.toContain('basicblue#0');

    const d = mesa3(fixo('neigh#0'));
    lancar(d, 'unicornpoison#0');
    cru(d, '0', 'escolher', 'basicblue#0');
    cru(d, '1', 'responder', NET);
    cru(d, '2', 'responder', 'neigh#0');
    passa(d);
    expect(G(d).descarte).toEqual(expect.arrayContaining(['basicblue#0', NET, 'neigh#0']));
  });

  it('Unicorn Net: vale para SACRIFÍCIO, inclusive de quem sacrifica ("any player")', () => {
    const c = mesa3((g) => { g.maos['0'] = ['twoforone#0', NET]; g.estabulos['0'] = ['basicred#0']; });
    lancar(c, 'twoforone#0');
    cru(c, '0', 'escolher', 'basicred#0');
    expect(G(c).resposta?.evento).toMatchObject({ tipo: 'morte', motivo: 'sacrificar' });
    expect(G(c).resposta!.aguardando).toEqual(['0']);
    cru(c, '0', 'responder', NET);
    expect(G(c).maos['0']).toContain('basicred#0');
  });
});

describe('Unstable Oficial: pacote Legends', () => {
  const lg = CARTAS.filter((d) => d.pacote === 'legends');
  const mesaL = (ajuste: (G: S) => void) => {
    const c = novo(2, (g) => {
      g.maos['0'] = []; g.maos['1'] = []; ajuste(g);
      if (Object.values(g.estabulos).every((e) => e.length)) g.fase = 'inicio'; // estabulos prontos: turn.onBegin inicia o turno
    }, { pacotes: ['legends'] });
    preparar(c, 2);
    jogar(c, '0', 'comprar');
    return c;
  };
  const conta = (ps: string[]) => {
    const ds = CARTAS.filter((d) => ps.includes(d.pacote) && naEdicao(d) && d.implementada);
    return { bebes: ds.filter((d) => d.tipo === 'bebe').length, resto: ds.filter((d) => d.tipo !== 'bebe').reduce((s, d) => s + d.qtd, 0) };
  };

  it('validarPacotes aceita legends; 33 cartas, todas implementadas', () => {
    expect(validarPacotes(['legends'])).toEqual(['base', 'legends']);
    expect(lg).toHaveLength(33);
    expect(lg.filter((d) => !d.implementada)).toEqual([]);
  });

  it("setup com ['legends'] e ['dragons','adventures','legends']: Berçário com os Babies do pacote e baralho completo", () => {
    const c = novo(3, undefined, { pacotes: ['legends'] });
    const k = conta(['base', 'legends']);
    expect(G(c).bercario).toHaveLength(16);
    expect(G(c).bercario.filter((x) => def(x).pacote === 'legends')).toHaveLength(3);
    expect(G(c).baralho.length + 15).toBe(k.resto);
    expect(G(c).log.some((l) => l.startsWith('Fora do baralho'))).toBe(false);
    const t = novo(4, undefined, { pacotes: ['dragons', 'adventures', 'legends'] });
    const kt = conta(['base', 'dragons', 'adventures', 'legends']);
    expect(G(t).pacotes).toEqual(['base', 'dragons', 'adventures', 'legends']);
    expect(G(t).bercario).toHaveLength(kt.bebes);
    expect(G(t).baralho.length + 20).toBe(kt.resto);
  });

  it('Berserkercorn: se destruída, o dono SACRIFICA um Unicorn', () => {
    const c = mesaL((g) => { g.maos['0'] = ['unicornpoison#0']; g.estabulos['1'] = ['UU-Lgnd-009#0', 'basicblue#0']; });
    lancar(c, 'unicornpoison#0');
    jogar(c, '0', 'escolher', 'UU-Lgnd-009#0');
    expect(G(c).pendente?.jogador).toBe('1');
    expect(G(c).pendente?.opcoes).toEqual(['basicblue#0']);
    jogar(c, '1', 'escolher', 'basicblue#0');
    expect(G(c).descarte).toEqual(expect.arrayContaining(['UU-Lgnd-009#0', 'basicblue#0']));
  });

  it('Divine Peace: suas cartas não DESTROEM (Unicorn Poison sem alvo)', () => {
    const c = mesaL((g) => { g.maos['0'] = ['unicornpoison#0']; g.estabulos['0'] = ['UU-Lgnd-027#0']; g.estabulos['1'] = ['basicblue#0']; });
    lancar(c, 'unicornpoison#0');
    expect(G(c).pendente).toBeNull();
    expect(G(c).estabulos['1']).toContain('basicblue#0');
  });

  it('Neigh, Peasant: a carta parada vai ao descarte e o jogador DESCARTA 1', () => {
    const c = mesaL((g) => { g.maos['0'] = ['unicornpoison#0', 'basicred#0']; g.maos['1'] = ['UU-Lgnd-033#0']; g.estabulos['1'] = ['basicblue#0']; });
    expect(jogar(c, '0', 'jogar', 'unicornpoison#0')).toBe(true);
    expect(jogar(c, '1', 'responder', 'UU-Lgnd-033#0')).toBe(true);
    while (G(c).resposta) jogar(c, G(c).resposta!.aguardando[0], 'passarResposta');
    expect(G(c).estabulos['1']).toContain('basicblue#0');
    expect(G(c).pendente).toMatchObject({ jogador: '0', tipo: 'mao' });
    jogar(c, '0', 'escolher', 'basicred#0');
    expect(G(c).maos['0']).not.toContain('basicred#0');
    expect(G(c).descarte).toEqual(expect.arrayContaining(['unicornpoison#0', 'UU-Lgnd-033#0', 'basicred#0']));
  });

  it('Critical Hit (mecânica nova): sacrifica e a Magic é jogada de novo', () => {
    const c = mesaL((g) => { g.maos['0'] = ['unicornpoison#0']; g.estabulos['0'] = ['UU-Lgnd-029#0']; g.estabulos['1'] = ['basicblue#0', 'basicred#0']; });
    lancar(c, 'unicornpoison#0');
    jogar(c, '0', 'escolher', 'basicblue#0');
    expect(G(c).pendente?.tipo).toBe('confirmar');
    jogar(c, '0', 'escolher', 'sim');
    expect(G(c).descarte).toContain('UU-Lgnd-029#0');
    expect(G(c).pendente?.opcoes).toEqual(['basicred#0']);
    jogar(c, '0', 'escolher', 'basicred#0');
    expect(G(c).estabulos['1'].filter((x) => x.startsWith('basic'))).toEqual([]);
  });

  it('Divine Unicorn (mecânica nova): olha 4 do topo, pega 2 e descarta o resto', () => {
    const c = novo(2, (g) => { g.maos['0'] = []; g.estabulos['0'] = ['UU-Lgnd-011#0']; }, { pacotes: ['legends'] });
    preparar(c, 2);
    const topo = G(c).baralho.slice(-4);
    expect(jogar(c, '0', 'usarInicio', 'UU-Lgnd-011#0')).toBe(true);
    expect(G(c).pendente?.tipo).toBe('lista');
    expect([...G(c).pendente!.opcoes].sort()).toEqual([...topo].sort());
    jogar(c, '0', 'escolher', topo[0]);
    jogar(c, '0', 'escolher', topo[1]);
    expect(G(c).maos['0']).toEqual([topo[0], topo[1]]);
    expect(G(c).descarte).toEqual(expect.arrayContaining(['UU-Lgnd-011#0', topo[2], topo[3]]));
  });
});

describe('Unstable Oficial: Rainbow Apocalypse (rainbow + apocalypse)', () => {
  const PS = ['rainbow', 'apocalypse'];
  const mesaR = (ajuste: (G: S) => void, comprar = true) => {
    const c = novo(2, (g) => {
      g.maos['0'] = []; g.maos['1'] = []; ajuste(g);
      if (Object.values(g.estabulos).every((e) => e.length)) g.fase = 'inicio';
    }, { pacotes: PS });
    preparar(c, 2);
    if (comprar) jogar(c, '0', 'comprar');
    return c;
  };
  const conta = (ps: string[]) => {
    const ds = CARTAS.filter((d) => ps.includes(d.pacote) && naEdicao(d) && d.implementada);
    return { bebes: ds.filter((d) => d.tipo === 'bebe').length, resto: ds.filter((d) => d.tipo !== 'bebe').reduce((s, d) => s + d.qtd, 0) };
  };

  it('validarPacotes aceita rainbow e apocalypse; 17 + 14 cartas, todas implementadas', () => {
    expect(validarPacotes(['rainbow'])).toEqual(['base', 'rainbow']);
    expect(validarPacotes(['apocalypse'])).toEqual(['base', 'apocalypse']);
    expect(CARTAS.filter((d) => d.pacote === 'rainbow')).toHaveLength(18);
    expect(CARTAS.filter((d) => d.pacote === 'apocalypse')).toHaveLength(13);
    expect(CARTAS.filter((d) => PS.includes(d.pacote) && !d.implementada)).toEqual([]);
  });

  it("setups ['rainbow'], ['apocalypse'] e os 5 pacotes: Berçário e baralho completos", () => {
    for (const [ps, n] of [[['rainbow'], 3], [['apocalypse'], 3], [['dragons', 'adventures', 'legends', 'rainbow', 'apocalypse'], 4]] as const) {
      const c = novo(n, undefined, { pacotes: [...ps] });
      const k = conta(['base', ...ps]);
      expect(G(c).pacotes).toEqual(['base', ...ps]);
      expect(G(c).bercario).toHaveLength(k.bebes);
      expect(G(c).baralho.length + 5 * n).toBe(k.resto);
      expect(G(c).log.some((l) => l.startsWith('Fora do baralho'))).toBe(false);
    }
    expect(G(novo(3, undefined, { pacotes: ['rainbow'] })).bercario.filter((x) => def(x).pacote === 'rainbow')).toHaveLength(2);
  });

  it('Heavenly Smite (Apocalypse): SACRIFICA todos os seus Unicorns, DESTROI 1 de cada outro e busca o "Angel Unicorn"', () => {
    const angel = 'UU-Base-034-02#0';
    const c = mesaR((g) => {
      if (!g.baralho.includes(angel)) g.baralho.unshift(angel);
      g.maos['0'] = ['UU-Apoc-013-02#0']; g.estabulos['0'] = ['basicred#0', 'basicblue#0']; g.estabulos['1'] = ['basicgreen#0', 'basicyellow#0'];
    });
    lancar(c, 'UU-Apoc-013-02#0');
    expect(G(c).descarte).toEqual(expect.arrayContaining(['basicred#0', 'basicblue#0']));
    expect(G(c).pendente).toMatchObject({ jogador: '0', tipo: 'carta', opcoes: ['basicgreen#0', 'basicyellow#0'] });
    jogar(c, '0', 'escolher', 'basicgreen#0');
    expect(G(c).pendente?.opcoes).toEqual([angel]); // nome exato
    jogar(c, '0', 'escolher', angel);
    expect(G(c).estabulos['0']).toEqual([angel]);
    expect(G(c).estabulos['1']).toEqual(['basicyellow#0']);
  });

  it('Unicorns of the Apocalypse: com menos de 4 Unicorns nada acontece (§6.7)', () => {
    const c = mesaR((g) => { g.maos['0'] = ['UU-Apoc-012-02#0']; g.estabulos['0'] = ['basicred#0', 'basicblue#0', 'basicgreen#0']; g.estabulos['1'] = ['basicyellow#0']; });
    lancar(c, 'UU-Apoc-012-02#0');
    expect(G(c).pendente).toBeNull();
    expect(G(c).estabulos['0']).toEqual(['basicred#0', 'basicblue#0', 'basicgreen#0']);
  });

  it('Unicorn Nap: o jogador escolhido pula o próximo turno', () => {
    const c = mesaR((g) => { g.maos['0'] = ['UU-Rain-013-02#0']; g.estabulos['0'] = ['basicred#0']; g.estabulos['1'] = ['basicblue#0']; });
    const turno = st(c).ctx.turn;
    lancar(c, 'UU-Rain-013-02#0');
    jogar(c, '0', 'escolher', '1');
    expect(st(c).ctx.currentPlayer).toBe('0');
    expect(st(c).ctx.turn).toBe(turno + 1);
    expect(G(c).pularTurno).toEqual([]);
    expect(G(c).log.some((l) => l.includes('pulou o turno'))).toBe(true);
  });

  it('The Magical Pugicorn: cada jogador escolhe 1 carta e passa para a esquerda (ao mesmo tempo)', () => {
    const c = mesaR((g) => { g.maos['0'] = ['UU-Rain-005-02#0', 'basicred#0']; g.maos['1'] = ['UU-Rain-003-02#0']; g.estabulos['0'] = ['basicblue#0']; g.estabulos['1'] = ['basicgreen#0']; });
    lancar(c, 'UU-Rain-005-02#0');
    expect(G(c).pendente).toMatchObject({ jogador: '0', tipo: 'mao' });
    jogar(c, '0', 'escolher', 'basicred#0');
    expect(G(c).pendente).toMatchObject({ jogador: '1', opcoes: ['UU-Rain-003-02#0'] });
    jogar(c, '1', 'escolher', 'UU-Rain-003-02#0');
    expect(G(c).maos['1']).toEqual(['basicred#0']);
    expect(G(c).maos['0']).toContain('UU-Rain-003-02#0');
  });

  it('Neigh, Thank You: carta parada e os dois jogadores podem COMPRAR (quem jogou o Neigh primeiro)', () => {
    const c = mesaR((g) => { g.maos['0'] = ['unicornpoison#0']; g.maos['1'] = ['UU-Rain-018-02#0']; g.estabulos['0'] = ['basicred#0']; g.estabulos['1'] = ['basicblue#0']; });
    const m0 = G(c).maos['0'].length;
    expect(jogar(c, '0', 'jogar', 'unicornpoison#0')).toBe(true);
    expect(jogar(c, '1', 'responder', 'UU-Rain-018-02#0')).toBe(true);
    while (G(c).resposta) jogar(c, G(c).resposta!.aguardando[0], 'passarResposta');
    expect(G(c).estabulos['1']).toContain('basicblue#0');
    expect(G(c).pendente).toMatchObject({ jogador: '1', tipo: 'confirmar' });
    jogar(c, '1', 'escolher', 'sim');
    expect(G(c).pendente).toMatchObject({ jogador: '0', tipo: 'confirmar' });
    jogar(c, '0', 'escolher', 'sim');
    expect(G(c).maos['1']).toHaveLength(1);
    expect(G(c).maos['0']).toHaveLength(m0);
  });

  it('The Tiniest Unicorn: imune ao DESTROY disparado (Unicorn of Death), não ao de Magic', () => {
    const c = mesaR((g) => { g.estabulos['0'] = ['UU-Apoc-008-02#0', 'basicred#0']; g.estabulos['1'] = ['UU-Rain-006-02#0', 'basicblue#0']; }, false);
    expect(jogar(c, '0', 'usarInicio', 'UU-Apoc-008-02#0')).toBe(true);
    jogar(c, '0', 'escolher', 'basicred#0');
    expect(G(c).pendente?.opcoes).toEqual(['basicblue#0']);
    const d = novo(2, (g) => { g.maos['0'] = ['unicornpoison#0']; g.maos['1'] = []; g.estabulos['0'] = ['basicred#0']; g.estabulos['1'] = ['UU-Rain-006-02#0']; g.fase = 'inicio'; }, { pacotes: PS });
    jogar(d, '0', 'comprar');
    lancar(d, 'unicornpoison#0');
    expect(G(d).pendente?.opcoes).toEqual(['UU-Rain-006-02#0']);
  });

  it('Cupcakes for Everyone: os Upgrades do dono valem para cada jogador (Double Dutch)', () => {
    const c = mesaR((g) => { g.estabulos['0'] = ['basicred#0']; g.estabulos['1'] = ['UU-Rain-016-02#0', 'doubledutch#0', 'basicblue#0']; });
    expect(G(c).acoes).toBe(2);
  });
});

describe('Unstable Oficial: pacote Christmas (xmas)', () => {
  const X = (n: number, k = 0) => `UU-Xmas-${String(n).padStart(3, '0')}#${k}`;
  const mesaX = (ajuste: (G: S) => void, comprar = true) => {
    const c = novo(2, (g) => {
      g.maos['0'] = []; g.maos['1'] = []; ajuste(g);
      if (Object.values(g.estabulos).every((e) => e.length)) g.fase = 'inicio';
    }, { pacotes: ['xmas'] });
    preparar(c, 2);
    if (comprar) jogar(c, '0', 'comprar');
    return c;
  };
  const passar = (c: any) => { while (G(c).resposta) jogar(c, G(c).resposta!.aguardando[0], 'passarResposta'); };

  it('validarPacotes aceita xmas; 28 cartas, todas implementadas; setup completo', () => {
    expect(validarPacotes(['xmas'])).toEqual(['base', 'xmas']);
    expect(CARTAS.filter((d) => d.pacote === 'xmas')).toHaveLength(28);
    expect(CARTAS.filter((d) => d.pacote === 'xmas' && !d.implementada)).toEqual([]);
    const c = novo(3, undefined, { pacotes: ['xmas'] });
    expect(G(c).bercario).toHaveLength(16);
    expect(G(c).log.some((l) => l.startsWith('Fora do baralho'))).toBe(false);
  });

  it('Nutcrackercorn: Babies do dono não podem ser destruídos nem roubados', () => {
    const c = mesaX((g) => { g.maos['0'] = ['unicornpoison#0']; g.estabulos['0'] = ['basicred#0']; g.estabulos['1'] = [X(13), X(1), 'basicblue#0']; });
    lancar(c, 'unicornpoison#0');
    expect(G(c).pendente?.opcoes).toEqual([X(13), 'basicblue#0']);
  });

  it('Ugly Holiday Sweater: Flying Krampuscorn não rouba o Baby; sem o suéter, rouba', () => {
    const c = mesaX((g) => { g.maos['0'] = [X(9)]; g.estabulos['0'] = ['basicred#0']; g.estabulos['1'] = [X(24), X(1)]; });
    lancar(c, X(9));
    expect(G(c).pendente).toBeNull();
    expect(G(c).estabulos['1']).toContain(X(1));
    const d = mesaX((g) => { g.maos['0'] = [X(9)]; g.estabulos['0'] = ['basicred#0']; g.estabulos['1'] = [X(1)]; });
    lancar(d, X(9));
    jogar(d, '0', 'escolher', 'sim');
    jogar(d, '0', 'escolher', X(1));
    expect(G(d).estabulos['0']).toContain(X(1));
  });

  it('Humbug: Magical Unicorn não entra no estábulo', () => {
    const c = mesaX((g) => { g.maos['0'] = [X(17)]; g.estabulos['0'] = [X(25), 'basicred#0']; g.estabulos['1'] = ['basicblue#0']; });
    expect(jogar(c, '0', 'jogar', X(17))).toBe(false);
  });

  it('Uneaten Fruitcake: 7 Unicorns não vencem; Oh, Deer: Unicorns viram Reindeer (não contam)', () => {
    const sete = ['basicred#0', 'basicred#1', 'basicred#2', 'basicblue#0', 'basicblue#1', 'basicblue#2'];
    const c = mesaX((g) => { g.estabulos['0'] = [...sete.slice(0, 6), 'basicyellow#0', X(28)]; g.estabulos['1'] = ['basicpurple#0']; });
    expect(st(c).ctx.gameover).toBeUndefined();
    const d = mesaX((g) => { g.estabulos['0'] = [...sete.slice(0, 6), 'basicyellow#0', X(27)]; g.estabulos['1'] = ['basicpurple#0']; });
    expect(contaCriaturas(G(d), '0')).toBe(0);
    expect(st(d).ctx.gameover).toBeUndefined();
  });

  it('Friendly Snowmancorn + Naughty List: ao DESTRUIR, sacrifica o Snowmancorn e DESCARTA 1', () => {
    const c = mesaX((g) => { g.maos['0'] = ['unicornpoison#0', 'neigh#0']; g.estabulos['0'] = [X(10), X(26), 'basicred#0']; g.estabulos['1'] = ['basicblue#0']; });
    lancar(c, 'unicornpoison#0');
    jogar(c, '0', 'escolher', 'basicblue#0');
    expect(G(c).estabulos['0']).not.toContain(X(10));
    expect(G(c).descarte).toContain(X(10));
    expect(G(c).pendente).toMatchObject({ jogador: '0', tipo: 'mao' });
  });

  it('Winter Wondercorn: Upgrade entra -> COMPRA 1; Gingerbread Stable: Unicorn entra -> pode COMPRAR 1', () => {
    const c = mesaX((g) => { g.maos['0'] = ['doubledutch#0']; g.estabulos['0'] = [X(17)]; g.estabulos['1'] = ['basicblue#0']; });
    const m = G(c).maos['0'].length;
    lancar(c, 'doubledutch#0');
    expect(G(c).maos['0']).toHaveLength(m);
    const d = mesaX((g) => { g.maos['0'] = ['basicred#0']; g.estabulos['0'] = [X(23), X(1)]; g.estabulos['1'] = ['basicblue#0']; });
    const n = G(d).maos['0'].length;
    lancar(d, 'basicred#0');
    expect(G(d).pendente).toMatchObject({ jogador: '0', tipo: 'confirmar' });
    jogar(d, '0', 'escolher', 'sim');
    expect(G(d).maos['0']).toHaveLength(n);
  });

  it('Not-So-Secret Santacorn: olha 2, fica com 1 e dá a outra a outro jogador', () => {
    const c = mesaX((g) => { g.maos['0'] = [X(12)]; g.estabulos['0'] = ['basicred#0']; g.estabulos['1'] = ['basicblue#0']; });
    const topo = G(c).baralho.slice(-2);
    lancar(c, X(12));
    jogar(c, '0', 'escolher', 'sim');
    expect([...G(c).pendente!.opcoes].sort()).toEqual([...topo].sort());
    jogar(c, '0', 'escolher', topo[0]);
    expect(G(c).pendente).toMatchObject({ tipo: 'jogador', opcoes: ['1'] });
    jogar(c, '0', 'escolher', '1');
    expect(G(c).maos['0']).toContain(topo[0]);
    expect(G(c).maos['1']).toEqual([topo[1]]);
  });

  it('Nog Wild: DESCARTA quantas quiser, COMPRA o mesmo número e joga outro turno', () => {
    const c = mesaX((g) => { g.maos['0'] = [X(19), 'neigh#0', 'neigh#1']; g.estabulos['0'] = ['basicred#0']; g.estabulos['1'] = ['basicblue#0']; });
    const m = G(c).maos['0'].length - 1;
    lancar(c, X(19));
    jogar(c, '0', 'escolher', '2');
    jogar(c, '0', 'escolher', 'neigh#0');
    jogar(c, '0', 'escolher', 'neigh#1');
    expect(G(c).maos['0']).toHaveLength(m);
    expect(G(c).maos['0']).not.toContain('neigh#0');
    expect(st(c).ctx.currentPlayer).toBe('0');
  });

  it('Unicorn Caroler: quem dá Neigh na sua carta te dá 1 carta da mão', () => {
    const c = mesaX((g) => { g.maos['0'] = ['basicred#0']; g.maos['1'] = ['neigh#0', 'unicornpoison#0']; g.estabulos['0'] = [X(15)]; g.estabulos['1'] = ['basicblue#0']; });
    expect(jogar(c, '0', 'jogar', 'basicred#0')).toBe(true);
    expect(jogar(c, '1', 'responder', 'neigh#0')).toBe(true);
    passar(c);
    expect(G(c).estabulos['0']).not.toContain('basicred#0');
    expect(G(c).pendente).toMatchObject({ jogador: '1', tipo: 'mao' });
    jogar(c, '1', 'escolher', 'unicornpoison#0');
    expect(G(c).maos['0']).toContain('unicornpoison#0');
  });

  it('Jingle All the Neigh: para a carta e quem jogou pode COMPRAR', () => {
    const c = mesaX((g) => { g.maos['0'] = ['basicred#0']; g.maos['1'] = [X(21)]; g.estabulos['0'] = [X(1)]; g.estabulos['1'] = ['basicblue#0']; });
    expect(jogar(c, '0', 'jogar', 'basicred#0')).toBe(true);
    expect(jogar(c, '1', 'responder', X(21))).toBe(true);
    passar(c);
    expect(G(c).descarte).toContain('basicred#0');
    expect(G(c).pendente).toMatchObject({ jogador: '1', tipo: 'confirmar' });
    jogar(c, '1', 'escolher', 'sim');
    expect(G(c).maos['1']).toHaveLength(1);
  });

  it('Helper Elficorn: com mais de 4 Unicorns não compra', () => {
    const c = mesaX((g) => { g.estabulos['0'] = [X(11), 'basicred#0', 'basicred#1', 'basicred#2', 'basicblue#0']; g.estabulos['1'] = ['basicblue#1']; }, false);
    const m = G(c).maos['0'].length;
    expect(jogar(c, '0', 'usarInicio', X(11))).toBe(true);
    expect(G(c).maos['0']).toHaveLength(m);
    const d = mesaX((g) => { g.estabulos['0'] = [X(11), 'basicred#0']; g.estabulos['1'] = ['basicblue#1']; }, false);
    jogar(d, '0', 'usarInicio', X(11));
    expect(G(d).maos['0']).toHaveLength(m + 1);
  });
});

describe('Unstable Oficial: alvo antes do Neigh (livreto, Opção 1)', () => {
  const prep = (alvo?: string) => {
    const c = novo(3, (g) => { g.maos['0'] = ['unfairbargain#0']; g.maos['1'] = ['neigh#0', 'basicred#0']; g.maos['2'] = ['basicblue#0']; }, alvo ? { alvo } : undefined);
    preparar(c, 3);
    cru(c, '0', 'comprar');
    return c;
  };

  it('Opção 1: declara o alvo, depois abre a janela de Neigh, e o efeito usa o alvo declarado', () => {
    const c = prep('antes');
    expect(cru(c, '0', 'jogar', 'unfairbargain#0')).toBe(true);
    expect(G(c).pendente?.tipo).toBe('jogador');
    expect(G(c).resposta).toBeNull();
    expect(cru(c, '0', 'escolher', '2')).toBe(true);
    expect(G(c).resposta?.aguardando).toContain('1');
    while (G(c).resposta) cru(c, G(c).resposta!.aguardando[0], 'passarResposta');
    expect(G(c).pendente).toBeNull(); // nao pergunta o alvo de novo
    expect(G(c).alvoDecl).toBeNull();
  });

  it('Opção 2 (padrão): a janela de Neigh vem antes e o alvo é escolhido depois', () => {
    const c = prep();
    expect(cru(c, '0', 'jogar', 'unfairbargain#0')).toBe(true);
    expect(G(c).resposta).not.toBeNull();
    while (G(c).resposta) cru(c, G(c).resposta!.aguardando[0], 'passarResposta');
    expect(G(c).pendente?.tipo).toBe('jogador');
  });
});

describe('Unstable Oficial: variantes da 2a edição do Base (carta id~2)', () => {
  const resolve = (c: any) => { while (G(c).pendente) { const p = G(c).pendente!; if (!jogar(c, p.jogador, 'escolher', p.opcoes[0])) break; } };

  it('2a ed.: Base tem a variante ~2 e a 1a tem a original; texto novo', () => {
    const ids = (c: any) => [...G(c).baralho, ...Object.values(G(c).maos).flat()].map((x) => x.split('#')[0]);
    const e2 = ids(novo(3)); const e1 = ids(novo(3, undefined, { edicao: '1' }));
    expect(e2).toContain('mermaid~2'); expect(e2).not.toContain('mermaid');
    expect(e1).toContain('mermaid'); expect(e1).not.toContain('mermaid~2');
    expect(def('mermaid~2#0').texto).toMatch(/ANOTHER player/);
  });

  it('Mermaid 2a: obrigatória e só em estábulo de outro jogador (Americorn: puxa de outro)', () => {
    const c = mesa2((g) => { g.maos['0'] = ['mermaid~2#0']; g.estabulos['0'] = ['basicred#0']; });
    lancar(c, 'mermaid~2#0');
    expect(G(c).pendente?.opcoes).toHaveLength(1);
    expect(G(c).pendente?.opcoes).not.toContain('basicred#0');
    const d = mesa2((g) => { g.maos['0'] = ['americorn~2#0']; g.maos['1'] = ['gooddeal#0']; });
    lancar(d, 'americorn~2#0');
    resolve(d);
    expect(G(d).maos['0']).toContain('gooddeal#0');
  });

  it('Llamacorn: cada jogador descarta 1 e o descarte NÃO volta ao baralho', () => {
    const c = mesa2((g) => { g.maos['0'] = ['UU-Base-030-SE#0', 'gooddeal#0']; g.maos['1'] = ['changeofluck#0']; });
    const n = G(c).baralho.length;
    lancar(c, 'UU-Base-030-SE#0');
    resolve(c);
    expect(G(c).descarte).toEqual(expect.arrayContaining(['gooddeal#0', 'changeofluck#0']));
    expect(G(c).baralho).toHaveLength(n);
  });

  it('Blinding Light 2a: Ginormous deixa de contar 2 (1a ed. continua contando 2)', () => {
    const c2 = mesa2((g) => { g.estabulos['0'] = ['blindinglight~2#0', 'ginormous#0']; });
    const c1 = mesa2((g) => { g.estabulos['0'] = ['blindinglight#0', 'ginormous#0']; });
    expect(contaCriaturas(G(c2), '0')).toBe(1);
    expect(contaCriaturas(G(c1), '0')).toBe(2);
  });
});

describe('Unstable Oficial: pacotes Chaos e Control (Ultimates, respostas, eventos, substituições)', () => {
  const passa = (c: any) => { while (G(c).resposta) cru(c, G(c).resposta!.aguardando[0], 'passarResposta'); };
  const pend = (c: any) => G(c).pendente;
  /** 2 jogadores, '0' na fase de acao (comprou 1 carta boa do topo); sem Instants no baralho (nada de janela inesperada). */
  function mesaC(ajuste: (g: S) => void, pacotes = ['chaos', 'control']) {
    const c = novo(2, (g) => {
      g.maos['0'] = []; g.maos['1'] = []; g.estabulos['0'] = ['basicpurple#0']; g.estabulos['1'] = ['basicyellow#0'];
      ajuste(g);
      const usados = [...Object.values(g.maos).flat(), ...Object.values(g.estabulos).flat(), 'basicorange#0'];
      g.baralho = g.baralho.filter((x) => !usados.includes(x) && def(x).tipo !== 'instant');
      g.baralho.push('basicorange#0');
      g.fase = 'inicio';
    }, { pacotes });
    jogar(c, '0', 'comprar');
    return c;
  }

  it('catálogo: 19 cartas por pacote, 9 Ultimates (Unicorn tipo magico); só Trapped Chest fica fora', () => {
    expect(validarPacotes(['chaos', 'control'])).toEqual(['base', 'chaos', 'control']);
    expect(PACOTES.filter((p) => ['chaos', 'control'].includes(p.id)).every((p) => p.pronto)).toBe(true);
    for (const pk of ['chaos', 'control']) {
      const ds = CARTAS.filter((d) => d.pacote === pk);
      expect(ds).toHaveLength(19);
      expect(ds.filter((d) => d.ultimate)).toHaveLength(9);
      expect(ds.filter((d) => d.ultimate).every((d) => d.tipo === 'magico')).toBe(true);
    }
    expect(CARTAS.filter((d) => ['chaos', 'control'].includes(d.pacote) && !d.implementada).map((d) => d.id)).toEqual(['UU-Chao-004']);
    expect(CARTAS.filter((d) => d.pacote === 'nsfw' && d.ultimate)).toHaveLength(0);
    const c = novo(3, undefined, { pacotes: ['chaos', 'control'] });
    expect(G(c).log.some((l) => l.startsWith('Fora do baralho') && l.includes('Trapped Chest'))).toBe(true);
    expect([...G(c).baralho, ...Object.values(G(c).maos).flat()].some((x) => x.startsWith('UU-Chao-004'))).toBe(false);
  });

  it('Ultimate: sem custo pagável não pode ser jogado (mão e estábulo intactos); pago, entra e conta 1 Unicorn', () => {
    const c = mesaC((g) => { g.maos['0'] = ['UU-Chao-018#0', 'UU-Cntl-044#0']; g.estabulos['0'] = ['basicblue#0', 'basicred#0']; });
    const mao = [...G(c).maos['0']];
    expect(cru(c, '0', 'jogar', 'UU-Chao-018#0')).toBe(false); // SACRIFICE 3 cards com 2 cartas
    expect(cru(c, '0', 'jogar', 'UU-Cntl-044#0')).toBe(false); // Archangel's Blessing sem Upgrade/Downgrade
    expect(G(c).maos['0']).toEqual(mao);
    expect(G(c).estabulos['0']).toEqual(['basicblue#0', 'basicred#0']);
    const d = mesaC((g) => { g.maos['0'] = ['UU-Chao-018#0']; g.estabulos['0'] = ['basicblue#0', 'basicred#0', 'basicgreen#0']; });
    lancar(d, 'UU-Chao-018#0');
    for (const id of ['basicblue#0', 'basicred#0', 'basicgreen#0']) jogar(d, '0', 'escolher', id);
    expect(G(d).estabulos['0']).toEqual(['UU-Chao-018#0']);
    expect(contaCriaturas(G(d), '0')).toBe(1);
    expect(G(d).descarte).toContain('basicred#0');
  });

  it('Unicorn of Misfortune: efeito obrigatório de início de turno faz os outros descartarem', () => {
    const c = novo(2, (g) => { g.maos['0'] = []; g.maos['1'] = ['basicred#0', 'basicgreen#0']; g.estabulos['0'] = ['UU-Chao-024#0']; g.estabulos['1'] = ['basicyellow#0']; g.fase = 'inicio'; }, { pacotes: ['chaos'] });
    expect(pend(c)).toMatchObject({ jogador: '1', tipo: 'mao' });
    jogar(c, '1', 'escolher', 'basicred#0');
    expect(G(c).descarte).toContain('basicred#0');
    expect(pend(c)).toBeNull();
  });

  it('Conniving Artistry: Unicorn que seria destruído fica se o dono sacrifica um Downgrade', () => {
    const c = mesaC((g) => { g.maos['0'] = ['unicornpoison#0']; g.estabulos['1'] = ['UU-Cntl-021#0', 'basicgreen#0', 'brokenstable#0']; });
    lancar(c, 'unicornpoison#0');
    jogar(c, '0', 'escolher', 'basicgreen#0');
    expect(pend(c)).toMatchObject({ jogador: '1', tipo: 'confirmar' });
    jogar(c, '1', 'escolher', 'sim');
    jogar(c, '1', 'escolher', 'brokenstable#0');
    expect(G(c).estabulos['1']).toEqual(['UU-Cntl-021#0', 'basicgreen#0']);
    expect(G(c).descarte).toContain('brokenstable#0');
  });

  it('Unwind and Rewind: a carta de outro jogador volta ao topo do baralho; só vale contra carta alheia', () => {
    const c = mesaC((g) => { g.maos['0'] = ['basicblue#0']; g.maos['1'] = ['UU-Cntl-003#0']; });
    const n = G(c).baralho.length;
    expect(jogar(c, '0', 'jogar', 'basicblue#0')).toBe(true);
    expect(cru(c, '1', 'responder', 'UU-Cntl-003#0')).toBe(true);
    passa(c);
    expect(G(c).baralho).toHaveLength(n + 1);
    expect(G(c).baralho[G(c).baralho.length - 1]).toBe('basicblue#0');
    expect(G(c).estabulos['0']).not.toContain('basicblue#0');
    expect(G(c).descarte).toContain('UU-Cntl-003#0');
  });

  it('Absorb and Reflect: a Magic de outro jogador vai para a mão de quem respondeu e é jogada na hora', () => {
    const c = mesaC((g) => { g.maos['0'] = ['gooddeal#0']; g.maos['1'] = ['UU-Chao-003#0']; });
    expect(jogar(c, '0', 'jogar', 'gooddeal#0')).toBe(true);
    expect(cru(c, '1', 'responder', 'UU-Chao-003#0')).toBe(true);
    passa(c);
    expect(pend(c)).toMatchObject({ jogador: '1', tipo: 'mao' }); // Good Deal de '1': compra 3 e descarta 1
    jogar(c, '1', 'escolher', pend(c)!.opcoes[0]);
    expect(G(c).maos['1']).toHaveLength(2);
    expect(G(c).descarte).toContain('gooddeal#0');
    expect(G(c).log.some((l) => l.includes('capturada'))).toBe(true);
  });

  it('Bulletproof Vest: janela de evento só com Chaos/Control; a destruição é impedida e o dono compra', () => {
    const c = mesaC((g) => { g.maos['0'] = ['unicornpoison#0']; g.maos['1'] = ['UU-Cntl-004#0']; g.estabulos['1'] = ['basicgreen#0']; });
    expect(jogar(c, '0', 'jogar', 'unicornpoison#0')).toBe(true);
    cru(c, '1', 'passarResposta'); // janela de Neigh da Magic
    cru(c, '0', 'escolher', 'basicgreen#0');
    expect(G(c).resposta?.evento).toMatchObject({ tipo: 'morte', motivo: 'destruir', de: '1' });
    expect(cru(c, '0', 'responder', 'UU-Cntl-004#0')).toBe(false); // nao e dele
    expect(cru(c, '1', 'responder', 'UU-Cntl-004#0')).toBe(true);
    passa(c);
    expect(G(c).estabulos['1']).toContain('basicgreen#0');
    expect(G(c).maos['1']).toHaveLength(1);
    expect(G(c).descarte).toContain('UU-Cntl-004#0');
  });

  it('Imitation: o Unicorn jogado entra e quem respondeu baixa um Basic da mão', () => {
    const c = mesaC((g) => { g.maos['0'] = ['basicblue#0']; g.maos['1'] = ['UU-Cntl-006#0', 'basicred#0']; });
    expect(jogar(c, '0', 'jogar', 'basicblue#0')).toBe(true);
    expect(cru(c, '1', 'responder', 'UU-Cntl-006#0')).toBe(true);
    passa(c);
    jogar(c, '1', 'escolher', 'basicred#0');
    expect(G(c).estabulos['0']).toContain('basicblue#0');
    expect(G(c).estabulos['1']).toContain('basicred#0');
  });

  it('Unicorn Tax: depois de comprar, descarta uma carta', () => {
    const c = mesaC((g) => { g.estabulos['0'] = ['basicblue#0', 'UU-Cntl-027#0']; });
    expect(pend(c)).toMatchObject({ jogador: '0', tipo: 'mao' });
  });

  it('Elusive Oceloticorn: outros jogadores não podem jogar Neigh e a própria carta não leva Neigh', () => {
    const c = mesaC((g) => { g.maos['0'] = ['basicblue#0']; g.maos['1'] = ['neigh#0']; g.estabulos['0'] = ['UU-Cntl-026#0']; });
    expect(jogar(c, '0', 'jogar', 'basicblue#0')).toBe(true);
    expect(G(c).resposta).toBeNull();
    expect(G(c).estabulos['0']).toContain('basicblue#0');
    const d = mesaC((g) => { g.maos['0'] = ['UU-Cntl-026#0']; g.maos['1'] = ['neigh#0']; g.estabulos['0'] = ['basicblue#0', 'basicred#0']; });
    expect(jogar(d, '0', 'jogar', 'UU-Cntl-026#0')).toBe(true);
    expect(cru(d, '1', 'responder', 'neigh#0')).toBe(false);
    passa(d);
    expect(G(d).estabulos['0']).toContain('UU-Cntl-026#0');
  });

  it('Puppetmaster: cada DISCARD seu faz outro jogador descartar também', () => {
    const c = mesaC((g) => { g.maos['0'] = ['gooddeal#0']; g.maos['1'] = ['basicred#0', 'basicgreen#0']; g.estabulos['0'] = ['UU-Chao-021#0']; });
    lancar(c, 'gooddeal#0');
    jogar(c, '0', 'escolher', pend(c)!.opcoes[0]); // Good Deal: DRAW 3, DISCARD 1
    expect(pend(c)).toMatchObject({ jogador: '0', tipo: 'confirmar' });
    jogar(c, '0', 'escolher', '1');
    jogar(c, '0', 'escolher', '1');
    expect(pend(c)).toMatchObject({ jogador: '1', tipo: 'mao' });
    jogar(c, '1', 'escolher', 'basicred#0');
    expect(G(c).descarte).toContain('basicred#0');
  });

  it('Hypnocorn: descartar impede o efeito de entrada do Unicorn de outro jogador', () => {
    const c = mesaC((g) => { g.maos['0'] = ['UU-Base-030-SE#0', 'basicblue#0']; g.maos['1'] = ['basicred#0']; g.estabulos['1'] = ['UU-Cntl-061#0']; });
    const mao0 = G(c).maos['0'].length - 1;
    lancar(c, 'UU-Base-030-SE#0'); // Llamacorn: each player DISCARDs
    expect(pend(c)).toMatchObject({ jogador: '1', tipo: 'confirmar' });
    jogar(c, '1', 'escolher', 'sim');
    jogar(c, '1', 'escolher', 'basicred#0');
    expect(pend(c)).toBeNull();
    expect(G(c).maos['0']).toHaveLength(mao0);
    expect(G(c).estabulos['0']).toContain('UU-Base-030-SE#0');
  });

  it('Shadow Unicorn: Unicorn sacrificado de outro vai para a mão de quem a tem, descartando 1', () => {
    const c = mesaC((g) => { g.maos['0'] = ['UU-Cntl-019#0']; g.maos['1'] = ['basicgreen#0', 'basicyellow#0']; g.estabulos['0'] = ['basicblue#0', 'basicred#0']; g.estabulos['1'] = ['UU-Chao-022#0']; });
    lancar(c, 'UU-Cntl-019#0'); // The Ancestor: SACRIFICE a Unicorn, depois busca um no baralho
    jogar(c, '0', 'escolher', 'basicblue#0');
    expect(pend(c)).toMatchObject({ jogador: '1', tipo: 'confirmar' });
    jogar(c, '1', 'escolher', '1');
    jogar(c, '1', 'escolher', 'basicgreen#0');
    expect(G(c).maos['1']).toContain('basicblue#0');
    expect(G(c).estabulos['0']).not.toContain('basicblue#0');
    expect(G(c).descarte).toContain('basicgreen#0');
  });

  it('Frankencorn: sacrifica-se para pegar e jogar a carta de outro jogador', () => {
    const c = mesaC((g) => { g.maos['0'] = ['basicblue#0']; g.maos['1'] = ['basicred#0']; g.estabulos['1'] = ['UU-Chao-020#0']; });
    expect(jogar(c, '0', 'jogar', 'basicblue#0')).toBe(true);
    expect(cru(c, '1', 'responder', 'UU-Chao-020#0')).toBe(true);
    passa(c);
    expect(G(c).estabulos['1']).toContain('basicblue#0');
    expect(G(c).estabulos['0']).not.toContain('basicblue#0');
    expect(G(c).descarte).toContain('UU-Chao-020#0');
  });
});

describe('Unstable Oficial: correções da revisão', () => {
  it('Backpack com todos sem cartas fica onde está (sem ciclo)', () => {
    const c = novo(2, (g) => { g.maos['0'] = []; g.maos['1'] = []; g.baralho.push('UU-Adv-032#0'); });
    preparar(c, 2);
    jogar(c, '0', 'comprar');
    expect(jogar(c, '0', 'jogar', 'UU-Adv-032#0', '1')).toBe(true);
    while (G(c).resposta) jogar(c, G(c).resposta!.aguardando[0], 'passarResposta');
    expect(G(c).estabulos['1']).toContain('UU-Adv-032#0');
    expect(G(c).pendente?.tarefa.acao.f).not.toBe('mochila');
  });
  it('playerView não envia fila nem a tarefa interna', () => {
    const c = novo(2);
    const tarefa = { sel: 'basicred#0' };
    const cheio = { ...G(c), fila: [tarefa], pendente: { tipo: 'lista', jogador: '0', opcoes: ['basicred#0'], tarefa } };
    for (const playerID of ['0', '1', null]) {
      const v = (UnstableOficialGame.playerView as any)({ G: cheio, playerID });
      expect(v.fila).toEqual([]);
      expect(v.pendente.tarefa).toBeUndefined();
      expect(JSON.stringify(v.pendente).includes('basicred')).toBe(playerID === '0');
    }
  });
});
