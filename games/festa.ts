// Apoio dos jogos de festa (Impostor, Stop, Elo e Rabisco): texto, relógio e pontuação.

/** Sem acento, maiúscula nem pontuação. */
export const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
/** Igual a `norm`, sem espaços: "guarda-chuva" = "Guarda chuva". */
export const chave = (s: string) => norm(s).replace(/ /g, '');
/** Texto vindo do navegador: só string, sem espaço sobrando e com tamanho máximo. */
export const limpo = (t: unknown, max: number) => (typeof t === 'string' ? t.slice(0, max * 4).replace(/\s+/g, ' ').trim().slice(0, max) : '');

/** Uma letra a mais, a menos ou trocada (só em palavras de 4 letras ou mais). */
export function quase(a: string, b: string): boolean {
  const x = chave(a), y = chave(b);
  if (x === y || Math.min(x.length, y.length) < 4 || Math.abs(x.length - y.length) > 1) return false;
  let i = 0;
  while (i < x.length && x[i] === y[i]) i++;
  const [p, q] = x.length >= y.length ? [x, y] : [y, x];
  return p.slice(i + 1) === (p.length === q.length ? q.slice(i + 1) : q.slice(i));
}

/** Número de uma opção da sala (vem do cliente): dentro do limite ou o padrão. */
export const opcao = (d: unknown, k: string, padrao: number, min: number, max: number) => {
  const v = Number((d as Record<string, unknown> | null | undefined)?.[k] ?? NaN);
  return Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : padrao;
};

export interface ComRelogio {
  /** Hora do servidor (ms) em que a etapa atual acaba; null = sem limite. */
  fim: number | null;
  /** Hora do servidor quando este estado foi enviado (só na visão do jogador). */
  agora?: number;
}
export const em = (segundos: number) => Date.now() + segundos * 1000;
/** Hora do servidor na visão. No navegador a visão roda de novo sobre o estado já filtrado e a hora recebida é mantida. */
export const hora = (G: ComRelogio) => G.agora ?? Date.now();
export const acabou = (G: ComRelogio) => G.fim !== null && Date.now() >= G.fim;

/** Todos agem ao mesmo tempo: roda só no servidor e não descarta jogada que chegou junto com outra. `redact`: não vai no histórico dos outros. */
export const livre = (move: unknown, redact = false) => ({ move: move as any, client: false as const, ignoreStaleStateID: true, redact });

/** Tier Up: a resposta que cabe a `eu` (a do próximo que respondeu) ainda está sem lugar. */
function semColocar(G: any, eu: string) {
  const ids = Object.keys(G.respostas);
  const n = Number(eu);
  const alvo = ids.filter((p) => p !== eu).sort((a, b) => ((Number(a) - n + 12) % 12) - ((Number(b) - n + 12) % 12))[0];
  return alvo !== undefined && G.posicoes[alvo] === undefined;
}

