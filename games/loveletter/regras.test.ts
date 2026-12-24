// Fonte: docs/loveletter.md e o texto das cartas (cartas.ts), que vem do manual AEG.
import { describe, it, expect } from 'vitest';
import { LoveLetterGame, type Id } from './game';
import { cartasDoBaralho, copias, fichasParaVencer, numeros } from './cartas';
import { cena } from '../_teste/util';

interface Cena { maos: Id[][]; baralho?: Id[]; queimada?: Id | null; extra?: (G: any) => void }
/** Vez do jogador 0 (mao de 2 cartas). O baralho e comprado do fim para o comeco. */
function mesa({ maos, baralho = ['guarda', 'guarda', 'guarda'], queimada = 'padre', extra }: Cena) {
  return cena(LoveLetterGame, maos.length, (G) => {
    maos.forEach((m, i) => { G.mao[String(i)] = [...m]; G.descarte[String(i)] = []; });
    G.baralho = [...baralho];
    G.queimada = queimada;
    G.vez = '0';
    extra?.(G);
  });
}
const alvo = (a: string, numero?: number) => ({ alvos: [a], numero });

describe('love letter: preparo', () => {
  it.each([[2, 16], [4, 16], [5, 32], [8, 32]])('%i jogadores: %i cartas', (n, total) => {
    expect(cartasDoBaralho(n).reduce((s, id) => s + copias(id, n), 0)).toBe(total);
  });
  it('"Fichas para vencer: 2=7, 3=5, 4+=4"', () => expect([2, 3, 4, 8].map(fichasParaVencer)).toEqual([7, 5, 4, 4]));
  it('"retira 1 carta fechada (2 jogadores: mais 3 abertas)"', () => {
    const t = cena(LoveLetterGame, 2);
    expect([t.G.abertas.length, t.G.queimada !== null, t.G.mao['0'].length, t.G.mao['1'].length, t.G.baralho.length]).toEqual([3, true, 2, 1, 9]);
    expect(cena(LoveLetterGame, 3).G.abertas).toEqual([]);
  });
});

