// Arte em assets/bang; o que ainda nao foi desenhado aparece como carta de papel com o nome.
const imagens = import.meta.glob('../../../assets/bang/**/*.webp', { eager: true, import: 'default' }) as Record<string, string>;
const img = (n: string) => imagens[`../../../assets/bang/${n}.webp`] as string | undefined;

export const arteCarta = (tipo: string) => img(`cartas/${tipo}`);
export const artePessoa = (id: string) => img(`pessoas/${id}`);
export const artePapel = (id: string) => img(`papeis/${id}`);
export const verso = img('verso');
export const capa = img('capa');
