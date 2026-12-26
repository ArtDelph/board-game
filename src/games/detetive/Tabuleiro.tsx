import { motion } from 'motion/react';
import type { DetetiveState } from '../../../games/detetive/game';
import { CENTRO, COMODOS, LADO, PASSAGEM, PLANTA, SALA, SUSPEITOS, VAOS, casa, ehCorredor, salaEm, type Ret } from '../../../games/detetive/regras';
import { ARTE_COMODOS, PISOS, Peao, imagem } from '../../../assets/detetive';

const mola = { type: 'spring', stiffness: 260, damping: 28 } as const;
const T = '#1b2250';
const CORREDOR = Array.from({ length: LADO * LADO }, (_, i) => i).filter(ehCorredor);
const area = ([x, y, w, h]: Ret) => ({ gridColumn: `${x + 1} / span ${w}`, gridRow: `${y + 1} / span ${h}` });
const rets = (lista: Ret[]) => lista.map(([x, y, w, h]) => <rect key={`${x}-${y}`} x={x} y={y} width={w} height={h} />);

/** Aresta entre a casa (x, y) e a vizinha na direção (dx, dy). */
const aresta = (x: number, y: number, dx: number, dy: number) =>
  dx ? `M${x + (dx > 0 ? 1 : 0)} ${y}v1` : `M${x} ${y + (dy > 0 ? 1 : 0)}h1`;
const vaos = new Set(VAOS.map((v) => aresta(...v.dentro, v.fora[0] - v.dentro[0], v.fora[1] - v.dentro[1])));
const PAREDES = PLANTA.map((_, i) => {
  let d = '';
  for (let y = 0; y < LADO; y++) for (let x = 0; x < LADO; x++) {
    if (salaEm(x, y) !== i) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const a = aresta(x, y, dx, dy);
      if (salaEm(x + dx, y + dy) !== i && !vaos.has(a)) d += a;
    }
  }
  return d;
});
const caixa = (lista: Ret[]) => {
  const x = Math.min(...lista.map((r) => r[0])), y = Math.min(...lista.map((r) => r[1]));
  return { x, y, width: Math.max(...lista.map((r) => r[0] + r[2])) - x, height: Math.max(...lista.map((r) => r[1] + r[3])) - y };
};
/** Quebra o nome em duas linhas quando não cabe na largura do cômodo. */
function linhas(nome: string, largura: number) {
  if (nome.length * 0.47 <= largura - 0.4 || !nome.includes(' ')) return [nome];
  const p = nome.split(' '), k = Math.ceil(p.length / 2);
  return [p.slice(0, k).join(' '), p.slice(k).join(' ')];
}

