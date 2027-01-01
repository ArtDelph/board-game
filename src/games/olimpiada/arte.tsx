import { porId } from '../../../games/olimpiada/dados';

const ARQ = import.meta.glob('../../../assets/olimpiada/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const arte = (nome: string): string | undefined => ARQ[`../../../assets/olimpiada/${nome}.webp`];

/** Retrato do corredor; sem arte, mostra a inicial. */
export function Retrato({ id, classe = '', vivo = false }: { id: string; classe?: string; vivo?: boolean }) {
  const url = arte(id);
  const nome = porId[id]?.nome ?? '?';
  return url
    ? <img className={`ol-retrato ${classe}`} src={url} alt={nome} draggable={false} loading={vivo ? 'eager' : 'lazy'} decoding={vivo ? 'sync' : 'async'} />
    : <span className={`ol-retrato ol-sem ${classe}`} role="img" aria-label={nome}>{nome.replace(/\W/g, '').charAt(0)}</span>;
}
