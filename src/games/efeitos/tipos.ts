/** Contrato da camada de efeitos: cada jogo traduz seu estado em lances; a camada anima. Nunca muda regra. */
export interface LanceVisual {
  /** Crescente; a camada toca cada `n` uma vez e não repete o histórico ao entrar na sala. */
  n: number;
  /** carta: destaque no centro. tiro: disparo de `de` até `alvo`. desvio: o alvo escapa. dano: impacto no alvo. */
  t: 'carta' | 'tiro' | 'desvio' | 'dano';
  /** Ids de jogador: o assento é achado por [data-assento="id"]. */
  de?: string;
  alvo?: string;
  /** De 'carta': nome, linha curta ("Ana → Beto"), efeito e arte. Em 'dano' e 'desvio', `texto` é o rótulo ("-2", "Errou!"). */
  titulo?: string;
  legenda?: string;
  texto?: string;
  img?: string;
}
