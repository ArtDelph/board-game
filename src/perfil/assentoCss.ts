import { SELOS, corValida } from '../prefs';

type Assento = { id: number | string; data?: unknown };

/** Molduras sem mudar o tamanho do assento (só borda e sombra). */
const MOLDURA: Record<string, (c: string) => string> = {
  dupla: (c) => `box-shadow:0 0 0 2px #f7f0df,0 0 0 4px ${c}`,
  ouro: () => 'box-shadow:0 0 0 2px #f2b632,0 0 0 3px #1b2250',
  pontos: () => 'border-style:dotted !important;box-shadow:none',
  brilho: (c) => `box-shadow:0 0 10px 3px ${c}`,
  sombra: (c) => `box-shadow:4px 4px 0 ${c}`,
};

/** CSS dos assentos. O que vem de outro cliente só entra se estiver nas listas (vai para dentro de um <style>). */
export function cssAssentos(jogadores: Assento[]): string {
  return jogadores.map((j) => {
    const id = String(j.id);
    if (!/^\d+$/.test(id)) return '';
    const d = (j.data ?? {}) as { cor?: unknown; moldura?: unknown; selo?: unknown };
    const cor = corValida(d.cor) ? d.cor : undefined;
    const moldura = typeof d.moldura === 'string' && Object.prototype.hasOwnProperty.call(MOLDURA, d.moldura) ? MOLDURA[d.moldura] : undefined;
    const selo = SELOS.find((s) => s[0] === d.selo)?.[2];
    const sel = `:is([data-jogador="${id}"],[data-estabulo="${id}"],[data-assento="${id}"])`;
    const nomes = `${sel} :is(h3,strong,.coup-assento__nome,.tr-assento__nome,.copas-nome,.sueca-nome)`;
    let css = '';
    if (cor || moldura) {
      const c = cor ?? '#1b2250';
      css += `${sel}{border:2px solid ${c} !important;${moldura ? moldura(c) : `box-shadow:0 0 0 2px ${c}`} !important}`;
    }
    if (cor) css += `${nomes}{color:${cor} !important}`;
    // Selo: simbolo em forma de texto (\FE0E), so no nome (os mesmos lugares do "Caiu" em games/mesa.tsx), nao em contagens.
    if (selo) {
      const soNome = [`${sel}>:is(strong,h3)`, `${sel}>:is(header,.livre-quem,.sb-assento__cab)>strong`, `${sel} :is(.coup-assento__nome,.tr-assento__nome,.copas-nome,.sueca-nome)`, `.dx-placar ${sel}>span`, `.ito-jogadores ${sel}`];
      css += `${soNome.map((n) => `${n}::after`).join()}{content:"\\${selo}\\FE0E";margin-left:4px}`;
    }
    return css;
  }).join('');
}
