import { useEffect, useRef, useState } from 'react';
import type { Item } from '../../../games/namedida/itens';

interface Recorte { url: string; asp: number }
const cache = new Map<string, Recorte>();

/** Desenha o emoji num canvas e corta toda a folga: a borda da imagem é a borda do bicho. */
function recortar(emoji: string): Recorte {
  const pronto = cache.get(emoji);
  if (pronto) return pronto;
  const L = 320;
  const c = document.createElement('canvas');
  c.width = c.height = L;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.font = '220px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(emoji, L / 2, L / 2);
  const d = g.getImageData(0, 0, L, L).data;
  let x0 = L, y0 = L, x1 = 0, y1 = 0;
  for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
    if (d[(y * L + x) * 4 + 3] < 40) continue;
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  }
  if (x1 < x0) return { url: c.toDataURL(), asp: 1 };
  const r = document.createElement('canvas');
  r.width = x1 - x0 + 1;
  r.height = y1 - y0 + 1;
  r.getContext('2d')!.drawImage(c, x0, y0, r.width, r.height, 0, 0, r.width, r.height);
  const feito = { url: r.toDataURL(), asp: r.width / r.height };
  cache.set(emoji, feito);
  return feito;
}

export function formatar(cm: number) {
  const n = (v: number) => v.toLocaleString('pt-BR', { maximumSignificantDigits: 3 });
  return cm < 100 ? `${n(cm)} cm` : `${n(cm / 100)} m`;
}

export interface Figura { item: Item; cm: number; tipo: 'ref' | 'palpite' | 'real'; legenda: string }

/** Figuras lado a lado sobre o mesmo chão, todas na mesma escala. */
export function Palco({ figuras }: { figuras: Figura[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [caixa, setCaixa] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current!;
    const medir = () => setCaixa({ w: el.clientWidth, h: el.clientHeight });
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Tamanho real (cm) de cada desenho na largura e na altura.
  const medidas = figuras.map((f) => {
    const { url, asp } = recortar(f.item.emoji);
    return { ...f, url, w: f.item.d === 'c' ? f.cm : f.cm * asp, h: f.item.d === 'a' ? f.cm : f.cm / asp };
  });
  const vao = 16;
  const escala = Math.max(0, Math.min((caixa.h - 8) / Math.max(...medidas.map((m) => m.h)), (caixa.w - vao * (medidas.length + 1)) / medidas.reduce((s, m) => s + m.w, 0)));

  return (
    <figure className="nm-figura">
      <div className="nm-palco" ref={ref} aria-hidden="true">
        {medidas.map((m) => <img key={m.tipo} data-tipo={m.tipo} src={m.url} alt="" style={{ width: m.w * escala, height: m.h * escala }} />)}
      </div>
      <figcaption>
        {figuras.map((f) => <span key={f.tipo} data-tipo={f.tipo}><small>{f.legenda}</small>{f.item.nome}<b>{formatar(f.cm)} de {f.item.d === 'a' ? 'altura' : 'comprimento'}</b></span>)}
      </figcaption>
    </figure>
  );
}
