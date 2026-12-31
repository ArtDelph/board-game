import { describe, expect, it } from 'vitest';
import { cena } from '../_teste/util';
import { CatanGame } from './game';
import { RECURSOS, geoDe, qtd, type Estado } from './estado';
import { geo, linhas } from './geo';
import { mapaBase, vermelho } from './mapas';
import * as R from './regras';

const acao = (ajuste?: (G: Estado) => void) =>
  cena(CatanGame, 3, (G: Estado) => {
    G.fase = 'acao';
    G.inicio = null;
    G.p1 = '0';
    G.turno = 5;
    ajuste?.(G);
  });

/** Cadeia de `n` arestas contornando hexes, sem repetir. */
function cadeia(G: Estado, n: number) {
  const g = geoDe(G);
  const out: number[] = [];
  const vistos = new Set<number>();
  let v = 0;
  vistos.add(v);
  const andar = (): boolean => {
    if (out.length === n) return true;
    for (const e of g.verts[v].arestas) {
      const { a, b } = g.arestas[e];
      const w = a === v ? b : a;
      if (vistos.has(w)) continue;
      const antes = v;
      vistos.add(w);
      out.push(e);
      v = w;
      if (andar()) return true;
      v = antes;
      out.pop();
      vistos.delete(w);
    }
    return false;
  };
  andar();
  return out;
}

describe('mesa de 5-6', () => {
  it('30 hexes, 11 portos, 34 cartas; o 3o a esquerda age sem trocar com jogadores', () => {
    const c = cena(CatanGame, 6, (G: Estado) => {
      G.fase = 'acao';
      G.inicio = null;
      G.p1 = '0';
      G.turno = 1;
      G.jog['3'].res = { la: 1 };
    });
    expect([c.G.tiles.length, c.G.portos.length, c.G.baralho.length]).toEqual([30, 11, 34]);
    // o dono da vez do motor pode nao ser o '0'
    const p1 = c.ctx.currentPlayer;
    expect(c.j(p1, 'passar')).toBe(true);
    expect(c.ctx.currentPlayer).toBe(R.prox(c.ctx.playOrder, '0', 3));
    expect(c.G.par).toBe(true);
    expect(c.j('3', 'ofertar', { la: 1 }, { trigo: 1 })).toBe(false);
    expect(c.j('3', 'rolar')).toBe(false);
    expect(c.j('3', 'passar')).toBe(true);
    expect(c.ctx.currentPlayer).toBe('1');
    expect(c.G.fase).toBe('rolar');
  });
});

describe('tabuleiro', () => {
  it('grafo padrao: 19 hexes, 54 intersecoes, 72 arestas; 5-6: 30, 80, 109', () => {
    const g = geo(linhas([3, 4, 5, 4, 3]));
    expect([g.hexes.length, g.verts.length, g.arestas.length]).toEqual([19, 54, 72]);
    const h = geo(linhas([3, 4, 5, 6, 5, 4, 3]));
    expect([h.hexes.length, h.verts.length, h.arestas.length]).toEqual([30, 80, 109]);
  });
  it('mapas: 9 portos sem dividir intersecao e sem 6/8 vizinhos', () => {
    let s = 1;
    const mist = <T,>(a: T[]) => {
      const b = [...a];
      for (let i = b.length - 1; i > 0; i--) {
        s = (s * 48271) % 2147483647;
        const j = s % (i + 1);
        [b[i], b[j]] = [b[j], b[i]];
      }
      return b;
    };
    for (const tipo of ['primeira', ...Array(30).fill('sorteado')] as ('primeira' | 'sorteado')[]) {
      const m = mapaBase(tipo, mist);
      const g = geo(m.tiles);
      expect(m.portos.length).toBe(9);
      const vs = m.portos.flatMap((p) => [g.arestas[p.e].a, g.arestas[p.e].b]);
      expect(new Set(vs).size).toBe(18);
      g.hexes.forEach((h, i) => h.viz.forEach((j) => expect(vermelho(m.tiles[i].n) && vermelho(m.tiles[j].n)).toBe(false)));
      expect(m.tiles.filter((t) => t.n).length).toBe(18);
    }
  });
});

