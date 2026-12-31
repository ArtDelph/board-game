import { EXPANSOES } from '../../../games/bang/game';
import './opcoes.css';

/** Expansoes na ficha da sala (o setup do jogo valida). */
export function OpcoesBang({ n, valor, mudar }: { n: number; valor: string[]; mudar: (v: string[]) => void }) {
  const trocar = (id: string) => mudar(valor.includes(id) ? valor.filter((x) => x !== id) : [...valor, id]);
  return (
    <fieldset>
      <legend>Expansões</legend>
      <div className="bgop">
        {EXPANSOES.map((e) => (
          <button key={e.id} type="button" aria-pressed={valor.includes(e.id)} onClick={() => trocar(e.id)}>
            <b>{e.nome}</b><small>{e.base} · {e.texto}</small>
          </button>
        ))}
      </div>
      {n === 3 && <p>Com 3 jogadores os eventos e os Pistoleiros Sombra não entram.</p>}
    </fieldset>
  );
}
