import { motion, MotionConfig } from 'motion/react';
import { Resumo, usePasso } from './ExplicaResumo';
import { Face, Moeda } from './games/duelo/Pecas';
import { carta } from '../games/duelo/cartas';
import './games/duelo/duelo.css';

const Mini = ({ id }: { id: string }) => <span className="du-carta" data-cor={carta[id].cor} style={{ width: 82 }}><Face id={id} /></span>;

const CENAS = [
  { legenda: 'Só dá para pegar carta que não tem outra por cima.', ids: ['lenha', 'teatro'] },
  { legenda: 'Construa pagando os recursos; o que faltar, compre com moedas.', ids: ['banhos'] },
  { legenda: 'Com o elo, a carta da era seguinte sai de graça.', ids: ['banhos', 'aqueduto'] },
  { legenda: 'Escudos empurram o peão até a capital rival.', ids: ['atalaia', 'muralha'] },
  { legenda: 'Dois símbolos iguais valem uma descoberta; seis diferentes, a vitória.', ids: ['escriba', 'biblioteca'] },
];

export function DueloAnimado() {
  const k = usePasso(CENAS.length, 3400);
  return (
    <MotionConfig reducedMotion="user">
      <Resumo k={k} total={CENAS.length} legenda={CENAS[k].legenda} altura={104} cartoes={[
        [<Mini id="pedreira" />, 'Construir', 'Pague e ponha a carta na sua cidade.'],
        [<span style={{ fontSize: 34 }}><Moeda n={2} /></span>, 'Descartar', 'Receba 2 moedas, mais 1 por carta de Comércio.'],
        [<span style={{ fontSize: 34 }} aria-hidden="true">🏛</span>, 'Maravilha', 'Use a carta para erguer uma das suas 4.'],
      ]}>
        <motion.div key={k} initial={{ y: -14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
          {CENAS[k].ids.map((id) => <Mini key={id} id={id} />)}
        </motion.div>
      </Resumo>
    </MotionConfig>
  );
}
