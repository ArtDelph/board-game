import type { ReactNode } from 'react';
import { CARTAS, tipoDe } from '../../games/detetive/regras';

/** Cor de cada suspeito (0-5). */
export const CORES = ['#d8432a', '#f2b632', '#3f8f5b', '#2f5fb3', '#7a4a9e', '#fffdf7'];
/** Piso de cada cômodo (0-8). */
export const PISOS = ['#f6d9a8', '#f4c3b5', '#c9e2c0', '#f3e0b0', '#d9c3a5', '#bfd6f2', '#e6cfe6', '#efe6d2', '#cbd3e6'];
/** Imagens opcionais de img/: s0-s5, a0-a5, c0-c8 (cartas) e m0-m8 (piso). Sem o arquivo, fica o desenho SVG. */
const IMGS = import.meta.glob<string>('./img/*.webp', { eager: true, query: '?url', import: 'default' });
export const imagem = (nome: string): string | undefined => IMGS[`./img/${nome}.webp`];
const T = '#1b2250';
const traco = { stroke: T, strokeWidth: 3, strokeLinejoin: 'round', strokeLinecap: 'round' } as const;

// Desenhos em 100x100.
const ACESSORIOS: ReactNode[] = [
  // Dona Carmim: cabelo curto e flor
  <><path d="M27 48C24 20 76 20 73 48C68 36 58 33 50 33S32 36 27 48Z" fill="#3a2230" {...traco} /><circle cx="70" cy="30" r="8" fill="#d8432a" {...traco} /><circle cx="70" cy="30" r="2" fill="#f2b632" /></>,
  // Coronel Girassol: quepe e bigode
  <><path d="M26 34Q50 10 74 34L71 40H29Z" fill="#f2b632" {...traco} /><path d="M26 40H74L70 46H30Z" fill={T} /><path d="M50 57Q40 52 35 60Q44 64 50 60Q56 64 65 60Q60 52 50 57Z" fill="#8a5a2b" stroke={T} strokeWidth="2" /></>,
  // Chef Alecrim: chapéu de cozinha
  <><path d="M32 38V27C20 24 26 8 38 13C44 3 57 3 62 13C75 8 80 24 68 27V38Z" fill="#fffdf7" {...traco} /><path d="M32 32H68" {...traco} /></>,
  // Professor Anil: óculos e cabelo grisalho
  <><path d="M28 46C24 22 40 20 50 24C62 18 78 26 72 46Q66 34 50 34T28 46Z" fill="#c9cede" {...traco} /><g fill="#fffdf7" {...traco}><circle cx="41" cy="48" r="7.5" /><circle cx="59" cy="48" r="7.5" /></g></>,
  // Madame Ametista: turbante
  <><path d="M26 42C22 14 78 14 74 42Q50 28 26 42Z" fill="#7a4a9e" {...traco} /><path d="M32 30Q52 18 70 34" fill="none" {...traco} /><circle cx="50" cy="31" r="5" fill="#f2b632" {...traco} /></>,
  // Doutora Neve: cabelo claro preso
  <><circle cx="50" cy="17" r="9" fill="#e8d9a6" {...traco} /><path d="M27 48C24 18 76 18 73 48Q64 32 50 32T27 48Z" fill="#e8d9a6" {...traco} /></>,
];
const PELES = ['#f0c39c', '#e6b088', '#b97a50', '#f3d0b0', '#8d5a3a', '#f0c8a8'];
const Suspeito = ({ i }: { i: number }) => (
  <>
    <path d="M14 98C14 76 30 72 50 72S86 76 86 98Z" fill={CORES[i]} {...traco} />
    <path d="M42 62V74L50 82L58 74V62Z" fill={PELES[i]} {...traco} />
    <ellipse cx="50" cy="48" rx="21" ry="24" fill={PELES[i]} {...traco} />
    {i === 3 && ACESSORIOS[i]}
    <circle cx="42" cy="48" r="2.6" fill={T} /><circle cx="58" cy="48" r="2.6" fill={T} />
    {i !== 1 && <path d="M43 61Q50 66 57 61" fill="none" {...traco} />}
    {i !== 3 && ACESSORIOS[i]}
  </>
);
const ARMAS: ReactNode[] = [
  // Castiçal
  <><path d="M50 8C58 18 56 25 50 27C44 25 42 18 50 8Z" fill="#f2b632" {...traco} /><rect x="44" y="28" width="12" height="24" fill="#fffdf7" {...traco} /><path d="M34 52H66L60 61H40Z" fill="#d9a441" {...traco} /><path d="M46 61H54V78H46Z" fill="#d9a441" {...traco} /><path d="M28 90C30 80 70 80 72 90Z" fill="#d9a441" {...traco} /></>,
  // Corda
  <><g fill="none" stroke={T} strokeWidth="14" strokeLinecap="round"><ellipse cx="50" cy="42" rx="26" ry="24" /><path d="M58 64Q72 74 60 90" /></g><g fill="none" stroke="#d9b07a" strokeWidth="8" strokeLinecap="round"><ellipse cx="50" cy="42" rx="26" ry="24" /><path d="M58 64Q72 74 60 90" /></g><rect x="43" y="58" width="22" height="14" rx="5" fill="#b98a4e" {...traco} /></>,
  // Veneno
  <><rect x="42" y="8" width="16" height="12" rx="3" fill="#b98a4e" {...traco} /><path d="M42 20H58V34C74 40 78 54 78 68C78 84 70 92 50 92S22 84 22 68C22 54 26 40 42 34Z" fill="#7fbf8a" {...traco} /><circle cx="50" cy="60" r="13" fill="#fffdf7" {...traco} /><circle cx="45" cy="59" r="3" fill={T} /><circle cx="55" cy="59" r="3" fill={T} /><path d="M46 73V79M54 73V79" {...traco} /></>,
  // Faca
  <><path d="M42 60V22Q42 10 60 8V60Z" fill="#dfe4ee" {...traco} /><rect x="36" y="58" width="30" height="7" rx="3" fill="#f2b632" {...traco} /><rect x="43" y="65" width="16" height="28" rx="6" fill="#8a4b2b" {...traco} /></>,
  // Chave inglesa
  <path d="M33 8L33 26L50 34L67 26V8C82 16 82 38 60 46V84C60 96 40 96 40 84V46C18 38 18 16 33 8Z" fill="#aeb8cc" {...traco} />,
  // Tesoura
  <><path d="M34 8L58 62L50 66Z" fill="#dfe4ee" {...traco} /><path d="M66 8L42 62L50 66Z" fill="#dfe4ee" {...traco} /><circle cx="50" cy="54" r="3" fill={T} /><g fill="none" stroke={T} strokeWidth="12"><circle cx="34" cy="78" r="11" /><circle cx="66" cy="78" r="11" /></g><g fill="none" stroke="#d8432a" strokeWidth="6"><circle cx="34" cy="78" r="11" /><circle cx="66" cy="78" r="11" /></g></>,
];
export const ARTE_COMODOS: ReactNode[] = [
  // Cozinha: panela
  <><path d="M38 24Q34 16 40 10M52 24Q48 16 54 10M66 24Q62 16 68 10" fill="none" {...traco} /><rect x="24" y="42" width="52" height="40" rx="6" fill="#d8432a" {...traco} /><path d="M20 42H80" {...traco} strokeWidth="6" /><path d="M24 54H12M76 54H88" {...traco} strokeWidth="7" /><circle cx="50" cy="34" r="5" fill="#f2b632" {...traco} /></>,
  // Salão de festas: lustre
  <><path d="M50 6V30" {...traco} /><path d="M14 44Q50 84 86 44" fill="none" {...traco} strokeWidth="5" /><path d="M50 30L62 56L50 78L38 56Z" fill="#f2b632" {...traco} /><g fill="#fffdf7" {...traco}><rect x="9" y="28" width="10" height="16" /><rect x="81" y="28" width="10" height="16" /></g><circle cx="50" cy="86" r="5" fill="#bfd6f2" {...traco} /></>,
  // Jardim de inverno: planta
  <><path d="M50 62C46 40 26 38 16 22C40 18 52 34 50 62Z" fill="#3f8f5b" {...traco} /><path d="M50 62C52 36 66 24 84 20C84 42 68 54 50 62Z" fill="#6fb37f" {...traco} /><path d="M50 62C40 36 44 18 52 8C62 22 60 42 50 62Z" fill="#4f9f6b" {...traco} /><path d="M30 62H70L64 92H36Z" fill="#c9703f" {...traco} /></>,
  // Sala de jantar: prato e talheres
  <><circle cx="50" cy="50" r="28" fill="#fffdf7" {...traco} /><circle cx="50" cy="50" r="16" fill="#bfd6f2" {...traco} /><path d="M10 18V36Q10 42 14 42V84M18 18V36Q18 42 14 42M14 18V38" fill="none" {...traco} /><path d="M86 84V18Q96 30 92 52H86" fill="#dfe4ee" {...traco} /></>,
  // Biblioteca: livros
  <><rect x="16" y="24" width="16" height="58" fill="#d8432a" {...traco} /><rect x="32" y="16" width="14" height="66" fill="#f2b632" {...traco} /><rect x="46" y="30" width="16" height="52" fill="#3f8f5b" {...traco} /><path d="M64 32L78 27L92 78L78 82Z" fill="#2f5fb3" {...traco} /><path d="M8 84H94" {...traco} strokeWidth="6" /><path d="M20 36H28M36 28H42M50 42H58" {...traco} /></>,
  // Sala de jogos: bilhar
  <><path d="M12 12L84 84" stroke={T} strokeWidth="10" strokeLinecap="round" /><path d="M12 12L84 84" stroke="#d9b07a" strokeWidth="4" strokeLinecap="round" /><circle cx="66" cy="34" r="20" fill="#1b2250" {...traco} /><circle cx="66" cy="34" r="9" fill="#fffdf7" /><path d="M63.5 31L67 29V39" fill="none" stroke={T} strokeWidth="2.5" /><circle cx="32" cy="70" r="18" fill="#d8432a" {...traco} /></>,
  // Sala de estar: poltrona
  <><path d="M26 50V28Q26 14 50 14T74 28V50Z" fill="#7a4a9e" {...traco} /><path d="M12 46Q12 36 22 38Q30 40 30 60H70Q70 40 78 38Q88 36 88 46V80H12Z" fill="#9a6bbd" {...traco} /><path d="M20 80V90M80 80V90" {...traco} strokeWidth="6" /></>,
  // Hall: porta
  <><path d="M24 90V34Q24 10 50 10T76 34V90Z" fill="#c98a4b" {...traco} /><path d="M50 10V90" {...traco} /><path d="M32 40Q32 24 44 21V44H32ZM68 40Q68 24 56 21V44H68Z" fill="#bfd6f2" {...traco} /><circle cx="43" cy="60" r="3" fill={T} /><circle cx="57" cy="60" r="3" fill={T} /><path d="M12 90H88" {...traco} strokeWidth="6" /></>,
  // Escritório: máquina de escrever
  <><rect x="30" y="8" width="40" height="36" fill="#fffdf7" {...traco} /><path d="M38 18H62M38 27H56" {...traco} /><rect x="16" y="40" width="68" height="14" rx="7" fill="#aeb8cc" {...traco} /><path d="M22 54H78L88 88H12Z" fill="#2f5fb3" {...traco} /><g fill="#fffdf7"><circle cx="34" cy="65" r="4" /><circle cx="50" cy="65" r="4" /><circle cx="66" cy="65" r="4" /><circle cx="28" cy="78" r="4" /><circle cx="43" cy="78" r="4" /><circle cx="58" cy="78" r="4" /><circle cx="73" cy="78" r="4" /></g></>,
];

