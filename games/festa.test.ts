import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { argsNoLog, cena, malformados, mesa } from './_teste/util';
import { chave, quase } from './festa';
import { PALAVRAS } from './palavras';
import { canetaDe } from './impostor/game';
import { ImpostorGame } from './impostor/game';
import { PARES } from './impostor/pares';
import { StopGame } from './stop/game';
import { EloGame, TOTAL, erroDica } from './elo/game';
import { PALAVRAS_ELO } from './elo/palavras';
import { RabiscoGame } from './rabisco/game';
import { BRANCO, Folha, LARG, MAX_BALDES, balde, codificar, decodificar, figura, pedacoOk } from './rabisco/traco';

beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'], now: 1_000_000 }); });
afterEach(() => { vi.useRealTimers(); });
const passar = (s: number) => vi.setSystemTime(Date.now() + s * 1000);

describe('apoio', () => {
  it('compara palavras sem acento e reconhece uma letra de diferença', () => {
    expect(chave('Guarda-Chuva')).toBe('guardachuva');
    expect(quase('elefamte', 'elefante')).toBe(true);
    expect(quase('elefant', 'elefante')).toBe(true);
    expect(quase('elefante', 'elefante')).toBe(false);
    expect(quase('uva', 'ova')).toBe(false);
    expect(quase('girafa', 'cachorro')).toBe(false);
  });
  it('listas sem repetição', () => {
    for (const l of [PALAVRAS, PALAVRAS_ELO]) expect(l.filter((w, i) => l.findIndex((x) => chave(x) === chave(w)) !== i)).toEqual([]);
  });
  it.each([['impostor', ImpostorGame, 3], ['stop', StopGame, 2], ['elo', EloGame, 4], ['rabisco', RabiscoGame, 3]] as const)('%s: argumentos malformados não lançam exceção, nem na sala nem jogando', (_n, g, n) => {
    expect(malformados(g, n, 's', { rodadas: 'x', segundos: null, categorias: '__proto__' })).toEqual([]);
    const m = mesa(g, n, 's');
    const s = m.mover(m.inicial, '0', ['comecar']).s;
    for (const nome of Object.keys(g.moves!)) for (const a of [undefined, null, -1, 99, 'toString', '__proto__', {}, []]) expect(() => m.mover(s, '0', [nome, a, a])).not.toThrow();
  });
});

