// Fonte: faces oficiais e manual de Armed & Dangerous (docs/bang.md).
import { describe, expect, it } from 'vitest';
import type { Carta } from './cartas';
import { k, mesa, type Cena } from './apoio-teste';

/** Mesa com a expansao ligada e as cargas postas a mao. */
function m(o: Cena & { cubos?: [Carta, number][]; cargas?: number[] }) {
  return mesa({
    ...o, setup: { expansoes: ['perigo'] },
    extra: (G) => {
      G.cubos = Object.fromEntries(o.cubos ?? []);
      for (const p of G.ordem) G.jog[p].cargas = o.cargas?.[Number(p)] ?? 0;
      o.extra?.(G);
    },
  });
}
type T = ReturnType<typeof m>;
const vida = (t: T, p: string) => t.G.jog[p].vida;
const mao = (t: T, p: string): string[] => t.G.jog[p].mao;
const naMesa = (t: T, p: string): string[] => t.G.jog[p].mesa;
const topo = (t: T) => t.G.pilha.at(-1);
const passa = (t: T) => t.j('0', 'encerrar');

describe('armados: cargas', () => {
  it('laranja entra com 3; carta azul deixa recarregar', () => {
    const [a, b] = [k('manga'), k('sela')];
    const t = m({ maos: [[a, b]] });
    t.j('0', 'jogar', a);
    expect(t.G.cubos[a]).toBe(3);
    t.j('0', 'jogar', b);
    expect(topo(t).k).toBe('carregar');
    expect(t.j('0', 'responder', { cartas: [a, a] })).toBe(false);
    expect(t.j('0', 'responder', { cartas: [a] })).toBe(true);
    expect(t.G.cubos[a]).toBe(4);
  });
  it('usar gasta; carta vazia vai para o descarte', () => {
    const a = k('manga');
    const t = m({ mesas: [[a]], cubos: [[a, 2]] });
    expect(t.j('0', 'poder', { nome: 'laranja', cartas: [a] })).toBe(true);
    expect([mao(t, '0').length, naMesa(t, '0'), t.G.cubos[a]]).toEqual([1, [], undefined]);
  });
  it('descarte do fim do turno recarrega', () => {
    const t = m({ maos: [[k('sela'), k('sela')]], vidas: [1, 4, 4, 4] });
    passa(t);
    t.j('0', 'responder', { cartas: [mao(t, '0')[0]] });
    expect([topo(t).k, topo(t).n]).toEqual(['carregar', 1]);
    expect(t.j('0', 'responder', { cartas: ['eu'] })).toBe(true);
    expect(t.G.jog['0'].cargas).toBe(1);
  });
});

