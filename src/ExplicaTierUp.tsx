import { Resumo, usePasso } from './ExplicaResumo';
import './games/tierup/tierup.css';

const CENAS = [
  'Tema: sabores de pizza. Em segredo, você tirou S e escreve "calabresa".',
  'Outra pessoa põe a sua resposta na tier list.',
  'No debate, todos podem mexer: alguém sobe um nível.',
  'Revelou: estava no nível certo. Ponto para o grupo!',
];

export function TierUpAnimado() {
  const k = usePasso(CENAS.length, 3200);
  const onde = k < 1 ? null : k === 1 ? 'A' : 'S';
  return (
    <Resumo k={k} total={CENAS.length} legenda={CENAS[k]} cartoes={[
      [<b style={{ font: '800 2rem Fraunces, serif' }}>S–F</b>, 'Nível secreto', 'Escreva algo do tema que combine com ele.'],
      [<b style={{ font: '800 2rem Fraunces, serif' }}>▲▼</b>, 'Debate livre', 'Todos sobem ou descem as respostas dos outros.'],
      [<b style={{ font: '800 2rem Fraunces, serif' }}>+1</b>, 'Acerto', 'Cada resposta no nível certo vale 1 ponto.'],
    ]}>
      <ol className="tu-lista" aria-hidden="true" style={{ maxWidth: 320 }}>
        {(['S', 'A'] as const).map((n) => (
          <li key={n} data-nivel={n}><b>{n}</b><ul>{onde === n && <li data-ok={k === 3 ? 'true' : undefined}><span><strong>calabresa</strong></span></li>}</ul></li>
        ))}
      </ol>
    </Resumo>
  );
}