describe('impostor', () => {
  const ateVoto = (n = 4) => {
    const c = cena(ImpostorGame, n, undefined, { rodadas: 1, voltas: 1 });
    expect(c.j('0', 'comecar')).toBe(true);
    c.G.ordem.forEach((p: string, i: number) => expect(c.j(p, 'dica', `dica${i}`)).toBe(true));
    return { c, imp: c.G.impostores[0] as string, civis: (c.G.ordem as string[]).filter((p) => !c.G.impostores.includes(p)) };
  };
  it('esconde a palavra do impostor e o impostor da mesa', () => {
    const { c, imp, civis } = ateVoto();
    const ver = (p: string | null) => ImpostorGame.playerView!({ G: c.G, ctx: c.ctx, playerID: p });
    expect(ver(imp).palavra).toBeNull();
    expect(ver(imp).impostores).toEqual([imp]);
    expect(ver(civis[0]).palavra).toBe(c.G.palavra);
    expect(ver(civis[0]).impostores).toEqual([]);
    expect(ver(null).palavra).toBeNull();
    // O navegador aplica a visão de novo sobre o que já veio filtrado.
    for (const p of [imp, civis[0]]) expect(ImpostorGame.playerView!({ G: ver(p), ctx: c.ctx, playerID: p })).toEqual(ver(p));
    expect(argsNoLog(ImpostorGame, { ...mesa(ImpostorGame, 4, 'x').inicial, G: c.G, ctx: c.ctx }, civis[0], ['votar', imp], civis[1])).toBeNull();
  });
  it('pego, chute errado: a mesa pontua', () => {
    const { c, imp, civis } = ateVoto();
    civis.forEach((p) => c.j(p, 'votar', imp));
    expect(c.G.fase).toBe('voto');
    c.j(imp, 'votar', civis[0]);
    expect(c.G.fase).toBe('chute');
    expect(c.j(civis[0], 'chutar', 'x')).toBe(false);
    c.j(imp, 'chutar', 'zzzzzz');
    expect(c.G.desfecho).toBe('pego');
    expect(civis.map((p) => c.G.pontos[p])).toEqual(civis.map(() => 2));
    c.j('0', 'proxima');
    expect(c.ctx.gameover.vencedores.sort()).toEqual([...civis].sort());
  });
  it('empate deixa escapar; o tempo só vale depois de acabar', () => {
    const { c, imp } = ateVoto();
    expect(c.j('0', 'tempo')).toBe(false);
    passar(61);
    expect(c.j('0', 'tempo')).toBe(true);
    expect(c.G.desfecho).toBe('escapou');
    expect(c.G.pontos[imp]).toBe(3);
  });
  it('palavra parecida: ninguém descobre quem é o impostor, nem ele', () => {
    const c = cena(ImpostorGame, 4, undefined, { modo: 'palavra', assunto: 'geral', voltas: 1, rodadas: 20 });
    c.j('0', 'comecar');
    const imp = c.G.impostores[0], civil = c.G.ordem.find((p: string) => p !== imp);
    const ver = (p: string | null) => ImpostorGame.playerView!({ G: c.G, ctx: c.ctx, playerID: p });
    expect(PARES.some((l) => l.includes(c.G.palavra) && l.includes(c.G.parecida))).toBe(true);
    expect([ver(imp).palavra, ver(civil).palavra, ver(null).palavra]).toEqual([c.G.parecida, c.G.palavra, null]);
    // Fora a palavra e a hora, a visão dos dois é igual: nada denuncia o impostor.
    expect({ ...ver(imp), palavra: 0 }).toEqual({ ...ver(civil), palavra: 0 });
    expect(ImpostorGame.playerView!({ G: ver(imp), ctx: c.ctx, playerID: imp })).toEqual(ver(imp));
    c.G.ordem.forEach((p: string, i: number) => c.j(p, 'dica', `d${i}`));
    passar(61); c.j('0', 'tempo');
    expect(ver(civil).parecida).toBe(c.G.parecida);
    for (let k = 1; k < 20; k++) { c.j('0', 'proxima'); while (c.G.fase !== 'resultado') { passar(61); c.j('0', 'tempo'); } }
    c.j('0', 'proxima');
    expect(c.G.fase).toBe('fim');
  });
  it('pares: duas palavras diferentes, sem repetir par', () => {
    for (const l of PARES) { expect(l).toHaveLength(2); expect(chave(l[0])).not.toBe(chave(l[1])); }
    expect(new Set(PARES.map((l) => [...l].sort().join())).size).toBe(PARES.length);
  });
  it('impostores são sempre minoria', () => {
    for (const [n, q] of [[3, 1], [4, 1], [5, 2], [7, 3], [12, 3]]) expect(cena(ImpostorGame, n, undefined, { impostores: 3 }).G.qtd).toBe(q);
  });
});

describe('stop', () => {
  const preencher = (c: ReturnType<typeof cena>, p: string, suf: string) => c.G.categorias.forEach((_: string, i: number) => c.j(p, 'escrever', i, `${c.G.letra}${suf}${i}`));
  it('partida: stop, conferência, recusa e pontos', () => {
    const c = cena(StopGame, 3, undefined, { rodadas: 1, categorias: 'rapido' });
    c.j('0', 'comecar');
    expect(c.j('0', 'parar')).toBe(false);
    preencher(c, '0', 'a'); preencher(c, '1', 'a');
    c.j('2', 'escrever', 0, `${c.G.letra}b`);
    const v = StopGame.playerView!({ G: c.G, ctx: c.ctx, playerID: '2' });
    expect(v.respostas['0'].join('')).toBe('');
    expect(v.sorteio).toEqual([]);
    expect(c.j('0', 'parar')).toBe(true);
    passar(6);
    c.j('2', 'tempo');
    expect(c.G.fase).toBe('votar');
    expect(StopGame.playerView!({ G: c.G, ctx: c.ctx, playerID: '2' }).respostas['0'].filter(Boolean)).toHaveLength(1);
    c.j('0', 'contestar', '2');
    c.j('1', 'contestar', '2');
    for (const p of ['0', '1', '2']) c.j(p, 'pronto', 0);
    expect([c.G.notas['0'], c.G.notas['1'], c.G.notas['2']]).toEqual([[5], [5], [0]]);
    expect(c.j('0', 'pronto', 0)).toBe(false);
    for (let k = 1; k < 5; k++) { passar(31); c.j('0', 'tempo'); }
    expect(c.G.fase).toBe('placar');
    c.j('0', 'proxima');
    expect(c.ctx.gameover.vencedores).toEqual(['0', '1']);
  });
  it('temas escolhidos e criados: limpa, tira repetido e limita', () => {
    const cats = (categorias: unknown) => cena(StopGame, 2, undefined, { categorias }).G.categorias;
    expect(cats(['Animal', ' animal ', 'Coisa de  vó', 5, null, ''])).toEqual(['Animal', 'Coisa de vó']);
    expect(cats(Array.from({ length: 40 }, (_, i) => `t${i}`))).toHaveLength(12);
    for (const x of [['Só um'], [], {}, 7, 'toString']) expect(cats(x)).toHaveLength(8);
  });
  it('só uma resposta vale 15', () => {
    const c = cena(StopGame, 2, undefined, { categorias: 'rapido' });
    c.j('0', 'comecar'); preencher(c, '0', 'a'); passar(91); c.j('0', 'tempo'); c.j('0', 'pronto', 0); c.j('1', 'pronto', 0);
    expect(c.G.notas['0']).toEqual([15]);
  });
});

