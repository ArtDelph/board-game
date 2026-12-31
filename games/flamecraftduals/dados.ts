// Tabuleiro, fichas e cartas de Vila Fornalha (regras em docs/flamecraftduals.md).

/** Na ordem da tabela de ativação: quanto antes na lista, mais alta (decide quem começa). */
export const CORES = ['pao', 'cristal', 'carne', 'ferro', 'pocao', 'planta'] as const;
export type Cor = (typeof CORES)[number];

export const DRAGOES: Record<Cor | 'chamego', { nome: string; oficio: string; tinta: string; poder: string }> = {
  pao: { nome: 'Migalha', oficio: 'Pão', tinta: '#e8ad23', poder: 'Puxe outro dragão, coloque-o e, se quiser, ative-o.' },
  cristal: { nome: 'Lasca', oficio: 'Cristal', tinta: '#4ba9d6', poder: 'Puxe 3 dragões, coloque 1 (sem ativar) e devolva os outros.' },
  carne: { nome: 'Tostado', oficio: 'Churrasco', tinta: '#d8432a', poder: 'Leve 1 dragão vizinho para qualquer casa.' },
  ferro: { nome: 'Bigorna', oficio: 'Ferro', tinta: '#4a5578', poder: 'Mova até 2 dragões vizinhos, 1 casa cada.' },
  pocao: { nome: 'Bolha', oficio: 'Poção', tinta: '#8a5bb5', poder: 'Troque 2 dragões quaisquer de lugar.' },
  planta: { nome: 'Broto', oficio: 'Planta', tinta: '#4f9a4a', poder: 'Ative o poder de 1 dragão vizinho.' },
  chamego: { nome: 'Chamego', oficio: 'Curinga', tinta: '#e579a5', poder: 'Sem poder; vale qualquer ofício ao pontuar.' },
};

/** Ficha: 'pao', dupla 'pao.cristal' ou 'chamego'. */
export type Ficha = string;
export const tiposDe = (f: Ficha): Cor[] => (f === 'chamego' ? [] : (f.split('.') as Cor[]));
export const vale = (f: Ficha, c: Cor) => f === 'chamego' || tiposDe(f).includes(c);
export const nomeFicha = (f: Ficha) => (f === 'chamego' ? DRAGOES.chamego.nome : tiposDe(f).map((c) => DRAGOES[c].nome).join(' e '));

/** As seis fichas duplas formam um anel. */
export const DUPLAS: Ficha[] = ['pao.cristal', 'cristal.ferro', 'ferro.pocao', 'pocao.planta', 'planta.carne', 'carne.pao'];

// Hexágonos de topo reto, coordenadas axiais, raio 2 (19 casas).
export const CASAS: { q: number; r: number }[] = [];
for (let q = -2; q <= 2; q++) for (let r = Math.max(-2, -q - 2); r <= Math.min(2, -q + 2); r++) CASAS.push({ q, r });
export const casaEm = (q: number, r: number) => CASAS.findIndex((c) => c.q === q && c.r === r);
const DIRECOES = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
export const VIZINHAS: number[][] = CASAS.map((c) => DIRECOES.map(([q, r]) => casaEm(c.q + q, c.r + r)).filter((i) => i >= 0));
export const CENTRO = casaEm(0, 0);
/** As 6 casas em volta do centro (começam ocupadas). */
export const ANEL = VIZINHAS[CENTRO];

export type Forma = 'reta' | 'curva' | 'triangulo' | 'fila';
export const FORMAS: Record<Forma, [number, number][]> = {
  reta: [[0, 0], [1, 0], [2, 0]],
  curva: [[0, 0], [1, 0], [2, -1]],
  triangulo: [[0, 0], [1, 0], [0, 1]],
  fila: [[0, 0], [1, 0], [2, 0], [3, 0]],
};
export const NOME_FORMA: Record<Forma, string> = { reta: 'em linha', curva: 'em curva', triangulo: 'em triângulo', fila: 'em linha' };

/** Todos os conjuntos de casas (na ordem dos ícones) em que a forma cabe, nas 6 rotações (sem espelhar). */
export const ENCAIXES: Record<Forma, number[][]> = Object.fromEntries((Object.keys(FORMAS) as Forma[]).map((f) => {
  const achados: number[][] = [];
  let pts = FORMAS[f];
  for (let giro = 0; giro < 6; giro++) {
    for (const c of CASAS) {
      const casas = pts.map(([q, r]) => casaEm(c.q + q, c.r + r));
      if (casas.every((i) => i >= 0)) achados.push(casas);
    }
    pts = pts.map(([q, r]) => [-r, q + r]);
  }
  return [f, achados];
})) as Record<Forma, number[][]>;

/** Casas que formam a carta no tabuleiro (só a ficha do topo conta), ou null. */
export function encaixe(tab: Ficha[][], carta: { forma: Forma; icones: Cor[] }): number[] | null {
  return ENCAIXES[carta.forma].find((casas) => casas.every((c, i) => tab[c].length > 0 && vale(tab[c][tab[c].length - 1], carta.icones[i]))) ?? null;
}