describe('regras', () => {
  it('preparacao: serpente e recursos da 2a vila', () => {
    const c = cena(CatanGame, 3);
    const ordem = [...c.G.inicio!.ordem];
    expect(ordem.slice(3)).toEqual(ordem.slice(0, 3).reverse());
    for (const p of ordem) {
      expect(c.j(p, 'porVila', R.vilasPossiveis(c.G, p, true)[0])).toBe(true);
      const v = c.G.inicio!.vila!;
      expect(c.j(p, 'porEstrada', geoDe(c.G).verts[v].arestas[0])).toBe(true);
    }
    expect(c.G.fase).toBe('rolar');
    expect(c.ctx.currentPlayer).toBe(ordem[0]);
  });

  it('escassez: ninguem recebe se dois precisam; um so recebe o que sobrar', () => {
    const c = acao();
    const G: Estado = structuredClone(c.G);
    const h = G.tiles.findIndex((t) => t.t === 'mata' && t.n);
    G.tiles.forEach((t, i) => i !== h && (t.n = 0));
    G.tiles[h].n = 4;
    const g = geoDe(G);
    G.pv[g.hexes[h].v[0]] = { p: '0', k: 'cidade' };
    G.banco.madeira = 1;
    const um = structuredClone(G);
    R.producao(um, 4);
    expect(um.jog['0'].res.madeira).toBe(1);
    G.pv[g.hexes[h].v[3]] = { p: '1', k: 'vila' };
    R.producao(G, 4);
    expect(G.jog['0'].res.madeira ?? 0).toBe(0);
    expect(G.banco.madeira).toBe(1);
  });

  it('7: descarta metade arredondada para baixo e depois move a onca', () => {
    const c = cena(CatanGame, 3, (G: Estado) => {
      G.fase = 'descarte';
      G.inicio = null;
      G.descartar = { '1': 4 };
      G.jog['1'].res = { la: 9 };
    });
    expect(c.j('1', 'descartar', { la: 3 })).toBe(false);
    expect(c.j('1', 'descartar', { la: 4 })).toBe(true);
    expect(c.G.fase).toBe('onca');
    expect(c.j(c.ctx.currentPlayer, 'moverOnca', c.G.onca)).toBe(false);
  });

  it('maior caminho: 5+, vila alheia corta, empate', () => {
    const c = acao();
    const G: Estado = structuredClone(c.G);
    const es = cadeia(G, 7);
    es.forEach((e) => (G.pa[e] = { p: '0', k: 'estrada' }));
    R.atualizarCaminho(G);
    expect(R.caminhoDe(G, '0')).toBe(7);
    expect(G.caminho).toBe('0');
    // corta no meio
    const g = geoDe(G);
    const [a, b] = [g.arestas[es[2]], g.arestas[es[3]]];
    const meio = [a.a, a.b].find((v) => v === b.a || v === b.b)!;
    G.pv[meio] = { p: '1', k: 'vila' };
    R.atualizarCaminho(G);
    expect(R.caminhoDe(G, '0')).toBe(4);
    expect(G.caminho).toBeNull();
  });

  it('carta: nao no turno da compra, uma por turno', () => {
    const c = acao((G) => {
      G.jog['0'].dev = [{ c: 'fartura', turno: 5 }, { c: 'fartura', turno: 1 }, { c: 'atravessador', turno: 1 }];
      G.jog['1'].res = { trigo: 3 };
    });
    expect(c.j('0', 'jogarCarta', 'fartura', { rs: { la: 2 } })).toBe(true);
    expect(c.G.jog['0'].res.la).toBe(2);
    expect(c.j('0', 'jogarCarta', 'atravessador', { r: 'trigo' })).toBe(false);
  });

  it('troca: sem doacao, sem mesmo recurso, contraproposta', () => {
    const c = acao((G) => {
      G.jog['0'].res = { la: 2 };
      G.jog['1'].res = { trigo: 2, ferro: 1 };
    });
    expect(c.j('0', 'ofertar', { la: 1 }, {})).toBe(false);
    expect(c.j('0', 'ofertar', { la: 1 }, { la: 1 })).toBe(false);
    expect(c.j('0', 'ofertar', { la: 1 }, { trigo: 1 })).toBe(true);
    expect(c.j('1', 'responder', { dar: { ferro: 1 }, quer: { la: 2 } })).toBe(true);
    expect(c.j('0', 'fecharTroca', '1')).toBe(true);
    expect(c.G.jog['0'].res.ferro).toBe(1);
    expect(c.G.jog['1'].res.la).toBe(2);
  });

  it('porto 2:1 e 4:1 sem porto', () => {
    const c = acao((G) => {
      G.jog['0'].res = { la: 4 };
    });
    expect(R.taxa(c.G, '0', 'la')).toBe(4);
    const porto = c.G.portos.find((p: any) => p.t === 'la')!;
    const G: Estado = structuredClone(c.G);
    G.pv[geoDe(G).arestas[porto.e].a] = { p: '0', k: 'vila' };
    expect(R.taxa(G, '0', 'la')).toBe(2);
    expect(c.j('0', 'trocarBanco', 'la', 'ferro')).toBe(true);
    expect(qtd(c.G.jog['0'].res)).toBe(1);
  });

  it('vitoria com 10 na propria vez, contando marcos', () => {
    const c = acao((G) => {
      G.jog['0'].dev = Array(9).fill({ c: 'marco', turno: 1 });
      G.jog['0'].res = { barro: 1, madeira: 1 };
      const e = 0;
      G.pv[geoDe(G).arestas[e].a] = { p: '0', k: 'vila' };
    });
    expect(c.j('0', 'construir', 'estrada', 0)).toBe(true);
    expect(c.G.vencedor).toBe('0');
    expect(RECURSOS.length).toBe(5);
  });
});
