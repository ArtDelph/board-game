// Metas de rodada (as 16 categorias do base) e cartas de bônus (próprias).
import { beijaEm, totalBeijas } from './americas';
import { ocupadas } from './apoio';
import { ave, ehBando, ehCacador } from './cartas';
import { HABS, NOME_HAB, NOME_NINHO } from './tipos';
import type { Ave, Hab, Jogador, Ninho, Opcoes, Pacote, Vaga } from './tipos';

export const vagas = (j: Jogador): { v: Vaga; hab: Hab; a: Ave }[] =>
  HABS.flatMap((hab) => j.mapa[hab].map((v) => ({ v, hab, a: ave(v.ave) })));

const temNinho = (a: Ave, ninho: string) => a.ninho === ninho || a.ninho === 'e';

export interface Meta { id: string; nome: string; conta(j: Jogador): number; pacote?: Pacote }

const NINHOS: Ninho[] = ['t', 'p', 'c', 's'];
export const METAS: Meta[] = [
  ...HABS.map((h) => ({ id: `aves-${h}`, nome: `Aves no(a) ${NOME_HAB[h]}`, conta: (j: Jogador) => j.mapa[h].length })),
  ...HABS.map((h) => ({ id: `ovos-${h}`, nome: `Ovos no(a) ${NOME_HAB[h]}`, conta: (j: Jogador) => j.mapa[h].reduce((s, v) => s + v.ovos, 0) })),
  ...NINHOS.map((n) => ({ id: `ninho-${n}`, nome: `Aves de ninho ${NOME_NINHO[n]} com ovo`, conta: (j: Jogador) => vagas(j).filter(({ v, a }) => temNinho(a, n) && v.ovos > 0).length })),
  ...NINHOS.map((n) => ({ id: `ovosninho-${n}`, nome: `Ovos em ninhos ${NOME_NINHO[n]}`, conta: (j: Jogador) => vagas(j).filter(({ a }) => temNinho(a, n)).reduce((s, { v }) => s + v.ovos, 0) })),
  { id: 'trios', nome: 'Trios de ovos (1 em cada habitat)', conta: (j) => Math.min(...HABS.map((h) => j.mapa[h].reduce((s, v) => s + v.ovos, 0))) },
  { id: 'aves', nome: 'Total de aves no mapa', conta: (j) => vagas(j).length },
  // Pacote Europa (as categorias do apêndice dele)
  ...([
    ['comida', 'Alimentos na reserva', (j: Jogador) => Object.values(j.comida).reduce((a, b) => a + b, 0)],
    ['mao', 'Cartas na mão', (j: Jogador) => j.nMao ?? j.mao.length],
    ['valiosas', 'Aves que valem mais de 4 pontos', (j: Jogador) => vagas(j).filter(({ a }) => a.pontos > 4).length],
    ['semovo', 'Aves sem ovo', (j: Jogador) => vagas(j).filter(({ v }) => v.ovos === 0).length],
    ['fileira', 'Aves na sua maior fileira', (j: Jogador) => Math.max(...HABS.map((h) => j.mapa[h].length))],
    ['colunas', 'Colunas completas', (j: Jogador) => Math.min(...HABS.map((h) => ocupadas(j.mapa[h])))],
    ['marrons', 'Aves com poder ativado', (j: Jogador) => vagas(j).filter(({ a }) => a.poder.startsWith('m:')).length],
    ['brancas', 'Aves sem poder ou só "ao entrar"', (j: Jogador) => vagas(j).filter(({ a }) => !a.poder || /^[bp]:/.test(a.poder)).length],
    ['sob', 'Aves com cartas sob elas', (j: Jogador) => vagas(j).filter(({ v }) => v.sob > 0).length],
    ['custo', 'Alimentos no custo das suas aves', (j: Jogador) => vagas(j).reduce((s, { a }) => s + a.custo.length, 0)],
  ] as const).map(([id, nome, conta]) => ({ id, nome, conta, pacote: 'europa' as const })),
];
METAS.push(
  { id: 'semmeta', nome: 'Sem meta (as rodadas seguintes têm 1 turno a mais)', conta: () => 0, pacote: 'oceania' },
  { id: 'postas', nome: 'Ações de pôr ave na rodada', conta: (j: Jogador) => j.acoes.j, pacote: 'oceania' },
);
METAS.push(
  ...['abelhinhas', 'brilhantes', 'esmeraldas', 'mangas', 'topázios'].map((g, i) => ({ id: `trilha-${i}`, nome: `Avanço na trilha: ${g}`, conta: (j: Jogador) => j.trilha?.[i] ?? 0, pacote: 'americas' as const })),
  { id: 'valores', nome: 'Valores de pontos diferentes entre suas aves', conta: (j: Jogador) => new Set([...vagas(j).map(({ a }) => a.pontos), ...(totalBeijas(j) ? [0] : [])]).size, pacote: 'americas' },
);
export const meta = (id: string) => METAS.find((m) => m.id === id)!;
export const ligado = (x: { pacote?: Pacote }, cfg: Opcoes) => !x.pacote || x.pacote === 'base' || !!cfg[x.pacote];

