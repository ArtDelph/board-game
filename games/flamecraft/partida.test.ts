import { describe, expect, it } from 'vitest';
import { cena, jogar, malformados } from '../_teste/util';
import { BENS, CHIQUES, LOJAS, encantos, type Bem } from './dados';
import { FcGame, quita, type FcState, type Opcoes } from './game';
import { candidatos } from './candidatos';

const casaLoja = (G: FcState, id: string) => G.vila.findIndex((c) => c?.id === id);
/** Jogador 0 começa, já preparado, sem cartas secretas. */
const pronto = (G: FcState) => {
  G.primeiro = '0';
  for (const j of Object.values(G.jog)) { j.escolha = []; j.bemInicial = false; j.reservaInicial = false; }
};
const vaz = (G: FcState) => { for (const j of Object.values(G.jog)) for (const b of BENS) j.bens[b] = 0; };
const nova = (n: number, ajuste?: (G: FcState) => void, setup?: Opcoes) => {
  // O jogador 0 é o primeiro da mesa nas cenas.
  for (let k = 0; ; k++) {
    const m = cena(FcGame, n, (G: FcState) => { pronto(G); ajuste?.(G); }, setup, `s${k}`);
    if (m.ctx.currentPlayer === '0') return m;
  }
};

describe('brasa e ofício: preparação', () => {
  it('6 lojas iniciais com dragão, 5 no parque e na fileira, 3 na mão', () => {
    const m = cena(FcGame, 3);
    const G: FcState = m.G;
    expect(G.vila).toHaveLength(14);
    expect(G.vila.filter(Boolean)).toHaveLength(6);
    expect(G.vila.filter(Boolean).every((c) => c!.vagas[0].length === 1)).toBe(true);
    expect(G.parque).toHaveLength(5);
    expect(G.fileira).toHaveLength(5);
    expect(G.lojas).toHaveLength(10);
    // 3 jogadores: 5 conjuntos de 6 dragões.
    expect(G.baralho.length + G.parque.length + 9).toBe(30);
  });
  it('conjuntos de dragões por número de jogadores e 12 casas até 2', () => {
    for (const [n, total] of [[1, 30], [2, 24], [3, 30], [4, 36], [5, 36]]) {
      const G: FcState = cena(FcGame, n).G;
      expect(G.baralho.length + 5 + 3 * n).toBe(total);
      expect(G.vila).toHaveLength(n <= 2 ? 12 : 14);
    }
  });
  it('dados: 18 encantamentos por baralho (3 por ofício), 36 visitantes, nomes únicos', () => {
    for (const b of ['roxo', 'dourado'] as const) {
      expect(encantos(b)).toHaveLength(18);
      for (const t of BENS) expect(encantos(b).filter((e) => e.tipo === t)).toHaveLength(3);
    }
    expect(CHIQUES).toHaveLength(36);
    expect(new Set(CHIQUES.map((c) => c.nome)).size).toBe(36);
    expect(new Set(LOJAS.map((l) => l.id)).size).toBe(LOJAS.length);
  });
  it('4º e 5º escolhem 1 bem no primeiro turno', () => {
    const G: FcState = cena(FcGame, 5).G;
    expect(Object.values(G.jog).filter((j) => j.bemInicial)).toHaveLength(2);
  });
});

