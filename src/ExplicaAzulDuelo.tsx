import { motion, MotionConfig } from 'motion/react';
import { Resumo, usePasso } from './ExplicaResumo';
import { Ficha, Marca, Peca, Vaga } from './games/azulduelo/Pecas';

const Fila = ({ itens, z = 34 }: { itens: React.ReactNode[]; z?: number }) => (
  <div style={{ display: 'flex', gap: 3, justifyContent: 'center' }}>
    {itens.map((c, i) => <span key={i} style={{ width: z, height: z }}>{c}</span>)}
  </div>
);
const p = (c: number) => <Peca cor={c} />;

const CENAS = [
  { legenda: 'Primeiro, uma placa no domo: são casas com cor, coringa ou medalhão.', corpo: <Fila itens={[<Vaga tipo={0} />, <Vaga tipo={2} />, <Vaga tipo={5} />, <Vaga tipo={6} />]} /> },
  { legenda: 'No sol, pegue todos de uma cor. O resto vira uma pilha na lua.', corpo: <Fila itens={[p(0), p(0), p(1), p(2)]} /> },
  { legenda: 'Linha completa: um ladrilho sobe para a casa da mesma cor.', corpo: <Fila itens={[p(0), p(0), p(0)]} /> },
  { legenda: 'Faltou um? Duas fichas com a cor completam a linha.', corpo: <Fila itens={[p(0), p(0), <Ficha id={0} />, <Ficha id={1} />]} /> },
  { legenda: 'Três casas cheias numa placa especial: o medalhão entra e pontua.', corpo: <Fila itens={[p(0), p(2), p(1), p(5)]} /> },
];

export function AzulDueloAnimado() {
  const k = usePasso(CENAS.length, 3200);
  const icone = (e: React.ReactNode) => <span style={{ display: 'block', width: 46, height: 46 }}>{e}</span>;
  return (
    <MotionConfig reducedMotion="user">
      <Resumo k={k} total={CENAS.length} legenda={CENAS[k].legenda} altura={60} cartoes={[
        [icone(<Peca cor={1} />), 'Pegar', 'Placa, ladrilhos do sol ou da lua, ou uma ficha.'],
        [<Fila itens={[p(2), p(2)]} z={26} />, 'Preparar', 'Uma linha por vez; o que sobra quebra.'],
        [icone(<Marca />), 'Assentar', 'No fim da rodada o domo pontua.'],
      ]}>
        <motion.div key={k} initial={{ y: -14, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>{CENAS[k].corpo}</motion.div>
      </Resumo>
    </MotionConfig>
  );
}
