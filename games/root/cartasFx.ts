// Fabricar, domínio e melhorias (Lei 3.3 e 4.1).
import type { Naipe } from './cartas';
import { IDS, type Faccao } from './tabuleiro';
import { CARTA, comprar, descartar, governa, limparClareira, naipeDe, pontuar, registrar, removerGuerreiros, serve, tirarDaMao, type J, type Estado, temPecas } from './estado';

/** Peças de fabricação ainda não usadas (uma entrada por peça, com a clareira). */
export function pecasDeFabricacao(G: Estado, f: Faccao): number[] {
  const todas = IDS.flatMap((i) => {
    const c = G.clareiras[i];
    if (f === 'marquesa') return c.predios.filter((p) => p === 'oficina').map(() => i);
    if (f === 'aguias') return c.predios.filter((p) => p === 'poleiro').map(() => i);
    if (f === 'alianca') return c.simpatia ? [i] : [];
    if (f === 'corvos') return c.trama ? [i] : [];
    return [];
  });
  for (const u of G.turno.usadas) {
    const k = todas.indexOf(u);
    if (k >= 0) todas.splice(k, 1);
  }
  return todas;
}

/** Escolhe quais peças pagam o custo; null se não der. */
function pagar(G: Estado, f: Faccao, carta: number): number[] | null {
  const custo = CARTA[carta].custo!;
  const livres = pecasDeFabricacao(G, f);
  const usa: number[] = [];
  const tirar = (naipe: Naipe | null) => {
    const sobra = (n: string) => livres.filter((i) => naipeDe(G, i) === n).length;
    const ordem = [...livres].sort((a, b) => sobra(naipeDe(G, b)) - sobra(naipeDe(G, a)));
    const i = ordem.find((x) => !naipe || naipeDe(G, x) === naipe);
    if (i === undefined) return false;
    livres.splice(livres.indexOf(i), 1);
    usa.push(i);
    return true;
  };
  for (const [naipe, n] of Object.entries(custo)) {
    if (naipe === 'qualquer') continue;
    for (let k = 0; k < n; k++) if (!tirar(naipe as Naipe)) return null;
  }
  for (let k = 0; k < (custo.qualquer ?? 0); k++) if (!tirar(null)) return null;
  return usa;
}

/** O Malandro paga com martelos, todos do naipe da clareira em que está. */
function pagarComMartelos(G: Estado, carta: number) {
  if (!G.local || !('clareira' in G.local)) return false;
  const naipe = naipeDe(G, G.local.clareira);
  const custo = CARTA[carta].custo!;
  if (Object.keys(custo).some((n) => n !== 'qualquer' && n !== naipe)) return false;
  const total = Object.values(custo).reduce((s, n) => s + n, 0);
  const martelos = G.mochila.filter((i) => i.tipo === 'martelo' && !i.danificado && !i.virado);
  if (martelos.length < total) return false;
  martelos.slice(0, total).forEach((m) => (m.virado = true));
  return true;
}

export function fabricar(j: J, pid: string, carta: number) {
  const { G } = j;
  const p = G.jogadores[pid];
  const info = CARTA[carta];
  if (!p.mao.includes(carta) || !info?.custo) return false;
  if (info.tipo === 'melhoria' && p.area.some((c) => CARTA[c].id === info.id)) return false;
  const naForja = info.tipo === 'item' && G.forja.includes(info.item!);
  if (info.tipo === 'item' && !naForja && !(G.suprimento[info.item!]! > 0)) return false;
  if (naForja && !temPecas(G, G.marcos.forja!, p.faccao)) return false;
  if (p.faccao === 'malandro') {
    if (!pagarComMartelos(G, carta)) return false;
  } else {
    const usa = pagar(G, p.faccao, carta);
    if (!usa) return false;
    G.turno.usadas.push(...usa);
  }
  tirarDaMao(G, pid, carta);
  registrar(G, `${p.faccao} fabricou ${info.nome}`);
  if (info.tipo === 'melhoria') p.area.push(carta);
  else {
    descartar(G, carta);
    if (info.tipo === 'item') {
      if (naForja) G.forja.splice(G.forja.indexOf(info.item!), 1);
      else G.suprimento[info.item!]!--;
      if (p.faccao === 'malandro') G.mochila.push({ tipo: info.item!, virado: false, danificado: false });
      else p.itens.push(info.item!);
      const desdem = p.faccao === 'aguias' && G.lider !== 'construtor';
      pontuar(G, pid, desdem ? 1 : info.pontos!);
      // Forja: 1 carta e 1 PV a mais (vale mesmo com o Desdém pelo Comércio).
      if (naForja) { comprar(j, pid, 1); pontuar(G, pid, 1); }
    } else if (info.tipo === 'favor') {
      for (const i of IDS) if (naipeDe(G, i) === info.naipe) limparClareira(j, i, p.faccao);
    }
  }
  return true;
}

