const ARQ = import.meta.glob('../../../assets/bangduel/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const arte = (nome: string) => ARQ[`../../../assets/bangduel/${nome}.webp`];