describe('elo', () => {
  const comeco = () => { const c = cena(EloGame, 4); expect(c.j('0', 'comecar')).toBe(true); return c; };
  const abrir = (c: ReturnType<typeof cena>, p: string, i: number) => { c.j(p, 'marcar', i); return c.j(p, 'abrir', i); };
  const da = (c: ReturnType<typeof cena>, cor: string) => c.G.cartas.findIndex((x: any) => x.cor === cor && !x.aberta);
  it('estado inicial não entrega cores; só guias veem', () => {
    expect(mesa(EloGame, 4, 's').inicial.G.cartas.every((x: any) => x.cor === null)).toBe(true);
    const c = comeco();
    expect(c.G.cartas).toHaveLength(TOTAL);
    const cores = (p: string | null) => EloGame.playerView!({ G: c.G, ctx: c.ctx, playerID: p }).cartas.filter((x: any) => x.cor).length;
    expect([cores('0'), cores('1'), cores('2'), cores(null)]).toEqual([24, 24, 0, 0]);
  });
  it('dica inválida, acerto continua, erro passa a vez', () => {
    const c = comeco();
    expect(erroDica(c.G, c.G.cartas[0].t)).toBeTruthy();
    expect(c.j('0', 'dica', c.G.cartas[0].t, 2)).toBe(false);
    expect(c.j('0', 'dica', 'duas palavras', 2)).toBe(false);
    expect(c.j('0', 'dica', 'xyzwk', 2)).toBe(true);
    expect(c.j('2', 'abrir', 0)).toBe(false);
    expect(abrir(c, '0', da(c, 'sol'))).toBe(false);
    expect(abrir(c, '2', da(c, 'sol'))).toBe(true);
    expect(c.G.vez).toBe('sol');
    abrir(c, '2', da(c, 'nada'));
    expect([c.G.vez, c.G.fase]).toEqual(['lua', 'dica']);
  });
  it('Eclipse perde na hora; achar todas vence', () => {
    const c = comeco();
    c.j('0', 'dica', 'xyzwk', 1); abrir(c, '2', da(c, 'eclipse'));
    expect(c.ctx.gameover.vencedores).toEqual(['1', '3']);
    const d = comeco();
    d.j('0', 'dica', 'xyzwk', 8);
    for (let k = 0; k < 8; k++) abrir(d, '2', da(d, 'sol'));
    expect(d.ctx.gameover.vencedores).toEqual(['0', '2']);
  });
  it('troca de equipe repassa o guia e exige 2 por equipe', () => {
    const c = cena(EloGame, 4);
    c.j('0', 'trocarTime');
    expect(c.G.guias.sol).toBe('2');
    expect(c.j('0', 'comecar')).toBe(false);
  });
});

