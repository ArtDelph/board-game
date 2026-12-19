import { useState } from 'react';
import type { CartaId } from '../../../games/coup/content/cartas';
import { arte, tema } from './util';

interface Props {
  /** Minhas cartas ocultas (indice na mao + id). */
  minhas: { i: number; id: CartaId }[];
  corte: CartaId;
  /** Carta entregue pelo alvo (null = Desordem bloqueada). */
  tomada: CartaId | null;
  alvo: string;
  onConcluir: (trocaIndice: number | null, pegar: number, paraAlvo: number) => void;
}

/** Bufao - Desordem: ve a carta da Corte e a do alvo, troca uma delas por uma sua e devolve as outras. */
export function Desordem({ minhas, corte, tomada, alvo, onConcluir }: Props) {
  const { CartaFrente, Icone } = arte;
  const [pegar, setPegar] = useState<number | null>(null);
  const [minha, setMinha] = useState<number | null>(null);
  const [paraAlvo, setParaAlvo] = useState(1);
  const opcoes: CartaId[] = tomada ? [corte, tomada] : [corte];
  const trocando = pegar !== null && minha !== null;
  const depois = opcoes.map((c, k) => (trocando && k === pegar ? minhas.find((m) => m.i === minha)!.id : c));
  const pronto = (pegar === null) === (minha === null);
  return (
    <section className="coup-troca" aria-label="Desordem">
      <h3 className="coup-titulo">Desordem<span className="coup-titulo__aviso">Troque UMA carta (ou nenhuma)</span></h3>
      <p className="coup-aviso">1) Escolha a carta a pegar: da Corte{tomada ? ` ou de ${alvo}` : ''}. 2) Escolha qual das suas vai no lugar.</p>
      <div className="coup-cartas">
        {opcoes.map((id, k) => (
          <button key={k} type="button" className="coup-carta__btn" data-estado={pegar === k ? 'escolhida' : 'livre'} aria-pressed={pegar === k} aria-label={`${k === 0 ? 'Corte' : alvo}: ${tema.cartas[id].nome}`} onClick={() => setPegar(pegar === k ? null : k)}>
            <CartaFrente id={id} tamanho={84} tema={tema} />
            <small>{k === 0 ? 'Corte' : alvo}</small>
          </button>
        ))}
        <span aria-hidden="true">↔</span>
        {minhas.map((m) => (
          <button key={m.i} type="button" className="coup-carta__btn" data-estado={minha === m.i ? 'escolhida' : 'livre'} aria-pressed={minha === m.i} aria-label={`Sua carta: ${tema.cartas[m.id].nome}`} onClick={() => setMinha(minha === m.i ? null : m.i)}>
            <CartaFrente id={m.id} tamanho={84} tema={tema} />
            <small>Sua</small>
          </button>
        ))}
      </div>
      {tomada && (
        <>
          <p className="coup-aviso">3) Devolver a {alvo} (a outra vai para a Corte):</p>
          <div className="coup-cartas">
            {depois.map((id, k) => (
              <button key={k} type="button" className="coup-carta__btn" data-estado={paraAlvo === k ? 'escolhida' : 'livre'} aria-pressed={paraAlvo === k} onClick={() => setParaAlvo(k)}>
                <CartaFrente id={id} tamanho={64} tema={tema} />
              </button>
            ))}
          </div>
        </>
      )}
      <button type="button" className="coup-resp coup-resp--confirmar" disabled={!pronto} onClick={() => onConcluir(trocando ? minha : null, pegar ?? 0, paraAlvo)}>
        <Icone id="confirmar" />
        <span>Confirmar</span>
      </button>
    </section>
  );
}
