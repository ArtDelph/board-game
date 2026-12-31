// Arte de Brasa & Ofício. As ilustrações (.webp) são opcionais: sem o arquivo, fica o desenho em SVG.
import type { ReactNode } from 'react';
import type { Ficha } from '../../games/flamecraft/dados';

const arquivos = import.meta.glob<string>('./*.webp', { eager: true, query: '?url', import: 'default' });
export const arte = (nome: string): string | undefined => arquivos[`./${nome}.webp`];

export const COR: Record<Ficha, string> = { pao: '#a86f0a', carne: '#c8432a', ferro: '#566280', cristal: '#1f7f9e', erva: '#3f7a32', pocao: '#74459f', moeda: '#f2b632' };

/** Símbolo de cada bem numa caixa de 24×24 (usa currentColor). */
const GLIFOS: Record<Ficha, ReactNode> = {
  pao: <path d="M3 11c0-8 18-8 18 0 0 1.500-1 2.300-2 2.600V20H5v-6.400C4 13.300 3 12.500 3 11z" fill="currentColor" />,
  carne: <path d="M13 3c5 0 9 4 8 8.500-1 4-6 4-8 6.500-2.500 3-6 4-8.500 2S2 14 4 9s5-6 9-6zm2 5a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z" fill="currentColor" fillRule="evenodd" />,
  ferro: <path d="M2 7h6V5h14v3c-3 0-5 2-6 5v3l3 4H7l3-4v-3C6 13 3 11 2 7z" fill="currentColor" />,
  cristal: <path d="M7 4h10l5 6-10 11L2 10z" fill="currentColor" />,
  erva: <path d="M21 3C9 3 4 8 4 15c0 2 .500 3 1 4l-2 2 1.500 1 2-2c9 3 16-4 14.500-17z" fill="currentColor" />,
  pocao: <path d="M9 2h6v3h-1v4l6 9a3 3 0 0 1-2.500 4h-11A3 3 0 0 1 4 18l6-9V5H9z" fill="currentColor" />,
  moeda: <><circle cx="12" cy="12" r="10" fill="currentColor" stroke="#1b2250" strokeWidth="1.500" /><path d="M12 6l4 6-4 6-4-6z" fill="#d8432a" /></>,
};

export const Glifo = ({ tipo, tam = 16 }: { tipo: Ficha | 'curinga' | 'dragao'; tam?: number }) => (
  <svg className="bof-glifo" viewBox="0 0 24 24" width={tam} height={tam} style={{ color: tipo === 'curinga' || tipo === 'dragao' ? '#1b2250' : COR[tipo] }} aria-hidden="true">
    {tipo === 'curinga'
      ? (['#a86f0a', '#c8432a', '#566280', '#1f7f9e', '#3f7a32', '#74459f'].map((c, i) => <path key={c} d="M12 12L9.500 2h5z" fill={c} transform={`rotate(${i * 60} 12 12)`} />))
      : tipo === 'dragao'
        ? <path d="M4 18c0-6 2-11 8-12l2-4 2 4 5 4-2 3h-5l1 9H8l-1-4z" fill="currentColor" />
        : GLIFOS[tipo]}
  </svg>
);