/** Todos ficam ativos o tempo todo nos jogos de festa; aqui, se a mesa espera por `eu` (som e título "Sua vez"). null = não é jogo de festa. */
export function vezNaFesta(jogo: string, G: any, eu: string, atual?: string): boolean | null {
  // Catan e Sky Team: todos ativos no motor; decisões fora do turno também avisam.
  if (jogo === 'catan') return G.fase === 'voto' ? G.voto.ordem[G.voto.i] === eu : Object.keys(G.descartar).length ? eu in G.descartar : G.fase === 'ouro' ? !!G.ouro[eu] : G.pend.length ? G.pend.some((x: { p: string }) => x.p === eu) : atual === eu || (!!G.oferta && !G.oferta.resp[eu]) || (!!G.ex?.oferta && !G.ex.oferta.aceitos.includes(eu));
  if (jogo === 'skyteam') return G.fase === 'conversa' ? !G.prontos.includes(eu) : G.rolando.length ? G.rolando.includes(eu) : G.extra !== null ? eu === '1' : G.troca ? G.troca.p !== eu : (G.ficha ?? G.vez) === eu;
  if (jogo === 'exploding-kittens') return G.janela ? G.janela.aguardando.includes(eu) : G.fila.length ? G.fila[0].jogador === eu : G.vez === eu;
  if (jogo === 'unstable' || jogo === 'unstable-oficial') return G.pendente ? G.pendente.jogador === eu : G.resposta ? G.resposta.aguardando.includes(eu) : G.fase === 'preparo' ? !G.estabulos[eu].length : atual === eu;
  if (jogo === 'wingspan') return G.montando ? !G.jogadores[eu].pronto : G.pergunta ? G.pergunta.p === eu : atual === eu;
  if (jogo === 'blackjack') return G.fase === 'apostas' ? G.ativos.includes(eu) && !(G.aposta[eu] > 0) : G.fase === 'jogando' && G.vez === eu;
  if (jogo === 'bombbusters' && G.of) return G.of.pend.length ? G.of.pend[0].quem === eu : G.of.vez === eu;
  if (jogo === 'ito') return G.fase === 'tema' || (G.fase === 'ordem' && G.cartas.some((c: { dono: string; id: unknown }) => c.dono === eu && !G.linha.includes(c.id)));
  if (jogo === 'livre') return false;
  if (jogo === 'dixit') return G.etapa === 'escolher' ? eu !== G.narrador && G.jogadas[eu] == null : G.etapa === 'votar' ? eu !== G.narrador && G.votos[eu] == null : G.narrador === eu;
  if (jogo === 'vitrine') return G.etapa === 'virar' ? !G.pronto[eu] : G.vez === eu;
  if (jogo === 'mochilao') return G.oferta ? G.oferta.para === eu : atual === eu;
  if (jogo === 'bang') return G.pilha[G.pilha.length - 1]?.espera === eu;
  if (jogo === 'monumentos') return !G.vencedores && !!G.jog[eu] && !G.escolhas[eu];
  if (jogo === 'nimmt') return !G.acabou && (G.escolhendo !== null ? G.escolhendo === eu : G.escolhidas[eu] === null);
  if (jogo === 'olimpiada') return G.fase === 'draft' ? G.fila[0] === eu : G.fase === 'escolha' ? !G.escolhas[eu] : G.fase === 'corrida' && !!G.R && (G.pergunta ? G.pergunta.de : G.R.vagas[G.R.vez].dono) === eu;
  if (jogo === 'novecaudas') return G.fase === 'troca' ? !G.troca[eu] : G.fase === 'ficha' ? Number(eu) % 2 === G.pendente : G.vez === eu;
  if (jogo === 'bangduel') {
    const t = G.pilha[G.pilha.length - 1];
    if (!t) return G.escolha[eu] === undefined;
    return (t.alvo?.p ?? t.quem?.p ?? (t.k === 'jogar' || t.k === 'descartar' ? G.vez : t.p)) === eu;
  }
  if (jogo === 'lobisomem') return !!G.mim?.vez;
  if (jogo === 'quitutes') return !G.fim && G.escolhas[eu] === undefined;
  if (jogo === 'arraial') return G.vez === eu || (!!G.oferta && !(eu in G.oferta.resp));
  if (jogo === 'igarape') return G.etapa === 'jogo' && G.vez === eu;
  if (jogo === 'impostor') return (G.fase === 'desenho' && !G.prontos.includes(eu)) || (G.fase === 'traco' && G.ordem[G.pos % G.ordem.length] === eu) || (G.fase === 'respostas' && !G.dicas.some((d: { p: string }) => d.p === eu)) || (G.fase === 'dicas' && G.ordem[G.pos % G.ordem.length] === eu) || (G.fase === 'voto' && !(eu in G.votos)) || (G.fase === 'chute' && G.acusado === eu);
  if (jogo === 'masmorra') return false; // tempo real: não há vez
  if (jogo === 'resistance') return G.falta.includes(eu) || G.pendente?.quem === eu || (G.fase === 'trama' && G.lider === eu && !G.pendente && !G.falta.length) || (G.fase === 'time' && G.lider === eu && !G.falta.length) || (G.fase === 'voto' && !(eu in G.votos) && (G.formadores.includes(eu) || G.formadores.every((p: string) => p in G.votos))) || (G.fase === 'missao' && G.time.includes(eu) && !(eu in G.cartas)) || (G.fase === 'assassino' && G.papeis[eu] === 'assassino');
  if (jogo === 'stop') return G.fase === 'escrever' || (G.fase === 'votar' && !G.pronto.includes(eu));
  if (jogo === 'elo') return G.times[eu] === G.vez && (G.fase === 'dica' ? G.guias[G.vez] === eu : G.fase === 'palpite' && G.guias[G.vez] !== eu);
  if (jogo === 'dizai') return G.fase === 'vez' && G.vez === eu;
  if (jogo === 'termometro') {
    if (G.fase === 'dica') return G.guia === eu;
    const daVez = !G.times || G.times[eu] === (G.rodada % 2 ? 'vermelha' : 'azul');
    return (G.fase === 'palpite' && daVez && G.guia !== eu) || (G.fase === 'lado' && !daVez);
  }
  if (jogo === 'pistaunica') return (G.fase === 'palpite' && G.adivinhador === eu) || (G.adivinhador !== eu && (G.fase === 'conferir' || G.fase === 'julgar' || (G.fase === 'dica' && !G.prontos.includes(eu))));
  if (jogo === 'duvido') return G.fase === 'palpite' && G.vez === eu;
  if (jogo === 'ultima') return G.vez === eu;
  if (jogo === 'fileira' && G.fase === 'times') return false;
  if (jogo === 'grampo') {
    const t = G.times[eu] as 'vermelha' | 'azul';
    if (G.fase === 'dicas') return G.codificador[t] === eu && !G.dicas[t];
    return G.fase === 'palpite' && ((!G.proprio[t] && G.codificador[t] !== eu) || (G.rodada > 1 && !G.intercepta[t]));
  }
  if (jogo === 'pavio') return G.fase === 'jogo' && G.vez === eu;
  if (jogo === 'cruzamento') return G.fase === 'jogo' && (G.dica ? G.vez !== eu : G.vez === eu);
  if (jogo === 'tierup') return (G.fase === 'escrever' && G.respostas[eu] === undefined) || (G.fase === 'ajustar' && !G.pronto[eu]) || (G.fase === 'montar' && semColocar(G, eu));
  if (jogo === 'namedida') return G.fase === 'palpite' && !G.prontos.includes(eu);
  if (jogo === 'meio') return !G.resultado && !G.escolhas[eu];
  if (jogo === 'rabisco') return G.fase === 'escolher' && G.artista === eu;
  return null;
}

export const lideres = (pontos: Record<string, number>) => {
  const max = Math.max(...Object.values(pontos));
  return Object.keys(pontos).filter((p) => pontos[p] === max);
};
