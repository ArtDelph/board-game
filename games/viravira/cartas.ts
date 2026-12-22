/** [valor de cima, valor de baixo, marca]. marca: 3/4/5 = sai em partidas menores; 1 = carta da estrela (quem a tem comeca). */
export type Carta = [number, number, number];

const lista = `
35:4 35 45:3 26:4 26 36:3 34:4 34 15:1 37 47 57 76:5 76 18:4 36 46 27:4 48 58:5
58 19:4 19 29 18 28:3 38 2-10 3-10:5 24 24 25 25 39 49:5 1-10:3 17 16 16 17`;

const ler = (t: string): Carta => {
  const [v, m] = t.split(':');
  const [a, b] = v.includes('-') ? v.split('-') : [v[0], v[1]];
  return [Number(a), Number(b), Number(m ?? 0)];
};
export const todas: Carta[] = lista.trim().split(/\s+/).map(ler);

/** 5 jogadores usam tudo; 4 tiram as de marca 5; 3 tiram 4 e 5; 2 tiram 3, 4 e 5. */
export const baralho = (n: number): Carta[] => todas.filter(([, , m]) => m <= 1 || n >= m);

export const inverter = ([a, b, m]: Carta): Carta => [b, a, m];
