import type { CartaId } from '../../../games/coup/content/cartas';
import { arte, tema } from './util';

interface Props {
  carta: CartaId | null;
  alvo: string;
  onDecidir: (trocar: boolean) => void;
}

/** Inquisidor: so quem examina ve a carta entregue; decide devolver ou forcar a troca. */
export function Examinar({ carta, alvo, onDecidir }: Props) {
  const { CartaFrente, Icone } = arte;
  return (
    <section className="coup-troca" aria-label="Examinar">
      <h3 className="coup-titulo">
        Examinar
        <span className="coup-titulo__aviso">Carta de {alvo}</span>
      </h3>
      <div className="coup-cartas">{carta && <CartaFrente id={carta} tamanho={96} tema={tema} />}</div>
      <div className="coup-resposta__btns" role="group">
        <button type="button" className="coup-resp coup-resp--passar" onClick={() => onDecidir(false)}>
          <Icone id="passar" />
          <span>Devolver<small>Ela fica com {alvo}</small></span>
        </button>
        <button type="button" className="coup-resp coup-resp--contestar" onClick={() => onDecidir(true)}>
          <Icone id="trocar" />
          <span>Forçar troca<small>{alvo} compra outra da Corte</small></span>
        </button>
      </div>
    </section>
  );
}
