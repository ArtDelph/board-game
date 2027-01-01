import { SIMBOLOS, type Simbolo } from '../../../games/masmorra/dados';

// Arte raster em assets/masmorra/. O que faltar fica só com o nome.
const imagens = import.meta.glob('../../../assets/masmorra/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const imagem = (nome: string): string | undefined => imagens[`../../../assets/masmorra/${nome}.webp`];
export const Imagem = ({ nome, className = 'mm-img' }: { nome: string; className?: string }) => {
  const src = imagem(nome);
  return src ? <img className={className} src={src} alt="" draggable={false} /> : null;
};

const CORES: Record<Simbolo, string> = { e: '#d8432a', f: '#2a7a46', s: '#7a4aa8', d: '#f2b632', p: '#2f64b8' };
const TRACOS: Record<Simbolo, string> = {
  e: 'M17 3l4 0 0 4-10 10-4-4zM5 13l6 6M7 17l-4 4',
  f: 'M4 20L19 5M12 4h8v8M4 14l6 6',
  s: 'M12 4v11M6 10l6-6 6 6M5 20h14',
  d: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
  p: 'M6 4h11a2 2 0 010 4H8M6 4a2 2 0 00-2 2v12a2 2 0 002 2h11a2 2 0 002-2V8M8 12h7M8 16h7',
};
export const Icone = ({ s }: { s: string }) => (
  <svg className="mm-ico" viewBox="0 0 24 24" role="img" aria-label={SIMBOLOS[s as Simbolo]} style={{ background: CORES[s as Simbolo] }}>
    <path d={TRACOS[s as Simbolo]} fill="none" stroke={s === 'd' ? '#1b2250' : '#fff'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
