import { Sync } from 'boardgame.io/internal';
import type { State, Server, LogEntry } from 'boardgame.io';
import { sb, ok, lista } from './db';
import { registrarFim } from './historico';

/** Tempo sem atividade ate apagar a sala, e limite maximo de uma sala pausada. */
export const OCIOSA_MAX = 30 * 60_000;
export const PAUSA_MAX = 3 * 3600_000;
const J = (v: unknown) => (v === undefined ? null : v);
const logErr = (e: unknown) => console.error('[storage]', e);

/** Os grupos moram na mesma tabela, com este "jogo" e id proprio: nao precisa de tabela nova. */
const GRUPO = 'grupo';
export const gruposSalvos = async (): Promise<any[]> =>
  (await lista(sb.from('partida_estado').select('state').eq('jogo', GRUPO).gt('atualizado', Date.now() - 6 * 3600_000))).map((r: any) => r.state);
/** Grava em fila, por grupo: a ultima versao sempre vence. */
const filas = new Map<string, Promise<unknown>>();
export function guardarGrupo(id: string, g: unknown) {
  const linha = g && { match_id: `grupo:${id}`, jogo: GRUPO, state: structuredClone(g), atualizado: Date.now() };
  const p = (filas.get(id) ?? Promise.resolve())
    .then(() => ok<unknown>(linha ? sb.from('partida_estado').upsert(linha) : sb.from('partida_estado').delete().eq('match_id', `grupo:${id}`)))
    .catch(logErr)
    .then(() => { if (filas.get(id) === p) filas.delete(id); });
  filas.set(id, p);
}

/** Mapas em memoria + espelho no Supabase, gravado em segundo plano: salas sobrevivem a reinicio; grava historico ao fim da partida. */
export class PgStorage extends Sync {
  private state = new Map<string, State>();
  private initial = new Map<string, State>();
  private metadata = new Map<string, Server.MatchData>();
  private log = new Map<string, LogEntry[]>();
  /** Ultima atividade por sala (ms), para limpar salas abandonadas. */
  private ultimo = new Map<string, number>();
  /** Carrega as salas salvas; chamar (await) antes de subir o servidor. */
  async carregar() {
    for (const r of await lista(sb.from('partida_estado').select('*').neq('jogo', GRUPO))) {
      if (r.state) this.state.set(r.match_id, r.state);
      if (r.initial) this.initial.set(r.match_id, r.initial);
      if (r.metadata) this.metadata.set(r.match_id, r.metadata);
      if (r.log) this.log.set(r.match_id, r.log);
      this.ultimo.set(r.match_id, Number(r.atualizado) || Date.now());
    }
  }
  /** Salvas adiadas (rabiscos): uma por sala. */
  private adiadas = new Map<string, NodeJS.Timeout>();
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
    this.ultimo.set(id, Date.now());
    const md = this.metadata.get(id);
    ok(sb.from('partida_estado').upsert({
      match_id: id, jogo: md?.gameName ?? '', state: J(this.state.get(id)), initial: J(this.initial.get(id)),
      metadata: J(md), log: J(this.log.get(id)), atualizado: Date.now(),
    })).catch(logErr);
  }
  createMatch(id: string, opts: { initialState: State; metadata: Server.MatchData }) {
    this.initial.set(id, opts.initialState);
    this.setState(id, opts.initialState);
    this.setMetadata(id, opts.metadata);
  }
  setMetadata(id: string, md: Server.MatchData) {
    this.metadata.set(id, md);
    if (!this.adiadas.has(id)) this.salvar(id); // com salva adiada, vai junto nela
  }
  setState(id: string, state: State, deltalog?: LogEntry[]) {
    // Rabisco: são vários traços por segundo. Ficam fora do histórico e vão ao banco juntos, a cada 3 s.
    const traco = !!deltalog?.length && deltalog.every((l) => l.action.payload.type === 'traco');
    if (deltalog && deltalog.length > 0 && !traco) this.log.set(id, [...(this.log.get(id) ?? []), ...deltalog]);
    this.state.set(id, state);
    const md: any = this.metadata.get(id);
    if (md?.pausadaEm !== undefined) delete md.pausadaEm; // jogada = retomou
    if (traco) this.adiar(id); else this.salvar(id);
    const go = (state.ctx as any).gameover;
    if (go !== undefined) registrarFim(id, this.metadata.get(id)?.gameName ?? '', go, (state.G as any)?.blefes).catch(logErr);
  }
  wipe(id: string) {
    this.state.delete(id);
    this.initial.delete(id);
    this.log.delete(id);
    this.ultimo.delete(id);
    this.metadata.delete(id);
    ok(sb.from('partida_estado').delete().eq('match_id', id)).catch(logErr);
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
