import { describe, expect, it } from 'vitest';
import { cena, jogar, malformados } from '../_teste/util';
import { BENS, CHIQUES, CHIQUES_SOLO, LOJAS, LOJAS_SOLO, MELHORIAS, MELHORIAS_SOLO, loja } from './dados';
import { CONQUISTAS, temPremio, validas } from './conquistas';
import { FcGame, type FcState, type Opcoes } from './game';
import { candidatos } from './candidatos';

const nova = (n: number, ajuste?: (G: FcState) => void, setup?: Opcoes) => {
  for (let k = 0; ; k++) {
    const m = cena(FcGame, n, (G: FcState) => {
      G.primeiro = '0';
      for (const j of Object.values(G.jog)) { j.escolha = []; j.bemInicial = false; j.reservaInicial = false; for (const b of BENS) j.bens[b] = 0; }
      ajuste?.(G);
    }, setup, `x${k}`);
    if (m.ctx.currentPlayer === '0') return m;
  }
};
const casaDe = (id: string) => ({ id, vagas: [[], [], []] as string[][], encantos: [] as string[] });

describe('brasa e ofício: ícones e cartas lidas', () => {
  it('ícones das págs. 18-19', () => {
    const icones = { bolos: 'pao', atelie: 'pao', brasa: 'carne', balanca: 'cristal', salvia: 'erva', poco: 'moeda', beco: 'moeda', cera: 'curinga', bazar: 'curinga', forja: 'curinga', sewcute: 'dragao' };
    for (const [id, i] of Object.entries(icones)) expect([id, loja(id).icone]).toEqual([id, i]);
    expect(CHIQUES).toHaveLength(36);
    for (const id of CHIQUES_SOLO) expect(CHIQUES.some((c) => c.id === id)).toBe(true);
    for (const id of LOJAS_SOLO) expect(LOJAS.some((l) => l.id === id)).toBe(true);
  });
  it('Seu Quebrado: 1 de fama por bem em quantidade ímpar', () => {
    const m = nova(2, (G) => { G.jog['0'].visitantes = ['impares']; G.vila[1] = casaDe('bazar'); G.jog['0'].bens.pao = 3; G.jog['0'].bens.erva = 1; G.jog['0'].bens.ferro = 2; });
    m.j('0', 'visitar', 1, []);
    m.j('0', 'colher');
    m.j('0', 'resolver', ['ferro']); // ferro 3: três ímpares
    expect(m.j('0', 'habilidade', { id: 'impares' })).toBe(true);
    expect(m.G.jog['0'].fama).toBe(3);
  });
});

describe('brasa e ofício: Ponto Mimoso (Sew Cute)', () => {
  it('conta os dragões na vila do ofício do dragão colhido ali', () => {
    const m = nova(2, (G) => { G.vila[1] = casaDe('sewcute'); G.parque[0] = 'pao-3'; G.jog['0'].mao = []; });
    m.j('0', 'visitar', 1, []);
    m.j('0', 'colher');
    expect(m.j('0', 'resolver', 0)).toBe(true);
    const ve = (p: string) => (FcGame.playerView!({ G: m.G, ctx: m.ctx, playerID: p }) as FcState).turno.costura;
    expect([ve('0'), ve('1')]).toEqual(['pao-3', undefined]);
    expect(m.j('0', 'habilidade')).toBe(true);
    expect(m.G.jog['0'].fama).toBe(1); // só o dragão da Padaria inicial
  });
  it('sem dragão colhido ali (baralho e parque vazios) não há o que contar', () => {
    const m = nova(2, (G) => { G.vila[1] = casaDe('sewcute'); G.parque = []; G.baralho = []; });
    m.j('0', 'visitar', 1, []);
    m.j('0', 'colher');
    expect(m.j('0', 'habilidade')).toBe(false);
  });
});

