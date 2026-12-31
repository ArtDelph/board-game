import { useState } from 'react';
import { qtd, tem, type Estado, type Mao } from '../../../games/catan/estado';
import { taxa, trocaValida } from '../../../games/catan/regras';
import { Icone } from './arte';
import { Seletor, limpar } from './Seletor';

type Moves = Record<string, (...a: unknown[]) => void>;

export const Lista = ({ m }: { m: Mao }) => <>{Object.entries(m).filter(([, n]) => n).map(([r, n]) => <span key={r} className="ct-par">{n}<Icone r={r} s={18} /></span>)}</>;

/** Troca com a reserva/portos e oferta aos outros (na vez de quem age). */
export function Trocas({ G, eu, moves, chaves, nome }: { G: Estado; eu: string; moves: Moves; chaves: readonly string[]; nome: (p: string) => string }) {
  const [dar, setDar] = useState<Mao>({});
  const [quer, setQuer] = useState<Mao>({});
  const mao = G.jog[eu].res;
  const [d, q] = [limpar(dar), limpar(quer)];
  const banco = Object.keys(d).length === 1 && Object.keys(q).length === 1 && qtd(q) === 1 && d[Object.keys(d)[0]] === taxa(G, eu, Object.keys(d)[0]) && !q[Object.keys(d)[0]] && tem(mao, d);
  const o = G.oferta;
  return (
    <div className="ct-troca">
      <p className="ct-mudo">Taxa com a reserva: {chaves.map((r) => <span key={r} className="ct-par"><Icone r={r} s={16} />{taxa(G, eu, r)}:1</span>)}</p>
      <Seletor rotulo="Eu dou" chaves={chaves} valor={dar} mudar={setDar} max={mao} />
      <Seletor rotulo="Eu quero" chaves={chaves} valor={quer} mudar={setQuer} />
      <div className="ct-botoes">
        <button type="button" className="ft-btn" disabled={!banco} onClick={() => { moves.trocarBanco(Object.keys(d)[0], Object.keys(q)[0]); setDar({}); setQuer({}); }}>Trocar com a reserva</button>
        {!G.par && <button type="button" className="ft-btn" disabled={!trocaValida(d, q) || !tem(mao, d)} onClick={() => moves.ofertar(d, q)}>Oferecer à mesa</button>}
        {o && <button type="button" className="ft-btn ft-btn--sec" onClick={() => moves.cancelarOferta()}>Retirar oferta</button>}
      </div>
      {o && (
        <ul className="ct-respostas">
          <li>Sua oferta: <Lista m={o.dar} /> por <Lista m={o.quer} /></li>
          {Object.entries(o.resp).map(([p, r]) => (
            <li key={p}>
              <strong>{nome(p)}</strong>{' '}
              {r === 'nao' ? 'recusou' : (
                <>{r === 'sim' ? 'aceitou' : <>propõe dar <Lista m={r.dar} /> por <Lista m={r.quer} /></>} <button type="button" className="ft-btn" onClick={() => moves.fecharTroca(p)}>Fechar</button></>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Resposta de quem nao esta na vez. */
export function Resposta({ G, eu, moves, chaves, quem }: { G: Estado; eu: string; moves: Moves; chaves: readonly string[]; quem: string }) {
  const [contra, setContra] = useState(false);
  const [dar, setDar] = useState<Mao>({});
  const [quer, setQuer] = useState<Mao>({});
  const o = G.oferta!;
  const mao = G.jog[eu].res;
  const minha = o.resp[eu];
  return (
    <section className="ct-caixa" aria-label="Oferta de troca">
      <p><strong>{quem}</strong> oferece <Lista m={o.dar} /> por <Lista m={o.quer} /></p>
      {minha && <p className="ct-mudo">Resposta enviada: {minha === 'sim' ? 'aceito' : minha === 'nao' ? 'recusado' : 'contraproposta'}.</p>}
      <div className="ct-botoes">
        <button type="button" className="ft-btn" disabled={!tem(mao, o.quer)} onClick={() => moves.responder('sim')}>Aceitar</button>
        <button type="button" className="ft-btn ft-btn--sec" onClick={() => moves.responder('nao')}>Recusar</button>
        <button type="button" className="ft-btn ft-btn--sec" aria-pressed={contra} onClick={() => setContra(!contra)}>Contrapropor</button>
      </div>
      {contra && (
        <>
          <Seletor rotulo="Eu dou" chaves={chaves} valor={dar} mudar={setDar} max={mao} />
          <Seletor rotulo="Eu quero" chaves={chaves} valor={quer} mudar={setQuer} />
          <button type="button" className="ft-btn" disabled={!trocaValida(limpar(dar), limpar(quer))} onClick={() => { moves.responder({ dar: limpar(dar), quer: limpar(quer) }); setContra(false); }}>Enviar</button>
        </>
      )}
    </section>
  );
}
