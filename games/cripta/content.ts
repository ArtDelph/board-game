// Distribuições que o manual publicado NÃO informa: são nossas (ver docs/cripta.md).
export const NAIPES = ['erva', 'osso', 'chave', 'tocha'] as const;
export type Naipe = (typeof NAIPES)[number];
export const VENENOS = ['serpente', 'escorpiao', 'aranha'] as const;
export type Veneno = (typeof VENENOS)[number];

/** Valores que trazem uma gema desenhada (nos quatro naipes). */
export const COM_GEMA = [2, 4, 9];
/** Os três 7 venenosos (o naipe 'erva' não tem veneno). */
export const SETE_VENENOSO: Record<string, Veneno> = { osso_7: 'serpente', chave_7: 'escorpiao', tocha_7: 'aranha' };
/** Antídotos: 5 e 7 de erva (manual: 5 e 7 de paus). */
export const POCOES = ['erva_5', 'erva_7'];

/** Baú: 'v:<veneno>' ou 'g:<gemas de quem abriu>:<gemas dos outros>'. */
const repete = (c: string, n: number) => Array<string>(n).fill(c);
export const BAU: string[] = [
  ...VENENOS.flatMap((v) => repete(`v:${v}`, 2)),
  ...repete('g:2:0', 3), ...repete('g:3:0', 2), ...repete('g:3:1', 5),
  ...repete('g:4:1', 3), ...repete('g:5:2', 3), 'g:7:3', 'g:10:0',
];
