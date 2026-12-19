import { useId } from 'react';
import { ACOES, CARTAS, type CartaId } from '../../games/coup/content/cartas';
import { temaClassico, type TemaCoup } from '../../games/coup/themes/classico';
import { EMBLEMAS } from './Emblemas';
import { Moldura, faixaTopoD } from './Moldura';
import { PERSONAGENS } from './Personagens';
import { tokensClassico, type TokensArte } from './tokens';

export interface CartaFrenteProps {
  id: CartaId;
  /** Largura em px; altura segue tokens.razao. */
  tamanho?: number;
  tema?: TemaCoup;
  tokens?: TokensArte;
}

const W = 200;
// Faixa de habilidade (pergaminho curvo) sob a janela de arte.
const FAIXA_HAB = 'M20 200 Q100 190 180 200 Q187 236 180 270 Q100 282 20 270 Q13 236 20 200Z';

export function CartaFrente({ id, tamanho = 200, tema = temaClassico, tokens = tokensClassico }: CartaFrenteProps) {
  const uid = useId().replace(/:/g, '');
  const p = tokens.cartas[id];
  const n = tokens.neutros;
  const H = W * tokens.razao;
  const Emb = EMBLEMAS[id];
  const Fig = PERSONAGENS[id];
  const def = CARTAS[id];
  const nome = tema.cartas[id].nome;
  const acao = def.acao ? tema.acoes[def.acao] : null;
  const custo = def.acao ? ACOES[def.acao].custo : 0;
  const bloqueia = def.bloqueia.map((a) => tema.acoes[a]).join(', ');
  const linhas: { rotulo: string; valor: string }[] = [
    { rotulo: 'Ação', valor: acao ? (custo ? `${acao} (${custo})` : acao) : '—' },
    { rotulo: 'Bloqueia', valor: bloqueia || '—' },
  ];

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${W} ${H}`}
      width={tamanho}
      height={tamanho * tokens.razao}
      role="img"
      aria-label={`${nome}. Ação: ${linhas[0].valor}. Bloqueia: ${linhas[1].valor}`}
    >
      <defs>
        <clipPath id={`${uid}j`}>
          <rect width="156" height="138" rx="8" />
        </clipPath>
        <clipPath id={`${uid}c`}>
          <rect x="0" y="0" width={W} height={H} rx="14" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${uid}c)`}>
        <Moldura W={W} H={H} n={n} />
        {/* janela da ilustracao */}
        <g transform="translate(22 54)">
          <g clipPath={`url(#${uid}j)`}>
            <Fig c={p} />
          </g>
          <rect x="-1" y="-1" width="158" height="140" rx="9" fill="none" stroke={n.contorno} strokeWidth="4.4" />
          <rect x="1" y="1" width="154" height="136" rx="7" fill="none" stroke={n.ouro} strokeWidth="1.6" />
        </g>
        {/* faixa do nome */}
        <path d={faixaTopoD} fill={p.faixa} stroke={n.contorno} strokeWidth="2.8" strokeLinejoin="round" />
        <path d="M30 20 H170" stroke="#fff" strokeWidth="1.6" opacity="0.35" strokeLinecap="round" />
        <text
          x={W / 2}
          y="39"
          textAnchor="middle"
          fontFamily={tokens.fontes.titulo}
          fontSize="19"
          fontWeight="800"
          letterSpacing="1.5"
          fill={n.contorno}
        >
          {nome.toUpperCase()}
        </text>
        {/* faixa de habilidade */}
        <path d={FAIXA_HAB} fill={n.pergaminho} stroke={n.contorno} strokeWidth="2.8" strokeLinejoin="round" />
        <path d="M30 206 Q100 198 170 206" fill="none" stroke={p.faixa} strokeWidth="3" strokeLinecap="round" opacity="0.9" />
        {linhas.map((l, i) => (
          <g key={l.rotulo} transform={`translate(${W / 2} ${222 + i * 28})`}>
            <text textAnchor="middle" fontFamily={tokens.fontes.titulo} fontSize="8.5" fontWeight="700" letterSpacing="1.8" fill={n.ouroEscuro}>
              {l.rotulo.toUpperCase()}
            </text>
            <text y="14" textAnchor="middle" fontFamily={tokens.fontes.texto} fontSize="14" fontWeight="700" fill={n.tinta}>
              {l.valor}
            </text>
          </g>
        ))}
        <path d="M60 248 H140" stroke={n.ouroEscuro} strokeWidth="0.9" opacity="0.5" />
        {/* selo do personagem sobre a juncao janela/faixa */}
        <g transform={`translate(${W / 2} 194)`}>
          <circle r="17" fill={p.faixa} stroke={n.contorno} strokeWidth="3" />
          <circle r="13" fill={p.escuro} stroke={n.ouroClaro} strokeWidth="1.4" />
          <g transform="scale(0.2)">
            <Emb cor={p.acento} fundo={p.escuro} />
          </g>
        </g>
      </g>
    </svg>
  );
}
