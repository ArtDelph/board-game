// Melhorias, fabricação, favores, Tumulto com Déspota e itens do Malandro.
import { describe, expect, it } from 'vitest';
import { dar, emJogo, itens, mesa } from './apoio';
import { contar, governa } from './estado';
import { IDS } from './tabuleiro';
import { visao } from './game';

describe('melhorias', () => {
  it('Banco da Toca: só no início do Amanhecer, os dois compram, uma vez', () => {
    const m = mesa(['marquesa', 'aguias']);
    const carta = emJogo(m, 'marquesa', 'banco-toca');
    const antes = [m.de('marquesa').mao.length, m.de('aguias').mao.length];
    expect(m.faz('marquesa', 'melhoria', { carta, alvo: m.pid('marquesa') })).toBe(false);
    expect(m.faz('marquesa', 'melhoria', { carta, alvo: m.pid('aguias') })).toBe(true);
    expect([m.de('marquesa').mao.length, m.de('aguias').mao.length]).toEqual([antes[0] + 1, antes[1] + 1]);
    expect(m.faz('marquesa', 'melhoria', { carta, alvo: m.pid('aguias') })).toBe(false);
  });

  it('Mãos ao Alto: rouba uma carta e o roubado marca 1 PV', () => {
    const m = mesa(['marquesa', 'aguias']);
    const carta = emJogo(m, 'marquesa', 'maos-ao-alto');
    const antes = m.de('aguias').mao.length;
    expect(m.faz('marquesa', 'melhoria', { carta, alvo: m.pid('aguias') })).toBe(true);
    expect(m.de('aguias').mao).toHaveLength(antes - 1);
    expect(m.de('aguias').pontos).toBe(1);
  });

  it('Reivindicação Real: 1 PV por clareira governada e descarta', () => {
    const m = mesa(['marquesa', 'aguias']);
    const carta = emJogo(m, 'marquesa', 'reivindicacao-real');
    const n = IDS.filter((i) => governa(m.G, i) === 'marquesa').length;
    expect(m.faz('marquesa', 'melhoria', { carta })).toBe(true);
    expect(m.de('marquesa').pontos).toBe(n);
    expect(m.de('marquesa').area).toEqual([]);
    expect(m.G.descarte).toContain(carta);
  });

  it('Coletor de Impostos: no Dia, um guerreiro por uma carta; vale o Hospital', () => {
    const m = mesa(['marquesa', 'aguias']);
    const carta = emJogo(m, 'marquesa', 'coletor-impostos');
    dar(m, 'marquesa', 'sacola'); // raposa: a clareira 6 é de raposa
    expect(m.faz('marquesa', 'melhoria', { carta, clareira: 6 })).toBe(false); // ainda é Amanhecer
    m.faz('marquesa', 'avancar');
    const mao = m.de('marquesa').mao.length;
    expect(m.faz('marquesa', 'melhoria', { carta, clareira: 6 })).toBe(true);
    expect(m.de('marquesa').mao).toHaveLength(mao + 1);
    expect(m.G.clareiras[6].guerreiros.marquesa).toBe(0);
    expect(m.G.pendente[0]?.tipo).toBe('hospital');
  });

  it('Decodificadores: a espiada só aparece para quem usou', () => {
    const m = mesa(['marquesa', 'aguias']);
    const carta = emJogo(m, 'marquesa', 'decodificadores');
    m.faz('marquesa', 'avancar');
    expect(m.faz('marquesa', 'melhoria', { carta, alvo: m.pid('aguias') })).toBe(true);
    expect(m.de('marquesa').espiada?.cartas).toEqual(m.de('aguias').mao);
    expect(visao(m.G, m.pid('aguias')).jogadores[m.pid('marquesa')].espiada).toBeNull();
  });

  it('Comando: batalha no início do Dia sem gastar ação', () => {
    const m = mesa(['marquesa', 'aguias']);
    emJogo(m, 'marquesa', 'comando');
    m.faz('marquesa', 'avancar');
    m.de('aguias').mao = [];
    m.G.clareiras[7].guerreiros = { marquesa: 2, aguias: 2 };
    expect(m.faz('marquesa', 'comando', { clareira: 7, alvo: m.pid('aguias') })).toBe(true);
    expect(m.G.turno.acoes).toBe(3);
    expect(m.faz('marquesa', 'comando', { clareira: 7, alvo: m.pid('aguias') })).toBe(false);
  });

  it('Sapateiro: um movimento no Anoitecer', () => {
    const m = mesa(['marquesa', 'aguias']);
    emJogo(m, 'marquesa', 'sapateiro');
    expect(m.faz('marquesa', 'sapateiro', { de: 2, para: 3, n: 1 })).toBe(false);
    m.faz('marquesa', 'avancar');
    m.faz('marquesa', 'avancar');
    expect(m.faz('marquesa', 'sapateiro', { de: 2, para: 3, n: 1 })).toBe(true);
    expect(m.faz('marquesa', 'sapateiro', { de: 3, para: 2, n: 1 })).toBe(false);
  });

  it('Armeiros ignora os dados e Armadilheiros soma 1; ambos descartam', () => {
    const m = mesa(['marquesa', 'aguias']);
    m.faz('marquesa', 'avancar');
    const a = emJogo(m, 'marquesa', 'armeiros');
    const b = emJogo(m, 'aguias', 'armadilheiros');
    m.de('aguias').mao = [];
    m.G.clareiras[7].guerreiros = { marquesa: 5, aguias: 5 };
    expect(m.faz('marquesa', 'batalhar', { clareira: 7, alvo: m.pid('aguias') })).toBe(true);
    expect(m.resp('marquesa', { usar: ['armeiros'] })).toBe(true);
    expect(m.resp('aguias', { usar: ['armadilheiros'] })).toBe(true);
    // Armadilheiros é o único acerto que sobra no atacante.
    expect(m.G.clareiras[7].guerreiros.marquesa).toBe(4);
    expect(m.G.descarte).toEqual(expect.arrayContaining([a, b]));
  });

  it('Táticas Brutais: +1 acerto, o defensor marca 1 PV e a carta fica', () => {
    const m = mesa(['marquesa', 'aguias']);
    m.faz('marquesa', 'avancar');
    const carta = emJogo(m, 'marquesa', 'taticas-brutais');
    m.de('aguias').mao = [];
    m.G.clareiras[7].guerreiros = { marquesa: 5, aguias: 5 };
    m.faz('marquesa', 'batalhar', { clareira: 7, alvo: m.pid('aguias') });
    expect(m.resp('marquesa', { usar: ['taticas-brutais'] })).toBe(true);
    expect(m.de('aguias').pontos).toBe(1);
    expect(m.de('marquesa').area).toContain(carta);
  });

  it('Batedores: não há pergunta de emboscada', () => {
    const m = mesa(['marquesa', 'aguias']);
    m.faz('marquesa', 'avancar');
    emJogo(m, 'marquesa', 'batedores');
    dar(m, 'aguias', 'emboscada-rato');
    m.G.clareiras[7].guerreiros = { marquesa: 2, aguias: 2 };
    m.faz('marquesa', 'batalhar', { clareira: 7, alvo: m.pid('aguias') });
    expect(m.G.pendente.map((d) => d.tipo)).not.toContain('emboscada');
  });
});

