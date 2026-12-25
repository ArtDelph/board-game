import { useEffect, useState } from 'react';
import type { DetetiveState } from '../../../games/detetive/game';
import { CARTAS } from '../../../games/detetive/regras';
import { CORES, ROTULO } from '../../../assets/detetive';

type Marca = '' | 'x' | '?' | 'v';
const CICLO: Marca[] = ['', 'x', '?', 'v'];
const SINAL: Record<Marca, string> = { '': '', x: '✕', '?': '?', v: '✓' };
const DIZ: Record<Marca, string> = { '': 'em branco', x: 'não tem', '?': 'talvez', v: 'tem' };
const GRUPOS = [{ t: ROTULO.suspeito, i: 0, n: 6 }, { t: ROTULO.arma, i: 6, n: 6 }, { t: ROTULO.comodo, i: 12, n: 9 }];

function ler(chave: string): Record<string, Marca> {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(chave) ?? '{}');
    return v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([, m]) => CICLO.includes(m as Marca))) as Record<string, Marca> : {};
  } catch { return {}; }
}

/** Bloco de notas: certezas (suas cartas e as que lhe mostraram) já vêm marcadas; o resto é anotação livre, guardada neste aparelho. */
export function Bloco({ G, eu, ordem, nome, sala }: { G: DetetiveState; eu: string; ordem: string[]; nome: (p: string) => string; sala: string }) {
  const chave = `bg:detetive:${sala}:${eu}`;
  const [notas, setNotas] = useState(() => ler(chave));
  useEffect(() => { setNotas(ler(chave)); }, [chave]);
  const dono = new Map<number, string>();
  for (const c of G.mao[eu]) dono.set(c, eu);
  for (const v of G.visto[eu]) dono.set(v.carta, v.de);
  const certeza = (c: number, p: string): Marca => {
    const d = dono.get(c);
    if (d !== undefined) return d === p ? 'v' : 'x';
    return p === eu ? 'x' : '';
  };
  const marcar = (k: string) => setNotas((a) => {
    const novo = { ...a, [k]: CICLO[(CICLO.indexOf(a[k] ?? '') + 1) % CICLO.length] };
    try { localStorage.setItem(chave, JSON.stringify(novo)); } catch { /* sem espaço: vale só até recarregar */ }
    return novo;
  });
  return (
    <section className="det-bloco" aria-label="Bloco de notas">
      <h3>Bloco de notas</h3>
      <p className="det-dica">Toque para anotar: ✕ não tem, ? talvez, ✓ tem.</p>
      <table>
        <thead>
          <tr>
            <th scope="col">Carta</th>
            {ordem.map((p) => <th key={p} scope="col" title={nome(p)}><i className="det-cor" style={{ background: CORES[G.peao[p]] }} /><span>{p === eu ? 'Eu' : nome(p).slice(0, 4)}</span></th>)}
          </tr>
        </thead>
        {GRUPOS.map((g) => (
          <tbody key={g.t}>
            <tr className="det-bloco__grupo"><th colSpan={ordem.length + 1} scope="rowgroup">{g.t}</th></tr>
            {Array.from({ length: g.n }, (_, k) => g.i + k).map((c) => (
              <tr key={c} data-sabida={dono.has(c) || undefined}>
                <th scope="row">{CARTAS[c]}</th>
                {ordem.map((p) => {
                  const k = `${c}-${p}`, certa = certeza(c, p), m = certa || (notas[k] ?? '');
                  return <td key={p}><button type="button" data-m={m || undefined} disabled={!!certa} onClick={() => marcar(k)} aria-label={`${CARTAS[c]}, ${nome(p)}: ${DIZ[m]}`}>{SINAL[m]}</button></td>;
                })}
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </section>
  );
}
