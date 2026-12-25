import creditos from '../../../assets/imobiliaria/creditos.json';

/** Fotos dos lugares (Wikimedia Commons, licenca livre), por numero da casa. Sem foto, vale o desenho. */
const arquivos = import.meta.glob<string>('../../../assets/imobiliaria/*.webp', { eager: true, query: '?url', import: 'default' });
const FOTOS: Record<string, string> = Object.fromEntries(Object.entries(arquivos).map(([k, url]) => [/(\d+)\.webp$/.exec(k)![1], url]));

export type Credito = { autor: string; licenca: string; pagina: string };
export const fotoDe = (casa: number): string | undefined => FOTOS[casa];
export const creditoDe = (casa: number) => (creditos as Record<string, Credito>)[casa];
