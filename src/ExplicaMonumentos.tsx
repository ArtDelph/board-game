import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { carta } from '../games/monumentos/cartas';
import { Monumento, Rosto } from './games/monumentos/Desenhos';
import './games/monumentos/monumentos.css';

const RESUMO: [string, string][] = [
  ['1. Escolha', 'Todos pegam uma carta da mão ao mesmo tempo.'],
  ['2. Use', 'Construa, erga o monumento ou venda por 3 moedas.'],
  ['3. Passe', 'O resto da mão vai para o vizinho.'],
];
const MAO = ['lenha', 'coreto', 'feira'];
const PASSOS = [
  { t: 'Você olha a mão e escolhe em segredo.', sel: -1, etapas: 0, passa: false },
  { t: 'O Roçado de Lenha produz madeira em todas as rodadas.', sel: 0, etapas: 0, passa: false },
  { t: 'As outras cartas passam para o vizinho, e você recebe uma mão nova.', sel: 0, etapas: 0, passa: true },
  { t: 'Uma carta também pode virar uma etapa do seu monumento.', sel: 0, etapas: 1, passa: true },
];

export function MonumentosAnimado() {
  const [k, setK] = useState(0);
  useEffect(() => { const id = setInterval(() => setK((x) => (x + 1) % PASSOS.length), 3000); return () => clearInterval(id); }, []);
  const p = PASSOS[k];
  return (
    <>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
        {RESUMO.map(([t, d]) => <div key={t} style={{ flex: '1 1 150px', border: '2px solid #1b2250', borderRadius: 12, padding: 10, background: '#fffaf0', textAlign: 'center' }}><strong>{t}</strong><br /><small>{d}</small></div>)}
      </div>
      <div style={{ textAlign: 'center', overflow: 'hidden', '--azul': '#1b2250', '--papel': '#fffaf0', '--ouro': '#f2b632', '--verm': '#d8432a' } as React.CSSProperties}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 130px))', gap: 8, justifyContent: 'center', padding: 4 }}>
          {MAO.map((id, i) => (
            <motion.div key={id} className="mnt-carta" style={{ width: '100%', boxSizing: 'border-box' }} data-pode={p.sel === i || undefined} animate={{ x: p.passa && p.sel !== i ? 90 : 0, opacity: p.passa && p.sel !== i ? 0 : 1 }}><Rosto c={carta(id)} /></motion.div>
          ))}
        </div>
        <div style={{ width: 120, margin: '8px auto' }}><Monumento cidade={0} etapas={p.etapas} /></div>
        <p style={{ minHeight: '3em', margin: 0 }}>{p.t}</p>
      </div>
    </>
  );
}
