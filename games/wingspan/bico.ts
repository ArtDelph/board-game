// Para onde a ave olha na ilustração do Revoada (atributo próprio, usado no mapa da dupla).
// e = esquerda, d = direita, '' = de frente (não serve em nenhuma casa de bico).
const DE_FRENTE = new Set(['b49', 'b50', 'b51', 'b52', 'e26', 'e27', 'o4', 'o25']);
/** Desenhadas olhando para a esquerda. */
const DESENHADA_E = new Set(['e11', 'e29', 'a16']);
/** Para equilibrar os dois lados, a tela espelha as ilustrações de número par. */
export const espelhada = (id: string) => !DE_FRENTE.has(id) && !DESENHADA_E.has(id) && Number(id.replace(/\D/g, '')) % 2 === 0;
export const bicoDe = (id: string): 'e' | 'd' | '' => (DE_FRENTE.has(id) ? '' : DESENHADA_E.has(id) || espelhada(id) ? 'e' : 'd');
