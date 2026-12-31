import { describe, expect, it } from 'vitest';
import { argsNoLog, cena, jogar, malformados, mesa, type Cand } from '../_teste/util';
import { FioGame, liberado, meus, podeDica, podeIsolar, solos, type Fio, type FioState, type Regua } from './game';
import { PROPRIAS } from './missoes';

const com = (id: number) => ({ ...FioGame, setup: (c: Parameters<NonNullable<typeof FioGame.setup>>[0]) => FioGame.setup!(c, { missao: id }) });
const n_ = (v: number): Fio => ({ t: 'n', v, s: v, c: false });
const d_ = (s: number): Fio => ({ t: 'd', v: 0, s, c: false });
const e_ = (s: number): Fio => ({ t: 'e', v: 0, s, c: false });
const painel = (...maos: Fio[][]) => (G: FioState) => {
  G.fase = 'jogo';
  G.capitao = '0';
  G.reguas = maos.map((fios, i) => ({ dono: String(i), fios }) as Regua);
};
/** Mesa de 3 com a vez no jogador `0` (semente que começa por ele). */
function tres(f: (G: FioState) => void, id = 6) {
  for (let s = 0; s < 50; s++) {
    const m = cena(com(id), 3, f, undefined, `v${s}`);
    if (m.ctx.currentPlayer === '0') return m;
  }
  throw new Error('sem semente');
}

/** Joga com um palpite "esperto": acerta quase sempre, para as partidas chegarem longe. */
function candidatos(acerto: number) {
  return (G: FioState, ctx: { currentPlayer: string }, p: string, r: { r: () => number }): Cand[][] => {
    if (p !== ctx.currentPlayer) return [[]];
    if (G.fase === 'dica') return [meus(G, p).filter((x) => podeDica(G, x.r, x.i)).map((x) => ['dica', x.r, x.i])];
    const alheios = G.reguas.flatMap((g, ri) => (g.dono === p ? [] : g.fios.flatMap((f, i) => (f.c ? [] : [{ ri, i, f }]))));
    const pares = meus(G, p).filter((x) => x.f.t !== 'd').flatMap((x) => alheios.map((a) => ({
      c: ['cortar', a.ri, a.i, x.r, x.i] as Cand,
      certo: a.f.t === x.f.t && a.f.v === x.f.v,
      bomba: a.f.t === 'd',
    })));
    const equip: Cand[] = r.r() < 0.3 ? G.equipamentos.filter((e) => !e.usado && liberado(G, e)).flatMap((e) =>
      [['usar', e.id], ['usar', e.id, '1'], ['usar', e.id, '1', 1], ['usar', e.id, alheios[0]?.ri, alheios[0]?.i]]) : [];
    const poder: Cand[] = r.r() < 0.1 ? [['usar', 'poder'], ['usar', 'poder', alheios[0]?.ri, alheios[0]?.i]] : [];
    const chute = r.r() < acerto ? pares.filter((x) => x.certo) : pares.filter((x) => !x.bomba);
    return [
      [...equip, ...poder],
      [...solos(G, p).map((k) => ['sozinho', k]), ...(podeIsolar(G, p) ? [['isolar']] : [])],
      chute.map((x) => x.c),
      pares.map((x) => x.c),
    ];
  };
}

