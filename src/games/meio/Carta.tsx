import { CORES, ehPedido, muda, pedido } from '../../../games/meio/cartas';
import './meio.css';

export const rotulo = (id: string) => {
  if (ehPedido(id)) { const d = pedido(id); return `Pedido ${d.nome}, ${d.pontos} ${d.pontos === 1 ? 'ponto' : 'pontos'}: ${d.texto}`; }
  const m = muda(id);
  return `${CORES[m.c].nome} ${m.v}`;
};

export function Carta({ id }: { id: string }) {
  if (ehPedido(id)) {
    const d = pedido(id);
    return (
      <span className="mm-carta mm-pedido">
        <b>{d.pontos} pt{d.pontos > 1 ? 's' : ''}</b>
        <strong>{d.nome}</strong>
        <small>{d.texto}</small>
      </span>
    );
  }
  const m = muda(id);
  return (
    <span className="mm-carta mm-muda" data-cor={m.c}>
      <b>{m.v}</b>
      <i aria-hidden="true">{CORES[m.c].simbolo}</i>
      <small>{CORES[m.c].nome}</small>
    </span>
  );
}
