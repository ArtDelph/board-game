import { useMemo, useState, type ReactNode } from 'react';
import { NAIPES, VALORES, curta, ehJoker, faceDe, type Naipe, type Valor } from './Carta';
import { Mini } from './CartaMesa';
import { Mao, itensDe } from './Mao';
import { Assento, Eu, Mesa, Ordenar, Pilha } from './Mesa';
import { assento, useLance } from './voo';

type Estado = { maos: Record<string, string[]>; monte: string[]; descarte: string[]; fase: string };
const naipe = (c: string) => (ehJoker(c) ? 9 : NAIPES.indexOf(c.split('_')[0] as Naipe));
const valor = (c: string) => (ehJoker(c) ? 99 : VALORES.indexOf(c.split('_')[1] as Valor));

type Props = {
  classe: string; titulo: string; G: Estado; ordem: string[]; eu: string; vez: string; nome: (p: string) => string;
  status: string; info: ReactNode; minha: boolean; fim: boolean; assistindo: boolean;
  coringa: (c: string) => boolean; podeBater: (c: string) => boolean; dicaBater: string;
  pontos?: (p: string) => ReactNode; placar?: ReactNode; acoesFim?: ReactNode;
  comprar: () => void; pegar: () => void; descartar: (c: string) => void; bater: (c: string) => void;
};

/** Mesa de Cacheta e Pife: comprar do monte ou do descarte, descartar, bater. */
export function MesaCompra({ classe, titulo, G, ordem, eu, vez, nome, status, info, minha, fim, assistindo, coringa, podeBater, dicaBater, pontos, placar, acoesFim, comprar, pegar, descartar, bater }: Props) {
  const [sel, setSel] = useState<string | null>(null);
  const [porValor, setPorValor] = useState(false);
  const comprando = minha && G.fase === 'comprar', descartando = minha && G.fase === 'descartar';
  const cartas = G.maos[eu] ?? [];
  const mao = useMemo(() => itensDe([...cartas].sort((a, b) => (porValor ? valor(a) - valor(b) || naipe(a) - naipe(b) : naipe(a) - naipe(b) || valor(a) - valor(b)))), [cartas.join(), porValor]); // eslint-disable-line react-hooks/exhaustive-deps
  const escolhida = descartando ? mao.find((x) => x.id === sel)?.c : undefined;
  const bate = !!escolhida && podeBater(escolhida);
  const nTopo = G.descarte.length, topo = G.descarte[nTopo - 1];
  const i = ordem.indexOf(eu);
  const rivais = [...ordem.slice(i + 1), ...ordem.slice(0, i)];
  // Quem acabou de descartar: o jogador antes da vez (ou quem bateu).
  const antes = fim ? vez : ordem[(ordem.indexOf(vez) - 1 + ordem.length) % ordem.length];

  const lance = useLance(G, (a, b) => {
    for (const p of ordem) {
      const d = (b.maos[p]?.length ?? 0) - (a.maos[p]?.length ?? 0);
      const quem = p === eu && !assistindo ? 'Você' : nome(p);
      if (d === -1 && b.descarte.length === a.descarte.length + 1) return `${quem} descartou ${curta(faceDe(b.descarte[b.descarte.length - 1]))}`;
      if (d === 1) {
        const era = a.descarte[a.descarte.length - 1];
        return a.descarte.length === b.descarte.length + 1 && b.descarte[b.descarte.length - 1] !== era ? `${quem} pegou ${curta(faceDe(era))} do descarte` : `${quem} comprou do monte`;
      }
    }
    return null;
  });
  const agir = (f: (c: string) => void) => { if (escolhida) { f(escolhida); setSel(null); } };

  return (
    <Mesa classe={classe} titulo={titulo} status={status} minha={minha} info={info} nAdv={rivais.length}
      adv={rivais.map((p) => <Assento key={p} p={p} nome={nome(p)} n={G.maos[p]?.length ?? 0} vez={!fim && vez === p} sub={pontos?.(p)} />)}
      centro={(
        <>
          <div className="mb-papel mb-pilhas">
            <Pilha tipo="monte" n={G.monte.length} rotulo={comprando ? 'Comprar' : `Monte: ${G.monte.length}`} pode={comprando} acao={`Comprar do monte (${G.monte.length} cartas)`} onClick={comprar} />
            <Pilha tipo="descarte" n={nTopo} topo={topo ? { id: topo, face: faceDe(topo) } : null} de={assento(antes)} rotulo={comprando && topo ? 'Pegar' : 'Descarte'}
              pode={comprando && !!topo} acao={topo ? `Pegar ${curta(faceDe(topo))} do descarte` : undefined} onClick={pegar} />
          </div>
          {fim && (
            <div className="mb-papel mb-maos">
              {ordem.filter((p) => (G.maos[p]?.length ?? 0) > 0 && G.maos[p][0] !== 'x').map((p) => (
                <div key={p}><b>{nome(p)}</b>{itensDe([...G.maos[p]].sort((a, b) => naipe(a) - naipe(b) || valor(a) - valor(b))).map(({ id, c }) => <Mini key={id} face={faceDe(c)} marca={coringa(c) ? 'ouro' : undefined} />)}</div>
              ))}
            </div>
          )}
          {placar}
        </>
      )}
      mao={(
        <Mao de='[data-pilha="monte"]' sel={escolhida && sel ? [sel] : []}
          eu={<Eu p={eu} nome={nome(eu)} vez={minha}>{pontos?.(eu)}</Eu>}
          dica={descartando ? (escolhida ? (bate ? 'Pode bater descartando esta!' : `Descartar ${curta(faceDe(escolhida))}?`) : 'Escolha a carta a descartar.') : comprando ? 'Toque no monte ou no descarte.' : ''}
          extra={cartas.length > 1 && <Ordenar porValor={porValor} trocar={() => setPorValor(!porValor)} />}
          itens={mao.map(({ id, c }) => ({ id, voo: c, face: faceDe(c), marca: coringa(c) ? 'ouro' : undefined, titulo: coringa(c) ? `${curta(faceDe(c))}, curinga` : undefined }))}
          onToque={descartando ? (id) => setSel(sel === id ? null : id) : undefined} />
      )}
      base={descartando ? (
        <>
          <button type="button" className="mb-btn mb-btn--jogar" disabled={!escolhida} onClick={() => agir(descartar)}>{escolhida ? `Descartar ${curta(faceDe(escolhida))}` : 'Descartar'}</button>
          <button type="button" className="mb-btn mb-btn--ouro" disabled={!bate} title={dicaBater} onClick={() => agir(bater)}>Bater</button>
        </>
      ) : fim && acoesFim ? acoesFim : <span className="mb-lance" aria-live="polite">{lance}</span>} />
  );
}
