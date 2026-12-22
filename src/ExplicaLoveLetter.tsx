import { motion, useReducedMotion } from 'motion/react';
import { CARTAS, IDS, copias } from '../games/loveletter/cartas';
import { arte, verso } from './games/loveletter/arte';

const LOOP = { duration: 4, repeat: Infinity, ease: 'easeInOut' as const };
const img = { width: 54, borderRadius: 6, boxShadow: '0 2px 0 #1b225050' } as const;
const palco = { display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 10, minHeight: 100 } as const;

function Demo() {
  const red = useReducedMotion();
  const anima = (a: Record<string, number[]>) => (red ? undefined : a);
  const passos = [
    { t: 'Compre', p: 'Na sua vez, você junta uma carta nova à da mão.', c: (<><img src={verso} alt="" style={img} /><motion.img src={verso} alt="" style={img} animate={anima({ x: [-64, -64, 0, 0, -64], opacity: [0, 1, 1, 1, 0] })} transition={LOOP} /></>) },
    { t: 'Jogue uma', p: 'Descarte uma das duas e aplique o efeito.', c: (<><img src={arte('princesa')} alt="" style={img} /><motion.img src={arte('guarda')} alt="" style={img} animate={anima({ y: [0, 0, -16, -16, 0], rotate: [0, 0, 10, 10, 0] })} transition={LOOP} /></>) },
    { t: 'Acerte e elimine', p: 'Guarda diz 5: se o alvo tem o Príncipe, ele sai da rodada.', c: (<><img src={arte('guarda')} alt="" style={img} /><b style={{ fontSize: 22 }}>5?</b><motion.img src={arte('principe')} alt="" style={img} animate={anima({ opacity: [1, 1, 0.35, 0.35, 1], rotate: [0, 0, 80, 80, 0] })} transition={LOOP} /></>) },
  ];
  return (
    <div className="pp-grade">
      {passos.map((x, i) => (
        <article key={x.t} className="pp-card">
          <div className="pp-topo"><div><h4>{x.t}</h4><small>passo {i + 1}</small></div></div>
          <div className="pp-palco" style={palco} aria-hidden="true">{x.c}</div>
          <p>{x.p}</p>
        </article>
      ))}
    </div>
  );
}

/** Demo animada + cartoes de todas as cartas. */
export function LoveLetterAnimado() {
  return (
    <>
      <Demo />
      {([[4, 'Cartas para 2 a 4 jogadores'], [8, 'Cartas para 5 a 8 jogadores']] as const).map(([n, titulo]) => (
        <details key={n} open={n === 4} style={{ margin: '10px 0' }}>
          <summary style={{ cursor: 'pointer', fontWeight: 700 }}>{titulo}</summary>
          <ul style={{ listStyle: 'none', padding: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: 8 }}>
            {IDS.filter((id) => copias(id, n) > 0).map((id) => (
              <li key={id} style={{ display: 'flex', gap: 10, padding: 8, border: '2px solid #1b2250', borderRadius: 10, background: '#fffaf0', fontSize: 13 }}>
                <img src={arte(id, n > 4)} alt="" loading="lazy" style={{ ...img, alignSelf: 'flex-start' }} />
                <span><b>{CARTAS[id].valor} · {CARTAS[id].nome}</b> ×{copias(id, n)}<br />{CARTAS[id].texto}</span>
              </li>
            ))}
          </ul>
        </details>
      ))}
    </>
  );
}
