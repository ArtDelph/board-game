// Jogador automático dos testes da campanha oficial: espia os fios para as partidas chegarem longe.
import { jogar, type Cand, type Rng } from '../../_teste/util';
import { FioGame, type FioState } from '../game';
import { PRIMEIRO_ID } from './dados';
import { apontavel, ausentes, liberado, meus, pares, podeFichaInicial, podeJuntos, podePular, podeRevelar, podeTriplo, podeUsarEquip, regra, solos, solosVirado, temDetector, valor } from './motor';

export const com = (n: number) => ({ ...FioGame, setup: (c: Parameters<NonNullable<typeof FioGame.setup>>[0]) => FioGame.setup!(c, { missao: PRIMEIRO_ID + n }) });

const f = (acao: string, ...a: unknown[]): Cand => ['of', acao, ...a];
const P = (x: { r: number; i: number }) => ({ r: x.r, i: x.i });

export function candidatos(acerto: number) {
  return (G: FioState, ctx: { playOrder: string[] }, p: string, r: Rng): Cand[][] => {
    const of = G.of!, o = regra(G), pend = of.pend[0];
    const fios = G.reguas.flatMap((g, ri) => g.fios.flatMap((x, i) => (x.c ? [] : [{ r: ri, i, f: x, dono: g.dono }])));
    if (G.fase === 'dica') {
      if (p !== of.vez) return [[]];
      if (o.restricao === 'propria' && !of.restr[p]) return [['A', 'B', 'C', 'D', 'E'].map((l) => f('restricao', l))];
      if (o.negativas) return [ausentes(G, p).map((v) => f('negar', v))];
      return [meus(G, p).filter((x) => podeFichaInicial(G, x.r, x.i)).map((x) => f('dica', P(x), x.f.v === 1 ? 2 : 1))];
    }
    if (pend) {
      if (pend.quem !== p) return [[]];
      const c = pend.tipo === 'alvo' ? pend.opcoes.map((i) => f('escolher', i))
        : pend.tipo === 'troca' ? meus(G, p).map((x) => f('escolher', P(x)))
          : pend.tipo === 'seta' ? [f('escolher', 'ini'), f('escolher', 'fim')]
            : pend.tipo === 'presente' ? Array.from({ length: o.azul }, (_, k) => f('escolher', k + 1))
              : pend.tipo === 'leilao' ? of.fichasMesa.map((_, k) => f('escolher', k))
                : pend.tipo === 'carta' ? of.maos[p].map((v) => f('escolher', v))
                  : ctx.playOrder.map((q) => f('escolher', q));
      return [c];
    }
    if (of.vez === '') return [meus(G, p).length ? [f('vez')] : []];

    const bancada = of.bancada.filter((e) => !e.usado && liberado(G, e) && podeUsarEquip(G, p));
    const meusFios = meus(G, p);
    const outro = ctx.playOrder[r.int(ctx.playOrder.length)];
    const qualquer = fios[r.int(fios.length)];
    const equip: Cand[] = r.r() > 0.2 ? [] : bancada.flatMap((e) => {
      const meu = meusFios[r.int(meusFios.length || 1)];
      const a = meu && P(meu);
      return { 1: [f('usar', 1, a)], 12: [f('usar', 12, a)], 2: [f('usar', 2, a, outro)], 4: [f('usar', 4, a)], 6: [f('usar', 6)], 7: [f('usar', 7, [outro])], 8: [f('usar', 8, 1 + r.int(12))], 9: [f('usar', 9)], 11: r.r() < 0.2 ? [f('usar', 11, outro)] : [], 13: [f('usar', 13)] }[e.id] ?? [];
    });
    if (o.restricao === 'capitao' && p === G.capitao && !of.trocou && r.r() < 0.3) equip.push(f('trocar'));
    if (o.calado && r.r() < 0.01) equip.push(f('falou'));
    if (p !== of.vez) return [equip];

    if (o.restricao === 'secreta' && !of.revelado && p !== of.fraco && !of.trocou && r.r() < 0.2) {
      equip.push(f('acusar', of.fraco, of.restr[of.fraco!]), f('acusar', outro, 'A'));
    }
    const certeiros: Cand[] = [], errados: Cand[] = [], fatais: Cand[] = [];
    for (const m of pares(G, p)) {
      const v = valor(G, m.f);
      if (o.virado && qualquer) for (const x of meusFios.filter((y) => y.f.vir)) (valor(G, x.f) === v ? certeiros : errados).push(f('cortar', { alvos: [P(x)], meus: [P(m)] }));
      for (const a of fios) {
        if (!apontavel(G, p, a.r, a.i)) continue;
        const cand = f('cortar', { alvos: [P(a)], meus: [P(m)] });
        if (valor(G, a.f) === v) certeiros.push(cand);
        else if (valor(G, a.f) !== 'v') errados.push(cand);
        else fatais.push(cand);
      }
      // Detectores, para exercitar as escolhas do colega.
      const suporte = G.reguas.findIndex((g, ri) => g.fios.some((_, i) => apontavel(G, p, ri, i, true) && r.r() < 0.5));
      if (suporte >= 0 && v !== 'a') {
        const vivos = G.reguas[suporte].fios.flatMap((_, i) => (apontavel(G, p, suporte, i, true) ? [{ r: suporte, i }] : []));
        const certo = vivos.find((x) => valor(G, G.reguas[x.r].fios[x.i]) === v);
        if (certo && r.r() < 0.3) {
          const lista = [certo, ...vivos.filter((x) => x.i !== certo.i)];
          if (temDetector(G, p)) certeiros.push(f('cortar', { alvos: lista.slice(0, 2), meus: [P(m)], detector: 'duplo' }));
          for (const id of [3, 5] as const) if (bancada.some((e) => e.id === id)) certeiros.push(f('cortar', { alvos: id === 3 ? lista.slice(0, 3) : lista, meus: [P(m)], detector: id }));
        }
      }
    }
    const reais = (cond: (x: (typeof fios)[number]) => boolean) => fios.filter(cond).map(P);
    const especiais: Cand[] = [
      ...solos(G, p).map((v) => f('sozinho', v)),
      ...(o.virado ? solosVirado(G, p).filter((v) => meusFios.some((x) => x.f.vir && x.f.v === v)).map((v) => f('sozinho', v)) : []),
      ...(podeRevelar(G, p) && !meusFios.some((x) => x.f.vir && valor(G, x.f) !== 'v') ? [f('revelar')] : []),
      ...(podeTriplo(G, p) && r.r() < 0.7 ? [f('vermelhos', reais((x) => x.f.t === 'd'))] : []),
      ...(podeJuntos(G) && of.aberto !== null && r.r() < 0.4 ? [f('juntos', reais((x) => x.f.t === 'n' && x.f.v === of.aberto))] : []),
      ...(o.armadilhas && r.r() < 0.5 ? fios.filter((x) => x.dono !== p && x.f.t === 'e').map((x) => f('armadilha', P(x))) : []),
    ];
    const bom = r.r() < acerto ? certeiros : [...certeiros, ...errados];
    const sobra: Cand[] = [
      ...(podeJuntos(G) ? [f('juntos', reais((x) => x.f.t === 'n' && x.f.v === of.aberto))] : []),
      ...(podeTriplo(G, p) ? [f('vermelhos', reais((x) => x.f.t === 'd'))] : []),
      ...(o.armadilhas ? fios.filter((x) => x.dono !== p && x.f.t === 'e').map((x) => f('armadilha', P(x))) : []),
      ...(podePular(G, p) ? [f('pular')] : []),
      ...errados,
    ];
    // Por último, o que explode: às vezes é a única jogada que resta.
    return [equip, especiais, bom, certeiros, sobra, fatais, podeRevelar(G, p) ? [f('revelar')] : []];
  };
}

