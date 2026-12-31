import { Client } from 'boardgame.io/client';
import { describe, expect, it } from 'vitest';
import { conferirFaccoes, destinosDaIncursao, jogada, montar, RootGame, visao, type Acao, type Args, type Resposta } from './game';
import { ondeMarco } from './marcos';
import { CARTA, contar, fechados, governa, mapaDe, reserva, vizinhas, type Estado, type J, type Rnd } from './estado';
import { CAMINHOS, CANTOS, CLAREIRAS, FLORESTAS, IDS, PERSONAGENS, type Faccao, type MapaId } from './tabuleiro';

const semente = (s: number) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const rndDe = (r: () => number): Rnd => ({
  Die: (n) => 1 + Math.floor(r() * n),
  Shuffle: (a) => {
    const b = [...a];
    for (let i = b.length - 1; i > 0; i--) {
      const k = Math.floor(r() * (i + 1));
      [b[i], b[k]] = [b[k], b[i]];
    }
    return b;
  },
});

/** Partida com o preparo padrão já feito e a vez da facção pedida, na Alvorada. */
function mesa(faccoes: Faccao[], vez: Faccao = faccoes[0]) {
  const ordem = faccoes.map((_, i) => String(i));
  const G = montar(ordem, rndDe(semente(1)), { faccoes });
  const j: J = { G, rnd: rndDe(semente(2)) };
  const pid = (f: Faccao) => String(faccoes.indexOf(f));
  G.primeiro = pid(vez);
  const preparo: Record<string, Resposta> = {
    prepMarquesa: { canto: 1, serraria: 1, oficina: 5, recrutador: 2 },
    prepAguias: { lider: 'despota', canto: 12 },
    prepMalandro: { personagem: 'ladrao', floresta: 0 },
  };
  while (G.pendente.length) expect(jogada(j, G.pendente[0].quem, { responder: preparo[G.pendente[0].tipo] })).toBe(true);
  const faz = (f: Faccao, acao: Acao, args?: Args) => jogada(j, pid(f), { acao, args });
  const resp = (f: Faccao, r: Resposta = {}) => jogada(j, pid(f), { responder: r });
  return { G, j, pid, faz, resp, de: (f: Faccao) => G.jogadores[pid(f)] };
}

/** Coloca uma carta específica na mão (tirando de onde estiver). */
function dar(G: Estado, pid: string, id: string) {
  const n = CARTA.findIndex((c) => c?.id === id);
  for (const lista of [G.baralho, G.descarte, G.apoiadores, ...G.ordem.map((p) => G.jogadores[p].mao)]) {
    const k = lista.indexOf(n);
    if (k >= 0) lista.splice(k, 1);
  }
  G.jogadores[pid].mao.push(n);
  return n;
}

describe('mapa e preparo', () => {
  it('mapa de outono', () => {
    expect(CAMINHOS).toHaveLength(18);
    expect(FLORESTAS).toHaveLength(CAMINHOS.length - IDS.length + 1);
    for (const n of ['raposa', 'coelho', 'rato']) expect(IDS.filter((i) => CLAREIRAS[i].naipe === n)).toHaveLength(4);
    expect(IDS.reduce((s, i) => s + CLAREIRAS[i].vagas, 0)).toBe(22);
    // Cada caminho é borda de 1 ou 2 florestas (2 = interno).
    for (const [a, b] of CAMINHOS) {
      const n = FLORESTAS.filter((f) => f.some((x, k) => {
        const y = f[(k + 1) % f.length];
        return (x === a && y === b) || (x === b && y === a);
      })).length;
      expect(n === 1 || n === 2, `${a}-${b}`).toBe(true);
    }
  });

  it('baralho tem 54 cartas e o alcance mínimo é cobrado', () => {
    expect(CARTA.filter(Boolean)).toHaveLength(54);
    expect(conferirFaccoes(['marquesa', 'aguias'], 2)).toBeUndefined();
    expect(conferirFaccoes(['marquesa', 'malandro'], 2)).toBeTruthy();
    expect(conferirFaccoes(['marquesa', 'alianca', 'malandro'], 3)).toBeUndefined();
  });

  it('preparo da Marquesa e das Águias', () => {
    const { G } = mesa(['marquesa', 'aguias']);
    expect(reserva(G, 'marquesa')).toBe(25 - 11);
    expect(G.clareiras[12].guerreiros).toEqual({ aguias: 6 });
    expect(G.clareiras[1].fortaleza).toBe(true);
    expect([...G.baralho, ...G.ordem.flatMap((p) => G.jogadores[p].mao)]).toHaveLength(50); // sem Domínios
  });
});

