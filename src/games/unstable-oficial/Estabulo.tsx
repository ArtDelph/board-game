import { useState } from 'react';
import type { UnstableOficialState } from '../../../games/unstable-oficial/game';
import { contaCriaturas } from '../../../games/unstable-oficial/game';
import { def, ehCriatura } from '../../../games/unstable-oficial/cartas';
import { Carta } from './Carta';

interface Props {
  p: string;
  nome: string;
  G: UnstableOficialState;
  eu: boolean;
  vez: boolean;
  /** cartas deste estabulo clicaveis na escolha pendente */
  opcoes?: string[];
  onOpcao?: (id: string) => void;
  /** efeitos de inicio usaveis (meu estabulo; em outro so Upgrade compartilhado por Cupcakes for Everyone) */
  inicio?: string[];
  onInicio?: (id: string) => void;
  /** aceita soltar/clicar para jogar a carta selecionada/arrastada aqui */
  destino?: boolean;
  onDestino?: () => void;
  onSoltar?: (id: string) => void;
  selos?: string[];
}

/** Estabulo de um jogador: Criaturas / Melhorias / Maldicoes, contador X/meta e mao. */
export function Estabulo({ p, nome, G, eu, vez, opcoes = [], onOpcao, inicio = [], onInicio, destino, onDestino, onSoltar, selos = [] }: Props) {
  const [sobre, setSobre] = useState(false);
  const cartas = G.estabulos[p];
  const unis = cartas.filter((id) => ehCriatura(def(id).tipo));
  const ups = cartas.filter((id) => def(id).tipo === 'upgrade');
  const downs = cartas.filter((id) => def(id).tipo === 'downgrade');
  const n = contaCriaturas(G, p);
  const mao = G.maos[p];
  const maoAberta = !eu && mao.some((c) => c !== '?');

  const fila = (lista: string[], rot: string, tipo: string) => (
    <div className="uo-fila" data-fila={tipo}>
      <span className="uo-fila__rot">{rot}</span>
      <div className="uo-fila__cartas">
        {lista.length ? lista.map((id) => {
          const op = opcoes.includes(id);
          const ini = inicio.includes(id);
          return (
            <Carta key={id} id={id} zona="estabulo" opcao={op || ini}
              onClick={op && onOpcao ? () => onOpcao(id) : ini && onInicio ? () => onInicio(id) : undefined}
              dica={op ? 'Escolher esta carta' : ini ? 'Usar o efeito de início de turno' : undefined} />
          );
        }) : <span className="uo-vazio">—</span>}
      </div>
    </div>
  );

  return (
    <section className="uo-estabulo" data-estabulo={p} data-eu={eu || undefined} data-vez={vez || undefined}
      data-destino={destino || undefined} data-sobre={(destino && sobre) || undefined} aria-label={`Estábulo de ${nome}`}
      onDragOver={destino && onSoltar ? (e) => { e.preventDefault(); setSobre(true); } : undefined}
      onDragLeave={() => setSobre(false)}
      onDrop={destino && onSoltar ? (e) => { e.preventDefault(); setSobre(false); const id = e.dataTransfer.getData('text/plain'); if (id) onSoltar(id); } : undefined}>
      <header className="uo-estabulo__cab">
        <strong>{eu ? `${nome} (você)` : nome}</strong>
        <span className="uo-contador" data-n={n} data-meta={G.meta} aria-label={`${n} de ${G.meta} criaturas`}>{n}/{G.meta}</span>
        <span className="uo-maoqtd" data-n={mao.length}>{mao.length} na mão</span>
      </header>
      {(vez || selos.length > 0) && (
        <div className="uo-selos">
          {vez && <span className="uo-selo uo-selo--vez">Vez</span>}
          {selos.map((s) => <span key={s} className="uo-selo">{s}</span>)}
        </div>
      )}
      {fila(unis, 'Criaturas', 'criaturas')}
      {(ups.length > 0 || downs.length > 0 || eu) && (
        <div className="uo-filas2">
          {fila(ups, 'Melhorias', 'upgrades')}
          {fila(downs, 'Maldições', 'downgrades')}
        </div>
      )}
      {maoAberta && (
        <div className="uo-fila" data-fila="mao-aberta">
          <span className="uo-fila__rot">Mão aberta</span>
          <div className="uo-fila__cartas">{mao.map((id, i) => <Carta key={`${id}-${i}`} id={id} zona="mao" />)}</div>
        </div>
      )}
      {destino && onDestino && (
        <button type="button" className="uo-btn uo-estabulo__alvo" onClick={onDestino} data-dica="Jogar a carta selecionada neste estábulo">
          Jogar aqui
        </button>
      )}
    </section>
  );
}
