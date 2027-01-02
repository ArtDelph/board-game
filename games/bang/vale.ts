// The Valley of Shadows: cartas que reagem a outras (Fuga, Salvo!), o Fantasma e os 8 personagens.
// Fonte: faces oficiais das cartas e o manual/FAQ do Expansion Pack (docs/bang.md).
import { defDe, tipoDe, type Carta } from './cartas';
import { reembolsar } from './trem';
import { lance,
  aPartirDe, checarFim, comprar, curar, descartar, empilhar, log, mesaVale, nomeCarta, tem, temCarta, tiroEm, usarErrou,
  tirarDaMao, tirarDaMesa, sortearDaMao, valeErrou, vivos, type BangState, type C, type Resposta, type Tarefa,
} from './motor';

const temCartaDe = (G: BangState, p: string, tipo: string) => G.jog[p].mao.find((c) => tipoDe(c) === tipo);

/** Cartas que livram `p` de uma carta marrom que nao e Tiro: Fuga, ou Errou! para o Miguel. */
export function escapes(G: BangState, p: string): Carta[] {
  const j = G.jog[p];
  return [...j.mao, ...j.mesa].filter((c) => (tipoDe(c) === 'fuga' && j.mao.includes(c)) || (tem(G, p, 'defesa') && valeErrou(G, p, c)));
}

/** O efeito `seguir` contra `alvo`, com direito a escapar antes (se a carta for marrom). */
export const atingir = (G: BangState, alvo: string, carta: Carta, seguir: Tarefa): Tarefa =>
  carta && defDe(carta).moldura === 'marrom' && alvo !== seguir.de && escapes(G, alvo).length ? { k: 'escapar', alvo, seguir } : seguir;

/** Quem pode impedir que `alvo` perca vida. */
export const salvadores = (G: BangState, alvo: string) => vivos(G).filter((q) => q !== alvo && temCartaDe(G, q, 'salvo'));

/** O Muralha atira em quem ficou com uma carta dele. */
export function revide(C: C, dono: string, quem: string) {
  const { G } = C;
  reembolsar(C, dono, quem);
  if (dono !== quem && tem(G, dono, 'muralha') && G.jog[dono].vivo && G.jog[quem].vivo) empilhar(G, tiroEm(dono, quem, 1, 'Muralha'));
}

/** Sai do jogo quem era assombracao e perdeu a carta. */
export function conferirAssombros(C: C) {
  const { G } = C;
  for (const p of G.ordem) {
    const j = G.jog[p];
    if (!j.assombrado || !j.vivo || j.mesa.some((c) => tipoDe(c) === 'assombro' || tipoDe(c) === 'assombrado')) continue;
    delete j.assombrado;
    j.vivo = false;
    for (const c of [...j.mao, ...j.mesa]) descartar(G, c);
    j.mao = [];
    j.mesa = [];
    log(C, `A assombração de {${p}} se desfaz.`);
    const primeira = G.pilha.findIndex((t) => t.k === 'jogar' && t.p === p);
    if (primeira >= 0) {
      G.pilha = G.pilha.filter((t) => t.p !== p || t.k === 'proximo');
      G.pilha.splice(primeira, 0, { k: 'proximo', de: p });
    }
    checarFim(C, p, null);
  }
}

/** Alguem jogou Cerveja: o Quim pode descartar 1 carta para curar. */
export function limonada(C: C, quem: string) {
  const { G } = C;
  for (const q of vivos(G)) if (q !== quem && tem(G, q, 'limonada') && G.jog[q].mao.length && G.jog[q].vida < G.jog[q].max) empilhar(G, { k: 'limonada', alvo: q });
}

const sair = (C: C) => { C.G.pilha.pop(); };
const espera = (C: C, t: Tarefa, ok: boolean) => { if (ok) t.espera = t.alvo; else sair(C); };

