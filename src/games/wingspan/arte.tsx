import type { ReactNode } from 'react';
import { DUPLAS } from '../../../games/wingspan/apoio';
import { bicoDe, espelhada } from '../../../games/wingspan/bico';
import { ave, textoPoder } from '../../../games/wingspan/cartas';
import { NOME_COMIDA, NOME_HAB, NOME_NINHO, type Hab, type Vaga } from '../../../games/wingspan/tipos';

/** Imagens de assets/wingspan/ (opcionais); sem arquivo, desenhamos a silhueta em SVG. */
const ARQUIVOS = import.meta.glob('../../../assets/wingspan/*.webp', { eager: true, import: 'default' }) as Record<string, string>;
export const arte = (nome: string): string | undefined => ARQUIVOS[`../../../assets/wingspan/${nome}.webp`];

const COMIDA_SVG: Record<string, ReactNode> = {
  i: <><ellipse cx="12" cy="13" rx="5" ry="7" fill="#5d8a3a" /><path d="M12 6V3M7 10 3 8M17 10l4-2M7 15l-4 2M17 15l4 2" stroke="#1b2250" strokeWidth="1.6" /></>,
  s: <><path d="M12 2c7 6 8 13 0 20C4 15 5 8 12 2z" fill="#e0a526" /><path d="M12 6v13" stroke="#1b2250" strokeWidth="1.5" /></>,
  p: <><path d="M3 12c4-7 11-7 14 0-3 7-10 7-14 0z" fill="#2f6fa8" /><path d="m16 12 6-5v10z" fill="#2f6fa8" /><circle cx="7" cy="10.5" r="1.3" fill="#fffdf7" /></>,
  f: <><circle cx="9" cy="15" r="6" fill="#d8432a" /><circle cx="16" cy="14" r="5" fill="#b8322f" /><path d="M10 10 14 3l3 7" stroke="#3f6b2c" strokeWidth="1.6" fill="none" /></>,
  r: <><ellipse cx="11" cy="14" rx="8" ry="6" fill="#8a7468" /><circle cx="17" cy="9" r="3.5" fill="#8a7468" /><circle cx="17.5" cy="12.5" r="1" fill="#1b2250" /><path d="M4 16c-3 2-2 5 2 5" stroke="#8a7468" strokeWidth="1.6" fill="none" /></>,
  n: <path d="M12 2c4 7 7 10 7 14a7 7 0 0 1-14 0c0-4 3-7 7-14z" fill="#c4549a" />,
  '*': <><circle cx="12" cy="12" r="9" fill="#fffdf7" stroke="#1b2250" strokeWidth="2" /><path d="M12 6v12M7 9l10 6M17 9 7 15" stroke="#1b2250" strokeWidth="1.8" /></>,
};
export const Comida = ({ c }: { c: string }) => <svg className="wg-comida" viewBox="0 0 24 24" role="img" aria-label={NOME_COMIDA[c as 'i'] ?? 'qualquer'}>{COMIDA_SVG[c]}</svg>;
export const Custo = ({ custo }: { custo: string[] }) => (
  <span className="wg-custo">
    {custo.length === 0 ? <small>sem custo</small> : custo.map((x, i) => <span key={i}>{x.split('/').map((c, k) => <span key={c}>{k > 0 && '/'}<Comida c={c} /></span>)}</span>)}
  </span>
);
export const Dado = ({ f }: { f: string }) => <span className="wg-dado">{(DUPLAS[f] ?? [f]).map((c) => <Comida key={c} c={c} />)}</span>;

export const Ovo = ({ cheio }: { cheio: boolean }) => <svg className="wg-ovo" viewBox="0 0 12 16" aria-hidden="true"><path d="M6 1c3 0 5 6 5 9a5 5 0 0 1-10 0c0-3 2-9 5-9z" fill={cheio ? '#f2b632' : '#fffdf7'} stroke="#1b2250" strokeWidth="1.2" /></svg>;