describe('brasa e ofício: regras', () => {
  it('pagamento: moeda é curinga, salvo quando proibida; Ferro só com o Bento', () => {
    expect(quita(['pao', 'carne'], ['pao', 'moeda'])).toBe(true);
    expect(quita(['pao', 'carne'], ['pao', 'moeda'], true)).toBe(false);
    expect(quita(['pao', 'carne'], ['ferro', 'carne'])).toBe(false);
    expect(quita(['pao', 'carne'], ['ferro', 'carne'], false, true)).toBe(true);
    expect(quita(['pao'], ['pao', 'pao'])).toBe(false);
  });
  it('colher dá o bem da loja e de cada dragão; colocar paga o prêmio; 1 acendimento', () => {
    const m = nova(2, (G) => { vaz(G); G.jog['0'].mao = ['pao-1', 'carne-1', 'cristal-1']; });
    const casa = casaLoja(m.G, 'i-pao');
    expect(m.j('0', 'visitar', casa, [])).toBe(true);
    expect(m.j('0', 'colher')).toBe(true);
    expect(m.G.jog['0'].bens.pao).toBe(2);
    expect(m.j('0', 'colocar', 'cristal-1', casa, 1)).toBe(false); // ícone não combina
    expect(m.j('0', 'colocar', 'carne-1', casa, 1)).toBe(true);
    expect(m.G.jog['0'].moedas).toBe(1);
    expect(m.j('0', 'colocar', 'pao-1', casa, 2)).toBe(false); // só 1 por turno
    expect(m.j('0', 'acender', { casa, vaga: 0, pilha: 0 }, false)).toBe(true); // Pão: compra 1
    expect(m.j('0', 'encerrar')).toBe(false); // escolha pendente
    expect(m.j('0', 'resolver', -1)).toBe(true);
    expect(m.j('0', 'acender', { casa, vaga: 1, pilha: 0 }, false)).toBe(false);
    expect(m.j('0', 'encerrar')).toBe(true);
    expect(m.ctx.currentPlayer).toBe('1');
  });
  it('não repete a loja e paga 1 ficha a cada um que está lá', () => {
    const m = nova(2, (G) => { vaz(G); G.jog['1'].ficha = 0; G.jog['0'].bens.erva = 0; });
    expect(m.j('0', 'visitar', 0, [])).toBe(false);
    expect(m.j('0', 'visitar', 2, [])).toBe(true);
  });
  it('com a ficha certa entra, e quem estava lá recebe', () => {
    const m = nova(2, (G) => { vaz(G); G.jog['1'].ficha = 0; G.jog['0'].bens.erva = 1; });
    expect(m.j('0', 'visitar', 0, ['erva'])).toBe(true);
    expect(m.G.jog['1'].bens.erva).toBe(1);
    expect(m.G.jog['0'].bens.erva).toBe(0);
  });
  it('encantar: paga, ganha a fama, o bem novo entra na colheita e acende todos', () => {
    const m = nova(2, (G) => { vaz(G); G.fileira[0] = 'r-pao-0'; G.jog['0'].bens.pao = 2; G.jog['0'].bens.carne = 1; });
    const casa = casaLoja(m.G, 'i-pao');
    m.j('0', 'visitar', casa, []);
    expect(m.j('0', 'encantar', 'r-pao-0', ['pao', 'pao', 'carne'], 1)).toBe(true);
    expect(m.G.jog['0'].fama).toBe(5);
    expect(m.G.vila[casa].encantos).toEqual(['r-pao-0']);
    expect(m.G.fileira).toHaveLength(4); // só repõe no fim do turno
    expect(m.j('0', 'acender', { casa, vaga: 0, pilha: 0 }, false)).toBe(true);
    m.j('0', 'resolver', -1);
    expect(m.j('0', 'encerrar')).toBe(true);
    expect(m.G.fileira).toHaveLength(5);
  });
  it('tabela: 1 conjunto vale 0, 3 conjuntos valem 4', () => {
    const m = nova(2, (G) => { vaz(G); G.fileira[0] = 'r-pao-2'; G.jog['0'].moedas = 6; });
    m.j('0', 'visitar', casaLoja(m.G, 'i-pao'), []);
    expect(m.j('0', 'encantar', 'r-pao-2', Array(6).fill('moeda'), 3)).toBe(true);
    expect(m.G.jog['0'].fama).toBe(4);
  });
  it('lotar a loja compra uma nova virada para baixo, revelada no fim do turno', () => {
    const m = nova(2, (G) => {
      const casa = casaLoja(G, 'i-pao');
      G.vila[casa]!.vagas[1] = ['carne-2'];
      G.jog['0'].mao = ['carne-1'];
    });
    const casa = casaLoja(m.G, 'i-pao');
    m.j('0', 'visitar', casa, []);
    m.j('0', 'colher');
    expect(m.j('0', 'colocar', 'carne-1', casa, 2)).toBe(true);
    if (m.G.pend.length) m.j('0', 'resolver', -1);
    const nova1 = m.G.vila.filter((c: any) => c?.oculta);
    expect(nova1).toHaveLength(1);
    expect(m.j('0', 'encerrar')).toBe(true);
    expect(m.G.vila.filter((c: any) => c?.oculta)).toHaveLength(0);
    expect(m.G.vila.filter(Boolean)).toHaveLength(7);
  });
  it('limites no fim do turno: 7 de cada bem e 6 dragões', () => {
    const m = nova(2, (G) => { G.jog['0'].mao = ['pao-1', 'pao-2', 'pao-3', 'pao-4', 'carne-1', 'carne-2', 'carne-3', 'ferro-1']; G.jog['0'].bens.erva = 12; });
    m.j('0', 'visitar', casaLoja(m.G, 'i-pao'), []);
    m.j('0', 'colher');
    m.j('0', 'encerrar');
    expect(m.G.jog['0'].bens.erva).toBe(7);
    expect(m.j('0', 'resolver', ['pao-1'])).toBe(false);
    expect(m.j('0', 'resolver', ['pao-1', 'pao-2'])).toBe(true);
    expect(m.ctx.currentPlayer).toBe('1');
  });
  it('fim: último dragão do baralho dá mais um turno a cada um; moedas viram fama', () => {
    const m = nova(2, (G) => { vaz(G); G.baralho = ['erva-1']; G.parque = G.parque.slice(0, 4); G.jog['0'].moedas = 3; });
    const turno = (p: string, casa: number) => { m.j(p, 'visitar', casa, []); m.j(p, 'colher'); while (m.G.pend.length) m.j(p, 'resolver', 0); expect(m.j(p, 'encerrar')).toBe(true); };
    turno('0', 0);
    expect(m.G.gatilho).toBe('0');
    expect(m.G.restam).toBe(2);
    turno('1', 2);
    expect(m.ctx.gameover).toBeFalsy();
    turno('0', 4);
    expect(m.ctx.gameover.pontos['0']).toBe(3);
  });
  it('visitante de sol: pagar 3 do bem rende 6, uma vez', () => {
    const m = nova(2, (G) => { vaz(G); G.jog['0'].visitantes = ['paga-pao']; G.jog['0'].bens.pao = 3; });
    expect(m.j('0', 'pontuar', 'paga-pao')).toBe(true);
    expect(m.G.jog['0'].fama).toBe(6);
    expect(m.j('0', 'pontuar', 'paga-pao')).toBe(false);
  });
  it('Deslumbre: um híbrido vale um só ofício', () => {
    const montar = (vagas: string[][]) => {
      const m = nova(2, (G) => { vaz(G); G.vila[0]!.vagas = vagas; G.jog['0'].visitantes = ['deslumbre']; });
      m.j('0', 'visitar', 0, []);
      return m.j('0', 'pontuar', 'deslumbre');
    };
    expect(montar([['venus-a'], ['pao-1'], []])).toBe(false);
    expect(montar([['venus-a'], ['pao-1'], ['ferro-1']])).toBe(true);
  });
  it('habilidade só ao colher: Confeitaria leva 2 do parque por 2 pães', () => {
    const m = nova(2, (G) => { vaz(G); G.vila[1] = { id: 'bolos', vagas: [[], [], []], encantos: [] }; G.jog['0'].bens.pao = 1; G.jog['0'].mao = []; });
    m.j('0', 'visitar', 1, []);
    m.j('0', 'colher');
    expect(m.j('0', 'habilidade')).toBe(true); // colheu o 2º pão
    expect(m.j('0', 'resolver', 0)).toBe(true);
    expect(m.j('0', 'resolver', -1)).toBe(false); // só do parque
    expect(m.j('0', 'resolver', 0)).toBe(true);
    expect(m.G.jog['0'].mao).toHaveLength(2);
    expect(m.j('0', 'habilidade')).toBe(false);
  });
  it('troca da Poção: com módulos, não vale dragão da mesma loja', () => {
    const montar = (setup: Opcoes) => {
      const m = nova(2, (G) => { vaz(G); G.vila[0]!.vagas = [['pocao-1'], ['pao-1'], []]; }, setup);
      m.j('0', 'visitar', 0, []);
      m.j('0', 'colher');
      while (m.G.pend.length) m.j('0', 'resolver', ['pao']);
      expect(m.j('0', 'acender', { casa: 0, vaga: 0, pilha: 0 }, false)).toBe(true);
      return m.j('0', 'resolver', 0, 1, 0);
    };
    expect(montar({})).toBe(true);
    expect(montar({ parques: true })).toBe(false);
  });
  it('Parque das Artes: uma vez por turno, acende no parque em vez de levar', () => {
    const m = nova(2, (G) => { vaz(G); G.parque[0] = 'cristal-3'; G.pend = [{ t: 'dragao', n: 2 }]; G.jog['0'].mao = []; }, { parques: true });
    expect(m.j('0', 'resolver', 0, true)).toBe(true);
    expect(m.G.parque[0]).toBe('cristal-3');
    expect(m.j('0', 'resolver', ['pao', 'carne', 'erva'])).toBe(true);
    expect(m.j('0', 'resolver', 0, true)).toBe(false);
    expect(m.j('0', 'resolver', 0)).toBe(true);
    expect(m.G.jog['0'].mao).toEqual(['cristal-3']);
  });
  it('Casa das Duplas: empilha sem prêmio e não lota com 3', () => {
    const m = nova(2, (G) => { G.jog['0'].mao = ['erva-1']; G.vila[G.vila.length - 1]!.vagas = [['pao-1'], ['carne-1'], ['ferro-1']]; }, { duplas: true });
    const casa = m.G.vila.length - 1;
    m.j('0', 'visitar', casa, []);
    m.j('0', 'colher');
    while (m.G.pend.length) m.j('0', 'resolver', ['pao']);
    expect(m.j('0', 'colocar', 'erva-1', casa, 0)).toBe(true);
    expect(m.G.jog['0'].fama).toBe(0);
    expect(m.G.vila[casa].vagas[0]).toEqual(['pao-1', 'erva-1']);
    expect(m.G.vila.some((c: any) => c?.oculta)).toBe(false);
  });
  it('cartas do manual: iniciais em ciclo e as 8 receitas roxas lidas', () => {
    const ciclo: Bem[] = ['pao', 'carne', 'ferro', 'pocao', 'cristal', 'erva'];
    ciclo.forEach((b, i) => {
      const l = LOJAS.find((x) => x.id === `i-${b}`)!, prox = ciclo[(i + 1) % 6];
      expect(l.vagas[1]).toEqual({ icones: [b, prox], premio: { moedas: 1 } });
      expect(l.vagas[2]).toEqual({ icones: [prox], premio: { chique: 1 } });
    });
    const lidas = ['r-ferro-0', 'r-ferro-1', 'r-ferro-2', 'r-cristal-0', 'r-cristal-1', 'r-erva-0', 'r-erva-1', 'r-pocao-0'];
    for (const e of encantos('roxo').filter((x) => lidas.includes(x.id))) {
      expect(e.custo).not.toContain(e.tipo);
      if (e.tabela) expect(e.tabela).toEqual([0, 2, 4, 8]);
    }
  });
  it('Balança: custa 2 Cristais e moeda vale como um bem', () => {
    const m = nova(2, (G) => { vaz(G); G.vila[1] = { id: 'balanca', vagas: [[], [], []], encantos: [] }; G.jog['0'].bens.cristal = 2; G.jog['0'].bens.erva = 1; G.jog['0'].moedas = 1; G.jog['0'].mao = []; });
    m.j('0', 'visitar', 1, []);
    m.j('0', 'colher'); // +1 Cristal
    expect(m.j('0', 'habilidade', ['cristal', 'cristal'])).toBe(false);
    expect(m.j('0', 'habilidade', ['cristal', 'erva', 'moeda'])).toBe(true);
    expect(m.G.jog['0']).toMatchObject({ fama: 3, moedas: 0 });
    expect(m.G.jog['0'].bens).toMatchObject({ cristal: 0, erva: 0 });
  });
  it('Ateliê: o dragão da habilidade vai só para ele, e a fama vira moedas', () => {
    const m = nova(2, (G) => { vaz(G); G.vila[1] = { id: 'atelie', vagas: [[], [], []], encantos: [] }; G.jog['0'].mao = ['pao-1']; });
    m.j('0', 'visitar', 1, []);
    m.j('0', 'colher');
    m.j('0', 'resolver', -1);
    expect(m.j('0', 'habilidade')).toBe(true);
    expect(m.j('0', 'colocar', 'pao-1', casaLoja(m.G, 'i-pao'), 1)).toBe(false);
    expect(m.j('0', 'colocar', 'pao-1', 1, 0)).toBe(true);
    expect(m.G.jog['0']).toMatchObject({ fama: 0, moedas: 3 });
  });
  it('Malu: o dragão de Carne que colocou acende de novo se o novo for para a loja dele', () => {
    const m = nova(2, (G) => { vaz(G); G.jog['0'].mao = ['ferro-1', 'ferro-2']; G.jog['0'].comp = { id: 'manny', usado: false }; }, { companheiros: 'base' });
    const casa = casaLoja(m.G, 'i-carne');
    m.j('0', 'visitar', casa, []);
    m.j('0', 'colher');
    expect(m.j('0', 'acender', { casa, vaga: 0, pilha: 0 }, false)).toBe(true);
    expect(m.j('0', 'companheiro')).toBe(true);
    expect(m.j('0', 'colocar', 'ferro-1', casa, 2)).toBe(true);
    const vagas = (m.G as FcState).pend.flatMap((p) => (p.t === 'acender' && 'casa' in p.ref ? [p.ref.vaga] : []));
    expect(vagas.sort()).toEqual([0, 2]);
  });
  it('solo: escolhe a cor e usa no máximo 1 módulo', () => {
    const m = cena(FcGame, 1, undefined, { parques: true, ancioes: true, hidras: true });
    expect(m.G.opc).toMatchObject({ parques: true, ancioes: false, hidras: false });
    const cor = m.G.jog['0'].cor === 'erva' ? 'pao' : 'erva';
    expect(m.j('0', 'preparar', m.G.jog['0'].escolha[0], undefined, undefined, cor)).toBe(true);
    expect(m.G.jog['0'].cor).toBe(cor);
  });
  it('visão: mão e visitantes dos outros ficam escondidos', () => {
    const m = cena(FcGame, 3);
    const v = FcGame.playerView!({ G: m.G, ctx: m.ctx, playerID: '0' }) as FcState;
    expect(v.jog['0'].mao).toHaveLength(3);
    expect(v.jog['1'].mao).toEqual([]);
    expect(v.jog['1'].nMao).toBe(3);
    expect(v.jog['1'].escolha).toEqual([]);
    expect(v.baralho).toEqual([]);
    expect(v.encBaralho).toEqual([]);
  });
  it('argumentos absurdos não derrubam o motor', () => {
    expect(malformados(FcGame, 2, 'x')).toEqual([]);
    expect(malformados(FcGame, 1, 'y', { ancioes: true })).toEqual([]);
  });
});

