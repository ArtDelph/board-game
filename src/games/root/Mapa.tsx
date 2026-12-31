// Mapa de outono em SVG: posições tiradas do mapa oficial (608x557, aqui em dobro).
import { MARCOS, type Marco } from '../../../games/root/marcos';
import { IDS, MAPAS, type Faccao } from '../../../games/root/tabuleiro';
import { fechados, governa, mapaDe, vizinhas, type Estado, type Local } from '../../../games/root/estado';
import { arte, artePeca, FACCAO, NAIPE, nomeDaPeca, PECA } from './arte';

export const RAIO = 100;
export const RAIO_MATA = 34;
function Peca({ p, x, y, s }: { p: string; x: number; y: number; s: number }) {
  const url = artePeca(p);
  const [nome, cor] = PECA[p];
  return (
    <g>
      <title>{nome}</title>
      {url ? <image href={url} x={x} y={y} width={s} height={s} /> : <>
        <rect x={x} y={y} width={s} height={s} rx={s / 6} fill={cor} stroke="#1b2250" strokeWidth="2" />
        <text x={x + s / 2} y={y + s * 0.68} fontSize={s * 0.45} textAnchor="middle" fill="#fff">{nome.slice(0, 2)}</text>
      </>}
    </g>
  );
}

function Guerreiro({ f, n, x, y }: { f: Faccao; n?: number; x: number; y: number }) {
  const url = arte(`guerreiro-${f}`);
  return (
    <g>
      <title>{n === undefined ? FACCAO[f].nome : `${n} ${FACCAO[f].nome}`}</title>
      <circle cx={x} cy={y} r="26" fill={FACCAO[f].cor} stroke="#fffdf7" strokeWidth="3" />
      {url ? <image href={url} x={x - 23} y={y - 25} width="46" height="46" />
        : <text x={x} y={y + 9} fontSize="24" textAnchor="middle" fill="#fff">{FACCAO[f].letra}</text>}
      {n !== undefined && <><circle cx={x + 19} cy={y + 17} r="15" fill="#fffdf7" stroke="#1b2250" strokeWidth="2.5" />
        <text x={x + 19} y={y + 24} fontSize="21" fontWeight="700" textAnchor="middle" fill="#1b2250">{n}</text></>}
    </g>
  );
}

interface Props {
  G: Estado;
  marcadas: (number | undefined)[];
  floresta?: number;
  florestas: boolean; // mostrar as matas clicáveis (Malandro)
  aoTocar: (l: Local) => void;
}

