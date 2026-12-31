// A tela desenha cada situação de partidas aleatórias sem quebrar (sem navegador).
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { RootBoard } from './Board';
import { MARCOS, ondeMarco, porMarco, type Marco } from '../../../games/root/marcos';
import { RAIO, RAIO_MATA } from './Mapa';
import { visao, jogada, montar, type Acao } from '../../../games/root/game';
import { rndDe, semente } from '../../../games/root/apoio';
import { MAPAS, PERSONAGENS, type Faccao } from '../../../games/root/tabuleiro';
import type { Estado } from '../../../games/root/estado';

const FACCOES: Faccao[] = ['marquesa', 'aguias', 'alianca', 'malandro'];
const COM_CORVOS: Faccao[] = ['marquesa', 'aguias', 'corvos', 'malandro'];
const desenha = (G: Estado, eu: string) => renderToStaticMarkup(
  <RootBoard {...({ G: visao(G, eu), ctx: {}, moves: {}, playerID: eu, matchData: undefined } as unknown as Parameters<typeof RootBoard>[0])} />,
);

describe('tela do Root', () => {
  it.each(Object.entries(MAPAS))('mapa %s: clareiras dentro do desenho e sem se tocar; marcadores de floresta na mata certa', (_, m) => {
    const { pos: POS, matas: MATAS, florestas: FLORESTAS } = m;
    const lugares = Object.values(POS);
    lugares.forEach(([x, y], i) => {
      expect(x >= RAIO && x <= 1216 - RAIO && y >= RAIO && y <= 1114 - RAIO - 10, `clareira ${i + 1}`).toBe(true);
      for (const o of lugares.slice(i + 1)) expect(Math.hypot(x - o[0], y - o[1])).toBeGreaterThanOrEqual(2 * RAIO);
    });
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

  it.each(['inverno', 'lago', 'montanha', 'outono'] as const)('mapa %s com marcos: posição dos marcos, mercado e painel', (mapa) => {
    const G = montar(['0', '1', '2', '3'], rndDe(semente(11)), { faccoes: FACCOES, mapa, marcos: 'dois' });
    const j = { G, rnd: rndDe(semente(12)) };
    while (G.pendente[0]?.tipo === 'prepMarco') {
      const d = G.pendente[0];
      expect(desenha(G, d.quem)).toContain('Ponha o marco');
      expect(jogada(j, d.quem, { responder: { clareira: ondeMarco(G, d.marco)[0] } })).toBe(true);
    }
    G.pendente = [];
    porMarco(j, 'mercado', ondeMarco(G, 'mercado')[0] ?? -1);
    G.vez = '0';
    G.fase = 'dia';
    const i = G.marcos.mercado;
    if (i !== undefined) G.clareiras[i].guerreiros.marquesa = 1;
    const html = desenha(G, '0');
    expect(html).toContain('rt-mapa');
    for (const m of Object.keys(G.marcos) as Marco[]) expect(html).toContain(MARCOS[m].efeito);
    if (i !== undefined) expect(html).toContain('Mercado Negro');
    if (mapa === 'montanha') expect(html).toContain('Liberar caminho');
  });
});

