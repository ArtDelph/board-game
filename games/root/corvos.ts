// Conspiração dos Corvos (Lei 13, expansão Submundo).
import { IDS, type NaipeClareira } from './tabuleiro';
import { CARTA, TIPOS_DE_TRAMA, colocarGuerreiros, limparClareira, naipeDe, podeColocar, pidDe, pontuar, registrar, removerPeca, reserva, serve, temPecas, tirarDaMao, descartar, type J, type Estado, type TipoTrama } from './estado';

export const NOME_TRAMA: Record<TipoTrama, string> = { bomba: 'Bomba', laco: 'Laço', extorsao: 'Extorsão', incursao: 'Incursão' };
export const tramas = (G: Estado) => IDS.filter((i) => G.clareiras[i].trama);
export const tramasDe = (G: Estado, tipo: TipoTrama) => IDS.filter((i) => G.clareiras[i].trama?.tipo === tipo).length;
export const tramasAbertas = (G: Estado) => IDS.filter((i) => G.clareiras[i].trama?.aberta).length;

/** Um guerreiro em uma clareira de cada naipe. */
export function preparar(G: Estado, clareiras: number[]) {
  if (!Array.isArray(clareiras) || clareiras.length !== 3 || !clareiras.every((i) => G.clareiras[i] && podeColocar(G, i, 'corvos'))) return false;
  if (new Set(clareiras.map((i) => naipeDe(G, i))).size !== 3) return false;
  for (const i of clareiras) colocarGuerreiros(G, i, 'corvos', 1);
  return true;
}

export function virar(j: J, pid: string, i: number) {
  const { G } = j;
  const c = G.clareiras[i];
  if (G.turno.recrutou || !c?.trama || c.trama.aberta || !(c.guerreiros.corvos! > 0)) return false;
  c.trama.aberta = true;
  G.turno.lutou = true; // fabricar vem antes
  const tipo = c.trama.tipo;
  registrar(G, `corvos revelaram ${NOME_TRAMA[tipo as TipoTrama]} na clareira ${i}`);
  pontuar(G, pid, tramasAbertas(G));
  if (tipo === 'bomba') {
    limparClareira(j, i, 'corvos');
    c.trama = null;
  } else if (tipo === 'extorsao') {
    for (const outro of G.ordem) {
      const o = G.jogadores[outro];
      if (outro === pid || !o.mao.length || !temPecas(G, i, o.faccao)) continue;
      G.jogadores[pid].mao.push(...o.mao.splice(j.rnd.Die(o.mao.length) - 1, 1));
    }
  }
  return true;
}

/** Gasta uma carta: um guerreiro em cada clareira do naipe (pássaro escolhe o naipe). */
export function recrutar(j: J, pid: string, carta: number, naipe?: NaipeClareira, escolhidas?: number[]) {
  const { G } = j;
  if (G.turno.recrutou || !G.jogadores[pid].mao.includes(carta)) return false;
  const alvo = CARTA[carta].naipe === 'passaro' ? naipe : (CARTA[carta].naipe as NaipeClareira);
  if (!alvo) return false;
  let onde = IDS.filter((i) => naipeDe(G, i) === alvo && podeColocar(G, i, 'corvos'));
  const limite = reserva(G, 'corvos');
  if (!onde.length || !limite) return false;
  if (onde.length > limite) {
    // Faltam guerreiros: escolhe onde.
    if (!Array.isArray(escolhidas) || escolhidas.length !== limite || new Set(escolhidas).size !== limite || !escolhidas.every((i) => onde.includes(i))) return false;
    onde = escolhidas;
  }
  tirarDaMao(G, pid, carta);
  descartar(G, carta);
  for (const i of onde) colocarGuerreiros(G, i, 'corvos', 1);
  G.turno.recrutou = G.turno.lutou = true;
  registrar(G, `corvos recrutaram em clareiras de ${alvo}`);
  return true;
}

/** Sai 1 guerreiro (+1 por trama já posta no turno) e entra uma trama virada para baixo. */
export function tramar({ G }: J, i: number, tipo: TipoTrama) {
  const c = G.clareiras[i];
  const custo = 1 + G.turno.tramas;
  if (!c || c.trama || !TIPOS_DE_TRAMA.includes(tipo) || tramasDe(G, tipo) >= 2 || !podeColocar(G, i, 'corvos')) return false;
  if ((c.guerreiros.corvos ?? 0) < custo) return false;
  c.guerreiros.corvos! -= custo;
  c.trama = { tipo, aberta: false };
  G.turno.tramas++;
  registrar(G, `corvos deixaram uma trama na clareira ${i}`);
  return true;
}

/** Troca duas tramas de lugar (as duas abertas ou as duas fechadas). */
export function trapacear({ G }: J, a: number, b: number) {
  const x = G.clareiras[a]?.trama;
  const y = G.clareiras[b]?.trama;
  if (a === b || !x || !y || x.aberta !== y.aberta) return false;
  G.clareiras[a].trama = y;
  G.clareiras[b].trama = x;
  registrar(G, `corvos trocaram as tramas de ${a} e ${b}`);
  return true;
}

/** Exposição: um inimigo com peças ali mostra uma carta do naipe e adivinha a trama. */
export function expor(j: J, pid: string, i: number, carta: number, palpite: TipoTrama) {
  const { G } = j;
  const c = G.clareiras[i];
  const eu = G.jogadores[pid];
  const dono = pidDe(G, 'corvos');
  if (!dono || eu.faccao === 'corvos' || !c?.trama || c.trama.aberta || !TIPOS_DE_TRAMA.includes(palpite)) return false;
  if (!temPecas(G, i, eu.faccao) || !eu.mao.includes(carta) || !serve(carta, naipeDe(G, i))) return false;
  if (c.trama.tipo === palpite) {
    registrar(G, `${eu.faccao} desmascarou a trama da clareira ${i}`);
    removerPeca(j, i, 'trama', { por: eu.faccao, exposicao: true });
  } else {
    tirarDaMao(G, pid, carta);
    G.jogadores[dono].mao.push(carta);
    registrar(G, `${eu.faccao} errou o palpite na clareira ${i} e deu uma carta aos corvos`);
  }
  return true;
}

export const comprasExtras = (G: Estado) => IDS.filter((i) => G.clareiras[i].trama?.aberta && G.clareiras[i].trama!.tipo === 'extorsao').length;
