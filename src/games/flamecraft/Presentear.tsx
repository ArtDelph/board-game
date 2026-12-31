import { useState } from 'react';
import { FAMA_PRESENTE, NOME_BEM, type Bem, type Ficha } from '../../../games/flamecraft/dados';

/** Escama de presente: cada ficha (o bem dela ou moeda) vai para quem o jogador escolher. */
export function Presentear({ bem, tem, alvos, nomeAlvo, onOk }: { bem: Bem; tem: (f: Ficha) => number; alvos: string[]; nomeAlvo: (p: string) => string; onOk: (fichas: Ficha[], para: string[]) => void }) {
  const [linhas, setLinhas] = useState<{ f: Ficha | ''; para: string }[]>(FAMA_PRESENTE.map(() => ({ f: '', para: alvos[0] })));
  const muda = (i: number, x: object) => setLinhas(linhas.map((l, k) => (k === i ? { ...l, ...x } : l)));
  const dadas = linhas.filter((l): l is { f: Ficha; para: string } => !!l.f);
  const cabe = ([bem, 'moeda'] as Ficha[]).every((f) => dadas.filter((l) => l.f === f).length <= tem(f));
  return (
    <span className="bof-form">
      {linhas.map((l, i) => (
        <span key={i}>
          <select aria-label={`Presente ${i + 1}`} value={l.f} onChange={(e) => muda(i, { f: e.target.value })}>
            <option value="">nada</option>
            {([bem, 'moeda'] as Ficha[]).map((f) => <option key={f} value={f}>{NOME_BEM[f]}</option>)}
          </select>
          {l.f && <select aria-label={`Quem recebe o presente ${i + 1}`} value={l.para} onChange={(e) => muda(i, { para: e.target.value })}>{alvos.map((p) => <option key={p} value={p}>{nomeAlvo(p)}</option>)}</select>}
        </span>
      ))}
      <button type="button" disabled={!dadas.length || !cabe} onClick={() => onOk(dadas.map((l) => l.f), dadas.map((l) => l.para))}>Presentear{dadas.length > 0 && ` (♥${FAMA_PRESENTE[dadas.length - 1]})`}</button>
    </span>
  );
}
