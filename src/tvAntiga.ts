// TV box antiga (Chrome 78): não entende clamp(), min(), max() nem dvh e joga a declaração fora,
// então cartas e mesas saem do tamanho natural. Aqui o CSS é relido e essas funções viram px.

/** Valor em px, ou null quando depende do elemento (%, var, calc...). */
function px(v: string): number | null {
  const m = /^(-?(?:\d*\.)?\d+)(px|vh|vw|vmin|vmax|rem)?$/.exec(v.trim());
  if (!m) return null;
  const n = Number(m[1]), vw = innerWidth / 100, vh = innerHeight / 100;
  switch (m[2]) {
    case 'vh': return n * vh;
    case 'vw': return n * vw;
    case 'vmin': return n * Math.min(vw, vh);
    case 'vmax': return n * Math.max(vw, vh);
    case 'rem': return n * 16;
    case 'px': return n;
    default: return n === 0 ? 0 : null;
  }
}

function escolher(f: string, args: string[]): string {
  const n = args.map(px);
  if (n.every((x) => x !== null)) {
    const v = n as number[];
    return `${f === 'min' ? Math.min(...v) : f === 'max' ? Math.max(...v) : Math.max(v[0], Math.min(v[1], v[2]))}px`;
  }
  // Sem como calcular: min() com % fica no %, para não estourar o pai; o resto pega o que der.
  if (f === 'clamp') return `calc(${args[1]})`;
  const pct = f === 'min' ? args.find((a) => a.includes('%')) : undefined;
  return `calc(${pct ?? args.find((a, i) => n[i] !== null) ?? args[0]})`;
}

export function traduzir(css: string): string {
  const s = css.replace(/(\d)[dsl](vh|vw)\b/g, '$1$2');
  const re = /(^|[^\w-])(clamp|min|max)\(/g;
  let out = '', fim = 0, m: RegExpExecArray | null;
  while ((m = re.exec(s))) {
    const abre = m.index + m[0].length;
    const args: string[] = [];
    let nivel = 1, ini = abre, i = abre;
    for (; i < s.length && nivel; i++) {
      if (s[i] === '(') nivel++;
      else if (s[i] === ')') nivel--;
      else if (s[i] === ',' && nivel === 1) { args.push(s.slice(ini, i)); ini = i + 1; }
    }
    if (nivel) break;
    args.push(s.slice(ini, i - 1));
    out += s.slice(fim, m.index) + m[1] + escolher(m[2], args.map((a) => traduzir(a).trim()));
    fim = re.lastIndex = i;
  }
  return out + s.slice(fim);
}

function ligar() {
  const feitos = new Map<HTMLStyleElement, string>();
  // Enquanto houver CSS por traduzir, a mesa da TV não é medida (ver Tv.tsx).
  let pendentes = 0;
  const conta = (d: number) => { pendentes += d; document.documentElement.toggleAttribute('data-css-pendente', pendentes > 0); };
  const tratar = (no: Node) => {
    if (!(no instanceof HTMLLinkElement) || no.rel !== 'stylesheet' || new URL(no.href).origin !== location.origin) return;
    conta(1);
    fetch(no.href).then((r) => r.text()).then((css) => {
      // Logo depois do original: a ordem da cascata continua a mesma.
      const estilo = document.createElement('style');
      estilo.textContent = traduzir(css);
      no.parentNode?.insertBefore(estilo, no.nextSibling);
      feitos.set(estilo, css);
    }).catch(() => {}).then(() => conta(-1));
  };
  document.querySelectorAll('link[rel=stylesheet]').forEach(tratar);
  new MutationObserver((l) => l.forEach((x) => x.addedNodes.forEach(tratar))).observe(document.head, { childList: true });
  // O quadro da mesa muda de tamanho ao se ajustar à TV.
  addEventListener('resize', () => feitos.forEach((css, estilo) => { estilo.textContent = traduzir(css); }));
}

if (typeof CSS !== 'undefined' && !CSS.supports('width', 'clamp(1px,2px,3px)')) ligar();
