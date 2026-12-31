import { describe, expect, it } from 'vitest';
import { cena, jogar, type Cand } from '../_teste/util';
import { LIMITE_EIXO, MAX_CAFE, SkyTeamGame, cabeExtra, quantasHabilidades, espacos, semJogada, type SkyState } from './game';
import { CENARIOS } from './cenarios';
import { HABILIDADES } from './habilidades';

const dados = (...v: number[]) => v.map((x) => ({ v: x, usado: false }));
const emJogo = (f?: (G: SkyState) => void) => (G: SkyState) => {
  G.fase = 'dados';
  G.dados = { '0': dados(1, 2, 3, 4), '1': dados(5, 6, 1, 2) };
  f?.(G);
};

describe('skyteam', () => {
  it('eixo no limite derruba o avião', () => {
    const m = cena(SkyTeamGame, 2, emJogo());
    expect(m.j('0', 'colocar', 0, 'eixoP')).toBe(true);
    expect(m.j('1', 'colocar', 0, 'eixoC')).toBe(true);
    expect(m.G.fim?.venceu).toBe(false);
  });
  it('avançar com avião na casa atual é colisão', () => {
    const m = cena(SkyTeamGame, 2, emJogo((G) => { G.trafego[0] = 1; }));
    m.j('0', 'colocar', 3, 'motorP');
    m.j('1', 'colocar', 1, 'motorC');
    expect(m.G.fim?.motivo).toContain('Colisão');
  });
  it('flapes em ordem, fora da vez não joga, café ajusta o valor', () => {
    const m = cena(SkyTeamGame, 2, emJogo((G) => { G.cafe = 1; }));
    expect(m.j('1', 'colocar', 0, 'radioC1')).toBe(false);
    expect(m.j('0', 'colocar', 0, 'freio0')).toBe(false);
    expect(m.j('0', 'colocar', 0, 'freio0', 1)).toBe(true);
    expect(m.j('1', 'colocar', 3, 'flape1')).toBe(false);
    expect(m.j('1', 'colocar', 3, 'flape0')).toBe(true);
    expect([m.G.freios, m.G.flapes, m.G.cafe]).toEqual([1, 1, 0]);
  });
  it('10 partidas aleatórias por cenário terminam, sem travar nem vazar dados', () => {
    const motivos: Record<string, number> = {};
    let vitorias = 0;
    for (let n = 0; n < CENARIOS.length * 10; n++) {
      const id = CENARIOS[n % CENARIOS.length].id;
      const { G } = jogar({
        game: { ...SkyTeamGame, setup: (c: Parameters<NonNullable<typeof SkyTeamGame.setup>>[0]) => SkyTeamGame.setup!(c, { cenario: id }) }, n: 2, seed: `s${n}`,
        candidatos: (G: SkyState, _ctx, p, r) => {
          if (G.fase === 'conversa') return [HABILIDADES.map((h): Cand => ['escolher', h.id]).filter((c) => !G.habilidades.includes(c[1] as never) && G.habilidades.length < quantasHabilidades(G)), [['pronto']]];
          if (G.extra !== null) return [p === '1' ? espacos(G).filter((x) => cabeExtra(G, x, G.extra!)).map((x): Cand => ['colocarExtra', x.id]) : []];
          const meus = G.dados[p].flatMap((d, i) => (d.usado ? [] : [i]));
          if (G.troca) return [G.troca.p === p ? [] : meus.map((i): Cand => ['trocar', i])];
          if (G.ficha && G.ficha !== p) return [[]];
          const cartas: Cand[] = r.r() < 0.15 ? meus.flatMap((i): Cand[] => [['virar', i], ['antecipar', i], ['trocar', i]]) : [];
          if (G.rolando.length) return [G.rolando.includes(p) ? [['rerolar', G.dados[p].flatMap((d, i) => (!d.usado && r.r() < 0.5 ? [i] : []))]] : []];
          if (G.vez !== p) return [[]];
          const livres = G.dados[p].flatMap((d, i) => (d.usado ? [] : [i]));
          // Prefere os obrigatórios, para as partidas chegarem longe.
          const por = (grupos: string[]): Cand[] => livres.flatMap((i) => espacos(G).filter((x) => grupos.includes(x.grupo)).map((x) => ['colocar', i, x.id]));
          const cafe: Cand[] = G.cafe ? livres.flatMap((i) => espacos(G).flatMap((x) => [['colocar', i, x.id, 1], ['colocar', i, x.id, -1]])) : [];
          const rolar: Cand[] = G.rolagens && r.r() < 0.1 ? [['pedirRolagem']] : [];
          const resto = por(['radio', 'trem', 'flape', 'freio', 'conc', 'kero', 'est']);
          return [cartas, rolar, por(['eixo', 'motor']), r.r() < 0.2 ? cafe : resto, resto, semJogada(G, p) ? livres.map((i) => ['descartar', i]) : []];
        },
        checar: (G: SkyState) => {
          expect(G.cafe).toBeGreaterThanOrEqual(0);
          expect(G.cafe).toBeLessThanOrEqual(MAX_CAFE);
          expect(G.rolagens).toBeGreaterThanOrEqual(0);
          expect(G.pos).toBeLessThan(G.trafego.length);
          expect(G.trafego.every((x) => x >= 0)).toBe(true);
          if (!G.fim) expect(Math.abs(G.eixo)).toBeLessThan(LIMITE_EIXO);
        },
        visao: (v: SkyState, G: SkyState, p) => {
          for (const q of ['0', '1']) expect(v.dados[q].map((d) => d.v)).toEqual(G.dados[q].map((d) => (p === q ? d.v : 0)));
        },
      });
      if (G.fim.venceu) vitorias++;
      else motivos[G.fim.motivo.split(':')[0]] = (motivos[G.fim.motivo.split(':')[0]] ?? 0) + 1;
    }
    process.stdout.write(`vitorias=${vitorias} ${JSON.stringify(motivos)}\n`);
  });
  it('curva errada derruba e freio de gelo precisa do par', () => {
    const jogo = (id: string) => ({ ...SkyTeamGame, setup: (c: Parameters<NonNullable<typeof SkyTeamGame.setup>>[0]) => SkyTeamGame.setup!(c, { cenario: id }) });
    const curva = cena(jogo('blq-v'), 2, emJogo((G) => { G.pos = 1; G.eixo = 1; G.trafego = G.trafego.map(() => 0); }));
    curva.j('0', 'colocar', 3, 'motorP'); curva.j('1', 'colocar', 1, 'motorC');
    expect(curva.G.fim?.motivo).toContain('Curva');
    const gelo = cena(jogo('lga'), 2, emJogo((G) => { G.dados = { '0': dados(2, 3), '1': dados(2, 4) }; }));
    gelo.j('0', 'colocar', 0, 'geloA0');
    expect(gelo.G.freios).toBe(0);
    gelo.j('1', 'colocar', 0, 'geloB0');
    expect(gelo.G.freios).toBe(1);
  });
  it('cartas: controle, maestria, adaptação, equipe e sincronização', () => {
    const m = cena(SkyTeamGame, 2, emJogo((G) => {
      G.habilidades = ['controle', 'maestria', 'adaptacao', 'equipe', 'sincronizacao'];
      G.dados = { '0': dados(3, 2, 1, 6), '1': dados(3, 2, 1, 5) };
    }));
    expect(m.j('0', 'virar', 3)).toBe(true);
    expect(m.j('0', 'virar', 2)).toBe(false);
    expect(m.G.dados['0'][3].v).toBe(1);
    expect(m.j('0', 'trocar', 3)).toBe(true);
    expect(m.j('0', 'colocar', 0, 'eixoP')).toBe(false);
    expect(m.j('1', 'trocar', 3)).toBe(true);
    expect([m.G.dados['0'][3].v, m.G.dados['1'][3].v]).toEqual([5, 1]);
    m.j('0', 'colocar', 0, 'eixoP'); m.j('1', 'colocar', 0, 'eixoC');
    expect(m.G.cafe).toBe(1);
    m.j('0', 'colocar', 1, 'motorP'); m.j('1', 'colocar', 1, 'motorC');
    expect(m.G.rolagens).toBe(1);
    m.j('0', 'colocar', 2, 'trem0'); m.j('1', 'colocar', 2, 'flape0');
    expect(m.G.extra).not.toBeNull();
    expect(m.j('0', 'colocar', 3, 'radioP')).toBe(false);
    expect(m.j('0', 'colocarExtra', 'conc0')).toBe(false);
    expect(m.j('1', 'colocarExtra', 'conc0')).toBe(true);
    expect([m.G.extra, m.G.cafe, m.G.vez]).toEqual([null, 2, '0']);
  });
  it('cenário com estrela só começa depois de escolher as cartas', () => {
    const jogo = { ...SkyTeamGame, setup: (c: Parameters<NonNullable<typeof SkyTeamGame.setup>>[0]) => SkyTeamGame.setup!(c, { cenario: 'prg' }) };
    const m = cena(jogo, 2, () => {});
    expect(m.j('0', 'pronto')).toBe(false);
    m.j('0', 'escolher', 'controle'); m.j('1', 'escolher', 'maestria');
    expect(m.j('0', 'escolher', 'equipe')).toBe(false);
    expect(m.j('0', 'pronto')).toBe(true);
  });
  it('pouso completo vence', () => {
    const m = cena(SkyTeamGame, 2, emJogo((G) => {
      G.rodada = 7; G.pos = 6; G.velocidade = null; G.trafego = G.trafego.map(() => 0); G.trem = [true, true, true]; G.flapes = 4; G.freios = 3;
      G.dados = { '0': dados(3, 2), '1': dados(3, 2) };
    }));
    m.j('0', 'colocar', 0, 'eixoP'); m.j('1', 'colocar', 0, 'eixoC');
    m.j('0', 'colocar', 1, 'motorP'); m.j('1', 'colocar', 1, 'motorC');
    expect(m.G.fim).toEqual({ venceu: true, motivo: 'Pouso perfeito!' });
    expect(m.ctx.gameover).toEqual({ vencedores: ['0', '1'] });
  });
});