describe('rabisco', () => {
  it('traço vai e volta', () => {
    const s = codificar(true, 2, 1, [[0, 0], [1000, 750], [-5, 900]]);
    expect(pedacoOk(s)).toBe(true);
    expect(decodificar(s).pts).toEqual([[0, 0], [1000, 750], [0, 750]]);
    for (const x of ['', 'n00', 'x00aaaa', 'n09aaaa', 'n00aaa', `n00${'aaaa'.repeat(121)}`]) expect(pedacoOk(x)).toBe(false);
  });
  it('figuras e balde: formato, pintura e limites', () => {
    const r = figura('r', 2, 0, [100, 100], [300, 300]);
    for (const x of [r, figura('R', 0, 2, [0, 0], [9, 9]), figura('l', 0, 0, [0, 0], [9, 9]), figura('E', 0, 0, [0, 0], [9, 9]), balde(3, [5, 5])]) expect(pedacoOk(x)).toBe(true);
    for (const x of ['b00', 'b01aaaa', 'b00aaaaaaaa', 'l00aaaa', 'r00aaaaaaaaaaaa', 'q00aaaa', 'e03aaaaaaaa', null, {}]) expect(pedacoOk(x)).toBe(false);
    const f = new Folha(), em = (x: number, y: number) => f.px[y * LARG + x];
    f.aplicar(r); f.aplicar(balde(3, [200, 200]));
    expect([em(200, 200), em(100, 200), em(50, 50)]).toEqual([3, 2, BRANCO]);
    f.aplicar(balde(4, [999, 749]));
    expect([em(0, 0), em(200, 200)]).toEqual([4, 3]);
    f.limpar(); f.aplicar(figura('e', 2, 0, [100, 100], [300, 300])); f.aplicar(balde(3, [200, 200]));
    expect([em(200, 200), em(105, 105)]).toEqual([3, BRANCO]);
    f.limpar(); f.aplicar(codificar(true, 0, 0, [[10, 10]])); f.aplicar(codificar(false, 0, 0, [[50, 10]]));
    expect(em(30, 10)).toBe(0);
  });
  it('desfazer tira uma figura por vez e o balde tem limite', () => {
    const c = cena(RabiscoGame, 3, undefined, { voltas: 1 });
    c.j('0', 'comecar'); c.j('0', 'escolher', 0);
    c.j('0', 'traco', codificar(true, 0, 0, [[1, 1]]));
    c.j('0', 'traco', figura('r', 0, 0, [1, 1], [9, 9]));
    c.j('0', 'desfazer');
    expect(Object.values(c.G.tracos)).toHaveLength(1);
    for (let i = 0; i < MAX_BALDES; i++) expect(c.j('0', 'traco', balde(2, [5, 5]))).toBe(true);
    expect(c.j('0', 'traco', balde(2, [5, 5]))).toBe(false);
    expect(c.j('1', 'traco', balde(2, [5, 5]))).toBe(false);
    expect(c.j('0', 'traco', 'b00zz')).toBe(false);
    c.j('0', 'limpar');
    expect(c.G.tracos).toEqual({});
  });
  it('partida: esconde a palavra, letras, quase, acertos e fim', () => {
    const c = cena(RabiscoGame, 3, undefined, { voltas: 1 });
    c.j('0', 'comecar');
    const ver = (p: string | null) => RabiscoGame.playerView!({ G: c.G, ctx: c.ctx, playerID: p });
    expect(ver('1').opcoes).toEqual([]);
    expect(c.j('1', 'escolher', 0)).toBe(false);
    c.j('0', 'escolher', 0);
    const w = c.G.palavra as string;
    expect([ver('0').palavra, ver('1').palavra, ver(null).palavra]).toEqual([w, null, null]);
    const t = codificar(true, 0, 0, [[1, 1], [9, 9]]);
    expect(c.j('1', 'traco', t)).toBe(false);
    c.j('0', 'traco', t); c.j('0', 'traco', `c${t.slice(1)}`); c.j('0', 'traco', t);
    c.j('0', 'desfazer');
    expect(Object.keys(c.G.tracos)).toHaveLength(2);
    c.j('0', 'desfazer');
    expect(c.G.tracos).toEqual({});
    c.j('1', 'palpitar', 'zzzz');
    expect(c.G.palpites).toEqual([{ p: '1', t: 'zzzz' }]);
    expect(c.j('0', 'palpitar', w)).toBe(false);
    c.j('1', 'palpitar', w.toUpperCase());
    expect(c.G.pontos['1']).toBe(100);
    expect(ver('1').palavra).toBe(w);
    passar(46);
    expect(c.j('2', 'tempo')).toBe(true);
    expect(c.G.fase).toBe('desenhar');
    c.j('2', 'palpitar', w);
    expect(c.G.pontos['2']).toBeLessThan(80);
    expect([c.G.fase, c.G.pontos['0']]).toEqual(['revelar', 100]);
    for (let k = 0; k < 2; k++) { c.j('0', 'proxima'); passar(21); c.j('0', 'tempo'); passar(91); c.j('0', 'tempo'); }
    c.j('0', 'proxima');
    expect(c.ctx.gameover.vencedores).toEqual(['0', '1']); // 100 do artista e 100 de quem acertou na hora
  });
});

