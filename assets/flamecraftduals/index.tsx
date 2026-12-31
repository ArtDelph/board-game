// Arte de Vila Fornalha. As ilustrações (.webp) são opcionais: sem o arquivo, fica o desenho em SVG.
import type { ReactNode } from 'react';
import type { Cor } from '../../games/flamecraftduals/dados';

const arquivos = import.meta.glob<string>('./*.webp', { eager: true, query: '?url', import: 'default' });
export const arte = (nome: string): string | undefined => arquivos[`./${nome}.webp`];

/** Símbolo de cada ofício numa caixa de 24×24 (usa currentColor). */
export const GLIFOS: Record<Cor | 'chamego', ReactNode> = {
  pao: <path d="M4 10c0-7 16-7 16 0 0 1.5-1 2.3-2 2.6V20H6v-7.400C5 12.300 4 11.500 4 10z" fill="currentColor" />,
  cristal: <path d="M7 4h10l5 6-10 11L2 10z" fill="currentColor" />,
  carne: <path d="M12 2c1 4 7 6 7 12a7 7 0 0 1-14 0c0-3 2-5 3-6 0 2 1 3 2 3 0-3-1-6 2-9z" fill="currentColor" />,
  ferro: <path d="M2 7h6V5h14v3c-3 0-5 2-6 5v3l3 4H7l3-4v-3C6 13 3 11 2 7z" fill="currentColor" />,
  pocao: <path d="M9 2h6v3h-1v4l6 9a3 3 0 0 1-2.500 4h-11A3 3 0 0 1 4 18l6-9V5H9z" fill="currentColor" />,
  planta: <path d="M21 3C9 3 4 8 4 15c0 2 .500 3 1 4l-2 2 1.500 1 2-2c9 3 16-4 14.500-17z" fill="currentColor" />,
  chamego: <path d="M12 21C-4 11 5-1 12 7c7-8 16 4 0 14z" fill="currentColor" />,
};

export const Glifo = ({ tipo, ...p }: { tipo: Cor | 'chamego'; x?: number; y?: number; width?: number; height?: number; className?: string }) => (
  <svg viewBox="0 0 24 24" width={p.width ?? 24} height={p.height ?? 24} x={p.x} y={p.y} className={p.className} aria-hidden="true">{GLIFOS[tipo]}</svg>
);
