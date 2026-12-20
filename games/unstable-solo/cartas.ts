// Caça ao Unicórnio (Unicorn Hunt). Fonte: docs/manuais/unstable-solo.md, seção "Efeito-Chave" (30 cartas).
// Nomes PT: glossário de docs/manuais/unstable-solo-cartas.md e games/unstable/cartas.ts (mesmos nomes da versão multi).

export type TipoCampo = 'basico' | 'nitrido';

/** Passo pendente de resolução. Os interativos esperam um move; os automáticos rodam sozinhos. */
export type Passo =
  | { t: 'revelar'; n: number; opcional?: boolean; depois?: 'destruir1' | 'motosserra'; sel?: number[] }
  | { t: 'destruir'; n: number; adj?: boolean; entre?: number[]; sel?: number[] }
  | { t: 'devolver'; alvo: TipoCampo; n: number; cartaId?: string }
  | { t: 'descarteFundo' }
  | { t: 'ordenarTopo'; n: number }
  | { t: 'cavaleiro' }
  | { t: 'fileira' }
  | { t: 'descartarTopo'; n: number }
  | { t: 'descartarCamara' }
  | { t: 'camaraAoBaralho' }
  | { t: 'embaralharCampo' }
  | { t: 'lhamacornio' };

export interface CartaMagica {
  id: string;
  en: string;
  nome: string;
  tipo: 'camara' | 'instantaneo';
  efeito: string;
  /** Só Instantâneas; Câmaras têm efeito contínuo tratado em game.ts. */
  passos?: Passo[];
}

const C = (id: string, en: string, nome: string, efeito: string): CartaMagica => ({ id, en, nome, tipo: 'camara', efeito });
const I = (id: string, en: string, nome: string, efeito: string, passos: Passo[]): CartaMagica => ({ id, en, nome, tipo: 'instantaneo', efeito, passos });

