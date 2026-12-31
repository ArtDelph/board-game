// Fonte: manual base 4a ed. e FAQ da dV Giochi (docs/bang.md).
import { describe, expect, it } from 'vitest';
import { cena } from '../_teste/util';
import { BangGame } from './game';
import { BASE, montar } from './cartas';
import { distancia } from './motor';
import { k, mesa } from './apoio-teste';

const vida = (t: ReturnType<typeof mesa>, p: string) => t.G.jog[p].vida;

describe('bang: preparo', () => {
  it('80 cartas no jogo base', () => expect(montar(BASE)).toHaveLength(80));
  it.each([[4, 2, 0, 1], [5, 2, 1, 1], [6, 3, 1, 1], [7, 3, 2, 1], [8, 3, 2, 2]])('%i jogadores: papeis', (n, fora, ajud, ren) => {
    const t = cena(BangGame, n);
    const q = (r: string) => t.ctx.playOrder.filter((p: string) => t.G.jog[p].papel === r).length;
    expect([q('xerife'), q('foradalei'), q('ajudante'), q('renegado')]).toEqual([1, fora, ajud, ren]);
  });
  it('Xerife ganha 1 vida, comeca e compra 2', () => {
    const t = cena(BangGame, 5);
    const x = t.G.vez;
    expect(t.G.jog[x].papel).toBe('xerife');
    expect(t.ctx.currentPlayer).toBe(x);
    expect(t.G.jog[x].max).toBeGreaterThanOrEqual(4);
  });
  it('3 jogadores: papeis abertos e o Ajudante comeca', () => {
    const t = cena(BangGame, 3);
    expect(t.G.jog[t.G.vez].papel).toBe('ajudante');
    expect(t.G.trio).toBeTruthy();
  });
});

describe('bang: distancia', () => {
  it('menor caminho; Alazao +1, Luneta -1, minimo 1', () => {
    const t = mesa({ n: 6, mesas: [[], [], [], [k('alazao')]] });
    expect(distancia(t.G, '0', '3')).toBe(4);
    expect(distancia(t.G, '0', '5')).toBe(1);
    t.G.jog['0'].mesa.push(k('luneta'));
    expect([distancia(t.G, '0', '3'), distancia(t.G, '0', '1')]).toEqual([3, 1]);
  });
  it('eliminado sai da conta', () => expect(distancia(mesa({ n: 6, vidas: [4, 0, 4, 4, 4, 4] }).G, '0', '3')).toBe(2));
});

describe('bang: tiro e errou', () => {
  it('um tiro por turno, so no alcance; Errou desvia', () => {
    const [a, b, e] = [k('tiro'), k('tiro'), k('errou')];
    const t = mesa({ maos: [[a, b], [e]] });
    expect(t.j('0', 'jogar', a, { alvo: '2' })).toBe(false);
    expect(t.j('0', 'jogar', a, { alvo: '1' })).toBe(true);
    expect(t.j('0', 'encerrar')).toBe(false);
    expect(t.j('1', 'responder', { cartas: [e] })).toBe(true);
    expect(vida(t, '1')).toBe(4);
    expect(t.j('0', 'jogar', b, { alvo: '1' })).toBe(false);
  });
  it.each([['repetidor'], ['juca']])('%s libera mais de um tiro', (quem) => {
    const [a, b] = [k('tiro'), k('tiro')];
    const t = mesa({ maos: [[a, b]], mesas: quem === 'repetidor' ? [[k('repetidor')]] : [], pessoas: quem === 'juca' ? ['juca'] : [] });
    t.j('0', 'jogar', a, { alvo: '1' });
    t.j('1', 'responder', { op: 'levar' });
    expect(t.j('0', 'jogar', b, { alvo: '1' })).toBe(true);
  });
  it('arma nova substitui a velha', () => {
    const w = k('alavanca');
    const t = mesa({ maos: [[w]], mesas: [[k('sela')]] });
    t.j('0', 'jogar', w);
    expect(t.G.jog['0'].mesa).toEqual([w]);
    expect(t.G.descarte).toHaveLength(1);
  });
  it('nao pode duas cartas com o mesmo nome na mesa', () => {
    const b = k('barril');
    expect(mesa({ maos: [[b]], mesas: [[k('barril')]] }).j('0', 'jogar', b)).toBe(false);
  });
  it('Barril: copas desvia', () => {
    const a = k('tiro');
    const t = mesa({ maos: [[a]], mesas: [[], [k('barril')]], baralho: [k('errou', '3H')] });
    t.j('0', 'jogar', a, { alvo: '1' });
    expect(t.j('1', 'responder', { op: 'barril' })).toBe(true);
    expect(vida(t, '1')).toBe(4);
    expect(t.G.pilha.at(-1).k).toBe('jogar');
  });
  it('Caveira exige 2 Errou', () => {
    const [a, e1, e2] = [k('tiro'), k('errou'), k('errou')];
    const t = mesa({ maos: [[a], [e1, e2]], pessoas: ['caveira'] });
    t.j('0', 'jogar', a, { alvo: '1' });
    t.j('1', 'responder', { cartas: [e1] });
    expect(t.G.pilha.at(-1).espera).toBe('1');
    t.j('1', 'responder', { cartas: [e2] });
    expect(vida(t, '1')).toBe(4);
  });
  it('Joana usa Errou como Tiro', () => {
    const e = k('errou');
    expect(mesa({ maos: [[e]], pessoas: ['joana'] }).j('0', 'jogar', e, { alvo: '1' })).toBe(true);
  });
});