describe('fio a fio', () => {
  it('setup de todas as missões em 2 a 5 jogadores', () => {
    for (const m of PROPRIAS) for (let n = 2; n <= 5; n++) {
      const G: FioState = mesa(com(m.id), n, `s${m.id}-${n}`).inicial.G;
      const fios = G.reguas.flatMap((g) => g.fios);
      expect(fios.length).toBe(m.max * 4 + m.desencapados[0] + m.enrolados[0]);
      expect(fios.filter((f) => f.t === 'd').length).toBe(m.desencapados[0]);
      expect(fios.filter((f) => f.t === 'e').length).toBe(m.enrolados[0]);
      expect(m.enrolados[0] % 2).toBe(0);
      expect(G.marcas.d.length).toBe(m.desencapados[1]);
      expect(G.reguas.length).toBe(n === 2 ? 4 : n);
      expect(G.equipamentos.length).toBe(m.semEquip ? 0 : n);
      for (const g of G.reguas) {
        const ordenados = g.fios.filter((f) => !f.solto).map((f) => f.s);
        expect(ordenados).toEqual([...ordenados].sort((a, b) => a - b));
      }
    }
  });

  it('partidas em todas as missões terminam, sem travar nem vazar fio', () => {
    let vitorias = 0;
    for (const m of PROPRIAS) for (let n = 2; n <= 5; n++) {
      const { G } = jogar({
        game: com(m.id), n, seed: `p${m.id}`, candidatos: candidatos(0.97),
        checar: (G: FioState) => {
          expect(G.curto).toBeLessThanOrEqual(G.limite);
          if (!G.fim) expect(G.curto).toBeLessThan(G.limite);
        },
        visao: (v: FioState, G: FioState, p) => {
          if (G.fim) return;
          if (p != null) expect(solos(v, p)).toEqual(solos(G, p));
          v.reguas.forEach((g, r) => g.fios.forEach((f, i) => {
            const real = G.reguas[r].fios[i];
            const pode = real.c || g.dono === p || (p != null && G.segredos[p].some((x) => x.r === r && x.i === i));
            expect(f.t).toBe(pode ? real.t : '?');
            if (!pode) expect([f.v, f.s]).toEqual([0, 0]);
          }));
          expect(Object.keys(v.segredos)).toEqual(p == null ? [] : [p]);
        },
      });
      if (G.fim.venceu) vitorias++;
    }
    expect(vitorias).toBeGreaterThan(20);
  });

  it('palpiteiro ruim também termina', () => {
    for (const m of PROPRIAS) jogar({ game: com(m.id), n: 2 + (m.id % 4), seed: `r${m.id}`, candidatos: candidatos(0.2) });
  });

  it('acerto corta os dois, erro dá dica e curto, desencapado derruba', () => {
    const m = tres(painel([n_(3), n_(5)], [n_(3), n_(4), d_(4.6)], [n_(5), n_(4)]));
    expect(m.j('0', 'cortar', 1, 0, 0, 0)).toBe(true);
    expect([m.G.reguas[0].fios[0].c, m.G.reguas[1].fios[0].c]).toEqual([true, true]);
    expect(m.j('0', 'cortar', 2, 0, 0, 1)).toBe(false); // fora da vez
    expect(m.j('1', 'cortar', 0, 1, 1, 1)).toBe(true); // 4 num 5: erro
    expect(m.G.curto).toBe(1);
    expect(m.G.dicas).toContainEqual({ r: 0, i: 1, txt: '5' });
    const b = tres(painel([n_(3)], [d_(2.6), n_(3)], [n_(5)]));
    b.j('0', 'cortar', 1, 0, 0, 0);
    expect(b.G.fim.venceu).toBe(false);
  });

  it('enrolados combinam entre si; sozinho exige ter todos; isolar só com desencapados', () => {
    const m = tres(painel([e_(1.3), n_(2), n_(2), n_(2), n_(2)], [e_(5.3), d_(6.6)], [n_(7), n_(7), n_(7), n_(7)]), 2);
    expect(m.j('0', 'sozinho', 0)).toBe(false);
    expect(m.j('0', 'isolar')).toBe(false);
    expect(m.j('0', 'cortar', 1, 0, 0, 0)).toBe(true);
    expect(m.j('1', 'isolar')).toBe(true);
    expect(m.j('2', 'sozinho', 7)).toBe(true);
    expect(m.j('0', 'sozinho', 2)).toBe(true);
    expect(m.G.fim.venceu).toBe(true);
  });

  it('disjuntor-mestre e sem repetir', () => {
    const m = tres((G) => { painel([n_(1), n_(2)], [n_(1), n_(2)], [n_(1), n_(1)])(G); G.mestre = 1; }, 9);
    expect(m.j('0', 'cortar', 1, 1, 0, 1)).toBe(false);
    expect(m.j('0', 'cortar', 1, 0, 0, 0)).toBe(true);
    const a = tres((G) => { painel([n_(1), n_(2)], [n_(1), n_(2)], [n_(1), n_(1)])(G); G.ultimo = 1; }, 11);
    expect(a.j('0', 'cortar', 1, 0, 0, 0)).toBe(false);
    expect(a.j('0', 'cortar', 1, 1, 0, 1)).toBe(true);
  });

  it('ponta dupla, luva e equipamento só liberado', () => {
    const m = tres((G) => {
      painel([n_(3), n_(8)], [d_(2.6), n_(3)], [n_(8), n_(9)])(G);
      G.equipamentos = [{ id: 'testador', num: 9, usado: false }];
    });
    expect(m.j('0', 'usar', 'testador')).toBe(false); // 9 ainda não saiu
    expect(m.j('0', 'cortar', 1, 0, 0, 0, 1)).toBe(false); // sem ponta dupla
    expect(m.j('0', 'usar', 'poder')).toBe(true); // Faísca: ponta dupla
    expect(m.j('0', 'cortar', 1, 0, 0, 0, 1)).toBe(true);
    expect(m.G.reguas[1].fios[1].c).toBe(true);
    const l = tres((G) => { painel([n_(3)], [d_(2.6), n_(3)], [n_(8)])(G); G.luva = true; });
    expect(l.j('0', 'cortar', 1, 0, 0, 0)).toBe(true);
    expect([l.G.fim, l.G.curto]).toEqual([null, 1]);
  });

  it('argumentos adulterados não quebram e o log não carrega segredo', () => {
    expect(malformados(com(10), 3, 'lixo')).toEqual([]);
    const m = mesa(com(1), 3, 'log');
    const dono = m.inicial.ctx.currentPlayer;
    const x = meus(m.inicial.G, dono)[0];
    expect(argsNoLog(com(1), m.inicial, dono, ['dica', x.r, x.i], dono === '0' ? '1' : '0')).toEqual([x.r, x.i]);
  });
});
