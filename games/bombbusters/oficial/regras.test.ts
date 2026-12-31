import { describe, expect, it } from 'vitest';
import { cena, malformados, mesa } from '../../_teste/util';
import type { Fio, FioState } from '../game';
import { com } from './apoio';
import { declaravel, liberado, temDetector, vista } from './motor';

const n = (v: number): Fio => ({ t: 'n', v, s: v, c: false });
const d = (s: number): Fio => ({ t: 'd', v: 0, s, c: false });
const e = (s: number): Fio => ({ t: 'e', v: 0, s, c: false });
const x = (f: Fio): Fio => ({ ...f, x: true });
const vir = (f: Fio): Fio => ({ ...f, vir: true });
const P = (r: number, i: number) => ({ r, i });

/** Mesa de 3 (um suporte cada) já no conserto, com a vez no assento 0. */
function mao(missao: number, maos: Fio[][], f: (G: FioState) => void = () => {}) {
  const m = cena(com(missao), maos.length, (G: FioState) => {
    const of = G.of!;
    G.fase = 'jogo';
    G.capitao = '0';
    G.reguas = maos.map((fios, k) => ({ dono: String(k), fios: fios.map((y) => ({ ...y })) }));
    G.dicas = [];
    G.curto = 0;
    G.fim = null;
    Object.assign(of, { vez: '0', dono: '0', pend: [], bancada: [], monte: [], amarelos: maos.flat().filter((y) => y.t === 'e').length, restr: {}, comum: null, restrMonte: [], fraco: null, prazo: null, naMesa: null });
    f(G);
  }, undefined, 'r');
  return {
    get G(): FioState { return m.G; },
    of: (p: string, ...a: unknown[]) => m.j(p, 'of', ...a),
    corta: (p: string, alvos: unknown, meus: unknown, detector?: unknown) => m.j(p, 'of', 'cortar', { alvos: [alvos].flat(), meus: [meus].flat(), detector }),
  };
}
const bancada = (...ids: number[]) => (G: FioState) => { G.of!.bancada = ids.map((id) => ({ id, usado: false })); };
/** Dois fios do número já cortados, para abrir a carta. */
const aberto = (v: number): Fio[] => [{ ...n(v), c: true }, { ...n(v), c: true }];

describe('base oficial', () => {
  it('acerto, erro com ficha, desencapado explode e o medidor estoura', () => {
    const m = mao(8, [[n(3), n(5)], [n(3), n(4)], [n(5), n(4)]]);
    expect(m.corta('0', P(1, 0), P(0, 0))).toBe(true);
    expect([m.G.reguas[0].fios[0].c, m.G.reguas[1].fios[0].c, m.G.of!.vez]).toEqual([true, true, '1']);
    expect(m.corta('0', P(1, 1), P(0, 1))).toBe(false);
    expect(m.corta('1', P(0, 1), P(1, 1))).toBe(true);
    expect([m.G.curto, m.G.dicas]).toEqual([1, [{ r: 0, i: 1, txt: '5' }]]);
    const b = mao(8, [[n(3)], [d(2.5), n(3)], [n(5)]]);
    b.corta('0', P(1, 0), P(0, 0));
    expect(b.G.fim!.venceu).toBe(false);
    const c = mao(8, [[n(3), n(3)], [n(4), n(3)], [n(3)]], (G) => { G.curto = 2; });
    c.corta('0', P(1, 0), P(0, 0));
    expect([c.G.curto, c.G.fim!.venceu]).toEqual([3, false]);
  });

  it('enrolado combina com enrolado, sozinho exige todos e desencapados se revelam', () => {
    const m = mao(8, [[n(2), n(2), e(3.1)], [d(1.5)], [e(8.1), n(7), n(7)]]);
    expect(m.of('0', 'sozinho', 'a')).toBe(false);
    expect(m.corta('0', P(2, 0), P(0, 2))).toBe(true);
    expect(m.of('1', 'revelar')).toBe(true);
    expect(m.of('2', 'sozinho', 7)).toBe(false); // só há 2 de 4 cortáveis
  });

  it('detector duplo: colega escolhe, um desencapado entre dois não explode, dois explodem', () => {
    const m = mao(8, [[n(3), n(3)], [n(3), n(3)], [n(9), n(9)]]);
    expect(m.corta('0', [P(1, 0), P(1, 1)], P(0, 0), 'duplo')).toBe(true);
    expect(m.G.of!.pend[0]).toMatchObject({ tipo: 'alvo', quem: '1' });
    expect(m.of('2', 'escolher', 1)).toBe(false);
    expect(m.of('1', 'escolher', 1)).toBe(true);
    expect([m.G.reguas[1].fios[1].c, m.G.poderUsado['0'], m.G.of!.vez]).toEqual([true, true, '1']);
    const u = mao(8, [[n(3)], [d(2.5), n(4)], [n(3)]]);
    u.corta('0', [P(1, 0), P(1, 1)], P(0, 0), 'duplo');
    expect([u.G.fim, u.G.curto, u.G.dicas[0]]).toEqual([null, 1, { r: 1, i: 1, txt: '4' }]);
    const dois = mao(8, [[n(3)], [d(2.5), d(4.5)], [n(3)]]);
    dois.corta('0', [P(1, 0), P(1, 1)], P(0, 0), 'duplo');
    expect(dois.G.fim!.venceu).toBe(false);
    expect(mao(8, [[e(1.1)], [e(2.1), n(4)], []]).corta('0', [P(1, 0), P(1, 1)], P(0, 0), 'duplo')).toBe(false);
  });
});

