import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { CASAS } from '../games/imobiliaria/casas';
import { Dado, Desenho, Peao } from './games/imobiliaria/Desenhos';
import { corDaCasa } from './games/imobiliaria/Trocas';

const RESUMO: [string, string][] = [
  ['1. Role e ande', 'Passar pela Partida rende R$ 200.'],
  ['2. Compre ou pague', 'Sem dono: compre ou leiloe. Com dono: pague o aluguel.'],
  ['3. Construa', 'Feche uma cor e erga casas e hotéis.'],
];
/** Casas mostradas na demo e, por passo, onde esta o peao e o que mudou. */
const TRILHA = [35, 36, 37, 38, 39];
const PASSOS = [
  { t: 'Você tira 1 e 1 e anda duas casas.', em: 37, dados: [1, 1], donos: [] as number[], obras: 0 },
  { t: 'Copacabana está sem dono: você compra por R$ 350.', em: 37, dados: [1, 1], donos: [37], obras: 0 },
  { t: 'Dados iguais jogam de novo. Você chega ao Cristo Redentor e fecha a cor!', em: 39, dados: [1, 1], donos: [37, 39], obras: 0 },
  { t: 'Com a cor completa, construa casas por igual e cobre bem mais.', em: 39, dados: [1, 1], donos: [37, 39], obras: 1 },
];

export function ImobiliariaAnimado() {
  const [k, setK] = useState(0);
  useEffect(() => { const id = setInterval(() => setK((x) => (x + 1) % PASSOS.length), 3000); return () => clearInterval(id); }, []);
  const p = PASSOS[k];
  return (
    <>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
        {RESUMO.map(([t, d]) => <div key={t} style={{ flex: '1 1 150px', border: '2px solid #1b2250', borderRadius: 12, padding: 10, background: '#fffaf0', textAlign: 'center' }}><strong>{t}</strong><br /><small>{d}</small></div>)}
      </div>
      <div style={{ textAlign: 'center' }}>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'center', height: 34 }}>{p.dados.map((n, i) => <span key={i} style={{ width: 32 }}><Dado n={n} /></span>)}</div>
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${TRILHA.length}, minmax(0, 76px))`, gap: 3, justifyContent: 'center', margin: '8px 0' }}>
          {TRILHA.map((i) => (
            <div key={i}>
              <div style={{ border: '2px solid #1b2250', borderRadius: 8, overflow: 'hidden', background: '#fffaf0', boxShadow: p.donos.includes(i) ? '0 0 0 3px #d8432a' : undefined }}>
                <div style={{ height: 14, background: CASAS[i].tipo === 'lugar' ? corDaCasa(i) : 'transparent', display: 'grid', placeItems: 'center' }}>
                  {p.obras > 0 && p.donos.includes(i) && <motion.i initial={{ scale: 0 }} animate={{ scale: 1 }} style={{ width: 9, height: 9, background: '#fff', border: '1px solid #1b2250' }} />}
                </div>
                <div style={{ height: 46, display: 'grid', placeItems: 'center' }}><span style={{ width: 40 }}><Desenho casa={i} /></span></div>
              </div>
              <div style={{ height: 28, display: 'grid', placeItems: 'center' }}>{p.em === i && <motion.span layoutId="im-demo-peao" style={{ width: 26, display: 'block' }}><Peao p="0" /></motion.span>}</div>
            </div>
          ))}
        </div>
        <p style={{ minHeight: '3em', margin: 0 }}>{p.t}</p>
      </div>
    </>
  );
}
