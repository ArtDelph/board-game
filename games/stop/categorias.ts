import { chave, limpo } from '../festa';

/** Temas prontos, por grupo. Quem cria a sala marca os que quer e pode escrever outros. */
export const TEMAS_STOP: Record<string, string[]> = {
  'Clássicos': ['Nome', 'Animal', 'Cor', 'Fruta', 'Objeto', 'Cidade ou país', 'Comida', 'Profissão', 'Lugar'],
  'Cultura': ['Filme', 'Série ou novela', 'Cantor ou banda', 'Música', 'Famoso', 'Personagem', 'Desenho animado', 'Jogo', 'Livro'],
  'Dia a dia': ['Marca', 'Carro', 'Roupa', 'Bebida', 'Sobremesa', 'Esporte', 'Time', 'Parte do corpo', 'Tem na cozinha', 'Tem na escola', 'Tem no mercado'],
  'Brasil': ['Cidade do Brasil', 'Comida brasileira', 'Gíria', 'Música brasileira', 'Bicho do Brasil', 'Brincadeira de criança'],
  'Zoeira': ['Desculpa para faltar', 'Apelido', 'Mico', 'Minha sogra é', 'Presente ruim', 'Xingamento leve', 'Nome de ex', 'Motivo de briga'],
};
/** Atalhos que marcam vários de uma vez. */
export const PACOTES: Record<string, { nome: string; itens: string[] }> = {
  classico: { nome: 'Clássico', itens: TEMAS_STOP['Clássicos'].slice(0, 8) },
  rapido: { nome: 'Rápido', itens: ['Nome', 'Animal', 'Objeto', 'Comida', 'Lugar'] },
  cultura: { nome: 'Cultura', itens: ['Filme', 'Série ou novela', 'Cantor ou banda', 'Música', 'Famoso', 'Marca', 'Time', 'Personagem'] },
  zoeira: { nome: 'Zoeira', itens: ['Nome', ...TEMAS_STOP['Zoeira'].slice(0, 7)] },
};
export const MIN_TEMAS = 2, MAX_TEMAS = 12, TAM_TEMA = 30;

/** Temas da sala. Vem do cliente: nome de pacote ou lista de textos (limpa, sem repetir, no máximo 12). */
export function temasDe(d: unknown): string[] {
  const c = (d as { categorias?: unknown } | null | undefined)?.categorias;
  if (typeof c === 'string' && Object.hasOwn(PACOTES, c)) return PACOTES[c].itens;
  if (Array.isArray(c)) {
    const l = c.slice(0, 50).map((x) => limpo(x, TAM_TEMA)).filter((x) => chave(x));
    const unicos = l.filter((x, i) => l.findIndex((y) => chave(y) === chave(x)) === i).slice(0, MAX_TEMAS);
    if (unicos.length >= MIN_TEMAS) return unicos;
  }
  return PACOTES.classico.itens;
}
/** Sem as letras quase impossíveis (H, K, Q, U, W, X, Y, Z). */
export const LETRAS = [...'ABCDEFGIJLMNOPRSTV'];
