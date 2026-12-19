import { useEffect, useRef, useState } from 'react';
import type { Pendente } from '../../../games/coup/game';
import { personagemDaAcao, type AcaoId, type CartaId } from '../../../games/coup/content/cartas';
import { tema, type Props } from './util';
import { nomeDe } from './util';

export interface ItemLog { k: number; t: string; tipo: 'acao' | 'bloqueio' | 'verdade' | 'blefe' | 'perda' | 'turno'; carta?: CartaId; acao?: AcaoId }

/** Log derivado do estado (G nao guarda historico): declaracoes, bloqueios, contestacoes e cartas perdidas. */
export type EventoLog =
  | { t: 'acao'; ator: string; acao: AcaoId; alvo?: string }
  | { t: 'bloqueio'; quem: string; ator: string; carta: CartaId }
  | { t: 'contestar'; quem: string; acusado: string; carta: CartaId; verdade: boolean }
  | { t: 'resolvida'; acao: AcaoId; ator: string; alvo?: string }
  | { t: 'perda'; jogador: string; carta: CartaId }
  | { t: 'examinou'; ator: string; alvo: string; trocou: boolean }
  | { t: 'turno'; jogador: string };

export function useLog({ G, ctx, matchData }: Pick<Props, 'G' | 'ctx' | 'matchData'>, onEvento?: (e: EventoLog) => void) {
  const [itens, setItens] = useState<ItemLog[]>([]);
  const cb = useRef(onEvento);
  cb.current = onEvento;
  const prev = useRef<{ pend: Pendente | null; turno: number; reveladas: string[]; contestacao: number; examinou: number; moedas: Record<string, number> } | null>(null);
  const seq = useRef(0);
  const pend = G.pendente;
  const reveladas = Object.entries(G.jogadores).flatMap(([p, j]) => j.cartas.filter((c) => c.revelada && c.id).map((c) => `${p}:${c.id}`));
  const moedas = Object.fromEntries(Object.entries(G.jogadores).map(([p, j]) => [p, j.moedas]));
  const cont = G.contestacao;
  const exa = G.examinou;
  const sig = JSON.stringify([ctx.turn, pend && [pend.acao, pend.alvo, pend.contestada, pend.bloqueador, pend.cartaBloqueio], reveladas, cont?.n, exa?.n, moedas]);

  useEffect(() => {
    const n = (id: string) => nomeDe(matchData, id);
    const novos: Omit<ItemLog, 'k'>[] = [];
    const p = prev.current;
    if (!p) {
      novos.push({ tipo: 'turno', t: `Vez de ${n(ctx.currentPlayer)}` });
    } else {
      // Contestacao primeiro: a animacao dela segura as perdas que vem junto.
      if (cont && cont.n !== p.contestacao) {
        const nc = tema.cartas[cont.carta].nome;
        novos.push({ tipo: cont.verdade ? 'verdade' : 'blefe', carta: cont.carta, t: cont.negacao ? (cont.verdade ? `${n(cont.acusado)} não tinha ${nc}` : `${n(cont.acusado)} tinha ${nc} e mentiu`) : cont.verdade ? `${n(cont.acusado)} provou ter ${nc}` : `${n(cont.acusado)} blefou ${nc}` });
        cb.current?.({ t: 'contestar', quem: cont.quem, acusado: cont.acusado, carta: cont.carta, verdade: cont.verdade });
      }
      if (exa && exa.n !== p.examinou) {
        novos.push({ tipo: 'acao', acao: 'examinar', carta: 'inquisidor', t: `${n(exa.ator)} examinou ${n(exa.alvo)}: ${exa.trocou ? 'forçou a troca da carta' : 'devolveu a carta'}` });
        cb.current?.({ t: 'examinou', ator: exa.ator, alvo: exa.alvo, trocou: exa.trocou });
      }
      // Acao resolvida (efeito aplicado): moedas do ator subiram com a acao pendente anterior.
      if (p.pend && (!pend || ctx.turn !== p.turno) && (moedas[p.pend.ator] ?? 0) > (p.moedas[p.pend.ator] ?? 0)) {
        cb.current?.({ t: 'resolvida', acao: p.pend.acao, ator: p.pend.ator, alvo: p.pend.alvo });
      }
      for (const r of reveladas) {
        if (!p.reveladas.includes(r)) {
          const [j, c] = r.split(':');
          novos.push({ tipo: 'perda', carta: c as CartaId, t: `${n(j)} perdeu ${tema.cartas[c as keyof typeof tema.cartas].nome}` });
          cb.current?.({ t: 'perda', jogador: j, carta: c as CartaId });
        }
      }
      if (ctx.turn !== p.turno) {
        novos.push({ tipo: 'turno', t: `Vez de ${n(ctx.currentPlayer)}` });
        cb.current?.({ t: 'turno', jogador: ctx.currentPlayer });
      }
      if (pend && (!p.pend || p.turno !== ctx.turn)) {
        novos.unshift({ tipo: 'acao', acao: pend.acao, carta: personagemDaAcao(pend.acao) ?? undefined, t: `${n(pend.ator)}: ${tema.acoes[pend.acao]}${pend.alvo ? ` em ${n(pend.alvo)}` : ''}` });
        cb.current?.({ t: 'acao', ator: pend.ator, acao: pend.acao, alvo: pend.alvo });
      }
      if (pend && p.pend && p.turno === ctx.turn) {
        if (pend.bloqueador && pend.bloqueador !== p.pend.bloqueador) {
          novos.unshift({ tipo: 'bloqueio', carta: pend.cartaBloqueio!, t: `${n(pend.bloqueador)} bloqueia (${tema.cartas[pend.cartaBloqueio!].nome})` });
          cb.current?.({ t: 'bloqueio', quem: pend.bloqueador, ator: pend.ator, carta: pend.cartaBloqueio! });
        }
        if (pend.contestada && !p.pend.contestada) {
          novos.unshift({ tipo: 'verdade', t: 'Contestação falhou: a carta era verdadeira' });
        }
      }
    }
    prev.current = { pend, turno: ctx.turn, reveladas, contestacao: cont?.n ?? 0, examinou: exa?.n ?? 0, moedas };
    if (novos.length) setItens((l) => [...l, ...novos.map((i) => ({ ...i, k: seq.current++ }))].slice(-6));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig]);

  return itens;
}
