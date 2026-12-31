// Modo em dupla (pacote Asia). Mapa, vizinhança e metas conforme o manual (p. 10) e o apêndice (p. 1).
import { aoPagar, anota, antes, nomeDe } from './apoio';
import { bicoDe } from './bico';
import { ave } from './cartas';
import type { Estado } from './tipos';
import { PULAR, pergunta } from './poderes';
import type { Passo } from './poderes';
import { NOME_COMIDA, NOME_NINHO } from './tipos';
import type { Comida, Hab, Ninho } from './tipos';

export const LADO = 6;
export type Simbolo = { ninho?: Ninho; comida?: Comida; tamanho?: 'p' | 'g'; bico?: 'e' | 'd'; premio?: 'ovo' | 'carta' | 'dado' };

/**
 * 6x6 em tijolo (linhas 1, 3 e 5 deslocadas meia casa para a direita). n=ninho, c=comida, p/g=envergadura
 * (<50 / 50+ cm), be/bd=bico para a esquerda/direita; +d +c +o = prêmio dado, carta ou ovo.
 */
const DESENHO = [
  'nt nc+d p cs np nt',
  'cf ci+d np ci be+d nc',
  'np+c cr ns cp+c be ci',
  'cs cp ci ci cs+o nc',
  'ns nc g cs p+o cr',
  'bd+c g ns+o bd nt cf',
];
/** Região de cada casa: as três têm 12, com contorno irregular. */
const REGIAO = ['ffffff', 'ffafff', 'afaaac', 'aaaccc', 'aaaccc', 'accccc'].join('');
const PREMIOS_CASA = { d: 'dado', c: 'carta', o: 'ovo' } as const;
function ler(x: string): Simbolo {
  const [s, q] = x.split('+');
  const base: Simbolo = s[0] === 'n' ? { ninho: s[1] as Ninho } : s[0] === 'c' ? { comida: s[1] as Comida }
    : s[0] === 'b' ? { bico: s[1] as 'e' | 'd' } : { tamanho: s as 'p' | 'g' };
  return q ? { ...base, premio: PREMIOS_CASA[q as 'd'] } : base;
}
export const MAPA: Simbolo[] = DESENHO.flatMap((l) => l.split(' ').map(ler));

export const habDe = (casa: number): Hab => REGIAO[casa] as Hab;
export const textoSimbolo = (s: Simbolo) =>
  (s.ninho ? `ninho ${NOME_NINHO[s.ninho]}` : s.comida ? NOME_COMIDA[s.comida] : s.bico ? `bico ${s.bico === 'e' ? '←' : '→'}`
    : s.tamanho === 'p' ? 'menos de 50 cm' : '50 cm ou mais') + (s.premio ? ` +${s.premio}` : '');

export function casasPara(G: Estado, id: string, hab: Hab, comidas: string[]): number[] {
  const a = ave(id);
  return MAPA.map((_, i) => i).filter((i) => {
    const s = MAPA[i];
    if (G.duet!.mapa[i] !== null || habDe(i) !== hab) return false;
    if (s.ninho) return a.ninho === s.ninho || a.ninho === 'e';
    // néctar gasto como néctar serve em qualquer casa de alimento
    if (s.comida) return comidas.includes(s.comida) || comidas.includes('n');
    if (s.bico) return bicoDe(id) === s.bico;
    return s.tamanho === 'p' ? a.env < 50 : a.env === 0 || a.env >= 50;
  });
}

/** Casas ligadas por linha no mapa: os lados e duas de cada fileira vizinha. */
export function vizinhas(i: number): number[] {
  const l = Math.floor(i / LADO), c = i % LADO, d = l % 2;
  return [[l, c - 1], [l, c + 1], [l - 1, c - 1 + d], [l - 1, c + d], [l + 1, c - 1 + d], [l + 1, c + d]]
    .filter(([y, x]) => y >= 0 && y < LADO && x >= 0 && x < LADO).map(([y, x]) => y * LADO + x);
}

export function maiorBloco(G: Estado, p: string): number {
  const vistas = new Set<number>();
  let melhor = 0;
  G.duet!.mapa.forEach((dono, i) => {
    if (dono !== p || vistas.has(i)) return;
    const pilha = [i];
    vistas.add(i);
    let n = 0;
    while (pilha.length) {
      const x = pilha.pop()!;
      n++;
      for (const v of vizinhas(x)) if (G.duet!.mapa[v] === p && !vistas.has(v)) { vistas.add(v); pilha.push(v); }
    }
    melhor = Math.max(melhor, n);
  });
  return melhor;
}