describe('brasa e ofício: Escamas Astral e de Pedra', () => {
  const encantando = (mel: string, ajuste?: (G: FcState) => void) => {
    const m = nova(2, (G) => {
      G.fileira[0] = 'r-pao-0'; G.melhorias = [mel];
      Object.assign(G.jog['0'].bens, { pao: 4, carne: 2, erva: 2, pocao: 1 });
      ajuste?.(G);
    }, { ancioes: true });
    const casa = m.G.vila.findIndex((c: any) => c?.id === 'i-pao');
    m.j('0', 'visitar', casa, []);
    expect(m.j('0', 'encantar', 'r-pao-0', ['pao', 'pao', 'carne'], 1)).toBe(true);
    return m;
  };
  it('custos lidos nas cartas', () => {
    const custo = (id: string) => [...MELHORIAS.find((x) => x.id === id)!.custo].sort();
    expect(custo('pedra-0')).toEqual(['erva', 'pao', 'pao']);
    expect(custo('astral-0')).toEqual(['carne', 'erva', 'pocao']);
    expect(custo('fundo-0')).toEqual(['carne', 'pocao']);
  });
  it('Astral: até 3 dragões diferentes do parque, sem gastar o do Parque das Artes', () => {
    const m = encantando('astral-0', (G) => { G.parque = ['cristal-1', 'cristal-2', 'pao-1', 'pao-2', 'pao-3']; });
    expect(m.j('0', 'melhorar', 0, ['erva', 'carne', 'pocao'])).toBe(true);
    expect(m.j('0', 'resolver', 0)).toBe(true);
    m.j('0', 'resolver', ['pao', 'carne', 'erva']);
    expect(m.j('0', 'resolver', 0)).toBe(false); // mesma carta
    expect(m.j('0', 'resolver', 1)).toBe(true); // mesmo ofício, outra carta
    m.j('0', 'resolver', ['pao', 'carne', 'erva']);
    expect(m.j('0', 'pular')).toBe(true);
    expect(m.G.turno.parqueAceso).toBe(false);
    expect(m.G.pend).toHaveLength(0);
  });
  it('Pedra: compra 2 escamas e paga 1 bem por cada uma que fica', () => {
    const m = encantando('pedra-0', (G) => { G.melBaralho = ['fundo-1', 'mare-0', 'mare-1']; });
    expect(m.j('0', 'melhorar', 0, ['pao', 'erva', 'pao'])).toBe(true);
    expect(m.j('0', 'resolver', ['fundo-1'], [])).toBe(false);
    expect(m.j('0', 'resolver', ['mare-1'], ['carne'])).toBe(false); // não foi comprada
    expect(m.j('0', 'resolver', ['fundo-1'], ['carne'])).toBe(true);
    expect(m.G.jog['0'].melhorias).toEqual(['pedra-0', 'fundo-1']);
    expect(m.G.melBaralho).toEqual(['mare-1', 'mare-0']);
  });
});