/** Arte de uma carta (0-20), sem moldura. */
export function Desenho({ carta }: { carta: number }) {
  const url = imagem(carta < 6 ? `s${carta}` : carta < 12 ? `a${carta - 6}` : `c${carta - 12}`);
  if (url) return <img src={url} alt="" draggable={false} />;
  return <svg viewBox="0 0 100 100" aria-hidden="true">{carta < 6 ? <Suspeito i={carta} /> : carta < 12 ? ARMAS[carta - 6] : ARTE_COMODOS[carta - 12]}</svg>;
}

const FUNDO = { suspeito: '#f4c3b5', arma: '#bfd6f2', comodo: '#f7dc7a' };
export const ROTULO = { suspeito: 'Suspeito', arma: 'Objeto', comodo: 'Cômodo' };
/** Carta completa (negativa = verso). Tamanho vem de quem usa. */
export function Carta({ carta }: { carta: number }) {
  if (carta < 0) return <span className="det-carta det-carta--verso" role="img" aria-label="Carta virada">?</span>;
  const tipo = tipoDe(carta);
  return (
    <span className="det-carta">
      <span className="det-carta__arte" style={{ background: FUNDO[tipo] }}><Desenho carta={carta} /></span>
      <span className="det-carta__faixa"><b>{CARTAS[carta]}</b><small>{ROTULO[tipo]}</small></span>
    </span>
  );
}

