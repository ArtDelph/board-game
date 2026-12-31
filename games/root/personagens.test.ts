import { espadas } from './combate';
import { carregados } from './malandro';
import { MISSOES } from './cartas';
// Personagens de expansão do Malandro (cartas fornecidas e Lei do Root V.4-V.6, Pacote do Malandro).
import { describe, expect, it } from 'vitest';
import { dar, itens, mesa } from './apoio';
import { MALANDROS } from './cartas';
import { PERSONAGENS } from './tabuleiro';

const com = (personagem: string, vez: 'malandro' | 'marquesa' = 'malandro') => {
  const m = mesa(['marquesa', 'aguias', 'malandro'], vez, personagem);
  for (const f of ['marquesa', 'aguias'] as const) m.de(f).mao = [];
  if (vez === 'malandro') m.faz('malandro', 'avancar');
  else m.G.fase = 'dia';
  m.G.local = { clareira: 7 };
  return m;
};

describe('personagens extras', () => {
  it('a tabela de itens e o catálogo batem', () => {
    for (const x of MALANDROS) expect(PERSONAGENS[x.id]).toEqual([...x.itens]);
    expect(Object.keys(PERSONAGENS)).toHaveLength(MALANDROS.length);
  });

  it('Árbitro: o defensor decide, o Árbitro marca 1 PV e as espadas somam ao limite', () => {
    const m = com('arbitro', 'marquesa');
    m.G.clareiras[7].guerreiros = { marquesa: 3, aguias: 0 };
    m.G.clareiras[7].predios = ['poleiro'];
    expect(m.faz('marquesa', 'batalhar', { clareira: 7, alvo: m.pid('aguias') })).toBe(true);
    expect(m.G.pendente[0]).toMatchObject({ tipo: 'arbitro', quem: m.pid('aguias') });
    m.j.rnd.Die = () => 4; // dados 3 e 3
    expect(m.resp('aguias', { aceitar: true })).toBe(true);
    expect(m.de('malandro').pontos).toBe(1);
    // Sem guerreiros, o defensor ainda causa 2 acertos (as duas espadas).
    expect(m.G.clareiras[7].guerreiros.marquesa).toBe(1);
  });

  it('Patife: queima a clareira, pontua o que removeu e ninguém mais entra', () => {
    const m = com('patife');
    m.G.clareiras[7].guerreiros = { marquesa: 2 };
    m.G.clareiras[7].predios = ['oficina'];
    expect(m.faz('malandro', 'especial')).toBe(true);
    expect(m.G.queimada).toBe(7);
    expect(m.G.clareiras[7]).toMatchObject({ predios: [], guerreiros: { marquesa: 0 } });
    expect(m.de('malandro').pontos).toBe(1);
    expect(m.G.relacoes.marquesa).toBe('hostil');
    expect(m.G.mochila.some((i) => i.tipo === 'tocha')).toBe(false);
    expect(m.faz('malandro', 'mover', { para: 8 })).toBe(true);
    expect(m.faz('malandro', 'mover', { para: 7 })).toBe(false);
    m.G.vez = m.pid('marquesa');
    m.G.turno.acoes = 3;
    m.G.clareiras[6].guerreiros = { marquesa: 3 };
    expect(m.faz('marquesa', 'marchar', { de: 6, para: 7, n: 1 })).toBe(false);
  });

  it('Vagante: força a batalha e leva os PV das construções', () => {
    const m = com('vagante');
    m.G.clareiras[7].guerreiros = { marquesa: 5 };
    m.G.clareiras[7].predios = ['poleiro'];
    m.j.rnd.Die = () => 4;
    expect(m.faz('malandro', 'especial', { atacante: m.pid('marquesa'), alvo: m.pid('aguias') })).toBe(true);
    expect(m.G.clareiras[7].predios).toEqual([]);
    expect(m.de('malandro').pontos).toBe(1);
    expect(m.de('marquesa').pontos).toBe(0);
    expect(m.G.mochila.find((i) => i.tipo === 'tocha')?.virado).toBe(true);
  });

  it('Aventureiro: um item vale por outro na missão e fica danificado, uma vez', () => {
    const m = com('aventureiro');
    m.G.missoes = [12, 13]; // bota+bota e bota+bolsa, ambas de rato
    m.G.mochila = itens('bota', 'tocha', 'martelo', 'bota');
    expect(m.faz('malandro', 'missao', { missao: 13, premio: 'pontos', coringa: 2 })).toBe(true);
    expect(m.G.mochila[2]).toMatchObject({ virado: true, danificado: true });
    expect(m.faz('malandro', 'missao', { missao: 12, premio: 'pontos', coringa: 1 })).toBe(false);
  });

  it('Gavião: plana para qualquer clareira sem gastar bota', () => {
    const m = com('gaviao');
    expect(m.faz('malandro', 'especial', { local: { clareira: 1 } })).toBe(true);
    expect(m.G.local).toEqual({ clareira: 1 });
  });

  it('Ronin: gasta a espada depois dos dados para um acerto a mais', () => {
    const m = com('ronin');
    m.G.clareiras[7].guerreiros = { marquesa: 5 };
    m.G.mochila = itens('espada', 'espada');
    m.j.rnd.Die = () => 1; // dados 0 e 0
    expect(m.faz('malandro', 'batalhar', { alvo: m.pid('marquesa') })).toBe(true);
    expect(m.resp('malandro', { usar: ['golpe-rapido'] })).toBe(true);
    expect(m.G.clareiras[7].guerreiros.marquesa).toBe(4);
    expect(m.G.mochila.every((i) => i.virado)).toBe(true);
  });
});