/** Desenho fixo da mansão: pisos, paredes, portas com soleira, passagens, escada central e nomes. */
function Planta({ pode }: { pode: Set<number> }) {
  const arte = imagem('tabuleiro'); // com a pintura, o código só desenha o que precisa ser exato
  return (
    <svg viewBox={`0 0 ${LADO} ${LADO}`} className="det-planta" data-arte={arte ? true : undefined} aria-hidden="true">
      <defs>
        <pattern id="det-piso" width="2" height="2" patternUnits="userSpaceOnUse"><path fill="#e9d6a9" d="M0 0h1v1H0zM1 1h1v1H1z" /></pattern>
        {PLANTA.map((r, i) => <clipPath key={i} id={`det-clip-${i}`}>{rets(r)}</clipPath>)}
      </defs>
      {arte ? (
        <>
          <image href={arte} width={LADO} height={LADO} preserveAspectRatio="none" />
          <g fill="none" stroke="#1b225030" strokeWidth=".04">{CORREDOR.map((c) => <rect key={c} x={c % LADO} y={Math.floor(c / LADO)} width="1" height="1" />)}</g>
        </>
      ) : (
        <>
          <rect width={LADO} height={LADO} fill="#fbf1d8" />
          <rect width={LADO} height={LADO} fill="url(#det-piso)" />
        </>
      )}
      {PLANTA.map((r, i) => {
        const [x, y, w, h] = r[0], foto = imagem(`m${i}`), box = caixa(r), nome = linhas(COMODOS[i], w);
        const meio = y + h * 0.4 - (nome.length - 1) * 0.45;
        const outro = PASSAGEM[i];
        return (
          <g key={i}>
            <g clipPath={`url(#det-clip-${i})`}>
              {!arte && <rect {...box} fill={PISOS[i]} />}
              {!arte && (foto ? <image href={foto} {...box} preserveAspectRatio="xMidYMid slice" />
                : <svg x={x + w / 2 - 1.2} y={y + h - 2.5} width="2.4" height="2.4" viewBox="0 0 100 100" opacity=".6">{ARTE_COMODOS[i]}</svg>)}
              {pode.has(SALA + i) && <rect {...box} className="det-realce" />}
            </g>
            {!arte && <path d={PAREDES[i]} fill="none" stroke={T} strokeWidth=".24" strokeLinecap="square" />}
            {nome.map((l, k) => <text key={l} x={x + w / 2} y={meio + k * 0.95} fontSize=".9">{l}</text>)}
            {outro !== undefined && (
              // Alçapão no canto de fora, com a seta apontando para o canto oposto.
              <g transform={`translate(${x === 0 ? 0.15 : x + w - 1.45} ${y === 0 ? 0.15 : y + h - 1.45}) scale(.81)`}>
                <rect width="1.6" height="1.6" rx=".2" fill="#3a2230" stroke="#f2b632" strokeWidth=".18" />
                <path d="M.3 .55h1M.3 .9h1M.3 1.25h1" stroke="#f2b63288" strokeWidth=".12" />
                <path d="M.35 .35L1.2 1.2M1.25 .65V1.25H.65" fill="none" stroke="#fffdf7" strokeWidth=".18"
                  transform={`rotate(${x === 0 ? (y === 0 ? 0 : -90) : y === 0 ? 90 : 180} .8 .8)`} />
              </g>
            )}
          </g>
        );
      })}
      {VAOS.map((v) => {
        const dx = v.fora[0] - v.dentro[0], dy = v.fora[1] - v.dentro[1];
        const cx = v.dentro[0] + 0.5 + dx / 2, cy = v.dentro[1] + 0.5 + dy / 2;
        return (
          <g key={`${v.fora}`} transform={`translate(${cx} ${cy}) rotate(${dx ? 90 : 0})`}>
            <rect x="-.5" y="-.2" width="1" height=".4" fill={pode.has(SALA + v.sala) ? '#d8432a' : '#c98a4b'} stroke={T} strokeWidth=".07" />
            <path d="M-.5 -.34v.68M.5 -.34v.68" stroke={T} strokeWidth=".24" />
          </g>
        );
      })}
      {!arte && (
        <>
          <g fill="#8a5a3b" stroke="#8a5a3b" strokeWidth=".3" strokeLinejoin="round">{rets(CENTRO)}</g>
          <path d="M9.8 9.8h4.4M9.8 10.5h4.4M9.8 11.2h4.4" stroke="#f3e0b0" strokeWidth=".22" />
        </>
      )}
      <g stroke={T} strokeWidth=".14" strokeLinejoin="round">
        <path d="M10.4 11.6h3.2v2.1h-3.2z" fill="#fffaf0" />
        <path d="M10.4 11.6l1.6 1.2 1.6-1.2" fill="none" />
        <circle cx="12" cy="12.85" r=".34" fill="#d8432a" />
      </g>
      <text x="12" y="14.6" fontSize=".85">O Caso</text>
    </svg>
  );
}

export function Tabuleiro({ G, destinos, eu, onIr, nomeDoPeao }: { G: DetetiveState; destinos: number[]; eu?: string; onIr: (lugar: number) => void; nomeDoPeao: (s: number) => string | null }) {
  const pode = new Set(destinos);
  const peao = (s: number) => {
    const dono = nomeDoPeao(s), txt = dono ? `${SUSPEITOS[s]} (${dono})` : SUSPEITOS[s];
    return (
      <motion.span key={s} layoutId={`det-peao-${s}`} transition={mola} className="det-peao" title={txt} role="img" aria-label={txt}
        data-eu={(eu !== undefined && G.peao[eu] === s) || undefined} data-vez={G.peao[G.vez] === s || undefined}>
        <Peao suspeito={s} />
      </motion.span>
    );
  };
  const em = (lugar: number) => G.lugar.flatMap((l, s) => (l === lugar ? [peao(s)] : []));
  return (
    <motion.div className="det-tab" layoutRoot role="group" aria-label="Mansão">
      <Planta pode={pode} />
      <div className="det-grade">
        {PLANTA.flatMap((r, i) => (pode.has(SALA + i) ? r.map((ret, k) => (
          <button key={`${i}-${k}`} type="button" className="det-sala" style={area(ret)} onClick={() => onIr(SALA + i)}
            tabIndex={k ? -1 : undefined} aria-hidden={k ? true : undefined} aria-label={`Entrar: ${COMODOS[i]}`} />
        )) : []))}
        {PLANTA.map(([[x, y, w, h]], i) => (
          // Os peões ficam na metade de baixo do cômodo, sem cobrir o nome.
          <div key={COMODOS[i]} className="det-sala__peoes" style={area([x, y + Math.floor(h / 2), w, Math.ceil(h / 2)])}>{em(SALA + i)}</div>
        ))}
        {CORREDOR.map((c) => {
          const x = c % LADO, y = Math.floor(c / LADO), dentro = em(c), vai = pode.has(c);
          if (!vai && !dentro.length) return null;
          return vai
            ? <button key={c} type="button" className="det-casa" data-vai style={area([x, y, 1, 1])} onClick={() => onIr(c)} aria-label={`Andar até a coluna ${x + 1}, linha ${y + 1}${VAOS.some((v) => casa(...v.fora) === c) ? ', em frente a uma porta' : ''}`}>{dentro}</button>
            : <span key={c} className="det-casa" style={area([x, y, 1, 1])}>{dentro}</span>;
        })}
      </div>
    </motion.div>
  );
}
