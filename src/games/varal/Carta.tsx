import { SIMBOLOS, type Cor } from '../../../games/varal/cartas';

export const TINTA: Record<Cor, string> = { vermelho: '#f4b8a8', azul: '#bfd6f2', verde: '#c9e2c0', amarelo: '#ffe08a', roxo: '#e0cbea' };

/** Bandeirinha no barbante. Sem cor ou número = desconhecido. */
export function Carta({ cor, valor, marcada, onClick, rotulo }: { cor?: Cor | null; valor?: number | null; marcada?: boolean; onClick?: () => void; rotulo?: string }) {
  const nome = `${cor ?? 'cor desconhecida'}, ${valor ?? 'número desconhecido'}`;
  const corpo = (
    <svg viewBox="0 0 50 70" aria-hidden="true">
      <path d="M2 7q23 6 46 0" fill="none" stroke="#1b2250" strokeWidth="2" />
      <path d="M7 9h36v56L25 50 7 65z" fill={cor ? TINTA[cor] : '#fffdf7'} stroke="#1b2250" strokeWidth="2.5" strokeLinejoin="round" strokeDasharray={cor ? undefined : '4 3'} />
      <text x="25" y="33" textAnchor="middle" fontFamily="Fraunces, Georgia, serif" fontSize="23" fontWeight="700" fill="#1b2250">{valor ?? '?'}</text>
      <text x="25" y="47" textAnchor="middle" fontSize="12" fill="#1b2250">{cor ? SIMBOLOS[cor] : ''}</text>
    </svg>
  );
  return onClick
    ? <button type="button" className="vr-carta" data-marcada={marcada || undefined} aria-pressed={!!marcada} aria-label={rotulo ? `${rotulo}: ${nome}` : nome} title={nome} onClick={onClick}>{corpo}</button>
    : <span className="vr-carta" role="img" aria-label={rotulo ? `${rotulo}: ${nome}` : nome} title={nome}>{corpo}</span>;
}