export function partida(n: number, jogadores: number, seed: string, acerto = 0.97) {
  return jogar({
    game: com(n), n: jogadores, seed, candidatos: candidatos(acerto),
    checar: (G: FioState) => {
      if (!G.fim) {
        if (!(G.curto < G.limite)) throw new Error(`medidor ${G.curto}/${G.limite} sem fim`);
      }
    },
    visao: (v: FioState, G: FioState, p) => {
      if (G.fim) return;
      v.reguas.forEach((g, r) => g.fios.forEach((x, i) => {
        const real = G.reguas[r].fios[i];
        const pode = real.c || (real.vir ? p != null && g.dono !== p : g.dono === p);
        if (x.t !== (pode ? real.t : '?') || (!pode && (x.v || x.s))) throw new Error(`vista vaza ${p} ${r}:${i}`);
      }));
      const of = G.of!, o = v.of!;
      if (o.monte.some(Boolean) || o.numeros.some(Boolean) || o.restrMonte.some(Boolean)) throw new Error('monte visível');
      if (Object.keys(o.maos).some((q) => q !== p)) throw new Error('mão do palpite visível');
      if (of.naMesa && of.naMesa.p !== p && o.naMesa?.v) throw new Error('palpite visível');
      if (o.pend.some((q) => q.quem !== p && Object.keys(q).length !== 2)) throw new Error('pendência visível');
      if (of.fraco && !of.revelado && ((o.fraco && p !== of.fraco) || Object.keys(o.restr).some((q) => q !== p))) throw new Error('elo visível');
    },
  });
}
