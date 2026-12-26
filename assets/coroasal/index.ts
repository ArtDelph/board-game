// Ilustrações em .webp nesta pasta; o nome do arquivo é a chave. Faltando alguma, a tela segue sem imagem.
const ARQUIVOS = import.meta.glob<string>('./*.webp', { eager: true, import: 'default' });
export const arte = (nome: string): string | undefined => ARQUIVOS[`./${nome}.webp`];
