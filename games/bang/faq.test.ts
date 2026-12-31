// Correcoes pelo manual e FAQ da dV Giochi (docs/bang.md).
import { describe, expect, it } from 'vitest';
import { acoes } from './acoes';
import { k, mesa } from './apoio-teste';
import { BangGame } from './game';
import { cartaVagao } from './trem';

type T = ReturnType<typeof mesa>;
const topo = (t: T) => t.G.pilha.at(-1);
const vida = (t: T, p: string) => t.G.jog[p].vida;
const naMao = (t: T, p: string) => t.G.jog[p].mao.length;
const resp = (t: T, p: string, r: object) => t.j(p, 'responder', r);
const carga = (c: string, n = 3) => (G: any) => { G.cubos[c] = n; };

describe('Barril e Barnabé são opcionais', () => {
  it('pode levar o tiro sem tentar', () => {
    const a = k('tiro');
    const t = mesa({ maos: [[a]], mesas: [[], [k('barril')]], baralho: [k('errou', '3H')] });
    t.j('0', 'jogar', a, { alvo: '1' });
    resp(t, '1', { op: 'levar' });
    expect([vida(t, '1'), t.G.baralho.length]).toEqual([3, 1]);
  });
  it('cada fonte vale uma vez; contra a Caveira as duas juntas bastam', () => {
    const a = k('tiro');
    const t = mesa({ maos: [[a]], mesas: [[], [k('barril')]], pessoas: ['caveira', 'barnabe'], baralho: [k('errou', '3H'), k('errou', '4H')] });
    t.j('0', 'jogar', a, { alvo: '1' });
    expect(resp(t, '1', { op: 'barril' })).toBe(true);
    expect(resp(t, '1', { op: 'barril' })).toBe(false);
    expect(resp(t, '1', { op: 'barnabe' })).toBe(true);
    expect([vida(t, '1'), topo(t).k]).toEqual([4, 'jogar']);
  });
});

describe('Nico Trevo escolhe a carta', () => {
  const cena = (topoDoMonte: string[]) => {
    const t = mesa({ mesas: [[], [k('cadeia')]], pessoas: ['ninguem', 'trevo'], baralho: [k('errou'), k('errou'), ...topoDoMonte.map((v) => k('errou', v))] });
    t.j('0', 'encerrar');
    return t;
  };
  it('cartas com resultados diferentes: ele decide, inclusive ficar preso', () => {
    const t = cena(['2S', '2H']);
    expect([topo(t).k, topo(t).modo, topo(t).espera]).toEqual(['sorte', 'escolher', '1']);
    const ruim = topo(t).viradas.find((c: string) => c.includes('2S'));
    expect(resp(t, '1', { cartas: [ruim] })).toBe(true);
    expect([t.G.vez, t.G.jog['1'].mesa.length]).toEqual(['2', 0]);
  });
  it('mesmo resultado: não pergunta', () => {
    const t = cena(['2S', '3S']);
    expect(t.G.vez).toBe('2');
  });
});

describe('Bola de Feno', () => {
  it('outro jogador manda repetir uma sorte que deu certo', () => {
    const [c, f] = [k('cadeia'), k('feno')];
    const t = mesa({ mesas: [[], [c], [f]], baralho: [k('errou'), k('errou', '2S'), k('errou', '2H')], extra: carga(f, 1) });
    t.j('0', 'encerrar');
    expect([topo(t).modo, topo(t).espera, topo(t).res]).toEqual(['feno', '2', true]);
    expect(resp(t, '2', { op: 'repetir' })).toBe(true);
    // a segunda carta e de espadas: fica preso; a Bola de Feno sem cargas vai embora
    expect([t.G.vez, t.G.jog['2'].mesa.length]).toEqual(['2', 0]);
  });
});

describe('descarte do eliminado', () => {
  const cena = () => {
    const [a, x, y] = [k('tiro'), k('sela'), k('errou')];
    const az = k('luneta');
    const t = mesa({ maos: [[a], [x, y]], mesas: [[], [az]], vidas: [4, 1], papeis: ['xerife', 'foradalei', 'foradalei', 'renegado'] });
    t.j('0', 'jogar', a, { alvo: '1' });
    resp(t, '1', { op: 'levar' });
    return { t, a, x, y, az };
  };
  it('o eliminado escolhe a ordem, e a recompensa só vem depois', () => {
    const { t, x, y, az } = cena();
    expect([topo(t).k, topo(t).espera, naMao(t, '0')]).toEqual(['espolio', '1', 0]);
    expect(resp(t, '1', { cartas: [az, x, y] })).toBe(true);
    expect(t.G.descarte.slice(-3)).toEqual([az, x, y]);
    expect([naMao(t, '0'), topo(t).k]).toEqual([3, 'jogar']);
  });
  it('a mão do eliminado continua escondida dos outros até o descarte', () => {
    const { t } = cena();
    const v: any = BangGame.playerView!({ G: t.G, ctx: { numPlayers: 4 } as any, playerID: '0' });
    expect(v.pilha.at(-1).cartas).toEqual(['x', 'x', 'x']);
  });
});

