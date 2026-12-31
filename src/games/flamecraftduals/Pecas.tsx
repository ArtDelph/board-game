import { useId, type ReactNode } from 'react';
import { CASAS, DRAGOES, FORMAS, nomeFicha, tiposDe, type Carta, type Cor, type Ficha } from '../../../games/flamecraftduals/dados';
import { Glifo, arte } from '../../../assets/flamecraftduals';

/** Ficha redonda desenhada em torno de (0,0), raio 30. */
export function Dragao({ ficha }: { ficha: Ficha }) {
  const tipos = ficha === 'chamego' ? (['chamego'] as const) : tiposDe(ficha);
  const [a, b = a] = tipos;
  const retrato = arte(`dragao-${a}`), outro = arte(`dragao-${b}`);
  // Id único: a mesma ficha aparece várias vezes (inclusive em janelas escondidas).
  const corte = `fcd-corte${useId().replace(/:/g, '')}`;
  return (
    <g>
      <circle r="30" fill={DRAGOES[a].tinta} />
      {a !== b && <path d="M0-30a30 30 0 0 1 0 60z" fill={DRAGOES[b].tinta} />}
      <circle r="23" fill="#fffaf0" />
      {retrato && outro ? (
        <>
          <clipPath id={corte}><circle r="23" /></clipPath>
          <image href={retrato} x="-23" y="-23" width="46" height="46" clipPath={`url(#${corte})`} />
          {a !== b && <><clipPath id={`${corte}-d`}><path d="M0-23a23 23 0 0 1 0 46z" /></clipPath><image href={outro} x="-23" y="-23" width="46" height="46" clipPath={`url(#${corte}-d)`} /></>}
        </>
      ) : (
        <g style={{ color: DRAGOES[a].tinta }}><Glifo tipo={a} x={-15} y={-18} width={30} height={30} /></g>
      )}
      <circle r="30" fill="none" stroke="#1b2250" strokeWidth="2" />
      {tipos.map((t, i) => (
        <g key={t} transform={`translate(${tipos.length === 1 ? 0 : i ? 12 : -12} 21)`} style={{ color: '#fffaf0' }}>
          <circle r="10" fill={DRAGOES[t].tinta} stroke="#1b2250" strokeWidth="1.5" />
          <Glifo tipo={t} x={-7} y={-7} width={14} height={14} />
        </g>
      ))}
    </g>
  );
}

export const FichaSolta = ({ ficha, tam = 52 }: { ficha: Ficha; tam?: number }) => (
  <svg viewBox="-32 -32 64 66" width={tam} height={tam} role="img" aria-label={nomeFicha(ficha)}><Dragao ficha={ficha} /></svg>
);

export const RAIO = 40;
export const centro = (q: number, r: number) => ({ x: 1.5 * q * RAIO, y: Math.sqrt(3) * (r + q / 2) * RAIO });
export const hexagono = (raio: number) => Array.from({ length: 6 }, (_, i) => `${(Math.cos((i * Math.PI) / 3) * raio).toFixed(1)},${(Math.sin((i * Math.PI) / 3) * raio).toFixed(1)}`).join(' ');
export const CENTROS = CASAS.map((c) => centro(c.q, c.r));

/** Desenho da carta: os hexágonos na forma pedida, com o símbolo de cada um. */
export function Padrao({ forma, icones }: { forma: Carta['forma']; icones: Cor[] }) {
  const pts = FORMAS[forma].map(([q, r]) => centro(q, r));
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
  const [x0, y0] = [Math.min(...xs) - RAIO, Math.min(...ys) - RAIO];
  return (
    <svg className="fcd-padrao" viewBox={`${x0} ${y0} ${Math.max(...xs) - x0 + RAIO} ${Math.max(...ys) - y0 + RAIO}`} role="img" aria-label={icones.map((c) => DRAGOES[c].oficio).join(', ')}>
      {pts.map((p, i) => (
        <g key={i} transform={`translate(${p.x} ${p.y})`} style={{ color: '#fffaf0' }}>
          <polygon points={hexagono(RAIO - 3)} fill={DRAGOES[icones[i]].tinta} stroke="#1b2250" strokeWidth="3" />
          <Glifo tipo={icones[i]} x={-20} y={-20} width={40} height={40} />
        </g>
      ))}
    </svg>
  );
}

export const NOME_COR = (c: Cor) => DRAGOES[c].oficio;

export function CartaLoja({ carta, children, marcada }: { carta: Carta; children?: ReactNode; marcada?: boolean }) {
  const img = arte(carta.forma === 'fila' ? 'chafariz' : `loja-${carta.cor}`);
  return (
    <article className="fcd-carta" data-marcada={marcada || undefined} data-fonte={carta.forma === 'fila' || undefined}>
      <header style={{ background: `${DRAGOES[carta.cor].tinta}33` }}>{img ? <img src={img} alt="" /> : <span style={{ color: DRAGOES[carta.cor].tinta }}><Glifo tipo={carta.cor} width={28} height={28} /></span>}<b aria-label={`${carta.pontos} corações`}>♥ {carta.pontos}</b></header>
      <strong>{carta.nome}</strong>
      <Padrao forma={carta.forma} icones={carta.icones} />
      {children}
    </article>
  );
}
