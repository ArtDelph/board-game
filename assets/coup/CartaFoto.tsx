import { useId } from 'react';
import { CARTAS, type CartaId } from '../../games/coup/content/cartas';
import { temaClassico, type TemaCoup } from '../../games/coup/themes/classico';
import { Icone, type IconeId } from './Icones';
import { PERSONAGENS } from './Personagens';
import { tokensClassico, type TokensArte } from './tokens';

/**
 * Conjunto de arte "funbox": fotos das cartas reais (assets/originais/coup/<id>.jpg).
 * Basta soltar um <id>.jpg na pasta que ele passa a ser usado (ex.: duque.jpg).
 * Sem foto: carta desenhada no mesmo estilo (branca, nome cursivo, faixa menta).
 */
const fotos = import.meta.glob('../originais/coup/*.{jpg,png,webp}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const img = (nome: string) => fotos[`../originais/coup/${nome}.jpg`] ?? fotos[`../originais/coup/${nome}.png`] ?? fotos[`../originais/coup/${nome}.webp`];

export const tokensFoto: TokensArte = { ...tokensClassico, id: 'funbox', razao: 1.72 };
const W = 200;
const H = W * tokensFoto.razao;
const MENTA = '#8fe0cf';
const TINTA = '#16423f';
const raio = (t: number) => Math.max(4, t * 0.06);

export interface CartaFotoProps {
  id: CartaId;
  tamanho?: number;
  tema?: TemaCoup;
  tokens?: TokensArte;
}

export function CartaFoto({ id, tamanho = 200, tema = temaClassico, tokens = tokensFoto }: CartaFotoProps) {
  const src = img(id);
  const nome = tema.cartas[id].nome;
  const h = tamanho * tokens.razao;
  if (src) {
    return (
      <img
        className="coup-carta-foto"
        src={src}
        alt={nome}
        width={tamanho}
        height={h}
        draggable={false}
        style={{ display: 'block', width: tamanho, height: h, objectFit: 'cover', borderRadius: raio(tamanho), background: '#fff' }}
      />
    );
  }
  return <CartaDesenhada id={id} tamanho={tamanho} nome={nome} tokens={tokens} />;
}

/** Fallback no estilo das cartas reais, com a figura vetorial do personagem. */
function CartaDesenhada({ id, tamanho, nome, tokens }: { id: CartaId; tamanho: number; nome: string; tokens: TokensArte }) {
  const uid = useId().replace(/:/g, '');
  const p = tokens.cartas[id];
  const Fig = PERSONAGENS[id];
  const def = CARTAS[id];
  const icones: { id: IconeId; x: boolean }[] = [...(def.acao ? [{ id: def.acao as IconeId, x: false }] : []), ...def.bloqueia.map((a) => ({ id: a as IconeId, x: true }))];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={tamanho} height={tamanho * tokens.razao} role="img" aria-label={nome} style={{ display: 'block' }}>
      <defs>
        <clipPath id={`${uid}c`}>
          <rect width={W} height={H} rx="12" />
        </clipPath>
        <clipPath id={`${uid}f`}>
          <path d={`M0 40 H150 L162 70 V${H} H0Z`} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${uid}c)`}>
        <rect width={W} height={H} fill="#fff" />
        <circle cx="70" cy="120" r="70" fill="#e9e9e9" />
        <g clipPath={`url(#${uid}f)`}>
          <g transform="translate(-30 40) scale(1.45)">
            <Fig c={p} />
          </g>
        </g>
        <text
          transform={`translate(186 ${H * 0.42}) rotate(-90)`}
          textAnchor="middle"
          fontFamily="'Segoe Script','Brush Script MT','Lucida Handwriting',cursive"
          fontSize="30"
          fill={p.base}
        >
          {nome.toLowerCase()}
        </text>
        <path d={`M8 ${H - 96} Q100 ${H - 104} 194 ${H - 94} L190 ${H - 40} Q100 ${H - 32} 12 ${H - 42}Z`} fill={MENTA} opacity="0.95" />
        {icones.map((ic, i) => {
          const x = W / 2 + (i - (icones.length - 1) / 2) * 52 - 15;
          return (
            <g key={ic.id + i} transform={`translate(${x} ${H - 84})`} color={TINTA} style={{ color: TINTA }}>
              <Icone id={ic.id} tamanho={30} />
              {ic.x && <path d="M2 2 L26 26 M26 2 L2 26" stroke="#ec2f7c" strokeWidth="5" strokeLinecap="round" />}
            </g>
          );
        })}
      </g>
      <rect x="0.75" y="0.75" width={W - 1.5} height={H - 1.5} rx="12" fill="none" stroke="#cfcfcf" strokeWidth="1.5" />
    </svg>
  );
}

/** Verso: carta branca com o logo da capa e ornamentos de canto. */
export function CartaVersoFoto({ tamanho = 200, tokens = tokensFoto }: { tamanho?: number; tokens?: TokensArte }) {
  const logo = img('logo-coup');
  const orn = img('ornamento');
  const o = 34;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={tamanho} height={tamanho * tokens.razao} role="img" aria-label="Carta virada" style={{ display: 'block' }}>
      <rect x="0.75" y="0.75" width={W - 1.5} height={H - 1.5} rx="12" fill="#fbfaf6" stroke="#cfcfcf" strokeWidth="1.5" />
      <rect x="12" y="12" width={W - 24} height={H - 24} rx="8" fill="none" stroke="#1f5a50" strokeWidth="1" opacity="0.35" />
      <circle cx={W / 2} cy={H / 2 + 40} r="80" fill="#ececec" />
      {orn &&
        [
          [14, 14, 1, 1],
          [W - 14, 14, -1, 1],
          [14, H - 14, 1, -1],
          [W - 14, H - 14, -1, -1],
        ].map(([x, y, sx, sy], i) => <image key={i} href={orn} width={o} height={o * 0.83} transform={`translate(${x} ${y}) scale(${sx} ${sy})`} />)}
      {logo && <image href={logo} x="18" y={H / 2 - 60} width={W - 36} height={(W - 36) * 0.59} />}
    </svg>
  );
}
