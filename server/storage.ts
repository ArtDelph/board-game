import { Sync } from 'boardgame.io/internal';
import type { State, Server, LogEntry } from 'boardgame.io';
import { sb, ok, lista } from './db';
import { registrarFim } from './historico';

/** Tempo sem atividade ate apagar a sala, e limite maximo de uma sala pausada. */
export const OCIOSA_MAX = 30 * 60_000;
export const PAUSA_MAX = 3 * 3600_000;
const MAX_LOG = 120;
/** Quantas jogadas dá para desfazer em sequência (só em memória: reiniciar o servidor zera). */
const MAX_DESFAZER = 10;
const J = (v: unknown) => (v === undefined ? null : v);
const logErr = (e: unknown) => console.error('[storage]', e);

/** Os grupos moram na mesma tabela, com este "jogo" e id proprio: nao precisa de tabela nova. */
const GRUPO = 'grupo';
export const gruposSalvos = async (): Promise<any[]> =>
  (await lista(sb.from('partida_estado').select('state').eq('jogo', GRUPO).gt('atualizado', Date.now() - 6 * 3600_000))).map((r: any) => r.state);
/** Grava em fila, por grupo: a ultima versao sempre vence. */
const filasGrupo = new Map<string, Promise<unknown>>();
export function guardarGrupo(id: string, g: unknown) {
  const linha = g && { match_id: `grupo:${id}`, jogo: GRUPO, state: structuredClone(g), atualizado: Date.now() };
  const p = (filasGrupo.get(id) ?? Promise.resolve())
    .then(() => ok<unknown>(linha ? sb.from('partida_estado').upsert(linha) : sb.from('partida_estado').delete().eq('match_id', `grupo:${id}`)))
    .catch(logErr)
    .then(() => { if (filasGrupo.get(id) === p) filasGrupo.delete(id); });
  filasGrupo.set(id, p);
}

/** Mapas em memoria + espelho no Supabase, gravado em fila por sala: salas sobrevivem a reinicio; grava historico ao fim da partida. */
export class PgStorage extends Sync {
  private state = new Map<string, State>();
  private metadata = new Map<string, Server.MatchData>();
  private log = new Map<string, LogEntry[]>();
  private anteriores = new Map<string, { state: State; log: LogEntry[]; autor: string }[]>();
  /** Ultima atividade por sala (ms), para limpar salas abandonadas. */
  private ultimo = new Map<string, number>();
  /** Filas de escrita por sala: evita corrida entre createMatch/setState/setMetadata/wipe. */
  private filas = new Map<string, Promise<unknown>>();
  /** Desde quando cada cadeira (`sala:assento`) está sem conexão; só em memória. */
  private caidos = new Map<string, number>();
  /** Salvas adiadas (rabiscos): uma por sala. */
  private adiadas = new Map<string, NodeJS.Timeout>();

  private enfileirar(id: string, fn: () => Promise<unknown>) {
    const p = (this.filas.get(id) ?? Promise.resolve())
      .then(fn)
      .catch(logErr)
      .then(() => { if (this.filas.get(id) === p) this.filas.delete(id); });
    this.filas.set(id, p);
  }

  /** Carrega as salas ativas salvas; chamar (await) antes de subir o servidor. */
  async carregar() {
    for (const r of await lista(sb.from('partida_estado').select('match_id, state, metadata, log, atualizado').neq('jogo', GRUPO).gt('atualizado', Date.now() - PAUSA_MAX))) {
      if (r.state) this.state.set(r.match_id, r.state);
      if (r.metadata) this.metadata.set(r.match_id, r.metadata);
      if (r.log) this.log.set(r.match_id, Array.isArray(r.log) ? r.log.slice(-MAX_LOG) : []);
      this.ultimo.set(r.match_id, Number(r.atualizado) || Date.now());
    }
  }

  private adiar(id: string) {
    this.ultimo.set(id, Date.now());
    if (this.adiadas.has(id)) return;
    const t = setTimeout(() => { this.adiadas.delete(id); if (this.metadata.has(id)) this.salvar(id); }, 3000);
    t.unref?.();
    this.adiadas.set(id, t);
  }

