// Fonte: faces oficiais e manual de The Great Train Robbery (docs/bang.md).
import { describe, expect, it } from 'vitest';
import type { Carta } from './cartas';
import { k, mesa, type Cena } from './apoio-teste';
import { cartaVagao } from './trem';

const v = (tipo: string) => cartaVagao(tipo);
/** Trem montado a mao: estacoes, posicao e vagoes da vitrine. */
function m(o: Cena & { est?: string[]; pos?: number; vagoes?: string[]; lado?: 'ferro' | 'leland' }) {
  return mesa({
    ...o, setup: { expansoes: ['trem'] },
    extra: (G) => {
      G.trem = { lado: o.lado ?? 'ferro', estacoes: o.est ?? ['madeira', 'coroa', 'cova', 'dupla'], pos: o.pos ?? 1, vagoes: (o.vagoes ?? ['circo', 'cela', 'leito']).map(v), monte: ['freios', 'mirante'].map(v) };
      o.extra?.(G);
    },
  });
}
type T = ReturnType<typeof m>;
const jog = (t: T, p: string) => t.G.jog[p];
const mao = (t: T, p: string): string[] => jog(t, p).mao;
const naMesa = (t: T, p: string): string[] => jog(t, p).mesa;
const topo = (t: T) => t.G.pilha.at(-1);
const poder = (t: T, p: string, x: object) => t.j(p, 'poder', x);

describe('trem: comprar vagoes', () => {
  it('paga a estacao, o vagao entra em jogo, a vitrine repoe e so um por turno', () => {
    const [a, b]: Carta[] = [k('sela'), k('sela')];
    const t = m({ maos: [[a, b]] });
    poder(t, '0', { nome: 'vagao', item: v('circo'), cartas: [a] });
    expect(naMesa(t, '0')).toEqual([v('circo')]);
    expect(t.G.trem!.vagoes).toEqual([v('cela'), v('leito'), v('freios')]);
    poder(t, '0', { nome: 'vagao', item: v('cela'), cartas: [b], avancar: true });
    expect(mao(t, '0')).toEqual([b]);
  });
  it('avancar antes de comprar abre o vagao seguinte', () => {
    const c = k('cerveja');
    const t = m({ maos: [[c]] });
    poder(t, '0', { nome: 'vagao', item: v('cela'), cartas: [c] });
    expect(naMesa(t, '0')).toEqual([]);
    poder(t, '0', { nome: 'vagao', item: v('circo'), cartas: [c], avancar: true });
    expect([t.G.trem!.pos, naMesa(t, '0')]).toEqual([2, [v('circo')]]);
  });
  it('fim da linha: locomotiva de ferro atira em todos e chega outro trem', () => {
    const a = k('tiro');
    const t = m({ maos: [[a]], est: ['madeira', 'coroa'], pos: 2, vagoes: ['circo', 'cela', 'leito'], extra: (G) => { G.jog['0'].pessoa = 'foguista'; G.trem!.pos = 1; } });
    poder(t, '0', { nome: 'foguista' });
    expect(topo(t)).toMatchObject({ k: 'capolinea' });
    t.j('0', 'responder', { op: 'nao' });
    for (const p of ['0', '1', '2', '3']) t.j(p, 'responder', { op: 'levar' });
    expect(t.G.ordem.map((p: string) => jog(t, p).vida)).toEqual([3, 3, 3, 3]);
    expect(t.G.trem).toMatchObject({ lado: 'leland', pos: 0 });
  });
});