describe('bang: cartas', () => {
  it('Cerveja: +1 ate o maximo; sem efeito com 2 vivos', () => {
    const c = k('cerveja');
    const t = mesa({ maos: [[c]], vidas: [2] });
    t.j('0', 'jogar', c);
    expect(vida(t, '0')).toBe(3);
    const d = mesa({ maos: [[c]], vidas: [2, 4, 0, 0] });
    d.j('0', 'jogar', c);
    expect(vida(d, '0')).toBe(2);
  });
  it('Cerveja salva no ultimo golpe', () => {
    const [a, c] = [k('tiro'), k('cerveja')];
    const t = mesa({ maos: [[a], [c]], vidas: [4, 1] });
    t.j('0', 'jogar', a, { alvo: '1' });
    t.j('1', 'responder', { op: 'levar' });
    expect(t.j('1', 'responder', { cartas: [c] })).toBe(true);
    expect([vida(t, '1'), t.G.jog['1'].vivo]).toEqual([1, true]);
  });
  it('Metralhadora atira em todos; nao conta como Tiro', () => {
    const [m, a] = [k('metralhadora'), k('tiro')];
    const t = mesa({ maos: [[m, a]] });
    t.j('0', 'jogar', m);
    for (const p of ['1', '2', '3']) expect(t.j(p, 'responder', { op: 'levar' })).toBe(true);
    expect([vida(t, '1'), vida(t, '2'), vida(t, '3')]).toEqual([3, 3, 3]);
    expect(t.j('0', 'jogar', a, { alvo: '1' })).toBe(true);
  });
  it('Emboscada: descarta Tiro ou perde 1', () => {
    const [i, a] = [k('emboscada'), k('tiro')];
    const t = mesa({ maos: [[i], [a]] });
    t.j('0', 'jogar', i);
    t.j('1', 'responder', { cartas: [a] });
    t.j('2', 'responder', { op: 'levar' });
    t.j('3', 'responder', { op: 'levar' });
    expect([vida(t, '1'), vida(t, '2')]).toEqual([4, 3]);
  });
  it('Duelo: alternam; quem falha perde 1', () => {
    const [d, a, b] = [k('duelo'), k('tiro'), k('tiro')];
    const t = mesa({ maos: [[d, b], [a]] });
    t.j('0', 'jogar', d, { alvo: '1' });
    t.j('1', 'responder', { cartas: [a] });
    t.j('0', 'responder', { cartas: [b] });
    t.j('1', 'responder', { op: 'levar' });
    expect([vida(t, '0'), vida(t, '1'), t.G.tiros]).toEqual([4, 3, 0]);
  });
  it('Armazem: cada um escolhe na ordem', () => {
    const g = k('armazem');
    const [w, x, y, z] = [k('barril'), k('luneta'), k('alazao'), k('sela')];
    const t = mesa({ maos: [[g]], baralho: [w, x, y, z] });
    t.j('0', 'jogar', g);
    expect(t.j('1', 'responder', { cartas: [x] })).toBe(false);
    t.j('0', 'responder', { cartas: [x] });
    t.j('1', 'responder', { cartas: [w] });
    t.j('2', 'responder', { cartas: [y] });
    expect(t.G.jog['3'].mao).toEqual([z]);
  });
  it('Surrupio a distancia 1; Despejo a qualquer distancia', () => {
    const [s, d, l] = [k('surrupio'), k('despejo'), k('luneta')];
    const t = mesa({ maos: [[s, d]], mesas: [[], [], [l]] });
    expect(t.j('0', 'jogar', s, { alvo: '2', item: l })).toBe(false);
    expect(t.j('0', 'jogar', d, { alvo: '2', item: l })).toBe(true);
    expect(t.G.jog['2'].mesa).toEqual([]);
  });
  it('Diligencia, Carro-forte e Rodada', () => {
    const [a, b, c] = [k('diligencia'), k('carroforte'), k('rodada')];
    const t = mesa({ maos: [[a, b, c]], vidas: [3, 2, 4, 1] });
    t.j('0', 'jogar', a);
    t.j('0', 'jogar', b);
    t.j('0', 'jogar', c);
    expect(t.G.jog['0'].mao).toHaveLength(5);
    expect([0, 1, 2, 3].map((i) => vida(t, String(i)))).toEqual([4, 3, 4, 2]);
  });
  it('Cadeia: nao no Xerife; sem copas perde o turno', () => {
    const c = k('cadeia');
    const t = mesa({ maos: [[c]], vidas: [4], extra: (G) => { G.vez = '1'; G.pilha = [{ k: 'jogar', p: '1', espera: '1' }]; G.jog['1'].mao = [c]; G.jog['0'].mao = []; } });
    expect(t.j('1', 'jogar', c, { alvo: '0' })).toBe(false);
    expect(t.j('1', 'jogar', c, { alvo: '2' })).toBe(true);
    t.j('1', 'encerrar');
    expect(t.G.vez).toBe('3');
    expect(t.G.jog['2'].mesa).toEqual([]);
  });
  it('Dinamite explode com espadas 2-9 e tira 3; senao passa', () => {
    const d = k('dinamite');
    const t = mesa({ mesas: [[], [d]], baralho: [k('errou'), k('errou'), k('errou', '5S')] });
    t.j('0', 'encerrar');
    expect(vida(t, '1')).toBe(1);
    const u = mesa({ mesas: [[], [d]], baralho: [k('errou'), k('errou'), k('errou', '10S')] });
    u.j('0', 'encerrar');
    expect(u.G.jog['2'].mesa).toEqual([d]);
  });
  it('limite de mao = vida', () => {
    const m = [k('errou'), k('errou'), k('errou')];
    const t = mesa({ maos: [m], vidas: [2] });
    t.j('0', 'encerrar');
    expect(t.j('0', 'responder', { cartas: [] })).toBe(false);
    expect(t.j('0', 'responder', { cartas: [m[0]] })).toBe(true);
    expect(t.G.vez).toBe('1');
  });
});