describe('fabricação e favores', () => {
  it('item: paga pelo naipe da oficina, pontua, sai do suprimento e não reusa a peça', () => {
    const m = mesa(['marquesa', 'aguias']); // oficina na 5 (rato)
    m.faz('marquesa', 'avancar');
    const cha = dar(m, 'marquesa', 'cha-rato'); // custo: 1 rato
    const trouxa = dar(m, 'marquesa', 'trouxa-passaro'); // custo: 1 rato
    expect(m.faz('marquesa', 'fabricar', { carta: cha })).toBe(true);
    expect(m.de('marquesa').pontos).toBe(2);
    expect(m.de('marquesa').itens).toEqual(['bule']);
    expect(m.G.suprimento.bule).toBe(1);
    expect(m.faz('marquesa', 'fabricar', { carta: trouxa })).toBe(false);
  });

  it('naipe errado, suprimento vazio e fabricar depois de agir são recusados', () => {
    const m = mesa(['marquesa', 'aguias']);
    m.faz('marquesa', 'avancar');
    expect(m.faz('marquesa', 'fabricar', { carta: dar(m, 'marquesa', 'sacola', 0) })).toBe(true);
    m.G.turno.usadas = [];
    expect(m.faz('marquesa', 'fabricar', { carta: dar(m, 'marquesa', 'andarilho-floresta') })).toBe(false); // pede coelho
    m.G.suprimento.bule = 0;
    expect(m.faz('marquesa', 'fabricar', { carta: dar(m, 'marquesa', 'cha-rato') })).toBe(false);
    m.G.suprimento.bule = 2;
    m.faz('marquesa', 'recrutar');
    expect(m.faz('marquesa', 'fabricar', { carta: dar(m, 'marquesa', 'cha-raposa') })).toBe(false);
  });

  it('melhoria vai para a área e não se repete', () => {
    const m = mesa(['marquesa', 'aguias']);
    m.faz('marquesa', 'avancar');
    expect(m.faz('marquesa', 'fabricar', { carta: dar(m, 'marquesa', 'decodificadores', 0) })).toBe(true);
    m.G.turno.usadas = [];
    expect(m.faz('marquesa', 'fabricar', { carta: dar(m, 'marquesa', 'decodificadores', 1) })).toBe(false);
  });

  it('Desdém pelo Comércio: Águias marcam 1 PV, salvo com o Construtor', () => {
    const m = mesa(['marquesa', 'aguias'], 'aguias');
    m.G.fase = 'dia';
    m.G.clareiras[5].predios = ['poleiro'];
    m.faz('aguias', 'fabricar', { carta: dar(m, 'aguias', 'cha-rato') });
    expect(m.de('aguias').pontos).toBe(1);
    m.G.turno.usadas = [];
    m.G.lider = 'construtor';
    m.faz('aguias', 'fabricar', { carta: dar(m, 'aguias', 'cha-raposa') });
    expect(m.de('aguias').pontos).toBe(3);
  });

  it('Aliança fabrica com fichas de simpatia', () => {
    const m = mesa(['marquesa', 'alianca', 'aguias'], 'alianca');
    m.G.fase = 'dia';
    m.G.clareiras[7].simpatia = true;
    expect(m.faz('alianca', 'fabricar', { carta: dar(m, 'alianca', 'cha-rato') })).toBe(true);
    expect(m.de('alianca').itens).toEqual(['bule']);
  });

  it('favor: limpa as clareiras do naipe e pontua por construção/ficha', () => {
    const m = mesa(['marquesa', 'aguias']);
    m.faz('marquesa', 'avancar');
    for (const i of [3, 5, 11]) m.G.clareiras[i].predios = ['oficina'];
    m.G.clareiras[7].predios = ['poleiro'];
    m.G.clareiras[7].guerreiros = { marquesa: 1, aguias: 3 };
    const carta = dar(m, 'marquesa', 'favor-ratos');
    expect(m.faz('marquesa', 'fabricar', { carta })).toBe(true);
    expect(m.G.clareiras[7]).toMatchObject({ predios: [], guerreiros: { marquesa: 1, aguias: 0 } });
    expect(m.de('marquesa').pontos).toBe(1);
    expect(m.G.descarte).toContain(carta);
    expect(contar(m.G, 'oficina')).toBe(3); // as próprias ficam
  });

  it('o Malandro paga com martelos, só no naipe da clareira', () => {
    const m = mesa(['marquesa', 'aguias', 'malandro'], 'malandro');
    m.faz('malandro', 'avancar');
    m.G.local = { clareira: 7 }; // rato
    m.G.mochila = itens('martelo');
    expect(m.faz('malandro', 'fabricar', { carta: dar(m, 'malandro', 'andarilho-floresta') })).toBe(false); // coelho
    expect(m.faz('malandro', 'fabricar', { carta: dar(m, 'malandro', 'cha-rato') })).toBe(true);
    expect(m.G.mochila.map((i) => [i.tipo, i.virado])).toEqual([['martelo', true], ['bule', false]]);
    expect(m.de('malandro').pontos).toBe(2);
  });
});

