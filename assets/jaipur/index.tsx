import type { Carta as Tipo } from '../../games/jaipur/game';
import './carta.css';

const artes = import.meta.glob<string>('./*.webp', { eager: true, query: '?url', import: 'default' });
export const NOMES: Record<Tipo, string> = { diamante: 'Diamante', ouro: 'Ouro', prata: 'Prata', tecido: 'Tecido', especiaria: 'Especiaria', couro: 'Couro', camelo: 'Camelo' };
const caminhos: Record<Tipo, string> = { diamante: 'M12 2 22 9 12 22 2 9z M2 9h20M7 9l5 13 5-13-5-7z', ouro: 'M3 18h18l-2-7H5z M6 9h12l-2-5H8z', prata: 'M4 18h16l-2-7H6z M7 9h10l-2-5H9z', tecido: 'M4 5h16v14H4z M4 9h16M8 5v14M15 5v14', especiaria: 'M3 14q9-5 18 0-1 7-9 7t-9-7z M7 12q1-4 3-4m3 4q1-5 3-6', couro: 'M7 3 4 6l1 4-2 4 3 2 1 5h10l1-5 3-2-2-4 1-4-3-3-3 2h-4z', camelo: 'M3 17v-5l3-2 2-4 3 4 2-3 3 3h3l1-5 2 1v7l-2 2-1 5h-2l-1-4H9l-1 4H6l-1-4z' };
export function Icone({ tipo }: { tipo: Tipo }) { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={caminhos[tipo]}/></svg>; }
export function Carta({ carta }: { carta: Tipo | null }) { return <span className="jp-carta" data-tipo={carta ?? 'verso'} role="img" aria-label={carta ? NOMES[carta] : 'Carta virada'}><img src={artes[`./${carta ?? 'verso'}.webp`]} alt="" draggable={false}/>{carta && <span className="jp-carta-etiqueta"><Icone tipo={carta}/><b>{NOMES[carta]}</b></span>}</span>; }