export const EXEC_VALE: Record<string, (C: C, t: Tarefa) => void> = {
  escapar(C, t) {
    if (!C.G.jog[t.alvo].vivo) return sair(C);
    if (!escapes(C.G, t.alvo).length) { sair(C); empilhar(C.G, t.seguir); return; }
    t.espera = t.alvo;
  },
  /** Surrupio/Despejo: o Muralha atira em quem mexe nas cartas dele antes de perde-las. */
  tomar(C, t) {
    const { G } = C;
    const a = G.jog[t.alvo];
    if (tem(G, t.alvo, 'muralha') && !t.avisado && t.de !== t.alvo && G.jog[t.de].vivo && a.vivo) {
      t.avisado = true;
      empilhar(G, tiroEm(t.alvo, t.de, 1, 'Muralha'));
      return;
    }
    sair(C);
    if (!G.jog[t.de].vivo) return;
    let c: Carta | null = null;
    if (t.item === 'mao') c = sortearDaMao(C, t.alvo);
    else if (tirarDaMesa(G, t.alvo, t.item)) c = t.item;
    else if (tirarDaMao(G, t.alvo, t.item)) c = t.item;
    if (!c) return;
    if (t.pegar) {
      G.jog[t.de].mao.push(c);
      log(C, t.item === 'mao' ? `{${t.de}} pegou uma carta da mão de {${t.alvo}}.` : `{${t.de}} pegou ${nomeCarta(c)} de {${t.alvo}}.`);
    } else {
      descartar(G, c);
      log(C, `{${t.alvo}} perde ${nomeCarta(c)}.`);
    }
    reembolsar(C, t.alvo, t.de, c);
  },
  salvo(C, t) { espera(C, { ...t }, true); t.espera = t.p2; if (!C.G.jog[t.p2].vivo || !temCartaDe(C.G, t.p2, 'salvo')) sair(C); },
  limonada(C, t) { espera(C, t, C.G.jog[t.alvo].vivo && C.G.jog[t.alvo].mao.length > 0 && C.G.jog[t.alvo].vida < C.G.jog[t.alvo].max); },
  /** Escopeta: o atingido escolhe uma carta da mao para descartar. */
  escopeta(C, t) { espera(C, t, C.G.jog[t.alvo].vivo && C.G.jog[t.alvo].mao.length > 0); },
  bandoleiros(C, t) { espera(C, t, C.G.jog[t.alvo].vivo); },
  ventania(C, t) {
    const j = C.G.jog[t.alvo];
    if (!j.vivo) return sair(C);
    if (j.mao.length) { t.espera = t.alvo; return; }
    sair(C);
    comprar(C, t.alvo, 2);
  },
  poquerEntra(C, t) {
    sair(C);
    const mesa = [...C.G.pilha].reverse().find((x) => x.k === 'poquer' && x.de === t.de);
    if (mesa) mesa.fila.push(t.alvo);
  },
  /** Poquer: cada um separa 1 carta; no fim, quem jogou leva ate 2 se nao saiu As. */
  poquer(C, t) {
    const { G } = C;
    t.fila = t.fila.filter((q: string) => G.jog[q].vivo && G.jog[q].mao.length);
    if (t.fila.length) { t.espera = t.fila[0]; return; }
    if (t.cartas.some((c: Carta) => c.split('.')[1].startsWith('A'))) {
      log(C, 'Saiu um Ás: as cartas vão todas para o descarte.');
      for (const c of t.cartas) descartar(G, c);
      sair(C);
      for (const q of t.donos as string[]) reembolsar(C, q, t.de);
      return;
    }
    if (!t.cartas.length || !G.jog[t.de].vivo) { for (const c of t.cartas) descartar(G, c); return sair(C); }
    t.k = 'poquerLevar';
    t.espera = t.de;
  },
  poquerLevar(_C, t) { t.espera = t.de; },
};

