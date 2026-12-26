// Cores e tipografia das capas, por jogo. Os SVGs são autocontidos: ao mudar um valor aqui, troque-o também no SVG.
export const CONTORNO = '#1b2250';
export const FONTE_INDICE = "'Times New Roman', Times, serif";

export const TOKENS_CAPAS: Record<string, { fundo: string; apoio: string[] }> = {
  truco: { fundo: '#d8432a', apoio: ['#f2b632', '#fffaf0', '#f4b8a8', '#bfd6f2'] },
  trucomineiro: { fundo: '#1b2250', apoio: ['#f2b632', '#b9d6bd', '#4f8f72', '#fffaf0'] },
  buraco: { fundo: '#b9d6bd', apoio: ['#f2b632', '#fffaf0', '#d8432a'] },
  sueca: { fundo: '#bfd6f2', apoio: ['#f7f0df', '#d8432a', '#4a74b4', '#f2b632'] },
  cacheta: { fundo: '#4a74b4', apoio: ['#fffaf0', '#f7dc7a', '#f4b8a8'] },
  poquer: { fundo: '#2f7a5f', apoio: ['#d8432a', '#f2b632', '#f7f0df'] },
  copas: { fundo: '#f4b8a8', apoio: ['#d8432a', '#1b2250', '#f2b632'] },
  maumau: { fundo: '#f7dc7a', apoio: ['#d8432a', '#fffaf0', '#f4b8a8'] },
  blackjack: { fundo: '#f2b632', apoio: ['#1b2250', '#fffaf0', '#d8432a'] },
  escopa: { fundo: '#3b8f94', apoio: ['#f2b632', '#d8432a', '#fffaf0'] },
  fodinha: { fundo: '#7a3154', apoio: ['#f4b8a8', '#fffaf0', '#d8432a'] },
  pife: { fundo: '#c9b8e0', apoio: ['#d8432a', '#f2b632', '#b9d6bd'] },
  xadrez: { fundo: '#f7f0df', apoio: ['#1b2250', '#d8432a', '#bfd6f2'] },
  dama: { fundo: '#b8613f', apoio: ['#f3d3a2', '#fffaf0', '#1b2250', '#f2b632'] },
  livre: { fundo: '#f7dc7a', apoio: ['#d8432a', '#bfd6f2', '#b9d6bd', '#f4b8a8'] },
  monumentos: { fundo: '#f4b8a8', apoio: ['#fffaf0', '#4f8f72', '#d8432a', '#f2b632', '#bfd6f2'] },
  imobiliaria: { fundo: '#bfd6f2', apoio: ['#4f8f72', '#fffaf0', '#d8432a', '#f2b632'] },
};
