import type { CSSProperties, ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Carta } from './games/baralho/Carta';
import type { Naipe, Valor } from './games/baralho/Carta';

export type PassoBaralho = { titulo: string; sub: string; texto: string; palco: ReactNode };

const CICLO = 6;

/** Item no fluxo (sem posição absoluta) que surge no ponto `de` (0..1) do ciclo. */
export function Surge({ de, ate = 0.93, children, style }: { de: number; ate?: number; children: ReactNode; style?: CSSProperties }) {
  const red = useReducedMotion();
  return (
    <motion.span style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 2, ...style }}
      initial={{ opacity: red ? 1 : 0 }}
      animate={red ? undefined : { opacity: [0, 0, 1, 1, 0], y: [-8, -8, 0, 0, 0] }}
      transition={{ duration: CICLO, repeat: Infinity, ease: 'easeInOut', times: [0, de, Math.min(de + 0.07, ate), ate, 1] }}>
      {children}
    </motion.span>
  );
}

export const Rot = ({ children, ruim, bom }: { children: ReactNode; ruim?: boolean; bom?: boolean }) => (
  <span style={{ padding: '2px 8px', borderRadius: 10, background: ruim ? '#d8432a' : bom ? '#f2b632' : '#f7f0df', color: ruim ? '#fff' : '#1b2250', font: "600 .72rem 'DM Sans',sans-serif", whiteSpace: 'nowrap' }}>{children}</span>
);

export const palcoBaralho = (cw = 28): CSSProperties => ({
  height: 'auto', minHeight: 92, padding: 8, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 4,
  ['--cw' as string]: `${cw}px`,
});

export function GradePassos({ passos }: { passos: PassoBaralho[] }) {
  return (
    <div className="pp-grade">
      {passos.map((p, i) => (
        <motion.article key={p.titulo} className="pp-card" initial={{ opacity: 0, y: 24, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 24, delay: i * 0.06 }}>
          <div className="pp-topo"><div><h4>{p.titulo}</h4><small>{p.sub}</small></div></div>
          <div className="pp-palco" aria-hidden="true" style={palcoBaralho()}>{p.palco}</div>
          <p>{p.texto}</p>
        </motion.article>
      ))}
    </div>
  );
}

const C = ({ n, v, verso }: { n?: Naipe; v?: Valor; verso?: boolean }) => <Carta naipe={n} valor={v} verso={verso} />;
const ORDEM: [Naipe, Valor][] = [['diamond', '4'], ['spade', '5'], ['heart', '6'], ['club', '7'], ['diamond', 'queen'], ['spade', 'jack'], ['heart', 'king'], ['club', '1'], ['spade', '2'], ['heart', '3']];

const PASSOS: PassoBaralho[] = [
  {
    titulo: 'Ordem das cartas', sub: 'da mais fraca à mais forte',
    texto: '4, 5, 6, 7, Q, J, K, A, 2, 3. O 3 é a mais forte; as manilhas vencem todas.',
    palco: (<>{ORDEM.map(([n, v], i) => <Surge key={i} de={0.03 + i * 0.05}><C n={n} v={v} /></Surge>)}</>),
  },
  {
    titulo: 'Manilha', sub: 'vira + 1',
    texto: 'Vira-se uma carta: a manilha é a seguinte na ordem. Entre elas, paus > copas > espadas > ouros.',
    palco: (<>
      <Surge de={0.03}><C n="heart" v="7" /><Rot>vira</Rot></Surge>
      <Surge de={0.3}><Rot bom>manilhas</Rot></Surge>
      <Surge de={0.4}><C n="club" v="queen" /></Surge><Surge de={0.5}><C n="heart" v="queen" /></Surge>
      <Surge de={0.6}><C n="spade" v="queen" /></Surge><Surge de={0.7}><C n="diamond" v="queen" /></Surge>
    </>),
  },
  {
    titulo: 'Uma vaza', sub: 'rodada',
    texto: 'Cada jogador joga uma carta; a mais forte vence a rodada. Quem vence 2 rodadas leva a mão (1 ponto).',
    palco: (<>
      <Surge de={0.05}><C n="spade" v="king" /><Rot>você</Rot></Surge>
      <Surge de={0.25}><C n="club" v="5" /><Rot>rival</Rot></Surge>
      <Surge de={0.45}><C n="heart" v="3" /><Rot bom>vence!</Rot></Surge>
      <Surge de={0.65}><C n="diamond" v="6" /><Rot>rival</Rot></Surge>
    </>),
  },
  {
    titulo: 'Pedir truco', sub: 'valendo 3',
    texto: 'Na sua vez, grite Truco. O rival aceita, corre (você leva os pontos atuais) ou aumenta: Seis, Nove, Doze.',
    palco: (<>
      <Surge de={0.05} ate={0.45}><Rot bom>TRUCO! (3)</Rot></Surge>
      <Surge de={0.3} ate={0.7}><Rot>Aceito</Rot></Surge>
      <Surge de={0.5} ate={0.9}><Rot ruim>Seis!</Rot></Surge>
      <Surge de={0.7}><Rot>Corro</Rot></Surge>
    </>),
  },
];

export function TrucoAnimado() {
  return <GradePassos passos={PASSOS} />;
}