it('Abutre + Vera: um de cada vez, da mão ao acaso ou da mesa', () => {
  const [a, x, y, az] = [k('tiro'), k('sela'), k('errou'), k('luneta')];
  const t = mesa({ maos: [[a], [x, y]], mesas: [[], [az]], vidas: [4, 1], papeis: ['xerife', 'foradalei', 'foradalei', 'renegado'], pessoas: ['ninguem', 'ninguem', 'abutre', 'abutre'] });
  t.j('0', 'jogar', a, { alvo: '1' });
  resp(t, '1', { op: 'levar' });
  expect([topo(t).k, topo(t).espera]).toEqual(['partilha', '2']);
  expect(resp(t, '2', { cartas: [x] })).toBe(false); // carta da mao nao se escolhe
  expect(resp(t, '2', { cartas: [az] })).toBe(true);
  // so sobram cartas da mao: divide sozinho, comecando por quem e a vez
  expect([naMao(t, '2'), naMao(t, '3'), t.G.jog['2'].mao.includes(az)]).toEqual([2, 1, true]);
});

it('Pancadaria: quem joga escolhe o que sai de cada um', () => {
  const [b, x, l] = [k('pancadaria'), k('errou'), k('luneta')];
  const t = mesa({ maos: [[b, x], [k('tiro')]], mesas: [[], [l]] });
  expect(t.j('0', 'jogar', b, { custo: x })).toBe(false);
  const campos = acoes(t.G, '0', String).find((a) => a.carta === b)!.campos({});
  expect(campos.map((c) => c.id)).toContain('item:1');
  expect(t.j('0', 'jogar', b, { custo: x, itens: { 1: l } })).toBe(true);
  expect([t.G.jog['1'].mesa.length, naMao(t, '1')]).toEqual([0, 1]);
});

describe('Por um Triz! e Volta-Volta', () => {
  it('Por um Triz! também pega a carta de um tiro em todos', () => {
    const [g, z] = [k('metralhadora'), k('triz')];
    const t = mesa({ maos: [[g], [z]] });
    t.j('0', 'jogar', g);
    resp(t, '1', { cartas: [z] });
    expect(t.G.jog['1'].mao).toEqual([g]);
  });
  it('contra a Caveira, só quando o tiro inteiro é desviado', () => {
    const [a, z, e] = [k('tiro'), k('triz'), k('errou')];
    const t = mesa({ maos: [[a], [z, e]], pessoas: ['caveira'] });
    t.j('0', 'jogar', a, { alvo: '1' });
    resp(t, '1', { cartas: [z] });
    expect(t.G.jog['1'].mao).toEqual([e]);
    resp(t, '1', { cartas: [e] });
    expect(t.G.jog['1'].mao).toEqual([a]);
  });
  it('Volta-Volta não recebe a Metralhadora (não é carta Tiro)', () => {
    const [g, e] = [k('metralhadora'), k('errou')];
    const t = mesa({ maos: [[g], [e]], pessoas: ['ninguem', 'bumerangue'] });
    t.j('0', 'jogar', g);
    resp(t, '1', { cartas: [e] });
    expect(naMao(t, '1')).toBe(0);
  });
});

describe('Vagão Reservado', () => {
  it('protege do Franco-Atirador (são cartas Tiro), não da Metralhadora', () => {
    const [a, b, g] = [k('tiro'), k('tiro'), k('metralhadora')];
    const t = mesa({ maos: [[a, b, g]], mesas: [[], [cartaVagao('reservado')]], extra: (G) => { G.evento = 'franco'; } });
    expect(t.j('0', 'poder', { nome: 'franco', alvo: '1', cartas: [a, b] })).toBe(false);
    t.j('0', 'jogar', g);
    expect([topo(t).k, topo(t).alvo]).toEqual(['tiro', '1']);
  });
});

