import { Client } from 'boardgame.io/client';
import { INVALID_MOVE } from 'boardgame.io/core';
import { describe, expect, it } from 'vitest';
import { LobisomemGame as J, marca, vivos, type LobisomemState } from './game';
import { LOBOS, PAPEIS, PRONTAS, sugestao, validar, type Composicao, type Id } from './papeis';

let semente = 1;
const rnd = () => (semente = (semente * 48271) % 2147483647) / 2147483647;
const random = {
  Shuffle: <T,>(a: T[]) => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; },
  Die: (n: number) => 1 + Math.floor(rnd() * n),
};
type G = LobisomemState;
function novo(n: number, d?: unknown): G {
  const ordem = Array.from({ length: n }, (_, i) => String(i));
  return J.setup!({ ctx: { numPlayers: n, playOrder: ordem } } as any, d);
}
function jogar(g: G, nome: string, playerID: string, ...a: unknown[]): boolean {
  const c = structuredClone(g);
  const m = (J.moves as any)[nome].move({ G: c, playerID, random }, ...a);
  if (m === INVALID_MOVE) return false;
  for (const k of Object.keys(g)) delete (g as any)[k];
  Object.assign(g, c);
  return true;
}
const agir = (g: G, p: string, x: unknown = null): boolean => jogar(g, 'agir', p, x, marca(g));
const tempo = (g: G) => { g.fim = 0; return jogar(g, 'tempo', '0'); };
const ver = (g: G, p: string | null): G => J.playerView!({ G: g, playerID: p, ctx: {} } as any);
/** Sala pronta com as cartas na ordem pedida (o resto é aldeão). */
function mesa(cartas: Id[], n = Math.max(6, cartas.length), d: Record<string, unknown> = {}): G {
  const todas = [...cartas, ...Array<Id>(n - cartas.length).fill('aldeao')];
  const papeis: Composicao = {};
  for (const c of todas) papeis[c] = (papeis[c] ?? 0) + 1;
  const g = novo(n, { xerife: false, ...d, papeis });
  expect(g.cfg.papeis).toEqual(papeis);
  jogar(g, 'comecar', '0');
  todas.forEach((c, i) => (g.s!.papel[String(i)] = c));
  return g;
}
/** Fecha a etapa atual: cada um faz o que foi pedido em `acoes` ou a fachada. */
function etapa(g: G, acoes: Record<string, unknown> = {}) {
  const antes = `${g.fase}/${g.etapa}/${g.noite}`;
  for (const p of vivos(g)) {
    if (`${g.fase}/${g.etapa}/${g.noite}` !== antes) return;
    if (p in acoes) expect(agir(g, p, acoes[p]), `ação de ${p} em ${antes}`).toBe(true);
    else agir(g, p);
  }
}
/** Passa a noite inteira: `acoes[etapa]`. */
function noite(g: G, acoes: Partial<Record<string, Record<string, unknown>>> = {}) {
  while (g.fase === 'noite') {
    const antes = marca(g);
    etapa(g, acoes[g.etapa!]);
    if (marca(g) === antes) tempo(g);
  }
}
function linchar(g: G, alvo: string, outro = '') {
  if (g.fase === 'debate') tempo(g);
  expect(g.fase).toBe('voto');
  for (const p of vivos(g)) if (g.fase === 'voto') jogar(g, 'votar', p, p === alvo ? outro || vivos(g).find((q) => q !== p)! : alvo);
  if (g.fase === 'voto') tempo(g);
}
const mata = (alvo: string, lobo = '0') => ({ lobos: { [lobo]: { alvo } } });

