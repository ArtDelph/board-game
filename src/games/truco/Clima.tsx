import { useEffect, useRef, useState } from 'react';
import type { Sinal, Sinais } from '../../../games/truco/sinais';
import { playSom, precarregarSons } from '../coup/som';

const traco = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const olho = (x: number) => <circle cx={x} cy="14" r="1.8" fill="currentColor" />;
const boca = <path d="M11.5 21.5q4.5 3 9 0" />;
const CARAS: Record<Sinal, { gesto: string; quer: string; curto: string; cara: React.ReactNode }> = {
  zap: { gesto: 'Piscar', quer: 'tenho o zap (manilha de paus)', curto: 'Zap', cara: <>{olho(11)}<path d="M18 14.5q3-2.5 6 0" />{boca}</> },
  copas: { gesto: 'Erguer a sobrancelha', quer: 'tenho a manilha de copas', curto: 'Copas', cara: <>{olho(11)}{olho(21)}<path d="M8.5 11h5M18 8.5q3-2.5 6 0" />{boca}</> },
  espadas: { gesto: 'Encher a bochecha', quer: 'tenho a manilha de espadas', curto: 'Espadas', cara: <>{olho(11)}{olho(21)}<path d="M12 22h5" /><circle cx="22" cy="21" r="3.6" fill="#f2b632" /></> },
  ouros: { gesto: 'Mostrar a língua', quer: 'tenho a manilha de ouros', curto: 'Ouros', cara: <>{olho(11)}{olho(21)}<path d="M11 20.5h10" /><path d="M14 20.5v3a2 2 0 0 0 4 0v-3" fill="#d8432a" /></> },
  tres: { gesto: 'Morder o lábio', quer: 'tenho um 3', curto: 'Um 3', cara: <>{olho(11)}{olho(21)}<path d="M11 21h10M13 21v2.4M16 21v2.4M19 21v2.4" /></> },
  nada: { gesto: 'Olhar para baixo', quer: 'estou fraco', curto: 'Fraco', cara: <><path d="M8.5 14q2.5 2.5 5 0M18.5 14q2.5 2.5 5 0" /><path d="M12 22.5q4-2.5 8 0" /></> },
};
const Cara = ({ s }: { s: Sinal }) => (
  <svg className="tr-cara" viewBox="0 0 32 32" aria-hidden="true" {...traco}><circle cx="16" cy="16" r="13.5" fill="#fff" />{CARAS[s].cara}</svg>
);

/** Sinal feito nesta mão, dentro do assento de quem fez (só a dupla recebe). */
export const SinalFeito = ({ s, n, meu }: { s: Sinal; n: number; meu?: boolean }) => (
  <span key={n} className="tr-sinal" title={`${CARAS[s].gesto}: ${CARAS[s].quer}`} aria-label={`${meu ? 'Seu sinal' : 'Sinal da sua dupla'}: ${CARAS[s].quer}`}><Cara s={s} />{CARAS[s].curto}</span>
);

/** Fileira de sinais, em linha própria acima das ações. */
export function Sinaleira({ lista, resta, fazer }: { lista: readonly Sinal[]; resta: number; fazer: (s: Sinal) => void }) {
  return (
    <div className="tr-sinais" role="group" aria-label="Sinais para a dupla">
      <p>Só a sua dupla vê. {resta === 1 ? 'Resta 1 sinal' : `Restam ${resta} sinais`} nesta mão.</p>
      {lista.map((s) => <button key={s} type="button" title={CARAS[s].gesto} aria-label={`${CARAS[s].gesto}: ${CARAS[s].quer}`} onClick={() => fazer(s)}><Cara s={s} />{CARAS[s].curto}</button>)}
    </div>
  );
}

type Estado = {
  mesa: { p: string; carta: unknown; coberta: boolean }[]; valor: number; etapa: string; sinais?: Sinais;
  pedido: { valor: number; por: string } | null; resultado: { time: number; motivo: string } | null;
};
type Grito = { id: number; txt: string; quem: string; nivel: number; tom: 'pede' | 'aceita' | 'corre' };

/** Som e grito do truco. Só lê o estado: compara o anterior com o atual. */
export function Clima({ G, gritos, eu, meuTime, nome, forte }: {
  G: Estado; gritos: Record<number, string>; eu?: string; meuTime: number; nome: (p: string) => string;
  /** A última carta da mesa é manilha aberta? */
  forte: boolean;
}) {
  const antes = useRef(G);
  const cont = useRef(0);
  const [grito, setGrito] = useState<Grito | null>(null);
  useEffect(precarregarSons, []);
  useEffect(() => {
    const a = antes.current;
    antes.current = G;
    if (a === G) return;
    const niveis = Object.keys(gritos).map(Number);
    const gritar = (txt: string, quem: string, nivel: number, tom: Grito['tom']) => setGrito({ id: ++cont.current, txt, quem, nivel, tom });
    if (G.pedido && G.pedido.valor !== a.pedido?.valor) {
      const nivel = niveis.indexOf(G.pedido.valor);
      gritar(gritos[G.pedido.valor], nome(G.pedido.por), nivel, 'pede');
      playSom('trTambor', { tom: 1 + nivel * 0.12 });
      playSom('trPancada', { tom: 0.9 + nivel * 0.08, atraso: 0.08 });
    } else if (a.pedido && !G.pedido && G.etapa === 'jogo') {
      gritar('Desce!', '', niveis.indexOf(a.pedido.valor), 'aceita');
      playSom('trAceita');
    }
    if (G.etapa === 'fim' && a.etapa !== 'fim' && G.resultado) {
      if (G.resultado.motivo !== 'cartas') { gritar('Correu!', '', 0, 'corre'); playSom('trCorre'); }
      if (meuTime >= 0) playSom(G.resultado.time === meuTime ? 'trGanha' : 'trPerde', { atraso: 0.35 });
    }
    if (a.etapa === 'fim' && G.etapa !== 'fim') playSom('trEmbaralha');
    // A mesa zera ao abrir a rodada seguinte: a primeira carta nova tambem conta.
    if (G.mesa.length && (G.mesa.length > a.mesa.length || (G.mesa.length === 1 && a.mesa.length > 1))) {
      playSom('trCarta');
      if (forte) playSom('trPancada', { vol: 0.6, atraso: 0.12 });
    }
    for (const [p, x] of Object.entries(G.sinais ?? {})) if (p !== eu && x.n !== a.sinais?.[p]?.n) playSom('trSinal');
  }, [G]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!grito) return;
    const t = setTimeout(() => setGrito(null), 1500);
    return () => clearTimeout(t);
  }, [grito]);
  // aria-hidden: o status no topo ja anuncia o pedido. Nao recebe toque.
  return grito && <div key={grito.id} className="tr-grito" data-tom={grito.tom} data-nivel={grito.nivel} aria-hidden="true"><b>{grito.txt}</b>{grito.quem && <span>{grito.quem}</span>}</div>;
}
