import type Router from '@koa/router';

// Playlist do YouTube da sala: so em memoria. Query string, como as outras rotas (POST sem corpo).
export interface Musica {
  id: string; tipo: 'lista' | 'video'; indice: number;
  /** Segundos dentro da faixa no instante `em`. */
  pos: number;
  tocando: boolean; em: number; v: number;
}
const ID_OK = /^[a-zA-Z0-9_-]{1,40}$/;
const VALE = 6 * 3600_000;

export function rotasMusica(router: Router<any, any>, autorizar: (game: string, match: string, playerID: string, token: string) => boolean) {
  const salas = new Map<string, Musica>();
  const sala = (ctx: any) => {
    const q = (k: string) => String(ctx.query[k] ?? '');
    const game = q('game'), match = q('match'), playerID = q('playerID');
    if (!ID_OK.test(game) || !ID_OK.test(match) || !ID_OK.test(playerID)) ctx.throw(400, 'Parametros invalidos');
    if (!autorizar(game, match, playerID, q('cred'))) ctx.throw(403, 'Voce nao esta nesta sala');
    ctx.set('Cache-Control', 'no-store');
    return { chave: `${game}-${match}`, q };
  };
  const responder = (ctx: any, m?: Musica) => { ctx.body = { musica: m ?? null, agora: Date.now() }; };

  router.get('/musica', (ctx) => responder(ctx, salas.get(sala(ctx).chave)));

  router.post('/musica', (ctx) => {
    const { chave, q } = sala(ctx);
    const acao = q('acao'), agora = Date.now();
    const inteiro = (k: string) => { const n = Number(q(k)); return Number.isInteger(n) && n >= 0 && n < 1000 ? n : ctx.throw(400, 'Faixa invalida'); };
    let m = salas.get(chave);
    const nova = (dados: Partial<Musica>) => ({ ...m!, ...dados, em: agora, v: (m?.v ?? 0) + 1 });

    if (acao === 'tocar') {
      const id = q('id'), tipo = q('tipo') === 'video' ? 'video' : 'lista';
      if (!(tipo === 'video' ? /^[\w-]{11}$/ : /^[\w-]{12,64}$/).test(id)) ctx.throw(400, 'Link invalido');
      m = nova({ id, tipo, indice: 0, pos: 0, tocando: true });
      for (const [k, x] of salas) if (agora - x.em > VALE || salas.size >= 500) salas.delete(k);
    } else {
      if (!m) return responder(ctx);
      const posAgora = m.pos + (m.tocando ? (agora - m.em) / 1000 : 0);
      if (acao === 'pausar') m = nova({ pos: posAgora, tocando: false });
      else if (acao === 'continuar') m = nova({ pos: posAgora, tocando: true });
      else if (acao === 'faixa') m = nova({ indice: inteiro('para'), pos: 0, tocando: true });
      // A faixa acabou num aparelho: so o primeiro aviso vale, os outros ja chegam atrasados.
      else if (acao === 'avancou') { if (inteiro('de') !== m.indice) return responder(ctx, m); m = nova({ indice: inteiro('para'), pos: 0 }); }
      else ctx.throw(400, 'Acao invalida');
    }
    salas.set(chave, m!);
    responder(ctx, m);
  });
}
