import { useEffect, useRef } from 'react';
import type { Ctx } from 'boardgame.io';
import type { EkState } from '../../../games/exploding-kittens/game';
import { playSom, precarregarSons, type NomeSom } from '../coup/som';

/** Sons do Exploding Kittens: so leem G/ctx (diff com o render anterior); nunca alteram regras. */
type Foto = { log: string[]; baralho: number; vez: string; fim: boolean };

const foto = (G: EkState, ctx: Ctx): Foto => ({
  log: [...G.log],
  baralho: G.baralhoN ?? G.baralho.length,
  vez: G.vez,
  fim: !!ctx.gameover,
});

/** Linhas novas do log (o log e limitado, entao ancora pelo ultimo trecho conhecido). */
function novas(a: string[], n: string[]): string[] {
  if (!a.length) return n;
  for (let i = n.length - 1; i >= 0; i--) {
    if (n[i] !== a[a.length - 1]) continue;
    const k = Math.min(a.length, i + 1, 3);
    if (a.slice(-k).every((l, j) => n[i - k + 1 + j] === l)) return n.slice(i + 1);
  }
  return n.length === a.length ? [] : n;
}

function somDaLinha(l: string): { nome: NomeSom; atraso?: number; tom?: number } | null {
  if (/foi cancelada por Nope/.test(l)) return { nome: 'ekCancela', atraso: 0.1 };
  if (/ jogou Nope$/.test(l)) return { nome: 'ekNope' };
  if (/ voltou ao jogo/.test(l)) return { nome: 'ekRevive' };
  if (/ foi eliminado/.test(l)) return { nome: 'ekElimina', tom: 0.8 };
  if (/ comprou o Imploding Kitten$/.test(l)) return { nome: 'ekImplo' };
  if (/ (comprou um Exploding Kitten|explodiu|comprou o Imploding Kitten virado)/.test(l)) return { nome: 'ekExplode' };
  if (/ usou .*(Defuse|Godcat)|usou Defuse|recolocou o Kitten|recebeu o Devilcat e usou/i.test(l)) return { nome: 'ekDefuse' };
  const m = l.match(/ jogou (.+?)(?: em \S+)?$/);
  if (!m) return null;
  const c = m[1].toLowerCase();
  if (/attack/.test(c)) return { nome: 'ekAtaque', tom: 0.9 };
  if (/skip/.test(c)) return { nome: 'ekPular', tom: 1.1 };
  if (/reverse/.test(c)) return { nome: 'ekInverter' };
  if (/shuffle/.test(c)) return { nome: 'ekEmbaralhar' };
  return { nome: 'ekJogar' };
}

export function useExplodingKittensSom(G: EkState, ctx: Ctx, eu: string | null | undefined) {
  const ant = useRef<Foto | null>(null);
  useEffect(() => { precarregarSons(); }, []);

  useEffect(() => {
    const a = ant.current;
    const n = foto(G, ctx);
    ant.current = n;
    if (!a) return;

    if (n.fim && !a.fim) { playSom('ekVitoria', { atraso: 0.5 }); return; }

    const linhas = novas(a.log, n.log);
    let t = 0;
    for (const l of linhas.slice(-4)) {
      const s = somDaLinha(l);
      if (s) { playSom(s.nome, { atraso: (s.atraso ?? 0) + t, tom: s.tom }); t += 0.12; }
    }
    // Compra comum: baralho diminuiu sem explosao/jogada no log.
    if (n.baralho < a.baralho && !linhas.some((l) => /comprou|explodiu|jogou/.test(l))) playSom('ekCompra');

    if (eu != null && n.vez === eu && a.vez !== eu && !n.fim) playSom('ekVez', { tom: 1.4, atraso: 0.35 });
  }, [G, ctx, eu]);
}
