/** 5 rotas; em cada uma, 2 patrocínios (multiplicadores) e as profundidades de 1 a 9. */
export const ROTAS = ['Recife', 'Algas', 'Gelo', 'Vulcão', 'Navio'];
export const POR_ROTA = 11, PATROCINIOS = 2;
export const TOTAL = ROTAS.length * POR_ROTA;
export const rotaDe = (id: number) => Math.floor(id / POR_ROTA);
/** 0 = patrocínio. */
export const valorDe = (id: number) => Math.max(0, (id % POR_ROTA) - PATROCINIOS + 1);
