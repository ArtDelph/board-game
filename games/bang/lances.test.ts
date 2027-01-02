// Registro de lances que a tela usa para animar (nao muda regra).
import { describe, expect, it } from 'vitest';
import { vezNaFesta } from '../festa';
import type { Lance } from './motor';
import { k, mesa } from './apoio-teste';

const tipos = (t: ReturnType<typeof mesa>) => (t.G.lances ?? []).map((l: Lance) => l.t);

describe('bang: lances para a tela', () => {
  it('tiro desviado: carta, tiro, carta do alvo, desvio', () => {
    const [a, e] = [k('tiro'), k('errou')];
    const t = mesa({ maos: [[a], [e]] });
    t.j('0', 'jogar', a, { alvo: '1' });
    t.j('1', 'responder', { cartas: [e] });
    expect(tipos(t)).toEqual(['carta', 'tiro', 'carta', 'desvio']);
    expect(t.G.lances![0]).toMatchObject({ de: '0', alvo: '1', carta: a });
    expect(t.G.lances!.map((l: Lance) => l.n)).toEqual([1, 2, 3, 4]);
  });
  it('tiro levado gera dano no alvo', () => {
    const a = k('tiro');
    const t = mesa({ maos: [[a]] });
    t.j('0', 'jogar', a, { alvo: '1' });
    t.j('1', 'responder', { op: 'levar' });
    expect(tipos(t)).toEqual(['carta', 'tiro', 'dano']);
  });
  it('jogada recusada nao registra', () => {
    const a = k('tiro');
    const t = mesa({ maos: [[a]] });
    t.j('0', 'jogar', a, { alvo: '2' });
    expect(tipos(t)).toEqual([]);
  });
  it('aviso de vez segue quem a mesa espera, inclusive fora do turno', () => {
    const a = k('tiro');
    const t = mesa({ maos: [[a]] });
    const vez = () => ['0', '1', '2', '3'].filter((p) => vezNaFesta('bang', t.G, p));
    expect(vez()).toEqual(['0']);
    t.j('0', 'jogar', a, { alvo: '1' });
    expect(vez()).toEqual(['1']);
  });
});