describe('armados: armas e marrons', () => {
  const tiro = (tipo: string, vn = '5D') => {
    const [w, a] = [k(tipo), k('tiro', vn)];
    const t = m({ maos: [[a], [k('errou'), k('sela')]], mesas: [[w], [k('alazao')]], cubos: [[w, 3]] });
    return { t, a, w };
  };
  it('Cano Duplo: ouros nao desvia', () => {
    const { t, a } = tiro('cano2');
    expect(t.j('0', 'jogar', a, { alvo: '1', arma: true })).toBe(false); // cavalo: distancia 2
    const [w, b] = [k('cano2'), k('tiro', '5D')];
    const u = m({ maos: [[b], [k('errou')]], mesas: [[w]], cubos: [[w, 1]] });
    expect(u.j('0', 'jogar', b, { alvo: '1', arma: true })).toBe(true);
    expect([vida(u, '1'), naMesa(u, '0')]).toEqual([3, []]);
  });
  it('Cano Especial: desviado, o alvo descarta outra', () => {
    const { t, a } = tiro('especial');
    expect(t.j('0', 'jogar', a, { alvo: '1', arma: true })).toBe(true);
    t.j('1', 'responder', { cartas: [mao(t, '1')[0]] });
    expect(topo(t).k).toBe('escopeta');
  });
  it('Trovejante devolve a carta; Cinquenta ignora cavalo e barril', () => {
    const tr = tiro('trovao');
    expect(tr.t.j('0', 'jogar', tr.a, { alvo: '1', arma: true })).toBe(true);
    expect(mao(tr.t, '0')).toEqual([tr.a]);
    const [w, a] = [k('cinquenta'), k('tiro')];
    const t = m({ maos: [[a]], mesas: [[w], [k('alazao'), k('barril')]], cubos: [[w, 1]], baralho: [k('sela', '2H')] });
    t.j('0', 'jogar', a, { alvo: '1', arma: true });
    expect([topo(t).k, t.G.baralho.length]).toEqual(['tiro', 1]);
  });
  it('Caixote desvia gastando 2 e fica na mesa', () => {
    const [a, c] = [k('tiro'), k('caixa')];
    const t = m({ maos: [[a]], mesas: [[], [c]], cubos: [[c, 3]] });
    t.j('0', 'jogar', a, { alvo: '1' });
    expect(t.j('1', 'responder', { cartas: [c] })).toBe(true);
    expect([vida(t, '1'), t.G.cubos[c], naMesa(t, '1')]).toEqual([4, 1, [c]]);
  });
  it('Abaixa! paga 2 e volta para a mao', () => {
    const [a, d] = [k('tiro'), k('agacha')];
    const t = m({ maos: [[a], [d]], cargas: [0, 2] });
    t.j('0', 'jogar', a, { alvo: '1' });
    expect(t.j('1', 'responder', { cartas: [d], pagar: ['eu', 'eu'] })).toBe(true);
    expect([mao(t, '1'), t.G.jog['1'].cargas]).toEqual([[d], 0]);
  });
  it('Pederneira desviada pode voltar', () => {
    const [f, e] = [k('pederneira'), k('errou')];
    const t = m({ maos: [[f], [e]], cargas: [2] });
    t.j('0', 'jogar', f, { alvo: '1' });
    t.j('1', 'responder', { cartas: [e] });
    expect(t.j('0', 'responder', { cartas: ['eu', 'eu'] })).toBe(true);
    expect([mao(t, '0'), t.G.tiros]).toEqual([[f], 0]);
  });
  it('Trago Curto, Caravana e Tiro Rapido com melhoria', () => {
    const [g, c, q] = [k('gole'), k('caravana'), k('rapido')];
    const t = m({ maos: [[g, c, q]], vidas: [2, 4, 4, 4], cargas: [4] });
    expect(t.j('0', 'jogar', g, { pagar: ['eu'] })).toBe(false);
    expect(t.j('0', 'jogar', g)).toBe(true);
    expect(t.j('0', 'jogar', c, { pagar: ['eu', 'eu'] })).toBe(true);
    expect([vida(t, '0'), mao(t, '0').length]).toEqual([3, 4]);
    expect(t.j('0', 'jogar', q, { alvo: '1', alvos: ['3'], pagar: ['eu'] })).toBe(true);
    expect(topo(t).alvo).toBe('1');
  });
  it('Flecha exige um Tiro; Batedora leva a carta para a mao', () => {
    const [f, s, b] = [k('flecha'), k('india'), k('sela')];
    const t = m({ maos: [[f, s]], mesas: [[], [], [b]], cargas: [2] });
    expect(t.j('0', 'jogar', f, { alvo: '2' })).toBe(true);
    t.j('2', 'responder', { op: 'levar' });
    expect(vida(t, '2')).toBe(3);
    expect(t.j('0', 'jogar', s, { alvo: '2', item: b, pagar: ['eu', 'eu'] })).toBe(true);
    expect([mao(t, '0'), naMesa(t, '2')]).toEqual([[b], []]);
  });
  it('Ferrugem puxa cargas e a Bomba esvaziada explode', () => {
    const [r, b] = [k('ferrugem'), k('bomba')];
    const t = m({ maos: [[r]], mesas: [[], [b]], cubos: [[b, 1]], cargas: [0, 0, 1] });
    t.j('0', 'jogar', r);
    expect([t.G.jog['0'].cargas, vida(t, '1'), naMesa(t, '1')]).toEqual([2, 2, []]);
  });
  it('Torre do Sino aproxima so a proxima carta; Cartuchos dao outro Tiro', () => {
    const [s, c, a, b] = [k('torre'), k('bandoleira'), k('tiro'), k('tiro')];
    const t = m({ maos: [[a, b]], mesas: [[s, c]], cubos: [[s, 3], [c, 3]] });
    expect(t.j('0', 'jogar', a, { alvo: '2' })).toBe(false);
    t.j('0', 'poder', { nome: 'laranja', cartas: [s] });
    expect(t.j('0', 'jogar', a, { alvo: '2' })).toBe(true);
    t.j('2', 'responder', { op: 'levar' });
    expect(t.j('0', 'jogar', b, { alvo: '1' })).toBe(false);
    t.j('0', 'poder', { nome: 'laranja', cartas: [c] });
    expect(t.j('0', 'jogar', b, { alvo: '1' })).toBe(true);
  });
});