describe('trem: vagoes e cartas', () => {
  it('Vagao-Cela ignora Emboscada; Freios usa azul como Errou!', () => {
    const e = k('emboscada');
    const t = m({ maos: [[e]], mesas: [[], [v('cela')]] });
    t.j('0', 'jogar', e);
    expect(topo(t)).toMatchObject({ k: 'exige', alvo: '2' });

    const [tiro, sela] = [k('tiro'), k('sela')];
    const u = m({ maos: [[tiro]], mesas: [[], [v('freios'), sela]] });
    u.j('0', 'jogar', tiro, { alvo: '1' });
    u.j('1', 'responder', { cartas: [sela] });
    expect([jog(u, '1').vida, naMesa(u, '1')]).toEqual([4, [v('freios')]]);
  });
  it('Vagao do Circo: cada um escolhe o que perde; vagao descartado volta a pilha deles', () => {
    const sela = k('sela');
    const t = m({ mesas: [[v('circo')], [sela]] });
    poder(t, '0', { nome: 'usarVagao', cartas: [v('circo')] });
    t.j('1', 'responder', { cartas: [sela] });
    expect(naMesa(t, '1')).toEqual([]);
    expect(t.G.trem!.monte.at(-1)).toBe(v('circo'));
  });
  it('Vagao Expresso: descarta a mao e joga outro turno, uma vez', () => {
    const t = m({ mesas: [[v('expresso')]], maos: [[k('sela')]] });
    poder(t, '0', { nome: 'usarVagao', cartas: [v('expresso')] });
    expect([t.G.vez, mao(t, '0').length]).toEqual(['0', 2]);
  });
  it('Vagao Assombrado: eliminado continua no jogo', () => {
    const tiro = k('tiro');
    const t = m({ maos: [[tiro]], mesas: [[], [v('assombrado')]], vidas: [4, 1] });
    t.j('0', 'jogar', tiro, { alvo: '1' });
    t.j('1', 'responder', { op: 'levar' });
    expect(jog(t, '1')).toMatchObject({ vivo: true, vida: 0, assombrado: true });
  });
  it('Por um Triz!: o Tiro vem para a mao', () => {
    const [tiro, triz] = [k('tiro'), k('triz')];
    const t = m({ maos: [[tiro], [triz]] });
    t.j('0', 'jogar', tiro, { alvo: '1' });
    t.j('1', 'responder', { cartas: [triz] });
    expect(mao(t, '1')).toEqual([tiro]);
  });
  it('Assalto ao Trem: o alvo decide carta a carta', () => {
    const [a, s, l] = [k('assalto'), k('sela'), k('luneta')];
    const t = m({ maos: [[a]], mesas: [[], [s, l]] });
    t.j('0', 'jogar', a, { alvo: '1' });
    t.j('1', 'responder', { op: 'largar' });
    t.j('1', 'responder', { op: 'tiro' });
    t.j('1', 'responder', { op: 'levar' });
    expect([jog(t, '1').vida, naMesa(t, '1'), t.G.tiros]).toEqual([3, [l], 1]);
  });
  it('Saco de Dinheiro copia a marrom do topo', () => {
    const [saco, dil] = [k('saco'), k('diligencia')];
    const t = m({ maos: [[saco]], descarte: [dil] });
    t.j('0', 'jogar', saco);
    expect(mao(t, '0').length).toBe(2);
    expect(t.G.descarte.slice(-2)).toEqual([saco, dil]);
  });
  it('Reembolso: compra 1 quando descartam outra carta sua', () => {
    const d = k('despejo');
    const [r, s] = [k('reembolso'), k('sela')];
    const t = m({ maos: [[d]], mesas: [[], [r, s]] });
    t.j('0', 'jogar', d, { alvo: '1', item: s });
    expect(mao(t, '1').length).toBe(1);
  });
});

describe('trem: personagens', () => {
  it('Ivo desvia o Tiro com carta do mesmo naipe', () => {
    const [tiro, c] = [k('tiro', '5H'), k('sela', '9H')];
    const t = m({ maos: [[tiro], [c]], extra: (G) => { G.jog['1'].pessoa = 'desviador'; } });
    t.j('0', 'jogar', tiro, { alvo: '1' });
    t.j('1', 'responder', { op: 'desviar', cartas: [c], alvo: '2' });
    expect(topo(t)).toMatchObject({ k: 'tiro', alvo: '2' });
  });
  it('Sargento poupa um dos atingidos', () => {
    const g = k('metralhadora');
    const t = m({ maos: [[g]], extra: (G) => { G.jog['0'].pessoa = 'sargento'; } });
    t.j('0', 'jogar', g, { poupa: '1' });
    expect(topo(t)).toMatchObject({ k: 'tiro', alvo: '2' });
  });
  it('Condutor leva um vagao de graca', () => {
    const t = m({ extra: (G) => { G.jog['0'].pessoa = 'condutor'; } });
    poder(t, '0', { nome: 'condutor', item: v('leito') });
    expect(naMesa(t, '0')).toEqual([v('leito')]);
  });
});

