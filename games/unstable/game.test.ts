import { describe, it, expect } from 'vitest';
import { Client } from 'boardgame.io/client';
import { UnstableGame, contaCriaturas, type UnstableState } from './game';
import { CARTAS, PACOTES, def, ehDragao, slug, validarPacotes } from './cartas';
import { validarModo } from './modos';

// Fonte: docs/manuais/estabulo-selvagem.md. Setup embrulhado para fixar maos/baralho.
function novo(n: number, ajuste?: (G: UnstableState) => void, setupData?: any): any {
  const game = { ...UnstableGame, setup: (a: any) => { const G = (UnstableGame.setup as any)(a, setupData); ajuste?.(G); return G; } };
  return Client({ game: game as any, numPlayers: n, playerID: '0' });
}
const st = (c: any) => c.store.getState();
const G = (c: any): UnstableState => st(c).G;
function jogar(c: any, pid: string, tipo: string, ...args: any[]): boolean {
  const antes = st(c)._stateID;
  c.store.dispatch({ type: 'MAKE_MOVE', payload: { type: tipo, args, playerID: pid, credentials: undefined } });
  return st(c)._stateID !== antes;
}
function preparar(c: any, n: number) {
  for (let p = 0; p < n; p++) expect(jogar(c, String(p), 'escolherBebe', G(c).bercario[0])).toBe(true);
}
const total = (filtro: (d: (typeof CARTAS)[number]) => boolean) => CARTAS.filter(filtro).reduce((s, d) => s + d.qtd, 0);

describe('Unstable Unicorns: catálogo (§8, §9)', () => {
  it('ids = slug do nome, únicos; contagens por pacote', () => {
    expect(new Set(CARTAS.map((d) => d.id)).size).toBe(CARTAS.length);
    for (const d of CARTAS) expect(d.id).toBe(slug(d.nome));
    expect(total((d) => !d.pacote && d.tipo === 'bebe')).toBe(13);
    expect(total((d) => !d.pacote && d.tipo !== 'bebe')).toBe(100);
    expect(total((d) => d.pacote === 'eclipse')).toBe(22);
    expect(total((d) => d.pacote === 'dragoes')).toBe(26);
    expect(total((d) => d.pacote === 'oficios')).toBe(33);
    expect(total((d) => d.pacote === 'festa-proibida')).toBe(38);
    expect(CARTAS.filter((d) => d.pacote === 'festa-proibida')).toHaveLength(32);
  });

  it('palavra-chave Dragão só em Criaturas com "Dragão" no nome', () => {
    expect(ehDragao(def('dragao-do-pantano#0'))).toBe(true);
    expect(ehDragao(def('filhote-de-dragao-verde#0'))).toBe(true);
    expect(ehDragao(def('cacador-de-dragoes#0'))).toBe(false);
    expect(ehDragao(def('lanca-matadragao#0'))).toBe(false);
  });

  it('validarPacotes aceita os 4 pacotes e recusa desconhecidos', () => {
    expect(validarPacotes(undefined)).toEqual([]);
    expect(validarPacotes(['festa-proibida', 'oficios', 'eclipse', 'eclipse'])).toEqual(['eclipse', 'oficios', 'festa-proibida']);
    expect(PACOTES).toHaveLength(4);
    expect(() => validarPacotes(['adulto'])).toThrow();
    expect(() => validarPacotes('eclipse')).toThrow();
  });
});

