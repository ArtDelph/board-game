// Jogadas plausíveis para as partidas simuladas (testes de regras e de tela).
import type { Cand, Rng } from '../_teste/util';
import { BENS, chique, encanto, loja, melhoria, type Bem, type Ficha } from './dados';
import { alvosTroca, opcoesNpc, pagamento, pedagio, podeVisitar, vagasPara, type FcState, type Ref } from './game';

export function candidatos(G: FcState, p: string, r: Rng): Cand[][] {
  const j = G.jog[p], t = G.turno, pd = G.pend[G.pend.length - 1];
  const bem = () => BENS[r.int(6)];
  const fichas: Ficha[] = r.mistura([...BENS.flatMap((b) => Array<Ficha>(j.bens[b]).fill(b)), ...Array<Ficha>(j.moedas).fill('moeda')]);
  const outros = Object.keys(G.jog).filter((q) => q !== p);
  const alvo = () => (outros.length ? r.mistura(outros)[0] : 'banco');
  const lojasCom: Ref[] = G.vila.flatMap((c, casa) => (c && !c.oculta ? c.vagas.flatMap((pl, vaga) => pl.map((_, pilha) => ({ casa, vaga, pilha }))) : []));

  if (j.escolha.length || j.bemInicial || j.reservaInicial) return [[['preparar', j.escolha[r.int(j.escolha.length || 1)], bem(), G.fileira[r.int(G.fileira.length || 1)]]]];

  if (pd) {
    const res = (...a: unknown[]): Cand => ['resolver', ...a];
    let c: Cand[] = [];
    if (pd.t === 'bens') c = pd.regra === 'iguais' ? pd.opc.map((b) => res(b)) : pd.regra === 'distintos' ? [res(r.mistura([...BENS]).slice(0, pd.n))] : [res([pd.opc[r.int(pd.opc.length)]])];
    if (pd.t === 'dragao') c = [...G.parque.map((_, i) => res(i)), res(-1), ...(G.opc.parques ? G.parque.map((_, i) => res(i, true)) : [])];
    if (pd.t === 'colocar') c = [...j.mao.flatMap((id) => vagasPara(G, id, pd.livre, pd.casa).map(([a, b]): Cand => ['colocar', id, a, b])), ...(j.comp?.id === 'manny' ? [['companheiro']] : [])];
    if (pd.t === 'trocar') c = alvosTroca(G, pd.ref).map((x) => res(x.casa, x.vaga, x.pilha));
    if (pd.t === 'presente') c = fichas.map((f) => res(alvo(), f));
    if (pd.t === 'acender') c = [res(), ['pular'], ...(t.pocus ? [res(true)] : [])];
    if (pd.t === 'denovo') c = [['pular'], res()];
    if (pd.t === 'dar') c = pd.cartas.map((x) => res(x, alvo()));
    if (pd.t === 'encbens') c = [...G.fileira, ...(j.reservado ? [j.reservado] : [])].flatMap((id) => {
      const e = encanto(id), tres = [0, 1, 2].map(() => e.custo[r.int(e.custo.length)]);
      return [res(id, tres, false), res(id, tres, true)];
    });
    if (pd.t === 'descer') c = j.visitantes.map((x) => res(x));
    if (pd.t === 'parqueAcender') c = [...G.parque.map((_, i) => res(i)), ['pular']];
    if (pd.t === 'pedra') c = [...pd.cartas.map((x) => res([x], fichas.slice(0, 1))), res([], [])];
    if (pd.t === 'poco') c = [res(), ['pular']];
    if (pd.t === 'hidras') c = [...pd.ids.map((x) => res(x)), ['pular']];
    if (pd.t === 'maoAcender') c = [...j.mao.map((x) => res(x)), ['pular']];
    if (pd.t === 'encNpc') c = opcoesNpc(G).map(([e, casa]) => res(e, casa));
    if (pd.t === 'devolver') c = [res(r.mistura(j.mao).slice(0, pd.n))];
    if (pd.t === 'peter') c = [...pd.casas.map((x) => res(x)), ['pular']];
    return [c];
  }

  const livres: Cand[] = [];
  if (r.r() < 0.3) for (const id of j.visitantes) {
    const c = chique(id);
    if (c.quando !== 'sol') continue;
    const arg = c.meta.k === 'distintos' ? BENS.filter((b) => j.bens[b]) : c.meta.k === 'estouro' ? (() => {
      const e = G.fileira.map(encanto).find((x) => pagamento(j, x.custo, x.semMoeda));
      return e ? { enc: e.id, pag: pagamento(j, e.custo, e.semMoeda), vezes: 1 } : null;
    })() : undefined;
    livres.push(['pontuar', id, arg]);
  }
  if (j.comp && !j.comp.usado && r.r() < 0.4) {
    const n = Math.min(18, 2 * j.moedas);
    const sol = Object.values(G.jog).flatMap((o) => o.pontuados).find((x) => chique(x).quando === 'sol');
    const arg = j.comp.id === 'rich' ? Array.from({ length: n }, bem) : j.comp.id === 'sandara' ? { id: sol } : j.comp.id === 'nicole' ? G.vila.map((c, i) => (c ? i : -1)).filter((i) => i >= 0)[r.int(6)] : undefined;
    livres.push(['companheiro', arg]);
  }

  if (t.passo === 'visitar') {
    const v: Cand[] = G.vila.map((_, i) => i).filter((i) => podeVisitar(G, p, i)).map((i) => ['visitar', i, fichas.slice(0, pedagio(G, p, i).length)]);
    return [livres, v, [['encerrar']]];
  }
  if (t.passo === 'escolher') {
    const icone = loja(G.vila[t.casa!]!.id).icone;
    const enc: Cand[] = [...G.fileira, ...(j.reservado ? [j.reservado] : [])].flatMap((id) => {
      const e = encanto(id);
      if (icone !== 'curinga' && icone !== e.tipo) return [];
      for (let k = e.tabela?.length ?? 1; k >= 1; k--) {
        const pag = pagamento(j, Array<Bem[]>(k).fill(e.custo).flat(), e.semMoeda, t.ferro);
        if (pag) return [['encantar', id, pag, k] as Cand];
      }
      return [];
    });
    return [livres, enc.length && r.r() < 0.85 ? enc : [['colher']], [['colher']]];
  }

  const acoes: Cand[] = [];
  if (t.passo === 'colher' && !t.colocou) acoes.push(...j.mao.flatMap((id) => vagasPara(G, id).filter(([c]) => c === t.casa).map(([a, b]): Cand => ['colocar', id, a, b])));
  acoes.push(...lojasCom.map((ref): Cand => ['acender', ref, false]));
  if (t.parqueFogo) acoes.push(...G.parque.map((_, i): Cand => ['acender', { parque: i }, false]));
  if (t.passo === 'colher') {
    const c = G.vila[t.casa!]!, hab = loja(c.id).hab;
    let arg: unknown;
    if (hab === 'balanca') arg = BENS.filter((b) => j.bens[b] - (b === 'cristal' ? 2 : 0) > 0);
    if (hab === 'bazar') arg = { id: j.visitantes[r.int(j.visitantes.length || 1)], arg: BENS.filter((b) => j.bens[b]) };
    if (hab === 'presentes') {
      const b = BENS.find((x) => j.bens[x] + j.moedas >= 3) ?? 'pao';
      arg = [0, 1, 2].map((i) => ({ ficha: i < j.bens[b] ? b : 'moeda', para: alvo(), premio: r.r() < 0.5 ? 'fama' : 'moeda' }));
    }
    if (hab === 'banco') arg = r.r() < 0.5 ? 'sacar' : 'depositar';
    if (hab === 'beco') arg = r.r() < 0.4 ? 'recolher' : c.beco!.indexOf(false);
    if (hab) acoes.push(['habilidade', arg]);
  }
  if (t.passo === 'encantar') acoes.push(...G.melhorias.map((id, i): Cand => {
    const m = melhoria(id);
    if (m.efeito !== 'presente') return ['melhorar', i, pagamento(j, m.custo)];
    const dou = fichas.filter((f) => f === m.custo[0] || f === 'moeda').slice(0, 1 + r.int(3));
    return ['melhorar', i, dou, dou.map(() => alvo())];
  }));
  return [livres, r.r() < 0.8 ? acoes : [], [['encerrar']]];
}