describe('regras comuns', () => {
  it('Senhores da Floresta: empate dá o governo às Águias', () => {
    const { G } = mesa(['marquesa', 'aguias']);
    G.clareiras[7] = { ...G.clareiras[7], guerreiros: { marquesa: 2, aguias: 2 } };
    expect(governa(G, 7)).toBe('aguias');
  });

  it('só se move governando origem ou destino', () => {
    const { G, faz } = mesa(['marquesa', 'aguias']);
    faz('marquesa', 'avancar');
    G.clareiras[6].guerreiros = { marquesa: 1, aguias: 3 };
    G.clareiras[7].guerreiros = { marquesa: 1, aguias: 3 };
    expect(faz('marquesa', 'marchar', { de: 6, para: 7, n: 1 })).toBe(false);
  });

  it('emboscada: a pergunta vem sempre que há carta, e causa 2 acertos', () => {
    const { G, pid, faz, resp } = mesa(['marquesa', 'aguias']);
    faz('marquesa', 'avancar');
    G.clareiras[7].guerreiros = { marquesa: 2, aguias: 3 };
    G.jogadores[pid('marquesa')].mao = [];
    const carta = dar(G, pid('aguias'), 'emboscada-rato');
    expect(faz('marquesa', 'batalhar', { clareira: 7, alvo: pid('aguias') })).toBe(true);
    expect(G.pendente[0].tipo).toBe('emboscada');
    expect(resp('aguias', { carta })).toBe(true);
    expect(G.clareiras[7].guerreiros.marquesa).toBe(0);
    expect(G.batalha).toBeNull();
  });
});

describe('Marquesa', () => {
  it('madeira na Alvorada, construção paga e pontua', () => {
    const { G, faz, de } = mesa(['marquesa', 'aguias']);
    expect(faz('marquesa', 'avancar')).toBe(true);
    expect(G.clareiras[1].madeira).toBe(1);
    expect(faz('marquesa', 'construir', { clareira: 2, tipo: 'oficina' })).toBe(true);
    expect(de('marquesa').pontos).toBe(2);
    expect(contar(G, 'madeira')).toBe(0);
    expect(G.turno.acoes).toBe(2);
  });

  it('com as 8 madeiras no mapa a Alvorada não trava', () => {
    const { G, faz } = mesa(['marquesa', 'aguias']);
    G.clareiras[2].madeira = 8;
    expect(faz('marquesa', 'avancar')).toBe(true);
    expect(contar(G, 'madeira')).toBe(8);
  });

  it('Hospital de Campanha devolve os guerreiros à fortaleza', () => {
    const { G, pid, faz, resp } = mesa(['marquesa', 'aguias']);
    faz('marquesa', 'avancar');
    G.clareiras[7].guerreiros = { marquesa: 2, aguias: 3 };
    G.jogadores[pid('aguias')].mao = [];
    const carta = dar(G, pid('marquesa'), 'cha-rato');
    const antes = G.clareiras[1].guerreiros.marquesa!;
    expect(faz('marquesa', 'batalhar', { clareira: 7, alvo: pid('aguias') })).toBe(true);
    while (G.pendente[0]?.tipo === 'hospital') expect(resp('marquesa', { carta })).toBe(true);
    const perdidos = 2 - G.clareiras[7].guerreiros.marquesa!;
    expect(G.clareiras[1].guerreiros.marquesa).toBe(antes + perdidos);
  });
});