export function ativarDominio(G: Estado, pid: string, carta: number, parceiro?: string) {
  const p = G.jogadores[pid];
  if (p.dominio !== null || p.coalizao !== null || p.pontos < 10) return false;
  if (!p.mao.includes(carta) || CARTA[carta].tipo !== 'dominio') return false;
  if (p.faccao === 'malandro') {
    // Coalizão: só com 4+ jogadores, com quem tem menos pontos.
    const outros = G.ordem.filter((x) => x !== pid);
    const menor = Math.min(...outros.map((x) => G.jogadores[x].pontos));
    if (G.ordem.length < 4 || !parceiro || !outros.includes(parceiro) || G.jogadores[parceiro].pontos !== menor) return false;
    tirarDaMao(G, pid, carta);
    p.coalizao = parceiro;
    p.dominio = carta;
    const f = G.jogadores[parceiro].faccao;
    if (G.relacoes[f] === 'hostil') G.relacoes[f] = 0;
    registrar(G, `Coalizão do Malandro com ${f}`);
    return true;
  }
  tirarDaMao(G, pid, carta);
  p.dominio = carta;
  registrar(G, `${p.faccao} ativou um Domínio`);
  return true;
}

export function pegarDominio(G: Estado, pid: string, dominio: number, pagando: number) {
  const k = G.disponiveis.indexOf(dominio);
  if (k < 0 || !G.jogadores[pid].mao.includes(pagando)) return false;
  if (!serve(pagando, CARTA[dominio].naipe)) return false;
  tirarDaMao(G, pid, pagando);
  descartar(G, pagando);
  G.disponiveis.splice(G.disponiveis.indexOf(dominio), 1);
  G.jogadores[pid].mao.push(dominio);
  return true;
}

export function venceuPorDominio(G: Estado, pid: string) {
  const p = G.jogadores[pid];
  if (p.dominio === null || p.faccao === 'malandro') return false;
  const naipe = CARTA[p.dominio].naipe;
  const meu = (i: number) => governa(G, i) === p.faccao;
  if (naipe === 'passaro') return (meu(1) && meu(12)) || (meu(3) && meu(9));
  return IDS.filter((i) => naipeDe(G, i) === naipe && meu(i)).length >= 3;
}

/** Melhorias usadas por botão. `comandoBatalha` e `sapateiro` são tratadas no jogo. */
export function usarMelhoria(j: J, pid: string, carta: number, alvo?: string | number) {
  const { G } = j;
  const p = G.jogadores[pid];
  const id = p.area.includes(carta) ? CARTA[carta].id : null;
  if (!id || G.turno.efeitos.includes(id)) return false;
  const outro = typeof alvo === 'string' && alvo !== pid ? G.jogadores[alvo] : null;
  const inicio = !G.turno.agiu;
  if (id === 'banco-toca') {
    if (G.fase !== 'alvorada' || !inicio || !outro) return false;
    comprar(j, pid, 1);
    comprar(j, alvo as string, 1);
  } else if (id === 'maos-ao-alto') {
    if (G.fase !== 'alvorada' || !outro || !outro.mao.length) return false;
    const [c] = outro.mao.splice(j.rnd.Die(outro.mao.length) - 1, 1);
    p.mao.push(c);
    pontuar(G, alvo as string, 1);
  } else if (id === 'reivindicacao-real') {
    if (G.fase !== 'alvorada') return false;
    p.area.splice(p.area.indexOf(carta), 1);
    descartar(G, carta);
    pontuar(G, pid, IDS.filter((i) => governa(G, i) === p.faccao).length);
  } else if (id === 'coletor-impostos') {
    const c = typeof alvo === 'number' ? G.clareiras[alvo] : undefined;
    if (G.fase !== 'dia' || !c || !(c.guerreiros[p.faccao]! > 0)) return false;
    // Remoção comum: vale o Hospital de Campanha da Marquesa (Lei 6.2.3).
    removerGuerreiros(j, alvo as number, p.faccao, 1, { por: p.faccao });
    comprar(j, pid, 1);
  } else if (id === 'decodificadores') {
    if (G.fase !== 'dia' || !outro) return false;
    p.espiada = { alvo: alvo as string, cartas: [...outro.mao] };
  } else return false;
  G.turno.efeitos.push(id);
  registrar(G, `${p.faccao} usou ${CARTA[carta].nome}`);
  return true;
}
