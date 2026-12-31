// Dinastias das Águias (Lei 7).
import { IDS, PV_POLEIRO } from './tabuleiro';
import { CARTA, COLUNAS, colocarGuerreiros, contar, descartar, governa, moverGuerreiros, naipeDe, pidDe, podeColocar, podeMover, pontuar, registrar, reserva, serve, temPecas, tirarDaMao, vagaLivre, type Coluna, type J, type Estado, type Lider, mapaDe, alcancaveis, vizinhas } from './estado';
import { iniciarBatalha } from './combate';

export const VIZIRES: Record<Lider, [Coluna, Coluna]> = {
  comandante: ['mover', 'batalhar'],
  despota: ['mover', 'construir'],
  construtor: ['recrutar', 'mover'],
  carismatico: ['recrutar', 'batalhar'],
};
const MAX_POLEIROS = 7;

export function escolherLider(G: Estado, lider: Lider) {
  if (!VIZIRES[lider] || G.lideresUsados.includes(lider)) return false;
  G.lider = lider;
  VIZIRES[lider].forEach((col, k) => G.decreto[col].push(-1 - k));
  return true;
}

export function preparar(G: Estado, lider: Lider, canto?: number) {
  const keep = IDS.find((i) => G.clareiras[i].fortaleza);
  const i = keep ? mapaDe(G).oposto[keep] : canto;
  if (!i || !mapaDe(G).cantos.includes(i) || !escolherLider(G, lider)) return false;
  G.clareiras[i].predios.push('poleiro');
  G.clareiras[i].guerreiros.aguias = 6;
  return true;
}

export function decretar({ G }: J, pid: string, carta: number, coluna: Coluna) {
  const ave = G.jogadores[pid].mao.includes(carta) && CARTA[carta].naipe === 'passaro';
  if (!COLUNAS.includes(coluna) || G.turno.decretadas >= 2 || (ave && G.turno.decretoPassaro)) return false;
  if (!tirarDaMao(G, pid, carta)) return false;
  G.decreto[coluna].push(carta);
  G.turno.decretadas++;
  if (ave) G.turno.decretoPassaro = true;
  return true;
}

/** Clareiras onde o novo poleiro pode cair (as de menos guerreiros). */
export function opcoesDeNovoPoleiro(G: Estado) {
  if (contar(G, 'poleiro') > 0) return [];
  const validas = IDS.filter((i) => vagaLivre(G, i) && podeColocar(G, i, 'aguias'));
  const total = (i: number) => Object.values(G.clareiras[i].guerreiros).reduce((s, n) => s + (n ?? 0), 0);
  const min = Math.min(...validas.map(total));
  return validas.filter((i) => total(i) === min);
}

export function novoPoleiro(G: Estado, i?: number) {
  const opcoes = opcoesDeNovoPoleiro(G);
  if (!opcoes.length) return true;
  if (i === undefined || !opcoes.includes(i)) return false;
  G.clareiras[i].predios.push('poleiro');
  colocarGuerreiros(G, i, 'aguias', 3);
  return true;
}

const recrutaQuantos = (G: Estado) => (G.lider === 'carismatico' ? 2 : 1);

/** Existe alguma forma de cumprir esta carta nesta coluna? */
export function daPraCumprir(G: Estado, carta: number, coluna: Coluna): boolean {
  const casa = IDS.filter((i) => serve(carta, naipeDe(G, i)));
  if (coluna === 'recrutar') {
    return reserva(G, 'aguias') >= recrutaQuantos(G) && casa.some((i) => G.clareiras[i].predios.includes('poleiro') && podeColocar(G, i, 'aguias'));
  }
  if (coluna === 'mover') return casa.some((i) => alcancaveis(G, 'aguias', i).some((v) => podeMover(G, 'aguias', i, v, 1)));
  if (coluna === 'batalhar') {
    return casa.some((i) => (G.clareiras[i].guerreiros.aguias ?? 0) > 0 &&
      G.ordem.some((p) => G.jogadores[p].faccao !== 'aguias' && temPecas(G, i, G.jogadores[p].faccao)));
  }
  return contar(G, 'poleiro') < MAX_POLEIROS && casa.some((i) => podePoleiro(G, i));
}
const podePoleiro = (G: Estado, i: number) =>
  governa(G, i) === 'aguias' && !G.clareiras[i].predios.includes('poleiro') && vagaLivre(G, i) && podeColocar(G, i, 'aguias');

/** Avança as colunas; se nenhuma carta da coluna puder ser cumprida, Tumulto. */
export function conferirDecreto(j: J) {
  const { G } = j;
  const t = G.turno;
  if (t.coluna < 0 || t.coluna >= 4 || G.batalha || G.pendente.length) return;
  while (!t.pendentes.length) {
    t.coluna++;
    if (t.coluna >= 4) return;
    t.pendentes = [...G.decreto[COLUNAS[t.coluna]]];
  }
  if (!t.pendentes.some((c) => daPraCumprir(G, c, COLUNAS[t.coluna]))) tumulto(j);
}

export function cumprir(
  j: J, carta: number, args: { clareira: number; para?: number; n?: number; alvo?: string },
) {
  const { G } = j;
  const t = G.turno;
  const k = t.pendentes.indexOf(carta);
  const coluna = COLUNAS[t.coluna];
  const i = args?.clareira;
  if (k < 0 || !G.clareiras[i] || !serve(carta, naipeDe(G, i))) return false;
  if (coluna === 'recrutar') {
    if (!G.clareiras[i].predios.includes('poleiro') || !podeColocar(G, i, 'aguias') || reserva(G, 'aguias') < recrutaQuantos(G)) return false;
    colocarGuerreiros(G, i, 'aguias', recrutaQuantos(G));
    registrar(G, `aguias recrutaram em ${i}`);
  } else if (coluna === 'mover') {
    if (!moverGuerreiros(j, 'aguias', i, args.para!, args.n!)) return false;
  } else if (coluna === 'batalhar') {
    const alvo = args.alvo ? G.jogadores[args.alvo]?.faccao : undefined;
    if (!alvo || !iniciarBatalha(j, 'aguias', alvo, i)) return false;
  } else {
    if (contar(G, 'poleiro') >= MAX_POLEIROS || !podePoleiro(G, i)) return false;
    G.clareiras[i].predios.push('poleiro');
    registrar(G, `aguias fizeram um poleiro em ${i}`);
  }
  t.pendentes.splice(k, 1);
  return true;
}

export function tumulto({ G }: J) {
  const pid = pidDe(G, 'aguias')!;
  const todas = COLUNAS.flatMap((c) => G.decreto[c]);
  pontuar(G, pid, -todas.filter((c) => c < 0 || CARTA[c].naipe === 'passaro').length);
  for (const c of todas) descartar(G, c);
  for (const col of COLUNAS) G.decreto[col] = [];
  G.lideresUsados.push(G.lider!);
  if (G.lideresUsados.length === 4) G.lideresUsados = [];
  G.lider = null;
  G.turno.coluna = 4;
  G.turno.pendentes = [];
  G.pendente.push({ tipo: 'novoLider', quem: pid });
  registrar(G, 'Tumulto nas Águias!');
}

export const pontosDoAnoitecer = (G: Estado) => (contar(G, 'poleiro') ? PV_POLEIRO[contar(G, 'poleiro') - 1] : 0);
export const comprasExtras = (G: Estado) => (contar(G, 'poleiro') >= 3 ? 1 : 0) + (contar(G, 'poleiro') >= 6 ? 1 : 0);