describe('Águias', () => {
  it('precisa decretar; Tumulto perde PV pelos pássaros e troca o líder', () => {
    const { G, pid, faz, resp, de } = mesa(['marquesa', 'aguias'], 'aguias');
    expect(faz('aguias', 'avancar')).toBe(false);
    G.jogadores[pid('aguias')].mao = [];
    const carta = dar(G, pid('aguias'), 'cha-rato');
    expect(faz('aguias', 'decretar', { carta, coluna: 'recrutar' })).toBe(true);
    de('aguias').pontos = 5;
    expect(faz('aguias', 'avancar')).toBe(true);
    // O único poleiro está em coelho (12): recrutar em rato é impossível.
    expect(faz('aguias', 'avancar')).toBe(true);
    expect(G.pendente[0].tipo).toBe('novoLider');
    expect(de('aguias').pontos).toBe(3); // 2 vizires
    expect(resp('aguias', { lider: 'despota' })).toBe(false);
    expect(resp('aguias', { lider: 'comandante' })).toBe(true);
    expect(G.fase).toBe('noite');
    expect(G.decreto).toEqual({ recrutar: [], mover: [-1], batalhar: [-2], construir: [] });
  });
});

describe('Aliança', () => {
  it('simpatia paga apoiadores, pontua pela trilha e causa Indignação', () => {
    const { G, pid, faz, resp, de } = mesa(['marquesa', 'alianca', 'aguias'], 'alianca');
    G.apoiadores = [CARTA.findIndex((c) => c?.id === 'cha-rato'), CARTA.findIndex((c) => c?.id === 'viagem-rato')];
    expect(faz('alianca', 'espalhar', { clareira: 7, cartas: [G.apoiadores[0]] })).toBe(true);
    expect(G.clareiras[7].simpatia).toBe(true);
    expect(de('alianca').pontos).toBe(0);
    for (let k = 0; k < 3; k++) faz('alianca', 'avancar');
    // Vez das Águias; força a da Marquesa e entra na clareira simpática.
    G.vez = pid('marquesa');
    G.fase = 'dia';
    G.turno.acoes = 3;
    G.clareiras[6].guerreiros = { marquesa: 3 };
    G.jogadores[pid('marquesa')].mao = [];
    const carta = dar(G, pid('marquesa'), 'investimentos');
    expect(faz('marquesa', 'marchar', { de: 6, para: 7, n: 1 })).toBe(true);
    expect(G.pendente[0].tipo).toBe('indignacao');
    expect(resp('marquesa', { carta })).toBe(true);
    expect(G.apoiadores).toContain(carta);
  });
});

describe('Malandro', () => {
  it('ajudar sobe o relacionamento: +1, +2, +2 com 1, 2 e 3 ajudas', () => {
    const { G, pid, faz, de } = mesa(['marquesa', 'aguias', 'malandro'], 'malandro');
    faz('malandro', 'avancar');
    G.local = { clareira: 7 };
    G.clareiras[7].guerreiros = { marquesa: 1 };
    const alvo = pid('marquesa');
    G.mochila = Array.from({ length: 6 }, () => ({ tipo: 'tocha' as const, virado: false, danificado: false }));
    const cartas = ['cha-rato', 'viagem-rato', 'investimentos', 'espada', 'besta-rato', 'rato-saco'].map((id) => dar(G, pid('malandro'), id));
    const pv: number[] = [];
    cartas.forEach((carta, item) => {
      expect(faz('malandro', 'ajudar', { alvo, item, carta })).toBe(true);
      pv.push(de('malandro').pontos);
    });
    expect(pv).toEqual([1, 1, 3, 3, 3, 5]);
    expect(G.relacoes.marquesa).toBe(3);
  });
});

