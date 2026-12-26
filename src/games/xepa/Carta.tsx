import type { ReactNode } from 'react';
import { CARTAS, FREGUESES, NIVEIS, NOME_FICHA, PONTOS_FREGUES } from '../../../games/xepa/cartas';

export const PAPEL = ['#f4b8a8', '#ffe08a', '#c9e2c0', '#e0cbea', '#bfd6f2', '#fffdf7'];
const ARTE: ReactNode[] = [
  <><circle cx="12" cy="14" r="8" fill="#d8432a" /><path d="M12 7V3M7 6l5 2 5-2" fill="none" /></>,
  <><ellipse cx="12" cy="11" rx="5" ry="9" fill="#f2b632" /><path d="M4 9q1 11 8 13 7-2 8-13-5 2-8 9-3-7-8-9z" fill="#8fbe6a" /></>,
  <><path d="M12 22Q2 17 4 8q4-7 8-5 4-2 8 5 2 9-8 14z" fill="#5c9e5a" /><path d="M12 22V7M12 14L8 10M12 17l4-5" fill="none" /></>,
  <><circle cx="8" cy="15" r="5.5" fill="#5b2a6e" /><circle cx="16" cy="16" r="5.5" fill="#5b2a6e" /><circle cx="12" cy="8" r="5.5" fill="#5b2a6e" /></>,
  <><path d="M2 12q7-10 15 0-8 10-15 0z" fill="#6fa3d8" /><path d="M17 12l5-6v12z" fill="#6fa3d8" /><circle cx="7" cy="11" r=".6" /></>,
  <><path d="M5 3h14v18H5z" fill="#fffdf7" /><path d="M9 3v18M12 8h4M12 12h4M12 16h3" fill="none" /></>,
];
export const Bem = ({ b }: { b: number }) => <svg className="xp-bem" viewBox="0 0 24 24" stroke="#1b2250" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ARTE[b]}</svg>;

/** Ficha redonda com a quantidade; o nome vai para o leitor de tela. */
export const Ficha = ({ b, n }: { b: number; n: number }) => <span className="xp-ficha" style={{ background: PAPEL[b] }} role="img" aria-label={`${n} ${NOME_FICHA[b]}`} title={NOME_FICHA[b]}><Bem b={b} />{n}</span>;

const custoTexto = (c: number[]) => c.flatMap((n, b) => (n ? [`${n} ${NOME_FICHA[b]}`] : [])).join(', ');

export function Carta({ id, marcada, pode, onClick }: { id: number; marcada?: boolean; pode?: boolean; onClick?: () => void }) {
  const { nivel, bem, pontos, custo } = CARTAS[id];
  const nome = `${NIVEIS[nivel]} de ${NOME_FICHA[bem]}, ${pontos} pontos, custa ${custoTexto(custo)}`;
  const corpo = (
    <>
      <span className="xp-cab" style={{ background: PAPEL[bem] }}><b>{pontos || ''}</b><Bem b={bem} /></span>
      <span className="xp-custo">{custo.map((n, b) => !!n && <span key={b} style={{ background: PAPEL[b] }}><Bem b={b} />{n}</span>)}</span>
    </>
  );
  return onClick
    ? <button type="button" className="xp-carta" data-marcada={marcada || undefined} data-pode={pode || undefined} aria-pressed={marcada} aria-label={nome} onClick={onClick}>{corpo}</button>
    : <span className="xp-carta" role="img" aria-label={nome}>{corpo}</span>;
}

export function FreguesCartao({ id }: { id: number }) {
  const { nome, pede } = FREGUESES[id];
  return (
    <span className="xp-fregues" role="img" aria-label={`${nome}: ${PONTOS_FREGUES} pontos para quem tiver desconto de ${custoTexto(pede)}`}>
      <strong>{nome} <b>+{PONTOS_FREGUES}</b></strong>
      <span>{pede.map((n, b) => !!n && <span key={b} style={{ background: PAPEL[b] }}><Bem b={b} />{n}</span>)}</span>
    </span>
  );
}