describe('impostor: modo desenho', () => {
  it('cada um desenha o seu; o impostor só vê as primeiras letras; depois todos veem tudo', () => {
    const c = cena(ImpostorGame, 3, undefined, { modo: 'desenho', rodadas: 1 });
    c.j('0', 'comecar');
    expect(c.G.fase).toBe('desenho');
    const imp = c.G.impostores[0] as string;
    const [a, b] = c.G.ordem.filter((p: string) => p !== imp);
    const t = codificar(true, 0, 0, [[1, 1]]);
    expect(c.j(a, 'traco', t)).toBe(true);
    expect(c.j(b, 'traco', t)).toBe(true);
    const ver = (p: string) => ImpostorGame.playerView!({ G: c.G, ctx: c.ctx, playerID: p });
    expect(ver(imp).palavra).toBeNull();
    expect(c.G.palavra.toUpperCase().startsWith(ver(imp).inicio!)).toBe(true);
    expect(ver(a).inicio).toBeNull();
    expect(Object.keys(ver(a).desenhos)).toEqual([a]);
    // O impostor acompanha os desenhos dos outros ao vivo.
    expect(Object.keys(ver(imp).desenhos).sort()).toEqual([a, b].sort());
    for (const p of c.G.ordem) expect(c.j(p, 'pronto')).toBe(true);
    expect(c.G.fase).toBe('voto');
    expect(c.j(a, 'traco', t)).toBe(false);
    expect(Object.keys(ver(imp).desenhos).sort()).toEqual([a, b].sort());
  });
});

describe('impostor: um traço por vez', () => {
  it('só o jogador da vez risca, um traço com a própria cor; no fim das voltas vem o voto', () => {
    const c = cena(ImpostorGame, 3, undefined, { modo: 'traco', rodadas: 1, voltas: 1 });
    c.j('0', 'comecar');
    expect(c.G.fase).toBe('traco');
    const imp = c.G.impostores[0] as string;
    const pedaco = (p: string, novo = true) => { const { cor, esp } = canetaDe(p); return codificar(novo, cor, esp, [[1, 1]]); };
    const [a, b] = c.G.ordem as string[];
    const ver = ImpostorGame.playerView!({ G: c.G, ctx: c.ctx, playerID: imp });
    expect(ver.palavra).toBeNull();
    expect(ver.categoria).not.toBe('');
    expect(c.j(b, 'traco', pedaco(b))).toBe(false);
    expect(c.j(a, 'passar')).toBe(false);
    expect(c.j(a, 'traco', pedaco(b))).toBe(false);
    expect(c.j(a, 'traco', pedaco(a))).toBe(true);
    expect(c.j(a, 'traco', pedaco(a))).toBe(false);
    expect(c.j(a, 'traco', pedaco(a, false))).toBe(true);
    expect(c.j(a, 'desfazer')).toBe(true);
    expect(c.G.desenhos[a]).toEqual({});
    for (const p of c.G.ordem as string[]) {
      expect(c.j(p, 'traco', pedaco(p))).toBe(true);
      expect(c.j(p, 'passar')).toBe(true);
    }
    expect(c.G.fase).toBe('voto');
  });
});

describe('impostor: desenho extremo', () => {
  it('o impostor recebe metade da cena e acerta com a outra', () => {
    const c = cena(ImpostorGame, 3, undefined, { modo: 'extremo', rodadas: 1 });
    c.j('0', 'comecar');
    expect(c.G.fase).toBe('desenho');
    const imp = c.G.impostores[0] as string;
    const ver = ImpostorGame.playerView!({ G: c.G, ctx: c.ctx, playerID: imp });
    expect(ver.palavra).toBeNull();
    expect(ver.oculta).toBeNull();
    expect(ver.inicio).toContain('???');
    expect(ver.inicio).not.toContain(c.G.oculta);
    for (const p of c.G.ordem) c.j(p, 'pronto');
    for (const p of c.G.ordem as string[]) c.j(p, 'votar', p === imp ? c.G.ordem.find((x: string) => x !== imp) : imp);
    expect(c.G.fase).toBe('chute');
    const certa = c.G.oculta.split(' ').pop();
    expect(c.j(imp, 'chutar', certa)).toBe(true);
    expect(c.G.desfecho).toBe('adivinhou');
  });
});

describe('impostor: chute no extremo', () => {
  it('uma lista de palpites com o certo no meio não vale', () => {
    const c = cena(ImpostorGame, 3, undefined, { modo: 'extremo', rodadas: 1 });
    c.j('0', 'comecar');
    const imp = c.G.impostores[0] as string;
    for (const p of c.G.ordem) c.j(p, 'pronto');
    for (const p of c.G.ordem as string[]) c.j(p, 'votar', p === imp ? c.G.ordem.find((x: string) => x !== imp) : imp);
    expect(c.j(imp, 'chutar', `xis ${c.G.oculta.split(' ').pop()} zebra`)).toBe(true);
    expect(c.G.desfecho).toBe('pego');
  });
});
