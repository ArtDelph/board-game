import '../duasfaces/mesa.css';
import './viravira.css';

const artes = import.meta.glob<string>('../../../assets/viravira/cartas/*.webp', { eager: true, import: 'default', query: '?url' });
const url = (nome: string) => Object.entries(artes).find(([k]) => k.split('/').pop()!.startsWith(nome))?.[1];

/** Carta com a arte do PDF. O arquivo tem o menor numero em cima: gira 180 quando vale o maior. */
export function Face({ a, b, m }: { a: number; b: number; m?: number }) {
  const par = `${Math.min(a, b)}-${Math.max(a, b)}-`;
  return <img className="vv-arte" src={url(m === undefined ? par : `${par}${m}.`) ?? url(par)} alt={`${a} (outro lado ${b})`} style={a > b ? { transform: 'rotate(180deg)' } : undefined} />;
}

export const Verso = () => <img className="vv-arte" src={url('verso.')} alt="Carta virada" />;

/** O PDF nao tem todos os pares do baralho da Vitrine. */
export const temArte = (a: number, b: number) => !!url(`${Math.min(a, b)}-${Math.max(a, b)}-`);
