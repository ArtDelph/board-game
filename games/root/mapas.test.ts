import { describe, expect, it } from 'vitest';
import { jogada, montar } from './game';
import { alcancaveis, fechados, florestasVizinhas, podeMover, vizinhas } from './estado';
import { dar, mesa, rndDe, semente } from './apoio';
import { IDS, MAPAS, type MapaId } from './tabuleiro';

const NOVOS: MapaId[] = ['inverno', 'lago', 'montanha'];
/** Partida já no Dia da Marquesa, num mapa, sem peças. */
function no(mapa: MapaId) {
  const m = mesa(['marquesa', 'aguias']);
  const G = montar(['0', '1'], rndDe(semente(1)), { faccoes: ['marquesa', 'aguias'], mapa });
  Object.assign(m.G, { mapa, clareiras: G.clareiras, marcos: G.marcos, abertos: [], fase: 'dia' });
  for (const i of IDS) Object.assign(m.G.clareiras[i], { guerreiros: {}, predios: [], fortaleza: false, ruina: false });
  return m;
}

describe('mapas', () => {
  it.each(Object.entries(MAPAS))('%s: 12 clareiras, 4 ruínas, florestas batendo com o desenho', (id, m) => {
    expect(m.vagas).toHaveLength(12);
    expect(m.vagas.reduce((a, b) => a + b)).toBe(id === 'montanha' ? 23 : 22);
    expect(m.ruinas).toHaveLength(4);
    expect(m.cantos).toHaveLength(4);
    for (const c of m.cantos) expect(m.oposto[m.oposto[c]]).toBe(c);
    expect(m.matas).toHaveLength(m.florestas.length);
    // Cada caminho separa no máximo duas florestas e nenhuma clareira fica solta.
    for (const [a, b] of [...m.caminhos, ...m.fechados]) {
      const n = m.florestas.filter((f) => f.some((x, k) => { const y = f[(k + 1) % f.length]; return (x === a && y === b) || (x === b && y === a); })).length;
      expect(n, `${a}-${b}`).toBeGreaterThanOrEqual(1);
      expect(n).toBeLessThanOrEqual(2);
    }
    for (const i of IDS) expect(m.florestas.some((f) => f.includes(i)), `${i}`).toBe(true);
  });

  it.each(NOVOS)('%s: naipes sorteados, 4 de cada, e ruínas no lugar', (mapa) => {
    const G = montar(['0', '1'], rndDe(semente(7)), { mapa });
    for (const n of ['raposa', 'coelho', 'rato']) expect(IDS.filter((i) => G.clareiras[i].naipe === n)).toHaveLength(4);
    expect(IDS.filter((i) => G.clareiras[i].ruina)).toEqual(MAPAS[mapa].ruinas);
  });

  it('inverno: o rio separa florestas sem ligar clareiras', () => {
    const { G } = no('inverno');
    expect(vizinhas(G, 5)).not.toContain(6);
    expect(MAPAS.inverno.florestas.filter((f) => f.includes(5) && f.includes(6)).length).toBe(2);
  });

  it('lago: a balsa leva a outra clareira costeira uma vez por turno e dá uma carta', () => {
    const m = no('lago');
    m.G.clareiras[12].guerreiros.marquesa = 3;
    expect(alcancaveis(m.G, 'marquesa', 12)).toEqual(expect.arrayContaining([5, 7, 9]));
    const mao = m.G.jogadores['0'].mao.length;
    expect(jogada(m.j, '0', { acao: 'marchar', args: { de: 12, para: 5, n: 2 } })).toBe(true);
    expect(m.G.marcos.balsa).toBe(5);
    expect(m.G.jogadores['0'].mao).toHaveLength(mao + 1);
    expect(podeMover(m.G, 'marquesa', 5, 7, 1)).toBe(false);
  });

  it('lago: florestas da margem se ligam pela clareira costeira', () => {
    const { G } = no('lago');
    const margem = G && MAPAS.lago.florestas.flatMap((f, k) => (f.filter((c) => MAPAS.lago.costeiras.includes(c)).length === 2 ? [k] : []));
    expect(margem).toHaveLength(4);
    for (const k of margem) expect(florestasVizinhas(G, k).filter((x) => margem.includes(x))).toHaveLength(2);
  });

  it('montanha: liberar caminho custa uma carta, vale 1 ponto, uma vez por turno', () => {
    const m = no('montanha');
    const [a, b] = fechados(m.G)[0];
    m.G.clareiras[a].guerreiros.marquesa = 1;
    expect(vizinhas(m.G, a)).not.toContain(b);
    const carta = dar(m, 'marquesa', 'emboscada-raposa');
    expect(jogada(m.j, '0', { acao: 'desobstruir', args: { de: a, para: b, carta } })).toBe(true);
    expect(vizinhas(m.G, a)).toContain(b);
    expect(m.G.jogadores['0'].pontos).toBe(1);
    const [c, d] = fechados(m.G).find((p) => p.includes(a)) ?? fechados(m.G)[0];
    expect(jogada(m.j, '0', { acao: 'desobstruir', args: { de: c, para: d, carta: dar(m, 'marquesa', 'emboscada-coelho') } })).toBe(false);
  });

  it('montanha: governar a passagem ao fim do Anoitecer vale 1 ponto', () => {
    const m = no('montanha');
    m.G.clareiras[MAPAS.montanha.passagem!].guerreiros.marquesa = 1;
    m.G.fase = 'noite';
    expect(jogada(m.j, '0', { acao: 'avancar' })).toBe(true);
    expect(m.G.jogadores['0'].pontos).toBe(1);
  });
});