describe('trem: casos de borda', () => {
  it('quem nao esta na vez nao compra vagao', () => {
    const a = k('sela');
    const t = m({ maos: [[], [a]] });
    poder(t, '1', { nome: 'vagao', item: v('circo'), cartas: [a] });
    expect([naMesa(t, '1'), mao(t, '1')]).toEqual([[], [a]]);
  });
  it('Cofre compra no fim do turno, mesmo preso', () => {
    const t = m({ mesas: [[], [k('cofre'), k('cadeia')]], baralho: [k('errou'), k('errou'), k('errou', '2C')] });
    t.j('0', 'encerrar');
    expect(mao(t, '1').length).toBe(1);
  });
  it('Reservado: de mao vazia nao e alvo de Tiro nem do Vagao-Leito', () => {
    const [tiro, s] = [k('tiro'), k('sela')];
    const t = m({ maos: [[tiro]], mesas: [[v('leito'), s], [v('reservado')]] });
    t.j('0', 'jogar', tiro, { alvo: '1' });
    poder(t, '0', { nome: 'leito', cartas: [s], alvo: '1' });
    expect([mao(t, '0'), naMesa(t, '0').length]).toEqual([[tiro], 2]);
  });
  it('Carvao descarta vagao alheio e o dono recebe o Reembolso', () => {
    const t = m({ mesas: [[v('carvao')], [v('cela'), k('reembolso')]] });
    poder(t, '0', { nome: 'usarVagao', cartas: [v('carvao')], alvo: '1', item: v('cela') });
    expect([mao(t, '0').length, mao(t, '1').length]).toEqual([1, 1]);
  });
  it('fim da linha de Leland: Armazem para todos', () => {
    const t = m({ lado: 'leland', est: ['madeira', 'coroa'], extra: (G) => { G.jog['0'].pessoa = 'foguista'; G.trem!.pos = 1; } });
    poder(t, '0', { nome: 'foguista' });
    t.j('0', 'responder', { op: 'nao' });
    expect(topo(t)).toMatchObject({ k: 'loja' });
    expect((topo(t) as { cartas: Carta[] }).cartas.length).toBe(4);
  });
  it('Todo Vapor: em dobro atira duas vezes; anulado so troca o trem', () => {
    const c = k('vapor');
    const t = m({ maos: [[c]] });
    t.j('0', 'jogar', c, { item: 'dobro' });
    t.j('0', 'responder', { op: 'nao' });
    for (let i = 0; i < 8; i++) t.j(topo(t)!.espera!, 'responder', { op: 'levar' });
    expect(t.G.ordem.map((p: string) => jog(t, p).vida)).toEqual([2, 2, 2, 2]);
    const d = k('vapor');
    const u = m({ maos: [[d]] });
    u.j('0', 'jogar', d, { item: 'nada' });
    u.j('0', 'responder', { op: 'nao' });
    expect([topo(u)!.k, u.G.trem!.lado]).toEqual(['jogar', 'leland']);
  });
  it('Desvio troca as cartas', () => {
    const [d, a, b] = [k('desvio'), k('sela'), k('luneta')];
    const t = m({ maos: [[d]], mesas: [[a], [b]] });
    t.j('0', 'jogar', d, { alvo: '1', custo: a, item: b });
    expect([naMesa(t, '0'), naMesa(t, '1')]).toEqual([[b], [a]]);
  });
  it('Salao: fica com um e da o outro', () => {
    const t = m({ mesas: [[v('salao')]] });
    poder(t, '0', { nome: 'usarVagao', cartas: [v('salao')] });
    t.j('0', 'responder', { cartas: [v('freios')], alvo2: '2' });
    expect([naMesa(t, '0'), naMesa(t, '2')]).toEqual([[v('freios')], [v('mirante')]]);
  });
  it('Mapa: descarta uma e a outra continua no topo', () => {
    const [a, b, c] = [k('sela'), k('luneta'), k('mira')];
    const t = m({ mesas: [[], [k('mapa')]], baralho: [k('errou'), c, b, a] });
    t.j('0', 'encerrar');
    expect(topo(t)).toMatchObject({ k: 'mapa', cartas: [a, b] });
    t.j('1', 'responder', { cartas: [a] });
    expect(mao(t, '1')).toEqual([b, c]);
  });
  it('Vagao de Bagagem vale como Errou!', () => {
    const tiro = k('tiro');
    const t = m({ maos: [[tiro]], mesas: [[], [v('bagagem')]] });
    t.j('0', 'jogar', tiro, { alvo: '1' });
    t.j('1', 'responder', { cartas: [v('bagagem')] });
    expect([jog(t, '1').vida, naMesa(t, '1')]).toEqual([4, []]);
  });
});