export const RESP_VALE: Record<string, (C: C, t: Tarefa, r: Resposta) => boolean> = {
  escapar(C, t, r) {
    const { G } = C;
    if (r.op === 'levar') { sair(C); empilhar(G, t.seguir); return true; }
    const c = r.cartas?.[0];
    if (!c || r.cartas!.length !== 1 || !escapes(G, t.alvo).includes(c)) return false;
    if (tipoDe(c) === 'fuga') {
      tirarDaMao(G, t.alvo, c);
      descartar(G, c);
      log(C, `{${t.alvo}} escapa com ${nomeCarta(c)}.`);
      lance(G, { t: 'carta', de: t.alvo, carta: c });
      sair(C);
      return true;
    }
    // Miguel: o Errou! (Caixote e Abaixa! inclusive) se comporta como sempre
    sair(C);
    if (!usarErrou(C, t.alvo, r)) { G.pilha.push(t); return false; }
    return true;
  },
  salvo(C, t, r) {
    const { G } = C;
    if (r.op === 'nao') { sair(C); return true; }
    const c = r.cartas?.[0];
    if (!c || r.cartas!.length !== 1 || !G.jog[t.p2].mao.includes(c) || tipoDe(c) !== 'salvo' || (r.op !== 'mao' && r.op !== 'monte')) return false;
    sair(C);
    tirarDaMao(G, t.p2, c);
    descartar(G, c);
    log(C, `{${t.p2}} salva {${t.alvo}}!`);
    lance(G, { t: 'carta', de: t.p2, alvo: t.alvo, carta: c });
    const dano = [...G.pilha].reverse().find((x) => x.k === 'dano' && x.p === t.alvo);
    if (dano) { dano.n--; (dano.salvos ??= []).push({ quem: t.p2, de: r.op }); }
    // um so basta para cada vida: os outros deixam de ser chamados quando nao sobra dano
    if (dano && dano.n <= 0) G.pilha = G.pilha.filter((x) => !(x.k === 'salvo' && x.alvo === t.alvo));
    return true;
  },
  limonada(C, t, r) {
    const { G } = C;
    if (r.op === 'nao') { sair(C); return true; }
    const c = r.cartas?.[0];
    if (!c || r.cartas!.length !== 1 || !G.jog[t.alvo].mao.includes(c)) return false;
    sair(C);
    tirarDaMao(G, t.alvo, c);
    descartar(G, c);
    curar(G, t.alvo, 1);
    log(C, `{${t.alvo}} aproveita a rodada e recupera 1 vida.`);
    return true;
  },
  escopeta(C, t, r) {
    const { G } = C;
    const c = r.cartas?.[0];
    if (!c || r.cartas!.length !== 1 || !G.jog[t.alvo].mao.includes(c)) return false;
    sair(C);
    tirarDaMao(G, t.alvo, c);
    descartar(G, c);
    log(C, `{${t.alvo}} é obrigado a descartar uma carta.`);
    reembolsar(C, t.alvo, t.de, c);
    return true;
  },
  bandoleiros(C, t, r) {
    const { G } = C;
    if (r.op === 'levar') { sair(C); empilhar(G, { k: 'dano', p: t.alvo, n: 1, de: t.de }); return true; }
    const cs = r.cartas ?? [];
    const j = G.jog[t.alvo];
    if (!j.mao.length || cs.length !== Math.min(2, j.mao.length) || new Set(cs).size !== cs.length || !cs.every((c) => j.mao.includes(c))) return false;
    sair(C);
    for (const c of cs) { tirarDaMao(G, t.alvo, c); descartar(G, c); }
    log(C, `{${t.alvo}} descarta ${cs.length} para os bandoleiros.`);
    for (const c of cs) reembolsar(C, t.alvo, t.de, c);
    return true;
  },
  ventania(C, t, r) {
    const { G } = C;
    const c = r.cartas?.[0];
    if (!c || r.cartas!.length !== 1 || !G.jog[t.alvo].mao.includes(c)) return false;
    sair(C);
    tirarDaMao(G, t.alvo, c);
    descartar(G, c);
    reembolsar(C, t.alvo, t.de, c);
    comprar(C, t.alvo, 2);
    return true;
  },
  poquer(C, t, r) {
    const { G } = C;
    const q = t.fila[0] as string;
    const c = r.cartas?.[0];
    if (!c || r.cartas!.length !== 1 || !G.jog[q].mao.includes(c)) return false;
    tirarDaMao(G, q, c);
    t.cartas.push(c);
    t.donos.push(q);
    t.fila.shift();
    t.espera = undefined;
    return true;
  },
  poquerLevar(C, t, r) {
    const { G } = C;
    const cs = r.cartas ?? [];
    if (cs.length > 2 || new Set(cs).size !== cs.length || !cs.every((c) => t.cartas.includes(c))) return false;
    sair(C);
    G.jog[t.de].mao.push(...cs);
    (t.cartas as Carta[]).forEach((c, i) => { if (!cs.includes(c)) { descartar(G, c); reembolsar(C, t.donos[i], t.de, c); } });
    log(C, `{${t.de}} leva ${cs.length} do pôquer.`);
    for (const c of cs) revide(C, t.donos[t.cartas.indexOf(c)], t.de);
    return true;
  },
};

export { aPartirDe, mesaVale, temCarta };