describe('Reembolso', () => {
  it('vale no Vagão do Circo', () => {
    const [circo, l] = [cartaVagao('circo'), k('luneta')];
    const t = mesa({ mesas: [[circo], [k('reembolso'), l]], extra: (G) => { G.trem = { lado: 'ferro', estacoes: [], pos: 0, vagoes: [], monte: [] }; } });
    t.j('0', 'poder', { nome: 'usarVagao', cartas: [circo] });
    resp(t, '1', { cartas: [l] });
    expect(naMao(t, '1')).toBe(1);
  });
  it('vale quando o Cobrador puxa uma carta', () => {
    const [a, x] = [k('tiro'), k('sela')];
    const t = mesa({ maos: [[a, x]], mesas: [[k('reembolso')]], pessoas: ['ninguem', 'cobrador'] });
    t.j('0', 'jogar', a, { alvo: '1' });
    resp(t, '1', { op: 'levar' });
    expect(naMao(t, '0')).toBe(1); // perdeu x, comprou 1
    expect(t.G.jog['1'].mao).toEqual([x]);
  });
  it('não vale no Assalto ao Trem', () => {
    const [a, l] = [k('assalto'), k('luneta')];
    const t = mesa({ maos: [[a]], mesas: [[], [k('reembolso'), l]] });
    t.j('0', 'jogar', a, { alvo: '1' });
    resp(t, '1', { op: 'largar' });
    resp(t, '1', { op: 'largar' });
    expect(naMao(t, '1')).toBe(0);
  });
});

it('Firmino puxando cartas dispara o Reembolso', () => {
  const [meu, a, b] = [k('sela'), k('errou'), k('errou')];
  const t = mesa({ maos: [[meu], [a, b]], mesas: [[], [k('reembolso')]], pessoas: ['flint'] });
  expect(t.j('0', 'poder', { nome: 'flint', alvo: '1', cartas: [meu] })).toBe(true);
  // ficou com a carta recebida e comprou 1 por carta puxada
  expect(naMao(t, '1')).toBe(3);
});

describe('Dona Abigail pode ignorar (é opção dela)', () => {
  it('recusar deixa o Surrupio acontecer', () => {
    const [s, x] = [k('surrupio', 'JH'), k('sela')];
    const t = mesa({ maos: [[s], [x]], pessoas: ['ninguem', 'abigail'] });
    t.j('0', 'jogar', s, { alvo: '1', item: 'mao' });
    expect([topo(t).k, topo(t).espera]).toEqual(['abigail', '1']);
    resp(t, '1', { op: 'nao' });
    expect(t.G.jog['0'].mao).toEqual([x]);
  });
  it('o Calibre Cinquenta pago apaga o poder', () => {
    const [a, c] = [k('tiro', 'KD'), k('cinquenta')];
    const t = mesa({ maos: [[a]], mesas: [[c]], pessoas: ['ninguem', 'abigail'], extra: carga(c) });
    t.j('0', 'jogar', a, { alvo: '1', arma: true });
    expect(topo(t).k).toBe('tiro');
  });
});

it('Tenório guarda cartas da sorte só até ter 6 (depois vem a compra do turno dele)', () => {
  const cinco = Array.from({ length: 5 }, () => k('sela'));
  const t = mesa({ maos: [[], [], cinco], mesas: [[], [k('cadeia')]], pessoas: ['ninguem', 'trevo', 'tenorio'], baralho: [k('errou'), k('errou'), k('errou', '2S'), k('errou', '3S')] });
  t.j('0', 'encerrar');
  expect([t.G.vez, naMao(t, '2')]).toEqual(['2', 8]);
});

it('Vagão-Leito: carta azul vale como Tiro na Emboscada, uma vez por turno', () => {
  const [em, l, m] = [k('emboscada'), k('luneta'), k('alazao')];
  const t = mesa({ maos: [[em]], mesas: [[], [cartaVagao('leito'), l, m]] });
  t.j('0', 'jogar', em);
  expect(resp(t, '1', { op: 'leito', cartas: [l] })).toBe(true);
  expect([vida(t, '1'), t.G.jog['1'].mesa.includes(l), t.G.usos['leito:1']]).toEqual([4, false, 1]);
});

it('Nova Cara: o personagem reserva é público', () => {
  const t = mesa({ extra: (G) => { G.jog['1'].reserva = 'trevo'; } });
  const v: any = BangGame.playerView!({ G: t.G, ctx: { numPlayers: 4 } as any, playerID: '0' });
  expect(v.jog['1'].reserva).toBe('trevo');
});

it('Dama da Rosa: no máximo tantas trocas seguidas quanto jogadores vivos', () => {
  const t = mesa({ extra: (G) => { G.wws = 'damarosa'; G.trocas = 4; } });
  expect(t.j('0', 'poder', { nome: 'troca' })).toBe(false);
  const u = mesa({ extra: (G) => { G.wws = 'damarosa'; G.trocas = 3; } });
  expect(u.j('0', 'poder', { nome: 'troca' })).toBe(true);
});
