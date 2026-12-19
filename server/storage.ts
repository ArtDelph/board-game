import { Sync } from 'boardgame.io/internal';
import type { State, Server, LogEntry } from 'boardgame.io';
import { sb, ok, lista } from './db';
import { registrarFim } from './historico';

const J = (v: unknown) => (v === undefined ? null : v);
const logErr = (e: unknown) => console.error('[storage]', e);

/** Mapas em memoria + espelho no Supabase, gravado em segundo plano: salas sobrevivem a reinicio; grava historico ao fim da partida. */
export class PgStorage extends Sync {
  private state = new Map<string, State>();
  private initial = new Map<string, State>();
  private metadata = new Map<string, Server.MatchData>();
  private log = new Map<string, LogEntry[]>();
  /** Carrega as salas salvas; chamar (await) antes de subir o servidor. */
  async carregar() {
    for (const r of await lista(sb.from('partida_estado').select('*'))) {
      if (r.state) this.state.set(r.match_id, r.state);
      if (r.initial) this.initial.set(r.match_id, r.initial);
      if (r.metadata) this.metadata.set(r.match_id, r.metadata);
      if (r.log) this.log.set(r.match_id, r.log);
    }
  }
  private salvar(id: string) {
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
    this.salvar(id);
  }
  setState(id: string, state: State, deltalog?: LogEntry[]) {
    if (deltalog && deltalog.length > 0) this.log.set(id, [...(this.log.get(id) ?? []), ...deltalog]);
    this.state.set(id, state);
    this.salvar(id);
    const go = (state.ctx as any).gameover;
    if (go !== undefined) registrarFim(id, this.metadata.get(id)?.gameName ?? '', go).catch(logErr);
  }
  wipe(id: string) {
    this.state.delete(id);
    this.metadata.delete(id);
    ok(sb.from('partida_estado').delete().eq('match_id', id)).catch(logErr);
  }
  fetch(id: string, opts: any): any {
    const r: any = {};
    if (opts.state) r.state = this.state.get(id);
    if (opts.metadata) r.metadata = this.metadata.get(id);
    if (opts.log) r.log = this.log.get(id) ?? [];
    if (opts.initialState) r.initialState = this.initial.get(id);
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