describe('Déspota', () => {
  it('Tumulto: perde 1 PV por pássaro (vizires e cartas), limpa o Decreto e troca de líder', () => {
    const m = mesa(['marquesa', 'aguias'], 'aguias');
    m.de('aguias').mao = [];
    const passaro = dar(m, 'aguias', 'trouxa-passaro');
    m.de('aguias').pontos = 10;
    expect(m.faz('aguias', 'decretar', { carta: passaro, coluna: 'recrutar' })).toBe(true);
    m.G.clareiras[12].predios = []; // sem poleiro, recrutar é impossível
    m.G.clareiras[5].predios = ['oficina'];
    m.G.clareiras[3].predios = ['poleiro'];
    m.G.clareiras[3].guerreiros = {};
    while (m.G.disponiveis.length) m.G.disponiveis.pop();
    // Reserva zerada: recrutar não pode ser cumprido nem com carta curinga.
    m.G.clareiras[10].guerreiros = { aguias: 14 };
    expect(m.faz('aguias', 'avancar')).toBe(true);
    expect(m.faz('aguias', 'avancar')).toBe(true);
    expect(m.G.pendente[0].tipo).toBe('novoLider');
    expect(m.de('aguias').pontos).toBe(7);
    expect(m.G.lideresUsados).toEqual(['despota']);
    expect(m.G.descarte).toContain(passaro);
  });

  const luta = (atacante: 'marquesa' | 'aguias') => {
    const m = mesa(['marquesa', 'aguias'], atacante);
    m.G.fase = 'dia';
    m.de('marquesa').mao = [];
    m.de('aguias').mao = [];
    m.G.clareiras[7].guerreiros = { marquesa: 0, aguias: 5 };
    m.G.clareiras[7].madeira = 1;
    return m;
  };

  it('1 PV extra ao remover ficha em batalha, como atacante', () => {
    const m = luta('aguias');
    m.G.turno.coluna = 2;
    m.G.turno.pendentes = [-1];
    expect(m.faz('aguias', 'cumprir', { carta: -1, clareira: 7, alvo: m.pid('marquesa') })).toBe(true);
    // 1 pela ficha + 1 do Déspota (sem defensores, há o acerto extra).
    expect(m.G.clareiras[7].madeira).toBe(0);
    expect(m.de('aguias').pontos).toBeGreaterThanOrEqual(2);
  });

  it('e como defensor', () => {
    const m = luta('marquesa');
    m.G.clareiras[7].guerreiros = { marquesa: 1, aguias: 5 };
    m.G.clareiras[7].predios = ['oficina'];
    m.G.clareiras[7].madeira = 0;
    let tentativas = 0;
    // O dado do defensor pode sair 0: repete até sobrar acerto para o prédio.
    while (m.G.clareiras[7].predios.length && tentativas++ < 30) {
      m.G.clareiras[7].guerreiros.marquesa = 1;
      m.G.turno.acoes = 3;
      expect(m.faz('marquesa', 'batalhar', { clareira: 7, alvo: m.pid('aguias') })).toBe(true);
      while (m.G.pendente[0]?.tipo === 'hospital') m.resp('marquesa');
    }
    expect(m.G.clareiras[7].predios).toEqual([]);
    expect(m.de('aguias').pontos).toBeGreaterThanOrEqual(2);
  });
});