describe('sala', () => {
  it('com mais cartas que gente, sorteia uma mesa que funciona', () => {
    const papeis: Composicao = Object.fromEntries(PAPEIS.map((x) => [x.id, x.id === 'irmas' ? 2 : x.id === 'irmaos' ? 3 : x.id === 'lobisomem' ? 8 : 1]));
    for (let i = 0; i < 200; i++) {
      semente = i * 31 + 1;
      const n = 6 + (i % 13);
      const g = novo(n, { papeis });
      expect(g.cfg.papeis).toEqual(papeis);
      jogar(g, 'comecar', '0');
      // Com o Ladrão, duas cartas sobram no centro e também fazem parte do sorteio.
      const saiu = [...Object.values(g.s!.papel), ...g.s!.centro];
      const lobos = saiu.filter((c) => LOBOS.includes(c)).length;
      expect(Object.keys(g.s!.papel).length).toBe(n);
      expect(saiu.length).toBe(n + (saiu.includes('ladrao') ? 2 : 0));
      expect(lobos).toBe(sugestao(n).lobisomem);
      expect([0, 2]).toContain(saiu.filter((c) => c === 'irmas').length);
      expect([0, 3]).toContain(saiu.filter((c) => c === 'irmaos').length);
    }
  });
  it('sugestões e combinações prontas são válidas de 6 a 18', () => {
    for (let n = 6; n <= 18; n++) for (const c of PRONTAS) if (n >= c.min && n <= c.max) expect(validar(n, c.papeis(n)), `${c.nome} ${n}`).toBeNull();
  });
  it('recusa composições ruins e cai na sugerida', () => {
    for (const ruim of [{ aldeao: 8 }, { lobisomem: 4 }, { lobisomem: 1, irmas: 1 }, { lobisomem: 1, vidente: 2 }, { lobisomem: 1, x: 1 }, { lobisomem: -1 }] as any[]) {
      expect(validar(8, ruim)).not.toBeNull();
      expect(novo(8, { papeis: ruim }).cfg.papeis).toEqual(sugestao(8));
    }
    for (const lixo of [null, 3, 'x', [], { papeis: 'a', tNoite: 'x' }]) expect(novo(6, lixo).cfg.tNoite).toBe(35);
  });
  it('roda no boardgame.io', () => {
    const c = Client<G>({ game: J, numPlayers: 8, playerID: '0' });
    c.start();
    c.moves.comecar();
    const g = c.getState()!.G;
    expect(g.fase).toBe('noite');
    expect(g.s).toBeUndefined();
    expect(g.mim?.papel).toBeTruthy();
  });
});

