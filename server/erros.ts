import type Router from '@koa/router';
import { corpoJson } from './corpo';

export interface ErroTela { msg: string; pilha: string; onde: string; jogo: string; sala: string; criado_em: number }
const LIMITE_MIN = 30;

/** POST /erro: registra telas que quebraram. Sem nome, chat ou credencial; no máximo 30 por minuto no servidor todo. */
export function rotasErros(router: Router<any, any>, gravar: (e: ErroTela) => Promise<unknown>) {
  let janela = 0, n = 0;
  router.post('/erro', async (ctx) => {
    const agora = Date.now();
    if (agora - janela > 60_000) { janela = agora; n = 0; }
    if (++n > LIMITE_MIN) ctx.throw(429, 'Muitos registros');
    const b = await corpoJson(ctx, 20_000);
    const t = (k: string, max: number) => String(b[k] ?? '').slice(0, max);
    const e: ErroTela = { msg: t('msg', 500), pilha: t('pilha', 3000), onde: t('onde', 1000), jogo: t('jogo', 40), sala: t('sala', 40), criado_em: agora };
    if (!e.msg) ctx.throw(400, 'Sem mensagem');
    console.error('[tela]', e.jogo || 'site', e.sala, e.msg);
    // Tabela ausente (migracao-erros.sql ainda nao rodada) nao pode derrubar nada: o log acima ja registrou.
    await gravar(e).catch((x) => console.error('[erro_tela]', x instanceof Error ? x.message : x));
    ctx.body = { ok: true };
  });
}
