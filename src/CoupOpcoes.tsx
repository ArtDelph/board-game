import { ExplicaPromos } from './ExplicaPromos';

export type Emb = '' | 'inquisidor' | 'bufao' | 'benfeitor';
export type Duq = '' | 'burocrata' | 'burgues';

/** setupData do Coup. Cartas promocionais so existem no tema funbox (arte por foto). */
export function setupCoup(emb: Emb, duq: Duq, tema: string) {
  const promo = tema !== 'classico';
  const e = promo ? emb : emb === 'inquisidor' ? emb : '';
  const d = promo ? duq : '';
  if (!e && !d) return undefined;
  return {
    ...(e === 'inquisidor' ? { inquisidor: true } : {}),
    ...(e === 'bufao' || e === 'benfeitor' ? { embaixador: e } : {}),
    ...(d ? { duque: d } : {}),
  };
}

export const rotuloCoup = (emb: Emb, duq: Duq, tema: string) =>
  [emb === 'inquisidor' ? 'Inquisidor' : tema !== 'classico' && emb ? { bufao: 'Bufão', benfeitor: 'Benfeitor', '': '' }[emb] : '', tema !== 'classico' && duq ? { burocrata: 'Burocrata', burgues: 'Burguês', '': '' }[duq] : '']
    .filter(Boolean)
    .join(' + ');

const EMBS: { id: Emb; nome: string; sub: string; promo?: boolean }[] = [
  { id: '', nome: 'Embaixador', sub: 'Troca cartas com a Corte (padrão)' },
  { id: 'inquisidor', nome: 'Inquisidor', sub: 'Troca 1 carta ou examina a carta de alguém' },
  { id: 'bufao', nome: 'Bufão', sub: 'Desordem: embaralha cartas com um adversário', promo: true },
  { id: 'benfeitor', nome: 'Benfeitor', sub: 'Redistribui moedas do mais rico ao mais pobre', promo: true },
];
const DUQS: { id: Duq; nome: string; sub: string }[] = [
  { id: '', nome: 'Duque', sub: 'Taxar: pega 3 moedas (padrão)' },
  { id: 'burocrata', nome: 'Burocrata', sub: 'Cooperação: 3 do Tesouro, dá 1 a um adversário' },
  { id: 'burgues', nome: 'Burguês', sub: 'Dividendos: pega 4 e divide 1 com quem declarar' },
];

/** Escolha dos personagens que ocupam a vaga do Embaixador e a do Duque (cartas promocionais so no tema Funbox). */
export function CoupOpcoes({ emb, setEmb, duq, setDuq, tema }: { emb: Emb; setEmb: (e: Emb) => void; duq: Duq; setDuq: (d: Duq) => void; tema: string }) {
  const promo = tema !== 'classico';
  const embAtual = promo || emb === 'inquisidor' ? emb : '';
  return (
    <>
      <fieldset>
        <legend>Vaga do Embaixador</legend>
        <div className="hp-opcoes">
          {EMBS.filter((o) => promo || !o.promo).map((o) => (
            <label key={o.id || 'embaixador'} className={embAtual === o.id ? 'is-sel' : ''}>
              <input type="radio" name="vaga-embaixador" checked={embAtual === o.id} onChange={() => setEmb(o.id)} />
              <strong>{o.nome}</strong><span>{o.sub}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {promo && (
        <fieldset>
          <legend>Vaga do Duque</legend>
          <div className="hp-opcoes">
            {DUQS.map((o) => (
              <label key={o.id || 'duque'} className={duq === o.id ? 'is-sel' : ''}>
                <input type="radio" name="vaga-duque" checked={duq === o.id} onChange={() => setDuq(o.id)} />
                <strong>{o.nome}</strong><span>{o.sub}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {promo && <ExplicaPromos />}
    </>
  );
}
