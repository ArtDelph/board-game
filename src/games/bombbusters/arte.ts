// Arte opcional: a tela funciona mesmo sem algum arquivo.
const arquivos = import.meta.glob('../../../assets/bombbusters/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const arte = (nome: string): string | undefined => arquivos[`../../../assets/bombbusters/${nome}.webp`];
