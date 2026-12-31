// Armed & Dangerous: cargas, cartas laranja, marrons com melhoria e os 8 personagens.
// Fonte: faces oficiais das cartas e o manual de Armed & Dangerous (docs/bang.md).
import { defDe, tipoDe, type Carta, type Efeito } from './cartas';
import {
  alcance, aPartirDe, comprar, curar, descartar, distancia, empilhar, imune, log, mesaVale, nomeCarta, sortear, tem,
  tiroEm, tirarDaMao, tirarDaMesa, vivos, type BangState, type C, type Resposta, type Tarefa, type Uso, type Poder,
} from './motor';
import { atingir } from './vale';

export const RESERVA = 32;
export const MAX_CARGAS = 4;
const laranja = (c: Carta) => defDe(c).moldura === 'laranja';
export const naReserva = (G: BangState) => RESERVA - Object.values(G.cubos).reduce((a, b) => a + b, 0) - G.ordem.reduce((a, p) => a + (G.jog[p].cargas ?? 0), 0);
/** Cargas em 'eu' (o personagem) ou numa carta. */
export const cargasEm = (G: BangState, p: string, fonte: string) => (fonte === 'eu' ? G.jog[p].cargas ?? 0 : G.cubos[fonte] ?? 0);
export const fontes = (G: BangState, p: string) => ['eu', ...G.jog[p].mesa.filter(laranja)];
export const totalCargas = (G: BangState, p: string) => fontes(G, p).reduce((a, f) => a + cargasEm(G, p, f), 0);
export const comVaga = (G: BangState, p: string) => (naReserva(G) > 0 ? fontes(G, p).filter((f) => cargasEm(G, p, f) < MAX_CARGAS) : []);
/** A carta de Big Fifty apaga mesa e poder do alvo enquanto o tiro dela esta valendo. */
export const anulado = (G: BangState, p: string) => G.anulando === p || G.pilha.some((t) => t.anula && t.alvo === p);

function por(G: BangState, p: string, fonte: string, n: number) {
  n = Math.min(n, MAX_CARGAS - cargasEm(G, p, fonte), naReserva(G));
  if (n <= 0) return 0;
  if (fonte === 'eu') G.jog[p].cargas = (G.jog[p].cargas ?? 0) + n; else G.cubos[fonte] = (G.cubos[fonte] ?? 0) + n;
  return n;
}

/** Tira cargas; carta que esvazia vai para o descarte (a Bomba explode). */
export function gastar(C: C, p: string, fonte: string, n: number) {
  const { G } = C;
  if (fonte === 'eu') { G.jog[p].cargas = Math.max(0, (G.jog[p].cargas ?? 0) - n); return; }
  G.cubos[fonte] = Math.max(0, (G.cubos[fonte] ?? 0) - n);
  if (G.cubos[fonte] > 0 || !tirarDaMesa(G, p, fonte)) return;
  delete G.cubos[fonte];
  descartar(G, fonte);
  log(C, `${nomeCarta(fonte)} de {${p}} ficou sem cargas.`);
  if (tipoDe(fonte) === 'bomba') empilhar(G, { k: 'dano', p, n: 2, de: null });
}

/** `lista` tem uma entrada por carga gasta. Da para pagar? */
export function podePagar(G: BangState, p: string, lista: unknown): lista is string[] {
  if (!Array.isArray(lista)) return false;
  const meus = fontes(G, p);
  return lista.every((f) => meus.includes(f) && lista.filter((x) => x === f).length <= cargasEm(G, p, f));
}
export const pagar = (C: C, p: string, lista: string[]) => { for (const f of lista) gastar(C, p, f, 1); };

/** Cargas so existem em carta que esta na mesa. */
export function varrer(G: BangState) {
  const naMesa = new Set(G.ordem.flatMap((p) => G.jog[p].mesa));
  for (const c of Object.keys(G.cubos)) if (!naMesa.has(c)) delete G.cubos[c];
}

