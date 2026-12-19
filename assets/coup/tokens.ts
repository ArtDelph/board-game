import type { CartaId } from '../../games/coup/content/cartas';

// Tokens de cor/tipografia do conjunto de arte "classico" (corte renascentista).
// Skins novos: crie outro objeto com o mesmo formato e registre em index.ts.
export interface PaletaCarta {
  base: string; // fundo principal
  escuro: string; // fundo nas bordas / gradiente
  acento: string; // emblema e detalhes
  tinta: string; // texto sobre o fundo
  roupa: string; // veste principal da figura
  realce: string; // detalhe secundario (arminho, ouro, galao)
  pele: string; // tom de pele
  sombra: string; // sombras / contornos escuros
  botao: string; // cor vibrante p/ botoes da UI (contraste sobre fundo escuro)
  cenaA: string; // fundo de cena: cor dominante (ceu/parede)
  cenaB: string; // fundo de cena: cor secundaria (cortina/horizonte)
  cenaC: string; // fundo de cena: luz/brilho
  faixa: string; // faixa do nome (cor chapada saturada)
}

export interface TokensArte {
  id: string;
  cartas: Record<CartaId, PaletaCarta>;
  neutros: { contorno: string; moldura: string; molduraClara: string; pergaminho: string; ouro: string; ouroEscuro: string; ouroClaro: string; tinta: string; verso: string; versoEscuro: string };
  fontes: { titulo: string; texto: string };
  /** Proporcao da carta: altura = largura * razao. */
  razao: number;
}

export const tokensClassico: TokensArte = {
  id: 'classico',
  cartas: {
    duque: { base: '#5a2a8a', escuro: '#2e1248', acento: '#f2c94c', tinta: '#fbf3dc', roupa: '#7b3fb8', realce: '#f4efe6', pele: '#efc7a0', sombra: '#1b0a2c', botao: '#b57be8', cenaA: '#6a2fb0', cenaB: '#a3202f', cenaC: '#ffd54a', faixa: '#c58cff' },
    assassino: { base: '#2c2c34', escuro: '#0d0d10', acento: '#d62839', tinta: '#f1ebe0', roupa: '#17171c', realce: '#4a4a55', pele: '#d9ad86', sombra: '#050507', botao: '#ef4d5e', cenaA: '#2b2f5c', cenaB: '#14142a', cenaC: '#ff4a5c', faixa: '#ff6b78' },
    capitao: { base: '#1f5aa6', escuro: '#0d2c58', acento: '#e8eef7', tinta: '#f4f7fb', roupa: '#2a6fc4', realce: '#d9a82f', pele: '#e6b88e', sombra: '#0a1f40', botao: '#5da2f0', cenaA: '#18a0d8', cenaB: '#1b4fa8', cenaC: '#ffe07a', faixa: '#5fc2ff' },
    embaixador: { base: '#1f7a55', escuro: '#0b3b28', acento: '#e9d8a6', tinta: '#f3f7ee', roupa: '#2f9a6c', realce: '#c8a24a', pele: '#c99468', sombra: '#06251a', botao: '#4fc796', cenaA: '#14a06a', cenaB: '#0b6b4a', cenaC: '#ffd36a', faixa: '#5fe0a8' },
    inquisidor: { base: '#7a1f2b', escuro: '#3a0b12', acento: '#f2d9a0', tinta: '#fbeee6', roupa: '#9b2f3d', realce: '#c8a24a', pele: '#e0b08a', sombra: '#240509', botao: '#e0687a', cenaA: '#3b1a2c', cenaB: '#22101c', cenaC: '#ffb347', faixa: '#ff8a98' },
    bufao: { base: '#2f8a3f', escuro: '#12401c', acento: '#fff2a8', tinta: '#f3fbee', roupa: '#3aa04e', realce: '#e8523a', pele: '#f2d2b6', sombra: '#0a2410', botao: '#6fd183', cenaA: '#3aa04e', cenaB: '#1b5f2a', cenaC: '#ffe36a', faixa: '#8fe6a0' },
    burocrata: { base: '#1f7f93', escuro: '#0a3944', acento: '#d8f3f8', tinta: '#effafc', roupa: '#2a9db5', realce: '#c8a24a', pele: '#d9ad86', sombra: '#052029', botao: '#5fd0e4', cenaA: '#2a9db5', cenaB: '#145565', cenaC: '#a8ecf7', faixa: '#7fe0f0' },
    burgues: { base: '#b9531f', escuro: '#5a2308', acento: '#ffe2a8', tinta: '#fff3e2', roupa: '#d9692a', realce: '#f2c24c', pele: '#e6b48c', sombra: '#2e1204', botao: '#f09a5a', cenaA: '#d9692a', cenaB: '#7a3315', cenaC: '#ffd27a', faixa: '#ffb27a' },
    benfeitor: { base: '#1f3f8f', escuro: '#0b1c47', acento: '#dfe8ff', tinta: '#f2f5ff', roupa: '#2f55b8', realce: '#d9a82f', pele: '#e0b08a', sombra: '#060f2a', botao: '#6f93f0', cenaA: '#2f55b8', cenaB: '#17306e', cenaC: '#b3c8ff', faixa: '#8fb0ff' },
    condessa: { base: '#a8325e', escuro: '#561530', acento: '#ffd6dd', tinta: '#fff1ec', roupa: '#c9467a', realce: '#f3d27a', pele: '#f6d3b8', sombra: '#3a0c1f', botao: '#f07aa6', cenaA: '#e0457f', cenaB: '#8d2250', cenaC: '#ffb3c8', faixa: '#ff8fb8' },
  },
  neutros: {
    contorno: '#140a12',
    moldura: '#2a1840',
    molduraClara: '#4a2f6e',
    pergaminho: '#f3e6c4',
    ouro: '#d4a73a',
    ouroEscuro: '#8a6416',
    ouroClaro: '#f6dc84',
    tinta: '#2b1d10',
    verso: '#2a1a3d',
    versoEscuro: '#120a1c',
  },
  fontes: {
    titulo: "'Cinzel', 'Trajan Pro', 'Palatino Linotype', Georgia, serif",
    texto: "'EB Garamond', 'Palatino Linotype', Georgia, serif",
  },
  razao: 1.5,
};
