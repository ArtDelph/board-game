import { Passos, usePasso } from './ExplicaResumo';
import { Rojao } from './games/pavio/Rojao';
import './games/pavio/pavio.css';

const CENAS: [string, string, string][] = [
  ['ca', 'casaco', 'Escreveu uma palavra com o trecho: o rojão passa.'],
  ['ra', 'janela', 'Sem o trecho, não vale. Tente outra!'],
  ['ra', 'parede', 'Trecho novo para cada pessoa, mas o pavio é o mesmo.'],
  ['pe', 'BUM!', 'Estourou na mão: perde 1 vida.'],
];

export function PavioAnimado() {
  const k = usePasso(CENAS.length, 3000);
  const [trecho, palavra, legenda] = CENAS[k];
  return (
    <div className="pv-centro" style={{ margin: '0 auto', textAlign: 'center' }}>
      <Rojao aceso={palavra !== 'BUM!'} />
      <p className="pv-trecho" style={{ margin: 0 }} aria-hidden="true">{trecho}</p>
      <p className="pv-digitado" style={{ margin: 0 }} aria-hidden="true">{palavra}</p>
      <p style={{ minHeight: 44, margin: 0 }}>{legenda}</p>
      <Passos k={k} total={CENAS.length} />
    </div>
  );
}