describe('bang: eliminacao e vitoria', () => {
  const matar = (o: Parameters<typeof mesa>[0], alvo = '1') => {
    const a = k('tiro');
    const t = mesa({ ...o, maos: [[a, ...(o.maos?.[0] ?? [])], ...(o.maos?.slice(1) ?? [])] });
    t.j('0', 'jogar', a, { alvo });
    t.j(alvo, 'responder', { op: 'levar' });
    return t;
  };
  it('matar Fora da Lei paga 3 cartas', () => {
    const t = matar({ vidas: [4, 1], papeis: ['xerife', 'foradalei', 'foradalei', 'renegado'] });
    expect([t.G.jog['1'].vivo, t.G.jog['0'].mao.length]).toEqual([false, 3]);
  });
  it('Xerife mata Ajudante e perde tudo', () => {
    const t = matar({ vidas: [4, 1], papeis: ['xerife', 'ajudante', 'foradalei', 'renegado'], maos: [[k('errou')]], mesas: [[k('luneta')]] });
    expect(t.G.jog['0'].mao.length + t.G.jog['0'].mesa.length).toBe(0);
  });
  it('Lei vence quando caem foras da lei e renegado', () => {
    const t = matar({ vidas: [4, 1, 0, 0], papeis: ['xerife', 'renegado', 'foradalei', 'foradalei'] });
    expect([t.G.vencedor.lado, t.ctx.gameover.vencedores]).toEqual(['lei', ['0']]);
  });
  it('Xerife cai: foras da lei; renegado so se for o unico vivo', () => {
    const x = (vidas: number[]) => {
      const a = k('tiro');
      const t = mesa({ vidas, maos: [[], [a]], extra: (G) => { G.vez = '1'; G.pilha = [{ k: 'jogar', p: '1', espera: '1' }]; } });
      t.j('1', 'jogar', a, { alvo: '0' });
      t.j('0', 'responder', { op: 'levar' });
      return t.G.vencedor.lado;
    };
    expect(x([1, 4, 0, 0])).toBe('renegado');
    expect(x([1, 4, 4, 0])).toBe('foradalei');
  });
  it('3 jogadores: vence quem der o golpe no proprio alvo', () => {
    const t = matar({ n: 3, vidas: [4, 1], papeis: ['ajudante', 'renegado', 'foradalei'], extra: (G) => { G.trio = { alvo: { 0: '1', 1: '2', 2: '0' }, sobrevivencia: false }; } });
    expect(t.G.vencedor.ids).toEqual(['0']);
  });
});

