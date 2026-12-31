// Modo em dupla (pacote Asia). Regras do manual; o desenho do mapa é próprio.
import { aoPagar, anota, antes, nomeDe } from './apoio';
import { ave } from './cartas';
import type { Estado } from './tipos';
import { PULAR, pergunta } from './poderes';
import type { Passo } from './poderes';
import { HABS, NOME_COMIDA, NOME_NINHO } from './tipos';
import type { Comida, Hab, Ninho } from './tipos';

export const LADO = 6;
export type Simbolo = { ninho?: Ninho; comida?: Comida; tamanho?: 'p' | 'g'; premio?: 'ovo' | 'carta' | 'dado' };

/** 6x6: linhas 0-1 floresta, 2-3 campo, 4-5 alagado. n=ninho, c=comida, p/g=envergadura; maiúsculas dão prêmio. */
const DESENHO = [
  'nt ci p cf! np g',
  'cr! ns p ci nc! cs',
  'cs np! ct g cr! nt',
  'p! cf ns cs! ci np',
  'cp nc! g ns cp! p',
  'g! cp nt cr ns! cf',
];
function ler(x: string): Simbolo {
  const premio = x.includes('!') ? (['ovo', 'carta', 'dado'] as const)[(x.charCodeAt(0) + x.charCodeAt(1 % x.length)) % 3] : undefined;
  const s = x.replace(/!.*/, '');
  const base: Simbolo = s[0] === 'n' ? { ninho: s[1] as Ninho } : s[0] === 'c' ? { comida: s[1] as Comida } : { tamanho: s as 'p' | 'g' };
  return premio ? { ...base, premio } : base;
}
export const MAPA: Simbolo[] = DESENHO.flatMap((l) => l.split(' ').map(ler));

export const habDe = (casa: number): Hab => HABS[Math.floor(casa / (LADO * 2))];
export const textoSimbolo = (s: Simbolo) =>
  (s.ninho ? `ninho ${NOME_NINHO[s.ninho]}` : s.comida ? NOME_COMIDA[s.comida] : s.tamanho === 'p' ? 'menos de 50 cm' : '50 cm ou mais') + (s.premio ? ` +${s.premio}` : '');

export function casasPara(G: Estado, id: string, hab: Hab, comidas: string[]): number[] {
  const a = ave(id);
  return MAPA.map((_, i) => i).filter((i) => {
    const s = MAPA[i];
    if (G.duet!.mapa[i] !== null || habDe(i) !== hab) return false;
    if (s.ninho) return a.ninho === s.ninho || a.ninho === 'e';
    if (s.comida) return comidas.includes(s.comida);
    return s.tamanho === 'p' ? a.env < 50 : a.env === 0 || a.env >= 50;
  });
}

const vizinhas = (i: number) => [i - LADO, i + LADO, i % LADO ? i - 1 : -1, i % LADO < LADO - 1 ? i + 1 : -1].filter((x) => x >= 0 && x < LADO * LADO);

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
export const METAS_DUET: { id: string; nome: string; conta(G: Estado, p: string): number }[] = [
  { id: 'duo-linha', nome: 'Fichas numa mesma linha do mapa', conta: (G, p) => Math.max(0, ...Array.from({ length: LADO }, (_, l) => minhas(G, p).filter((i) => Math.floor(i / LADO) === l).length)) },
  { id: 'duo-borda', nome: 'Fichas na borda do mapa', conta: (G, p) => minhas(G, p).filter(borda).length },
  { id: 'duo-miolo', nome: 'Fichas fora da borda', conta: (G, p) => minhas(G, p).filter((i) => !borda(i)).length },
  { id: 'duo-premio', nome: 'Fichas em casas com prêmio', conta: (G, p) => minhas(G, p).filter((i) => !!MAPA[i].premio).length },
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
