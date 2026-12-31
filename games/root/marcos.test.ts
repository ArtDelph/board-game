import { describe, expect, it } from 'vitest';
import { jogada, montar, visao } from './game';
import { alcancaveis, removerPeca } from './estado';
import { MARCOS, ondeMarco, porMarco, type Marco } from './marcos';
import { MAPAS, type MapaId } from './tabuleiro';
import { dar, mesa, rndDe, semente } from './apoio';

describe('marcos', () => {
  it('são postos pelo último e pelo penúltimo da ordem antes do preparo', () => {
    const G = montar(['0', '1', '2'], rndDe(semente(5)), { marcos: 'dois' });
    const [a, b] = G.pendente;
    expect([a.tipo, b.tipo]).toEqual(['prepMarco', 'prepMarco']);
    const k = G.ordem.indexOf(G.primeiro);
    expect([a.quem, b.quem]).toEqual([G.ordem[(k + 2) % 3], G.ordem[(k + 1) % 3]]);
    const j = { G, rnd: rndDe(semente(6)) };
    for (const d of [a, b]) {
      if (d.tipo !== 'prepMarco') continue;
      expect(jogada(j, d.quem, { responder: { clareira: ondeMarco(G, d.marco)[0] } })).toBe(true);
    }
    expect(Object.keys(G.marcos)).toHaveLength(2);
  });

  it('Mercado Negro: troca uma carta por uma virada, uma vez por turno, sem revelar', () => {
    const m = mesa(['marquesa', 'aguias']);
    expect(porMarco(m.j, 'mercado', 9)).toBe(true);
    expect(visao(m.G, '0').mercado).toEqual([0, 0, 0]);
    m.G.clareiras[9].guerreiros.marquesa = 1;
    const virada = m.G.mercado[1];
    const carta = dar(m, 'marquesa', 'emboscada-raposa');
    expect(m.faz('marquesa', 'mercado', { carta, n: 1 })).toBe(true);
    expect(m.de('marquesa').mao).toContain(virada);
    expect(m.G.mercado[1]).toBe(carta);
    expect(m.faz('marquesa', 'mercado', { carta: virada, n: 0 })).toBe(false);
  });

  it('Copa Anciã: vaga a mais e 1 ponto extra por tirar a construção dela', () => {
    const m = mesa(['marquesa', 'aguias']);
    const antes = m.G.clareiras[3].vagas;
    expect(porMarco(m.j, 'copa', 3)).toBe(true);
    expect(m.G.clareiras[3].vagas).toBe(antes + 1);
    m.G.clareiras[3].predios = Array(antes + 1).fill('serraria');
    removerPeca(m.j, 3, 'serraria', { por: 'aguias' });
    expect(m.de('aguias').pontos).toBe(2);
    removerPeca(m.j, 3, 'serraria', { por: 'aguias' });
    expect(m.de('aguias').pontos).toBe(3);
  });

  it('Balsa no rio do outono leva à clareira de rio vizinha', () => {
    const m = mesa(['marquesa', 'aguias']);
    expect(porMarco(m.j, 'balsa', 1)).toBe(false);
    expect(porMarco(m.j, 'balsa', 4)).toBe(true);
    expect(alcancaveis(m.G, 'marquesa', 4)).toEqual(expect.arrayContaining([2, 7]));
  });

  it('Forja Lendária tira os itens do naipe do suprimento', () => {
    const m = mesa(['marquesa', 'aguias']);
    expect(porMarco(m.j, 'forja', 1)).toBe(true);
    expect(m.G.forja.sort()).toEqual(['besta', 'espada', 'espada', 'martelo']);
    expect(m.G.suprimento.espada).toBe(0);
  });

  it('em todo mapa, qualquer primeiro marco deixa lugar para o segundo', () => {
    const nomes = Object.keys(MARCOS) as Marco[];
    for (const mapa of Object.keys(MAPAS) as MapaId[]) {
      for (let s = 1; s <= 40; s++) {
        const G = montar(['0', '1', '2', '3'], rndDe(semente(s)), { mapa });
        const livres = nomes.filter((m) => G.marcos[m] === undefined);
        const padrao = { ...G.marcos };
        for (const a of livres) {
          for (const i of ondeMarco(G, a)) {
            G.marcos = { ...padrao, [a]: i };
            for (const b of livres) if (b !== a) expect(ondeMarco(G, b).length, `${mapa} ${a}@${i} -> ${b}`).toBeGreaterThan(0);
            G.marcos = { ...padrao };
          }
        }
      }
    }
  });
});