describe('itens do Malandro', () => {
  const malandro = () => {
    const m = mesa(['marquesa', 'aguias', 'malandro'], 'malandro');
    m.G.mochila = [];
    return m;
  };

  it('renovar: 3 + 2 por chá na trilha, obrigatório antes de seguir', () => {
    const m = malandro();
    m.G.mochila = itens('bota', 'tocha', 'espada', 'martelo', 'besta', 'bota', 'bule');
    m.G.mochila.slice(0, 6).forEach((i) => (i.virado = true));
    expect(m.faz('malandro', 'avancar')).toBe(false);
    expect(m.faz('malandro', 'renovar', { itens: [0, 1, 2] })).toBe(false); // com 1 chá são 5
    expect(m.faz('malandro', 'renovar', { itens: [0, 1, 2, 3, 4] })).toBe(true);
    expect(m.G.mochila.filter((i) => i.virado)).toHaveLength(1);
    expect(m.faz('malandro', 'renovar', { itens: [5] })).toBe(false);
    expect(m.faz('malandro', 'avancar')).toBe(true);
  });

  it('explorar: gasta a tocha, pega o item da ruína e marca 1 PV', () => {
    const m = malandro();
    m.G.mochila = itens('tocha', 'tocha');
    m.faz('malandro', 'avancar');
    m.G.local = { clareira: 7 };
    const [achado] = m.G.ruinas[7];
    expect(visao(m.G, m.pid('marquesa')).ruinas[7]).toHaveLength(1);
    expect(visao(m.G, m.pid('marquesa')).ruinas[7][0]).not.toBe(achado);
    expect(m.faz('malandro', 'explorar')).toBe(true);
    expect(m.G.mochila[2].tipo).toBe(achado);
    expect(m.de('malandro').pontos).toBe(1);
    expect(m.G.clareiras[7].ruina).toBe(false);
    expect(m.faz('malandro', 'explorar')).toBe(false);
  });

  it('consertar gasta um martelo', () => {
    const m = malandro();
    m.G.mochila = itens('martelo', 'espada');
    m.G.mochila[1].danificado = true;
    m.faz('malandro', 'avancar');
    expect(m.faz('malandro', 'consertar', { item: 0 })).toBe(false);
    expect(m.faz('malandro', 'consertar', { item: 1 })).toBe(true);
    expect(m.G.mochila.map((i) => [i.virado, i.danificado])).toEqual([[true, false], [false, false]]);
  });

  it('descansar na floresta conserta tudo; acima do limite, joga itens fora', () => {
    const m = malandro();
    m.G.mochila = itens('bota', 'bota', 'tocha', 'espada', 'martelo', 'besta', 'espada', 'bota');
    m.G.mochila[3].danificado = true;
    m.faz('malandro', 'avancar');
    m.faz('malandro', 'avancar');
    m.de('malandro').mao = [];
    expect(m.faz('malandro', 'avancar')).toBe(true);
    expect(m.G.mochila.every((i) => !i.danificado)).toBe(true);
    expect(m.G.pendente[0]).toMatchObject({ tipo: 'itensDemais', n: 2 });
    expect(m.resp('malandro', { itens: [0] })).toBe(false);
    expect(m.resp('malandro', { itens: [0, 1] })).toBe(true);
    expect(m.G.mochila).toHaveLength(6);
  });

  it('Andarilho: Esconderijo conserta três e encerra o Dia', () => {
    const m = mesa(['marquesa', 'aguias', 'malandro'], 'malandro', 'andarilho');
    m.faz('malandro', 'avancar');
    m.G.mochila[0].danificado = true;
    expect(m.faz('malandro', 'especial', { itens: [0] })).toBe(true);
    expect(m.G.fase).toBe('noite');
  });
});