/** Alguem jogou carta azul ou laranja: a azul recarrega, e o Pregador pode comprar. */
export function aoEquipar(C: C, p: string, azul: boolean) {
  const { G } = C;
  if (!G.exp.includes('perigo')) return;
  for (const q of aPartirDe(G, p)) if (q !== p && tem(G, q, 'pregador') && totalCargas(G, q) >= 2) empilhar(G, { k: 'pregador', alvo: q });
  if (azul) empilhar(G, { k: 'carregar', alvo: p, n: 1 });
}

/** Ms. Abigail pode ignorar marrom J, Q, K ou As quando e o unico alvo. */
export const podeIgnorar = (G: BangState, alvo: string, c: Carta, de: string) =>
  !!c && alvo !== de && tem(G, alvo, 'abigail') && defDe(c).moldura === 'marrom' && /^[JQKA]/.test(c.split('.')[1]);
/** `seguir`, precedido da pergunta a Abigail (o Calibre Cinquenta carregado apaga o poder dela). */
export const comAbigail = (G: BangState, alvo: string, c: Carta, de: string, seguir: Tarefa): Tarefa =>
  !seguir.anula && podeIgnorar(G, alvo, c, de) ? { k: 'abigail', alvo, c, seguir } : seguir;

/** Um Tiro foi todo desviado. */
export function cancelado(C: C, t: Tarefa) {
  const { G } = C;
  if (!t.de || !G.jog[t.de].vivo) return;
  if (t.flint && G.descarte.includes(t.flint) && totalCargas(G, t.de) >= 2) empilhar(G, { k: 'pederneira', alvo: t.de, carta: t.flint });
  if (t.buntline) empilhar(G, { k: 'escopeta', alvo: t.alvo, de: t.de });
  if (t.carta && tem(G, t.de, 'sangria')) comprar(C, t.de, 1);
}

/** Armas laranja: efeito pago junto com a carta Tiro. */
export const ARMAS: Record<string, number> = { especial: 1, cano2: 1, trovao: 1, cinquenta: 1 };
export function armaPerigo(G: BangState, p: string): Carta | null {
  if (!mesaVale(G, p)) return null;
  const c = G.jog[p].mesa.find((x) => tipoDe(x) in ARMAS);
  return c && (G.cubos[c] ?? 0) >= ARMAS[tipoDe(c)] ? c : null;
}

// ---------- marrons com melhoria ----------

/** Vezes que a melhoria foi paga. */
const vezes = (ef: Efeito, u: Uso) => (ef.cubos ? (u.pagar?.length ?? 0) / ef.cubos : 0);

export function conferirPerigo(G: BangState, p: string, c: Carta, ef: Efeito, u: Uso): boolean {
  const n = vezes(ef, u);
  if (u.pagar !== undefined && (!podePagar(G, p, u.pagar) || !Number.isInteger(n))) return false;
  const extras = u.alvos ?? [];
  if (ef.qual === 'flecha' || ef.qual === 'rapido') {
    const lista = [u.alvo!, ...extras];
    if (extras.length !== n || new Set(lista).size !== lista.length) return false;
    return lista.every((q) => q !== p && G.jog[q]?.vivo && !imune(G, q, c) && (ef.qual === 'flecha' || distancia(G, p, q) <= alcance(G, p)));
  }
  if (extras.length) return false;
  if (ef.qual === 'india') return n <= 1 && G.jog[u.alvo!].mesa.includes(u.item as Carta) && u.item !== c;
  return true;
}

export function resolverPerigo(C: C, p: string, c: Carta, ef: Efeito, u: Uso) {
  const { G } = C;
  const n = vezes(ef, u);
  const alvos = [u.alvo!, ...(u.alvos ?? [])];
  const um = (q: string, t: Tarefa) => (alvos.length === 1 ? comAbigail(G, q, c, p, atingir(G, q, c, t)) : atingir(G, q, c, t));
  if (u.pagar?.length) pagar(C, p, u.pagar);
  switch (ef.qual) {
    case 'gole': curar(G, p, 1 + n); break;
    case 'caravana': comprar(C, p, 2 + n); break;
    case 'recarga': empilhar(G, { k: 'carregar', alvo: p, n: 3 }); break;
    case 'flecha': empilhar(G, ...alvos.map((q) => um(q, { k: 'exige', alvo: q, de: p }))); break;
    case 'rapido': empilhar(G, ...alvos.map((q) => um(q, { ...tiroEm(p, q, 1, 'Tiro Rápido'), fonte: c }))); break;
    case 'ferrugem':
      empilhar(G, ...aPartirDe(G, p).filter((q) => q !== p && !imune(G, q, c)).map((q) => atingir(G, q, c, { k: 'ferrugem', alvo: q, de: p })));
      break;
    case 'india': {
      const q = u.alvo!;
      empilhar(G, um(q, { k: 'tomar', de: p, alvo: q, item: u.item, pegar: n > 0 }));
      break;
    }
  }
}

