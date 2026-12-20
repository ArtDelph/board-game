// Tokens de cor/tipografia do Skull (estilo papelaria/gravura). Fonte unica:
// usados pelos SVGs (Disco, Icones) e expostos ao CSS como --sk-* via varsCss().
// A capa estatica (capa.svg) repete estes mesmos valores.
export const tokensSkull = {
  cor: {
    creme: '#f7f0df',
    papel: '#fffdf7',
    azul: '#1b2250',
    azulClaro: '#2e3a7a',
    verm: '#d8432a',
    vermEscuro: '#9e2a17',
    vermClaro: '#f07a5a',
    ouro: '#f2b632',
    ouroClaro: '#f7dc7a',
    folha: '#5a9e4b',
    folhaEscura: '#2f6a34',
    osso: '#fbf4e2',
    ossoSombra: '#e2d3ad',
    mudo: '#5d6280',
  },
  fonte: {
    titulo: "'Fraunces', Georgia, serif",
    texto: "'DM Sans', system-ui, sans-serif",
  },
} as const;

export type TokensSkull = typeof tokensSkull;

const kebab = (s: string) => s.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);

/** Variaveis CSS (--sk-azul, --sk-fonte-titulo...) para aplicar no elemento raiz da mesa. */
export function varsCss(t: TokensSkull = tokensSkull): Record<string, string> {
  const v: Record<string, string> = {};
  for (const [k, c] of Object.entries(t.cor)) v[`--sk-${kebab(k)}`] = c;
  for (const [k, f] of Object.entries(t.fonte)) v[`--sk-fonte-${kebab(k)}`] = f;
  return v;
}
