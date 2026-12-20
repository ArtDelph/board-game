// Tokens de cor/tipografia do Estabulo Selvagem (estilo papelaria + pastel de arco-iris). Fonte unica:
// usados pelos SVGs (Verso, Face, Icones) e expostos ao CSS como --un-* via varsCss().
import type { Tipo } from '../../games/unstable/cartas';

export const tokensUnstable = {
  cor: {
    creme: '#f7f0df',
    papel: '#fffdf7',
    azul: '#1b2250',
    azulClaro: '#2e3a7a',
    verm: '#d8432a',
    vermEscuro: '#9e2a17',
    ouro: '#f2b632',
    ouroClaro: '#f7dc7a',
    rosa: '#f29bc0',
    rosaClaro: '#fbd5e6',
    lilas: '#9b7fd1',
    lilasClaro: '#e3d8f6',
    menta: '#7cc9a6',
    mentaClaro: '#d4efe2',
    ceu: '#7fb6e6',
    ceuClaro: '#d6e8f7',
    mudo: '#5d6280',
  },
  /** cor de faixa por tipo de carta (moldura, selo, contorno no estabulo) */
  tipo: {
    bebe: '#f29bc0',
    basico: '#7fb6e6',
    magico: '#9b7fd1',
    magia: '#7cc9a6',
    upgrade: '#f2b632',
    downgrade: '#d8432a',
    instant: '#1b2250',
  } satisfies Record<Tipo, string>,
  fonte: {
    titulo: "'Fraunces', Georgia, serif",
    texto: "'DM Sans', system-ui, sans-serif",
  },
} as const;

export const NOME_TIPO: Record<Tipo, string> = {
  bebe: 'Filhote', basico: 'Criatura Comum', magico: 'Criatura Mágica', magia: 'Magia',
  upgrade: 'Melhoria', downgrade: 'Maldição', instant: 'Instantânea',
};

export type TokensUnstable = typeof tokensUnstable;

const kebab = (s: string) => s.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);

/** Variaveis CSS (--un-azul, --un-tipo-magia, --un-fonte-titulo...) para o elemento raiz da mesa. */
export function varsCss(t: TokensUnstable = tokensUnstable): Record<string, string> {
  const v: Record<string, string> = {};
  for (const [k, c] of Object.entries(t.cor)) v[`--un-${kebab(k)}`] = c;
  for (const [k, c] of Object.entries(t.tipo)) v[`--un-tipo-${k}`] = c;
  for (const [k, f] of Object.entries(t.fonte)) v[`--un-fonte-${kebab(k)}`] = f;
  return v;
}
