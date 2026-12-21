export type Emb = '' | 'inquisidor' | 'bufao' | 'benfeitor';
export type Duq = '' | 'burocrata' | 'burgues';
export interface Vars { reforma?: boolean; inquisicao?: boolean; desordemIneficaz?: boolean; setup2p?: boolean }

/** setupData do Coup. Cartas promocionais so existem no tema funbox (arte por foto). */
export function setupCoup(emb: Emb, duq: Duq, tema: string, vars: Vars = {}) {
  const promo = tema !== 'classico';
  const inq = !!vars.inquisicao; // Inquisicao usa Duque e Inquisidor originais
  const e = inq ? 'inquisidor' : promo ? emb : emb === 'inquisidor' ? emb : '';
  const d = inq ? '' : promo ? duq : '';
  const v = { ...(vars.setup2p ? { setup2p: true } : {}), ...(vars.reforma ? { reforma: true } : {}), ...(inq ? { inquisicao: true } : {}), ...(vars.desordemIneficaz && e === 'bufao' ? { desordemIneficaz: true } : {}) };
  if (!e && !d && !Object.keys(v).length) return undefined;
  return {
    ...v,
    ...(e === 'inquisidor' ? { inquisidor: true } : {}),
    ...(e === 'bufao' || e === 'benfeitor' ? { embaixador: e } : {}),
    ...(d ? { duque: d } : {}),
  };
}

export const rotuloCoup = (emb: Emb, duq: Duq, tema: string, vars: Vars = {}) =>
  [vars.reforma ? 'Reforma' : '', vars.inquisicao ? 'Inquisição' : '', emb === 'inquisidor' ? 'Inquisidor' : tema !== 'classico' && emb ? { bufao: 'Bufão', benfeitor: 'Benfeitor', '': '' }[emb] : '', tema !== 'classico' && duq ? { burocrata: 'Burocrata', burgues: 'Burguês', '': '' }[duq] : '']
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
export function CoupOpcoes({ emb, setEmb, duq, setDuq, tema, vars = {}, setVars }: { emb: Emb; setEmb: (e: Emb) => void; duq: Duq; setDuq: (d: Duq) => void; tema: string; vars?: Vars; setVars?: (v: Vars) => void }) {
  const promo = tema !== 'classico';
  const embAtual = promo || emb === 'inquisidor' ? emb : '';
  // Desordem Ineficaz so faz sentido com o Bufao em jogo (e sem a Inquisicao, que ignora as promos).
  const ineficazOk = embAtual === 'bufao' && !vars.inquisicao;
  return (
    <>
      {setVars && (
        <fieldset>
          <legend>Variantes</legend>
          <div className="hp-opcoes">
            <label className={vars.setup2p ? 'is-sel' : ''}>
              <input type="checkbox" checked={!!vars.setup2p} onChange={(e) => setVars({ ...vars, setup2p: e.target.checked })} />
              <strong>Setup de 2 jogadores</strong><span>Só com 2 jogadores: 3 conjuntos de 5, cada um escolhe 1 carta e recebe 1 sorteada</span>
            </label>
            <label className={vars.reforma ? 'is-sel' : ''}>
              <input type="checkbox" checked={!!vars.reforma} onChange={(e) => setVars({ ...vars, reforma: e.target.checked })} />
              <strong>A Reforma</strong><span>Católicos x Protestantes, Asilo, Conversão e Corrupção</span>
            </label>
            <label className={vars.inquisicao ? 'is-sel' : ''}>
              <input type="checkbox" checked={!!vars.inquisicao} onChange={(e) => setVars({ ...vars, inquisicao: e.target.checked })} />
              <strong>A Inquisição</strong><span>Marcador, Subverter e Inquisidor contra Taxar (usa Duque e Inquisidor originais)</span>
            </label>
            {promo && (
              <label className={ineficazOk && vars.desordemIneficaz ? 'is-sel' : ''} style={ineficazOk ? undefined : { opacity: 0.5 }} title={ineficazOk ? undefined : 'Escolha o Bufão na vaga do Embaixador (sem a Inquisição)'}>
                <input type="checkbox" disabled={!ineficazOk} checked={ineficazOk && !!vars.desordemIneficaz} onChange={(e) => setVars({ ...vars, desordemIneficaz: e.target.checked })} />
                <strong>Desordem Ineficaz</strong><span>Com Bufão: Desordem bloqueada não faz nada</span>
              </label>
            )}
          </div>
        </fieldset>
      )}
      {!vars.inquisicao && <>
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
      </>}
    </>
  );
}
