import { useId } from 'react';
import { CASAS, NOMES, type Celula, type Cor, type Lado } from '../../../games/harmonies/game';
import type { Carta, Req } from '../../../games/harmonies/cartas';
import { arte } from './arte';

export const TINTA: Record<Cor, string> = { azul: '#4f8fd0', cinza: '#9a9ca6', marrom: '#96643c', verde: '#4f8a4b', amarelo: '#f2b632', vermelho: '#d8432a' };
/** Um símbolo por cor, para não depender só da cor. */
const SINAL: Record<Cor, string> = { azul: '≈', cinza: '▲', marrom: '‖', verde: '♣', amarelo: '✳', vermelho: '⌂' };

const R = 30, H = R * Math.sqrt(3);
const hexa = (x: number, y: number, r = R - 1.5) =>
  Array.from({ length: 6 }, (_, i) => `${x + r * Math.cos((i * Math.PI) / 3)},${y + r * Math.sin((i * Math.PI) / 3)}`).join(' ');

export function Ficha({ cor, tam = 30 }: { cor: Cor; tam?: number }) {
  return (
    <svg width={tam} height={tam} viewBox="-16 -16 32 32" aria-hidden="true">
      <circle r="14" fill={TINTA[cor]} stroke="#1b2250" strokeWidth="2" />
      <text textAnchor="middle" dy="5" fontSize="15" fontWeight="700" fill={cor === 'amarelo' ? '#1b2250' : '#fff'}>{SINAL[cor]}</text>
    </svg>
  );
}

export function Tabuleiro({ lado, tab, podem, onCasa, rotulo }: { lado: Lado; tab: Celula[]; podem?: Set<number>; onCasa?: (i: number) => void; rotulo: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const cols = lado === 'A' ? 5 : 7, lin = lado === 'A' ? 5 : 4;
  return (
    <svg className="hm-tab" viewBox={`${-R - 2} ${-H / 2 - 14} ${(cols - 1) * 1.5 * R + 2 * R + 4} ${lin * H + 18}`} role="group" aria-label={rotulo}>
      {CASAS[lado].map((c, i) => {
        const x = c.col * 1.5 * R, y = c.lin * H + (c.col % 2 ? H / 2 : 0);
        const { pilha, cubo } = tab[i], pode = !!podem?.has(i), n = pilha.length;
        const descricao = n ? pilha.map((p) => NOMES[p]).join(' sob ') : 'vazia';
        return (
          <g key={i} className="hm-casa" data-pode={pode || undefined}
            role={pode ? 'button' : undefined} tabIndex={pode ? 0 : undefined}
            aria-label={`Coluna ${c.col + 1}, linha ${c.lin + 1}: ${descricao}`}
            onClick={pode ? () => onCasa?.(i) : undefined}
            onKeyDown={pode ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onCasa?.(i); } } : undefined}>
            <polygon className="hm-chao" points={hexa(x, y)} />
            {/* Cada peça sobe 5px; numa pilha o conjunto encolhe e as de baixo aparecem no pé da casa. */}
            <g transform={n > 1 ? `translate(${x} ${y - 5}) scale(0.7) translate(${-x} ${-y})` : undefined}>
              {pilha.map((cor, k) => <polygon key={k} points={hexa(x, y - k * 5, R - 4 - k * 2)} fill={TINTA[cor]} stroke="#1b2250" strokeWidth="1.5" />)}
              {n > 0 && !cubo && <text x={x} y={y - (n - 1) * 5 + 6} textAnchor="middle" fontSize="17" fontWeight="700" fill={pilha[n - 1] === 'amarelo' ? '#1b2250' : '#fff'}>{SINAL[pilha[n - 1]]}</text>}
              {cubo && <>
                <clipPath id={`hm-${uid}-${i}`}><circle cx={x} cy={y - (n - 1) * 5} r="15" /></clipPath>
                <circle cx={x} cy={y - (n - 1) * 5} r="16.5" fill="#f7f0df" stroke="#1b2250" strokeWidth="2" />
                {arte(cubo) && <image href={arte(cubo)} x={x - 15} y={y - (n - 1) * 5 - 15} width="30" height="30" clipPath={`url(#hm-${uid}-${i})`} />}
              </>}
            </g>
            {pilha.slice(0, -1).reverse().map((cor, k, l) => (
              <g key={k} transform={`translate(${x + (k - (l.length - 1) / 2) * 14} ${y + 17})`}>
                <circle r="6" fill={TINTA[cor]} stroke="#1b2250" strokeWidth="1.2" />
                <text textAnchor="middle" y="3" fontSize="8.5" fontWeight="700" fill={cor === 'amarelo' ? '#1b2250' : '#fff'}>{SINAL[cor]}</text>
              </g>
            ))}
            {pode && <polygon className="hm-marca" points={hexa(x, y)} />}
          </g>
        );
      })}
    </svg>
  );
}

const COR_REQ: Record<string, Cor> = { a: 'azul', c: 'amarelo', p: 'vermelho', t: 'verde', m: 'cinza' };
const NOME_REQ: Record<string, string> = { a: 'água', c: 'campo', p: 'prédio', t: 'árvore', m: 'montanha' };

/** Desenho do habitat; a casa do animal leva um anel creme. */
export function Padrao({ padrao }: { padrao: Carta['padrao'] }) {
  const r = 13, h = r * Math.sqrt(3);
  const pos = padrao.map(({ h: [q, s], req }) => ({ x: q * 1.5 * r, y: h * (s + q / 2), req }));
  const xs = pos.map((p) => p.x), ys = pos.map((p) => p.y);
  const w = Math.max(...xs) - Math.min(...xs) + 2 * r + 2, alt = Math.max(...ys) - Math.min(...ys) + h + 2;
  const texto = (req: Req) => `${NOME_REQ[req[0]]}${req[1] ? ` altura ${req[1]}` : ''}`;
  return (
    <svg className="hm-padrao" viewBox={`${Math.min(...xs) - r - 1} ${Math.min(...ys) - h / 2 - 1} ${w} ${alt}`} style={{ width: w * 0.9, height: alt * 0.9 }}
      role="img" aria-label={`Animal em ${texto(padrao[0].req)}${padrao.length > 1 ? `, junto de ${padrao.slice(1).map((p) => texto(p.req)).join(' e ')}` : ''}`}>
      {pos.map((p, i) => (
        <g key={i}>
          <polygon points={hexa(p.x, p.y, r - 0.5)} fill={TINTA[COR_REQ[p.req[0]]]} stroke="#1b2250" />
          {i === 0 && <circle cx={p.x} cy={p.y} r="8" fill="none" stroke="#f7f0df" strokeWidth="2.5" />}
          <text x={p.x} y={p.y + 3.5} textAnchor="middle" fontSize="10" fontWeight="700" fill={p.req === 'c' ? '#1b2250' : '#fff'}>{p.req[1] ?? SINAL[COR_REQ[p.req[0]]]}</text>
        </g>
      ))}
    </svg>
  );
}