// ---------- tarefas ----------

const sair = (C: C) => { C.G.pilha.pop(); };

export const EXEC_PERIGO: Record<string, (C: C, t: Tarefa) => void> = {
  carregar(C, t) { if (C.G.jog[t.alvo].vivo && comVaga(C.G, t.alvo).length) t.espera = t.alvo; else sair(C); },
  pregador(C, t) { if (C.G.jog[t.alvo].vivo && totalCargas(C.G, t.alvo) >= 2) t.espera = t.alvo; else sair(C); },
  pederneira(C, t) { if (C.G.jog[t.alvo].vivo && C.G.descarte.includes(t.carta) && totalCargas(C.G, t.alvo) >= 2) t.espera = t.alvo; else sair(C); },
  bomba(C, t) {
    const { G } = C;
    const c = G.jog[t.p].mesa.find((x) => tipoDe(x) === 'bomba');
    if (!c || !G.jog[t.p].vivo || !mesaVale(G, t.p)) return sair(C);
    if (t.r === undefined) return sortear(G, t.p, 'bomba');
    if (!t.r) { sair(C); gastar(C, t.p, c, 2); return; }
    if (!vivos(G).some((q) => q !== t.p && !G.jog[q].mesa.some((x) => tipoDe(x) === 'bomba'))) return sair(C);
    t.espera = t.p;
  },
  ferrugem(C, t) {
    const { G } = C;
    sair(C);
    if (!G.jog[t.alvo].vivo || !G.jog[t.de].vivo) return;
    for (const f of fontes(G, t.alvo)) {
      if (!cargasEm(G, t.alvo, f)) continue;
      gastar(C, t.alvo, f, 1);
      por(G, t.de, 'eu', 1);
    }
  },
};

export const RESP_PERIGO: Record<string, (C: C, t: Tarefa, r: Resposta) => boolean> = {
  carregar(C, t, r) {
    const { G } = C;
    const lista = r.cartas ?? [];
    const meus = fontes(G, t.alvo);
    if (lista.length > t.n || lista.length > naReserva(G)) return false;
    if (!lista.every((f) => meus.includes(f) && cargasEm(G, t.alvo, f) + lista.filter((x) => x === f).length <= MAX_CARGAS)) return false;
    sair(C);
    for (const f of lista) por(G, t.alvo, f, 1);
    return true;
  },
  pregador(C, t, r) {
    if (r.op === 'nao') { sair(C); return true; }
    if (!podePagar(C.G, t.alvo, r.cartas) || r.cartas!.length !== 2) return false;
    sair(C);
    pagar(C, t.alvo, r.cartas!);
    comprar(C, t.alvo, 1);
    return true;
  },
  pederneira(C, t, r) {
    const { G } = C;
    if (r.op === 'nao') { sair(C); return true; }
    if (!podePagar(G, t.alvo, r.cartas) || r.cartas!.length !== 2) return false;
    sair(C);
    pagar(C, t.alvo, r.cartas!);
    G.descarte.splice(G.descarte.indexOf(t.carta), 1);
    G.jog[t.alvo].mao.push(t.carta);
    return true;
  },
  bomba(C, t, r) {
    const { G } = C;
    const q = r.alvo!;
    const c = G.jog[t.p].mesa.find((x) => tipoDe(x) === 'bomba');
    if (!c || q === t.p || !G.jog[q]?.vivo || G.jog[q].mesa.some((x) => tipoDe(x) === 'bomba')) return false;
    sair(C);
    tirarDaMesa(G, t.p, c);
    G.jog[q].mesa.push(c);
    log(C, `{${t.p}} passa a Bomba para {${q}}.`);
    return true;
  },
};