describe('cartas da bancada', () => {
  const base = (): Fio[][] => [[n(3), n(5), n(5), n(8), ...aberto(1)], [n(3), n(4), d(6.5)], [n(8), n(9)]];

  it('só abre com 2 fios do número e só vale uma vez', () => {
    const m = mao(8, base(), bancada(6, 1));
    expect(liberado(m.G, m.G.of!.bancada[0])).toBe(false);
    expect(m.of('0', 'usar', 6)).toBe(false);
    expect(m.of('2', 'usar', 1, P(2, 0))).toBe(true); // qualquer um, a qualquer hora
    expect(m.G.dicas).toContainEqual({ r: 2, i: 0, txt: '≠→' });
    expect(m.of('2', 'usar', 1, P(2, 0))).toBe(false);
  });

  it('volta-ponteiro, pilhas, radar, etiqueta =, bilhete', () => {
    const abre = (id: number) => (G: FioState) => { bancada(id)(G); G.reguas[0].fios.push(...aberto(id)); };
    const a = mao(8, base(), abre(6));
    expect(a.of('1', 'usar', 6)).toBe(true);
    expect(a.G.curto).toBe(-1);
    const b = mao(8, base(), (G) => { abre(7)(G); G.poderUsado['1'] = true; });
    expect(b.of('0', 'usar', 7, ['1'])).toBe(true);
    expect(b.G.poderUsado['1']).toBe(false);
    const c = mao(8, base(), abre(8));
    expect(c.of('0', 'usar', 8, 9)).toBe(true);
    expect(c.G.log.at(-2)!.txt).toBe('Radar do 9: {0} não, {1} não, {2} sim');
    const f = mao(8, base(), abre(12));
    expect(f.of('0', 'usar', 12, P(0, 0))).toBe(false); // 3 e 5 não são iguais
    expect(f.of('0', 'usar', 12, P(0, 1))).toBe(true);
    const g = mao(8, base(), abre(4));
    expect(g.of('1', 'usar', 4, P(1, 1))).toBe(true);
    expect(g.G.dicas).toContainEqual({ r: 1, i: 1, txt: '4' });
  });

  it('estabilizador segura até o desencapado; cafezinho escolhe quem joga', () => {
    const abre = (id: number) => (G: FioState) => { bancada(id)(G); G.reguas[2].fios.push(...aberto(id)); };
    const m = mao(8, base(), abre(9));
    expect(m.of('1', 'usar', 9)).toBe(false); // só na própria vez
    expect(m.of('0', 'usar', 9)).toBe(true);
    expect(m.corta('0', P(1, 2), P(0, 0))).toBe(true);
    expect([m.G.fim, m.G.curto, m.G.reguas[1].fios[2].c, m.G.dicas.length]).toEqual([null, 0, false, 0]);
    const c = mao(8, base(), abre(11));
    expect(c.of('0', 'usar', 11, '2')).toBe(true);
    expect(c.G.of!.vez).toBe('2');
  });

  it('detector triplo, superdetector, raio X ou Y e fundo falso', () => {
    const abre = (id: number) => (G: FioState) => { bancada(id)(G); G.reguas[2].fios.push(...aberto(id)); };
    for (const id of [3, 5]) {
      const m = mao(8, [[n(7)], [n(2), n(7), n(9)], [n(7)]], abre(id));
      expect(m.corta('0', [P(1, 0), P(1, 1), P(1, 2)], P(0, 0), id)).toBe(true);
      expect(m.G.reguas[1].fios[1].c).toBe(true);
    }
    const r = mao(8, [[n(2), n(7)], [n(7), n(9)], [n(2)]], abre(10));
    expect(r.corta('0', P(1, 0), [P(0, 0), P(0, 1)])).toBe(true);
    expect([r.G.reguas[0].fios[0].c, r.G.reguas[0].fios[1].c, r.G.reguas[1].fios[0].c]).toEqual([false, true, true]);
    const f = mao(9, [[e(1.1), n(3)], [e(2.1), n(4)], [n(5)]], (G) => { bancada(13)(G); G.of!.monte = [6, 7, 8]; G.of!.linha = [10, 11, 12]; });
    expect(f.of('0', 'usar', 13)).toBe(false);
    f.corta('0', P(1, 0), P(0, 0));
    expect(f.of('0', 'usar', 13)).toBe(true);
    expect(f.G.of!.bancada.map((b) => b.id)).toEqual([13, 6, 7]);
  });

  it('rádios de troca: o colega escolhe e a ficha acompanha o fio', () => {
    const m = mao(8, base(), (G) => { bancada(2)(G); G.reguas[2].fios.push(...aberto(2)); G.dicas = [{ r: 0, i: 3, txt: '8' }]; });
    expect(m.of('0', 'usar', 2, P(0, 3), '1')).toBe(true);
    expect(m.corta('0', P(1, 0), P(0, 0))).toBe(false); // espera a troca
    expect(m.of('1', 'escolher', P(1, 1))).toBe(true);
    const [a, b] = [m.G.reguas[0].fios, m.G.reguas[1].fios];
    expect(a.filter((y) => !y.c).map((y) => y.v)).toEqual([3, 4, 5, 5]);
    const dica = m.G.dicas[0];
    expect([dica.r, b[dica.i].v]).toEqual([1, 8]);
  });
});

