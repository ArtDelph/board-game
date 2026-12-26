import { MotionGlobalConfig } from 'motion/react';
import { useSyncExternalStore } from 'react';

/** Preferencias deste aparelho (localStorage). */
export type Prefs = { fav: string[]; cor: string; noite: boolean; pano: string; verso: string; texto: string; calma: boolean };

export const TEXTOS: [string, string][] = [['', 'Normal'], ['grande', 'Grande'], ['maior', 'Maior']];

export const CORES: [string, string][] = [
  ['#d8432a', 'Vermelho'], ['#1f6fd6', 'Azul'], ['#1f8a55', 'Verde'], ['#b07800', 'Ouro'],
  ['#8a3fc0', 'Roxo'], ['#d6458f', 'Rosa'], ['#0e8c99', 'Turquesa'], ['#7a4a26', 'Marrom'],
];
export const PANOS: [string, string][] = [['papel', 'Papel'], ['linho', 'Linho'], ['feltro', 'Feltro verde'], ['madeira', 'Madeira clara'], ['toalha', 'Toalha xadrez'], ['kraft', 'Papel kraft'], ['bolinhas', 'Bolinhas']];
export const VERSOS = ['blue', 'red', 'green', 'black', 'purple', 'teal', 'maroon', 'olive', 'fuchsia', 'gray'];

const CHAVE = 'bg:prefs';
const PADRAO: Prefs = { fav: [], cor: '', noite: false, pano: 'papel', verso: 'blue', texto: '', calma: false };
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
export const dadosJogador = () => (atual.cor ? { cor: atual.cor } : undefined);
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