export const CARTAS: CartaMagica[] = [
  // Câmara (5) — §Efeito-Chave "Chamber"
  C('black-knight-unicorn', 'Black Knight Unicorn', 'Unicórnio Cavaleiro Negro', 'No início de cada turno, pode olhar a carta do topo do baralho e deixá-la no topo ou no fundo.'),
  C('extremely-fertile-unicorn', 'Extremely Fertile Unicorn', 'Unicórnio Extremamente Fértil', 'No início de cada turno, jogue a moeda; cara = DEVOLVA 1 Básico.'),
  C('the-great-narwhal', 'The Great Narwhal', 'O Grande Narval', 'REVELE uma fileira e mantenha-a virada para cima enquanto ele estiver na Câmara; ela não é embaralhada.'),
  C('greedy-flying-unicorn', 'Greedy Flying Unicorn', 'Unicórnio Voador Ganancioso', 'Ao usar a ação para REVELAR, pode REVELAR uma segunda carta.'),
  C('zombie-unicorn', 'Zombie Unicorn', 'Unicórnio Zumbi', 'Sempre que DESTRUIR um Básico, jogue a moeda; cara = DEVOLVA essa carta.'),
  // Instantâneas (25) — §Efeito-Chave "Instant"
  I('alluring-narwhal', 'Alluring Narwhal', 'Narval Sedutor', 'DEVOLVA 1 Básico.', [{ t: 'devolver', alvo: 'basico', n: 1 }]),
  I('queen-bee-unicorn', 'Queen Bee Unicorn', 'Unicórnio Abelha-Rainha', 'DEVOLVA 3 Básicos.', [{ t: 'devolver', alvo: 'basico', n: 3 }]),
  I('angel-unicorn', 'Angel Unicorn', 'Unicórnio Anjo', 'DEVOLVA 1 Nitrido.', [{ t: 'devolver', alvo: 'nitrido', n: 1 }]),
  I('rainbow-unicorn', 'Rainbow Unicorn', 'Unicórnio Arco-íris', 'DEVOLVA 1 Nitrido.', [{ t: 'devolver', alvo: 'nitrido', n: 1 }]),
  I('seductive-unicorn', 'Seductive Unicorn', 'Unicórnio Sedutor', 'DEVOLVA 2 Básicos; depois ponha uma carta da Pilha de Descarte no fundo do baralho.', [{ t: 'devolver', alvo: 'basico', n: 2 }, { t: 'descarteFundo' }]),
  I('unicorn-phoenix', 'Unicorn Phoenix', 'Unicórnio Fênix', 'Ponha uma carta da Pilha de Descarte no fundo do baralho.', [{ t: 'descarteFundo' }]),
  I('shark-with-a-horn', 'Shark with a Horn', 'Tubarão com Chifre', 'DESTRUA 1 carta.', [{ t: 'destruir', n: 1 }]),
  I('narwhal-torpedo', 'Narwhal Torpedo', 'Narval Torpedo', 'DESTRUA 2 cartas.', [{ t: 'destruir', n: 2 }]),
  I('shabby-the-narwhal', 'Shabby the Narwhal', 'Maltrapilho, o Narval', 'DESTRUA 2 cartas; depois DEVOLVA 1 Básico.', [{ t: 'destruir', n: 2 }, { t: 'devolver', alvo: 'basico', n: 1 }]),
  I('americorn', 'Americorn', 'Americórnio', 'DESTRUA 2 cartas ADJACENTES.', [{ t: 'destruir', n: 2, adj: true }]),
  I('extremely-destructive-unicorn', 'Extremely Destructive Unicorn', 'Unicórnio Extremamente Destrutivo', 'DESTRUA 3 cartas ADJACENTES.', [{ t: 'destruir', n: 3, adj: true }]),
  I('stabby-the-unicorn', 'Stabby the Unicorn', 'Facada, o Unicórnio', 'DESTRUA 1 carta; depois DESCARTE a carta do topo do baralho.', [{ t: 'destruir', n: 1 }, { t: 'descartarTopo', n: 1 }]),
  I('swift-flying-unicorn', 'Swift Flying Unicorn', 'Unicórnio Voador Veloz', 'DESCARTE as 3 cartas do topo do baralho.', [{ t: 'descartarTopo', n: 3 }]),
  I('unicorn-on-the-cob', 'Unicorn on the Cob', 'Unicórnio na Espiga', 'REVELE 2 cartas.', [{ t: 'revelar', n: 2 }]),
  I('classy-narwhal', 'Classy Narwhal', 'Narval Elegante', 'REVELE 3 cartas.', [{ t: 'revelar', n: 3 }]),
  I('ginormous-unicorn', 'Ginormous Unicorn', 'Unicórnio Enormíssimo', 'REVELE 2 cartas; depois DESTRUA 1 delas.', [{ t: 'revelar', n: 2, depois: 'destruir1' }]),
  I('chainsaw-unicorn', 'Chainsaw Unicorn', 'Unicórnio Motosserra', 'REVELE 3 cartas; DESTRUA os Nitridos entre elas.', [{ t: 'revelar', n: 3, depois: 'motosserra' }]),
  I('annoying-flying-unicorn', 'Annoying Flying Unicorn', 'Unicórnio Voador Chato', 'Embaralhe o Campo de Caça e recoloque as cartas viradas para baixo.', [{ t: 'embaralharCampo' }]),
  I('magical-kittencorn', 'Magical Kittencorn', 'Gatocórnio Mágico', 'Embaralhe o Campo de Caça e recoloque as cartas viradas para baixo.', [{ t: 'embaralharCampo' }]),
  I('puppicorn', 'Puppicorn', 'Cachorrocórnio', 'Embaralhe o Campo de Caça e recoloque as cartas viradas para baixo.', [{ t: 'embaralharCampo' }]),
  I('magical-flying-unicorn', 'Magical Flying Unicorn', 'Unicórnio Voador Mágico', 'Olhe as 3 cartas do topo do baralho e devolva-as em qualquer ordem.', [{ t: 'ordenarTopo', n: 3 }]),
  I('majestic-flying-unicorn', 'Majestic Flying Unicorn', 'Unicórnio Voador Majestoso', 'Olhe as 3 cartas do topo do baralho e devolva-as em qualquer ordem.', [{ t: 'ordenarTopo', n: 3 }]),
  I('mermaid-unicorn', 'Mermaid Unicorn', 'Unicórnio Sereia', 'Devolva a carta da Câmara ao baralho e embaralhe-o.', [{ t: 'camaraAoBaralho' }]),
  I('rhinocorn', 'Rhinocorn', 'Rinocórnio', 'DESCARTE a carta da Câmara de Efeito.', [{ t: 'descartarCamara' }]),
  I('llamacorn', 'Llamacorn', 'Lhamacórnio', 'DESCARTE a carta da Câmara; ponha na Câmara a Câmara mais próxima do topo do baralho e embaralhe-o.', [{ t: 'lhamacornio' }]),
];

export const CARTA: Record<string, CartaMagica> = Object.fromEntries(CARTAS.map((c) => [c.id, c]));