describe('armados: laranja e azul', () => {
  it('Miguel escapa com Caixote (fica na mesa) e com Abaixa! (volta)', () => {
    const [d, c] = [k('duelo'), k('caixa')];
    const t = m({ maos: [[d]], mesas: [[], [c]], cubos: [[c, 3]], pessoas: ['', 'defesa'] });
    t.j('0', 'jogar', d, { alvo: '1' });
    expect(t.j('1', 'responder', { cartas: [c] })).toBe(true);
    expect([naMesa(t, '1'), t.G.cubos[c]]).toEqual([[c], 1]);
    const [e, a] = [k('emboscada'), k('agacha')];
    const u = m({ maos: [[e], [a]], pessoas: ['', 'defesa'], cargas: [0, 2] });
    u.j('0', 'jogar', e);
    expect(u.j('1', 'responder', { cartas: [a], pagar: ['eu', 'eu'] })).toBe(true);
    expect(mao(u, '1')).toEqual([a]);
  });
  it('laranja conta como azul e devolve as cargas ao sair', () => {
    const t = m({ mesas: [[], [k('manga')]], pessoas: ['', 'nestor'] });
    passa(t);
    expect(mao(t, '1').length).toBe(2);
    const [w, v] = [k('cano2'), k('canolongo')];
    const u = m({ maos: [[v]], mesas: [[w]], cubos: [[w, 3]] });
    u.j('0', 'jogar', v);
    expect([naMesa(u, '0'), u.G.cubos[w]]).toEqual([[v], undefined]);
  });
});

describe('armados: Bomba', () => {
  it('preto perde 2 cargas; vermelho passa adiante, mesmo preso', () => {
    const preto = k('bomba');
    const t = m({ mesas: [[], [preto]], cubos: [[preto, 3]], baralho: [k('sela', '2S')] });
    passa(t);
    expect(t.G.cubos[preto]).toBe(1);
    const b = k('bomba');
    const u = m({ mesas: [[], [k('cadeia'), b]], cubos: [[b, 3]], baralho: [k('sela', '2H'), k('sela', '2S')] });
    passa(u);
    expect([topo(u).k, topo(u).p]).toEqual(['bomba', '1']);
    expect(u.j('1', 'responder', { alvo: '2' })).toBe(true);
    expect([naMesa(u, '2'), u.G.vez, u.G.cubos[b]]).toEqual([[b], '2', 3]);
  });
  it('Bola de Feno: o dono decide repetir, tenha dado certo ou nao', () => {
    const [b, f] = [k('barril'), k('feno')];
    const t = m({ maos: [[k('tiro')]], mesas: [[], [b, f]], cubos: [[f, 3]], baralho: [k('sela', '2H'), k('sela', '2S')] });
    t.j('0', 'jogar', mao(t, '0')[0], { alvo: '1' });
    t.j('1', 'responder', { op: 'barril' });
    expect([topo(t).k, topo(t).modo, topo(t).espera]).toEqual(['sorte', 'feno', '1']);
    t.j('1', 'responder', { op: 'repetir' });
    // deu certo, e mesmo assim pergunta de novo enquanto houver carga
    expect([topo(t).res, t.G.cubos[f]]).toEqual([true, 2]);
    t.j('1', 'responder', { op: 'nao' });
    expect([vida(t, '1'), t.G.cubos[f], topo(t).k]).toEqual([4, 2, 'jogar']);
  });
});

