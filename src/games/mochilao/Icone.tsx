import { CASAS } from '../../../games/mochilao/tabuleiro';

/** Desenhos próprios de cada casa (traço 24x24), por nome. */
const TRACOS: Record<string, string> = {
  'Rodoviária': 'M4 6h16v10H4zM4 11h16M8 6v5M14 6v5M7 19v-3M17 19v-3',
  'Cartão-postal': 'M3 6h18v12H3zM13 6v12M16 9h2v3h-2zM5 15l3-4 3 4',
  'Engarrafamento': 'M3 10l2-4h6l2 4v4H3zM13 17l1-3h5l2 3v3h-8zM5 14v2M11 14v2',
  'Festa junina': 'M3 4q9 6 18 0M6 6v4l2-2 2 2V7M14 7v3l2-2 2 2V6M12 21v-3M8 21l4-7 4 7z',
  'Carona': 'M8 21v-9h6l5 1v6l-3 2zM8 12l2-8 3 1v7M4 12v9',
  'Alter do Chão': 'M3 18q4-3 9 0t9 0M6 14q6-5 12 0M12 12V6M12 6q-4-2-6 1M12 6q4-2 6 1',
  'Ver-o-Peso': 'M5 20V10h14v10M5 10V5l2 3M19 10V5l-2 3M9 20v-5h6v5',
  'Teatro Amazonas': 'M4 20V12h16v8M7 12q5-9 10 0M12 7V4M8 20v-5M12 20v-5M16 20v-5',
  'Barco de rio': 'M3 15h18l-3 5H6zM6 15v-4h11v4M8 11V7h7v4',
  'Jalapão': 'M2 19q5-9 9-4t11 4M17 5a2 2 0 1 0 .1 0M3 21h18',
  'Bonito': 'M4 12q7-7 13 0-6 7-13 0zM17 12l4-4v8zM8 11v.5',
  'Pantanal': 'M9 21l2-8q-5-1-3-5t6-1l-1 3 3 3-3 1 1 7M14 7l6 2',
  'Chapada dos Veadeiros': 'M2 20V9h6l2 11M22 20V9h-6l-2 11M11 9v11M13 9v11',
  'Brasília': 'M3 19h18M5 19q0-6 4-6t4 6M13 14q4 6 8 0M12 13V4M14 13V4',
  'Trem da serra': 'M5 5h14v11H5zM5 11h14M8 20l2-4M16 20l-2-4M9 8h6',
  'Cataratas do Iguaçu': 'M3 6h5v12M21 6h-5v12M10 6v11M12 6v11M14 6v11M3 20q4-3 9 0t9 0',
  'Gramado': 'M4 20v-8l8-8 8 8v8zM12 20v-6M4 12h16M8 16h.5M16 16h.5',
  'Florianópolis': 'M2 17h20M6 17V6M18 17V6M2 12q4-2 4-6 6 10 12 0 0 4 4 6M12 17v-6',
  'Jardim Botânico': 'M4 20v-7q8-14 16 0v7zM4 13h16M12 6v14M8 9v11M16 9v11',
  'Pelourinho': 'M3 20V9l3-3 3 3v11M9 20V7l3-3 3 3v13M15 20V9l3-3 3 3v11M6 12v2M12 10v2M18 12v2',
  'Jangada': 'M3 19h18M12 19V3q9 6 7 12h-7',
  'Lençóis Maranhenses': 'M2 14q6-8 11-2t9 0M2 20h20M7 17h7M16 17h2',
  'Porto de Galinhas': 'M12 21q1-8-1-12M11 9q-6-3-7 2M11 9q-3-6-7-3M11 9q5-5 8 1M11 9q2-5 7-4M6 21h13',
  'Fernando de Noronha': 'M4 18q1-12 4-10l2 6 3-8q3-1 5 12M2 21q5-3 10 0t10 0',
  'Ouro Preto': 'M5 20V9h3v11M16 20V9h3v11M8 12l4-4 4 4M5 9q1.500-4 3 0M16 9q1.500-4 3 0M8 20h8M11 20v-4h2v4M12 8V4',
  'Avenida Paulista': 'M4 20V9h5v11M10 20V4h5v16M16 20v-9h4v9M12.500 4V2M3 20h18',
  'Balão': 'M12 3a6 6 0 0 1 6 6q0 4-4 7h-4q-4-3-4-7a6 6 0 0 1 6-6zM10 19h4v3h-4zM12 3v13',
  'Paraty': 'M3 20V10h8v10M13 20V8h8v12M3 10l4-3 4 3M13 8l4-3 4 3M6 20v-5h2v5M16 20v-5h2v5',
  'Cristo Redentor': 'M12 8v9M4 9h16M12 5a1 1 0 1 0 .1 0M9 17h6M5 21q7-7 14 0',
};
export const Icone = ({ i }: { i: number }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={TRACOS[CASAS[i].nome]} /></svg>
);
const PONTOS: Record<number, [number, number][]> = {
  1: [[12, 12]], 2: [[7, 7], [17, 17]], 3: [[7, 7], [12, 12], [17, 17]], 4: [[7, 7], [17, 7], [7, 17], [17, 17]],
  5: [[7, 7], [17, 7], [12, 12], [7, 17], [17, 17]], 6: [[7, 6], [17, 6], [7, 12], [17, 12], [7, 18], [17, 18]],
};
export const Dado = ({ v }: { v: number }) => (
  <svg className="mo-dado" viewBox="0 0 24 24" role="img" aria-label={`Dado ${v}`}><rect x="1" y="1" width="22" height="22" rx="5" fill="#fffaf0" stroke="#1b2250" strokeWidth="2" />{PONTOS[v]?.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="2.1" fill="#d8432a" />)}</svg>
);