describe('informação escondida e boardgame.io', () => {
  it('cada um só vê a própria mão', () => {
    const { G } = mesa(['marquesa', 'aguias', 'alianca']);
    const v = visao(G, '0');
    expect(v.jogadores['1'].mao.every((c) => c === 0)).toBe(true);
    expect(v.jogadores['0'].mao).toEqual(G.jogadores['0'].mao);
    expect(v.apoiadores).toEqual([]);
    expect(v.baralho).toEqual([]);
  });

  it('jogadas e troca de vez pelo cliente', () => {
    const c = Client({ game: { ...RootGame, seed: 'root' }, numPlayers: 2, debug: false });
    c.start();
    const G = () => c.getState()!.G;
    const como = (p: string) => (c.updatePlayerID(p), c.moves);
    como(G().pendente[0].quem).responder({ canto: 1, serraria: 1, oficina: 5, recrutador: 2 });
    como(G().pendente[0].quem).responder({ lider: 'despota' });
    expect(G().pendente).toEqual([]);
    const r = semente(7);
    let trocas = 0;
    for (let passo = 0; passo < 300 && trocas < 8 && !c.getState()!.ctx.gameover; passo++) {
      const antes = G().vez;
      const quem = G().pendente[0]?.quem ?? antes;
      c.updatePlayerID(quem); // a visão de quem vai jogar
      let enviado = false;
      for (let t = 0; t < 6000 && !enviado; t++) {
        // Ensaia numa cópia e só manda ao cliente o que o motor aceita.
        const copia = structuredClone(G()) as Estado;
        const j: J = { G: copia, rnd: rndDe(r) };
        const sorte = sorteios(copia, r);
        const d = copia.pendente[0];
        if (d) {
          const resp = sorte.resposta();
          if ((enviado = jogada(j, d.quem, { responder: resp }))) como(d.quem).responder(resp);
        } else {
          const m = sorte.acao();
          if ((enviado = jogada(j, antes, m))) como(antes).agir(m.acao, m.args);
        }
      }
      expect(enviado).toBe(true);
      if (G().vez !== antes) trocas++;
      if (!G().pendente.length) expect(c.getState()!.ctx.currentPlayer).toBe(G().vez);
    }
    expect(trocas).toBe(8);
  });
});