export function Peao({ suspeito }: { suspeito: number }) {
  return (
    <svg viewBox="0 0 40 52" className="det-peao__svg" aria-hidden="true">
      <path d="M5 49C6 34 15 32 15 22H25C25 32 34 34 35 49Z" fill={CORES[suspeito]} stroke={T} strokeWidth="3.5" strokeLinejoin="round" />
      <circle cx="20" cy="14" r="11" fill={CORES[suspeito]} stroke={T} strokeWidth="3.5" />
    </svg>
  );
}

const PONTOS: Record<number, number[][]> = {
  1: [[50, 50]], 2: [[30, 30], [70, 70]], 3: [[28, 28], [50, 50], [72, 72]], 4: [[30, 30], [70, 30], [30, 70], [70, 70]],
  5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]], 6: [[30, 26], [70, 26], [30, 50], [70, 50], [30, 74], [70, 74]],
};
export const Dado = ({ n }: { n: number }) => (
  <svg viewBox="0 0 100 100" className="det-dado" role="img" aria-label={`Dado: ${n}`}>
    <rect x="5" y="5" width="90" height="90" rx="20" fill="#fffdf7" stroke={T} strokeWidth="7" />
    {(PONTOS[n] ?? []).map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="9" fill="#d8432a" />)}
  </svg>
);
