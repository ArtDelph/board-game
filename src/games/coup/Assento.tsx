import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Jogador } from '../../../games/coup/game';
import { CameraSlot } from './CameraSlot';
import { Ampliar } from '../../Ampliar';
import { descCarta } from './descCartas';
import { arte, tema, vivo } from './util';
import { img } from '../../../assets/coup/CartaFoto';

const imgRel = (r: string) => img(`religiao-${r}`);

interface Props {
  id: string;
  nome: string;
  j: Jogador;
  atual: boolean;
  aguardando: boolean;
  eu?: boolean;
  tamanho?: number;
  /** Clicar numa carta oculta minha (perder influencia). */
  onCarta?: (indice: number) => void;
  /** Video ao vivo (LiveKit) para o CameraSlot; opcional. */
  stream?: MediaStream | null;
  camera?: ReactNode;
  /** Variante A Reforma. */
  religiao?: 'catolico' | 'protestante';
}

export function Assento({ id, nome, j, atual, aguardando, eu, tamanho = 64, onCarta, stream, camera, religiao }: Props) {
  const { CartaFrente, CartaVerso, Moeda } = arte;
  const morto = !vivo(j);
  // Animacoes so reagem a mudancas do estado; nunca o originam.
  const estados = j.cartas.map((c) => (c.revelada ? 'revelada' : c.id ? 'minha' : 'virada'));
  const prevEstados = useRef<string[] | null>(null);
  const prevMoedas = useRef<number | null>(null);
  const [delta, setDelta] = useState<{ v: number; k: number } | null>(null);
  // Direcao da ultima variacao de moedas (so p/ o tom da animacao do numero).
  const dirMoedas = useRef<'ganha' | 'perde' | undefined>(undefined);
  if (prevMoedas.current !== null && prevMoedas.current !== j.moedas) dirMoedas.current = j.moedas > prevMoedas.current ? 'ganha' : 'perde';
  const antes = prevEstados.current;
  useEffect(() => {
    prevEstados.current = estados;
  });
  useEffect(() => {
    const p = prevMoedas.current;
    prevMoedas.current = j.moedas;
    if (p !== null && p !== j.moedas) setDelta((d) => ({ v: j.moedas - p, k: (d?.k ?? 0) + 1 }));
  }, [j.moedas]);
  const cls = ['coup-assento', atual && 'coup-assento--atual', aguardando && 'coup-assento--aguardando', morto && 'coup-assento--eliminado', eu && 'coup-assento--eu']
    .filter(Boolean)
    .join(' ');
  return (
    <section className={cls} data-jogador={id} aria-label={`${nome}${eu ? ' (você)' : ''}${morto ? ', eliminado' : ''}${atual ? ', na vez' : ''}`}>
      {atual && <span className="coup-vez" aria-hidden="true">{eu ? 'Sua vez' : 'Na vez'}</span>}
      <div className="coup-assento__id">
        <CameraSlot id={id} nome={nome} stream={stream} eu={eu}>{camera}</CameraSlot>
        <h3 className="coup-assento__nome">
          {nome}
          {morto && <span className="coup-selo"> eliminado</span>}
          {religiao && imgRel(religiao) && <img className="coup-relig" src={imgRel(religiao)} alt={religiao === 'catolico' ? 'Católico' : 'Protestante'} title={religiao === 'catolico' ? 'Católico' : 'Protestante'} />}
        </h3>
      </div>
      <div className="coup-cartas">
        {j.cartas.map((c, i) => {
          const estado = estados[i];
          const virou = !!antes && antes[i] !== undefined && antes[i] !== estado;
          const clicavel = !!onCarta && !c.revelada;
          const arteCarta = c.id ? <CartaFrente id={c.id} tamanho={tamanho} tema={tema} /> : <CartaVerso tamanho={tamanho} />;
          return (
            <div key={i} className="coup-carta" data-estado={estado} data-indice={i} style={{ ['--i' as string]: i }}>
              <div key={`${estado}-${c.id ?? ''}`} className={virou ? 'coup-carta__face coup-carta__face--vira' : 'coup-carta__face'}>
              {clicavel ? (
                <button type="button" className="coup-carta__btn" onClick={() => onCarta(i)} aria-label={`Escolher carta: ${c.id ? tema.cartas[c.id].nome : 'carta'}`}>
                  {arteCarta}
                </button>
              ) : c.id ? (
                <Ampliar titulo={tema.cartas[c.id].nome} miniatura={arteCarta} descricao={<><p><strong>Ação:</strong> {descCarta[c.id].acao}</p><p><strong>Bloqueio:</strong> {descCarta[c.id].bloqueia}</p></>}>
                  <CartaFrente id={c.id} tamanho={300} tema={tema} />
                </Ampliar>
              ) : (
                arteCarta
              )}
              </div>
            </div>
          );
        })}
      </div>
      <div className="coup-moedas" data-moedas={j.moedas} aria-label={`${j.moedas} moedas`}>
        <Moeda tamanho={22} />
        <span key={j.moedas} className="coup-moedas__n" data-dir={dirMoedas.current}>{j.moedas}</span>
        {delta && (
          <span key={delta.k} className="coup-delta" data-dir={delta.v > 0 ? 'ganha' : 'perde'} aria-hidden="true" onAnimationEnd={() => setDelta(null)}>
            {delta.v > 0 ? '+' : '−'}{Math.abs(delta.v)}
          </span>
        )}
      </div>
    </section>
  );
}