describe('Malandros do Homeland', () => {
  const noDia = (personagem: string) => {
    const m = mesa(['marquesa', 'aguias', 'malandro'], 'malandro', personagem);
    m.G.fase = 'dia';
    m.G.local = { clareira: 2 };
    m.G.relacoes = { marquesa: 0, aguias: 0 };
    return m;
  };

  it('Trapaceiro cumpre missão com dois itens quaisquer e ela volta ao baralho', () => {
    const m = noDia('trapaceiro');
    const missao = m.G.missoes[0];
    const naipe = MISSOES.find((x) => x.imagem === missao)!.naipe;
    m.G.local = { clareira: Number(Object.keys(m.G.clareiras).find((i) => m.G.clareiras[+i].naipe === naipe)) };
    m.G.mochila = itens('bota', 'bota');
    expect(m.faz('malandro', 'missao', { missao, premio: 'pontos', itens: [0, 1] })).toBe(true);
    expect(m.de('malandro').pontos).toBe(1);
    expect(m.G.missoesFeitas).toHaveLength(0);
    expect([...m.G.baralhoMissoes, ...m.G.missoes]).toContain(missao);
  });

  it('Gladiador duela sem criar hostilidade', () => {
    const m = noDia('gladiador');
    m.G.clareiras[2].guerreiros.marquesa = 1;
    const mao = m.de('malandro').mao.length;
    expect(m.faz('malandro', 'especial', { item: 0, alvo: m.pid('marquesa') })).toBe(true);
    expect(m.G.mochila[0]).toMatchObject({ virado: true, danificado: true });
    expect(m.G.clareiras[2].guerreiros.marquesa).toBe(0);
    expect(m.G.relacoes.marquesa).toBe(0);
    expect(m.de('malandro').mao).toHaveLength(mao + 1);
  });

  it('Carcereiro troca uma carta por um item e perde 1 ponto depois da ação', () => {
    const m = noDia('carcereiro');
    m.G.mochila = [];
    m.de('malandro').pontos = 5;
    m.G.clareiras[2].guerreiros = {};
    expect(m.faz('malandro', 'mover', { para: 1 })).toBe(false);
    const carta = dar(m, 'malandro', 'emboscada-passaro');
    expect(m.faz('malandro', 'especial', { carta, tomar: 'bota' })).toBe(true);
    expect(m.de('malandro').pontos).toBe(5);
    expect(m.faz('malandro', 'mover', { para: 1 })).toBe(true);
    expect(m.de('malandro').pontos).toBe(4);
    expect(m.G.mochila).toHaveLength(0);
  });

  it('o item coagido não conta como espada na batalha nem recebe dano', () => {
    const m = noDia('carcereiro');
    m.G.mochila = itens('tocha');
    m.de('malandro').pontos = 5;
    const carta = dar(m, 'malandro', 'emboscada-passaro');
    expect(m.faz('malandro', 'especial', { carta, tomar: 'espada' })).toBe(true);
    expect(espadas(m.G)).toBe(0);
    expect(carregados(m.G)).toBe(1);
  });
});

