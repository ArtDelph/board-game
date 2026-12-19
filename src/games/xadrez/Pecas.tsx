const urls = import.meta.glob('../../../assets/xadrez/*.svg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const src = (p: string) => urls[`../../../assets/xadrez/${p}.svg`];

/** Peca de xadrez (set staunty). `p` = cor + tipo ('wK', 'bP'...). */
export function Peca({ p }: { p: string }) {
  return <img className="tab-svg" src={src(p)} alt="" draggable={false} />;
}