/** Pontos de 1º, 2º e 3º lugar em cada rodada. */
export const PREMIOS = [[4, 1, 0], [5, 2, 1], [6, 3, 2], [7, 4, 3]];

export interface Bonus {
  id: string;
  nome: string;
  desc: string;
  conta(j: Jogador): number;
  /** [mínimo, pontos] em ordem crescente; ou pontos por unidade. */
  faixas?: [number, number][];
  cada?: number;
  pacote?: Pacote;
  /** Teste por ave (usado pelo Automa); bônus sem ele não servem ao Automa. */
  serve?(a: Ave): boolean;
}

const porAve = (id: string, nome: string, desc: string, serve: (a: Ave) => boolean, resto: Pick<Bonus, 'faixas' | 'cada'>): Bonus => ({
  id, nome, desc, serve, conta: (j) => vagas(j).filter(({ a }) => serve(a)).length, ...resto,
});
const porVaga = (id: string, nome: string, desc: string, ok: (v: Vaga) => boolean, resto: Pick<Bonus, 'faixas' | 'cada'>): Bonus => ({
  id, nome, desc, conta: (j) => vagas(j).filter(({ v }) => ok(v)).length, ...resto,
});

const so = (h: Hab) => (a: Ave) => a.habitats.length === 1 && a.habitats[0] === h;
const come = (x: string) => (a: Ave) => a.custo.some((c) => c.split('/').includes(x));
const nomeTem = (re: RegExp) => (a: Ave) => re.test(a.nome.toLowerCase());

