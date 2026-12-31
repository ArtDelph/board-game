// Pacote Americas: jardim de beija-flores e trilha por grupo. Regras e marcas da trilha do manual (p. 5); cartas próprias.
import { anota, antes, espaco, jog, nomeDe, todasVagas } from './apoio';
import type { Ctx } from './apoio';
import { PULAR, pergunta } from './poderes';
import type { Passo } from './poderes';
import { HABS, NOME_HAB } from './tipos';
import type { Estado, Hab, Jogador } from './tipos';

export const GRUPOS = ['abelhinhas', 'brilhantes', 'esmeraldas', 'mangas', 'topázios'];
export type Beneficio = 'nectar' | 'ovo' | 'fileira' | 'trilha';
export const TEXTO_BENEFICIO: Record<Beneficio, string> = { nectar: '1 néctar', ovo: '1 ovo', fileira: 'dado, ovo ou carta conforme a fileira', trilha: 'avança na trilha' };
const NOMES = [
  ['Besourinho-de-bico-vermelho', 'Estrelinha-ametista', 'Topetinho-vermelho', 'Beija-flor-abelha'],
  ['Cauda-longa-verde', 'Brilhante-do-leste', 'Topetinho-verde', 'Rabo-de-espinho'],
  ['Beija-flor-de-papo-branco', 'Besourinho-verde', 'Tesoura-verde', 'Safira-de-garganta-azul'],
  ['Beija-flor-de-orelha-violeta', 'Manga-preta', 'Beija-flor-rubi', 'Colibri-serrano'],
  ['Topázio-de-fogo', 'Rabo-branco-rubro', 'Jacobino-de-pescoço-branco', 'Balança-rabo'],
];
const BENEFICIOS: Beneficio[] = ['nectar', 'ovo', 'fileira', 'trilha'];
/** 40 cartas: 8 por grupo, cada espécie duas vezes. */
export const BEIJAS = NOMES.flatMap((nomes, grupo) => [0, 1].flatMap((copia) => nomes.map((nome, i) => ({
  id: `h${grupo}-${copia}-${i}`, nome, grupo, beneficio: BENEFICIOS[(i + copia + grupo) % 4],
}))));
const INDICE = new Map(BEIJAS.map((b) => [b.id, b]));
export const beija = (id: string) => INDICE.get(id)!;

/** Pontos por casa da trilha (a primeira é a de partida). */
export const PONTOS_TRILHA = [-3, 0, 1, 2, 3, 4, 6, 8, 10];
/** Casas (índices de PONTOS_TRILHA) que dão outra ação de beija-flor, por grupo (figura do manual, p. 5). */
export const MARCAS = [[4, 8], [2, 6], [1, 5], [3, 7], [4, 8]];
export const pontosTrilha = (j: Jogador) => (j.trilha ?? []).reduce((s, n) => s + PONTOS_TRILHA[n], 0);
export const beijaEm = (j: Jogador, h: Hab) => (j.bf?.[h] ? 1 : 0);
export const totalBeijas = (j: Jogador) => HABS.reduce((s, h) => s + beijaEm(j, h), 0);

function puxarBeija({ G, r }: Ctx): string | undefined {
  const j = G.jardim!;
  if (!j.baralho.length) { j.baralho = r.Shuffle(j.descarte); j.descarte = []; }
  return j.baralho.pop();
}
export function encherJardim(ctx: Ctx) {
  const j = ctx.G.jardim;
  if (j) j.casas = j.casas.map((c) => c ?? puxarBeija(ctx) ?? null);
}
export function renovarJardim(ctx: Ctx) {
  const j = ctx.G.jardim;
  if (!j) return;
  j.descarte.push(...j.casas.filter((c): c is string => !!c));
  j.casas = j.casas.map(() => null);
  encherJardim(ctx);
}
export function criarJardim(ctx: Ctx) {
  const { G, r } = ctx;
  G.jardim = { baralho: r.Shuffle(BEIJAS.map((b) => b.id)), descarte: [], casas: [null, null, null, null, null], devolvidos: [] };
  for (const p of G.ordem) Object.assign(G.jogadores[p], { bf: { f: null, c: puxarBeija(ctx)!, a: null }, trilha: [0, 0, 0, 0, 0] });
  encherJardim(ctx);
}

