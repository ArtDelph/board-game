// Cartas de evento (High Noon e A Fistful of Cards): nomes e textos proprios, efeitos das faces oficiais.
export interface Evento { nome: string; de: 'hn' | 'fof' | 'wws' | 'promo'; texto: string; final?: boolean }

export const EVENTOS: Record<string, Evento> = {
  bencao: { de: 'hn', nome: 'Bênção', texto: 'Todas as cartas são de copas.' }, // Blessing
  praga: { de: 'hn', nome: 'Praga', texto: 'Todas as cartas são de espadas.' }, // Curse
  fantasma: { de: 'hn', nome: 'Cidade Fantasma', texto: 'Eliminados voltam no seu turno como fantasmas: compram 3, não morrem e saem ao fim do turno.' }, // Ghost Town
  garimpo: { de: 'hn', nome: 'Febre do Garimpo', texto: 'Uma volta no sentido anti-horário, a partir do Xerife. Os efeitos das cartas seguem horários.' }, // Gold Rush
  ressaca: { de: 'hn', nome: 'Ressaca', texto: 'Os personagens perdem os poderes.' }, // Hangover
  solpino: { de: 'hn', nome: 'Sol a Pino', texto: 'Cada um perde 1 vida no começo do seu turno.', final: true }, // High Noon
  tiroteio: { de: 'hn', nome: 'Tiroteio', texto: 'Pode jogar um segundo Tiro no turno.' }, // Shootout
  ferraz: { de: 'hn', nome: 'Os Irmãos Ferraz', texto: 'Ao entrar: quem tem carta azul na mesa escolhe uma e descarta.' }, // The Daltons
  medico: { de: 'hn', nome: 'O Médico', texto: 'Ao entrar: quem tem menos vida recupera 1.' }, // The Doctor
  pastor: { de: 'hn', nome: 'O Pregador', texto: 'Ninguém pode jogar Cerveja.' }, // The Reverend
  sermao: { de: 'hn', nome: 'Sermão', texto: 'No seu turno, ninguém pode usar cartas Tiro.' }, // The Sermon
  sede: { de: 'hn', nome: 'Sede', texto: 'Na compra, só a primeira carta (uma a menos).' }, // Thirst
  estacao: { de: 'hn', nome: 'Chegou o Trem', texto: 'Na compra, uma carta a mais.' }, // Train Arrival

  // promos para o Meio-Dia
  identidade: { de: 'promo', nome: 'Nova Cara', texto: 'No começo do turno, pode trocar de vez pelo seu personagem reserva, com 2 vidas.' }, // New Identity
  algemas: { de: 'promo', nome: 'Algemas', texto: 'Depois da compra, diga um naipe: neste turno você só usa cartas dele.' }, // Handcuffs

  mina: { de: 'fof', nome: 'Mina Abandonada', texto: 'Compre do descarte (acabando, do monte). Descarte o excesso virado sobre o monte.' }, // Abandoned Mine
  tocaia: { de: 'fof', nome: 'Tocaia', texto: 'A distância entre quaisquer dois é 1; só cartas na mesa mudam.' }, // Ambush
  pacto: { de: 'fof', nome: 'Pacto de Sangue', texto: 'No começo do turno, pode perder 1 vida (nunca a última) para dar 1 a alguém.' }, // Blood Brothers
  morto: { de: 'fof', nome: 'Volta do Finado', texto: 'O primeiro eliminado volta no turno dele com 2 vidas e 2 cartas.' }, // Dead Man
  aguardente: { de: 'fof', nome: 'Aguardente', texto: 'Pode pular a compra para recuperar 1 vida.' }, // Hard Liquor
  laco: { de: 'fof', nome: 'Laço', texto: 'As cartas na mesa não têm efeito.' }, // Lasso
  leioeste: { de: 'fof', nome: 'Lei do Oeste', texto: 'Mostre a 2ª carta comprada: se puder, é obrigado a jogá-la.' }, // Law of the West
  cacto: { de: 'fof', nome: 'Cacto Alucinante', texto: 'Em vez de comprar, adivinhe a cor: acertou, fica e tenta de novo; errou, vai jogar.' }, // Peyote
  rancho: { de: 'fof', nome: 'Rancho', texto: 'Depois da compra, uma vez, troque quantas cartas quiser.' }, // Ranch
  ricochete: { de: 'fof', nome: 'Ricochete', texto: 'Descarte Tiro contra carta na mesa de outro: sai, a menos que o dono use um Errou!.' }, // Ricochet
  roleta: { de: 'fof', nome: 'Roleta', texto: 'Ao entrar: do Xerife em diante, cada um descarta um Errou!. O primeiro que não descartar perde 2 vidas.' }, // Russian Roulette
  franco: { de: 'fof', nome: 'Franco-Atirador', texto: 'Descarte 2 Tiros juntos: um Tiro que exige 2 Errou!.' }, // Sniper
  juiz: { de: 'fof', nome: 'O Juiz', texto: 'Ninguém pode baixar cartas na mesa de ninguém.' }, // The Judge
  vinganca: { de: 'fof', nome: 'Vingança', texto: 'Ao fim do turno, sorte: copas dá outro turno (sem repetir).' }, // Vendetta
  chumbo: { de: 'fof', nome: 'Chuva de Chumbo', texto: 'No começo do turno, leva um tiro para cada carta na mão.', final: true }, // A Fistful of Cards

  // Wild West Show: pilha propria, virada por Diligencia e Carro-forte.
  gag: { de: 'wws', nome: 'Mordaça', texto: 'Ninguém pode falar (gestos e gemidos valem). Cada mensagem com texto no chat custa 1 vida; só emojis é livre. A voz fica travada.' }, // Gag
  camposanto: { de: 'wws', nome: 'Campo-Santo', texto: 'Cada eliminado volta no seu turno com 1 vida e um papel sorteado entre os eliminados.' }, // Bone Orchard
  valentim: { de: 'wws', nome: 'Seu Valentim', texto: 'No começo do turno, descarte a mão e compre o mesmo número.' }, // Darling Valentine
  furia: { de: 'wws', nome: 'Dona Fúria', texto: 'No seu turno, obrigue outro a jogar uma carta que você nomear.' }, // Dorothy Rage
  helena: { de: 'wws', nome: 'Helena Trapaceira', texto: 'Ao entrar, sorte: copas ou ouros embaralha e redistribui os papéis dos vivos (menos o do Xerife).' }, // Helena Zontero
  damarosa: { de: 'wws', nome: 'Dama da Rosa', texto: 'No seu turno, troque de lugar com quem está à sua direita; essa pessoa perde o próximo turno.' }, // Lady Rose of Texas
  exigente: { de: 'wws', nome: 'Dona Exigente', texto: 'No seu turno, jogue pelo menos 3 cartas ou perca 1 vida.' }, // Miss Susanna
  cartasabertas: { de: 'wws', nome: 'Cartas na Mesa', texto: 'Todos jogam com a mão aberta (os papéis não).' }, // Sacagaway
  acerto: { de: 'wws', nome: 'Acerto de Contas', texto: 'Qualquer carta pode ser Tiro, e todo Tiro pode ser Errou!.' }, // Showdown
  espetaculo: { de: 'wws', nome: 'O Grande Espetáculo', texto: 'Agora é cada um por si: vence o último de pé.', final: true }, // Wild West Show
};

