// Aliança da Floresta (Lei 8).
import { IDS, SIMPATIA_CUSTO, SIMPATIA_PV } from './tabuleiro';
import { colocarGuerreiros, contar, descartar, ganharApoiador, limparClareira, naipeDe, podeColocar, pontuar, registrar, reserva, serve, tirarDaMao, vagaLivre, gastar, type J, type Estado, vizinhas } from './estado';

/** Os apoiadores pagos precisam ser distintos, estar na pilha e servir no naipe. */
function pagarApoiadores(G: Estado, cartas: number[], n: number, i: number) {
  if (!Array.isArray(cartas) || cartas.length !== n || new Set(cartas).size !== n) return false;
  return cartas.every((c) => G.apoiadores.includes(c) && serve(c, naipeDe(G, i)));
}
const gastarApoiadores = (G: Estado, cartas: number[]) => {
  for (const c of cartas) {
    G.apoiadores.splice(G.apoiadores.indexOf(c), 1);
    descartar(G, c);
  }
};

const baseDoNaipe = (G: Estado, i: number) => IDS.some((x) => naipeDe(G, x) === naipeDe(G, i) && G.clareiras[x].predios.includes('base'));

export function revoltar(j: J, i: number, cartas: number[]) {
  const { G } = j;
  if (!G.clareiras[i] || !G.clareiras[i].simpatia || G.turno.espalhou || baseDoNaipe(G, i)) return false;
  if (!pagarApoiadores(G, cartas, 2, i)) return false;
  // Precisa caber a base depois de tirar os prédios inimigos (ruínas ficam).
  if (G.clareiras[i].vagas - (G.clareiras[i].ruina ? 1 : 0) < 1) return false;
  gastarApoiadores(G, cartas);
  limparClareira(j, i, 'alianca');
  if (vagaLivre(G, i)) G.clareiras[i].predios.push('base');
  const n = IDS.filter((x) => naipeDe(G, x) === naipeDe(G, i) && G.clareiras[x].simpatia).length;
  colocarGuerreiros(G, i, 'alianca', n);
  if (reserva(G, 'alianca') > 0) G.oficiais++;
  registrar(G, `Revolta na clareira ${i}!`);
  return true;
}

export const custoDeSimpatia = (G: Estado, i: number) => {
  const marcial = Object.entries(G.clareiras[i].guerreiros).some(([f, n]) => f !== 'alianca' && (n ?? 0) >= 3);
  return SIMPATIA_CUSTO[contar(G, 'simpatia')] + (marcial ? 1 : 0);
};

function colocarSimpatia(G: Estado, pid: string, i: number) {
  const n = contar(G, 'simpatia');
  G.clareiras[i].simpatia = true;
  registrar(G, `Simpatia na clareira ${i}`);
  pontuar(G, pid, SIMPATIA_PV[n]);
}

export function espalhar({ G }: J, pid: string, i: number, cartas: number[]) {
  const c = G.clareiras[i];
  if (!c || c.simpatia || contar(G, 'simpatia') >= 10 || !podeColocar(G, i, 'alianca')) return false;
  if (contar(G, 'simpatia') > 0 && !vizinhas(G, i).some((v) => G.clareiras[v].simpatia)) return false;
  if (!pagarApoiadores(G, cartas, custoDeSimpatia(G, i), i)) return false;
  gastarApoiadores(G, cartas);
  colocarSimpatia(G, pid, i);
  G.turno.espalhou = true;
  return true;
}

export function mobilizar({ G }: J, pid: string, carta: number) {
  if (!tirarDaMao(G, pid, carta)) return false;
  ganharApoiador(G, carta);
  return true;
}

export function treinar({ G }: J, pid: string, carta: number, i: number) {
  if (!G.clareiras[i]?.predios.includes('base') || reserva(G, 'alianca') < 1) return false;
  if (!gastar(G, pid, carta, naipeDe(G, i))) return false;
  G.oficiais++;
  return true;
}

export function recrutar(G: Estado, i: number) {
  if (!G.clareiras[i]?.predios.includes('base') || !podeColocar(G, i, 'alianca')) return false;
  return colocarGuerreiros(G, i, 'alianca', 1) > 0;
}

export function organizar({ G }: J, pid: string, i: number) {
  const c = G.clareiras[i];
  if (!c || c.simpatia || !(c.guerreiros.alianca! > 0) || contar(G, 'simpatia') >= 10 || !podeColocar(G, i, 'alianca')) return false;
  c.guerreiros.alianca!--;
  colocarSimpatia(G, pid, i);
  return true;
}