describe('love letter: cartas', () => {
  it('Guarda acerta e elimina; nao pode dizer 1', () => {
    expect(numeros(4)).not.toContain(1);
    const t = mesa({ maos: [['guarda', 'aia'], ['barao'], ['rei']] });
    expect(t.j('0', 'jogar', 'guarda', alvo('1', 1))).toBe(false);
    expect(t.j('0', 'jogar', 'guarda', alvo('1', 3))).toBe(true);
    expect(t.G.fora['1']).toBe(true);
    expect(t.G.descarte['1']).toEqual(['barao']);
    expect(t.ctx.currentPlayer).toBe('2');
  });
  it('Assassino: quem jogou o Guarda sai; o alvo troca o Assassino', () => {
    const t = mesa({ maos: [['guarda', 'aia'], ['assassino'], ['rei'], ['padre'], ['barao']] });
    expect(t.j('0', 'jogar', 'guarda', alvo('1', 4))).toBe(true);
    expect([t.G.fora['0'], t.G.fora['1'], t.G.mao['1'].length, t.G.descarte['1'][0]]).toEqual([true, false, 2, 'assassino']); // 2: ja comecou o turno dele
  });
  it('Padre: so quem jogou ve a carta', () => {
    const t = mesa({ maos: [['padre', 'aia'], ['rei'], ['barao']] });
    t.j('0', 'jogar', 'padre', alvo('1'));
    expect(t.G.segredos['0'].at(-1)).toMatchObject({ alvo: '1', carta: 'rei' });
    expect(t.G.segredos['2']).toEqual([]);
  });
  it.each([['rei', 'padre', '1'], ['padre', 'rei', '0'], ['padre', 'padre', null]] as const)('Barao: %s contra %s', (meu, dele, sai) => {
    const t = mesa({ maos: [['barao', meu], [dele], ['aia']] });
    t.j('0', 'jogar', 'barao', alvo('1'));
    expect(['0', '1'].filter((p) => t.G.fora[p])).toEqual(sai ? [sai] : []);
  });
  it('Rainha Viuva: o MAIOR valor sai', () => {
    const t = mesa({ maos: [['rainha', 'padre'], ['rei'], ['aia'], ['guarda'], ['guarda']] });
    t.j('0', 'jogar', 'rainha', alvo('1'));
    expect([t.G.fora['0'], t.G.fora['1']]).toEqual([false, true]);
  });
  it('"Aia protege até o próximo turno" e a protecao cai', () => {
    const t = mesa({ maos: [['aia', 'rei'], ['guarda'], ['padre']], baralho: ['guarda', 'guarda', 'barao', 'aia'] });
    t.j('0', 'jogar', 'aia');
    expect(t.j('1', 'jogar', 'guarda', alvo('0', 6))).toBe(false);
    expect(t.j('1', 'jogar', 'guarda', alvo('2', 3))).toBe(true);
    t.j('2', 'jogar', t.G.mao['2'][1], t.G.mao['2'][1] === 'guarda' ? alvo('1', 9) : alvo('1'));
    expect(t.G.protegido['0']).toBe(false);
  });
  it('"Sem alvo possível, carta sem efeito"', () => {
    const t = mesa({ maos: [['guarda', 'rei'], ['padre'], ['aia']], extra: (G) => { G.protegido['1'] = true; G.protegido['2'] = true; } });
    expect(t.j('0', 'jogar', 'guarda', alvo('1', 2))).toBe(false);
    expect(t.j('0', 'jogar', 'guarda')).toBe(true);
    expect(t.G.fora['1']).toBe(false);
  });
  it('"Príncipe: em si mesmo" quando todos estao protegidos', () => {
    const t = mesa({ maos: [['principe', 'padre'], ['rei'], ['aia']], extra: (G) => { G.protegido['1'] = true; G.protegido['2'] = true; } });
    expect(t.j('0', 'jogar', 'principe')).toBe(false);
    expect(t.j('0', 'jogar', 'principe', alvo('0'))).toBe(true);
    expect(t.G.descarte['0']).toEqual(['principe', 'padre']);
  });
  it.each(['rei', 'principe'] as const)('"Condessa obrigatória com %s"', (outra) => {
    const t = mesa({ maos: [['condessa', outra], ['padre'], ['aia']] });
    expect(t.j('0', 'jogar', outra, alvo('1'))).toBe(false);
    expect(t.j('0', 'jogar', 'condessa')).toBe(true);
  });
  it('Princesa descartada (pelo Principe) elimina', () => {
    const t = mesa({ maos: [['principe', 'padre'], ['princesa'], ['aia']] });
    t.j('0', 'jogar', 'principe', alvo('1'));
    expect(t.G.fora['1']).toBe(true);
    expect(t.G.mao['1']).toEqual([]);
  });
  it('Principe com o baralho vazio usa a carta removida', () => {
    const t = mesa({ maos: [['principe', 'guarda'], ['padre'], ['aia']], baralho: [], queimada: 'rei' });
    t.j('0', 'jogar', 'principe', alvo('1'));
    expect([t.G.etapa, t.G.mao['1'], t.G.ganhadores]).toEqual(['fim', ['rei'], ['1']]);
  });
  it('Rei troca as maos', () => {
    const t = mesa({ maos: [['rei', 'padre'], ['barao'], ['aia']] });
    t.j('0', 'jogar', 'rei', alvo('1'));
    expect([t.G.mao['0'], t.G.mao['1'].includes('padre')]).toEqual([['barao'], true]);
  });
  it('Cardeal: dois jogadores trocam e quem jogou olha uma', () => {
    const t = mesa({ maos: [['cardeal', 'guarda'], ['padre'], ['rei'], ['aia'], ['barao']] });
    expect(t.j('0', 'jogar', 'cardeal', { alvos: ['1', '2'], ver: '3' })).toBe(false);
    expect(t.j('0', 'jogar', 'cardeal', { alvos: ['1', '2'], ver: '2' })).toBe(true);
    expect([t.G.mao['1'][0], t.G.mao['2'].includes('padre')]).toEqual(['rei', true]);
    expect(t.G.segredos['0'].at(-1)).toMatchObject({ alvo: '2', carta: 'padre' });
  });
  it('Bajulador: a proxima carta que escolhe alguem tem de incluir o marcado', () => {
    const t = mesa({ maos: [['bajulador', 'aia'], ['guarda'], ['padre'], ['rei'], ['barao']], baralho: ['guarda', 'guarda', 'aia'] });
    t.j('0', 'jogar', 'bajulador', alvo('2'));
    expect(t.j('1', 'jogar', 'guarda', alvo('3', 6))).toBe(false);
    expect(t.j('1', 'jogar', 'guarda', alvo('2', 2))).toBe(true);
    expect(t.G.fora['2']).toBe(true);
  });
  it('Bispo acerta: ficha e o alvo pode trocar de carta', () => {
    const t = mesa({ maos: [['bispo', 'aia'], ['rei'], ['padre'], ['guarda'], ['barao']] });
    t.j('0', 'jogar', 'bispo', alvo('1', 6));
    expect([t.G.fichas['0'], t.G.etapa, t.ctx.currentPlayer]).toEqual([1, 'bispo', '1']);
    expect(t.j('2', 'responderBispo', true)).toBe(false);
    expect(t.j('1', 'responderBispo', true)).toBe(true);
    expect(t.G.descarte['1']).toEqual(['rei']);
  });
});

