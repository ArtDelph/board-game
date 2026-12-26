import { PODERES, NAIPES, type Carta as CartaTipo } from '../../games/dracula/game';
import './carta.css';

const artes = import.meta.glob<string>('./*.webp', { eager: true, query: '?url', import: 'default' });
export const NOMES = ['','Renfield','Militar','Mina','Noiva','Lucy','Freira','Jonathan Harker','Caçador'];
export function Naipe({ n }: { n: number }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">{n === 0 ? <path d="M12 1C10 5 4 11 4 16a8 8 0 0 0 16 0c0-5-6-11-8-15Z"/> : n === 1 ? <path d="M7 2h10l5 6-3 14H5L2 8zM12 5v14m-4-9h8" fillRule="evenodd"/> : n === 2 ? <path d="M9 1h6v7h7v6h-7v9H9v-9H2V8h7z"/> : <><path d="M7 10h10v13H7z"/><path d="M12 1c-4 4-4 7 0 8 4-1 4-4 0-8z"/></>}</svg>;
}
const poderes = ['', 'M6 13q10-8 20 0-10 8-20 0zM14 13a2 2 0 1 0 4 0a2 2 0 1 0-4 0M8 24h16', 'M6 9q10-8 20 0-10 8-20 0zM14 9a2 2 0 1 0 4 0a2 2 0 1 0-4 0M7 19h18M7 23h18M7 27h18', 'M9 4h14M9 8h14M6 21q10-8 20 0-10 8-20 0zM14 21a2 2 0 1 0 4 0a2 2 0 1 0-4 0', 'M5 16h22M10 10l-6 6 6 6M22 10l6 6-6 6', 'M25 16a9 9 0 1 1-4-7.5M21 2v7h-7', 'M16 5v22M10 11l6-6 6 6M10 21l6 6 6-6', 'M3 16a5 5 0 1 0 10 0a5 5 0 1 0-10 0M19 16a5 5 0 1 0 10 0a5 5 0 1 0-10 0M10 6h12m-3-3 3 3-3 3M22 26H10m3-3-3 3 3 3', 'M4 21h24l-4 7H8zM15 4v17M15 5l9 12h-9M13 9l-7 9h7'];
export function Carta({ carta }: { carta: CartaTipo | null }) {
  if (!carta) return <span className="dr-carta dr-verso" role="img" aria-label="Carta virada"><img src={artes['./verso.webp']} alt="" /></span>;
  return <span className="dr-carta" data-naipe={carta.n} role="img" aria-label={`${carta.v}, ${NOMES[carta.v]}, ${NAIPES[carta.n]}. ${PODERES[carta.v]}`}>
    <img className="dr-arte" src={artes[`./c${carta.v}.webp`]} alt="" draggable={false}/><span className="dr-valor">{carta.v}<Naipe n={carta.n}/></span><span className="dr-poder-icone" aria-hidden="true"><svg viewBox="0 0 32 32"><path d={poderes[carta.v]} /></svg></span>
  </span>;
}
export function DetalheCarta({ carta, fechar }: { carta: CartaTipo; fechar: () => void }) {
  return <div className="dr-detalhe" role="dialog" aria-modal="true" aria-label="Detalhes da carta" onClick={fechar}><div className="dr-detalhe-caixa" onClick={e => e.stopPropagation()}><button type="button" onClick={fechar} aria-label="Fechar">×</button><div className="dr-detalhe-carta"><Carta carta={carta}/></div><h3>{carta.v} · {NOMES[carta.v]}</h3><p>{NAIPES[carta.n]} — {PODERES[carta.v]}</p></div></div>;
}