/** Avança na trilha; na última casa, o passo vai para outra coluna. */
function avancarTrilha(G: Estado, p: string, grupo: number) {
  const j = jog(G, p);
  const fim = PONTOS_TRILHA.length - 1;
  if (j.trilha![grupo] >= fim) { if (j.trilha!.some((n) => n < fim)) antes(G, { t: 'trilha', p }); return; }
  const n = ++j.trilha![grupo];
  if (MARCAS[grupo].includes(n)) antes(G, { t: 'beija', p, hab: null });
}

export const passoTrilha: Passo = ({ G }, t, resp) => {
  const j = jog(G, t.p);
  const livres = [0, 1, 2, 3, 4].filter((g) => j.trilha![g] < PONTOS_TRILHA.length - 1);
  if (!livres.length) return;
  if (!resp) return pergunta(t.p, 'trilha', 'Avançar qual coluna da trilha?', livres.map((g) => ({ id: String(g), txt: GRUPOS[g] })));
  avancarTrilha(G, t.p, +resp);
};

/** Ação de beija-flor: atrai para a fileira vazia ou devolve o que está nela. */
export const passoBeija: Passo = (ctx, t, resp) => {
  const { G } = ctx;
  const j = jog(G, t.p);
  const jd = G.jardim!;
  if (!t.hab) {
    if (!resp) return pergunta(t.p, 'habitat', 'Ação extra de beija-flor: em qual fileira?', [...HABS.map((h) => ({ id: h, txt: NOME_HAB[h] })), PULAR]);
    if (resp === 'pular') return;
    antes(G, { t: 'beija', p: t.p, hab: resp });
    return;
  }
  const hab = t.hab as Hab;
  const atual = j.bf![hab];
  if (!atual) {
    const ops = jd.casas.flatMap((c, i) => (c && !jd.devolvidos.includes(c) ? [{ id: String(i), txt: `${beija(c).nome} (${GRUPOS[beija(c).grupo]}; ${TEXTO_BENEFICIO[beija(c).beneficio]})` }] : []));
    if (!resp) return pergunta(t.p, 'beija', `Atrair um beija-flor para o(a) ${NOME_HAB[hab]}`, [...ops, { id: 'baralho', txt: 'Do baralho' }, PULAR]);
    if (resp === 'pular') return;
    const id = resp === 'baralho' ? puxarBeija(ctx) : jd.casas[+resp];
    if (!id) return;
    if (resp !== 'baralho') jd.casas[+resp] = null;
    j.bf![hab] = id;
    const { beneficio, nome } = beija(id);
    anota(G, `${nomeDe(t.p)} atraiu ${nome}.`);
    if (beneficio === 'nectar') j.comida.n++;
    else if (beneficio === 'ovo') { if (todasVagas(j).some((v) => espaco(v) > 0)) antes(G, { t: 'ovo', p: t.p }); }
    else if (beneficio === 'fileira') antes(G, { t: hab === 'f' ? 'dado' : hab === 'c' ? 'ovo' : 'carta', p: t.p });
    else antes(G, { t: 'trilha', p: t.p });
    return;
  }
  const voltar = beija(atual);
  {
    if (!resp) {
      return pergunta(t.p, 'beija', `Devolver ${voltar.nome} ao jardim: em qual casa?`, [
        ...jd.casas.map((c, i) => ({ id: String(i), txt: c ? `Cobrir ${beija(c).nome} (${GRUPOS[beija(c).grupo]})` : `Casa ${i + 1} (vazia)` })), PULAR,
      ]);
    }
    if (resp === 'pular') return;
    const coberto = jd.casas[+resp];
    if (coberto) jd.descarte.push(coberto);
    jd.casas[+resp] = atual;
    jd.devolvidos.push(atual);
    j.bf![hab] = null;
    const grupos = [...new Set([voltar.grupo, ...(coberto ? [beija(coberto).grupo] : [])])];
    if (grupos.length === 1) { avancarTrilha(G, t.p, grupos[0]); return; }
    antes(G, { t: 'subir', p: t.p, grupos });
  }
};

export const passoSubir: Passo = ({ G }, t, resp) => {
  if (!resp) return pergunta(t.p, 'trilha', 'Avançar qual coluna?', (t.grupos as number[]).map((g) => ({ id: String(g), txt: GRUPOS[g] })));
  avancarTrilha(G, t.p, +resp);
};
