// Cartas do Lobisomem: a ilustração vem de <idDoPapel>.webp; sem arquivo, fica a inicial do nome.
import { PAPEL, type Id } from '../../games/lobisomem/papeis';
import './carta.css';

const arquivos = import.meta.glob<string>('./*.webp', { eager: true, query: '?url', import: 'default' });
export const arte = (nome: string): string | undefined => arquivos[`./${nome}.webp`];

export type IdCarta = Id | 'xerife';
export const TIME = { vila: 'Vila', lobos: 'Lobos', ambiguo: 'Indeciso', solitario: 'Solitário' };
const XERIFE = { nome: 'Xerife', descricao: 'Cargo, não é carta: o voto vale 2, desempata e, ao morrer, escolhe o sucessor.' };
export const dados = (id: IdCarta) => (id === 'xerife' ? { ...XERIFE, time: 'Cargo' } : { ...PAPEL[id], time: TIME[PAPEL[id].time] });

/** Carta completa (null = verso). O tamanho vem de quem usa. */
export function Carta({ id }: { id: IdCarta | null }) {
  if (!id) {
    const v = arte('verso');
    return <span className="lob-carta lob-carta--verso" role="img" aria-label="Carta virada">{v ? <img src={v} alt="" draggable={false} /> : '?'}</span>;
  }
  const d = dados(id), url = arte(id);
  return (
    <span className="lob-carta" data-time={d.time}>
      <span className="lob-carta__arte">{url ? <img src={url} alt="" draggable={false} loading="lazy" /> : <i aria-hidden="true">{d.nome[0]}</i>}</span>
      <span className="lob-carta__faixa"><b>{d.nome}</b><small>{d.time}</small></span>
    </span>
  );
}