describe('papéis', () => {
  it('lobos devoram; sem acordo ninguém morre', () => {
    const g = mesa(['lobisomem', 'lobisomem'], 8);
    noite(g, { lobos: { '0': { alvo: '2' }, '1': { alvo: '3' } } });
    expect(g.mortos).toEqual([]);
    tempo(g); tempo(g);
    etapa(g, { '0': { alvo: '2' }, '1': { alvo: '3' } });
    expect(g.etapa).toBe('lobos');
    const velha = marca(g);
    expect(agir(g, '1', { alvo: '2' })).toBe(true);
    expect(g.fase).not.toBe('noite');
    expect(jogar(g, 'agir', '1', null, velha)).toBe(false);
    expect(g.mortos).toEqual(['2']);
    tempo(g); tempo(g);
    noite(g, mata('4'));
    expect(g.mortos).toEqual(['2', '4']);
    expect(g.revelados['2']).toBe('aldeao');
  });
  it('vidente vê a carta e não repete', () => {
    const g = mesa(['lobisomem', 'vidente']);
    expect(agir(g, '1', { alvo: '0' })).toBe(true);
    expect(ver(g, '1').mim!.visoes[0].papel).toBe('lobisomem');
    expect(agir(g, '1', { alvo: '2' })).toBe(false);
    expect(ver(g, '2').mim!.visoes).toEqual([]);
  });
  it('bruxa cura e envenena uma vez', () => {
    const g = mesa(['lobisomem', 'bruxa'], 8);
    noite(g, { ...mata('2'), bruxa: { '1': { curar: true, matar: '3' } } });
    expect(g.mortos).toEqual(['3']);
    tempo(g); tempo(g);
    etapa(g, { '0': { alvo: '2' } });
    expect(ver(g, '1').mim!.acao).toMatchObject({ vitima: '2', podeCurar: false, podeMatar: false });
  });
  it('protetor salva e não repete o alvo', () => {
    const g = mesa(['lobisomem', 'protetor']);
    noite(g, { poderes: { '1': { alvo: '2' } }, ...mata('2') });
    expect(g.mortos).toEqual([]);
    tempo(g); tempo(g);
    expect(agir(g, '1', { alvo: '2' })).toBe(false);
  });
  it('caçador atira e o tempo não trava', () => {
    const g = mesa(['lobisomem', 'cacador'], 8);
    noite(g, mata('1'));
    expect(g.pendente).toEqual({ tipo: 'cacador', p: '1' });
    expect(agir(g, '2', { alvo: '0' })).toBe(false);
    agir(g, '1', { alvo: '0' });
    expect(g.vencedor).toBe('vila');
    const h = mesa(['lobisomem', 'cacador'], 8);
    noite(h, mata('1'));
    tempo(h);
    expect(h.fase).toBe('debate');
  });
  it('cupido: morte em cadeia, voto proibido e casal misto vence', () => {
    const g = mesa(['lobisomem', 'cupido'], 8);
    noite(g, { preparo: { '1': { alvos: ['2', '3'] } }, ...mata('2') });
    expect(g.mortos).toEqual(['2', '3']);
    const h = mesa(['lobisomem', 'cupido']);
    noite(h, { preparo: { '1': { alvos: ['0', '2'] } } });
    tempo(h);
    expect(jogar(h, 'votar', '0', '2')).toBe(false);
    h.mortos = ['1', '3', '4'];
    linchar(h, '5');
    expect(h.vencedor).toBe('apaixonados');
    expect(h.vencedores).toEqual(['0', '2']);
  });
  it('ancião resiste uma vez; linchado, tira os poderes', () => {
    const g = mesa(['lobisomem', 'anciao', 'vidente']);
    noite(g, mata('1'));
    expect(g.mortos).toEqual([]);
    linchar(g, '1');
    expect(g.s!.semPoder).toBe(true);
    etapa(g);
    expect(ver(g, '2').mim!.acao).toBeNull();
  });
  it('bobo é perdoado e perde o voto', () => {
    const g = mesa(['lobisomem', 'bobo']);
    noite(g);
    linchar(g, '1');
    expect(g.mortos).toEqual([]);
    expect(g.semVoto).toEqual(['1']);
  });
  it('bode morre no empate e escolhe quem vota', () => {
    const g = mesa(['lobisomem', 'bode']);
    noite(g);
    tempo(g);
    jogar(g, 'votar', '0', '2');
    jogar(g, 'votar', '2', '0');
    tempo(g);
    expect(g.pendente?.tipo).toBe('bode');
    agir(g, '1', { alvos: ['2'] });
    noite(g);
    tempo(g);
    expect(jogar(g, 'votar', '3', '0')).toBe(false);
    expect(jogar(g, 'votar', '2', '0')).toBe(true);
    expect(g.mortos).toContain('0');
  });
  it('pai infecto transforma', () => {
    const g = mesa(['paiInfecto', 'bruxa'], 8);
    noite(g, { ...mata('2'), feroz: { '0': { infectar: true } } });
    expect(g.mortos).toEqual([]);
    expect(ver(g, '2').mim!.alcateia).toEqual(['0']);
    expect(ver(g, '0').mim!.alcateia).toEqual(['2']);
  });
  it('lobo mau tem segunda vítima e lobo branco mata lobo na 2ª noite', () => {
    const g = mesa(['loboMau', 'loboBranco', 'lobisomem'], 9);
    noite(g, { ...mata('3'), feroz: { '0': { alvo: '4' } } });
    expect(g.mortos).toEqual(['3', '4']);
    tempo(g); tempo(g);
    noite(g, { feroz: { '1': { alvo: '2' } } });
    expect(g.mortos).toContain('2');
  });
  it('criança selvagem e cão-lobo viram lobos', () => {
    const g = mesa(['lobisomem', 'crianca', 'caoLobo'], 8);
    noite(g, { preparo: { '1': { alvo: '3' }, '2': { lobo: true } }, ...mata('3') });
    expect(ver(g, '0').mim!.alcateia).toEqual(['1', '2']);
  });
  it('flautista encanta e vence', () => {
    const g = mesa(['lobisomem', 'flautista']);
    noite(g, { poderes: { '1': { alvos: ['0', '2'] } } });
    g.mortos = ['4', '5'];
    tempo(g); tempo(g);
    expect(agir(g, '1', { alvos: ['0'] })).toBe(false);
    noite(g, { poderes: { '1': { alvos: ['3'] } } });
    expect(g.vencedor).toBe('flautista');
  });
  it('irmãs e irmãos se reconhecem', () => {
    const g = mesa(['lobisomem', 'irmas', 'irmas', 'irmaos', 'irmaos', 'irmaos']);
    expect(ver(g, '1').mim!.familia).toEqual(['2']);
    expect(ver(g, '3').mim!.familia).toEqual(['4', '5']);
  });
  it('anjo vence na primeira votação', () => {
    const g = mesa(['lobisomem', 'anjo']);
    expect(g.fase).toBe('debate');
    linchar(g, '1');
    expect(g.vencedor).toBe('anjo');
  });
  it('sectário vence quando o outro grupo some', () => {
    const g = mesa(['lobisomem', 'sectario']);
    g.grupos = [['1', '0', '3', '4', '5'], ['2']];
    noite(g, mata('2'));
    expect(g.vencedor).toBe('sectario');
  });
  it('cavaleiro adoece o lobo da esquerda', () => {
    const g = mesa(['cavaleiro', 'lobisomem', 'lobisomem'], 8);
    noite(g, mata('0', '1'));
    tempo(g); tempo(g);
    noite(g);
    expect(g.mortos).toEqual(['0', '1']);
  });
  it('urso rosna, raposa fareja e perde o faro, corvo pesa no voto', () => {
    const g = mesa(['lobisomem', 'urso', 'raposa', 'corvo'], 8);
    noite(g, { poderes: { '2': { alvo: '4' }, '3': { alvo: '6' } } });
    expect(g.log.some((e) => e.k === 'urso')).toBe(true);
    expect(g.s!.usado.raposa).toBe(true);
    tempo(g); tempo(g);
    expect(g.mortos).toEqual(['6']);
  });
  it('juiz pede segunda votação', () => {
    const g = mesa(['lobisomem', 'juiz'], 8);
    noite(g);
    tempo(g);
    jogar(g, 'votar', '1', '2', true);
    tempo(g);
    expect(g.fase).toBe('voto');
    expect(g.noite).toBe(1);
  });
  it('serva herda a carta sem revelar', () => {
    const g = mesa(['lobisomem', 'serva', 'vidente'], 8);
    noite(g);
    linchar(g, '2');
    expect(g.fase).toBe('serva');
    etapa(g, { '1': { assumir: true } });
    expect(g.mortos).toEqual(['2']);
    expect(g.revelados).toEqual({});
    expect(g.s!.papel['1']).toBe('vidente');
  });
  it('ladrão troca e ator usa poder emprestado', () => {
    const g = mesa(['lobisomem', 'ladrao', 'ator'], 8);
    g.s!.centro = ['vidente', 'aldeao'];
    g.s!.cartasAtor = ['vidente', 'protetor', 'raposa'];
    etapa(g, { '1': { carta: 0 }, '2': { carta: 1 } });
    expect(g.s!.papel['1']).toBe('vidente');
    expect(ver(g, '2').mim!.acao?.tipo).toBe('protetor');
  });
  it('incendiário salva a vítima e queima um lobo', () => {
    const g = mesa(['lobisomem', 'incendiario', 'lobisomem'], 8);
    noite(g, { poderes: { '1': { alvo: '3' } }, ...mata('3') });
    expect(g.mortos).toEqual(['2']);
  });
  it('cigana pergunta ao primeiro morto', () => {
    const g = mesa(['lobisomem', 'cigana'], 8);
    noite(g, mata('2'));
    tempo(g); tempo(g);
    noite(g, { poderes: { '1': { alvo: '3', pergunta: 0 } } });
    expect(jogar(g, 'responder', '3', true)).toBe(false);
    expect(jogar(g, 'responder', '2', true)).toBe(true);
  });
  it('menina espia um par com um lobo ou é apanhada', () => {
    let viu = 0, pega = 0;
    for (let i = 0; i < 60; i++) {
      const g = mesa(['lobisomem', 'menina']);
      expect(agir(g, '1', { espiar: true })).toBe(true);
      const v = ver(g, '1').mim!.visoes[0];
      if (v) { viu++; expect(v.ps).toContain('0'); } else { pega++; noite(g); expect(g.mortos).toContain('1'); }
    }
    expect(viu && pega).toBeTruthy();
  });
  it('xerife: voto duplo, desempate e sucessor', () => {
    const g = mesa(['lobisomem'], 6, { xerife: true });
    noite(g);
    for (const p of vivos(g)) jogar(g, 'votar', p, '1');
    expect(g.xerife).toBe('1');
    linchar(g, '1', '2');
    expect(g.pendente?.tipo).toBe('sucessor');
    tempo(g);
    expect(g.xerife).not.toBeNull();
  });
});

