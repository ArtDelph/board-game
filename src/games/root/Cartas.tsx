// Cartas com a imagem original; tocar mostra a função logo abaixo (sem cobrir a mesa).
import { CARTA } from '../../../games/root/estado';
import { NAIPE, nomeCarta, urlCarta } from './arte';

export function CartaImg({ n, marcada, onClick }: { n: number; marcada?: boolean; onClick?: () => void }) {
  const url = n > 0 ? urlCarta(n) : undefined;
  const c = CARTA[n];
  return (
    <button type="button" className="rt-carta" data-marcada={marcada || undefined} onClick={onClick} disabled={!onClick} aria-pressed={marcada} aria-label={nomeCarta(n)}>
      {url ? <img src={url} alt="" /> : <span>{nomeCarta(n)}</span>}
      {c?.tipo === 'emboscada' && <small style={{ background: NAIPE[c.naipe].cor }}>{NAIPE[c.naipe].nome}</small>}
    </button>
  );
}

export function Funcao({ n }: { n: number | undefined }) {
  const c = n === undefined ? undefined : CARTA[n];
  if (!c) return <p className="rt-funcao">Toque numa carta para ver o que ela faz.</p>;
  const custo = c.custo ? Object.entries(c.custo).map(([k, v]) => `${v} ${k === 'qualquer' ? 'qualquer' : NAIPE[k as keyof typeof NAIPE].nome}`).join(' + ') : null;
  return (
    <p className="rt-funcao" role="status">
      <strong style={{ color: NAIPE[c.naipe].cor }}>{nomeCarta(n!)}</strong>
      {custo && <em> · custo {custo}</em>} · {c.efeito}
      {c.tipo === 'emboscada' && <> {c.naipe === 'passaro' ? 'Vale em qualquer clareira.' : `Só em clareira de ${NAIPE[c.naipe].nome}.`}</>}
    </p>
  );
}