const borda = (i: number) => i < LADO || i >= LADO * (LADO - 1) || i % LADO === 0 || i % LADO === LADO - 1;
const minhas = (G: Estado, p: string) => G.duet!.mapa.flatMap((d, i) => (d === p ? [i] : []));
const linhasDe = (G: Estado, p: string) => Array.from({ length: LADO }, (_, l) => minhas(G, p).filter((i) => Math.floor(i / LADO) === l).length);
const simbolo = (s: Simbolo) => `${s.ninho ?? ''}|${s.comida ?? ''}|${s.tamanho ?? ''}|${s.bico ?? ''}`;
const noHab = (h: Hab) => (G: Estado, p: string) => minhas(G, p).filter((i) => habDe(i) === h).length;

/** As 12 faces das 6 fichas de meta da dupla. `menos`: ganha quem tem menos. */
export const METAS_DUET: { id: string; nome: string; menos?: boolean; conta(G: Estado, p: string): number }[] = [
  { id: 'duo-pares', nome: 'Fichas em casas de símbolo repetido', conta: (G, p) => { const s = minhas(G, p).map((i) => simbolo(MAPA[i])); return s.filter((x) => s.indexOf(x) !== s.lastIndexOf(x)).length; } },
  { id: 'duo-ninho', nome: 'Fichas em casas de ninho', conta: (G, p) => minhas(G, p).filter((i) => !!MAPA[i].ninho).length },
  { id: 'duo-comida', nome: 'Fichas em casas de alimento', conta: (G, p) => minhas(G, p).filter((i) => !!MAPA[i].comida).length },
  { id: 'duo-linha', nome: 'Fichas numa mesma linha do mapa', conta: (G, p) => Math.max(...linhasDe(G, p)) },
  { id: 'duo-linhas', nome: 'Linhas do mapa com ficha sua', conta: (G, p) => linhasDe(G, p).filter(Boolean).length },
  { id: 'duo-borda', nome: 'Fichas na borda do mapa', conta: (G, p) => minhas(G, p).filter(borda).length },
  { id: 'duo-miolo', nome: 'Fichas fora da borda', conta: (G, p) => minhas(G, p).filter((i) => !borda(i)).length },
  { id: 'duo-premio', nome: 'Menos fichas em casas com prêmio', menos: true, conta: (G, p) => minhas(G, p).filter((i) => !!MAPA[i].premio).length },
  { id: 'duo-floresta', nome: 'Fichas na floresta', conta: noHab('f') },
  { id: 'duo-campo', nome: 'Fichas no campo', conta: noHab('c') },
  { id: 'duo-alagado', nome: 'Fichas no alagado', conta: noHab('a') },
  { id: 'duo-total', nome: 'Fichas no mapa', conta: (G, p) => minhas(G, p).length },
];
export const PREMIO_DUET = [2, 3, 4, 5];

export const passoDuet: Passo = ({ G }, t, resp) => {
  const casas = casasPara(G, t.ave, t.hab, t.comidas ?? []);
  if (!resp) {
    return pergunta(t.p, 'duet', `Ficha no mapa da dupla (${ave(t.ave).nome})`, [
      ...casas.map((i) => ({ id: String(i), txt: `L${Math.floor(i / LADO) + 1} C${(i % LADO) + 1}: ${textoSimbolo(MAPA[i])}` })),
      { id: 'reserva', txt: 'Guardar para renovar bandeja ou comedouro' }, PULAR,
    ]);
  }
  if (resp === 'pular') return;
  if (resp === 'reserva') { G.duet!.reserva[t.p]++; return; }
  G.duet!.mapa[+resp] = t.p;
  const premio = MAPA[+resp].premio;
  if (premio) antes(G, { t: premio, p: t.p });
  anota(G, `${nomeDe(t.p)} marcou o mapa da dupla.`);
};

/** Depois de pôr uma ave no modo dupla. Ave que conta em dobro leva 2 fichas. */
export function aposPor(G: Estado, p: string, id: string, hab: string, comidas: string[]) {
  if (!G.duet) return;
  antes(G, ...Array.from({ length: aoPagar(id)?.tipo === 'dobro' ? 2 : 1 }, () => ({ t: 'duet', p, ave: id, hab, comidas })));
}
export const temFicha = (G: Estado, p: string) => (G.duet?.reserva[p] ?? 0) > 0;