export interface Carta { id: string; nome: string; cor: Cor; forma: Forma; icones: Cor[]; pontos: number }

const NOMES_LOJA: Record<Cor, string[]> = {
  pao: ['Forno da Praça', 'Casca Dourada', 'Sonho de Padaria', 'Trança Quentinha', 'Cesto Cheio', 'Fermento Feliz', 'Rosca Real'],
  cristal: ['Ateliê Cintilante', 'Faceta Azul', 'Lanterna de Vidro', 'Geodo Encantado', 'Brilho da Esquina', 'Prisma e Cia.', 'Gota Lapidada'],
  carne: ['Brasa Mansa', 'Espeto de Ouro', 'Defumados do Beco', 'Torta Suculenta', 'Panela Borbulhante', 'Tempero da Vovó', 'Churrasco ao Luar'],
  ferro: ['Malho e Faísca', 'Ferradura Torta', 'Caldeirão de Ferro', 'Engrenagem Azeitada', 'Sino da Forja', 'Chaves do Vale', 'Bigorna Cantante'],
  pocao: ['Frasco Lilás', 'Botica da Lua', 'Elixir da Feira', 'Essências Curiosas', 'Gole de Coragem', 'Vapor Violeta', 'Rolha e Rótulo'],
  planta: ['Viveiro do Orvalho', 'Folha e Chá', 'Canteiro Suspenso', 'Sementes do Sol', 'Jardim de Bolso', 'Trevo da Sorte', 'Raiz e Ramo'],
};

/** 42 cartas, 7 por loja. A distribuição é nossa (o manual não a publica). */
export const CARTAS: Carta[] = CORES.flatMap((c, i) => {
  const o = (n: number) => CORES[(i + n) % 6];
  const igual = (['reta', 'curva', 'triangulo'] as Forma[])[i % 3];
  const modelos: [Forma, Cor[], number][] = [
    ['reta', [c, c, o(1)], 2], ['reta', [c, o(2), c], 2], ['curva', [c, c, o(3)], 2], ['curva', [c, o(4), o(5)], 3],
    ['triangulo', [c, c, o(5)], 2], ['triangulo', [c, o(1), o(3)], 3], [igual, [c, c, c], 3],
  ];
  return modelos.map(([forma, icones, pontos], k) => ({ id: `${c}${k}`, nome: NOMES_LOJA[c][k], cor: c, forma, icones, pontos }));
});

/** Cartas do chafariz: 4 do mesmo ofício em linha. */
export const FONTES: Carta[] = CORES.map((c) => ({ id: `fonte-${c}`, nome: `Chafariz de ${DRAGOES[c].nome}`, cor: c, forma: 'fila', icones: [c, c, c, c], pontos: 3 }));

const POR_ID = new Map([...CARTAS, ...FONTES].map((c) => [c.id, c]));
export const cartaDe = (id: string) => POR_ID.get(id)!;

export const MIMOS = {
  fagulha: { nome: 'Fagulha', ativo: true, texto: 'Gaste 1 moeda: compre 1 carta. Se já der para pontuá-la, pontue e compre outra.' },
  joia: { nome: 'Joia', ativo: true, texto: 'Gaste 1 moeda: troque o dragão que está na mão por outro do saco, à sua escolha.' },
  floreio: { nome: 'Floreio', ativo: true, texto: 'Gaste 1 moeda: na pontuação, mova 1 dragão 1 casa (entre uma carta e outra).' },
  alfaiate: { nome: 'Alfaiate', ativo: true, texto: 'Gaste 1 moeda: puxe mais 1 dragão, fique com um dos dois e devolva o outro.' },
  chamego: { nome: 'Chamego', ativo: false, texto: 'A ficha Chamego entra no saco: sem poder, vale qualquer ofício ao pontuar.' },
  prateado: { nome: 'Prateado', ativo: false, texto: 'Moeda gasta é jogada: cara, você fica com ela. No fim, moedas valem 0 e quem não tiver nenhuma ganha 3.' },
  trindade: { nome: 'Trindade', ativo: false, texto: 'A mão passa a ter 3 cartas.' },
  vidente: { nome: 'Vidente', ativo: false, texto: 'Há 2 cartas abertas: toda compra pode ser uma delas ou do monte.' },
} as const;
export type Mimo = keyof typeof MIMOS;
export const LISTA_MIMOS = Object.keys(MIMOS) as Mimo[];

/** Títulos do modo solo por pontos (do maior para o menor). */
export const TITULOS: [number, string][] = [[100, 'Lenda da Vila'], [90, 'Mestre dos Dragões'], [80, 'Filho da Chama'], [70, 'Craque da Feira'], [60, 'Domador de Duplas'], [50, 'Artesão Esperto'], [40, 'Recém-chocado'], [0, 'Aprendiz']];