/** Jogada aleatória feita só com o que o jogador enxerga. */
function bot(g: G, p: string) {
  const v = ver(g, p), m = v.mim!;
  const um = <T,>(l: T[]) => l[Math.floor(rnd() * l.length)];
  if (g.pergunta?.morto === p && rnd() < 0.3) return jogar(g, 'responder', p, rnd() < 0.5);
  if (g.fase === 'voto' || g.fase === 'eleicao') return jogar(g, 'votar', p, um(vivos(v).filter((q) => q !== m.amante)), rnd() < 0.3);
  const a = m.acao;
  if (!a || rnd() < 0.2) return agir(g, p);
  const n = a.tipo === 'bode' || a.tipo === 'flautista' ? 1 + Math.floor(rnd() * a.n!) : a.n ?? 1;
  const alvos = random.Shuffle([...(a.alvos ?? [])]).slice(0, n);
  return agir(g, p, {
    alvo: a.tipo === 'lobos' && Object.values(m.escolhas)[0] ? Object.values(m.escolhas)[0] : alvos[0], alvos,
    carta: a.cartas ? Math.floor(rnd() * a.cartas.length) : undefined,
    lobo: rnd() < 0.5, espiar: true, infectar: true, assumir: true, pergunta: Math.floor(rnd() * 8),
    curar: !!a.podeCurar && rnd() < 0.5, matar: a.podeMatar && rnd() < 0.3 ? alvos[0] : undefined,
  });
}
function sorteada(n: number): Composicao {
  for (;;) {
    const c: Composicao = { lobisomem: 1 + Math.floor(rnd() * 2) };
    const sobra = rnd() < 0.3;
    let soma = c.lobisomem!;
    for (const x of random.Shuffle([...PAPEIS])) {
      const q = x.id === 'irmas' ? 2 : x.id === 'irmaos' ? 3 : 1;
      if (x.id !== 'lobisomem' && x.id !== 'aldeao' && (sobra || soma + q <= n) && rnd() < 0.45) { c[x.id as Id] = q; soma += q; }
    }
    if (!validar(n, c)) return c;
  }
}

