import { MotionGlobalConfig } from 'motion/react';
import { useSyncExternalStore } from 'react';

/** Preferencias deste aparelho (localStorage). */
export type Prefs = { fav: string[]; cor: string; noite: boolean; pano: string; verso: string; texto: string; calma: boolean;
  paleta: string; ficha: string; moldura: string; selo: string; festa: string; capas: string; ordem: string; lista: string };

export const PALETAS: [string, string, string, string][] = [
  ['', 'Papelaria', '#f7f0df', '#1b2250'], ['mar', 'Mar', '#e8f4f6', '#0d3b4f'], ['floresta', 'Floresta', '#eef3e2', '#1f3d2b'],
  ['ameixa', 'Ameixa', '#f6ecf3', '#46204f'], ['terracota', 'Terracota', '#fbeadd', '#4a2417'], ['grafite', 'Grafite', '#eeeeec', '#23262d'],
];
export const FICHAS: [string, string][] = [['', 'Redonda'], ['hexagono', 'Hexágono'], ['quadrada', 'Quadrada'], ['flor', 'Flor'], ['octogono', 'Octógono']];
export const MOLDURAS: [string, string][] = [['', 'Simples'], ['dupla', 'Dupla'], ['ouro', 'Dourada'], ['pontos', 'Pontilhada'], ['brilho', 'Brilho'], ['sombra', 'Sombra']];
export const SELOS: [string, string, string][] = [
  ['', 'Nenhum', ''], ['estrela', 'Estrela', '2605'], ['coracao', 'Coração', '2665'], ['trevo', 'Trevo', '2663'], ['coroa', 'Coroa', '265B'],
  ['nota', 'Nota', '266A'], ['flor', 'Flor', '273F'], ['lua', 'Lua', '263E'], ['espada', 'Espada', '2660'],
];
export const FESTAS: [string, string][] = [['', 'Nenhuma'], ['confete', 'Confete'], ['estrelas', 'Estrelas'], ['baloes', 'Balões'], ['fitas', 'Fitas']];
export const CAPAS_TAM: [string, string][] = [['compacto', 'Compacto'], ['', 'Normal'], ['grande', 'Grande']];
export const ORDENS: [string, string][] = [['', 'Nome, de A a Z'], ['za', 'Nome, de Z a A'], ['muitos', 'Mais pessoas primeiro'], ['poucos', 'Menos pessoas primeiro']];

export const TEXTOS: [string, string][] = [['', 'Normal'], ['grande', 'Grande'], ['maior', 'Maior']];

export const CORES: [string, string][] = [
  ['#d8432a', 'Vermelho'], ['#1f6fd6', 'Azul'], ['#1f8a55', 'Verde'], ['#b07800', 'Ouro'],
  ['#8a3fc0', 'Roxo'], ['#d6458f', 'Rosa'], ['#0e8c99', 'Turquesa'], ['#7a4a26', 'Marrom'],
];
export const PANOS: [string, string][] = [['papel', 'Papel'], ['linho', 'Linho'], ['feltro', 'Feltro verde'], ['madeira', 'Madeira clara'], ['toalha', 'Toalha xadrez'], ['kraft', 'Papel kraft'], ['bolinhas', 'Bolinhas'], ['ceu', 'Céu'], ['areia', 'Areia'], ['losangos', 'Losangos'], ['caderno', 'Caderno']];
export const VERSOS = ['blue', 'red', 'green', 'black', 'purple', 'teal', 'maroon', 'olive', 'fuchsia', 'gray'];

const CHAVE = 'bg:prefs';
const PADRAO: Prefs = { fav: [], cor: '', noite: false, pano: 'papel', verso: 'blue', texto: '', calma: false,
  paleta: '', ficha: '', moldura: '', selo: '', festa: 'confete', capas: '', ordem: '', lista: '' };
const ouvintes = new Set<() => void>();

const ler = (): Prefs => {
  try { return { ...PADRAO, ...JSON.parse(localStorage.getItem(CHAVE) ?? '{}') }; } catch { return PADRAO; }
};
let atual = ler();

const aplicar = () => {
  document.documentElement.dataset.pano = atual.pano;
  document.documentElement.toggleAttribute('data-noite', atual.noite);
  document.documentElement.toggleAttribute('data-calma', atual.calma);
  document.documentElement.dataset.texto = atual.texto;
  for (const k of ['paleta', 'ficha', 'capas'] as const) {
    if (atual[k]) document.documentElement.dataset[k] = atual[k]; else delete document.documentElement.dataset[k];
  }
  MotionGlobalConfig.skipAnimations = atual.calma;
};
aplicar();

export const prefs = () => atual;
export function mudarPrefs(p: Partial<Prefs>) {
  atual = { ...atual, ...p };
  try { localStorage.setItem(CHAVE, JSON.stringify(atual)); } catch { /* sem espaco: vale so nesta aba */ }
  aplicar();
  ouvintes.forEach((f) => f());
}
export const usePrefs = () => useSyncExternalStore((f) => { ouvintes.add(f); return () => { ouvintes.delete(f); }; }, prefs, prefs);

/** Dados do assento enviados ao entrar na sala (os outros veem em matchData[].data). */
export const dadosJogador = () => (atual.cor || atual.moldura || atual.selo ? { cor: atual.cor, moldura: atual.moldura, selo: atual.selo } : undefined);
/** So aceita cor hexadecimal vinda de outro cliente (vai para dentro de um <style>). */
export const corValida = (c: unknown): c is string => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);

/* Reduzir animacoes: as feitas por codigo (element.animate) tambem vao direto ao fim. */
if (typeof Element !== 'undefined' && Element.prototype.animate) {
  const animar = Element.prototype.animate;
  Element.prototype.animate = function (quadros, opcoes) {
    const a = animar.call(this, quadros, opcoes);
    if (atual.calma) try { a.finish(); } catch { /* animacao sem fim: segue como esta */ }
    return a;
  };
}
