import { motion } from 'motion/react';
import { Resumo, usePasso } from './ExplicaResumo';
import { Cesto } from './games/balaio/Cesto';
import { Dado } from './games/balaio/Dado';
import './games/balaio/balaio.css';

const CENAS: [number[], number, string][] = [
  [[1, 2, 0, 1, 3], 7, 'Rolou: 7 frutas no balaio e 1 podre. Sobram 4 dados.'],
  [[2, 0, 1, 1], 11, 'Arriscou: agora são 11 frutas e 2 podres.'],
  [[1, 0, 2], 0, 'Terceiro podre: o balaio tomba e as 11 frutas se perdem!'],
  [[1, 2, 0, 1, 3], 7, 'Quem para em 7 e toca em Guardar fica com os 7 pontos.'],
];

export function BalaioAnimado() {
  const k = usePasso(CENAS.length, 3400);
  const [dados, frutas, legenda] = CENAS[k];
  return (
    <Resumo k={k} total={CENAS.length} legenda={legenda} altura={176} cartoes={[
      [<Dado key="d" v={3} />, 'Colher', 'Role os dados: as frutas vão para o balaio, em risco.'],
      [<Cesto key="c" frutas={18} />, 'Guardar', 'Some as frutas ao seu placar e passe a vez.'],
      [<Dado key="p" v={0} />, '3 podres', 'O balaio tomba: perde o que não guardou.'],
    ]}>
      <ul className="bl-dados">{dados.map((v, i) => <motion.li key={`${k}-${i}`} initial={{ rotate: -90, scale: 0.5, opacity: 0 }} animate={{ rotate: 0, scale: 1, opacity: 1 }} transition={{ delay: i * 0.08 }}><Dado v={v} /></motion.li>)}</ul>
      <Cesto frutas={frutas} tombado={k === 2} />
    </Resumo>
  );
}
