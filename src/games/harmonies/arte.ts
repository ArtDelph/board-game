// Via glob: um desenho que falte não quebra a compilação.
const tudo = import.meta.glob('../../../assets/harmonies/*.webp', { eager: true, import: 'default' }) as Record<string, string>;
export const arte = (id: string): string | undefined => tudo[`../../../assets/harmonies/${id}.webp`];