export const BONUS: Bonus[] = [
  porAve('mateiro', 'Mateiro', 'Aves que vivem só na floresta', so('f'), { faixas: [[3, 4], [5, 8]] }),
  porAve('campeiro', 'Campeiro', 'Aves que vivem só no campo', so('c'), { faixas: [[2, 3], [4, 8]] }),
  porAve('ribeirinho', 'Ribeirinho', 'Aves que vivem só no alagado', so('a'), { faixas: [[3, 3], [5, 7]] }),
  ...(['t', 'p', 'c', 's'] as Ninho[]).map((n) => porAve(`casa-${n}`, `Vizinhança de ninho ${NOME_NINHO[n]}`, `Aves de ninho ${NOME_NINHO[n]} ou estrela`, (a) => temNinho(a, n), { faixas: [[4, 4], [6, 7]] })),
  porVaga('ninhada', 'Ninhada cheia', 'Aves com pelo menos 4 ovos', (v) => v.ovos >= 4, { cada: 1 }),
  porVaga('berco', 'Berçário', 'Aves com pelo menos 1 ovo', (v) => v.ovos >= 1, { faixas: [[7, 3], [9, 6]] }),
  porAve('asas', 'Grandes asas', 'Aves com envergadura acima de 65 cm', (a) => a.env === 0 || a.env > 65, { faixas: [[4, 3], [6, 6]] }),
  porAve('miudos', 'Miudezas', 'Aves com envergadura de até 30 cm', (a) => a.env <= 30, { faixas: [[4, 3], [6, 6]] }),
  porAve('quintal', 'Gente de quintal', 'Aves que valem menos de 4 pontos', (a) => a.pontos < 4, { faixas: [[5, 3], [7, 6]] }),
  porAve('cacada', 'Olho de caçador', 'Aves caçadoras', ehCacador, { cada: 2 }),
  porAve('bando', 'Revoadas', 'Aves que juntam cartas sob si', ehBando, { faixas: [[2, 3], [3, 6]] }),
  porAve('inseto', 'Cardápio de insetos', 'Aves que custam inseto', come('i'), { faixas: [[5, 3], [7, 7]] }),
  porAve('pomar', 'Pomar', 'Aves que custam fruta', come('f'), { faixas: [[4, 3], [6, 7]] }),
  porAve('celeiro', 'Celeiro', 'Aves que custam semente', come('s'), { faixas: [[4, 3], [6, 7]] }),
  porAve('pescaria', 'Pescaria', 'Aves que custam peixe', come('p'), { cada: 2 }),
  porAve('roedores', 'Controle de roedores', 'Aves que custam roedor', come('r'), { cada: 2 }),
  porAve('cores', 'Aquarela', 'Aves com cor no nome', nomeTem(/azul|branc|pret|verde|roxa|amarel|vermelh|cinzent|castanh|ruiv|acanelad/), { faixas: [[4, 3], [6, 6]] }),
  porAve('anatomia', 'Anatomista', 'Aves com parte do corpo no nome', nomeTem(/asa|bico|cabeça|peito|cauda|rabo|coleira|coroa|penacho|topete|veste|sobrancelha|perna|coleirinho/), { faixas: [[2, 3], [4, 7]] }),
  {
    id: 'equilibrio', nome: 'Ecólogo', desc: 'Aves no seu habitat mais vazio', cada: 2,
    conta: (j) => Math.min(...HABS.map((h) => j.mapa[h].length)),
  },
  { id: 'colecao', nome: 'Colecionador', desc: 'Cartas na mão no fim', faixas: [[5, 4], [8, 7]], conta: (j) => j.nMao ?? j.mao.length },
  ...([
    porAve('fartura', 'Fartura', 'Aves que custam 3 alimentos', (a) => a.custo.length === 3, { faixas: [[2, 3], [3, 6], [5, 9]] }),
    porAve('fimdetarde', 'Fim de tarde', 'Aves com poder de fim de rodada', (a) => a.poder.startsWith('f:'), { faixas: [[2, 3], [4, 7]] }),
    porAve('vizinhas', 'Entre vizinhas', 'Aves com poder entre turnos', (a) => a.poder.startsWith('r:'), { cada: 2 }),
    porVaga('abrigo', 'Abrigo', 'Aves com cartas sob elas', (v) => v.sob > 0, { faixas: [[3, 4], [5, 7]] }),
    { id: 'colunas', nome: 'Alicerce', desc: 'Colunas completas', cada: 2, conta: (j: Jogador) => Math.min(...HABS.map((h) => ocupadas(j.mapa[h]))) },
  ] as Bonus[]).map((b) => ({ ...b, pacote: 'europa' as const })),
];
// beija-flor é menor que qualquer envergadura, vale 0 ponto e conta como ave na fileira dele
for (const b of BONUS) {
  const base = b.conta;
  if (b.id === 'miudos' || b.id === 'quintal') b.conta = (j) => base(j) + totalBeijas(j);
  if (b.id === 'equilibrio') b.conta = (j) => Math.min(...HABS.map((h) => j.mapa[h].length + beijaEm(j, h)));
}
export const bonus = (id: string) => BONUS.find((b) => b.id === id)!;

export function pontosBonus(id: string, j: Jogador): number {
  const b = bonus(id);
  const q = b.conta(j);
  if (b.cada) return q * b.cada;
  return b.faixas!.reduce((p, [min, pts]) => (q >= min ? pts : p), 0);
}
export const textoBonus = (b: Bonus) => (b.cada ? `${b.cada} por unidade` : b.faixas!.map(([m, p]) => `${m}+: ${p}`).join(' · '));