describe('love letter: fim de rodada e de jogo', () => {
  /** 0 joga a Aia e, sem baralho, a rodada acaba. */
  const fim = (maos: Id[][], extra?: (G: any) => void) => {
    const t = mesa({ maos: [['aia', maos[0][0]], ...maos.slice(1)], baralho: [], extra });
    expect(t.j('0', 'jogar', 'aia')).toBe(true);
    return t;
  };
  it('"baralho vazio (maior valor"', () => expect(fim([['rei'], ['padre'], ['barao']]).G.ganhadores).toEqual(['0']));
  it('"empate = soma do descarte"', () => {
    expect(fim([['rei'], ['rei'], ['padre']], (G) => { G.descarte['1'] = ['principe']; }).G.ganhadores).toEqual(['1']);
  });
  it('"ainda empate = todos vencem"', () => {
    const t = fim([['rei'], ['rei'], ['padre']], (G) => { G.descarte['1'] = ['aia']; });
    expect(t.G.ganhadores).toEqual(['0', '1']);
    expect([t.G.fichas['0'], t.G.fichas['1']]).toEqual([1, 1]);
  });
  it('Conde soma 1', () => expect(fim([['rei'], ['rei'], ['padre']], (G) => { G.descarte['1'] = ['conde']; G.descarte['0'] = ['rei']; }).G.ganhadores).toEqual(['1']));
  it('"Bispo perde para a Princesa no fim"', () => expect(fim([['bispo'], ['princesa'], ['guarda'], ['guarda'], ['guarda']]).G.ganhadores).toEqual(['1']));
  it('Bufao: ganha ficha se o escolhido vencer a rodada', () => {
    const t = fim([['rei'], ['padre'], ['barao']], (G) => { G.bufao = { de: '2', alvo: '0' }; });
    expect([t.G.fichas['0'], t.G.fichas['2']]).toEqual([1, 1]);
  });
  it('Comandante no descarte: ficha ao sair; na mao nao conta (interpretacao do doc)', () => {
    const t = mesa({ maos: [['guarda', 'aia'], ['padre'], ['rei'], ['barao'], ['aia']], extra: (G) => { G.descarte['1'] = ['comandante']; } });
    t.j('0', 'jogar', 'guarda', alvo('1', 2));
    expect(t.G.fichas['1']).toBe(1);
    const u = mesa({ maos: [['guarda', 'aia'], ['comandante'], ['rei'], ['barao'], ['aia']] });
    u.j('0', 'jogar', 'guarda', alvo('1', 6));
    expect(u.G.fichas['1']).toBe(0);
  });
  it('quem vence a rodada comeca a proxima', () => {
    const t = fim([['padre'], ['rei'], ['barao']]);
    expect(t.j('0', 'continuar')).toBe(false);
    expect(t.j('1', 'continuar')).toBe(true);
    expect([t.G.vez, t.G.rodada, t.G.mao['1'].length]).toEqual(['1', 2, 2]);
  });
  it('atingir o objetivo encerra o jogo', () => {
    const t = fim([['rei'], ['padre'], ['barao']], (G) => { G.fichas['0'] = 4; });
    expect(t.ctx.gameover).toMatchObject({ winner: '0' });
  });
  it('"Comandante/Bispo/Bufão podem vencer o jogo fora de rodada" (Bispo)', () => {
    const t = mesa({ maos: [['bispo', 'aia'], ['rei'], ['padre']], extra: (G) => { G.fichas['0'] = 4; } });
    t.j('0', 'jogar', 'bispo', alvo('1', 6));
    expect(t.ctx.gameover).toMatchObject({ winner: '0' });
  });
  it('"Empate no objetivo: rodada extra só entre os empatados"', () => {
    const t = fim([['rei'], ['rei'], ['padre']], (G) => { G.fichas['0'] = 4; G.fichas['1'] = 4; G.descarte['1'] = ['aia']; });
    expect([t.ctx.gameover, t.G.desempate]).toEqual([undefined, ['0', '1']]);
    expect(t.j(t.G.vez, 'continuar')).toBe(true);
    expect([t.G.fora['2'], t.G.mao['2']]).toEqual([true, []]);
  });
  // DIFERENCA (caso raro) codigo x doc: se a eliminacao que da a ficha do Comandante tambem encerra a rodada e o
  // sobrevivente chega ao objetivo, o codigo abre desempate em vez de dar o jogo a quem ja tinha chegado.
  it.fails('Comandante que completa o objetivo vence antes de a rodada pontuar', () => {
    const t = mesa({ maos: [['guarda', 'aia'], ['padre']], extra: (G) => { G.descarte['1'] = ['comandante']; G.fichas['0'] = 6; G.fichas['1'] = 6; } });
    t.j('0', 'jogar', 'guarda', alvo('1', 2));
    expect(t.ctx.gameover).toMatchObject({ winner: '1' });
  });
});
