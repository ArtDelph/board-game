import { motion } from 'motion/react';
import { Resumo, usePasso } from './ExplicaResumo';
import { Icone, Imagem } from './games/masmorra/arte';
import './games/masmorra/masmorra.css';

export function MasmorraAnimado() {
  const k = usePasso(4);
  const pede = ['e', 'e', 'd'];
  const cobertos = [0, 2, 3, 3][k];
  return (
    <Resumo k={k} total={4} altura={150} cartoes={[
      ['⏱', 'Sem turnos', 'Todos jogam juntos contra o relógio de 5 minutos'],
      [<Icone s="e" />, 'Cobrir símbolos', 'As cartas de várias pessoas somam'],
      ['★', 'Habilidade', 'Descarte 3 cartas e use o poder do herói'],
    ]}
      legenda={['Virou um Esqueleto: pede duas espadas e um escudo.', 'Ana joga uma carta com duas espadas.', 'Beto joga o escudo. Tudo coberto!', 'O monstro cai e a próxima carta vira. Depois das portas, o chefe.'][k]}>
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 16 }}>
        <motion.div key={k === 3 ? 'prox' : 'porta'} className="mm-porta" initial={{ rotateY: 90 }} animate={{ rotateY: 0 }} style={{ width: 150, padding: 8 }}>
          <div style={{ width: 70 }}><Imagem nome={k === 3 ? 'porta-bardo' : 'porta-esqueleto'} /></div>
          <p className="mm-pede">{(k === 3 ? ['d', 'd'] : pede).map((s, i) => <span key={i} data-ok={(k < 3 && i < cobertos) || undefined}><Icone s={s} /></span>)}</p>
        </motion.div>
        <div style={{ display: 'grid', gap: 8, minWidth: 90 }}>
          {k > 0 && <motion.span key="a" initial={{ x: 30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} className="mm-simbolos">Ana <Icone s="e" /><Icone s="e" /></motion.span>}
          {k > 1 && <motion.span key="b" initial={{ x: 30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} className="mm-simbolos">Beto <Icone s="d" /></motion.span>}
        </div>
      </div>
    </Resumo>
  );
}