  private salvar(id: string) {
    clearTimeout(this.adiadas.get(id));
    this.adiadas.delete(id);
    const agora = Date.now();
    this.ultimo.set(id, agora);
    const md = this.metadata.get(id);
    const snap = {
      match_id: id, jogo: md?.gameName ?? '', state: J(this.state.get(id)), initial: null,
      metadata: J(md ? structuredClone(md) : undefined), log: J(this.log.get(id)), atualizado: agora,
    };
    this.enfileirar(id, () => ok(sb.from('partida_estado').upsert(snap)));
  }

  /** Descarrega imediatamente saves adiados e aguarda escritas pendentes antes de encerrar o processo. */
  async flush() {
    for (const id of [...this.adiadas.keys()]) { if (this.metadata.has(id)) this.salvar(id); }
    await Promise.allSettled([...this.filas.values(), ...filasGrupo.values()]);
  }

  createMatch(id: string, opts: { initialState: State; metadata: Server.MatchData }) {
    this.state.set(id, opts.initialState);
    this.metadata.set(id, opts.metadata);
    this.salvar(id);
  }
  setMetadata(id: string, md: Server.MatchData) {
    this.metadata.set(id, md);
    // O boardgame.io altera o objeto no lugar: o instante da queda é anotado aqui.
    for (const [assento, p] of Object.entries((md as any).players ?? {})) {
      if ((p as any).isConnected !== false) this.caidos.delete(`${id}:${assento}`);
      else this.caiuEm(id, assento);
    }
    if (!this.adiadas.has(id)) this.salvar(id); // com salva adiada, vai junto nela
  }
  setState(id: string, state: State, deltalog?: LogEntry[]) {
    // Rabisco: são vários traços por segundo. Ficam fora do histórico e vão ao banco juntos, a cada 3 s.
    const traco = !!deltalog?.length && deltalog.every((l) => l.action.payload.type === 'traco');
    const antes = this.state.get(id);
    const autor = deltalog?.[0]?.action.payload.playerID;
    // Mordaca (Bang!): a fala paga nao se desfaz, nem o que veio antes dela (a vida voltaria).
    if (deltalog?.[0]?.action.payload.type === 'falar' && (this.metadata.get(id) as any)?.gameName === 'bang') this.anteriores.delete(id);
    else if (antes && autor != null && !traco && antes._stateID !== state._stateID) {
      const pilha = [...(this.anteriores.get(id) ?? []), { state: antes, log: this.log.get(id) ?? [], autor: String(autor) }];
      this.anteriores.set(id, pilha.slice(-MAX_DESFAZER));
    }
    if (deltalog && deltalog.length > 0 && !traco) {
      const atual = this.log.get(id) ?? [];
      this.log.set(id, atual.length + deltalog.length > MAX_LOG ? [...atual, ...deltalog].slice(-MAX_LOG) : [...atual, ...deltalog]);
    }
    this.state.set(id, state);
    const md: any = this.metadata.get(id);
    if (md?.pausadaEm !== undefined) delete md.pausadaEm; // jogada = retomou
    if (traco) this.adiar(id); else this.salvar(id);
    const go = (state.ctx as any).gameover;
    if (go !== undefined) registrarFim(id, this.metadata.get(id)?.gameName ?? '', go, (state.G as any)?.blefes).catch(logErr);
  }
  /** Quando a cadeira caiu; sem registro (servidor reiniciado) conta a partir de agora. */
  caiuEm(id: string, assento: string): number {
    const chave = `${id}:${assento}`;
    const t = this.caidos.get(chave) ?? Date.now();
    this.caidos.set(chave, t);
    return t;
  }
  /** Quem assume uma cadeira não desfaz a jogada do dono anterior. */
  esquecerDesfazer(id: string) { this.anteriores.delete(id); }
  wipe(id: string) {
    for (const chave of this.caidos.keys()) if (chave.startsWith(`${id}:`)) this.caidos.delete(chave);
    clearTimeout(this.adiadas.get(id));
    this.adiadas.delete(id);
    this.state.delete(id);
    this.log.delete(id);
    this.anteriores.delete(id);
    this.ultimo.delete(id);
    this.metadata.delete(id);
    this.enfileirar(id, async () => {
      await ok(sb.from('partida_estado').delete().eq('match_id', id));
      await ok(sb.from('assento_usuario').delete().eq('match_id', id)).catch(() => {});
    });
  }
  /** Volta ao estado de antes da última jogada; só quem a fez pode. Devolve o estado novo ou o motivo da recusa. */
  desfazer(id: string, playerID: string): { state: State } | { erro: string } {
    const atual = this.state.get(id);
    const pilha = this.anteriores.get(id);
    const ultima = pilha?.[pilha.length - 1];
    if (!atual || !pilha || !ultima) return { erro: 'Não há jogada para desfazer.' };
    if ((atual.ctx as any).gameover !== undefined) return { erro: 'A partida já acabou.' };
    // Jogos com relógio ligado: o estado antigo traria de volta um prazo já vencido.
    const relogio = (s: State) => [(s.G as any)?.fim, (s.G as any)?.estoura].some((v) => typeof v === 'number' && v > 1e12);
    if (relogio(atual) || relogio(ultima.state)) return { erro: 'Não dá para desfazer com o relógio correndo.' };
    if (ultima.autor !== playerID) return { erro: 'Só quem fez a última jogada pode desfazer.' };
    // Fio a Fio: desfazer apagaria um corte errado depois de ver a resposta.
    if ((atual.G as any)?.reguas) return { erro: 'Neste jogo não dá para desfazer: a jogada revela fios.' };
    pilha.pop();
    // O número do estado só anda para a frente: senão o servidor recusaria as próximas jogadas.
    const state = { ...ultima.state, _stateID: atual._stateID + 1 };
    this.state.set(id, state);
    this.log.set(id, ultima.log);
    this.salvar(id);
    return { state };
  }
  /** Pausa: a sala fica guardada ate PAUSA_MAX; qualquer jogada despausa. */
  pausar(id: string, pausar: boolean): number | null {
    const md: any = this.metadata.get(id);
    if (!md) return null;
    if (pausar) md.pausadaEm = Date.now(); else delete md.pausadaEm;
    this.salvar(id);
    return pausar ? md.pausadaEm : null;
  }
  /** Apaga salas abandonadas: vazia/encerrada/parada 30 min; pausada ate 3 h. Retorna quantas. */
  limpar(agora = Date.now()): number {
    let n = 0;
    for (const [id, md] of [...this.metadata.entries()]) {
      const pausa = (md as any).pausadaEm as number | undefined;
      const vencida = pausa !== undefined ? agora - pausa > PAUSA_MAX : agora - (this.ultimo.get(id) ?? agora) > OCIOSA_MAX;
      if (vencida) { this.wipe(id); n++; }
    }
    return n;
  }
  fetch(id: string, opts: any): any {
    const r: any = {};
    if (opts.state) r.state = this.state.get(id);
    if (opts.metadata) r.metadata = this.metadata.get(id);
    // O histórico vai para todos: `redact` esconde de cada um os argumentos das jogadas dos outros.
    if (opts.log) r.log = (this.log.get(id) ?? []).map((l) => ({ ...l, redact: true }));
    // `initialState` fica de fora: o boardgame.io o manda sem filtro (mãos, baralho e semente) a quem entra, e a tela não usa.
    return r;
  }
  listMatches(opts?: any): string[] {
    return [...this.metadata.entries()]
      .filter(([, m]: [string, any]) => {
        if (opts?.gameName !== undefined && m.gameName !== opts.gameName) return false;
        const w = opts?.where;
        if (w?.isGameover !== undefined && (m.gameover !== undefined) !== w.isGameover) return false;
        if (w?.updatedBefore !== undefined && m.updatedAt >= w.updatedBefore) return false;
        if (w?.updatedAfter !== undefined && m.updatedAt <= w.updatedAfter) return false;
        return true;
      })
      .map(([k]) => k);
  }
}
