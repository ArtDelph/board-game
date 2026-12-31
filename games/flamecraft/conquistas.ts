// Conquistas do solo: págs. 18-19 do manual base e págs. 18-19 de Dragons & Dragons.
// Ficaram de fora as recompensas que são lojas, visitantes ou times de híbridos sem texto legível (ver
// docs/flamecraft.md) e "Shrieking Eels" (o elemento de cada escama não é legível).
import { BENS, LOJAS_SOLO, dragao, encanto, type Bem } from './dados';
import type { FcState } from './game';

/** O que só existe no último instante, antes de as moedas virarem fama. */
export interface Retrato { moedas: number; bens: number; visitantes: number; modulos: boolean }
interface Conquista {
  id: string; nome: string; exige: string; expansao?: boolean;
  /** `trocar`: [sai, entra] no baralho de lojas. */
  trocar?: [string, string]; lojas?: string[]; chiques?: string[]; escamas?: string[];
  cumpre: (G: FcState, r: Retrato) => boolean;
}

const naVila = (G: FcState) => G.vila.filter((c) => !!c);
const encantosNaVila = (G: FcState) => naVila(G).flatMap((c) => c!.encantos);
const seis = (t: Bem) => (G: FcState) => naVila(G).flatMap((c) => c!.vagas.flat()).filter((d) => dragao(d).tipos.includes(t)).length >= 6;

export const CONQUISTAS: Conquista[] = [
  { id: 'duzia', nome: 'Meia Dúzia', exige: '6 dragões de Pão na vila', trocar: ['bolos', 'atelie'], chiques: ['vila-pao'], cumpre: seis('pao') },
  { id: 'dedo', nome: 'Dedo Verde', exige: '6 dragões de Erva na vila', lojas: ['salvia'], chiques: ['vila-erva'], cumpre: seis('erva') },
  { id: 'purpurina', nome: 'Chuva de Brilho', exige: '6 dragões de Cristal na vila', trocar: ['balanca', 'banco'], chiques: ['vila-cristal'], cumpre: seis('cristal') },
  { id: 'metal', nome: 'Metal Pesado', exige: '6 dragões de Ferro na vila', chiques: ['vila-ferro'], cumpre: seis('ferro') },
  { id: 'alquimia', nome: 'Mestre das Poções', exige: '6 dragões de Poção na vila', chiques: ['vila-pocao'], cumpre: seis('pocao') },
  { id: 'sabor', nome: 'Cidade do Sabor', exige: '6 dragões de Carne na vila', chiques: ['vila-carne'], cumpre: seis('carne') },
  { id: 'mercados', nome: 'Senhor dos Mercados', exige: '12 lojas na vila', trocar: ['poco', 'beco'], cumpre: (G) => naVila(G).length >= 12 },
  { id: 'festas', nome: 'Alma da Festa', exige: '8 visitantes cumpridos', trocar: ['cera', 'bazar'], chiques: ['turma'], cumpre: (_, r) => r.visitantes >= 8 },
  { id: 'encantada', nome: 'Vila Encantada', exige: '4 lojas com 3 encantamentos cada', chiques: ['estouro', 'pares'], cumpre: (G) => naVila(G).filter((c) => c!.encantos.length >= 3).length >= 4 },
  { id: 'magia', nome: 'Outro Tipo de Magia', exige: '2 encantamentos de cada ofício na vila', cumpre: (G) => BENS.every((b) => encantosNaVila(G).filter((e) => encanto(e).tipo === b).length >= 2) },
  { id: 'tesouro', nome: 'Dono do Tesouro', exige: 'entregar 9 moedas no fim', chiques: ['ouro'], cumpre: (_, r) => r.moedas >= 9 },
  { id: 'doar', nome: 'Dar até Doer', exige: 'menos de 3 bens e nenhuma moeda', expansao: true, cumpre: (_, r) => r.bens < 3 && r.moedas === 0 },
  { id: 'dinheiro', nome: 'Mostre o Dinheiro', exige: 'mais moedas que bens', expansao: true, cumpre: (_, r) => r.moedas > r.bens },
  { id: 'bolo', nome: 'Que Comam Bolo', exige: 'jogar com o Parque das Artes', expansao: true, cumpre: (G) => G.opc.parques },
  { id: 'aconchego', nome: 'Aconchego', exige: 'jogar com as Escamas Anciãs', expansao: true, cumpre: (G) => G.opc.ancioes },
  { id: 'estrelas', nome: 'Cavaleiro das Estrelas', exige: '6 escamas suas', expansao: true, escamas: ['mare-1', 'astral-0'], cumpre: (G) => Object.values(G.jog)[0].melhorias.length >= 6 },
];
/** Sem nada implementado para liberar, a conquista não pode gastar uma das escolhas. */
export const temPremio = (id: string) => { const c = conquista(id); return !!(c.trocar || c.lojas || c.chiques || c.escamas); };
export const conquista = (id: string) => CONQUISTAS.find((c) => c.id === id)!;
/** Lista vinda de fora: só ids conhecidos, sem repetir. */
export const validas = (x: unknown): string[] => (Array.isArray(x) ? CONQUISTAS.map((c) => c.id).filter((id) => x.includes(id)) : []);

/** Requisitos cumpridos no fim; as da expansão exigem um módulo. */
export const conquistasCumpridas = (G: FcState, r: Retrato) => CONQUISTAS.filter((c) => (!c.expansao || r.modulos) && c.cumpre(G, r)).map((c) => c.id);

/** Põe nos baralhos do solo o que as conquistas liberam. Só antes do primeiro turno; repetir não duplica. */
export function aplicarConquistas(G: FcState, ids: string[], sh: <T>(a: T[]) => T[]) {
  const novas = ids.filter((id) => !G.opc.conquistas.includes(id));
  if (!novas.length || G.turnos > 0) return;
  G.opc.conquistas = [...G.opc.conquistas, ...novas];
  const todas = G.opc.conquistas.map(conquista);
  const trocas = new Map(todas.flatMap((c) => (c.trocar ? [c.trocar] : [])));
  G.lojas = sh([...LOJAS_SOLO.map((l) => trocas.get(l) ?? l), ...todas.flatMap((c) => c.lojas ?? [])]);
  G.chiques = sh([...G.chiques, ...novas.flatMap((id) => conquista(id).chiques ?? [])]);
  if (G.opc.ancioes) G.melBaralho = sh([...G.melBaralho, ...novas.flatMap((id) => conquista(id).escamas ?? [])]);
}