describe('bang: personagens', () => {
  const ferir = (pessoa: string) => {
    const [a, x] = [k('tiro'), k('errou')];
    const t = mesa({ maos: [[a, x], []], pessoas: ['ninguem', pessoa] });
    t.j('0', 'jogar', a, { alvo: '1' });
    t.j('1', 'responder', { op: 'levar' });
    return t;
  };
  it('Tiao compra ao se ferir', () => expect(ferir('tiao').G.jog['1'].mao).toHaveLength(1));
  it('Cobrador pega da mao de quem feriu', () => expect([ferir('cobrador').G.jog['1'].mao.length, ferir('cobrador').G.jog['0'].mao.length]).toEqual([1, 0]));
  it('Suzana compra quando fica sem cartas', () => {
    const c = k('barril');
    const t = mesa({ maos: [[c]], pessoas: ['suzana'] });
    t.j('0', 'jogar', c);
    expect(t.G.jog['0'].mao).toHaveLength(1);
  });
  it('Doutor Raiz: 2 cartas por 1 vida, fora da vez', () => {
    const c = [k('errou'), k('errou')];
    const t = mesa({ maos: [[], c], pessoas: ['ninguem', 'raiz'], vidas: [4, 2] });
    expect(t.j('1', 'poder', { nome: 'raiz', cartas: c })).toBe(true);
    expect(vida(t, '1')).toBe(3);
  });
  it('Abutre herda as cartas do morto', () => {
    const [a, l] = [k('tiro'), k('luneta')];
    const t = mesa({ maos: [[a]], mesas: [[], [l]], pessoas: ['ninguem', 'ninguem', 'abutre'], vidas: [4, 1] });
    t.j('0', 'jogar', a, { alvo: '1' });
    t.j('1', 'responder', { op: 'levar' });
    expect(t.G.jog['2'].mao).toEqual([l]);
  });
  it.each([
    ['maoleve', { alvo: '1' }],
    ['sucata', { op: 'descarte' }],
    ['dita', null],
  ])('%s escolhe a compra', (quem, r) => {
    const t = mesa({ maos: [[], [], [], [k('luneta')]], pessoas: ['ninguem', 'ninguem', 'ninguem', 'ninguem'], descarte: [k('sela')] });
    t.G.jog['1'].pessoa = quem;
    t.G.jog['1'].mao = [];
    t.j('0', 'encerrar');
    const topo = t.G.pilha.at(-1);
    expect([topo.k, topo.espera]).toEqual(['compra', '1']);
    expect(t.j('1', 'responder', r ? (quem === 'maoleve' ? { alvo: '3' } : r) : { cartas: topo.cartas.slice(0, 2) })).toBe(true);
    expect(t.G.jog['1'].mao).toHaveLength(2);
  });
  it('Rubi compra uma terceira com copas/ouros', () => {
    const t = mesa({ pessoas: ['ninguem', 'rubi'], baralho: [k('errou'), k('errou', '2D'), k('errou')] });
    t.j('0', 'encerrar');
    expect(t.G.jog['1'].mao).toHaveLength(3);
  });
});