describe('Unstable Unicorns: setup e turno', () => {
  it('5 cartas, filhote escolhido, meta 7 e compra', () => {
    const c = novo(3);
    expect(Object.values(G(c).maos).every((m) => m.length === 5)).toBe(true);
    expect(G(c).meta).toBe(7);
    expect(G(c).bercario.length).toBe(13);
    expect(G(c).baralho.length + 15).toBe(100);
    preparar(c, 3);
    expect(G(c).fase).toBe('inicio');
    expect(contaCriaturas(G(c), '0')).toBe(1);
    expect(jogar(c, '1', 'comprar')).toBe(false);
    expect(jogar(c, '0', 'comprar')).toBe(true);
    expect(G(c).maos['0'].length).toBe(6);
    expect(G(c).fase).toBe('acao');
  });

  it('2 jogadores: 6 cartas com 1 Contravento, sem Criaturas Comuns', () => {
    const c = novo(2);
    expect(G(c).maos['0'].length).toBe(6);
    expect(G(c).maos['0'].some((x) => x.startsWith('contravento#'))).toBe(true);
    expect([...G(c).baralho, ...G(c).maos['0'], ...G(c).maos['1']].some((x) => def(x).tipo === 'basico')).toBe(false);
  });

  it('pacotes: Dragões põe 3 filhotes extras no Berçário; sem pacote, nada de pacote no baralho', () => {
    const c = novo(3, undefined, { pacotes: ['dragoes', 'eclipse', 'oficios'] });
    expect(G(c).bercario.length).toBe(16);
    expect(G(c).baralho.length + 15).toBe(100 + 22 + 23 + 33);
    const s = novo(3);
    expect([...G(s).baralho, ...Object.values(G(s).maos).flat()].some((x) => def(x).pacote)).toBe(false);
    expect(() => (UnstableGame.setup as any)({ ctx: { numPlayers: 3, playOrder: ['0', '1', '2'] }, random: { Shuffle: (a: any) => a } }, { pacotes: ['x'] })).toThrow();
  });

  it('Festa Proibida (§9.4): desligada por padrão; ligada pela lista pacotes, mistura no baralho e 2 Filhotes no Berçário', () => {
    const s = novo(3);
    expect([...G(s).baralho, ...Object.values(G(s).maos).flat(), ...G(s).bercario].some((x) => def(x).pacote === 'festa-proibida')).toBe(false);
    const c = novo(3, undefined, { pacotes: ['festa-proibida'] });
    expect(G(c).bercario.length).toBe(15);
    const todas = [...G(c).baralho, ...Object.values(G(c).maos).flat()];
    expect(todas.length).toBe(100 + 36);
    expect(todas.filter((x) => def(x).pacote === 'festa-proibida')).toHaveLength(36);
    expect(todas).toContain('briga-de-bar#1');
  });
});

describe('Unstable Unicorns: jogar e resposta (§7)', () => {
  const fixo = (G: UnstableState) => {
    G.maos['0'] = ['sapo-sino#0', 'sapo-sino#1'];
    G.maos['1'] = ['contravento#0', 'tempestade#0'];
    G.maos['2'] = ['contravento#1'];
  };

  it('Criatura entra após todos passarem; próximo turno', () => {
    const c = novo(3, fixo);
    preparar(c, 3);
    jogar(c, '0', 'comprar');
    expect(jogar(c, '0', 'jogar', 'sapo-sino#0')).toBe(true);
    expect([...G(c).resposta!.aguardando].sort()).toEqual(['1', '2']);
    jogar(c, '1', 'passarResposta');
    jogar(c, '2', 'passarResposta');
    expect(G(c).estabulos['0']).toContain('sapo-sino#0');
    expect(st(c).ctx.currentPlayer).toBe('1');
  });

  it('cadeia: Contravento respondido pela Tempestade (irrevogável)', () => {
    const c = novo(3, fixo);
    preparar(c, 3);
    jogar(c, '0', 'comprar');
    jogar(c, '0', 'jogar', 'sapo-sino#0');
    expect(jogar(c, '0', 'responder', 'contravento#0')).toBe(false); // ninguém responde a própria carta
    expect(jogar(c, '2', 'responder', 'contravento#1')).toBe(true);
    expect(G(c).resposta?.aguardando).not.toContain('2');
    expect(jogar(c, '1', 'responder', 'tempestade#0')).toBe(true); // 2 respostas = resolve
    expect(G(c).resposta).toBeNull();
    expect(G(c).estabulos['0']).toContain('sapo-sino#0');
    expect(G(c).descarte).toEqual(expect.arrayContaining(['contravento#1', 'tempestade#0']));
  });

  it('Contravento simples cancela a carta', () => {
    const c = novo(3, fixo);
    preparar(c, 3);
    jogar(c, '0', 'comprar');
    jogar(c, '0', 'jogar', 'sapo-sino#0');
    jogar(c, '2', 'responder', 'contravento#1');
    jogar(c, '0', 'passarResposta');
    jogar(c, '1', 'passarResposta');
    expect(G(c).estabulos['0']).not.toContain('sapo-sino#0');
    expect(G(c).descarte).toContain('sapo-sino#0');
  });
});

