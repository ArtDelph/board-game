import { describe, expect, it } from 'vitest';
import { cena, malformados } from '../_teste/util';
import { CatanGame } from './game';
import { geoDe, type Estado } from './estado';
import * as CK from './cidades';
import * as R from './regras';

const setup = { expansao: 'cidades' };
const mesa = (ajuste?: (G: Estado) => void) =>
  cena(CatanGame, 3, (G: Estado) => { G.fase = 'acao'; G.inicio = null; G.p1 = '0'; G.turno = 5; ajuste?.(G); }, setup);

/** Vila/cidade em v com uma estrada saindo dela; devolve a outra ponta. */
function ramo(G: Estado, p: string, v: number) {
  const g = geoDe(G);
  const e = g.verts[v].arestas[0];
  G.pa[e] = { p, k: 'estrada' };
  return g.arestas[e].a === v ? g.arestas[e].b : g.arestas[e].a;
}

describe('cidades e cavaleiros', () => {
  it('preparacao: a 2a construcao e cidade; onca fora; meta 13', () => {
    const c = cena(CatanGame, 3, undefined, setup);
    for (const p of [...c.G.inicio!.ordem]) {
      expect(c.j(p, 'porVila', R.vilasPossiveis(c.G, p, true)[0])).toBe(true);
      expect(c.j(p, 'porEstrada', geoDe(c.G).verts[c.G.inicio!.vila!].arestas[0])).toBe(true);
    }
    expect(Object.values(c.G.pv).filter((x: any) => x.k === 'cidade').length).toBe(3);
    expect(c.G.onca).toBe(-1);
    expect(c.G.cfg.meta).toBe(13);
  });

  it('cidade em mata/pasto/serra rende recurso + mercadoria', () => {
    expect(CK.rendimento('cidade', 'madeira')).toEqual({ madeira: 1, papel: 1 });
    expect(CK.rendimento('cidade', 'trigo')).toEqual({ trigo: 2 });
  });

  it('barbaros: menor defensor perde a cidade; muralha cai', () => {
    const c = mesa((G) => {
      G.barbaro = 6;
      G.fase = 'rolar';
      G.pv[0] = { p: '0', k: 'cidade', muralha: true };
      G.jog['0'].estoque.muralha = 2;
      G.pv[20] = { p: '1', k: 'cidade' };
      G.cav[30] = { p: '1', n: 1, ativo: true, desde: 0, subiu: 0 };
    });
    const G: Estado = structuredClone(c.G);
    CK.rolar({ G, eu: '0', atual: '0', ordem: ['0', '1', '2'], dado: () => 1, sorteio: () => 0, passarPara: () => {} });
    expect(G.pv[0]).toEqual({ p: '0', k: 'vila' });
    expect(G.pv[20].k).toBe('cidade');
    expect(G.jog['0'].estoque.muralha).toBe(3);
    expect(G.cav[30].ativo).toBe(false);
    expect([G.barbaro, G.atacou]).toEqual([0, true]);
    expect(G.onca).toBeGreaterThanOrEqual(0);
  });

  it('defesa vence: um so maior ganha ponto; empate compra carta a escolha', () => {
    const c = mesa((G) => {
      G.barbaro = 6;
      G.cav[30] = { p: '1', n: 1, ativo: true, desde: 0, subiu: 0 };
      G.cav[40] = { p: '2', n: 1, ativo: true, desde: 0, subiu: 0 };
    });
    const G: Estado = structuredClone(c.G);
    CK.rolar({ G, eu: '0', atual: '0', ordem: ['0', '1', '2'], dado: () => 1, sorteio: () => 0, passarPara: () => {} });
    expect(G.fase).toBe('escolha');
    expect(G.pend.map((x) => x.p)).toEqual(['1', '2']);
  });

  it('cavaleiro: recruta, nao age no turno em que ativou, bloqueia vila e estrada alheias', () => {
    const c = mesa();
    const G: Estado = c.G;
    G.pv[0] = { p: '0', k: 'vila' };
    const w = ramo(G, '0', 0);
    G.jog['0'].res = { la: 1, ferro: 1, trigo: 1 };
    expect(c.j('0', 'recrutar', w)).toBe(true);
    expect(c.j('0', 'ativar', w)).toBe(true);
    expect(CK.podeAgir(c.G, '0', w)).toBe(false);
    expect(R.podeVila(c.G, '1', w, true)).toBe(false);
    const outra = geoDe(c.G).verts[w].arestas.find((e) => !c.G.pa[e])!;
    expect(R.liga(c.G, '1', outra, 'estrada')).toBe(false);
  });

  it('melhoria custa o nivel em mercadorias; nivel 4 da metropole numa cidade', () => {
    const c = mesa((G) => {
      G.pv[0] = { p: '0', k: 'cidade' };
      G.jog['0'].nivel.comercio = 3;
      G.jog['0'].res = { pano: 4 };
    });
    expect(c.j('0', 'melhorar', 'comercio')).toBe(false);
    expect(c.j('0', 'melhorar', 'comercio', 0)).toBe(true);
    expect(c.G.metro.comercio).toEqual({ p: '0', v: 0 });
    expect(R.pontos(c.G, '0')).toBe(4);
    expect(CK.cidadesSaqueaveis(c.G, '0')).toEqual([]);
  });

  it('atravessador leva 2 de cada; mascate/frota dao 2:1; limite de 4 cartas trava a vez', () => {
    const c = mesa((G) => {
      G.jog['0'].prog = ['atravessador', 'frota', 'incentivo', 'incentivo', 'medicina', 'cartel'];
      G.jog['1'].res = { trigo: 3 };
      G.jog['2'].res = { trigo: 1 };
    });
    expect(c.j('0', 'jogarProgresso', 'atravessador', { r: 'trigo' })).toBe(true);
    expect(c.G.jog['0'].res.trigo).toBe(3);
    expect(c.j('0', 'passar')).toBe(false);
    expect(c.j('0', 'jogarProgresso', 'frota', { r: 'papel' })).toBe(true);
    expect(R.taxa(c.G, '0', 'papel')).toBe(2);
    expect(c.j('0', 'passar')).toBe(true);
  });

  it('jogada malformada nao quebra', () => {
    expect(malformados(CatanGame, 3, 'lixo', setup)).toEqual([]);
  });
});
