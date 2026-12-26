import { girados, type Trecho } from '../../../games/beirario/pecas';

export const CORES = ['#d8432a', '#2b4bb5', '#f2b632', '#7a3f98', '#e86aa6'];
const NOME = { r: 'rio', e: 'estrada', v: 'vila' };
const LADO = ['norte', 'leste', 'sul', 'oeste'];
const DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const meio = (l: number) => [50 + DIR[l][0] * 50, 50 + DIR[l][1] * 50];

export const rotulo = (s: Trecho) => `${NOME[s.t]} ${s.lados.length === 4 ? '' : `(${s.lados.map((l) => LADO[l]).join(', ')})`}${s.bonus ? (s.t === 'r' ? ' com cardume' : ' com coreto') : ''}`.trim();

/** Onde fica o chapéu de um trecho (cada trecho de uma peça cai num ponto diferente). */
export function ponto({ t, lados }: Trecho): [number, number] {
  const sx = lados.reduce((s, l) => s + DIR[l][0], 0), sy = lados.reduce((s, l) => s + DIR[l][1], 0);
  if (lados.length === 1) return [50 + sx * 33, 50 + sy * 33];
  if (t !== 'v') return sx || sy ? [50 + sx * 12.5, 50 + sy * 12.5] : [50 + DIR[lados[0]][0] * 24, 50 + DIR[lados[0]][1] * 24];
  return [50 + (sx * 50) / lados.length, 50 + (sy * 50) / lados.length];
}

/** Contorno da vila: desenhado numa posição base e girado. */
function vila({ lados }: Trecho): [string, number] {
  const tem = (l: number) => lados.includes(l);
  if (lados.length === 1) return ['M0 0Q50 60 100 0Z', lados[0]];
  if (lados.length === 4) return ['M0 0H100V100H0Z', 0];
  if (lados.length === 3) return ['M0 0H100V100Q50 55 0 100Z', ([0, 1, 2, 3].find((l) => !tem(l))! + 2) % 4];
  if (tem((lados[0] + 2) % 4)) return ['M0 0H100Q68 50 100 100H0Q32 50 0 0Z', lados[0] % 2];
  return ['M0 0H100V100Q55 45 0 0Z', tem((lados[0] + 1) % 4) ? lados[0] : lados[1]];
}

function caminho({ lados }: Trecho) {
  const [a, b] = lados.map(meio);
  return lados.length === 2 ? `M${a}Q50 50 ${b}` : lados.map((l) => `M${meio(l)}L50 50`).join('');
}

export function Chapeu({ p, x, y }: { p: string; x: number; y: number }) {
  return (
    <g data-assento={p} transform={`translate(${x} ${y})`}>
      <ellipse cy="5" rx="14" ry="6.5" fill={CORES[Number(p) % 5]} stroke="#1b2250" strokeWidth="2.5" />
      <path d="M-8 4Q-8-11 0-11T8 4Q0 8-8 4Z" fill={CORES[Number(p) % 5]} stroke="#1b2250" strokeWidth="2.5" />
      <text y="2" textAnchor="middle" fontSize="10" fontWeight="800" fill="#fff" stroke="#1b2250" strokeWidth="2.5" paintOrder="stroke">{Number(p) + 1}</text>
    </g>
  );
}

export function Peca({ t, r, chapeus = [], numeros }: { t: number; r: number; chapeus?: { seg: number; p: string }[]; numeros?: boolean }) {
  const trechos = girados(t, r);
  const de = (tipo: Trecho['t']) => trechos.filter((s) => s.t === tipo);
  const pontas = de('e').length > 1 && de('e').every((s) => s.lados.length === 1);
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true" style={{ display: 'block' }}>
      <rect width="100" height="100" fill="#a9c97e" />
      {[[14, 18], [84, 80], [18, 82], [83, 20]].map(([x, y]) => <path key={`${x}${y}`} d={`M${x} ${y - 8}l7 13h-14z`} fill="#5f8a46" />)}
      {de('r').map((s, i) => (
        <g key={i} fill="none">
          <path d={caminho(s)} stroke="#2f6f9c" strokeWidth="22" />
          <path d={caminho(s)} stroke="#6fb6e0" strokeWidth="17" />
          {s.lados.length === 1 && <circle cx="50" cy="50" r="15" fill="#6fb6e0" stroke="#2f6f9c" strokeWidth="3" />}
        </g>
      ))}
      {de('e').map((s, i) => (
        <g key={i} fill="none">
          <path d={caminho(s)} stroke="#1b2250" strokeWidth="14" />
          <path d={caminho(s)} stroke="#f1d59c" strokeWidth="9" />
          {s.lados.length === 1 && !pontas && <circle cx="50" cy="50" r="8" fill="#8a5a2b" stroke="#1b2250" strokeWidth="2" />}
        </g>
      ))}
      {pontas && <rect x="38" y="38" width="24" height="24" rx="5" fill="#fffdf7" stroke="#1b2250" strokeWidth="3" />}
      {de('v').map((s, i) => {
        const [d, giro] = vila(s);
        const [x, y] = ponto(s);
        return (
          <g key={i}>
            <path d={d} transform={`rotate(${giro * 90} 50 50)`} fill="#e9a178" stroke="#1b2250" strokeWidth="2.5" />
            <path d={`M${x - 11} ${y + 9}v-11l7-7 7 7v11z`} fill="#d8432a" stroke="#1b2250" strokeWidth="2" />
            {s.bonus && <path d={`M${x + 4} ${y + 9}v-14h-4l11-10 11 10h-4v14z`} fill="#f2b632" stroke="#1b2250" strokeWidth="2" />}
          </g>
        );
      })}
      {de('r').filter((s) => s.bonus).map((s, i) => {
        const [x, y] = ponto(s);
        return <path key={i} d={`M${x - 9} ${y}q9-9 16 0-7 9-16 0l-6 6v-12z`} fill="#f2b632" stroke="#1b2250" strokeWidth="1.5" />;
      })}
      <rect width="100" height="100" fill="none" stroke="#1b2250" strokeOpacity=".35" />
      {chapeus.map((c) => { const [x, y] = ponto(trechos[c.seg]); return <Chapeu key={c.seg} p={c.p} x={x} y={y} />; })}
      {numeros && trechos.map((s, i) => {
        const [x, y] = ponto(s);
        return <g key={i}><circle cx={x} cy={y} r="11" fill="#fffdf7" stroke="#1b2250" strokeWidth="2.5" /><text x={x} y={y + 5} textAnchor="middle" fontSize="14" fontWeight="800" fill="#1b2250">{i + 1}</text></g>;
      })}
    </svg>
  );
}
