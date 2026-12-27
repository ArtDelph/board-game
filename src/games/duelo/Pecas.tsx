import { NOME_COR, NOME_REC, SIMBOLOS, carta, maravilha, type Carta, type Maravilha, type Rec } from '../../../games/duelo/cartas';

const imagens = import.meta.glob('../../../assets/duelo/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

export function Arte({ id, maravilha: eMaravilha = false }: { id: string; maravilha?: boolean }) {
  const arquivo = eMaravilha ? `maravilha-${id}` : id;
  const src = imagens[`../../../assets/duelo/${arquivo}.webp`];
  return src ? <img className="du-arte" src={src} alt="" loading="lazy" /> : null;
}

/** Recurso: forma e letra, para não depender só da cor. */
export const Rec_ = ({ r }: { r: string }) => <i className="du-rec" data-r={r} title={NOME_REC[r as Rec]} aria-label={NOME_REC[r as Rec]}>{r === 'S' ? 'Se' : r === 'T' ? 'Ti' : r === 'M' ? 'Ma' : r === 'P' ? 'Pe' : 'Ba'}</i>;
export const Recs = ({ u }: { u: string }) => <>{[...u].map((r, i) => <Rec_ key={i} r={r} />)}</>;
export const Moeda = ({ n }: { n: number | string }) => <i className="du-moeda" aria-label={`${n} moedas`}>{n}</i>;

export function Custo({ x }: { x: { custo: string; moedas?: number } }) {
  return <span className="du-custo">{!!x.moedas && <Moeda n={x.moedas} />}<Recs u={x.custo} /></span>;
}

/** O que a carta ou maravilha faz, em símbolos curtos. */
export function Efeito({ x }: { x: Carta | Maravilha }) {
  const c = x as Partial<Carta> & Partial<Maravilha>;
  return (
    <span className="du-efeito">
      {c.prod && <Recs u={c.prod} />}
      {c.escolha && [...c.escolha].map((r, i) => <span key={r}>{i > 0 && '/'}<Rec_ r={r} /></span>)}
      {c.barato && <span><Recs u={c.barato} />=<Moeda n={1} /></span>}
      {c.esc && <span aria-label={`${c.esc} escudos`}>{'⚔'.repeat(c.esc)}</span>}
      {c.simb && <span className="du-simb">{SIMBOLOS[c.simb]}</span>}
      {c.ganha && <span>+<Moeda n={c.ganha} /></span>}
      {c.perdaRival && <span>rival −{c.perdaRival}</span>}
      {c.por && <span><Moeda n={c.por.n} />/{c.por.o === 'maravilha' ? 'maravilha' : NOME_COR[c.por.o]}</span>}
      {c.guilda && <span>{c.guilda === 'maravilhas' ? '2★ por maravilha' : c.guilda === 'moedas' ? '1★ por 3 moedas' : `1★ por ${c.guilda === 'brutos' ? 'Matéria e Ofício' : NOME_COR[c.guilda]}`}</span>}
      {c.destroi && <span>destrói {c.destroi === 'marrom' ? 'Matéria' : 'Ofício'}</span>}
      {c.reviver && <span>revive 1 carta</span>}
      {c.biblioteca && <span>+1 descoberta</span>}
      {c.denovo && <span>joga de novo</span>}
      {!!c.pts && <span>{c.pts}★</span>}
    </span>
  );
}

/** Frente de uma carta: nome e custo em cima, onde a fileira de baixo não cobre. */
export function Face({ id }: { id: string }) {
  const c = carta[id];
  return (
    <>
      <span className="du-nome">{c.nome}</span>
      <Custo x={c} />
      <Efeito x={c} />
      <Arte id={id} />
    </>
  );
}
export const nomeMaravilha = (id: string) => maravilha[id].nome;