describe('armados: personagens', () => {
  it('Sangria compra quando desviam; Abigail ignora figura', () => {
    const [a, e] = [k('tiro'), k('errou')];
    const t = m({ maos: [[a], [e]], pessoas: ['sangria'] });
    t.j('0', 'jogar', a, { alvo: '1' });
    t.j('1', 'responder', { cartas: [e] });
    expect(mao(t, '0').length).toBe(1);
    const b = k('tiro', 'KD');
    const u = m({ maos: [[b]], pessoas: ['', 'abigail'] });
    u.j('0', 'jogar', b, { alvo: '1' });
    expect(u.j('1', 'responder', { op: 'ignorar' })).toBe(true);
    expect([vida(u, '1'), topo(u).k]).toEqual([4, 'jogar']);
  });
  it('Julia revida; Pregador compra', () => {
    const [a, s] = [k('tiro'), k('sela')];
    const t = m({ maos: [[a, s]], pessoas: ['', 'julia', 'pregador'], cargas: [0, 0, 2], baralho: [k('sela', '2H')] });
    t.j('0', 'jogar', a, { alvo: '1' });
    t.j('1', 'responder', { op: 'levar' });
    expect([topo(t).k, topo(t).alvo]).toEqual(['tiro', '0']);
    t.j('0', 'responder', { op: 'levar' });
    t.j('0', 'jogar', s);
    expect(t.j('0', 'responder', { cartas: [] })).toBe(true);
    expect(topo(t).k).toBe('pregador');
    expect(t.j('2', 'responder', { cartas: ['eu', 'eu'] })).toBe(true);
    expect(mao(t, '2').length).toBe(1);
  });
  it('Tonho, Chico, Guri do Norte e Ringo, uma vez por turno', () => {
    const [c, w] = [k('sela'), k('manga')];
    const t = m({ maos: [[c]], mesas: [[w]], cubos: [[w, 1]], pessoas: ['tonho'] });
    expect(t.j('0', 'poder', { nome: 'tonho', cartas: [c], item: w })).toBe(true);
    expect(t.G.cubos[w]).toBe(3);
    const u = m({ pessoas: ['chico'], cargas: [0, 1] });
    expect(u.j('0', 'poder', { nome: 'chico', alvo: '1' })).toBe(true);
    expect(u.j('0', 'poder', { nome: 'chico', alvo: '1' })).toBe(false);
    const g = m({ pessoas: ['mexica'], cargas: [2] });
    expect(g.j('0', 'poder', { nome: 'mexica', alvo: '1', cartas: ['eu', 'eu'] })).toBe(true);
    expect([topo(g).k, g.G.tiros]).toEqual(['tiro', 0]);
    const v = k('manga');
    const r = m({ pessoas: ['ringo'], mesas: [[v]], cubos: [[v, 1]], cargas: [4] });
    expect(r.j('0', 'poder', { nome: 'ringo', cartas: [v, v] })).toBe(true);
    expect([r.G.cubos[v], r.G.jog['0'].cargas]).toEqual([3, 2]);
  });
});