describe('brasa e ofício: conquistas do solo', () => {
  const terminar = (ajuste: (G: FcState) => void, setup?: Opcoes) => {
    const m = nova(1, (G) => { G.restam = 1; ajuste(G); }, setup);
    m.j('0', 'visitar', 0, []);
    m.j('0', 'colher');
    while (m.G.pend.length) m.j('0', 'resolver', ['pao']);
    expect(m.j('0', 'encerrar')).toBe(true);
    return (m.G as FcState).fim!;
  };
  it('moedas contam antes de virar fama; 75 libera 1 e 90 libera 2', () => {
    const fim = terminar((G) => { G.jog['0'].moedas = 9; G.jog['0'].fama = 66; });
    expect(fim.conquistas).toMatchObject({ pode: 1 });
    expect(fim.conquistas!.cumpridas).toContain('tesouro');
    expect(terminar((G) => { G.jog['0'].fama = 90; }).conquistas!.pode).toBe(2);
    expect(terminar((G) => { G.jog['0'].fama = 10; }).conquistas!.pode).toBe(0);
  });
  it('6 dragões de um ofício e 8 visitantes cumpridos', () => {
    const fim = terminar((G) => {
      G.vila[1] = { id: 'taverna', vagas: [['pao-1'], ['pao-2'], ['pao-3']], encantos: [] };
      G.vila[3] = { id: 'taverna', vagas: [['pao-4'], ['pao-5'], []], encantos: [] };
      G.jog['0'].pontuados = ['taylor', 'espalhado', 'brilho', 'distintos', 'pocus', 'deslumbre', 'tilintar', 'estouro'];
    });
    expect(fim.conquistas!.cumpridas).toEqual(expect.arrayContaining(['duzia', 'festas']));
    expect(fim.conquistas!.cumpridas).not.toContain('bolo');
  });
  it('Talismã conta uma vez só nos 8 visitantes', () => {
    const fim = terminar((G) => {
      G.jog['0'].pontuados = ['taylor', 'espalhado', 'brilho', 'distintos', 'pocus', 'deslumbre'];
      G.jog['0'].visitantes = ['devolve', 'tilintar'];
    });
    expect(fim.conquistas!.cumpridas).not.toContain('festas'); // 6 + Talismã = 7
  });
  it('as da expansão só com módulo, e o quadro sobe para 90/110', () => {
    const fim = terminar((G) => { G.jog['0'].fama = 80; }, { parques: true });
    expect(fim.conquistas!.cumpridas).toContain('bolo');
    expect(fim.conquistas!.pode).toBe(0);
  });
  it('desbloqueadas mudam os baralhos no preparo, sem duplicar', () => {
    const m = cena(FcGame, 1, undefined, { ancioes: true });
    expect(m.j('0', 'preparar', m.G.jog['0'].escolha[0], undefined, undefined, undefined, ['duzia', 'estrelas', 'x'])).toBe(true);
    const G: FcState = m.G;
    expect(G.opc.conquistas).toEqual(['duzia', 'estrelas']);
    expect(G.lojas).toContain('atelie');
    expect(G.lojas).not.toContain('bolos');
    expect(G.chiques).toContain('vila-pao');
    expect([...G.melBaralho, ...G.melhorias].sort()).toEqual([...MELHORIAS_SOLO, 'mare-1', 'astral-0'].sort());
  });
  it('11 das 16 têm prêmio implementado', () => {
    expect(CONQUISTAS).toHaveLength(16);
    expect(CONQUISTAS.filter((c) => !temPremio(c.id)).map((c) => c.id)).toEqual(['magia', 'doar', 'dinheiro', 'bolo', 'aconchego']);
  });
  it('pela opção da sala; fora do solo é ignorado', () => {
    expect((cena(FcGame, 1, undefined, { conquistas: ['mercados'] }).G as FcState).lojas).toContain('beco');
    expect((cena(FcGame, 2, undefined, { conquistas: ['mercados'] }).G as FcState).opc.conquistas).toEqual([]);
    expect(validas({})).toEqual([]);
  });
});

describe('brasa e ofício: robustez dos itens novos', () => {
  it('argumentos absurdos', () => {
    expect(malformados(FcGame, 1, 'z', { ancioes: true, conquistas: ['estrelas'] })).toEqual([]);
  });
  const todas = CONQUISTAS.map((c) => c.id);
  for (const [nome, n, setup] of [['solo com tudo aberto', 1, { ancioes: true, conquistas: todas }], ['2 com escamas', 2, { ancioes: true, parques: true }]] as [string, number, Opcoes][]) {
    it(`${nome}: partidas terminam`, () => {
      for (let k = 0; k < 25; k++) {
        const { G } = jogar({ game: FcGame, n, seed: `ex-${n}-${k}`, setup, candidatos: (g, _c, p, r) => candidatos(g, p, r), limite: 6000 });
        expect(G.fim).toBeTruthy();
      }
    });
  }
});