describe('regras das missões', () => {
  it('9 e 16: ordem dos três números, e travar explode', () => {
    for (const [missao, precisa] of [[9, 2], [16, 4]]) {
      const maos = [[n(2), n(5)], [n(2), n(5)], [n(8), n(8)]];
      const m = mao(missao, maos, (G) => { G.of!.linha = [2, 5, 8]; });
      expect(declaravel(m.G, '0', 5)).toBe(false);
      expect(m.corta('0', P(1, 1), P(0, 1))).toBe(false);
      const saidos = Array.from({ length: precisa }, () => ({ ...n(2), c: true }));
      expect(declaravel(mao(missao, [...maos.slice(0, 2), saidos], (G) => { G.of!.linha = [2, 5, 8]; }).G, '0', 5)).toBe(true);
    }
    const t = mao(9, [[n(2), n(3)], [n(8)], [n(2), n(3)]], (G) => { G.of!.linha = [2, 8, 9]; });
    t.corta('0', P(2, 1), P(0, 1));
    expect(t.G.fim!.motivo).toContain('fora de ordem');
  });

  it('10: vez livre, sem repetir, e o relógio explode', () => {
    const m = mao(10, [[n(2), n(3)], [n(2), n(4)], [n(3), n(4)]], (G) => { G.of!.vez = ''; G.of!.dono = ''; G.of!.anterior = null; G.of!.prazo = Date.now() + 60000; });
    expect(m.corta('1', P(0, 0), P(1, 0))).toBe(false); // ninguém gritou
    expect(m.of('1', 'vez')).toBe(true);
    expect(m.of('2', 'vez')).toBe(false);
    expect(m.corta('1', P(0, 0), P(1, 0))).toBe(true);
    expect(m.of('1', 'vez')).toBe(false); // duas seguidas
    expect(m.of('2', 'tempo')).toBe(false);
    const t = mao(10, [[n(2)], [n(2)], []], (G) => { G.of!.vez = ''; G.of!.prazo = Date.now() - 1; });
    expect(t.of('2', 'tempo')).toBe(true);
    expect(t.G.fim!.venceu).toBe(false);
  });

  it('11: o número mortal explode e só se revela no fim', () => {
    const m = mao(11, [[n(2), n(6)], [n(6), n(2)], [n(6)]], (G) => { G.of!.aberto = 6; });
    expect(declaravel(m.G, '0', 6)).toBe(true);
    expect(m.corta('0', P(1, 0), P(0, 1))).toBe(false); // meu par é mortal
    m.corta('0', P(1, 0), P(0, 0));
    expect(m.G.fim!.venceu).toBe(false);
    expect(mao(11, [[n(6)], [n(2)], [n(2)]], (G) => { G.of!.aberto = 6; }).of('0', 'revelar')).toBe(true);
  });

  it('12: a carta de cima precisa de 2 fios também', () => {
    const trava = (G: FioState) => { G.of!.bancada = [{ id: 6, usado: false, trava: 4 }]; };
    expect(mao(12, [[n(2), ...aberto(6)], [n(2)], []], trava).of('0', 'usar', 6)).toBe(false);
    expect(mao(12, [[n(2), ...aberto(6), ...aberto(4)], [n(2)], []], trava).of('0', 'usar', 6)).toBe(true);
  });

  it('13: três desencapados juntos; errar um explode', () => {
    const maos = [[d(1.5), n(2)], [d(3.5), n(2)], [d(5.5)]];
    const m = mao(13, maos);
    expect(m.of('0', 'revelar')).toBe(false);
    expect(m.of('0', 'vermelhos', [P(0, 0), P(1, 0)])).toBe(false);
    expect(m.of('0', 'vermelhos', [P(0, 0), P(1, 0), P(2, 0)])).toBe(true);
    expect([m.G.fim, m.G.reguas[2].fios[0].c]).toEqual([null, true]);
    const r = mao(13, maos);
    r.of('0', 'vermelhos', [P(0, 0), P(1, 0), P(1, 1)]);
    expect(r.G.fim!.venceu).toBe(false);
  });

  it('14 e 28: quem comanda explode no primeiro erro e perde recursos', () => {
    for (const missao of [14, 28]) {
      const m = mao(missao, [[n(3)], [n(4), n(3)], [n(4)]]);
      m.corta('0', P(1, 0), P(0, 0));
      expect(m.G.fim!.motivo).toContain('errou');
    }
    const v = mao(14, [[n(3), ...aberto(9)], [n(3)], []], bancada(9));
    expect(v.of('0', 'usar', 9)).toBe(false);
    const c = mao(28, [[n(3), ...aberto(6)], [n(3)], []], bancada(6));
    expect([c.of('0', 'usar', 6), temDetector(c.G, '0'), temDetector(c.G, '1')]).toEqual([false, false, true]);
    expect(c.of('1', 'usar', 6)).toBe(true);
  });

  it('15: número completo vira um equipamento, pronto para usar', () => {
    const m = mao(15, [[n(3), n(8)], [n(3), n(8)], [...aberto(3)]], (G) => { G.of!.aberto = 3; G.of!.numeros = [8]; G.of!.monte = [6, 4]; });
    m.corta('0', P(1, 0), P(0, 0));
    expect([m.G.of!.bancada.map((b) => b.id), m.G.of!.aberto, m.G.of!.monte]).toEqual([[6], 8, [4]]);
    expect(m.of('2', 'usar', 6)).toBe(true);
  });

  it('17: fichas de quem comanda mentem', () => {
    const m = mao(17, [[n(3), n(5)], [n(4), n(3)], [n(9)]], (G) => { G.of!.vez = '1'; G.of!.dono = '1'; });
    m.corta('1', P(0, 1), P(1, 0));
    expect(m.G.dicas).toEqual([{ r: 0, i: 1, txt: '≠4' }]);
    expect(temDetector(m.G, '0')).toBe(false);
    const s = mesa(com(17), 3, 'h');
    let st = s.inicial;
    const cap = st.G.capitao;
    expect(st.G.of.vez).toBe(cap);
    const r = st.G.reguas.findIndex((g: { dono: string }) => g.dono === cap);
    const i = st.G.reguas[r].fios.findIndex((f: Fio) => f.t === 'n');
    const v = st.G.reguas[r].fios[i].v;
    expect(s.mover(st, cap, ['of', 'dica', P(r, i), v]).ok).toBe(false); // verdade não vale
    st = s.mover(st, cap, ['of', 'dica', P(r, i), v === 1 ? 2 : 1]).s;
    expect([st.G.devem[cap], st.G.dicas[0].txt]).toEqual([1, `≠${v === 1 ? 2 : 1}`]);
  });

  it('18: quem está na vez escolhe quem corta o número do radar', () => {
    const m = mao(18, [[n(2)], [n(5), n(2)], [n(5)]], (G) => { G.of!.aberto = 5; G.of!.pend = [{ tipo: 'designar', quem: '0' }]; });
    expect(m.of('0', 'escolher', '0')).toBe(false); // não tem o 5
    expect(m.of('0', 'escolher', '1')).toBe(true);
    expect(m.corta('1', P(0, 0), P(1, 1))).toBe(false); // só o 5
    expect(m.corta('1', P(2, 0), P(1, 0))).toBe(true);
    expect(m.G.of!.dono).toBe('1'); // a vez segue da esquerda de quem escolheu
  });

  it('20 e 35: o fio X foge dos equipamentos; travado até os enrolados', () => {
    const m = mao(20, [[n(3)], [n(9), x(n(3))], [n(9)]]);
    expect(m.corta('0', [P(1, 0), P(1, 1)], P(0, 0), 'duplo')).toBe(false); // o detector não alcança o X
    expect(m.corta('0', P(1, 0), P(0, 0), 'duplo')).toBe(true); // suporte com um só alcançável
    expect(mao(20, [[n(3)], [n(9), x(n(3))], [n(9)]]).corta('0', P(1, 1), P(0, 0))).toBe(true);
    const t = mao(35, [[n(3), e(5.1)], [x(n(3))], [e(7.1)]]);
    expect(t.corta('0', P(1, 0), P(0, 0))).toBe(false);
    t.corta('0', P(2, 0), P(0, 1));
    expect(t.G.of!.vez).toBe('1'); // os 2 enrolados saíram: o X destravou
    expect(t.corta('1', P(0, 0), P(1, 0))).toBe(true);
  });

  it('21/33 par ou ímpar e 24/40 quantidade', () => {
    for (const missao of [21, 33]) {
      const m = mao(missao, [[n(3)], [n(4), n(3)], [n(9)]]);
      m.corta('0', P(1, 0), P(0, 0));
      expect(m.G.dicas[0].txt).toBe('par');
    }
    for (const missao of [24, 40]) {
      const m = mao(missao, [[n(3)], [n(4), n(4), n(3)], [n(9)]]);
      m.corta('0', P(1, 0), P(0, 0));
      expect(m.G.dicas[0].txt).toBe('×2');
    }
  });

  it('22 e 27: depois de 2 enrolados vêm as fichas', () => {
    const maos = [[e(1.1), n(3)], [e(2.1), n(4)], [n(5)]];
    const m = mao(22, maos);
    m.corta('0', P(1, 0), P(0, 0));
    expect(m.G.of!.pend.map((p) => p.tipo)).toEqual(['presente', 'presente', 'presente']);
    for (const p of ['0', '1', '2']) expect(m.of(p, 'escolher', 4)).toBe(true);
    expect([m.G.dicas.length, m.G.of!.vez]).toEqual([3, '1']);
    const l = mao(27, maos);
    l.corta('0', P(1, 0), P(0, 0));
    expect(l.G.of!.fichasMesa.length).toBe(3);
    for (const p of ['0', '1', '2']) expect(l.of(p, 'escolher', 0)).toBe(true);
    expect([l.G.of!.fichasMesa, temDetector(l.G, '1')]).toEqual([[], false]);
  });

  it('23 e 39: os quatro juntos ou nada', () => {
    const maos = [[n(6), n(2)], [n(6), n(6), n(2)], [n(6)]];
    const quatro = [P(0, 0), P(1, 0), P(1, 1), P(2, 0)];
    const m = mao(23, maos, (G) => { G.of!.aberto = 6; G.of!.monte = [3, 5]; G.of!.juntosFeito = false; });
    expect(m.corta('0', P(1, 0), P(0, 0))).toBe(false);
    expect(m.of('0', 'juntos', quatro)).toBe(true);
    expect(m.G.of!.bancada.map((b) => b.id)).toEqual([3, 5]);
    expect(liberado(m.G, m.G.of!.bancada[0])).toBe(true);
    const r = mao(39, maos, (G) => { G.of!.aberto = 6; G.of!.numeros = [2, 9]; G.of!.juntosFeito = false; });
    r.of('0', 'juntos', quatro);
    expect(r.G.dicas.map((y) => y.txt)).toEqual(['2']);
    const erro = mao(39, maos, (G) => { G.of!.aberto = 6; G.of!.juntosFeito = false; });
    erro.of('0', 'juntos', [P(0, 0), P(0, 1), P(1, 0), P(1, 1)]);
    expect(erro.G.fim!.venceu).toBe(false);
  });

  it('25: falar um número anda o medidor', () => {
    const m = mao(25, [[n(3)], [n(3)], []]);
    expect(m.of('1', 'falou')).toBe(true);
    expect(m.G.curto).toBe(1);
  });

  it('26: cada tentativa vira o número', () => {
    const m = mao(26, [[n(3), n(5)], [n(5), n(3)], [n(9)]], (G) => { G.of!.visiveis = [3, 5, 9]; });
    m.corta('0', P(1, 0), P(0, 0));
    expect(m.G.of!.visiveis).toEqual([5, 9]);
    expect(m.corta('1', P(0, 0), P(1, 1))).toBe(false);
  });

  it('29: cortar o número do palpite anda o medidor', () => {
    const m = mao(29, [[n(3), n(5)], [n(3), n(5)], [n(9)]], (G) => { G.of!.maos = { 0: [1, 2], 1: [4, 6], 2: [3, 7] }; G.of!.numeros = [8]; G.of!.pend = [{ tipo: 'carta', quem: '2' }]; });
    expect(m.corta('0', P(1, 0), P(0, 0))).toBe(false);
    expect(m.of('2', 'escolher', 3)).toBe(true);
    expect(vista(m.G, '0').of!.naMesa!.v).toBe(0);
    m.corta('0', P(1, 0), P(0, 0));
    expect([m.G.curto, m.G.of!.maos['0'].includes(3)]).toEqual([1, true]);
  });

  it('31: restrição própria cai quando não dá para cumprir', () => {
    const m = mao(31, [[n(3)], [n(3), n(8)], [n(8)]], (G) => { G.of!.restr = { 0: 'B', 1: 'B' }; });
    m.corta('0', P(1, 0), P(0, 0));
    expect(m.G.of!.restr).toEqual({ 0: 'B' }); // 1 só tem o 8
    expect(m.G.of!.vez).toBe('1');
  });

  it('32: quem comanda troca; travado passa sem medidor', () => {
    const m = mao(32, [[n(2)], [n(3)], [n(3), n(2)]], (G) => { G.of!.comum = 'B'; G.of!.restrMonte = ['A']; });
    expect(m.of('0', 'pular')).toBe(true);
    expect(m.G.curto).toBe(0);
    expect(m.of('1', 'trocar')).toBe(false);
    expect(m.of('0', 'trocar')).toBe(true);
    expect(m.G.of!.comum).toBe('A');
    // A carta trocada não volta: monte vazio, sem restrição.
    const fim = mao(32, [[n(2)], [n(2)], []], (G) => { G.of!.comum = 'B'; G.of!.restrMonte = []; });
    expect(fim.of('0', 'trocar')).toBe(true);
    expect([fim.G.of!.comum, declaravel(fim.G, '0', 2)]).toEqual([null, true]);
  });

  it('34: acusar certo libera; o elo travado custa 2', () => {
    const cfg = (G: FioState) => { G.of!.restr = { 0: 'A', 1: 'B', 2: 'C' }; G.of!.fraco = '2'; G.of!.revelado = false; G.of!.vez = '1'; G.of!.dono = '1'; };
    const maos = [[n(3), n(2)], [n(3), n(2)], [n(9)]];
    const m = mao(34, maos, cfg);
    expect(temDetector(m.G, '1')).toBe(false);
    expect(m.of('1', 'acusar', '2', 'C')).toBe(true);
    expect([temDetector(m.G, '1'), m.G.curto]).toEqual([true, 0]);
    const t = mao(34, maos, cfg);
    t.corta('1', P(0, 0), P(1, 0));
    expect([t.G.of!.revelado, t.G.curto]).toEqual([true, 2]);
  });

  it('36: só a ponta da seta, que pode mudar', () => {
    const m = mao(36, [[n(3), n(5), n(9)], [n(3), n(9)], [n(5), n(9), n(9)]], (G) => { G.of!.linha = [3, 9, 5]; G.of!.seta = 'ini'; });
    expect([3, 9, 5].map((v) => declaravel(m.G, '0', v))).toEqual([true, false, false]);
    m.corta('0', P(1, 0), P(0, 0));
    expect(m.of('0', 'escolher', 'fim')).toBe(true);
    expect([m.G.of!.linha, declaravel(m.G, '1', 5), declaravel(m.G, '1', 9)]).toEqual([[9, 5], true, false]);
  });

  it('37: muda a cada número completo e a rodada travada custa 1', () => {
    const m = mao(37, [[n(3)], [n(3)], [n(9), n(9)]], (G) => { G.reguas[2].fios.push(...aberto(3)); G.of!.comum = 'B'; G.of!.restrMonte = ['A']; });
    m.corta('0', P(1, 0), P(0, 0));
    expect(m.G.of!.comum).toBe('A');
    const t = mao(37, [[n(2)], [n(2)], [n(4), n(4)]], (G) => { G.of!.comum = 'B'; G.of!.restrMonte = ['A']; G.of!.pulos = 0; });
    for (const p of ['0', '1', '2']) expect(t.of(p, 'pular')).toBe(true);
    expect([t.G.curto, t.G.of!.comum]).toEqual([1, 'A']);
  });

  it('38: só quem comanda corta o virado, e errar explode', () => {
    const maos = [[n(4), vir(n(4))], [n(4), n(7)], [n(4), n(7)]];
    const m = mao(38, maos);
    expect(vista(m.G, '0').reguas[0].fios[1].t).toBe('?');
    expect(vista(m.G, '1').reguas[0].fios[1].v).toBe(4);
    expect(m.corta('0', P(0, 1), P(0, 0))).toBe(true);
    expect([m.G.fim, m.G.reguas[0].fios[1].c]).toEqual([null, true]);
    const err = mao(38, [[n(4), vir(n(7))], [n(4), n(7)], [n(4)]]);
    err.corta('0', P(0, 1), P(0, 0));
    expect(err.G.fim!.venceu).toBe(false);
  });

  it('41: armadilha achada afasta o medidor; errar aproxima', () => {
    const maos = [[n(3), n(2)], [e(2.1), n(3)], [n(2)]];
    const m = mao(41, maos, (G) => { G.curto = 2; });
    expect(declaravel(m.G, '0', 'a')).toBe(false);
    expect(m.of('0', 'armadilha', P(1, 0))).toBe(true);
    expect([m.G.curto, m.G.reguas[1].fios[0].c]).toEqual([1, true]);
    const r = mao(41, maos, (G) => { G.curto = 1; });
    r.of('0', 'armadilha', P(1, 1));
    expect([r.G.curto, r.G.dicas[0]]).toEqual([2, { r: 1, i: 1, txt: '3' }]);
  });

  it('a escolha pendente não conta nada a quem não escolhe', () => {
    const um = mao(8, [[n(3), ...aberto(3)], [n(4), n(5), d(6.5)], [n(3)]], bancada(3));
    expect(um.corta('0', [P(1, 0), P(1, 1), P(1, 2)], P(0, 0), 3)).toBe(true);
    expect(um.G.of!.pend[0]).toMatchObject({ tipo: 'alvo', quem: '1', opcoes: [0, 1] });
    for (const p of ['0', '2', null]) expect(vista(um.G, p).of!.pend).toEqual([{ tipo: 'alvo', quem: '1' }]);
    expect(vista(um.G, '1').of!.pend).toEqual(um.G.of!.pend);
  });

  it('argumentos adulterados não quebram', () => {
    for (const missao of [3, 9, 18, 22, 29, 31, 38, 41]) expect(malformados(com(missao), 3, 'lixo')).toEqual([]);
    const m = mao(8, [[n(3)], [n(3)], []], bancada(1));
    for (const a of ['cortar', 'sozinho', 'juntos', 'usar', 'escolher', 'acusar', 'armadilha', 'vez', 'x']) {
      for (const lixo of [undefined, null, 1, 'toString', [], {}, { alvos: [null], meus: [] }, { r: -1, i: 'x' }]) expect(m.of('0', a, lixo, lixo)).toBe(false);
    }
  });
});
