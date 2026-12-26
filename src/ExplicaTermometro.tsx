import { Resumo, usePasso } from './ExplicaResumo';
import { Termometro } from './games/termometro/Termometro';

const ESCALA: [string, string] = ['Comida leve', 'Derruba no sofá'];
const CENAS: { dica: string; valor: number | null; alvo: number | null; texto: string }[] = [
  { dica: '?', valor: null, alvo: 78, texto: 'Só quem dá a dica vê o ponto secreto.' },
  { dica: '“Lasanha da vó”', valor: 50, alvo: null, texto: 'A dica é dada. A equipe vê só os extremos.' },
  { dica: '“Lasanha da vó”', valor: 72, alvo: null, texto: 'A equipe arrasta o ponteiro e trava. A rival aposta o lado.' },
  { dica: '“Lasanha da vó”', valor: 72, alvo: 78, texto: 'Revelado: 6 de distância vale 3 pontos.' },
];

export function TermometroAnimado() {
  const k = usePasso(CENAS.length, 3500);
  const c = CENAS[k];
  return (
    <Resumo k={k} total={CENAS.length} legenda={c.texto} altura={130} cartoes={[
      [<b key="a" style={{ fontSize: '2.2rem' }}>◎</b>, 'Ver o ponto', 'Uma pessoa vê onde está o alvo na escala.'],
      [<b key="b" style={{ fontSize: '1.3rem' }}>“...”</b>, 'Dar a dica', 'Algo que caiba exatamente naquele ponto.'],
      [<b key="c" style={{ fontSize: '2.2rem' }}>↔</b>, 'Marcar', 'Quanto mais perto, mais pontos: 5, 3 ou 1.'],
    ]}>
      <div className="tm-demo">
        <b>{c.dica}</b>
        <Termometro escala={ESCALA} valor={c.valor} alvo={c.alvo} />
      </div>
    </Resumo>
  );
}