describe('brasa e ofício: imagens da editora', () => {
  it('Cofre do Dragão: 3 de fama por 3 moedas ou 2 moedas por 5 de fama', () => {
    const usar = (arg: string, fama: number, moedas: number) => {
      const m = nova(2, (G) => { G.vila[1] = casaDe('banco'); G.jog['0'].fama = fama; G.jog['0'].moedas = moedas; });
      m.j('0', 'visitar', 1, []);
      m.j('0', 'colher');
      return m.j('0', 'habilidade', arg) ? [m.G.jog['0'].fama, m.G.jog['0'].moedas] : null;
    };
    expect(usar('sacar', 3, 0)).toEqual([0, 3]);
    expect(usar('sacar', 2, 0)).toBeNull();
    expect(usar('depositar', 0, 2)).toEqual([5, 0]);
    expect(usar('depositar', 0, 1)).toBeNull();
  });
  it('Escama de Casca: até 3 presentes de Erva ou moeda, divididos, por 2/4/6', () => {
    const m = nova(3, (G) => { G.fileira[0] = 'r-pao-0'; G.melhorias = ['presente-0']; Object.assign(G.jog['0'].bens, { pao: 2, carne: 1, erva: 1 }); G.jog['0'].moedas = 1; }, { ancioes: true });
    m.j('0', 'visitar', m.G.vila.findIndex((c: any) => c?.id === 'i-pao'), []);
    expect(m.j('0', 'encantar', 'r-pao-0', ['pao', 'pao', 'carne'], 1)).toBe(true);
    const fama = m.G.jog['0'].fama;
    expect(m.j('0', 'melhorar', 0, ['pao'], ['1'])).toBe(false); // bem errado
    expect(m.j('0', 'melhorar', 0, ['erva'], ['0'])).toBe(false); // para si
    expect(m.j('0', 'melhorar', 0, ['erva', 'moeda'], ['1', '2'])).toBe(true);
    expect(m.G.jog['0'].fama).toBe(fama + 4);
    expect([m.G.jog['1'].bens.erva, m.G.jog['2'].moedas]).toEqual([1, 1]);
  });
  it('Caldeirada: coloca um dragão e o acende duas vezes', () => {
    const m = nova(2, (G) => { G.vila[1] = { id: 'taverna', vagas: [['chowder-a'], [], []], encantos: [] }; G.jog['0'].mao = ['cristal-1']; }, { hidras: true });
    m.j('0', 'visitar', 1, []);
    m.j('0', 'colher');
    // Taverna (qualquer bem) e o próprio híbrido (Carne ou Poção).
    for (let k = 0; k < 2; k++) expect(m.j('0', 'resolver', ['carne'])).toBe(true);
    expect(m.j('0', 'acender', { casa: 1, vaga: 0, pilha: 0 }, false)).toBe(true);
    expect(m.j('0', 'colocar', 'cristal-1', 1, 1)).toBe(true);
    for (let k = 0; k < 2; k++) {
      expect(m.j('0', 'resolver')).toBe(true);
      expect(m.j('0', 'resolver', ['pao', 'carne', 'erva'])).toBe(true);
    }
    expect(m.G.pend).toHaveLength(0);
  });
  it('Alecrim paga 1 moeda ao dar o outro dragão', () => {
    const m = nova(2, (G) => { G.pend = [{ t: 'dar', que: 'dragao', cartas: ['pao-1', 'pao-2'] }]; }, { hidras: true });
    expect(m.j('0', 'resolver', 'pao-1', '1')).toBe(true);
    expect(m.G.jog['0'].moedas).toBe(1);
  });
  it('Casa das Duplas: prêmios dragão (nosso), moeda e visitante', () => {
    expect(loja('dupla').vagas.map((v) => v.premio)).toEqual([{ dragao: 1 }, { moedas: 1 }, { chique: 1 }]);
  });
});
