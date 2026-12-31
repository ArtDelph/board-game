// Controle remoto de TV: as setas pulam entre os botões (rolando a tela junto) e o OK aciona.
// Só liga em navegador de TV, para não tirar a rolagem das setas no computador. `?controle=1` força.

const ehTv = /smart-?tv|smarttv|tizen|web0s|webos|netcast|hbbtv|viera|bravia|aquos|android ?tv|google ?tv|crkey|\baft[a-z]/i.test(navigator.userAgent)
  || new URLSearchParams(location.search).has('controle')
  || matchMedia?.('(pointer: none)').matches;

const FOCAVEL = 'a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),summary,[tabindex]:not([tabindex="-1"])';
const SETAS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/** Janela aberta por cima prende a navegação nela. */
const escopo = () => [...document.querySelectorAll('dialog[open]')].pop() ?? document.body;

function mover(dx: number, dy: number) {
  const atual = document.activeElement as HTMLElement | null;
  const raiz = escopo();
  const lista = [...raiz.querySelectorAll<HTMLElement>(FOCAVEL)].filter((el) => {
    const r = el.getBoundingClientRect();
    // Fora da tela pela esquerda = escondido de propósito (ex.: painel da música).
    return r.width > 0 && r.height > 0 && r.right > 0 && getComputedStyle(el).visibility !== 'hidden' && !el.closest('[inert]');
  });
  let alvo: HTMLElement | undefined;
  if (!atual || atual === document.body || !raiz.contains(atual)) alvo = lista[0];
  else {
    const a = atual.getBoundingClientRect();
    let melhor = Infinity;
    for (const el of lista) {
      if (el === atual) continue;
      const b = el.getBoundingClientRect();
      const x = (b.left + b.right - a.left - a.right) / 2, y = (b.top + b.bottom - a.top - a.bottom) / 2;
      const frente = x * dx + y * dy;
      if (frente <= 1) continue;
      // Distância na direção da seta, penalizando quem está fora da mesma fileira ou coluna.
      const folga = dx ? Math.max(0, b.top - a.bottom, a.top - b.bottom) : Math.max(0, b.left - a.right, a.left - b.right);
      const nota = frente + folga * 4 + Math.abs(dx ? y : x) * 0.3;
      if (nota < melhor) { melhor = nota; alvo = el; }
    }
  }
  if (!alvo) return false;
  alvo.focus({ preventScroll: true });
  alvo.scrollIntoView({ block: 'center', inline: 'nearest' });
  return true;
}

if (ehTv) {
  document.documentElement.setAttribute('data-controle', '');
  addEventListener('keydown', (e) => {
    const t = e.target as HTMLElement;
    if (e.key === 'Enter' && t instanceof HTMLInputElement && (t.type === 'checkbox' || t.type === 'radio')) { e.preventDefault(); t.click(); return; }
    const seta = SETAS[e.key];
    if (!seta || e.defaultPrevented) return;
    // Esquerda/direita continuam andando dentro de um campo de texto, seletor ou volume.
    if (seta[0] && (t instanceof HTMLSelectElement || t instanceof HTMLTextAreaElement || (t instanceof HTMLInputElement && !/^(checkbox|radio|button|submit)$/.test(t.type)))) return;
    if (mover(...seta)) e.preventDefault();
  });
}
