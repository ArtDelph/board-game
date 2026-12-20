import type { Tipo } from '../../games/unstable/cartas';
import { NOME_TIPO, tokensUnstable as T } from './tokens';

/** Quebra texto em linhas de ate `max` caracteres (SVG nao quebra sozinho). */
function linhas(s: string, max: number): string[] {
  const out: string[] = [];
  let l = '';
  for (const p of s.split(/\s+/)) {
    if (!p) continue;
    if ((l + ' ' + p).trim().length > max) { if (l) out.push(l); l = p; } else l = (l + ' ' + p).trim();
  }
  if (l) out.push(l);
  return out;
}

const UNI: Partial<Record<Tipo, true>> = { bebe: true, basico: true, magico: true };

/** Desenho central por tipo (unicornio para Unicornios; varinha/seta/raio para as demais). */
function Arte({ tipo, cor }: { tipo: Tipo; cor: string }) {
  const c = T.cor;
  if (UNI[tipo]) {
    const s = tipo === 'bebe' ? 0.8 : 1;
    return (
      <g transform={`translate(80 72) scale(${s}) translate(-80 -72)`}>
        <path d="M50 104V82c0-18 13-31 31-33l14-11 4 16c9 5 13 13 10 21l-9 2-6-4-8 4v27" fill={c.papel} stroke={c.azul} strokeWidth="3" strokeLinejoin="round" />
        <path d="M95 38l12-24-3 26" fill={c.ouroClaro} stroke={c.azul} strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M81 49c-14 2-21 13-21 27M74 51c-6 6-8 15-6 24" fill="none" stroke={cor} strokeWidth="5" strokeLinecap="round" />
        <circle cx="97" cy="58" r="3" fill={c.azul} />
        {tipo === 'magico' && <path d="M38 40l2.4 5.2 5.6.8-4.1 3.9 1 5.6-4.9-2.7-4.9 2.7 1-5.6-4.1-3.9 5.6-.8Z" fill={c.ouro} stroke={c.azul} strokeWidth="1.5" strokeLinejoin="round" />}
      </g>
    );
  }
  if (tipo === 'magia') return (
    <g stroke={c.azul} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M52 104l46-46" fill="none" />
      <path d="M108 30l4.5 10 10.5 1.5-7.7 7.3 1.9 10.5L108 54l-9.2 5.3 1.9-10.5-7.7-7.3 10.5-1.5Z" fill={c.ouro} />
      <circle cx="62" cy="50" r="4" fill={cor} /><circle cx="122" cy="86" r="3" fill={cor} /><circle cx="76" cy="34" r="2.5" fill={cor} />
    </g>
  );
  if (tipo === 'instant') return <path d="M88 26L56 76h22l-6 36 34-52H84Z" fill={c.ouro} stroke={c.azul} strokeWidth="3" strokeLinejoin="round" />;
  const up = tipo === 'upgrade';
  return (
    <g stroke={c.azul} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="80" cy="70" r="36" fill={up ? c.ouroClaro : '#f6c7bb'} />
      <path d={up ? 'M80 94V48M62 66l18-18 18 18' : 'M80 46v46M62 74l18 18 18-18'} fill="none" />
    </g>
  );
}

/** Face gerada (160x225) para cartas sem imagem: faixa do tipo, arte, nome e texto PT-BR. */
export function Face({ nome, tipo, texto, className = 'un-face' }: { nome: string; tipo: Tipo; texto: string; className?: string }) {
  const c = T.cor;
  const cor = T.tipo[tipo];
  const claro = tipo === 'instant' || tipo === 'downgrade' || tipo === 'magico';
  const nl = linhas(nome, 20);
  const tl = linhas(texto, 34).slice(0, 7);
  return (
    <svg className={className} viewBox="0 0 160 225" role="img" aria-label={nome}>
      <rect x="2" y="2" width="156" height="221" rx="10" fill={c.papel} stroke={c.azul} strokeWidth="3" />
      <rect x="8" y="8" width="144" height="122" rx="7" fill={cor} fillOpacity=".22" stroke={cor} strokeWidth="2" />
      <Arte tipo={tipo} cor={cor} />
      <rect x="8" y="122" width="144" height={10 + nl.length * 12} rx="5" fill={cor} stroke={c.azul} strokeWidth="2" />
      {nl.map((l, i) => (
        <text key={i} x="80" y={135 + i * 12} textAnchor="middle" fill={claro ? c.papel : c.azul} fontFamily={T.fonte.titulo} fontWeight="800" fontSize="11">{l}</text>
      ))}
      {tl.map((l, i) => (
        <text key={i} x="80" y={148 + nl.length * 12 + i * 9.6} textAnchor="middle" fill={c.azul} fontFamily={T.fonte.texto} fontSize="7.6">{l}</text>
      ))}
      <text x="80" y="217" textAnchor="middle" fill={c.mudo} fontFamily={T.fonte.texto} fontWeight="700" fontSize="7" letterSpacing="1">{NOME_TIPO[tipo].toUpperCase()}</text>
    </svg>
  );
}
