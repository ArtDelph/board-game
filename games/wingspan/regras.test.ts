import { describe, expect, it } from 'vitest';
import { placarAutoma } from './automa';
import { habitatsPossiveis, ocupadas } from './apoio';
import { TODAS, ehCacador } from './cartas';
import { montar, prepararMesa } from './game';
import { avancar, contarMeta, responder } from './motor';
import { meta } from './objetivos';
import { gatilho } from './poderes';
import { sorte } from './teste-apoio';
import type { Vaga } from './tipos';

const idDe = (nome: string) => TODAS.find((a) => a.nome === nome)!.id;
const vaga = (nome: string, extra: Partial<Vaga> = {}): Vaga => ({ ave: idDe(nome), ovos: 0, guardada: 0, sob: 0, ...extra });

/** Mesa de 2 já montada, com os pacotes ligados; o jogador da vez tem a pergunta de ação. */
function mesa() {
  const r = sorte(11);
  const G = prepararMesa(['0', '1'], r, { europa: true });
  for (const p of G.ordem) montar({ G, r }, p, [], [], G.jogadores[p].inicial!.bonus[0]);
  const p = G.pergunta!.p;
  const j = G.jogadores[p];
  const outro = G.jogadores[G.ordem.find((q) => q !== p)!];
  const refazer = () => { G.pergunta = null; avancar({ G, r }); };
  return { G, r, p, j, outro, refazer };
}

describe('poderes entre turnos', () => {
  it('não disparam no fim de rodada nem no fim de jogo', () => {
    const { G, p, outro } = mesa();
    outro.mapa.f.push(vaga('Melro-preto'));
    for (const t of ['fecharRodada', 'encerrar']) {
      const antes = G.fila.filter((x) => x.t !== 'fimTurno');
      G.fila = [...antes, { t, p }];
      gatilho(G, p, 'tuck');
      expect(G.fila.some((x) => x.t === 'rosa')).toBe(false);
      G.fila.pop();
    }
    gatilho(G, p, 'tuck');
    expect(G.fila.some((x) => x.t === 'rosa')).toBe(true);
  });
});

describe('mecânicas europeias', () => {
  it('pode pagar roedor com carta, que vai para baixo da ave', () => {
    const { G, r, p, j, refazer } = mesa();
    const id = idDe('Gavião-da-europa');
    j.mao = [id, idDe('Sabiá-laranjeira'), idDe('Tico-tico')];
    j.comida = { i: 0, s: 0, p: 0, f: 0, r: 0, n: 0 };
    expect(habitatsPossiveis(j, id)).toEqual(['f']);
    refazer();
    expect(responder({ G, r }, p, `jogar:${id}:f`)).toBe(true);
    expect(G.pergunta!.opcoes.some((o) => o.id === 'pular')).toBe(false);
    responder({ G, r }, p, idDe('Sabiá-laranjeira'));
    responder({ G, r }, p, idDe('Tico-tico'));
    expect(j.mapa.f[0]).toMatchObject({ ave: id, sob: 2 });
    expect(j.mao).toEqual([]);
  });
  it('pode entrar por cima de outra ave sem pagar', () => {
    const { G, r, p, j, refazer } = mesa();
    const id = idDe('Milhafre-real');
    j.mao = [id];
    j.mapa.c = [vaga('Tico-tico', { ovos: 2, sob: 1, guardada: 1 })];
    refazer();
    expect(responder({ G, r }, p, `jogar:${id}:c:${idDe('Tico-tico')}`)).toBe(true);
    expect(j.mapa.c).toEqual([{ ave: id, ovos: 0, guardada: 1, sob: 2 }]);
  });
  it('ave dupla ocupa 2 vagas; ave em dobro conta por duas nas metas de aves, não nas de ovos', () => {
    const { j } = mesa();
    j.mapa.f = [vaga('Chapim-rabilongo', { dupla: true }), vaga('Rouxinol-bravo', { ovos: 2 })];
    expect(ocupadas(j.mapa.f)).toBe(3);
    expect(contarMeta(meta('aves-f'), j)).toBe(3);
    expect(contarMeta(meta('ovos-f'), j)).toBe(2);
  });
  it('quem caça com vários dados também é caçador', () => {
    expect(ehCacador(TODAS.find((a) => a.nome === 'Ganso-patola')!)).toBe(true);
  });
});

describe('Rival', () => {
  it('não ganha nada dos poderes alheios e desempata com 2 alimentos', () => {
    const G = prepararMesa(['0'], sorte(9));
    expect(placarAutoma(G.automa!).sobra).toBe(2);
    expect(G.automa).not.toHaveProperty('reserva');
  });
});
