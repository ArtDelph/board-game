// Marquesa de Gato (Lei 6).
import { IDS, MADEIRA_CUSTO, PV_PREDIO } from './tabuleiro';
import { colocarGuerreiros, contar, governa, naipeDe, pontuar, registrar, reserva, gastar, vagaLivre, podeColocar, serve, CARTA, type J, type Estado, mapaDe, vizinhas } from './estado';

export type Edificio = 'serraria' | 'oficina' | 'recrutador';
const MADEIRA_TOTAL = 8;

export function preparar(G: Estado, canto: number, serraria: number, oficina: number, recrutador: number) {
  if (!mapaDe(G).cantos.includes(canto)) return false;
  const perto = [canto, ...vizinhas(G, canto)];
  const escolhas: [Edificio, number][] = [['serraria', serraria], ['oficina', oficina], ['recrutador', recrutador]];
  if (escolhas.some(([, i]) => !perto.includes(i))) return false;
  if (perto.some((i) => escolhas.filter((e) => e[1] === i).length > G.clareiras[i].vagas - (G.clareiras[i].ruina ? 1 : 0))) return false;
  G.clareiras[canto].fortaleza = true;
  for (const i of IDS) if (i !== mapaDe(G).oposto[canto]) G.clareiras[i].guerreiros.marquesa = 1;
  for (const [tipo, i] of escolhas) G.clareiras[i].predios.push(tipo);
  return true;
}

export const serrarias = (G: Estado) => IDS.flatMap((i) => G.clareiras[i].predios.filter((p) => p === 'serraria' && podeColocar(G, i, 'marquesa')).map(() => i));
export const recrutadores = (G: Estado) => IDS.flatMap((i) => G.clareiras[i].predios.filter((p) => p === 'recrutador' && podeColocar(G, i, 'marquesa')).map(() => i));

/** Se faltam peças, o jogador escolhe onde colocar. */
function escolher(todas: number[], limite: number, escolhidas?: number[]) {
  if (limite <= 0) return [];
  if (todas.length <= limite) return todas;
  if (!Array.isArray(escolhidas) || escolhidas.length !== limite) return null;
  const resto = [...todas];
  for (const i of escolhidas) {
    const k = resto.indexOf(i);
    if (k < 0) return null;
    resto.splice(k, 1);
  }
  return escolhidas;
}

export function produzirMadeira(G: Estado, escolhidas?: number[]) {
  const onde = escolher(serrarias(G), MADEIRA_TOTAL - contar(G, 'madeira'), escolhidas);
  if (!onde) return false;
  for (const i of onde) G.clareiras[i].madeira++;
  return true;
}

export function recrutar(G: Estado, escolhidas?: number[]) {
  if (G.turno.recrutou) return false;
  const onde = escolher(recrutadores(G), reserva(G, 'marquesa'), escolhidas);
  if (!onde?.length) return false;
  for (const i of onde) colocarGuerreiros(G, i, 'marquesa', 1);
  G.turno.recrutou = true;
  registrar(G, `marquesa recrutou ${onde.length}`);
  return true;
}

/** Clareiras ligadas à obra por uma cadeia que a Marquesa governa. */
export function redeDeMadeira(G: Estado, alvo: number) {
  if (governa(G, alvo) !== 'marquesa') return [];
  const rede = [alvo];
  for (let k = 0; k < rede.length; k++) {
    for (const v of vizinhas(G, rede[k])) if (!rede.includes(v) && governa(G, v) === 'marquesa') rede.push(v);
  }
  return rede;
}

export function construir({ G }: J, pid: string, i: number, tipo: Edificio, madeiraDe?: number[]) {
  if (!(tipo in PV_PREDIO) || !G.clareiras[i] || !vagaLivre(G, i) || !podeColocar(G, i, 'marquesa')) return false;
  const n = contar(G, tipo);
  if (n >= 6) return false;
  const rede = redeDeMadeira(G, i);
  const custo = MADEIRA_CUSTO[n];
  const disponivel = rede.flatMap((x) => Array<number>(G.clareiras[x].madeira).fill(x));
  if (!rede.length || disponivel.length < custo) return false;
  const paga = madeiraDe ? escolher(disponivel, custo, madeiraDe) : disponivel.slice(0, custo);
  if (!paga || paga.length !== custo) return false;
  for (const x of paga) G.clareiras[x].madeira--;
  G.clareiras[i].predios.push(tipo);
  registrar(G, `marquesa construiu ${tipo} em ${i}`);
  pontuar(G, pid, PV_PREDIO[tipo][n]);
  return true;
}

export function sobretrabalho({ G }: J, pid: string, carta: number, i: number) {
  const c = G.clareiras[i];
  if (!c?.predios.includes('serraria') || !podeColocar(G, i, 'marquesa') || contar(G, 'madeira') >= MADEIRA_TOTAL) return false;
  if (!gastar(G, pid, carta, naipeDe(G, i))) return false;
  c.madeira++;
  return true;
}

export function acaoExtra({ G }: J, pid: string, carta: number) {
  if (!G.jogadores[pid].mao.includes(carta) || CARTA[carta].naipe !== 'passaro' || !serve(carta, 'passaro')) return false;
  gastar(G, pid, carta, 'passaro');
  G.turno.acoes++;
  return true;
}

export const comprasExtras = (G: Estado) => (contar(G, 'recrutador') >= 3 ? 1 : 0) + (contar(G, 'recrutador') >= 5 ? 1 : 0);
