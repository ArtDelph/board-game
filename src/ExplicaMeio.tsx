import { motion } from 'motion/react';
import { Resumo, usePasso } from './ExplicaResumo';
import { Carta } from './games/meio/Carta';

const CENAS: [string[], string][] = [
  [['m0-5-a'], 'Você planta um tomate 5 no canteiro da direita.'],
  [['m0-5-a', 'p-touceira-0'], 'O vizinho revela junto: um pedido de 4 mudas da mesma cor.'],
  [['m0-5-a', 'p-touceira-0', 'm0-2-a', 'm0-8-a', 'm0-1-b'], 'Os turnos seguem e o canteiro enche de tomates.'],
  [['p-touceira-0', 'm0-5-a', 'm0-2-a', 'm0-8-a', 'm0-1-b'], 'No fim, pedido cumprido: +2 pontos para os DOIS vizinhos.'],
];

export function MeioAnimado() {
  const k = usePasso(CENAS.length, 3400);
  const [cartas, legenda] = CENAS[k];
  return (
    <Resumo k={k} total={CENAS.length} legenda={legenda} altura={200} cartoes={[
      [<b key="t">13</b>, 'Sua mão', '9 mudas e 4 pedidos.'],
      [<b key="l">←→</b>, 'Seu turno', 'Escolha carta e lado; todos revelam juntos.'],
      [<b key="p">2×</b>, 'Pontos', 'Pedido cumprido pontua os dois donos do canteiro.'],
    ]}>
      <div className="mm-palco">
        {cartas.map((c) => <motion.span key={c} layout style={{ display: 'flex' }} initial={{ y: -16, opacity: 0 }} animate={{ y: 0, opacity: 1 }}><Carta id={c} /></motion.span>)}
      </div>
    </Resumo>
  );
}
