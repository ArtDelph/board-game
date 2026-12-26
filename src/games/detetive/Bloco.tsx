import { useState } from 'react';
import type { DetetiveState } from '../../../games/detetive/game';
import { CARTAS } from '../../../games/detetive/regras';
import { CORES } from '../../../assets/detetive';

type Marca = '' | 'x' | '?' | 'v';
const CICLO: Marca[] = ['', 'x', 'v', '?'];
const SINAL: Record<Marca, string> = { '': '', x: '✕', '?': '?', v: '✓' };
const DIZ: Record<Marca, string> = { '': 'em branco', x: 'não tem', '?': 'talvez', v: 'tem' };
const GRUPOS = [{ t: 'Suspeitos', i: 0, n: 6 }, { t: 'Armas', i: 6, n: 6 }, { t: 'Cômodos', i: 12, n: 9 }];

function ler(chave: string): Record<string, Marca> {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(chave) ?? '{}');
    return v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([, m]) => CICLO.includes(m as Marca))) as Record<string, Marca> : {};
  } catch { return {}; }
}

type Notas = Record<string, Marca>;

/** Cabeçalho curto e sem repetição (a lista completa vem na legenda). */
function curtos(ordem: string[], eu: string, nome: (p: string) => string): Record<string, string> {
  const base = ordem.map((p) => (p === eu ? 'Eu' : nome(p).replace(/^Jogador (\d+)$/, 'J$1').slice(0, 4)));
  return Object.fromEntries(ordem.map((p, i) => [p, base.indexOf(base[i]) === base.lastIndexOf(base[i]) ? base[i] : `${base[i].slice(0, 2)}${i + 1}`]));
}

/**
 * Bloco de dedução: certezas (suas cartas e as que lhe mostraram) vêm marcadas e travadas; o resto é anotação
 * livre, guardada neste aparelho por sala, jogador e mão (partida nova começa em branco).
 */
export function Bloco({ G, eu, ordem, nome, sala }: { G: DetetiveState; eu: string; ordem: string[]; nome: (p: string) => string; sala: string }) {
  const chave = `bg:detetive:${sala}:${eu}:${G.mao[eu].join('.')}`;
  const [estado, setEstado] = useState(() => ({ chave, notas: ler(chave), antes: [] as Notas[] }));
  if (estado.chave !== chave) setEstado({ chave, notas: ler(chave), antes: [] });
  const { notas, antes } = estado;
  const gravar = (novo: Notas, historico: Notas[]) => {
    try { localStorage.setItem(chave, JSON.stringify(novo)); } catch { /* sem espaço: vale só até recarregar */ }
    setEstado({ chave, notas: novo, antes: historico });
  };
  const marcar = (k: string) => gravar({ ...notas, [k]: CICLO[(CICLO.indexOf(notas[k] ?? '') + 1) % CICLO.length] }, [...antes.slice(-49), notas]);

  const dono = new Map<number, string>();
  for (const c of G.mao[eu]) dono.set(c, eu);
  for (const v of G.visto[eu]) dono.set(v.carta, v.de);
  const certeza = (c: number, p: string): Marca => {
    const d = dono.get(c);
    if (d !== undefined) return d === p ? 'v' : 'x';
    return p === eu ? 'x' : '';
  };
  const curto = curtos(ordem, eu, nome);
  const ponto = (p: string) => <i className="det-cor" style={{ background: CORES[G.peao[p]] }} />;

  return (
    <section className="det-bloco" aria-label="Bloco de notas">
      <h3>Bloco de notas</h3>
      <p className="det-dica">Toque numa casa para alternar: vazio → ✕ → ✓ → ? → vazio.</p>
      <ul className="det-legenda" aria-label="Legenda">
        <li><b data-m="x">✕</b> não tem</li>
        <li><b data-m="v">✓</b> tem</li>
        <li><b>?</b> talvez</li>
        <li><b data-m="sug">✕</b> sugerido por um ✓</li>
        <li><s>nome</s> já tem dono</li>
        <li><mark>nome</mark> ninguém tem: envelope</li>
      </ul>
      <ul className="det-legenda" aria-label="Jogadores">
        {ordem.map((p) => <li key={p}>{ponto(p)} {p === eu ? 'Eu' : curto[p] === nome(p) ? nome(p) : `${curto[p]} = ${nome(p)}`}</li>)}
      </ul>
      <div className="det-acoes">
        <button type="button" className="det-btn det-btn--sec" disabled={!antes.length} onClick={() => gravar(antes[antes.length - 1], antes.slice(0, -1))}>Desfazer</button>
        <button type="button" className="det-btn det-btn--sec" disabled={!Object.values(notas).some(Boolean)} title="Apaga suas anotações; dá para desfazer" onClick={() => gravar({}, [...antes.slice(-49), notas])}>Limpar</button>
      </div>
      <table>
        <colgroup><col className="det-bloco__nome" />{ordem.map((p) => <col key={p} />)}</colgroup>
        <thead>
          <tr>
            <th scope="col">Carta</th>
            {ordem.map((p) => <th key={p} scope="col" title={nome(p)}>{ponto(p)}<span>{curto[p]}</span></th>)}
          </tr>
        </thead>
        {GRUPOS.map((g) => (
          <tbody key={g.t}>
            <tr className="det-bloco__grupo"><th colSpan={ordem.length + 1} scope="rowgroup">{g.t}</th></tr>
            {Array.from({ length: g.n }, (_, k) => g.i + k).map((c) => {
              const marcas = ordem.map((p) => certeza(c, p) || (notas[`${c}-${p}`] ?? ''));
              const temDono = dono.has(c) || marcas.includes('v');
              return (
                <tr key={c} data-sabida={temDono || undefined} data-envelope={(!temDono && marcas.every((m) => m === 'x')) || undefined}>
                  <th scope="row">{CARTAS[c]}</th>
                  {ordem.map((p, i) => {
                    const m = marcas[i], sugerida = !m && marcas.includes('v');
                    return <td key={p}><button type="button" data-m={sugerida ? 'sug' : m || undefined} disabled={!!certeza(c, p)} onClick={() => marcar(`${c}-${p}`)} aria-label={`${CARTAS[c]}, ${nome(p)}: ${sugerida ? 'não tem (sugerido)' : DIZ[m]}`}>{sugerida ? SINAL.x : SINAL[m]}</button></td>;
                  })}
                </tr>
              );
            })}
          </tbody>
        ))}
      </table>
    </section>
  );
}