describe('ações menos frequentes', () => {
  const num = (id: string) => CARTA.findIndex((c) => c?.id === id);
  const itens = (...t: ('tocha' | 'bota' | 'besta' | 'bule')[]) => t.map((tipo) => ({ tipo, virado: false, danificado: false }));

  it('Revolta limpa a clareira, põe base, guerreiros e oficial; na fortaleza não sobra Hospital', () => {
    const { G, pid, faz, de } = mesa(['marquesa', 'alianca', 'aguias'], 'alianca');
    G.clareiras[1].simpatia = true; // fortaleza (raposa), com serraria e guerreiro
    G.clareiras[1].predios = ['serraria'];
    G.apoiadores = [num('cha-raposa'), num('viagem-raposa')];
    G.jogadores[pid('marquesa')].mao = [num('sacola')];
    expect(faz('alianca', 'revoltar', { clareira: 1, cartas: [...G.apoiadores] })).toBe(true);
    expect(G.clareiras[1].fortaleza).toBe(false);
    expect(G.clareiras[1].predios).toEqual(['base']);
    expect(G.clareiras[1].guerreiros).toMatchObject({ marquesa: 0, alianca: 1 });
    expect(G.oficiais).toBe(1);
    expect(de('alianca').pontos).toBe(2); // serraria + fortaleza
    expect(G.pendente).toEqual([]);
  });

  it('Organizar troca um guerreiro por simpatia, limitado pelos oficiais', () => {
    const { G, faz } = mesa(['marquesa', 'alianca', 'aguias'], 'alianca');
    G.fase = 'noite';
    G.clareiras[7].guerreiros = { alianca: 2 };
    expect(faz('alianca', 'organizar', { clareira: 7 })).toBe(false); // sem oficial
    G.oficiais = 1;
    expect(faz('alianca', 'organizar', { clareira: 7 })).toBe(true);
    expect(G.clareiras[7]).toMatchObject({ simpatia: true, guerreiros: { alianca: 1 } });
    expect(faz('alianca', 'organizar', { clareira: 6 })).toBe(false);
  });

  it('Indignação cuja carta já foi gasta não trava: a Aliança compra um apoiador', () => {
    const { G, pid, faz, resp } = mesa(['marquesa', 'alianca', 'aguias'], 'marquesa');
    faz('marquesa', 'avancar');
    const carta = num('cha-rato');
    G.jogadores[pid('marquesa')].mao = [carta];
    G.pendente = [
      { tipo: 'indignacao', quem: pid('marquesa'), clareira: 7 },
      { tipo: 'indignacao', quem: pid('marquesa'), clareira: 7 },
    ];
    const antes = G.apoiadores.length;
    expect(resp('marquesa', { carta })).toBe(true);
    expect(G.pendente).toEqual([]);
    expect(G.apoiadores).toHaveLength(antes + 2);
  });

  it('Golpe remove um guerreiro e torna a facção hostil', () => {
    const { G, pid, faz } = mesa(['marquesa', 'aguias', 'malandro'], 'malandro');
    faz('malandro', 'avancar');
    G.local = { clareira: 7 };
    G.clareiras[7].guerreiros = { marquesa: 2 };
    G.jogadores[pid('marquesa')].mao = [];
    G.mochila = itens('besta');
    expect(faz('malandro', 'golpe', { alvo: pid('marquesa') })).toBe(true);
    expect(G.clareiras[7].guerreiros.marquesa).toBe(1);
    expect(G.relacoes.marquesa).toBe('hostil');
    expect(faz('malandro', 'golpe', { alvo: pid('marquesa') })).toBe(false); // besta esgotada
  });

  it('missão: 1 PV por missão do naipe ou 2 cartas', () => {
    const { G, faz, de } = mesa(['marquesa', 'aguias', 'malandro'], 'malandro');
    faz('malandro', 'avancar');
    G.local = { clareira: 7 };
    G.missoes = [12, 13, 1]; // duas de rato
    G.missoesFeitas = [];
    G.mochila = itens('bota', 'bota');
    expect(faz('malandro', 'missao', { missao: 1, premio: 'pontos' })).toBe(false); // naipe errado
    expect(faz('malandro', 'missao', { missao: 12, premio: 'pontos' })).toBe(true);
    expect(de('malandro').pontos).toBe(1);
    G.mochila = itens('bota', 'bota');
    G.missoes = [15];
    G.mochila = [...itens('bota'), { tipo: 'bolsa', virado: false, danificado: false }];
    G.missoes = [13];
    const mao = de('malandro').mao.length;
    expect(faz('malandro', 'missao', { missao: 13, premio: 'cartas' })).toBe(true);
    expect(de('malandro').mao).toHaveLength(mao + 2);
    expect(de('malandro').pontos).toBe(1);
  });

  it('coalizão do Malandro: 4 jogadores, com quem tem menos PV, e vence junto', () => {
    const { G, pid, faz, de } = mesa(['marquesa', 'aguias', 'alianca', 'malandro'], 'malandro');
    faz('malandro', 'avancar');
    de('malandro').pontos = 10;
    de('marquesa').pontos = 8;
    de('aguias').pontos = 8;
    de('alianca').pontos = 3;
    G.relacoes.alianca = 'hostil';
    G.jogadores[pid('malandro')].mao = [num('dominio-rato')];
    expect(faz('malandro', 'ativarDominio', { carta: num('dominio-rato'), alvo: pid('marquesa') })).toBe(false);
    expect(faz('malandro', 'ativarDominio', { carta: num('dominio-rato'), alvo: pid('alianca') })).toBe(true);
    expect(de('malandro').coalizao).toBe(pid('alianca'));
    expect(G.relacoes.alianca).toBe(0);
    G.vencedor = pid('alianca');
    const fim = RootGame.endIf!({ G } as never) as { vencedores: string[] };
    expect(fim.vencedores).toEqual([pid('alianca'), pid('malandro')]);
  });

  it('Domínio de coelho vence no início da Alvorada com 3 clareiras', () => {
    const { G, pid, faz, de } = mesa(['marquesa', 'aguias', 'alianca'], 'marquesa');
    faz('marquesa', 'avancar');
    de('marquesa').pontos = 10;
    const carta = num('dominio-coelho');
    G.jogadores[pid('marquesa')].mao = [carta];
    expect(faz('marquesa', 'ativarDominio', { carta })).toBe(true);
    for (const i of [2, 4, 9]) G.clareiras[i].guerreiros = { marquesa: 3 };
    // Passa a vez até voltar à Marquesa.
    G.vez = pid('alianca');
    G.fase = 'noite';
    G.jogadores[pid('alianca')].mao = [];
    expect(faz('alianca', 'avancar')).toBe(true);
    expect(G.vencedor).toBe(pid('marquesa'));
  });
});

// ---------------- partidas aleatórias ----------------

const ACOES: Acao[] = [
  'fabricar', 'ativarDominio', 'pegarDominio', 'melhoria', 'comando', 'sapateiro', 'mover', 'batalhar', 'marchar',
  'recrutar', 'construir', 'sobretrabalho', 'acaoExtra', 'decretar', 'cumprir', 'revoltar', 'espalhar', 'mobilizar',
  'treinar', 'organizar', 'virar', 'tramar', 'trapacear', 'expor', 'renovar', 'deslizar', 'explorar', 'ajudar', 'missao', 'golpe', 'consertar', 'especial', 'desobstruir', 'mercado',
];

