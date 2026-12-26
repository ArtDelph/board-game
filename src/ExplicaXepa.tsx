import { motion, MotionConfig } from 'motion/react';
import { Resumo, usePasso } from './ExplicaResumo';
import { Carta, Ficha, FreguesCartao } from './games/xepa/Carta';
import './games/xepa/xepa.css';
import { CARTAS } from '../games/xepa/cartas';

// Banca de tomate que custa 3 couves e 2 peixes.
const alvo = CARTAS.findIndex((c) => c.nivel === 0 && c.bem === 0 && c.custo[2] === 3 && c.custo[4] === 2);
const couve = CARTAS.findIndex((c) => c.bem === 2);
const fichas = (...l: [number, number][]) => l.map(([b, n], i) => <Ficha key={i} b={b} n={n} />);
const carta = (id: number) => <span style={{ display: 'grid', width: 72 }}><Carta id={id} /></span>;
const CENAS = [
  { legenda: 'Pegue até 3 fichas diferentes...', corpo: fichas([0, 1], [2, 1], [4, 1]) },
  { legenda: '...ou 2 iguais, se a pilha tiver 4 ou mais.', corpo: fichas([2, 2]) },
  { legenda: 'Compre uma carta pagando o custo com fichas.', corpo: <>{fichas([2, 3], [4, 2])}{carta(alvo)}</> },
  { legenda: 'A carta dá desconto para sempre: com 1 de couve, esta pede uma couve a menos.', corpo: <>{carta(couve)}{fichas([2, 2], [4, 2])}{carta(alvo)}</> },
  { legenda: 'Junte descontos e um freguês vem sozinho: +3 pontos.', corpo: <FreguesCartao id={0} /> },
];

export function XepaAnimado() {
  const k = usePasso(CENAS.length, 3400);
  return (
    <MotionConfig reducedMotion="user">
      <Resumo k={k} total={CENAS.length} legenda={CENAS[k].legenda} altura={110} cartoes={[
        [<>{fichas([0, 1], [1, 1])}</>, 'Fichas', 'Uma ação por vez: fichas, reserva ou compra.'],
        [<Ficha b={2} n={1} />, 'Bancas', 'Dão pontos e desconto permanente.'],
        [<Ficha b={5} n={1} />, 'Fiado', 'Ganhe ao reservar (se ainda houver na pilha): vale qualquer mercadoria.'],
      ]}>
        <motion.div key={k} className="xp-reservas" initial={{ y: -16, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>{CENAS[k].corpo}</motion.div>
      </Resumo>
    </MotionConfig>
  );
}