export function Mapa({ G, marcadas, floresta, florestas, aoTocar }: Props) {
  const fundo = arte(`mapa-${G.mapa}`);
  const { pos: POS, matas: MATAS, rios } = mapaDe(G);
  const caminhos = [...new Set(IDS.flatMap((a) => vizinhas(G, a).filter((b) => b > a).map((b) => `${a}-${b}`)))]
    .map((s) => s.split('-').map(Number) as [number, number]);
  const meio = (a: number, b: number) => [(POS[a][0] + POS[b][0]) / 2, (POS[a][1] + POS[b][1]) / 2];
  const local = G.local;
  const teclas = (l: Local) => (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); aoTocar(l); } };
  return (
    <svg className="rt-mapa" viewBox="0 0 1216 1114" role="group" aria-label="Mapa da Floresta">
      <rect width="1216" height="1114" rx="30" fill="#b9c29a" />
      {fundo && <image href={fundo} width="1216" height="1114" preserveAspectRatio="xMidYMid slice" opacity=".85" />}
      {G.mapa === 'outono' && <path d="M690 0C650 140 480 190 520 260S620 390 750 500C640 650 640 720 680 800S560 900 410 850 190 840 0 920" fill="none" stroke="#8fc0cc" strokeWidth="34" opacity=".8" />}
      {G.mapa === 'outono' ? null : G.mapa === 'lago' ? <path d={`M${rios.map(([a]) => POS[a].join(' ')).join('L')}Z`} fill="#8fc0cc" stroke="#8fc0cc" strokeWidth="60" strokeLinejoin="round"><title>Lago</title></path>
        : rios.map(([a, b]) => <line key={`r${a}-${b}`} x1={POS[a][0]} y1={POS[a][1]} x2={POS[b][0]} y2={POS[b][1]} stroke="#8fc0cc" strokeWidth="34" strokeLinecap="round" opacity=".8" />)}
      {caminhos.map(([a, b]) => <line key={`${a}-${b}`} x1={POS[a][0]} y1={POS[a][1]} x2={POS[b][0]} y2={POS[b][1]} stroke="#f7f0df" strokeWidth="14" strokeDasharray="4 18" strokeLinecap="round" />)}
      {fechados(G).map(([a, b]) => <line key={`f${a}-${b}`} x1={POS[a][0]} y1={POS[a][1]} x2={POS[b][0]} y2={POS[b][1]} stroke="#4a2f35" strokeWidth="26" opacity=".85"><title>Caminho fechado {a}-{b}</title></line>)}
      {G.mapa === 'montanha' && <path d="M1110 130C900 260 760 470 586 446S300 700 176 923L40 1060" fill="none" stroke="#8fc0cc" strokeWidth="16" opacity=".7" />}
      {florestas && MATAS.map(([x, y], i) => (
        <g key={i} className="rt-clique" role="button" tabIndex={0} aria-label={`Floresta ${i + 1}`} onClick={() => aoTocar({ floresta: i })} onKeyDown={teclas({ floresta: i })}>
          <circle cx={x} cy={y} r={RAIO_MATA} fill="#3f6b4a" stroke={floresta === i ? '#d8432a' : '#f7f0df'} strokeWidth={floresta === i ? 9 : 3} />
          <text x={x} y={y + 9} fontSize="26" textAnchor="middle" fill="#f7f0df">F{i + 1}</text>
          {/* O Malandro fica sobre o marcador: não precisa de espaço a mais. */}
          {local && 'floresta' in local && local.floresta === i && <Guerreiro f="malandro" x={x} y={y} />}
        </g>
      ))}
      {IDS.map((i) => {
        const [x, y] = POS[i];
        const info = G.clareiras[i];
        const c = G.clareiras[i];
        const dono = governa(G, i);
        const vagas: (string | null)[] = [...(c.ruina ? ['ruina'] : []), ...c.predios];
        while (vagas.length < info.vagas) vagas.push(null);
        const tropas = (Object.entries(c.guerreiros) as [Faccao, number][]).filter(([, n]) => n > 0);
        if (local && 'clareira' in local && local.clareira === i) tropas.push(['malandro', 0]);
        // Trama fechada mostra o verso, exceto para os Corvos (que veem o tipo, apagado).
        const trama = c.trama ? (c.trama.tipo === '?' ? 'trama' : c.trama.tipo) : null;
        const fichas = [c.fortaleza && 'fortaleza', c.madeira > 0 && 'madeira', c.simpatia && 'simpatia', trama].filter(Boolean) as string[];
        const marcada = marcadas.includes(i);
        return (
          <g key={i} className="rt-clique" role="button" tabIndex={0} onClick={() => aoTocar({ clareira: i })} onKeyDown={teclas({ clareira: i })}
            aria-label={`Clareira ${i}, ${NAIPE[info.naipe].nome}. ${tropas.map(([f, n]) => `${n || ''} ${FACCAO[f].nome}`).join(', ')}. ${[...c.predios, ...fichas].map(nomeDaPeca).join(', ')}`}>
            <circle cx={x} cy={y} r={RAIO} fill="#f7f0df" stroke={marcada ? '#1b2250' : NAIPE[info.naipe].cor} strokeWidth={marcada ? 18 : 10} />
            {G.queimada === i && <circle cx={x} cy={y} r={RAIO - 6} fill="#3b2a20" opacity=".35"><title>Terra Arrasada</title></circle>}
            <text x={x} y={y - 68} fontSize="24" fontWeight="700" textAnchor="middle" fill="#1b2250">{i} · {NAIPE[info.naipe].nome}</text>
            {vagas.map((p, k) => {
              const vx = x - (vagas.length * 46) / 2 + k * 46 + 2;
              return p ? <Peca key={k} p={p} x={vx} y={y - 58} s={42} />
                : <rect key={k} x={vx} y={y - 58} width="42" height="42" rx="7" fill="none" stroke="#1b2250" strokeDasharray="5 5" opacity=".45" />;
            })}
            {/* Uma linha só (menor com 4+), para não cobrir as fichas. */}
            {tropas.map(([f, n], k) => {
              const s = tropas.length > 3 ? 0.75 : 1;
              const passo = tropas.length > 3 ? 46 : 60;
              const gx = x - (tropas.length - 1) * (passo / 2) + k * passo - 4 * s;
              return <g key={f} transform={`translate(${gx} ${y + 14}) scale(${s})`}><Guerreiro f={f} n={f === 'malandro' ? undefined : n} x={0} y={0} /></g>;
            })}
            {fichas.map((p, k) => (
              <g key={p} opacity={p === trama && !c.trama!.aberta && p !== 'trama' ? 0.6 : 1}>
                <Peca p={p} x={x - (fichas.length * 46) / 2 + k * 46 + 4} y={y + 48} s={36} />
                {p === 'madeira' && c.madeira > 1 && <text x={x - (fichas.length * 46) / 2 + k * 46 + 40} y={y + 90} fontSize="22" fontWeight="700" textAnchor="middle" fill="#1b2250">{c.madeira}</text>}
              </g>
            ))}
            {(Object.keys(MARCOS) as Marco[]).filter((m) => G.marcos[m] === i).map((m) => (
              <text key={m} x={x} y={y - 87} fontSize="18" textAnchor="middle"><title>{MARCOS[m].nome}: {MARCOS[m].efeito}</title>{MARCOS[m].icone}</text>
            ))}
            {dono && <rect x={x - 30} y={y + 96} width="60" height="14" rx="7" fill={FACCAO[dono].cor} stroke="#fffdf7" strokeWidth="2"><title>Governada por {FACCAO[dono].nome}</title></rect>}
          </g>
        );
      })}
    </svg>
  );
}