function sorteios(G: Estado, r: () => number) {
  const um = <T>(a: readonly T[]) => a[Math.floor(r() * a.length)];
  const varios = <T>(a: T[], n: number) => rndDe(r).Shuffle(a).slice(0, n);
  const ate = (n: number) => Math.floor(r() * (n + 1));
  const indices = () => G.mochila.map((_, i) => i);
  const pecas = ['serraria', 'oficina', 'recrutador', 'poleiro', 'base', 'fortaleza', 'madeira', 'simpatia', 'trama'] as const;

  function resposta(): Resposta {
    const d = G.pendente[0];
    const p = G.jogadores[d.quem];
    const carta = r() < 0.3 ? undefined : um(p.mao);
    switch (d.tipo) {
      case 'prepMarco': return { clareira: um(ondeMarco(G, d.marco)) };
      case 'prepMarquesa': {
        const canto = um(mapaDe(G).cantos);
        const perto = [canto, ...vizinhas(G, canto)];
        return { canto, serraria: um(perto), oficina: um(perto), recrutador: um(perto) };
      }
      case 'prepAguias': return { lider: um(['comandante', 'despota', 'construtor', 'carismatico'] as const), canto: um(mapaDe(G).cantos) };
      case 'novoLider': return { lider: um(['comandante', 'despota', 'construtor', 'carismatico'] as const) };
      case 'prepCorvos': return { clareiras: varios(IDS, 3) };
      case 'prepMalandro': return { personagem: um(Object.keys(PERSONAGENS)), floresta: ate(mapaDe(G).florestas.length - 1) };
      case 'emboscada': case 'contraEmboscada': case 'hospital': return { carta };
      case 'arbitro': return { aceitar: r() < 0.7 };
      case 'incursao': return { clareiras: varios(destinosDaIncursao(G, d.clareira), reserva(G, 'corvos')) };
      case 'indignacao': return { carta: um(p.mao) };
      case 'efeitoBatalha': return { usar: varios(['armeiros', 'armadilheiros', 'taticas-brutais', 'golpe-rapido'], ate(2)) };
      case 'baixas': return {
        pecas: varios(pecas.flatMap((x) => Array(contarNa(G, G.batalha!.clareira, x)).fill(x)).filter((x) => DONOS[x as string] === p.faccao), d.n),
      };
      case 'danos': {
        const aliados = ate(d.comAliados);
        const inteiros = indices().filter((i) => !G.mochila[i].danificado);
        return { aliados, itens: varios(inteiros, Math.min(d.n, inteiros.length + d.comAliados) - aliados) };
      }
      case 'apoiadores': return { cartas: varios(G.apoiadores, d.n) };
      case 'descartar': return { cartas: varios(p.mao, d.n) };
      case 'itensDemais': return { itens: varios(indices(), d.n) };
    }
  }

  function acao(): { acao: Acao; args: Args } {
    const eu = G.jogadores[G.vez];
    const outros = G.ordem.filter((p) => p !== G.vez);
    const nome = r() < 0.06 ? 'avancar' : um(ACOES);
    const de = um(IDS);
    const minhas = IDS.filter((i) => (G.clareiras[i].guerreiros[eu.faccao] ?? 0) > 0);
    const origem = minhas.length && r() < 0.9 ? um(minhas) : de;
    const viradas = indices().filter((i) => G.mochila[i].virado);
    const k = Math.min(viradas.length, 3 + 2 * Math.min(3, G.mochila.filter((i) => i.tipo === 'bule' && !i.virado && !i.danificado).length));
    const serrarias = IDS.filter((i) => G.clareiras[i].predios.includes('serraria'));
    const recrutadores = IDS.filter((i) => G.clareiras[i].predios.includes('recrutador'));
    const virada = ate(2);
    const args: Args = {
      carta: nome === 'cumprir' ? um(G.turno.pendentes) : nome === 'especial' && r() < 0.5 ? um(G.descarte) : nome === 'melhoria' ? um(eu.area) : um(eu.mao),
      cartas: varios(G.apoiadores, 1 + ate(3)),
      clareira: r() < 0.5 ? origem : um(IDS),
      clareiras: nome === 'avancar' && r() < 0.7 ? varios(serrarias, 8 - contar(G, 'madeira'))
        : nome === 'recrutar' && r() < 0.5 ? varios(recrutadores, reserva(G, 'marquesa')) : undefined,
      de: origem, para: um(vizinhas(G, origem)), n: nome === 'mercado' ? virada : 1 + ate(Math.min(3, (G.clareiras[origem].guerreiros[eu.faccao] ?? 1) - 1)),
      alvo: nome === 'melhoria' && r() < 0.3 ? undefined : um(outros),
      coluna: um(['recrutar', 'mover', 'batalhar', 'construir'] as const),
      tipo: um(['serraria', 'oficina', 'recrutador'] as const),
      aliado: r() < 0.2 ? um(['marquesa', 'aguias', 'alianca'] as const) : undefined,
      local: r() < 0.7 ? { clareira: um(IDS) } : { floresta: ate(6) },
      item: ate(Math.max(0, G.mochila.length - 1)),
      tomar: nome === 'especial' ? um(['bota', 'tocha', 'espada', 'besta', 'martelo'] as const) : r() < 0.3 ? um(G.jogadores[um(outros)].itens) : undefined,
      itens: nome === 'renovar' ? varios(viradas, k) : nome === 'missao' && r() < 0.5 ? varios(indices().filter((i) => !G.mochila[i].virado && !G.mochila[i].danificado), 2) : varios(indices().filter((i) => G.mochila[i].danificado), 1 + ate(2)),
      premio: um(['pontos', 'cartas'] as const),
      peca: um(pecas),
      missao: um(G.missoes),
      dominio: um(G.disponiveis),
      atacante: um(G.ordem),
      trama: um(['bomba', 'laco', 'extorsao', 'incursao'] as const),
      naipe: um(['raposa', 'coelho', 'rato'] as const),
      coringa: r() < 0.3 ? ate(Math.max(0, G.mochila.length - 1)) : undefined,
    };
    if (nome === 'desobstruir' && fechados(G).length) [args.de, args.para] = um(fechados(G));
    if (nome === 'mover' && mapaDe(G).costeiras.length && G.marcos.balsa !== undefined && r() < 0.3) {
      args.de = G.marcos.balsa;
      args.para = um(mapaDe(G).costeiras);
    }
    if (nome === 'mover' && eu.faccao === 'malandro') {
      const l = G.local!;
      args.para = um('floresta' in l ? mapaDe(G).florestas[l.floresta] : [...vizinhas(G, l.clareira), ...(l.clareira === G.marcos.balsa ? mapaDe(G).costeiras : [])]);
    }
    return { acao: nome, args };
  }
  return { resposta, acao };
}

