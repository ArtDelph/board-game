import { COM_GEMA, POCOES, SETE_VENENOSO, type Naipe, type Veneno } from '../../games/cripta/content';

export const NOME_NAIPE: Record<Naipe, string> = { erva: 'Erva', osso: 'Osso', chave: 'Chave', tocha: 'Tocha' };
export const NOME_VENENO: Record<Veneno, string> = { serpente: 'Serpente', escorpiao: 'Escorpião', aranha: 'Aranha' };

// Pequenas gravuras vetoriais, desenhadas para continuar reconhecíveis em cartas pequenas.
function Gravura({ tipo }: { tipo: Naipe | Veneno | 'gema' | 'antidoto' | 'bau' | 'portal' }) {
  return <svg className="cr-gravura" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {tipo === 'erva' && <><path d="M14 54C22 43 27 32 32 10M27 34C14 35 10 28 10 22c9-1 16 2 19 8M31 25C32 14 39 9 49 10c0 10-6 17-18 19M23 44C15 45 10 42 8 37c8-3 14-2 18 3M27 40c5-9 12-11 20-9-2 9-9 14-20 14" /></>}
    {tipo === 'osso' && <path d="M18 15c-7-5-14 3-9 9 2 3 5 3 7 3l20 20c0 3 1 6 4 7 6 4 12-2 9-7 5-1 7-8 2-11-2-2-5-2-8-1L23 15c0-3-1-5-3-6-5-3-10 1-9 5" />}
    {tipo === 'chave' && <><circle cx="23" cy="22" r="12"/><circle cx="23" cy="22" r="3"/><path d="M32 31l21 21m-8-8 5-5m0 10 5-5"/></>}
    {tipo === 'tocha' && <><path d="M24 31h16l-3 9-3 17h-4l-3-17zM27 40h10M32 27c-10-4-9-13-2-21 0 7 7 7 6 14 3-2 4-5 4-7 7 8 3 17-8 18z"/><path d="M32 25c-3-3-1-6 1-8 0 4 4 4 3 8"/></>}
    {tipo === 'serpente' && <><path d="M49 14c-3-5-12-4-15 1-3 5 0 9 5 10 8 2 10 6 7 11-3 4-9 3-15 1-11-4-18-1-18 7 0 8 10 11 21 8l8-3M47 14l7 2-5 4"/><circle cx="43" cy="15" r="1" fill="currentColor" stroke="none"/><path d="M54 19l4 2-3 2"/></>}
    {tipo === 'escorpiao' && <><ellipse cx="32" cy="38" rx="10" ry="12"/><path d="M25 29c-3-7-11-6-12-13M39 29c3-7 11-6 12-13M13 16 8 11l1 9 7 3M51 16l5-5-1 9-7 3M23 36l-9-3-5 4m15 5-10 2-4 5m31-13 9-3 5 4M40 42l10 2 4 5M32 50c0 7 10 8 14 3 4-5 1-10-2-10l-3 4"/></>}
    {tipo === 'aranha' && <><circle cx="32" cy="25" r="6"/><ellipse cx="32" cy="39" rx="10" ry="12"/><path d="M25 27 15 21 8 25m17 8-12-2-6 6m17 3-11 4-3 8m29-25 10-6 7 4M39 33l12-2 6 6M40 40l11 4 3 8M27 39h10"/></>}
    {tipo === 'gema' && <><path d="M8 24 18 12h28l10 12-24 30zM8 24h48M18 12l6 12 8 30 8-30 6-12M24 24l8-12 8 12"/></>}
    {tipo === 'antidoto' && <><path d="M26 8h12v9l8 8v28H18V25l8-8zM25 8h14M18 30h28M32 34v13m-6-6h12"/></>}
    {tipo === 'bau' && <><path d="M9 29v23h46V29M9 29c0-13 9-19 23-19s23 6 23 19zM9 31h46M16 28v24m32-24v24M27 31h10v10H27z"/><path d="M32 35v2"/></>}
    {tipo === 'portal' && <><path d="M13 54V29a19 19 0 0 1 38 0v25M19 54V29a13 13 0 0 1 26 0v25M9 54h46M32 20l7 9-7 9-7-9z"/><path d="M7 20h5M52 20h5M32 5v4"/></>}
  </svg>;
}

export const IconeNaipe = ({ naipe }: { naipe: Naipe }) => <span className="cr-icone" role="img" aria-label={NOME_NAIPE[naipe]}><Gravura tipo={naipe} /></span>;
export const IconeVeneno = ({ veneno }: { veneno: Veneno }) => <span className="cr-icone" role="img" aria-label={NOME_VENENO[veneno]}><Gravura tipo={veneno} /></span>;

/** Carta da masmorra: 'naipe_valor'; null ou 'x' = verso. */
export function Carta({ carta }: { carta: string | null }) {
  if (!carta || carta === 'x') return <span className="cr-carta cr-verso" aria-label="Carta virada"><span className="cr-verso-arte"><Gravura tipo="portal" /></span></span>;
  const [naipe, valor] = carta.split('_') as [Naipe, string];
  const veneno = SETE_VENENOSO[carta];
  const pocao = POCOES.includes(carta);
  const gema = COM_GEMA.includes(Number(valor));
  return <span className="cr-carta" data-naipe={naipe} aria-label={`${valor} de ${NOME_NAIPE[naipe]}${veneno ? `, veneno de ${NOME_VENENO[veneno]}` : ''}${pocao ? ', antídoto' : ''}${gema ? ', gema' : ''}`}>
    <span className="cr-carta-canto"><b>{valor}</b><IconeNaipe naipe={naipe} /></span>
    <span className="cr-carta-figura"><IconeNaipe naipe={naipe} /></span>
    <span className="cr-carta-marcas">{veneno && <IconeVeneno veneno={veneno} />}{pocao && <span className="cr-icone"><Gravura tipo="antidoto" /></span>}{gema && <span className="cr-icone"><Gravura tipo="gema" /></span>}</span>
  </span>;
}

/** Carta do baú: 'v:<veneno>' ou 'g:<seus>:<dos outros>'; null = verso. */
export function CartaBau({ carta }: { carta: string | null }) {
  if (!carta) return <span className="cr-carta cr-verso cr-bau-verso" aria-label="Baú fechado"><span className="cr-verso-arte"><Gravura tipo="bau" /></span></span>;
  const [tipo, a, b] = carta.split(':');
  if (tipo === 'v') return <span className="cr-carta cr-carta-bau" data-naipe="veneno" aria-label={`Veneno: ${NOME_VENENO[a as Veneno]}`}><span className="cr-bau-titulo">VENENO</span><span className="cr-carta-figura"><IconeVeneno veneno={a as Veneno} /></span><small>{NOME_VENENO[a as Veneno]}</small></span>;
  return <span className="cr-carta cr-carta-bau" data-naipe="gema" aria-label={`${a} gemas para quem abriu, ${b} para os outros`}><span className="cr-bau-titulo">TESOURO</span><span className="cr-gema-valor"><Gravura tipo="gema" /><b>{a}</b></span><small>outros {b}</small></span>;
}