describe('Unstable Unicorns: efeitos e vitória', () => {
  it('Armadilha de Caçador destrói; Filhote volta ao Berçário', () => {
    const c = novo(2, (G) => { G.maos['0'] = ['armadilha-de-cacador#0']; G.maos['1'] = []; });
    preparar(c, 2);
    jogar(c, '0', 'comprar');
    jogar(c, '0', 'jogar', 'armadilha-de-cacador#0');
    const p = G(c).pendente!;
    expect(p.tipo).toBe('carta');
    expect(p.jogador).toBe('0');
    const filhote = G(c).estabulos['1'][0];
    expect(jogar(c, '0', 'escolher', filhote)).toBe(true);
    expect(G(c).estabulos['1']).toHaveLength(0);
    expect(G(c).bercario).toContain(filhote);
  });

  it('Lança Matadragão só mira Criaturas Dragão (§9.2)', () => {
    const c = novo(2, (G) => {
      G.maos['0'] = ['lanca-matadragao#0']; G.maos['1'] = [];
      G.estabulos['1'] = ['dragao-do-pantano#0', 'sapo-sino#0'];
    }, { pacotes: ['dragoes'] });
    jogar(c, '0', 'escolherBebe', G(c).bercario[0]);
    jogar(c, '1', 'escolherBebe', G(c).bercario[0]); // ja tem estabulo: invalido, preparo termina pelo 0
    jogar(c, '0', 'comprar');
    jogar(c, '0', 'jogar', 'lanca-matadragao#0');
    expect(G(c).pendente!.opcoes).toEqual(['dragao-do-pantano#0']);
  });

  it('7 Criaturas vencem', () => {
    const cs = ['sapo-sino#0', 'sapo-sino#1', 'sapo-sino#2', 'coruja-cinza#0', 'coruja-cinza#1', 'coruja-cinza#2', 'texugo-musgo#0'];
    const c = novo(3, (G) => { G.estabulos['0'] = cs.slice(0, 6); G.maos['0'] = [cs[6]]; G.maos['1'] = []; G.maos['2'] = []; });
    for (const p of ['0', '1', '2']) jogar(c, p, 'escolherBebe', G(c).bercario[0]);
    jogar(c, '0', 'comprar');
    jogar(c, '0', 'jogar', cs[6]);
    expect(st(c).ctx.gameover?.winner).toBe('0');
  });
});