const TUDO: Opcoes = { companheiros: 'dd', parques: true, duplas: true, ancioes: true, hidras: true };
const invariantes = (G: FcState) => {
  for (const j of Object.values(G.jog)) {
    for (const b of BENS as readonly Bem[]) expect(j.bens[b]).toBeGreaterThanOrEqual(0);
    expect(j.moedas).toBeGreaterThanOrEqual(0);
  }
  const dragoes = [...G.baralho, ...G.parque, ...Object.values(G.jog).flatMap((j) => j.mao), ...G.vila.flatMap((c) => c?.vagas.flat() ?? []), ...G.pend.flatMap((p) => (p.t === 'dar' && p.que === 'dragao' ? p.cartas : []))];
  expect(new Set(dragoes).size).toBe(dragoes.length);
  for (const c of G.vila) expect(c?.encantos.length ?? 0).toBeLessThanOrEqual(3);
};

describe('brasa e ofício: partidas simuladas', () => {
  const casos: [string, number, Opcoes][] = [
    ['solo', 1, {}], ['solo módulos', 1, { parques: true, ancioes: true, hidras: true }], ['2 base', 2, {}], ['3 companheiros', 3, { companheiros: 'base', baralho: 'dourado' }],
    ['4 tudo', 4, TUDO], ['5 tudo + extra', 5, { ...TUDO, extra: true }], ['2 tudo', 2, TUDO],
  ];
  for (const [nome, n, setup] of casos) {
    it(`${nome}: termina sem travar`, () => {
      for (let k = 0; k < 25; k++) {
        const { G } = jogar({ game: FcGame, n, seed: `${nome}-${k}`, setup, candidatos: (g, _c, p, r) => candidatos(g, p, r), checar: invariantes, limite: 6000 });
        expect(G.fim).toBeTruthy();
      }
    });
  }
});