const DONOS: Record<string, Faccao> = {
  serraria: 'marquesa', oficina: 'marquesa', recrutador: 'marquesa', fortaleza: 'marquesa', madeira: 'marquesa',
  poleiro: 'aguias', base: 'alianca', simpatia: 'alianca', trama: 'corvos',
};
function contarNa(G: Estado, i: number, p: string) {
  const c = G.clareiras[i];
  if (p === 'madeira') return c.madeira;
  if (p === 'simpatia') return +c.simpatia;
  if (p === 'fortaleza') return +c.fortaleza;
  if (p === 'trama') return +!!c.trama;
  return c.predios.filter((x) => x === p).length;
}

function invariantes(G: Estado, total: number) {
  const cartas = [
    ...G.baralho, ...G.descarte, ...G.disponiveis, ...G.apoiadores, ...G.mercado,
    ...Object.values(G.decreto).flat().filter((c) => c > 0),
    ...Object.values(G.jogadores).flatMap((p) => [...p.mao, ...p.area, ...(p.dominio === null ? [] : [p.dominio])]),
  ];
  expect(cartas.length, 'cartas').toBe(total);
  expect(new Set(cartas).size, 'carta duplicada').toBe(total);
  for (const i of IDS) {
    const c = G.clareiras[i];
    expect(c.predios.length + +c.ruina, `vagas ${i}`).toBeLessThanOrEqual(c.vagas);
    for (const n of Object.values(c.guerreiros)) expect(n).toBeGreaterThanOrEqual(0);
  }
  for (const p of Object.values(G.jogadores)) expect(reserva(G, p.faccao) >= 0 || p.faccao === 'malandro', `reserva ${p.faccao}`).toBe(true);
  expect(contar(G, 'madeira')).toBeLessThanOrEqual(8);
  expect(contar(G, 'simpatia')).toBeLessThanOrEqual(10);
  expect(contar(G, 'poleiro')).toBeLessThanOrEqual(7);
  expect(contar(G, 'base')).toBeLessThanOrEqual(3);
  expect(G.oficiais).toBeGreaterThanOrEqual(0);
  for (const tipo of ['bomba', 'laco', 'extorsao', 'incursao']) expect(IDS.filter((i) => G.clareiras[i].trama?.tipo === tipo).length).toBeLessThanOrEqual(2);
  if (G.queimada !== null) expect(Object.values(G.clareiras[G.queimada].guerreiros).every((n) => !n)).toBe(true);
  for (const n of Object.values(G.suprimento)) expect(n).toBeGreaterThanOrEqual(0);
}

