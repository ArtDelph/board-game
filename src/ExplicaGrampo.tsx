import { useEffect, useState } from 'react';
import './games/grampo/grampo.css';

const PALAVRAS = ['farol', 'abelha', 'violão', 'neve'];
const CENAS: { dicas: string; on: number[]; texto: string }[] = [
  { dicas: '', on: [], texto: 'Sua equipe tem 4 palavras secretas numeradas.' },
  { dicas: 'frio · zumbido · cordas', on: [3, 1, 2], texto: 'O codificador recebe 4 · 2 · 3 e dá uma dica para cada número, nessa ordem.' },
  { dicas: '4 · 2 · 3', on: [3, 1, 2], texto: 'A equipe decifra o código. Errar duas vezes derruba a linha.' },
  { dicas: 'gelo? mel? som?', on: [], texto: 'A rival não vê as palavras, mas junta dicas antigas para interceptar. Duas vezes e ela vence.' },
];

export function GrampoAnimado() {
  const [k, setK] = useState(0);
  useEffect(() => { const id = setInterval(() => setK((x) => (x + 1) % CENAS.length), 3500); return () => clearInterval(id); }, []);
  const c = CENAS[k];
  return (
    <div className="gp-demo" aria-hidden="true">
      <ul>{PALAVRAS.map((w, i) => <li key={w} data-on={c.on.includes(i) || undefined}><b>{i + 1}</b><br />{k === 3 ? '?' : w}</li>)}</ul>
      <b className="gp-codigo">{c.dicas || '· · ·'}</b>
      <p>{c.texto}</p>
    </div>
  );
}
