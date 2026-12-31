// Conspiração dos Corvos (Lei 13).
import { describe, expect, it } from 'vitest';
import { dar, mesa, rndDe, semente } from './apoio';
import { RootGame, destinosDaIncursao, montar, visao } from './game';
import { governa } from './estado';
import { GUERREIROS, IDS } from './tabuleiro';

const corvil = (vez: 'corvos' | 'marquesa' = 'corvos') => {
  const m = mesa(['marquesa', 'aguias', 'corvos'], vez);
  for (const f of ['marquesa', 'aguias', 'corvos'] as const) m.de(f).mao = [];
  m.G.clareiras[7].guerreiros = { corvos: 5 };
  return m;
};
describe('Corvos', () => {

  it('tramar custa 1, depois 2 guerreiros, e a trama fica escondida dos outros', () => {
    const m = corvil();
    m.G.fase = 'dia';
    expect(m.faz('corvos', 'tramar', { clareira: 7, trama: 'bomba' })).toBe(true);
    expect(m.G.clareiras[7].guerreiros.corvos).toBe(4);
    m.G.clareiras[3].guerreiros = { corvos: 2 };
    expect(m.faz('corvos', 'tramar', { clareira: 3, trama: 'laco' })).toBe(true);
    expect(m.G.clareiras[3].guerreiros.corvos).toBe(0);
    expect(visao(m.G, m.pid('marquesa')).clareiras[7].trama).toEqual({ tipo: '?', aberta: false });
    expect(visao(m.G, m.pid('corvos')).clareiras[7].trama?.tipo).toBe('bomba');
    expect(governa(m.G, 3)).toBeNull(); // trama não governa
  });

  it('revelar pontua por trama aberta; a bomba limpa a clareira e some', () => {
    const m = corvil();
    m.G.clareiras[7].trama = { tipo: 'bomba', aberta: false };
    m.G.clareiras[7].guerreiros = { corvos: 1, marquesa: 3 };
    m.G.clareiras[7].predios = ['oficina'];
    m.G.clareiras[3].trama = { tipo: 'laco', aberta: true };
    expect(m.faz('corvos', 'virar', { clareira: 7 })).toBe(true);
    expect(m.G.clareiras[7]).toMatchObject({ trama: null, predios: [], guerreiros: { corvos: 1, marquesa: 0 } });
    expect(m.de('corvos').pontos).toBe(3); // 2 abertas + 1 oficina
  });

  it('laço aberto impede sair e colocar; extorsão rouba e compra a mais', () => {
    const m = corvil('marquesa');
    m.G.fase = 'dia';
    m.G.clareiras[7].trama = { tipo: 'laco', aberta: true };
    m.G.clareiras[7].guerreiros = { marquesa: 3 };
    expect(m.faz('marquesa', 'marchar', { de: 7, para: 8, n: 1 })).toBe(false);

    const e = corvil();
    e.G.clareiras[7].trama = { tipo: 'extorsao', aberta: false };
    e.G.clareiras[7].guerreiros = { corvos: 1, marquesa: 1 };
    const carta = dar(e, 'marquesa', 'cha-rato');
    expect(e.faz('corvos', 'virar', { clareira: 7 })).toBe(true);
    expect(e.de('corvos').mao).toEqual([carta]);
    e.G.fase = 'noite';
    expect(e.faz('corvos', 'avancar')).toBe(true);
    expect(e.de('corvos').mao).toHaveLength(3);
  });

  it('recrutar: um por clareira do naipe, uma vez', () => {
    const m = corvil();
    const carta = dar(m, 'corvos', 'trouxa-passaro');
    expect(m.faz('corvos', 'recrutar', { carta })).toBe(false); // falta o naipe
    expect(m.faz('corvos', 'recrutar', { carta, naipe: 'rato' })).toBe(true);
    expect([3, 5, 11].map((i) => m.G.clareiras[i].guerreiros.corvos ?? 0).every((n) => n >= 1)).toBe(true);
    expect(m.faz('corvos', 'recrutar', { carta: dar(m, 'corvos', 'cha-rato'), naipe: 'rato' })).toBe(false);
  });

  it('Exposição: acerto tira a trama e marca 1 PV; erro entrega a carta', () => {
    const m = corvil('marquesa');
    m.G.clareiras[7].trama = { tipo: 'incursao', aberta: false };
    m.G.clareiras[7].guerreiros = { marquesa: 1 };
    const carta = dar(m, 'marquesa', 'cha-rato');
    expect(m.faz('marquesa', 'expor', { clareira: 7, carta, trama: 'bomba' })).toBe(true);
    expect(m.de('corvos').mao).toContain(carta);
    const outra = dar(m, 'marquesa', 'viagem-rato');
    const antes = m.G.clareiras[8].guerreiros.corvos ?? 0;
    expect(m.faz('marquesa', 'expor', { clareira: 7, carta: outra, trama: 'incursao' })).toBe(true);
    expect(m.G.clareiras[7].trama).toBeNull();
    expect(m.de('marquesa').pontos).toBe(1);
    expect(m.G.clareiras[8].guerreiros.corvos ?? 0).toBe(antes); // sem Incursão na Exposição
  });

  it('Incursão removida em batalha espalha corvos; Agentes Infiltrados somam 1 acerto', () => {
    const m = corvil('marquesa');
    m.G.fase = 'dia';
    m.G.clareiras[7].trama = { tipo: 'incursao', aberta: false };
    m.G.clareiras[7].guerreiros = { marquesa: 2 };
    m.j.rnd.Die = () => 1;
    expect(m.faz('marquesa', 'batalhar', { clareira: 7, alvo: m.pid('corvos') })).toBe(true);
    expect(m.G.clareiras[7].guerreiros.marquesa).toBe(1); // infiltrados
    expect(m.G.clareiras[7].trama).toBeNull(); // acerto extra por não haver defensor
    expect(m.G.clareiras[8].guerreiros.corvos).toBeGreaterThanOrEqual(1);
  });

  it('Incursão com reserva curta: o jogador da vez escolhe onde', () => {
    const m = corvil('marquesa');
    m.G.fase = 'dia';
    m.G.clareiras[7].trama = { tipo: 'incursao', aberta: false };
    m.G.clareiras[7].guerreiros = { marquesa: 2 };
    for (const i of IDS) delete m.G.clareiras[i].guerreiros.corvos;
    m.G.clareiras[1].guerreiros.corvos = GUERREIROS.corvos - 1; // sobra 1 na reserva
    m.j.rnd.Die = () => 1;
    expect(m.faz('marquesa', 'batalhar', { clareira: 7, alvo: m.pid('corvos') })).toBe(true);
    const d = m.G.pendente[0];
    expect(d).toMatchObject({ tipo: 'incursao', quem: m.pid('marquesa') });
    const onde = destinosDaIncursao(m.G, 7);
    expect(onde.length).toBeGreaterThan(1);
    const alvo = onde[onde.length - 1];
    expect(m.resp('marquesa', { clareiras: [alvo] })).toBe(true);
    expect(m.G.clareiras[alvo].guerreiros.corvos).toBeGreaterThanOrEqual(1);
    expect(m.G.pendente).toHaveLength(0);
  });

  it('trapacear troca só tramas do mesmo lado; no Anoitecer a ação substitui a compra', () => {
    const m = corvil();
    m.G.clareiras[7].trama = { tipo: 'bomba', aberta: false };
    m.G.clareiras[3].trama = { tipo: 'laco', aberta: true };
    m.G.fase = 'dia';
    expect(m.faz('corvos', 'trapacear', { de: 7, para: 3 })).toBe(false);
    m.G.clareiras[3].trama.aberta = false;
    expect(m.faz('corvos', 'trapacear', { de: 7, para: 3 })).toBe(true);
    expect(m.G.clareiras[7].trama?.tipo).toBe('laco');
    m.G.fase = 'noite';
    expect(m.faz('corvos', 'mover', { de: 7, para: 8, n: 2 })).toBe(true);
    expect(m.faz('corvos', 'mover', { de: 7, para: 8, n: 1 })).toBe(false);
    expect(m.faz('corvos', 'avancar')).toBe(true);
    expect(m.de('corvos').mao).toEqual([]);
  });
});

describe('opção de sala', () => {
  it('a mesa escolhida vale, com assentos sorteados; tamanho errado é recusado', () => {
    const G = montar(['0', '1', '2'], rndDe(semente(8)), { mesa: 'marquesa,aguias,corvos' });
    expect(G.ordem.map((p) => G.jogadores[p].faccao).sort()).toEqual(['aguias', 'corvos', 'marquesa']);
    expect(RootGame.validateSetupData!({ mesa: 'marquesa,aguias,corvos' }, 4)).toBeTruthy();
    for (const n of [2, 3, 4]) expect(RootGame.validateSetupData!({ mesa: 'padrao' }, n)).toBeUndefined();
  });
});