/** Pilha: o proximo evento e o ULTIMO da lista; a carta final fica no fundo. */
export function pilhaDeEventos(exp: string[], mistura: <T>(a: T[]) => T[]): string[] {
  const usados = Object.keys(EVENTOS).filter((id) => EVENTOS[id].de !== 'wws' && exp.includes(EVENTOS[id].de) && (EVENTOS[id].de !== 'promo' || exp.includes('hn')));
  if (!exp.includes('hn') && !exp.includes('fof')) return [];
  if (!usados.length) return [];
  let resto = mistura(usados.filter((id) => !EVENTOS[id].final));
  // as duas juntas: 12 das duas, mais uma carta final sorteada
  if (exp.includes('hn') && exp.includes('fof')) resto = resto.slice(0, 12);
  const final = mistura(usados.filter((id) => EVENTOS[id].final))[0];
  return [final, ...resto];
}

/** Pilha do espetaculo: a carta final por baixo de todas. */
export function pilhaDoEspetaculo(exp: string[], mistura: <T>(a: T[]) => T[]): string[] {
  if (!exp.includes('wws')) return [];
  const ids = Object.keys(EVENTOS).filter((id) => EVENTOS[id].de === 'wws');
  return [...ids.filter((id) => EVENTOS[id].final), ...mistura(ids.filter((id) => !EVENTOS[id].final))];
}