describe('Unstable Unicorns: modos (§10)', () => {
  const ctx3 = { ctx: { numPlayers: 3, playOrder: ['0', '1', '2'] }, random: { Shuffle: (a: any) => a } };

  it('setup valida modo; padrão clássico sem eventos', () => {
    expect(validarModo(undefined)).toBe('classico');
    expect(() => validarModo('turbo')).toThrow();
    expect(() => (UnstableGame.setup as any)(ctx3, { modo: 'turbo' })).toThrow();
    const c = novo(3);
    expect(G(c).modo).toBe('classico');
    expect(G(c).limiteMao).toBe(7);
    preparar(c, 3);
    expect(G(c).evento).toBeNull();
    jogar(c, '0', 'comprar');
    expect(G(c).maos['0']).toHaveLength(6);
    expect(G(c).acoes).toBe(1);
  });

  it('Controle: mão 7, limite 6, +6 Contraventos, meta +1, combina com pacotes', () => {
    const c = novo(3, undefined, { modo: 'controle' });
    expect(Object.values(G(c).maos).every((m) => m.length === 7)).toBe(true);
    expect(G(c).meta).toBe(8);
    expect(G(c).limiteMao).toBe(6);
    const todas = [...G(c).baralho, ...Object.values(G(c).maos).flat()];
    expect(todas).toHaveLength(106);
    expect(todas.filter((x) => x.startsWith('contravento#'))).toHaveLength(20);
    expect(G(novo(6, undefined, { modo: 'controle' })).meta).toBe(7);
    const p = novo(3, undefined, { modo: 'controle', pacotes: ['eclipse'] });
    expect([...G(p).baralho, ...Object.values(G(p).maos).flat()]).toHaveLength(100 + 22 + 6);
    preparar(c, 3);
    jogar(c, '0', 'comprar');
    expect(G(c).acoes).toBe(1);
    jogar(c, '0', 'comprarAcao'); // 9 cartas no fim: descarta 3
    expect(G(c).pendente!.tarefa.acao).toEqual({ f: 'descartar', n: 3 });
  });

  it('Caos: compra 2, 2 ações, meta -1; evento vira no início da rodada e expira na seguinte', () => {
    const c = novo(2, (G) => { G.maos['0'] = ['sapo-sino#0']; G.maos['1'] = ['contravento#0']; G.eventos = ['chuva-de-sementes', 'neblina']; }, { modo: 'caos' });
    expect(G(c).meta).toBe(6);
    expect(G(novo(6, undefined, { modo: 'caos' })).meta).toBe(5);
    preparar(c, 2);
    expect(G(c).evento).toBe('neblina');
    expect(G(c).log.some((l) => l.includes('Neblina'))).toBe(true);
    jogar(c, '0', 'comprar');
    expect(G(c).maos['0']).toHaveLength(3);
    expect(G(c).acoes).toBe(2);
    expect(jogar(c, '0', 'jogar', 'sapo-sino#0')).toBe(true);
    expect(G(c).resposta).toBeNull(); // Neblina: ninguém responde
    expect(G(c).estabulos['0']).toContain('sapo-sino#0');
    expect(G(c).acoes).toBe(1);
    jogar(c, '0', 'comprarAcao');
    expect(st(c).ctx.currentPlayer).toBe('1');
    expect(G(c).evento).toBe('neblina'); // mesma rodada
    jogar(c, '1', 'comprar');
    jogar(c, '1', 'comprarAcao');
    jogar(c, '1', 'comprarAcao');
    expect(st(c).ctx.currentPlayer).toBe('0');
    expect(G(c).evento).toBe('chuva-de-sementes');
    expect(G(c).log.some((l) => l.includes('Neblina terminou'))).toBe(true);
    expect(G(c).eventosUsados).toEqual(['neblina']);
    expect(G(c).maos['1']).toHaveLength(6); // 5 + Chuva de Sementes
    expect(G(c).maos['0']).toHaveLength(4);
  });

  it('Caos: Lua Cheia dá 3 ações; Debandada faz o líder sacrificar', () => {
    const l = novo(2, (G) => { G.eventos = ['lua-cheia']; }, { modo: 'caos' });
    preparar(l, 2);
    jogar(l, '0', 'comprar');
    expect(G(l).acoes).toBe(3);
    const d = novo(2, (G) => { G.estabulos['1'] = ['sapo-sino#0', 'sapo-sino#1']; G.eventos = ['debandada']; }, { modo: 'caos' });
    jogar(d, '0', 'escolherBebe', G(d).bercario[0]);
    expect(G(d).pendente).toMatchObject({ jogador: '1', tipo: 'carta' });
    expect(jogar(d, '1', 'escolher', 'sapo-sino#1')).toBe(true);
    expect(G(d).estabulos['1']).toEqual(['sapo-sino#0']);
  });
});
