import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { CASAS, REGIOES, diaria } from '../games/mochilao/tabuleiro';
import { Dado, Icone } from './games/mochilao/Icone';

const RESUMO = [['Rolar', 'Dois dados: use um deles ou a soma'], ['Comprar', 'Destinos sem dono viram seus'], ['Hospedar', 'Com 2 na região, abra camping, pousada e resort']];
const TRECHO = [14, 15, 16, 17, 18];
const PASSOS = [
  { t: 'Os dados deram 1 e 3. Dá para andar 1, 3 ou 4 casas.', em: 0, meus: [] as number[] },
  { t: 'Andar 3 leva a Florianópolis: compre por 140.', em: 3, meus: [17] },
  { t: `Com Gramado também, a diária de Florianópolis sobe de ${diaria(17, 0, 1)} para ${diaria(17, 0, 2)}.`, em: 3, meus: [15, 17] },
  { t: `Agora já pode abrir um camping: a diária vai a ${diaria(17, 1, 2)}.`, em: 3, meus: [15, 17], camping: 17 },
];

export function MochilaoAnimado() {
  const [k, setK] = useState(0);
  useEffect(() => { const id = setInterval(() => setK((x) => (x + 1) % PASSOS.length), 3400); return () => clearInterval(id); }, []);
  const p = PASSOS[k];
  return (
    <>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
        {RESUMO.map(([t, d]) => <div key={t} style={{ flex: '1 1 150px', border: '2px solid #1b2250', borderRadius: 12, padding: 10, background: '#fffaf0' }}><strong>{t}</strong><br /><small>{d}</small></div>)}
      </div>
      <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginBottom: 8 }}>{[1, 3].map((v) => <span key={v} style={{ width: 38 }}><Dado v={v} /></span>)}</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,minmax(0,1fr))', gap: 4 }}>
        {TRECHO.map((i, pos) => {
          const c = CASAS[i];
          return (
            <div key={i} style={{ border: `2px solid ${p.meus.includes(i) ? '#d8432a' : '#1b2250'}`, borderRadius: 8, background: '#fffaf0', overflow: 'hidden', textAlign: 'center', fontSize: 11 }}>
              <div style={{ height: 14, background: c.tipo === 'destino' ? REGIOES[c.regiao].cor : '#f2b632', color: '#fff', lineHeight: '14px' }}>{p.camping === i && '●'}</div>
              <div style={{ width: 30, margin: '4px auto 0' }}><Icone i={i} /></div>
              <div style={{ minHeight: 28, overflowWrap: 'anywhere' }}>{c.nome}</div>
              <div style={{ height: 18, display: 'grid', placeItems: 'center' }}>{p.em === pos && <motion.i layoutId="demo-pino" style={{ width: 13, height: 13, borderRadius: '50% 50% 50% 0', background: '#d8432a' }} />}</div>
            </div>
          );
        })}
      </div>
      <p style={{ textAlign: 'center', minHeight: 44 }}>{p.t}</p>
    </>
  );
}
