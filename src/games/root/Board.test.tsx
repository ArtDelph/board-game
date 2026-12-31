// A tela desenha cada situação de partidas aleatórias sem quebrar (sem navegador).
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { RootBoard } from './Board';
import { MATAS, POS, RAIO, RAIO_MATA } from './Mapa';
import { visao, jogada, montar, type Acao } from '../../../games/root/game';
import { rndDe, semente } from '../../../games/root/apoio';
import { FLORESTAS, PERSONAGENS, type Faccao } from '../../../games/root/tabuleiro';
import type { Estado } from '../../../games/root/estado';

const FACCOES: Faccao[] = ['marquesa', 'aguias', 'alianca', 'malandro'];
const COM_CORVOS: Faccao[] = ['marquesa', 'aguias', 'corvos', 'malandro'];
const desenha = (G: Estado, eu: string) => renderToStaticMarkup(
  <RootBoard {...({ G: visao(G, eu), ctx: {}, moves: {}, playerID: eu, matchData: undefined } as unknown as Parameters<typeof RootBoard>[0])} />,
);

describe('tela do Root', () => {
  it('marcadores de floresta não encostam nas clareiras nem entre si, e ficam dentro da mata certa', () => {
    const dentro = ([x, y]: [number, number], f: number[]) => f.reduce((c, a, k) => {
      const [ax, ay] = POS[a];
      const [bx, by] = POS[f[(k + 1) % f.length]];
      return (ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !c : c;
    }, false);
    MATAS.forEach((m, i) => {
      for (const p of Object.values(POS)) expect(Math.hypot(m[0] - p[0], m[1] - p[1]), `F${i + 1}`).toBeGreaterThanOrEqual(RAIO + RAIO_MATA);
      for (const o of MATAS.slice(i + 1)) expect(Math.hypot(m[0] - o[0], m[1] - o[1])).toBeGreaterThanOrEqual(2 * RAIO_MATA);
      expect(dentro(m, FLORESTAS[i]), `F${i + 1} fora`).toBe(true);
    });
  });

  it.each(Object.keys(PERSONAGENS))('preparo e primeiras vezes com %s', (personagem) => {
    const G = montar(['0', '1', '2', '3'], rndDe(semente(3)), { faccoes: FACCOES });
    const j = { G, rnd: rndDe(semente(4)) };
    for (const p of G.ordem) expect(desenha(G, p)).toContain('rt-mapa');
    G.primeiro = '3';
    const preparo = { prepMarquesa: { canto: 1, serraria: 1, oficina: 5, recrutador: 2 }, prepAguias: { lider: 'despota' as const }, prepMalandro: { personagem, floresta: 0 } };
    while (G.pendente.length) expect(jogada(j, G.pendente[0].quem, { responder: preparo[G.pendente[0].tipo as keyof typeof preparo] })).toBe(true);
    // Cada facção em cada fase, com o painel de ações aberto.
    for (const p of G.ordem) {
      G.vez = p;
      for (const fase of ['alvorada', 'dia', 'noite'] as const) {
        G.fase = fase;
        expect(desenha(G, p)).toContain('rt-acoes');
      }
    }
  });

  it('Corvos: preparo, fases e trama escondida', () => {
    const G = montar(['0', '1', '2', '3'], rndDe(semente(9)), { faccoes: COM_CORVOS });
    expect(G.pendente.map((d) => d.tipo)).toContain('prepCorvos');
    G.pendente = [{ tipo: 'prepCorvos', quem: '2' }];
    expect(desenha(G, '2')).toContain('Prepare os Corvos');
    G.pendente = [];
    G.clareiras[7].trama = { tipo: 'bomba', aberta: false };
    G.clareiras[7].guerreiros = { corvos: 2, marquesa: 1 };
    for (const p of G.ordem) {
      G.vez = p;
      for (const fase of ['alvorada', 'dia', 'noite'] as const) {
        G.fase = fase;
        expect(desenha(G, p)).toContain('rt-acoes');
      }
    }
    expect(desenha(G, '0')).not.toContain('<title>Bomba');
  });

  it('cada tipo de decisão tem a sua tela', () => {
    const G = montar(['0', '1', '2', '3'], rndDe(semente(5)), { faccoes: FACCOES });
    G.pendente = [];
    G.mochila = [{ tipo: 'bota', virado: false, danificado: false }];
    G.clareiras[7].predios = ['oficina'];
    G.batalha = { clareira: 7, atacante: 'aguias', defensor: 'marquesa', aliado: null, passo: 'contar', dadoAtaque: 1, dadoDefesa: 0, extraAtaque: 0, extraDefesa: 0, ignoraAtaque: false, ignoraDefesa: false, acertosNoDefensor: 0, acertosNoAtacante: 0 };
    const decisoes = [
      { tipo: 'prepMarquesa' }, { tipo: 'prepAguias' }, { tipo: 'prepMalandro' }, { tipo: 'prepCorvos' }, { tipo: 'emboscada' }, { tipo: 'contraEmboscada', carta: 1 },
      { tipo: 'arbitro' }, { tipo: 'efeitoBatalha', lado: 'ataque' }, { tipo: 'baixas', n: 1, por: 'aguias' }, { tipo: 'danos', n: 1, comAliados: 1 },
      { tipo: 'hospital', clareira: 7, n: 1 }, { tipo: 'indignacao', clareira: 7 }, { tipo: 'incursao', clareira: 7 }, { tipo: 'apoiadores', n: 1 }, { tipo: 'descartar', n: 1 },
      { tipo: 'itensDemais', n: 1 }, { tipo: 'novoLider' },
    ];
    for (const d of decisoes) {
      for (const quem of G.ordem) {
        G.pendente = [{ ...d, quem } as Estado['pendente'][number]];
        expect(desenha(G, quem)).toContain('rt-decisao');
      }
    }
  });

  it('partidas aleatórias: a visão de cada jogador sempre desenha', () => {
    for (let s = 1; s <= 4; s++) {
      const r = semente(s * 31);
      const G = montar(['0', '1', '2', '3'], rndDe(r), { faccoes: FACCOES });
      const j = { G, rnd: rndDe(r) };
      G.pendente = [];
      G.fase = 'alvorada';
      G.clareiras[1].guerreiros = { marquesa: 3, aguias: 2 };
      const acoes: Acao[] = ['avancar'];
      for (let passo = 0; passo < 40; passo++) {
        for (const a of acoes) jogada(j, G.vez, { acao: a });
        G.pendente = [];
        G.batalha = null;
        expect(desenha(G, G.ordem[passo % 4])).toContain('rt-mapa');
      }
    }
  });
});