describe('estresse', () => {
  it('partidas aleatórias sempre terminam e não vazam', () => {
    const fins = new Set<string>();
    let trocas = 0;
    for (let i = 0; i < 600; i++) {
      semente = i * 7919 + 1;
      const n = 6 + (i % 13);
      const g = novo(n, { papeis: sorteada(n), eventos: rnd() < 0.5, xerife: rnd() < 0.7, revelar: rnd() < 0.8 });
      jogar(g, 'comecar', '0');
      let passos = 0;
      while ((g.fase as string) !== 'fim' && passos++ < 6000) {
        if (rnd() < 0.03) tempo(g);
        else {
          const [p, eu] = random.Shuffle([...g.ordem]);
          const olha = passos % 7 === 0 && g.pergunta?.morto !== p && (g.fase === 'noite' || g.fase === 'serva') && !ver(g, eu).mim!.lobo;
          const antes = olha ? { m: marca(g), v: JSON.stringify({ ...ver(g, eu), agora: 0 }) } : null;
          const fez = bot(g, p);
          // Jogada que não fecha a etapa não muda nada na tela dos outros.
          if (fez && antes && marca(g) === antes.m) expect(JSON.stringify({ ...ver(g, eu), agora: 0 })).toBe(antes.v);
          if (!fez && rnd() < 0.02) tempo(g);
        }
        if (passos % 41 === 0 && (g.fase as string) !== 'fim') {
          const eu = random.Shuffle([...g.ordem])[0], v = ver(g, eu), texto = JSON.stringify(v);
          expect(v.s).toBeUndefined();
          expect(v.papeis).toBeUndefined();
          expect(ver(v, eu)).toBe(v);
          expect(texto).not.toContain('"virou"');
          // Trocar cartas que eu não conheço não muda nada na minha tela.
          const s = g.s!;
          const comum = (q: string) => q !== eu && !g.revelados[q] && !s.virou[q] && !LOBOS.includes(s.papel[q]) && !['irmas', 'irmaos', 'aldeaoHonesto', 'flautista'].includes(s.papel[q]);
          const [a, b] = random.Shuffle(g.ordem.filter(comum));
          if (a && b && !v.mim!.lobo && !v.mim!.familia.length) {
            const h = structuredClone(g);
            [h.s!.papel[a], h.s!.papel[b]] = [h.s!.papel[b], h.s!.papel[a]];
            expect({ ...ver(h, eu), agora: 0 }).toEqual({ ...v, agora: 0 });
            trocas++;
          }
          if (!g.cfg.revelar) expect(v.log.filter((e) => (e.k === 'morte' || e.k === 'doenca') && e.papel && !['aldeaoHonesto', 'bobo'].includes(e.papel))).toEqual([]);
        }
      }
      expect(g.fase, `partida ${i} ${JSON.stringify(g.cfg.papeis)}`).toBe('fim');
      fins.add(g.vencedor!);
    }
    expect(trocas).toBeGreaterThan(100);
    expect([...fins]).toEqual(expect.arrayContaining(['vila', 'lobos', 'apaixonados', 'flautista', 'anjo']));
  }, 120000);
  it('ninguém joga: só o relógio leva ao fim', () => {
    for (let i = 0; i < 100; i++) {
      const n = 6 + (i % 13);
      const g = novo(n, { papeis: sorteada(n), eventos: true });
      jogar(g, 'comecar', '0');
      let k = 0;
      while (g.fase !== 'fim' && k++ < 2000) expect(tempo(g)).toBe(true);
      expect(g.fase).toBe('fim');
    }
  });
  it('jogadas malformadas não quebram nem mudam o estado', () => {
    const lixo = [undefined, null, 0, -1, 1.5, '', 'x', '__proto__', true, [], {}, { alvo: {} }, { alvos: 'ab' }, { alvos: ['0', '0'] }, { carta: 9 }, { matar: 'z' }, { pergunta: 99, alvo: 'z' }];
    for (let i = 0; i < 200; i++) {
      semente = i + 5;
      const n = 6 + (i % 13);
      const g = novo(n, { papeis: sorteada(n) });
      expect(agir(g, '0', {})).toBe(false);
      jogar(g, 'comecar', '0');
      for (let k = 0; k < 150 && g.fase !== 'fim'; k++) {
        const p = random.Shuffle([...g.ordem, '99', 'toString'])[0];
        const nome = random.Shuffle(['votar', 'responder', 'comecar', 'tempo', 'agir'])[0];
        const antes = JSON.stringify(g);
        // `agir` sem argumento é a fachada, que vale.
        const x = random.Shuffle(lixo.slice(2))[0];
        // `agir` recebe (x, marca): com lixo no lugar da marca também recusa.
        // O primeiro morto pode de fato responder à Cigana.
        if (nome === 'responder' && x === true) continue;
        expect(jogar(g, nome, p, x, x), `${nome} ${JSON.stringify(x)}`).toBe(false);
        expect(JSON.stringify(g)).toBe(antes);
        if (k % 3 === 0) tempo(g);
      }
    }
  });
});