// ---------- poderes ----------

/** Cartas laranja ativadas e personagens: no proprio turno, na fase de jogar. */
export function poderPerigo(C: C, p: string, x: Poder): boolean | null {
  const { G } = C;
  const j = G.jog[p];
  if (x.nome === 'laranja') {
    const c = x.cartas?.[0];
    if (!c || x.cartas!.length !== 1 || !j.mesa.includes(c) || !laranja(c) || !mesaVale(G, p)) return false;
    const custo = ({ manga: 2, barrilete: 3, torre: 1, bandoleira: 1, gazua: 3, chicote: 3 } as Record<string, number>)[tipoDe(c)];
    if (!custo || (G.cubos[c] ?? 0) < custo) return false;
    const q = x.alvo!;
    const pagarDela = () => gastar(C, p, c, custo);
    const usar = () => log(C, `{${p}} usa ${nomeCarta(c)}.`);
    switch (tipoDe(c)) {
      case 'manga': usar(); pagarDela(); comprar(C, p, 1); return true;
      case 'barrilete': if (j.vida >= j.max) return false; usar(); pagarDela(); curar(G, p, 1); return true;
      case 'torre': if (G.sino) return false; usar(); pagarDela(); G.sino = true; return true;
      case 'bandoleira': if (G.usos.bandoleira) return false; usar(); pagarDela(); G.usos.bandoleira = 1; G.tiros--; return true;
      case 'gazua':
        if (q === p || !G.jog[q]?.vivo || !G.jog[q].mao.length) return false;
        usar(); pagarDela(); empilhar(G, { k: 'tomar', de: p, alvo: q, item: 'mao', pegar: true }); return true;
      default:
        if (!G.jog[q]?.vivo || !x.item || x.item === c || !G.jog[q].mesa.includes(x.item)) return false;
        usar(); pagarDela(); empilhar(G, { k: 'tomar', de: p, alvo: q, item: x.item, pegar: false }); return true;
    }
  }
  const uma = (nome: string) => x.nome === nome && tem(G, p, nome) && !G.usos[nome];
  const cs = x.cartas ?? [];
  if (uma('tonho')) {
    const destino = x.item ?? 'eu';
    if (cs.length !== 1 || !j.mao.includes(cs[0]) || !comVaga(G, p).includes(destino)) return false;
    G.usos.tonho = 1;
    tirarDaMao(G, p, cs[0]);
    descartar(G, cs[0]);
    por(G, p, destino, 2);
    log(C, `{${p}} troca uma carta por cargas.`);
    return true;
  }
  if (uma('chico')) {
    const q = x.alvo!;
    const f = x.item ?? 'eu';
    if (!G.jog[q]?.vivo || (q === p && f === 'eu') || !fontes(G, q).includes(f) || !cargasEm(G, q, f) || (j.cargas ?? 0) >= MAX_CARGAS) return false;
    G.usos.chico = 1;
    gastar(C, q, f, 1);
    por(G, p, 'eu', 1);
    log(C, `{${p}} pega 1 carga de {${q}}.`);
    return true;
  }
  if (uma('mexica')) {
    const q = x.alvo!;
    if (!podePagar(G, p, cs) || cs.length !== 2 || q === p || !G.jog[q]?.vivo || distancia(G, p, q) > alcance(G, p)) return false;
    G.usos.mexica = 1;
    pagar(C, p, cs);
    log(C, `{${p}} dá um tiro extra em {${q}}.`);
    empilhar(G, tiroEm(p, q, 1, 'Tiro Extra'));
    return true;
  }
  if (uma('ringo')) {
    const meus = fontes(G, p).slice(1);
    if (!cs.length || cs.length > 2 || cs.length > (j.cargas ?? 0) || !cs.every((f) => meus.includes(f) && cargasEm(G, p, f) + cs.filter((y) => y === f).length <= MAX_CARGAS)) return false;
    G.usos.ringo = 1;
    for (const f of cs) { gastar(C, p, 'eu', 1); por(G, p, f, 1); }
    log(C, `{${p}} distribui cargas.`);
    return true;
  }
  return null;
}
