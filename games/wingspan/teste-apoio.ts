import type { Sorte } from './tipos';

export function sorte(seed: number): Sorte {
  let s = seed >>> 0 || 1;
  const n = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
  return {
    Shuffle: <T>(a: T[]) => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const k = Math.floor(n() * (i + 1)); [x[i], x[k]] = [x[k], x[i]]; } return x; },
    D6: () => Math.floor(n() * 6) + 1,
  };
}