const MESAS: Faccao[][] = [
  ['marquesa', 'aguias'],
  ['marquesa', 'aguias', 'alianca'],
  ['marquesa', 'aguias', 'malandro'],
  ['marquesa', 'alianca', 'malandro'],
  ['marquesa', 'aguias', 'alianca', 'malandro'],
  ['marquesa', 'aguias', 'corvos'],
  ['marquesa', 'alianca', 'malandro', 'corvos'],
];

// As mesas do outono e uma de cada mapa novo.
const PARTIDAS: [string, Faccao[], MapaId][] = [
  ...MESAS.map((m): [string, Faccao[], MapaId] => [m.join('+'), m, 'outono']),
  ...(['inverno', 'lago', 'montanha'] as const).map((m): [string, Faccao[], MapaId] => [`mapa ${m}`, ['marquesa', 'aguias', 'alianca', 'malandro'], m]),
];

describe('partidas aleatórias', () => {
  it.each(PARTIDAS)('%s: sem travar e sem sumir peça', (_, faccoes, mapa) => {
    const usadas = new Set<string>();
    let terminadas = 0;
    for (let s = 1; s <= 30; s++) {
      const r = semente(s * 97);
      const G = montar(faccoes.map((_, i) => String(i)), rndDe(r), { faccoes, mapa, marcos: s % 2 ? 'dois' : 'nenhum' });
      const j: J = { G, rnd: rndDe(r) };
      const total = faccoes.length > 2 ? 54 : 50;
      const sorte = sorteios(G, r);
      for (let passo = 0; passo < 600 && !G.vencedor; passo++) {
        let feito = '';
        for (let tentativa = 0; tentativa < 60000 && !feito; tentativa++) {
          if (G.pendente.length) {
            const tipo = G.pendente[0].tipo;
            if (jogada(j, G.pendente[0].quem, { responder: sorte.resposta() })) feito = `responder:${tipo}`;
          } else {
            const m = sorte.acao();
            const f = G.jogadores[G.vez].faccao;
            if (jogada(j, G.vez, m)) feito = `${f}:${m.acao}`;
          }
        }
        if (!feito) {
          throw new Error(`TRAVOU semente ${s} passo ${passo}: fase ${G.fase} vez ${G.jogadores[G.vez].faccao} ` +
            `pendente ${JSON.stringify(G.pendente[0])} batalha ${JSON.stringify(G.batalha)} turno ${JSON.stringify(G.turno)} ` +
            `log ${G.log.slice(-6).join(' | ')}`);
        }
        usadas.add(feito);
        if (G.turno.balsa) usadas.add('usou-balsa');
        if (G.turno.trapaceou) usadas.add('trapaceou');
        if (G.turno.coagiu) usadas.add('coagiu');
        try {
          invariantes(G, total);
        } catch (e) {
          throw new Error(`semente ${s} passo ${passo} após ${feito}: ${(e as Error).message}\n${G.log.slice(-6).join(' | ')}`);
        }
      }
      if (G.vencedor) terminadas++;
    }
    console.log(faccoes.join('+'), `terminadas ${terminadas}/30`, [...usadas].sort().join(' '));
  }, 90_000);
});