const CORES_HAB: Record<Hab, string> = { f: '#3f7a3a', c: '#d89a1e', a: '#2f6fa8' };
export const SeloHab = ({ h }: { h: Hab }) => <i className="wg-hab" style={{ background: CORES_HAB[h] }} title={NOME_HAB[h]}>{h === 'f' ? '♣' : h === 'c' ? '✿' : '≈'}</i>;

const TONS = ['#d8432a', '#2f6fa8', '#3f7a3a', '#d89a1e', '#7a4f9e', '#1b2250', '#8a5a3a', '#c4549a'];
function Silhueta({ id }: { id: string }) {
  const n = +id.replace(/\D/g, '') || 1;
  const cor = TONS[n % TONS.length];
  const peito = TONS[(n * 3 + 2) % TONS.length];
  return (
    <svg className="wg-figura" viewBox="0 0 80 52" aria-hidden="true">
      <rect width="80" height="52" rx="6" fill={['#f7e3b5', '#dbe9f5', '#e2eed6', '#f6dcd2'][n % 4]} />
      <path d="M6 44h68" stroke="#6b4a2f" strokeWidth="3" strokeLinecap="round" />
      <path d="M18 34 4 40l18 2z" fill={cor} />
      <ellipse cx="36" cy="30" rx="20" ry="13" fill={cor} />
      <path d="M34 34c6 10 20 8 22-6z" fill={peito} />
      <circle cx="52" cy="19" r={9 + (n % 3)} fill={cor} />
      <path d={n % 2 ? 'm60 17 15 3-15 4z' : 'm60 18 8 2-8 3z'} fill="#f2b632" stroke="#1b2250" strokeWidth=".8" />
      <circle cx="55" cy="17" r="2" fill="#fffdf7" /><circle cx="55.6" cy="17" r="1.1" fill="#1b2250" />
      <path d="M32 42v3M42 42v3" stroke="#1b2250" strokeWidth="1.6" />
    </svg>
  );
}

export function CartaAve({ id, vaga, marcada, aoTocar, rotulo }: { id: string; vaga?: Vaga; marcada?: boolean; aoTocar?: () => void; rotulo?: string }) {
  const a = ave(id);
  const src = arte(id);
  const texto = textoPoder(a);
  const corpo = (
    <>
      {vaga?.dupla && <em>ocupa 2 vagas</em>}
      <span className="wg-topo"><span>{a.habitats.map((h) => <SeloHab key={h} h={h} />)}</span><Custo custo={a.custo} /></span>
      <span className="wg-moldura" data-espelho={espelhada(id) || undefined}>{src ? <img className="wg-figura" src={src} alt="" loading="lazy" decoding="async" /> : <Silhueta id={id} />}</span>
      <strong>{a.nome}</strong>
      <small className="wg-latim">{a.latim}</small>
      <span className="wg-dados"><b title="pontos">{a.pontos} pt</b><span title="ninho">ninho {NOME_NINHO[a.ninho]}</span><span title="envergadura">{a.env ? `${a.env} cm` : 'não voa'}</span><span title="para onde o bico aponta">bico {bicoDe(id) === 'e' ? '←' : bicoDe(id) === 'd' ? '→' : 'de frente'}</span></span>
      <span className="wg-ovos" aria-label={`${vaga?.ovos ?? 0} de ${a.ovos} ovos`}>{Array.from({ length: a.ovos }, (_, i) => <Ovo key={i} cheio={i < (vaga?.ovos ?? 0)} />)}</span>
      {!!(vaga && (vaga.guardada || vaga.sob)) && <small>{vaga.guardada > 0 && `${vaga.guardada} guardado(s) `}{vaga.sob > 0 && `${vaga.sob} carta(s) sob`}</small>}
      {texto && <small className="wg-poder" data-quando={a.poder[0]}>{texto}</small>}
      {rotulo && <em>{rotulo}</em>}
    </>
  );
  return aoTocar
    ? <button type="button" className="wg-carta" data-marcada={marcada || undefined} aria-pressed={marcada} onClick={aoTocar}>{corpo}</button>
    : <div className="wg-carta" data-marcada={marcada || undefined}>{corpo}</div>;
}
