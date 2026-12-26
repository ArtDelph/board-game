// Frases do narrador (a partir do estado público) e a voz opcional.
import { useEffect, useRef, useState } from 'react';
import { EVENTOS, PAPEL } from '../../../games/lobisomem/papeis';
import type { Ev, LobisomemState, Vencedor } from '../../../games/lobisomem/game';

export const VENCEU: Record<Vencedor, string> = {
  vila: 'A vila venceu', lobos: 'Os lobos venceram', apaixonados: 'Os apaixonados venceram', loboBranco: 'O Lobo Branco venceu',
  flautista: 'O Flautista venceu', anjo: 'O Anjo venceu', sectario: 'O Sectário venceu', ninguem: 'Ninguém sobreviveu', empate: 'Empate',
};
const ETAPAS = {
  escolha: 'Algumas cartas fazem sua escolha.', preparo: 'Laços se formam na escuridão.', poderes: 'Os poderes da noite despertam.',
  lobos: 'Os lobos saem para caçar.', feroz: 'A alcateia ainda tem fome.', bruxa: 'Um caldeirão borbulha.',
};

export function cena(G: LobisomemState, nome: (p: string) => string): string {
  switch (G.fase) {
    case 'espera': return 'A vila está se reunindo…';
    case 'noite': return `Noite ${G.noite}. Todos fecham os olhos. ${ETAPAS[G.etapa!]}`;
    case 'eleicao': return 'Amanheceu. A vila escolhe o seu Xerife.';
    case 'debate': return `Dia ${G.dia}. Conversem: quem é o lobo?`;
    case 'voto': return 'Hora do voto. Quem a vila vai condenar?';
    case 'serva': return 'Antes da sentença, alguém pode dar um passo à frente.';
    case 'pendente': return G.pendente!.tipo === 'cacador' ? `${nome(G.pendente!.p)} é o Caçador e tem um último tiro.`
      : G.pendente!.tipo === 'sucessor' ? `${nome(G.pendente!.p)} escolhe o próximo Xerife.`
      : `${nome(G.pendente!.p)}, o Bode, escolhe quem vota amanhã.`;
    case 'fim': return `Fim de jogo. ${VENCEU[G.vencedor!]}!`;
  }
}

export function frase(e: Ev, nome: (p: string) => string): string {
  const q = e.p === undefined ? '' : nome(e.p);
  const carta = e.papel ? ` Era ${PAPEL[e.papel].nome}.` : '';
  switch (e.k) {
    case 'noite': return `Cai a noite ${e.n}.`;
    case 'amanhecer': return 'O galo canta: amanheceu.';
    case 'evento': return `${EVENTOS[e.t!].nome}: ${EVENTOS[e.t!].texto}`;
    case 'sonambulo': return `Alguém falou dormindo: viu a carta ${PAPEL[e.papel!].nome}.`;
    case 'incendio': return `A casa de ${q} pegou fogo.`;
    case 'morte': return `${q} morreu.${carta}`;
    case 'doenca': return `${q} morreu de infecção.${carta}`;
    case 'semPoder': return 'A vila matou o Ancião e perdeu os seus poderes.';
    case 'ninguemMorreu': return 'Ninguém morreu nesta noite.';
    case 'urso': return 'O urso rosnou: há um lobo ao lado do domador.';
    case 'corvo': return `${q} foi acusado em segredo: começa com 2 votos.`;
    case 'pergunta': return `${q} pergunta aos mortos: ${e.t}`;
    case 'resposta': return `O além responde: ${e.v ? 'sim' : 'não'}.`;
    case 'xerife': return `${q} é o Xerife.`;
    case 'votos': return `Votos: ${Object.entries(e.votos!).map(([p, a]) => `${nome(p)} em ${nome(a)}`).join('; ') || 'ninguém votou'}.`;
    case 'bode': return `Empate! O Bode Expiatório, ${q}, paga o pato.`;
    case 'empate': return 'Empate: ninguém é condenado.';
    case 'moeda': return `A moeda salvou ${q}.`;
    case 'condenado': return `A vila condenou ${q}.`;
    case 'serva': return `${q}, a Serva, assume a carta de ${nome(e.ps![0])}.`;
    case 'bobo': return `${q} é o Bobo da Vila: está perdoado, mas não vota mais.`;
    case 'segundoVoto': return 'Haverá uma segunda votação!';
    case 'eleitores': return `Amanhã só votam: ${e.ps!.map(nome).join(', ')}.`;
    case 'tiro': return `${q} atirou em ${nome(e.ps![0])}.`;
    default: return '';
  }
}

const CHAVE = 'bg:lob-voz';
const fala = () => (typeof window === 'undefined' ? undefined : window.speechSynthesis);

/** Voz do narrador, desligada por padrão. Lê a cena e o que entrar no histórico depois de ligada. */
export function useVoz(texto: string, log: string[]) {
  const [ligada, setLigada] = useState(() => { try { return localStorage.getItem(CHAVE) === '1'; } catch { return false; } });
  const lidos = useRef(log.length);
  useEffect(() => {
    const novos = log.slice(lidos.current);
    lidos.current = log.length;
    const s = fala();
    if (!ligada || !s) return;
    s.cancel();
    for (const t of [...novos, texto]) {
      const u = new SpeechSynthesisUtterance(t);
      u.lang = 'pt-BR';
      s.speak(u);
    }
  }, [texto, ligada]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => fala()?.cancel(), []);
  const alternar = () => setLigada((v) => {
    try { localStorage.setItem(CHAVE, v ? '0' : '1'); } catch { /* sem armazenamento */ }
    if (v) fala()?.cancel();
    return !v;
  });
  return { ligada, alternar };
}
